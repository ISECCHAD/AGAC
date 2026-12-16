import { useMemo, useState } from "react";
import { ExternalLink, PlugZap } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CLASS_LABEL, COVERAGE_STAGES, INDICATORS, THEME_LABEL, type IndicatorClass, type Theme } from "@/content/indicators";
import { PILLARS } from "@/content/pillars";
import { Photo } from "@/components/Photo";
import { PHOTOS } from "@/content/photos";
import { DefinitionRow, EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { AfricaMap } from "@/components/viz/AfricaMap";
import { EmissionsDashboard } from "@/components/viz/EmissionsDashboard";
import { Seo } from "@/components/layout/Seo";
import { cn } from "@/lib/cn";

const C = {
  title: { fr: "Intelligence climatique et territoriale", en: "Climate & territorial intelligence", ar: "الذكاء المناخي والإقليمي" },
  lead: {
    fr: "Catalogue des indicateurs climatiques pour le Tchad, territoire de référence. Chaque indicateur documente sa définition, son unité, sa couverture, sa source, sa méthode, ses limites et sa nature (observation, réanalyse, projection ou prévision).",
    en: "Catalogue of climate indicators for Chad, the reference territory. Each indicator documents its definition, unit, coverage, source, method, limitations and nature (observation, reanalysis, projection or forecast).", ar: "فهرس المؤشرات المناخية لتشاد، الإقليم المرجعي. يوثّق كل مؤشر تعريفه ووحدته ونطاقه ومصدره ومنهجيته وحدوده وطبيعته (رصد، إعادة تحليل، إسقاط أو توقّع).",
  },
  integrity: { fr: "Indicateurs territoriaux : pas encore de valeurs", en: "Territorial indicators: no values yet", ar: "المؤشرات الإقليمية: لا قيم بعد" },
  integrityBody: {
    fr: "Les indicateurs ci-dessous (précipitations, température, végétation…) ne sont pas encore connectés : leurs sources sont identifiées, et leurs valeurs n'apparaîtront qu'après mise en place et validation des chaînes d'ingestion. Seul le tableau de bord des émissions ci-dessus affiche des données réelles.",
    en: "The indicators below (rainfall, temperature, vegetation…) are not connected yet: their sources are identified, and values will only appear once ingestion pipelines are built and validated. Only the emissions dashboard above shows real data.", ar: "المؤشرات أدناه (الأمطار، الحرارة، الغطاء النباتي…) غير متصلة بعد: مصادرها محدَّدة، ولن تظهر القيم إلا بعد بناء مسارات الاستيعاب والمصادقة عليها. وحدها لوحة الانبعاثات أعلاه تعرض بيانات حقيقية.",
  },
  dashTitle: { fr: "Émissions et responsabilité climatique en Afrique", en: "Emissions and climate responsibility in Africa", ar: "الانبعاثات والمسؤولية المناخية في أفريقيا" },
  dashLead: {
    fr: "Données réelles et sourcées pour 54 pays africains depuis 1990 : émissions par habitant, émissions totales et contribution historique au réchauffement. Le Tchad est sélectionné par défaut.",
    en: "Real, sourced data for 54 African countries since 1990: per-person emissions, total emissions and historical contribution to warming. Chad is selected by default.", ar: "بيانات حقيقية وموثَّقة المصدر لـ 54 بلدًا أفريقيًا منذ 1990: الانبعاثات للفرد، والانبعاثات الإجمالية، والمساهمة التاريخية في الاحترار. تشاد مختارة افتراضيًا.",
  },
  catalogueTitle: { fr: "Catalogue des indicateurs territoriaux", en: "Territorial indicator catalogue", ar: "فهرس المؤشرات الإقليمية" },
  filters: { fr: "Filtrer les indicateurs", en: "Filter indicators", ar: "تصفية المؤشرات" },
  theme: { fr: "Thème", en: "Theme", ar: "الموضوع" },
  nature: { fr: "Nature", en: "Nature", ar: "الطبيعة" },
  all: { fr: "Tous", en: "All", ar: "الكل" },
  results: { fr: "indicateur(s)", en: "indicator(s)", ar: "مؤشر (مؤشرات)" },
  none: { fr: "Aucun indicateur ne correspond à ces filtres.", en: "No indicator matches these filters.", ar: "لا يوجد مؤشر مطابق لهذه المرشّحات." },
  definition: { fr: "Définition", en: "Definition", ar: "التعريف" },
  unit: { fr: "Unité", en: "Unit", ar: "الوحدة" },
  coverage: { fr: "Couverture", en: "Coverage", ar: "النطاق" },
  period: { fr: "Période", en: "Period", ar: "الفترة" },
  resolution: { fr: "Résolution", en: "Resolution", ar: "الدقة المكانية" },
  source: { fr: "Source", en: "Source", ar: "المصدر" },
  updated: { fr: "Mise à jour", en: "Last update", ar: "آخر تحديث" },
  method: { fr: "Méthodologie", en: "Methodology", ar: "المنهجية" },
  limits: { fr: "Limites", en: "Limitations", ar: "الحدود" },
  classification: { fr: "Classification", en: "Classification", ar: "التصنيف" },
  notConnected: { fr: "Non connecté, aucune donnée intégrée", en: "Not connected, no data loaded", ar: "غير متصل، لم تُحمَّل أي بيانات" },
  capabilities: { fr: "Capacités du module", en: "Module capabilities", ar: "إمكانات الوحدة" },
  roadmap: { fr: "Extension géographique progressive", en: "Progressive geographic expansion", ar: "توسّع جغرافي تدريجي" },
  roadmapNote: {
    fr: "La couverture continentale n'est pas opérationnelle. Chaque extension sera annoncée lorsque les données correspondantes seront validées.",
    en: "Continental coverage is not operational. Each expansion will be announced when the corresponding data is validated.", ar: "التغطية القارية غير عاملة. سيُعلن عن كل توسّع حين يُصادق على البيانات المقابلة.",
  },
  stage: { active: { fr: "En cours", en: "Active", ar: "نشِط" }, next: { fr: "Prochaine étape", en: "Next", ar: "التالي" }, later: { fr: "Ultérieur", en: "Later", ar: "لاحقًا" } },
};

export default function Intelligence() {
  const { t, lang } = useLocale();
  const [theme, setTheme] = useState<Theme | "all">("all");
  const [klass, setKlass] = useState<IndicatorClass | "all">("all");
  const pillar = PILLARS.find((p) => p.id === "intelligence")!;
  const list = useMemo(() => INDICATORS.filter((i) => (theme === "all" || i.theme === theme) && (klass === "all" || i.classification === klass)), [theme, klass]);

  const chip = (active: boolean) => cn("rounded-full border px-3 py-1 text-caption font-medium transition-colors",
    active ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated text-ink hover:border-canopy");

  return (
    <>
      <Seo title={t(C.title)} description={t(C.lead)} />
      <PageHeader scene="challenges" eyebrow={<>01 · AGAC Intelligence</>} title={t(C.title)} lead={t(C.lead)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={pillar.status} /><Tag>{t(pillar.phase)}</Tag></div>
      </PageHeader>

      <Section className="!pt-10" aria-labelledby="dash-title">
        <div className="mb-6 max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2"><StatusPill status="live" /><Tag>Our World in Data · CC BY 4.0</Tag></div>
          <h2 id="dash-title" className="text-h2">{t(C.dashTitle)}</h2>
          <p className="text-ink-secondary">{t(C.dashLead)}</p>
        </div>
        <EmissionsDashboard />
      </Section>

      <Section className="border-t hairline" labelledBy="space-title">
        <div className="mb-8 max-w-3xl space-y-2">
          <h2 id="space-title" className="text-h2">{lang === "ar" ? "الإقليم كما يُرى من الفضاء" : lang === "fr" ? "Le territoire vu depuis l'espace" : "The territory seen from space"}</h2>
          <p className="text-ink-secondary">{lang === "ar" ? "صور من NASA منشورة مع مصدرها. تُظهر ما يمكن أن يكشفه رصد الأرض في تشاد؛ أما المؤشرات الإقليمية الخاصة بـ AGAC Intelligence فلا تزال مُخطَّطة." : lang === "fr"
            ? "Images de la NASA, publiées avec leur source. Elles illustrent ce que l'observation de la Terre permet de lire au Tchad ; les indicateurs territoriaux propres à AGAC Intelligence sont encore prévus."
            : "NASA images, published with their source. They show what Earth observation can reveal in Chad; AGAC Intelligence's own territorial indicators are still planned."}</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-2">
          <Photo photo={PHOTOS.lakeChadLandsat2017} sizes="(min-width: 1024px) 600px, 100vw" />
          <Photo photo={PHOTOS.lakeIroIss2024} sizes="(min-width: 1024px) 600px, 100vw" />
        </div>
      </Section>

      <Section className="border-t hairline">
        <h2 className="mb-6 text-h2">{t(C.catalogueTitle)}</h2>
        <Notice tone="warning" title={t(C.integrity)} className="mb-10">{t(C.integrityBody)}</Notice>

        <div className="grid gap-10 lg:grid-cols-[17rem_1fr]">
          {/* Filters */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label={t(C.filters)}>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(C.theme)}</legend>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={theme === "all"} className={chip(theme === "all")} onClick={() => setTheme("all")}>{t(C.all)}</button>
                {(Object.keys(THEME_LABEL) as Theme[]).map((k) => (
                  <button key={k} type="button" aria-pressed={theme === k} className={chip(theme === k)} onClick={() => setTheme(k)}>{t(THEME_LABEL[k])}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(C.nature)}</legend>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={klass === "all"} className={chip(klass === "all")} onClick={() => setKlass("all")}>{t(C.all)}</button>
                {(Object.keys(CLASS_LABEL) as IndicatorClass[]).map((k) => (
                  <button key={k} type="button" aria-pressed={klass === k} className={chip(klass === k)} onClick={() => setKlass(k)}>{t(CLASS_LABEL[k])}</button>
                ))}
              </div>
            </fieldset>
            <div className="rounded-lg border hairline bg-surface-elevated p-4">
              <AfricaMap emphasis="chad" variant="light" label={lang === "ar" ? "تشاد، الإقليم المرجعي" : lang === "fr" ? "Tchad, territoire de référence" : "Chad, reference territory"} className="mx-auto max-w-[12rem]" />
            </div>
          </aside>

          {/* Catalogue */}
          <div>
            <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold text-ink tabular">{list.length}</span> {t(C.results)}</p>
            {list.length === 0 && <EmptyState title={t(C.none)} />}
            <div className="space-y-4">
              {list.map((ind) => (
                <details key={ind.id} id={ind.id} className="group scroll-mt-28 rounded-lg border hairline bg-surface-elevated open:shadow-lg">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 p-5 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag tone={ind.theme}>{t(THEME_LABEL[ind.theme])}</Tag>
                        <Tag tone={ind.classification === "projection" || ind.classification === "forecast" ? "warning" : "neutral"}>{t(CLASS_LABEL[ind.classification])}</Tag>
                      </div>
                      <h3 className="text-h3">{t(ind.name)}</h3>
                      <p className="text-small text-ink-secondary">{t(ind.definition)}</p>
                    </div>
                    <div className="flex items-center gap-4 text-caption">
                      <span className="font-mono text-ink-secondary">{ind.unit}</span>
                      <span className="flex items-center gap-1 text-status-warning"><PlugZap aria-hidden className="size-3.5" />{lang === "ar" ? "غير متصل" : lang === "fr" ? "Non connecté" : "Not connected"}</span>
                      <span aria-hidden className="text-h3 text-ink-secondary transition-transform group-open:rotate-45">+</span>
                    </div>
                  </summary>
                  <dl className="px-5 pb-5">
                    <DefinitionRow term={t(C.classification)}>{t(CLASS_LABEL[ind.classification])}</DefinitionRow>
                    <DefinitionRow term={t(C.unit)}><span className="font-mono">{ind.unit}</span></DefinitionRow>
                    <DefinitionRow term={t(C.coverage)}>{t(ind.coverage)}</DefinitionRow>
                    <DefinitionRow term={t(C.period)}>{t(ind.period)}</DefinitionRow>
                    <DefinitionRow term={t(C.resolution)}>{t(ind.resolution)}</DefinitionRow>
                    <DefinitionRow term={t(C.source)}>
                      <a href={ind.source.url} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-6 items-center gap-1 font-medium">
                        {ind.source.name}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{lang === "ar" ? "(علامة تبويب جديدة)" : lang === "fr" ? "(nouvel onglet)" : "(new tab)"}</span>
                      </a>
                      <span className="block text-ink-secondary">{ind.source.publisher}</span>
                    </DefinitionRow>
                    <DefinitionRow term={t(C.updated)}>{ind.lastUpdate ?? t(C.notConnected)}</DefinitionRow>
                    <DefinitionRow term={t(C.method)}>{t(ind.methodology)}</DefinitionRow>
                    <DefinitionRow term={t(C.limits)}>{t(ind.limitations)}</DefinitionRow>
                  </dl>
                </details>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section tone="white" className="border-y hairline">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="mb-6 text-h2">{t(C.roadmap)}</h2>
            <ol className="space-y-3">
              {COVERAGE_STAGES.map((s, i) => (
                <li key={i} className="flex items-center gap-4 rounded-md border hairline p-4">
                  <span className={cn("grid size-8 place-items-center rounded-full font-mono text-caption", s.status === "active" ? "bg-canopy text-lime" : "border border-dashed border-line-strong text-ink-secondary")}>{i + 1}</span>
                  <span className="flex-1 font-medium">{t(s.name)}</span>
                  <span className="text-caption text-ink-secondary">{t(C.stage[s.status])}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-caption text-ink-secondary">{t(C.roadmapNote)}</p>
          </div>
          <div>
            <h2 className="mb-6 text-h2">{t(C.capabilities)}</h2>
            <ul className="divide-y divide-line-subtle rounded-md border hairline">
              {pillar.capabilities.map((c, i) => (
                <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

    </>
  );
}
