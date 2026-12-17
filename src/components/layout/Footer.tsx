import { asset } from "@/lib/base";
import { Link } from "react-router-dom";
import { useLocale } from "@/i18n/LocaleContext";
import { NAV, UI } from "@/content/ui";
import { ISEC, LEVEL } from "@/content/institution";
import { CinematicBackdrop } from "@/components/CinematicBackdrop";
import { LangSwitch } from "./LangSwitch";

export function Footer() {
  const { t, to, lang } = useLocale();
  const label = (k: string) => t(NAV.find((n) => n.key === k)!.label);
  const col = (title: string, links: { href: string; text: string }[]) => (
    <div>
      <h2 className="mb-3 text-meta font-semibold uppercase text-leaf">{title}</h2>
      <ul className="space-y-2 text-small">
        {links.map((l) => <li key={l.href}><Link to={l.href} className="text-ink-inverse-muted hover:text-lime">{l.text}</Link></li>)}
      </ul>
    </div>
  );
  return (
    <footer className="on-dark relative overflow-hidden bg-canopy text-ink-inverse">
      <CinematicBackdrop scene="futures" credit="top-right" />
      <div className="container relative py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="space-y-5">
            <img src={asset("/brand/agac-logo-500.webp")} alt="AGAC, Académie de Gouvernance et d'Activisme Climatique" lang="fr" width={240} height={87} loading="lazy" className="h-auto w-60 rounded-md" />
            <p className="max-w-sm text-small text-ink-inverse-muted">{t(UI.positioning)}</p>
            <p className="max-w-sm font-display text-small font-semibold text-lime">{t(UI.signature)}</p>
            {/* Founding organisation: the AGAC is an initiative of ISEC CHAD */}
            <a href={ISEC.url} target="_blank" rel="noopener noreferrer" className="group flex max-w-sm items-center gap-4 rounded-md border border-line-inverse p-3 hover:border-lime">
              <span className="shrink-0 rounded bg-white p-1.5"><img src={asset(ISEC.logo.file)} alt="" width={ISEC.logo.width} height={ISEC.logo.height} loading="lazy" className="h-auto w-16" /></span>
              <span className="text-caption leading-snug text-ink-inverse-muted">
                <span className="block font-semibold uppercase tracking-[0.12em] text-leaf">{t(LEVEL.founder.descriptor)}</span>
                <span className="block text-ivory group-hover:text-lime" lang="en">{ISEC.name} ({ISEC.short})</span>
                <span className="sr-only">{lang === "ar" ? " (تُفتح في علامة تبويب جديدة)" : lang === "fr" ? " (nouvel onglet)" : " (opens in a new tab)"}</span>
              </span>
            </a>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {col(t(UI.footerPlatform), (["intelligence", "formation", "datalab", "connect", "innovation"] as const).map((k) => ({ href: to(k), text: label(k) })))}
            {col(t(UI.footerInstitution), [
              { href: to("about"), text: label("about") },
              { href: to("archive"), text: "AGAC 2025" },
              { href: to("partners"), text: label("partners") },
              { href: to("contact"), text: label("contact") },
            ])}
            {col(t(UI.footerResources), [
              { href: to("news"), text: label("news") },
              { href: to("design"), text: t(UI.designSystem) },
              { href: to("privacy"), text: lang === "ar" ? "الخصوصية" : lang === "fr" ? "Confidentialité" : "Privacy" },
              { href: to("signin"), text: t(UI.signIn) },
            ])}
          </div>
        </div>
        <p className="mt-12 max-w-3xl border-s-2 border-leaf/50 ps-4 text-caption text-ink-inverse-muted">{t(UI.footerTransparency)}</p>
        <div className="mt-8 flex flex-col gap-4 border-t border-line-inverse pt-6 text-caption text-ink-inverse-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AGAC, {t(UI.institution)}, {lang === "ar" ? "مبادرة من ISEC CHAD" : lang === "fr" ? "une initiative d'ISEC CHAD" : "an initiative of ISEC CHAD"}. {t(UI.rights)}</p>
          <div className="flex items-center gap-4">
            <span className="font-semibold tracking-[0.18em] text-leaf">{lang === "ar" ? "حين تلتقي الطبيعة بالذكاء" : lang === "fr" ? "LA NATURE RENCONTRE L'INTELLIGENCE" : "NATURE MEETS INTELLIGENCE"}</span>
            <LangSwitch dark />
          </div>
        </div>
      </div>
    </footer>
  );
}
