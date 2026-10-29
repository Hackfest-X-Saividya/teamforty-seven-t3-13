# Carbon Aura (formerly CampusLedger): project memory

Carbon footprint tracker (Hack Fest 2026, PS-01). Read PROJECT_BRIEF.md in full first; it is the source of truth.

## Current stage
- Done: Stages 0–8 (tags s0…s8-complete, v1-demo); Stage 7 AI is off unless AI_ENABLED=1 + keys. Freeze: fixes only.
- Branch `redesign` (login overrides "no student login", DECISIONS 57–68): app/auth.py guards every campus/org endpoint;
  api/me.py; engine routes/dashboard/rewards/transport.py; Shell.tsx, pages/personal, pages/campus. Demo logins:
  docs/DEMO_ACCOUNTS.md. Tests run signed in (conftest override); mark `real_auth` to test access rules.
- Factors: 63 (grid official; LPG derived; metro, waste, PNG unverified). Check-ins + bill cross-check: api/home.py. DB: docs/DATABASE.md.

## Rules (brief section 3, short form)
1. Never invent numbers. Factors, wattages, tariffs, costs, bands come from the brief, an opened + cited source, or are `quality: "unverified"` and listed in docs/UNVERIFIED.md.
2. No LLM ever produces an emissions figure. The engine does all arithmetic.
3. Inspect before modifying; additive changes; extend, never duplicate.
4. Report honestly: what was run, what it printed, what is untested.
5. No GPL/unlicensed code copied. Credit patterns in docs/CREDITS.md.
6. Never commit .env/keys. Never deploy or enter credentials.
7. Privacy: no GPS or bank linking. Logins exist since the redesign (team decision 57); store the minimum.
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
# UI dev with hot reload (proxies /api to :8000):
cd frontend && npm run dev
```

## Layout
- `backend/app/engine/` pure calculation code, no I/O: factors.py (schema), lookup.py (factor_for),
  uncertainty.py (illustrative bands), emission.py (emission), personal.py (personal_footprint)
- `backend/app/data/` factors.json, loader.py, sample_personal.json, seed.py (idempotent, runs at startup)
- `backend/app/db.py` SQLModel tables (Profile, MonthlyRecord); DB path from CAMPUSLEDGER_DB
- `backend/app/api/` FastAPI routers; `backend/app/main.py` also serves `frontend/dist`
- `backend/tests/` pytest (test_engine_vectors.py holds the brief 6.6 vectors)
- `frontend/src/` React + Vite + TS + Tailwind v4 + Recharts: pages/Personal.tsx, components/ (DetailPanel,
  ShareBar, BreakdownChart, InputsEditor, Badges), api.ts, types.ts (mirror of backend models)
- `docs/` PLAN, DECISIONS, UNVERIFIED, DEPLOY, CREDITS, IDEAS, QA, STAGE_REPORTS

## Conventions
- Factor ids are snake_case. Factors that change by year share a prefix and carry `valid_for`
  (e.g. `grid_india_fy2025_26`); `factor_for("grid_india", date)` picks the right one.
- Units containing `vehicle-km` are divided by occupancy; `passenger-km` units are not.
- Every engine result carries a formula string, scope, provenance, factor quality and a ± range.
