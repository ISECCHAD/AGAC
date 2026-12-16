import type { L as Localized } from "@/i18n/locale";

/**
 * Photo register. Every image shown on the site is listed here with its source, author,
 * licence and the date the licence was checked. No AI-generated or stock image that could
 * suggest an AGAC activity: external photos are captioned as what they are.
 */
export type PhotoRecord = {
  id: string;
  /** Base path in public/photos without width suffix; files exist at -800.webp, -1200.webp (when large > 1200) and -{large}.webp. */
  file: string;
  /** Width of the large file (default 1600; smaller originals are never upscaled). */
  large?: number;
  width: number;
  height: number;
  alt: Localized;
  caption: Localized;
  place: Localized;
  /** Acquisition date, ISO (YYYY-MM-DD or YYYY-MM); omitted when the source does not give it. */
  date?: string;
  /** Empty only for photographs ISEC CHAD asked to show without a credit line. */
  credit: string;
  licence: Localized;
  /** Public page the image comes from; omitted for ISEC CHAD's own photographs. */
  source?: string;
  licenceCheckedOn: string;
};

const NASA_PD: Localized = {
  fr: "Domaine public (NASA). Annotations NASA en anglais.",
  en: "Public domain (NASA). Annotations by NASA.", ar: "ملكية عامة (NASA). التعليقات من NASA.",
};

export const PHOTOS = {
  lakeChadIss2025: {
    id: "lakeChadIss2025",
    file: "/photos/lac-tchad-iss-2025",
    width: 1600, height: 1066,
    alt: {
      fr: "Photographie du lac Tchad prise depuis l'espace : eaux libres sombres au nord-ouest, vaste zone de végétation verte et de dunes immergées, à la frontière du Tchad, du Niger, du Nigeria et du Cameroun ; N'Djamena au sud-est.",
      en: "Photograph of Lake Chad taken from space: dark open water to the northwest, a wide area of green vegetation and drowned dunes where Chad, Niger, Nigeria and Cameroon meet; N'Djamena to the southeast.", ar: "صورة لبحيرة تشاد التُقطت من الفضاء: مياه مكشوفة داكنة في الشمال الغربي، ومساحة واسعة من النباتات الخضراء والكثبان المغمورة حيث تلتقي تشاد والنيجر ونيجيريا والكاميرون؛ وانجامينا في الجنوب الشرقي.",
    },
    caption: {
      fr: "Le lac Tchad, ses eaux, ses zones humides et ses dunes, vus depuis la Station spatiale internationale.",
      en: "Lake Chad, with its water, wetlands and dunes, seen from the International Space Station.", ar: "بحيرة تشاد بمياهها وأراضيها الرطبة وكثبانها، كما تُرى من محطة الفضاء الدولية.",
    },
    place: { fr: "Bassin du lac Tchad", en: "Lake Chad Basin", ar: "حوض بحيرة تشاد" },
    date: "2025-01-24",
    credit: "NASA Earth Observatory, astronaut photograph ISS072-E-571857, ISS Crew Earth Observations Facility, NASA Johnson Space Center",
    licence: NASA_PD,
    source: "https://science.nasa.gov/earth/earth-observatory/lake-chads-water-wetlands-and-dunes-154407/",
    licenceCheckedOn: "2026-12-13",
  },
  saharaNileIss2021: {
    id: "saharaNileIss2021",
    file: "/photos/sahara-nil-iss",
    width: 1920, height: 1080,
    alt: {
      fr: "Vue depuis la Station spatiale internationale : le désert du Sahara aux tons ocre, traversé par le Nil, sous la courbe de l'horizon.",
      en: "View from the International Space Station: the ochre Sahara desert, crossed by the Nile, under the curve of the horizon.", ar: "منظر من محطة الفضاء الدولية: الصحراء الكبرى بألوانها المغرة يعبرها نهر النيل، تحت انحناءة الأفق.",
    },
    caption: {
      fr: "Le Sahara et le Nil vus depuis la Station spatiale internationale.",
      en: "The Sahara and the Nile seen from the International Space Station.", ar: "الصحراء الكبرى ونهر النيل كما يُريان من محطة الفضاء الدولية.",
    },
    place: { fr: "Sahara, de la Libye à l'Égypte", en: "Sahara, from Libya to Egypt", ar: "الصحراء الكبرى، من ليبيا إلى مصر" },
    date: "2021",
    credit: "NASA, Earth from Space in 4K, Expedition 65 Edition (jsc2022m000172)",
    licence: { fr: "Domaine public (NASA).", en: "Public domain (NASA).", ar: "ملكية عامة (ناسا)." },
    source: "https://images.nasa.gov/details/jsc2022m000172_Earth_in_4K_Expedition_65_Edition",
    licenceCheckedOn: "2026-12-15",
  },
  lakeChadLandsat2017: {
    id: "lakeChadLandsat2017",
    file: "/photos/lac-tchad-landsat-2017",
    width: 1600, height: 1334,
    alt: {
      fr: "Image satellite en fausses couleurs du lac Tchad : la végétation apparaît en rouge, l'eau libre en bleu-vert, entourées de sable clair.",
      en: "False-colour satellite image of Lake Chad: vegetation shows in red, open water in blue-green, surrounded by pale sand.", ar: "صورة أقمار صناعية بألوان زائفة لبحيرة تشاد: النباتات بالأحمر، والمياه المكشوفة بالأزرق المخضر، تحيط بها الرمال الفاتحة.",
    },
    caption: {
      fr: "Le lac Tchad en fausses couleurs (Landsat 8, mars 2017) : l'infrarouge distingue l'eau (bleu) de la végétation (rouge), difficiles à séparer à l'œil nu.",
      en: "Lake Chad in false colour (Landsat 8, March 2017): infrared separates water (blue) from vegetation (red), which are hard to tell apart by eye.", ar: "بحيرة تشاد بألوان زائفة (لاندسات 8، مارس 2017): تفصل الأشعة تحت الحمراء بين المياه (بالأزرق) والنباتات (بالأحمر)، وهما يصعب تمييزهما بالعين.",
    },
    place: { fr: "Lac Tchad", en: "Lake Chad", ar: "بحيرة تشاد" },
    date: "2017-03",
    credit: "NASA Earth Observatory image by Jesse Allen, using Landsat 8 OLI data from the U.S. Geological Survey",
    licence: { fr: "Domaine public (NASA / USGS).", en: "Public domain (NASA / USGS).", ar: "ملكية عامة (NASA / USGS)." },
    source: "https://science.nasa.gov/earth/earth-observatory/lake-chad/",
    licenceCheckedOn: "2026-12-13",
  },
  lakeIroIss2024: {
    id: "lakeIroIss2024",
    file: "/photos/lac-iro-iss-2024",
    width: 1600, height: 1066,
    alt: {
      fr: "Photographie depuis l'espace du lac Iro, cercle clair éclairé par le reflet du soleil, au milieu de zones humides vertes et de savane brune, avec des panaches de fumée de feux.",
      en: "Photograph from space of Lake Iro, a bright circle lit by sunglint, among green wetlands and brown savanna, with smoke plumes from fires.", ar: "صورة من الفضاء لبحيرة إيرو، دائرة ساطعة بانعكاس الشمس، بين أراضٍ رطبة خضراء وسافانا بنية، مع أعمدة دخان من الحرائق.",
    },
    caption: {
      fr: "Le lac Iro, dans le sud-est du Tchad : zones humides, savane, déboisement autour de Boum Kabir et fumées de feux.",
      en: "Lake Iro, south-eastern Chad: wetlands, savanna, clearing around Boum Kabir and smoke from fires.", ar: "بحيرة إيرو، جنوب شرق تشاد: أراضٍ رطبة وسافانا وأراضٍ مستصلحة حول بوم كبير ودخان الحرائق.",
    },
    place: { fr: "Lac Iro, Tchad", en: "Lake Iro, Chad", ar: "بحيرة إيرو، تشاد" },
    date: "2024-12-21",
    credit: "NASA Earth Observatory, astronaut photograph ISS072-E-400084, ISS Crew Earth Observations Facility, NASA Johnson Space Center",
    licence: NASA_PD,
    source: "https://science.nasa.gov/earth/earth-observatory/gleaming-waters-in-the-sahel-154134/",
    licenceCheckedOn: "2026-12-13",
  },
} satisfies Record<string, PhotoRecord>;

/* AGAC 2025 photographs supplied by ISEC CHAD (13 December 2026), who confirmed on that date the consent
   of the people shown and the photographer's permission. Re-encoded without metadata.
   The photographer's watermark is kept as it is. */
const ARAIYAT: Localized = {
  fr: "© Araiyat Views pour ISEC CHAD. Tous droits réservés, reproduit avec autorisation.",
  en: "© Araiyat Views for ISEC CHAD. All rights reserved, reproduced with permission.", ar: "© Araiyat Views لصالح ISEC CHAD. جميع الحقوق محفوظة، نُشرت بإذن.",
};
const FORUM: Localized = { fr: "Forum YouthConnekt Sahel, N'Djamena", en: "YouthConnekt Sahel Forum, N'Djamena", ar: "منتدى YouthConnekt الساحل، انجامينا" };

export const AGAC_2025_PHOTOS = {
  forumJyEtais: {
    id: "forumJyEtais", file: "/photos/agac2025-forum-jy-etais", width: 1600, height: 1067,
    alt: {
      fr: "Cinq membres de l'équipe AGAC en t-shirts et casquettes AGAC tiennent un cadre « J'y étais » du forum YouthConnekt Sahel 2025, devant des cubes aux couleurs des Objectifs de développement durable.",
      en: "Five AGAC team members in AGAC t-shirts and caps hold a “J'y étais” (I was there) frame from the YouthConnekt Sahel 2025 forum, in front of cubes in the colours of the Sustainable Development Goals.", ar: "خمسة من أعضاء فريق AGAC بقمصان وقبعات AGAC يحملون إطار «J'y étais» (كنتُ هناك) من منتدى YouthConnekt الساحل 2025، أمام مكعبات بألوان أهداف التنمية المستدامة.",
    },
    caption: { fr: "L'équipe AGAC au forum YouthConnekt Sahel 2025.", en: "The AGAC team at the YouthConnekt Sahel 2025 forum.", ar: "فريق AGAC في منتدى YouthConnekt الساحل 2025." },
    place: FORUM, date: "2025-10", credit: "Mahamat Araiya",
    licence: { fr: "© Mahamat Araiya pour ISEC CHAD. Tous droits réservés, reproduit avec autorisation.", en: "© Mahamat Araiya for ISEC CHAD. All rights reserved, reproduced with permission.", ar: "© Mahamat Araiya لصالح ISEC CHAD. جميع الحقوق محفوظة، نُشرت بإذن." },
    licenceCheckedOn: "2026-12-13",
  },
  forumEquipe: {
    id: "forumEquipe", file: "/photos/agac2025-forum-equipe", large: 1080, width: 1080, height: 720,
    alt: {
      fr: "Trois membres de l'équipe AGAC, souriants, en t-shirts et casquettes blancs AGAC, devant le stand.",
      en: "Three smiling AGAC team members in white AGAC t-shirts and caps in front of the stand.", ar: "ثلاثة من أعضاء فريق AGAC مبتسمون بقمصان وقبعات AGAC البيضاء أمام الجناح.",
    },
    caption: { fr: "Au stand AGAC du forum.", en: "At the AGAC stand during the forum.", ar: "في جناح AGAC خلال المنتدى." },
    place: FORUM, date: "2025-10", credit: "Araiyat Views", licence: ARAIYAT, licenceCheckedOn: "2026-12-13",
  },
  forumEchange: {
    id: "forumEchange", file: "/photos/agac2025-forum-echange", large: 1020, width: 1020, height: 768,
    alt: {
      fr: "Un membre de l'équipe AGAC échange avec une visiteuse au stand ; derrière eux, l'affiche des participantes et participants AGAC 2025.",
      en: "An AGAC team member talks with a visitor at the stand; behind them, the poster of AGAC 2025 participants.", ar: "عضو من فريق AGAC يتحدث مع زائر في الجناح؛ وخلفهما ملصق مشاركي AGAC 2025.",
    },
    caption: { fr: "Échange au stand, devant l'affiche des participantes et participants de l'édition 2025.", en: "A conversation at the stand, in front of the poster of the 2025 participants.", ar: "حديث في الجناح، أمام ملصق مشاركي 2025." },
    place: FORUM, date: "2025-10", credit: "ISEC CHAD",
    licence: { fr: "© ISEC CHAD. Tous droits réservés.", en: "© ISEC CHAD. All rights reserved.", ar: "© ISEC CHAD. جميع الحقوق محفوظة." },
    licenceCheckedOn: "2026-12-13",
  },
  forumStand: {
    id: "forumStand", file: "/photos/agac2025-forum-stand", large: 1080, width: 1080, height: 720,
    alt: {
      fr: "Des visiteurs consultent les documents AGAC au stand, accueillis par l'équipe en t-shirts AGAC.",
      en: "Visitors look through AGAC documents at the stand, welcomed by the team in AGAC t-shirts.", ar: "زوار يتصفحون وثائق AGAC في الجناح، يستقبلهم الفريق بقمصان AGAC.",
    },
    caption: { fr: "Présentation de l'Académie aux visiteurs du forum.", en: "Presenting the Academy to forum visitors.", ar: "تقديم الأكاديمية لزوار المنتدى." },
    place: FORUM, date: "2025-10", credit: "Araiyat Views", licence: ARAIYAT, licenceCheckedOn: "2026-12-13",
  },
} satisfies Record<string, PhotoRecord>;

/** ISEC CHAD's own photographs of its activities, supplied by ISEC CHAD on 2026-12-15 for the site. */
const ISEC_OWN: Localized = { fr: "© ISEC CHAD. Tous droits réservés.", en: "© ISEC CHAD. All rights reserved.", ar: "© ISEC CHAD. جميع الحقوق محفوظة." };
const CHAD: Localized = { fr: "Tchad", en: "Chad", ar: "تشاد" };

export const ISEC_PHOTOS = {
  circles: {
    id: "isecCircles", file: "/photos/isec-cercles-vue-du-ciel", large: 1200, width: 2000, height: 1125,
    alt: {
      fr: "Vue du ciel : des jeunes en t-shirts bleus, verts et blancs forment trois cercles concentriques en se tenant la main sur un terrain sec et caillouteux.",
      en: "Aerial view: young people in blue, green and white t-shirts form three concentric circles, holding hands on dry, stony ground.", ar: "منظر جوي: شباب بقمصان زرقاء وخضراء وبيضاء يشكّلون ثلاث دوائر متحدة المركز، متشابكي الأيدي على أرض جافة وحصوية.",
    },
    caption: { fr: "Jeunes réunis en cercles, vus du ciel.", en: "Young people gathered in circles, seen from above.", ar: "شباب مجتمعون في دوائر، من الأعلى." },
    place: CHAD, date: "2026-12-15", credit: "ISEC CHAD", licence: ISEC_OWN, licenceCheckedOn: "2026-12-15",
  },
  arcades: {
    id: "isecArcades", file: "/photos/isec-jeunes-arcades", width: 2000, height: 1333,
    alt: {
      fr: "Un grand groupe de jeunes, badges au cou, lève les bras et fait le signe de la victoire devant un bâtiment à arcades.",
      en: "A large group of young people wearing badges raise their arms and make victory signs in front of an arcaded building.", ar: "مجموعة كبيرة من الشباب يحملون شارات، يرفعون أذرعهم ويرسمون علامة النصر أمام مبنى ذي أقواس.",
    },
    caption: { fr: "Photo de groupe des participantes et participants.", en: "Group photo of the participants.", ar: "صورة جماعية للمشاركين." },
    place: CHAD, date: "2026-12-15", credit: "ISEC CHAD", licence: ISEC_OWN, licenceCheckedOn: "2026-12-15",
  },
  greenShirts: {
    id: "isecGreenShirts", file: "/photos/isec-jeunes-t-shirts-verts", width: 2000, height: 1333,
    alt: {
      fr: "Une trentaine de jeunes en t-shirts verts, badges au cou, posent devant un bâtiment et font le signe de la victoire.",
      en: "About thirty young people in green t-shirts with badges pose in front of a building, making victory signs.", ar: "نحو ثلاثين شابًا بقمصان خضراء وشارات يقفون أمام مبنى، رافعين علامة النصر.",
    },
    caption: { fr: "Une équipe de participantes et participants.", en: "A team of participants.", ar: "فريق من المشاركين." },
    place: CHAD, date: "2026-12-15", credit: "ISEC CHAD", licence: ISEC_OWN, licenceCheckedOn: "2026-12-15",
  },
  action: {
    id: "isecAction", file: "/photos/isec-action-terrain", width: 2000, height: 1500,
    alt: {
      fr: "Des volontaires en gilets jaunes ISEC, pelles à la main, se rassemblent sous de grands arbres pour une action de terrain.",
      en: "Volunteers in yellow ISEC vests, holding shovels, gather under large trees for a field action.", ar: "متطوعون بسترات ISEC الصفراء يحملون مجارف، مجتمعون تحت أشجار كبيرة لعمل ميداني.",
    },
    caption: { fr: "Action de terrain des volontaires d'ISEC CHAD.", en: "A field action by ISEC CHAD volunteers.", ar: "عمل ميداني لمتطوعي ISEC CHAD." },
    place: CHAD, date: "2026-12-15", credit: "ISEC CHAD", licence: ISEC_OWN, licenceCheckedOn: "2026-12-15",
  },
} satisfies Record<string, PhotoRecord>;

/**
 * Photographs by third parties, used with the permission ISEC CHAD stated it holds
 * (15 December 2026). Shown without a credit line, at ISEC CHAD's request (15 December 2026).
 */
const WITH_PERMISSION: Localized = {
  fr: "Reproduite avec autorisation. Tous droits réservés.",
  en: "Reproduced with permission. All rights reserved.", ar: "نُشرت بإذن. جميع الحقوق محفوظة.",
};

export const THIRD_PARTY_PHOTOS = {
  ennedi: {
    id: "ennediRocks", file: "/photos/ennedi-rochers-gres", large: 1200, width: 1290, height: 860,
    alt: {
      fr: "Formations de grès sculptées par l'érosion, en colonnes et en blocs ocre, sur un plateau désertique sous un ciel clair.",
      en: "Sandstone formations shaped by erosion into ochre columns and blocks on a desert plateau under a clear sky.", ar: "تكوينات من الحجر الرملي نحتها التعرية في أعمدة وكتل مغرّة على هضبة صحراوية تحت سماء صافية.",
    },
    caption: { fr: "Formations de grès du massif de l'Ennedi.", en: "Sandstone formations of the Ennedi massif.", ar: "تكوينات الحجر الرملي في كتلة إنيدي." },
    place: { fr: "Ennedi, Tchad", en: "Ennedi, Chad", ar: "إنيدي، تشاد" },
    credit: "", licence: WITH_PERMISSION, licenceCheckedOn: "2026-12-15",
  },
  lakeChadAerial: {
    id: "lakeChadAerial", file: "/photos/lac-tchad-vue-aerienne", width: 2000, height: 1300,
    alt: {
      fr: "Vue aérienne d'îles couvertes de végétation verte, séparées par des chenaux d'eau qui reflètent le ciel.",
      en: "Aerial view of islands covered in green vegetation, separated by water channels reflecting the sky.", ar: "منظر جوي لجزر مكسوّة بنباتات خضراء، تفصل بينها قنوات مائية تعكس السماء.",
    },
    caption: { fr: "Îles et chenaux du lac Tchad, vus d'avion.", en: "Islands and channels of Lake Chad, seen from the air.", ar: "جزر بحيرة تشاد وقنواتها، من الجو." },
    place: { fr: "Lac Tchad", en: "Lake Chad", ar: "بحيرة تشاد" },
    credit: "", licence: WITH_PERMISSION, licenceCheckedOn: "2026-12-15",
  },
  savanna: {
    id: "savannaAcacias", file: "/photos/savane-acacias-coucher-soleil", large: 1200, width: 1358, height: 860,
    alt: {
      fr: "Deux acacias à cime plate se détachent sur un ciel de coucher de soleil, au-dessus d'une savane sèche.",
      en: "Two flat-topped acacias stand against a sunset sky above dry savanna.", ar: "شجرتا أكاسيا مسطحتا القمة أمام سماء الغروب فوق سافانا جافة.",
    },
    caption: { fr: "Acacias dans la savane africaine.", en: "Acacias in the African savanna.", ar: "أشجار أكاسيا في السافانا الأفريقية." },
    place: { fr: "Savane africaine", en: "African savanna", ar: "السافانا الأفريقية" },
    credit: "", licence: WITH_PERMISSION, licenceCheckedOn: "2026-12-15",
  },
} satisfies Record<string, PhotoRecord>;
