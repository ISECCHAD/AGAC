import { useMemo, useState } from "react";
import { ExternalLink, FlaskConical, PlugZap } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CLASS_LABEL, COVERAGE_STAGES, INDICATORS, THEME_LABEL, type IndicatorClass, type Theme } from "@/content/indicators";
import { PILLARS } from "@/content/pillars";
import { DefinitionRow, EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { AfricaMap } from "@/components/viz/AfricaMap";
import { DemoChart } from "@/components/viz/DemoChart";
import { Seo } from "@/components/layout/Seo";
import { cn } from "@/lib/cn";

const C = {
  title: { fr: "Intelligence climatique et territoriale", en: "Climate & territorial intelligence" },
  lead: {
    fr: "Catalogue des indicateurs climatiques pour le Tchad, territoire de référence. Chaque indicateur documente sa définition, son unité, sa couverture, sa source, sa méthode, ses limites et sa nature (observation, réanalyse, projection ou prévision).",
    en: "Catalogue of climate indicators for Chad, the reference territory. Each indicator documents its definition, unit, coverage, source, method, limitations and nature (observation, reanalysis, projection or forecast).",
  },
  integrity: { fr: "Aucune valeur n'est affichée", en: "No values are displayed" },
  integrityBody: {
    fr: "Aucun jeu de données n'est encore connecté. Les sources ci-dessous sont identifiées ; les valeurs, cartes et exports apparaîtront après mise en place et validation des chaînes d'ingestion (Phase 5).",
    en: "No dataset is connected yet. The sources below are identified; values, maps and exports will appear after ingestion pipelines are built and validated (Phase 5).",
  },
  filters: { fr: "Filtrer les indicateurs", en: "Filter indicators" },
  theme: { fr: "Thème", en: "Theme" },
  nature: { fr: "Nature", en: "Nature" },
  all: { fr: "Tous", en: "All" },
  results: { fr: "indicateur(s)", en: "indicator(s)" },
  none: { fr: "Aucun indicateur ne correspond à ces filtres.", en: "No indicator matches these filters." },
  definition: { fr: "Définition", en: "Definition" },
  unit: { fr: "Unité", en: "Unit" },
  coverage: { fr: "Couverture", en: "Coverage" },
  period: { fr: "Période", en: "Period" },
  resolution: { fr: "Résolution", en: "Resolution" },
  source: { fr: "Source", en: "Source" },
  updated: { fr: "Mise à jour", en: "Last update" },
  method: { fr: "Méthodologie", en: "Methodology" },
  limits: { fr: "Limites", en: "Limitations" },
  classification: { fr: "Classification", en: "Classification" },
  notConnected: { fr: "Non connecté — aucune donnée ingérée", en: "Not connected — no data ingested" },
  capabilities: { fr: "Capacités du module", en: "Module capabilities" },
  roadmap: { fr: "Extension géographique progressive", en: "Progressive geographic expansion" },
  roadmapNote: {
    fr: "La couverture continentale n'est pas opérationnelle. Chaque extension sera annoncée lorsque les données correspondantes seront validées.",
    en: "Continental coverage is not operational. Each expansion will be announced when the corresponding data is validated.",
  },
  demoTitle: { fr: "Composant de série temporelle — démonstration", en: "Time-series component — demonstration" },
  demoLead: {
    fr: "Ce graphique illustre le composant qui affichera les séries réelles. Les valeurs sont générées et ne représentent aucune mesure.",
    en: "This chart illustrates the component that will display real series. Values are generated and represent no measurement.",
  },
  stage: { active: { fr: "En cours", en: "Active" }, next: { fr: "Prochaine étape", en: "Next" }, later: { fr: "Ultérieur", en: "Later" } },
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
      <PageHeader eyebrow={<>01 · AGAC Intelligence</>} title={t(C.title)} lead={t(C.lead)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={pillar.status} /><Tag>{pillar.phase}</Tag></div>
      </PageHeader>

      <Section className="!pt-10">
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
              <AfricaMap emphasis="chad" variant="light" label={lang === "fr" ? "Tchad, territoire de référence" : "Chad, reference territory"} className="mx-auto max-w-[12rem]" />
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
                      <h2 className="text-h3">{t(ind.name)}</h2>
                      <p className="text-small text-ink-secondary">{t(ind.definition)}</p>
                    </div>
                    <div className="flex items-center gap-4 text-caption">
                      <span className="font-mono text-ink-secondary">{ind.unit}</span>
                      <span className="flex items-center gap-1 text-status-warning"><PlugZap aria-hidden className="size-3.5" />{lang === "fr" ? "Non connecté" : "Not connected"}</span>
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
                      <a href={ind.source.url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 font-medium">
                        {ind.source.name}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{lang === "fr" ? "(nouvel onglet)" : "(new tab)"}</span>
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

      <Section>
        <div className="mb-6 flex items-start gap-3">
          <FlaskConical aria-hidden className="mt-1 size-5 text-status-warning" />
          <div className="space-y-1"><h2 className="text-h2">{t(C.demoTitle)}</h2><p className="max-w-prose text-ink-secondary">{t(C.demoLead)}</p></div>
        </div>
        <DemoChart />
      </Section>
    </>
  );
}
