import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { SCENES, type SceneId } from "@/content/backdrops";
import { usePrefersReducedMotion } from "@/components/motion";
import { useLocale } from "@/i18n/LocaleContext";
import { asset, photoSrcSet } from "@/lib/base";
import { cn } from "@/lib/cn";

/**
 * Background only: the photograph (or licensed video) of a scene, a slow drift, and the overlay
 * that keeps text readable. It is decorative (empty alt); the credit is shown discreetly.
 *
 * - `dark`: full-bleed behind light text, under one even neutral scrim (no gradient, no blur).
 * - `light`: a crisp, full-colour photograph framed on the right of the header from 1024 px;
 *   the text sits on the plain surface beside it. Below 1024 px the photograph is not loaded.
 *
 * Video plays only when a licensed source exists, motion is allowed, the visitor has not asked
 * to save data and the screen is wide enough (or a mobile cut exists). Otherwise the poster
 * stays. Playback pauses off screen and can be paused by the visitor (WCAG 2.2.2).
 */
export function CinematicBackdrop({ scene, variant = "dark", priority = false, credit = "bottom-right", className }: {
  scene: SceneId; variant?: "dark" | "light"; priority?: boolean; credit?: "bottom-right" | "top-right" | "none"; className?: string;
}) {
  const s = SCENES[scene];
  const { lang } = useLocale();
  const reduce = usePrefersReducedMotion();
  const p = s.poster;
  const large = p.large ?? 1600;

  const [canVideo, setCanVideo] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const v = s.video;

  useEffect(() => {
    if (!v || reduce) { setCanVideo(false); return; }
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const wide = window.matchMedia(variant === "light" ? "(min-width: 1024px)" : "(min-width: 768px)").matches;
    setCanVideo(!conn?.saveData && (wide || (variant !== "light" && !!v.mobileMp4)));
  }, [v, reduce, variant]);

  // Pause when off screen; resume when back, unless the visitor paused it.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !paused) el.play().catch(() => setFailed(true));
      else el.pause();
    }, { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [canVideo, paused]);

  const showVideo = !!v && canVideo && !failed;
  const creditText = (showVideo && v ? v.credit : p.credit).split(",")[0];
  const mobile = typeof window !== "undefined" && !window.matchMedia("(min-width: 768px)").matches;

  return (
    <div aria-hidden={credit === "none" || !creditText || undefined} className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className={cn("absolute inset-0", variant === "light" && "start-auto hidden w-[38%] border-s hairline lg:block")}>
        {variant === "light" ? (
          // The panel only shows from 1024 px: smaller screens get an empty pixel, not the photo.
          <picture>
            <source media="(min-width: 1024px)" srcSet={photoSrcSet(p.file, large)} sizes="38vw" />
            <img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" width={p.width} height={p.height}
              loading={priority ? "eager" : "lazy"} decoding="async" {...(priority ? { fetchpriority: "high" } : {})}
              style={{ objectPosition: s.focus }} className="absolute inset-0 h-full w-full object-cover" />
          </picture>
        ) : (
          <img
            src={asset(`${p.file}-${large}.webp`)}
            srcSet={photoSrcSet(p.file, large)}
            // Under a 70% scrim, the 800 px file is enough on phones and keeps slow networks light.
            sizes="(max-width: 767px) 400px, 100vw"
            alt="" width={p.width} height={p.height}
            loading={priority ? "eager" : "lazy"} decoding="async"
            {...(priority ? { fetchpriority: "high" } : {})}
            style={{ objectPosition: s.focus }}
            className={cn("absolute inset-0 h-full w-full object-cover", !showVideo && "backdrop-drift")}
          />
        )}
        {showVideo && v && (
          <video ref={videoRef} muted loop playsInline autoPlay preload="metadata" disablePictureInPicture
            poster={asset(`${p.file}-${mobile ? 800 : large}.webp`)} onError={() => setFailed(true)}
            style={{ objectPosition: s.focus }}
            className="absolute inset-0 h-full w-full object-cover backdrop-fade-in">
            {mobile && v.mobileMp4 ? <source src={asset(v.mobileMp4)} type="video/mp4" /> : <>
              {v.webm && <source src={asset(v.webm)} type="video/webm" />}
              <source src={asset(v.mp4)} type="video/mp4" />
            </>}
          </video>
        )}
      </div>

      {/* one even, neutral scrim behind light text; the light variant needs none */}
      {variant === "dark" && <div className="absolute inset-0 bg-black/70" />}

      {credit !== "none" && creditText && (
        <p className={cn("absolute z-[1] max-w-[22rem] text-end text-[0.6875rem] leading-tight",
          credit === "bottom-right" ? cn("bottom-2", showVideo ? "end-14" : "end-3") : "end-3 top-2",
          variant === "dark" ? "text-ink-inverse-muted" : "hidden rounded-sm bg-black/60 px-1.5 py-0.5 text-ivory lg:block")}>
          {lang === "ar" ? "الخلفية: " : lang === "fr" ? "Image de fond : " : "Background: "}{creditText}
        </p>
      )}

      {showVideo && (
        <button type="button" aria-pressed={paused} onClick={() => {
          const el = videoRef.current; if (!el) return;
          if (paused) { el.play().catch(() => setFailed(true)); setPaused(false); } else { el.pause(); setPaused(true); }
        }}
          className="pointer-events-auto absolute bottom-2 end-3 z-[1] grid size-9 place-items-center rounded-full border border-line-inverse bg-canopy/60 text-ivory backdrop-blur transition-colors hover:bg-canopy">
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          <span className="sr-only">{lang === "ar" ? "إيقاف فيديو الخلفية مؤقتًا" : lang === "fr" ? "Mettre en pause la vidéo d'arrière-plan" : "Pause the background video"}</span>
        </button>
      )}
    </div>
  );
}
