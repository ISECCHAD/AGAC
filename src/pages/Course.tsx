import { useCallback, useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Circle, Clock, ExternalLink } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { COURSE_FORMAT, COURSE_LEVEL, LANG_NAME, THEMES, labelOf } from "@/content/library";
import { useAsync } from "@/lib/content";
import { learningApi, pick, type CourseModule } from "@/lib/learning";
import { useAuth } from "@/lib/auth";
import { Button, ButtonLink, DefinitionRow, EmptyState, Notice, Section, Tag } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

type Mine = { enrolled: boolean; done: Set<string> };

export default function CoursePage() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const auth = useAuth();
  const loc = useLocation();
  const uid = auth.session?.user.id ?? null;
  const res = useAsync(() => learningApi.courseBySlug(slug), [slug]);
  const [mine, setMine] = useState<Mine | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const c = res.data;

  const loadMine = useCallback(async () => {
    if (!uid || !c) { setMine(null); return; }
    const [enr, done] = await Promise.all([learningApi.myEnrolments(uid), learningApi.myProgress(uid)]);
    setMine({ enrolled: enr.some((e) => e.course_id === c.id), done: new Set(done) });
  }, [uid, c]);
  useEffect(() => { loadMine().catch(() => setMine(null)); }, [loadMine]);

  const act = async (fn: () => Promise<void>, okText: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); await loadMine(); setMsg({ ok: true, text: okText }); }
    catch (e) { setMsg({ ok: false, text: (fr ? "Action refusée : " : "Action refused: ") + (e instanceof Error ? e.message : String(e)) }); }
    finally { setBusy(false); }
  };

  const back = <ButtonLink to={to("formation")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{fr ? "Catalogue" : "Catalogue"}</ButtonLink>;
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  if (!c) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={fr ? "Formation introuvable" : "Course not found"}>{fr ? "Cette formation n'existe pas ou n'est pas publiée." : "This course does not exist or is not published."}</EmptyState></div></Section>;

  const title = pick(c, lang);
  const summary = lang === "fr" ? c.summary_fr || c.summary_en : c.summary_en || c.summary_fr;
  const desc = lang === "fr" ? c.description_fr || c.description_en : c.description_en || c.description_fr;
  const descLang = (lang === "fr" ? c.description_fr : c.description_en) ? lang : (lang === "fr" ? "en" : "fr");
  const prereq = lang === "fr" ? c.prerequisites_fr || c.prerequisites_en : c.prerequisites_en || c.prerequisites_fr;
  const mods = c.course_modules;
  const doneCount = mine ? mods.filter((m) => mine.done.has(m.id)).length : 0;
  const pct = mods.length ? Math.round((doneCount / mods.length) * 100) : 0;

  return (
    <>
      <Seo title={title.text} description={summary?.slice(0, 155) ?? undefined} />
      <Section className="!pt-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0">
            {back}
            <div className="mt-6 flex flex-wrap gap-2"><Tag tone="vegetation">{labelOf(COURSE_LEVEL, c.level, lang)}</Tag><Tag>{labelOf(COURSE_FORMAT, c.format, lang)}</Tag></div>
            <h1 className="mt-3 text-h1" lang={title.lang}>{title.text}</h1>
            {summary && <p className="mt-3 max-w-prose text-lead text-ink-secondary">{summary}</p>}
            {desc && <RichText source={desc} lang={descLang} className="mt-8 max-w-prose space-y-4 text-body" />}

            <h2 className="mb-4 mt-12 text-h2">{fr ? "Programme" : "Syllabus"}</h2>
            <ol className="space-y-3">
              {mods.map((m, i) => <ModuleItem key={m.id} m={m} n={i + 1} enrolled={!!mine?.enrolled} done={!!mine?.done.has(m.id)} busy={busy}
                onToggle={(d) => act(() => learningApi.setModuleDone(m.id, d, uid!), d ? (fr ? "Module marqué comme terminé." : "Module marked as done.") : (fr ? "Module marqué comme non terminé." : "Module marked as not done."))} />)}
            </ol>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start" aria-label={fr ? "Inscription et informations" : "Enrolment and details"}>
            <div className="space-y-4 rounded-lg border hairline bg-surface-elevated p-5">
              <div role="status" aria-live="polite">{msg && <p className={msg.ok ? "text-small font-medium text-forest" : "text-small text-status-error"}>{msg.text}</p>}</div>
              {!auth.available ? null : !uid ? (
                <>
                  <p className="text-small">{fr ? "Connectez-vous pour vous inscrire et suivre votre progression." : "Sign in to enrol and track your progress."}</p>
                  <ButtonLink to={`${to("signin")}?next=${encodeURIComponent(loc.pathname)}`} className="w-full justify-center">{fr ? "Se connecter" : "Sign in"}</ButtonLink>
                </>
              ) : mine?.enrolled ? (
                <>
                  <p className="text-small font-medium">{fr ? "Vous êtes inscrit·e." : "You are enrolled."}</p>
                  <div>
                    <div className="mb-1 flex justify-between text-caption text-ink-secondary"><span>{fr ? "Progression (déclarative)" : "Progress (self-recorded)"}</span><span className="tabular">{doneCount}/{mods.length}</span></div>
                    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={fr ? "Progression" : "Progress"} className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-full bg-canopy" style={{ width: `${pct}%` }} /></div>
                  </div>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => confirm(fr ? "Se désinscrire ? Votre progression sur cette formation sera effacée." : "Unenrol? Your progress on this course will be erased.") && act(() => learningApi.unenrol(c.id, uid), fr ? "Désinscription effectuée." : "You have unenrolled.")}>{fr ? "Se désinscrire" : "Unenrol"}</Button>
                </>
              ) : c.enrolment_open ? (
                <Button className="w-full justify-center" disabled={busy} aria-busy={busy} onClick={() => act(() => learningApi.enrol(c.id), fr ? "Inscription confirmée." : "Enrolment confirmed.")}>{fr ? "S'inscrire" : "Enrol"}</Button>
              ) : (
                <p className="text-small text-ink-secondary">{fr ? "Les inscriptions ne sont pas ouvertes pour cette formation." : "Enrolment is not open for this course."}</p>
              )}
              {c.external_url && <a href={c.external_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-small">{fr ? "Page officielle de la formation" : "Official course page"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{fr ? "(nouvel onglet)" : "(new tab)"}</span></a>}
            </div>
            <dl className="rounded-lg border hairline bg-surface-elevated px-5">
              <DefinitionRow term={fr ? "Durée" : "Duration"}>{c.duration_hours != null ? `${c.duration_hours} h` : (fr ? "Non précisée" : "Not specified")}</DefinitionRow>
              <DefinitionRow term={fr ? "Modules" : "Modules"}>{mods.length}</DefinitionRow>
              <DefinitionRow term={fr ? "Langue(s)" : "Language(s)"}>{c.languages.map((l) => labelOf(LANG_NAME, l, lang)).join(", ")}</DefinitionRow>
              <DefinitionRow term={fr ? "Thèmes" : "Themes"}>{c.themes.map((x) => labelOf(THEMES, x, lang)).join(", ")}</DefinitionRow>
              {prereq && <DefinitionRow term={fr ? "Prérequis" : "Prerequisites"}>{prereq}</DefinitionRow>}
            </dl>
            <Notice tone="integrity">{fr ? "La progression affichée est déclarative et ne vaut pas certificat." : "Progress shown is self-recorded and is not a certificate."}</Notice>
          </aside>
        </div>
      </Section>
    </>
  );
}

function ModuleItem({ m, n, enrolled, done, busy, onToggle }: { m: CourseModule; n: number; enrolled: boolean; done: boolean; busy: boolean; onToggle: (d: boolean) => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const t = pick(m, lang);
  const body = lang === "fr" ? m.body_fr || m.body_en : m.body_en || m.body_fr;
  const bodyLang = (lang === "fr" ? m.body_fr : m.body_en) ? lang : (lang === "fr" ? "en" : "fr");
  return (
    <li className="rounded-lg border hairline bg-surface-elevated">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
          {enrolled ? (done ? <CheckCircle2 aria-hidden className="size-5 shrink-0 text-forest" /> : <Circle aria-hidden className="size-5 shrink-0 text-ink-secondary" />) : <span aria-hidden className="w-5 shrink-0 text-center font-mono text-caption text-ink-secondary">{n}</span>}
          <span className="flex-1 font-medium" lang={t.lang}>Module {n}. {t.text}{enrolled && <span className="sr-only">{done ? (fr ? " (terminé)" : " (done)") : ""}</span>}</span>
          {m.duration_minutes && <span className="inline-flex items-center gap-1 text-caption text-ink-secondary"><Clock aria-hidden className="size-3.5" />{m.duration_minutes} min</span>}
        </summary>
        <div className="space-y-4 border-t hairline p-4">
          {body ? <RichText source={body} lang={bodyLang} className="space-y-3 text-small" /> : <p className="text-small text-ink-secondary">{fr ? "Contenu détaillé à venir." : "Detailed content to come."}</p>}
          {m.resource_url && <a href={m.resource_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-small">{fr ? "Ressource du module" : "Module resource"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{fr ? "(nouvel onglet)" : "(new tab)"}</span></a>}
          {enrolled && <label className="flex items-center gap-2 text-small"><input type="checkbox" className="size-4 accent-canopy" checked={done} disabled={busy} onChange={(e) => onToggle(e.target.checked)} />{fr ? "Marquer ce module comme terminé" : "Mark this module as done"}</label>}
        </div>
      </details>
    </li>
  );
}
