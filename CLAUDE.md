# CampusLedger: project memory

Carbon footprint tracker (Hack Fest 2026, PS-01). Read PROJECT_BRIEF.md in full first; it is the source of truth.

## Current stage
- Done: Stage 0 (tag s0-complete)
- Next: Stage 1 (engine + personal calculator), then Session A stops

## Rules (brief section 3, short form)
1. Never invent numbers. Factors, wattages, tariffs, costs, bands come from the brief, an opened + cited source, or are `quality: "unverified"` and listed in docs/UNVERIFIED.md.
2. No LLM ever produces an emissions figure. The engine does all arithmetic.
3. Inspect before modifying; additive changes; extend, never duplicate.
4. Report honestly: what was run, what it printed, what is untested.
5. No GPL/unlicensed code copied. Credit patterns in docs/CREDITS.md.
6. Never commit .env/keys. Never deploy or enter credentials.
7. Privacy: no GPS, bank linking or student login.
8. Build only the current stage. Extra ideas go to docs/IDEAS.md.
9. Time-box: >30% over budget means stop and report.
10-11. Stage gate: tests pass, app starts, "Done when" shown, commit tagged sN-complete.
12. Update this file at the end of every stage.
13. Stop at a stage boundary; never start a stage you cannot finish.

## Commands (macOS/Linux; Windows: use `backend\.venv\Scripts\python`)
```
# one-time setup
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
cd frontend && npm ci && cd ..

# tests
cd backend && .venv/bin/python -m pytest -q && cd ..
cd frontend && npm run typecheck && cd ..

# build the UI, then run the single service on http://127.0.0.1:8000
cd frontend && npm run build && cd ..
cd backend && .venv/bin/python -m uvicorn app.main:app --port 8000

# UI dev with hot reload (proxies /api to :8000)
cd frontend && npm run dev
```

## Layout
- `backend/app/engine/` pure calculation code, no I/O (factors.py = schema + validation)
- `backend/app/data/` factors.json + loader.py (the only file reader for factors)
- `backend/app/api/` FastAPI routers; `backend/app/main.py` also serves `frontend/dist`
- `backend/tests/` pytest; `frontend/src/` React + Vite + TS + Tailwind v4 + Recharts
- `docs/` PLAN, DECISIONS, UNVERIFIED, DEPLOY, CREDITS, IDEAS, QA, STAGE_REPORTS

## Conventions
- Factor ids are snake_case. Factors that change by year share a prefix and carry `valid_for`
  (e.g. `grid_india_fy2025_26`); `factor_for("grid_india", date)` picks the right one.
- Units containing `vehicle-km` are divided by occupancy; `passenger-km` units are not.
- Every engine result carries a formula string, scope, provenance, factor quality and a ± range.
- Python 3.14 is in use locally (brief asks 3.11+). Frontend: Node 26, TypeScript 5.9.
