export const LOCALES = ["fr", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
/** A string in the three site languages. Every key is required, so TypeScript rejects incomplete translations. */
export type L = { fr: string; en: string; ar: string };
export const isLocale = (x: string | undefined): x is Locale => !!x && (LOCALES as readonly string[]).includes(x);
/** Arabic is written right to left. */
export const dirOf = (lang: Locale): "rtl" | "ltr" => (lang === "ar" ? "rtl" : "ltr");
/** Locale for dates and numbers. Arabic keeps Latin digits, as used in Chad's official documents and in the data sources. */
export const intlLocale = (lang: Locale) => (lang === "fr" ? "fr-FR" : lang === "ar" ? "ar-u-nu-latn" : "en-GB");
/** Name of each language in that language, for the language switch. */
export const LOCALE_NAME: Record<Locale, string> = { fr: "Français", en: "English", ar: "العربية" };

export const fmtNumber = (n: number, lang: Locale) => new Intl.NumberFormat(intlLocale(lang)).format(n);
export const fmtDate = (iso: string, lang: Locale) =>
  new Intl.DateTimeFormat(intlLocale(lang), { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
