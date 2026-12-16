import { PARTNERS_SEED, type EditionId, type Partner, type PartnerCategory, type PartnerEditionLink, type PartnerStatus } from "@/content/partners.seed";
import { getSupabase, logoUrl } from "./supabase";

export type AuditEntry = { at: string; partnerId: string; action: string; detail?: string; actor?: string | null };
export type SaveInput = { partner: Partner; logoFile?: File | null };

export interface PartnerBackend {
  kind: "local" | "supabase";
  /** Published records only (what any visitor may see). */
  loadPublic(): Promise<Partner[]>;
  /** Every record including drafts and internal notes (staff only; enforced server-side in Supabase). */
  loadAll(): Promise<Partner[]>;
  save(input: SaveInput): Promise<void>;
  setStatus(id: string, status: PartnerStatus): Promise<void>;
  auditLog(): Promise<AuditEntry[]>;
  reset?(): Promise<void>;
}

/* =============================== Local adapter =============================== */
const KEY = "agac.partners.v2";
const AUDIT_KEY = "agac.partners.audit.v1";
const readLocal = (): Partner[] => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* fall through */ }
  return structuredClone(PARTNERS_SEED);
};
const writeLocal = (list: Partner[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* quota */ } };
const auditLocal = (partnerId: string, action: string, detail?: string) => {
  try {
    const log: AuditEntry[] = JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]");
    log.unshift({ at: new Date().toISOString(), partnerId, action, detail });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(log.slice(0, 200)));
  } catch { /* ignore */ }
};
const fileToDataUrl = (f: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(f); });

export const localBackend: PartnerBackend = {
  kind: "local",
  async loadPublic() { return readLocal().filter((p) => p.status === "published"); },
  async loadAll() { return readLocal(); },
  async save({ partner, logoFile }) {
    const list = readLocal();
    const p = { ...partner, logo: logoFile ? await fileToDataUrl(logoFile) : partner.logo, updatedAt: new Date().toISOString().slice(0, 10) };
    const exists = list.some((x) => x.id === p.id);
    writeLocal(exists ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]);
    auditLocal(p.id, exists ? "UPDATE" : "INSERT");
  },
  async setStatus(id, status) {
    writeLocal(readLocal().map((x) => (x.id === id ? { ...x, status, updatedAt: new Date().toISOString().slice(0, 10) } : x)));
    auditLocal(id, "STATUS", status);
  },
  async auditLog() { try { return JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]"); } catch { return []; } },
  async reset() { writeLocal(structuredClone(PARTNERS_SEED)); auditLocal("*", "RESET"); },
};

/* ============================== Supabase adapter ============================== */
type PublicRow = {
  id: string; slug: string; name_fr: string; name_en: string; name_ar?: string | null; short_name: string | null; website: string | null;
  description_fr: string | null; description_en: string | null; description_ar?: string | null; logo_path: string | null;
  edition_id: EditionId; display_order: number; contribution_documented: boolean; categories: PartnerCategory[];
  contribution_fr: string | null; contribution_en: string | null; contribution_ar?: string | null;
};
type EditionRow = { edition_id: EditionId; categories: PartnerCategory[]; contribution_fr: string | null; contribution_en: string | null; contribution_ar?: string | null; contribution_documented: boolean; display_order: number; partner_evidence: { evidence_reference: string } | { evidence_reference: string }[] | null };
type FullRow = {
  id: string; slug: string; name_fr: string; name_en: string; name_ar?: string | null; short_name: string | null; website: string | null; website_verified: boolean;
  description_fr: string | null; description_en: string | null; description_ar?: string | null; description_validated: boolean; status: PartnerStatus; updated_at: string;
  logo_id: string | null; media_assets: { storage_path: string; usage_permission: string } | null;
  partner_internal: { admin_note: string | null } | { admin_note: string | null }[] | null;
  partner_editions: EditionRow[];
};
const pair = (fr: string | null, en: string | null, ar?: string | null) => (fr || en || ar ? { fr: fr ?? "", en: en ?? "", ar: ar ?? "" } : null);
const first = <T,>(x: T | T[] | null | undefined): T | undefined => (Array.isArray(x) ? x[0] : x ?? undefined);

/** Public view rows → Partner (one row per partner × edition). */
export function mapPublicRows(rows: PublicRow[]): Partner[] {
  const byId = new Map<string, Partner>();
  for (const r of rows) {
    const p = byId.get(r.id) ?? {
      id: r.id, slug: r.slug, name: { fr: r.name_fr, en: r.name_en, ar: r.name_ar ?? "" }, shortName: r.short_name ?? undefined,
      logo: logoUrl(r.logo_path), logoUsage: "to_confirm" as const, website: r.website ?? undefined, websiteVerified: false,
      description: pair(r.description_fr, r.description_en, r.description_ar), descriptionValidated: !!(r.description_fr || r.description_en),
      status: "published" as const, editions: [], updatedAt: "",
    };
    p.editions.push({ edition: r.edition_id, categories: r.categories ?? [], contribution: pair(r.contribution_fr, r.contribution_en, r.contribution_ar), contributionDocumented: r.contribution_documented, displayOrder: r.display_order });
    byId.set(r.id, p);
  }
  return [...byId.values()];
}

function mapFull(r: FullRow): Partner {
  return {
    id: r.id, slug: r.slug, name: { fr: r.name_fr, en: r.name_en, ar: r.name_ar ?? "" }, shortName: r.short_name ?? undefined,
    logo: logoUrl(r.media_assets?.storage_path), logoUsage: r.media_assets?.usage_permission === "authorised" ? "authorised" : "to_confirm",
    website: r.website ?? undefined, websiteVerified: r.website_verified,
    description: pair(r.description_fr, r.description_en, r.description_ar), descriptionValidated: r.description_validated,
    status: r.status, adminNote: first(r.partner_internal)?.admin_note ?? undefined, updatedAt: r.updated_at?.slice(0, 10) ?? "",
    editions: (r.partner_editions ?? []).map((e): PartnerEditionLink => ({
      edition: e.edition_id, categories: e.categories ?? [], contribution: pair(e.contribution_fr, e.contribution_en, e.contribution_ar),
      contributionDocumented: e.contribution_documented, displayOrder: e.display_order, evidence: first(e.partner_evidence)?.evidence_reference,
    })),
  };
}

const must = <T,>(res: { data: T; error: { message: string } | null }): T => { if (res.error) throw new Error(res.error.message); return res.data; };
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export const supabaseBackend: PartnerBackend = {
  kind: "supabase",
  async loadPublic() {
    const sb = await getSupabase();
    return mapPublicRows(must(await sb.from("public_partners").select("*")) as PublicRow[]);
  },
  async loadAll() {
    const sb = await getSupabase();
    const data = must(await sb.from("partners").select(
      "id, slug, name_fr, name_en, name_ar, short_name, website, website_verified, description_fr, description_en, description_ar, description_validated, status, updated_at, logo_id, media_assets(storage_path, usage_permission), partner_internal(admin_note), partner_editions(edition_id, categories, contribution_fr, contribution_en, contribution_ar, contribution_documented, display_order, partner_evidence(evidence_reference))",
    ));
    return (data as unknown as FullRow[]).map(mapFull);
  },
  async save({ partner: p, logoFile }) {
    const sb = await getSupabase();
    let logoId: string | null | undefined;
    if (logoFile) {
      const ext = logoFile.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${p.slug}/${Date.now()}.${ext}`;
      const up = await sb.storage.from("logos").upload(path, logoFile, { contentType: logoFile.type, upsert: false });
      if (up.error) throw new Error(up.error.message);
      const m = must(await sb.from("media_assets").insert({ storage_path: path, mime_type: logoFile.type, alt_fr: p.name.fr, alt_en: p.name.en, alt_ar: p.name.ar || null, usage_permission: p.logoUsage === "authorised" ? "authorised" : "to_confirm" }).select("id").single()) as { id: string };
      logoId = m.id;
    }
    const row: Record<string, unknown> = {
      slug: p.slug, name_fr: p.name.fr, name_en: p.name.en, name_ar: p.name.ar || null, short_name: p.shortName ?? null, website: p.website ?? null, website_verified: p.websiteVerified,
      description_fr: p.description?.fr || null, description_en: p.description?.en || null, description_ar: p.description?.ar || null, description_validated: p.descriptionValidated,
    };
    if (logoId) row.logo_id = logoId;
    let id = p.id;
    if (isUuid(p.id)) {
      must(await sb.from("partners").update(row).eq("id", p.id));
    } else {
      const created = must(await sb.from("partners").insert({ ...row, status: "draft" }).select("id").single()) as { id: string };
      id = created.id;
    }
    must(await sb.from("partner_internal").upsert({ partner_id: id, admin_note: p.adminNote ?? null }));
    for (const e of p.editions) {
      // Order matters: the database refuses "documented" without evidence on file,
      // and evidence needs the edition row to exist first.
      must(await sb.from("partner_editions").upsert({ partner_id: id, edition_id: e.edition, categories: [], contribution_fr: null, contribution_en: null, contribution_ar: null, contribution_documented: false, display_order: e.displayOrder }, { onConflict: "partner_id,edition_id", ignoreDuplicates: true }));
      if (e.evidence?.trim()) must(await sb.from("partner_evidence").upsert({ partner_id: id, edition_id: e.edition, evidence_reference: e.evidence.trim() }));
      must(await sb.from("partner_editions").update({
        categories: e.categories, contribution_fr: e.contribution?.fr || null, contribution_en: e.contribution?.en || null, contribution_ar: e.contribution?.ar || null,
        contribution_documented: e.contributionDocumented, display_order: e.displayOrder,
      }).match({ partner_id: id, edition_id: e.edition }));
      // Remove evidence only after the edition no longer relies on it.
      if (!e.evidence?.trim()) must(await sb.from("partner_evidence").delete().match({ partner_id: id, edition_id: e.edition }));
    }
  },
  async setStatus(id, status) {
    const sb = await getSupabase();
    must(await sb.from("partners").update({ status }).eq("id", id));
  },
  async auditLog() {
    const sb = await getSupabase();
    const data = must(await sb.from("audit_logs").select("at, row_id, action, actor, table_name").in("table_name", ["partners", "partner_editions", "partner_evidence", "partner_internal"]).order("at", { ascending: false }).limit(50)) as { at: string; row_id: string; action: string; actor: string | null; table_name: string }[];
    return data.map((d) => ({ at: d.at, partnerId: d.row_id, action: `${d.table_name}.${d.action}`, actor: d.actor }));
  },
};
