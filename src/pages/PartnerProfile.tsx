import { Fragment } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { CATEGORY_LABEL } from "@/content/partners.seed";
import { ButtonLink, DefinitionRow, EmptyState, Notice, Section } from "@/components/ui";
import { PartnerLogo } from "@/components/partners";
import { Seo } from "@/components/layout/Seo";
import { partnerStore, usePartners } from "@/lib/partnerStore";
import { PartnerListState } from "@/components/partners";
import { PageLoading } from "./PageLoading";

export default function PartnerProfile() {
  const { slug = "" } = useParams();
  const { t, to, lang } = useLocale();
  const store = usePartners();
  const p = partnerStore.bySlug(slug);
  const back = <ButtonLink to={to("partners")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{lang === "ar" ? "جميع الشركاء" : lang === "fr" ? "Tous les partenaires" : "All partners"}</ButtonLink>;

  if (store.status === "idle" || store.status === "loading") return <PageLoading />;
  if (store.status === "error") return <Section><PartnerListState status="error" error={store.error} onRetry={() => partnerStore.reload()} /></Section>;
  // Unpublished records are indistinguishable from missing ones for the public.
  if (!p || p.status !== "published") {
    return (
      <Section>
        <Seo title="404" />
        <div className="max-w-lg space-y-4">{back}<EmptyState title={lang === "ar" ? "ملف الشريك غير موجود" : lang === "fr" ? "Fiche partenaire introuvable" : "Partner profile not found"}>{lang === "ar" ? "هذا الملف غير موجود أو غير منشور." : lang === "fr" ? "Cette fiche n'existe pas ou n'est pas publiée." : "This profile does not exist or is not published."}</EmptyState></div>
      </Section>
    );
  }
  const links = p.editions.filter((e) => e.edition === "2025");
  return (
    <>
      <Seo title={t(p.name)} />
      <Section className="!pt-8">
        <div className="mb-6">{back}</div>
        <div className="grid gap-10 lg:grid-cols-[20rem_1fr]">
          <div className="space-y-4">
            <PartnerLogo partner={p} size="lg" className="justify-start" />
            {p.website && (
              <a href={p.website} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-small font-medium">
                {lang === "ar" ? "الموقع الرسمي" : lang === "fr" ? "Site officiel" : "Official website"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{lang === "ar" ? "(علامة تبويب جديدة)" : lang === "fr" ? "(nouvel onglet)" : "(new tab)"}</span>
              </a>
            )}
          </div>
          <div>
            <p className="eyebrow mb-2">AGAC 2025</p>
            <h1 className="text-h1">{t(p.name)}</h1>
            {p.description && p.descriptionValidated && <p className="mt-4 max-w-prose text-body-lg text-ink-secondary">{t(p.description)}</p>}
            <dl className="mt-8">
              {links.map((l) => (
                <Fragment key={l.edition}>
                  <DefinitionRow term={lang === "ar" ? "الدورة" : lang === "fr" ? "Édition" : "Edition"}>AGAC {l.edition}</DefinitionRow>
                  <DefinitionRow term={lang === "ar" ? "الفئة" : lang === "fr" ? "Catégorie" : "Category"}>
                    {l.contributionDocumented && l.categories.length ? l.categories.map((c) => t(CATEGORY_LABEL[c])).join(", ") : <span className="text-ink-secondary">{lang === "ar" ? "قيد التوثيق" : lang === "fr" ? "En cours de documentation" : "Being documented"}</span>}
                  </DefinitionRow>
                  <DefinitionRow term={lang === "ar" ? "المساهمة الموثَّقة" : lang === "fr" ? "Contribution documentée" : "Documented contribution"}>
                    {l.contributionDocumented && l.contribution ? t(l.contribution) : <span className="text-ink-secondary">{lang === "ar" ? "قيد التوثيق" : lang === "fr" ? "En cours de documentation" : "Being documented"}</span>}
                  </DefinitionRow>
                </Fragment>
              ))}
            </dl>
            <Notice tone="integrity" className="mt-8">
              {lang === "ar" ? "لا يعرض هذا الملف إلا المعلومات التي صادقت عليها AGAC. يُعرض الشعار دون تعديل ويبقى ملكًا للمنظمة." : lang === "fr"
                ? "Cette fiche ne présente que des informations validées par l'AGAC. Le logo est reproduit sans modification et reste la propriété de l'organisation."
                : "This profile shows only information validated by AGAC. The logo is reproduced unaltered and remains the organisation's property."}
            </Notice>
          </div>
        </div>
      </Section>
    </>
  );
}
