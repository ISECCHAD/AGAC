import type { Locale } from "./locale";

/** Order in which a database text is looked for. Arabic falls back to French (the platform's main language), then English. */
export const FALLBACK: Record<Locale, Locale[]> = { fr: ["fr", "en", "ar"], en: ["en", "fr", "ar"], ar: ["ar", "fr", "en"] };

/**
 * Picks `<base>_fr | _en | _ar` from a database row in the reader's language, falling back when empty.
 * Returns the language actually shown, so the element can carry the right `lang` (and direction).
 */
export function field(row: object, base: string, lang: Locale): { text: string; lang: Locale } {
  const r = row as Record<string, unknown>;
  for (const l of FALLBACK[lang]) {
    const v = r[`${base}_${l}`];
    if (typeof v === "string" && v.trim()) return { text: v, lang: l };
  }
  return { text: "", lang };
}
