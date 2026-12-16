import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Newspaper, Star } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { fmtDate } from "@/i18n/locale";
import { ARTICLE_CATEGORY, type ArticleCategory, labelOf } from "@/content/library";
import { contentApi, useAsync } from "@/lib/content";
import { EmptyState, PageHeader, Section, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { cn } from "@/lib/cn";

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return <div role="status" className="space-y-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-sand/70" />)}<span className="sr-only">Chargement… / Loading…</span></div>;
}
export function LoadError({ error, onRetry }: { error?: string; onRetry: () => void }) {
  return <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-4 text-small text-status-error">Erreur / Error: {error} <button type="button" className="link ms-1" onClick={onRetry}>Réessayer / Retry</button></div>;
}

export default function News() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [cat, setCat] = useState<ArticleCategory | "all">("all");
  const res = useAsync(() => contentApi.publicArticles(lang), [lang]);
  const list = (res.data ?? []).filter((a) => cat === "all" || a.category === cat);
  const title = ar ? "أخبار وتحليلات" : fr ? "Actualités & analyses" : "News & insights";
  const chip = (on: boolean) => cn("rounded-full border px-3 py-1 text-caption font-medium", on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated hover:border-canopy");

  return (
    <>
      <Seo title={title} />
      <PageHeader eyebrow="AGAC" title={title} lead={ar ? "إعلانات وتحليلات للسياسات المناخية ومساهمات خبراء، تُنشر كل لغة على حدة." : fr ? "Annonces, analyses de politiques climatiques et contributions d'experts, publiées séparément en français et en anglais." : "Announcements, climate policy analysis and expert contributions, published separately in French and English."} />
      <Section className="!pt-10">
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label={ar ? "الفئات" : fr ? "Catégories" : "Categories"}>
          <button type="button" aria-pressed={cat === "all"} className={chip(cat === "all")} onClick={() => setCat("all")}>{ar ? "الكل" : fr ? "Toutes" : "All"}</button>
          {(Object.keys(ARTICLE_CATEGORY) as ArticleCategory[]).map((c) => <button key={c} type="button" aria-pressed={cat === c} className={chip(cat === c)} onClick={() => setCat(c)}>{t(ARTICLE_CATEGORY[c])}</button>)}
        </div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {(res.status === "unavailable" || (res.status === "ready" && list.length === 0)) && (
          <EmptyState icon={Newspaper} title={cat === "all" ? (ar ? "لم تُنشر أي مقالات بعد" : fr ? "Aucun article publié pour le moment" : "No articles published yet") : (ar ? "لا توجد مقالات في هذه الفئة" : fr ? "Aucun article dans cette catégorie" : "No articles in this category")}>
            {ar ? "تُكتب المقالات وتُراجع ويُصادق عليها قبل النشر. لا ننشر محتوى للحشو." : fr ? "Les articles sont rédigés, relus puis validés avant publication. Nous ne publions pas de contenu de remplissage." : "Articles are written, reviewed and validated before publication. We do not publish filler content."}
          </EmptyState>
        )}
        {res.status === "ready" && list.length > 0 && (
          <ul className="grid gap-5 md:grid-cols-2">
            {list.map((a, i) => (
              <li key={a.id} className={cn(i === 0 && a.featured && "md:col-span-2")}>
                <article className={cn("group relative flex h-full flex-col gap-3 rounded-lg border hairline p-6 transition-shadow hover:shadow-lg", i === 0 && a.featured ? "on-dark bg-canopy text-ink-inverse" : "bg-surface-elevated")}>
                  <div className="flex flex-wrap items-center gap-2 text-caption">
                    <Tag>{labelOf(ARTICLE_CATEGORY, a.category, lang)}</Tag>
                    {a.featured && <span className="inline-flex items-center gap-1 font-medium"><Star aria-hidden className="size-3.5" />{ar ? "مُبرَز" : fr ? "À la une" : "Featured"}</span>}
                    {a.published_at && <time dateTime={a.published_at} className={i === 0 && a.featured ? "text-ink-inverse-muted" : "text-ink-secondary"}>{fmtDate(a.published_at, lang)}</time>}
                  </div>
                  <h2 className={cn("text-h3", i === 0 && a.featured && "text-h2 text-ivory")}><Link to={to("news", a.slug)} className="after:absolute after:inset-0">{a.title}</Link></h2>
                  {a.summary && <p className={i === 0 && a.featured ? "text-ink-inverse-muted" : "text-small text-ink-secondary"}>{a.summary}</p>}
                  <span className="mt-auto inline-flex items-center gap-1 text-small font-medium">{ar ? "اقرأ" : fr ? "Lire" : "Read"}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" /></span>
                </article>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
