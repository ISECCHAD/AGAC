import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, GraduationCap, Layers, Search } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { COURSE_FORMAT, COURSE_LEVEL, LANG_NAME, THEMES, labelOf } from "@/content/library";
import { PILLARS } from "@/content/pillars";
import { useAsync } from "@/lib/content";
import { learningApi, pick, type Course } from "@/lib/learning";
import { EmptyState, Notice, PageHeader, Section, StatusPill, Tag } from "@/components/ui";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function Formation() {
  const { t, to, lang } = useLocale();
  const fr = lang === "fr";
  const p = PILLARS.find((x) => x.id === "formation")!;
  const res = useAsync(() => learningApi.publicCourses(), []);
  const [q, setQ] = useState(""); const [level, setLevel] = useState(""); const [format, setFormat] = useState(""); const [theme, setTheme] = useState(""); const [tlang, setTlang] = useState("");
  const all = res.data ?? [];
  const facets = useMemo(() => ({ themes: [...new Set(all.flatMap((c) => c.themes))], langs: [...new Set(all.flatMap((c) => c.languages))] }), [all]);
  const list = all.filter((c) => (!level || c.level === level) && (!format || c.format === format) && (!theme || c.themes.includes(theme)) && (!tlang || c.languages.includes(tlang)) &&
    (!q.trim() || norm([c.title_fr, c.title_en, c.summary_fr ?? "", c.summary_en ?? ""].join(" ")).includes(norm(q.trim()))));
  const select = "h-10 rounded-md border border-line-strong bg-surface-elevated px-2 text-small";

  return (
    <>
      <Seo title={t(p.name)} description={t(p.summary)} />
      <PageHeader scene="youth" eyebrow={`${p.index} · ${t(p.tagline)}`} title={t(p.name)} lead={t(p.summary)}>
        <div className="flex flex-wrap gap-2 pt-2"><StatusPill status={p.status} /><Tag>{p.phase}</Tag></div>
      </PageHeader>
      <Section className="!pt-10">
        <h2 className="mb-6 text-h2">{fr ? "Catalogue de formations" : "Course catalogue"}</h2>
        {res.status === "unavailable" ? (
          <EmptyState icon={GraduationCap} title={fr ? "Catalogue non connecté" : "Catalogue not connected"}>
            {fr ? "Le catalogue s'affichera lorsque le serveur de la plateforme sera en service. Aucune formation fictive n'est présentée." : "The catalogue will appear once the platform server is live. No placeholder courses are shown."}
          </EmptyState>
        ) : (
          <>
            <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto]">
              <label className="relative block"><span className="sr-only">{fr ? "Rechercher une formation" : "Search courses"}</span>
                <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-secondary" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={fr ? "Titre ou résumé…" : "Title or summary…"} className="h-10 w-full rounded-md border border-line-strong bg-surface-elevated pl-9 pr-3 text-small" />
              </label>
              <select aria-label={fr ? "Niveau" : "Level"} value={level} onChange={(e) => setLevel(e.target.value)} className={select}><option value="">{fr ? "Tous niveaux" : "All levels"}</option>{Object.keys(COURSE_LEVEL).map((k) => <option key={k} value={k}>{labelOf(COURSE_LEVEL, k, lang)}</option>)}</select>
              <select aria-label={fr ? "Format" : "Format"} value={format} onChange={(e) => setFormat(e.target.value)} className={select}><option value="">{fr ? "Tous formats" : "All formats"}</option>{Object.keys(COURSE_FORMAT).map((k) => <option key={k} value={k}>{labelOf(COURSE_FORMAT, k, lang)}</option>)}</select>
              <select aria-label={fr ? "Thème" : "Theme"} value={theme} onChange={(e) => setTheme(e.target.value)} className={select}><option value="">{fr ? "Tous les thèmes" : "All themes"}</option>{facets.themes.map((k) => <option key={k} value={k}>{labelOf(THEMES, k, lang)}</option>)}</select>
              <select aria-label={fr ? "Langue d'enseignement" : "Teaching language"} value={tlang} onChange={(e) => setTlang(e.target.value)} className={select}><option value="">{fr ? "Toutes langues" : "All languages"}</option>{facets.langs.map((k) => <option key={k} value={k}>{labelOf(LANG_NAME, k, lang)}</option>)}</select>
            </div>
            {res.status === "loading" && <ListSkeleton />}
            {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
            {res.status === "ready" && (
              <>
                <p className="mb-4 text-small text-ink-secondary" aria-live="polite"><span className="font-semibold tabular text-ink">{list.length}</span> {fr ? "formation(s)" : "course(s)"}</p>
                {list.length === 0
                  ? <EmptyState icon={GraduationCap} title={all.length ? (fr ? "Aucune formation ne correspond" : "No course matches") : (fr ? "Aucune formation publiée pour le moment" : "No courses published yet")}>{all.length ? (fr ? "Modifiez la recherche ou les filtres." : "Adjust the search or filters.") : (fr ? "Chaque formation est publiée en français et en anglais, avec son programme, après validation." : "Each course is published in French and English, with its syllabus, after validation.")}</EmptyState>
                  : <ul className="grid gap-4 md:grid-cols-2">{list.map((c) => <CourseCard key={c.id} c={c} />)}</ul>}
              </>
            )}
          </>
        )}
        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-h3">{fr ? "Capacités du module" : "Module capabilities"}</h2>
            <ul className="divide-y divide-line-subtle rounded-md border hairline bg-surface-elevated">
              {p.capabilities.map((c, i) => <li key={i} className="flex items-center justify-between gap-4 p-4 text-small"><span>{t(c.label)}</span><StatusPill status={c.status} /></li>)}
            </ul>
          </div>
          <Notice tone="integrity" title={fr ? "Certificats" : "Certificates"}>
            {fr ? "Le suivi de progression actuel est déclaratif : il vous aide à vous repérer mais ne donne pas lieu à un certificat. Les certificats ne seront délivrés que sur des exigences d'achèvement vérifiées (évaluations, présence)." : "Progress tracking today is self-recorded: it helps you keep your place but does not lead to a certificate. Certificates will only be issued against verified completion requirements (assessments, attendance)."}
            {" "}<Link to={to("contact")} className="link">{fr ? "Proposer une formation" : "Propose a course"}</Link>
          </Notice>
        </div>
      </Section>
    </>
  );
}

function CourseCard({ c }: { c: Course }) {
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const title = pick(c, lang);
  const summary = (lang === "fr" ? c.summary_fr || c.summary_en : c.summary_en || c.summary_fr) ?? "";
  return (
    <li className="group relative flex flex-col rounded-lg border hairline bg-surface-elevated p-5 hover:shadow-lg">
      <div className="flex flex-wrap items-center gap-2 text-caption">
        <Tag tone="vegetation">{labelOf(COURSE_LEVEL, c.level, lang)}</Tag>
        <Tag>{labelOf(COURSE_FORMAT, c.format, lang)}</Tag>
        {c.enrolment_open && <span className="font-medium text-forest">● {fr ? "Inscriptions ouvertes" : "Enrolment open"}</span>}
      </div>
      <h3 className="mt-3 text-h3" lang={title.lang}><Link to={to("formation", c.slug)} className="after:absolute after:inset-0">{title.text}</Link></h3>
      {summary && <p className="mt-2 line-clamp-3 text-small text-ink-secondary">{summary}</p>}
      <div className="mt-auto flex flex-wrap gap-4 pt-4 text-caption text-ink-secondary">
        {c.duration_hours != null && <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{c.duration_hours} h</span>}
        <span className="inline-flex items-center gap-1"><Layers aria-hidden className="size-3.5" />{c.course_modules.length} {fr ? "module(s)" : "module(s)"}</span>
        <span>{c.languages.map((l) => labelOf(LANG_NAME, l, lang)).join(" · ")}</span>
      </div>
    </li>
  );
}
