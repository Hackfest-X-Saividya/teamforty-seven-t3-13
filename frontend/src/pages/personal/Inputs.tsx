import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { api, me } from "../../api";
import { ProvenanceBadge, QualityFlag } from "../../components/Badges";
import { Icon } from "../../components/Icon";
import { MODE_DEFAULT, legsText } from "../../components/RoutesToday";
import { Kicker, PageTitle, btnGhost, btnPrimary, isoDay } from "../../components/kit";
import { kg, monthLabel } from "../../format";
import type { Factor, InputsResponse, Leg, Provenance, Route, RouteBook } from "../../types";
import { field, label } from "../Login";

const SECTIONS = [
  { id: "electricity", label: "Electricity", icon: "bolt", hint: "Bills and meter readings" },
  { id: "gas", label: "Cooking gas", icon: "flame", hint: "LPG refills, PNG bills" },
  { id: "travel", label: "Travel routes", icon: "route", hint: "Recurring journeys" },
  { id: "waste", label: "Waste", icon: "leaf", hint: "Estimates or weighed" },
  { id: "records", label: "All records", icon: "book", hint: "Review and correct" },
];
const thisMonth = () => isoDay(new Date()).slice(0, 7);
const PREFIX: Record<string, string> = { two_wheeler: "twowheeler_", car: "car_", cab: "car_", auto: "auto_", bus: "bus_", metro: "metro_" };
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Msg({ m }: { m: { ok?: string; err?: string } }) {
  if (m.ok) return <p role="status" className="text-sm text-accent">{m.ok}</p>;
  if (m.err) return <p role="alert" className="text-sm text-warn">{m.err}</p>;
  return null;
}

function ProvSelect({ value, onChange, id, options }: { value: Provenance; onChange: (p: Provenance) => void; id: string; options?: Provenance[] }) {
  const text: Record<Provenance, string> = { measured: "Measured (bill or meter)", entered: "Entered (my own figure)", assumed: "Estimate" };
  return (
    <select id={id} className={field} value={value} onChange={(e) => onChange(e.target.value as Provenance)}>
      {(options ?? ["measured", "entered", "assumed"]).map((p) => <option key={p} value={p}>{text[p]}</option>)}
    </select>
  );
}

function Panel({ title, kicker, children, aside }: { title: string; kicker: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="surface rise rounded-3xl p-5 sm:p-7">
      <Kicker>{kicker}</Kicker>
      <h2 className="mt-1 font-serif text-2xl">{title}</h2>
      {aside && <div className="mt-1 text-sm text-muted">{aside}</div>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

// ---------- electricity ----------
function Electricity({ data, reload }: { data: InputsResponse; reload: () => void }) {
  const [period, setPeriod] = useState(thisMonth());
  const [kwh, setKwh] = useState("");
  const [amt, setAmt] = useState("");
  const [prov, setProv] = useState<Provenance>("measured");
  const [m, setM] = useState<{ ok?: string; err?: string; confirm?: boolean }>({});
  const submit = (replace = false) => {
    setM({});
    me.addElectricity({ period, kwh: Number(kwh), provenance: prov, bill_amount_inr: amt ? Number(amt) : null, replace })
      .then(() => { setM({ ok: `Saved ${kwh} kWh for ${monthLabel(period)}.` }); setKwh(""); setAmt(""); reload(); })
      .catch((e: Error) => setM({ err: e.message, confirm: e.message.includes("Replace") }));
  };
  const rows = data.months.filter((x) => x.inputs.electricity).slice(0, 6);
  return (
    <Panel kicker="Inputs" title="Electricity" aside="Units (kWh) from your bill or meter. The amount in ₹ is kept for context only; it never changes the CO₂ maths.">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={label} htmlFor="e-p">Bill month</label><input id="e-p" type="month" className={field} value={period} onChange={(e) => setPeriod(e.target.value)} /></div>
        <div><label className={label} htmlFor="e-k">Units used (kWh)</label><input id="e-k" type="number" min={0} inputMode="decimal" className={field} value={kwh} onChange={(e) => setKwh(e.target.value)} /></div>
        <div><label className={label} htmlFor="e-a">Bill amount ₹ (optional)</label><input id="e-a" type="number" min={0} className={field} value={amt} onChange={(e) => setAmt(e.target.value)} /></div>
        <div><label className={label} htmlFor="e-s">Where the number comes from</label><ProvSelect id="e-s" value={prov} onChange={setProv} /></div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className={btnPrimary} disabled={!kwh || Number(kwh) < 0} onClick={() => submit(false)}>Save reading</button>
        {m.confirm && <button className={btnGhost} onClick={() => submit(true)}>Yes, replace it</button>}
        <Link to="/bill" className={btnGhost}><Icon name="scan" size={16} /> Scan a bill photo</Link>
      </div>
      <div className="mt-3"><Msg m={m} /></div>
      <p className="mt-2 text-xs text-muted">Bill scan is optional and needs the AI feature switched on by the team; the photo is discarded after reading and you confirm every field.</p>
      {rows.length > 0 && (
        <table className="mt-6 w-full text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="py-1 font-normal">Month</th><th className="font-normal">kWh</th><th className="font-normal">Source</th><th /></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.period} className="border-t border-line">
              <td className="py-2">{monthLabel(r.period)}{r.is_sample && <span className="ml-2 text-[10px] text-warn">SAMPLE</span>}</td>
              <td className="tabular-nums">{r.inputs.electricity!.kwh}</td>
              <td><span className="flex flex-wrap items-center gap-1.5"><ProvenanceBadge p={r.inputs.electricity!.provenance} />
                {r.inputs.electricity!.source && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">Imported · {r.inputs.electricity!.source}</span>}</span></td>
              <td className="text-right"><button className="text-xs text-muted hover:text-warn" onClick={() => me.remove({ period: r.period, field: "electricity" }).then(reload)}>Remove</button></td>
            </tr>))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

// ---------- cooking gas ----------
function Gas({ data, reload }: { data: InputsResponse; reload: () => void }) {
  const [day, setDay] = useState(isoDay(new Date()));
  const [lpg, setLpg] = useState("");
  const [lprov, setLprov] = useState<Provenance>("entered");
  const [period, setPeriod] = useState(thisMonth());
  const [scm, setScm] = useState("");
  const [m1, setM1] = useState<{ ok?: string; err?: string }>({});
  const [m2, setM2] = useState<{ ok?: string; err?: string; confirm?: boolean }>({});
  const refills = data.months.flatMap((r) => r.inputs.fuels.filter((f) => f.factor_id === "fuel_lpg").map((f) => ({ ...f, period: r.period, sample: r.is_sample })));
  const savePng = (replace = false) => me.addPng({ period, scm: Number(scm), provenance: "measured", replace })
    .then(() => { setM2({ ok: `Saved ${scm} SCM for ${monthLabel(period)}.` }); setScm(""); reload(); })
    .catch((e: Error) => setM2({ err: e.message, confirm: e.message.includes("Replace") }));
  return (
    <Panel kicker="Inputs" title="Cooking gas">
      <h3 className="font-medium">LPG refill</h3>
      <p className="mt-1 text-sm text-muted">Enter the net kg on the receipt. A refill is counted in the month you bought it; the same date twice is refused.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div><label className={label} htmlFor="l-d">Refill date</label><input id="l-d" type="date" className={field} value={day} onChange={(e) => setDay(e.target.value)} /></div>
        <div><label className={label} htmlFor="l-k">Net LPG (kg)</label><input id="l-k" type="number" min={0} step="0.1" className={field} value={lpg} onChange={(e) => setLpg(e.target.value)} /></div>
        <div><label className={label} htmlFor="l-s">Source</label><ProvSelect id="l-s" value={lprov} onChange={setLprov} options={["measured", "entered"]} /></div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className={btnPrimary} disabled={!lpg} onClick={() => me.addLpg({ day, kg: Number(lpg), provenance: lprov })
          .then(() => { setM1({ ok: `Refill of ${lpg} kg saved.` }); setLpg(""); reload(); }).catch((e: Error) => setM1({ err: e.message }))}>Save refill</button>
        <Msg m={m1} />
      </div>
      {refills.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">{refills.slice(0, 8).map((f) => (
          <li key={f.period + f.id} className="flex items-center justify-between border-t border-line py-2">
            <span>{f.id.startsWith("lpg-refill-") ? `Refill ${f.id.slice(11)}` : `${monthLabel(f.period)} (monthly total)`}{f.sample && <span className="ml-2 text-[10px] text-warn">SAMPLE</span>}</span>
            <span className="flex items-center gap-3"><span className="tabular-nums">{f.quantity} kg</span><ProvenanceBadge p={f.provenance} />
              <button className="text-xs text-muted hover:text-warn" onClick={() => me.remove({ period: f.period, field: "fuel", fuel_id: f.id }).then(reload)}>Remove</button></span>
          </li>))}
        </ul>
      )}
      <div className="hairline my-8" />
      <h3 className="font-medium">PNG (piped gas) bill</h3>
      <p className="mt-1 text-sm text-muted">{data.png_note}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div><label className={label} htmlFor="p-p">Bill month</label><input id="p-p" type="month" className={field} value={period} onChange={(e) => setPeriod(e.target.value)} /></div>
        <div><label className={label} htmlFor="p-s">Gas used (SCM)</label><input id="p-s" type="number" min={0} step="0.1" className={field} value={scm} onChange={(e) => setScm(e.target.value)} /></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className={btnPrimary} disabled={!scm} onClick={() => savePng(false)}>Save PNG reading</button>
        {m2.confirm && <button className={btnGhost} onClick={() => savePng(true)}>Yes, replace it</button>}
        <Msg m={m2} />
      </div>
      {data.png.length > 0 && <p className="mt-3 text-sm text-muted">Recorded: {data.png.map((p) => `${monthLabel(p.period)} ${p.scm} SCM`).join(" · ")}</p>}
    </Panel>
  );
}

// ---------- waste ----------
function Waste({ data, reload }: { data: InputsResponse; reload: () => void }) {
  const [period, setPeriod] = useState(thisMonth());
  const [w, setW] = useState("");
  const [prov, setProv] = useState<Provenance>("assumed");
  const [m, setM] = useState<{ ok?: string; err?: string }>({});
  const rows = data.months.filter((x) => x.inputs.waste).slice(0, 6);
  return (
    <Panel kicker="Inputs" title="Waste" aside="Household waste that goes to the landfill bin. Weigh it for a week if you can (mark it measured); otherwise an estimate is fine and is labelled as one.">
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={label} htmlFor="w-p">Month</label><input id="w-p" type="month" className={field} value={period} onChange={(e) => setPeriod(e.target.value)} /></div>
        <div><label className={label} htmlFor="w-k">Waste (kg / month)</label><input id="w-k" type="number" min={0} className={field} value={w} onChange={(e) => setW(e.target.value)} /></div>
        <div><label className={label} htmlFor="w-s">Source</label><ProvSelect id="w-s" value={prov} onChange={setProv} /></div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button className={btnPrimary} disabled={!w} onClick={() => me.addWaste({ period, kg: Number(w), provenance: prov })
          .then(() => { setM({ ok: `Saved ${w} kg for ${monthLabel(period)}.` }); setW(""); reload(); }).catch((e: Error) => setM({ err: e.message }))}>Save</button>
        <Msg m={m} />
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted"><QualityFlag q="unverified" /> The landfill factor is a UK figure (no Indian one found), so waste is flagged.</p>
      {rows.length > 0 && <p className="mt-4 text-sm text-muted">{rows.map((r) => `${monthLabel(r.period)} ${r.inputs.waste!.kg} kg (${r.inputs.waste!.provenance === "assumed" ? "estimate" : r.inputs.waste!.provenance})`).join(" · ")}</p>}
    </Panel>
  );
}

// ---------- travel routes ----------
function LegRow({ leg, factors, onChange, onRemove }: { leg: Leg; factors: Factor[]; onChange: (l: Leg) => void; onRemove?: () => void }) {
  const classes = PREFIX[leg.mode] ? factors.filter((f) => f.id.startsWith(PREFIX[leg.mode])) : [];
  return (
    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-panel-2/60 p-3 sm:grid-cols-[1fr_1.6fr_.7fr_.7fr_auto]">
      <select aria-label="Mode" className={field} value={leg.mode} onChange={(e) => onChange({ ...leg, mode: e.target.value, factor_id: MODE_DEFAULT[e.target.value].factor_id })}>
        {Object.entries(MODE_DEFAULT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      {classes.length > 1 ? (
        <select aria-label="Vehicle type" className={field} value={leg.factor_id ?? ""} onChange={(e) => onChange({ ...leg, factor_id: e.target.value })}>
          {classes.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      ) : <span className="self-center text-xs text-muted">{leg.mode === "walk" || leg.mode === "cycle" ? "No fuel burned: counts as zero" : classes[0]?.label}</span>}
      <label className="block"><span className="sr-only">Distance km</span>
        <input type="number" min={0} step="0.1" className={field} value={leg.km} onChange={(e) => onChange({ ...leg, km: Number(e.target.value) })} aria-label="Distance in km" /></label>
      {["car", "cab", "auto", "two_wheeler"].includes(leg.mode) ? (
        <input type="number" min={1} step="1" className={field} value={leg.occupancy ?? 1} onChange={(e) => onChange({ ...leg, occupancy: Math.max(1, Number(e.target.value)) })} aria-label="People sharing" title="People sharing the vehicle" />
      ) : <span />}
      {onRemove ? <button onClick={onRemove} aria-label="Remove leg" className="self-center text-muted hover:text-warn"><Icon name="trash" size={16} /></button> : <span />}
    </div>
  );
}

function RouteForm({ r, factors, onSave, onCancel }: { r: Route; factors: Factor[]; onSave: (r: Route) => void; onCancel: () => void }) {
  const [x, setX] = useState<Route>(r);
  const [exc, setExc] = useState("");
  const setLeg = (which: "outbound" | "return_legs", i: number, l: Leg) => {
    const arr = [...(x[which] ?? [])]; arr[i] = l; setX({ ...x, [which]: arr });
  };
  return (
    <div className="rise space-y-4 rounded-3xl border border-accent/40 bg-panel p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className={label} htmlFor="r-n">Route name</label><input id="r-n" className={field} value={x.name} onChange={(e) => setX({ ...x, name: e.target.value })} /></div>
        <div><label className={label} htmlFor="r-o">From</label><input id="r-o" className={field} value={x.origin ?? ""} onChange={(e) => setX({ ...x, origin: e.target.value, name: x.name || `${e.target.value} → ${x.destination ?? ""}` })} /></div>
        <div><label className={label} htmlFor="r-d">To</label><input id="r-d" className={field} value={x.destination ?? ""} onChange={(e) => setX({ ...x, destination: e.target.value })} /></div>
      </div>
      <div>
        <p className={label}>Outbound legs (mode · vehicle · km · people sharing)</p>
        <div className="space-y-2">
          {x.outbound.map((l, i) => <LegRow key={i} leg={l} factors={factors} onChange={(nl) => setLeg("outbound", i, nl)}
            onRemove={x.outbound.length > 1 ? () => setX({ ...x, outbound: x.outbound.filter((_, k) => k !== i) }) : undefined} />)}
        </div>
        <button onClick={() => setX({ ...x, outbound: [...x.outbound, { mode: "walk", factor_id: null, km: 0.5 }] })} className="mt-2 text-sm text-accent">+ Add a leg (e.g. walk to the metro)</button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={x.return_legs != null} onChange={(e) => setX({ ...x, return_legs: e.target.checked ? [...x.outbound].reverse() : null })} />
        The way back is different
      </label>
      {x.return_legs && (
        <div className="space-y-2">{x.return_legs.map((l, i) => <LegRow key={i} leg={l} factors={factors} onChange={(nl) => setLeg("return_legs", i, nl)}
          onRemove={x.return_legs!.length > 1 ? () => setX({ ...x, return_legs: x.return_legs!.filter((_, k) => k !== i) }) : undefined} />)}
          <button onClick={() => setX({ ...x, return_legs: [...x.return_legs!, { mode: "walk", factor_id: null, km: 0.5 }] })} className="text-sm text-accent">+ Add a leg</button></div>
      )}
      <div>
        <p className={label}>Days</p>
        <div className="flex flex-wrap gap-1.5">{WEEK.map((w, i) => {
          const on = x.weekdays.includes(i);
          return <button key={w} aria-pressed={on} onClick={() => setX({ ...x, weekdays: on ? x.weekdays.filter((k) => k !== i) : [...x.weekdays, i].sort() })}
            className={`h-9 w-11 rounded-full text-sm transition ${on ? "bg-cta text-cta-ink" : "bg-panel-2 text-muted hover:text-text"}`}>{w}</button>;
        })}</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className={label} htmlFor="r-f">How often</label>
          <select id="r-f" className={field} value={x.frequency ?? "weekly"} onChange={(e) => setX({ ...x, frequency: e.target.value as Route["frequency"] })}>
            <option value="weekly">Every week</option><option value="alternate_weeks">Every other week</option></select></div>
        <div><label className={label} htmlFor="r-e">Cancelled classes / exceptions</label>
          <div className="flex gap-2"><input id="r-e" type="date" className={field} value={exc} onChange={(e) => setExc(e.target.value)} />
            <button className={btnGhost} disabled={!exc} onClick={() => { setX({ ...x, exceptions: [...new Set([...x.exceptions, exc])].sort() }); setExc(""); }}>Add</button></div>
          {x.exceptions.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1.5 text-xs">{x.exceptions.map((d) => (
            <button key={d} onClick={() => setX({ ...x, exceptions: x.exceptions.filter((k) => k !== d) })} className="rounded-full bg-panel-2 px-2 py-0.5 hover:text-warn">{d} ✕</button>))}</p>}
        </div>
      </div>
      <div className="flex gap-3">
        <button className={btnPrimary} disabled={!x.name || !x.weekdays.length} onClick={() => onSave(x)}>Save route</button>
        <button className={btnGhost} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Travel() {
  const [book, setBook] = useState<RouteBook | null>(null);
  const [factors, setFactors] = useState<Factor[]>([]);
  const [editing, setEditing] = useState<Route | null>(null);
  const [hol, setHol] = useState("");
  const [m, setM] = useState<{ ok?: string; err?: string }>({});
  useEffect(() => { me.routes().then(setBook).catch((e: Error) => setM({ err: e.message })); api.factors().then((x) => setFactors(x.factors)); }, []);
  const save = (b: RouteBook, note: string) => me.saveRoutes(b).then(() => { setBook(b); setEditing(null); setM({ ok: note }); }).catch((e: Error) => setM({ err: e.message }));
  if (!book) return <div className="h-64 animate-pulse rounded-3xl bg-panel-2" />;
  return (
    <Panel kicker="Inputs" title="Common routes" aside="Your recurring journeys, like Home → University. Each scheduled day appears on Home as an expected journey you can confirm, correct in one tap, or mark not taken. No GPS: location tracking could be an optional integration later, never a requirement.">
      <div className="space-y-3">
        {book.routes.map((r) => editing?.id === r.id ? (
          <RouteForm key={r.id} r={editing} factors={factors} onCancel={() => setEditing(null)}
            onSave={(nr) => save({ ...book, routes: book.routes.map((k) => (k.id === nr.id ? nr : k)) }, `Saved ${nr.name}.`)} />
        ) : (
          <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><Icon name="route" size={17} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{r.name}</p>
              <p className="text-xs text-muted">{legsText(r.outbound)} · {r.weekdays.map((d) => WEEK[d]).join(", ")}{r.frequency === "alternate_weeks" ? " · every other week" : ""}{r.exceptions.length ? ` · ${r.exceptions.length} exception(s)` : ""}</p>
            </div>
            <button className="text-sm text-accent" onClick={() => setEditing(r)}>Edit</button>
            <button className="text-sm text-muted hover:text-warn" onClick={() => save({ ...book, routes: book.routes.filter((k) => k.id !== r.id) }, `Removed ${r.name}.`)}>Remove</button>
          </div>
        ))}
        {editing && !book.routes.some((r) => r.id === editing.id) && (
          <RouteForm r={editing} factors={factors} onCancel={() => setEditing(null)} onSave={(nr) => save({ ...book, routes: [...book.routes, nr] }, `Added ${nr.name}.`)} />
        )}
        {!editing && (
          <button className={btnPrimary} onClick={() => setEditing({ id: `route_${Date.now()}`, name: "", origin: "Home", destination: "", weekdays: [0, 1, 2, 3, 4], exceptions: [], frequency: "weekly",
            outbound: [{ mode: "bus", factor_id: "bus_intracity", km: 5 }], return_legs: null })}><Icon name="plus" size={16} /> Add a route</button>
        )}
      </div>
      <div className="hairline my-7" />
      <h3 className="font-medium">Holidays</h3>
      <p className="mt-1 text-sm text-muted">No route runs on these days.</p>
      <div className="mt-3 flex max-w-sm gap-2">
        <input type="date" aria-label="Holiday date" className={field} value={hol} onChange={(e) => setHol(e.target.value)} />
        <button className={btnGhost} disabled={!hol} onClick={() => { save({ ...book, holidays: [...new Set([...book.holidays, hol])].sort() }, "Holiday added."); setHol(""); }}>Add</button>
      </div>
      {book.holidays.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5 text-xs">{book.holidays.map((d) => (
        <button key={d} onClick={() => save({ ...book, holidays: book.holidays.filter((k) => k !== d) }, "Holiday removed.")} className="rounded-full bg-panel-2 px-2 py-0.5 hover:text-warn">{d} ✕</button>))}</p>}
      <div className="mt-4"><Msg m={m} /></div>
    </Panel>
  );
}

// ---------- all records ----------
function Records({ data }: { data: InputsResponse }) {
  if (!data.months.length) return <Panel kicker="Inputs" title="All records"><p className="text-sm text-muted">Nothing recorded yet.</p></Panel>;
  return (
    <Panel kicker="Inputs" title="All records" aside="Every month you have recorded, with each line's formula and source. Measured, entered and estimated values are labelled.">
      <div className="space-y-4">
        {data.months.map((mo) => (
          <details key={mo.period} className="group rounded-2xl border border-line p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <span className="font-medium">{monthLabel(mo.period)}{mo.is_sample && <span className="ml-2 text-[10px] text-warn">SAMPLE</span>}</span>
              <span className="tabular-nums text-sm text-muted">{kg(mo.total_kg)} <Icon name="chevron" size={14} className="inline transition group-open:rotate-90" /></span>
            </summary>
            <ul className="mt-3 space-y-2 text-sm">{mo.lines.map((l) => (
              <li key={l.id} className="border-t border-line pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2">{l.id.replace(/_/g, " ")} <ProvenanceBadge p={l.provenance} /> <QualityFlag q={l.quality} /></span><span className="tabular-nums">{kg(l.kg)}</span></div>
                <p className="mt-1 font-mono text-xs text-muted break-words">{l.formula}</p>
                <a href={l.url} target="_blank" rel="noreferrer" className="text-xs text-accent underline">{l.source}</a>
              </li>))}
            </ul>
          </details>
        ))}
      </div>
    </Panel>
  );
}

export default function Inputs() {
  const { section = "electricity" } = useParams();
  const [data, setData] = useState<InputsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const reload = useCallback(() => { me.inputs().then(setData).catch((e: Error) => setErr(e.message)); }, []);
  useEffect(reload, [reload]);
  return (
    <main className="px-4 pb-24 sm:px-8">
      <PageTitle kicker="Personal" title="Inputs">Add what you have. Anything you skip is estimated and labelled as such; every record can be corrected or removed.</PageTitle>
      <div className="mt-8 grid gap-6 lg:grid-cols-[230px_1fr]">
        <nav aria-label="Input sections" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:px-0">
          {SECTIONS.map((s) => (
            <NavLink key={s.id} to={`/inputs/${s.id}`} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-3 transition ${
              isActive || (section === s.id) ? "bg-panel shadow-[var(--shadow-soft)] ring-1 ring-line" : "text-muted hover:bg-panel/60 hover:text-text"}`}>
              <span className={`grid h-8 w-8 place-items-center rounded-xl ${section === s.id ? "bg-accent text-ink" : "bg-panel-2"}`}><Icon name={s.icon} size={16} /></span>
              <span><span className="block text-sm font-medium">{s.label}</span><span className="hidden text-xs text-muted lg:block">{s.hint}</span></span>
            </NavLink>
          ))}
        </nav>
        <div>
          {err && <p role="alert" className="text-warn">Could not load your inputs: {err}</p>}
          {!data && !err && <div className="h-72 animate-pulse rounded-3xl bg-panel-2" />}
          {data && section === "electricity" && <Electricity data={data} reload={reload} />}
          {data && section === "gas" && <Gas data={data} reload={reload} />}
          {section === "travel" && <Travel />}
          {data && section === "waste" && <Waste data={data} reload={reload} />}
          {data && section === "records" && <Records data={data} />}
        </div>
      </div>
    </main>
  );
}
