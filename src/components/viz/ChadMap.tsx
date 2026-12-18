import { useEffect, useId, useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { intlLocale } from "@/i18n/locale";
import { PROVINCE_NAMES } from "@/content/chad";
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
  newTab: { fr: "(nouvel onglet)", en: "(new tab)", ar: "(علامة تبويب جديدة)" },
};

/**
 * Interactive map of Chad (provinces, Lake Chad, main rivers), drawn in SVG from paths generated at build time
 * (scripts/gen-chad.mjs): no map library, no tile server, about 13 KB compressed, loaded after the page.
 * Keyboard and screen-reader users choose a province from the list; the table gives the same information.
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
  const id = useId();
  useEffect(() => { import("@/data/chad.generated").then(setGeo, () => setFailed(true)); }, []);

  const name = (iso: string) => (PROVINCE_NAMES[iso] ? t(PROVINCE_NAMES[iso]) : iso);
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const provinces = geo ? [...geo.CHAD_PROVINCES].sort((a, b) => name(a.iso).localeCompare(name(b.iso), intlLocale(lang))) : [];
  const current = geo?.CHAD_PROVINCES.find((p) => p.iso === selected);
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
            <svg viewBox={geo.CHAD_VIEWBOX} role="img" aria-label={t(T.mapLabel)} className="absolute inset-0 h-full w-full" onMouseLeave={() => setHovered("")}>
              <g fill="rgb(var(--sand) / 0.8)" stroke="rgb(var(--border-strong) / 0.6)" strokeWidth="0.8" strokeLinejoin="round" aria-hidden>
                {geo.CHAD_NEIGHBOURS.map((n) => <path key={n.name} d={n.d} />)}
              </g>
              {/* National border: a wide stroke under the provinces; their fills hide it inside, so only the outer edge shows. */}
              <g fill="none" stroke="rgb(var(--moss))" strokeWidth="3" strokeLinejoin="round" aria-hidden>
                {geo.CHAD_PROVINCES.map((p) => <path key={p.iso} d={p.d} />)}
              </g>
              <g strokeLinejoin="round" aria-hidden>
                {geo.CHAD_PROVINCES.map((p) => (
                  <path key={p.iso} d={p.d} data-iso={p.iso} onClick={() => pick(p.iso)} onMouseEnter={() => setHovered(p.iso)}
                    className="cursor-pointer transition-[fill] duration-150"
                    fill={p.iso === selected ? "rgb(var(--canopy))" : p.iso === hovered ? "rgb(var(--leaf) / 0.45)" : "rgb(var(--surface-elevated))"}
                    stroke={p.iso === selected ? "rgb(var(--canopy))" : "rgb(var(--moss) / 0.55)"} strokeWidth={p.iso === selected ? 1.6 : 0.9} />
                ))}
              </g>
              {showWater && (
                <g aria-hidden className="pointer-events-none">
                  {geo.CHAD_LAKES.map((l) => <path key={l.name} d={l.d} fill="rgb(var(--data-water) / 0.55)" stroke="rgb(var(--data-water))" strokeWidth="0.8" />)}
                  {geo.CHAD_RIVERS.map((r, i) => <path key={r.name + i} d={r.d} fill="none" stroke="rgb(var(--data-water))" strokeWidth="1.4" strokeLinecap="round" />)}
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
          <p>{t(T.disclaimer)}</p>
        </figcaption>
      </figure>

      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor={`${id}-province`} className="text-meta font-semibold uppercase text-ink-secondary">{t(T.province)}</label>
          <select id={`${id}-province`} value={selected} onChange={(e) => setSelected(e.target.value)} disabled={!geo}
            className="block min-h-11 w-full rounded-md border border-line-strong/60 bg-surface-elevated px-3 text-body">
            <option value="">{t(T.choose)}</option>
            {provinces.map((p) => <option key={p.iso} value={p.iso}>{name(p.iso)}</option>)}
          </select>
        </div>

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
          <ul className="space-y-2 text-small">
            <li className="flex items-center gap-3"><span aria-hidden className="size-4 rounded-sm border-2 border-moss bg-surface-elevated" />{t(T.provinces)}</li>
            <li className="flex items-center gap-3"><span aria-hidden className="size-4 rounded-sm bg-canopy" />{t(T.selected)}</li>
            <li className={cn("flex items-center gap-3", !showWater && "opacity-50")}><span aria-hidden className="size-4 rounded-sm border border-data-water bg-data-water/55" />{t(T.lake)}</li>
            <li className={cn("flex items-center gap-3", !showWater && "opacity-50")}><span aria-hidden className="h-0.5 w-4 rounded-full bg-data-water" />{t(T.river)}</li>
            <li className="flex items-center gap-3"><span aria-hidden className="size-4 rounded-sm border border-line-strong/60 bg-sand/80" />{t(T.neighbours)}</li>
          </ul>
        </div>

        {geo && (
          <details className="rounded-lg border hairline bg-surface-elevated">
            <summary className="cursor-pointer p-4 text-small font-medium">{t(T.table)}</summary>
            <div className="max-h-80 overflow-auto px-4 pb-4">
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
      </div>
    </div>
  );
}
