import { Counter } from "@/components/motion";
import { BadgeCheck, FileClock } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtNumber } from "@/i18n/locale";
import type { ArchiveFigure, Validation } from "@/content/archive2025";
import { cn } from "@/lib/cn";

export function ValidationBadge({ v, dark }: { v: Validation; dark?: boolean }) {
  const { lang } = useLocale();
  const Icon = v === "validated" ? BadgeCheck : FileClock;
  const text = v === "validated"
    ? (lang === "ar" ? "مُصادَق عليه، مع وثيقة داعمة" : lang === "fr" ? "Validé, document à l'appui" : "Validated, with supporting document")
    : (lang === "ar" ? "مُصرَّح به، والمصادقة الوثائقية قيد الانتظار" : lang === "fr" ? "Déclaré, validation documentaire en cours" : "Declared, documentary validation pending");
  return (
    <span className={cn("inline-flex items-center gap-1 text-caption", dark ? "text-ink-inverse-muted" : "text-ink-secondary")}>
      <Icon aria-hidden className="size-3.5" />{text}
    </span>
  );
}

export function FigureStat({ f, dark }: { f: ArchiveFigure; dark?: boolean }) {
  const { t, lang } = useLocale();
  return (
    <div className={cn("flex flex-col gap-2 border-t pt-4", dark ? "border-line-inverse" : "hairline")}>
      <p className={cn("font-display text-[2.75rem] font-semibold leading-none tracking-[-0.03em] tabular", dark ? "text-lime" : "text-canopy")}>
        <Counter value={f.value} display={f.prefix ?? fmtNumber(f.value, lang)} locale={lang} />
      </p>
      <p className={cn("text-small font-medium", dark ? "text-ivory" : "text-ink")}>{t(f.label)}</p>
      {f.note && <p className={cn("text-caption", dark ? "text-ink-inverse-muted" : "text-ink-secondary")}>{t(f.note)}</p>}
    </div>
  );
}
