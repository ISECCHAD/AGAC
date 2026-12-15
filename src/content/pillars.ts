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
  phase: string;
  users: L;
  capabilities: Capability[];
  /** Data-viz tone used for the pillar glyph */
  tone: "vegetation" | "water" | "climate" | "forest" | "canopy";
};

const c = (fr: string, en: string, status: FeatureStatus): Capability => ({ label: { fr, en }, status });

/** The five spaces of the AGAC Intelligence platform, in the order of the product brief. */
export const PILLARS: Pillar[] = [
  {
    id: "datalab", route: "datalab", index: "01", tone: "canopy",
    name: { fr: "Pôle de connaissances", en: "Knowledge Hub" },
    tagline: { fr: "Recherche, connaissances et politiques publiques", en: "Research, knowledge & policy intelligence" },
    summary: {
      fr: "Bibliothèque de recherche, notes de politique et analyses de gouvernance climatique, chaque document étant sourcé et daté.",
      en: "A research library, policy briefs and climate governance analysis, with every document sourced and dated.",
    },
    status: "preview", phase: "Phase 4 → V2",
    users: { fr: "Chercheurs, analystes, décideurs", en: "Researchers, analysts, decision-makers" },
    capabilities: [
      c("Bibliothèque de publications avec métadonnées vérifiées", "Publications library with verified metadata", "live"),
      c("Recherche et filtres (type, thème, géographie, langue)", "Search and filters (type, theme, geography, language)", "live"),
      c("Collections thématiques et références croisées", "Thematic collections and cross-references", "planned"),
      c("Assistant documentaire IA, avec citations (membres connectés)", "AI document assistant with citations (signed-in members)", "preview"),
    ],
  },
  {
    id: "intelligence", route: "intelligence", index: "02", tone: "water",
    name: { fr: "Intelligence climatique", en: "Climate Intelligence" },
    tagline: { fr: "Intelligence climatique et territoriale", en: "Climate & territorial intelligence" },
    summary: {
      fr: "Comprendre les réalités climatiques, les pressions environnementales et les dynamiques territoriales, en commençant par le Tchad.",
      en: "Understand climate realities, environmental pressures and territorial dynamics, starting with Chad.",
    },
    status: "preview", phase: "MVP → V2",
    users: { fr: "Analystes, chercheurs, décideurs publics", en: "Analysts, researchers, public decision-makers" },
    capabilities: [
      c("Catalogue d'indicateurs avec métadonnées complètes", "Indicator catalogue with full metadata", "live"),
      c("Inspection des sources et méthodologies", "Source and methodology inspection", "live"),
      c("Tableau de bord des émissions (54 pays africains, données sourcées)", "Emissions dashboard (54 African countries, sourced data)", "live"),
      c("Carte choroplèthe de l'Afrique, comparaisons et export CSV", "Choropleth map of Africa, comparisons and CSV export", "live"),
      c("Indicateurs territoriaux du Tchad (pluie, température, végétation)", "Chad territorial indicators (rainfall, temperature, vegetation)", "planned"),
      c("Cartes interactives haute résolution (MapLibre)", "High-resolution interactive maps (MapLibre)", "planned"),
    ],
  },
  {
    id: "connect", route: "connect", index: "03", tone: "forest",
    name: { fr: "Réseau panafricain des jeunes", en: "Pan-African Youth Network" },
    tagline: { fr: "Réseau panafricain de leadership climatique", en: "Pan-African climate leadership network" },
    summary: {
      fr: "Profils professionnels, annuaire d'experts, alumni et communautés thématiques, avec une maîtrise complète de la confidentialité.",
      en: "Professional profiles, an expert directory, alumni and thematic communities, with full control over privacy.",
    },
    status: "preview", phase: "Phase 5 → V2",
    users: { fr: "Jeunes leaders, experts, alumni, mentors", en: "Young leaders, experts, alumni, mentors" },
    capabilities: [
      c("Profils et annuaire avec consentement (badge expert vérifié par l'équipe)", "Consent-based profiles and directory (expert badge verified by the team)", "live"),
      c("Communautés thématiques modérées (adhésion, discussions, signalements)", "Moderated thematic communities (membership, discussions, reports)", "live"),
      c("Réseau des alumni AGAC", "AGAC alumni network", "planned"),
      c("Mentorat et messagerie avec consentement", "Mentorship and consent-based messaging", "planned"),
    ],
  },
  {
    id: "formation", route: "formation", index: "04", tone: "vegetation",
    name: { fr: "AGAC Academy", en: "AGAC Academy" },
    tagline: { fr: "Éducation climatique et renforcement des capacités", en: "Climate education & capacity development" },
    summary: {
      fr: "Parcours d'apprentissage, cohortes et ressources conçus pour le mobile et les connexions à faible débit.",
      en: "Learning pathways, cohorts and resources designed for mobile and low-bandwidth connections.",
    },
    status: "preview", phase: "Phase 4 → V2",
    users: { fr: "Jeunes leaders, apprenants, formateurs", en: "Young leaders, learners, trainers" },
    capabilities: [
      c("Catalogue de cours bilingue", "Bilingual course catalogue", "live"),
      c("Inscription et suivi de progression (déclaratif)", "Enrolment and progress tracking (self-recorded)", "live"),
      c("Quiz par module, corrigés côté serveur", "Module quizzes, marked on the server", "live"),
      c("Parcours et évaluations avancées", "Pathways and advanced assessments", "planned"),
      c("Gestion des cohortes", "Cohort management", "planned"),
      c("Ressources téléchargeables hors ligne", "Offline-ready downloadable resources", "planned"),
      c("Certificats délivrés sur achèvement vérifié, vérifiables en ligne", "Certificates issued on verified completion, verifiable online", "live"),
    ],
  },
  {
    id: "innovation", route: "innovation", index: "05", tone: "climate",
    name: { fr: "Innovation Lab", en: "Innovation Lab" },
    tagline: { fr: "Projets, entrepreneuriat vert et opportunités", en: "Projects, green entrepreneurship & opportunities" },
    summary: {
      fr: "Appels à projets, bourses, programmes et assistance technique. Un espace pour repérer les opportunités et se mettre en relation. Ce n'est pas un fonds.",
      en: "Calls for projects, scholarships, programmes and technical assistance. A place to find opportunities and make connections. It is not a fund.",
    },
    status: "preview", phase: "Phase 6 → V2",
    users: { fr: "Innovateurs, porteurs de projets, institutions", en: "Innovators, project leads, institutions" },
    capabilities: [
      c("Annuaire d'opportunités vérifiées (page officielle contrôlée)", "Directory of verified opportunities (official page checked)", "live"),
      c("Appels à projets, prix et bourses, avec dates limites et favoris", "Calls, awards and scholarships, with deadlines and saved items", "live"),
      c("Vitrine de projets", "Project showcase", "planned"),
      c("Mise en relation institutionnelle", "Institutional matchmaking", "planned"),
    ],
  },
];

export const CHAIN: L[] = [
  { fr: "Données", en: "Evidence" },
  { fr: "Connaissances", en: "Knowledge" },
  { fr: "Compétences", en: "Skills" },
  { fr: "Leadership", en: "Leadership" },
  { fr: "Collaboration", en: "Collaboration" },
  { fr: "Solutions", en: "Solutions" },
  { fr: "Impact", en: "Impact" },
];
