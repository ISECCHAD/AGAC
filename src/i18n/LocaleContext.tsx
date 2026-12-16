import { createContext, useContext, useEffect, type ReactNode } from "react";
import { DEFAULT_LOCALE, dirOf, type L, type Locale } from "./locale";
import { pathFor, type RouteKey } from "./routes";

const Ctx = createContext<Locale>(DEFAULT_LOCALE);
/** Provides the active language and keeps <html lang> and <html dir> (right to left for Arabic) in step with it, on every page. */
export function LocaleProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = dirOf(lang); }, [lang]);
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useLocale() {
  const lang = useContext(Ctx);
  return {
    lang,
    /** pick the active-language string */
    t: (s: L) => s[lang],
    to: (key: RouteKey, sub?: string) => pathFor(key, lang, sub),
  };
}
