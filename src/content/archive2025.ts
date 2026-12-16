import type { L } from "@/i18n/locale";

/**
 * AGAC 2025 — institutional record.
 * Every figure carries a validation state. All figures below were supplied in the
 * product brief "subject to documentary validation", so they are marked `declared`
 * until an administrator attaches a supporting document and sets `validated`.
 */
export type Validation = "declared" | "validated";
export type RecordKind = "activity" | "participation" | "output" | "outcome";

export type ArchiveFigure = {
  id: string;
  value: number;
  prefix?: string;
  suffix?: L;
  label: L;
  kind: RecordKind;
  validation: Validation;
  note?: L;
};

export const ARCHIVE_FIGURES: ArchiveFigure[] = [
  { id: "weeks", value: 8, label: { fr: "semaines de formation en ligne", en: "weeks of online learning", ar: "أسابيع من التعلّم عن بُعد" }, kind: "activity", validation: "declared" },
  { id: "hours", value: 32, label: { fr: "heures d'apprentissage", en: "hours of learning", ar: "ساعات من التعلّم" }, kind: "activity", validation: "declared" },
  { id: "modules", value: 16, label: { fr: "modules thématiques", en: "thematic modules", ar: "وحدات موضوعية" }, kind: "activity", validation: "declared" },
  { id: "participants", value: 300, label: { fr: "participants", en: "participants", ar: "مشاركون" }, kind: "participation", validation: "declared" },
  {
    id: "provinces", value: 23, label: { fr: "provinces du Tchad représentées", en: "Chadian provinces represented", ar: "ولايات تشادية ممثَّلة" }, kind: "participation", validation: "declared",
    note: { fr: "Ainsi que des participants de pays francophones.", en: "Plus participants from Francophone countries.", ar: "إضافة إلى مشاركين من بلدان ناطقة بالفرنسية." },
  },
  { id: "experts", value: 33, label: { fr: "experts intervenants", en: "contributing experts", ar: "خبراء مساهمون" }, kind: "participation", validation: "declared" },
  { id: "countries", value: 13, prefix: "13+", label: { fr: "pays d'origine des experts", en: "countries of origin of experts", ar: "بلدان منشأ الخبراء" }, kind: "participation", validation: "declared" },
  {
    id: "ministries", value: 4, label: { fr: "ministères tchadiens représentés", en: "Chadian ministries represented", ar: "وزارات تشادية ممثَّلة" }, kind: "participation", validation: "declared",
    note: {
      fr: "Participation de représentants, qui ne constitue pas un partenariat. Chiffre à confirmer : le cahier des charges mentionne quatre puis cinq ministères.",
      en: "Participation by representatives, which is not a partnership. Figure to be confirmed: the brief mentions both four and five ministries.", ar: "مشاركة عبر ممثلين، وليست شراكة. الرقم قيد التأكيد: يذكر الملخص أربع وزارات وخمسًا في آن واحد.",
    },
  },
];

export const ARCHIVE_OUTPUTS: { title: L; body: L; validation: Validation }[] = [
  {
    title: { fr: "Manifeste de la jeunesse pour la justice climatique au Tchad", en: "Youth Manifesto for Climate Justice in Chad", ar: "بيان الشباب من أجل العدالة المناخية في تشاد" },
    body: {
      fr: "Document élaboré par les participants de l'édition 2025. Le texte intégral sera publié dans le Data Lab une fois la version de référence validée.",
      en: "Drafted by participants of the 2025 edition. The full text will be published in the Data Lab once the reference version is validated.", ar: "صاغه المشاركون في دورة 2025. سيُنشر النص الكامل في مختبر البيانات بعد المصادقة على النسخة المرجعية.",
    },
    validation: "declared",
  },
];

/** Sections the archive must keep distinct (spec §18). Empty ones render an honest empty state. */
export const ARCHIVE_SECTIONS: { id: RecordKind | "lessons" | "ambitions"; title: L; desc: L }[] = [
  { id: "activity", title: { fr: "Activités documentées", en: "Documented activities", ar: "الأنشطة الموثَّقة" }, desc: { fr: "Ce qui a été organisé et dispensé.", en: "What was organised and delivered.", ar: "ما نُظِّم ونُفِّذ." } },
  { id: "participation", title: { fr: "Chiffres de participation", en: "Participation figures", ar: "أرقام المشاركة" }, desc: { fr: "Qui a participé. La participation n'est pas un impact.", en: "Who took part. Participation is not impact.", ar: "من شارك. المشاركة ليست أثرًا." } },
  { id: "output", title: { fr: "Productions", en: "Outputs", ar: "المُخرَجات" }, desc: { fr: "Livrables produits pendant l'édition.", en: "Deliverables produced during the edition.", ar: "ما أُنجز خلال الدورة." } },
  { id: "outcome", title: { fr: "Résultats observés", en: "Observed outcomes", ar: "النتائج الملاحَظة" }, desc: { fr: "Changements mesurés après l'édition, avec méthode.", en: "Changes measured after the edition, with method.", ar: "تغيّرات قيست بعد الدورة، مع المنهجية." } },
  { id: "lessons", title: { fr: "Enseignements", en: "Lessons learned", ar: "الدروس المستفادة" }, desc: { fr: "Ce que l'équipe retient pour les prochaines éditions.", en: "What the team carries into future editions.", ar: "ما يحمله الفريق إلى الدورات القادمة." } },
  { id: "ambitions", title: { fr: "Ambitions futures", en: "Future ambitions", ar: "الطموحات المستقبلية" }, desc: { fr: "Intentions déclarées, qui ne sont pas des résultats.", en: "Stated intentions, not results.", ar: "نوايا معلنة، وليست نتائج." } },
];

export const AMBITIONS: L[] = [
  { fr: "Préparer l'édition 2026 sur une infrastructure numérique pérenne.", en: "Prepare the 2026 edition on durable digital infrastructure.", ar: "إعداد دورة 2026 على بنية رقمية مستدامة." },
  { fr: "Étendre progressivement la couverture du Tchad au Sahel, puis à l'Afrique francophone.", en: "Progressively extend coverage from Chad to the Sahel, then Francophone Africa.", ar: "توسيع النطاق تدريجيًا من تشاد إلى الساحل، ثم أفريقيا الناطقة بالفرنسية." },
  { fr: "Constituer un réseau d'alumni actif au sein d'AGAC Connect.", en: "Build an active alumni network within AGAC Connect.", ar: "بناء شبكة نشطة من الخريجين داخل AGAC Connect." },
];

/**
 * Dated activities, taken from ISEC CHAD's own communication material (programme brochure,
 * session posters, forum photographs), supplied on 13 December 2026. Declared until an
 * administrator attaches the supporting documents.
 */
export type TimelineEntry = { start: string; end?: string; title: L; detail: L; validation: Validation };

export const ARCHIVE_TIMELINE: TimelineEntry[] = [
  {
    start: "2025-08-29", end: "2025-10-18",
    title: { fr: "Programme de formation en ligne", en: "Online learning programme", ar: "برنامج التعلّم عن بُعد" },
    detail: { fr: "8 semaines, environ 4 h par semaine, en visioconférence.", en: "8 weeks, about 4 hours a week, by video conference.", ar: "8 أسابيع، نحو 4 ساعات أسبوعيًا، عبر الاتصال المرئي." },
    validation: "declared",
  },
  {
    start: "2025-08-29",
    title: { fr: "Accord de Paris sur le climat et les ODD", en: "The Paris Agreement and the SDGs", ar: "اتفاق باريس وأهداف التنمية المستدامة" },
    detail: { fr: "Comprendre les engagements internationaux et leur application au Tchad. Série « Conversations et regards croisés ».", en: "Understanding international commitments and how they apply in Chad. “Conversations et regards croisés” series.", ar: "فهم الالتزامات الدولية وتطبيقها في تشاد. سلسلة «Conversations et regards croisés»." },
    validation: "declared",
  },
  {
    start: "2025-09-12",
    title: { fr: "Gestion des déchets et économie circulaire", en: "Waste management and the circular economy", ar: "إدارة النفايات والاقتصاد الدائري" },
    detail: { fr: "Approches innovantes et bonnes pratiques pour promouvoir l'économie circulaire au Tchad.", en: "Innovative approaches and good practice for the circular economy in Chad.", ar: "مقاربات مبتكرة وممارسات جيدة للاقتصاد الدائري في تشاد." },
    validation: "declared",
  },
  {
    start: "2025-09-19",
    title: { fr: "Suivi-évaluation et reporting", en: "Monitoring, evaluation and reporting", ar: "المتابعة والتقييم وإعداد التقارير" },
    detail: { fr: "Assurer la transparence et mesurer l'impact des projets.", en: "Ensuring transparency and measuring project impact.", ar: "ضمان الشفافية وقياس أثر المشاريع." },
    validation: "declared",
  },
  {
    start: "2025-09-20",
    title: { fr: "L'art et la culture au service de l'activisme climatique", en: "Art and culture for climate activism", ar: "الفن والثقافة في خدمة النضال المناخي" },
    detail: { fr: "Utiliser la créativité pour sensibiliser et mobiliser.", en: "Using creativity to raise awareness and mobilise.", ar: "توظيف الإبداع للتوعية والتعبئة." },
    validation: "declared",
  },
  {
    start: "2025-09-26",
    title: { fr: "Développement de partenariats et levée de fonds", en: "Building partnerships and raising funds", ar: "بناء الشراكات وتعبئة الموارد" },
    detail: { fr: "Comprendre et attirer des financements pour des initiatives locales (session de formation).", en: "Understanding and attracting funding for local initiatives (training session).", ar: "فهم التمويل واستقطابه للمبادرات المحلية (جلسة تدريبية)." },
    validation: "declared",
  },
  {
    start: "2025-10-13", end: "2025-10-15",
    title: { fr: "Stand AGAC au forum YouthConnekt Sahel (2e édition)", en: "AGAC stand at the YouthConnekt Sahel Forum (2nd edition)", ar: "جناح AGAC في منتدى YouthConnekt الساحل (الدورة الثانية)" },
    detail: { fr: "Hôtel Radisson Blu, N'Djamena. Présentation de l'Académie et de ses participantes et participants.", en: "Radisson Blu Hotel, N'Djamena. Presenting the Academy and its participants.", ar: "فندق راديسون بلو، انجامينا. تقديم الأكاديمية ومشاركيها." },
    validation: "declared",
  },
];
