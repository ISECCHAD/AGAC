import { createContext, useContext, useEffect, type ReactNode } from "react";
import { DEFAULT_LOCALE, type L, type Locale } from "./locale";
import { pathFor, type RouteKey } from "./routes";

const Ctx = createContext<Locale>(DEFAULT_LOCALE);
/** Provides the active language and keeps <html lang> in step with it, on every page, whatever it renders. */
export function LocaleProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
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
