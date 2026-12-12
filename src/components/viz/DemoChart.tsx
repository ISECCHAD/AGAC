import { useId, useMemo, useState } from "react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtNumber } from "@/i18n/locale";

/**
 * DEMONSTRATION ONLY — illustrates the time-series component.
 * Values come from a deterministic generator, not from any dataset.
 * The "fictitious data" label is part of the chart itself and cannot be hidden.
 */
function series(seed: number, n: number, base: number, amp: number) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, (_, i) => +(base + amp * Math.sin(i / 2.2 + seed) + (rnd() - 0.5) * amp * 0.9 + i * amp * 0.03).toFixed(1));
}

export function DemoChart() {
  const { lang } = useLocale();
  const uid = useId();
  const years = Array.from({ length: 24 }, (_, i) => 2000 + i);
  const a = useMemo(() => series(7, years.length, 52, 9), [years.length]);
  const b = useMemo(() => series(3, years.length, 40, 7), [years.length]);
  const [hover, setHover] = useState<number | null>(null);

  const W = 760, H = 300, P = { l: 44, r: 96, t: 28, b: 34 };
  const min = Math.floor(Math.min(...a, ...b) / 10) * 10, max = Math.ceil(Math.max(...a, ...b) / 10) * 10;
  const x = (i: number) => P.l + (i / (years.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const line = (s: number[]) => s.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const ticks = Array.from({ length: (max - min) / 10 + 1 }, (_, i) => min + i * 10);
  const label = lang === "fr" ? "DONNÉES FICTIVES — DÉMONSTRATION" : "FICTITIOUS DATA — DEMONSTRATION";
  const sA = lang === "fr" ? "Série A (fictive)" : "Series A (fictitious)";
  const sB = lang === "fr" ? "Série B (fictive)" : "Series B (fictitious)";

  return (
    <figure className="rounded-lg border-2 border-dashed border-status-warning/50 bg-surface-elevated p-4 demo-hatch">
      <figcaption className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded bg-status-warning px-2 py-0.5 text-meta font-bold uppercase text-white">{label}</span>
        <span className="text-caption text-ink-secondary">{lang === "fr" ? "Indice sans unité · 2000–2023" : "Unitless index · 2000–2023"}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none" role="img" aria-labelledby={uid}
        onPointerMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (years.length - 1));
          setHover(i >= 0 && i < years.length ? i : null);
        }}
        onPointerLeave={() => setHover(null)}>
        <title id={uid}>{label}</title>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="rgb(var(--border-subtle))" />
            <text x={P.l - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-ink-secondary text-[11px] tabular">{v}</text>
          </g>
        ))}
        {years.filter((_, i) => i % 4 === 0).map((yr) => (
          <text key={yr} x={x(yr - 2000)} y={H - 10} textAnchor="middle" className="fill-ink-secondary text-[11px] tabular">{yr}</text>
        ))}
        <path d={line(b)} fill="none" stroke="rgb(var(--moss))" strokeWidth="2" strokeDasharray="5 4" />
        <path d={line(a)} fill="none" stroke="rgb(var(--teal))" strokeWidth="2.25" />
        {/* Direct labels (no colour-only legend) */}
        <text x={W - P.r + 8} y={y(a[a.length - 1])} dy="0.32em" className="fill-teal-ink text-[12px] font-semibold">{sA}</text>
        <text x={W - P.r + 8} y={y(b[b.length - 1])} dy="0.32em" className="fill-moss-ink text-[12px] font-semibold">{sB}</text>
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="rgb(var(--graphite) / 0.35)" />
            <circle cx={x(hover)} cy={y(a[hover])} r="4" fill="rgb(var(--teal))" />
            <rect x={x(hover) - 10} y={y(b[hover]) - 4} width="8" height="8" fill="rgb(var(--moss))" transform={`translate(6 0)`} />
            <g transform={`translate(${Math.min(x(hover) + 8, W - P.r - 128)} ${P.t})`}>
              <rect width="124" height="52" rx="4" fill="rgb(var(--graphite))" />
              <text x="8" y="16" className="fill-ivory text-[11px] font-semibold">{years[hover]} · {lang === "fr" ? "fictif" : "fictitious"}</text>
              <text x="8" y="31" className="fill-ivory text-[11px]">A : {fmtNumber(a[hover], lang)}</text>
              <text x="8" y="45" className="fill-ivory text-[11px]">B : {fmtNumber(b[hover], lang)}</text>
            </g>
          </g>
        )}
        <text x={(W - P.r + P.l) / 2} y={H / 2} textAnchor="middle" className="pointer-events-none fill-status-warning/15 text-[38px] font-bold tracking-widest">{lang === "fr" ? "DÉMO" : "DEMO"}</text>
      </svg>
      <details className="mt-3 text-caption">
        <summary className="cursor-pointer font-medium text-ink-secondary">{lang === "fr" ? "Voir les valeurs (tableau accessible)" : "View values (accessible table)"}</summary>
        <div className="mt-2 max-h-56 overflow-auto">
          <table className="w-full text-left tabular">
            <caption className="sr-only">{label}</caption>
            <thead><tr className="border-b hairline"><th className="py-1 pr-4">{lang === "fr" ? "Année" : "Year"}</th><th className="pr-4">{sA}</th><th>{sB}</th></tr></thead>
            <tbody>{years.map((yr, i) => <tr key={yr} className="border-b hairline"><td className="py-1 pr-4">{yr}</td><td className="pr-4">{fmtNumber(a[i], lang)}</td><td>{fmtNumber(b[i], lang)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
