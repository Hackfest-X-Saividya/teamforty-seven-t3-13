# Carbon Aura

Official HackFest 2026 repository for team TeamForty Seven (T3-13), repo `teamforty-seven-t3-13`.

*Formerly CampusLedger.*

A carbon footprint tracker for Indian students and campuses (Hack Fest 2026, PS-01). Every number shows its formula, its emission factor, the factor's source and year, and an illustrative ± range.

- **Sign in** as Personal, Campus or Organization. Campus and organisation access needs an email on the institution's domain *and* its access code; roles (member / admin) are enforced on the server. Demo accounts: [docs/DEMO_ACCOUNTS.md](docs/DEMO_ACCOUNTS.md).
- **Personal mode**: a daily / weekly / monthly dashboard across travel, electricity, cooking gas and waste; common routes (Home → University) to confirm or correct in one tap; recommended daily targets with EcoPoints and a growing EcoGarden (points are never carbon savings); an inputs hub (bills, LPG refills, PNG, waste, routes); an animated what-if simulator; history, before/after and ranked actions.
- **Organization mode**: facilities across cities with scope 1/2/limited-3 totals, year-on-year, target progress, facility comparison, and shuttle routes for planning. Indicative; not a complete GHG Protocol inventory; not BRSR-ready.
- **Campus mode**: a dashboard with building comparisons, predicted vs billed electricity and anomaly flags; rooms with fans, lights, ACs and lab gear plus schedules → predicted kWh and CO2e per room; bus routes (per bus, per ride, per passenger-km, from fuel) and aggregated commuting with scenarios; a simulator; a target planner; a printable report and CSV.

- **Daily check-ins**: cooking, appliances and waste predicted from your routine, confirmed in one tap, calibrated by your bills; a monthly goal split into days; a bill cross-check that takes back EcoPoints when ticks don't add up.
- **Four ways to add bills** for electricity and cooking gas: Gmail auto-sync (n8n), bill PDF, official portal (demo, simulated) and manual. Everything imported waits for your confirmation.
- **What if…?**: today's journey in every mode, month sliders, best actions and trip comparison; any of them becomes today's target in one tap; an AI coach (optional) phrases the engine's projection.
- **Labs** for every lab type, with the hidden AC load from equipment heat; campus and organisation dashboards with a carbon budget, a live heatmap and all three scopes.
- **PDF bill reader** (no AI, from carbon-app v1.10): upload an electricity bill PDF; units, dates and amount are read and cross-checked against the meter readings, then wait for your confirmation. Scanned bills need Tesseract (`brew install tesseract`).
- **Road distance** for routes via OpenStreetMap (or Google Routes with `GOOGLE_MAPS_API_KEY`).
- **Your aura**: the footprint card glows calm green below your own baseline and warm amber above it, with everyday equivalents worked out from the same factor table.
- **Email bill import** (optional): the team's n8n Gmail → Gemini workflow sends extracted bill fields to CampusLedger; each one waits on Home for the user to confirm. Setup: [docs/N8N_EMAIL_IMPORT.md](docs/N8N_EMAIL_IMPORT.md).
- **Optional AI** (off by default): cited "why this action?" explanations, bill-photo scanning with human confirmation, unusual-month statistics and an IoT lab planner. Set `AI_ENABLED=1` plus a Gemini, Groq or OpenRouter key (see `.env.example`); every feature has a non-AI fallback, and the AI never produces an emissions number.

All figures shipped with the app are **SAMPLE DATA** and are labelled so on every page.

## Run it

Needs Python 3.11+ and Node 20+.

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
cd frontend && npm ci && npm run build && cd ..
cd backend && .venv/bin/python -m uvicorn app.main:app --port 8000
```

Open http://127.0.0.1:8000. The SQLite file is created and seeded on first start; "Reset demo data" (page footer) restores the samples.

Tests: `cd backend && .venv/bin/python -m pytest -q` and `cd frontend && npm run typecheck`.

## What to trust

| Kind | Examples | Label in the app |
|---|---|---|
| Official | CEA grid factor by financial year (0.727 / 0.710 / 0.675 kg CO2/kWh), India GHG Program vehicle and fuel factors | official |
| Derived | LPG 2.985 kg CO2/kg from IPCC 2006 defaults | derived |
| Unverified | Metro (OECD life-cycle figure), waste (UK DESNZ), appliance wattages, tariffs, action costs and savings | ! unverified |

Unverified items are included in totals but flagged, and personal totals can be shown without them. See `/methodology` in the app and [docs/UNVERIFIED.md](docs/UNVERIFIED.md).

## Docs
- [docs/DATABASE.md](docs/DATABASE.md): where the data lives and how to open it
- [docs/N8N_EMAIL_IMPORT.md](docs/N8N_EMAIL_IMPORT.md): Gmail auto-sync setup (ready-to-import workflows in docs/n8n/)

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces fit, in plain words
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): the 2-minute demo and the backup recording plan
- [docs/DEPLOY.md](docs/DEPLOY.md): hosting steps
- [docs/DECISIONS.md](docs/DECISIONS.md), [docs/QA.md](docs/QA.md), [docs/STAGE_REPORTS.md](docs/STAGE_REPORTS.md)
- [PROJECT_BRIEF.md](PROJECT_BRIEF.md): the original brief
