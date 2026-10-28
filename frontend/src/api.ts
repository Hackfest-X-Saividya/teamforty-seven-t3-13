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
