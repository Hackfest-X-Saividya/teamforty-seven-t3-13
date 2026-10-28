"""FastAPI entry point. Serves the JSON API under /api and the built React app everywhere else."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

from app.api import factors

DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

app = FastAPI(title="CampusLedger")
app.include_router(factors.router)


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
