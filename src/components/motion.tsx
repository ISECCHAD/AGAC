/**
 * AGAC motion system. Rules (see /design-system → Mouvement):
 * - Motion explains: it reveals order and hierarchy, never hides content or blocks a click.
 * - CSS + IntersectionObserver only; no animation library (low-bandwidth budget).
 * - Everything is off under prefers-reduced-motion: content is shown in its final state.
 *   The hidden "before" states live inside @media (prefers-reduced-motion: no-preference)
 *   in index.css, so a reader who asked for less motion never sees them.
 * - Anything that moves on its own for more than 5 s has a pause control (WCAG 2.2.2).
 */
import { Children, cloneElement, createElement, isValidElement, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ElementType, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";

// Browser-only values go through useSyncExternalStore with a fixed server value: a page
// pre-rendered at build time (scripts/prerender.mjs --body) hydrates without a mismatch,
// then React updates to the visitor's real value.
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
}

/** True once the element has entered the viewport (never goes back to false). */
export function useInView<T extends Element>(rootMargin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); }
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [inView, rootMargin]);
  return [ref, inView] as const;
}

type RevealProps = { as?: ElementType; className?: string; delay?: number; variant?: "up" | "fade" | "mask"; children: ReactNode; id?: string } & Record<string, unknown>;

/** Fades content up (or unmasks it) the first time it scrolls into view. */
export function Reveal({ as = "div", className, delay = 0, variant = "up", children, ...rest }: RevealProps) {
  const [ref, inView] = useInView<HTMLElement>();
  return createElement(as, {
    ref, ...rest,
    className: cn("reveal", `reveal-${variant}`, inView && "is-in", className),
    style: delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined,
  }, children);
}

/** Reveals each direct child in turn (lists, grids). */
export function Stagger({ as = "ul", className, step = 70, children, ...rest }: { as?: ElementType; className?: string; step?: number; children: ReactNode } & Record<string, unknown>) {
  const [ref, inView] = useInView<HTMLElement>();
  let i = 0;
  return createElement(as, { ref, ...rest, className: cn(inView && "is-in", className) },
    Children.map(children, (c) => {
      if (!isValidElement<{ className?: string; style?: CSSProperties }>(c)) return c;
      const d = i++ * step;
      return cloneElement(c, { className: cn("reveal reveal-up", c.props.className), style: { ...c.props.style, "--reveal-delay": `${d}ms` } as CSSProperties });
    }));
}

/**
 * Kinetic heading: words rise in one after another on first render. The text stays a single
 * heading for assistive technology (spans only wrap words).
 */
export function SplitWords({ text, className, start = 0, step = 55 }: { text: string; className?: string; start?: number; step?: number }) {
  let i = 0;
  return (
    <span className={className}>
      {text.split(/(\n)/).map((line, li) => line === "\n" ? <br key={`br${li}`} /> : (
        line.split(/(\s+)/).map((w, wi) => /^\s+$/.test(w) ? w : (
          <span key={`${li}-${wi}`} className="word-mask"><span className="word" style={{ "--word-delay": `${start + i++ * step}ms` } as CSSProperties}>{w}</span></span>
        ))
      ))}
    </span>
  );
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Counts up to a REAL, documented value when it scrolls into view. The final value is in the
 * DOM from the start (screen readers, no-JS, reduced motion) and reserves the width, so
 * nothing shifts while the digits change.
 */
export function Counter({ value, display, locale, duration = 1400, className }: { value: number; display?: string; locale: string; duration?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const reduce = usePrefersReducedMotion();
  const final = display ?? new Intl.NumberFormat(locale).format(value);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!inView || reduce) return;
    let raf = 0; const t0 = performance.now();
    const suffix = display ? display.replace(/^[\d\s.,]+/, "") : "";
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setShown(p < 1 ? new Intl.NumberFormat(locale).format(Math.round(easeOut(p) * value)) + suffix : null);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, value, duration, locale, display]);
  return (
    <span ref={ref} className={cn("stack tabular", className)}>
      <span className={cn(shown !== null && "invisible")}>{final}</span>
      {shown !== null && <span aria-hidden>{shown}</span>}
    </span>
  );
}

/**
 * Typewriter that cycles through phrases, letter by letter, with a blinking caret.
 * - Screen readers get all phrases once, as plain text (the moving copy is aria-hidden).
 * - A visible pause/play button stops it (WCAG 2.2.2); it also stops when the tab is hidden.
 * - Reduced motion: the first phrase, static, no caret, no button.
 * - The longest phrase reserves the space, so the layout never jumps.
 */
export function Typewriter({ phrases, className, labels, paused: pausedProp, onPausedChange }: { phrases: string[]; className?: string; labels: { pause: string }; /** Controlled pause, shared with other hero animations. */ paused?: boolean; onPausedChange?: (paused: boolean) => void }) {
  const reduce = usePrefersReducedMotion();
  const [pausedState, setPausedState] = useState(false);
  const paused = pausedProp ?? pausedState;
  const setPaused = (f: (p: boolean) => boolean) => { const v = f(paused); setPausedState(v); onPausedChange?.(v); };
  // The first phrase is shown whole on arrival (readable at once, stable LCP); the cycle starts by erasing it.
  const [state, setState] = useState(() => ({ i: 0, n: phrases[0].length, deleting: false }));
  const longest = phrases.reduce((a, b) => (b.length > a.length ? b : a), "");
  useEffect(() => {
    if (reduce || paused) return;
    const phrase = phrases[state.i];
    let delay = state.deleting ? 28 : 55;
    let next = state;
    if (!state.deleting && state.n < phrase.length) next = { ...state, n: state.n + 1 };
    else if (!state.deleting) { next = { ...state, deleting: true }; delay = 2400; }
    else if (state.n > 0) next = { ...state, n: state.n - 1 };
    else { next = { i: (state.i + 1) % phrases.length, n: 0, deleting: false }; delay = 350; }
    // In a background tab, re-arm with the same position instead of advancing.
    const id = window.setTimeout(() => setState(document.hidden ? { ...state } : next), delay);
    return () => window.clearTimeout(id);
  }, [state, paused, reduce, phrases]);

  if (reduce) return <p className={className}>{phrases[0]}</p>;
  const text = phrases[state.i].slice(0, state.n);
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <p className="stack min-w-0 flex-1">
        <span className="sr-only">{phrases.join(" ")}</span>
        <span aria-hidden className="invisible">{longest}</span>
        <span aria-hidden>{text}<span className={cn("caret", paused && "caret-paused")} /></span>
      </p>
      <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}
        className="mt-1 grid size-8 shrink-0 place-items-center rounded-full border border-current/30 opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100">
        {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
        <span className="sr-only">{labels.pause}</span>
      </button>
    </div>
  );
}

/**
 * Hero headline: the messages take turns in one place. Each rises in (opacity and a short lift), holds,
 * then leaves upward before the next one enters, so only one is ever visible. All messages share one
 * grid cell, so the block is as tall as the longest message at every width: no layout shift, even when
 * a message wraps on a phone. The first message is in the server HTML, already visible. Screen readers
 * get the whole statement once (visually hidden text); the animated copy is hidden from them.
 * Under reduced motion the messages are shown together, still.
 */
const HEADLINE_TIMING = { enter: 900, hold: 2800, exit: 650, prepare: 250 };
export function HeroHeadline({ id, lines, className, paused = false }: { id?: string; lines: string[]; className?: string; paused?: boolean }) {
  const reduce = usePrefersReducedMotion();
  const [state, setState] = useState<{ i: number; phase: "in" | "out" | "pre" }>({ i: 0, phase: "in" });
  useEffect(() => {
    if (reduce || paused || lines.length < 2) return;
    const { enter, hold, exit, prepare } = HEADLINE_TIMING;
    const delay = state.phase === "in" ? enter + hold : state.phase === "out" ? exit : prepare;
    const next = state.phase === "in" ? { i: state.i, phase: "out" as const }
      : state.phase === "out" ? { i: (state.i + 1) % lines.length, phase: "pre" as const }
      : { i: state.i, phase: "in" as const };
    // In a background tab, wait on the visible message instead of advancing.
    const id = window.setTimeout(() => setState(document.hidden && state.phase === "in" ? { ...state } : next), delay);
    return () => window.clearTimeout(id);
  }, [state, paused, reduce, lines.length]);

  return (
    <h1 id={id} className={cn("hero-headline", reduce && "is-still", className)}>
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden className="hero-rotator">
        {lines.map((l, j) => (
          <span key={j} className={cn("hero-msg", reduce ? "is-in" : j === state.i ? `is-${state.phase}` : "is-idle")}>{l}</span>
        ))}
      </span>
    </h1>
  );
}

/**
 * Hero sequence: each headline comes with its own subtitle, in step.
 * The headline uses the HeroHeadline motion (rise in, hold, leave upward; one grid cell, no layout shift);
 * the subtitle uses the Typewriter motion (typed letter by letter with a caret, then erased).
 * One clock drives both: headline i rises, subtitle i is typed, held long enough to read, erased,
 * then headline i leaves and pair i + 1 begins. The first pair is in the server HTML, already whole.
 * - Screen readers get every headline (in the h1) and every subtitle once, as plain text.
 * - The pause control, on its own row, stops both (WCAG 2.2.2). Its visible text says what it will do
 *   (pause or resume), and is its accessible name. A hidden tab waits instead of advancing.
 * - Reduced motion: all headlines and all subtitles, still, no caret, no button.
 */
const SEQUENCE_TIMING = { type: 34, erase: 16, read: 3800, typeDelay: 950, beforeExit: 150, exit: 650, prepare: 250 };
export function HeroSequence({ id, lines, subtitles, className, subtitleClassName, subtitleStyle, controlClassName, controlStyle, labels }: { id?: string; lines: string[]; subtitles: string[]; className?: string; subtitleClassName?: string; subtitleStyle?: CSSProperties; controlClassName?: string; controlStyle?: CSSProperties; labels: { pause: string; resume: string } }) {
  const reduce = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
  const [state, setState] = useState<{ i: number; phase: "in" | "out" | "pre"; n: number; erasing: boolean }>(() => ({ i: 0, phase: "in", n: subtitles[0].length, erasing: false }));
  const longest = subtitles.reduce((a, b) => (b.length > a.length ? b : a), "");
  useEffect(() => {
    if (reduce || paused || lines.length < 2) return;
    const T = SEQUENCE_TIMING;
    const sub = subtitles[state.i] ?? "";
    let delay: number; let next = state;
    if (state.phase === "pre") { delay = T.prepare; next = { ...state, phase: "in" }; }
    else if (state.phase === "out") { delay = T.exit; next = { i: (state.i + 1) % lines.length, phase: "pre", n: 0, erasing: false }; }
    else if (!state.erasing && state.n < sub.length) { delay = state.n === 0 ? T.typeDelay : T.type; next = { ...state, n: state.n + 1 }; }
    else if (!state.erasing) { delay = T.read; next = { ...state, erasing: true }; }
    else if (state.n > 0) { delay = T.erase; next = { ...state, n: state.n - 1 }; }
    else { delay = T.beforeExit; next = { ...state, phase: "out" }; }
    // In a background tab, re-arm with the same position instead of advancing.
    const t = window.setTimeout(() => setState(document.hidden ? { ...state } : next), delay);
    return () => window.clearTimeout(t);
  }, [state, paused, reduce, lines.length, subtitles]);

  return (
    <>
      <h1 id={id} className={cn("hero-headline", reduce && "is-still", className)}>
        <span className="sr-only">{lines.join(" ")}</span>
        <span aria-hidden className="hero-rotator">
          {lines.map((l, j) => (
            <span key={j} className={cn("hero-msg", reduce ? "is-in" : j === state.i ? `is-${state.phase}` : "is-idle")}>{l}</span>
          ))}
        </span>
      </h1>
      {reduce ? (
        <div className={cn("space-y-2", subtitleClassName)} style={subtitleStyle}>{subtitles.map((s) => <p key={s}>{s}</p>)}</div>
      ) : (
        <>
          <div className={subtitleClassName} style={subtitleStyle}>
            <p className="stack">
              <span className="sr-only">{subtitles.join(" ")}</span>
              <span aria-hidden className="invisible">{longest}</span>
              <span aria-hidden key={state.i} className="hero-sub-enter">{(subtitles[state.i] ?? "").slice(0, state.n)}<span className={cn("caret", paused && "caret-paused")} /></span>
            </p>
          </div>
          <div className={controlClassName} style={controlStyle}>
            <button type="button" onClick={() => setPaused((p) => !p)} className="hero-control">
              <span aria-hidden className="hero-control-icon">{paused ? <Play className="size-3" /> : <Pause className="size-3" />}</span>
              <span>{paused ? labels.resume : labels.pause}</span>
            </button>
          </div>
        </>
      )}
    </>
  );
}

/** Thin reading-progress bar at the top of the viewport (decorative). */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      if (ref.current) { ref.current.style.transform = `scaleX(${p})`; ref.current.style.opacity = max > 400 && p > 0.005 ? "1" : "0"; }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]"><div ref={ref} className="scroll-progress h-full origin-left rtl:origin-right bg-leaf opacity-0" /></div>;
}

/** Moves an element a little slower than the page (subtle depth). Off under reduced motion. */
export function useParallax<T extends HTMLElement>(factor = 0.08) {
  const ref = useRef<T>(null);
  const reduce = usePrefersReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      el.style.transform = `translate3d(0, ${Math.round(window.scrollY * factor)}px, 0)`;
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); el.style.transform = ""; };
  }, [factor, reduce]);
  return ref;
}

/** True after the page has scrolled past `px` (adaptive header). */
const subscribeScroll = (cb: () => void) => {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
};
export function useScrolled(px = 8) {
  return useSyncExternalStore(subscribeScroll, () => window.scrollY > px, () => false);
}
