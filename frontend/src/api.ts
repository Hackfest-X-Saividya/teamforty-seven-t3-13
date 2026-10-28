import type { Dashboard, InputsResponse, InstitutionOut, Journey, Mode, Principal, RouteBook, Targets, TransportView, View, WhatIfBase, WhatIfResult } from "./types";
import type { PlanResponse, ReconcileResponse, Appliance, Campus, CampusChange, CampusComparison, CampusPrediction, Factor, Footprint, HistoryResponse, PersonalInputs, Prices, RankResponse, SampleProfile, TripModeResult } from "./types";

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    throw new Error(body.detail ? String(body.detail) : `HTTP ${r.status}`);
  }
  return r.json() as Promise<T>;
}

const post = (url: string, body: unknown, signal?: AbortSignal) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

export const api = {
  factors: () => fetch("/api/factors").then((r) => json<{ count: number; factors: Factor[] }>(r)),
  sample: () => fetch("/api/personal/sample").then((r) => json<SampleProfile>(r)),
  calculate: (inputs: PersonalInputs, signal?: AbortSignal) =>
    fetch("/api/personal/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inputs),
      signal,
    }).then((r) => json<Footprint>(r)),
  history: (verifiedOnly: boolean) => fetch(`/api/history?verified_only=${verifiedOnly}`).then((r) => json<HistoryResponse>(r)),
  saveMonth: (inputs: PersonalInputs) => post("/api/history", { inputs }).then((r) => json<{ saved: string }>(r)),
  trips: (q: { distance_km: number; occupancy: number; days_per_week: number }, signal?: AbortSignal) =>
    post("/api/trips/compare", q, signal).then((r) => json<{ results: TripModeResult[]; notes: string[] }>(r)),
  rank: (q: { inputs: PersonalInputs; prices?: Prices; combine: string[] }, signal?: AbortSignal) =>
    post("/api/actions/rank", q, signal).then((r) => json<RankResponse>(r)),
  campus: () => fetch("/api/campus").then((r) => json<{ campus: Campus; is_sample: boolean; catalog: Appliance[] }>(r)),
  predict: () => post("/api/campus/predict", {}).then((r) => json<CampusPrediction>(r)),
  compareCampus: (changes: CampusChange[], signal?: AbortSignal) =>
    post("/api/scenarios/compare", { changes }, signal).then((r) => json<CampusComparison>(r)),
  reconcile: (threshold: number, signal?: AbortSignal) =>
    post("/api/campus/reconcile", { threshold }, signal).then((r) => json<ReconcileResponse>(r)),
  plan: (target_pct: number, tariff_inr_per_kwh: number | null, signal?: AbortSignal) =>
    post("/api/campus/plan-target", { target_pct, tariff_inr_per_kwh }, signal).then((r) => json<PlanResponse>(r)),
  measure: (roomId: string, loadId: string, watts: number) =>
    post(`/api/campus/rooms/${roomId}/loads/${loadId}/measure`, { watts }).then((r) => json<{ watts: number }>(r)),
};

// ---- Redesign: accounts, personal dashboard, routes, inputs, targets, what-if, transport ----

/** Any 401 from the API means the session ended: tell the app, which shows the sign-in screen. */
async function j<T>(p: Promise<Response>): Promise<T> {
  const r = await p;
  if (r.status === 401) window.dispatchEvent(new Event("cl:signed-out"));
  return json<T>(r);
}
const put = (url: string, body: unknown) =>
  fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const auth = {
  me: () => fetch("/api/auth/me").then((r) => (r.ok ? (r.json() as Promise<Principal>) : null)),
  institutions: (kind: "campus" | "organization") => j<InstitutionOut[]>(fetch(`/api/institutions?kind=${kind}`)),
  login: (b: { mode: Mode; email: string; password: string; institution_id?: number | null; access_code?: string }) => post("/api/auth/login", b).then((r) => json<Principal>(r)),
  register: (b: { mode: Mode; email: string; password: string; name?: string; institution_id?: number | null; access_code?: string }) => post("/api/auth/register", b).then((r) => json<Principal>(r)),
  join: (b: { kind: "campus" | "organization"; institution_id: number; access_code: string }) => j<Principal>(post("/api/auth/join", b)),
  logout: () => post("/api/auth/logout", {}),
  request: (b: { kind: "campus" | "organization"; institution_name: string; contact_email: string; message: string }) =>
    post("/api/institutions/requests", b).then((r) => json<{ received: boolean; next: string }>(r)),
};

export const me = {
  dashboard: (view: View, day?: string) => j<Dashboard>(fetch(`/api/me/dashboard?view=${view}${day ? `&day=${day}` : ""}`)),
  routes: () => j<RouteBook>(fetch("/api/me/routes")),
  saveRoutes: (b: RouteBook) => j<{ saved: number }>(put("/api/me/routes", b)),
  journeys: (start: string, end: string) => j<{ journeys: Journey[] }>(fetch(`/api/me/journeys?start=${start}&end=${end}`)),
  logJourney: (b: { day: string; route_id: string; status: string; legs?: unknown[] }) => j<{ journeys: Journey[] }>(post("/api/me/journeys", b)),
  inputs: () => j<InputsResponse>(fetch("/api/me/inputs")),
  addElectricity: (b: { period: string; kwh: number; provenance: string; bill_amount_inr?: number | null; replace?: boolean }) => j<{ saved: string }>(post("/api/me/inputs/electricity", b)),
  addLpg: (b: { day: string; kg: number; provenance: string }) => j<{ saved: string }>(post("/api/me/inputs/lpg-refill", b)),
  addPng: (b: { period: string; scm: number; provenance: string; replace?: boolean }) => j<{ saved: string }>(post("/api/me/inputs/png", b)),
  addWaste: (b: { period: string; kg: number; provenance: string }) => j<{ saved: string }>(post("/api/me/inputs/waste", b)),
  remove: (b: { period: string; field: string; fuel_id?: string }) => j<{ removed: string }>(post("/api/me/inputs/remove", b)),
  loadSample: () => j<{ loaded: number }>(post("/api/me/load-sample", {})),
  clear: () => j<{ cleared: boolean }>(post("/api/me/clear", {})),
  targets: (day?: string) => j<Targets>(fetch(`/api/me/targets${day ? `?day=${day}` : ""}`)),
  chooseTargets: (day: string, keys: string[]) => j<Targets>(put("/api/me/targets", { day, target_keys: keys })),
  complete: (id: number, completed: boolean) => j<Targets>(post(`/api/me/targets/${id}/complete`, { completed })),
  whatifBase: () => j<WhatIfBase>(fetch("/api/me/whatif/base")),
  whatif: (b: { changes: { type: string; params: Record<string, unknown> }[]; months: number }, signal?: AbortSignal) => j<WhatIfResult>(post("/api/me/whatif", b, signal)),
};

export const transport = {
  get: (kind: "campus" | "org") => j<TransportView>(fetch(`/api/${kind}/transport`)),
  compare: (kind: "campus" | "org", changes: unknown[], signal?: AbortSignal) =>
    j<{ baseline: TransportView["result"]; scenario: TransportView["result"]; saved_kg: number; saved_pct: number }>(post(`/api/${kind}/transport/compare`, { changes }, signal)),
  save: (kind: "campus" | "org", t: unknown) => j<TransportView>(put(`/api/${kind}/transport`, t)),
};

// ---- Email bill import (n8n) ----
export interface ImportedBill { id: number; source: string; source_label: string; provider: string; period_start: string; period_end: string; kwh: number | null; amount_inr: number | null; issues: string[]; status: string; received_at: number }
export const imports = {
  status: () => j<{ connected: boolean; created_at: number | null; last_used_at: number | null; pending: number; endpoint: string }>(fetch("/api/me/integrations")),
  createToken: () => j<{ token: string; note: string }>(post("/api/me/integrations/token", {})),
  revoke: () => j<{ revoked: boolean }>(fetch("/api/me/integrations/token", { method: "DELETE" })),
  pending: () => j<{ imports: ImportedBill[] }>(fetch("/api/me/imports?status=pending")),
  confirm: (id: number, b: { period_start: string; period_end: string; kwh: number; amount_inr: number | null; replace?: boolean }) =>
    j<{ saved_period: string }>(post(`/api/me/imports/${id}/confirm`, b)),
  reject: (id: number) => j<{ rejected: number }>(post(`/api/me/imports/${id}/reject`, {})),
};
