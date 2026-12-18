import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, ExternalLink, FlaskConical, MessageSquareText, Sprout } from "lucide-react";
import { field } from "@/i18n/field";
import { useLocale } from "@/i18n/LocaleContext";
import { intlLocale, type L, type Locale } from "@/i18n/locale";
import { GEO, THEMES, labelOf } from "@/content/library";
import { useAsync } from "@/lib/content";
import { isVerified, projectsApi, type ClimateProject, type ProjectStage } from "@/lib/innovation";
import { pick } from "@/lib/learning";
import { EmptyState, Notice, StatusPill, Tag } from "@/components/ui";
import { ListSkeleton, LoadError } from "@/pages/News";

export const STAGE: Record<ProjectStage, L> = {
  proposed: { fr: "Proposé", en: "Proposed", ar: "مقترح" },
  active: { fr: "En cours", en: "Active", ar: "قيد التنفيذ" },
  completed: { fr: "Achevé", en: "Completed", ar: "مكتمل" },
};
export const STAGE_HINT: Record<ProjectStage, L> = {
  proposed: { fr: "Idée ou plan présenté par l'équipe, pas encore mis en œuvre.", en: "Idea or plan presented by the team, not yet under way.", ar: "فكرة أو خطة يقدّمها الفريق، لم يبدأ تنفيذها بعد." },
  active: { fr: "Mise en œuvre commencée sur le terrain.", en: "Implementation has started on the ground.", ar: "بدأ التنفيذ على أرض الواقع." },
  completed: { fr: "Mise en œuvre terminée, avec une date de fin.", en: "Implementation finished, with an end date.", ar: "انتهى التنفيذ، مع تاريخ انتهاء." },
};
export const VERIFICATION: Record<"self_reported" | "independently_verified", L> = {
  self_reported: { fr: "Déclaré par l'équipe", en: "Reported by the team", ar: "بحسب إفادة الفريق" },
  independently_verified: { fr: "Vérifié de façon indépendante", en: "Independently verified", ar: "مُتحقَّق منه بصورة مستقلة" },
};
const STAGE_ICON = { proposed: MessageSquareText, active: Sprout, completed: FlaskConical } as const;
const STAGE_TONE = { proposed: "neutral", active: "vegetation", completed: "water" } as const;

const fmtDate = (iso: string, lang: Locale) => new Intl.DateTimeFormat(intlLocale(lang), { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
const tx = (lang: Locale, fr: string, en: string, ar: string) => (lang === "ar" ? ar : lang === "fr" ? fr : en);

/** Youth Climate Solutions Tracker: published projects only, stage and verification always stated in words. */
export function SolutionsTracker() {
  const { lang } = useLocale();
  const res = useAsync(() => projectsApi.publicProjects(), []);
  const [stage, setStage] = useState(""); const [verif, setVerif] = useState(""); const [theme, setTheme] = useState(""); const [geo, setGeo] = useState("");
  const all = res.data ?? [];
  const facets = useMemo(() => ({ themes: [...new Set(all.flatMap((p) => p.themes))], geos: [...new Set(all.map((p) => p.country).filter(Boolean) as string[])] }), [all]);
  const list = all.filter((p) => (!stage || p.stage === stage) && (!verif || (verif === "verified" ? isVerified(p) : !isVerified(p))) &&
    (!theme || p.themes.includes(theme)) && (!geo || p.country === geo));
  const select = "h-10 w-full rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  if (res.status === "unavailable") {
    return (
      <EmptyState icon={Sprout} title={tx(lang, "Suivi non connecté", "Tracker not connected", "أداة المتابعة غير متصلة")}>
        {tx(lang, "Les projets publiés s'afficheront lorsque le serveur de l'infrastructure sera en service. Aucun projet fictif n'est présenté.",
          "Published projects will appear once the infrastructure server is live. No placeholder projects are shown.",
          "ستظهر المشاريع المنشورة حين يعمل خادم البنية التحتية. لا تُعرض أي مشاريع وهمية.")}
      </EmptyState>
    );
  }
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-caption font-medium text-ink-secondary">{tx(lang, "Étape du projet", "Project stage", "مرحلة المشروع")}
          <select value={stage} onChange={(e) => setStage(e.target.value)} className={select}><option value="">{tx(lang, "Toutes les étapes", "All stages", "جميع المراحل")}</option>{(Object.keys(STAGE) as ProjectStage[]).map((k) => <option key={k} value={k}>{STAGE[k][lang]}</option>)}</select>
        </label>
        <label className="block text-caption font-medium text-ink-secondary">{tx(lang, "Vérification des résultats", "Results verification", "التحقق من النتائج")}
          <select value={verif} onChange={(e) => setVerif(e.target.value)} className={select}><option value="">{tx(lang, "Tous les projets", "All projects", "جميع المشاريع")}</option><option value="verified">{VERIFICATION.independently_verified[lang]}</option><option value="self">{VERIFICATION.self_reported[lang]}</option></select>
        </label>
        <label className="block text-caption font-medium text-ink-secondary">{tx(lang, "Thème du projet", "Project theme", "موضوع المشروع")}
          <select value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{tx(lang, "Tous les thèmes", "All themes", "جميع المواضيع")}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
        </label>
        <label className="block text-caption font-medium text-ink-secondary">{tx(lang, "Pays ou région du projet", "Project country or region", "بلد المشروع أو منطقته")}
          <select value={geo} onChange={(e) => setGeo(e.target.value)} className={select}><option value="">{tx(lang, "Tous les pays et régions", "All countries and regions", "جميع البلدان والمناطق")}</option>{facets.geos.map((k) => <option key={k} value={k}>{labelOf(GEO, k, lang)}</option>)}</select>
        </label>
      </div>
      {res.status === "loading" && <ListSkeleton />}
      {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
      {res.status === "ready" && (
        <>
          <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold tabular text-ink">{list.length}</span> {tx(lang, "projet(s)", "project(s)", "مشروع (مشاريع)")}</p>
          {list.length === 0
            ? <EmptyState icon={Sprout} title={all.length ? tx(lang, "Aucun projet ne correspond", "No project matches", "لا يوجد مشروع مطابق") : tx(lang, "Aucun projet publié pour le moment", "No projects published yet", "لم يُنشر أي مشروع بعد")}>
                {all.length ? tx(lang, "Modifiez les filtres.", "Change the filters.", "عدّل المرشّحات.") : tx(lang, "Les projets apparaîtront ici après accord de leur équipe et validation par l'équipe éditoriale.", "Projects will appear here once their team has agreed and the editorial team has validated them.", "ستظهر المشاريع هنا بعد موافقة فرقها والتحقق منها من قبل فريق التحرير.")}
              </EmptyState>
            : <ul className="grid gap-4 md:grid-cols-2">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</ul>}
        </>
      )}
    </>
  );
}

function ProjectCard({ p }: { p: ClimateProject }) {
  const { lang } = useLocale();
  const title = pick(p, lang);
  const summary = field(p, "summary", lang);
  const expected = field(p, "expected_outcomes", lang);
  const results = field(p, "verified_results", lang);
  const verified = isVerified(p);
  const Icon = STAGE_ICON[p.stage];
  const place = [p.location, p.country ? labelOf(GEO, p.country, lang) : ""].filter(Boolean).join(", ");
  const newTab = <span className="sr-only">{tx(lang, "(nouvel onglet)", "(new tab)", "(علامة تبويب جديدة)")}</span>;
  return (
    <li className="flex flex-col rounded-lg border hairline bg-surface-elevated p-5" data-project={p.slug}>
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone={STAGE_TONE[p.stage]}><Icon aria-hidden className="me-1 inline size-3.5" />{STAGE[p.stage][lang]}</Tag>
        {verified
          ? <Tag tone="vegetation"><BadgeCheck aria-hidden className="me-1 inline size-3.5" />{VERIFICATION.independently_verified[lang]}</Tag>
          : <Tag>{VERIFICATION.self_reported[lang]}</Tag>}
        {p.themes.slice(0, 2).map((k) => <Tag key={k} tone="climate">{labelOf(THEMES, k, lang)}</Tag>)}
      </div>
      <h3 className="mt-3 text-h3" lang={title.lang}>{title.text}</h3>
      <p className="mt-1 text-small font-medium text-ink-secondary">{p.team_name}{place && <> · {place}</>}</p>
      {summary.text && <p className="mt-2 text-small text-ink-secondary" lang={summary.lang}>{summary.text}</p>}
      <details className="group mt-4 border-t hairline pt-3">
        <summary className="inline-flex min-h-6 cursor-pointer items-center text-small font-medium text-forest">{tx(lang, "Détails du projet", "Project details", "تفاصيل المشروع")}</summary>
        <dl className="mt-3 space-y-3 text-small">
          <div><dt className="font-medium">{tx(lang, "Étape", "Stage", "المرحلة")}</dt><dd className="text-ink-secondary">{STAGE[p.stage][lang]}. {STAGE_HINT[p.stage][lang]}
            {p.started_on && <> {tx(lang, "Début", "Started", "البداية")} : {fmtDate(p.started_on, lang)}.</>}{p.ended_on && <> {tx(lang, "Fin", "Ended", "النهاية")} : {fmtDate(p.ended_on, lang)}.</>}</dd></div>
          {expected.text && (
            <div><dt className="font-medium">{tx(lang, "Résultats attendus", "Expected outcomes", "النتائج المتوقعة")} <span className="font-normal text-ink-secondary">({tx(lang, "objectifs de l'équipe, non vérifiés", "the team's aims, not verified", "أهداف الفريق، غير مُتحقَّق منها")})</span></dt>
              <dd className="whitespace-pre-line text-ink-secondary" lang={expected.lang}>{expected.text}</dd></div>
          )}
          {verified && results.text && (
            <div className="rounded-md border border-moss/40 bg-moss/[0.06] p-3"><dt className="flex items-center gap-1 font-medium"><BadgeCheck aria-hidden className="size-4 text-moss-ink" />{tx(lang, "Résultats vérifiés", "Verified results", "النتائج المُتحقَّق منها")}</dt>
              <dd className="mt-1 whitespace-pre-line" lang={results.lang}>{results.text}</dd>
              <dd className="mt-2 text-caption text-ink-secondary">{tx(lang, "Vérifiés par", "Verified by", "تحقّقت منها")} {p.verified_by}, {fmtDate(p.verified_on!, lang)}. <a className="link inline-flex items-center gap-1" href={p.evidence_url!} target="_blank" rel="noopener noreferrer">{tx(lang, "Consulter la preuve", "View the evidence", "الاطلاع على الدليل")}<ExternalLink aria-hidden className="size-3" />{newTab}</a></dd></div>
          )}
          {!verified && <div><dt className="font-medium">{tx(lang, "Résultats", "Results", "النتائج")}</dt><dd className="text-ink-secondary">{tx(lang, "Aucun résultat vérifié de façon indépendante n'est publié pour ce projet.", "No independently verified result is published for this project.", "لا توجد نتائج مُتحقَّق منها بصورة مستقلة منشورة لهذا المشروع.")}</dd></div>}
        </dl>
        {p.project_url && <a className="link mt-3 inline-flex min-h-6 items-center gap-1 text-small font-medium" href={p.project_url} target="_blank" rel="noopener noreferrer">{tx(lang, "Page de l'équipe", "Team's page", "صفحة الفريق")}<ExternalLink aria-hidden className="size-3" />{newTab}</a>}
      </details>
    </li>
  );
}

/** Section of the Innovation page: what the Lab is, how projects are listed, then the tracker. */
export function SolutionsLabSection() {
  const { to, lang } = useLocale();
  const steps: ProjectStage[] = ["proposed", "active", "completed"];
  return (
    <section aria-labelledby="solutions-lab-title" id="solutions-lab" className="mb-14 scroll-mt-24">
      <div className="mb-6 flex flex-wrap items-center gap-3"><h2 id="solutions-lab-title" className="text-h2">AGAC Climate Solutions Lab</h2><StatusPill status="preview" /></div>
      <p className="mb-6 max-w-3xl text-body text-ink-secondary">{tx(lang,
        "Le Lab recense les solutions climatiques portées par des jeunes en Afrique, du projet proposé au projet achevé. Chaque fiche indique l'étape du projet et la nature de ses résultats : déclarés par l'équipe, ou vérifiés par un organisme indépendant avec une preuve publique.",
        "The Lab lists climate solutions led by young people in Africa, from proposal to completion. Each entry states the project's stage and the nature of its results: reported by the team, or verified by an independent organisation with public evidence.",
        "يرصد المختبر الحلول المناخية التي يقودها الشباب في أفريقيا، من المشروع المقترح إلى المشروع المكتمل. وتبيّن كل بطاقة مرحلة المشروع وطبيعة نتائجه: بحسب إفادة الفريق، أو مُتحقَّق منها من قبل جهة مستقلة مع دليل منشور.")}</p>
      <ol className="mb-6 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => { const Icon = STAGE_ICON[s]; return (
          <li key={s} className="rounded-md border hairline bg-ivory p-4"><p className="flex items-center gap-2 font-medium"><span className="grid size-7 place-items-center rounded-full bg-sand text-caption tabular" aria-hidden>{i + 1}</span><Icon aria-hidden className="size-4 text-moss-ink" />{STAGE[s][lang]}</p><p className="mt-1 text-small text-ink-secondary">{STAGE_HINT[s][lang]}</p></li>
        ); })}
      </ol>
      <Notice tone="info" className="mb-8 max-w-3xl" title={tx(lang, "Règles de publication", "Publication rules", "قواعد النشر")}>
        {tx(lang,
          "Les résultats attendus sont les objectifs de l'équipe, pas des résultats obtenus. Un résultat n'est présenté comme vérifié qu'avec le nom de l'organisme indépendant, la date et un document public. Un projet n'est publié qu'avec l'accord de son équipe, sans coordonnées personnelles. Figurer dans le suivi n'implique ni financement ni soutien de l'AGAC.",
          "Expected outcomes are the team's aims, not achieved results. A result is shown as verified only with the independent organisation's name, the date and a public document. A project is published only with its team's agreement, without personal contact details. Being listed does not imply AGAC funding or endorsement.",
          "النتائج المتوقعة هي أهداف الفريق وليست نتائج محققة. ولا تُعرض نتيجة على أنها مُتحقَّق منها إلا مع اسم الجهة المستقلة والتاريخ ووثيقة منشورة. ولا يُنشر مشروع إلا بموافقة فريقه ودون بيانات اتصال شخصية. والإدراج في أداة المتابعة لا يعني تمويلًا أو دعمًا من AGAC.")}
        {" "}<Link to={to("contact")} className="link">{tx(lang, "Proposer un projet", "Submit a project", "اقترح مشروعًا")}</Link>
      </Notice>
      <h3 id="tracker-title" className="mb-4 text-h3">Youth Climate Solutions Tracker</h3>
      <SolutionsTracker />
    </section>
  );
}
