import os
from fastapi import FastAPI, Depends, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.gmail_client import build_gmail_service_from_token, GmailOAuthHelper
from app.rag import RagStore, ensure_embeddings_for_messages
from app.schemas import SummaryRequest, SummaryResponse, CategorySearchResponse, MessagesListResponse, GmailMessageFull

API_PREFIX = "/api"

app = FastAPI(title="Briefly.ai Backend", version="0.1.0")

# CORS (adjust origins as needed)
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:5174").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth_helper = GmailOAuthHelper(
    client_id=os.getenv("GMAIL_CLIENT_ID"),
    client_secret=os.getenv("GMAIL_CLIENT_SECRET"),
    redirect_uri=os.getenv("OAUTH_REDIRECT_URI", "http://localhost:3001/api/auth/gmail/callback")
)

# ---------- Auth Endpoints ----------

class InitAuthResponse(BaseModel):
    authUrl: str

@app.post(f"{API_PREFIX}/auth/gmail/init", response_model=InitAuthResponse)
def auth_gmail_init():
    try:
        url = oauth_helper.get_auth_url()
        return InitAuthResponse(authUrl=url)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class CallbackBody(BaseModel):
    code: str

class TokenResponse(BaseModel):
    accessToken: str
    refreshToken: Optional[str] = None
    expiresIn: int
    tokenType: str = "Bearer"

@app.post(f"{API_PREFIX}/auth/gmail/callback", response_model=TokenResponse)
def auth_gmail_callback(body: CallbackBody):
    try:
        tokens = oauth_helper.exchange_code_for_tokens(body.code)
        return TokenResponse(
            accessToken=tokens["access_token"],
            refreshToken=tokens.get("refresh_token"),
            expiresIn=int(tokens.get("expires_in", 3600)),
            tokenType=tokens.get("token_type", "Bearer"),
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

class RefreshBody(BaseModel):
    refreshToken: str

@app.post(f"{API_PREFIX}/auth/gmail/refresh", response_model=TokenResponse)
def auth_gmail_refresh(body: RefreshBody):
    try:
        tokens = oauth_helper.refresh_access_token(body.refreshToken)
        return TokenResponse(
            accessToken=tokens["access_token"],
            refreshToken=body.refreshToken,  # Google may not resend refresh_token
            expiresIn=int(tokens.get("expires_in", 3600)),
            tokenType=tokens.get("token_type", "Bearer"),
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ---------- Helper ----------

def require_bearer_token(authorization: Optional[str] = Header(None)) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    return authorization.split(" ", 1)[1].strip()

# ---------- Gmail Proxy Endpoints ----------

@app.get(f"{API_PREFIX}/gmail/profile")
def gmail_profile(token: str = Depends(require_bearer_token)):
    service = build_gmail_service_from_token(token)
    user = service.users().getProfile(userId="me").execute()
    return user

@app.get(f"{API_PREFIX}/gmail/messages", response_model=MessagesListResponse)
def gmail_messages(q: Optional[str] = None,
                   pageToken: Optional[str] = None,
                   maxResults: int = 25,
                   token: str = Depends(require_bearer_token)):
    service = build_gmail_service_from_token(token)
    resp = service.users().messages().list(userId="me", q=q or "", pageToken=pageToken, maxResults=maxResults).execute()
    messages = resp.get("messages", [])
    nextPageToken = resp.get("nextPageToken")
    resultSizeEstimate = resp.get("resultSizeEstimate", 0)

    # Fetch full message objects (but keep it lightweight)
    full_messages: List[GmailMessageFull] = []
    for m in messages:
        msg = service.users().messages().get(userId="me", id=m["id"], format="full").execute()
        full_messages.append(msg)  # type: ignore

    return MessagesListResponse(
        messages=full_messages,  # type: ignore
        nextPageToken=nextPageToken,
        resultSizeEstimate=resultSizeEstimate
    )

@app.get(f"{API_PREFIX}/gmail/messages/{{message_id}}", response_model=GmailMessageFull)
def gmail_get_message(message_id: str, token: str = Depends(require_bearer_token)):
    service = build_gmail_service_from_token(token)
    msg = service.users().messages().get(userId="me", id=message_id, format="full").execute()
    return msg  # type: ignore

# ---------- RAG Endpoints ----------

@app.post(f"{API_PREFIX}/gmail/summary", response_model=SummaryResponse)
def gmail_summary(req: SummaryRequest, token: str = Depends(require_bearer_token)):
    """
    Creates a 12h/24h smart summary using emails in the time window.
    Also ensures those emails are embedded for later semantic search.
    """
    service = build_gmail_service_from_token(token)

    # Build query for timeframe
    if req.timeframe == "12h":
        q = "newer_than:12h"
    elif req.timeframe == "24h":
        q = "newer_than:24h"
    else:
        q = req.timeframe_query or "newer_than:24h"

    list_resp = service.users().messages().list(userId="me", q=q, maxResults=50).execute()
    ids = [m["id"] for m in list_resp.get("messages", [])]

    messages: List[Dict[str, Any]] = []
    for mid in ids:
        msg = service.users().messages().get(userId="me", id=mid, format="full").execute()
        messages.append(msg)

    # Ensure embeddings
    rag = RagStore()
    ensure_embeddings_for_messages(rag, messages)

    # Ask LLM for a JSON smart summary
    summary = rag.smart_summarize(messages, horizon=req.timeframe)

    return SummaryResponse(summary=summary)

@app.get(f"{API_PREFIX}/gmail/search/category", response_model=CategorySearchResponse)
def gmail_search_category(category: str, token: str = Depends(require_bearer_token), limit: int = 20):
    """
    Semantic category search over embedded emails.
    Categories like: shipping, travel, finance, events, interviews, jobs, receipts, newsletters.
    """
    rag = RagStore()
    results = rag.search_category(category, limit=limit)
    return CategorySearchResponse(category=category, results=results)

# Health check
@app.get(f"{API_PREFIX}/health")
def health():
    return {"ok": True}
