# Briefly.ai Backend (FastAPI + Gmail + RAG)

This is a minimal backend that:
- Handles Gmail OAuth2 (server-side) and token refresh
- Proxies Gmail profile/messages using the `Authorization: Bearer <access_token>` header sent by the frontend
- Builds a tiny local RAG store (Chroma) of recent emails and exposes:
  - `POST /api/gmail/summary` (12h/24h smart summary via OpenAI, with a no-key heuristic fallback)
  - `GET  /api/gmail/search/category?category=...` (semantic category search)

It runs locally or on a host like DigitalOcean via Docker.

## Quick Start (Local)

1. **Create a Google Cloud OAuth Client** (type: *Web application*) and set an authorized redirect URI to:
   - `http://localhost:3001/api/auth/gmail/callback`

2. **Environment**: copy `.env.example` to `.env` and fill the values.
   ```bash
   cd backend
   cp .env.example .env
   ```

3. **Run** with Python:
   ```bash
   pip install -r backend/requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 3001
   ```

4. **Frontend** is already pointing to `http://localhost:3001/api` in `src/services/gmail-api.ts`.
   Start it with:
   ```bash
   npm i
   npm run dev
   ```

## Docker

Build and run:

```bash
docker build -t briefly-backend ./
docker run --env-file backend/.env -p 3001:3001 -v $(pwd)/data:/app/data briefly-backend
```

For DigitalOcean Droplet:
- Create droplet, install Docker, copy the repo, set up `.env` with the *Droplet DNS* redirect URI, e.g.
  `https://yourdomain.com/api/auth/gmail/callback`
- Update the Google Cloud OAuth Client **Authorized redirect URIs** accordingly.
- Run the container with `-e`/`--env-file` and expose port 80/443 behind a reverse proxy (Caddy/NGINX).

## Configuration

Create `backend/.env` from the example:

```
# CORS origins (comma-separated)
CORS_ORIGINS=http://localhost:5173,http://localhost:5174

# Gmail OAuth
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
# Must match your OAuth client
OAUTH_REDIRECT_URI=http://localhost:3001/api/auth/gmail/callback

# OpenAI (optional but recommended for better summaries & search)
OPENAI_API_KEY=...
EMBED_MODEL=text-embedding-3-small
CHAT_MODEL=gpt-4o-mini

# Chroma persistence
CHROMA_DIR=./data/chroma
```

## Endpoints

- `POST /api/auth/gmail/init` → `{ authUrl }`
- `POST /api/auth/gmail/callback` → `{ accessToken, refreshToken, expiresIn, tokenType }`
- `POST /api/auth/gmail/refresh` → `{ accessToken, expiresIn, tokenType }`
- `GET  /api/gmail/profile` → Gmail profile
- `GET  /api/gmail/messages?q=&pageToken=&maxResults=` → full message objects + paging
- `GET  /api/gmail/messages/{id}` → single full message
- `POST /api/gmail/summary` → `{ summary }` (uses 12h/24h window; embeds new emails)
- `GET  /api/gmail/search/category?category=shipping|travel|finance|events|interviews|jobs|receipts|newsletters`

## Notes

- Frontend sends the Google **access token** via `Authorization: Bearer …`.
- The backend uses that token to call Gmail directly (no server-side session required).
- RAG uses Chroma persisted under `./data/chroma`. On first summary/search, it will embed any unseen emails (requires `OPENAI_API_KEY`). Without an API key, the summary falls back to a simple heuristic and category search may be less relevant.
- This is a POC scaffold; you can expand:
  - Thread-level aggregation
  - IMAP fallback for non-Gmail providers
  - pgvector instead of Chroma
  - Per-user multi-tenant collections (e.g., prefix IDs with the user’s Gmail address)
```

