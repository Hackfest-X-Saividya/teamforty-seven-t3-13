# Stage reports

## Stage 0: Foundation (budget ~1h, actual ~0.15h wall clock, 13:22 to 13:30 IST, incl. source checks)
- Built: git repo, FastAPI backend (`/api/health`, `/api/factors`, serves `frontend/dist`), React+Vite+TS+Tailwind page showing the factor count, factors.json (61 factors), loader, schema validation, CLAUDE.md, docs (PLAN, DECISIONS, UNVERIFIED, DEPLOY, CREDITS, IDEAS, QA).
- Sources re-opened: India GHG road paper (all brief rows match; full car table added), CEA v22 (Table S 0.675 confirmed; Annexure I confirms 0.727 for FY 2023-24 and lists 0.710 for FY 2024-25, not shipped). CEA v20 URL now 404.
- Fresh-clone gate: `pip install -r`, `npm ci`, `npm run typecheck`, `npm run build` OK; `pytest -q` → 18 passed; uvicorn → `/api/health` `{"status":"ok"}`, `/api/factors` count 61, `/` serves the page.
- Negative check: blanking factor #2's source_name/source_url → 3 failed, 15 passed; restored → 18 passed.
- Unverified: LPG, metro (OECD LCA, life-cycle boundary), waste (UK DESNZ). Proposals in UNVERIFIED.md.
