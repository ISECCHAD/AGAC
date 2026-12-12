import { asset, PREVIEW } from "@/lib/base";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CATEGORY_LABEL, type Partner } from "@/content/partners.seed";
import { cn } from "@/lib/cn";

/** Logo tile: white ground, original proportions, never recoloured or filtered. */
export function PartnerLogo({ partner, className, size = "md" }: { partner: Partner; className?: string; size?: "sm" | "md" | "lg" }) {
  const { t } = useLocale();
  const h = { sm: "h-20", md: "h-28", lg: "h-40" }[size];
  return (
    <div className={cn("flex items-center justify-center overflow-hidden rounded-md bg-white p-4", h, className)}>
      {PREVIEW && partner.logoUsage !== "authorised"
        ? <span className="text-center font-display text-small font-semibold text-canopy">{partner.shortName ?? t(partner.name)}</span>
        : <img src={asset(partner.logo)} alt={t(partner.name)} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />}
    </div>
  );
}

export function PartnerCard({ partner }: { partner: Partner }) {
  const { t, to, lang } = useLocale();
  const link = partner.editions.find((e) => e.edition === "2025");
  const documented = !!link?.contributionDocumented;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border hairline bg-surface-elevated transition-shadow hover:shadow-lg focus-within:shadow-lg">
      <PartnerLogo partner={partner} className="rounded-none border-b hairline" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-small font-semibold leading-snug text-ink">
          <Link to={to("partners", partner.slug)} className="after:absolute after:inset-0 focus:outline-none">{t(partner.name)}</Link>
        </h3>
        <p className="mt-auto text-caption text-ink-secondary">
          {documented && link!.categories.length
            ? link!.categories.map((c) => t(CATEGORY_LABEL[c])).join(" · ")
            : lang === "fr" ? "Nature de la collaboration en cours de documentation" : "Nature of collaboration being documented"}
        </p>
      </div>
      <ArrowUpRight aria-hidden className="absolute right-3 top-3 size-4 text-ink-secondary opacity-0 transition-opacity group-hover:opacity-100" />
    </article>
  );
}

/** Loading / error states for any partner list fetched from the backend. */
export function PartnerListState({ status, error, onRetry, tiles = 8 }: { status: string; error?: string; onRetry: () => void; tiles?: number }) {
  const { lang } = useLocale();
  if (status === "error") {
    return (
      <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-4 text-small text-status-error">
        {lang === "fr" ? "Impossible de charger les partenaires." : "Could not load partners."} <span className="text-ink-secondary">({error})</span>{" "}
        <button type="button" className="link ml-1" onClick={onRetry}>{lang === "fr" ? "Réessayer" : "Retry"}</button>
      </div>
    );
  }
  return (
    <ul role="status" aria-label={lang === "fr" ? "Chargement des partenaires" : "Loading partners"} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: tiles }, (_, i) => <li key={i} className="h-28 animate-pulse rounded-md bg-sand/70" />)}
    </ul>
  );
}
