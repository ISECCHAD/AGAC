import { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtDate, intlLocale } from "@/i18n/locale";
import { EMISSION_INDICATORS, countryName, type EmissionIndicator } from "@/content/emissions";
import { CHART, LineChart, LineLegend, type LineSeries } from "./LineChart";
import { ChoroplethLegend, ChoroplethMap, quantileBreaks } from "./ChoroplethMap";

type Dataset = {
  meta: { publisher: string; dataset: string; url: string; commit: string; retrieved: string; licence: string; licenceUrl: string; citation: string; fromYear: number };
  indicators: Record<EmissionIndicator, { title: string; description: string; unit: string; source: string; dateRange: string }>;
  series: Record<string, { name: string; values: Partial<Record<EmissionIndicator, [number, number][]>> }>;
};

/** Validated series colours (dataviz validator, white surface): selected country, Africa, world context. */
const COLORS = { country: "#008C80", africa: "#B8730F", world: CHART.context };

export function EmissionsDashboard() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  /** Arabic uses its own comma. */
  const sep = ar ? "، " : ", ";
  const [data, setData] = useState<Dataset | null>(null);
  const [failed, setFailed] = useState(false);
  const [ind, setInd] = useState<EmissionIndicator>("co2_per_capita");
  const [iso, setIso] = useState("TCD");
  const [mapYear, setMapYear] = useState<number | null>(null);

  // The data file (~110 KB) is code-split: loaded only when the dashboard is shown.
  useEffect(() => { import("@/data/emissions.generated.json").then((m) => setData(m.default as unknown as Dataset), () => setFailed(true)); }, []);

  const nf = useMemo(() => new Intl.NumberFormat(intlLocale(lang), { maximumSignificantDigits: 3 }), [fr]);
  const fmt = (v: number) => nf.format(v);
  const meta = EMISSION_INDICATORS[ind];

  const countries = useMemo(() => data ? Object.keys(data.series).filter((k) => k !== "AFRICA" && k !== "WORLD")
    .map((k) => ({ iso: k, name: countryName(k, lang, data.series[k].name) })).sort((a, b) => a.name.localeCompare(b.name, lang)) : [], [data, lang]);
  const names = useMemo(() => Object.fromEntries(countries.map((c) => [c.iso, c.name])), [countries]);

  const view = useMemo(() => {
    if (!data) return null;
    const vals = (k: string) => data.series[k]?.values[ind] ?? [];
    const years = [...new Set(countries.flatMap((c) => vals(c.iso).map(([y]) => y)))].sort((a, b) => a - b);
    const latest = years[years.length - 1];
    const year = mapYear && years.includes(mapYear) ? mapYear : latest;
    const byIso: Record<string, number | undefined> = {};
    for (const c of countries) byIso[c.iso] = vals(c.iso).find(([y]) => y === year)?.[1];
    const mapped = Object.values(byIso).filter((v): v is number => v != null);
    const last = (k: string) => { const v = vals(k); return v[v.length - 1]; };
    const ranked = countries.map((c) => ({ iso: c.iso, v: byIso[c.iso] })).filter((r) => r.v != null).sort((a, b) => b.v! - a.v!);
    const series: LineSeries[] = [{ id: iso, label: names[iso] ?? iso, color: COLORS.country, values: vals(iso), emphasis: true }];
    if (meta.compare) {
      series.push({ id: "AFRICA", label: ar ? "أفريقيا" : fr ? "Afrique" : "Africa", color: COLORS.africa, values: vals("AFRICA") });
      series.push({ id: "WORLD", label: ar ? "العالم" : fr ? "Monde" : "World", color: COLORS.world, values: vals("WORLD") });
    }
    return { years, year, byIso, breaks: quantileBreaks(mapped), series, country: last(iso), africa: last("AFRICA"), world: last("WORLD"),
      rank: ranked.findIndex((r) => r.iso === iso) + 1, rankOf: ranked.length };
  }, [data, ind, iso, mapYear, countries, names, meta.compare, fr]);

  if (failed) return <p role="alert" className="text-small text-status-error">{ar ? "تعذّر تحميل البيانات." : fr ? "Les données n'ont pas pu être chargées." : "The data could not be loaded."}</p>;
  if (!data || !view) return <div role="status" className="h-[32rem] animate-pulse rounded-lg bg-sand/70"><span className="sr-only">{ar ? "جارٍ تحميل البيانات…" : fr ? "Chargement des données…" : "Loading data…"}</span></div>;

  const src = data.indicators[ind];
  const unit = meta.unit[lang];
  const cname = names[iso] ?? iso;
  const select = "h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  const csv = () => {
    const rows = [["indicator", "entity", "iso3", "year", "value", "unit"].join(",")];
    for (const s of view.series) for (const [y, v] of s.values) rows.push([ind, `"${s.label}"`, s.id, y, v, `"${src.unit}"`].join(","));
    rows.push("", `"Source: ${src.source}. Processed by ${data.meta.publisher} (${data.meta.url}, commit ${data.meta.commit.slice(0, 7)}, retrieved ${data.meta.retrieved}). Licence ${data.meta.licence}."`);
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `agac-${ind}-${iso}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const tiles = [
    { label: cname, v: view.country, strong: true },
    ...(ind === "share_of_temperature_change_from_ghg" ? [{ label: ar ? "أفريقيا (المجموع)" : fr ? "Afrique (ensemble)" : "Africa (total)", v: view.africa }]
      : ind === "total_ghg" ? [{ label: ar ? "أفريقيا (المجموع)" : fr ? "Afrique (ensemble)" : "Africa (total)", v: view.africa }, { label: ar ? "العالم" : fr ? "Monde" : "World", v: view.world }]
      : [{ label: ar ? "المتوسط الأفريقي" : fr ? "Moyenne africaine" : "African average", v: view.africa }, { label: ar ? "المتوسط العالمي" : fr ? "Moyenne mondiale" : "World average", v: view.world }]),
  ];

  return (
    <div className="min-w-0 space-y-6">
      {/* One filter row scoping everything below. */}
      <div className="flex flex-wrap items-end gap-3" role="group" aria-label={ar ? "مرشّحات لوحة البيانات" : fr ? "Filtres du tableau de bord" : "Dashboard filters"}>
        <label className="flex w-full min-w-0 flex-col gap-1 text-caption font-medium text-ink-secondary sm:w-auto">{ar ? "مؤشر" : fr ? "Indicateur" : "Indicator"}
          <select value={ind} onChange={(e) => setInd(e.target.value as EmissionIndicator)} className={select + " w-full min-w-0 sm:w-auto sm:max-w-[26rem]"}>
            {(Object.keys(EMISSION_INDICATORS) as EmissionIndicator[]).map((k) => <option key={k} value={k}>{EMISSION_INDICATORS[k].name[lang]}</option>)}
          </select></label>
        <label className="flex flex-col gap-1 text-caption font-medium text-ink-secondary">{ar ? "البلد" : fr ? "Pays" : "Country"}
          <select value={iso} onChange={(e) => setIso(e.target.value)} className={select}>
            {countries.map((c) => <option key={c.iso} value={c.iso}>{c.name}</option>)}
          </select></label>
        <label className="flex flex-col gap-1 text-caption font-medium text-ink-secondary">{ar ? "سنة الخريطة" : fr ? "Année de la carte" : "Map year"}
          <select value={view.year} onChange={(e) => setMapYear(Number(e.target.value))} className={select}>
            {[...view.years].reverse().map((y) => <option key={y} value={y}>{y}</option>)}
          </select></label>
      </div>

      {/* KPI row */}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((tl) => (
          <li key={tl.label} className="rounded-lg border hairline bg-surface-elevated p-4">
            <p className="text-caption text-ink-secondary">{tl.label}{tl.v ? ` · ${tl.v[0]}` : ""}</p>
            <p className={tl.strong ? "mt-1 text-h2 font-semibold text-ink" : "mt-1 text-h3 font-semibold text-ink"}>{tl.v ? fmt(tl.v[1]) : (ar ? "غير متاح" : fr ? "n.d." : "n/a")}</p>
            <p className="text-caption text-ink-secondary">{unit}</p>
          </li>
        ))}
        {view.rank > 0 && (
          <li className="rounded-lg border hairline bg-surface-elevated p-4">
            <p className="text-caption text-ink-secondary">{ar ? `الترتيب في أفريقيا · ${view.year}` : fr ? `Rang en Afrique · ${view.year}` : `Rank in Africa · ${view.year}`}</p>
            <p className="mt-1 text-h3 font-semibold text-ink">{view.rank}<span className="text-small font-normal text-ink-secondary"> / {view.rankOf}</span></p>
            <p className="text-caption text-ink-secondary">{ar ? "1 = أعلى قيمة" : fr ? "1 = valeur la plus élevée" : "1 = highest value"}</p>
          </li>
        )}
      </ul>

      <div className="grid items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
        <figure className="min-w-0 rounded-lg border hairline bg-white p-4">
          <figcaption className="mb-3 space-y-2">
            <p className="text-small font-semibold text-ink">{meta.name[lang]}{sep}{meta.compare ? (ar ? `${cname} وأفريقيا والعالم` : fr ? `${cname}, Afrique et monde` : `${cname}, Africa and world`) : cname}{sep}{view.series[0].values[0]?.[0]} {ar ? "إلى" : fr ? "à" : "to"} {view.series[0].values[view.series[0].values.length - 1]?.[0]}</p>
            <LineLegend series={view.series} />
          </figcaption>
          {view.series[0].values.length
            ? <LineChart height={400} series={view.series} format={fmt} unit={unit} label={`${meta.name[lang]}${sep}${view.series.map((s) => s.label).join(sep)}`} />
            : <p className="py-16 text-center text-small text-ink-secondary">{ar ? "لا توجد بيانات لهذا البلد." : fr ? "Pas de données pour ce pays." : "No data for this country."}</p>}
        </figure>
        <figure className="min-w-0 rounded-lg border hairline bg-white p-4">
          <figcaption className="mb-3 text-small font-semibold text-ink">{meta.name[lang]}{sep}{ar ? "أفريقيا" : fr ? "Afrique" : "Africa"}{sep}{view.year}</figcaption>
          <ChoroplethMap values={view.byIso} names={names} selected={iso} onSelect={setIso} format={fmt} breaks={view.breaks}
            label={ar ? `خريطة أفريقيا: ${meta.name.ar}، ${view.year}. القيم مدرجة في جدول البيانات.` : fr ? `Carte de l'Afrique : ${meta.name.fr}, ${view.year}. Les valeurs figurent dans le tableau de données.` : `Map of Africa: ${meta.name.en}, ${view.year}. Values are listed in the data table.`}
            noDataLabel={ar ? "لا توجد بيانات" : fr ? "Pas de données" : "No data"} />
          <div className="mt-3"><ChoroplethLegend breaks={view.breaks} format={fmt} unit={unit} noDataLabel={ar ? "لا توجد بيانات" : fr ? "Pas de données" : "No data"} /></div>
          <p className="mt-2 text-caption text-ink-secondary">{ar ? "انقر على بلد لعرضه. الدول الجزرية الصغيرة غير الظاهرة بهذا المقياس موجودة في الجدول. لا تعني الحدود المعروضة أي موقف." : fr ? "Cliquez sur un pays pour l'afficher. Les petits États insulaires, non visibles à cette échelle, figurent dans le tableau. Les frontières représentées n'impliquent aucune prise de position." : "Click a country to show it. Small island states, not visible at this scale, are in the table. Boundaries shown imply no position."}</p>
        </figure>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <dl className="rounded-lg border hairline bg-surface-elevated p-5 text-small">
          <dt className="font-semibold">{ar ? "التعريف" : fr ? "Définition" : "Definition"}</dt><dd className="mb-3 text-ink-secondary">{meta.definition[lang]}</dd>
          <dt className="font-semibold">{ar ? "معلومة مفيدة" : fr ? "À savoir" : "Good to know"}</dt><dd className="mb-3 text-ink-secondary">{meta.caveat[lang]}</dd>
          <dt className="font-semibold">{ar ? "الطبيعة" : fr ? "Nature" : "Nature"}</dt><dd className="mb-3 text-ink-secondary">{ar ? "تقديرات وطنية منشورة (قوائم جرد ونماذج)، وليست قياسات محلية." : fr ? "Estimations nationales publiées (inventaires et modèles), non des mesures locales." : "Published national estimates (inventories and models), not local measurements."}</dd>
          <dt className="font-semibold">{ar ? "المصدر" : fr ? "Source" : "Source"}</dt>
          <dd className="text-ink-secondary">{src.source.replace(/\s[–—]\s/g, ", ")}, {ar ? "عالجها" : fr ? "traitement" : "processed by"} {data.meta.publisher}. <a className="link inline-flex items-center gap-1" href={data.meta.url} target="_blank" rel="noopener noreferrer">{data.meta.dataset}<ExternalLink aria-hidden className="size-3" /><span className="sr-only">{ar ? "(علامة تبويب جديدة)" : fr ? "(nouvel onglet)" : "(new tab)"}</span></a></dd>
        </dl>
        <div className="space-y-3 rounded-lg border hairline bg-surface-elevated p-5 text-small">
          <p className="font-semibold">{ar ? "مصدر البيانات" : fr ? "Provenance des données" : "Data provenance"}</p>
          <p className="text-ink-secondary">{ar ? "إصدار مجموعة البيانات المعتمد" : fr ? "Version figée du jeu de données" : "Pinned dataset version"} <code className="font-mono">{data.meta.commit.slice(0, 7)}</code>, {ar ? "استُرجعت في" : fr ? "récupérée le" : "retrieved on"} {fmtDate(data.meta.retrieved, lang)}. {ar ? "الترخيص" : fr ? "Licence" : "Licence"} <a className="link" href={data.meta.licenceUrl} target="_blank" rel="noopener noreferrer">{data.meta.licence}</a>.</p>
          <p className="text-ink-secondary">{data.meta.citation}</p>
          <button type="button" onClick={csv} className="link inline-flex min-h-6 items-center gap-1.5 text-start font-medium"><Download aria-hidden className="size-4" />{ar ? "تنزيل هذه السلاسل (CSV، مع المصدر)" : fr ? "Télécharger ces séries (CSV, avec la source)" : "Download these series (CSV, with source)"}</button>
        </div>
      </div>

      <details className="rounded-lg border hairline bg-surface-elevated">
        <summary className="cursor-pointer p-4 text-small font-medium">{ar ? "عرض البيانات في جدول" : fr ? "Voir les données en tableau" : "View the data as a table"}</summary>
        <div className="grid gap-6 border-t hairline p-4 lg:grid-cols-2">
          <div tabIndex={0} role="region" aria-label={ar ? "السلسلة الزمنية (جدول)" : fr ? "Séries temporelles (tableau)" : "Time series (table)"} className="max-h-96 overflow-auto rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal">
            <table className="w-full text-start text-small">
              <caption className="mb-2 text-start text-caption text-ink-secondary">{meta.name[lang]} ({unit}), {view.series.map((s) => s.label).join(sep)}</caption>
              <thead className="sticky top-0 bg-surface-elevated"><tr><th scope="col" className="py-1 pe-3">{ar ? "السنة" : fr ? "Année" : "Year"}</th>{view.series.map((s) => <th key={s.id} scope="col" className="py-1 pe-3 text-end">{s.label}</th>)}</tr></thead>
              <tbody style={{ fontVariantNumeric: "tabular-nums" }}>
                {[...new Set(view.series.flatMap((s) => s.values.map(([y]) => y)))].sort((a, b) => b - a).map((y) => (
                  <tr key={y} className="border-t hairline"><th scope="row" className="py-1 pe-3 font-normal">{y}</th>{view.series.map((s) => { const v = s.values.find(([yy]) => yy === y)?.[1]; return <td key={s.id} className="py-1 pe-3 text-end">{v == null ? (ar ? "غير متاح" : fr ? "n.d." : "n/a") : fmt(v)}</td>; })}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <div tabIndex={0} role="region" aria-label={ar ? "جميع البلدان (جدول)" : fr ? "Tous les pays (tableau)" : "All countries (table)"} className="max-h-96 overflow-auto rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal">
            <table className="w-full text-start text-small">
              <caption className="mb-2 text-start text-caption text-ink-secondary">{ar ? `جميع البلدان، ${view.year}` : fr ? `Tous les pays, ${view.year}` : `All countries, ${view.year}`} ({unit})</caption>
              <thead className="sticky top-0 bg-surface-elevated"><tr><th scope="col" className="py-1 pe-3">{ar ? "البلد" : fr ? "Pays" : "Country"}</th><th scope="col" className="py-1 text-end">{ar ? "القيمة" : fr ? "Valeur" : "Value"}</th></tr></thead>
              <tbody style={{ fontVariantNumeric: "tabular-nums" }}>
                {countries.map((c) => ({ ...c, v: view.byIso[c.iso] })).sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity)).map((c) => (
                  <tr key={c.iso} className="border-t hairline"><th scope="row" className="py-1 pe-3 font-normal">{c.name}</th><td className="py-1 text-end">{c.v == null ? (ar ? "لا توجد بيانات" : fr ? "pas de données" : "no data") : fmt(c.v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </div>
  );
}
