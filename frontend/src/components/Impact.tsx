import { useEffect, useState } from "react";
import { kg, monthLabel, pct } from "../format";
import { CountUp, Kicker } from "./kit";

interface Impact { has_data: boolean; is_sample: boolean; targets_completed: number; measured_months: number; months: number; note?: string;
  first_period?: string; last_period?: string; months_compared?: number; kwh_first?: number; kwh_last?: number; kwh_change_pct?: number;
  electricity_kg_first?: number; electricity_kg_last?: number; footprint_kg_first?: number; footprint_kg_last?: number; footprint_change_pct?: number }

const span = (s?: string) => (s ? s.split(" to ").map(monthLabel).join(" – ") : "");

/** What the user's own measured bills show changed (SDG 13 evidence), never an estimate dressed up as a saving. */
export function ImpactCard() {
  const [d, setD] = useState<Impact | null>(null);
  useEffect(() => { fetch("/api/me/impact").then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => undefined); }, []);
  if (!d) return null;
  if (!d.has_data) return (
    <section className="surface mt-6 rounded-[28px] p-5 text-sm text-muted sm:p-6"><Kicker>Observed change</Kicker>
      <p className="mt-2">{d.note} You have {d.measured_months} so far.</p></section>
  );
  const down = (d.kwh_change_pct ?? 0) <= 0;
  return (
    <section className="hero grain relative mt-6 overflow-hidden rounded-[28px] p-6 sm:p-7" aria-label="Observed change from your bills">
      <div className="relative grid gap-6 sm:grid-cols-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#d4b67a]">Observed on your bills</p>
          <p className="mt-2 font-serif text-5xl text-[#f6f0e1]"><CountUp value={Math.abs((d.kwh_change_pct ?? 0) * 100)} format={(x) => `${down ? "−" : "+"}${x.toFixed(0)}%`} /></p>
          <p className="text-sm text-[#c5d2c3]">electricity: {Math.round(d.kwh_first ?? 0)} → {Math.round(d.kwh_last ?? 0)} kWh a month</p>
        </div>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#d4b67a]">Whole footprint</p>
          <p className="mt-2 font-serif text-5xl text-[#f6f0e1]">{(d.footprint_change_pct ?? 0) <= 0 ? "−" : "+"}{pct(Math.abs(d.footprint_change_pct ?? 0))}</p>
          <p className="text-sm text-[#c5d2c3]">{kg(d.footprint_kg_first ?? 0)} → {kg(d.footprint_kg_last ?? 0)} a month</p>
        </div>
        <div className="rounded-2xl bg-black/15 p-4 text-[12.5px] leading-relaxed text-[#e9e3d2] ring-1 ring-white/10">
          Average of {span(d.first_period)} vs {span(d.last_period)} ({d.months_compared} months each), {d.measured_months} measured bills, {d.targets_completed} daily targets completed.
          <span className="mt-1.5 block text-[11px] text-[#a9bba9]">{d.note}{d.is_sample ? " SAMPLE data." : ""}</span>
        </div>
      </div>
    </section>
  );
}

const SDGS = [
  { n: "12", c: "#BF8B2E", t: "Responsible consumption", target: "12.8 information and awareness for sustainable lifestyles; 12.5 less waste",
    does: "Every figure shows its formula and cited source; waste is tracked daily with composting; bills and refills are read automatically.",
    measure: "Measured share of the footprint; monthly kWh, LPG kg and waste kg per person." },
  { n: "13", c: "#3F7E44", t: "Climate action", target: "13.3 education and capacity on climate mitigation",
    does: "Daily targets, what-ifs and an organisation boundary make mitigation choices concrete; the bill check ties actions to outcomes.",
    measure: "Observed change in measured bills and footprint (above), and claimed vs bill-confirmed savings." },
  { n: "7", c: "#FCC30B", t: "Affordable and clean energy", target: "7.3 energy efficiency",
    does: "Appliance check-ins, lab AC heat, campus budgets and heatmaps point to where electricity goes.",
    measure: "kWh per room, building, lab and facility against each month's bill." },
];

/** Honest SDG alignment: what the product does and what it can actually measure, not logos. */
export function SdgPanel() {
  return (
    <section className="mt-8" aria-labelledby="sdg-title">
      <h2 id="sdg-title" className="font-serif text-2xl">Sustainable Development Goals</h2>
      <p className="mt-1 text-sm text-muted">Where Carbon Aura contributes, and the number in the app that shows it. We report observed changes, not claimed savings.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {SDGS.map((s) => (
          <article key={s.n} className="surface rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl font-serif text-lg font-bold" style={{ background: s.c, color: s.n === "7" ? "#1C2420" : "#FFFFFF" }} aria-hidden>{s.n}</span>
              <div><p className="font-medium leading-tight">SDG {s.n}</p><p className="text-xs text-muted">{s.t}</p></div>
            </div>
            <p className="mt-3 text-xs font-semibold text-accent">{s.target}</p>
            <p className="mt-2 text-sm">{s.does}</p>
            <p className="mt-2 text-xs text-muted"><span className="font-semibold text-text">Measured by: </span>{s.measure}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
