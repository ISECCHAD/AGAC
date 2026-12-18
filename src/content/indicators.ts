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
  observation: { fr: "Observation", en: "Observation", ar: "رصد" },
  reanalysis: { fr: "Réanalyse (observation modélisée)", en: "Reanalysis (modelled observation)", ar: "إعادة تحليل (رصد مُنمذَج)" },
  projection: { fr: "Projection", en: "Projection", ar: "إسقاط" },
  forecast: { fr: "Prévision", en: "Forecast", ar: "توقّع" },
};
export const THEME_LABEL: Record<Theme, L> = {
  climate: { fr: "Climat", en: "Climate", ar: "المناخ" },
  water: { fr: "Eau", en: "Water", ar: "المياه" },
  vegetation: { fr: "Végétation", en: "Vegetation", ar: "الغطاء النباتي" },
};

const chad: L = { fr: "Tchad, niveau national et 23 provinces (prévu)", en: "Chad, national level and 23 provinces (planned)", ar: "تشاد، المستوى الوطني والولايات الـ23 (مُخطَّط)" };

export const INDICATORS: Indicator[] = [
  {
    id: "precip-annual", theme: "water",
    name: { fr: "Précipitations annuelles cumulées", en: "Annual cumulative precipitation", ar: "الهطول السنوي التراكمي" },
    definition: { fr: "Somme des précipitations reçues sur une année civile, agrégée par unité territoriale.", en: "Total precipitation received over a calendar year, aggregated by territorial unit.", ar: "مجموع الأمطار المتلقاة خلال سنة تقويمية، مجمَّعًا حسب الوحدة الإقليمية." },
    unit: "mm/an · mm/yr", classification: "observation", coverage: chad,
    period: { fr: "Depuis 1981", en: "From 1981", ar: "منذ 1981" }, resolution: { fr: "Grille ~5 km, agrégée", en: "~5 km grid, aggregated", ar: "شبكة بنحو 5 كم، مجمَّعة" },
    source: { name: "CHIRPS v2.0", publisher: "Climate Hazards Center, UC Santa Barbara", url: "https://www.chc.ucsb.edu/data/chirps" },
    methodology: { fr: "Estimations satellitaires infrarouges combinées aux relevés de stations, agrégées par moyenne spatiale sur les limites administratives.", en: "Infrared satellite estimates blended with station records, aggregated by spatial mean over administrative boundaries.", ar: "تقديرات بالأشعة تحت الحمراء من الأقمار الصناعية مدمجة مع سجلات المحطات، ومجمَّعة بالمتوسط المكاني ضمن الحدود الإدارية." },
    limitations: { fr: "Densité de stations faible dans le nord du Tchad ; incertitude accrue dans les zones sahariennes.", en: "Sparse station density in northern Chad; higher uncertainty in Saharan zones.", ar: "كثافة محطات ضعيفة في شمال تشاد؛ عدم يقين أعلى في المناطق الصحراوية." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "t2m-mean", theme: "climate",
    name: { fr: "Température moyenne de l'air à 2 m", en: "Mean 2 m air temperature", ar: "متوسط حرارة الهواء على ارتفاع مترين" },
    definition: { fr: "Température moyenne de l'air à deux mètres du sol, par mois et par année.", en: "Mean air temperature two metres above ground, monthly and annual.", ar: "متوسط حرارة الهواء على ارتفاع مترين فوق سطح الأرض، شهريًا وسنويًا." },
    unit: "°C", classification: "reanalysis", coverage: chad,
    period: { fr: "Depuis 1940", en: "From 1940", ar: "منذ 1940" }, resolution: { fr: "Grille ~31 km", en: "~31 km grid", ar: "شبكة بنحو 31 كم" },
    source: { name: "ERA5", publisher: "Copernicus Climate Change Service (C3S) / ECMWF", url: "https://cds.climate.copernicus.eu" },
    methodology: { fr: "Réanalyse : assimilation d'observations dans un modèle météorologique. Anomalies calculées par rapport à la moyenne de 1991 à 2020.", en: "Reanalysis: observations assimilated into a weather model. Anomalies computed against the 1991 to 2020 average.", ar: "إعادة تحليل: أرصاد مدمجة في نموذج جوي. تُحسب الشذوذات مقارنة بمتوسط 1991 إلى 2020." },
    limitations: { fr: "Valeur modélisée, pas une mesure directe ; résolution grossière pour l'analyse locale.", en: "A modelled value, not a direct measurement; coarse for local analysis.", ar: "قيمة مُنمذَجة وليست قياسًا مباشرًا؛ دقتها محدودة للتحليل المحلي." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "ndvi", theme: "vegetation",
    name: { fr: "Indice de végétation (NDVI)", en: "Vegetation index (NDVI)", ar: "مؤشر الغطاء النباتي (NDVI)" },
    definition: { fr: "Indice normalisé de différence de végétation, indicateur de la vigueur du couvert végétal.", en: "Normalised Difference Vegetation Index, a proxy for vegetation vigour.", ar: "مؤشر الفرق المعياري للغطاء النباتي، دالٌّ على حيوية النباتات." },
    unit: "−1 … 1", classification: "observation", coverage: chad,
    period: { fr: "Depuis 2000", en: "From 2000", ar: "منذ 2000" }, resolution: { fr: "250 m, composites 16 jours", en: "250 m, 16-day composites", ar: "250 م، مركّبات كل 16 يومًا" },
    source: { name: "MODIS MOD13Q1", publisher: "NASA LP DAAC", url: "https://lpdaac.usgs.gov/products/mod13q1v061/" },
    methodology: { fr: "Composites 16 jours filtrés par qualité, anomalies par rapport à la moyenne pluriannuelle du même composite.", en: "Quality-filtered 16-day composites; anomalies against the multi-year mean of the same composite.", ar: "مركّبات كل 16 يومًا مُرشَّحة حسب الجودة؛ الشذوذات مقارنة بالمتوسط متعدد السنوات للمركّب نفسه." },
    limitations: { fr: "Saturation en couvert dense ; sensible aux sols nus clairs au Sahel.", en: "Saturates in dense cover; sensitive to bright bare soils in the Sahel.", ar: "يتشبّع في الغطاء الكثيف؛ يتأثر بالتربة العارية الساطعة في الساحل." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "surface-water-lake-chad", theme: "water",
    name: { fr: "Surface d'eau libre du bassin du lac Tchad", en: "Open surface water in the Lake Chad basin", ar: "المياه السطحية المكشوفة في حوض بحيرة تشاد" },
    definition: { fr: "Superficie occupée par l'eau libre, détectée par satellite.", en: "Area covered by open water, detected by satellite.", ar: "المساحة المغطاة بالمياه المكشوفة، المرصودة بالأقمار الصناعية." },
    unit: "km²", classification: "observation",
    coverage: { fr: "Bassin du lac Tchad (partie tchadienne en priorité)", en: "Lake Chad basin (Chadian part first)", ar: "حوض بحيرة تشاد (الجزء التشادي أولًا)" },
    period: { fr: "Depuis 1984", en: "From 1984", ar: "منذ 1984" }, resolution: { fr: "30 m, mensuel", en: "30 m, monthly", ar: "30 م، شهريًا" },
    source: { name: "Global Surface Water", publisher: "European Commission JRC", url: "https://global-surface-water.appspot.com" },
    methodology: { fr: "Classification de l'archive Landsat ; somme mensuelle des pixels d'eau dans le périmètre du bassin.", en: "Classification of the Landsat archive; monthly sum of water pixels within the basin perimeter.", ar: "تصنيف أرشيف لاندسات؛ مجموع شهري لبكسلات المياه داخل محيط الحوض." },
    limitations: { fr: "Végétation aquatique dense masquant l'eau ; lacunes dues à la couverture nuageuse.", en: "Dense aquatic vegetation hides water; gaps due to cloud cover.", ar: "الغطاء النباتي المائي الكثيف يخفي المياه؛ ثغرات بسبب الغطاء السحابي." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "t2m-proj", theme: "climate",
    name: { fr: "Projection de température (CMIP6)", en: "Temperature projection (CMIP6)", ar: "إسقاط درجات الحرارة (CMIP6)" },
    definition: { fr: "Évolution projetée de la température moyenne selon des scénarios d'émissions (SSP).", en: "Projected change in mean temperature under emission scenarios (SSPs).", ar: "التغيّر المُسقَط في متوسط الحرارة وفق سيناريوهات الانبعاثات (SSP)." },
    unit: "°C, écart à la moyenne 1995 à 2014 · °C, change from the 1995 to 2014 mean", classification: "projection", coverage: chad,
    period: { fr: "2021 à 2100", en: "2021 to 2100", ar: "من 2021 إلى 2100" }, resolution: { fr: "Grille ~25 km (réduction d'échelle)", en: "~25 km grid (downscaled)", ar: "شبكة بنحو 25 كم (مُصغَّرة)" },
    source: { name: "NEX-GDDP-CMIP6", publisher: "NASA", url: "https://www.nccs.nasa.gov/services/data-collections/land-based-products/nex-gddp-cmip6" },
    methodology: { fr: "Ensemble multi-modèles réduit en échelle ; médiane et intervalle inter-modèles présentés.", en: "Downscaled multi-model ensemble; median and inter-model range shown.", ar: "مجموعة نماذج متعددة مُصغَّرة النطاق؛ يُعرض الوسيط والمدى بين النماذج." },
    limitations: { fr: "Une projection n'est pas une prévision : elle dépend du scénario. L'incertitude inter-modèles doit toujours être affichée.", en: "A projection is not a forecast: it is scenario-dependent. Inter-model spread must always be shown.", ar: "الإسقاط ليس توقّعًا: إنه مرتبط بالسيناريو. يجب دائمًا عرض التباين بين النماذج." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "seasonal-forecast", theme: "water",
    name: { fr: "Prévision saisonnière des pluies (Sahel)", en: "Seasonal rainfall outlook (Sahel)", ar: "التوقّع الموسمي للأمطار (الساحل)" },
    definition: { fr: "Probabilité de pluviométrie inférieure, proche ou supérieure à la normale pour la saison.", en: "Probability of below-, near- or above-normal rainfall for the season.", ar: "احتمال أن تكون أمطار الموسم دون المعدل أو قريبة منه أو فوقه." },
    unit: "% (terciles)", classification: "forecast",
    coverage: { fr: "Afrique de l'Ouest et Sahel, dont le Tchad", en: "West Africa and the Sahel, including Chad", ar: "غرب أفريقيا والساحل، بما فيها تشاد" },
    period: { fr: "Saison en cours", en: "Current season", ar: "الموسم الحالي" }, resolution: { fr: "Zones régionales", en: "Regional zones", ar: "مناطق إقليمية" },
    source: { name: "PRESASS", publisher: "AGRHYMET / ACMAD", url: "https://agrhymet.cilss.int" },
    methodology: { fr: "Forum régional de prévision saisonnière, consensus d'experts et de modèles.", en: "Regional seasonal outlook forum, expert and model consensus.", ar: "منتدى إقليمي للتوقعات الموسمية، توافق الخبراء والنماذج." },
    limitations: { fr: "Information probabiliste à l'échelle régionale, inadaptée aux décisions locales sans interprétation.", en: "Probabilistic, regional-scale information; unsuited to local decisions without interpretation.", ar: "معلومة احتمالية على نطاق إقليمي؛ لا تصلح لقرارات محلية دون تفسير." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "spi-drought", theme: "water",
    name: { fr: "Indice de sécheresse (SPI)", en: "Drought index (SPI)", ar: "مؤشر الجفاف (SPI)" },
    definition: { fr: "Indice de précipitations standardisé : écart des pluies cumulées sur 3, 6 ou 12 mois par rapport à leur distribution de long terme, en écarts-types.", en: "Standardised Precipitation Index: departure of rainfall accumulated over 3, 6 or 12 months from its long-term distribution, in standard deviations.", ar: "مؤشر الهطول المعياري: انحراف الأمطار المتراكمة على 3 أو 6 أو 12 شهرًا عن توزيعها طويل الأمد، مُعبَّرًا عنه بالانحرافات المعيارية." },
    unit: "SPI (sans unité · unitless)", classification: "observation", coverage: chad,
    period: { fr: "Depuis 1981", en: "From 1981", ar: "منذ 1981" }, resolution: { fr: "Grille ~5 km, agrégée", en: "~5 km grid, aggregated", ar: "شبكة بنحو 5 كم، مجمَّعة" },
    source: { name: "CHIRPS v2.0", publisher: "Climate Hazards Center, UC Santa Barbara", url: "https://www.chc.ucsb.edu/data/chirps" },
    methodology: { fr: "SPI calculé selon McKee et al. (1993) à partir des cumuls CHIRPS, période de référence 1991 à 2020. Classes de l'OMM : −1 ou moins, sécheresse modérée ; −1,5 ou moins, sévère ; −2 ou moins, extrême.", en: "SPI computed following McKee et al. (1993) from CHIRPS accumulations, 1991 to 2020 reference period. WMO classes: −1 or below, moderate drought; −1.5 or below, severe; −2 or below, extreme.", ar: "يُحسب SPI وفق McKee وآخرين (1993) من تراكمات CHIRPS، بفترة مرجعية من 1991 إلى 2020. فئات المنظمة العالمية للأرصاد الجوية: −1 أو أقل جفاف معتدل؛ −1.5 أو أقل شديد؛ −2 أو أقل حاد." },
    limitations: { fr: "Mesure seulement le déficit de pluie, ni l'humidité du sol ni la demande en eau. Peu significatif dans le nord saharien, où la pluie est presque nulle.", en: "Measures the rainfall deficit only, not soil moisture or water demand. Of little meaning in the Saharan north, where rainfall is close to zero.", ar: "يقيس عجز الأمطار فقط، لا رطوبة التربة ولا الطلب على المياه. قليل الدلالة في الشمال الصحراوي حيث تكاد الأمطار تنعدم." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "flood-extent", theme: "water",
    name: { fr: "Surfaces inondées observées", en: "Observed flooded area", ar: "المساحات المغمورة المرصودة" },
    definition: { fr: "Superficie inondée cartographiée par satellite lors des inondations recensées, par province et par année.", en: "Flooded area mapped by satellite during recorded flood events, by province and year.", ar: "المساحة المغمورة المرسومة بالأقمار الصناعية خلال الفيضانات المسجَّلة، حسب الولاية والسنة." },
    unit: "km²", classification: "observation", coverage: chad,
    period: { fr: "2000 à 2018", en: "2000 to 2018", ar: "من 2000 إلى 2018" }, resolution: { fr: "250 m (MODIS)", en: "250 m (MODIS)", ar: "250 م (MODIS)" },
    source: { name: "Global Flood Database", publisher: "Cloud to Street ; Tellman et al., Nature (2021)", url: "https://doi.org/10.1038/s41586-021-03695-w" },
    methodology: { fr: "Cartographie, à partir des images MODIS quotidiennes, des événements recensés par le Dartmouth Flood Observatory ; somme des surfaces inondées par province.", en: "Mapping, from daily MODIS images, of the events recorded by the Dartmouth Flood Observatory; flooded areas summed by province.", ar: "رسم الأحداث التي سجّلها مرصد دارتموث للفيضانات انطلاقًا من صور MODIS اليومية؛ جمع المساحات المغمورة حسب الولاية." },
    limitations: { fr: "Limité aux événements recensés jusqu'en 2018. Les nuages et la végétation conduisent à sous-estimer les inondations. Ne mesure ni les personnes ni les biens exposés.", en: "Limited to events recorded up to 2018. Clouds and vegetation lead to underestimated floods. Measures neither exposed people nor assets.", ar: "يقتصر على الأحداث المسجَّلة حتى 2018. تؤدي السحب والغطاء النباتي إلى تقدير الفيضانات بأقل من حجمها. لا يقيس السكان ولا الممتلكات المعرَّضة." },
    connection: "not_connected", lastUpdate: null,
  },
  {
    id: "land-degradation", theme: "vegetation",
    name: { fr: "Proportion des terres dégradées (ODD 15.3.1)", en: "Proportion of degraded land (SDG 15.3.1)", ar: "نسبة الأراضي المتدهورة (هدف التنمية المستدامة 15.3.1)" },
    definition: { fr: "Part de la superficie des terres jugée dégradée d'après trois sous-indicateurs : productivité des terres, occupation du sol et carbone organique du sol.", en: "Share of land area found degraded on three sub-indicators: land productivity, land cover and soil organic carbon.", ar: "نسبة مساحة الأراضي المصنَّفة متدهورة وفق ثلاثة مؤشرات فرعية: إنتاجية الأراضي، والغطاء الأرضي، والكربون العضوي في التربة." },
    unit: "%", classification: "observation", coverage: chad,
    period: { fr: "Depuis 2000, par période de référence et de rapport", en: "From 2000, by baseline and reporting period", ar: "منذ 2000، حسب فترة الأساس وفترة الإبلاغ" }, resolution: { fr: "250 m à 1 km selon le sous-indicateur", en: "250 m to 1 km depending on the sub-indicator", ar: "من 250 م إلى 1 كم حسب المؤشر الفرعي" },
    source: { name: "Trends.Earth", publisher: "Conservation International ; méthode de la CNULCD", url: "https://trends.earth" },
    methodology: { fr: "Méthode de la CNULCD dite « un sur trois » : une surface est dégradée si l'un des trois sous-indicateurs se dégrade entre la période de référence et la période de rapport. Agrégation par province.", en: "UNCCD \"one out, all out\" method: land is degraded if any of the three sub-indicators degrades between the baseline and reporting periods. Aggregated by province.", ar: "طريقة اتفاقية الأمم المتحدة لمكافحة التصحر «واحد يكفي»: تُعدّ الأرض متدهورة إذا تدهور أيٌّ من المؤشرات الفرعية الثلاثة بين فترة الأساس وفترة الإبلاغ. تجميع حسب الولاية." },
    limitations: { fr: "Le carbone organique du sol est estimé par modèle, non mesuré. Résultats sensibles aux périodes choisies ; une vérification de terrain est nécessaire.", en: "Soil organic carbon is model-estimated, not measured. Results depend on the periods chosen; field verification is needed.", ar: "الكربون العضوي في التربة مُقدَّر بالنمذجة لا مقيس. تتأثر النتائج بالفترات المختارة؛ ويلزم تحقق ميداني." },
    connection: "not_connected", lastUpdate: null,
  },
];

export const COVERAGE_STAGES: { name: L; status: "active" | "next" | "later" }[] = [
  { name: { fr: "Tchad", en: "Chad", ar: "تشاد" }, status: "active" },
  { name: { fr: "Sahel", en: "The Sahel", ar: "الساحل" }, status: "next" },
  { name: { fr: "Afrique francophone", en: "Francophone Africa", ar: "أفريقيا الناطقة بالفرنسية" }, status: "later" },
  { name: { fr: "Continent africain", en: "African continent", ar: "القارة الأفريقية" }, status: "later" },
];
