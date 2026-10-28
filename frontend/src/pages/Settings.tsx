import { useState } from "react";
import { Link } from "react-router-dom";
import { me } from "../api";
import { useAuth } from "../auth";
import { Kicker, PageTitle, btnGhost } from "../components/kit";
import type { Mode } from "../types";
import JoinInstitution from "./JoinInstitution";
import { EmailImportSettings } from "../components/EmailImportSettings";

export default function Settings({ mode }: { mode: Mode }) {
  const { user, signOut, refresh } = useAuth();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const m = mode === "personal" ? null : user.memberships[mode];
  const act = (label: string, fn: () => Promise<unknown>, confirmText: string) => {
    if (!confirm(confirmText)) return;
    setBusy(true); setMsg(null);
    fn().then(() => { setMsg(`${label} done.`); refresh(); }).catch((e: Error) => setMsg(`${label} failed: ${e.message}`)).finally(() => setBusy(false));
  };
  return (
    <main className="px-4 pb-24 sm:px-8">
      <PageTitle kicker={mode === "personal" ? "Personal" : mode === "campus" ? "Campus" : "Organization"} title="Settings" />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="surface rounded-[28px] p-6">
          <Kicker>Account</Kicker>
          <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Name</dt><dd>{user.name}</dd>
            <dt className="text-muted">Email</dt><dd className="break-all">{user.email}</dd>
            {(["campus", "organization"] as const).map((k) => (
              <div key={k} className="contents"><dt className="capitalize text-muted">{k}</dt>
                <dd>{user.memberships[k] ? `${user.memberships[k]!.institution_name} · ${user.memberships[k]!.role}` : "not joined"}</dd></div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={signOut} className={btnGhost}>Sign out</button>
            <Link to="/methodology" className={btnGhost}>How we calculate</Link>
          </div>
        </section>

        {mode === "personal" && (
          <section className="surface rounded-[28px] p-6">
            <Kicker>Your data</Kicker>
            <p className="mt-3 text-sm text-muted">We store only what you enter: monthly bills, refills, routes and targets. No GPS, no bank linking.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button disabled={busy} className={btnGhost} onClick={() => act("Load sample data", me.loadSample, "Fill your empty account with sample months and routes (marked SAMPLE)?")}>Load sample data</button>
              <button disabled={busy} className={`${btnGhost} hover:border-warn hover:text-warn`} onClick={() => act("Clear", me.clear, "Delete all your months, routes, journeys and targets? This cannot be undone.")}>Clear my data</button>
            </div>
          </section>
        )}

        {mode === "personal" && <EmailImportSettings />}

        {mode !== "personal" && m && (
          <section className="surface rounded-[28px] p-6">
            <Kicker>{m.institution_name}</Kicker>
            <p className="mt-3 text-sm text-muted">{m.role === "admin" ? "You are an administrator: you can edit rooms, measured wattages and transport." : "You are a verified member: you can view and simulate; administrators make changes."}</p>
            {m.is_sample && <p className="mt-2 text-xs text-warn">This is a SAMPLE, fictional institution with made-up data.</p>}
            {m.role === "admin" && m.is_sample && (
              <button disabled={busy} className={`${btnGhost} mt-5`} onClick={() => act("Reset", () => fetch("/api/demo/reset", { method: "POST" }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); }),
                "Reset the sample institution's data (rooms, measured wattages, transport) to the original sample?")}>Reset sample data</button>
            )}
          </section>
        )}
      </div>
      {msg && <p role="status" className="mt-4 text-sm text-muted">{msg}</p>}
      {mode !== "personal" && !m && <JoinInstitution kind={mode} />}
    </main>
  );
}
