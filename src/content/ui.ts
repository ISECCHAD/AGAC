import type { L } from "@/i18n/locale";
import type { RouteKey } from "@/i18n/routes";

/** Primary navigation — order follows the product IA (spec §6). */
export const NAV: { key: RouteKey; label: L }[] = [
  { key: "home", label: { fr: "Accueil", en: "Home" } },
  { key: "about", label: { fr: "À propos", en: "About AGAC" } },
  { key: "intelligence", label: { fr: "Intelligence climatique", en: "Climate Intelligence" } },
  { key: "formation", label: { fr: "AGAC Formation", en: "AGAC Learning" } },
  { key: "datalab", label: { fr: "Data Lab", en: "Data Lab" } },
  { key: "connect", label: { fr: "AGAC Connect", en: "AGAC Connect" } },
  { key: "innovation", label: { fr: "Innovation & Opportunités", en: "Innovation & Opportunities" } },
  { key: "partners", label: { fr: "Partenaires", en: "Partners" } },
  { key: "news", label: { fr: "Actualités", en: "News & Insights" } },
  { key: "contact", label: { fr: "Contact", en: "Contact" } },
];

export const UI = {
  skip: { fr: "Aller au contenu principal", en: "Skip to main content" },
  menu: { fr: "Menu", en: "Menu" },
  close: { fr: "Fermer", en: "Close" },
  signIn: { fr: "Se connecter", en: "Sign in" },
  signUp: { fr: "Créer un compte", en: "Create an account" },
  explore: { fr: "Explorer la plateforme", en: "Explore the platform" },
  discoverAgac: { fr: "Découvrir l'AGAC", en: "Discover AGAC" },
  search: { fr: "Rechercher", en: "Search" },
  searchPlaceholder: { fr: "Formations, documents, partenaires, pages…", en: "Courses, documents, partners, pages…" },
  searchEmpty: { fr: "Aucun résultat publié pour cette recherche.", en: "No published results for this search." },
  searchScope: {
    fr: "La recherche couvre les pages, indicateurs, partenaires, formations, documents, articles, opportunités et communautés publiés, ainsi que les profils de l'annuaire visibles pour vous.",
    en: "Search covers published pages, indicators, partners, courses, documents, articles, opportunities and communities, plus the directory profiles visible to you.",
  },
  language: { fr: "Langue", en: "Language" },
  primaryNav: { fr: "Navigation principale", en: "Main navigation" },
  learnMore: { fr: "En savoir plus", en: "Learn more" },
  viewAll: { fr: "Tout voir", en: "View all" },
  back: { fr: "Retour", en: "Back" },
  status: { fr: "Statut", en: "Status" },
  phase: { fr: "Phase", en: "Phase" },
  signature: {
    fr: "Réinventer la gouvernance climatique. Donner à la jeunesse africaine les moyens de transformer les systèmes.",
    en: "Reimagining Climate Governance. Empowering Africa's Next Generation.",
  },
  positioning: {
    fr: "Une infrastructure panafricaine d'intelligence climatique, de gouvernance et de transformation des systèmes.",
    en: "A Pan-African Climate Intelligence & Governance Infrastructure.",
  },
  institution: { fr: "Académie de Gouvernance et d'Activisme Climatique", en: "Academy of Climate Governance and Activism" },
  footerPlatform: { fr: "Plateforme", en: "Platform" },
  footerInstitution: { fr: "Institution", en: "Institution" },
  footerResources: { fr: "Ressources", en: "Resources" },
  footerTransparency: {
    fr: "Les fonctionnalités marquées « Prévu » ou « En développement » ne sont pas encore opérationnelles. Aucune donnée climatique n'est affichée tant qu'une source validée n'est pas connectée.",
    en: "Features marked “Planned” or “In development” are not yet operational. No climate data is displayed until a validated source is connected.",
  },
  designSystem: { fr: "Système de design", en: "Design system" },
  rights: { fr: "Tous droits réservés.", en: "All rights reserved." },
} satisfies Record<string, L>;

export type FeatureStatus = "live" | "preview" | "inDevelopment" | "planned" | "unavailable";
export const STATUS_LABEL: Record<FeatureStatus, L> = {
  live: { fr: "Opérationnel", en: "Live" },
  preview: { fr: "Aperçu", en: "Preview" },
  inDevelopment: { fr: "En développement", en: "In development" },
  planned: { fr: "Prévu", en: "Planned" },
  unavailable: { fr: "Indisponible", en: "Unavailable" },
};
