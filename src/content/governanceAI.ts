import type { L } from "@/i18n/locale";
import type { FeatureStatus } from "./ui";

/**
 * AGAC Connect, sub-part: digital public innovations using AI and emerging technologies for governance.
 * All are in preparation: none is presented as operational until it is.
 */
export type GovInnovation = { id: string; icon: "policy" | "twin" | "identity" | "diplomacy"; name: L; kind: L; body: L; status: FeatureStatus; note?: L };

export const GOV_AI = {
  eyebrow: { fr: "AGAC Connect · Innovation publique numérique", en: "AGAC Connect · Digital public innovation", ar: "AGAC Connect · الابتكار العمومي الرقمي" },
  title: { fr: "L'intelligence artificielle au service de la gouvernance publique", en: "Harnessing Artificial Intelligence for public governance", ar: "تسخير الذكاء الاصطناعي لخدمة الحوكمة العامة" },
  lead: {
    fr: "L'AGAC prépare une nouvelle génération d'innovations publiques numériques qui mobilisent l'intelligence artificielle et les technologies émergentes pour renforcer la gouvernance et la prise de décision.",
    en: "AGAC is preparing a new generation of digital public innovations that leverage Artificial Intelligence and emerging technologies to strengthen governance and decision-making.",
    ar: "تُعِدّ AGAC جيلًا جديدًا من الابتكارات العمومية الرقمية التي تستثمر الذكاء الاصطناعي والتقنيات الناشئة لتعزيز الحوكمة وصنع القرار.",
  },
  status: {
    fr: "Ces quatre composantes sont en préparation. Elles seront annoncées ici au fur et à mesure de leur mise en service.",
    en: "These four components are in preparation. Each will be announced here as it goes live.",
    ar: "هذه المكوّنات الأربعة قيد الإعداد، وسيُعلَن عن كل منها هنا عند تشغيله.",
  },
  items: [
    {
      id: "policy-engine", icon: "policy", status: "planned",
      name: { fr: "AGAC AI Policy Engine", en: "AGAC AI Policy Engine", ar: "AGAC AI Policy Engine" },
      kind: { fr: "Plateforme d'intelligence artificielle", en: "Artificial Intelligence platform", ar: "منصة ذكاء اصطناعي" },
      body: {
        fr: "Analyser les négociations climatiques, les tendances des politiques publiques et les défis de gouvernance, et produire une intelligence stratégique pour les décideurs africains.",
        en: "Analyse climate negotiations, policy trends and governance challenges, and generate strategic intelligence for African decision-makers.",
        ar: "تحليل المفاوضات المناخية واتجاهات السياسات العامة وتحديات الحوكمة، وإنتاج ذكاء استراتيجي لصنّاع القرار الأفارقة.",
      },
    },
    {
      id: "digital-twin", icon: "twin", status: "planned",
      name: { fr: "Digital Twin for Climate and Youth in Africa", en: "Digital Twin for Climate and Youth in Africa", ar: "Digital Twin for Climate and Youth in Africa" },
      kind: { fr: "Environnement de simulation", en: "Simulation environment", ar: "بيئة محاكاة" },
      body: {
        fr: "Un environnement de simulation avancé pour la planification par scénarios, l'expérimentation des politiques et une prise de décision fondée sur les données.",
        en: "An advanced simulation environment supporting scenario planning, policy testing and evidence-informed decision-making.",
        ar: "بيئة محاكاة متقدمة تدعم التخطيط بالسيناريوهات واختبار السياسات وصنع القرار المستنير بالأدلة.",
      },
    },
    {
      id: "digital-identity", icon: "identity", status: "planned",
      name: { fr: "Digital Identity Framework", en: "Digital Identity Framework", ar: "Digital Identity Framework" },
      kind: { fr: "Attestations numériques de confiance", en: "Trusted digital credentials", ar: "شهادات رقمية موثوقة" },
      body: {
        fr: "Certifier les compétences de leadership des jeunes grâce à des attestations numériques de confiance, et faciliter la reconnaissance continentale des compétences et des réalisations.",
        en: "Certify youth leadership competencies through trusted digital credentials and facilitate continental recognition of skills and achievements.",
        ar: "التصديق على كفاءات القيادة لدى الشباب عبر شهادات رقمية موثوقة، وتيسير الاعتراف القاري بالمهارات والإنجازات.",
      },
      note: {
        fr: "Base existante : les certificats d'AGAC Formation, délivrés sur achèvement vérifié et vérifiables en ligne.",
        en: "Existing foundation: AGAC Learning certificates, issued on verified completion and verifiable online.",
        ar: "الأساس القائم: شهادات AGAC Learning، تُمنح عند الإتمام المُتحقَّق منه ويمكن التحقق منها عبر الإنترنت.",
      },
    },
    {
      id: "diplomatic-corps", icon: "diplomacy", status: "planned",
      name: { fr: "AGAC Diplomatic Corps", en: "AGAC Diplomatic Corps", ar: "AGAC Diplomatic Corps" },
      kind: { fr: "Initiative de leadership", en: "Leadership initiative", ar: "مبادرة قيادية" },
      body: {
        fr: "Préparer de jeunes négociateurs africains à participer efficacement aux processus de gouvernance régionaux et mondiaux.",
        en: "Prepare young African negotiators to participate effectively in regional and global governance processes.",
        ar: "إعداد مفاوضين أفارقة شباب للمشاركة بفعالية في مسارات الحوكمة الإقليمية والعالمية.",
      },
    },
  ] satisfies GovInnovation[],
};
