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
  { id: "weeks", value: 8, label: { fr: "semaines de formation en ligne", en: "weeks of online learning" }, kind: "activity", validation: "declared" },
  { id: "hours", value: 32, label: { fr: "heures d'apprentissage", en: "hours of learning" }, kind: "activity", validation: "declared" },
  { id: "modules", value: 16, label: { fr: "modules thématiques", en: "thematic modules" }, kind: "activity", validation: "declared" },
  { id: "participants", value: 300, label: { fr: "participants", en: "participants" }, kind: "participation", validation: "declared" },
  {
    id: "provinces", value: 23, label: { fr: "provinces du Tchad représentées", en: "Chadian provinces represented" }, kind: "participation", validation: "declared",
    note: { fr: "Ainsi que des participants de pays francophones.", en: "Plus participants from Francophone countries." },
  },
  { id: "experts", value: 33, label: { fr: "experts intervenants", en: "contributing experts" }, kind: "participation", validation: "declared" },
  { id: "countries", value: 13, prefix: "13+", label: { fr: "pays d'origine des experts", en: "countries of origin of experts" }, kind: "participation", validation: "declared" },
  {
    id: "ministries", value: 4, label: { fr: "ministères tchadiens représentés", en: "Chadian ministries represented" }, kind: "participation", validation: "declared",
    note: {
      fr: "Participation de représentants, qui ne constitue pas un partenariat. Chiffre à confirmer : le cahier des charges mentionne quatre puis cinq ministères.",
      en: "Participation by representatives, which is not a partnership. Figure to be confirmed: the brief mentions both four and five ministries.",
    },
  },
];

export const ARCHIVE_OUTPUTS: { title: L; body: L; validation: Validation }[] = [
  {
    title: { fr: "Manifeste de la jeunesse pour la justice climatique au Tchad", en: "Youth Manifesto for Climate Justice in Chad" },
    body: {
      fr: "Document élaboré par les participants de l'édition 2025. Le texte intégral sera publié dans le Pôle de connaissances une fois la version de référence validée.",
      en: "Drafted by participants of the 2025 edition. The full text will be published in the Knowledge Hub once the reference version is validated.",
    },
    validation: "declared",
  },
];

/** Sections the archive must keep distinct (spec §18). Empty ones render an honest empty state. */
export const ARCHIVE_SECTIONS: { id: RecordKind | "lessons" | "ambitions"; title: L; desc: L }[] = [
  { id: "activity", title: { fr: "Activités documentées", en: "Documented activities" }, desc: { fr: "Ce qui a été organisé et dispensé.", en: "What was organised and delivered." } },
  { id: "participation", title: { fr: "Chiffres de participation", en: "Participation figures" }, desc: { fr: "Qui a participé. La participation n'est pas un impact.", en: "Who took part. Participation is not impact." } },
  { id: "output", title: { fr: "Productions", en: "Outputs" }, desc: { fr: "Livrables produits pendant l'édition.", en: "Deliverables produced during the edition." } },
  { id: "outcome", title: { fr: "Résultats observés", en: "Observed outcomes" }, desc: { fr: "Changements mesurés après l'édition, avec méthode.", en: "Changes measured after the edition, with method." } },
  { id: "lessons", title: { fr: "Enseignements", en: "Lessons learned" }, desc: { fr: "Ce que l'équipe retient pour les prochaines éditions.", en: "What the team carries into future editions." } },
  { id: "ambitions", title: { fr: "Ambitions futures", en: "Future ambitions" }, desc: { fr: "Intentions déclarées, qui ne sont pas des résultats.", en: "Stated intentions, not results." } },
];

export const AMBITIONS: L[] = [
  { fr: "Préparer l'édition 2026 sur une infrastructure numérique pérenne.", en: "Prepare the 2026 edition on durable digital infrastructure." },
  { fr: "Étendre progressivement la couverture du Tchad au Sahel, puis à l'Afrique francophone.", en: "Progressively extend coverage from Chad to the Sahel, then Francophone Africa." },
  { fr: "Constituer un réseau d'alumni actif au sein du Réseau panafricain des jeunes.", en: "Build an active alumni network within the Pan-African Youth Network." },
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
    title: { fr: "Programme de formation en ligne", en: "Online learning programme" },
    detail: { fr: "8 semaines, environ 4 h par semaine, en visioconférence.", en: "8 weeks, about 4 hours a week, by video conference." },
    validation: "declared",
  },
  {
    start: "2025-08-29",
    title: { fr: "Accord de Paris sur le climat et les ODD", en: "The Paris Agreement and the SDGs" },
    detail: { fr: "Comprendre les engagements internationaux et leur application au Tchad. Série « Conversations et regards croisés ».", en: "Understanding international commitments and how they apply in Chad. “Conversations et regards croisés” series." },
    validation: "declared",
  },
  {
    start: "2025-09-12",
    title: { fr: "Gestion des déchets et économie circulaire", en: "Waste management and the circular economy" },
    detail: { fr: "Approches innovantes et bonnes pratiques pour promouvoir l'économie circulaire au Tchad.", en: "Innovative approaches and good practice for the circular economy in Chad." },
    validation: "declared",
  },
  {
    start: "2025-09-19",
    title: { fr: "Suivi-évaluation et reporting", en: "Monitoring, evaluation and reporting" },
    detail: { fr: "Assurer la transparence et mesurer l'impact des projets.", en: "Ensuring transparency and measuring project impact." },
    validation: "declared",
  },
  {
    start: "2025-09-20",
    title: { fr: "L'art et la culture au service de l'activisme climatique", en: "Art and culture for climate activism" },
    detail: { fr: "Utiliser la créativité pour sensibiliser et mobiliser.", en: "Using creativity to raise awareness and mobilise." },
    validation: "declared",
  },
  {
    start: "2025-09-26",
    title: { fr: "Développement de partenariats et levée de fonds", en: "Building partnerships and raising funds" },
    detail: { fr: "Comprendre et attirer des financements pour des initiatives locales (session de formation).", en: "Understanding and attracting funding for local initiatives (training session)." },
    validation: "declared",
  },
  {
    start: "2025-10-13", end: "2025-10-15",
    title: { fr: "Stand AGAC au forum YouthConnekt Sahel (2e édition)", en: "AGAC stand at the YouthConnekt Sahel Forum (2nd edition)" },
    detail: { fr: "Hôtel Radisson Blu, N'Djamena. Présentation de l'Académie et de ses participantes et participants.", en: "Radisson Blu Hotel, N'Djamena. Presenting the Academy and its participants." },
    validation: "declared",
  },
];
