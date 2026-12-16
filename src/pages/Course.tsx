import { field } from "@/i18n/field";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Award, CheckCircle2, Circle, Clock, ExternalLink, ListChecks } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { COURSE_FORMAT, COURSE_LEVEL, LANG_NAME, THEMES, labelOf } from "@/content/library";
import { useAsync } from "@/lib/content";
import { learningApi, pick, quizOf, type Attempt, type Certificate, type Course, type CourseModule } from "@/lib/learning";
import { QuizPanel, tr } from "@/components/Quiz";
import { useAuth } from "@/lib/auth";
import { Button, ButtonLink, DefinitionRow, EmptyState, Notice, Section, Tag } from "@/components/ui";
import { RichText } from "@/components/RichText";
import { Seo } from "@/components/layout/Seo";
import { LoadError } from "./News";
import { PageLoading } from "./PageLoading";

type Mine = { enrolled: boolean; done: Set<string>; attempts: Attempt[]; certificates: Certificate[] };

export default function CoursePage() {
  const { slug = "" } = useParams();
  const { to, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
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
    const [enr, done, attempts, certificates] = await Promise.all([
      learningApi.myEnrolments(uid), learningApi.myProgress(uid), learningApi.myAttempts(uid),
      c.certificate_enabled ? learningApi.myCertificates(uid) : Promise.resolve([] as Certificate[]),
    ]);
    setMine({ enrolled: enr.some((e) => e.course_id === c.id), done: new Set(done), attempts, certificates });
  }, [uid, c]);
  useEffect(() => { loadMine().catch(() => setMine(null)); }, [loadMine]);

  const act = async (fn: () => Promise<void>, okText: string) => {
    setBusy(true); setMsg(null);
    try { await fn(); await loadMine(); setMsg({ ok: true, text: okText }); }
    catch (e) { setMsg({ ok: false, text: (ar ? "إجراء مرفوض: " : fr ? "Action refusée : " : "Action refused: ") + (e instanceof Error ? e.message : String(e)) }); }
    finally { setBusy(false); }
  };

  const back = <ButtonLink to={to("formation")} variant="ghost" size="sm"><ArrowLeft aria-hidden className="size-4" />{ar ? "الفهرس" : fr ? "Catalogue" : "Catalogue"}</ButtonLink>;
  if (res.status === "loading") return <PageLoading />;
  if (res.status === "error") return <Section><LoadError error={res.error} onRetry={res.reload} /></Section>;
  if (!c) return <Section><Seo title="404" /><div className="max-w-lg space-y-4">{back}<EmptyState titleAs="h1" title={ar ? "الدورة غير موجودة" : fr ? "Formation introuvable" : "Course not found"}>{ar ? "هذه الدورة غير موجودة أو غير منشورة." : fr ? "Cette formation n'existe pas ou n'est pas publiée." : "This course does not exist or is not published."}</EmptyState></div></Section>;

  const title = pick(c, lang);
  const summary = field(c, "summary", lang).text;
  const desc = field(c, "description", lang).text;
  const descLang = field(c, "description", lang).lang;
  const prereq = field(c, "prerequisites", lang).text;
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

            <h2 className="mb-4 mt-12 text-h2">{ar ? "المنهاج" : fr ? "Programme" : "Syllabus"}</h2>
            <ol className="space-y-3">
              {mods.map((m, i) => <ModuleItem key={m.id} m={m} n={i + 1} enrolled={!!mine?.enrolled} done={!!mine?.done.has(m.id)} busy={busy}
                attempts={mine?.attempts ?? []} onQuizDone={() => { loadMine().catch(() => undefined); }}
                onToggle={(d) => act(() => learningApi.setModuleDone(m.id, d, uid!), d ? (ar ? "وُضعت علامة «منجزة» على الوحدة." : fr ? "Module marqué comme terminé." : "Module marked as done.") : (ar ? "أُزيلت علامة «منجزة» عن الوحدة." : fr ? "Module marqué comme non terminé." : "Module marked as not done."))} />)}
            </ol>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start" aria-label={ar ? "التسجيل والتفاصيل" : fr ? "Inscription et informations" : "Enrolment and details"}>
            <div className="space-y-4 rounded-lg border hairline bg-surface-elevated p-5">
              <div role="status" aria-live="polite">{msg && <p className={msg.ok ? "text-small font-medium text-forest" : "text-small text-status-error"}>{msg.text}</p>}</div>
              {!auth.available ? null : !uid ? (
                <>
                  <p className="text-small">{ar ? "سجّل الدخول للتسجيل ومتابعة تقدّمك." : fr ? "Connectez-vous pour vous inscrire et suivre votre progression." : "Sign in to enrol and track your progress."}</p>
                  <ButtonLink to={`${to("signin")}?next=${encodeURIComponent(loc.pathname)}`} className="w-full justify-center">{ar ? "تسجيل الدخول" : fr ? "Se connecter" : "Sign in"}</ButtonLink>
                </>
              ) : mine?.enrolled ? (
                <>
                  <p className="text-small font-medium">{ar ? "أنت مسجَّل." : fr ? "Vous êtes inscrit·e." : "You are enrolled."}</p>
                  <div>
                    <div className="mb-1 flex justify-between text-caption text-ink-secondary"><span>{ar ? "التقدّم (مُسجَّل ذاتيًا)" : fr ? "Progression (déclarative)" : "Progress (self-recorded)"}</span><span className="tabular">{doneCount}/{mods.length}</span></div>
                    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={ar ? "التقدّم" : fr ? "Progression" : "Progress"} className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-full bg-canopy" style={{ width: `${pct}%` }} /></div>
                  </div>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => confirm(ar ? "إلغاء التسجيل؟ سيُمحى تقدّمك في هذه الدورة." : fr ? "Se désinscrire ? Votre progression sur cette formation sera effacée." : "Unenrol? Your progress on this course will be erased.") && act(() => learningApi.unenrol(c.id, uid), ar ? "ألغيت تسجيلك." : fr ? "Désinscription effectuée." : "You have unenrolled.")}>{ar ? "إلغاء التسجيل" : fr ? "Se désinscrire" : "Unenrol"}</Button>
                </>
              ) : c.enrolment_open ? (
                <Button className="w-full justify-center" disabled={busy} aria-busy={busy} onClick={() => act(() => learningApi.enrol(c.id), ar ? "تأكّد التسجيل." : fr ? "Inscription confirmée." : "Enrolment confirmed.")}>{ar ? "التسجيل" : fr ? "S'inscrire" : "Enrol"}</Button>
              ) : (
                <p className="text-small text-ink-secondary">{ar ? "التسجيل غير مفتوح لهذه الدورة." : fr ? "Les inscriptions ne sont pas ouvertes pour cette formation." : "Enrolment is not open for this course."}</p>
              )}
              {c.external_url && <a href={c.external_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-small">{ar ? "الصفحة الرسمية للدورة" : fr ? "Page officielle de la formation" : "Official course page"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "(علامة تبويب جديدة)" : fr ? "(nouvel onglet)" : "(new tab)"}</span></a>}
            </div>
            <dl className="rounded-lg border hairline bg-surface-elevated px-5">
              <DefinitionRow term={ar ? "المدة" : fr ? "Durée" : "Duration"}>{c.duration_hours != null ? `${c.duration_hours} h` : (ar ? "غير محدد" : fr ? "Non précisée" : "Not specified")}</DefinitionRow>
              <DefinitionRow term={ar ? "الوحدات" : fr ? "Modules" : "Modules"}>{mods.length}</DefinitionRow>
              <DefinitionRow term={ar ? "اللغة (اللغات)" : fr ? "Langue(s)" : "Language(s)"}>{c.languages.map((l) => labelOf(LANG_NAME, l, lang)).join(", ")}</DefinitionRow>
              <DefinitionRow term={ar ? "المواضيع" : fr ? "Thèmes" : "Themes"}>{c.themes.map((x) => labelOf(THEMES, x, lang)).join(", ")}</DefinitionRow>
              {prereq && <DefinitionRow term={ar ? "المتطلبات المسبقة" : fr ? "Prérequis" : "Prerequisites"}>{prereq}</DefinitionRow>}
            </dl>
            {c.certificate_enabled && <CertificateBox course={c} mine={mine} signedIn={!!uid} />}
            <Notice tone="integrity">{c.certificate_enabled
              ? (ar ? "التقدّم المحدَّد مُسجَّل ذاتيًا. وحده النجاح في اختبار كل وحدة، الذي يتحقق منه الخادم، يمنح الشهادة." : fr ? "La progression cochée est déclarative. Seule la réussite au quiz de chaque module, vérifiée par le serveur, ouvre droit au certificat." : "Ticked progress is self-recorded. Only passing every module quiz, checked by the server, earns the certificate.")
              : (ar ? "التقدّم المعروض مُسجَّل ذاتيًا وليس شهادة." : fr ? "La progression affichée est déclarative et ne vaut pas certificat." : "Progress shown is self-recorded and is not a certificate.")}</Notice>
          </aside>
        </div>
      </Section>
    </>
  );
}

function ModuleItem({ m, n, enrolled, done, busy, onToggle, attempts, onQuizDone }: { m: CourseModule; n: number; enrolled: boolean; done: boolean; busy: boolean; onToggle: (d: boolean) => void; attempts: Attempt[]; onQuizDone: () => void }) {
  const quiz = quizOf(m);
  const quizPassed = !!quiz && attempts.some((a) => a.quiz_id === quiz.id && a.passed);
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const t = pick(m, lang);
  const body = field(m, "body", lang).text;
  const bodyLang = field(m, "body", lang).lang;
  return (
    <li className="rounded-lg border hairline bg-surface-elevated">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
          {enrolled ? (done ? <CheckCircle2 aria-hidden className="size-5 shrink-0 text-forest" /> : <Circle aria-hidden className="size-5 shrink-0 text-ink-secondary" />) : <span aria-hidden className="w-5 shrink-0 text-center font-mono text-caption text-ink-secondary">{n}</span>}
          <span className="flex-1 font-medium" lang={t.lang}>Module {n}. {t.text}{enrolled && <span className="sr-only">{done ? (ar ? " (منجزة)" : fr ? " (terminé)" : " (done)") : ""}</span>}</span>
          {quiz && <span className={quizPassed ? "inline-flex items-center gap-1 text-caption font-medium text-forest" : "inline-flex items-center gap-1 text-caption text-ink-secondary"}><ListChecks aria-hidden className="size-3.5" />{quizPassed ? (ar ? "نجحت في الاختبار" : fr ? "Quiz réussi" : "Quiz passed") : "Quiz"}</span>}
          {m.duration_minutes && <span className="inline-flex items-center gap-1 text-caption text-ink-secondary"><Clock aria-hidden className="size-3.5" />{m.duration_minutes} min</span>}
        </summary>
        <div className="space-y-4 border-t hairline p-4">
          {body ? <RichText source={body} lang={bodyLang} className="space-y-3 text-small" /> : <p className="text-small text-ink-secondary">{ar ? "المحتوى المفصَّل قادم." : fr ? "Contenu détaillé à venir." : "Detailed content to come."}</p>}
          {m.resource_url && <a href={m.resource_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-small">{ar ? "مورد الوحدة" : fr ? "Ressource du module" : "Module resource"}<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "(علامة تبويب جديدة)" : fr ? "(nouvel onglet)" : "(new tab)"}</span></a>}
          {enrolled && <label className="flex items-center gap-2 text-small"><input type="checkbox" className="size-4 accent-canopy" checked={done} disabled={busy} onChange={(e) => onToggle(e.target.checked)} />{ar ? "وضع علامة «منجزة» على هذه الوحدة" : fr ? "Marquer ce module comme terminé" : "Mark this module as done"}</label>}
          {quiz && quiz.quiz_questions.length > 0 && (enrolled
            ? <QuizPanel quiz={quiz} attempts={attempts} onDone={onQuizDone} />
            : <p className="flex items-center gap-1.5 text-caption text-ink-secondary"><ListChecks aria-hidden className="size-3.5" />{ar ? `تنتهي هذه الوحدة باختبار من ${quiz.quiz_questions.length} أسئلة، متاح للمتعلمين المسجّلين.` : fr ? `Ce module se termine par un quiz de ${quiz.quiz_questions.length} question(s), ouvert aux inscrit·es.` : `This module ends with a ${quiz.quiz_questions.length}-question quiz, open to enrolled learners.`}</p>)}
        </div>
      </details>
    </li>
  );
}

/** Certificate status for the course: requirements, then the request (name as printed). */
function CertificateBox({ course, mine, signedIn }: { course: Course; mine: Mine | null; signedIn: boolean }) {
  const { lang, to } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const quizzes = course.course_modules.map(quizOf);
  const total = course.course_modules.length;
  const passed = quizzes.filter((q) => q && mine?.attempts.some((a) => a.quiz_id === q.id && a.passed)).length;
  const cert = mine?.certificates.find((x) => x.course_id === course.id && !x.revoked_at);

  const request = async () => {
    setErr(null);
    if (name.trim().length < 2) { setErr(ar ? "أدخل اسمك الكامل." : fr ? "Indiquez votre nom complet." : "Enter your full name."); return; }
    setBusy(true);
    try {
      const code = await learningApi.requestCertificate(course.id, name);
      navigate(`${to("certificates")}/${code}`);
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      setErr(/Completion not verified/.test(m) ? (ar ? "لم يُتحقق بعد من النجاح في جميع الاختبارات." : fr ? "La réussite de tous les quiz n'est pas encore vérifiée." : "Passing every quiz is not verified yet.") : /full name/.test(m) ? (ar ? "اسم غير صالح: من 2 إلى 120 حرفًا." : fr ? "Nom invalide : 2 à 120 caractères." : "Invalid name: 2 to 120 characters.") : tr(m, lang));
    } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="cert-title" className="space-y-3 rounded-lg border hairline bg-surface-elevated p-5">
      <h2 id="cert-title" className="flex items-center gap-2 font-display text-body font-semibold"><Award aria-hidden className="size-4 text-forest" />{ar ? "شهادة AGAC" : fr ? "Certificat AGAC" : "AGAC certificate"}</h2>
      <p className="text-small text-ink-secondary">{ar ? "تُمنح بعد النجاح في اختبار كل وحدة. يمكن التحقق منها عبر الإنترنت برمزها." : fr ? "Délivré après réussite du quiz de chaque module. Vérifiable en ligne par son code." : "Issued after passing every module quiz. Verifiable online with its code."}</p>
      {!signedIn ? null : !mine?.enrolled ? (
        <p className="text-small">{ar ? "سجّل لتتمكن من الحصول عليها." : fr ? "Inscrivez-vous pour pouvoir l'obtenir." : "Enrol to be able to earn it."}</p>
      ) : cert ? (
        <Link to={`${to("certificates")}/${cert.code}`} className="link inline-flex items-center gap-1 text-small font-semibold">{ar ? "عرض شهادتي" : fr ? "Voir mon certificat" : "View my certificate"}<span className="font-mono font-normal">{cert.code}</span></Link>
      ) : (
        <>
          <div>
            <div className="mb-1 flex justify-between text-caption text-ink-secondary"><span>{ar ? "الاختبارات الناجحة (مُتحقَّق منها)" : fr ? "Quiz réussis (vérifiés)" : "Quizzes passed (verified)"}</span><span className="tabular">{passed}/{total}</span></div>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={passed} aria-label={ar ? "الاختبارات الناجحة" : fr ? "Quiz réussis" : "Quizzes passed"} className="h-2 overflow-hidden rounded-full bg-sand"><div className="h-full bg-forest" style={{ width: `${total ? (passed / total) * 100 : 0}%` }} /></div>
          </div>
          {passed === total && total > 0 && (
            <div className="space-y-2">
              <label htmlFor="cert-name" className="block text-small font-medium">{ar ? "الاسم الكامل كما سيظهر على الشهادة" : fr ? "Nom complet, tel qu'il figurera sur le certificat" : "Full name, as it will appear on the certificate"}</label>
              <input id="cert-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name"
                aria-invalid={!!err || undefined} aria-describedby={err ? "cert-err" : undefined}
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-small" />
              <Button className="w-full justify-center" disabled={busy} aria-busy={busy} onClick={request}>{ar ? "الحصول على شهادتي" : fr ? "Obtenir mon certificat" : "Get my certificate"}</Button>
            </div>
          )}
          {err && <p id="cert-err" role="alert" className="text-small text-status-error">{err}</p>}
        </>
      )}
    </section>
  );
}
