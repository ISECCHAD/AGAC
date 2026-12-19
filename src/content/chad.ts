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

/**
 * RESOLVE Ecoregions 2017 present in Chad, keyed by ECO_ID. The English name is the official one
 * (shown alongside); French and Arabic are descriptive translations made for this site.
 * `n` is the number printed on the map; `color` follows the biome (sand: deserts, green: savannas,
 * blue: flooded savanna) with a lighter or darker step so that neighbouring ecoregions stay apart
 * (checked with the data-viz palette validator: CVD ΔE ≥ 8.4, normal vision ΔE ≥ 15 for every pair
 * that touches; 823 and 844 share a colour but never touch).
 */
export type EcoBiome = "desert" | "savanna" | "flooded";
export const ECOREGIONS: Record<number, { n: number; name: L; biome: EcoBiome; color: string }> = {
  822: { n: 1, biome: "desert", color: "#f2dca6", name: { fr: "Désert du Sahara oriental", en: "East Sahara Desert", ar: "الصحراء الكبرى الشرقية" } },
  842: { n: 2, biome: "desert", color: "#d9a441", name: { fr: "Désert du Sahara méridional", en: "South Sahara desert", ar: "الصحراء الكبرى الجنوبية" } },
  844: { n: 3, biome: "desert", color: "#8f6330", name: { fr: "Bois xériques de montagne du Tibesti et du Djebel Uweinat", en: "Tibesti-Jebel Uweinat montane xeric woodlands", ar: "الغابات الجبلية الجافة في تيبستي وجبل العوينات" } },
  823: { n: 4, biome: "desert", color: "#8f6330", name: { fr: "Bois xériques de montagne du Sahara oriental", en: "East Saharan montane xeric woodlands", ar: "الغابات الجبلية الجافة في شرق الصحراء الكبرى" } },
  53: { n: 5, biome: "savanna", color: "#4f9a5a", name: { fr: "Savane sahélienne à acacias", en: "Sahelian Acacia savanna", ar: "سافانا السنط الساحلية" } },
  43: { n: 6, biome: "savanna", color: "#1f5e36", name: { fr: "Savane soudanienne orientale", en: "East Sudanian savanna", ar: "السافانا السودانية الشرقية" } },
  72: { n: 7, biome: "flooded", color: "#3d8fd6", name: { fr: "Savane inondée du lac Tchad", en: "Lake Chad flooded savanna", ar: "السافانا المغمورة لبحيرة تشاد" } },
};
export const BIOMES: Record<EcoBiome, L> = {
  desert: { fr: "Déserts et formations arbustives xériques", en: "Deserts & Xeric Shrublands", ar: "الصحارى والأراضي الشجيرية الجافة" },
  savanna: { fr: "Prairies, savanes et formations arbustives tropicales et subtropicales", en: "Tropical & Subtropical Grasslands, Savannas & Shrublands", ar: "الأراضي العشبية والسافانا والشجيرات المدارية وشبه المدارية" },
  flooded: { fr: "Prairies et savanes inondées", en: "Flooded Grasslands & Savannas", ar: "الأراضي العشبية والسافانا المغمورة" },
};
