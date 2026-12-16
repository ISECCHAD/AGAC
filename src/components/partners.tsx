import { asset, PREVIEW } from "@/lib/base";
import { Link } from "react-router-dom";
import { useState, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/motion";
import { useLocale } from "@/i18n/LocaleContext";
import { CATEGORY_LABEL, type Partner } from "@/content/partners.seed";
import { cn } from "@/lib/cn";

/**
 * Optical sizing for a logo wall. A square logo and a long wordmark of the same height do not
 * look the same size, so each logo gets a height that shrinks as it gets wider
 * (height = base × ratio^-0.4; tall logos stay at the height of a square one): every logo then carries a similar visual weight.
 * Sizes in px: `box` is the space a logo may use, `base` the height of a square logo.
 */
const LOGO_BOX = {
  sm: { h: 56, w: 128, base: 46 },
  md: { h: 80, w: 168, base: 70 },
  lg: { h: 144, w: 300, base: 120 },
} as const;
export function logoDisplaySize(ratio: number, size: keyof typeof LOGO_BOX) {
  const { h: H, w: W, base } = LOGO_BOX[size];
  // tall logos (narrower than square) keep the height of a square one
  let h = ratio < 1 ? base : base * Math.pow(ratio, -0.4);
  let w = h * ratio;
  if (w > W) { w = W; h = W / ratio; }
  if (h > H) { h = H; w = H * ratio; }
  return { width: Math.round(w), height: Math.round(h) };
}

/**
 * Partner logo, institutional style: no frame, no tile, original proportions, never recoloured
 * or filtered. Shown on a white ground (white sections) so logos with a white background blend in.
 * `decorative`: the name is already given next to the logo, so the image is skipped by screen readers.
 */
export function PartnerLogo({ partner, className, size = "md", decorative = false }: { partner: Partner; className?: string; size?: "sm" | "md" | "lg"; decorative?: boolean }) {
  const { t } = useLocale();
  const [dim, setDim] = useState<{ width: number; height: number } | null>(null);
  const measure = (img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth && !dim) setDim(logoDisplaySize(img.naturalWidth / img.naturalHeight, size));
  };
  return (
    <div className={cn("flex items-center justify-center", className)} style={{ height: LOGO_BOX[size].h }}>
      {PREVIEW && partner.logoUsage !== "authorised"
        ? <span className="text-center font-display text-small font-semibold text-canopy">{partner.shortName ?? t(partner.name)}</span>
        : <img ref={measure} src={asset(partner.logo)} alt={decorative ? "" : t(partner.name)} loading="lazy" decoding="async"
            onLoad={(e) => measure(e.currentTarget)}
            style={dim ?? { maxHeight: LOGO_BOX[size].base }}
            className={cn("max-h-full max-w-full object-contain transition-opacity duration-300", dim ? "opacity-100" : "opacity-0")} />}
    </div>
  );
}

/** Directory entry: logo, then name. No card, no border; a gentle lift on hover or focus. */
export function PartnerCard({ partner }: { partner: Partner }) {
  const { t, to } = useLocale();
  const link = partner.editions.find((e) => e.edition === "2025");
  const documented = !!link?.contributionDocumented && !!link.categories.length;
  return (
    <article className="group relative flex h-full flex-col items-center gap-5 px-2 text-center">
      <div className="flex h-24 w-full items-center justify-center transition-transform duration-500 [transition-timing-function:var(--ease-emph)] group-hover:-translate-y-1.5 group-hover:scale-[1.06] group-focus-within:-translate-y-1.5 group-focus-within:scale-[1.06]">
        <PartnerLogo partner={partner} size="md" className="w-full" decorative />
      </div>
      <h3 className="text-small font-medium leading-snug text-ink-secondary transition-colors group-hover:text-canopy">
        <Link to={to("partners", partner.slug)} className="after:absolute after:inset-0 focus:outline-none">{t(partner.name)}</Link>
      </h3>
      {documented && <p className="text-caption text-ink-secondary">{link!.categories.map((c) => t(CATEGORY_LABEL[c])).join(" · ")}</p>}
      <span aria-hidden className="absolute -bottom-3 left-1/2 h-0.5 w-0 -translate-x-1/2 bg-leaf transition-all duration-500 group-hover:w-12 group-focus-within:w-12" />
    </article>
  );
}

/**
 * Home page band: logos scroll slowly in a continuous loop (pause button, paused on hover or
 * keyboard focus, WCAG 2.2.2). With reduced motion, a static wrapped row.
 */
export function PartnerMarquee({ partners }: { partners: Partner[] }) {
  const { t, to, lang } = useLocale();
  const reduce = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const item = (p: Partner, hidden: boolean) => (
    <li key={(hidden ? "d-" : "") + p.id} className="shrink-0" aria-hidden={hidden || undefined}>
      <Link to={to("partners", p.slug)} tabIndex={hidden ? -1 : undefined}
        className="group flex h-24 w-44 items-center justify-center px-4 focus-visible:outline-offset-4 sm:w-52">
        <span className="flex h-full w-full items-center justify-center transition-transform duration-500 [transition-timing-function:var(--ease-emph)] group-hover:scale-110 group-focus-visible:scale-110">
          <PartnerLogo partner={p} size="md" className="w-full" decorative />
        </span>
        <span className="sr-only">{t(p.name)}</span>
      </Link>
    </li>
  );
  if (reduce) {
    return <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-8">{partners.map((p) => item(p, false))}</ul>;
  }
  return (
    <div className="marquee relative" data-paused={paused}>
      <div className="marquee-mask overflow-hidden">
        <ul className="marquee-track flex w-max items-center" style={{ "--marquee-duration": `${partners.length * 3.2}s` } as CSSProperties}>
          {partners.map((p) => item(p, false))}
          {partners.map((p) => item(p, true))}
        </ul>
      </div>
      <button type="button" onClick={() => setPaused((v) => !v)} aria-pressed={paused}
        className="mx-auto mt-6 flex items-center gap-2 rounded-full border border-line-strong/60 px-3 py-1.5 text-caption text-ink-secondary transition-colors hover:border-canopy hover:text-canopy">
        {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
        {lang === "ar" ? "إيقاف تمرير الشعارات مؤقتًا" : lang === "fr" ? "Mettre en pause le défilement des logos" : "Pause the logo scroll"}
      </button>
    </div>
  );
}

/** Loading / error states for any partner list fetched from the backend. */
export function PartnerListState({ status, error, onRetry, tiles = 8 }: { status: string; error?: string; onRetry: () => void; tiles?: number }) {
  const { lang } = useLocale();
  if (status === "error") {
    return (
      <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-4 text-small text-status-error">
        {lang === "ar" ? "تعذّر تحميل الشركاء." : lang === "fr" ? "Impossible de charger les partenaires." : "Could not load partners."} <span className="text-ink-secondary">({error})</span>{" "}
        <button type="button" className="link ms-1" onClick={onRetry}>{lang === "ar" ? "إعادة المحاولة" : lang === "fr" ? "Réessayer" : "Retry"}</button>
      </div>
    );
  }
  return (
    <ul role="status" aria-label={lang === "ar" ? "جارٍ تحميل الشركاء" : lang === "fr" ? "Chargement des partenaires" : "Loading partners"} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: tiles }, (_, i) => <li key={i} className="h-28 animate-pulse rounded-md bg-sand/70" />)}
    </ul>
  );
}
