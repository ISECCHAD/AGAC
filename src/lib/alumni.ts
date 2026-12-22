import { getSupabase } from "@/lib/supabase";

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

// ---------- Alumni network and mentoring (0015) ----------
export type PolicyKind = "alumni_consent" | "child_protection";
export type ProgrammePolicy = {
  id: string; kind: PolicyKind; version: string; title: string; document_url: string;
  validated_by: string; validated_on: string; retired_on: string | null; created_at: string;
};
export type ProgrammeStatus = { open: boolean; consent_policy_in_force: boolean; child_protection_policy_in_force: boolean };
export type AlumniStatus = "requested" | "confirmed" | "declined";
export type MentorStatus = "pending" | "approved" | "suspended";
export type MentorshipStatus = "pending" | "accepted" | "declined" | "withdrawn" | "closed";
export type AlumniMember = {
  id: string; user_id: string; edition_id: string; status: AlumniStatus; adult_attested: boolean;
  consent_listing: boolean; consent_policy_id: string | null; consent_at: string | null; decided_at: string | null; created_at: string;
};
export type MentorProfile = {
  id: string; user_id: string; topics: string[]; languages: string[]; statement: string; capacity: number;
  status: MentorStatus; commitment_policy_id: string | null; committed_at: string | null; decided_at: string | null; created_at: string;
};
export type AlumniEntry = { id: string; display_name: string; edition_id: string; headline: string | null; organisation: string | null; country_code: string | null };
export type MentorEntry = { id: string; display_name: string; topics: string[]; languages: string[]; statement: string; open_slots: number; alumni_edition: string | null };
export type Mentorship = {
  id: string; mentor_id: string; status: MentorshipStatus; message: string; created_at: string; decided_at: string | null; closed_at: string | null;
  my_role: "mentor" | "mentee" | "admin"; mentor_name: string; mentee_name: string;
};
export type SafeguardingReport = { id: string; request_id: string | null; reason: string; created_at: string; resolved_at: string | null; resolution_note: string | null };

/** Same rule as the database checks: no e-mail address or phone number in free text. */
export const hasContactDetails = (s: string) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /(\+?\d[ .-]?){8,}/.test(s);

const POLICY_COLS = "id, kind, version, title, document_url, validated_by, validated_on, retired_on, created_at";
const ALUMNI_COLS = "id, user_id, edition_id, status, adult_attested, consent_listing, consent_policy_id, consent_at, decided_at, created_at";
const MENTOR_COLS = "id, user_id, topics, languages, statement, capacity, status, commitment_policy_id, committed_at, decided_at, created_at";

export const alumniApi = {
  async status() {
    const sb = await getSupabase();
    return (must(await sb.from("programme_status").select("*")) as ProgrammeStatus[])[0] ?? { open: false, consent_policy_in_force: false, child_protection_policy_in_force: false };
  },
  async policies() {
    const sb = await getSupabase();
    return must(await sb.from("programme_policies").select(POLICY_COLS).order("kind").order("validated_on", { ascending: false })) as ProgrammePolicy[];
  },
  async alumniDirectory() { const sb = await getSupabase(); return must(await sb.from("alumni_directory").select("*").order("display_name")) as AlumniEntry[]; },
  async mentorDirectory() { const sb = await getSupabase(); return must(await sb.from("mentor_directory").select("*").order("display_name")) as MentorEntry[]; },

  // ---- the member's own records (RLS: own rows only)
  async myAlumni(uid: string) { const sb = await getSupabase(); return (must(await sb.from("alumni_members").select(ALUMNI_COLS).eq("user_id", uid)) as AlumniMember[])[0] ?? null; },
  async requestAlumni(edition: string, consent: boolean) { const sb = await getSupabase(); must(await sb.from("alumni_members").insert({ edition_id: edition, adult_attested: true, consent_listing: consent })); },
  async setConsent(uid: string, consent: boolean) { const sb = await getSupabase(); must(await sb.from("alumni_members").update({ consent_listing: consent }).eq("user_id", uid)); },
  async leaveAlumni(uid: string) { const sb = await getSupabase(); must(await sb.from("alumni_members").delete().eq("user_id", uid)); },
  async myMentor(uid: string) { const sb = await getSupabase(); return (must(await sb.from("mentor_profiles").select(MENTOR_COLS).eq("user_id", uid)) as MentorProfile[])[0] ?? null; },
  async saveMentor(uid: string, m: Pick<MentorProfile, "topics" | "languages" | "statement" | "capacity">, exists: boolean) {
    const sb = await getSupabase();
    if (exists) must(await sb.from("mentor_profiles").update(m).eq("user_id", uid));
    else must(await sb.from("mentor_profiles").insert({ ...m, adult_attested: true }));
  },
  async withdrawMentor(uid: string) { const sb = await getSupabase(); must(await sb.from("mentor_profiles").delete().eq("user_id", uid)); },
  async mentorships() { const sb = await getSupabase(); return must(await sb.from("mentorship_overview").select("*").order("created_at", { ascending: false })) as Mentorship[]; },
  async requestMentoring(mentorId: string, message: string) {
    const sb = await getSupabase(); must(await sb.from("mentorship_requests").insert({ mentor_id: mentorId, message, mentee_adult_attested: true }));
  },
  async setMentorship(id: string, status: MentorshipStatus) { const sb = await getSupabase(); must(await sb.from("mentorship_requests").update({ status }).eq("id", id)); },
  async report(requestId: string | null, reason: string) { const sb = await getSupabase(); must(await sb.from("safeguarding_reports").insert({ request_id: requestId, reason })); },

  // ---- administrators
  async recordPolicy(p: Omit<ProgrammePolicy, "id" | "retired_on" | "created_at">) { const sb = await getSupabase(); must(await sb.from("programme_policies").insert(p)); },
  async retirePolicy(id: string, on: string) { const sb = await getSupabase(); must(await sb.from("programme_policies").update({ retired_on: on }).eq("id", id)); },
  async allAlumni() {
    const sb = await getSupabase();
    const rows = must(await sb.from("alumni_members").select(ALUMNI_COLS).order("created_at", { ascending: false })) as AlumniMember[];
    return withNames(rows);
  },
  async setAlumniStatus(id: string, status: AlumniStatus) { const sb = await getSupabase(); must(await sb.from("alumni_members").update({ status }).eq("id", id)); },
  async allMentors() {
    const sb = await getSupabase();
    const rows = must(await sb.from("mentor_profiles").select(MENTOR_COLS).order("created_at", { ascending: false })) as MentorProfile[];
    return withNames(rows);
  },
  async setMentorStatus(id: string, status: MentorStatus) { const sb = await getSupabase(); must(await sb.from("mentor_profiles").update({ status }).eq("id", id)); },
  async reports() { const sb = await getSupabase(); return must(await sb.from("safeguarding_reports").select("id, request_id, reason, created_at, resolved_at, resolution_note").order("created_at", { ascending: false })) as SafeguardingReport[]; },
  async resolveReport(id: string, note: string) { const sb = await getSupabase(); must(await sb.from("safeguarding_reports").update({ resolved_at: new Date().toISOString(), resolution_note: note || null }).eq("id", id)); },
};

/** Administrators read profiles (RLS), so the names come from there. */
async function withNames<T extends { user_id: string }>(rows: T[]) {
  const sb = await getSupabase();
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const names = ids.length ? (must(await sb.from("profiles").select("id, display_name").in("id", ids)) as { id: string; display_name: string }[]) : [];
  return rows.map((r) => ({ ...r, display_name: names.find((n) => n.id === r.user_id)?.display_name ?? null }));
}
