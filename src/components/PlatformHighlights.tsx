import { intlLocale } from "@/i18n/locale";
import { ArrowRight, BookOpen, GraduationCap, Lightbulb } from "lucide-react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { useLocale } from "@/i18n/LocaleContext";
import type { RouteKey } from "@/i18n/routes";
import { COURSE_LEVEL, OPP_KIND, PUBLICATION_TYPE, labelOf } from "@/content/library";
import { PILLARS } from "@/content/pillars";
import { CONTENT_AVAILABLE, contentApi, useAsync } from "@/lib/content";
import { learningApi, pick } from "@/lib/learning";
import { deadlineState, innovationApi } from "@/lib/innovation";
import { useInView } from "@/components/motion";

/**
 * Home: what is actually published in three spaces (AGAC Formation, Data Lab, Innovations, Opportunities and Market Place).
 * Only published records, newest first, three per space. Nothing is loaded until the section
 * nears the screen, so the first screen stays light. Without a backend, or when a space has
 * nothing published yet, it says so: no placeholder items are ever shown.
 */
type Item = { key: string; href: string; title: string; titleLang?: string; meta: string };
type ColumnState = { status: "unavailable" | "loading" | "error" | "ready"; items?: Item[] };

export function PlatformHighlights() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [ref, near] = useInView<HTMLDivElement>("0px 0px 400px 0px");
  // Without a backend there is nothing to fetch: say so at once (also in the pre-rendered HTML).
  const show = (el: ReactNode) => !CONTENT_AVAILABLE ? <List state={{ status: "unavailable" }} empty="" /> : near ? el : <Placeholder />;
  return (
    <div ref={ref} className="grid gap-6 lg:grid-cols-3">
      <Column space="formation" icon={GraduationCap} title={ar ? "البرامج" : fr ? "Programmes" : "Programmes"}>
        {show(<Courses empty={ar ? "لم تُنشر أي دورة تدريبية بعد." : fr ? "Aucune formation n'est publiée pour le moment." : "No course is published yet."} />)}
      </Column>
      <Column space="datalab" icon={BookOpen} title={ar ? "المعرفة والبحث" : fr ? "Savoirs et recherche" : "Knowledge and research"}>
        {show(<Publications empty={ar ? "لم يُنشر أي منشور بعد." : fr ? "Aucune publication n'est en ligne pour le moment." : "No publication is online yet."} />)}
      </Column>
      <Column space="innovation" icon={Lightbulb} title={ar ? "ابتكار الشباب" : fr ? "Innovation des jeunes" : "Youth innovation"}>
        {show(<Opportunities empty={ar ? "لم تُنشر أي فرصة مفتوحة بعد." : fr ? "Aucune opportunité ouverte n'est publiée pour le moment." : "No open opportunity is published yet."} />)}
      </Column>
    </div>
  );
}

function Column({ space, icon: Icon, title, children }: {
  space: "formation" | "datalab" | "innovation"; icon: typeof BookOpen; title: string; children: ReactNode;
}) {
  const { t, to, lang } = useLocale();
  const pillar = PILLARS.find((p) => p.id === space)!;
  const headingId = `highlights-${space}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-lg border hairline bg-surface-elevated p-6">
      <p className="eyebrow">{t(pillar.name)}</p>
      <h3 id={headingId} className="mt-2 flex items-center gap-2 text-h3"><Icon aria-hidden className="size-5 text-moss-ink" />{title}</h3>
      <div className="mt-5 flex-1">{children}</div>
      <Link to={to(space as RouteKey)} className="mt-6 inline-flex min-h-6 items-center gap-1.5 text-small font-semibold text-canopy hover:underline">
        {lang === "ar" ? `فتح ${t(pillar.name)}` : lang === "fr" ? `Ouvrir ${t(pillar.name)}` : `Open ${t(pillar.name)}`}<ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}

/** Reserved space while the section is still far below: same height as three items, no fake text. */
function Placeholder() {
  return <ul aria-hidden className="space-y-3">{[0, 1, 2].map((i) => <li key={i} className="h-14 rounded bg-sand/50" />)}</ul>;
}

function List({ state, empty }: { state: ColumnState; empty: string }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  if (state.status === "loading") return <div role="status" aria-label={ar ? "جارٍ التحميل" : fr ? "Chargement" : "Loading"}><Placeholder /></div>;
  if (state.status === "unavailable")
    return <p className="text-small text-ink-secondary">{ar ? "ستظهر المحتويات المنشورة هنا فور تشغيل البنية التحتية." : fr ? "Les contenus publiés s'afficheront ici dès la mise en service de l'infrastructure." : "Published content will appear here once the infrastructure is live."}</p>;
  if (state.status === "error")
    return <p className="text-small text-ink-secondary">{ar ? "تعذّر تحميل هذا المحتوى. افتح الفضاء للمحاولة مجددًا." : fr ? "Ce contenu n'a pas pu être chargé. Ouvrez l'espace pour réessayer." : "This content could not be loaded. Open the space to try again."}</p>;
  if (!state.items?.length) return <p className="text-small text-ink-secondary">{empty}</p>;
  return (
    <ul className="divide-y hairline">
      {state.items.map((it) => (
        <li key={it.key} className="py-3 first:pt-0">
          <Link to={it.href} className="group block">
            <span lang={it.titleLang} className="block font-medium leading-snug group-hover:text-canopy group-hover:underline">{it.title}</span>
            <span className="mt-1 block text-caption text-ink-secondary">{it.meta}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Courses({ empty }: { empty: string }) {
  const { to, lang } = useLocale();
  const s = useAsync(() => learningApi.publicCourses(), []);
  const items = s.data?.slice(0, 3).map((c) => {
    const title = pick(c, lang);
    const meta = [labelOf(COURSE_LEVEL, c.level, lang), c.duration_hours ? `${c.duration_hours} h` : ""].filter(Boolean).join(" · ");
    return { key: c.id, href: to("formation", c.slug), title: title.text, titleLang: title.lang !== lang ? title.lang : undefined, meta };
  });
  return <List state={{ status: s.status, items }} empty={empty} />;
}

function Publications({ empty }: { empty: string }) {
  const { to, lang } = useLocale();
  const s = useAsync(() => contentApi.publicPublications(), []);
  const items = s.data?.slice(0, 3).map((p) => ({
    key: p.id, href: to("datalab", p.slug), title: p.title, titleLang: p.language !== lang ? p.language : undefined,
    meta: [labelOf(PUBLICATION_TYPE, p.doc_type, lang), p.publisher, p.published_on?.slice(0, 4)].filter(Boolean).join(" · "),
  }));
  return <List state={{ status: s.status, items }} empty={empty} />;
}

function Opportunities({ empty }: { empty: string }) {
  const { to, lang } = useLocale();
  const s = useAsync(() => innovationApi.publicOpportunities(), []);
  const fmt = new Intl.DateTimeFormat(intlLocale(lang), { day: "numeric", month: "long", year: "numeric" });
  const items = s.data?.filter((o) => deadlineState(o) !== "closed").slice(0, 3).map((o) => {
    const title = pick(o, lang);
    const when = o.rolling || !o.deadline ? (lang === "ar" ? "الترشيحات مفتوحة باستمرار" : lang === "fr" ? "candidatures au fil de l'eau" : "rolling applications")
      : (lang === "ar" ? `آخر أجل: ${fmt.format(new Date(o.deadline + "T12:00:00Z"))}` : lang === "fr" ? `date limite : ${fmt.format(new Date(o.deadline + "T12:00:00Z"))}` : `deadline: ${fmt.format(new Date(o.deadline + "T12:00:00Z"))}`);
    return { key: o.id, href: to("innovation", o.slug), title: title.text, titleLang: title.lang !== lang ? title.lang : undefined,
      meta: [labelOf(OPP_KIND, o.kind, lang), o.organiser, when].join(" · ") };
  });
  return <List state={{ status: s.status, items }} empty={empty} />;
}
