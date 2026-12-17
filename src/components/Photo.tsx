import { intlLocale } from "@/i18n/locale";
import { useLocale } from "@/i18n/LocaleContext";
import { asset, photoSrcSet } from "@/lib/base";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion";
import type { PhotoRecord } from "@/content/photos";

/**
 * A captioned photograph. Credit and licence are always shown: a photo cannot be placed
 * without them. Lazy-loaded, responsive WebP (800 / 1200 / 1600 px).
 */
export function Photo({ photo, className, sizes = "100vw", priority = false, dark = false, crop = false }: {
  photo: PhotoRecord; className?: string; sizes?: string; priority?: boolean; dark?: boolean; /** crop to 3:2 so photos side by side line up */ crop?: boolean;
}) {
  const { t, lang } = useLocale();
  const loc = intlLocale(lang);
  const date = !photo.date ? null : photo.date.length === 10
    ? new Date(photo.date + "T12:00:00Z").toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" })
    : photo.date.length === 7
      ? new Date(photo.date + "-15T12:00:00Z").toLocaleDateString(loc, { month: "long", year: "numeric" })
      : photo.date.slice(0, 4);
  const large = photo.large ?? 1600;
  return (
    <figure className={cn("space-y-3", className)}>
      <Reveal variant="mask" className="overflow-hidden rounded-lg bg-sand">
        <img
          src={asset(`${photo.file}-${large}.webp`)}
          srcSet={photoSrcSet(photo.file, large)}
          sizes={sizes} width={photo.width} height={photo.height}
          alt={t(photo.alt)} loading={priority ? "eager" : "lazy"} decoding="async"
          className={cn("block w-full", crop ? "aspect-[3/2] object-cover" : "h-auto")}
        />
      </Reveal>
      <figcaption className={cn("max-w-prose space-y-1 text-caption", dark ? "text-ink-inverse-muted" : "text-ink-secondary")}>
        <span className={cn("block font-editorial text-small", dark ? "text-ivory" : "text-ink")}>{t(photo.caption)}</span>
        <span className="block">
          {t(photo.place)}{date && <> · {date}</>}{photo.credit && <> · {photo.credit}</>} · {t(photo.licence)}
          {photo.source && <>{" "}<a href={photo.source} className="link" rel="noopener noreferrer" target="_blank">
            {lang === "ar" ? "المصدر" : "Source"}<span className="sr-only">{lang === "ar" ? " (تُفتح في علامة تبويب جديدة)" : lang === "fr" ? " (nouvel onglet)" : " (opens in a new tab)"}</span>
          </a></>}
        </span>
      </figcaption>
    </figure>
  );
}
