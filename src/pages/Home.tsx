import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Handshake, Newspaper, Database, ScrollText } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { PlatformHighlights } from "@/components/PlatformHighlights";
import { UI } from "@/content/ui";
import { CHAIN, PILLARS } from "@/content/pillars";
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
import { Counter, Reveal, SplitWords, Stagger, Typewriter, useParallax } from "@/components/motion";
import { Photo } from "@/components/Photo";
import { CinematicBackdrop } from "@/components/CinematicBackdrop";
import { PHOTOS } from "@/content/photos";

const H = {
  heroTitle: {
    fr: "Relier les esprits africains.\nFaire progresser l'intelligence climatique.\nTransformer les avenirs.",
    en: "Connecting African Minds.\nAdvancing Climate Intelligence.\nTransforming Futures.",
  },
  typewriter: {
    fr: ["Apprendre. Comprendre. Transformer.", "Du savoir à l'action climatique.", "Former la prochaine génération de leaders climatiques africains.", "De l'intelligence collective à l'impact collectif."],
    en: ["Learn. Understand. Transform.", "Knowledge into Climate Action.", "Empowering Africa's Next Climate Leaders.", "From Collective Intelligence to Collective Impact."],
  },
  programmes: { fr: "Découvrir les programmes", en: "Discover the programmes" },
  scroll: { fr: "Défiler", en: "Scroll" },
  spacesEyebrow: { fr: "Cinq espaces, une plateforme", en: "Five spaces, one platform" },
  spacesTitle: { fr: "Un seul compte pour apprendre, analyser et agir.", en: "One account to learn, analyse and act." },
  spacesLead: { fr: "La recherche couvre toute la plateforme. Pour chaque espace, nous indiquons ce qui fonctionne déjà et ce qui est encore en préparation.", en: "Search covers the whole platform. For each space, we show what already works and what is still in preparation." },
  enterSpace: { fr: "Entrer dans l'espace", en: "Enter the space" },
  heroLead: {
    fr: "Une infrastructure panafricaine qui connecte données climatiques, connaissances, formation, leadership et innovation pour renforcer la capacité d'action des nouvelles générations.",
    en: "A Pan-African infrastructure connecting climate data, knowledge, learning, leadership and innovation to strengthen the capacity of new generations to act.",
  },
  mapLabel: { fr: "Carte de l'Afrique. Le Tchad, territoire de référence, est mis en évidence.", en: "Map of Africa. Chad, the reference territory, is highlighted." },
  coverage: { fr: "Couverture géographique", en: "Geographic coverage" },
  stage: { active: { fr: "Territoire de référence", en: "Reference territory" }, next: { fr: "Prochaine étape", en: "Next stage" }, later: { fr: "Ambition", en: "Ambition" } },
  missionEyebrow: { fr: "Mission institutionnelle", en: "Institutional mission" },
  missionTitle: { fr: "De la donnée à l'action, sur une seule plateforme.", en: "From evidence to action, on a single platform." },
  missionLead: {
    fr: "L'AGAC forme une nouvelle génération de leaders climatiques africains. AGAC Intelligence réunit sur une même plateforme les preuves climatiques, la production de connaissances, le renforcement des capacités et l'action collective.",
    en: "AGAC trains a new generation of African climate leaders. AGAC Intelligence brings climate evidence, knowledge production, capacity development and collective action together on one platform.",
  },
  intelEyebrow: { fr: "Aperçu de l'intelligence climatique", en: "Climate Intelligence preview" },
  intelTitle: { fr: "Chaque indicateur porte sa source, sa méthode et ses limites.", en: "Every indicator carries its source, method and limitations." },
  intelLead: {
    fr: "Un premier tableau de bord sourcé est en ligne : émissions et contribution au réchauffement pour 54 pays africains (Our World in Data). Les indicateurs territoriaux du Tchad ci-dessous afficheront des valeurs lorsque leurs sources seront connectées et validées.",
    en: "A first sourced dashboard is live: emissions and contribution to warming for 54 African countries (Our World in Data). The Chad territorial indicators below will show values once their sources are connected and validated.",
  },
  notConnected: { fr: "Source identifiée, non connectée", en: "Source identified, not connected" },
  openCatalogue: { fr: "Ouvrir le catalogue d'indicateurs", en: "Open the indicator catalogue" },
  archiveEyebrow: { fr: "Archive institutionnelle", en: "Institutional archive" },
  archiveTitle: { fr: "AGAC 2025, en chiffres.", en: "AGAC 2025, in figures." },
  archiveLead: {
    fr: "Chiffres de l'édition 2025, présentés comme des activités et une participation, et non comme un impact. Chaque chiffre affiche son état de validation.",
    en: "Figures from the 2025 edition, presented as activities and participation, not as impact. Every figure shows its validation state.",
  },
  openArchive: { fr: "Consulter l'archive 2025", en: "Open the 2025 archive" },
  partnersEyebrow: { fr: "Nos partenaires AGAC 2025", en: "Our AGAC 2025 partners" },
  partnersTitle: { fr: "Une édition rendue possible par un engagement collectif.", en: "An edition made possible by collective commitment." },
  partnersCta: { fr: "Découvrir tous les partenaires AGAC 2025", en: "Discover all AGAC 2025 partners" },
  achievementsEyebrow: { fr: "Réalisations documentées", en: "Documented achievements" },
  achievementsTitle: { fr: "Ce que l'édition 2025 a produit.", en: "What the 2025 edition produced." },
  newsEyebrow: { fr: "Actualités & analyses", en: "News & insights" },
  newsTitle: { fr: "Analyses, annonces et contributions d'experts.", en: "Analysis, announcements and expert contributions." },
  newsEmpty: { fr: "Aucun article publié pour le moment", en: "No articles published yet" },
  newsEmptyBody: { fr: "Les premières publications seront mises en ligne via le CMS éditorial. Nous ne publions pas de contenu fictif.", en: "The first publications will go live through the editorial CMS. We do not publish placeholder content." },
  collabEyebrow: { fr: "Collaborer avec l'AGAC", en: "Collaborate with AGAC" },
  collabTitle: { fr: "Construisons ensemble l'infrastructure climatique de l'Afrique.", en: "Let's build Africa's climate infrastructure together." },
  contact: { fr: "Nous contacter", en: "Contact us" },
};

const COLLAB = [
  { icon: Handshake, title: { fr: "Partenariat institutionnel", en: "Institutional partnership" }, body: { fr: "Universités, organisations internationales et institutions publiques.", en: "Universities, international organisations and public institutions." } },
  { icon: Database, title: { fr: "Données et recherche", en: "Data and research" }, body: { fr: "Partager des jeux de données validés ou co-produire des analyses.", en: "Share validated datasets or co-produce analysis." } },
  { icon: BookOpen, title: { fr: "Expertise pédagogique", en: "Teaching expertise" }, body: { fr: "Intervenir dans les modules et parcours de l'édition 2026.", en: "Teach in the modules and pathways of the 2026 edition." } },
];

export default function Home() {
  const { t, to, lang } = useLocale();
  const store = usePartners();
  const partners = partnerStore.publishedFor("2025");
  const keyFigures = ARCHIVE_FIGURES.filter((f) => ["weeks", "modules", "participants", "experts"].includes(f.id));
  const topoRef = useParallax<HTMLDivElement>(0.12);
  const mapRef = useParallax<HTMLDivElement>(-0.05);

  return (
    <>
      <Seo title="" description={t(UI.positioning)} />

      {/* 1 — HERO: monumental title, typewriter, progressive subtitle; the header floats over it */}
      <section aria-labelledby="hero-title" className="on-dark relative -mt-16 flex flex-col overflow-hidden bg-canopy pt-16 text-ink-inverse lg:min-h-[calc(100svh-2.25rem)]">
        <CinematicBackdrop scene="sahel" priority />
        <div ref={topoRef} aria-hidden className="absolute inset-0 opacity-60"><TopoField /></div>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(55%_60%_at_75%_40%,rgb(var(--forest)/0.55),transparent_70%)]" />
        <div className="container relative grid flex-1 items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.35fr_1fr] lg:py-16">
          <div className="space-y-7">
            <p className="eyebrow fade-in">{t(UI.positioning)}</p>
            <h1 id="hero-title" className="text-hero text-ivory">
              {t(H.heroTitle).split("\n").map((line, i) => (
                <span key={i} className="block"><SplitWords text={line} start={150 + i * 260} /></span>
              ))}
            </h1>
            <div className="fade-in" style={{ "--fade-delay": "550ms" } as CSSProperties}>
              <Typewriter phrases={H.typewriter[lang]} className="font-display text-h2 font-semibold text-lime"
                labels={{ pause: lang === "fr" ? "Mettre en pause l'animation du texte" : "Pause the text animation" }} />
            </div>
            <p className="font-editorial max-w-measure text-body-lg text-ink-inverse-muted fade-in" style={{ "--fade-delay": "700ms" } as CSSProperties}>{t(H.heroLead)}</p>
            <div className="flex flex-wrap gap-3 fade-in" style={{ "--fade-delay": "850ms" } as CSSProperties}>
              <ButtonLink to={to("explore")} variant="inverse" size="lg">{t(UI.explore)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
              <ButtonLink to={to("formation")} variant="inverse-outline" size="lg">{t(H.programmes)}</ButtonLink>
            </div>
          </div>
          <div ref={mapRef} className="relative mx-auto w-full max-w-md lg:max-w-none">
            <Reveal variant="mask" delay={300}><AfricaMap emphasis="chad" variant="dark" label={t(H.mapLabel)} /></Reveal>
            <Reveal delay={700} className="mt-4 rounded-lg border border-line-inverse bg-canopy/70 p-4 backdrop-blur">
              <p className="mb-3 text-meta font-semibold uppercase text-leaf">{t(H.coverage)}</p>
              <ol className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                {COVERAGE_STAGES.map((s, i) => (
                  <li key={i} className="space-y-0.5">
                    <span className={cn("flex items-center gap-1.5 text-small font-semibold", s.status === "active" ? "text-lime" : "text-ivory/90")}>
                      <span aria-hidden className={cn("size-2 rounded-full", s.status === "active" ? "bg-lime" : s.status === "next" ? "border border-leaf bg-leaf/40" : "border border-ivory/50")} />
                      {t(s.name)}
                    </span>
                    <span className="block text-caption text-ink-inverse-muted">{t(H.stage[s.status])}</span>
                  </li>
                ))}
              </ol>
            </Reveal>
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
          <Stagger as="ol" aria-label={lang === "fr" ? "Chaîne de valeur AGAC" : "AGAC value chain"} className="relative grid content-start gap-0 border-l-2 border-line-subtle pl-6">
            {CHAIN.map((c, i) => (
              <li key={i} className="relative flex items-baseline gap-4 py-2.5">
                <span aria-hidden className={cn("absolute -left-[31px] top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-surface", i === CHAIN.length - 1 ? "bg-canopy" : "bg-leaf")} />
                <span className="w-6 font-mono text-caption text-ink-secondary tabular">{String(i + 1).padStart(2, "0")}</span>
                <span className={cn("font-display text-h3", i === CHAIN.length - 1 ? "text-canopy" : "text-ink")}>{t(c)}</span>
              </li>
            ))}
          </Stagger>
        </div>
      </Section>

      {/* 2b — The territory, seen from space (public-domain NASA photograph, credited) */}
      <Section tone="dark" className="!py-12 md:!py-16">
        <Photo photo={PHOTOS.lakeChadIss2025} dark sizes="(min-width: 1280px) 1200px, 100vw" />
      </Section>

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
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-canopy" />{lang === "fr" ? "Tchad, territoire de référence" : "Chad, reference territory"}</li>
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-leaf [background-image:repeating-linear-gradient(45deg,rgb(var(--moss)/.6)_0_1.5px,transparent_1.5px_4px)]" />{lang === "fr" ? "Sahel, prochaine étape" : "Sahel, next stage"}</li>
              </ul>
            </div>
          </div>
          <Stagger as="div" className="space-y-3">
            {INDICATORS.slice(0, 4).map((ind) => (
              <Link key={ind.id} to={to("intelligence") + "#" + ind.id} className="lift group block rounded-lg border hairline bg-surface-elevated p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={ind.theme}>{t(THEME_LABEL[ind.theme])}</Tag>
                  <Tag>{t(CLASS_LABEL[ind.classification])}</Tag>
                  <span className="ml-auto font-mono text-caption text-ink-secondary">{ind.unit}</span>
                </div>
                <h3 className="mt-3 text-h3 group-hover:text-canopy">{t(ind.name)}</h3>
                <dl className="mt-2 grid gap-x-6 gap-y-1 text-caption sm:grid-cols-2">
                  <div className="flex gap-1.5"><dt className="text-ink-secondary">{lang === "fr" ? "Source :" : "Source:"}</dt><dd className="font-medium">{ind.source.name}</dd></div>
                  <div className="flex gap-1.5"><dt className="text-ink-secondary">{lang === "fr" ? "Période :" : "Period:"}</dt><dd className="font-medium">{t(ind.period)}</dd></div>
                </dl>
                <p className="mt-3 flex items-center gap-1.5 text-caption text-status-warning"><span aria-hidden className="size-1.5 rounded-full border border-status-warning" />{t(H.notConnected)}</p>
              </Link>
            ))}
            <div><ButtonLink to={to("intelligence")} variant="secondary" className="mt-2">{t(H.openCatalogue)}<ArrowRight aria-hidden className="size-4" /></ButtonLink></div>
          </Stagger>
        </div>
      </Section>

      {/* 5 — ON THE PLATFORM: programmes, knowledge and youth innovation, published records only */}
      <Section tone="sand" labelledBy="highlights-title">
        <SectionHeader id="highlights-title" eyebrow={lang === "fr" ? "Sur la plateforme" : "On the platform"}
          title={lang === "fr" ? "Programmes, savoirs et innovation" : "Programmes, knowledge and innovation"}
          lead={lang === "fr" ? "Uniquement des contenus publiés après validation éditoriale, du plus récent au plus ancien." : "Only content published after editorial review, newest first."} />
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
          <EmptyState title={lang === "fr" ? "Aucun partenaire publié" : "No published partners"} />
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
              <p className="text-small font-medium">{lang === "fr" ? "modules thématiques dispensés en 2025" : "thematic modules delivered in 2025"}</p>
            </div>
            <p className="text-caption text-ink-secondary">
              {lang === "fr"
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
          <nav aria-label={lang === "fr" ? "Les cinq espaces" : "The five spaces"} className="hidden pt-4 lg:block">
            <ol className="space-y-1 border-l-2 border-line-subtle">
              {PILLARS.map((p) => (
                <li key={p.id}>
                  <a href={`#space-${p.id}`} aria-current={active === p.id ? "true" : undefined}
                    className={cn("-ml-0.5 flex items-baseline gap-3 border-l-2 py-1.5 pl-4 transition-colors duration-300",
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
                  {t(H.enterSpace)}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
