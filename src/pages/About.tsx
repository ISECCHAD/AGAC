import { ArrowDown, ArrowRight, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { NAV, UI } from "@/content/ui";
import { AGAC_AREAS, AGAC_DESCRIPTION, AGAC_NAME, AI_ALSO, AI_DESCRIPTION, ISEC, ISEC_DESCRIPTION, LEVEL, STATEMENT } from "@/content/institution";
import { asset } from "@/lib/base";
import { CHAIN, PILLARS } from "@/content/pillars";
import { ButtonLink, Notice, PageHeader, Section, SectionHeader } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { ArchitectureLoop } from "@/components/ArchitectureLoop";

const A = {
  title: { fr: "À propos de l'AGAC", en: "About AGAC", ar: "عن AGAC" },
  blocks: [
    { h: { fr: "Mission", en: "Mission", ar: "الرسالة" }, b: { fr: "Donner à la jeunesse africaine les connaissances, les compétences et les réseaux nécessaires pour participer à la gouvernance climatique et transformer les systèmes.", en: "Equip African youth with the knowledge, skills and networks needed to take part in climate governance and transform systems.", ar: "تزويد الشباب الأفريقي بالمعارف والمهارات والشبكات اللازمة للمشاركة في الحوكمة المناخية وتحويل الأنظمة." } },
    { h: { fr: "Vision", en: "Vision", ar: "الرؤية" }, b: { fr: "Une gouvernance climatique africaine fondée sur des données fiables, portée par des leaders formés et connectés.", en: "African climate governance grounded in reliable evidence and led by trained, connected leaders.", ar: "حوكمة مناخية أفريقية قائمة على أدلة موثوقة، يقودها قادة مدرَّبون ومترابطون." } },
    { h: { fr: "Approche", en: "Approach", ar: "المقاربة" }, b: { fr: "Relier preuves, connaissances, compétences, leadership, collaboration et solutions, avec rigueur et transparence sur ce qui est mesuré.", en: "Connect evidence, knowledge, skills, leadership, collaboration and solutions, with rigour and transparency about what is measured.", ar: "الربط بين الأدلة والمعرفة والمهارات والقيادة والتعاون والحلول، بصرامة وشفافية حول ما يُقاس." } },
    { h: { fr: "Ambition régionale", en: "Regional ambition", ar: "الطموح الإقليمي" }, b: { fr: "Le Tchad d'abord, puis le Sahel, l'Afrique francophone et le continent. Chaque étape est annoncée lorsqu'elle devient réelle.", en: "Chad first, then the Sahel, Francophone Africa and the continent. Each stage is announced once it becomes real.", ar: "تشاد أولًا، ثم الساحل وأفريقيا الناطقة بالفرنسية والقارة. تُعلَن كل مرحلة حين تصبح واقعًا." } },
  ],
  archTitle: { fr: "Architecture institutionnelle", en: "Institutional architecture", ar: "البنية المؤسسية" },
  archLead: {
    fr: "Trois niveaux distincts et reliés : l'organisation fondatrice, l'initiative qu'elle porte et l'infrastructure numérique de cette initiative.",
    en: "Three distinct, connected levels: the founding organization, the initiative it carries, and that initiative's digital infrastructure.",
    ar: "ثلاثة مستويات متمايزة ومترابطة: المنظمة المؤسِّسة، والمبادرة التي تحملها، والبنية التحتية الرقمية لهذه المبادرة.",
  },
  visit: { fr: "Site officiel d'ISEC CHAD", en: "ISEC CHAD official website", ar: "الموقع الرسمي لـ ISEC CHAD" },
  areas: { fr: "Domaines d'intervention", en: "Areas of work", ar: "مجالات العمل" },
  connects: { fr: "Ce qu'elle relie", en: "What it connects", ar: "ما تربطه" },
  agacTitle: { fr: "L'AGAC : mission, vision et approche", en: "AGAC: mission, vision and approach", ar: "AGAC: الرسالة والرؤية والمقاربة" },
  governance: { fr: "Gouvernance", en: "Governance", ar: "الحوكمة" },
  governanceBody: {
    fr: "L'AGAC n'est pas une organisation indépendante : elle est portée par ISEC CHAD. Les informations sur la gouvernance et le statut juridique d'ISEC CHAD seront publiées à partir de ses documents officiels.",
    en: "AGAC is not an independent organization: it is carried by ISEC CHAD. Information on ISEC CHAD's governance and legal status will be published from its official documents.",
    ar: "ليست AGAC منظمة مستقلة: إنها تحملها ISEC CHAD. ستُنشر المعلومات المتعلقة بحوكمة ISEC CHAD ووضعها القانوني استنادًا إلى وثائقها الرسمية.",
  },
  posterAlt: {
    fr: "Affiche officielle de l'AGAC 2025 : « Nous sommes prêts à changer les choses ! ». Parce que le changement ne se rêve plus, il s'organise. Parce que l'avenir ne se discute plus, il se construit. Ils sont prêts. Et vous, serez-vous du côté de ceux qui agissent ? L'affiche montre les logos d'ISEC CHAD et de l'AGAC, une Terre entourée des Objectifs de développement durable et une ampoule dessinée.",
    en: "Official AGAC 2025 poster, in French: “We are ready to change things!”. Because change is no longer dreamed, it is organised. Because the future is no longer debated, it is built. They are ready. Will you be on the side of those who act? The poster shows the ISEC CHAD and AGAC logos, the Earth circled by the Sustainable Development Goals and a drawn light bulb.",
    ar: "الملصق الرسمي لـ AGAC 2025، باللغة الفرنسية: «نحن مستعدون لتغيير الأمور!». لأن التغيير لم يعد حلمًا، بل يُنظَّم. لأن المستقبل لم يعد موضع نقاش، بل يُبنى. إنهم مستعدون. وأنتم، هل ستكونون في صف من يعملون؟ يظهر في الملصق شعارا ISEC CHAD وAGAC، والأرض محاطة بأهداف التنمية المستدامة، ومصباح مرسوم.",
  },
  posterCaption: { fr: "Affiche officielle de l'AGAC 2025.", en: "Official AGAC 2025 poster (in French).", ar: "الملصق الرسمي لـ AGAC 2025 (باللغة الفرنسية)." },
  programmes: { fr: "Programmes", en: "Programmes", ar: "البرامج" },
};

export default function About() {
  const { t, to, lang } = useLocale();
  return (
    <>
      <Seo title={t(A.title)} description={t(STATEMENT)} />
      <PageHeader
        eyebrow={t(LEVEL.initiative.descriptor)}
        title={t(A.title)}
        lead={t(STATEMENT)}
        aside={
          <figure className="mx-auto w-full max-w-xl lg:max-w-none">
            {/* Official AGAC 2025 poster, shown whole and unaltered (text and logos are part of the artwork) */}
            <img
              src={asset("/photos/affiche-agac-2025.webp")}
              srcSet={`${asset("/photos/affiche-agac-2025-520.webp")} 520w, ${asset("/photos/affiche-agac-2025.webp")} 940w`}
              sizes="(min-width: 1024px) 40vw, (min-width: 640px) 576px, 100vw"
              width={940}
              height={788}
              alt={t(A.posterAlt)}
              fetchPriority="high"
              className="h-auto w-full rounded-lg border hairline shadow-sm"
            />
            <figcaption className="mt-2 text-caption text-ink-secondary">{t(A.posterCaption)}</figcaption>
          </figure>
        }
      />

      {/* Three levels, top to bottom: founder → initiative → digital infrastructure */}
      <Section labelledBy="arch-title">
        <SectionHeader id="arch-title" eyebrow={t(A.archTitle)} title={lang === "ar" ? "ISEC CHAD ← AGAC ← AGAC Intelligence" : "ISEC CHAD → AGAC → AGAC Intelligence"} lead={t(A.archLead)} />
        <ol className="mx-auto max-w-4xl">
          {/* Level 1 — ISEC CHAD */}
          <li className="rounded-lg border-2 border-canopy/25 bg-surface-elevated p-8 shadow-sm md:p-10">
            <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
              <img src={asset(ISEC.logo.file)} alt={`${ISEC.short}, ${ISEC.name}`} lang="en" width={ISEC.logo.width} height={ISEC.logo.height} loading="lazy" className="h-auto w-40 md:w-48" />
              <div className="space-y-3">
                <p className="text-caption font-semibold uppercase tracking-[0.14em] text-canopy">01 · {t(LEVEL.founder.descriptor)}</p>
                <h2 className="text-h2"><span lang="en">{ISEC.name}</span> <span className="whitespace-nowrap">({ISEC.short})</span></h2>
                <p className="text-ink-secondary">{t(ISEC_DESCRIPTION)}</p>
                <a href={ISEC.url} target="_blank" rel="noopener noreferrer" className="link font-semibold">
                  {t(A.visit)} <span className="whitespace-nowrap font-normal text-ink-secondary">(isec-chad.org)<ExternalLink aria-hidden className="ms-1 inline size-4 align-[-2px]" /></span>
                  <span className="sr-only">{lang === "ar" ? " (تُفتح في علامة تبويب جديدة)" : lang === "fr" ? " (nouvel onglet)" : " (opens in a new tab)"}</span>
                </a>
              </div>
            </div>
          </li>
          <li aria-hidden className="flex justify-center py-3 text-canopy/60"><ArrowDown className="size-6" /></li>
          {/* Level 2 — AGAC */}
          <li className="rounded-lg border hairline bg-surface-elevated p-8 md:ms-8 md:p-10">
            <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-start">
              <img src={asset("/brand/agac-logo-500.webp")} alt={`AGAC, ${AGAC_NAME}`} lang="fr" width={240} height={87} loading="lazy" className="h-auto w-40 rounded-md md:w-48" />
              <div className="space-y-3">
                <p className="text-caption font-semibold uppercase tracking-[0.14em] text-canopy">02 · {t(LEVEL.initiative.role)} · {t(LEVEL.initiative.descriptor)}</p>
                <h2 className="text-h2"><span lang="fr">{AGAC_NAME}</span> (AGAC)</h2>
                <p className="text-ink-secondary">{t(AGAC_DESCRIPTION)}</p>
                <div>
                  <h3 className="mb-2 text-small font-semibold text-ink">{t(A.areas)}</h3>
                  <ul className="flex flex-wrap gap-2">{AGAC_AREAS.map((a, i) => <li key={i} className="rounded-full border hairline px-3 py-1 text-small text-ink-secondary">{t(a)}</li>)}</ul>
                </div>
              </div>
            </div>
          </li>
          <li aria-hidden className="flex justify-center py-3 text-canopy/60 md:ms-8"><ArrowDown className="size-6" /></li>
          {/* Level 3 — AGAC Intelligence */}
          <li className="rounded-lg border hairline bg-sand/60 p-8 md:ms-16 md:p-10">
            <div className="space-y-3">
              <p className="text-caption font-semibold uppercase tracking-[0.14em] text-canopy">03 · {t(LEVEL.infrastructure.role)} · {t(LEVEL.infrastructure.descriptor)}</p>
              <h2 className="text-h2">AGAC Intelligence</h2>
              <p className="max-w-prose text-ink-secondary">{t(AI_DESCRIPTION)}</p>
              <div>
                <h3 className="mb-2 text-small font-semibold text-ink">{t(A.connects)}</h3>
                <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
                  {(["intelligence", "formation", "datalab", "connect", "innovation"] as const).map((k) => (
                    <li key={k}><Link to={to(k)} className="link">{t(NAV.find((n) => n.key === k)!.label)}</Link></li>
                  ))}
                  {AI_ALSO.map((a, i) => <li key={i} className="text-ink-secondary">{t(a)}</li>)}
                </ul>
              </div>
            </div>
          </li>
        </ol>
      </Section>

      <Section tone="sand" labelledBy="agac-title">
        <SectionHeader id="agac-title" eyebrow={t(LEVEL.initiative.descriptor)} title={t(A.agacTitle)} />
        <div className="grid gap-px overflow-hidden rounded-lg border hairline bg-line-subtle md:grid-cols-2">
          {A.blocks.map((b, i) => (
            <div key={i} className="space-y-2 bg-surface-elevated p-8">
              <h3 className="text-h3">{t(b.h)}</h3>
              <p className="text-ink-secondary">{t(b.b)}</p>
            </div>
          ))}
        </div>
        <Notice tone="info" title={t(A.governance)} className="mt-8">{t(A.governanceBody)}</Notice>
      </Section>
      <ArchitectureLoop />
      <Section>
        <SectionHeader title={t(A.programmes)} lead={lang === "ar" ? "سلسلة القيمة: " + CHAIN.map(t).join(" ← ") : lang === "fr" ? "Chaîne de valeur : " + CHAIN.map(t).join(" → ") : "Value chain: " + CHAIN.map(t).join(" → ")} />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-lg bg-canopy p-8 text-ivory on-dark">
            <p className="eyebrow">2025</p>
            <h3 className="text-h2 text-ivory">{lang === "ar" ? "أكاديمية AGAC 2025" : lang === "fr" ? "Académie AGAC 2025" : "AGAC Academy 2025"}</h3>
            <p className="text-ink-inverse-muted">{lang === "ar" ? "ثمانية أسابيع من التعلّم عن بُعد في الحوكمة والنضال المناخي." : lang === "fr" ? "Huit semaines de formation en ligne consacrées à la gouvernance et à l'activisme climatiques." : "Eight weeks of online learning on climate governance and activism."}</p>
            <ButtonLink to={to("archive")} variant="inverse" className="mt-2">{lang === "ar" ? "عرض الأرشيف" : lang === "fr" ? "Voir l'archive" : "View the archive"}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
          <div className="space-y-3 rounded-lg border hairline bg-surface-elevated p-8">
            <p className="eyebrow">{lang === "ar" ? "البنية التحتية" : lang === "fr" ? "Infrastructure" : "Infrastructure"}</p>
            <h3 className="text-h2">AGAC Intelligence</h3>
            <p className="text-ink-secondary">{PILLARS.map((p) => t(p.name)).join(" · ")}</p>
            <ButtonLink to={to("explore")} variant="secondary" className="mt-2">{t(UI.explore)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
