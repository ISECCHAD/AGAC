import { Link, useLocation } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { LOCALES, LOCALE_NAME, type Locale } from "@/i18n/locale";

/** Short label shown in the switch; the full name is the accessible name. */
const SHORT: Record<Locale, string> = { fr: "FR", en: "EN", ar: "ع" };
import { switchPath } from "@/i18n/routes";
import { UI } from "@/content/ui";
import { cn } from "@/lib/cn";

/** FR / EN / AR selector: swaps to the equivalent page in the chosen language. */
export function LangSwitch({ dark }: { dark?: boolean }) {
  const { lang, t } = useLocale();
  const { pathname, search, hash } = useLocation();
  return (
    <div role="group" aria-label={t(UI.language)} className="flex items-center gap-0.5 text-caption font-semibold">
      {LOCALES.map((l) => {
        const active = l === lang;
        return (
          <Link key={l} to={switchPath(pathname, l) + search + hash} hrefLang={l} lang={l} aria-current={active ? "true" : undefined}
            aria-label={LOCALE_NAME[l]}
            onClick={() => { try { localStorage.setItem("agac.lang", l); } catch { /* ignore */ } }}
            className={cn("inline-flex min-h-6 min-w-7 items-center justify-center rounded px-1.5", l === "ar" ? "font-arabic text-small leading-none" : "uppercase tracking-wider",
              dark ? (active ? "bg-lime text-canopy" : "text-ink-inverse-muted hover:text-lime")
                   : (active ? "bg-canopy text-ivory" : "text-ink-secondary hover:text-canopy"))}>
            {SHORT[l]}
          </Link>
        );
      })}
    </div>
  );
}
