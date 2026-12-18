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
  const [year, setYear] = useState(""); const [who, setWho] = useState("");
  const active = !!(q || type || theme || geo || doclang || year || who);
  const reset = () => { setQ(""); setType(""); setTheme(""); setGeo(""); setDoclang(""); setYear(""); setWho(""); };
  const all = res.data ?? [];
  const facets = useMemo(() => {
    const typeOrder = Object.keys(PUBLICATION_TYPE);
    const collator = new Intl.Collator(lang);
    return {
      types: [...new Set(all.map((x) => x.doc_type))].sort((a, b) => typeOrder.indexOf(a) - typeOrder.indexOf(b)),
      themes: [...new Set(all.flatMap((x) => x.themes))], geos: [...new Set(all.flatMap((x) => x.geographies))], langs: [...new Set(all.map((x) => x.language))],
      years: [...new Set(all.map((x) => x.published_on?.slice(0, 4)).filter((y): y is string => !!y))].sort().reverse(),
      publishers: [...new Set(all.map((x) => x.publisher?.trim()).filter((v): v is string => !!v))].sort(collator.compare),
      authors: [...new Set(all.flatMap((x) => x.authors.map((a) => a.trim())).filter(Boolean))].sort(collator.compare),
    };
  }, [all, lang]);
  const list = all.filter((x) =>
    (!type || x.doc_type === type) && (!theme || x.themes.includes(theme)) && (!geo || x.geographies.includes(geo)) && (!doclang || x.language === doclang) &&
    (!year || x.published_on?.startsWith(year)) &&
    (!who || (who.startsWith("p:") ? x.publisher?.trim() === who.slice(2) : x.authors.some((a) => a.trim() === who.slice(2)))) &&
    (!q.trim() || norm([x.title, x.authors.join(" "), x.publisher ?? "", x.abstract_fr ?? "", x.abstract_en ?? "", x.abstract_ar ?? ""].join(" ")).includes(norm(q.trim()))));
  const select = "h-10 w-full min-w-0 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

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
        <div className="mb-6 max-w-3xl space-y-2">
          <h2 className="text-h2">{ar ? "مستودع المعرفة المناخية" : fr ? "Dépôt de connaissances climatiques" : "Climate Knowledge Repository"}</h2>
          <p className="text-ink-secondary">{ar ? "تقارير وموجزات سياسات وأوراق تقنية وتقييمات مناخية ودراسات وتقارير استشارة الشباب وموارد تعليمية مفتوحة. لكل وثيقة سجل بيانات وصفية مُتحقَّق منه وعنوان دائم." : fr ? "Rapports, notes de politique, documents techniques, évaluations climatiques, études, rapports de consultation des jeunes et ressources éducatives libres. Chaque document a une fiche de métadonnées vérifiée et une adresse permanente." : "Reports, policy briefs, technical papers, climate assessments, studies, youth consultation reports and open educational resources. Every document has a verified metadata record and a permanent address."}</p>
        </div>
        {res.status === "unavailable" ? (
          <EmptyState icon={BookOpenText} title={ar ? "المكتبة غير متصلة" : fr ? "Bibliothèque non connectée" : "Library not connected"}>
            {ar ? "ستظهر المكتبة حين يعمل خادم البنية التحتية. لا تُعرض أي وثائق وهمية." : fr ? "La bibliothèque s'affichera lorsque le serveur de l'infrastructure sera en service. Aucun document fictif n'est présenté." : "The library will appear once the infrastructure server is live. No placeholder documents are shown."}
          </EmptyState>
        ) : (
          <>
            <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="relative block sm:col-span-2 lg:col-span-3"><span className="sr-only">{ar ? "البحث في المكتبة" : fr ? "Rechercher dans la bibliothèque" : "Search the library"}</span>
                <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "العنوان، المؤلف، المصدر، الملخص…" : fr ? "Titre, auteur, source, résumé…" : "Title, author, source, abstract…"} className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated ps-9 pe-3 text-small" />
              </label>
              <select aria-label={ar ? "النوع" : fr ? "Type" : "Type"} value={type} onChange={(e) => setType(e.target.value)} className={select}><option value="">{ar ? "جميع الأنواع" : fr ? "Tous les types" : "All types"}</option>{facets.types.map((k) => <option key={k} value={k}>{t(PUBLICATION_TYPE[k as PublicationType])}</option>)}</select>
              <select aria-label={ar ? "الموضوع" : fr ? "Thème" : "Theme"} value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{ar ? "جميع المواضيع" : fr ? "Tous les thèmes" : "All themes"}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
              <select aria-label={ar ? "البلد أو المنطقة" : fr ? "Pays ou région" : "Country or region"} value={geo} onChange={(e) => setGeo(e.target.value)} className={select}><option value="">{ar ? "جميع البلدان والمناطق" : fr ? "Tous les pays et régions" : "All countries and regions"}</option>{facets.geos.map((k) => <option key={k} value={k}>{labelOf(GEO, k, lang)}</option>)}</select>
              <select aria-label={ar ? "لغة الوثيقة" : fr ? "Langue du document" : "Document language"} value={doclang} onChange={(e) => setDoclang(e.target.value)} className={select}><option value="">{ar ? "جميع اللغات" : fr ? "Toutes langues" : "All languages"}</option>{facets.langs.map((k) => <option key={k} value={k}>{labelOf(LANG_NAME, k, lang)}</option>)}</select>
              <select aria-label={ar ? "سنة النشر" : fr ? "Année de publication" : "Publication year"} value={year} onChange={(e) => setYear(e.target.value)} className={select}><option value="">{ar ? "جميع السنوات" : fr ? "Toutes les années" : "All years"}</option>{facets.years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
              <select aria-label={ar ? "المؤسسة أو المؤلف" : fr ? "Institution ou auteur" : "Institution or author"} value={who} onChange={(e) => setWho(e.target.value)} className={select}>
                <option value="">{ar ? "جميع المؤسسات والمؤلفين" : fr ? "Toutes institutions et auteurs" : "All institutions and authors"}</option>
                {facets.publishers.length > 0 && <optgroup label={ar ? "المؤسسات" : fr ? "Institutions" : "Institutions"}>{facets.publishers.map((v) => <option key={"p" + v} value={"p:" + v}>{v}</option>)}</optgroup>}
                {facets.authors.length > 0 && <optgroup label={ar ? "المؤلفون" : fr ? "Auteurs" : "Authors"}>{facets.authors.map((v) => <option key={"a" + v} value={"a:" + v}>{v}</option>)}</optgroup>}
              </select>
            </div>
            {active && <button type="button" onClick={reset} className="link -mt-3 mb-6 inline-flex min-h-6 items-center text-small font-medium">{ar ? "مسح المرشّحات" : fr ? "Effacer les filtres" : "Clear filters"}</button>}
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
