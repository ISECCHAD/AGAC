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
 * - `dark`: full-bleed behind light text, under a deep green overlay.
 * - `light`: a soft photographic panel on the right of an ivory header; text keeps its colours.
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
    const wide = window.matchMedia("(min-width: 768px)").matches;
    setCanVideo(!conn?.saveData && (wide || !!v.mobileMp4));
  }, [v, reduce]);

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
  const mobile = typeof window !== "undefined" && !window.matchMedia("(min-width: 768px)").matches;

  return (
    <div aria-hidden={credit === "none" || undefined} className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className={cn("absolute inset-0", variant === "light" && "backdrop-light-mask start-auto w-full md:w-[62%]")}>
        <img
          src={asset(`${p.file}-${large}.webp`)}
          srcSet={photoSrcSet(p.file, large)}
          // Both variants sit under a heavy overlay (84 to 94% green, or 42% opacity desaturated):
          // on phones the 800 px file looks the same whatever the screen density, and keeps the
          // first screen light on slow networks.
          sizes={variant === "light" ? "(min-width: 768px) 62vw, 260px" : "(max-width: 767px) 260px, 100vw"}
          alt="" width={p.width} height={p.height}
          loading={priority ? "eager" : "lazy"} decoding="async"
          {...(priority ? { fetchpriority: "high" } : {})}
          style={{ objectPosition: s.focus }}
          className={cn("absolute inset-0 h-full w-full object-cover", !showVideo && "backdrop-drift",
            s.annotated && "blur-[5px]",
            variant === "light" && "opacity-[0.42] saturate-[.55] sepia-[.25]")}
        />
        {showVideo && v && (
          <video ref={videoRef} muted loop playsInline autoPlay preload="metadata" disablePictureInPicture
            poster={asset(`${p.file}-${mobile ? 800 : large}.webp`)} onError={() => setFailed(true)}
            style={{ objectPosition: s.focus }}
            className={cn("absolute inset-0 h-full w-full object-cover backdrop-fade-in", variant === "light" && "opacity-[0.42] saturate-[.55] sepia-[.25]")}>
            {mobile && v.mobileMp4 ? <source src={asset(v.mobileMp4)} type="video/mp4" /> : <>
              {v.webm && <source src={asset(v.webm)} type="video/webm" />}
              <source src={asset(v.mp4)} type="video/mp4" />
            </>}
          </video>
        )}
      </div>

      {variant === "dark" ? <>
        {/* deep green overlay: strong on the reading side, lighter where the image breathes */}
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(var(--canopy)/0.94)_0%,rgb(var(--canopy)/0.84)_45%,rgb(var(--canopy)/0.62)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(var(--canopy)/0.55),transparent_30%,transparent_70%,rgb(var(--canopy)/0.85))]" />
      </> : <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(var(--surface-primary))_0%,rgb(var(--surface-primary)/0.9)_38%,rgb(var(--surface-primary)/0)_75%)]" />}

      {credit !== "none" && (
        <p className={cn("absolute z-[1] max-w-[22rem] text-end text-[0.6875rem] leading-tight",
          credit === "bottom-right" ? cn("bottom-2", showVideo ? "end-14" : "end-3") : "end-3 top-2",
          variant === "dark" ? "text-ink-inverse-muted" : "text-ink-secondary")}>
          {lang === "ar" ? "الخلفية: " : lang === "fr" ? "Image de fond : " : "Background: "}{(showVideo && v ? v.credit : p.credit).split(",")[0]}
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
