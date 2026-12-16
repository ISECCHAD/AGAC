import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { HERO_SEQUENCE, SCENES, type Scene } from "@/content/backdrops";
import { usePrefersReducedMotion } from "@/components/motion";
import { useLocale } from "@/i18n/LocaleContext";
import { asset, photoSrcSet } from "@/lib/base";
import { cn } from "@/lib/cn";

const HOLD_MS = 8000;      // time each scene stays on screen
const START_AFTER_MS = 4000; // first change, once the page has settled

/**
 * Full-bleed background of the home hero: a sequence of scenes with slow crossfades.
 *
 * A scene plays its video only when a licensed source exists (src/content/backdrops.ts), motion
 * is allowed, data saving is off and the screen is wide enough or a mobile cut exists. Otherwise
 * its photograph is shown. With reduced motion or data saving, only the first photograph is
 * loaded and nothing moves. The sequence pauses off screen and in a hidden tab, and the visitor
 * can pause it (WCAG 2.2.2). Only the current and next scenes are in the page, so phones never
 * download the whole sequence up front. Decorative: empty alt; the current credit is shown.
 */
export function HeroMedia() {
  const { lang } = useLocale();
  const reduce = usePrefersReducedMotion();
  const scenes = HERO_SEQUENCE.map((id) => SCENES[id]);
  const [moving, setMoving] = useState(false);   // decided on the client only (server: first poster)
  const [wide, setWide] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setWide(window.matchMedia("(min-width: 768px)").matches);
    setMoving(!reduce && !conn?.saveData && scenes.length > 1);
    if (reduce) setIndex(0);
  }, [reduce, scenes.length]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const vis = () => setVisible(document.visibilityState === "visible" && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const running = moving && !paused && visible;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % scenes.length), index === 0 ? START_AFTER_MS + HOLD_MS / 2 : HOLD_MS);
    return () => window.clearTimeout(id);
  }, [running, index, scenes.length]);

  const next = (index + 1) % scenes.length;
  const prev = (index + scenes.length - 1) % scenes.length;
  // In the page: the current scene, the one fading out and the next one (preloaded, invisible).
  const mounted = moving ? new Set([prev, index, next]) : new Set([0]);
  const current = scenes[index];
  const credit = (current.video && moving ? current.video.credit : current.poster.credit).split(",")[0];

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0 overflow-hidden">
      {scenes.map((s, i) => mounted.has(i) && (
        <Slide key={s.id} scene={s} first={i === 0} active={i === index} play={running && i === index} wide={wide} allowVideo={moving} />
      ))}

      {/* Dark green overlay: deepest behind the text (bottom left), lighter where the image breathes;
          a top band keeps the transparent navigation readable. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top_right,rgb(var(--canopy)/0.95)_0%,rgb(var(--canopy)/0.82)_42%,rgb(var(--canopy)/0.5)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-48 bg-[linear-gradient(to_bottom,rgb(var(--canopy)/0.7),transparent)]" />

      {credit && (
        <p className="absolute bottom-3 end-14 z-[1] max-w-[18rem] text-end text-[0.6875rem] leading-tight text-ink-inverse-muted">
          {lang === "ar" ? "الخلفية: " : lang === "fr" ? "Image de fond : " : "Background: "}{credit}
        </p>
      )}
      {moving && (
        <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}
          className="pointer-events-auto absolute bottom-2 end-3 z-[1] grid size-9 place-items-center rounded-full border border-line-inverse bg-canopy/60 text-ivory backdrop-blur transition-colors hover:bg-canopy">
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          <span className="sr-only">{lang === "ar" ? "إيقاف صور الخلفية مؤقتًا" : lang === "fr" ? "Mettre en pause les images d'arrière-plan" : "Pause the background images"}</span>
        </button>
      )}
    </div>
  );
}

function Slide({ scene, first, active, play, wide, allowVideo }: { scene: Scene; first: boolean; active: boolean; play: boolean; wide: boolean; allowVideo: boolean }) {
  const p = scene.poster;
  const large = p.large ?? 1600;
  const v = scene.video;
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const showVideo = !!v && allowVideo && !failed && (wide || !!v.mobileMp4);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (play) el.play().catch(() => setFailed(true)); else el.pause();
  }, [play, showVideo]);

  return (
    <div aria-hidden className={cn("absolute inset-0 transition-opacity duration-[1600ms] ease-in-out motion-reduce:transition-none", active ? "opacity-100" : "opacity-0")}>
      <img
        src={asset(`${p.file}-${large}.webp`)}
        srcSet={photoSrcSet(p.file, large)}
        // Under an overlay of 50 to 95% green: on phones the 800 px file looks the same at any density.
        sizes="(max-width: 767px) 400px, 100vw"
        alt="" width={p.width} height={p.height}
        loading={first ? "eager" : "lazy"} decoding="async"
        {...(first ? { fetchpriority: "high" } : {})}
        style={{ objectPosition: scene.focus }}
        className={cn("absolute inset-0 h-full w-full object-cover", active && !showVideo && "backdrop-drift", scene.annotated && "blur-[7px] scale-105")}
      />
      {showVideo && v && (
        <video ref={videoRef} muted loop playsInline preload={active ? "auto" : "metadata"} disablePictureInPicture
          poster={asset(`${p.file}-${wide ? large : 800}.webp`)} onError={() => setFailed(true)}
          style={{ objectPosition: scene.focus }} className="absolute inset-0 h-full w-full object-cover">
          {!wide && v.mobileMp4 ? <source src={asset(v.mobileMp4)} type="video/mp4" /> : <>
            {v.webm && <source src={asset(v.webm)} type="video/webm" />}
            <source src={asset(v.mp4)} type="video/mp4" />
          </>}
        </video>
      )}
    </div>
  );
}
