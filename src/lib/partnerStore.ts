import { useEffect, useSyncExternalStore } from "react";
import { PARTNERS_SEED, type EditionId, type Partner, type PartnerStatus } from "@/content/partners.seed";
import { BACKEND } from "./supabase";
import { localBackend, supabaseBackend, type AuditEntry, type PartnerBackend } from "./partnerBackends";

/* ---------------------------------------------------------------------------
   Partner store: one cache + loading state over the active backend.
   - local    → browser-only prototype (no server, no security)
   - supabase → Postgres with RLS; visitors receive published rows only, and
                every write is checked server-side.
   ------------------------------------------------------------------------- */

export const backend: PartnerBackend = BACKEND === "supabase" ? supabaseBackend : localBackend;
type Scope = "public" | "all";
type State = { list: Partner[]; scope: Scope | null; status: "idle" | "loading" | "ready" | "error"; error?: string };

function initial(): State {
  if (backend.kind !== "local") return { list: [], scope: null, status: "idle" };
  // Local data is synchronous: start ready to avoid a loading flash.
  try {
    const raw = localStorage.getItem("agac.partners.v2");
    if (raw) return { list: JSON.parse(raw), scope: "all", status: "ready" };
  } catch { /* fall through */ }
  return { list: structuredClone(PARTNERS_SEED), scope: "all", status: "ready" };
}

let state: State = initial();
const listeners = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; listeners.forEach((l) => l()); };
let inflight: Promise<void> | null = null;

async function load(scope: Scope) {
  set({ status: "loading", error: undefined });
  try {
    const list = scope === "all" ? await backend.loadAll() : await backend.loadPublic();
    set({ list, scope, status: "ready" });
  } catch (e) {
    set({ status: "error", error: e instanceof Error ? e.message : String(e) });
  }
}

export const partnerStore = {
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,
  /** Load if not yet loaded at this scope ("all" satisfies "public"). */
  ensure(scope: Scope) {
    if (state.status === "loading" && inflight) return inflight;
    if (state.status === "ready" && (state.scope === "all" || state.scope === scope)) return Promise.resolve();
    inflight = load(scope).finally(() => { inflight = null; });
    return inflight;
  },
  reload(scope: Scope = state.scope ?? "public") { inflight = load(scope).finally(() => { inflight = null; }); return inflight; },
  /** Drop privileged data (e.g. after sign-out). */
  invalidate() { set({ list: [], scope: null, status: "idle" }); },

  publishedFor(edition: EditionId) {
    return state.list
      .filter((p) => p.status === "published" && p.editions.some((e) => e.edition === edition))
      .sort((a, b) => order(a, edition) - order(b, edition));
  },
  bySlug: (slug: string) => state.list.find((p) => p.slug === slug),

  async save(p: Partner, logoFile?: File | null) { await backend.save({ partner: p, logoFile }); await this.reload("all"); },
  async setStatus(id: string, status: PartnerStatus) {
    const p = state.list.find((x) => x.id === id);
    if (status === "published" && p && publishBlockers(p).length) throw new Error("blocked");
    await backend.setStatus(id, status);
    await this.reload("all");
  },
  auditLog: (): Promise<AuditEntry[]> => backend.auditLog(),
  reset: backend.reset ? async () => { await backend.reset!(); await partnerStore.reload("all"); } : undefined,
};

const order = (p: Partner, ed: EditionId) => p.editions.find((e) => e.edition === ed)?.displayOrder ?? 999;

export type Blocker = "name" | "logo" | "edition" | "undocumentedCategory" | "missingEvidence";
/** Mirrors the database guards so the UI explains a refusal before the server issues it. */
export function publishBlockers(p: Partner): Blocker[] {
  const out: Blocker[] = [];
  if (!p.name.fr.trim() || !p.name.en.trim()) out.push("name");
  if (!p.logo) out.push("logo");
  if (!p.editions.length) out.push("edition");
  if (p.editions.some((e) => (e.categories.length || e.contribution) && !e.contributionDocumented)) out.push("undocumentedCategory");
  if (p.editions.some((e) => e.contributionDocumented && !e.evidence?.trim())) out.push("missingEvidence");
  return out;
}

/** Subscribe to the store and make sure data at `scope` is loaded. */
export function usePartners(scope: Scope = "public") {
  const s = useSyncExternalStore(partnerStore.subscribe, partnerStore.get, partnerStore.get);
  useEffect(() => { void partnerStore.ensure(scope); }, [scope]);
  return s;
}
