import { useEffect, useId, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { intlLocale } from "@/i18n/locale";
import { BIOMES, ECOREGIONS, PROVINCE_NAMES, type EcoBiome } from "@/content/chad";
import { DefinitionRow } from "@/components/ui";
import { cn } from "@/lib/cn";

type Geo = typeof import("@/data/chad.generated");

const T = {
  loading: { fr: "Chargement de la carte…", en: "Loading the map…", ar: "جارٍ تحميل الخريطة…" },
  failed: { fr: "La carte n'a pas pu être chargée. Rechargez la page pour réessayer.", en: "The map could not be loaded. Reload the page to try again.", ar: "تعذّر تحميل الخريطة. أعد تحميل الصفحة للمحاولة مجددًا." },
  mapLabel: { fr: "Carte du Tchad : 23 provinces, lac Tchad et principaux cours d'eau.", en: "Map of Chad: 23 provinces, Lake Chad and main rivers.", ar: "خريطة تشاد: 23 ولاية وبحيرة تشاد والأنهار الرئيسية." },
  province: { fr: "Province", en: "Province", ar: "الولاية" },
  choose: { fr: "Choisir une province", en: "Choose a province", ar: "اختر ولاية" },
  layers: { fr: "Couches", en: "Layers", ar: "الطبقات" },
  water: { fr: "Lac Tchad et cours d'eau principaux", en: "Lake Chad and main rivers", ar: "بحيرة تشاد والأنهار الرئيسية" },
  labels: { fr: "Noms des provinces", en: "Province names", ar: "أسماء الولايات" },
  hint: { fr: "Sélectionnez une province sur la carte ou dans la liste.", en: "Select a province on the map or in the list.", ar: "اختر ولاية على الخريطة أو من القائمة." },
  code: { fr: "Code ISO 3166-2", en: "ISO 3166-2 code", ar: "رمز ISO 3166-2" },
  area: { fr: "Superficie", en: "Area", ar: "المساحة" },
  areaNote: { fr: "calculée à partir des limites affichées, approximative", en: "computed from the boundaries shown, approximate", ar: "محسوبة من الحدود المعروضة، تقريبية" },
  climate: { fr: "Indicateurs climatiques", en: "Climate indicators", ar: "المؤشرات المناخية" },
  noData: { fr: "Aucune donnée connectée pour cette province. Les valeurs s'afficheront ici lorsque les sources du catalogue seront connectées et validées.", en: "No data connected for this province. Values will appear here once the catalogue's sources are connected and validated.", ar: "لا توجد بيانات متصلة لهذه الولاية. ستظهر القيم هنا حين تُربط مصادر الفهرس ويُصادق عليها." },
  catalogue: { fr: "Voir le catalogue des indicateurs", en: "See the indicator catalogue", ar: "عرض فهرس المؤشرات" },
  legend: { fr: "Légende", en: "Legend", ar: "مفتاح الخريطة" },
  selected: { fr: "Province sélectionnée", en: "Selected province", ar: "الولاية المختارة" },
  provinces: { fr: "Provinces", en: "Provinces", ar: "الولايات" },
  lake: { fr: "Lac Tchad (étendue de référence)", en: "Lake Chad (reference extent)", ar: "بحيرة تشاد (الامتداد المرجعي)" },
  river: { fr: "Cours d'eau", en: "Rivers", ar: "الأنهار" },
  neighbours: { fr: "Pays voisins", en: "Neighbouring countries", ar: "البلدان المجاورة" },
  table: { fr: "Afficher le tableau des provinces", en: "Show the table of provinces", ar: "عرض جدول الولايات" },
  tableCaption: { fr: "Provinces du Tchad, code et superficie approximative", en: "Provinces of Chad, code and approximate area", ar: "ولايات تشاد، الرمز والمساحة التقريبية" },
  sources: { fr: "Sources", en: "Sources", ar: "المصادر" },
  boundaries: { fr: "Limites des provinces : geoBoundaries", en: "Province boundaries: geoBoundaries", ar: "حدود الولايات: geoBoundaries" },
  boundariesDetail: { fr: "données OpenStreetMap, licence ODbL 1.0, édition simplifiée", en: "OpenStreetMap data, ODbL 1.0 licence, simplified edition", ar: "بيانات OpenStreetMap، رخصة ODbL 1.0، نسخة مبسَّطة" },
  water2: { fr: "Lac, cours d'eau et pays voisins : Natural Earth (domaine public)", en: "Lake, rivers and neighbouring countries: Natural Earth (public domain)", ar: "البحيرة والأنهار والبلدان المجاورة: Natural Earth (ملك عام)" },
  disclaimer: { fr: "Les limites représentées n'impliquent aucune prise de position sur le statut juridique des territoires ni sur le tracé des frontières. L'étendue du lac Tchad est une référence cartographique : sa surface réelle varie fortement selon les saisons et les années.", en: "The boundaries shown imply no position on the legal status of any territory or on the delimitation of borders. The extent of Lake Chad is a cartographic reference: its actual surface varies greatly by season and year.", ar: "لا تعني الحدود المعروضة أي موقف من الوضع القانوني لأي إقليم أو من ترسيم الحدود. امتداد بحيرة تشاد مرجع خرائطي: مساحتها الفعلية تتغيّر كثيرًا حسب الفصول والسنوات." },
  base: { fr: "Fond de carte", en: "Base map", ar: "خلفية الخريطة" },
  baseProvinces: { fr: "Provinces", en: "Provinces", ar: "الولايات" },
  baseEco: { fr: "Écorégions (RESOLVE 2017)", en: "Ecoregions (RESOLVE 2017)", ar: "المناطق البيئية (RESOLVE 2017)" },
  ecoMapLabel: { fr: "Carte du Tchad : 7 écorégions RESOLVE 2017 numérotées, limites des 23 provinces.", en: "Map of Chad: 7 numbered RESOLVE 2017 ecoregions, boundaries of the 23 provinces.", ar: "خريطة تشاد: 7 مناطق بيئية مرقّمة وفق RESOLVE 2017 وحدود الولايات الـ23." },
  ecoregions: { fr: "Écorégions", en: "Ecoregions", ar: "المناطق البيئية" },
  ecoShareNote: { fr: "part de la superficie de la province, calculée à partir des limites simplifiées, approximative", en: "share of the province's area, computed from the simplified boundaries, approximate", ar: "نسبة من مساحة الولاية، محسوبة من الحدود المبسَّطة، تقريبية" },
  ecoTable: { fr: "Afficher le tableau des écorégions", en: "Show the table of ecoregions", ar: "عرض جدول المناطق البيئية" },
  ecoTableCaption: { fr: "Écorégions du Tchad (RESOLVE 2017), biome et superficie approximative", en: "Ecoregions of Chad (RESOLVE 2017), biome and approximate area", ar: "المناطق البيئية في تشاد (RESOLVE 2017)، المنطقة الحيوية والمساحة التقريبية" },
  ecoNumber: { fr: "N°", en: "No.", ar: "رقم" },
  ecoName: { fr: "Écorégion", en: "Ecoregion", ar: "المنطقة البيئية" },
  official: { fr: "Nom officiel", en: "Official name", ar: "الاسم الرسمي" },
  biome: { fr: "Biome", en: "Biome", ar: "المنطقة الحيوية" },
  shareChad: { fr: "Part du Tchad", en: "Share of Chad", ar: "النسبة من تشاد" },
  ecoSource: { fr: "Écorégions : RESOLVE Ecoregions 2017", en: "Ecoregions: RESOLVE Ecoregions 2017", ar: "المناطق البيئية: RESOLVE Ecoregions 2017" },
  ecoSourceDetail: { fr: "Dinerstein et al. 2017, BioScience, licence CC BY 4.0, découpée sur le Tchad et simplifiée", en: "Dinerstein et al. 2017, BioScience, CC BY 4.0 licence, clipped to Chad and simplified", ar: "Dinerstein وآخرون 2017، مجلة BioScience، رخصة CC BY 4.0، مقتطعة على تشاد ومبسَّطة" },
  ecoNote: { fr: "Les limites des écorégions sont des zones de transition tracées à l'échelle mondiale : elles sont simplifiées ici et restent approximatives à l'échelle d'une province.", en: "Ecoregion limits are transition zones drawn at global scale: they are simplified here and remain approximate at the scale of a province.", ar: "حدود المناطق البيئية مناطق انتقالية مرسومة على المستوى العالمي: هي مبسَّطة هنا وتبقى تقريبية على مستوى الولاية." },
  newTab: { fr: "(nouvel onglet)", en: "(new tab)", ar: "(علامة تبويب جديدة)" },
};

/**
 * Interactive map of Chad (provinces, Lake Chad, main rivers), drawn in SVG from paths generated at build time
 * (scripts/gen-chad.mjs): no map library, no tile server, about 13 KB compressed, loaded after the page.
 * Keyboard and screen-reader users choose a province from the list; the table gives the same information.
 * An ecoregion base map (RESOLVE Ecoregions 2017, CC BY 4.0) can replace the plain province fills.
 * No climate value is shown: none is connected yet.
 */
export function ChadMap({ catalogueHref }: { catalogueHref: string }) {
  const { t, lang } = useLocale();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string>("");
  const [hovered, setHovered] = useState<string>("");
  const [showWater, setShowWater] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [base, setBase] = useState<"provinces" | "eco">("provinces");
  const eco = base === "eco";
  const id = useId();
  useEffect(() => { import("@/data/chad.generated").then(setGeo, () => setFailed(true)); }, []);

  const name = (iso: string) => (PROVINCE_NAMES[iso] ? t(PROVINCE_NAMES[iso]) : iso);
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const provinces = geo ? [...geo.CHAD_PROVINCES].sort((a, b) => name(a.iso).localeCompare(name(b.iso), intlLocale(lang))) : [];
  const current = geo?.CHAD_PROVINCES.find((p) => p.iso === selected);
  const ecoTotal = geo ? geo.CHAD_ECOREGIONS.reduce((n, e) => n + e.areaKm2, 0) : 1;
  const ecoName = (eid: number) => (ECOREGIONS[eid] ? t(ECOREGIONS[eid].name) : String(eid));
  const ecoByNumber = geo ? [...geo.CHAD_ECOREGIONS].sort((a, b) => (ECOREGIONS[a.id]?.n ?? 99) - (ECOREGIONS[b.id]?.n ?? 99)) : [];
  const pf = new Intl.NumberFormat(intlLocale(lang), { maximumFractionDigits: 1 });
  const pick = (iso: string) => setSelected((s) => (s === iso ? "" : iso));
  const external = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1">
      {label}<ExternalLink aria-hidden className="size-3" /><span className="sr-only">{t(T.newTab)}</span>
    </a>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
      <figure className="rounded-lg border hairline bg-surface-elevated p-3 sm:p-5">
        <div className="relative mx-auto aspect-[560/760] w-full max-w-[34rem]">
          {!geo && (
            <p className="absolute inset-0 grid place-items-center text-small text-ink-secondary" role={failed ? "alert" : "status"}>{t(failed ? T.failed : T.loading)}</p>
          )}
          {geo && (
            <svg viewBox={geo.CHAD_VIEWBOX} role="img" aria-label={t(eco ? T.ecoMapLabel : T.mapLabel)} data-base={base} className="absolute inset-0 h-full w-full" onMouseLeave={() => setHovered("")}>
              <g fill="rgb(var(--sand) / 0.8)" stroke="rgb(var(--border-strong) / 0.6)" strokeWidth="0.8" strokeLinejoin="round" aria-hidden>
                {geo.CHAD_NEIGHBOURS.map((n) => <path key={n.name} d={n.d} />)}
              </g>
              {/* National border: a wide stroke under the provinces; their fills hide it inside, so only the outer edge shows. */}
              <g fill="none" stroke="rgb(var(--moss))" strokeWidth="3" strokeLinejoin="round" aria-hidden>
                {geo.CHAD_PROVINCES.map((p) => <path key={p.iso} d={p.d} />)}
              </g>
              {eco && (
                <g stroke="rgb(var(--surface-elevated))" strokeWidth="1.2" strokeLinejoin="round" aria-hidden className="pointer-events-none">
                  {geo.CHAD_ECOREGIONS.map((e) => <path key={e.id} d={e.d} data-eco={e.id} fill={ECOREGIONS[e.id]?.color ?? "rgb(var(--sand))"} />)}
                </g>
              )}
              <g strokeLinejoin="round" aria-hidden>
                {geo.CHAD_PROVINCES.map((p) => (
                  <path key={p.iso} d={p.d} data-iso={p.iso} onClick={() => pick(p.iso)} onMouseEnter={() => setHovered(p.iso)}
                    className="cursor-pointer transition-[fill] duration-150"
                    fill={eco
                      ? (p.iso === selected ? "rgb(var(--ivory) / 0.3)" : p.iso === hovered ? "rgb(var(--ivory) / 0.4)" : "transparent")
                      : (p.iso === selected ? "rgb(var(--canopy))" : p.iso === hovered ? "rgb(var(--leaf) / 0.45)" : "rgb(var(--surface-elevated))")}
                    stroke={p.iso === selected ? "rgb(var(--canopy))" : eco ? "rgb(var(--text-primary) / 0.45)" : "rgb(var(--moss) / 0.55)"}
                    strokeWidth={p.iso === selected ? (eco ? 3 : 1.6) : eco ? 0.7 : 0.9} />
                ))}
              </g>
              {eco && current && <path d={current.d} fill="none" stroke="rgb(var(--canopy))" strokeWidth="3" strokeLinejoin="round" aria-hidden className="pointer-events-none" />}
              {showWater && (
                <g aria-hidden className="pointer-events-none">
                  {geo.CHAD_LAKES.map((l) => <path key={l.name} d={l.d} fill="rgb(var(--data-water) / 0.55)" stroke="rgb(var(--data-water))" strokeWidth="0.8" />)}
                  {geo.CHAD_RIVERS.map((r, i) => <path key={r.name + i} d={r.d} fill="none" stroke="rgb(var(--data-water))" strokeWidth="1.4" strokeLinecap="round" />)}
                </g>
              )}
              {eco && (
                <g aria-hidden className="pointer-events-none" fontSize="11" textAnchor="middle" fontWeight="700">
                  {geo.CHAD_ECOREGIONS.map((e) => (
                    <g key={e.id} data-eco-label={ECOREGIONS[e.id]?.n}>
                      <circle cx={e.lx} cy={e.ly} r="9" fill="rgb(var(--surface-elevated))" stroke="rgb(var(--text-primary))" strokeWidth="1.2" />
                      <text x={e.lx} y={e.ly} dy="0.36em" fill="rgb(var(--text-primary))">{ECOREGIONS[e.id]?.n}</text>
                    </g>
                  ))}
                </g>
              )}
              <g aria-hidden className="pointer-events-none" fontSize="11" textAnchor="middle" fontWeight="600">
                {geo.CHAD_PROVINCES.filter((p) => showLabels || p.iso === selected || p.iso === hovered).map((p) => {
                  const on = p.iso === selected;
                  return (
                    <text key={p.iso} x={p.cx} y={p.cy} dy="0.35em" fill={on ? "rgb(var(--ivory))" : "rgb(var(--text-primary))"}
                      stroke={on ? "rgb(var(--canopy))" : "rgb(var(--surface-primary))"} strokeWidth="3" paintOrder="stroke">{name(p.iso)}</text>
                  );
                })}
              </g>
            </svg>
          )}
        </div>
        <figcaption className="mt-4 space-y-2 border-t hairline pt-3 text-caption text-ink-secondary">
          <p className="font-semibold text-ink">{t(T.sources)}</p>
          <p>{external("https://www.geoboundaries.org", t(T.boundaries))} ({t(T.boundariesDetail)}{geo ? `, ${geo.CHAD_BOUNDARY_SOURCE.boundaryID}` : ""}). {external("https://www.naturalearthdata.com", t(T.water2))}.</p>
          <p>{external("https://doi.org/10.1093/biosci/bix014", t(T.ecoSource))} ({t(T.ecoSourceDetail)}). {t(T.ecoNote)}</p>
          <p>{t(T.disclaimer)}</p>
        </figcaption>
      </figure>

      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <label htmlFor={`${id}-province`} className="text-meta font-semibold uppercase text-ink-secondary">{t(T.province)}</label>
          <select id={`${id}-province`} value={selected} onChange={(e) => setSelected(e.target.value)} disabled={!geo}
            className="block min-h-11 w-full rounded-md border border-line-strong/60 bg-surface-elevated px-3 text-body">
            <option value="">{t(T.choose)}</option>
            {provinces.map((p) => <option key={p.iso} value={p.iso}>{name(p.iso)}</option>)}
          </select>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(T.base)}</legend>
          {(["provinces", "eco"] as const).map((b) => (
            <label key={b} className="flex min-h-6 cursor-pointer items-center gap-3 text-small"><input type="radio" name={`${id}-base`} value={b} checked={base === b} onChange={() => setBase(b)} disabled={!geo} className="size-4 accent-[rgb(var(--canopy))]" />{t(b === "eco" ? T.baseEco : T.baseProvinces)}</label>
          ))}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(T.layers)}</legend>
          <label className="flex min-h-6 cursor-pointer items-center gap-3 text-small"><input type="checkbox" checked={showWater} onChange={(e) => setShowWater(e.target.checked)} className="size-4 accent-[rgb(var(--canopy))]" />{t(T.water)}</label>
          <label className="flex min-h-6 cursor-pointer items-center gap-3 text-small"><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="size-4 accent-[rgb(var(--canopy))]" />{t(T.labels)}</label>
        </fieldset>

        <div className="rounded-lg border hairline bg-surface-elevated p-5" aria-live="polite">
          {!current ? (
            <p className="flex items-start gap-2 text-small text-ink-secondary"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />{t(T.hint)}</p>
          ) : (
            <div className="space-y-3">
              <h3 className="text-h3">{name(current.iso)}</h3>
              <dl>
                <DefinitionRow term={t(T.code)}><span className="font-mono">{current.iso}</span></DefinitionRow>
                <DefinitionRow term={t(T.area)}>≈ {nf.format(Math.round(current.areaKm2 / 100) * 100)} km² <span className="block text-caption text-ink-secondary">{t(T.areaNote)}</span></DefinitionRow>
                {geo?.CHAD_ECO_SHARES[current.iso] && (
                  <DefinitionRow term={t(T.ecoregions)}>
                    <ul className="space-y-1" data-eco-shares>
                      {geo.CHAD_ECO_SHARES[current.iso].map((s) => (
                        <li key={s.eco} className="flex items-baseline gap-2">
                          <span aria-hidden className="size-3 shrink-0 translate-y-0.5 rounded-sm border border-line-strong/60" style={{ background: ECOREGIONS[s.eco]?.color }} />
                          <span>{ECOREGIONS[s.eco]?.n}. {ecoName(s.eco)} : <span className="tabular whitespace-nowrap">{pf.format(s.share)}{"\u00a0"}%</span></span>
                        </li>
                      ))}
                    </ul>
                    <span className="mt-1 block text-caption text-ink-secondary">{t(T.ecoShareNote)}</span>
                  </DefinitionRow>
                )}
                <DefinitionRow term={t(T.climate)}>
                  <span className="block text-ink-secondary">{t(T.noData)}</span>
                  <a href={catalogueHref} className="link mt-1 inline-flex min-h-6 items-center text-small font-medium">{t(T.catalogue)}</a>
                </DefinitionRow>
              </dl>
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(T.legend)}</p>
          {eco && (
            <div className="mb-4 space-y-3" data-eco-legend>
              {(Object.keys(BIOMES) as EcoBiome[]).map((b) => (
                <div key={b}>
                  <p className="text-caption font-semibold text-ink-secondary">{t(BIOMES[b])}</p>
                  <ul className="mt-1 space-y-1.5 text-small">
                    {ecoByNumber.filter((e) => ECOREGIONS[e.id]?.biome === b).map((e) => (
                      <li key={e.id} className="flex items-start gap-3">
                        <span aria-hidden className="mt-0.5 size-4 shrink-0 rounded-sm border border-line-strong/60" style={{ background: ECOREGIONS[e.id].color }} />
                        <span><span className="font-semibold tabular">{ECOREGIONS[e.id].n}.</span> {ecoName(e.id)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <ul className="space-y-2 text-small">
            <li className="flex items-center gap-3"><span aria-hidden className="size-4 rounded-sm border-2 border-moss bg-surface-elevated" />{t(T.provinces)}</li>
            <li className="flex items-center gap-3"><span aria-hidden className={cn("size-4 rounded-sm", eco ? "border-[3px] border-canopy" : "bg-canopy")} />{t(T.selected)}</li>
            <li className={cn("flex items-center gap-3", !showWater && "opacity-50")}><span aria-hidden className="size-4 rounded-sm border border-data-water bg-data-water/55" />{t(T.lake)}</li>
            <li className={cn("flex items-center gap-3", !showWater && "opacity-50")}><span aria-hidden className="h-0.5 w-4 rounded-full bg-data-water" />{t(T.river)}</li>
            <li className="flex items-center gap-3"><span aria-hidden className="size-4 rounded-sm border border-line-strong/60 bg-sand/80" />{t(T.neighbours)}</li>
          </ul>
        </div>

        {geo && (
          <details className="rounded-lg border hairline bg-surface-elevated">
            <summary className="cursor-pointer p-4 text-small font-medium">{t(T.table)}</summary>
            <div className="max-h-80 overflow-auto px-4 pb-4" tabIndex={0} role="region" aria-label={t(T.tableCaption)}>
              <table className="w-full text-small">
                <caption className="sr-only">{t(T.tableCaption)}</caption>
                <thead><tr className="text-start text-caption text-ink-secondary"><th scope="col" className="py-2 text-start font-semibold">{t(T.province)}</th><th scope="col" className="py-2 text-start font-semibold">{t(T.code)}</th><th scope="col" className="py-2 text-end font-semibold">{t(T.area)} (km²)</th></tr></thead>
                <tbody>
                  {provinces.map((p) => (
                    <tr key={p.iso} className="border-t hairline"><th scope="row" className="py-2 text-start font-normal">{name(p.iso)}</th><td className="py-2 font-mono">{p.iso}</td><td className="py-2 text-end tabular">≈ {nf.format(Math.round(p.areaKm2 / 100) * 100)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}

        {geo && (
          <details className="rounded-lg border hairline bg-surface-elevated" data-eco-table>
            <summary className="cursor-pointer p-4 text-small font-medium">{t(T.ecoTable)}</summary>
            <div className="max-h-96 overflow-auto px-4 pb-4" tabIndex={0} role="region" aria-label={t(T.ecoTableCaption)}>
              <table className="w-full min-w-[34rem] text-small">
                <caption className="sr-only">{t(T.ecoTableCaption)}</caption>
                <thead><tr className="text-caption text-ink-secondary"><th scope="col" className="py-2 pe-2 text-start font-semibold">{t(T.ecoNumber)}</th><th scope="col" className="py-2 pe-2 text-start font-semibold">{t(T.ecoName)}</th><th scope="col" className="py-2 pe-2 text-start font-semibold">{t(T.biome)}</th><th scope="col" className="py-2 pe-2 text-end font-semibold">{t(T.area)} (km²)</th><th scope="col" className="py-2 text-end font-semibold">{t(T.shareChad)}</th></tr></thead>
                <tbody>
                  {ecoByNumber.map((e) => (
                    <tr key={e.id} className="border-t hairline align-top">
                      <td className="py-2 pe-2 tabular">{ECOREGIONS[e.id]?.n}</td>
                      <th scope="row" className="py-2 pe-2 text-start font-normal">{ecoName(e.id)}{lang !== "en" && <span className="block text-caption text-ink-secondary">{t(T.official)} : <span lang="en">{e.name}</span></span>}</th>
                      <td className="py-2 pe-2 text-caption">{ECOREGIONS[e.id] ? t(BIOMES[ECOREGIONS[e.id].biome]) : e.biome}</td>
                      <td className="whitespace-nowrap py-2 pe-2 text-end tabular">≈ {nf.format(Math.round(e.areaKm2 / 1000) * 1000)}</td>
                      <td className="whitespace-nowrap py-2 text-end tabular">{pf.format((e.areaKm2 / ecoTotal) * 100)}{"\u00a0"}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
