import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Pause, Play } from "lucide-react";
import { HERO_SEQUENCE, SCENES, type Scene } from "@/content/backdrops";
import { usePrefersReducedMotion } from "@/components/motion";
import { useLocale } from "@/i18n/LocaleContext";
import { asset, photoSrcSet } from "@/lib/base";
import { cn } from "@/lib/cn";

const HOLD_MS = 7000;   // time each photograph stays on screen once fully shown
const FADE_MS = 1500;   // crossfade (kept in step with duration-[1500ms] below)
const FIRST_EXTRA_MS = 1500; // the first photograph stays a little longer while the page settles

/**
 * Full-bleed background of the home hero: photographs of Chad, one at a time, with a crossfade.
 * Photographs only, no video.
 *
 * How a change happens, so that the screen is never empty and never dips to black:
 * 1. Three slides at most are in the page: the one fading out (fully opaque, underneath), the
 *    current one (on top) and the next one (invisible, loading).
 * 2. The next photograph is loaded and decoded before it can be shown. Until then the current one
 *    stays, however long that takes. A photograph that fails to load is skipped.
 * 3. The incoming photograph fades in over the outgoing one, which stays opaque until it is
 *    covered: no moment where both are half transparent over the dark background.
 * A very slow, slight zoom runs from the moment a slide is mounted, so it never restarts or jumps.
 *
 * With reduced motion or data saving, only the first photograph is loaded and nothing moves.
 * The sequence pauses off screen and in a hidden tab, and the visitor can pause it (WCAG 2.2.2).
 * Decorative: empty alt; the current credit and licence are shown, with a link to the source.
 */
export function HeroMedia() {
  const { lang } = useLocale();
  const reduce = usePrefersReducedMotion();
  const scenes = HERO_SEQUENCE.map((id) => SCENES[id]);
  const n = scenes.length;
  const [moving, setMoving] = useState(false); // decided on the client only (server: first photo)
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [failed, setFailed] = useState<ReadonlySet<number>>(() => new Set());
  const [readyNext, setReadyNext] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0); // when the current photograph finished arriving

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const can = !reduce && !conn?.saveData && n > 1;
    setMoving(can);
    if (!can) { setIndex(0); setPrev(null); }
    shownAt.current = performance.now() + FIRST_EXTRA_MS;
  }, [reduce, n]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    const vis = () => setVisible(document.visibilityState === "visible" && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // The next photograph that has not failed (the current one if every other has).
  let next = index;
  for (let k = 1; k < n; k++) { const j = (index + k) % n; if (!failed.has(j)) { next = j; break; } }

  const running = moving && !paused && visible;

  // Only two photographs left to alternate: the next one is the slide still loaded underneath.
  useEffect(() => { if (next === prev) setReadyNext(next); }, [next, prev]);

  // After a pause, give the current photograph a full showing again rather than jumping at once.
  useEffect(() => { if (running) shownAt.current = Math.max(shownAt.current, performance.now() - HOLD_MS / 2); }, [running]);

  // Advance only when the next photograph is decoded; the delay counts from when the current
  // one was fully shown, so a late load never shortens or doubles a showing.
  useEffect(() => {
    if (!running || next === index || readyNext !== next) return;
    const wait = Math.max(0, shownAt.current + HOLD_MS - performance.now());
    const id = window.setTimeout(() => {
      setPrev(index);
      setIndex(next);
      setReadyNext(null);
      shownAt.current = performance.now() + FADE_MS;
    }, wait);
    return () => window.clearTimeout(id);
  }, [running, index, next, readyNext]);

  const mounted = moving ? [...new Set([prev, index, next].filter((i): i is number => i !== null))] : [0];
  const current = scenes[index].poster;

  return (
    <div ref={rootRef} className="absolute inset-0 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 isolate">
        {mounted.map((i) => (
          <Slide key={scenes[i].id} scene={scenes[i]} first={i === 0}
            state={i === index ? "current" : i === prev ? "previous" : "waiting"}
            onReady={() => setReadyNext((r) => (i === next ? i : r))}
            onFail={() => setFailed((f) => new Set(f).add(i))} />
        ))}
      </div>

      {/* One even, neutral scrim: natural colours, white text readable over every photograph. */}
      <div className="pointer-events-none absolute inset-0 bg-black/60" />

      {current.credit && (
        <p className="absolute bottom-3 end-14 z-[1] max-w-[20rem] text-end text-[0.6875rem] leading-tight text-ink-inverse-muted">
          {current.source
            ? <a href={current.source} target="_blank" rel="noopener noreferrer" className="pointer-events-auto underline decoration-white/30 underline-offset-2 hover:text-ivory">
                {current.place[lang]} · {current.credit} · {current.licence[lang]}
                <span className="sr-only">{lang === "ar" ? " (تُفتح في علامة تبويب جديدة)" : lang === "fr" ? " (nouvel onglet)" : " (opens in a new tab)"}</span>
              </a>
            : <>{current.place[lang]} · {current.credit}</>}
        </p>
      )}
      {moving && (
        <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}
          className="absolute bottom-2 end-3 z-[1] grid size-9 place-items-center rounded-full border border-line-inverse bg-canopy/60 text-ivory backdrop-blur transition-colors hover:bg-canopy">
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          <span className="sr-only">{lang === "ar" ? "إيقاف صور الخلفية مؤقتًا" : lang === "fr" ? "Mettre en pause les images d'arrière-plan" : "Pause the background images"}</span>
        </button>
      )}
    </div>
  );
}

function Slide({ scene, first, state, onReady, onFail }: {
  scene: Scene; first: boolean; state: "current" | "previous" | "waiting"; onReady: () => void; onFail: () => void;
}) {
  const p = scene.poster;
  const large = p.large ?? 1600;
  const ref = useRef<HTMLImageElement>(null);

  // Report the photograph ready only once it is decoded, so it can appear without a blank frame.
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    let off = false;
    const done = () => { if (!off) img.decode().then(() => { if (!off) onReady(); }, () => { if (!off) onReady(); }); };
    if (img.complete && img.naturalWidth > 0) done();
    else { img.addEventListener("load", done, { once: true }); img.addEventListener("error", () => { if (!off) onFail(); }, { once: true }); }
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div data-state={state} className={cn("absolute inset-0",
      state === "current" ? "z-[2] opacity-100 transition-opacity duration-[1500ms] ease-in-out motion-reduce:transition-none"
        : state === "previous" ? "z-[1] opacity-100" : "z-0 opacity-0")}>
      <img
        ref={ref}
        src={asset(`${p.file}-${large}.webp`)}
        srcSet={photoSrcSet(p.file, large)}
        sizes="100vw"
        alt="" width={p.width} height={p.height}
        loading="eager" decoding="async"
        {...(first ? { fetchpriority: "high" } : {})}
        style={{ "--fp": scene.focus, "--fpm": scene.mobileFocus ?? scene.focus } as CSSProperties}
        className="hero-kenburns absolute inset-0 h-full w-full object-cover object-[var(--fpm)] md:object-[var(--fp)]"
      />
    </div>
  );
}
