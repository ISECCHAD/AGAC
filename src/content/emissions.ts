import type { L } from "@/i18n/locale";

/** Display metadata for the connected emissions indicators. Definitions are faithful
 *  translations of the Our World in Data codebook; the source names come from the data file. */
export type EmissionIndicator = "co2_per_capita" | "ghg_per_capita" | "total_ghg" | "share_of_temperature_change_from_ghg";
export const EMISSION_INDICATORS: Record<EmissionIndicator, { name: L; unit: L; definition: L; caveat: L; compare: boolean }> = {
  co2_per_capita: {
    name: { fr: "Émissions de CO₂ par habitant (énergies fossiles et industrie)", en: "CO₂ emissions per person (fossil fuels and industry)" },
    unit: { fr: "tonnes par personne", en: "tonnes per person" },
    definition: { fr: "Dioxyde de carbone issu de la combustion d'énergies fossiles et des procédés industriels (transport, production d'électricité, chauffage), hors changement d'affectation des terres.", en: "Carbon dioxide from burning fossil fuels and industrial processes (transport, electricity generation, heating), excluding land-use change." },
    caveat: { fr: "Émissions territoriales : produites sur le territoire, hors biens importés. L'aviation et le transport maritime internationaux ne sont comptés que dans le total mondial.", en: "Territorial emissions: produced within the country, excluding imported goods. International aviation and shipping are only counted in the global total." },
    compare: true,
  },
  ghg_per_capita: {
    name: { fr: "Gaz à effet de serre par habitant, y compris l'usage des terres", en: "Greenhouse gases per person, including land use" },
    unit: { fr: "tonnes d'équivalent CO₂ par personne", en: "tonnes of CO₂-equivalent per person" },
    definition: { fr: "Émissions de CO₂, de méthane et de protoxyde d'azote, en équivalent CO₂ sur 100 ans, y compris l'usage des terres et la foresterie.", en: "Emissions of CO₂, methane and nitrous oxide, in CO₂-equivalents over 100 years, including land use and forestry." },
    caveat: { fr: "L'inclusion de l'usage des terres (élevage, déforestation, feux) explique l'écart important avec l'indicateur « CO₂ fossile » pour plusieurs pays sahéliens. Les estimations liées aux terres comportent une incertitude plus élevée.", en: "Including land use (livestock, deforestation, fires) explains the large gap with the fossil-CO₂ indicator for several Sahelian countries. Land-related estimates carry higher uncertainty." },
    compare: true,
  },
  total_ghg: {
    name: { fr: "Émissions totales de gaz à effet de serre, y compris l'usage des terres", en: "Total greenhouse-gas emissions, including land use" },
    unit: { fr: "millions de tonnes d'équivalent CO₂", en: "million tonnes of CO₂-equivalent" },
    definition: { fr: "Total annuel des émissions de CO₂, de méthane et de protoxyde d'azote d'un pays, en équivalent CO₂ sur 100 ans, y compris l'usage des terres.", en: "A country's annual total emissions of CO₂, methane and nitrous oxide, in CO₂-equivalents over 100 years, including land use." },
    caveat: { fr: "Les totaux régionaux et mondiaux sont d'un autre ordre de grandeur : ils sont indiqués dans les tuiles et non tracés sur le même axe.", en: "Regional and world totals are of a different order of magnitude: they are given in the tiles rather than plotted on the same axis." },
    compare: false,
  },
  share_of_temperature_change_from_ghg: {
    name: { fr: "Part de la contribution au réchauffement mondial", en: "Share of contribution to global warming" },
    unit: { fr: "% du réchauffement mondial", en: "% of global warming" },
    definition: { fr: "Part de la hausse de la température moyenne mondiale attribuable aux émissions cumulées du pays (CO₂, méthane, protoxyde d'azote) depuis 1851.", en: "Share of the rise in global mean surface temperature attributable to the country's cumulative emissions (CO₂, methane, nitrous oxide) since 1851." },
    caveat: { fr: "Calculé à partir des émissions cumulées avec l'approche GWP* ; mesure une responsabilité historique, pas les émissions actuelles.", en: "Computed from cumulative emissions using the GWP* approach; measures historical responsibility, not current emissions." },
    compare: false,
  },
};

export const ISO3_TO_ISO2: Record<string, string> = { DZA: "DZ", AGO: "AO", BEN: "BJ", BWA: "BW", BFA: "BF", BDI: "BI", CMR: "CM", CPV: "CV", CAF: "CF", TCD: "TD", COM: "KM", COG: "CG", COD: "CD", CIV: "CI", DJI: "DJ", EGY: "EG", GNQ: "GQ", ERI: "ER", SWZ: "SZ", ETH: "ET", GAB: "GA", GMB: "GM", GHA: "GH", GIN: "GN", GNB: "GW", KEN: "KE", LSO: "LS", LBR: "LR", LBY: "LY", MDG: "MG", MWI: "MW", MLI: "ML", MRT: "MR", MUS: "MU", MAR: "MA", MOZ: "MZ", NAM: "NA", NER: "NE", NGA: "NG", RWA: "RW", STP: "ST", SEN: "SN", SYC: "SC", SLE: "SL", SOM: "SO", ZAF: "ZA", SSD: "SS", SDN: "SD", TZA: "TZ", TGO: "TG", TUN: "TN", UGA: "UG", ESH: "EH", ZMB: "ZM", ZWE: "ZW" };

export function countryName(iso3: string, lang: "fr" | "en", fallback: string) {
  if (iso3 === "AFRICA") return lang === "fr" ? "Afrique" : "Africa";
  if (iso3 === "WORLD") return lang === "fr" ? "Monde" : "World";
  const iso2 = ISO3_TO_ISO2[iso3];
  try { return (iso2 && new Intl.DisplayNames([lang], { type: "region" }).of(iso2)) || fallback; } catch { return fallback; }
}
