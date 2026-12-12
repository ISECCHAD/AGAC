import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, type L, type Locale } from "./locale";
import { pathFor, type RouteKey } from "./routes";

const Ctx = createContext<Locale>(DEFAULT_LOCALE);
export const LocaleProvider = ({ lang, children }: { lang: Locale; children: ReactNode }) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;

export function useLocale() {
  const lang = useContext(Ctx);
  return {
    lang,
    /** pick the active-language string */
    t: (s: L) => s[lang],
    to: (key: RouteKey, sub?: string) => pathFor(key, lang, sub),
  };
}
