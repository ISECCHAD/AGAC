import { CinematicBackdrop } from "@/components/CinematicBackdrop";
import type { SceneId } from "@/content/backdrops";
import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { AlertTriangle, CheckCircle2, CircleDashed, Clock3, Eye, Info, Lock, Hammer, Ban } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/i18n/LocaleContext";
import { STATUS_LABEL, type FeatureStatus } from "@/content/ui";
import { Reveal, SplitWords } from "@/components/motion";
import { TopoField } from "@/components/viz/Topo";

/* ---------------------------------- Button --------------------------------- */
type Variant = "primary" | "secondary" | "ghost" | "inverse" | "inverse-outline";
type Size = "sm" | "md" | "lg";
const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-md transition-[background-color,border-color,color,box-shadow] duration-150 ease-out disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap max-w-full text-center max-sm:whitespace-normal";
const variants: Record<Variant, string> = {
  primary: "bg-canopy text-ivory hover:bg-forest shadow-sm",
  secondary: "bg-surface-elevated text-canopy border border-line-strong hover:border-canopy hover:bg-white",
  ghost: "text-canopy hover:bg-canopy/[0.06]",
  inverse: "bg-lime text-canopy hover:bg-white",
  "inverse-outline": "text-ivory border border-ivory/40 hover:border-lime hover:text-lime",
};
// Minimum heights, not fixed ones: on a narrow phone a long label wraps instead of overflowing.
const sizes: Record<Size, string> = { sm: "min-h-8 px-3 py-1 text-small", md: "min-h-10 px-4 py-1.5 text-small", lg: "min-h-12 px-5 py-2 text-body" };
export const btn = (v: Variant = "primary", s: Size = "md", extra?: string) => cn(base, variants[v], sizes[s], extra);

export const Button = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button"> & { variant?: Variant; size?: Size }>(
  ({ variant = "primary", size = "md", className, type = "button", ...p }, ref) => (
    <button ref={ref} type={type} className={btn(variant, size, className)} {...p} />
  ),
);
export const ButtonLink = ({ variant = "primary", size = "md", className, ...p }: LinkProps & { variant?: Variant; size?: Size }) => (
  <Link className={btn(variant, size, className)} {...p} />
);

/* ------------------------------- Status pill ------------------------------- */
const statusStyle: Record<FeatureStatus, { cls: string; Icon: typeof Info }> = {
  live: { cls: "bg-forest/10 text-forest border-forest/30", Icon: CheckCircle2 },
  preview: { cls: "bg-teal/10 text-teal-ink border-teal/30", Icon: Eye },
  inDevelopment: { cls: "bg-status-warning/10 text-status-warning border-status-warning/30", Icon: Hammer },
  planned: { cls: "bg-graphite/[0.04] text-ink-secondary border-line-strong/50 border-dashed", Icon: CircleDashed },
  unavailable: { cls: "bg-status-error/10 text-status-error border-status-error/30", Icon: Ban },
};
export function StatusPill({ status, className }: { status: FeatureStatus; className?: string }) {
  const { t } = useLocale();
  const { cls, Icon } = statusStyle[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption font-medium", cls, className)}>
      <Icon aria-hidden className="size-3.5" />
      {t(STATUS_LABEL[status])}
    </span>
  );
}

export function Tag({ children, className, tone = "neutral" }: { children: ReactNode; className?: string; tone?: "neutral" | "water" | "vegetation" | "climate" | "warning" }) {
  const tones = {
    neutral: "bg-sand/70 text-ink",
    water: "bg-teal/10 text-teal-ink",
    vegetation: "bg-moss/15 text-moss-ink",
    climate: "bg-data-climate/15 text-status-warning",
    warning: "bg-status-warning/10 text-status-warning",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-caption font-medium", tones[tone], className)}>{children}</span>;
}

/* --------------------------------- Notice ---------------------------------- */
type NoticeTone = "info" | "warning" | "integrity" | "locked";
const noticeMap: Record<NoticeTone, { cls: string; Icon: typeof Info }> = {
  info: { cls: "border-teal/40 bg-teal/[0.06]", Icon: Info },
  warning: { cls: "border-status-warning/40 bg-status-warning/[0.06]", Icon: AlertTriangle },
  integrity: { cls: "border-canopy/25 bg-canopy/[0.04]", Icon: CheckCircle2 },
  locked: { cls: "border-line-strong/60 bg-graphite/[0.03]", Icon: Lock },
};
export function Notice({ tone = "info", title, children, className }: { tone?: NoticeTone; title?: ReactNode; children: ReactNode; className?: string }) {
  const { cls, Icon } = noticeMap[tone];
  return (
    <div role="note" className={cn("flex gap-3 rounded-md border-s-[3px] border px-4 py-3 text-small", cls, className)}>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
      <div className="space-y-1">
        {title && <p className="font-semibold text-ink">{title}</p>}
        <div className="text-ink-secondary">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------- Empty state ------------------------------- */
export function EmptyState({ icon: Icon = Clock3, title, children, action, className, titleAs: T = "p" }: { icon?: typeof Info; title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string; titleAs?: "p" | "h1" | "h2" }) {
  return (
    <div className={cn("flex flex-col items-start gap-3 rounded-lg border border-dashed border-line-strong/60 bg-surface-elevated/60 p-6", className)}>
      <span className="grid size-10 place-items-center rounded-full bg-sand"><Icon aria-hidden className="size-5 text-moss-ink" /></span>
      <div className="space-y-1">
        <T className="font-display text-h3 text-ink">{title}</T>
        {children && <div className="max-w-prose text-small text-ink-secondary">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- Layout ---------------------------------- */
export function Section({ id, className, children, tone = "default", labelledBy, backdrop }: { id?: string; className?: string; children: ReactNode; tone?: "default" | "sand" | "dark" | "white"; labelledBy?: string; /** background layer (e.g. a cinematic scene) */ backdrop?: ReactNode }) {
  const tones = { default: "", sand: "bg-sand/50", white: "bg-surface-elevated", dark: "bg-canopy text-ink-inverse on-dark" };
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("py-16 md:py-24", !!backdrop && "relative overflow-hidden", tones[tone], className)}>
      {backdrop}
      <div className={cn("container", !!backdrop && "relative")}>{children}</div>
    </section>
  );
}

export function SectionHeader({ id, eyebrow, title, lead, action, dark, className }: { id?: string; eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; action?: ReactNode; dark?: boolean; className?: string }) {
  return (
    <Reveal className={cn("mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-measure space-y-3">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className={cn("text-h2", dark && "text-ivory")}>{title}</h2>
        {lead && <p className={cn("text-body-lg", dark ? "text-ink-inverse-muted" : "text-ink-secondary")}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

export function PageHeader({ eyebrow, title, lead, children, scene, aside }: { eyebrow?: ReactNode; title: ReactNode; lead?: ReactNode; children?: ReactNode; /** photograph framed on the right from 1024 px */ scene?: SceneId; /** content shown whole beside the text from 1024 px, below it on smaller screens (e.g. a poster that must not be cropped) */ aside?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b hairline bg-surface">
      {scene && <CinematicBackdrop scene={scene} variant="light" priority />}
      {!scene && <TopoField tone="light" className="opacity-70 [mask-image:linear-gradient(to_left,black,transparent_75%)]" />}
      <div className={cn("container relative py-14 md:py-20", aside != null && "grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-14")}>
        <div className={cn("max-w-3xl space-y-4", scene && "lg:max-w-[56%]")}>
          {eyebrow && <p className="eyebrow fade-in">{eyebrow}</p>}
          <h1 className="text-h1 md:text-[clamp(2.25rem,1.5rem+2.2vw,3.25rem)]">{typeof title === "string" ? <SplitWords text={title} start={80} step={45} /> : title}</h1>
          {lead && <p className="font-editorial max-w-measure text-body-lg text-ink-secondary fade-in" style={{ "--fade-delay": "350ms" } as CSSProperties}>{lead}</p>}
          {children && <div className="fade-in" style={{ "--fade-delay": "500ms" } as CSSProperties}>{children}</div>}
        </div>
        {aside}
      </div>
    </header>
  );
}

export const Card = ({ className, ...p }: ComponentPropsWithoutRef<"div">) => (
  <div className={cn("rounded-lg border hairline bg-surface-elevated shadow-sm", className)} {...p} />
);

export function DefinitionRow({ term, children }: { term: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t hairline py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-caption font-semibold uppercase tracking-wide text-ink-secondary">{term}</dt>
      <dd className="text-small text-ink">{children}</dd>
    </div>
  );
}
