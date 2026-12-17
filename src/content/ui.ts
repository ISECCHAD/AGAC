import type { L } from "@/i18n/locale";
import type { RouteKey } from "@/i18n/routes";

/** Primary navigation — order follows the product IA (spec §6). */
export const NAV: { key: RouteKey; label: L }[] = [
  { key: "home", label: { fr: "Accueil", en: "Home", ar: "الرئيسية" } },
  { key: "about", label: { fr: "À propos", en: "About AGAC", ar: "عن AGAC" } },
  { key: "intelligence", label: { fr: "Intelligence climatique", en: "Climate Intelligence", ar: "الذكاء المناخي" } },
  { key: "formation", label: { fr: "AGAC Formation", en: "AGAC Learning", ar: "AGAC Learning" } },
  { key: "datalab", label: { fr: "Data Lab", en: "Data Lab", ar: "مختبر البيانات" } },
  { key: "connect", label: { fr: "AGAC Connect", en: "AGAC Connect", ar: "AGAC Connect" } },
  { key: "innovation", label: { fr: "Innovations & Opportunités", en: "Innovations & Opportunities", ar: "الابتكارات والفرص" } },
  { key: "partners", label: { fr: "Partenaires", en: "Partners", ar: "الشركاء" } },
  { key: "news", label: { fr: "Actualités", en: "News & Insights", ar: "أخبار وتحليلات" } },
  { key: "contact", label: { fr: "Contact", en: "Contact", ar: "اتصل بنا" } },
];

export const UI = {
  skip: { fr: "Aller au contenu principal", en: "Skip to main content", ar: "انتقل إلى المحتوى الرئيسي" },
  menu: { fr: "Menu", en: "Menu", ar: "القائمة" },
  close: { fr: "Fermer", en: "Close", ar: "إغلاق" },
  signIn: { fr: "Se connecter", en: "Sign in", ar: "تسجيل الدخول" },
  signUp: { fr: "Créer un compte", en: "Create an account", ar: "إنشاء حساب" },
  explore: { fr: "Explorer l'infrastructure", en: "Explore the infrastructure", ar: "استكشف البنية التحتية" },
  discoverAgac: { fr: "Découvrir l'AGAC", en: "Discover AGAC", ar: "اكتشف AGAC" },
  search: { fr: "Rechercher", en: "Search", ar: "بحث" },
  searchPlaceholder: { fr: "Formations, documents, partenaires, pages…", en: "Courses, documents, partners, pages…", ar: "دورات، وثائق، شركاء، صفحات…" },
  searchEmpty: { fr: "Aucun résultat publié pour cette recherche.", en: "No published results for this search.", ar: "لا توجد نتائج منشورة لهذا البحث." },
  searchScope: {
    fr: "La recherche couvre les pages, indicateurs, partenaires, formations, documents, articles, opportunités et communautés publiés, ainsi que les profils de l'annuaire visibles pour vous.",
    en: "Search covers published pages, indicators, partners, courses, documents, articles, opportunities and communities, plus the directory profiles visible to you.", ar: "يشمل البحث الصفحات والمؤشرات والشركاء والدورات والوثائق والمقالات والفرص والمجتمعات المنشورة، إضافة إلى ملفات الدليل المتاحة لك.",
  },
  language: { fr: "Langue", en: "Language", ar: "اللغة" },
  primaryNav: { fr: "Navigation principale", en: "Main navigation", ar: "التنقل الرئيسي" },
  learnMore: { fr: "En savoir plus", en: "Learn more", ar: "اعرف المزيد" },
  viewAll: { fr: "Tout voir", en: "View all", ar: "عرض الكل" },
  back: { fr: "Retour", en: "Back", ar: "رجوع" },
  status: { fr: "Statut", en: "Status", ar: "الحالة" },
  phase: { fr: "Phase", en: "Phase", ar: "المرحلة" },
  signature: {
    fr: "Réinventer la gouvernance climatique. Donner à la jeunesse africaine les moyens de transformer les systèmes.",
    en: "Reimagining Climate Governance. Empowering Africa's Next Generation.", ar: "إعادة تصوّر الحوكمة المناخية. تمكين الجيل القادم في أفريقيا.",
  },
  positioning: {
    fr: "Une infrastructure panafricaine d'intelligence climatique, de gouvernance et de transformation des systèmes.",
    en: "A Pan-African Climate Intelligence & Governance Infrastructure.", ar: "بنية أفريقية للذكاء والحوكمة المناخية.",
  },
  institution: { fr: "Académie de Gouvernance et d'Activisme Climatique", en: "Académie de Gouvernance et d'Activisme Climatique", ar: "أكاديمية الحوكمة والنضال المناخي" },
  footerPlatform: { fr: "Infrastructure", en: "Infrastructure", ar: "البنية التحتية" },
  footerInstitution: { fr: "Institution", en: "Institution", ar: "المؤسسة" },
  footerResources: { fr: "Ressources", en: "Resources", ar: "الموارد" },
  footerTransparency: {
    fr: "Les fonctionnalités marquées « Prévu » ou « En développement » ne sont pas encore opérationnelles. Aucune donnée climatique n'est affichée tant qu'une source validée n'est pas connectée.",
    en: "Features marked “Planned” or “In development” are not yet operational. No climate data is displayed until a validated source is connected.", ar: "الميزات الموسومة «مُخطَّط» أو «قيد التطوير» ليست عاملة بعد. لا تُعرض أي بيانات مناخية قبل ربط مصدر معتمد.",
  },
  designSystem: { fr: "Système de design", en: "Design system", ar: "نظام التصميم" },
  rights: { fr: "Tous droits réservés.", en: "All rights reserved.", ar: "جميع الحقوق محفوظة." },
} satisfies Record<string, L>;

export type FeatureStatus = "live" | "preview" | "inDevelopment" | "planned" | "unavailable";
export const STATUS_LABEL: Record<FeatureStatus, L> = {
  live: { fr: "Opérationnel", en: "Live", ar: "متاح" },
  preview: { fr: "Aperçu", en: "Preview", ar: "معاينة" },
  inDevelopment: { fr: "En développement", en: "In development", ar: "قيد التطوير" },
  planned: { fr: "Prévu", en: "Planned", ar: "مُخطَّط" },
  unavailable: { fr: "Indisponible", en: "Unavailable", ar: "غير متاح" },
};
