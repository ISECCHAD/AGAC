import type { L } from "@/i18n/locale";

/**
 * Institutional architecture, the single reference for every page:
 *   1. ISEC CHAD, the founding organisation;
 *   2. AGAC, an initiative of ISEC CHAD (not an independent organisation);
 *   3. AGAC Intelligence, the digital infrastructure developed by AGAC.
 * Wording supplied by ISEC CHAD (17 December 2026). Nothing here states a legal status, a board
 * or a registration for AGAC: none has been documented.
 */

export const ISEC = {
  short: "ISEC CHAD",
  /** Official name, never translated or shortened in running text where the full name is due. */
  name: "International Student Environmental Coalition – Chad",
  url: "https://isec-chad.org",
  /** Official logo, supplied by ISEC CHAD on 17 December 2026; used as supplied (never recoloured
   *  or cropped). Transparent background: on dark surfaces it sits on a white plate. */
  logo: { file: "/brand/isec-chad-logo-320.webp", width: 320, height: 201 },
};

export const AGAC_NAME = "Académie de Gouvernance et d'Activisme Climatique";

/** Descriptors of the three levels. */
export const LEVEL: Record<"founder" | "initiative" | "infrastructure", { role: L; descriptor: L }> = {
  founder: {
    role: { fr: "Organisation fondatrice", en: "Founding Organization", ar: "المنظمة المؤسِّسة" },
    descriptor: { fr: "Organisation fondatrice", en: "Founding Organization", ar: "المنظمة المؤسِّسة" },
  },
  initiative: {
    role: { fr: "Initiative institutionnelle", en: "Institutional Initiative", ar: "مبادرة مؤسسية" },
    descriptor: { fr: "Une initiative d'ISEC CHAD", en: "An Initiative of ISEC CHAD", ar: "مبادرة من ISEC CHAD" },
  },
  infrastructure: {
    role: { fr: "Infrastructure numérique", en: "Digital Infrastructure", ar: "البنية التحتية الرقمية" },
    descriptor: { fr: "L'infrastructure numérique de l'AGAC", en: "The Digital Infrastructure of AGAC", ar: "البنية التحتية الرقمية لـ AGAC" },
  },
};

/** Official institutional statement. */
export const STATEMENT: L = {
  fr: "L'Académie de Gouvernance et d'Activisme Climatique (AGAC) est une initiative de l'International Student Environmental Coalition – Chad (ISEC CHAD). À travers AGAC Intelligence, son infrastructure numérique, l'AGAC connecte ses programmes, ses ressources de connaissance, ses parcours d'apprentissage et ses communautés afin de renforcer la gouvernance climatique, l'éducation environnementale et l'action portée par les jeunes.",
  en: "AGAC (Académie de Gouvernance et d'Activisme Climatique) is an initiative of International Student Environmental Coalition – Chad (ISEC CHAD). Through AGAC Intelligence, its digital infrastructure, AGAC connects its programmes, knowledge resources, learning experiences and communities to strengthen climate governance, environmental education and youth-led action.",
  ar: "أكاديمية الحوكمة والنضال المناخي (AGAC) مبادرة من International Student Environmental Coalition – Chad (ISEC CHAD). ومن خلال AGAC Intelligence، بنيتها التحتية الرقمية، تربط AGAC برامجها وموارد المعرفة ومسارات التعلّم ومجتمعاتها من أجل تعزيز الحوكمة المناخية والتربية البيئية والعمل الذي يقوده الشباب.",
};

export const ISEC_DESCRIPTION: L = {
  fr: "Organisation environnementale portée par des jeunes, à but non lucratif, apolitique et non confessionnelle, créée au Tchad en 2022. ISEC CHAD œuvre à renforcer le leadership des jeunes, l'éducation environnementale, la gouvernance climatique, l'engagement institutionnel et le développement durable.",
  en: "A youth-led, non-profit, non-partisan and non-confessional environmental organization established in Chad in 2022. ISEC CHAD works to strengthen youth leadership, environmental education, climate governance, institutional engagement and sustainable development.",
  ar: "منظمة بيئية يقودها الشباب، غير ربحية وغير حزبية وغير طائفية، أُسِّست في تشاد عام 2022. تعمل ISEC CHAD على تعزيز قيادة الشباب والتربية البيئية والحوكمة المناخية والانخراط المؤسسي والتنمية المستدامة.",
};

export const AGAC_DESCRIPTION: L = {
  fr: "L'AGAC est une initiative institutionnelle fondée et portée par ISEC CHAD. Elle développe les capacités en gouvernance climatique, renforce la participation des jeunes, fait progresser la culture climatique, appuie un plaidoyer fondé sur des preuves et facilite l'action collective.",
  en: "AGAC is an institutional initiative founded and carried by ISEC CHAD. It develops climate governance capacities, strengthens youth participation, advances climate literacy, supports evidence-based advocacy and facilitates collective action.",
  ar: "AGAC مبادرة مؤسسية أسّستها ISEC CHAD وتحملها. وهي تنمّي القدرات في مجال الحوكمة المناخية، وتعزّز مشاركة الشباب، وتنهض بالثقافة المناخية، وتدعم مناصرة قائمة على الأدلة، وتيسّر العمل الجماعي.",
};

export const AGAC_AREAS: L[] = [
  { fr: "Gouvernance climatique", en: "Climate governance", ar: "الحوكمة المناخية" },
  { fr: "Participation des jeunes", en: "Youth participation", ar: "مشاركة الشباب" },
  { fr: "Culture climatique", en: "Climate literacy", ar: "الثقافة المناخية" },
  { fr: "Plaidoyer fondé sur des preuves", en: "Evidence-based advocacy", ar: "المناصرة القائمة على الأدلة" },
  { fr: "Action collective", en: "Collective action", ar: "العمل الجماعي" },
];

export const AI_DESCRIPTION: L = {
  fr: "AGAC Intelligence est l'infrastructure numérique développée par l'AGAC. Elle rend les activités, les ressources de connaissance, les parcours d'apprentissage et les programmes de l'AGAC plus accessibles, mieux reliés et capables de passer à l'échelle. Elle n'est ni une institution distincte ni une ONG.",
  en: "AGAC Intelligence is the digital infrastructure developed by AGAC. It makes AGAC's activities, knowledge resources, learning experiences and programmes more accessible, interconnected and scalable. It is neither a separate institution nor an NGO.",
  ar: "AGAC Intelligence هي البنية التحتية الرقمية التي طوّرتها AGAC. تجعل أنشطة AGAC وموارد المعرفة ومسارات التعلّم والبرامج أيسر وصولًا وأكثر ترابطًا وقابلية للتوسّع. وهي ليست مؤسسة مستقلة ولا منظمة غير حكومية.",
};

/** What AGAC Intelligence connects, beyond its five spaces. */
export const AI_ALSO: L[] = [
  { fr: "Programmes et initiatives", en: "Programmes and initiatives", ar: "البرامج والمبادرات" },
  { fr: "Ressources d'apprentissage et connaissances", en: "Learning resources and knowledge", ar: "موارد التعلّم والمعرفة" },
  { fr: "Communautés et opportunités stratégiques", en: "Communities and strategic opportunities", ar: "المجتمعات والفرص الاستراتيجية" },
];

export const INITIATIVE_OF: L = { fr: "Une initiative d'ISEC CHAD", en: "An initiative of ISEC CHAD", ar: "مبادرة من ISEC CHAD" };
