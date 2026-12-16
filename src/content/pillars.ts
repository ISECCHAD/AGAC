import type { L } from "@/i18n/locale";
import type { RouteKey } from "@/i18n/routes";
import type { FeatureStatus } from "./ui";

export type Capability = { label: L; status: FeatureStatus };
export type Pillar = {
  id: "intelligence" | "formation" | "datalab" | "connect" | "innovation";
  route: RouteKey;
  index: string;
  name: L;
  tagline: L;
  summary: L;
  /** Overall module status today */
  status: FeatureStatus;
  phase: L;
  users: L;
  capabilities: Capability[];
  /** Data-viz tone used for the pillar glyph */
  tone: "vegetation" | "water" | "climate" | "forest" | "canopy";
};

const c = (fr: string, en: string, ar: string, status: FeatureStatus): Capability => ({ label: { fr, en, ar }, status });

export const PILLARS: Pillar[] = [
  {
    id: "intelligence", route: "intelligence", index: "01", tone: "water",
    name: { fr: "AGAC Intelligence", en: "AGAC Intelligence", ar: "AGAC Intelligence" },
    tagline: { fr: "Intelligence climatique et territoriale", en: "Climate & territorial intelligence", ar: "الذكاء المناخي والإقليمي" },
    summary: {
      fr: "Comprendre les réalités climatiques, les pressions environnementales et les dynamiques territoriales, en commençant par le Tchad.",
      en: "Understand climate realities, environmental pressures and territorial dynamics, starting with Chad.", ar: "فهم الواقع المناخي والضغوط البيئية والديناميات الإقليمية، بدءًا من تشاد.",
    },
    status: "preview", phase: { fr: "MVP → V2", en: "MVP → V2", ar: "MVP ← V2" },
    users: { fr: "Analystes, chercheurs, décideurs publics", en: "Analysts, researchers, public decision-makers", ar: "المحللون والباحثون وصنّاع القرار العام" },
    capabilities: [
      c("Catalogue d'indicateurs avec métadonnées complètes", "Indicator catalogue with full metadata", "فهرس مؤشرات ببيانات وصفية كاملة", "live"),
      c("Inspection des sources et méthodologies", "Source and methodology inspection", "فحص المصادر والمنهجيات", "live"),
      c("Tableau de bord des émissions (54 pays africains, données sourcées)", "Emissions dashboard (54 African countries, sourced data)", "لوحة الانبعاثات (54 بلدًا أفريقيًا، بيانات موثَّقة المصدر)", "live"),
      c("Carte choroplèthe de l'Afrique, comparaisons et export CSV", "Choropleth map of Africa, comparisons and CSV export", "خريطة أفريقيا الملوّنة حسب القيم، مقارنات وتصدير CSV", "live"),
      c("Indicateurs territoriaux du Tchad (pluie, température, végétation)", "Chad territorial indicators (rainfall, temperature, vegetation)", "المؤشرات الإقليمية لتشاد (الأمطار، الحرارة، الغطاء النباتي)", "planned"),
      c("Cartes interactives haute résolution (MapLibre)", "High-resolution interactive maps (MapLibre)", "خرائط تفاعلية عالية الدقة (MapLibre)", "planned"),
    ],
  },
  {
    id: "formation", route: "formation", index: "02", tone: "vegetation",
    name: { fr: "AGAC Formation", en: "AGAC Learning", ar: "AGAC Learning" },
    tagline: { fr: "Éducation climatique et renforcement des capacités", en: "Climate education & capacity development", ar: "التعليم المناخي وتنمية القدرات" },
    summary: {
      fr: "Parcours d'apprentissage, cohortes et ressources conçus pour le mobile et les connexions à faible débit.",
      en: "Learning pathways, cohorts and resources designed for mobile and low-bandwidth connections.", ar: "مسارات تعلّم ودفعات وموارد مصمَّمة للهاتف المحمول والاتصال الضعيف.",
    },
    status: "preview", phase: { fr: "Phase 4 → V2", en: "Phase 4 → V2", ar: "المرحلة 4 ← V2" },
    users: { fr: "Jeunes leaders, apprenants, formateurs", en: "Young leaders, learners, trainers", ar: "القادة الشباب والمتعلمون والمدرّبون" },
    capabilities: [
      c("Catalogue de cours bilingue", "Bilingual course catalogue", "فهرس دورات ثنائي اللغة", "live"),
      c("Inscription et suivi de progression (déclaratif)", "Enrolment and progress tracking (self-recorded)", "التسجيل وتتبّع التقدّم (مُسجَّل ذاتيًا)", "live"),
      c("Quiz par module, corrigés côté serveur", "Module quizzes, marked on the server", "اختبارات لكل وحدة، تُصحَّح على الخادم", "live"),
      c("Parcours et évaluations avancées", "Pathways and advanced assessments", "مسارات وتقييمات متقدمة", "planned"),
      c("Gestion des cohortes", "Cohort management", "إدارة الدفعات", "planned"),
      c("Ressources téléchargeables hors ligne", "Offline-ready downloadable resources", "موارد قابلة للتنزيل للاستخدام دون اتصال", "planned"),
      c("Certificats délivrés sur achèvement vérifié, vérifiables en ligne", "Certificates issued on verified completion, verifiable online", "شهادات تُمنح عند الإتمام المُتحقَّق منه، ويمكن التحقق منها عبر الإنترنت", "live"),
    ],
  },
  {
    id: "datalab", route: "datalab", index: "03", tone: "canopy",
    name: { fr: "AGAC Data Lab", en: "AGAC Data Lab", ar: "AGAC Data Lab" },
    tagline: { fr: "Recherche, connaissances et politiques publiques", en: "Research, knowledge & policy intelligence", ar: "البحث والمعرفة وذكاء السياسات" },
    summary: {
      fr: "Bibliothèque de recherche, notes de politique et analyses de gouvernance climatique, chaque document étant sourcé et daté.",
      en: "A research library, policy briefs and climate governance analysis, with every document sourced and dated.", ar: "مكتبة بحثية وموجزات سياسات وتحليلات للحوكمة المناخية، وكل وثيقة موثَّقة المصدر ومؤرَّخة.",
    },
    status: "preview", phase: { fr: "Phase 4 → V2", en: "Phase 4 → V2", ar: "المرحلة 4 ← V2" },
    users: { fr: "Chercheurs, analystes, décideurs", en: "Researchers, analysts, decision-makers", ar: "الباحثون والمحللون وصنّاع القرار" },
    capabilities: [
      c("Bibliothèque de publications avec métadonnées vérifiées", "Publications library with verified metadata", "مكتبة منشورات ببيانات وصفية مُتحقَّق منها", "live"),
      c("Recherche et filtres (type, thème, géographie, langue)", "Search and filters (type, theme, geography, language)", "البحث والمرشّحات (النوع، الموضوع، النطاق الجغرافي، اللغة)", "live"),
      c("Collections thématiques et références croisées", "Thematic collections and cross-references", "مجموعات موضوعية وإحالات متقاطعة", "planned"),
      c("Assistant documentaire IA, avec citations (membres connectés)", "AI document assistant with citations (signed-in members)", "مساعد وثائق بالذكاء الاصطناعي مع ذكر المصادر (للأعضاء المسجّلين)", "preview"),
    ],
  },
  {
    id: "connect", route: "connect", index: "04", tone: "forest",
    name: { fr: "AGAC Connect", en: "AGAC Connect", ar: "AGAC Connect" },
    tagline: { fr: "Réseau panafricain de leadership climatique", en: "Pan-African climate leadership network", ar: "شبكة أفريقية للقيادة المناخية" },
    summary: {
      fr: "Profils professionnels, annuaire d'experts, alumni et communautés thématiques, avec une maîtrise complète de la confidentialité.",
      en: "Professional profiles, an expert directory, alumni and thematic communities, with full control over privacy.", ar: "ملفات مهنية ودليل للخبراء وخريجون ومجتمعات موضوعية، مع تحكّم كامل في الخصوصية.",
    },
    status: "preview", phase: { fr: "Phase 5 → V2", en: "Phase 5 → V2", ar: "المرحلة 5 ← V2" },
    users: { fr: "Jeunes leaders, experts, alumni, mentors", en: "Young leaders, experts, alumni, mentors", ar: "القادة الشباب والخبراء والخريجون والمرشدون" },
    capabilities: [
      c("Profils et annuaire avec consentement (badge expert vérifié par l'équipe)", "Consent-based profiles and directory (expert badge verified by the team)", "ملفات ودليل قائمان على الموافقة (شارة الخبير يتحقق منها الفريق)", "live"),
      c("Communautés thématiques modérées (adhésion, discussions, signalements)", "Moderated thematic communities (membership, discussions, reports)", "مجتمعات موضوعية خاضعة للإشراف (عضوية، نقاشات، بلاغات)", "live"),
      c("Réseau des alumni AGAC", "AGAC alumni network", "شبكة خريجي AGAC", "planned"),
      c("Mentorat et messagerie avec consentement", "Mentorship and consent-based messaging", "إرشاد ومراسلة قائمة على الموافقة", "planned"),
    ],
  },
  {
    id: "innovation", route: "innovation", index: "05", tone: "climate",
    name: { fr: "Innovation & Opportunités", en: "Innovation & Opportunities", ar: "الابتكار والفرص" },
    tagline: { fr: "Découverte d'opportunités et mise en relation", en: "Opportunity discovery & connection", ar: "اكتشاف الفرص والتواصل" },
    summary: {
      fr: "Appels à projets, bourses, programmes et assistance technique. Un espace pour repérer les opportunités et se mettre en relation. Ce n'est pas un fonds.",
      en: "Calls for projects, scholarships, programmes and technical assistance. A place to find opportunities and make connections. It is not a fund.", ar: "دعوات لتقديم المشاريع ومنح دراسية وبرامج ومساعدة تقنية. مكان لاكتشاف الفرص وبناء العلاقات. وليس صندوقًا تمويليًا.",
    },
    status: "preview", phase: { fr: "Phase 6 → V2", en: "Phase 6 → V2", ar: "المرحلة 6 ← V2" },
    users: { fr: "Innovateurs, porteurs de projets, institutions", en: "Innovators, project leads, institutions", ar: "المبتكرون وحاملو المشاريع والمؤسسات" },
    capabilities: [
      c("Annuaire d'opportunités vérifiées (page officielle contrôlée)", "Directory of verified opportunities (official page checked)", "دليل فرص مُتحقَّق منها (مع فحص الصفحة الرسمية)", "live"),
      c("Appels à projets, prix et bourses, avec dates limites et favoris", "Calls, awards and scholarships, with deadlines and saved items", "دعوات وجوائز ومنح دراسية، مع آجال ومفضّلات", "live"),
      c("Vitrine de projets", "Project showcase", "واجهة عرض المشاريع", "planned"),
      c("Mise en relation institutionnelle", "Institutional matchmaking", "ربط مؤسسي", "planned"),
    ],
  },
];

export const CHAIN: L[] = [
  { fr: "Données", en: "Evidence", ar: "الأدلة" },
  { fr: "Connaissances", en: "Knowledge", ar: "المعرفة" },
  { fr: "Compétences", en: "Skills", ar: "المهارات" },
  { fr: "Leadership", en: "Leadership", ar: "القيادة" },
  { fr: "Collaboration", en: "Collaboration", ar: "التعاون" },
  { fr: "Solutions", en: "Solutions", ar: "الحلول" },
  { fr: "Impact", en: "Impact", ar: "الأثر" },
];
