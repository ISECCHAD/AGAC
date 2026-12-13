import type { L } from "@/i18n/locale";

/* ---------------------------------------------------------------------------
   Climate indicator catalogue — Chad (reference territory).
   These are METADATA records describing indicators AGAC intends to publish and
   the public sources identified for them. NO VALUES are included: no dataset
   is connected yet (`connection: "not_connected"`). Values will only appear
   once an ingestion pipeline is implemented and validated.
   Source descriptions should be re-checked by the data team before go-live.
   ------------------------------------------------------------------------- */

export type IndicatorClass = "observation" | "reanalysis" | "projection" | "forecast";
export type Theme = "climate" | "water" | "vegetation";

export type Indicator = {
  id: string;
  theme: Theme;
  name: L;
  definition: L;
  unit: string;
  classification: IndicatorClass;
  coverage: L;
  period: L;
  resolution: L;
  source: { name: string; publisher: string; url: string };
  methodology: L;
  limitations: L;
  connection: "not_connected" | "connected";
  lastUpdate: string | null;
};

export const CLASS_LABEL: Record<IndicatorClass, L> = {
  observation: { fr: "Observation", en: "Observation" },
  reanalysis: { fr: "Réanalyse (observation modélisée)", en: "Reanalysis (modelled observation)" },
  projection: { fr: "Projection", en: "Projection" },
  forecast: { fr: "Prévision", en: "Forecast" },
};
export const THEME_LABEL: Record<Theme, L> = {
  climate: { fr: "Climat", en: "Climate" },
  water: { fr: "Eau", en: "Water" },
  vegetation: { fr: "Végétation", en: "Vegetation" },
};

const chad: L = { fr: "Tchad, niveau national et 23 provinces (prévu)", en: "Chad, national level and 23 provinces (planned)" };

export const INDICATORS: Indicator[] = [
  {
    id: "precip-annual", theme: "water",
    name: { fr: "Précipitations annuelles cumulées", en: "Annual cumulative precipitation" },
    definition: { fr: "Somme des précipitations reçues sur une année civile, agrégée par unité territoriale.", en: "Total precipitation received over a calendar year, aggregated by territorial unit." },
    unit: "mm/an · mm/yr", classification: "observation", coverage: chad,
    period: { fr: "Depuis 1981", en: "From 1981" }, resolution: { fr: "Grille ~5 km, agrégée", en: "~5 km grid, aggregated" },
    source: { name: "CHIRPS v2.0", publisher: "Climate Hazards Center, UC Santa Barbara", url: "https://www.chc.ucsb.edu/data/chirps" },
    methodology: { fr: "Estimations satellitaires infrarouges combinées aux relevés de stations, agrégées par moyenne spatiale sur les limites administratives.", en: "Infrared satellite estimates blended with station records, aggregated by spatial mean over administrative boundaries." },
    limitations: { fr: "Densité de stations faible dans le nord du Tchad ; incertitude accrue dans les zones sahariennes.", en: "Sparse station density in northern Chad; higher uncertainty in Saharan zones." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "t2m-mean", theme: "climate",
    name: { fr: "Température moyenne de l'air à 2 m", en: "Mean 2 m air temperature" },
    definition: { fr: "Température moyenne de l'air à deux mètres du sol, par mois et par année.", en: "Mean air temperature two metres above ground, monthly and annual." },
    unit: "°C", classification: "reanalysis", coverage: chad,
    period: { fr: "Depuis 1940", en: "From 1940" }, resolution: { fr: "Grille ~31 km", en: "~31 km grid" },
    source: { name: "ERA5", publisher: "Copernicus Climate Change Service (C3S) / ECMWF", url: "https://cds.climate.copernicus.eu" },
    methodology: { fr: "Réanalyse : assimilation d'observations dans un modèle météorologique. Anomalies calculées par rapport à la moyenne de 1991 à 2020.", en: "Reanalysis: observations assimilated into a weather model. Anomalies computed against the 1991 to 2020 average." },
    limitations: { fr: "Valeur modélisée, pas une mesure directe ; résolution grossière pour l'analyse locale.", en: "A modelled value, not a direct measurement; coarse for local analysis." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "ndvi", theme: "vegetation",
    name: { fr: "Indice de végétation (NDVI)", en: "Vegetation index (NDVI)" },
    definition: { fr: "Indice normalisé de différence de végétation, indicateur de la vigueur du couvert végétal.", en: "Normalised Difference Vegetation Index, a proxy for vegetation vigour." },
    unit: "−1 … 1", classification: "observation", coverage: chad,
    period: { fr: "Depuis 2000", en: "From 2000" }, resolution: { fr: "250 m, composites 16 jours", en: "250 m, 16-day composites" },
    source: { name: "MODIS MOD13Q1", publisher: "NASA LP DAAC", url: "https://lpdaac.usgs.gov/products/mod13q1v061/" },
    methodology: { fr: "Composites 16 jours filtrés par qualité, anomalies par rapport à la moyenne pluriannuelle du même composite.", en: "Quality-filtered 16-day composites; anomalies against the multi-year mean of the same composite." },
    limitations: { fr: "Saturation en couvert dense ; sensible aux sols nus clairs au Sahel.", en: "Saturates in dense cover; sensitive to bright bare soils in the Sahel." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "surface-water-lake-chad", theme: "water",
    name: { fr: "Surface d'eau libre du bassin du lac Tchad", en: "Open surface water in the Lake Chad basin" },
    definition: { fr: "Superficie occupée par l'eau libre, détectée par satellite.", en: "Area covered by open water, detected by satellite." },
    unit: "km²", classification: "observation",
    coverage: { fr: "Bassin du lac Tchad (partie tchadienne en priorité)", en: "Lake Chad basin (Chadian part first)" },
    period: { fr: "Depuis 1984", en: "From 1984" }, resolution: { fr: "30 m, mensuel", en: "30 m, monthly" },
    source: { name: "Global Surface Water", publisher: "European Commission JRC", url: "https://global-surface-water.appspot.com" },
    methodology: { fr: "Classification de l'archive Landsat ; somme mensuelle des pixels d'eau dans le périmètre du bassin.", en: "Classification of the Landsat archive; monthly sum of water pixels within the basin perimeter." },
    limitations: { fr: "Végétation aquatique dense masquant l'eau ; lacunes dues à la couverture nuageuse.", en: "Dense aquatic vegetation hides water; gaps due to cloud cover." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "t2m-proj", theme: "climate",
    name: { fr: "Projection de température (CMIP6)", en: "Temperature projection (CMIP6)" },
    definition: { fr: "Évolution projetée de la température moyenne selon des scénarios d'émissions (SSP).", en: "Projected change in mean temperature under emission scenarios (SSPs)." },
    unit: "°C, écart à la moyenne 1995 à 2014 · °C, change from the 1995 to 2014 mean", classification: "projection", coverage: chad,
    period: { fr: "2021 à 2100", en: "2021 to 2100" }, resolution: { fr: "Grille ~25 km (réduction d'échelle)", en: "~25 km grid (downscaled)" },
    source: { name: "NEX-GDDP-CMIP6", publisher: "NASA", url: "https://www.nccs.nasa.gov/services/data-collections/land-based-products/nex-gddp-cmip6" },
    methodology: { fr: "Ensemble multi-modèles réduit en échelle ; médiane et intervalle inter-modèles présentés.", en: "Downscaled multi-model ensemble; median and inter-model range shown." },
    limitations: { fr: "Une projection n'est pas une prévision : elle dépend du scénario. L'incertitude inter-modèles doit toujours être affichée.", en: "A projection is not a forecast: it is scenario-dependent. Inter-model spread must always be shown." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "seasonal-forecast", theme: "water",
    name: { fr: "Prévision saisonnière des pluies (Sahel)", en: "Seasonal rainfall outlook (Sahel)" },
    definition: { fr: "Probabilité de pluviométrie inférieure, proche ou supérieure à la normale pour la saison.", en: "Probability of below-, near- or above-normal rainfall for the season." },
    unit: "% (terciles)", classification: "forecast",
    coverage: { fr: "Afrique de l'Ouest et Sahel, dont le Tchad", en: "West Africa and the Sahel, including Chad" },
    period: { fr: "Saison en cours", en: "Current season" }, resolution: { fr: "Zones régionales", en: "Regional zones" },
    source: { name: "PRESASS", publisher: "AGRHYMET / ACMAD", url: "https://agrhymet.cilss.int" },
    methodology: { fr: "Forum régional de prévision saisonnière, consensus d'experts et de modèles.", en: "Regional seasonal outlook forum, expert and model consensus." },
    limitations: { fr: "Information probabiliste à l'échelle régionale, inadaptée aux décisions locales sans interprétation.", en: "Probabilistic, regional-scale information; unsuited to local decisions without interpretation." },
    connection: "not_connected", lastUpdate: null,
  },
];

export const COVERAGE_STAGES: { name: L; status: "active" | "next" | "later" }[] = [
  { name: { fr: "Tchad", en: "Chad" }, status: "active" },
  { name: { fr: "Sahel", en: "The Sahel" }, status: "next" },
  { name: { fr: "Afrique francophone", en: "Francophone Africa" }, status: "later" },
  { name: { fr: "Continent africain", en: "African continent" }, status: "later" },
];
