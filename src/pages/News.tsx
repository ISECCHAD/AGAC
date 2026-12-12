import { Newspaper } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { EmptyState, PageHeader, Section } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";

const CATS = [
  { fr: "Actualités", en: "News" }, { fr: "Annonces institutionnelles", en: "Institutional announcements" },
  { fr: "Analyses de recherche", en: "Research insights" }, { fr: "Politiques climatiques", en: "Climate policy analysis" },
  { fr: "Programmes", en: "Programme updates" }, { fr: "Contributions d'experts", en: "Expert contributions" }, { fr: "Événements", en: "Events" },
];

export default function News() {
  const { t, lang } = useLocale();
  const title = lang === "fr" ? "Actualités & analyses" : "News & insights";
  return (
    <>
      <Seo title={title} />
      <PageHeader eyebrow="AGAC" title={title} lead={lang === "fr" ? "Annonces, analyses de politiques climatiques et contributions d'experts, publiées séparément en français et en anglais." : "Announcements, climate policy analysis and expert contributions, published separately in French and English."} />
      <Section className="!pt-10">
        <div className="mb-8 flex flex-wrap gap-2" aria-label={lang === "fr" ? "Catégories" : "Categories"}>
          {CATS.map((c, i) => <span key={i} className="rounded-full border border-line-strong/50 px-3 py-1 text-caption text-ink-secondary">{t(c)}</span>)}
        </div>
        <EmptyState icon={Newspaper} title={lang === "fr" ? "Aucun article publié pour le moment" : "No articles published yet"}>
          {lang === "fr"
            ? "Les articles seront rédigés, relus et publiés via le CMS éditorial (brouillon → relecture → publication). Nous ne publions pas de contenu de remplissage."
            : "Articles will be written, reviewed and published through the editorial CMS (draft → review → published). We do not publish filler content."}
        </EmptyState>
      </Section>
    </>
  );
}
