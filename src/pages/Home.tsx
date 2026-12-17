import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Handshake, Newspaper, Database, ScrollText } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { PlatformHighlights } from "@/components/PlatformHighlights";
import { UI } from "@/content/ui";
import { CHAIN, PILLARS } from "@/content/pillars";
import { ArchitectureLoop } from "@/components/ArchitectureLoop";
import { COVERAGE_STAGES, INDICATORS, CLASS_LABEL, THEME_LABEL } from "@/content/indicators";
import { ARCHIVE_FIGURES, ARCHIVE_OUTPUTS } from "@/content/archive2025";
import { ButtonLink, EmptyState, Section, SectionHeader, StatusPill, Tag, btn } from "@/components/ui";
import { AfricaMap } from "@/components/viz/AfricaMap";
import { PillarGlyph, TopoField } from "@/components/viz/Topo";
import { PartnerListState, PartnerMarquee } from "@/components/partners";
import { FigureStat, ValidationBadge } from "@/components/archive";
import { Seo } from "@/components/layout/Seo";
import { partnerStore, usePartners } from "@/lib/partnerStore";
import { cn } from "@/lib/cn";
import { Counter, HeroHeadline, Reveal, Stagger, Typewriter } from "@/components/motion";
import { Photo } from "@/components/Photo";
import { CinematicBackdrop } from "@/components/CinematicBackdrop";
import { HeroMedia } from "@/components/HeroMedia";
import { THIRD_PARTY_PHOTOS } from "@/content/photos";
import { STATEMENT } from "@/content/institution";

const H = {
  heroTitle: {
    fr: "Relier les esprits africains.\nFaire avancer l'intelligence climatique.\nTransformer les avenirs.",
    en: "Connecting African Minds.\nAdvancing Climate Intelligence.\nTransforming Futures.", ar: "ربط العقول الأفريقية.\nتعزيز الذكاء المناخي.\nتحويل المستقبل.",
  },
  programmes: { fr: "Découvrir les programmes", en: "Discover the programmes", ar: "اكتشف البرامج" },
  scroll: { fr: "Défiler", en: "Scroll", ar: "مرّر" },
  spacesEyebrow: { fr: "Cinq espaces, une infrastructure", en: "Five spaces, one infrastructure", ar: "خمسة فضاءات، بنية تحتية واحدة" },
  spacesTitle: { fr: "Un seul compte pour apprendre, analyser et agir.", en: "One account to learn, analyse and act.", ar: "حساب واحد للتعلّم والتحليل والعمل." },
  spacesLead: { fr: "La recherche couvre toute l'infrastructure. Pour chaque espace, nous indiquons ce qui fonctionne déjà et ce qui est encore en préparation.", en: "Search covers the whole infrastructure. For each space, we show what already works and what is still in preparation.", ar: "يشمل البحث البنية التحتية كلها. نعرض لكل فضاء ما يعمل بالفعل وما لا يزال قيد الإعداد." },
  enterSpace: { fr: "Entrer dans l'espace", en: "Enter the space", ar: "ادخل الفضاء" },
  heroEyebrow: { fr: "Une infrastructure panafricaine d'intelligence et de gouvernance climatiques", en: "A Pan-African Climate Intelligence and Governance Infrastructure", ar: "بنية تحتية أفريقية للذكاء والحوكمة المناخيين" },
  // Phrases that scroll under the headline, as in the previous hero; the supporting statement comes first.
  heroPhrases: {
    fr: ["De l'intelligence collective à l'action climatique.", "Apprendre. Comprendre. Transformer.", "Du savoir à l'action climatique.", "Former la prochaine génération de leaders climatiques africains."],
    en: ["From Collective Intelligence to Climate Action.", "Learn. Understand. Transform.", "Knowledge into Climate Action.", "Empowering Africa's Next Climate Leaders."], ar: ["من الذكاء الجماعي إلى العمل المناخي.", "تعلّم. افهم. غيّر.", "من المعرفة إلى العمل المناخي.", "تمكين الجيل القادم من القادة المناخيين في أفريقيا."],
  },
  heroLead: {
    fr: "Une infrastructure panafricaine qui relie savoirs, personnes, institutions et innovation pour faire progresser la gouvernance climatique et accélérer la transformation durable.",
    en: "A Pan-African infrastructure connecting knowledge, people, institutions and innovation to advance climate governance and accelerate sustainable transformation.", ar: "بنية تحتية أفريقية تربط المعرفة والناس والمؤسسات والابتكار للنهوض بالحوكمة المناخية وتسريع التحول المستدام.",
  },
  mapLabel: { fr: "Carte de l'Afrique. Le Tchad, territoire de référence, est mis en évidence.", en: "Map of Africa. Chad, the reference territory, is highlighted.", ar: "خريطة أفريقيا. تشاد، الإقليم المرجعي، مُبرَزة." },
  coverage: { fr: "Couverture géographique", en: "Geographic coverage", ar: "النطاق الجغرافي" },
  stage: { active: { fr: "Territoire de référence", en: "Reference territory", ar: "الإقليم المرجعي" }, next: { fr: "Prochaine étape", en: "Next stage", ar: "المرحلة التالية" }, later: { fr: "Ambition", en: "Ambition", ar: "الطموح" } },
  missionEyebrow: { fr: "Mission institutionnelle", en: "Institutional mission", ar: "الرسالة المؤسسية" },
  missionTitle: { fr: "De la donnée à l'action, sur une seule infrastructure.", en: "From evidence to action, on a single infrastructure.", ar: "من الأدلة إلى العمل، على بنية تحتية واحدة." },
  missionLead: {
    fr: "L'AGAC, initiative d'ISEC CHAD, forme une nouvelle génération de leaders climatiques africains. AGAC Intelligence, son infrastructure numérique, réunit les preuves climatiques, la production de connaissances, le renforcement des capacités et l'action collective.",
    en: "AGAC, an initiative of ISEC CHAD, trains a new generation of African climate leaders. AGAC Intelligence, its digital infrastructure, brings climate evidence, knowledge production, capacity development and collective action together.", ar: "تدرّب AGAC، وهي مبادرة من ISEC CHAD، جيلًا جديدًا من القادة المناخيين الأفارقة. وتجمع AGAC Intelligence، بنيتها التحتية الرقمية، الأدلة المناخية وإنتاج المعرفة وتنمية القدرات والعمل الجماعي في بنية تحتية واحدة.",
  },
  intelEyebrow: { fr: "Aperçu de l'intelligence climatique", en: "Climate Intelligence preview", ar: "لمحة عن الذكاء المناخي" },
  intelTitle: { fr: "Chaque indicateur porte sa source, sa méthode et ses limites.", en: "Every indicator carries its source, method and limitations.", ar: "يحمل كل مؤشر مصدره ومنهجيته وحدوده." },
  intelLead: {
    fr: "Un premier tableau de bord sourcé est en ligne : émissions et contribution au réchauffement pour 54 pays africains (Our World in Data). Les indicateurs territoriaux du Tchad ci-dessous afficheront des valeurs lorsque leurs sources seront connectées et validées.",
    en: "A first sourced dashboard is live: emissions and contribution to warming for 54 African countries (Our World in Data). The Chad territorial indicators below will show values once their sources are connected and validated.", ar: "أول لوحة بيانات موثَّقة المصدر متاحة: الانبعاثات والمساهمة في الاحترار لـ 54 بلدًا أفريقيًا (Our World in Data). ستعرض مؤشرات تشاد الإقليمية أدناه قيمها حين تُربط مصادرها ويُصادق عليها.",
  },
  notConnected: { fr: "Source identifiée, non connectée", en: "Source identified, not connected", ar: "المصدر محدَّد، غير متصل" },
  openCatalogue: { fr: "Ouvrir le catalogue d'indicateurs", en: "Open the indicator catalogue", ar: "فتح فهرس المؤشرات" },
  archiveEyebrow: { fr: "Archive institutionnelle", en: "Institutional archive", ar: "الأرشيف المؤسسي" },
  archiveTitle: { fr: "AGAC 2025, en chiffres.", en: "AGAC 2025, in figures.", ar: "AGAC 2025 بالأرقام." },
  archiveLead: {
    fr: "Chiffres de l'édition 2025, présentés comme des activités et une participation, et non comme un impact. Chaque chiffre affiche son état de validation.",
    en: "Figures from the 2025 edition, presented as activities and participation, not as impact. Every figure shows its validation state.", ar: "أرقام دورة 2025، معروضة كأنشطة ومشاركة لا كأثر. يُظهر كل رقم حالة المصادقة عليه.",
  },
  openArchive: { fr: "Consulter l'archive 2025", en: "Open the 2025 archive", ar: "فتح أرشيف 2025" },
  partnersEyebrow: { fr: "Nos partenaires AGAC 2025", en: "Our AGAC 2025 partners", ar: "شركاؤنا في AGAC 2025" },
  partnersTitle: { fr: "Une édition rendue possible par un engagement collectif.", en: "An edition made possible by collective commitment.", ar: "دورة أتاحها التزام جماعي." },
  partnersCta: { fr: "Découvrir tous les partenaires AGAC 2025", en: "Discover all AGAC 2025 partners", ar: "اكتشف جميع شركاء AGAC 2025" },
  achievementsEyebrow: { fr: "Réalisations documentées", en: "Documented achievements", ar: "إنجازات موثَّقة" },
  achievementsTitle: { fr: "Ce que l'édition 2025 a produit.", en: "What the 2025 edition produced.", ar: "ما أنتجته دورة 2025." },
  newsEyebrow: { fr: "Actualités & analyses", en: "News & insights", ar: "أخبار وتحليلات" },
  newsTitle: { fr: "Analyses, annonces et contributions d'experts.", en: "Analysis, announcements and expert contributions.", ar: "تحليلات وإعلانات ومساهمات خبراء." },
  newsEmpty: { fr: "Aucun article publié pour le moment", en: "No articles published yet", ar: "لم تُنشر أي مقالات بعد" },
  newsEmptyBody: { fr: "Les premières publications seront mises en ligne via le CMS éditorial. Nous ne publions pas de contenu fictif.", en: "The first publications will go live through the editorial CMS. We do not publish placeholder content.", ar: "ستُنشر أولى المقالات عبر نظام إدارة المحتوى التحريري. لا ننشر محتوى وهميًا." },
  collabEyebrow: { fr: "Collaborer avec l'AGAC", en: "Collaborate with AGAC", ar: "تعاون مع AGAC" },
  collabTitle: { fr: "Construisons ensemble l'infrastructure climatique de l'Afrique.", en: "Let's build Africa's climate infrastructure together.", ar: "لنبنِ معًا البنية المناخية لأفريقيا." },
  contact: { fr: "Nous contacter", en: "Contact us", ar: "اتصل بنا" },
};

const COLLAB = [
  { icon: Handshake, title: { fr: "Partenariat institutionnel", en: "Institutional partnership", ar: "شراكة مؤسسية" }, body: { fr: "Universités, organisations internationales et institutions publiques.", en: "Universities, international organisations and public institutions.", ar: "الجامعات والمنظمات الدولية والمؤسسات العامة." } },
  { icon: Database, title: { fr: "Données et recherche", en: "Data and research", ar: "البيانات والبحث" }, body: { fr: "Partager des jeux de données validés ou co-produire des analyses.", en: "Share validated datasets or co-produce analysis.", ar: "شارك مجموعات بيانات مُصادَقًا عليها أو شارك في إنتاج التحليلات." } },
  { icon: BookOpen, title: { fr: "Expertise pédagogique", en: "Teaching expertise", ar: "الخبرة التعليمية" }, body: { fr: "Intervenir dans les modules et parcours de l'édition 2026.", en: "Teach in the modules and pathways of the 2026 edition.", ar: "درّس في وحدات دورة 2026 ومساراتها." } },
];

export default function Home() {
  const { t, to, lang } = useLocale();
  // One pause control stops both text animations of the hero (the headline and the phrase below it).
  const [textPaused, setTextPaused] = useState(false);
  const store = usePartners();
  const partners = partnerStore.publishedFor("2025");
  const keyFigures = ARCHIVE_FIGURES.filter((f) => ["weeks", "modules", "participants", "experts"].includes(f.id));

  return (
    <>
      <Seo title="" description={t(STATEMENT)} />

      {/* 1 — HERO: full-bleed cinematic sequence, the navigation floats over it, text anchored bottom left */}
      <section aria-labelledby="hero-title" className="on-dark relative -mt-16 flex min-h-[calc(100svh-2.25rem)] flex-col overflow-hidden bg-canopy pt-16 text-ink-inverse">
        <HeroMedia />
        <div className="container relative flex flex-1 flex-col justify-end pb-14 pt-20 md:pb-20 lg:pb-16">
          <div className={cn("hero-type space-y-5 md:space-y-7", lang === "fr" && "hero-type-fr")}>
            <p className="hero-eyebrow max-w-[36rem] font-semibold md:max-w-none uppercase text-lime fade-in">{t(H.heroEyebrow)}</p>
            <HeroHeadline id="hero-title" lines={t(H.heroTitle).split("\n")} paused={textPaused} className="text-ivory" />
            <div className="fade-in" style={{ "--fade-delay": "650ms" } as CSSProperties}>
              <Typewriter phrases={H.heroPhrases[lang]} paused={textPaused} onPausedChange={setTextPaused} className="hero-sub font-display font-semibold text-lime"
                labels={{ pause: lang === "ar" ? "إيقاف حركة النص مؤقتًا" : lang === "fr" ? "Mettre en pause l'animation du texte" : "Pause the text animation" }} />
            </div>
            <p className="font-editorial max-w-[38rem] text-small leading-relaxed text-ivory sm:text-body md:text-body-lg fade-in" style={{ "--fade-delay": "750ms" } as CSSProperties}>{t(H.heroLead)}</p>
            <div className="flex flex-wrap gap-3 pt-1 fade-in" style={{ "--fade-delay": "850ms" } as CSSProperties}>
              <ButtonLink to={to("explore")} variant="inverse" size="lg">{t(UI.explore)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
              <ButtonLink to={to("formation")} variant="inverse-outline" size="lg">{t(H.programmes)}</ButtonLink>
            </div>
          </div>
        </div>
        <a href="#mission" className="relative mx-auto mb-6 hidden flex-col items-center gap-2 text-caption text-ink-inverse-muted transition-colors hover:text-lime lg:flex">
          {t(H.scroll)}
          <span aria-hidden className="block h-10 w-px overflow-hidden bg-ivory/20"><span className="scroll-cue block h-full w-full bg-lime" /></span>
        </a>
      </section>

      {/* 2 — MISSION */}
      <Section id="mission" labelledBy="mission-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div className="space-y-4">
            <p className="eyebrow">{t(H.missionEyebrow)}</p>
            <h2 id="mission-title" className="text-h2">{t(H.missionTitle)}</h2>
            <p className="text-body-lg text-ink-secondary">{t(H.missionLead)}</p>
            <Link to={to("about")} className="link inline-flex min-h-6 items-center gap-1 text-small font-medium">{t(UI.discoverAgac)}<ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <Stagger as="ol" aria-label={lang === "ar" ? "سلسلة القيمة لدى AGAC" : lang === "fr" ? "Chaîne de valeur AGAC" : "AGAC value chain"} className="relative grid content-start gap-0 border-s-2 border-line-subtle ps-6">
            {CHAIN.map((c, i) => (
              <li key={i} className="relative flex items-baseline gap-4 py-2.5">
                <span aria-hidden className={cn("absolute -start-[31px] top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-surface", i === CHAIN.length - 1 ? "bg-canopy" : "bg-leaf")} />
                <span className="w-6 font-mono text-caption text-ink-secondary tabular">{String(i + 1).padStart(2, "0")}</span>
                <span className={cn("font-display text-h3", i === CHAIN.length - 1 ? "text-canopy" : "text-ink")}>{t(c)}</span>
              </li>
            ))}
          </Stagger>
        </div>
      </Section>

      {/* 2b — Two landscapes side by side: a receding shore and an oasis lake */}
      <Section tone="dark" className="!py-12 md:!py-16">
        <div className="grid gap-8 md:grid-cols-2">
          <Photo photo={THIRD_PARTY_PHOTOS.dryShore} crop dark sizes="(min-width: 768px) 50vw, 100vw" />
          <Photo photo={THIRD_PARTY_PHOTOS.oasisLake} crop dark sizes="(min-width: 768px) 50vw, 100vw" />
        </div>
      </Section>

      {/* 2c — INTEGRATED ARCHITECTURE: five components in a closed loop */}
      <ArchitectureLoop />

      {/* 3 — FIVE SPACES: sticky storytelling (the left column stays while each space scrolls past) */}
      <SpacesStory />

      {/* 4 — CLIMATE INTELLIGENCE PREVIEW */}
      <Section labelledBy="intel-title">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr]">
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="eyebrow">{t(H.intelEyebrow)}</p>
              <h2 id="intel-title" className="text-h2">{t(H.intelTitle)}</h2>
              <p className="text-body-lg text-ink-secondary">{t(H.intelLead)}</p>
            </div>
            <div className="rounded-lg border hairline bg-surface-elevated p-4">
              <AfricaMap emphasis="sahel" variant="light" label={t(H.mapLabel)} className="mx-auto max-w-[19rem]" />
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-caption text-ink-secondary">
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-canopy" />{lang === "ar" ? "تشاد، الإقليم المرجعي" : lang === "fr" ? "Tchad, territoire de référence" : "Chad, reference territory"}</li>
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-leaf [background-image:repeating-linear-gradient(45deg,rgb(var(--moss)/.6)_0_1.5px,transparent_1.5px_4px)]" />{lang === "ar" ? "الساحل، المرحلة التالية" : lang === "fr" ? "Sahel, prochaine étape" : "Sahel, next stage"}</li>
              </ul>
              <div className="mt-4 border-t hairline pt-3">
                <p className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{t(H.coverage)}</p>
                <ol className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                  {COVERAGE_STAGES.map((st, i) => (
                    <li key={i} className="space-y-0.5">
                      <span className="flex items-center gap-1.5 text-small font-semibold text-ink">
                        <span aria-hidden className={cn("size-2 rounded-full", st.status === "active" ? "bg-canopy" : st.status === "next" ? "border border-moss bg-leaf" : "border border-line-strong")} />
                        {t(st.name)}
                      </span>
                      <span className="block text-caption text-ink-secondary">{t(H.stage[st.status])}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <Stagger as="div" className="space-y-3">
            {INDICATORS.slice(0, 4).map((ind) => (
              <Link key={ind.id} to={to("intelligence") + "#" + ind.id} className="lift group block rounded-lg border hairline bg-surface-elevated p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={ind.theme}>{t(THEME_LABEL[ind.theme])}</Tag>
                  <Tag>{t(CLASS_LABEL[ind.classification])}</Tag>
                  <span className="ms-auto font-mono text-caption text-ink-secondary">{ind.unit}</span>
                </div>
                <h3 className="mt-3 text-h3 group-hover:text-canopy">{t(ind.name)}</h3>
                <dl className="mt-2 grid gap-x-6 gap-y-1 text-caption sm:grid-cols-2">
                  <div className="flex gap-1.5"><dt className="text-ink-secondary">{lang === "ar" ? "المصدر:" : lang === "fr" ? "Source :" : "Source:"}</dt><dd className="font-medium">{ind.source.name}</dd></div>
                  <div className="flex gap-1.5"><dt className="text-ink-secondary">{lang === "ar" ? "الفترة:" : lang === "fr" ? "Période :" : "Period:"}</dt><dd className="font-medium">{t(ind.period)}</dd></div>
                </dl>
                <p className="mt-3 flex items-center gap-1.5 text-caption text-status-warning"><span aria-hidden className="size-1.5 rounded-full border border-status-warning" />{t(H.notConnected)}</p>
              </Link>
            ))}
            <div><ButtonLink to={to("intelligence")} variant="secondary" className="mt-2">{t(H.openCatalogue)}<ArrowRight aria-hidden className="size-4" /></ButtonLink></div>
          </Stagger>
        </div>
      </Section>

      {/* 5 — ON THE INFRASTRUCTURE: programmes, knowledge and youth innovation, published records only */}
      <Section tone="sand" labelledBy="highlights-title">
        <SectionHeader id="highlights-title" eyebrow={lang === "ar" ? "على البنية التحتية" : lang === "fr" ? "Sur l'infrastructure" : "On the infrastructure"}
          title={lang === "ar" ? "البرامج والمعرفة والابتكار" : lang === "fr" ? "Programmes, savoirs et innovation" : "Programmes, knowledge and innovation"}
          lead={lang === "ar" ? "المحتوى المنشور بعد المراجعة التحريرية فقط، الأحدث أولًا." : lang === "fr" ? "Uniquement des contenus publiés après validation éditoriale, du plus récent au plus ancien." : "Only content published after editorial review, newest first."} />
        <PlatformHighlights />
      </Section>

      {/* 8 — AGAC 2025 ARCHIVE */}
      <Section tone="dark" labelledBy="archive-title" backdrop={<CinematicBackdrop scene="youth" />}>
        <SectionHeader dark id="archive-title" eyebrow={t(H.archiveEyebrow)} title={t(H.archiveTitle)} lead={t(H.archiveLead)}
          action={<ButtonLink to={to("archive")} variant="inverse-outline">{t(H.openArchive)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>} />
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {keyFigures.map((f) => <FigureStat key={f.id} f={f} dark />)}
        </div>
        <div className="mt-8"><ValidationBadge v="declared" dark /></div>
      </Section>

      {/* 9 — PARTNERS 2025: continuous logo band on white */}
      <Section labelledBy="partners-title" tone="white" className="border-y hairline">
        <SectionHeader id="partners-title" eyebrow={t(H.partnersEyebrow)} title={t(H.partnersTitle)}
          action={<ButtonLink to={to("partners")} variant="secondary">{t(H.partnersCta)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>} />
        {store.status !== "ready" ? (
          <PartnerListState status={store.status} error={store.error} onRetry={() => partnerStore.reload()} />
        ) : partners.length ? (
          <Reveal variant="fade"><PartnerMarquee partners={partners} /></Reveal>
        ) : (
          <EmptyState title={lang === "ar" ? "لا يوجد شركاء منشورون" : lang === "fr" ? "Aucun partenaire publié" : "No published partners"} />
        )}
      </Section>

      {/* 10 — DOCUMENTED ACHIEVEMENTS */}
      <Section tone="white" labelledBy="achv-title" className="border-y hairline">
        <SectionHeader id="achv-title" eyebrow={t(H.achievementsEyebrow)} title={t(H.achievementsTitle)} />
        <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
          {ARCHIVE_OUTPUTS.map((o, i) => (
            <article key={i} className="relative overflow-hidden rounded-lg bg-canopy p-8 text-ink-inverse on-dark">
              <TopoField />
              <div className="relative space-y-4">
                <ScrollText aria-hidden className="size-8 text-lime" />
                <h3 className="text-h2 text-ivory">{t(o.title)}</h3>
                <p className="max-w-prose text-ink-inverse-muted">{t(o.body)}</p>
                <ValidationBadge v={o.validation} dark />
              </div>
            </article>
          ))}
          <div className="flex flex-col justify-between gap-6 rounded-lg border hairline p-8">
            <div className="space-y-2">
              <p className="font-display text-[3.5rem] font-semibold leading-none tracking-[-0.03em] text-canopy"><Counter value={16} locale={lang} /></p>
              <p className="text-small font-medium">{lang === "ar" ? "وحدة موضوعية أُنجزت في 2025" : lang === "fr" ? "modules thématiques dispensés en 2025" : "thematic modules delivered in 2025"}</p>
            </div>
            <p className="text-caption text-ink-secondary">
              {lang === "ar" ? "لن تُنشر النتائج الملاحَظة (التغيّرات المقيسة بعد الدورة) إلا مع منهجية قياسها." : lang === "fr"
                ? "Les résultats observés (changements mesurés après l'édition) seront publiés uniquement avec leur méthode de mesure."
                : "Observed outcomes (changes measured after the edition) will only be published together with their measurement method."}
            </p>
          </div>
        </div>
      </Section>

      {/* 11 — NEWS */}
      <Section labelledBy="news-title">
        <SectionHeader id="news-title" eyebrow={t(H.newsEyebrow)} title={t(H.newsTitle)} />
        <EmptyState icon={Newspaper} title={t(H.newsEmpty)} action={<Link to={to("news")} className={btn("secondary", "sm")}>{t(UI.viewAll)}</Link>}>
          {t(H.newsEmptyBody)}
        </EmptyState>
      </Section>

      {/* 12 — COLLABORATION */}
      <Section tone="sand" labelledBy="collab-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div className="space-y-4">
            <p className="eyebrow">{t(H.collabEyebrow)}</p>
            <h2 id="collab-title" className="text-h2">{t(H.collabTitle)}</h2>
            <ButtonLink to={to("contact")} size="lg">{t(H.contact)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
          <Stagger className="grid gap-4 sm:grid-cols-3">
            {COLLAB.map((c, i) => (
              <li key={i} className="space-y-2 rounded-lg bg-surface-elevated p-5">
                <c.icon aria-hidden className="size-5 text-moss-ink" />
                <h3 className="text-small font-semibold">{t(c.title)}</h3>
                <p className="text-caption text-ink-secondary">{t(c.body)}</p>
              </li>
            ))}
          </Stagger>
        </div>
      </Section>
    </>
  );
}

/** Sticky storytelling: the left column stays in place while the five spaces scroll past. */
function SpacesStory() {
  const { t, to, lang } = useLocale();
  const [active, setActive] = useState(PILLARS[0].id);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>("[data-space]");
    if (!items || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.getAttribute("data-space") as typeof active);
    }, { rootMargin: "-45% 0px -45% 0px" });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section aria-labelledby="spaces-title" className="border-y hairline bg-surface-elevated">
      <div className="container grid gap-10 py-16 md:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <Reveal className="space-y-4">
            <p className="eyebrow">{t(H.spacesEyebrow)}</p>
            <h2 id="spaces-title" className="text-h1">{t(H.spacesTitle)}</h2>
            <p className="font-editorial text-body-lg text-ink-secondary">{t(H.spacesLead)}</p>
          </Reveal>
          <nav aria-label={lang === "ar" ? "الفضاءات الخمسة" : lang === "fr" ? "Les cinq espaces" : "The five spaces"} className="hidden pt-4 lg:block">
            <ol className="space-y-1 border-s-2 border-line-subtle">
              {PILLARS.map((p) => (
                <li key={p.id}>
                  <a href={`#space-${p.id}`} aria-current={active === p.id ? "true" : undefined}
                    className={cn("-ms-0.5 flex items-baseline gap-3 border-s-2 py-1.5 ps-4 transition-colors duration-300",
                      active === p.id ? "border-canopy text-canopy" : "border-transparent text-ink-secondary hover:text-canopy")}>
                    <span className="font-mono text-caption tabular">{p.index}</span>
                    <span className={cn("font-display font-semibold transition-[font-size] duration-300", active === p.id ? "text-h3" : "text-small")}>{t(p.name)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <ol ref={listRef} className="space-y-6 lg:space-y-[18vh] lg:py-[8vh]">
          {PILLARS.map((p, i) => (
            <li key={p.id} id={`space-${p.id}`} data-space={p.id} className="scroll-mt-28">
              <Reveal as="article" className="lift group relative flex flex-col gap-5 rounded-xl border hairline bg-surface p-6 md:p-8">
                <div className="flex items-start justify-between">
                  <PillarGlyph tone={p.tone} index={i + 1} />
                  <span className="font-mono text-caption text-ink-secondary">{p.index} / 05</span>
                </div>
                <div className="space-y-1.5">
                  <p className="text-caption font-medium text-moss-ink">{t(p.tagline)}</p>
                  <h3 className="text-h2"><Link to={to(p.route)} className="after:absolute after:inset-0 group-hover:text-canopy">{t(p.name)}</Link></h3>
                </div>
                <p className="text-ink-secondary">{t(p.summary)}</p>
                <ul className="grid gap-2 border-t hairline pt-4 text-small">
                  {p.capabilities.map((c, ci) => (
                    <li key={ci} className="flex items-start justify-between gap-3">
                      <span>{t(c.label)}</span>
                      <StatusPill status={c.status} />
                    </li>
                  ))}
                </ul>
                <span className="mt-1 inline-flex items-center gap-1.5 text-small font-semibold text-canopy">
                  {t(H.enterSpace)}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </span>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
