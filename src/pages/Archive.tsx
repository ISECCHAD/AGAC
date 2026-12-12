import { ArrowRight, ScrollText } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { AMBITIONS, ARCHIVE_FIGURES, ARCHIVE_OUTPUTS, ARCHIVE_SECTIONS } from "@/content/archive2025";
import { ButtonLink, EmptyState, Notice, PageHeader, Section } from "@/components/ui";
import { FigureStat, ValidationBadge } from "@/components/archive";
import { PartnerListState, PartnerLogo } from "@/components/partners";
import { TopoField } from "@/components/viz/Topo";
import { Seo } from "@/components/layout/Seo";
import { partnerStore, usePartners } from "@/lib/partnerStore";

export default function Archive() {
  const { t, to, lang } = useLocale();
  const store = usePartners();
  const partners = partnerStore.publishedFor("2025");
  const title = lang === "fr" ? "Archive AGAC 2025" : "AGAC 2025 Archive";
  const sec = (id: string) => ARCHIVE_SECTIONS.find((s) => s.id === id)!;
  const head = (id: string, n: number) => (
    <div className="mb-6 flex items-baseline gap-4">
      <span className="font-mono text-caption text-ink-secondary">{String(n).padStart(2, "0")}</span>
      <div><h2 className="text-h2">{t(sec(id).title)}</h2><p className="text-small text-ink-secondary">{t(sec(id).desc)}</p></div>
    </div>
  );
  return (
    <>
      <Seo title={title} />
      <PageHeader eyebrow={lang === "fr" ? "Patrimoine institutionnel" : "Institutional heritage"} title={title}
        lead={lang === "fr" ? "Le registre de la première édition de l'Académie : ce qui a été organisé, qui y a participé, ce qui a été produit — et ce qui reste à mesurer." : "The record of the Academy's first edition: what was organised, who took part, what was produced — and what remains to be measured."} />
      <Section className="!pt-10">
        <Notice tone="warning" title={lang === "fr" ? "Validation documentaire en cours" : "Documentary validation in progress"} className="mb-14">
          {lang === "fr"
            ? "Les chiffres ci-dessous sont déclarés par l'AGAC et en attente des pièces justificatives (listes de présence, programme, rapports). Ils décrivent des activités et une participation, et ne doivent pas être lus comme des mesures d'impact."
            : "The figures below are declared by AGAC and await supporting documents (attendance lists, programme, reports). They describe activities and participation and must not be read as impact measures."}
        </Notice>

        <div className="space-y-16">
          <div>{head("activity", 1)}<div className="grid grid-cols-2 gap-8 md:grid-cols-3">{ARCHIVE_FIGURES.filter((f) => f.kind === "activity").map((f) => <FigureStat key={f.id} f={f} />)}</div></div>
          <div>{head("participation", 2)}<div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-5">{ARCHIVE_FIGURES.filter((f) => f.kind === "participation").map((f) => <FigureStat key={f.id} f={f} />)}</div></div>
          <div>{head("output", 3)}
            {ARCHIVE_OUTPUTS.map((o, i) => (
              <article key={i} className="on-dark relative overflow-hidden rounded-lg bg-canopy p-8 text-ink-inverse">
                <TopoField />
                <div className="relative flex flex-col gap-4 md:flex-row md:items-start">
                  <ScrollText aria-hidden className="size-8 shrink-0 text-lime" />
                  <div className="space-y-3"><h3 className="text-h2 text-ivory">{t(o.title)}</h3><p className="max-w-prose text-ink-inverse-muted">{t(o.body)}</p><ValidationBadge v={o.validation} dark /></div>
                </div>
              </article>
            ))}
          </div>
          <div>{head("outcome", 4)}
            <EmptyState title={lang === "fr" ? "Aucun résultat mesuré publié" : "No measured outcomes published"}>
              {lang === "fr" ? "Les résultats seront publiés uniquement avec leur méthode (par ex. enquête de suivi des participants à 6 mois) et leurs limites." : "Outcomes will be published only with their method (e.g. a 6-month participant follow-up survey) and limitations."}
            </EmptyState>
          </div>
          <div>{head("lessons", 5)}
            <EmptyState title={lang === "fr" ? "Enseignements à documenter" : "Lessons to be documented"}>
              {lang === "fr" ? "Section réservée au bilan rédigé par l'équipe AGAC." : "Reserved for the review written by the AGAC team."}
            </EmptyState>
          </div>
          <div>{head("ambitions", 6)}
            <ul className="space-y-3">{AMBITIONS.map((a, i) => <li key={i} className="flex gap-3 rounded-md border border-dashed border-line-strong/60 p-4 text-small"><ArrowRight aria-hidden className="mt-0.5 size-4 shrink-0 text-moss-ink" />{t(a)}</li>)}</ul>
          </div>
        </div>
      </Section>
      <Section tone="white" className="border-t hairline">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="text-h2">{lang === "fr" ? "Partenaires de l'édition 2025" : "Partners of the 2025 edition"}</h2>
          <ButtonLink to={to("partners")} variant="secondary">{lang === "fr" ? "Découvrir tous les partenaires AGAC 2025" : "Discover all AGAC 2025 partners"}<ArrowRight aria-hidden className="size-4" /></ButtonLink>
        </div>
        {store.status !== "ready" ? <PartnerListState status={store.status} error={store.error} onRetry={() => partnerStore.reload()} tiles={6} /> :
        <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">{partners.map((p) => <li key={p.id}><PartnerLogo partner={p} size="sm" className="border hairline" /></li>)}</ul>}
      </Section>
    </>
  );
}
