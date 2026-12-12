import { useMemo } from "react";
import { cn } from "@/lib/cn";

/** Deterministic topographic contour field — decorative, aria-hidden. */
function rings(cx: number, cy: number, count: number, step: number, seed: number) {
  const out: string[] = [];
  for (let k = 1; k <= count; k++) {
    const r0 = k * step;
    const pts: string[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const r = r0 * (1 + 0.09 * Math.sin(3 * a + seed + k * 0.35) + 0.05 * Math.sin(5 * a - seed * 1.7 + k * 0.2) + 0.03 * Math.cos(7 * a + k));
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a) * 0.82).toFixed(1)}`);
    }
    out.push(`M${pts.join("L")}Z`);
  }
  return out;
}

export function TopoField({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const paths = useMemo(() => [...rings(820, 260, 14, 34, 1.3), ...rings(160, 620, 9, 30, 4.1)], []);
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}>
      <g fill="none" stroke={tone === "dark" ? "rgb(var(--leaf))" : "rgb(var(--moss))"} strokeOpacity={tone === "dark" ? 0.13 : 0.16} strokeWidth="1">
        {paths.map((d, i) => <path key={i} d={d} strokeWidth={i % 5 === 4 ? 1.6 : 1} />)}
      </g>
    </svg>
  );
}

/** Small glyph per pillar: a contour cluster tinted by data tone. */
export function PillarGlyph({ tone, index }: { tone: "vegetation" | "water" | "climate" | "forest" | "canopy"; index: number }) {
  const color = { vegetation: "var(--moss)", water: "var(--teal)", climate: "var(--data-climate)", forest: "var(--forest)", canopy: "var(--canopy)" }[tone];
  const paths = useMemo(() => rings(24, 24, 4, 5, index * 1.9), [index]);
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-12">
      <g fill="none" stroke={`rgb(${color})`} strokeWidth="1.4">{paths.map((d, i) => <path key={i} d={d} opacity={0.35 + i * 0.18} />)}</g>
      <circle cx="24" cy="24" r="2.5" fill={`rgb(${color})`} />
    </svg>
  );
}
