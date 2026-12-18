import { field } from "@/i18n/field";
import { useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtDate } from "@/i18n/locale";
import { GEO, LANG_NAME, PUBLICATION_TYPE, THEMES, labelOf } from "@/content/library";
import { contentApi, useAsync } from "@/lib/content";
import { ButtonLink, DefinitionRow, EmptyState, Section, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { SITE } from "@/config/site";
import { PageLoading } from "./PageLoading";

export default function PublicationPage() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const res = useAsync(() => contentApi.publicationBySlug(slug), [slug]);
  const back = <ButtonLink to={to("datalab")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{ar ? "المكتبة" : fr ? "Bibliothèque" : "Library"}</ButtonLink>;
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  const p = res.data;
  if (!p) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "الوثيقة غير موجودة" : fr ? "Document introuvable" : "Document not found"}>{ar ? "هذه الوثيقة غير موجودة أو غير منشورة." : fr ? "Ce document n'existe pas ou n'est pas publié." : "This document does not exist or is not published."}</EmptyState></div></Section>;
  const abstract = field(p, "abstract", lang).text;
  const abstractLang = field(p, "abstract", lang).lang;
  const year = p.published_on?.slice(0, 4) ?? "s.d.";
  // The record's own address on AGAC Intelligence (slugs are unique; it stays valid while the slug is not edited).
  const permalink = SITE.url ? SITE.url + to("datalab", p.slug) : typeof window !== "undefined" ? window.location.href.split(/[?#]/)[0] : "";
  const citation = `${p.authors.join(", ")} (${year}). ${p.title}. ${p.publisher ?? ""}.${p.url ? ` ${p.url}` : ""}`;
  return (
    <>
      <Seo title={p.title} description={abstract?.slice(0, 155) ?? undefined} />
      <Section className="!pt-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8">{back}</div>
          <div className="mb-3 flex flex-wrap gap-2"><Tag>{labelOf(PUBLICATION_TYPE, p.doc_type, lang)}</Tag>{p.agac_produced && <Tag tone="vegetation">{ar ? "منشور AGAC" : fr ? "Production AGAC" : "AGAC publication"}</Tag>}</div>
          <h1 className="text-h1" lang={p.language}>{p.title}</h1>
          <p className="mt-3 text-body-lg text-ink-secondary">{p.authors.join(", ")}</p>
          {abstract && <section className="mt-8"><h2 className="mb-2 text-h3">{ar ? "الملخص" : fr ? "Résumé" : "Abstract"}</h2><p lang={abstractLang} className="max-w-prose whitespace-pre-line">{abstract}</p></section>}
          <dl className="mt-10">
            <DefinitionRow term={ar ? "المؤلف (المؤلفون)" : fr ? "Auteur(s)" : "Author(s)"}>{p.authors.join(", ")}</DefinitionRow>
            <DefinitionRow term={ar ? "التاريخ" : fr ? "Date" : "Date"}>{p.published_on ? fmtDate(p.published_on, lang) : (ar ? "غير مؤرَّخ" : fr ? "Non datée" : "Undated")}</DefinitionRow>
            <DefinitionRow term={ar ? "المصدر" : fr ? "Source" : "Source"}>
              {p.publisher}
              {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="link ms-2 inline-flex items-center gap-1">{ar ? "فتح الوثيقة" : fr ? "Consulter le document" : "Open the document"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "(علامة تبويب جديدة)" : fr ? "(nouvel onglet)" : "(new tab)"}</span></a>}
            </DefinitionRow>
            <DefinitionRow term={ar ? "اللغة" : fr ? "Langue" : "Language"}>{labelOf(LANG_NAME, p.language, lang)}</DefinitionRow>
            <DefinitionRow term={ar ? "المواضيع" : fr ? "Thèmes" : "Themes"}>{p.themes.map((x) => labelOf(THEMES, x, lang)).join(", ")}</DefinitionRow>
            <DefinitionRow term={ar ? "النطاق الجغرافي" : fr ? "Pertinence géographique" : "Geographic relevance"}>{p.geographies.map((x) => labelOf(GEO, x, lang)).join(", ")}</DefinitionRow>
            <DefinitionRow term={ar ? "الحالة التحريرية" : fr ? "Statut éditorial" : "Editorial status"}>{ar ? "منشورة، تحقّق فريق AGAC من بياناتها الوصفية" : fr ? "Publié, métadonnées vérifiées par l'équipe AGAC" : "Published, metadata checked by the AGAC team"}</DefinitionRow>
          </dl>
          {p.references_text && <section className="mt-10"><h2 className="mb-2 text-h3">{ar ? "المراجع" : fr ? "Références" : "References"}</h2><p className="whitespace-pre-line text-small text-ink-secondary">{p.references_text}</p></section>}
          <section className="mt-10 rounded-lg border hairline bg-surface-elevated p-5">
            <h2 className="mb-2 text-meta font-semibold uppercase text-ink-secondary">{ar ? "الاستشهاد بهذه الوثيقة" : fr ? "Citer ce document" : "Cite this document"}</h2>
            <p className="select-all font-mono text-caption">{citation}</p>
            {permalink && <>
              <h2 className="mb-2 mt-5 text-meta font-semibold uppercase text-ink-secondary">{ar ? "المرجع الدائم في AGAC Intelligence" : fr ? "Référence permanente sur AGAC Intelligence" : "Permanent reference on AGAC Intelligence"}</h2>
              <p className="select-all break-all font-mono text-caption">{permalink}</p>
            </>}
          </section>
        </div>
      </Section>
    </>
  );
}
