import type { Locale } from "@/i18n/locale";
import { getSupabase } from "@/lib/supabase";
import type { OpportunityKind } from "@/content/library";
import type { EditorialStatus } from "@/lib/content";

export type Opportunity = {
  id: string; slug: string; kind: OpportunityKind; title_fr: string; title_en: string; title_ar?: string | null;
  summary_fr: string | null; summary_en: string | null; summary_ar?: string | null; eligibility_fr: string | null; eligibility_en: string | null; eligibility_ar?: string | null;
  organiser: string; official_url: string | null; deadline: string | null; rolling: boolean;
  geographies: string[]; themes: string[]; languages: string[]; source_checked_on: string | null;
  status: EditorialStatus; published_at: string | null; updated_at: string;
};

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const COLS = "id, slug, kind, title_fr, title_en, title_ar, summary_fr, summary_en, summary_ar, eligibility_fr, eligibility_en, eligibility_ar, organiser, official_url, deadline, rolling, geographies, themes, languages, source_checked_on, status, published_at, updated_at";

/** Whole days from today (local date) to an ISO date; negative once passed. */
export function daysUntil(iso: string, today = new Date()): number {
  const [y, m, d] = iso.split("-").map(Number);
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - t) / 86_400_000);
}
export type DeadlineState = "rolling" | "open" | "closing" | "closed";
export const deadlineState = (o: Pick<Opportunity, "rolling" | "deadline">, today = new Date()): DeadlineState =>
  o.rolling || !o.deadline ? "rolling" : daysUntil(o.deadline, today) < 0 ? "closed" : daysUntil(o.deadline, today) <= 14 ? "closing" : "open";

export const innovationApi = {
  async publicOpportunities() {
    const sb = await getSupabase();
    return must(await sb.from("opportunities").select(COLS).eq("status", "published").order("deadline", { ascending: true, nullsFirst: false })) as Opportunity[];
  },
  async opportunity(slug: string) {
    const sb = await getSupabase();
    return (must(await sb.from("opportunities").select(COLS).eq("slug", slug).eq("status", "published")) as Opportunity[])[0] ?? null;
  },
  async staffOpportunities() {
    const sb = await getSupabase();
    return must(await sb.from("opportunities").select(COLS).order("updated_at", { ascending: false })) as Opportunity[];
  },
  async saveOpportunity(o: Partial<Opportunity>) {
    const sb = await getSupabase();
    const { id, status: _s, updated_at: _u, published_at: _p, ...row } = o;
    if (id) { must(await sb.from("opportunities").update(row).eq("id", id)); return id; }
    return (must(await sb.from("opportunities").insert({ ...row, status: "draft" }).select("id").single()) as { id: string }).id;
  },
  async setStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("opportunities").update({ status }).eq("id", id)); },
  async remove(id: string) { const sb = await getSupabase(); must(await sb.from("opportunities").delete().eq("id", id)); },
  /** The caller's own saved opportunities (RLS: own rows only). */
  async savedIds(userId: string) {
    const sb = await getSupabase();
    return (must(await sb.from("saved_opportunities").select("opportunity_id").eq("user_id", userId)) as { opportunity_id: string }[]).map((r) => r.opportunity_id);
  },
  async saved(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("saved_opportunities").select(`opportunity_id, opportunities(${COLS})`).eq("user_id", userId).order("created_at", { ascending: false })) as unknown as { opportunity_id: string; opportunities: Opportunity | null }[];
  },
  async save(opportunityId: string) { const sb = await getSupabase(); must(await sb.from("saved_opportunities").insert({ opportunity_id: opportunityId })); },
  async unsave(opportunityId: string, userId: string) { const sb = await getSupabase(); must(await sb.from("saved_opportunities").delete().eq("opportunity_id", opportunityId).eq("user_id", userId)); },
};

// ---------- Climate Solutions Lab: Youth Climate Solutions Tracker (0013) ----------
export type ProjectStage = "proposed" | "active" | "completed";
export type ProjectVerification = "self_reported" | "independently_verified";
export type ClimateProject = {
  id: string; slug: string; title_fr: string; title_en: string; title_ar?: string | null;
  summary_fr: string | null; summary_en: string | null; summary_ar?: string | null;
  team_name: string; project_url: string | null; country: string | null; location: string | null; themes: string[];
  stage: ProjectStage; started_on: string | null; ended_on: string | null;
  expected_outcomes_fr: string | null; expected_outcomes_en: string | null; expected_outcomes_ar?: string | null;
  verification: ProjectVerification; verified_by: string | null; verified_on: string | null; evidence_url: string | null;
  verified_results_fr: string | null; verified_results_en: string | null; verified_results_ar?: string | null;
  consent_on: string | null; status: EditorialStatus; published_at: string | null; updated_at: string;
};
const PCOLS = "id, slug, title_fr, title_en, title_ar, summary_fr, summary_en, summary_ar, team_name, project_url, country, location, themes, stage, started_on, ended_on, expected_outcomes_fr, expected_outcomes_en, expected_outcomes_ar, verification, verified_by, verified_on, evidence_url, verified_results_fr, verified_results_en, verified_results_ar, consent_on, status, published_at, updated_at";
/** Public columns: the consent date is an internal record and is not sent to visitors. */
const PCOLS_PUBLIC = PCOLS.replace(" consent_on,", "");

/** A project counts as verified only when the evidence is recorded, whatever the flag says. */
export const isVerified = (p: Pick<ClimateProject, "verification" | "verified_by" | "verified_on" | "evidence_url">) =>
  p.verification === "independently_verified" && !!p.verified_by?.trim() && !!p.verified_on && !!p.evidence_url;

export const projectsApi = {
  async publicProjects() {
    const sb = await getSupabase();
    return must(await sb.from("climate_projects").select(PCOLS_PUBLIC).eq("status", "published").order("published_at", { ascending: false })) as unknown as ClimateProject[];
  },
  async staffProjects() {
    const sb = await getSupabase();
    return must(await sb.from("climate_projects").select(PCOLS).order("updated_at", { ascending: false })) as ClimateProject[];
  },
  async save(p: Partial<ClimateProject>) {
    const sb = await getSupabase();
    const { id, status: _s, updated_at: _u, published_at: _p, ...row } = p;
    if (id) { must(await sb.from("climate_projects").update(row).eq("id", id)); return id; }
    return (must(await sb.from("climate_projects").insert({ ...row, status: "draft" }).select("id").single()) as { id: string }).id;
  },
  async setStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("climate_projects").update({ status }).eq("id", id)); },
  async remove(id: string) { const sb = await getSupabase(); must(await sb.from("climate_projects").delete().eq("id", id)); },
};

// ---------- AGAC assistant (Edge Function `assistant`) ----------
export type AssistantSource = { n: number; kind: "article" | "publication" | "course" | "opportunity"; slug: string; title: string; lang: string };
export type AssistantReply = {
  status: "answered" | "no_sources" | "refused" | "truncated" | "empty";
  segments: { text: string; cites: number[] }[]; sources: AssistantSource[]; remaining: number | null;
};
export type AssistantError = "sign_in_required" | "quota" | "not_configured" | "busy" | "upstream" | "invalid" | "network";

export const assistantApi = {
  /** Calls the server function with the user's session token. The Anthropic key exists only on the server. */
  async ask(question: string, lang: Locale): Promise<{ ok: true; reply: AssistantReply } | { ok: false; error: AssistantError }> {
    const sb = await getSupabase();
    const { data, error } = await sb.functions.invoke("assistant", { body: { question, lang } });
    if (!error) return { ok: true, reply: data as AssistantReply };
    const ctx = (error as { context?: Response }).context;
    let code = "";
    if (ctx && typeof ctx.json === "function") { try { code = (await ctx.clone().json())?.error ?? ""; } catch { /* not JSON */ } }
    if (code === "sign_in_required" || code === "quota" || code === "not_configured" || code === "busy" || code === "upstream") return { ok: false, error: code };
    if (/^(invalid|question_)/.test(code)) return { ok: false, error: "invalid" };
    return { ok: false, error: ctx?.status === 404 ? "not_configured" : "network" };
  },
  async remaining() {
    const sb = await getSupabase();
    const r = await sb.rpc("assistant_remaining");
    return r.error ? null : (r.data as number);
  },
};
