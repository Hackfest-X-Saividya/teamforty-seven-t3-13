# Team test checklist

## Stage 0
1. Fresh clone, run the setup commands in CLAUDE.md. Expect no errors.
2. `cd backend && .venv/bin/python -m pytest -q`. Expect all tests passing.
3. Build the frontend and start uvicorn; open http://127.0.0.1:8000. Expect "CampusLedger" and "61 emission factors loaded".
4. Open http://127.0.0.1:8000/api/factors. Expect JSON with `count: 61`.
5. In factors.json, blank any `source_url` of an official factor and re-run pytest. Expect failures. Undo the edit.

## Stage 1 (personal calculator)
1. Open http://127.0.0.1:8000 on a phone-width window. Expect the SAMPLE DATA banner, month chips May–Oct 2026 with Oct selected.
2. Oct 2026 total reads 114.6 kg with "illustrative range 109.6 kg to 119.7 kg" and "Includes 7.26 kg from unverified factors".
3. Tap the total. Expect a panel listing the line amounts that add up to it and the root-sum-of-squares note.
4. In "Every line", tap Electricity 81.7 kg. Expect formula "121 kWh × 0.675 kg CO2/kWh = 81.675 kg CO2", year used "latest published (FY 2025-26)", and a working CEA link.
5. Tap Metro or Waste. Expect an UNVERIFIED flag, ±40%, and the source note. Tap LPG: no flag, quality "derived", ±15%, IPCC link.
6. Turn off "Include unverified items". Expect the total to drop to 107.4 kg, metro and waste dimmed "left out of total", hatched bar parts gone.
7. The measured/entered/assumed bar stays at the top while scrolling; Oct shows Measured 71%.
8. Tap a bar in "Where it comes from". Expect the formulas for that category.
9. Edit → change Electricity to 242 kWh. Expect the total to become 196.3 kg within a second and the banner to say "edited, not saved". "Undo changes" restores 114.6 kg.
10. Switch to May 2026. Expect different totals; the electricity factor note still says FY 2025-26 (latest published).

## Factor update (2026-10-28, team-approved)
11. `/api/factors` count is 62. `grid_india_fy2024_25` = 0.710 official; `fuel_lpg` = 2.985 derived.

## Stage 2 (progress, trips, actions)
1. Open /history. Expect 6 bars (May–Oct), darker before Aug, lighter from Aug, a dashed "actions start" line at Aug.
2. Before vs after: before ≈ 151.4 kg, after ≈ 120.9 kg per month, with the "season and term" caveat.
3. Turn off "Include unverified items" on /history. Expect every bar to drop.
4. Open /trips. Default 12 km, 5 days, 1 person, "Per month": cab 72.8 kg is the longest bar, metro is hatched.
5. Set "People sharing" to 3. Cab and auto bars shrink; bus and metro do not change.
6. Tap the bus bar. Expect "12 km × 0.015161 kg CO2/passenger-km = 0.181932 kg CO2" and the India GHG link.
7. Open /actions. Expect 3 top cards: AC 24 °C (98 kg, ₹1,162/yr, Easy), Cycle trips (92.9 kg, ₹ not estimated, Hard), LED (78.4 kg, ₹929/yr, Medium).
8. Change electricity price to 10. Expect the ₹ amounts for AC/LED/standby to rise; CO2 unchanged.
9. Tick "Take the metro instead of cabs" and "Share cab rides". Expect "Together: 33.5 kg" and "one by one would claim 50.5 kg".
10. On / (Footprint), Edit → change kWh → "Save to history". Then /history shows the new October bar.

## Stage 3 (campus mode)
1. Open /campus on a laptop. Expect the SAMPLE DATA banner, 136.81 t predicted per year (range 123.57 to 150.06 t), 1,79,659 kWh, scope 1 diesel 3.77 t and canteen LPG 11.78 t.
2. Rooms are listed 1–12 from Server room (47.9 t) down to Classroom 102 (1.1 t), coloured by thirds with a legend.
3. Tap "Seminar hall", then the fans' CO2e. Expect "60 × 75 W × 8 h × 220 days ÷ 1000 = 7,920 kWh … = 5,346 kg CO2".
4. Every load shows ASSUMED and "! unverified W".
5. Open /campus/simulator. Baseline = Proposed = 136.81 t.
6. Move "AC hours per day" to 4. Expect proposed 118.67 t, saved 18.14 t; Server room 47.9 → 37.55 t at the top.
7. Tick "Replace fluorescent tubes with LED". Expect the saving to grow; Hostel block A and Library drop.
8. Pick "Computer lab", set desktop count to 20. Only Computer lab changes further.
9. "Reset to baseline" returns to 0 kg saved.

## Stage 4 (reconcile, planner, measured override)
1. Open /campus/plan. Expect 12 monthly bars with a dashed predicted line; Mar, Apr (above) and May, Jun (below) outlined; whole period +3% within threshold.
2. Each flagged month lists questions (ending in "?"), different for above vs below.
3. Set the threshold to 25. Only Apr stays flagged.
4. Planner at 20%: "Target of 20% reached with 5 action(s): 20.9% lower", steps in ₹/tonne order.
5. Planner at 40%: red "NOT reachable … 22.5% lower".
6. Change the campus price to 12. The ₹ columns change; CO2 does not.
7. /campus → Seminar hall → fans "Measured it?" → 68 → Save. Row shows MEASURED, 60 × 68 W, 4.85 t, ±5%.

## Stage 5 (reports, methodology)
1. Open /report. Expect sections 1–4: campus baseline with 12 rooms + diesel/LPG, proposed savings (20% target, 5 steps), sample student Oct 2026 with top 3 actions, caveats + placeholder table.
2. Click "Print / save as PDF" in Chrome. Expect a white, 4-page PDF with no navigation or buttons and the SAMPLE notice on page 1.
3. Click "Download CSV". Expect campusledger-report.csv with columns mode … formula; campus and personal rows.
4. Open /methodology. Expect every factor (62) grouped by category, each with value, quality, scope and a source link; metro and waste show UNVERIFIED.
5. The "Unverified placeholders" table at the bottom lists tariffs, action assumptions and appliance wattages.

## Stage 6 (freeze and polish)
1. Footer → "Reset demo data" → confirm. Page reloads; Oct total is back to 114.6 kg; seminar fans back to 75 W assumed.
2. Stop the server, delete `backend/campusledger.db`, start again. All sample data is back (cold start).
3. On a phone (or 375-px window) open every nav link. No sideways scrolling; nav row scrolls.
4. Press Tab from the top of any page. A "Skip to content" link appears, then a visible focus ring moves through the controls.
5. Stop the backend while a page is open, then change an input. A clear error message appears, not a blank page.

## Stage 7 (AI, branch stage-7-ai)
Without keys (default):
1. /actions → open an action → "Why this action?". Expect "Plain summary (no AI)" with 3 numbered sources linking to the PDFs and page numbers.
2. /bill → "Try the demo bill". Expect fields with confidence; "amount inr … 62% sure" asked as a question. Edit if needed → "These are correct" → "Saved 128 kWh as a measured reading for 2026-10". Footprint shows Electricity MEASURED 128 kWh. Then Reset demo data.
3. /bill "Upload a photo" is disabled with the reason shown.
4. /campus/plan and /history show "Unusual months (statistics)".
5. /campus/iot: 15 ESP32 + sensors + 4 soldering irons at 30% for 3 h. Room bars (AC, fans, lights) dwarf the bench; tap a bar for its formula.
With keys (team only): set AI_ENABLED=1 and GEMINI_API_KEY in the server environment, restart, repeat 1–2 with a real bill photo. The label should say "Written by Gemini…". Then run app/ai/eval_bills.py on at least 5 real bills from different states and record the printed hit rate.
## Stage 8 (organization mode, branch stage-8-org)
1. Nav → Organization. Expect SAMPLE banner, the boundary note, total 359.28 t for Nov 2025 – Oct 2026, target card "4.0% lower than the baseline: 27% of the 15% target".
2. By facility: Training campus 136.81 t (same as Campus mode), Pune office 131.12 t, Bengaluru office 91.34 t. By scope and by category add up to the total.
3. Year on year table: Pune and Bengaluru lower; Training campus unchanged (annual prediction, no history).
4. Open Pune office: 12 monthly bars, scope split (1: 11.26 t, 2: 88.02 t, 3: 31.84 t), activities with badges, commute assumptions, office actions ranked with ₹ and effort. Tap a figure → formula (commuting shows "120 staff × 0.25 share × 11 km × 2 × 22 working days").
5. Open Training campus: link to Campus mode, reused bill check and planner summary.
6. Organization → "compare two facilities": Pune 1.09 t vs Bengaluru 1.14 t per employee, scope and category pairs with a colour key.
7. /methodology lists the boundary caveat; /report has section 4 "Organization" with facility × scope table and the boundary; CSV has rows with mode "organization", a facility column and scope.
8. Reset demo data restores the organisation too.
## Redesign (branch redesign)
1. Open the app signed out: the sign-in screen. `/api/campus`, `/api/org`, `/api/me/dashboard` return 401.
2. Sign in to Personal as student@personal-demo.test (docs/DEMO_ACCOUNTS.md). Home: SAMPLE banner, Daily | Weekly | Monthly, today's footprint with range, baseline comparison and data confidence; four category tiles with status (From routes, Pro-rated, Predicted, Measured…).
3. Daily targets: pick 3 (fewer is refused), Set; tick one: the check animates and "+N EcoPoints" pops; the garden card's points count up.
4. Travel tile on Daily: today's routes; Confirm, Went differently (one tap per mode) and Didn't go; the footprint recomputes.
5. Inputs: electricity for a month that already has one → "Replace it?"; the same LPG refill date twice → refused; PNG saved with "CO2 not calculated"; Travel routes: add a route with walk + metro legs, weekdays, an exception.
6. What-if: "Bus instead of motor trips" → savings, %, line chart (dashed baseline, solid proposed), assumptions and table.
7. Switch to Campus as the student: "Join your campus" (no campus data). A @gmail email cannot join; a wrong code is refused.
8. Sign in to Campus as admin@campus-demo.test: dashboard (136.8 t, buildings, predicted vs bills, anomaly note), Transport (3 routes; per bus / ride / passenger-km; scenario), Edit routes (admin only). As member@campus-demo.test, saving is refused (403).
9. Organization as admin@org-demo.test: overview 359.28 t (unchanged), Fleet & commuting (shuttle, commuting note), Reports shows only the organisation section.
10. Phone width (375 px) and dark mode: no horizontal scroll on any page.
## Email bill import (n8n)
1. Settings → Email bill import → Create token (shown once). Status "Connected".
2. `curl -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"billing_period_start":"2026-09-29","billing_period_end":"2026-10-28","consumption_kwh":134,"bill_amount":1072,"source_ref":"m1"}' localhost:8000/api/ingest/electricity-bill` → pending_review; again → duplicate; without the header → 401.
3. Home shows "1 bill imported from email"; confirm → "already has … Replace it?" for a month with a reading → Replace → saved; Inputs shows Measured + "Imported · email import (n8n)". Reset demo data afterwards.
