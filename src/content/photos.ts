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
  // Supplied by ISEC CHAD on 17 December 2026, without a stated location: captioned as landscapes only.
  dryShore: {
    id: "dryShore", file: "/photos/rive-assechee-sol-craquele", large: 480, width: 480, height: 360,
    alt: {
      fr: "Rive d'un lac au coucher du soleil : des herbes hautes dans l'eau peu profonde, et une large bande de sol craquelé par la sécheresse.",
      en: "A lakeshore at sunset: tall grass in shallow water, and a wide strip of soil cracked by drought.", ar: "ضفة بحيرة عند الغروب: أعشاب طويلة في المياه الضحلة، وشريط واسع من التربة المتشققة بفعل الجفاف.",
    },
    caption: { fr: "Une rive qui recule : sol craquelé au bord de l'eau.", en: "A receding shore: cracked soil at the water's edge.", ar: "ضفة تنحسر: تربة متشققة عند حافة الماء." },
    place: { fr: "Paysage d'illustration", en: "Illustrative landscape", ar: "مشهد توضيحي" },
    credit: "", licence: WITH_PERMISSION, licenceCheckedOn: "2026-12-17",
  },
  oasisLake: {
    id: "oasisLake", file: "/photos/lac-oasis-palmiers-reliefs", large: 540, width: 540, height: 360,
    alt: {
      fr: "Un lac d'oasis bordé de palmiers, avec au loin des reliefs de grès et des dunes ocre qui se reflètent dans l'eau.",
      en: "An oasis lake lined with palm trees, with sandstone hills and ochre dunes in the distance reflected in the water.", ar: "بحيرة واحة تحفّها أشجار النخيل، وفي الأفق تلال من الحجر الرملي وكثبان مغرّة تنعكس في الماء.",
    },
    caption: { fr: "Un lac d'oasis au pied des reliefs de grès.", en: "An oasis lake below sandstone hills.", ar: "بحيرة واحة عند سفح تلال الحجر الرملي." },
    place: { fr: "Paysage d'illustration", en: "Illustrative landscape", ar: "مشهد توضيحي" },
    credit: "", licence: WITH_PERMISSION, licenceCheckedOn: "2026-12-17",
  },
} satisfies Record<string, PhotoRecord>;

/**
 * Photographs of Chad from Wikimedia Commons, under free licences, for the home hero.
 * Each one is geographically identified by its author; the credit, licence and source page are
 * shown with the photograph, as the licences require. Licences checked on 17 December 2026.
 */
const lic = (fr: string, en: string, ar: string): Localized => ({ fr, en, ar });
const CC_BY_SA_2 = lic("CC BY-SA 2.0", "CC BY-SA 2.0", "CC BY-SA 2.0");
const CC_BY_2 = lic("CC BY 2.0", "CC BY 2.0", "CC BY 2.0");
const CC_BY_SA_4 = lic("CC BY-SA 4.0", "CC BY-SA 4.0", "CC BY-SA 4.0");
const PUBLIC_DOMAIN = lic("Domaine public", "Public domain", "ملكية عامة");
const ENNEDI = { fr: "Ennedi, Tchad", en: "Ennedi, Chad", ar: "إنيدي، تشاد" };
const OUNIANGA = { fr: "Lacs d'Ounianga, Tchad", en: "Lakes of Ounianga, Chad", ar: "بحيرات أونيانغا، تشاد" };
const ZAKOUMA = { fr: "Parc national de Zakouma, Tchad", en: "Zakouma National Park, Chad", ar: "حديقة زاكوما الوطنية، تشاد" };
const CHECKED = "2026-12-17";

export const CHAD_PHOTOS = {
  lakeYoa: {
    id: "lakeYoa", file: "/photos/ounianga-lac-yoa", large: 1920, width: 1920, height: 1442,
    alt: { fr: "Le lac Yoa, d'un vert profond, bordé de rochers et de palmiers, au milieu des dunes du désert.", en: "Lake Yoa, deep green, edged with rocks and palm trees in the middle of desert dunes.", ar: "بحيرة يوا بلونها الأخضر العميق، تحفّها الصخور والنخيل وسط كثبان الصحراء." },
    caption: { fr: "Le lac Yoa, l'un des lacs d'Ounianga, patrimoine mondial.", en: "Lake Yoa, one of the Lakes of Ounianga, a World Heritage site.", ar: "بحيرة يوا، إحدى بحيرات أونيانغا المدرجة في التراث العالمي." },
    place: OUNIANGA, date: "2018-01-02", credit: "anmede", licence: CC_BY_SA_2,
    source: "https://commons.wikimedia.org/wiki/File:Lake_Yoa_2018_01.jpg", licenceCheckedOn: CHECKED,
  },
  ennediCamels: {
    id: "ennediCamels", file: "/photos/ennedi-labyrinthe-chameaux", large: 1920, width: 1920, height: 1280,
    alt: { fr: "Des chameaux à l'ombre d'un arbre, entre de hautes colonnes de grès ocre dans le labyrinthe de l'Ennedi.", en: "Camels in the shade of a tree, among tall ochre sandstone columns in the Ennedi labyrinth.", ar: "جمال في ظل شجرة بين أعمدة شاهقة من الحجر الرملي المغرّ في متاهة إنيدي." },
    caption: { fr: "Chameaux dans le labyrinthe de grès de l'Ennedi.", en: "Camels in the Ennedi sandstone labyrinth.", ar: "جمال في متاهة الحجر الرملي في إنيدي." },
    place: ENNEDI, date: "2018-02-13", credit: "Valerian Guillot", licence: CC_BY_2,
    source: "https://commons.wikimedia.org/wiki/File:Camels_in_the_Labyrinthe_(Maze)_sandstone_area_of_the_Ennedi,_Chad_(42405451704).jpg", licenceCheckedOn: CHECKED,
  },
  zakoumaTiang: {
    id: "zakoumaTiang", file: "/photos/zakouma-damalisques", large: 1920, width: 1920, height: 1280,
    alt: { fr: "Deux damalisques (tiangs) au pelage roux traversent une plaine herbeuse dorée.", en: "Two red-coated tiang antelopes cross a golden grassy plain.", ar: "ظبيا تيانغ بفرو أحمر يعبران سهلًا عشبيًا ذهبيًا." },
    caption: { fr: "Damalisques dans la plaine de Zakouma.", en: "Tiang on the Zakouma plain.", ar: "ظباء التيانغ في سهل زاكوما." },
    place: ZAKOUMA, date: "2018-02-08", credit: "John Weir", licence: CC_BY_SA_2,
    source: "https://commons.wikimedia.org/wiki/File:Tiang_(Damaliscus_lunatus_tiang).jpg", licenceCheckedOn: CHECKED,
  },
  gueltaMaya: {
    id: "gueltaMaya", file: "/photos/ennedi-guelta-maya", large: 1920, width: 1920, height: 1280,
    alt: { fr: "Une gorge de grès aux parois ocre et grises, avec des arbres verts au fond, près d'un point d'eau.", en: "A sandstone gorge with ochre and grey walls and green trees at its foot, near a water hole.", ar: "خانق من الحجر الرملي بجدران مغرّة ورمادية وأشجار خضراء في قاعه، قرب نقطة ماء." },
    caption: { fr: "La guelta Maya, point d'eau du massif de l'Ennedi.", en: "The Maya guelta, a water hole in the Ennedi massif.", ar: "قلتة مايا، نقطة ماء في كتلة إنيدي." },
    place: ENNEDI, date: "2013-01-21", credit: "Sven Oehm", licence: CC_BY_SA_4,
    source: "https://commons.wikimedia.org/wiki/File:Guelta_Maya,_Ennedi,_Tschad.jpg", licenceCheckedOn: CHECKED,
  },
  ouniangaSerir: {
    id: "ouniangaSerir", file: "/photos/ounianga-serir-lac-elime", large: 1920, width: 1920, height: 1082,
    alt: { fr: "Un lac bleu entre des palmiers au premier plan et des reliefs de grès à l'horizon, à Ounianga Sérir.", en: "A blue lake between palm trees in the foreground and sandstone hills on the horizon, at Ounianga Serir.", ar: "بحيرة زرقاء بين نخيل في المقدمة وتلال من الحجر الرملي في الأفق، في أونيانغا سرير." },
    caption: { fr: "Le lac Elimé, à Ounianga Sérir.", en: "Lake Elimé, at Ounianga Serir.", ar: "بحيرة إليمي في أونيانغا سرير." },
    place: OUNIANGA, date: "2013-01-17", credit: "Emilien Lebourgeois", licence: PUBLIC_DOMAIN,
    source: "https://commons.wikimedia.org/wiki/File:Tchad_Ounianga_S%C3%A9rir_2.jpg", licenceCheckedOn: CHECKED,
  },
  zakoumaGiraffes: {
    id: "zakoumaGiraffes", file: "/photos/zakouma-girafes", large: 1920, width: 1920, height: 1079,
    alt: { fr: "Un troupeau de girafes dans une savane arborée aux herbes sèches.", en: "A herd of giraffes in wooded savanna with dry grass.", ar: "قطيع من الزرافات في سافانا مشجّرة بأعشاب جافة." },
    caption: { fr: "Un troupeau de girafes à Zakouma.", en: "A herd of giraffes at Zakouma.", ar: "قطيع من الزرافات في زاكوما." },
    place: ZAKOUMA, date: "2020-01-23", credit: "Yacoub Doungous", licence: CC_BY_SA_4,
    source: "https://commons.wikimedia.org/wiki/File:Troupeau_de_Girafe_Dikala.jpg", licenceCheckedOn: CHECKED,
  },
  ennediSunset: {
    id: "ennediSunset", file: "/photos/ennedi-plateau-coucher", large: 1920, width: 1920, height: 1280,
    alt: { fr: "Le soleil se couche derrière les reliefs de grès du plateau de l'Ennedi, sur une étendue de sable.", en: "The sun sets behind the sandstone outcrops of the Ennedi plateau, over a stretch of sand.", ar: "تغرب الشمس خلف نتوءات الحجر الرملي في هضبة إنيدي، فوق امتداد من الرمال." },
    caption: { fr: "Coucher de soleil sur le plateau de l'Ennedi.", en: "Sunset over the Ennedi plateau.", ar: "غروب الشمس على هضبة إنيدي." },
    place: ENNEDI, date: "2018-01-21", credit: "anmede", licence: CC_BY_SA_2,
    source: "https://commons.wikimedia.org/wiki/File:Ennedi_Plateau_(39815457451).jpg", licenceCheckedOn: CHECKED,
  },
  zakoumaGiraffe: {
    id: "zakoumaGiraffe", file: "/photos/zakouma-girafe", large: 1920, width: 1920, height: 1280,
    alt: { fr: "Une girafe marche dans les herbes hautes et sèches, devant des arbustes, sous un ciel clair.", en: "A giraffe walks through tall dry grass in front of shrubs, under a pale sky.", ar: "زرافة تمشي بين أعشاب طويلة جافة أمام شجيرات، تحت سماء صافية." },
    caption: { fr: "Une girafe dans le parc national de Zakouma.", en: "A giraffe in Zakouma National Park.", ar: "زرافة في حديقة زاكوما الوطنية." },
    place: ZAKOUMA, date: "2019-01-18", credit: "Fatakaya", licence: CC_BY_SA_4,
    source: "https://commons.wikimedia.org/wiki/File:Girafe_du_parc_national_de_Zakouma.jpg", licenceCheckedOn: CHECKED,
  },
} satisfies Record<string, PhotoRecord>;
