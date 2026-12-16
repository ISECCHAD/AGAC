import { Link } from "react-router-dom";
import { ArrowRight, Archive, Building2, Gauge, Palette } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { UI } from "@/content/ui";
import { PILLARS } from "@/content/pillars";
import { PageHeader, Section, StatusPill } from "@/components/ui";
import { PillarGlyph } from "@/components/viz/Topo";
import { Seo } from "@/components/layout/Seo";

export default function Explore() {
  const { t, to, lang } = useLocale();
  const now = [
    { icon: Gauge, href: to("intelligence"), title: lang === "ar" ? "فهرس المؤشرات المناخية" : lang === "fr" ? "Catalogue d'indicateurs climatiques" : "Climate indicator catalogue", body: lang === "ar" ? "التعريفات والمصادر والمنهجيات والحدود." : lang === "fr" ? "Définitions, sources, méthodes et limites." : "Definitions, sources, methods and limitations." },
    { icon: Archive, href: to("archive"), title: lang === "ar" ? "أرشيف AGAC 2025" : lang === "fr" ? "Archive AGAC 2025" : "AGAC 2025 archive", body: lang === "ar" ? "الأنشطة والمشاركة والمخرجات." : lang === "fr" ? "Activités, participation et productions." : "Activities, participation and outputs." },
    { icon: Building2, href: to("partners"), title: lang === "ar" ? "شركاء AGAC 2025" : lang === "fr" ? "Partenaires AGAC 2025" : "AGAC 2025 partners", body: lang === "ar" ? "الدليل المؤسسي." : lang === "fr" ? "Annuaire institutionnel." : "Institutional directory." },
    { icon: Palette, href: to("design"), title: t(UI.designSystem), body: lang === "ar" ? "حين تلتقي الطبيعة بالذكاء." : "Nature Meets Intelligence." },
  ];
  return (
    <>
      <Seo title={t(UI.explore)} />
      <PageHeader scene="futures" eyebrow="AGAC Intelligence" title={t(UI.explore)} lead={lang === "ar" ? "ما هو متاح اليوم وما سيأتي لاحقًا، بفصل واضح." : lang === "fr" ? "Ce qui est disponible aujourd'hui et ce qui arrive ensuite, clairement distingués." : "What is available today and what comes next, clearly set apart."} />
      <Section className="!pt-10">
        <h2 className="mb-5 text-h3">{lang === "ar" ? "متاح الآن" : lang === "fr" ? "Disponible maintenant" : "Available now"}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {now.map((n) => (
            <li key={n.href}>
              <Link to={n.href} className="group flex h-full flex-col gap-3 rounded-lg border hairline bg-surface-elevated p-5 hover:shadow-lg">
                <n.icon aria-hidden className="size-5 text-moss-ink" />
                <span className="font-display text-h3">{n.title}</span>
                <span className="text-small text-ink-secondary">{n.body}</span>
                <ArrowRight aria-hidden className="mt-auto size-4 text-ink-secondary group-hover:text-canopy" />
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mb-5 mt-14 text-h3">{lang === "ar" ? "الركائز الخمس" : lang === "fr" ? "Les cinq piliers" : "The five pillars"}</h2>
        <ul className="divide-y divide-line-subtle rounded-lg border hairline bg-surface-elevated">
          {PILLARS.map((p, i) => (
            <li key={p.id}>
              <Link to={to(p.route)} className="flex items-center gap-5 p-5 hover:bg-ivory">
                <PillarGlyph tone={p.tone} index={i + 1} />
                <span className="flex-1"><span className="block font-display text-h3">{t(p.name)}</span><span className="text-small text-ink-secondary">{t(p.tagline)}</span></span>
                <span className="hidden text-caption text-ink-secondary sm:block">{t(p.phase)}</span>
                <StatusPill status={p.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
