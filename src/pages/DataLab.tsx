import { field } from "@/i18n/field";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpenText, Search, Sparkles } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { GEO, LANG_NAME, PUBLICATION_TYPE, THEMES, labelOf, type PublicationType } from "@/content/library";
import { PILLARS } from "@/content/pillars";
import { contentApi, useAsync, type Publication } from "@/lib/content";
import { EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function DataLab() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const p = PILLARS.find((x) => x.id === "datalab")!;
  const res = useAsync(() => contentApi.publicPublications(), []);
  const [q, setQ] = useState(""); const [type, setType] = useState(""); const [theme, setTheme] = useState(""); const [geo, setGeo] = useState(""); const [doclang, setDoclang] = useState("");
  const all = res.data ?? [];
  const facets = useMemo(() => ({
    types: [...new Set(all.map((x) => x.doc_type))], themes: [...new Set(all.flatMap((x) => x.themes))],
    geos: [...new Set(all.flatMap((x) => x.geographies))], langs: [...new Set(all.map((x) => x.language))],
  }), [all]);
  const list = all.filter((x) =>
    (!type || x.doc_type === type) && (!theme || x.themes.includes(theme)) && (!geo || x.geographies.includes(geo)) && (!doclang || x.language === doclang) &&
    (!q.trim() || norm([x.title, x.authors.join(" "), x.publisher ?? "", x.abstract_fr ?? "", x.abstract_en ?? "", x.abstract_ar ?? ""].join(" ")).includes(norm(q.trim()))));
  const select = "h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  return (
    <>
      <Seo title={t(p.name)} description={t(p.summary)} />
      <PageHeader scene="challenges" eyebrow={`${p.index} · ${t(p.tagline)}`} title={t(p.name)} lead={t(p.summary)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={p.status} /><Tag>{t(p.phase)}</Tag></div>
      </PageHeader>
      <Section className="!pt-10">
        <Link to={to("assistant")} className="group mb-10 flex items-start gap-4 rounded-lg border border-canopy/30 bg-surface-elevated p-5 hover:shadow-lg">
          <Sparkles aria-hidden className="mt-0.5 size-6 shrink-0 text-moss-ink" />
          <span><span className="block text-h3">{ar ? "مساعد الوثائق من AGAC" : fr ? "Assistant documentaire AGAC" : "AGAC document assistant"} <span className="ms-1 align-middle text-caption font-normal text-ink-secondary">({ar ? "معاينة" : fr ? "aperçu" : "preview"})</span></span>
            <span className="mt-1 block text-small text-ink-secondary">{ar ? "اطرح سؤالًا: تُستمد الإجابة من المحتوى المنشور على البنية التحتية فقط، مع مصادر مرقَّمة." : fr ? "Posez une question : réponse fondée uniquement sur les contenus publiés de l'infrastructure, avec sources numérotées." : "Ask a question: answered only from the infrastructure's published content, with numbered sources."}</span></span>
          <ArrowRight aria-hidden className="ms-auto mt-1 size-5 shrink-0 text-ink-secondary group-hover:text-canopy" />
        </Link>
        <h2 className="mb-6 text-h2">{ar ? "المكتبة البحثية" : fr ? "Bibliothèque de recherche" : "Research library"}</h2>
        {res.status === "unavailable" ? (
          <EmptyState icon={BookOpenText} title={ar ? "المكتبة غير متصلة" : fr ? "Bibliothèque non connectée" : "Library not connected"}>
            {ar ? "ستظهر المكتبة حين يعمل خادم البنية التحتية. لا تُعرض أي وثائق وهمية." : fr ? "La bibliothèque s'affichera lorsque le serveur de l'infrastructure sera en service. Aucun document fictif n'est présenté." : "The library will appear once the infrastructure server is live. No placeholder documents are shown."}
          </EmptyState>
        ) : (
          <>
            <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto]">
              <label className="relative block"><span className="sr-only">{ar ? "البحث في المكتبة" : fr ? "Rechercher dans la bibliothèque" : "Search the library"}</span>
                <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "العنوان، المؤلف، المصدر، الملخص…" : fr ? "Titre, auteur, source, résumé…" : "Title, author, source, abstract…"} className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated ps-9 pe-3 text-small" />
              </label>
              <select aria-label={ar ? "النوع" : fr ? "Type" : "Type"} value={type} onChange={(e) => setType(e.target.value)} className={select}><option value="">{ar ? "جميع الأنواع" : fr ? "Tous les types" : "All types"}</option>{facets.types.map((k) => <option key={k} value={k}>{t(PUBLICATION_TYPE[k as PublicationType])}</option>)}</select>
              <select aria-label={ar ? "الموضوع" : fr ? "Thème" : "Theme"} value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{ar ? "جميع المواضيع" : fr ? "Tous les thèmes" : "All themes"}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
              <select aria-label={ar ? "النطاق الجغرافي" : fr ? "Géographie" : "Geography"} value={geo} onChange={(e) => setGeo(e.target.value)} className={select}><option value="">{ar ? "جميع المناطق" : fr ? "Toutes zones" : "All regions"}</option>{facets.geos.map((k) => <option key={k} value={k}>{labelOf(GEO, k, lang)}</option>)}</select>
              <select aria-label={ar ? "لغة الوثيقة" : fr ? "Langue du document" : "Document language"} value={doclang} onChange={(e) => setDoclang(e.target.value)} className={select}><option value="">{ar ? "جميع اللغات" : fr ? "Toutes langues" : "All languages"}</option>{facets.langs.map((k) => <option key={k} value={k}>{labelOf(LANG_NAME, k, lang)}</option>)}</select>
            </div>
            {res.status === "loading" && <ListSkeleton />}
            {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
            {res.status === "ready" && (
              <>
                <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold tabular text-ink">{list.length}</span> {ar ? "وثيقة (وثائق)" : fr ? "document(s)" : "document(s)"}</p>
                {list.length === 0
                  ? <EmptyState icon={BookOpenText} title={all.length ? (ar ? "لا توجد وثيقة مطابقة" : fr ? "Aucun document ne correspond" : "No document matches") : (ar ? "لم تُنشر أي وثيقة بعد" : fr ? "Aucun document publié pour le moment" : "No documents published yet")}>{all.length ? (ar ? "عدّل البحث أو المرشّحات." : fr ? "Modifiez la recherche ou les filtres." : "Adjust the search or filters.") : (ar ? "يُتحقق من كل وثيقة (المؤلفون، التاريخ، المصدر، المواضيع، النطاق الجغرافي) قبل نشرها." : fr ? "Chaque document est vérifié (auteurs, date, source, thèmes, géographie) avant publication." : "Every document is checked (authors, date, source, themes, geography) before publication.")}</EmptyState>
                  : <ul className="space-y-3">{list.map((x) => <PublicationCard key={x.id} p={x} />)}</ul>}
              </>
            )}
          </>
        )}
        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-h3">{ar ? "إمكانات الوحدة" : fr ? "Capacités du module" : "Module capabilities"}</h2>
            <ul className="divide-y divide-line-subtle rounded-md border hairline bg-surface-elevated">
              {p.capabilities.map((c, i) => <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>)}
            </ul>
          </div>
          <Notice tone="integrity" title={ar ? "ملخصات بالذكاء الاصطناعي مستندة إلى المصادر" : fr ? "Synthèses IA ancrées dans les sources" : "Source-grounded AI summaries"}>
            {ar ? "أي ملخص مولَّد سيذكر الوثائق المتاحة التي يستند إليها ويميّز الوقائع المُتحقَّق منها من التفسير." : fr ? "Toute synthèse générée citera les documents consultables dont elle provient et distinguera faits vérifiés et interprétations." : "Any generated summary will cite the accessible documents it draws on and distinguish verified facts from interpretation."}
            {" "}<Link to={to("contact")} className="link">{ar ? "اقترح وثيقة" : fr ? "Proposer un document" : "Suggest a document"}</Link>
          </Notice>
        </div>
      </Section>
    </>
  );
}

function PublicationCard({ p }: { p: Publication }) {
  const { to, lang } = useLocale();
  const abstract = field(p, "abstract", lang).text ?? "";
  return (
    <li className="group relative rounded-lg border hairline bg-surface-elevated p-5 hover:shadow-lg">
      <div className="flex flex-wrap items-center gap-2 text-caption">
        <Tag>{labelOf(PUBLICATION_TYPE, p.doc_type, lang)}</Tag>
        {p.agac_produced && <Tag tone="vegetation">AGAC</Tag>}
        <span className="text-ink-secondary">{p.published_on?.slice(0, 4)} · {labelOf(LANG_NAME, p.language, lang)}</span>
      </div>
      <h3 className="mt-2 text-h3" lang={p.language}><Link to={to("datalab", p.slug)} className="after:absolute after:inset-0">{p.title}</Link></h3>
      <p className="mt-1 text-small text-ink-secondary">{p.authors.join(", ")}{p.publisher ? `, ${p.publisher}` : ""}</p>
      {abstract && <p className="mt-2 line-clamp-2 text-small">{abstract}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">{p.themes.map((th) => <Tag key={th} tone="water">{labelOf(THEMES, th, lang)}</Tag>)}{p.geographies.map((g) => <Tag key={g}>{labelOf(GEO, g, lang)}</Tag>)}</div>
    </li>
  );
}
