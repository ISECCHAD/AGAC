import type { Locale } from "@/i18n/locale";
import type { L } from "@/i18n/locale";

export type ArticleCategory = "news" | "announcement" | "research" | "policy" | "programme" | "expert" | "event";
export const ARTICLE_CATEGORY: Record<ArticleCategory, L> = {
  news: { fr: "Actualités", en: "News", ar: "أخبار" },
  announcement: { fr: "Annonces institutionnelles", en: "Institutional announcements", ar: "إعلانات مؤسسية" },
  research: { fr: "Analyses de recherche", en: "Research insights", ar: "إضاءات بحثية" },
  policy: { fr: "Politiques climatiques", en: "Climate policy analysis", ar: "تحليل السياسات المناخية" },
  programme: { fr: "Programmes", en: "Programme updates", ar: "مستجدات البرامج" },
  expert: { fr: "Contributions d'experts", en: "Expert contributions", ar: "مساهمات الخبراء" },
  event: { fr: "Événements", en: "Events", ar: "فعاليات" },
};

export type PublicationType = "report" | "policy_brief" | "strategic_note" | "research_article" | "working_paper" | "guide" | "other"
  | "technical_paper" | "climate_assessment" | "environmental_study" | "institutional_report" | "youth_consultation" | "open_educational_resource";
/** Document types, in the order shown in lists (the database enum order does not matter). */
export const PUBLICATION_TYPE: Record<PublicationType, L> = {
  report: { fr: "Rapport", en: "Report", ar: "تقرير" },
  policy_brief: { fr: "Note de politique", en: "Policy brief", ar: "موجز سياسات" },
  technical_paper: { fr: "Document technique", en: "Technical paper", ar: "ورقة تقنية" },
  climate_assessment: { fr: "Évaluation climatique", en: "Climate assessment", ar: "تقييم مناخي" },
  environmental_study: { fr: "Étude environnementale", en: "Environmental study", ar: "دراسة بيئية" },
  working_paper: { fr: "Document de travail", en: "Working paper", ar: "ورقة عمل" },
  institutional_report: { fr: "Rapport institutionnel", en: "Institutional report", ar: "تقرير مؤسسي" },
  youth_consultation: { fr: "Rapport de consultation des jeunes", en: "Youth consultation report", ar: "تقرير استشارة الشباب" },
  research_article: { fr: "Article scientifique", en: "Scientific article", ar: "مقال علمي" },
  open_educational_resource: { fr: "Ressource éducative libre", en: "Open educational resource", ar: "مورد تعليمي مفتوح" },
  strategic_note: { fr: "Note stratégique", en: "Strategic note", ar: "مذكرة استراتيجية" },
  guide: { fr: "Guide", en: "Guide", ar: "دليل" },
  other: { fr: "Autre", en: "Other", ar: "أخرى" },
};

/** Suggested themes (free tags are allowed; these keep the taxonomy consistent). */
export const THEMES: Record<string, L> = {
  gouvernance: { fr: "Gouvernance climatique", en: "Climate governance", ar: "الحوكمة المناخية" },
  adaptation: { fr: "Adaptation", en: "Adaptation", ar: "التكيّف" },
  attenuation: { fr: "Atténuation", en: "Mitigation", ar: "التخفيف" },
  eau: { fr: "Eau", en: "Water", ar: "المياه" },
  agriculture: { fr: "Agriculture et sécurité alimentaire", en: "Agriculture and food security", ar: "الزراعة والأمن الغذائي" },
  finance: { fr: "Finance climat", en: "Climate finance", ar: "التمويل المناخي" },
  jeunesse: { fr: "Jeunesse et participation", en: "Youth and participation", ar: "الشباب والمشاركة" },
  migration: { fr: "Climat et mobilité", en: "Climate and mobility", ar: "المناخ والتنقل" },
  justice: { fr: "Justice climatique", en: "Climate justice", ar: "العدالة المناخية" },
  donnees: { fr: "Données et observation", en: "Data and observation", ar: "البيانات والرصد" },
};

export const GEO: Record<string, L> = {
  TD: { fr: "Tchad", en: "Chad", ar: "تشاد" },
  lake_chad_basin: { fr: "Bassin du lac Tchad", en: "Lake Chad basin", ar: "حوض بحيرة تشاد" },
  CM: { fr: "Cameroun", en: "Cameroon", ar: "الكاميرون" },
  NE: { fr: "Niger", en: "Niger", ar: "النيجر" },
  NG: { fr: "Nigeria", en: "Nigeria", ar: "نيجيريا" },
  CF: { fr: "République centrafricaine", en: "Central African Republic", ar: "جمهورية أفريقيا الوسطى" },
  SD: { fr: "Soudan", en: "Sudan", ar: "السودان" },
  sahel: { fr: "Sahel", en: "Sahel", ar: "الساحل" },
  francophone: { fr: "Afrique francophone", en: "Francophone Africa", ar: "أفريقيا الناطقة بالفرنسية" },
  africa: { fr: "Afrique", en: "Africa", ar: "أفريقيا" },
  global: { fr: "Mondial", en: "Global", ar: "عالمي" },
};
export const LANG_NAME: Record<string, L> = {
  fr: { fr: "Français", en: "French", ar: "الفرنسية" }, en: { fr: "Anglais", en: "English", ar: "الإنجليزية" }, ar: { fr: "Arabe", en: "Arabic", ar: "العربية" },
  pt: { fr: "Portugais", en: "Portuguese", ar: "البرتغالية" }, es: { fr: "Espagnol", en: "Spanish", ar: "الإسبانية" },
};
export const labelOf = (map: Record<string, L>, key: string, lang: Locale) => map[key]?.[lang] ?? key;

// ---------- AGAC Formation ----------
export type CourseLevel = "introductory" | "intermediate" | "advanced";
export const COURSE_LEVEL: Record<CourseLevel, L> = {
  introductory: { fr: "Initiation", en: "Introductory", ar: "تمهيدي" },
  intermediate: { fr: "Intermédiaire", en: "Intermediate", ar: "متوسط" },
  advanced: { fr: "Avancé", en: "Advanced", ar: "متقدم" },
};
export type CourseFormat = "self_paced" | "cohort" | "in_person" | "hybrid";
export const COURSE_FORMAT: Record<CourseFormat, L> = {
  self_paced: { fr: "En ligne, à son rythme", en: "Online, self-paced", ar: "عن بُعد، بالوتيرة الذاتية" },
  cohort: { fr: "En ligne, en cohorte", en: "Online, cohort-based", ar: "عن بُعد، ضمن دفعة" },
  in_person: { fr: "En présentiel", en: "In person", ar: "حضوري" },
  hybrid: { fr: "Hybride", en: "Hybrid", ar: "هجين" },
};

// ---------- Innovation & Opportunities ----------
export type OpportunityKind = "call_for_projects" | "grant" | "scholarship" | "fellowship" | "training" | "award" | "technical_assistance" | "event";
export const OPP_KIND: Record<OpportunityKind, L> = {
  call_for_projects: { fr: "Appel à projets", en: "Call for projects", ar: "دعوة لتقديم مشاريع" },
  grant: { fr: "Subvention (organisme externe)", en: "Grant (external organisation)", ar: "منحة (من جهة خارجية)" },
  scholarship: { fr: "Bourse d'études", en: "Scholarship", ar: "منحة دراسية" },
  fellowship: { fr: "Programme de fellowship", en: "Fellowship", ar: "زمالة" },
  training: { fr: "Formation / renforcement de capacités", en: "Training / capacity building", ar: "تدريب / بناء القدرات" },
  award: { fr: "Prix / concours", en: "Award / competition", ar: "جائزة / مسابقة" },
  technical_assistance: { fr: "Assistance technique", en: "Technical assistance", ar: "مساعدة تقنية" },
  event: { fr: "Événement", en: "Event", ar: "فعالية" },
};
