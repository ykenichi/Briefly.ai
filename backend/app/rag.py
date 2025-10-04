import os
import re
from typing import List, Dict, Any
from datetime import datetime
import chromadb
from chromadb.config import Settings
from openai import OpenAI

# Persist Chroma to local folder (works in Docker too)
CHROMA_DIR = os.getenv("CHROMA_DIR", "./data/chroma")
EMBED_MODEL = os.getenv("EMBED_MODEL", "text-embedding-3-small")
CHAT_MODEL = os.getenv("CHAT_MODEL", "gpt-4o-mini")

def _get_client():
    client = chromadb.PersistentClient(path=CHROMA_DIR, settings=Settings(allow_reset=False))
    return client

def _get_collection(client):
    return client.get_or_create_collection("emails")

def _extract_header(headers: List[Dict[str, str]], name: str) -> str:
    for h in headers:
        if h.get("name", "").lower() == name.lower():
            return h.get("value", "")
    return ""

def _message_to_doc(msg: Dict[str, Any]) -> Dict[str, Any]:
    payload = msg.get("payload", {}) or {}
    headers = payload.get("headers", []) or []
    subject = _extract_header(headers, "Subject")
    from_ = _extract_header(headers, "From")
    to = _extract_header(headers, "To")
    date = _extract_header(headers, "Date")
    snippet = msg.get("snippet", "")
    body_text = ""

    # Try to pull text out of common places
    body = payload.get("body", {}) or {}
    data = body.get("data")
    if data:
        import base64
        try:
            body_text = base64.urlsafe_b64decode(data + "==").decode("utf-8", errors="ignore")
        except Exception:
            body_text = ""

    if not body_text:
        for part in payload.get("parts", []) or []:
            if part.get("mimeType") in ("text/plain", "text/html"):
                pdata = part.get("body", {}).get("data")
                if pdata:
                    import base64
                    try:
                        body_text = base64.urlsafe_b64decode(pdata + "==").decode("utf-8", errors="ignore")
                        break
                    except Exception:
                        pass

    text = "\n".join([subject or "", snippet or "", body_text or ""]).strip()
    meta = {
        "gmail_id": msg.get("id"),
        "threadId": msg.get("threadId"),
        "subject": subject,
        "from": from_,
        "to": to,
        "date": date,
        "labels": msg.get("labelIds", []),
    }
    return {"text": text, "metadata": meta}

def ensure_embeddings_for_messages(rag, messages: List[Dict[str, Any]]):
    """
    Upserts messages to Chroma with OpenAI embeddings if not present.
    """
    client = _get_client()
    coll = _get_collection(client)

    existing_ids = set(coll.get(ids=[m.get("id") for m in messages if m.get("id")] ).get("ids", [])) if messages else set()

    to_upsert = []
    for m in messages:
        mid = m.get("id")
        if not mid or (existing_ids and mid in existing_ids):
            continue
        doc = _message_to_doc(m)
        to_upsert.append((mid, doc["text"], doc["metadata"]))

    if not to_upsert:
        return

    # Embed with OpenAI
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        # Skip embeddings in no-key mode
        return
    client_oai = OpenAI(api_key=api_key)
    vectors = []
    texts = [t for _, t, _ in to_upsert]
    emb = client_oai.embeddings.create(model=EMBED_MODEL, input=texts)
    vectors = [e.embedding for e in emb.data]

    ids = [i for i,_,_ in to_upsert]
    metadatas = [m for _,_,m in to_upsert]
    coll.upsert(ids=ids, documents=texts, metadatas=metadatas, embeddings=vectors)

class RagStore:
    def __init__(self):
        self.client = _get_client()
        self.coll = _get_collection(self.client)
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.oai = OpenAI(api_key=self.api_key) if self.api_key else None

    def search_category(self, category: str, limit: int = 20) -> List[Dict[str, Any]]:
        if self.coll.count() == 0:
            return []

        # Simple category query mapping
        category_queries = {
            "shipping": "package delivered tracking number order shipped delivery",
            "travel": "flight itinerary hotel reservation boarding pass check-in",
            "finance": "invoice receipt payment due amount charged refund",
            "events": "calendar event meeting invite RSVP appointment schedule",
            "interviews": "interview scheduled recruiter HR hiring manager job",
            "jobs": "application applied job offer position candidate role",
            "receipts": "receipt order confirmation amount total tax",
            "newsletters": "unsubscribe newsletter digest weekly news",
        }
        q = category_queries.get(category.lower(), category)

        res = self.coll.query(
            query_texts=[q],
            n_results=limit,
        )
        results = []
        for i in range(len(res.get("ids", [[]])[0])):
            md = res["metadatas"][0][i]
            results.append(md)
        return results

    def smart_summarize(self, messages: List[Dict[str, Any]], horizon: str = "24h") -> str:
        """
        Ask the LLM for a compact, bulleted JSON-like summary across common categories.
        Falls back to a heuristic summary if no OPENAI_API_KEY is set.
        """
        if not messages:
            return f"No emails in the last {horizon}."

        # Build compact text feed
        items = []
        for m in messages[:40]:  # cap for prompt size
            doc = _message_to_doc(m)
            subj = doc["metadata"]["subject"] or "(no subject)"
            frm = doc["metadata"]["from"]
            date = doc["metadata"]["date"]
            snippet = (doc["text"][:200]).replace("\n"," ")
            items.append(f"- {date} | {frm} | {subj} — {snippet}")

        feed = "\n".join(items)

        if not self.oai:
            # Heuristic fallback
            return f"Emails in last {horizon}: {len(messages)} messages.\nTop subjects:\n" + "\n".join(items[:10])

        prompt = f"""
You are an assistant that summarizes a user's Gmail. Time horizon: {horizon}. 
Given the following recent email feed, produce a concise summary under headings:
- Shipping & Orders
- Travel
- Finance & Receipts
- Calendar & Events
- Interviews & Jobs
- Action Items (clear, short bullets)

Only include a section if there is content. Keep it under 180 words. 
Feed:
{feed}
"""
        chat = self.oai.chat.completions.create(
            model=os.getenv("CHAT_MODEL", "gpt-4o-mini"),
            messages=[{"role":"user","content":prompt}],
            temperature=0.3,
        )
        return chat.choices[0].message.content or "No summary."
