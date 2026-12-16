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
export function Typewriter({ phrases, className, labels }: { phrases: string[]; className?: string; labels: { pause: string } }) {
  const reduce = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);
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
