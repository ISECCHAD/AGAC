import type { L } from "@/i18n/locale";

/**
 * Names of Chad's 23 provinces, keyed by ISO 3166-2 code (as given by geoBoundaries).
 * French is the official form; English keeps the French names. Arabic follows the usual official forms.
 */
const P = (fr: string, ar: string): L => ({ fr, en: fr, ar });
export const PROVINCE_NAMES: Record<string, L> = {
  "TD-BG": P("Bahr el Gazel", "بحر الغزال"),
  "TD-BA": P("Batha", "البطحاء"),
  "TD-BO": P("Borkou", "بوركو"),
  "TD-CB": P("Chari-Baguirmi", "شاري باقرمي"),
  "TD-EE": P("Ennedi-Est", "إنيدي الشرقية"),
  "TD-EO": P("Ennedi-Ouest", "إنيدي الغربية"),
  "TD-GR": P("Guéra", "قيرا"),
  "TD-HL": P("Hadjer-Lamis", "حجر لميس"),
  "TD-KA": P("Kanem", "كانم"),
  "TD-LC": P("Lac", "البحيرة"),
  "TD-LO": P("Logone Occidental", "لوقون الغربي"),
  "TD-LR": P("Logone Oriental", "لوقون الشرقي"),
  "TD-MA": P("Mandoul", "ماندول"),
  "TD-ME": P("Mayo-Kebbi Est", "مايو كيبي الشرقي"),
  "TD-MO": P("Mayo-Kebbi Ouest", "مايو كيبي الغربي"),
  "TD-MC": P("Moyen-Chari", "شاري الأوسط"),
  "TD-ND": P("N'Djamena", "انجمينا"),
  "TD-OD": P("Ouaddaï", "وداي"),
  "TD-SA": P("Salamat", "سلامات"),
  "TD-SI": P("Sila", "سيلا"),
  "TD-TA": P("Tandjilé", "تانجيلي"),
  "TD-TI": P("Tibesti", "تيبستي"),
  "TD-WF": P("Wadi Fira", "وادي فيرا"),
};
