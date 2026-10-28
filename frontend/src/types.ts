// Mirrors the backend Pydantic models (backend/app/engine/*.py).
export type Provenance = "measured" | "entered" | "assumed";
export type Quality = "official" | "derived" | "unverified";

export interface Factor {
  id: string;
  label: string;
  category: string;
  scope: 1 | 2 | 3;
  value: number;
  unit: string;
  quality: Quality;
  source_name: string;
  source_url: string;
  source_year: number;
  notes: string;
}

export interface FactorRef extends Omit<Factor, "category" | "scope"> {
  scope: number;
  period_note: string;
}

export interface EmissionLine {
  activity_id: string;
  kind: string;
  category: string;
  label: string;
  kg: number;
  low: number;
  high: number;
  band: number;
  abs_uncertainty: number;
  formula: string;
  scope: number;
  provenance: Provenance;
  factor: FactorRef;
  flags: string[];
  occupancy: number | null;
}

export interface CategoryShare { category: string; kg: number; share: number }

export interface Summary {
  total_kg: number;
  low: number;
  high: number;
  by_category: CategoryShare[];
  biggest_source: CategoryShare | null;
  top_contributors: string[];
  provenance_share: Record<Provenance, number>;
  line_ids: string[];
}

export interface Footprint {
  period: string;
  unit: string;
  lines: EmissionLine[];
  all: Summary;
  verified_only: Summary;
  unverified_kg: number;
}

export interface ElectricityInput { kwh: number; provenance: Provenance; bill_amount_inr: number | null; green_tariff: boolean }
export interface TripInput {
  id: string; label: string; mode: string; factor_id: string;
  one_way_km: number; days_per_week: number; occupancy: number; round_trip: boolean; provenance: Provenance;
}
export interface FuelInput { id: string; factor_id: string; quantity: number; provenance: Provenance }
export interface WasteInput { kg: number; factor_id: string; provenance: Provenance }
export interface PersonalInputs {
  period: string;
  electricity: ElectricityInput | null;
  trips: TripInput[];
  fuels: FuelInput[];
  waste: WasteInput | null;
}

export interface SampleProfile {
  profile: { id: number; name: string; is_sample: boolean };
  records: { period: string; is_sample: boolean; inputs: PersonalInputs }[];
}

export interface HistoryMonth { period: string; total_kg: number; low: number; high: number; by_category: Record<string, number> }
export interface PeriodStats { months: string[]; avg_kg: number; avg_by_category: Record<string, number> }
export interface HistoryResponse {
  profile: { id: number; name: string; is_sample: boolean };
  months: HistoryMonth[];
  markers: { action_id: string; label: string; period: string }[];
  before_after: { split_period: string; before: PeriodStats; after: PeriodStats; change_kg: number; change_pct: number; note: string } | null;
}

export interface TripModeResult { factor_id: string; label: string; per_trip: number; per_day: number; per_month: number; per_year: number; line: EmissionLine }

export interface Assumption { name: string; value: number; unit: string; quality: string; note: string }
export interface RankedAction {
  id: string; label: string; description: string; effort: "Easy" | "Medium" | "Hard";
  co2_saved_kg_year: number; rupees_saved_year: number | null; capex_inr: number; annualised_cost_inr: number;
  payback_years: number | null; inr_per_tonne: number | null; assumptions: Assumption[]; formula: string;
}
export interface Prices { tariff_inr_per_kwh: number; lpg_inr_per_kg: number }
export interface RankResponse {
  ranked: RankedAction[]; top3: string[]; prices: Prices;
  combined: { action_ids: string[]; co2_saved_kg_year: number; rupees_saved_year: number | null; naive_sum_kg_year: number } | null;
}

export interface Appliance { id: string; label: string; category: string; watts: number; duty_cycle: number; quality: string; note: string }
export interface Load { id: string; appliance_id: string; count: number; watts: number; watts_provenance: Provenance; duty_cycle: number; hours_per_day: number; calendar: string }
export interface Room { id: string; name: string; type: string; loads: Load[] }
export interface Campus { name: string; year_label: string; on_date: string; calendars: Record<string, number>; rooms: Room[] }
export interface LoadResult { load_id: string; appliance_id: string; label: string; category: string; count: number; watts: number; hours_per_day: number; days: number; kwh: number; line: EmissionLine }
export interface RoomResult { id: string; name: string; type: string; kwh: number; kg: number; low: number; high: number; rank: number; loads: LoadResult[] }
export interface CampusPrediction { kwh: number; rooms: RoomResult[]; site_lines: EmissionLine[]; summary: Summary; by_scope: Record<string, number> }
export interface CampusChange { op: string; room_id?: string; load_id?: string; category?: string; value?: number; from_appliance?: string; to_appliance?: string }
export interface CampusComparison {
  baseline_kg: number; scenario_kg: number; saved_kg: number; saved_pct: number; baseline_kwh: number; scenario_kwh: number;
  rooms: { id: string; name: string; baseline_kg: number; scenario_kg: number; saved_kg: number }[];
}

export interface Reconciliation { label: string; predicted_kwh: number; actual_kwh: number; gap_kwh: number; gap_pct: number; threshold: number; flagged: boolean; questions: string[] }
export interface ReconcileResponse { note: string; annual: Reconciliation; months: Reconciliation[]; threshold_is_default: boolean }
export interface CampusActionResult { id: string; label: string; effort: string; co2_saved_kg_year: number; kwh_saved_year: number; rupees_saved_year: number; capex_inr: number; inr_per_tonne: number; payback_years: number | null }
export interface PlanResponse {
  target_pct: number; baseline_kg: number; reachable: boolean; achieved_kg: number; achieved_pct: number; message: string;
  steps: { action_id: string; label: string; inr_per_tonne: number; combined_saved_kg: number; combined_pct: number }[];
  actions: CampusActionResult[]; tariff_inr_per_kwh: number; default_tariff: number;
  library: { id: string; assumptions: { name: string; value: number; unit: string; note: string }[] }[];
}
