"""FastAPI entry point. Serves the JSON API under /api and the built React app everywhere else."""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

from app.ai import api as ai_api
from app import auth
from app.api import campus, demo, factors, ingest, me, org, personal, report, stage2, transport
from app.data.seed import seed_all
from app.db import init_db

DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"



@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    seed_all()   # idempotent: safe on every start
    yield


app = FastAPI(title="CampusLedger", lifespan=lifespan)
app.include_router(auth.router)
app.include_router(factors.router)
app.include_router(me.router)
app.include_router(ingest.router)   # email bill import (n8n), review before it counts
app.include_router(transport.router)
app.include_router(personal.router)
app.include_router(stage2.router)
app.include_router(campus.router)
app.include_router(report.router)
app.include_router(demo.router)
app.include_router(org.router)
app.include_router(ai_api.router)   # stage 7; LLM calls only when AI_ENABLED=1


@app.get("/{path:path}", include_in_schema=False)
def spa(path: str):
    """Serve a built file if it exists, otherwise index.html so React Router can handle the URL."""
    if path.startswith("api/"):
        raise HTTPException(status_code=404)
    if not DIST.exists():
        raise HTTPException(status_code=503, detail="Frontend not built. Run: cd frontend && npm run build")
    candidate = (DIST / path).resolve()
    if path and candidate.is_file() and DIST in candidate.parents:
        return FileResponse(candidate)
    return FileResponse(DIST / "index.html")
