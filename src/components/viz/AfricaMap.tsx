import { AFRICA_COUNTRIES, AFRICA_VIEWBOX, CHAD_CENTROID, GRATICULE } from "@/data/geo.generated";
import { cn } from "@/lib/cn";

type Props = {
  /** Which coverage layer to emphasise */
  emphasis?: "chad" | "sahel" | "none";
  variant?: "dark" | "light";
  label: string;
  className?: string;
};

/**
 * Static Africa map (Natural Earth 1:110m, generated at build time — ~25 KB, no map library).
 * Chad is the reference territory; the Sahel layer marks the next expansion stage.
 * Patterns (hatching) distinguish layers without relying on colour alone.
 */
export function AfricaMap({ emphasis = "chad", variant = "dark", label, className }: Props) {
  const dark = variant === "dark";
  const base = dark ? "rgb(var(--moss) / 0.42)" : "rgb(var(--sand))";
  const stroke = dark ? "rgb(var(--leaf) / 0.35)" : "rgb(var(--ivory))";
  const [cx, cy] = CHAD_CENTROID;
  return (
    <svg viewBox={AFRICA_VIEWBOX} role="img" aria-label={label} className={cn("h-auto w-full", className)}>
      <defs>
        <pattern id="sahel-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={dark ? "rgb(var(--moss) / 0.55)" : "rgb(var(--leaf) / 0.55)"} />
          <line x1="0" y1="0" x2="0" y2="6" stroke={dark ? "rgb(var(--leaf) / 0.5)" : "rgb(var(--moss) / 0.5)"} strokeWidth="1.5" />
        </pattern>
        <radialGradient id="chad-glow">
          <stop offset="0" stopColor="rgb(var(--lime))" stopOpacity="0.45" />
          <stop offset="1" stopColor="rgb(var(--lime))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="none" stroke={dark ? "rgb(var(--leaf) / 0.12)" : "rgb(var(--moss) / 0.15)"} strokeWidth="0.75" strokeDasharray="2 4">
        {GRATICULE.map((d, i) => <path key={i} d={d} />)}
      </g>
      <g strokeWidth="0.8" strokeLinejoin="round">
        {AFRICA_COUNTRIES.map((c) => {
          const fill = c.chad ? (dark ? "rgb(var(--lime))" : "rgb(var(--canopy))")
            : emphasis === "sahel" && c.sahel ? "url(#sahel-hatch)" : base;
          return <path key={c.id} d={c.d} fill={fill} stroke={stroke}><title>{c.name}</title></path>;
        })}
      </g>
      {emphasis !== "none" && (
        <g aria-hidden>
          <circle cx={cx} cy={cy} r="60" fill="url(#chad-glow)" />
          <circle cx={cx} cy={cy} r="4" fill={dark ? "rgb(var(--canopy))" : "rgb(var(--lime))"} />
          <circle cx={cx} cy={cy} r="10" fill="none" stroke={dark ? "rgb(var(--canopy))" : "rgb(var(--lime))"} strokeWidth="1.5" className="motion-safe:animate-[ping_3s_ease-out_infinite] origin-center [transform-box:fill-box]" />
        </g>
      )}
    </svg>
  );
}
