from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class SummaryRequest(BaseModel):
    timeframe: str  # "12h" | "24h" | custom
    timeframe_query: Optional[str] = None

class SummaryResponse(BaseModel):
    summary: str

class CategorySearchResponse(BaseModel):
    category: str
    results: List[Dict[str, Any]]

class GmailHeader(BaseModel):
    name: str
    value: str

class GmailPartBody(BaseModel):
    size: int
    data: Optional[str] = None

class GmailPart(BaseModel):
    partId: Optional[str] = None
    mimeType: Optional[str] = None
    filename: Optional[str] = None
    headers: Optional[List[GmailHeader]] = None
    body: Optional[GmailPartBody] = None
    parts: Optional[List["GmailPart"]] = None  # type: ignore

class GmailPayload(BaseModel):
    partId: Optional[str] = None
    mimeType: Optional[str] = None
    filename: Optional[str] = None
    headers: Optional[List[GmailHeader]] = None
    body: Optional[GmailPartBody] = None
    parts: Optional[List[GmailPart]] = None  # type: ignore

class GmailMessageFull(BaseModel):
    id: str
    threadId: Optional[str] = None
    labelIds: Optional[List[str]] = None
    snippet: Optional[str] = None
    payload: Optional[GmailPayload] = None

class MessagesListResponse(BaseModel):
    messages: List[GmailMessageFull]
    nextPageToken: Optional[str] = None
    resultSizeEstimate: Optional[int] = None
