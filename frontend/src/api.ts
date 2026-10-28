import type { Factor, Footprint, PersonalInputs, SampleProfile } from "./types";

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    throw new Error(body.detail ? String(body.detail) : `HTTP ${r.status}`);
  }
  return r.json() as Promise<T>;
}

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
};
