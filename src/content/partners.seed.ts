import type { L } from "@/i18n/locale";

/* ---------------------------------------------------------------------------
   Partner register — seed data for AGAC 2025.
   Source: logos supplied by AGAC with the product brief (Dec 2026).

   INTEGRITY RULES (spec §19):
   - Identity (name + logo) comes from AGAC's supplied list.
   - NO category is assigned: none was documented in the brief. Categories stay
     empty until an administrator records the documented relationship.
   - NO contribution text is published until documented.
   - Organisation descriptions are DRAFTS written for administrators to verify;
     they are never shown publicly while `descriptionValidated` is false.
   - Logo display of the 12 published partners was requested by ISEC CHAD on
     13 December 2026 (logo files supplied again, identical to the originals).
   - Records whose organisation or relationship is unclear are held in
     `pending_validation` and are never shown publicly.
   ------------------------------------------------------------------------- */

export type PartnerStatus = "draft" | "pending_validation" | "published" | "archived";
export type PartnerCategory = "institutional" | "technical" | "funding" | "academic" | "media" | "implementation" | "experts";
export type EditionId = "2025" | "2026";

export type PartnerEditionLink = {
  edition: EditionId;
  categories: PartnerCategory[];
  contribution: L | null;
  /** True only once a supporting document is on file */
  contributionDocumented: boolean;
  /** Reference of the supporting document (staff-only, never public) */
  evidence?: string;
  displayOrder: number;
};

export type Partner = {
  id: string;
  slug: string;
  name: L;
  shortName?: string;
  /** Site-relative static path, Storage public URL, or data: URL (local prototype) */
  logo: string;
  logoUsage: "authorised" | "to_confirm";
  website?: string;
  websiteVerified: boolean;
  description: L | null;
  descriptionValidated: boolean;
  status: PartnerStatus;
  editions: PartnerEditionLink[];
  adminNote?: string;
  updatedAt: string;
};

export const CATEGORY_LABEL: Record<PartnerCategory, L> = {
  institutional: { fr: "Partenaires institutionnels", en: "Institutional partners", ar: "شركاء مؤسسيون" },
  technical: { fr: "Partenaires techniques", en: "Technical partners", ar: "شركاء تقنيون" },
  funding: { fr: "Partenaires financiers", en: "Funding partners", ar: "شركاء ممولون" },
  academic: { fr: "Partenaires académiques", en: "Academic partners", ar: "شركاء أكاديميون" },
  media: { fr: "Partenaires médias", en: "Media partners", ar: "شركاء إعلاميون" },
  implementation: { fr: "Partenaires de mise en œuvre", en: "Implementation partners", ar: "شركاء التنفيذ" },
  experts: { fr: "Experts et intervenants", en: "Experts and speakers", ar: "خبراء ومتحدثون" },
};

export const STATUS_LABEL: Record<PartnerStatus, L> = {
  draft: { fr: "Brouillon", en: "Draft", ar: "مسودة" },
  pending_validation: { fr: "En attente de validation", en: "Pending validation", ar: "في انتظار المصادقة" },
  published: { fr: "Publié", en: "Published", ar: "منشور" },
  archived: { fr: "Archivé", en: "Archived", ar: "مؤرشف" },
};

const T = "2026-12-12";
const U = "2026-12-13";
const e25 = (order: number): PartnerEditionLink[] => [{ edition: "2025", categories: [], contribution: null, contributionDocumented: false, displayOrder: order }];
const same = (s: string): L => ({ fr: s, en: s, ar: s });

export const PARTNERS_SEED: Partner[] = [
  {
    id: "p-tchad", slug: "republique-du-tchad", logo: "/partners/drapeau-tchad.png", logoUsage: "authorised",
    name: { fr: "République du Tchad", en: "Republic of Chad", ar: "جمهورية تشاد" },
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(0), updatedAt: U,
    adminNote: "Shown first with the national flag, on ISEC CHAD's instruction (13 December 2026). The coat of arms is no longer used. The nature of the relationship is still to be documented; ministry representatives' participation must NOT be recorded as a partnership.",
  },
  {
    id: "p-undp", slug: "pnud", shortName: "PNUD / UNDP", logo: "/partners/undp.png", logoUsage: "authorised",
    name: { fr: "Programme des Nations Unies pour le développement (PNUD)", en: "United Nations Development Programme (UNDP)", ar: "برنامج الأمم المتحدة الإنمائي (UNDP)" },
    website: "https://www.undp.org", websiteVerified: false,
    description: { fr: "Agence des Nations Unies pour le développement.", en: "The United Nations development agency.", ar: "وكالة الأمم المتحدة للتنمية." }, descriptionValidated: false,
    status: "published", editions: e25(1), updatedAt: T,
  },
  {
    id: "p-oim", slug: "oim", shortName: "OIM / IOM", logo: "/partners/oim.png", logoUsage: "authorised",
    name: { fr: "Organisation internationale pour les migrations (OIM)", en: "International Organization for Migration (IOM)", ar: "المنظمة الدولية للهجرة (IOM)" },
    website: "https://www.iom.int", websiteVerified: false,
    description: { fr: "Agence des Nations Unies chargée des migrations.", en: "The United Nations migration agency.", ar: "وكالة الأمم المتحدة للهجرة." }, descriptionValidated: false,
    status: "published", editions: e25(2), updatedAt: T,
  },
  {
    id: "p-oxford", slug: "smith-school-oxford", shortName: "Smith School, Oxford", logo: "/partners/oxford-smith-school.png", logoUsage: "authorised",
    name: { fr: "Smith School of Enterprise and the Environment, Université d'Oxford", en: "Smith School of Enterprise and the Environment, University of Oxford", ar: "كلية سميث للمؤسسات والبيئة، جامعة أكسفورد" },
    website: "https://www.smithschool.ox.ac.uk", websiteVerified: false,
    description: { fr: "École de l'Université d'Oxford consacrée à l'entreprise et à l'environnement.", en: "University of Oxford school focused on enterprise and the environment.", ar: "كلية تابعة لجامعة أكسفورد متخصصة في المؤسسات والبيئة." }, descriptionValidated: false,
    status: "published", editions: e25(3), updatedAt: T,
  },
  {
    id: "p-sei", slug: "sei", shortName: "SEI", logo: "/partners/sei.png", logoUsage: "authorised",
    name: same("Stockholm Environment Institute (SEI)"),
    website: "https://www.sei.org", websiteVerified: false,
    description: { fr: "Institut de recherche international sur l'environnement et le développement.", en: "International research institute on environment and development.", ar: "معهد بحث دولي في البيئة والتنمية." }, descriptionValidated: false,
    status: "published", editions: e25(4), updatedAt: T,
  },
  {
    id: "p-youngo", slug: "youngo", shortName: "YOUNGO", logo: "/partners/youngo.png", logoUsage: "authorised",
    name: { fr: "YOUNGO, circonscription officielle de la jeunesse de la CCNUCC", en: "YOUNGO, Official Youth Constituency of the UNFCCC", ar: "YOUNGO، الدائرة الرسمية للشباب في اتفاقية الأمم المتحدة الإطارية بشأن تغيّر المناخ" },
    website: "https://youngo.uno", websiteVerified: false,
    description: null, descriptionValidated: false,
    status: "published", editions: e25(5), updatedAt: T,
  },
  {
    id: "p-dpa", slug: "data-pop-alliance", shortName: "Data-Pop Alliance", logo: "/partners/data-pop-alliance.png", logoUsage: "authorised",
    name: same("Data-Pop Alliance"),
    website: "https://datapopalliance.org", websiteVerified: false,
    description: null, descriptionValidated: false,
    status: "published", editions: e25(6), updatedAt: T,
  },
  {
    id: "p-gcap", slug: "global-call", shortName: "Global Call", logo: "/partners/global-call.png", logoUsage: "authorised",
    name: same("Global Call"),
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(7), updatedAt: T,
    adminNote: "Full legal name to confirm (logo reads “Global Call”; possibly Global Call to Action Against Poverty, GCAP).",
  },
  {
    id: "p-africa-circular", slug: "africa-circular", shortName: "Africa Circular", logo: "/partners/africa-circular.png", logoUsage: "authorised",
    name: same("Africa Circular"),
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(8), updatedAt: T,
  },
  {
    id: "p-id", slug: "initiative-developpement", shortName: "iD", logo: "/partners/initiative-developpement.png", logoUsage: "authorised",
    name: same("Initiative Développement (iD)"),
    website: "https://www.id-ong.org", websiteVerified: false,
    description: null, descriptionValidated: false,
    status: "published", editions: e25(9), updatedAt: T,
  },
  {
    id: "p-jma", slug: "je-m-engage-pour-l-afrique", shortName: "JMA", logo: "/partners/jma.png", logoUsage: "authorised",
    name: same("Je m'engage pour l'Afrique (JMA)"),
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(10), updatedAt: T,
  },
  {
    id: "p-cefod", slug: "cefod", shortName: "CEFOD", logo: "/partners/cefod.png", logoUsage: "authorised",
    name: same("CEFOD"),
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(11), updatedAt: T,
    adminNote: "Confirm full name (likely Centre d'Étude et de Formation pour le Développement, N'Djamena).",
  },
  {
    id: "p-ndjamena", slug: "commune-de-ndjamena", shortName: "Commune de N'Djamena", logo: "/partners/commune-ndjamena.png", logoUsage: "authorised",
    name: { fr: "Commune de la Ville de N'Djamena", en: "City of N'Djamena (Municipality)", ar: "مدينة انجامينا (البلدية)" },
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(12), updatedAt: T,
  },
  {
    id: "p-yl", slug: "yali-chad", shortName: "YALI Chad", logo: "/partners/yali-chad.png", logoUsage: "authorised",
    name: same("YALI Chad"),
    websiteVerified: false, description: null, descriptionValidated: false,
    status: "published", editions: e25(13), updatedAt: U,
    adminNote: "Identified by ISEC CHAD on 13 December 2026 (logo “YL”). No official website, confirmed by ISEC CHAD on 13 December 2026.",
  },
  {
    id: "p-cardinal", slug: "climate-cardinals", shortName: "Climate Cardinals", logo: "/partners/climate-cardinals.png", logoUsage: "authorised",
    name: same("Climate Cardinals"), website: "https://www.climatecardinals.org/",
    websiteVerified: true, description: null, descriptionValidated: false,
    status: "published", editions: e25(14), updatedAt: U,
    adminNote: "Identified by ISEC CHAD on 13 December 2026, with its website. Full logo with name (white on black, as supplied), confirmed by ISEC CHAD on 13 December 2026.",
  },
];
