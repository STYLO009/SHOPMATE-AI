# ShopMate AI — Brief

An AI shopping-research app. Ask a question, and a FastAPI backend classifies the query, searches product providers, analyzes specs and reviews, ranks the results, and explains the answer. The product catalogue is **sample data** (labelled as such in the UI) — no live retailer feeds.

**Stack**

- **Frontend** — Next.js 16 + React 19 + Tailwind 4 (`frontend/`), port 3000
- **Backend** — FastAPI + SQLAlchemy + Alembic (`backend/`), port 8000, API docs at `/docs`
- **Database** — SQLite by default locally; PostgreSQL + Redis via Docker Compose
- **AI** — rule-based by default (`LLM_PROVIDER=none`); optional Ollama or Hugging Face

## Run the server

**Option A — Docker (full stack, recommended)**

```powershell
Copy-Item .env.example .env
docker compose up --build
# Frontend: http://localhost:3000  |  API docs: http://localhost:8000/docs
```

**Option B — Local (two terminals)**

```powershell
# Terminal 1 — backend (Python 3.12)
cd backend
Copy-Item ..\.env.example .env
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```powershell
# Terminal 2 — frontend (Node 22)
cd frontend
npm ci
npm run dev
```

Backend falls back to local SQLite when `DATABASE_URL` is unset — no database setup needed for a quick run.

**Checks:** `pytest` (backend) · `npm test` / `npm run lint` (frontend)
