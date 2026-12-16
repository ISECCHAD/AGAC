import { field } from "@/i18n/field";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpenText, Building2, FileText, Gauge, GraduationCap, Lightbulb, MessagesSquare, Newspaper, Search, UserRound } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { NAV, UI } from "@/content/ui";
import { PILLARS } from "@/content/pillars";
import { INDICATORS, THEME_LABEL } from "@/content/indicators";
import { partnerStore, usePartners } from "@/lib/partnerStore";
import { CONTENT_AVAILABLE, contentApi, type Article, type Publication } from "@/lib/content";
import { learningApi, pick, type Course } from "@/lib/learning";
import { connectApi, type CommunityOverview, type DirectoryEntry } from "@/lib/connect";
import { useAuth } from "@/lib/auth";
import { innovationApi, type Opportunity } from "@/lib/innovation";

type Group = "page" | "indicator" | "partner" | "article" | "publication" | "course" | "community" | "person" | "opportunity";
type Hit = { id: string; group: Group; title: string; hint: string; href: string };
type Remote = { articles: Article[]; publications: Publication[]; courses: Course[]; communities: CommunityOverview[]; people: DirectoryEntry[]; opportunities: Opportunity[] };
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Unified search over PUBLISHED content only (drafts/pending partners are never indexed). */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, to, lang } = useLocale();
  const nav = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const store = usePartners(); // re-index when partner data loads or changes
  // Server content is fetched once, on first open, through the PUBLIC queries only
  // (published rows; RLS enforces the same), so drafts can never appear here.
  const [remote, setRemote] = useState<Partial<Remote>>({});
  // The cache is keyed on language AND session: directory rows depend on who is asking
  // (members-only profiles), so signing out must drop them rather than keep showing them.
  const auth = useAuth();
  const key = `${lang}|${auth.session?.user.id ?? "anon"}`;
  const [remoteKey, setRemoteKey] = useState<string | null>(null);
  useEffect(() => { setRemote((r) => ({ ...r, people: undefined })); setRemoteKey(null); }, [auth.session?.user.id]);
  useEffect(() => {
    if (!open || !CONTENT_AVAILABLE || remoteKey === key) return;
    setRemoteKey(key);
    const keep = <T,>(p: Promise<T>) => p.catch(() => undefined);
    Promise.all([keep(contentApi.publicArticles(lang)), keep(contentApi.publicPublications()), keep(learningApi.publicCourses()), keep(connectApi.communities()), keep(connectApi.directory()), keep(innovationApi.publicOpportunities())])
      .then(([articles, publications, courses, communities, people, opportunities]) => setRemote({ articles, publications, courses, communities, people, opportunities }));
  }, [open, lang, key, remoteKey]);

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(""); setActive(0); requestAnimationFrame(() => inputRef.current?.focus()); }
    if (!open && d.open) d.close();
  }, [open]);

  const index = useMemo<Hit[]>(() => [
    ...NAV.map((n) => ({ id: "nav-" + n.key, group: "page" as const, title: t(n.label), hint: "", href: to(n.key) })),
    { id: "nav-archive", group: "page", title: "AGAC 2025", hint: lang === "ar" ? "أرشيف الدورة" : lang === "fr" ? "Archive de l'édition" : "Edition archive", href: to("archive") },
    ...PILLARS.map((p) => ({ id: "pl-" + p.id, group: "page" as const, title: t(p.name), hint: t(p.tagline), href: to(p.route) })),
    ...INDICATORS.map((i) => ({ id: "ind-" + i.id, group: "indicator" as const, title: t(i.name), hint: `${t(THEME_LABEL[i.theme])} · ${i.source.name}`, href: to("intelligence") + "#" + i.id })),
    ...partnerStore.publishedFor("2025").map((p) => ({ id: "pt-" + p.id, group: "partner" as const, title: t(p.name), hint: "AGAC 2025", href: to("partners", p.slug) })),
    ...(remote.courses ?? []).map((c) => ({ id: "co-" + c.id, group: "course" as const, title: pick(c, lang).text, hint: field(c, "summary", lang).text ?? "", href: to("formation", c.slug) })),
    ...(remote.opportunities ?? []).map((o) => ({ id: "op-" + o.id, group: "opportunity" as const, title: pick(o, lang).text, hint: o.organiser, href: to("innovation", o.slug) })),
    ...(remote.communities ?? []).map((c) => ({ id: "cm-" + c.id, group: "community" as const, title: field(c, "name", lang).text, hint: field(c, "description", lang).text?.slice(0, 120) ?? "", href: to("connect", c.slug) })),
    ...(remote.people ?? []).map((d) => ({ id: "pe-" + d.id, group: "person" as const, title: d.display_name, hint: [d.headline, d.organisation].filter(Boolean).join(", "), href: `${to("connect")}?q=${encodeURIComponent(d.display_name)}#dir-title` })),
    ...(remote.publications ?? []).map((p) => ({ id: "pu-" + p.id, group: "publication" as const, title: p.title, hint: [p.authors.join(", "), p.publisher].filter(Boolean).join(", "), href: to("datalab", p.slug) })),
    ...(remote.articles ?? []).map((a) => ({ id: "ar-" + a.id, group: "article" as const, title: a.title, hint: a.summary ?? "", href: to("news", a.slug) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [lang, store.list, remote]);

  const hits = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return index.filter((h) => h.group === "page").slice(0, 8);
    return index.filter((h) => norm(h.title + " " + h.hint).includes(n)).slice(0, 12);
  }, [q, index]);

  const go = (h: Hit) => { onClose(); nav(h.href); };
  const icon = { page: FileText, indicator: Gauge, partner: Building2, article: Newspaper, publication: BookOpenText, course: GraduationCap, community: MessagesSquare, person: UserRound, opportunity: Lightbulb };
  const groupLabel = { page: { fr: "Page", en: "Page", ar: "صفحة" }, indicator: { fr: "Indicateur", en: "Indicator", ar: "مؤشر" }, partner: { fr: "Partenaire", en: "Partner", ar: "شريك" },
    article: { fr: "Article", en: "Article", ar: "مقال" }, publication: { fr: "Document", en: "Document", ar: "وثيقة" }, course: { fr: "Formation", en: "Course", ar: "دورة تدريبية" }, community: { fr: "Communauté", en: "Community", ar: "مجتمع" }, person: { fr: "Membre", en: "Member", ar: "عضو" }, opportunity: { fr: "Opportunité", en: "Opportunity", ar: "فرصة" } };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={t(UI.search)}
      className="mt-[10vh] w-[min(40rem,calc(100%-2rem))] rounded-lg border hairline bg-surface-elevated p-0 shadow-lg backdrop:bg-graphite/40">
      <div className="flex items-center gap-3 border-b hairline px-4">
        <Search aria-hidden className="size-4 text-ink-secondary" />
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && hits[active]) go(hits[active]);
          }}
          role="combobox" aria-expanded="true" aria-controls="search-results" aria-activedescendant={hits[active]?.id}
          placeholder={t(UI.searchPlaceholder)} aria-label={t(UI.search)}
          className="h-14 flex-1 bg-transparent text-body outline-none placeholder:text-ink-secondary/80" />
        <kbd className="rounded border hairline px-1.5 text-meta text-ink-secondary">Esc</kbd>
      </div>
      <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {hits.length === 0 && <li className="px-3 py-6 text-center text-small text-ink-secondary">{t(UI.searchEmpty)}</li>}
        {hits.map((h, i) => {
          const Icon = icon[h.group];
          return (
            <li key={h.id} id={h.id} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start ${i === active ? "bg-canopy/[0.07]" : ""}`}>
                <Icon aria-hidden className="size-4 shrink-0 text-moss-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-small font-medium text-ink">{h.title}</span>
                  {h.hint && <span className="block truncate text-caption text-ink-secondary">{h.hint}</span>}
                </span>
                <span className="text-meta uppercase text-ink-secondary">{t(groupLabel[h.group])}</span>
                <ArrowRight aria-hidden className="size-4 text-ink-secondary" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="border-t hairline px-4 py-2.5 text-caption text-ink-secondary">{t(UI.searchScope)}</p>
    </dialog>
  );
}
