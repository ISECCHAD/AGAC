import { useSyncExternalStore } from "react";
import { PARTNERS_SEED, type EditionId, type Partner, type PartnerStatus } from "@/content/partners.seed";

/* ---------------------------------------------------------------------------
   Partner repository.
   PROTOTYPE ADAPTER: persists to this browser's localStorage only. It has no
   authentication and no server — it demonstrates the editorial workflow.
   Production replaces this module with a Supabase adapter exposing the same
   functions, with writes enforced by Row Level Security (see supabase/).
   ------------------------------------------------------------------------- */

const KEY = "agac.partners.v1";
const AUDIT_KEY = "agac.partners.audit.v1";
export type AuditEntry = { at: string; partnerId: string; action: string; detail?: string };

let cache: Partner[] = load();
const listeners = new Set<() => void>();

function load(): Partner[] {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) return JSON.parse(raw) as Partner[];
  } catch { /* corrupted storage → fall back to seed */ }
  return structuredClone(PARTNERS_SEED);
}
function commit(next: Partner[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* quota / private mode */ }
  listeners.forEach((l) => l());
}
function audit(partnerId: string, action: string, detail?: string) {
  try {
    const log: AuditEntry[] = JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]");
    log.unshift({ at: new Date().toISOString(), partnerId, action, detail });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(log.slice(0, 200)));
  } catch { /* ignore */ }
}

export const partnerRepo = {
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
  all: () => cache,
  /** Public read: ONLY published records linked to the edition. Never returns drafts/pending. */
  publishedFor(edition: EditionId) {
    return cache
      .filter((p) => p.status === "published" && p.editions.some((e) => e.edition === edition))
      .sort((a, b) => order(a, edition) - order(b, edition));
  },
  bySlug: (slug: string) => cache.find((p) => p.slug === slug),
  upsert(p: Partner) {
    const exists = cache.some((x) => x.id === p.id);
    const stamped = { ...p, updatedAt: new Date().toISOString().slice(0, 10) };
    commit(exists ? cache.map((x) => (x.id === p.id ? stamped : x)) : [...cache, stamped]);
    audit(p.id, exists ? "update" : "create");
  },
  setStatus(id: string, status: PartnerStatus) {
    const p = cache.find((x) => x.id === id);
    if (!p) return { ok: false as const, reason: "not_found" as const };
    if (status === "published" && publishBlockers(p).length) return { ok: false as const, reason: "blocked" as const };
    commit(cache.map((x) => (x.id === id ? { ...x, status, updatedAt: new Date().toISOString().slice(0, 10) } : x)));
    audit(id, "status", status);
    return { ok: true as const };
  },
  reset() { commit(structuredClone(PARTNERS_SEED)); audit("*", "reset"); },
  auditLog(): AuditEntry[] { try { return JSON.parse(localStorage.getItem(AUDIT_KEY) || "[]"); } catch { return []; } },
};

const order = (p: Partner, ed: EditionId) => p.editions.find((e) => e.edition === ed)?.displayOrder ?? 999;

/** Minimum conditions before a record may go public. */
export function publishBlockers(p: Partner): ("name" | "logo" | "edition" | "undocumentedCategory")[] {
  const out: ("name" | "logo" | "edition" | "undocumentedCategory")[] = [];
  if (!p.name.fr.trim() || !p.name.en.trim()) out.push("name");
  if (!p.logo) out.push("logo");
  if (!p.editions.length) out.push("edition");
  // A category or contribution may only be shown if documented.
  if (p.editions.some((e) => (e.categories.length || e.contribution) && !e.contributionDocumented)) out.push("undocumentedCategory");
  return out;
}

export function usePartners() {
  return useSyncExternalStore(partnerRepo.subscribe, partnerRepo.all, partnerRepo.all);
}
