import { asset } from "@/lib/base";
import { cn } from "@/lib/cn";

/** Product lockup. Uses AGAC's official logo file unmodified, paired with the product name. */
export function Logo({ inverse, className }: { inverse?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <img src={asset("/brand/agac-logo-500.webp")} alt="AGAC, Académie de Gouvernance et d'Activisme Climatique" lang="fr" width={110} height={40} className="h-10 w-auto rounded-[5px]" />
      <span className={cn("hidden flex-col leading-none sm:flex", inverse ? "text-ivory" : "text-canopy")}>
        <span className="font-display text-[0.95rem] font-bold tracking-[-0.01em]">AGAC</span>
        <span className={cn("text-[0.62rem] font-semibold uppercase tracking-[0.2em]", inverse ? "text-leaf" : "text-moss-ink")}>Intelligence</span>
      </span>
    </span>
  );
}
