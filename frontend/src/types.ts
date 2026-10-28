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
