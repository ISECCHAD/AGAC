import { Link } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { PILLARS, type Pillar } from "@/content/pillars";
import { EmptyState, Notice, PageHeader, Section, StatusPill, Tag, btn } from "@/components/ui";
import { PillarGlyph } from "@/components/viz/Topo";
import { Seo } from "@/components/layout/Seo";
import type { L } from "@/i18n/locale";

/** Module-specific integrity notes required by the brief. */
const EXTRA: Partial<Record<Pillar["id"], { tone: "warning" | "integrity"; title: L; body: L }>> = {
  innovation: {
    tone: "warning",
    title: { fr: "Pas de fonds, pas de levée de fonds", en: "No fund, no fundraising" },
    body: {
      fr: "Cet espace sert à découvrir des opportunités et à mettre en relation. L'AGAC n'y gère aucun fonds d'amorçage ni portefeuille d'investissement, et ne publie un financement que lorsque sa disponibilité est confirmée par l'organisme qui l'offre.",
      en: "This space is for discovering opportunities and making connections. AGAC operates no seed fund or investment portfolio here, and lists funding only once the offering organisation has confirmed its availability.",
    },
  },
  formation: {
    tone: "integrity",
    title: { fr: "Certificats", en: "Certificates" },
    body: { fr: "Un certificat ne sera délivré que lorsque les conditions d'achèvement réelles auront été remplies et vérifiées.", en: "A certificate will be issued only once actual completion requirements have been met and verified." },
  },
  connect: {
    tone: "integrity",
    title: { fr: "Confidentialité par défaut", en: "Private by default" },
    body: { fr: "Aucune information personnelle ne sera visible sans consentement explicite. Signalement et modération seront disponibles dès l'ouverture.", en: "No personal information will be visible without explicit consent. Reporting and moderation will be available from launch." },
  },
  datalab: {
    tone: "integrity",
    title: { fr: "Synthèses IA ancrées dans les sources", en: "Source-grounded AI summaries" },
    body: { fr: "Toute synthèse générée citera les documents consultables dont elle provient et distinguera faits vérifiés et interprétations.", en: "Any generated summary will cite the accessible documents it draws on and distinguish verified facts from interpretation." },
  },
};

export default function ModulePage({ pillar }: { pillar: Pillar["id"] }) {
  const { t, to, lang } = useLocale();
  const p = PILLARS.find((x) => x.id === pillar)!;
  const idx = PILLARS.indexOf(p);
  const extra = EXTRA[pillar];
  const next = PILLARS[(idx + 1) % PILLARS.length];
  return (
    <>
      <Seo title={t(p.name)} description={t(p.summary)} />
      <PageHeader eyebrow={`${p.index} · ${t(p.tagline)}`} title={t(p.name)} lead={t(p.summary)}>
        <div className="flex flex-wrap items-center gap-2 pt-2"><StatusPill status={p.status} /><Tag>{lang === "fr" ? "Calendrier" : "Timeline"} : {p.phase}</Tag></div>
      </PageHeader>
      <Section className="!pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-8">
            <EmptyState title={lang === "fr" ? "Ce module n'est pas encore ouvert" : "This module is not open yet"}
              action={<Link to={to("contact")} className={btn("secondary", "sm")}>{lang === "fr" ? "Être informé·e de l'ouverture" : "Get notified at launch"}</Link>}>
              {lang === "fr"
                ? "Les capacités ci-dessous sont planifiées dans la feuille de route. Aucune n'est présentée comme opérationnelle avant d'avoir été mise en œuvre et testée."
                : "The capabilities below are planned in the roadmap. None is presented as operational before it has been implemented and tested."}
            </EmptyState>
            <div>
              <h2 className="mb-4 text-h3">{lang === "fr" ? "Capacités prévues" : "Planned capabilities"}</h2>
              <ul className="divide-y divide-line-subtle rounded-md border hairline bg-surface-elevated">
                {p.capabilities.map((c, i) => <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>)}
              </ul>
            </div>
            {extra && <Notice tone={extra.tone} title={t(extra.title)}>{t(extra.body)}</Notice>}
          </div>
          <aside className="space-y-4">
            <div className="rounded-lg border hairline bg-surface-elevated p-6">
              <PillarGlyph tone={p.tone} index={idx + 1} />
              <h2 className="mt-4 flex items-center gap-2 text-small font-semibold"><Users aria-hidden className="size-4 text-moss-ink" />{lang === "fr" ? "Publics principaux" : "Primary users"}</h2>
              <p className="mt-1 text-small text-ink-secondary">{t(p.users)}</p>
            </div>
            <Link to={to(next.route)} className="group flex items-center justify-between rounded-lg bg-canopy p-6 text-ivory">
              <span><span className="block text-meta uppercase text-leaf">{lang === "fr" ? "Pilier suivant" : "Next pillar"}</span><span className="font-display text-h3 text-ivory">{t(next.name)}</span></span>
              <ArrowRight aria-hidden className="size-5 text-lime transition-transform group-hover:translate-x-1" />
            </Link>
          </aside>
        </div>
      </Section>
    </>
  );
}
