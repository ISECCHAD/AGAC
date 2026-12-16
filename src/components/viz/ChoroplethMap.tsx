import { useLocale } from "@/i18n/LocaleContext";
import { useRef, useState } from "react";
import { AFRICA_COUNTRIES, AFRICA_VIEWBOX } from "@/data/geo.generated";
import { CHART } from "./LineChart";

/** Sequential teal ramp, light → dark (validated: monotone L, ΔL ≥ 0.06, light end ≥ 2:1 on white). */
export const SEQ_RAMP = ["#85BFB6", "#5FA79D", "#3B8A81", "#276B64", "#174A45"];
const NO_DATA = "#EEF0EA";

/** Class breaks at quantiles, rounded to 2 significant digits and de-duplicated. */
export function quantileBreaks(values: number[], classes = SEQ_RAMP.length): number[] {
  const v = [...values].sort((a, b) => a - b);
  if (!v.length) return [];
  const out: number[] = [];
  for (let i = 1; i < classes; i++) {
    const q = v[Math.min(v.length - 1, Math.floor((i / classes) * v.length))];
    const r = Number(q.toPrecision(2));
    if (!out.length || r > out[out.length - 1]) out.push(r);
  }
  return out;
}
export const classOf = (v: number, breaks: number[]) => { let i = 0; while (i < breaks.length && v >= breaks[i]) i++; return i; };

type Props = {
  /** ISO3 → value for the mapped year */
  values: Record<string, number | undefined>;
  names: Record<string, string>;
  selected: string;
  onSelect: (iso3: string) => void;
  format: (v: number) => string;
  breaks: number[];
  label: string;
  noDataLabel: string;
};

export function ChoroplethMap({ values, names, selected, onSelect, format, breaks, label, noDataLabel }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; iso: string | null; name: string } | null>(null);
  const sel = AFRICA_COUNTRIES.find((c) => c.iso3 === selected);

  return (
    <div ref={wrap} className="relative">
      <svg viewBox={AFRICA_VIEWBOX} role="img" aria-label={label} className="h-auto w-full" onPointerLeave={() => setTip(null)}>
        <defs>
          <pattern id="nodata-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill={NO_DATA} />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#B9C0B5" strokeWidth="1.2" />
          </pattern>
        </defs>
        {AFRICA_COUNTRIES.map((c) => {
          const v = c.iso3 ? values[c.iso3] : undefined;
          const fill = v == null ? "url(#nodata-hatch)" : SEQ_RAMP[classOf(v, breaks)];
          return (
            <path key={c.id} d={c.d} fill={fill} stroke={CHART.surface} strokeWidth={0.8}
              className={v != null && c.iso3 ? "cursor-pointer hover:opacity-80" : undefined}
              onPointerMove={(e) => { const r = wrap.current!.getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, iso: c.iso3, name: (c.iso3 && names[c.iso3]) || c.name }); }}
              onClick={() => { if (c.iso3 && v != null) onSelect(c.iso3); }} />
          );
        })}
        {/* Selected country: 2px ink outline drawn on top so it never hides under neighbours. */}
        {sel && <path d={sel.d} fill="none" stroke={CHART.ink} strokeWidth={2} strokeLinejoin="round" pointerEvents="none" />}
      </svg>
      {tip && (
        <div className="pointer-events-none absolute z-10 rounded-md border hairline bg-surface-elevated px-2.5 py-1.5 text-caption shadow-lg"
          style={{ left: Math.min(tip.x + 12, (wrap.current?.clientWidth ?? 300) - 160), top: tip.y + 12 }}>
          <span className="block font-semibold text-ink" style={{ fontVariantNumeric: "tabular-nums" }}>{tip.iso && values[tip.iso] != null ? format(values[tip.iso]!) : noDataLabel}</span>
          <span className="text-ink-secondary">{tip.name}</span>
        </div>
      )}
    </div>
  );
}

/** Stepped legend: one swatch per class with its range, plus the hatched no-data swatch. */
export function ChoroplethLegend({ breaks, format, noDataLabel, unit }: { breaks: number[]; format: (v: number) => string; noDataLabel: string; unit: string }) {
  const { lang } = useLocale();
  const n = breaks.length + 1;
  const ranges = Array.from({ length: n }, (_, i) => i === 0 ? `< ${format(breaks[0])}` : i === n - 1 ? `≥ ${format(breaks[n - 2])}` : `${format(breaks[i - 1])} ${lang === "ar" ? "إلى" : lang === "fr" ? "à" : "to"} ${format(breaks[i])}`);
  return (
    <div className="text-caption text-ink">
      <p className="mb-1.5 text-ink-secondary">{unit}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {ranges.map((r, i) => <li key={i} className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block size-3 rounded-sm" style={{ background: SEQ_RAMP[i] }} /><span style={{ fontVariantNumeric: "tabular-nums" }}>{r}</span></li>)}
        <li className="inline-flex items-center gap-1.5"><svg aria-hidden width="12" height="12"><rect width="12" height="12" rx="2" fill="url(#nodata-hatch)" stroke="#B9C0B5" /></svg>{noDataLabel}</li>
      </ul>
    </div>
  );
}
