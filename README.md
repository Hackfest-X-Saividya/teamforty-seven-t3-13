# CampusLedger

A carbon footprint tracker for Indian students and campuses (Hack Fest 2026, PS-01). Every number shows its formula, its emission factor, the factor's source and year, and an illustrative ± range.

- **Personal mode**: enter electricity, trips, cooking gas/fuel and waste; see the total, the biggest source, a trip what-if, ranked actions, and progress month by month with a before/after comparison.
- **Organization mode**: facilities across cities with scope 1/2/limited-3 totals, year-on-year, target progress and facility comparison. Indicative; not a complete GHG Protocol inventory; not BRSR-ready.
- **Campus mode**: rooms with fans, lights, ACs and lab gear plus schedules → predicted kWh and CO2e per room; a baseline-vs-proposed simulator; a predicted-vs-bill check; a reduction target planner; a printable report and CSV.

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

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces fit, in plain words
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): the 2-minute demo and the backup recording plan
- [docs/DEPLOY.md](docs/DEPLOY.md): hosting steps
- [docs/DECISIONS.md](docs/DECISIONS.md), [docs/QA.md](docs/QA.md), [docs/STAGE_REPORTS.md](docs/STAGE_REPORTS.md)
- [PROJECT_BRIEF.md](PROJECT_BRIEF.md): the original brief
