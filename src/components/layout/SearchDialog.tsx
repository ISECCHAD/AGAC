import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Building2, FileText, Gauge, Search } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { NAV, UI } from "@/content/ui";
import { PILLARS } from "@/content/pillars";
import { INDICATORS, THEME_LABEL } from "@/content/indicators";
import { partnerStore, usePartners } from "@/lib/partnerStore";

type Hit = { id: string; group: "page" | "indicator" | "partner"; title: string; hint: string; href: string };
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

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(""); setActive(0); requestAnimationFrame(() => inputRef.current?.focus()); }
    if (!open && d.open) d.close();
  }, [open]);

  const index = useMemo<Hit[]>(() => [
    ...NAV.map((n) => ({ id: "nav-" + n.key, group: "page" as const, title: t(n.label), hint: "", href: to(n.key) })),
    { id: "nav-archive", group: "page", title: "AGAC 2025", hint: lang === "fr" ? "Archive de l'édition" : "Edition archive", href: to("archive") },
    ...PILLARS.map((p) => ({ id: "pl-" + p.id, group: "page" as const, title: t(p.name), hint: t(p.tagline), href: to(p.route) })),
    ...INDICATORS.map((i) => ({ id: "ind-" + i.id, group: "indicator" as const, title: t(i.name), hint: `${t(THEME_LABEL[i.theme])} · ${i.source.name}`, href: to("intelligence") + "#" + i.id })),
    ...partnerStore.publishedFor("2025").map((p) => ({ id: "pt-" + p.id, group: "partner" as const, title: t(p.name), hint: "AGAC 2025", href: to("partners", p.slug) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [lang, store.list]);

  const hits = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return index.filter((h) => h.group === "page").slice(0, 8);
    return index.filter((h) => norm(h.title + " " + h.hint).includes(n)).slice(0, 12);
  }, [q, index]);

  const go = (h: Hit) => { onClose(); nav(h.href); };
  const icon = { page: FileText, indicator: Gauge, partner: Building2 };
  const groupLabel = { page: { fr: "Page", en: "Page" }, indicator: { fr: "Indicateur", en: "Indicator" }, partner: { fr: "Partenaire", en: "Partner" } };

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
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left ${i === active ? "bg-canopy/[0.07]" : ""}`}>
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
