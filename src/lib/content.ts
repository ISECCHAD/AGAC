import type { Locale } from "@/i18n/locale";
import { useCallback, useEffect, useState } from "react";
import type { PartnerStatus } from "@/content/partners.seed";
import type { ArticleCategory, PublicationType } from "@/content/library";
import { BACKEND, getSupabase } from "./supabase";

/* News & Data Lab data access. Server mode only: in local mode these return an
   explicit "not connected" state — there is no fake local content. */

export type EditorialStatus = PartnerStatus;
export type Article = {
  id: string; translation_group: string; locale: Locale; slug: string; title: string; summary: string | null; body: string;
  category: ArticleCategory; tags: string[]; byline: string | null; featured: boolean; status: EditorialStatus;
  published_at: string | null; updated_at: string;
};
export type Publication = {
  id: string; slug: string; title: string; authors: string[]; publisher: string | null; published_on: string | null; url: string | null;
  language: string; doc_type: PublicationType; themes: string[]; geographies: string[]; abstract_fr: string | null; abstract_en: string | null; abstract_ar?: string | null;
  references_text: string | null; agac_produced: boolean; status: EditorialStatus; updated_at: string;
};

export const CONTENT_AVAILABLE = BACKEND === "supabase";
const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const ARTICLE_COLS = "id, translation_group, locale, slug, title, summary, body, category, tags, byline, featured, status, published_at, updated_at";
const PUB_COLS = "id, slug, title, authors, publisher, published_on, url, language, doc_type, themes, geographies, abstract_fr, abstract_en, abstract_ar, references_text, agac_produced, status, updated_at";

export const contentApi = {
  // RLS returns only published + already-dated rows to visitors; the explicit filters
  // also keep staff from seeing drafts on public pages.
  async publicArticles(locale: Locale) {
    const sb = await getSupabase();
    return must(await sb.from("articles").select(ARTICLE_COLS).eq("locale", locale).eq("status", "published").lte("published_at", new Date().toISOString()).order("featured", { ascending: false }).order("published_at", { ascending: false })) as Article[];
  },
  /** Find an article by slug in any language (used to redirect to the right translation). */
  async articleBySlug(slug: string) {
    const sb = await getSupabase();
    return must(await sb.from("articles").select(ARTICLE_COLS).eq("slug", slug).eq("status", "published").lte("published_at", new Date().toISOString())) as Article[];
  },
  async translations(group: string) {
    const sb = await getSupabase();
    return must(await sb.from("articles").select("locale, slug").eq("translation_group", group).eq("status", "published").lte("published_at", new Date().toISOString())) as Pick<Article, "locale" | "slug">[];
  },
  async staffArticles() {
    const sb = await getSupabase();
    return must(await sb.from("articles").select(ARTICLE_COLS).order("updated_at", { ascending: false })) as Article[];
  },
  async saveArticle(a: Partial<Article> & { id?: string }) {
    const sb = await getSupabase();
    const { id, status: _s, published_at: _p, updated_at: _u, ...row } = a;
    if (id) must(await sb.from("articles").update(row).eq("id", id));
    else must(await sb.from("articles").insert({ ...row, status: "draft" }));
  },
  async setArticleStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("articles").update({ status }).eq("id", id)); },
  async deleteArticle(id: string) { const sb = await getSupabase(); must(await sb.from("articles").delete().eq("id", id)); },

  async publicPublications() {
    const sb = await getSupabase();
    return must(await sb.from("publications").select(PUB_COLS).eq("status", "published").order("published_on", { ascending: false })) as Publication[];
  },
  async publicationBySlug(slug: string) {
    const sb = await getSupabase();
    return (must(await sb.from("publications").select(PUB_COLS).eq("slug", slug).eq("status", "published")) as Publication[])[0] ?? null;
  },
  async staffPublications() {
    const sb = await getSupabase();
    return must(await sb.from("publications").select(PUB_COLS).order("updated_at", { ascending: false })) as Publication[];
  },
  async savePublication(p: Partial<Publication> & { id?: string }) {
    const sb = await getSupabase();
    const { id, status: _s, updated_at: _u, ...row } = p;
    if (id) must(await sb.from("publications").update(row).eq("id", id));
    else must(await sb.from("publications").insert({ ...row, status: "draft" }));
  },
  async setPublicationStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("publications").update({ status }).eq("id", id)); },
  async deletePublication(id: string) { const sb = await getSupabase(); must(await sb.from("publications").delete().eq("id", id)); },

  async deleteMyAccount() { const sb = await getSupabase(); must(await sb.rpc("delete_my_account")); await sb.auth.signOut(); },
};

export type Async<T> = { status: "unavailable" | "loading" | "ready" | "error"; data?: T; error?: string; reload: () => void };
/** Small async hook with explicit unavailable/loading/error states. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): Async<T> {
  const [s, setS] = useState<Omit<Async<T>, "reload">>({ status: CONTENT_AVAILABLE ? "loading" : "unavailable" });
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    if (!CONTENT_AVAILABLE) return;
    let live = true;
    setS((p) => ({ ...p, status: "loading", error: undefined }));
    run().then((data) => live && setS({ status: "ready", data }), (e) => live && setS({ status: "error", error: e instanceof Error ? e.message : String(e) }));
    return () => { live = false; };
  }, [run, tick]);
  return { ...s, reload: () => setTick((t) => t + 1) };
}

export const slugify = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
