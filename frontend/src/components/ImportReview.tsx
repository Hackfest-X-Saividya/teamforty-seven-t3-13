import { useEffect, useState } from "react";
import { imports, type ImportedBill } from "../api";
import { Icon } from "./Icon";
import { btnGhost, btnPrimary } from "./kit";
import { field, label } from "../pages/Login";

type Draft = { period_start: string; period_end: string; kwh: string; amount_inr: string };

function Row({ b, onDone }: { b: ImportedBill; onDone: (msg: string) => void }) {
  const [d, setD] = useState<Draft>({ period_start: b.period_start, period_end: b.period_end, kwh: b.kwh?.toString() ?? "", amount_inr: b.amount_inr?.toString() ?? "" });
  const [err, setErr] = useState<{ text: string; replace?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = (replace = false) => {
    setBusy(true); setErr(null);
    imports.confirm(b.id, { period_start: d.period_start, period_end: d.period_end, kwh: Number(d.kwh), amount_inr: d.amount_inr ? Number(d.amount_inr) : null, replace })
      .then((r) => onDone(`Saved ${d.kwh} kWh as a measured reading for ${r.saved_period}.`))
      .catch((e: Error) => setErr({ text: e.message, replace: e.message.includes("Replace") }))
      .finally(() => setBusy(false));
  };
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.value });
  return (
    <li className="rounded-2xl border border-line bg-panel p-4">
      <p className="text-sm"><span className="font-medium">{b.provider || "Electricity bill"}</span>
        <span className="text-muted"> · from {b.source_label}, {new Date(b.received_at * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label><span className={label}>From</span><input type="date" className={field} value={d.period_start} onChange={set("period_start")} /></label>
        <label><span className={label}>To</span><input type="date" className={field} value={d.period_end} onChange={set("period_end")} /></label>
        <label><span className={label}>Units (kWh)</span><input type="number" min={0} className={field} value={d.kwh} onChange={set("kwh")} /></label>
        <label><span className={label}>Amount ₹</span><input type="number" min={0} className={field} value={d.amount_inr} onChange={set("amount_inr")} /></label>
      </div>
      {b.issues.length > 0 && <ul className="mt-2 space-y-0.5 text-xs text-warn">{b.issues.map((i) => <li key={i}>Check: {i}</li>)}</ul>}
      {err && <p role="alert" className="mt-2 text-sm text-warn">{err.text}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btnPrimary} disabled={busy || !d.kwh || !d.period_start || !d.period_end} onClick={() => confirm(false)}><Icon name="check" size={15} /> These are correct</button>
        {err?.replace && <button className={btnGhost} disabled={busy} onClick={() => confirm(true)}>Replace that month</button>}
        <button className={btnGhost} disabled={busy} onClick={() => imports.reject(b.id).then(() => onDone("Import discarded."))}>Discard</button>
      </div>
    </li>
  );
}

/** Bills read from email by the team's n8n workflow. They count only after the user confirms the fields. */
export function ImportReview({ onSaved }: { onSaved: () => void }) {
  const [list, setList] = useState<ImportedBill[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const load = () => imports.pending().then((r) => setList(r.imports)).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  if (!list.length && !msg) return null;
  return (
    <section className="surface rise mt-5 rounded-[28px] p-5 sm:p-6" aria-labelledby="imports-title">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><Icon name="scan" size={17} /></span>
        <div>
          <h2 id="imports-title" className="font-serif text-xl">{list.length ? `${list.length} bill${list.length > 1 ? "s" : ""} imported from email` : "Imported bills"}</h2>
          <p className="text-xs text-muted">Read automatically from your inbox. Check the numbers; they count only after you confirm.</p>
        </div>
      </div>
      {msg && <p role="status" className="mt-3 text-sm text-accent">{msg}</p>}
      <ul className="mt-4 space-y-3">{list.map((b) => <Row key={b.id} b={b} onDone={(m) => { setMsg(m); load(); onSaved(); }} />)}</ul>
    </section>
  );
}
