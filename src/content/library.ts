import type { L } from "@/i18n/locale";

export type ArticleCategory = "news" | "announcement" | "research" | "policy" | "programme" | "expert" | "event";
export const ARTICLE_CATEGORY: Record<ArticleCategory, L> = {
  news: { fr: "Actualités", en: "News" },
  announcement: { fr: "Annonces institutionnelles", en: "Institutional announcements" },
  research: { fr: "Analyses de recherche", en: "Research insights" },
  policy: { fr: "Politiques climatiques", en: "Climate policy analysis" },
  programme: { fr: "Programmes", en: "Programme updates" },
  expert: { fr: "Contributions d'experts", en: "Expert contributions" },
  event: { fr: "Événements", en: "Events" },
};

export type PublicationType = "report" | "policy_brief" | "strategic_note" | "research_article" | "working_paper" | "guide" | "other";
export const PUBLICATION_TYPE: Record<PublicationType, L> = {
  report: { fr: "Rapport", en: "Report" },
  policy_brief: { fr: "Note de politique", en: "Policy brief" },
  strategic_note: { fr: "Note stratégique", en: "Strategic note" },
  research_article: { fr: "Article de recherche", en: "Research article" },
  working_paper: { fr: "Document de travail", en: "Working paper" },
  guide: { fr: "Guide", en: "Guide" },
  other: { fr: "Autre", en: "Other" },
};

/** Suggested themes (free tags are allowed; these keep the taxonomy consistent). */
export const THEMES: Record<string, L> = {
  gouvernance: { fr: "Gouvernance climatique", en: "Climate governance" },
  adaptation: { fr: "Adaptation", en: "Adaptation" },
  attenuation: { fr: "Atténuation", en: "Mitigation" },
  eau: { fr: "Eau", en: "Water" },
  agriculture: { fr: "Agriculture et sécurité alimentaire", en: "Agriculture and food security" },
  finance: { fr: "Finance climat", en: "Climate finance" },
  jeunesse: { fr: "Jeunesse et participation", en: "Youth and participation" },
  migration: { fr: "Climat et mobilité", en: "Climate and mobility" },
  justice: { fr: "Justice climatique", en: "Climate justice" },
  donnees: { fr: "Données et observation", en: "Data and observation" },
};

export const GEO: Record<string, L> = {
  TD: { fr: "Tchad", en: "Chad" },
  sahel: { fr: "Sahel", en: "Sahel" },
  francophone: { fr: "Afrique francophone", en: "Francophone Africa" },
  africa: { fr: "Afrique", en: "Africa" },
  global: { fr: "Mondial", en: "Global" },
};
export const LANG_NAME: Record<string, L> = {
  fr: { fr: "Français", en: "French" }, en: { fr: "Anglais", en: "English" }, ar: { fr: "Arabe", en: "Arabic" },
  pt: { fr: "Portugais", en: "Portuguese" }, es: { fr: "Espagnol", en: "Spanish" },
};
export const labelOf = (map: Record<string, L>, key: string, lang: "fr" | "en") => map[key]?.[lang] ?? key;

// ---------- AGAC Formation ----------
export type CourseLevel = "introductory" | "intermediate" | "advanced";
export const COURSE_LEVEL: Record<CourseLevel, L> = {
  introductory: { fr: "Initiation", en: "Introductory" },
  intermediate: { fr: "Intermédiaire", en: "Intermediate" },
  advanced: { fr: "Avancé", en: "Advanced" },
};
export type CourseFormat = "self_paced" | "cohort" | "in_person" | "hybrid";
export const COURSE_FORMAT: Record<CourseFormat, L> = {
  self_paced: { fr: "En ligne, à son rythme", en: "Online, self-paced" },
  cohort: { fr: "En ligne, en cohorte", en: "Online, cohort-based" },
  in_person: { fr: "En présentiel", en: "In person" },
  hybrid: { fr: "Hybride", en: "Hybrid" },
};

// ---------- Innovation & Opportunities ----------
export type OpportunityKind = "call_for_projects" | "grant" | "scholarship" | "fellowship" | "training" | "award" | "technical_assistance" | "event";
export const OPP_KIND: Record<OpportunityKind, L> = {
  call_for_projects: { fr: "Appel à projets", en: "Call for projects" },
  grant: { fr: "Subvention (organisme externe)", en: "Grant (external organisation)" },
  scholarship: { fr: "Bourse d'études", en: "Scholarship" },
  fellowship: { fr: "Programme de fellowship", en: "Fellowship" },
  training: { fr: "Formation / renforcement de capacités", en: "Training / capacity building" },
  award: { fr: "Prix / concours", en: "Award / competition" },
  technical_assistance: { fr: "Assistance technique", en: "Technical assistance" },
  event: { fr: "Événement", en: "Event" },
};
