import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { NAV, UI } from "@/content/ui";
import { INITIATIVE_OF, ISEC } from "@/content/institution";
import { cn } from "@/lib/cn";
import { btn } from "@/components/ui";
import { LangSwitch } from "./LangSwitch";
import { SearchDialog } from "./SearchDialog";
import { Logo } from "./Logo";
import { useAuth } from "@/lib/auth";
import { useScrolled } from "@/components/motion";

const PLATFORM_KEYS = ["intelligence", "formation", "datalab", "connect", "innovation"] as const;
const INSTITUTION_KEYS = ["about", "partners", "news", "contact"] as const;

export function Header() {
  const { t, to, lang } = useLocale();
  const auth = useAuth();
  const signedIn = !!auth.session;
  const fr = lang === "fr";
  const ar = lang === "ar";
  const account = ar ? "مساحتي" : fr ? "Mon espace" : "My workspace";
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape" && open) { setOpen(false); triggerRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open) drawerRef.current?.querySelector<HTMLElement>("a,button")?.focus();
  }, [open]);

  // Home: the header sits transparently over the dark hero, then turns solid once the page scrolls.
  const scrolled = useScrolled(24);
  const overHero = pathname === `/${lang}` && !scrolled && !open;
  const label = (k: string) => t(NAV.find((n) => n.key === k)!.label);
  const navCls = ({ isActive }: { isActive: boolean }) =>
    cn("relative whitespace-nowrap rounded px-2 py-2 text-small font-medium transition-colors after:absolute after:inset-x-2.5 after:-bottom-[13px] after:h-0.5 after:origin-left rtl:after:origin-right after:transition-transform after:duration-300",
      overHero
        ? cn("hover:text-lime after:bg-lime", isActive ? "text-lime after:scale-x-100" : "text-ink-inverse-muted after:scale-x-0 hover:after:scale-x-100")
        : cn("hover:text-canopy after:bg-canopy", isActive ? "text-canopy after:scale-x-100" : "text-ink-secondary after:scale-x-0 hover:after:scale-x-100"));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-canopy focus:px-4 focus:py-2 focus:text-ivory">{t(UI.skip)}</a>

      {/* Utility bar — institution + account (desktop) */}
      <section aria-label={t(UI.institution)} className="hidden border-b hairline bg-canopy text-ink-inverse on-dark lg:block">
        <div className="container flex h-9 items-center justify-between text-caption">
          <p className="text-ink-inverse-muted">{t(UI.institution)} · <a href={ISEC.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center hover:text-lime">{t(INITIATIVE_OF)}<span className="sr-only">{ar ? " (تُفتح في علامة تبويب جديدة)" : fr ? " (nouvel onglet)" : " (opens in a new tab)"}</span></a></p>
          <nav aria-label={t(UI.footerInstitution)} className="flex items-center gap-5">
            {INSTITUTION_KEYS.map((k) => (
              <NavLink key={k} to={to(k)} className={({ isActive }) => cn("inline-flex min-h-6 items-center hover:text-lime", isActive ? "text-lime" : "text-ink-inverse-muted")}>{label(k)}</NavLink>
            ))}
            <span aria-hidden className="h-4 w-px bg-ivory/20" />
            {signedIn ? (
              <>
                <NavLink to={to("workspace")} className="inline-flex min-h-6 items-center text-ink-inverse-muted hover:text-lime">{account}</NavLink>
                <button type="button" onClick={() => auth.signOut()} className="inline-flex min-h-6 items-center text-ink-inverse-muted hover:text-lime">{ar ? "تسجيل الخروج" : fr ? "Se déconnecter" : "Sign out"}</button>
              </>
            ) : (
              <>
                <NavLink to={to("signin")} className="inline-flex min-h-6 items-center text-ink-inverse-muted hover:text-lime">{t(UI.signIn)}</NavLink>
                <NavLink to={to("signup")} className="inline-flex min-h-6 items-center text-ink-inverse-muted hover:text-lime">{t(UI.signUp)}</NavLink>
              </>
            )}
            <span aria-hidden className="h-4 w-px bg-ivory/20" />
            <LangSwitch dark />
          </nav>
        </div>
      </section>

      <header className={cn("sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300",
        overHero ? "on-dark border-transparent bg-transparent text-ink-inverse"
          : cn("hairline bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80", scrolled && "shadow-sm"))}>
        <div className="container flex h-16 items-center gap-6">
          <Link to={to("home")} className="shrink-0" aria-label={lang === "ar" ? "AGAC Intelligence، الصفحة الرئيسية" : lang === "fr" ? "AGAC Intelligence, accueil" : "AGAC Intelligence, home"}><Logo inverse={overHero} /></Link>

          <nav aria-label={t(UI.primaryNav)} className="hidden flex-1 items-center gap-0.5 xl:flex">
            {PLATFORM_KEYS.map((k) => <NavLink key={k} to={to(k)} className={navCls}>{label(k)}</NavLink>)}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <button type="button" onClick={() => setSearchOpen(true)} className={btn("ghost", "md", cn("px-2.5", overHero && "!text-ivory hover:!bg-ivory/10"))} aria-keyshortcuts="Control+K Meta+K">
              <Search aria-hidden className="size-4" />
              <span className="sr-only">{t(UI.search)}</span>
            </button>
            <Link to={signedIn ? to("workspace") : to("signin")} className={btn("ghost", "md", cn("hidden md:inline-flex lg:hidden", overHero && "!text-ivory hover:!bg-ivory/10"))}>{signedIn ? account : t(UI.signIn)}</Link>
            <Link to={to("explore")} className={btn(overHero ? "inverse" : "primary", "md", "hidden sm:inline-flex")}>{t(UI.explore)}</Link>
            <button ref={triggerRef} type="button" className={btn(overHero ? "inverse-outline" : "secondary", "md", "px-2.5 xl:hidden")} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(true)}>
              <Menu aria-hidden className="size-5" /><span className="sr-only">{t(UI.menu)}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / tablet drawer */}
      <div className={cn("fixed inset-0 z-[60] xl:hidden", open ? "visible" : "invisible")} aria-hidden={!open}>
        <div className={cn("absolute inset-0 bg-graphite/40 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div id="mobile-nav" ref={drawerRef} role="dialog" aria-modal="true" aria-label={t(UI.menu)}
          className={cn("absolute inset-y-0 end-0 flex w-[min(22rem,100%)] flex-col overflow-y-auto bg-surface shadow-lg transition-transform duration-200 ease-out", open ? "translate-x-0" : "translate-x-full rtl:-translate-x-full")}>
          <div className="flex h-16 items-center justify-between border-b hairline px-5">
            <LangSwitch />
            <button type="button" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} className={btn("ghost", "md", "px-2.5")}>
              <X aria-hidden className="size-5" /><span className="sr-only">{t(UI.close)}</span>
            </button>
          </div>
          <nav aria-label={t(UI.primaryNav)} className="flex-1 px-3 py-4">
            <ul className="space-y-0.5">
              {NAV.map((n) => (
                <li key={n.key}>
                  <NavLink end={n.key === "home"} to={to(n.key)} className={({ isActive }) => cn("block rounded-md px-3 py-2.5 text-body font-medium", isActive ? "bg-canopy/[0.07] text-canopy" : "text-ink hover:bg-sand/60")}>
                    {t(n.label)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="space-y-2 border-t hairline p-5">
            <Link to={to("explore")} className={btn("primary", "lg", "w-full")}>{t(UI.explore)}</Link>
            {signedIn ? (
              <div className="grid grid-cols-2 gap-2">
                <Link to={to("workspace")} className={btn("secondary", "md")}>{account}</Link>
                <button type="button" onClick={() => auth.signOut()} className={btn("secondary", "md")}>{ar ? "تسجيل الخروج" : fr ? "Se déconnecter" : "Sign out"}</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to={to("signin")} className={btn("secondary", "md")}>{t(UI.signIn)}</Link>
                <Link to={to("signup")} className={btn("secondary", "md")}>{t(UI.signUp)}</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
