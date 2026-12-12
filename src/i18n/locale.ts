export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
/** A bilingual string. Both keys are required, so TypeScript rejects incomplete translations. */
export type L = { fr: string; en: string };
export const isLocale = (x: string | undefined): x is Locale => !!x && (LOCALES as readonly string[]).includes(x);

export const fmtNumber = (n: number, lang: Locale) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB").format(n);
export const fmtDate = (iso: string, lang: Locale) =>
  new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
