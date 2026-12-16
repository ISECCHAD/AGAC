import { Link } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { ARCHITECTURE, PILLARS } from "@/content/pillars";
import { Section, SectionHeader } from "@/components/ui";
import { Stagger } from "@/components/motion";

/**
 * The integrated architecture: five components in a closed loop, each linked to the spaces that carry it.
 * Used on the home page and on the About page.
 */
export function ArchitectureLoop({ id = "architecture", tone = "white" }: { id?: string; tone?: "white" | "sand" | "default" }) {
  const { t, to, lang } = useLocale();
  const titleId = `${id}-title`;
  return (
    <Section id={id} tone={tone} labelledBy={titleId}>
      <SectionHeader id={titleId} eyebrow={lang === "ar" ? "البنية" : lang === "fr" ? "Architecture" : "Architecture"} title={t(ARCHITECTURE.title)} lead={t(ARCHITECTURE.lead)} />
      <Stagger as="ol" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ARCHITECTURE.components.map((c) => (
          <li key={c.n} className="relative flex flex-col rounded-lg border hairline bg-surface p-5">
            <span aria-hidden className="font-mono text-caption text-ink-secondary tabular">{c.n.padStart(2, "0")}</span>
            <h3 className="mt-2 text-h3">{t(c.name)}</h3>
            <p className="mt-2 flex-1 text-small text-ink-secondary">{t(c.body)}</p>
            <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t hairline pt-3" aria-label={lang === "ar" ? "الفضاءات المعنية" : lang === "fr" ? "Espaces concernés" : "Related spaces"}>
              {c.spaces.map((s) => {
                const p = PILLARS.find((x) => x.id === s)!;
                return <li key={s}><Link to={to(p.route)} className="link inline-flex min-h-6 items-center text-caption font-medium">{t(p.name)}</Link></li>;
              })}
            </ul>
          </li>
        ))}
      </Stagger>
      <p className="mt-5 flex items-center gap-2 text-small font-medium text-forest">
        <RotateCcw aria-hidden className="size-4 shrink-0" />{t(ARCHITECTURE.loopBack)}
      </p>
      <p className="mt-6 max-w-measure text-body-lg text-ink-secondary">{t(ARCHITECTURE.closing)}</p>
    </Section>
  );
}
