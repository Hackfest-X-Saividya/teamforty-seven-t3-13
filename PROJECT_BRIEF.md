# PROJECT_BRIEF.md: CampusLedger (Hack Fest 2026, PS-01)

Read this whole file, and CLAUDE.md once it exists, at the start of every session. Work in stages (section 11), grouped into sessions (section 11, "Session bundles"). Do only the stages the user names for this session, in order. After each stage, run the stage gate (section 3, rule 11) and append a short stage report (section 12). After the last stage of the session, stop and give the full session report. Never start a stage that was not named.

## 1. Situation

24-hour college hackathon with intermediate evaluations and a hard final deadline. Feature freeze at T+18h.
The team guides, reviews, tests and decides. You implement. Assume the reviewers are students who may not be fluent in every part of the stack, so keep code readable and explain non-obvious choices in plain words.
Goal: a finished, demonstrable, credible product that wins. Not the most features. Working software at the end of every stage.
Checkpoint times: [TEAM TO FILL IN]. Team size: [TEAM TO FILL IN].

Organisers' brief (PS-01, Carbon Footprint Tracking and Reduction Platform). Judges will tick these off:

- Let users enter electricity, transportation, fuel and waste data.
- Estimate emissions using appropriate emission factors.
- Show emissions through charts, dashboards or reports.
- Identify the major contributors.
- Recommend practical ways to reduce emissions.
- Track progress over time and compare before vs after adopting sustainable practices.
- Optional: challenges, rewards or leaderboards.

Expected output: a working web app, source code, and a short demo of footprint estimation, personalised recommendations and potential reductions. Stated stack: Python, React, JavaScript, AI/ML, data analytics, databases, visualisation libraries, carbon datasets or APIs.

## 2. Product

CampusLedger: a web app with two modes on one shared calculation engine.

- **Personal mode:** a student enters electricity, transport, fuel/LPG and waste. Sees total, biggest sources, a trip what-if (cab vs auto vs bus vs metro), a ranked action list, and progress over time.
- **Campus mode:** an institution lists rooms with their fans, lights, ACs and lab gear plus schedules. The app predicts kWh and CO2 per room, shows a room-level map, runs a baseline-vs-proposed what-if simulator, and reconciles the prediction against the actual monthly bill.

What must stay true (our differentiators):

- Indian, sourced emission factors. Every number can show its formula, factor, source link and year.
- Honest labels. Inputs are measured, entered or assumed. Factors are official, derived or unverified. Totals carry an illustrative range.
- Actions ranked by CO2 saved, rupees saved and effort, and recomputed together (never summed naively).
- Bottom-up campus predictor with a room-level what-if.
- Predicted-vs-actual reconciliation and a reduction target planner.

## 3. Hard rules

1. **Never invent numbers.** Emission factors, wattages, tariffs, costs, savings and uncertainty bands must come from section 6, from a source you open and cite with a URL, or be marked unverified and listed in docs/UNVERIFIED.md. Do not fill gaps from memory.
2. **An LLM never produces an emissions figure.** The deterministic engine does all arithmetic. LLM features (stage 7) may only read documents, retrieve sources and explain.
3. **Inspect before modifying.** Read what exists first. Make additive, minimal changes. Never duplicate a component, function or file that already exists; extend it.
4. **Report honestly.** State exactly what you ran and what it printed. Say what is untested, skipped or deviated. Do not claim a feature works unless you executed it. If a step failed, say so.
5. **Licensing.** Do not copy code from GPL or unlicensed repositories. Reimplement ideas in your own code. Credit patterns in docs/CREDITS.md.
6. **Secrets.** Never commit .env or keys. Provide .env.example only. Never enter credentials anywhere or attempt to deploy; write steps for the team instead.
7. **Privacy.** No GPS, no bank linking, no student login. Store the minimum. If bill images are ever handled (stage 7), discard the image after extraction.
8. **Scope discipline.** Build only what the current stage lists. If you think something extra is worth adding, put it in docs/IDEAS.md and ask.
9. **Time-box.** Each stage has a budget. If you will exceed it by more than 30%, stop, report the situation and offer options (cut X, simplify Y).
10. Every stage ends runnable from a clean checkout with documented commands, passing tests, and a git commit tagged sN-complete.
11. **Stage gate.** A stage is done only when all of these are true: tests pass, the app starts from the documented commands, the stage's "Done when" check is demonstrated (run it and show the output), and a commit tagged sN-complete exists. If the gate fails, fix it. If you cannot fix it within about 30% of the stage budget, stop the session, do not begin the next stage, and report. Never build on a stage that failed its gate.
12. **Resumability.** At the end of every stage, update CLAUDE.md (what exists, how to run it, current stage, next stage) so a fresh session can continue without this conversation.
13. **Stop at a boundary.** Do not start a stage you cannot finish and gate in this session. If you are running low on context or time, stop after the last completed stage and report. A clean stop beats a half-built stage.

## 4. Stack (decided; justify any deviation in docs/DECISIONS.md)

- Backend: Python 3.11+, FastAPI, Pydantic v2, SQLite via SQLModel (or SQLAlchemy), pytest, uvicorn. The engine is pure Python with no I/O.
- Frontend: React + Vite + TypeScript, Tailwind CSS, Recharts, React Router.
- Single deployable: FastAPI serves the built frontend (frontend/dist). One service means fewer things to break on demo day.
- Seeding: idempotent seed script that runs at startup, because free hosting may wipe the disk. A "Reset demo data" button must exist in the UI (stage 6).
- Prefer package scripts and plain `python -m` commands over a Makefile unless the team confirms macOS/Linux only.

## 5. Repo layout (target)

```
backend/app/engine/      pure calculation code, no I/O
backend/app/data/        factors.json, appliance catalog, seed data
backend/app/api/         FastAPI routers
backend/app/ai/          stage 7 only, behind a feature flag
backend/tests/
frontend/src/
docs/                    PLAN, DECISIONS, UNVERIFIED, ARCHITECTURE, QA, DEPLOY, CREDITS, IDEAS
CLAUDE.md                short project memory (rules, commands, current stage)
PROJECT_BRIEF.md
```

## 6. Data, labels and factors

### 6.1 Labels

- Input provenance: measured (meter or bill), entered (user typed it), assumed (default or catalog).
- Factor quality: official, derived (calculated by us or a source from official inputs), unverified.
- Scope tag on every line: 1 (fuel burned on site: diesel, LPG, owned vehicles), 2 (purchased electricity), 3 (commutes, waste, other).

### 6.2 factors.json schema (every entry requires all of these; a test must fail otherwise)

id, label, category, scope, value, unit, quality, source_name, source_url, source_year, valid_for (optional), notes.

### 6.3 Verified factors (seed these exactly; re-open the sources when you can and fix any mismatch)

Grid electricity (kg CO2 per kWh; CEA CO2 Baseline Database, all-India weighted average including renewables, adjusted for imports):

| Period | Value | Source | Status |
|---|---|---|---|
| FY 2023-24 | 0.727 | CEA v20 user guide, https://cea.nic.in/wp-content/uploads/2021/03/User_Guide_Version_20.0.pdf | official, read in full |
| FY 2025-26 | 0.675 | CEA v22, https://cea.nic.in/api/cdm-report-version/view-pdf/en/82 (1,189.04 Mt / 1,761.28 BU) | official; read from excerpts, confirm Table S |
| FY 2024-25 | do not ship | secondary sites disagree (0.71 vs 0.83) | unresolved |

Rules: CO2 only, generation-side, annual. A record dated after the latest published year (we are in FY 2026-27) uses the latest published factor and shows "latest published (FY 2025-26)". Green open-access or green-tariff kWh count as 0 (CEA v20 section 6.2).

Fuels (India GHG Program, road transport paper 2015 v1.0, a stakeholder-consultation draft; https://indiaghgp.org/sites/default/files/Road%20Transport%20Technical%20Paper.pdf): petrol 2.272 kg CO2/L; diesel 2.644 kg CO2/L; CNG 2.692 kg CO2/kg.

Two-wheelers (kg CO2 per vehicle-km, with the paper's 10% real-world uplift): scooter <110 cc 0.0368; scooter <150 cc 0.0387; motorcycle <100 cc 0.0358; <125 cc 0.0319; <135 cc 0.0356; <200 cc 0.0458; <300 cc 0.0595; <500 cc 0.0597.

Auto-rickshaw (kg CO2 per vehicle-km): petrol 0.1135; diesel 0.1322; CNG 0.10768. Divide by occupancy for per-passenger figures.

Cars (kg CO2 per vehicle-km, with 8% uplift). Petrol: small <800 cc 0.111; hatchback <1000 cc 0.127; hatchback <1400 cc 0.140; premium hatchback <1600 cc 0.162; compact SUV <1600 cc 0.166; sedan <1400 cc 0.153; sedan <1600 cc 0.153; sedan <2000 cc 0.161; SUV <3000 cc 0.213; MUV <2000 cc 0.230; hybrid <2000 cc 0.103. Diesel: hatchback <1000 cc 0.113; hatchback <1400 cc 0.126; sedan <1400 cc 0.131; sedan <1600 cc 0.141; SUV <2000 cc 0.201; SUV <2500 cc 0.210; MUV <1400 cc 0.157; MUV <2500 cc 0.216. CNG small <800 cc 0.068. If you have web access, open the paper and transcribe the rest of the table; otherwise use the rows above.

Intracity bus: 0.015161 kg CO2 per passenger-km. Not valid for intercity or BRTS; say so in the factor's notes.

### 6.4 Unverified: seed as quality: "unverified", show a visible flag, list in docs/UNVERIFIED.md

Metro; LPG (about 2.98 kg CO2/kg is only a recollection of the IPCC default); waste; appliance wattages and ACs' duty cycle; rupees per kWh tariff; action capex, lifetime and savings assumptions; solar; the uncertainty bands below.

If you can find a sourced value for any of these, open the page, record the URL and the exact figure in docs/UNVERIFIED.md, and propose it to the team in your stage report. Do not silently switch it to derived or official. Until the team approves, it stays flagged. Waste and metro need a number for the brief, so include them in totals but show an "unverified contribution" segment and a toggle for totals with and without unverified items.

### 6.5 Conventions

- Per-vehicle-km factors divide by occupancy to get per passenger. State the occupancy assumption. A cab's empty "deadhead" km are not counted; note it.
- Illustrative uncertainty bands (placeholders, labelled "illustrative" in the UI and documented): input measured 5%, entered 10%, assumed 30%; factor official 5%, derived 15%, unverified 40%. Per line use the larger of the two. Total range = root-sum-of-squares of per-line absolute uncertainties (assumes independence; say so on the methodology page).
- Every result carries a human-readable formula string, e.g. `100 kWh × 0.675 kg/kWh = 67.5 kg CO2e`.

### 6.6 Test vectors (engine tests must include these)

| Case | Expected |
|---|---|
| 100 kWh × 0.675 | 67.5 kg |
| 12 km, petrol sedan <1600 cc (0.153), occupancy 1 | 1.836 kg |
| 12 km city bus (0.015161 per passenger-km) | 0.181932 kg |
| 10 L diesel × 2.644 | 26.44 kg |
| 10 km CNG auto (0.10768 per vehicle-km), occupancy 2 | 0.5384 kg per passenger |
| 60 fans × 75 W × 8 h × 220 days (75 W is an assumed placeholder) = 7,920 kWh, × 0.675 | 5,346 kg |

## 7. Engine spec (backend/app/engine, pure functions, fully unit-tested)

- `factor_for(id, on_date)`: date-aware lookup with the fallback rule in 6.3.
- `emission(activity)`: returns value, low, high, formula string, scope, labels, and flags for unverified inputs.
- `trip_compare(distance_km, modes, occupancy, days_per_week)`: per trip, per month, per year.
- `personal_footprint(profile)`: totals by category, share of total, top contributors, measured-vs-estimated share.
- `campus_predict(rooms, schedules, term_calendar)`: kWh and CO2 per load, room and campus; diesel and LPG as scope 1.
- `apply_scenario(baseline, changes)` then `compare(baseline, scenario)`: always recompute, never add independent savings.
- `rank_actions(baseline, action_library, tariff)`: per action returns CO2 saved per year, rupees saved per year, effort (Easy/Medium/Hard), payback, and ₹ per tonne avoided = (annualised cost − annual rupee saving) ÷ tonnes saved per year (negative means it saves money). No-capex actions have cost 0.
- `reconcile(predicted_kwh, actual_kwh, threshold)`: gap percent, flag above a configurable threshold (default 15%, labelled as a default). Suggest possible causes as questions, never as findings.
- `plan_target(baseline, target_pct, action_library)`: greedy selection by ₹ per tonne, recompute combined effect, report achieved percentage or say plainly that the target is not reachable.

## 8. Data model (sketch; refine in docs/PLAN.md)

Factor, Profile (personal), Activity (kind, quantity, unit, provenance, factor_id, period), MonthlyRecord, Campus, Room, Load (appliance type, count, watts, watts_provenance, schedule), Schedule (days, hours, term weeks), Scenario, Action, Tariff.

## 9. API sketch (finalise in docs/PLAN.md)

GET /api/factors · POST /api/personal/calculate · POST /api/trips/compare · GET/POST /api/history · POST /api/actions/rank · GET/POST /api/campus/rooms · POST /api/campus/predict · POST /api/scenarios/compare · POST /api/campus/reconcile · POST /api/campus/plan-target · GET /api/report.csv · GET /api/methodology.

The simulator feels instant by debouncing calls. If latency is visible, tell the team before moving logic to the client; the engine stays the single source of truth.

## 10. UI direction

- Look: premium, minimal, editorial. Dark by default with a restrained palette and one accent colour, generous spacing, a refined serif for headings with a clean sans for data. Avoid default-template or neon "eco" styling. Charts are quiet and legible.
- Mobile-first for personal mode (students use phones). Campus mode must work on a laptop projector.
- Provenance everywhere: a small badge on every number (measured / entered / assumed). Tapping any number opens a panel with the formula, factor, source link, year and ± range.
- A persistent measured-vs-estimated share bar on dashboards.
- A visible SAMPLE DATA banner on seeded content. Never present sample data as real.
- Plain-language copy. No jargon without a one-line explanation.

## 11. Stages

Budgets are my guesses in hours. Tell the team if reality differs.

### Session bundles

| Session | Stages | Budget (guess) | Load |
|---|---|---|---|
| A | 0 + 1 | ~6h | Heavy (the engine is the core of everything) |
| B | 2 + 3 | ~9h | Heavy (actions, history and the whole campus mode) |
| C | 4 + 5 + 6 | ~8h | Medium (planner, reports, then polish up to the freeze) |
| D | 7 (stretch; may run in parallel on a branch) | variable | Separate: depends on outside APIs and keys |

UI work is built inside every stage (charts, the room map and the simulator are not light). The lightest work is Stage 5 and Stage 6, which is why they share Session C with Stage 4. If a stage runs far over budget, drop the remaining stages of that session rather than rushing them (rules 11 and 13).

### Stage 0: Foundation (~1h)

- Inspect the working directory. Do not overwrite anything that exists.
- Write CLAUDE.md (under 60 lines): rules in section 3, the commands, the current stage, conventions.
- Write docs/PLAN.md: refined data model, API, and file-by-file plan for stages 1–6. List at most 3 blocking questions for the team (for example OS, deploy target, LLM provider for stage 7). If a question genuinely blocks Stage 1 (for example the team's operating system), stop after Stage 0 and ask. Otherwise record your assumption in docs/DECISIONS.md and continue.
- Scaffold backend and frontend. Health endpoint. One frontend page that fetches /api/factors and shows the count. The built frontend is served by FastAPI.
- factors.json per 6.2–6.4, a loader, and a validation test that fails if any factor lacks source, year or quality.
- docs/DEPLOY.md with exact steps for the team (you do not deploy).
- Commit and tag s0-complete.

**Done when:** from a clean clone, the documented commands run the tests (green) and the app on localhost shows the factor count; removing a factor's source makes a test fail.

### Stage 1: Engine and personal calculator (~5h)

- Engine functions factor_for, emission, personal_footprint with all test vectors in 6.6 and the uncertainty rule.
- Personal inputs: electricity (kWh per month, optional bill amount), recurring trips (mode, vehicle class, one-way km, days per week, occupancy), fuel/LPG, waste.
- Dashboard: total with illustrative range, breakdown chart, "biggest source" card, provenance badges, formula panels, measured-vs-estimated bar, unverified toggle.
- Seeded SAMPLE personal profile with 6 months of records.
- Look for sourced values for metro, LPG and waste per 6.4 and propose them.

**Done when:** every test vector passes; clicking any number shows formula and source; unverified items are visibly flagged and the toggle changes the total.

### Stage 2: Progress, trips and actions (~4h)

- Monthly history, before/after chart for two periods, marker for when an action started (brief item 6).
- Trip what-if chart: modes per day, month and year.
- Action library (10–12 actions) each as a scenario transform; rank_actions with the effort tag and ₹ per tonne; top 3 surfaced. Tariff is a user input defaulting to an unverified placeholder.

**Done when:** a test proves two overlapping actions are recomputed together (combined saving is less than the naive sum); the top 3 render with CO2, ₹ and effort.

### Stage 3: Campus mode (~5h)

- Models and API for rooms, loads, schedules. Appliance catalog with assumed wattages.
- campus_predict; room list ranked and colour-coded by predicted CO2, with click-through to loads and schedule. (Upgrade to a floor-plan grid only if time allows.)
- Baseline-vs-proposed simulator: change counts, hours, AC schedule, lighting; instant comparison.
- Seeded SAMPLE campus: about 12 rooms (classrooms, IoT lab, library, hostel block, canteen, server room), a diesel generator log, canteen LPG.

**Done when:** the 60-fan vector passes inside campus_predict; changing AC hours in the simulator changes room and campus totals; rooms sort correctly.

### Stage 4: Reconciliation and target planner (~3h)

- Predicted-vs-actual monthly kWh with gap and flag.
- Reduction target planner using plan_target.
- Measured-wattage override: replacing an assumed wattage flips its label to measured and narrows its range.

**Done when:** tests cover a gap above and below the threshold, a reachable and an unreachable target, and the override.

### Stage 5: Reports and methodology (~2h)

- Print-friendly report page (baseline, assumptions, breakdown, proposed savings) and CSV export.
- Methodology page generated from factors.json, including unverified flags, scope tags and the uncertainty caveats.

**Done when:** the report prints cleanly to PDF; the methodology page lists every factor with its source link.

### Stage 6: Freeze and polish (~3h) ← feature freeze at T+18h

- Mobile QA, empty/error/loading states, accessibility basics, performance check.
- "Reset demo data" button; confirm seeded data survives a cold start.
- README.md, docs/ARCHITECTURE.md (plain language), docs/DEMO_SCRIPT.md (2-minute path through the product), outline for a backup screen recording.
- Tag v1-demo. After this tag, bug fixes only.

### Stage 7: AI features (stretch; can run in parallel on a separate branch once the stage 1 API is stable)

Isolated in backend/app/ai/ behind a feature flag. Every feature has a non-AI fallback and a cached demo result.

- Cited explanations (RAG): "why this action?" answered only from a small corpus of sources we have actually opened (CEA, India GHG Program, Mission LiFE action list, sourced appliance data). Show clickable passage citations. The corpus is small, so keep the pipeline simple and propose options (local vs hosted embeddings, cost, latency, key needs) to the team before building.
- Bill scan (LangGraph): nodes ingest → extract (structured JSON with confidence) → validate (plausible units, billing period, ₹/kWh range) → low-confidence branch asks the user → human confirmation → write a measured record. Manual entry stays the main path. Discard the image after extraction.
- Anomaly flag: a simple seasonal check on monthly kWh. Call it statistics, not ML.
- IoT lab session planner: pick a board and parts from a catalog, set on-time percentages, and see them ranked against the room's fans and AC. Catalog watts are assumed until sourced.
- Evaluate extraction on at least 5 real bills from different states and report the actual hit rate. Do not quote accuracy you did not measure.

## 12. Stage reports

After each stage, append a short report (15 lines at most: what was built, commands run and their real output, anything unverified, hours vs budget) to docs/STAGE_REPORTS.md, and the team test checklist to docs/QA.md.

After the last stage of the session, give the full report below, covering the whole session:

- **Built:** what exists now, in plain words.
- **Verified:** the exact commands run and a short summary of their real output.
- **Not verified / skipped / deviated:** be specific.
- **Team test checklist:** 5–10 click-through steps with the expected result, appended to docs/QA.md.
- **Unverified inputs** touched and any sourced figures you propose.
- **Hours spent vs budget,** and any risk to the T+18h freeze.
- **First steps of the next stage,** and any questions that block it.

Then stop and wait.

## 13. Out of scope

GPS or passive tracking; bank or card linking; carbon offsets; carpool matching; ML forecasting (there is no data); an open-ended chatbot; refrigerant-leak estimates; live grid intensity (CEA publishes annually); student login or accounts; code-to-microcontroller emission prediction (a board draws far too little power for it to matter).

## 14. How to continue in later sessions

The team opens each session with one of these lines:

- **Session A:** Read PROJECT_BRIEF.md, then execute Session A (Stages 0 and 1) in order, applying the stage gate after each. Stop after Stage 1 and give the session report.
- **Session B:** Read PROJECT_BRIEF.md and CLAUDE.md, then execute Session B (Stages 2 and 3) in order, applying the stage gate after each. Stop and give the session report.
- **Session C:** Read PROJECT_BRIEF.md and CLAUDE.md, then execute Session C (Stages 4, 5 and 6) in order, applying the stage gate after each. Stop and give the session report.
- **Session D:** Read PROJECT_BRIEF.md and CLAUDE.md, then execute Stage 7 only, on a branch named stage-7-ai.

Update the "current stage" line in CLAUDE.md at the end of every stage.
