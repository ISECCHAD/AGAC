import { useLocale } from "@/i18n/LocaleContext";
import { asset } from "@/lib/base";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion";
import type { PhotoRecord } from "@/content/photos";

/**
 * A captioned photograph. Credit and licence are always shown: a photo cannot be placed
 * without them. Lazy-loaded, responsive WebP (800 / 1600 px).
 */
export function Photo({ photo, className, sizes = "100vw", priority = false, dark = false }: {
  photo: PhotoRecord; className?: string; sizes?: string; priority?: boolean; dark?: boolean;
}) {
  const { t, lang } = useLocale();
  const year = photo.date.slice(0, 4);
  const date = photo.date.length === 10
    ? new Date(photo.date + "T12:00:00Z").toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" })
    : year;
  return (
    <figure className={cn("space-y-3", className)}>
      <Reveal variant="mask" className="overflow-hidden rounded-lg bg-sand">
        <img
          src={asset(`${photo.file}-1600.webp`)}
          srcSet={`${asset(`${photo.file}-800.webp`)} 800w, ${asset(`${photo.file}-1600.webp`)} 1600w`}
          sizes={sizes} width={photo.width} height={photo.height}
          alt={t(photo.alt)} loading={priority ? "eager" : "lazy"} decoding="async"
          className="block h-auto w-full"
        />
      </Reveal>
      <figcaption className={cn("max-w-prose space-y-1 text-caption", dark ? "text-ink-inverse-muted" : "text-ink-secondary")}>
        <span className={cn("block font-editorial text-small", dark ? "text-ivory" : "text-ink")}>{t(photo.caption)}</span>
        <span className="block">
          {t(photo.place)} · {date} · {photo.credit} · {t(photo.licence)}{" "}
          <a href={photo.source} className="link" rel="noopener noreferrer" target="_blank">
            {lang === "fr" ? "Source" : "Source"}<span className="sr-only">{lang === "fr" ? " (nouvel onglet)" : " (opens in a new tab)"}</span>
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
