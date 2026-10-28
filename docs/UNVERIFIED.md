# Unverified inputs

Everything here is seeded as `quality: "unverified"` (or labelled "illustrative"), shows a visible flag in the UI, and stays that way until the team approves a change. Proposals list the exact source and figure; nothing has been switched.

| Item | Value in app | Status | Proposal (awaiting team) |
|---|---|---|---|
| LPG (`fuel_lpg`) | 2.98 kg CO2/kg | from memory (brief 6.4) | **2.985 kg CO2/kg, derived.** IPCC 2006 Guidelines Vol 2 Ch 1, Table 1.4 LPG default 63,100 kg CO2/TJ × Table 1.2 NCV 47.3 TJ/Gg = 2,984,630 kg/Gg. Opened: https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/2_Volume2/V2_1_Ch1_Introduction.pdf |
| Metro (`metro_india`) | 0.024 kg CO2e/passenger-km | sourced but boundary differs | OECD/ITF 2023 Indian LCA, p.32: 24 gCO2e/pkm (BEV metro, Intended Policy Scenario, 6,000 phpdt). Life-cycle incl. construction, unlike our operation-only factors. A better match would be operational kWh per pkm × CEA grid factor, but no sourced kWh/pkm was found. https://www.oecd.org/content/dam/oecd/en/publications/reports/2023/08/life-cycle-assessment-of-passenger-transport_9e2ebe5e/2d11e416-en.pdf |
| Waste (`waste_household_landfill`) | 0.497 kg CO2e/kg | sourced but UK | UK DESNZ 2025 condensed set, Waste disposal, Refuse / household residual waste / landfill = 497.24244 kg CO2e per tonne. No Indian national factor found. https://assets.publishing.service.gov.uk/media/6846a4e6d25e6f6afd4c0180/ghg-conversion-factors-2025-condensed-set.xlsx |
| Uncertainty bands | measured 5%, entered 10%, assumed 30%; official 5%, derived 15%, unverified 40% | illustrative placeholders (brief 6.5) | none |
| Appliance wattages, AC duty cycle | stage 3 | not yet seeded | |
| ₹ per kWh tariff | stage 2 | not yet seeded | |
| Action capex, lifetime, savings | stage 2 | not yet seeded | |
| Solar | not yet used | | |

## Sourced, not shipped

- **Grid FY 2024-25 = 0.710 kg CO2/kWh.** CEA v22 (Aug 2026) Annexure I: 1,235.96 Mt / 1,740.54 BU = 0.710. The brief says "do not ship" because secondary sites disagreed; this is the primary source. Shipping it needs a team yes.

## Other things checked

- CEA v22 Table S confirms 0.675 for FY 2025-26 (Annexure I prints 1,189.29 Mt for that year, Table 3 prints 1,189.04 Mt; both give 0.675).
- Metro sources not used: UNEP-CCC 2014 Delhi Metro case study (~61 g CO2e/pkm using an old 0.943 kg/kWh grid factor), DMRC press claims (no method given).
