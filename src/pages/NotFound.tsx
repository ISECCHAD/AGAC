import { useLocale } from "@/i18n/LocaleContext";
import { ButtonLink, Section } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";

export default function NotFound() {
  const { to, lang } = useLocale();
  return (
    <Section>
      <Seo title="404" />
      <div className="max-w-lg space-y-4">
        <p className="font-mono text-caption text-ink-secondary">404</p>
        <h1 className="text-h1">{lang === "ar" ? "الصفحة غير موجودة" : lang === "fr" ? "Page introuvable" : "Page not found"}</h1>
        <p className="text-ink-secondary">{lang === "ar" ? "هذه الصفحة غير موجودة أو نُقلت." : lang === "fr" ? "Cette page n'existe pas ou a été déplacée." : "This page does not exist or has moved."}</p>
        <ButtonLink to={to("home")}>{lang === "ar" ? "العودة إلى الرئيسية" : lang === "fr" ? "Retour à l'accueil" : "Back to home"}</ButtonLink>
      </div>
    </Section>
  );
}
