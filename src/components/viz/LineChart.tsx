import { useEffect, useId, useMemo, useRef, useState } from "react";

export type LineSeries = { id: string; label: string; color: string; values: [number, number][]; emphasis?: boolean };

/** Chart tokens (validated with the dataviz validator on the white chart surface). */
export const CHART = {
  surface: "#FFFFFF",
  grid: "#E4E7E0",
  axis: "#4A574F",       // text-secondary token
  ink: "#17221C",        // text-primary token
  focus: "#008C80",
  context: "#808C82",    // de-emphasis gray (3.5:1)
};

type Props = {
  series: LineSeries[];
  format: (v: number) => string;
  unit: string;
  /** Accessible summary of what the chart shows (the table view carries every value). */
  label: string;
  height?: number;
};

const niceStep = (span: number, target = 5) => {
  const raw = span / target; const pow = 10 ** Math.floor(Math.log10(raw)); const n = raw / pow;
  return (n >= 5 ? 10 : n >= 2 ? 5 : n >= 1 ? 2 : 1) * pow;
};

/**
 * Multi-line time series: 2px lines, end dots with a 2px surface ring, direct end labels
 * (dropped when they would collide; the legend remains), hairline grid, one y-axis,
 * crosshair + tooltip on hover AND keyboard (←/→ on the focused plot).
 */
export function LineChart({ series, format, unit, label, height = 300 }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, []);

  const years = useMemo(() => [...new Set(series.flatMap((s) => s.values.map(([y]) => y)))].sort((a, b) => a - b), [series]);
  const all = series.flatMap((s) => s.values.map(([, v]) => v));
  const narrow = w < 520;
  const P = { l: 52, r: narrow ? 12 : 112, t: 16, b: 30 };
  const H = narrow ? Math.min(height, 300) : height;
  const lo = Math.min(0, ...all), hiRaw = Math.max(...all, 0);
  const step = niceStep(hiRaw - lo || 1);
  const hi = Math.ceil(hiRaw / step) * step, min = Math.floor(lo / step) * step;
  const y0 = years[0] ?? 0, y1 = years[years.length - 1] ?? 1;
  const x = (yr: number) => P.l + ((yr - y0) / (y1 - y0 || 1)) * (w - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - min) / (hi - min || 1)) * (H - P.t - P.b);
  const yTicks = Array.from({ length: Math.round((hi - min) / step) + 1 }, (_, i) => +(min + i * step).toPrecision(6));
  const xStep = narrow ? 10 : 5;
  const xTicks = years.filter((yr) => yr % xStep === 0);

  // Draw de-emphasised series first so the emphasised one sits on top.
  const ordered = [...series].sort((a, b) => Number(!!a.emphasis) - Number(!!b.emphasis));
  const path = (vals: [number, number][]) => vals.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr).toFixed(1)},${y(v).toFixed(1)}`).join("");

  // End labels: drop all if any two would overlap (legend still names every series).
  const ends = series.map((s) => { const last = s.values[s.values.length - 1]; return last ? { s, yr: last[0], v: last[1], py: y(last[1]) } : null; }).filter(Boolean) as { s: LineSeries; yr: number; v: number; py: number }[];
  const sortedPy = ends.map((e) => e.py).sort((a, b) => a - b);
  const labelsFit = !narrow && sortedPy.every((p, i) => i === 0 || p - sortedPy[i - 1] >= 15);

  const at = (s: LineSeries, yr: number) => s.values.find(([v]) => v === yr)?.[1];
  const onMove = (clientX: number) => {
    const r = wrap.current!.getBoundingClientRect();
    const px = clientX - r.left;
    let best = years[0], d = Infinity;
    for (const yr of years) { const dd = Math.abs(x(yr) - px); if (dd < d) { d = dd; best = yr; } }
    setHoverYear(best);
  };
  const tipLeft = hoverYear != null ? Math.min(Math.max(x(hoverYear) + 12, 0), w - 190) : 0;

  return (
    <div ref={wrap} className="relative w-full">
      <svg width={w} height={H} role="img" aria-labelledby={titleId} direction="ltr" className="block touch-pan-y">
        <title id={titleId}>{label}</title>
        {yTicks.map((tv) => (
          <g key={tv}>
            <line x1={P.l} x2={w - P.r} y1={y(tv)} y2={y(tv)} stroke={CHART.grid} strokeWidth={1} />
            <text x={P.l - 8} y={y(tv)} dy="0.32em" textAnchor="end" fontSize={11} fill={CHART.axis} style={{ fontVariantNumeric: "tabular-nums" }}>{format(tv)}</text>
          </g>
        ))}
        {xTicks.map((yr) => <text key={yr} x={x(yr)} y={H - 8} textAnchor="middle" fontSize={11} fill={CHART.axis} style={{ fontVariantNumeric: "tabular-nums" }}>{yr}</text>)}
        <text x={P.l} y={10} fontSize={11} fill={CHART.axis}>{unit}</text>
        {ordered.map((s) => <path key={s.id} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
        {ends.map((e) => <circle key={e.s.id} cx={x(e.yr)} cy={e.py} r={4} fill={e.s.color} stroke={CHART.surface} strokeWidth={2} />)}
        {labelsFit && ends.map((e) => (
          <text key={e.s.id} x={x(e.yr) + 9} y={e.py} dy="0.32em" fontSize={12} fill={CHART.ink} fontWeight={e.s.emphasis ? 600 : 400}>{e.s.label}</text>
        ))}
        {hoverYear != null && (
          <g pointerEvents="none">
            <line x1={x(hoverYear)} x2={x(hoverYear)} y1={P.t} y2={H - P.b} stroke={CHART.axis} strokeWidth={1} />
            {series.map((s) => { const v = at(s, hoverYear); return v == null ? null : <circle key={s.id} cx={x(hoverYear)} cy={y(v)} r={4} fill={s.color} stroke={CHART.surface} strokeWidth={2} />; })}
          </g>
        )}
        {/* Hit layer: the whole plot finds the nearest year. */}
        <rect x={P.l} y={P.t} width={Math.max(0, w - P.l - P.r)} height={H - P.t - P.b} fill="transparent"
          onPointerMove={(e) => onMove(e.clientX)} onPointerLeave={() => setHoverYear(null)} />
      </svg>
      {/* Keyboard access to the same readout as hover. */}
      <div tabIndex={0} role="group" aria-label={label + ". ←/→"} className="absolute inset-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal pointer-events-none"
        onFocus={() => setHoverYear((h) => h ?? years[years.length - 1])} onBlur={() => setHoverYear(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
          e.preventDefault();
          setHoverYear((h) => {
            const i = years.indexOf(h ?? years[years.length - 1]);
            if (e.key === "Home") return years[0];
            if (e.key === "End") return years[years.length - 1];
            return years[Math.min(years.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)))];
          });
        }} />
      {hoverYear != null && (
        <div role="status" aria-live="polite" className="pointer-events-none absolute top-2 z-10 w-[180px] rounded-md border hairline bg-surface-elevated p-2.5 text-caption shadow-lg" style={{ left: tipLeft }}>
          <p className="mb-1 font-medium text-ink-secondary">{hoverYear}</p>
          <ul className="space-y-1">
            {[...series].sort((a, b) => (at(b, hoverYear) ?? -Infinity) - (at(a, hoverYear) ?? -Infinity)).map((s) => {
              const v = at(s, hoverYear);
              return (
                <li key={s.id} className="flex items-center gap-2">
                  <span aria-hidden className="inline-block h-0.5 w-3 rounded" style={{ background: s.color }} />
                  <span className="font-semibold text-ink" style={{ fontVariantNumeric: "tabular-nums" }}>{v == null ? "n.d." : format(v)}</span>
                  <span className="truncate text-ink-secondary">{s.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Legend that mirrors the marks (short line keys). Present for ≥ 2 series. */
export function LineLegend({ series }: { series: Pick<LineSeries, "id" | "label" | "color">[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-caption text-ink">
      {series.map((s) => <li key={s.id} className="inline-flex items-center gap-2"><span aria-hidden className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} />{s.label}</li>)}
    </ul>
  );
}
