import { isLocale, type Locale } from "@/i18n/locale";
import { Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Languages } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtDate } from "@/i18n/locale";
import { pathFor } from "@/i18n/routes";
import { ARTICLE_CATEGORY, labelOf } from "@/content/library";
import { contentApi, useAsync } from "@/lib/content";
import { ButtonLink, EmptyState, Notice, Section, Tag } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

/** Link text, written in the language it leads to. */
const READ_IN: Record<Locale, string> = { fr: "Lire en français", en: "Read in English", ar: "اقرأ بالعربية" };

export default function Article() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  // Look the slug up in every language: the FR/EN switch keeps the slug, so we may need to hop to the translation.
  const res = useAsync(async () => {
    const hits = await contentApi.articleBySlug(slug);
    const here = hits.find((a) => a.locale === lang);
    const any = here ?? hits[0];
    if (!any) return { article: null, translations: [] as { locale: string; slug: string }[] };
    return { article: any, translations: await contentApi.translations(any.translation_group) };
  }, [slug, lang]);
  const back = <ButtonLink to={to("news")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{ar ? "جميع الأخبار" : fr ? "Toutes les actualités" : "All news"}</ButtonLink>;

  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  const a = res.data?.article;
  if (!a) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "المقال غير موجود" : fr ? "Article introuvable" : "Article not found"}>{ar ? "هذا المقال غير موجود أو غير منشور." : fr ? "Cet article n'existe pas ou n'est pas publié." : "This article does not exist or is not published."}</EmptyState></div></Section>;

  if (a.locale !== lang) {
    const tr = res.data!.translations.find((x) => x.locale === lang);
    if (tr) return <Navigate to={to("news", tr.slug)} replace />;
  }
  const others = res.data!.translations.filter((x) => x.locale !== a.locale && isLocale(x.locale));
  return (
    <>
      <Seo title={a.title} description={a.summary ?? undefined} />
      <Section className="!pt-8">
        <div className="mx-auto max-w-prose">
          <div className="mb-8">{back}</div>
          {a.locale !== lang && (
            <Notice tone="info" className="mb-8" title={ar ? "المقال غير متاح بالعربية" : fr ? "Article non disponible en français" : "Article not available in English"}>
              {ar ? "يُعرض بلغة نشره." : fr ? "Il est affiché dans sa langue de publication." : "It is shown in the language it was published in."}
            </Notice>
          )}
          <article lang={a.locale}>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-caption text-ink-secondary">
              <Tag>{labelOf(ARTICLE_CATEGORY, a.category, lang)}</Tag>
              {a.published_at && <time dateTime={a.published_at}>{fmtDate(a.published_at, lang)}</time>}
              {a.byline && <span>· {a.byline}</span>}
            </div>
            <h1 className="text-h1">{a.title}</h1>
            {a.summary && <p className="mt-4 text-body-lg text-ink-secondary">{a.summary}</p>}
            <hr className="my-8 hairline" />
            <RichText source={a.body} />
            {a.tags.length > 0 && <div className="mt-10 flex flex-wrap gap-2">{a.tags.map((tg) => <Tag key={tg}>#{tg}</Tag>)}</div>}
          </article>
          {others.length > 0 && a.locale === lang && (
            <p className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t hairline pt-6 text-small">
              <Languages aria-hidden className="size-4 text-moss-ink" />
              {others.map((o) => <a key={o.locale} href={pathFor("news", o.locale as Locale, o.slug)} hrefLang={o.locale} lang={o.locale} className="link">{READ_IN[o.locale as Locale]}</a>)}
            </p>
          )}
        </div>
      </Section>
    </>
  );
}
