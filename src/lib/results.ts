import { getSupabase } from "@/lib/supabase";
import type { EditorialStatus } from "@/lib/content";

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

// ---------- Results framework: monitoring and evaluation (0014) ----------
export type ResultsLevel = "output" | "outcome" | "impact";
export type ValueStatus = "declared" | "verified";
export type Frequency = "per_edition" | "annual" | "semiannual" | "quarterly";
export type ResultsIndicator = {
  id: string; code: string; level: ResultsLevel; display_order: number;
  name_fr: string; name_en: string; name_ar?: string | null;
  definition_fr: string | null; definition_en: string | null; definition_ar?: string | null;
  unit_fr: string | null; unit_en: string | null; unit_ar?: string | null;
  method_fr: string | null; method_en: string | null; method_ar?: string | null;
  data_source: string | null; frequency: Frequency | null; owner: string | null;
  baseline_value: number | null; baseline_year: number | null; baseline_source: string | null;
  target_value: number | null; target_year: number | null; target_validated_by: string | null; target_validated_on: string | null;
  latest_value: number | null; value_period_start: string | null; value_period_end: string | null; value_status: ValueStatus | null; value_source: string | null;
  verified_by: string | null; verified_on: string | null; evidence_url: string | null;
  status: EditorialStatus; published_at: string | null; updated_at: string;
};
const COLS = "id, code, level, display_order, name_fr, name_en, name_ar, definition_fr, definition_en, definition_ar, unit_fr, unit_en, unit_ar, method_fr, method_en, method_ar, data_source, frequency, owner, baseline_value, baseline_year, baseline_source, target_value, target_year, target_validated_by, target_validated_on, latest_value, value_period_start, value_period_end, value_status, value_source, verified_by, verified_on, evidence_url, status, published_at, updated_at";

const past = (d: string | null | undefined, today: string) => !!d && d <= today;
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** The interface applies the publication rules a second time: a target shows only once validated. */
export const shownTarget = (i: ResultsIndicator, today = todayIso()) =>
  i.target_value != null && i.target_year != null && !!i.target_validated_by?.trim() && past(i.target_validated_on, today);
export const shownBaseline = (i: ResultsIndicator) => i.baseline_value != null && i.baseline_year != null && !!i.baseline_source?.trim();
export const isValueVerified = (i: ResultsIndicator, today = todayIso()) =>
  i.value_status === "verified" && !!i.verified_by?.trim() && past(i.verified_on, today) && !!i.evidence_url;
/** A value shows with its period and source; outcome and impact values only when independently verified. */
export const shownValue = (i: ResultsIndicator, today = todayIso()) =>
  i.latest_value != null && past(i.value_period_end, today) && !!i.value_status && !!i.value_source?.trim() &&
  (i.level === "output" ? i.value_status === "declared" || isValueVerified(i, today) : isValueVerified(i, today));

export const resultsApi = {
  async publicIndicators() {
    const sb = await getSupabase();
    return must(await sb.from("results_indicators").select(COLS).eq("status", "published").order("level").order("display_order").order("code")) as unknown as ResultsIndicator[];
  },
  async staffIndicators() {
    const sb = await getSupabase();
    return must(await sb.from("results_indicators").select(COLS).order("level").order("display_order").order("code")) as unknown as ResultsIndicator[];
  },
  async save(i: Partial<ResultsIndicator>) {
    const sb = await getSupabase();
    const { id, status: _s, updated_at: _u, published_at: _p, ...row } = i;
    if (id) { must(await sb.from("results_indicators").update(row).eq("id", id)); return id; }
    return (must(await sb.from("results_indicators").insert({ ...row, status: "draft" }).select("id").single()) as { id: string }).id;
  },
  async setStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("results_indicators").update({ status }).eq("id", id)); },
  async remove(id: string) { const sb = await getSupabase(); must(await sb.from("results_indicators").delete().eq("id", id)); },
};
