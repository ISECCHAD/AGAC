import type { L } from "@/i18n/locale";
import type { RouteKey } from "@/i18n/routes";
import type { FeatureStatus } from "./ui";

export type Capability = { label: L; status: FeatureStatus };
export type PillarId = "intelligence" | "formation" | "datalab" | "connect" | "innovation";
export type Pillar = {
  id: PillarId;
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
      c("Indicateurs territoriaux du Tchad (pluie, température, végétation, sécheresse, inondations, terres)", "Chad territorial indicators (rainfall, temperature, vegetation, drought, floods, land)", "المؤشرات الإقليمية لتشاد (الأمطار، الحرارة، الغطاء النباتي)", "planned"),
      c("Carte interactive du Tchad : 23 provinces, lac Tchad et cours d'eau (données ouvertes)", "Interactive map of Chad: 23 provinces, Lake Chad and rivers (open data)", "خريطة تفاعلية لتشاد: 23 ولاية وبحيرة تشاد والأنهار (بيانات مفتوحة)", "live"),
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
      c("Recherche et filtres (type, thème, pays ou région, langue, année, institution ou auteur)", "Search and filters (type, theme, country or region, language, year, institution or author)", "البحث والمرشّحات (النوع، الموضوع، البلد أو المنطقة، اللغة، السنة، المؤسسة أو المؤلف)", "live"),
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
      c("AGAC AI Policy Engine : analyse des négociations et des politiques climatiques", "AGAC AI Policy Engine: analysis of climate negotiations and policies", "AGAC AI Policy Engine: تحليل المفاوضات والسياسات المناخية", "planned"),
      c("Digital Twin for Climate and Youth in Africa : simulation de scénarios et de politiques", "Digital Twin for Climate and Youth in Africa: scenario and policy simulation", "Digital Twin for Climate and Youth in Africa: محاكاة السيناريوهات والسياسات", "planned"),
      c("Digital Identity Framework : attestations numériques des compétences de leadership", "Digital Identity Framework: digital credentials for leadership competencies", "Digital Identity Framework: شهادات رقمية لكفاءات القيادة", "planned"),
      c("AGAC Diplomatic Corps : préparation de jeunes négociateurs africains", "AGAC Diplomatic Corps: preparing young African negotiators", "AGAC Diplomatic Corps: إعداد مفاوضين أفارقة شباب", "planned"),
    ],
  },
  {
    id: "innovation", route: "innovation", index: "05", tone: "climate",
    name: { fr: "AGAC Innovations, Opportunities and Market Place", en: "AGAC Innovations, Opportunities and Market Place", ar: "AGAC Innovations, Opportunities and Market Place" },
    tagline: { fr: "Mécanisme de financement", en: "Financing mechanism", ar: "آلية التمويل" },
    summary: {
      fr: "Un dispositif décentralisé de soutien aux solutions climatiques portées par les jeunes, qui associe micro-subventions, financement catalytique et une place de marché de l'innovation. Il permet aux solutions nées sur le terrain de passer de l'idée à la mise en œuvre, puis à l'échelle.",
      en: "A decentralised support system for youth-led climate solutions, combining micro-grants, catalytic financing and an innovation marketplace. It ensures that locally generated solutions can move from ideation to implementation and scale.",
      ar: "منظومة دعم لا مركزية للحلول المناخية التي يقودها الشباب، تجمع بين المنح الصغيرة والتمويل التحفيزي وسوقٍ للابتكار. وهي تتيح للحلول النابعة من الميدان أن تنتقل من الفكرة إلى التنفيذ ثم إلى التوسّع.",
    },
    status: "preview", phase: { fr: "Phase 6 → V2", en: "Phase 6 → V2", ar: "المرحلة 6 ← V2" },
    users: { fr: "Jeunes innovateurs, porteurs de projets, institutions", en: "Young innovators, project leads, institutions", ar: "المبتكرون الشباب وحاملو المشاريع والمؤسسات" },
    capabilities: [
      c("Marketplace : annuaire d'opportunités vérifiées (page officielle contrôlée)", "Marketplace: directory of verified opportunities (official page checked)", "السوق: دليل فرص مُتحقَّق منها (مع فحص الصفحة الرسمية)", "live"),
      c("Marketplace : appels à projets, prix et bourses, avec dates limites et favoris", "Marketplace: calls, awards and scholarships, with deadlines and saved items", "السوق: دعوات وجوائز ومنح دراسية، مع آجال ومفضّلات", "live"),
      c("Climate Solutions Lab : suivi des projets climatiques portés par des jeunes (proposés, en cours, achevés ; résultats vérifiés séparés)", "Climate Solutions Lab: tracker of youth-led climate projects (proposed, active, completed; verified results kept apart)", "مختبر الحلول المناخية: متابعة المشاريع المناخية التي يقودها الشباب (مقترحة، قيد التنفيذ، مكتملة؛ مع فصل النتائج المُتحقَّق منها)", "preview"),
      c("Financement : micro-subventions pour tester des solutions locales", "Financing: micro-grants to test local solutions", "التمويل: منح صغيرة لاختبار الحلول المحلية", "planned"),
      c("Financement : financement catalytique pour la mise en œuvre et le passage à l'échelle", "Financing: catalytic financing for implementation and scale", "التمويل: تمويل تحفيزي للتنفيذ والتوسّع", "planned"),
      c("Mise en relation avec les institutions et partenaires de développement", "Matchmaking with institutions and development partners", "الربط مع المؤسسات وشركاء التنمية", "planned"),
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

/**
 * The integrated architecture: five components forming a closed loop, from evidence to impact.
 * Each component names the spaces of the platform that carry it today.
 */
export type Component = { n: string; name: L; body: L; spaces: PillarId[] };

export const ARCHITECTURE = {
  title: { fr: "Une architecture intégrée, de la donnée à l'impact", en: "An integrated architecture, from evidence to impact", ar: "بنية متكاملة، من الأدلة إلى الأثر" },
  lead: {
    fr: "L'AGAC n'innove pas en ajoutant des activités. Elle reconfigure l'architecture de gouvernance de l'action climatique portée par les jeunes : un système en boucle fermée où chaque composante renforce la suivante.",
    en: "AGAC is innovative not because it adds new activities, but because it reconfigures the governance architecture of youth-led climate action: a closed-loop system in which each component strengthens the next.",
    ar: "لا تبتكر AGAC بإضافة أنشطة جديدة، بل بإعادة تشكيل بنية الحوكمة في العمل المناخي الذي يقوده الشباب: منظومة حلقية مغلقة يعزّز فيها كل مكوّن المكوّنَ الذي يليه.",
  },
  closing: {
    fr: "Cette architecture répond à la fragmentation structurelle qui limite aujourd'hui l'efficacité de l'engagement climatique des jeunes en Afrique.",
    en: "This integrated architecture addresses the structural fragmentation that currently limits the effectiveness of youth climate engagement across Africa.",
    ar: "تعالج هذه البنية المتكاملة التشتّت البنيوي الذي يحدّ اليوم من فعالية الانخراط المناخي للشباب في أفريقيا.",
  },
  loopBack: {
    fr: "Les solutions financées produisent de nouvelles données, et la boucle recommence.",
    en: "Funded solutions generate new evidence, and the loop starts again.",
    ar: "تُنتج الحلول المموَّلة أدلة جديدة، فتبدأ الحلقة من جديد.",
  },
  components: [
    {
      n: "1", spaces: ["intelligence", "datalab"],
      name: { fr: "Systèmes de données", en: "Data systems", ar: "أنظمة البيانات" },
      body: {
        fr: "Produire et structurer des données climatiques locales pour éclairer la conception des politiques et la prise de décision.",
        en: "Generate and structure localised climate evidence to inform policy design and decision-making.",
        ar: "إنتاج أدلة مناخية محلية وهيكلتها لتوجيه تصميم السياسات وصنع القرار.",
      },
    },
    {
      n: "2", spaces: ["formation"],
      name: { fr: "Renforcement des capacités", en: "Capacity building", ar: "بناء القدرات" },
      body: {
        fr: "Transformer les connaissances en compétences de leadership et en préparation institutionnelle chez les jeunes acteurs.",
        en: "Translate knowledge into leadership skills and institutional readiness among young actors.",
        ar: "تحويل المعرفة إلى مهارات قيادية وجاهزية مؤسسية لدى الفاعلين الشباب.",
      },
    },
    {
      n: "3", spaces: ["connect"],
      name: { fr: "Infrastructures de réseau", en: "Network infrastructure", ar: "البنى الشبكية" },
      body: {
        fr: "Coordonner les acteurs et favoriser la collaboration entre jeunes, institutions et partenaires de développement.",
        en: "Enable coordination across stakeholders and foster collaboration between youth, institutions and development partners.",
        ar: "تمكين التنسيق بين الأطراف وتعزيز التعاون بين الشباب والمؤسسات وشركاء التنمية.",
      },
    },
    {
      n: "4", spaces: ["innovation"],
      name: { fr: "Écosystèmes d'innovation", en: "Innovation ecosystems", ar: "منظومات الابتكار" },
      body: {
        fr: "Soutenir l'émergence et l'expérimentation de solutions climatiques adaptées à chaque contexte.",
        en: "Support the emergence and testing of context-specific climate solutions.",
        ar: "دعم نشوء حلول مناخية ملائمة لكل سياق واختبارها.",
      },
    },
    {
      n: "5", spaces: ["innovation"],
      name: { fr: "Mécanismes de financement", en: "Financing mechanisms", ar: "آليات التمويل" },
      body: {
        fr: "Permettre aux solutions viables de passer de l'idée à la mise en œuvre, puis à l'échelle, de façon durable.",
        en: "Ensure that viable solutions can move from ideation to implementation and scale sustainably.",
        ar: "ضمان انتقال الحلول القابلة للتطبيق من الفكرة إلى التنفيذ ثم إلى التوسّع بشكل مستدام.",
      },
    },
  ] satisfies Component[],
};
