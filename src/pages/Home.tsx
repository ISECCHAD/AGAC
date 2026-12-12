import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Handshake, Microscope, Newspaper, Network, Database, ScrollText } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { UI } from "@/content/ui";
import { CHAIN, PILLARS } from "@/content/pillars";
import { COVERAGE_STAGES, INDICATORS, CLASS_LABEL, THEME_LABEL } from "@/content/indicators";
import { ARCHIVE_FIGURES, ARCHIVE_OUTPUTS } from "@/content/archive2025";
import { ButtonLink, EmptyState, Section, SectionHeader, StatusPill, Tag, btn } from "@/components/ui";
import { AfricaMap } from "@/components/viz/AfricaMap";
import { PillarGlyph, TopoField } from "@/components/viz/Topo";
import { PartnerListState, PartnerLogo } from "@/components/partners";
import { FigureStat, ValidationBadge } from "@/components/archive";
import { Seo } from "@/components/layout/Seo";
import { partnerStore, usePartners } from "@/lib/partnerStore";
import { cn } from "@/lib/cn";

const H = {
  heroTitle: { fr: "L'intelligence climatique au service de la transformation de l'Afrique.", en: "Climate intelligence for Africa's transformation." },
  heroLead: {
    fr: "Une infrastructure panafricaine qui connecte données climatiques, connaissances, formation, leadership et innovation pour renforcer la capacité d'action des nouvelles générations.",
    en: "A Pan-African infrastructure connecting climate data, knowledge, learning, leadership and innovation to strengthen the capacity of new generations to act.",
  },
  mapLabel: { fr: "Carte de l'Afrique — le Tchad, territoire de référence, est mis en évidence.", en: "Map of Africa — Chad, the reference territory, is highlighted." },
  coverage: { fr: "Couverture géographique", en: "Geographic coverage" },
  stage: { active: { fr: "Territoire de référence", en: "Reference territory" }, next: { fr: "Prochaine étape", en: "Next stage" }, later: { fr: "Ambition", en: "Ambition" } },
  missionEyebrow: { fr: "Mission institutionnelle", en: "Institutional mission" },
  missionTitle: { fr: "De la donnée à l'impact, dans un seul écosystème.", en: "From evidence to impact, in one ecosystem." },
  missionLead: {
    fr: "L'AGAC forme une nouvelle génération de leaders climatiques africains. AGAC Intelligence relie, dans un même produit, les preuves climatiques, la production de connaissances, le renforcement des capacités et l'action collective.",
    en: "AGAC trains a new generation of African climate leaders. AGAC Intelligence connects climate evidence, knowledge production, capacity development and collective action in a single product.",
  },
  pillarsEyebrow: { fr: "Cinq piliers stratégiques", en: "Five strategic pillars" },
  pillarsTitle: { fr: "Des capacités connectées, pas des sites séparés.", en: "Connected capabilities, not separate websites." },
  pillarsLead: { fr: "Un compte, une recherche, un système de design. Chaque pilier indique honnêtement son état d'avancement.", en: "One account, one search, one design system. Each pillar states its actual development status." },
  intelEyebrow: { fr: "Aperçu — Intelligence climatique", en: "Preview — Climate Intelligence" },
  intelTitle: { fr: "Chaque indicateur porte sa source, sa méthode et ses limites.", en: "Every indicator carries its source, method and limitations." },
  intelLead: {
    fr: "Un premier tableau de bord sourcé est en ligne : émissions et contribution au réchauffement pour 54 pays africains (Our World in Data). Les indicateurs territoriaux du Tchad ci-dessous afficheront des valeurs lorsque leurs sources seront connectées et validées.",
    en: "A first sourced dashboard is live: emissions and contribution to warming for 54 African countries (Our World in Data). The Chad territorial indicators below will show values once their sources are connected and validated.",
  },
  notConnected: { fr: "Source identifiée — non connectée", en: "Source identified — not connected" },
  openCatalogue: { fr: "Ouvrir le catalogue d'indicateurs", en: "Open the indicator catalogue" },
  journeyEyebrow: { fr: "Apprendre · Rechercher · Se connecter", en: "Learn · Research · Connect" },
  journeyTitle: { fr: "Un parcours continu, de l'indicateur à l'action.", en: "One continuous journey, from indicator to action." },
  archiveEyebrow: { fr: "Archive institutionnelle", en: "Institutional archive" },
  archiveTitle: { fr: "AGAC 2025, en chiffres.", en: "AGAC 2025, in figures." },
  archiveLead: {
    fr: "Chiffres de l'édition 2025, présentés comme des activités et une participation — pas comme un impact. Chaque chiffre affiche son état de validation.",
    en: "Figures from the 2025 edition, presented as activities and participation — not impact. Every figure shows its validation state.",
  },
  openArchive: { fr: "Consulter l'archive 2025", en: "Open the 2025 archive" },
  partnersEyebrow: { fr: "Nos partenaires — AGAC 2025", en: "Our Partners — AGAC 2025" },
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
  const curated = partners.slice(0, 8);
  const keyFigures = ARCHIVE_FIGURES.filter((f) => ["weeks", "modules", "participants", "experts"].includes(f.id));

  return (
    <>
      <Seo title="" description={t(UI.positioning)} />

      {/* 1 — HERO */}
      <section aria-labelledby="hero-title" className="on-dark relative overflow-hidden bg-canopy text-ink-inverse">
        <TopoField />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_60%_at_75%_40%,rgb(var(--forest)/0.9),transparent_70%)]" />
        <div className="container relative grid items-center gap-10 py-16 md:py-20 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div className="space-y-7">
            <p className="eyebrow">{t(UI.positioning)}</p>
            <h1 id="hero-title" className="text-display text-ivory">{t(H.heroTitle)}</h1>
            <p className="max-w-measure text-body-lg text-ink-inverse-muted">{t(H.heroLead)}</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to={to("explore")} variant="inverse" size="lg">{t(UI.explore)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
              <ButtonLink to={to("about")} variant="inverse-outline" size="lg">{t(UI.discoverAgac)}</ButtonLink>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <AfricaMap emphasis="chad" variant="dark" label={t(H.mapLabel)} />
            <div className="mt-4 rounded-lg border border-line-inverse bg-canopy/70 p-4 backdrop-blur">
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
            </div>
          </div>
        </div>
      </section>

      {/* 2 — MISSION */}
      <Section labelledBy="mission-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div className="space-y-4">
            <p className="eyebrow">{t(H.missionEyebrow)}</p>
            <h2 id="mission-title" className="text-h2">{t(H.missionTitle)}</h2>
            <p className="text-body-lg text-ink-secondary">{t(H.missionLead)}</p>
            <Link to={to("about")} className="link inline-flex items-center gap-1 text-small font-medium">{t(UI.discoverAgac)}<ArrowRight aria-hidden className="size-4" /></Link>
          </div>
          <ol aria-label={lang === "fr" ? "Chaîne de valeur AGAC" : "AGAC value chain"} className="relative grid content-start gap-0 border-l-2 border-line-subtle pl-6">
            {CHAIN.map((c, i) => (
              <li key={i} className="relative flex items-baseline gap-4 py-2.5">
                <span aria-hidden className={cn("absolute -left-[31px] top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-surface", i === CHAIN.length - 1 ? "bg-canopy" : "bg-leaf")} />
                <span className="w-6 font-mono text-caption text-ink-secondary tabular">{String(i + 1).padStart(2, "0")}</span>
                <span className={cn("font-display text-h3", i === CHAIN.length - 1 ? "text-canopy" : "text-ink")}>{t(c)}</span>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* 3 — FIVE PILLARS */}
      <Section tone="white" labelledBy="pillars-title" className="border-y hairline">
        <SectionHeader id="pillars-title" eyebrow={t(H.pillarsEyebrow)} title={t(H.pillarsTitle)} lead={t(H.pillarsLead)} />
        <ul className="grid gap-px overflow-hidden rounded-lg border hairline bg-line-subtle sm:grid-cols-2 lg:grid-cols-5">
          {PILLARS.map((p, i) => (
            <li key={p.id} className="group relative flex flex-col gap-4 bg-surface-elevated p-6 transition-colors hover:bg-ivory">
              <div className="flex items-start justify-between">
                <PillarGlyph tone={p.tone} index={i + 1} />
                <span className="font-mono text-caption text-ink-secondary">{p.index}</span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-h3"><Link to={to(p.route)} className="after:absolute after:inset-0">{t(p.name)}</Link></h3>
                <p className="text-caption font-medium text-moss-ink">{t(p.tagline)}</p>
              </div>
              <p className="text-small text-ink-secondary">{t(p.summary)}</p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <StatusPill status={p.status} />
                <ArrowRight aria-hidden className="size-4 text-ink-secondary transition-transform group-hover:translate-x-0.5 group-hover:text-canopy" />
              </div>
            </li>
          ))}
        </ul>
      </Section>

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
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-canopy" />{lang === "fr" ? "Tchad — territoire de référence" : "Chad — reference territory"}</li>
                <li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-leaf [background-image:repeating-linear-gradient(45deg,rgb(var(--moss)/.6)_0_1.5px,transparent_1.5px_4px)]" />{lang === "fr" ? "Sahel — prochaine étape" : "Sahel — next stage"}</li>
              </ul>
            </div>
          </div>
          <div className="space-y-3">
            {INDICATORS.slice(0, 4).map((ind) => (
              <Link key={ind.id} to={to("intelligence") + "#" + ind.id} className="group block rounded-lg border hairline bg-surface-elevated p-5 transition-shadow hover:shadow-lg">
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
            <ButtonLink to={to("intelligence")} variant="secondary" className="mt-2">{t(H.openCatalogue)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
          </div>
        </div>
      </Section>

      {/* 5–7 — LEARNING · RESEARCH · NETWORK */}
      <Section tone="sand" labelledBy="journey-title">
        <SectionHeader id="journey-title" eyebrow={t(H.journeyEyebrow)} title={t(H.journeyTitle)} />
        <div className="grid gap-5 md:grid-cols-3">
          {(["formation", "datalab", "connect"] as const).map((id) => {
            const p = PILLARS.find((x) => x.id === id)!;
            const Icon = { formation: BookOpen, datalab: Microscope, connect: Network }[id];
            return (
              <article key={id} className="flex flex-col gap-4 rounded-lg border hairline bg-surface-elevated p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-md bg-canopy text-lime"><Icon aria-hidden className="size-5" /></span>
                  <StatusPill status={p.status} />
                </div>
                <h3 className="text-h3">{t(p.name)}</h3>
                <p className="text-small text-ink-secondary">{t(p.summary)}</p>
                <ul className="space-y-1.5 border-t hairline pt-4 text-small">
                  {p.capabilities.slice(0, 3).map((c, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-moss" />{t(c.label)}</li>)}
                </ul>
                <Link to={to(p.route)} className="link mt-auto inline-flex items-center gap-1 text-small font-medium">{t(UI.learnMore)}<ArrowRight aria-hidden className="size-4" /></Link>
              </article>
            );
          })}
        </div>
      </Section>

      {/* 8 — AGAC 2025 ARCHIVE */}
      <Section tone="dark" labelledBy="archive-title" className="relative overflow-hidden">
        <SectionHeader dark id="archive-title" eyebrow={t(H.archiveEyebrow)} title={t(H.archiveTitle)} lead={t(H.archiveLead)}
          action={<ButtonLink to={to("archive")} variant="inverse-outline">{t(H.openArchive)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>} />
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {keyFigures.map((f) => <FigureStat key={f.id} f={f} dark />)}
        </div>
        <div className="mt-8"><ValidationBadge v="declared" dark /></div>
      </Section>

      {/* 9 — PARTNERS 2025 */}
      <Section labelledBy="partners-title">
        <SectionHeader id="partners-title" eyebrow={t(H.partnersEyebrow)} title={t(H.partnersTitle)}
          action={<ButtonLink to={to("partners")} variant="secondary">{t(H.partnersCta)}<ArrowRight aria-hidden className="size-4" /></ButtonLink>} />
        {store.status !== "ready" ? (
          <PartnerListState status={store.status} error={store.error} onRetry={() => partnerStore.reload()} />
        ) : curated.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {curated.map((p) => (
              <li key={p.id}>
                <Link to={to("partners", p.slug)} className="block rounded-md border hairline transition-shadow hover:shadow-lg">
                  <PartnerLogo partner={p} size="md" />
                </Link>
              </li>
            ))}
          </ul>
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
              <p className="font-display text-[3.5rem] font-semibold leading-none tracking-[-0.03em] text-canopy">16</p>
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
          <ul className="grid gap-4 sm:grid-cols-3">
            {COLLAB.map((c, i) => (
              <li key={i} className="space-y-2 rounded-lg bg-surface-elevated p-5">
                <c.icon aria-hidden className="size-5 text-moss-ink" />
                <h3 className="text-small font-semibold">{t(c.title)}</h3>
                <p className="text-caption text-ink-secondary">{t(c.body)}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
