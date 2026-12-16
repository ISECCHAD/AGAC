import type { Locale } from "@/i18n/locale";
import { intlLocale } from "@/i18n/locale";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Award, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { COURSE_FORMAT, COURSE_LEVEL, LANG_NAME, THEMES, labelOf, type CourseFormat, type CourseLevel } from "@/content/library";
import { CONTENT_AVAILABLE, slugify, useAsync, type EditorialStatus } from "@/lib/content";
import { learningApi, pick, quizOf, type Certificate, type Course, type CourseModule } from "@/lib/learning";
import { QuizEditor } from "@/components/QuizEditor";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/auth";
import { Button, EmptyState, Section, btn } from "@/components/ui";
import { Drawer, RoleNotice, ServerOnly, StatusBadge, WorkflowActions, errMsg, inputCls } from "@/components/editorial";
import { Seo } from "@/components/layout/Seo";
import { ListSkeleton, LoadError } from "./News";

/** Mirrors the database publish guard so the reason is visible before the server refuses. */
export function courseBlockers(c: Partial<Course>, lang: Locale): string[] {
  const fr = lang === "fr", ar = lang === "ar";
  const out: string[] = [];
  if (!c.title_fr?.trim() || !c.title_en?.trim()) out.push(ar ? "العناوين بالفرنسية والإنجليزية" : fr ? "titres FR et EN" : "FR and EN titles");
  if (!c.summary_fr?.trim() || !c.summary_en?.trim()) out.push(ar ? "الملخصات بالفرنسية والإنجليزية" : fr ? "résumés FR et EN" : "FR and EN summaries");
  if (c.duration_hours == null) out.push(ar ? "المدة" : fr ? "durée" : "duration");
  if (!c.languages?.length) out.push(ar ? "اللغة" : fr ? "langue" : "language");
  if (!c.themes?.length) out.push(ar ? "الموضوع" : fr ? "thème" : "theme");
  if (!c.course_modules?.length) out.push(ar ? "وحدة واحدة على الأقل" : fr ? "au moins un module" : "at least one module");
  return out;
}

/** Friendlier wording for the quiz and certificate rules enforced by the database. */
const certErr = (e: unknown, lang: Locale) => {
  const fr = lang === "fr", ar = lang === "ar";
  const m = e instanceof Error ? e.message : String(e);
  if (/every module needs a quiz/.test(m)) return ar ? "تعذّر تفعيل الشهادات: تحتاج كل وحدة إلى اختبار مع إجاباته الصحيحة." : fr ? "Impossible d'activer les certificats : chaque module doit avoir un quiz avec sa bonne réponse." : "Cannot enable certificates: every module needs a quiz with its answer key.";
  if (/Only administrators can enable certificates/.test(m)) return ar ? "وحده المسؤول يمكنه تفعيل الشهادات." : fr ? "Seul·e un·e administrateur·rice peut activer les certificats." : "Only an administrator can enable certificates.";
  if (/violates foreign key|certificates_course_id_fkey/.test(m)) return ar ? "أصدرت هذه الدورة شهادات: لا يمكن حذفها. أرشفها بدلًا من ذلك." : fr ? "Cette formation a délivré des certificats : elle ne peut pas être supprimée. Archivez-la plutôt." : "This course has issued certificates: it cannot be deleted. Archive it instead.";
  return errMsg(e, lang);
};
/** Modules still without a quiz (certificates need one per module). */
const missingQuizzes = (c: Course) => c.course_modules.filter((m) => !quizOf(m)?.quiz_questions.length).length;

export default function AdminCourses() {
  const { lang } = useLocale();
  if (!CONTENT_AVAILABLE) return <ServerOnly title={lang === "ar" ? "إدارة الدورات" : lang === "fr" ? "Gestion des formations" : "Course management"} />;
  return <RequireAuth need="staff"><Inner /></RequireAuth>;
}

function Inner() {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const auth = useAuth();
  const res = useAsync(() => learningApi.staffCourses(), []);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const say = (m: string) => { setFlash(m); setTimeout(() => setFlash(null), 6000); };
  const guard = async (fn: () => Promise<void>, okText: string) => { try { await fn(); say(okText); res.reload(); } catch (e) { say(certErr(e, lang)); } };
  const [certsOf, setCertsOf] = useState<Course | null>(null);
  const rows = res.data ?? [];
  const current = editing && editing !== "new" ? rows.find((c) => c.id === editing) : undefined;

  return (
    <>
      <Seo title={ar ? "إدارة الدورات" : fr ? "Gestion des formations" : "Course management"} noindex />
      <Section className="!pt-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="eyebrow">CMS · AGAC Formation</p><h1 className="text-h1">{ar ? "الدورات" : fr ? "Formations" : "Courses"}</h1></div>
          <Button onClick={() => setEditing("new")}><Plus aria-hidden className="size-4" />{ar ? "دورة جديدة" : fr ? "Nouvelle formation" : "New course"}</Button>
        </div>
        <RoleNotice isAdmin={auth.isAdmin} />
        <div role="status" aria-live="polite" className="min-h-[1.5rem] text-small font-medium text-forest">{flash}</div>
        {res.status === "loading" && <ListSkeleton />}
        {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
        {res.status === "ready" && rows.length === 0 && <EmptyState title={ar ? "لا توجد دورات بعد" : fr ? "Aucune formation" : "No courses yet"}>{ar ? "أنشئ دورة ثم أضف وحداتها." : fr ? "Créez une formation, puis ajoutez ses modules." : "Create a course, then add its modules."}</EmptyState>}
        {res.status === "ready" && rows.length > 0 && (
          <div className="relative overflow-x-auto rounded-lg border hairline bg-surface-elevated">
            <table className="w-full min-w-[820px] text-start text-small">
              <caption className="sr-only">{ar ? "الدورات" : fr ? "Formations" : "Courses"}</caption>
              <thead className="border-b hairline bg-ivory text-caption uppercase tracking-wide text-ink-secondary">
                <tr><th scope="col" className="p-3">{ar ? "دورة تدريبية" : fr ? "Formation" : "Course"}</th><th scope="col" className="p-3">{ar ? "الحالة" : fr ? "Statut" : "Status"}</th><th scope="col" className="p-3">{ar ? "عمليات التحقق" : fr ? "Contrôles" : "Checks"}</th><th scope="col" className="p-3 text-end">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const missing = courseBlockers(c, lang);
                  const title = pick(c, lang);
                  return (
                    <tr key={c.id} className="border-b hairline align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-medium"><span lang={title.lang}>{title.text}</span>
                        <span className="block text-caption font-normal text-ink-secondary">{labelOf(COURSE_LEVEL, c.level, lang)} · {c.course_modules.length} module(s){c.status === "published" ? ` · ${c.enrolment_open ? (ar ? "التسجيل مفتوح" : fr ? "inscriptions ouvertes" : "enrolment open") : (ar ? "التسجيل مغلق" : fr ? "inscriptions fermées" : "enrolment closed")}` : ""}</span>
                        <span className="block text-caption font-normal text-ink-secondary">{c.certificate_enabled ? (ar ? "الشهادة مفعّلة" : fr ? "Certificat activé" : "Certificate enabled") : missingQuizzes(c) ? (ar ? `الشهادة: وحدات بلا اختبار: ${missingQuizzes(c)}` : fr ? `Certificat : ${missingQuizzes(c)} module(s) sans quiz` : `Certificate: ${missingQuizzes(c)} module(s) without a quiz`) : (ar ? "الشهادة ممكنة وغير مفعّلة" : fr ? "Certificat possible, non activé" : "Certificate possible, not enabled")}</span></th>
                      <td className="p-3"><StatusBadge s={c.status} /></td>
                      <td className="p-3 text-caption">{missing.length ? <span className="text-status-error">✕ {ar ? "ناقص: " : fr ? "Manque : " : "Missing: "}{missing.join(", ")}</span> : <span className="text-forest">✓ {ar ? "جاهز للنشر" : fr ? "Prête à publier" : "Ready to publish"}</span>}</td>
                      <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={btn("ghost", "sm")} onClick={() => setEditing(c.id)}><Pencil aria-hidden className="size-3.5" />{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</button>
                        <WorkflowActions status={c.status} isAdmin={auth.isAdmin} blocked={missing.length ? (ar ? "دورة غير مكتملة" : fr ? "Formation incomplète" : "Incomplete course") : null}
                          onStatus={(s: EditorialStatus) => guard(() => learningApi.setCourseStatus(c.id, s), `${title.text} → ${s}`)} />
                        {auth.isAdmin && c.status === "published" && (
                          <button type="button" className={btn("secondary", "sm")} onClick={() => guard(() => learningApi.setEnrolmentOpen(c.id, !c.enrolment_open), c.enrolment_open ? (ar ? "أُغلق التسجيل." : fr ? "Inscriptions fermées." : "Enrolment closed.") : (ar ? "فُتح التسجيل." : fr ? "Inscriptions ouvertes." : "Enrolment opened."))}>
                            {c.enrolment_open ? (ar ? "إغلاق التسجيل" : fr ? "Fermer les inscriptions" : "Close enrolment") : (ar ? "فتح التسجيل" : fr ? "Ouvrir les inscriptions" : "Open enrolment")}
                          </button>
                        )}
                        {auth.isAdmin && (
                          <button type="button" className={btn("secondary", "sm")} aria-pressed={c.certificate_enabled}
                            onClick={() => guard(() => learningApi.setCertificateEnabled(c.id, !c.certificate_enabled), c.certificate_enabled ? (ar ? "عُطّلت الشهادات لهذه الدورة." : fr ? "Certificats désactivés pour cette formation." : "Certificates disabled for this course.") : (ar ? "فُعّلت الشهادات لهذه الدورة." : fr ? "Certificats activés pour cette formation." : "Certificates enabled for this course."))}>
                            <Award aria-hidden className="size-3.5" />{c.certificate_enabled ? (ar ? "تعطيل الشهادة" : fr ? "Désactiver le certificat" : "Disable certificate") : (ar ? "تفعيل الشهادة" : fr ? "Activer le certificat" : "Enable certificate")}
                          </button>
                        )}
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => setCertsOf(c)}>{ar ? "الشهادات الصادرة" : fr ? "Certificats délivrés" : "Issued certificates"}</button>}
                        {auth.isAdmin && <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(ar ? "حذف هذه الدورة ووحداتها وتسجيلاتها نهائيًا؟" : fr ? "Supprimer définitivement cette formation, ses modules et les inscriptions ?" : "Permanently delete this course, its modules and enrolments?") && guard(() => learningApi.deleteCourse(c.id), ar ? "حُذفت الدورة." : fr ? "Formation supprimée." : "Course deleted.")}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "حذف" : fr ? "Supprimer" : "Delete"}</span></button>}
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      {certsOf && <CertificatesDrawer course={certsOf} onClose={() => setCertsOf(null)} />}
      {editing && (editing === "new" || current) && <CourseEditor key={editing} initial={current} onClose={() => setEditing(null)}
        onSaved={(id, text) => { say(text); res.reload(); setEditing(id); }} />}
    </>
  );
}

const EMPTY: Partial<Course> = { title_fr: "", title_en: "", level: "introductory", format: "self_paced", languages: ["fr"], themes: [], enrolment_open: false, description_fr: "", description_en: "", course_modules: [] };

function CourseEditor({ initial, onClose, onSaved }: { initial?: Course; onClose: () => void; onSaved: (id: string, text: string) => void }) {
  const { t, lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const [c, setC] = useState<Partial<Course>>(initial ?? EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Course>) => setC({ ...c, ...patch });
  const toggle = (key: "themes" | "languages", v: string) => set({ [key]: (c[key] ?? []).includes(v) ? (c[key] ?? []).filter((x) => x !== v) : [...(c[key] ?? []), v] });
  const chip = (on: boolean) => `rounded-full border px-2.5 py-1 text-caption ${on ? "border-canopy bg-canopy text-ivory" : "border-line-strong/60 bg-surface-elevated"}`;

  async function save() {
    if (!c.title_fr?.trim() && !c.title_en?.trim()) return setErr(ar ? "أدخل عنوانًا واحدًا على الأقل." : fr ? "Indiquez au moins un titre." : "Enter at least one title.");
    if (c.external_url && !/^https:\/\//.test(c.external_url)) return setErr(ar ? "يجب أن يبدأ الرابط بـ https://" : fr ? "Le lien doit commencer par https://" : "The link must start with https://");
    if (c.duration_hours != null && !(c.duration_hours > 0)) return setErr(ar ? "يجب أن تكون المدة موجبة." : fr ? "La durée doit être positive." : "Duration must be positive.");
    setBusy(true); setErr(null);
    try {
      const { course_modules: _m, enrolment_open: _e, ...row } = c;
      const id = await learningApi.saveCourse({ ...row, slug: slugify(c.slug?.trim() || c.title_fr || c.title_en || ""), title_fr: c.title_fr?.trim() ?? "", title_en: c.title_en?.trim() ?? "", title_ar: c.title_ar?.trim() || null,
        summary_fr: c.summary_fr?.trim() || null, summary_en: c.summary_en?.trim() || null, summary_ar: c.summary_ar?.trim() || null, prerequisites_fr: c.prerequisites_fr?.trim() || null, prerequisites_en: c.prerequisites_en?.trim() || null, prerequisites_ar: c.prerequisites_ar?.trim() || null, external_url: c.external_url?.trim() || null });
      onSaved(id, ar ? "حُفظت الدورة." : fr ? "Formation enregistrée." : "Course saved.");
    } catch (e) { setErr(errMsg(e, lang)); } finally { setBusy(false); }
  }

  const pair = (label: string, kFr: keyof Course, kEn: keyof Course, rows = 1, max?: number) => {
    const kAr = String(kFr).replace(/_fr$/, "_ar") as keyof Course;
    return (
    <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-1 text-small font-medium">{label}</legend>
      {([["FR", kFr, "fr"], ["EN", kEn, "en"], ["AR", kAr, "ar"]] as const).map(([tag, k, l]) => (
        <label key={tag} className={"block text-caption font-medium text-ink-secondary" + (l === "ar" ? " sm:col-span-2" : "")}>{label} ({tag}{l === "ar" && <>, {ar ? "اختياري" : fr ? "facultatif" : "optional"}</>})
          {rows === 1
            ? <input lang={l} dir={l === "ar" ? "rtl" : undefined} maxLength={max} className={inputCls} value={(c[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
            : <textarea lang={l} dir={l === "ar" ? "rtl" : undefined} rows={rows} maxLength={max} className={inputCls} value={(c[k] as string) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />}
        </label>))}
    </fieldset>
    );
  };

  return (
    <Drawer title={initial ? (ar ? "تعديل الدورة" : fr ? "Modifier la formation" : "Edit course") : (ar ? "دورة جديدة" : fr ? "Nouvelle formation" : "New course")} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>{ar ? "إغلاق" : fr ? "Fermer" : "Close"}</Button><Button onClick={save} disabled={busy} aria-busy={busy}>{busy ? (ar ? "جارٍ الحفظ…" : fr ? "Enregistrement…" : "Saving…") : (ar ? "حفظ الدورة" : fr ? "Enregistrer la formation" : "Save course")}</Button></>}>
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      {pair(ar ? "العنوان" : fr ? "Titre" : "Title", "title_fr", "title_en", 1, 200)}
      <label className="block text-small font-medium">{ar ? "معرّف الرابط" : fr ? "Identifiant d'URL" : "URL slug"}<input className={inputCls + " font-mono"} value={c.slug ?? ""} placeholder={slugify(c.title_fr || c.title_en || "") || (ar ? "يُولَّد من العنوان" : fr ? "généré depuis le titre" : "generated from title")} onChange={(e) => set({ slug: e.target.value })} /></label>
      {pair(ar ? "الملخص" : fr ? "Résumé" : "Summary", "summary_fr", "summary_en", 2, 400)}
      {pair(ar ? "الوصف" : fr ? "Description" : "Description", "description_fr", "description_en", 6)}
      {pair(ar ? "المتطلبات المسبقة" : fr ? "Prérequis" : "Prerequisites", "prerequisites_fr", "prerequisites_en", 2, 2000)}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-small font-medium">{ar ? "المستوى" : fr ? "Niveau" : "Level"}<select className={inputCls} value={c.level} onChange={(e) => set({ level: e.target.value as CourseLevel })}>{Object.keys(COURSE_LEVEL).map((k) => <option key={k} value={k}>{labelOf(COURSE_LEVEL, k, lang)}</option>)}</select></label>
        <label className="block text-small font-medium">{ar ? "الصيغة" : fr ? "Format" : "Format"}<select className={inputCls} value={c.format} onChange={(e) => set({ format: e.target.value as CourseFormat })}>{Object.keys(COURSE_FORMAT).map((k) => <option key={k} value={k}>{labelOf(COURSE_FORMAT, k, lang)}</option>)}</select></label>
        <label className="block text-small font-medium">{ar ? "المدة (بالساعات)" : fr ? "Durée (heures)" : "Duration (hours)"}<input type="number" min={0.5} step={0.5} className={inputCls} value={c.duration_hours ?? ""} onChange={(e) => set({ duration_hours: e.target.value === "" ? null : Number(e.target.value) })} /></label>
      </div>
      <label className="block text-small font-medium">{ar ? "الرابط الرسمي (https، اختياري)" : fr ? "Lien officiel (https, facultatif)" : "Official link (https, optional)"}<input type="url" className={inputCls} placeholder="https://" value={c.external_url ?? ""} onChange={(e) => set({ external_url: e.target.value })} /></label>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "لغة التدريس (اللغات)" : fr ? "Langue(s) d'enseignement" : "Teaching language(s)"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(LANG_NAME).map((k) => <button key={k} type="button" aria-pressed={(c.languages ?? []).includes(k)} className={chip((c.languages ?? []).includes(k))} onClick={() => toggle("languages", k)}>{labelOf(LANG_NAME, k, lang)}</button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-small font-medium">{ar ? "المواضيع" : fr ? "Thèmes" : "Themes"}</legend>
        <div className="flex flex-wrap gap-1.5">{Object.keys(THEMES).map((k) => <button key={k} type="button" aria-pressed={(c.themes ?? []).includes(k)} className={chip((c.themes ?? []).includes(k))} onClick={() => toggle("themes", k)}>{t(THEMES[k])}</button>)}</div></fieldset>

      <section className="border-t hairline pt-5" aria-labelledby="modules-h">
        <h3 id="modules-h" className="mb-3 text-h3">{ar ? "الوحدات" : fr ? "Modules" : "Modules"}</h3>
        {initial ? <Modules course={initial} onChanged={(text) => onSaved(initial.id, text)} />
          : <p className="text-small text-ink-secondary">{ar ? "احفظ الدورة أولًا لإضافة وحدات." : fr ? "Enregistrez d'abord la formation pour ajouter des modules." : "Save the course first to add modules."}</p>}
      </section>
    </Drawer>
  );
}

function Modules({ course, onChanged }: { course: Course; onChanged: (text: string) => void }) {
  const { lang } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const mods = course.course_modules;
  const [edit, setEdit] = useState<Partial<CourseModule> | null>(null);
  const [quizFor, setQuizFor] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>, text: string) => { setErr(null); try { await fn(); setEdit(null); onChanged(text); } catch (e) { setErr(errMsg(e, lang)); } };
  // Swap two modules' positions (re-numbering from the list order if they were equal).
  const swap = (i: number, j: number) => run(async () => {
    let pi = mods[i].position, pj = mods[j].position;
    if (pi === pj) { pi = i + 1; pj = j + 1; }
    await learningApi.saveModule({ id: mods[i].id, position: pj });
    await learningApi.saveModule({ id: mods[j].id, position: pi });
  }, ar ? "حُدِّث ترتيب الوحدات." : fr ? "Ordre des modules mis à jour." : "Module order updated.");
  const nextPos = (mods[mods.length - 1]?.position ?? 0) + 1;

  return (
    <div className="space-y-3">
      {err && <div role="alert" className="rounded-md border border-status-error/40 bg-status-error/[0.06] p-3 text-small text-status-error">{err}</div>}
      {mods.length === 0 && <p className="text-small text-ink-secondary">{ar ? "لا توجد وحدات. تحتاج الدورة إلى وحدة واحدة على الأقل لتُنشر." : fr ? "Aucun module. Une formation doit en avoir au moins un pour être publiée." : "No modules. A course needs at least one to be published."}</p>}
      <ol className="space-y-2">
        {mods.map((m, i) => {
          const tt = pick(m, lang);
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-2 rounded-md border hairline bg-surface-elevated p-2 text-small">
              <span className="w-6 text-center font-mono text-caption text-ink-secondary">{i + 1}</span>
              <span className="min-w-0 flex-1 basis-40 break-words" lang={tt.lang}>{tt.text}{(!m.title_fr || !m.title_en) && <span className="ms-2 text-caption text-status-warning">{ar ? "(لغة واحدة فقط)" : fr ? "(une seule langue)" : "(one language only)"}</span>}</span>
              <button type="button" className={btn("ghost", "sm")} disabled={i === 0} onClick={() => swap(i, i - 1)}><ArrowUp aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "نقل إلى الأعلى" : fr ? "Monter" : "Move up"}</span></button>
              <button type="button" className={btn("ghost", "sm")} disabled={i === mods.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown aria-hidden className="size-3.5" /><span className="sr-only">{ar ? "نقل إلى الأسفل" : fr ? "Descendre" : "Move down"}</span></button>
              <button type="button" className={btn("ghost", "sm")} aria-expanded={quizFor === m.id} onClick={() => { setEdit(null); setQuizFor(quizFor === m.id ? null : m.id); }}>
                <ListChecks aria-hidden className="size-3.5" />{quizOf(m)?.quiz_questions.length ? `Quiz (${quizOf(m)!.quiz_questions.length})` : (ar ? "إضافة اختبار" : fr ? "Ajouter un quiz" : "Add a quiz")}<span className="sr-only">{ar ? ` للوحدة ${i + 1}` : fr ? ` du module ${i + 1}` : ` for module ${i + 1}`}</span>
              </button>
              <button type="button" className={btn("ghost", "sm")} onClick={() => { setQuizFor(null); setEdit(m); }}><Pencil aria-hidden className="size-3.5" /><span className="sr-only">{ar ? `تعديل الوحدة ${i + 1}` : fr ? `Modifier le module ${i + 1}` : `Edit module ${i + 1}`}</span></button>
              <button type="button" className={btn("ghost", "sm")} onClick={() => confirm(ar ? "حذف هذه الوحدة؟" : fr ? "Supprimer ce module ?" : "Delete this module?") && run(() => learningApi.deleteModule(m.id), ar ? "حُذفت الوحدة." : fr ? "Module supprimé." : "Module deleted.")}><Trash2 aria-hidden className="size-3.5" /><span className="sr-only">{ar ? `حذف الوحدة ${i + 1}` : fr ? `Supprimer le module ${i + 1}` : `Delete module ${i + 1}`}</span></button>
            </li>
          );
        })}
      </ol>
      {quizFor && <QuizEditor key={quizFor} moduleId={quizFor} onCancel={() => setQuizFor(null)} onSaved={(text) => { setQuizFor(null); onChanged(text); }} />}
      {course.status === "published" && <p className="text-caption text-status-warning">{ar ? "دورة منشورة: أي تعديل على وحدة من قِبل محرّر يعيدها إلى المصادقة." : fr ? "Formation publiée : toute modification de module par un·e éditeur·rice la renvoie en validation." : "Published course: any module change by an editor sends it back to validation."}</p>}
      {edit ? (
        <div className="space-y-3 rounded-md border border-canopy/40 bg-ivory p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-caption font-medium">{ar ? "عنوان الوحدة (FR)" : fr ? "Titre du module (FR)" : "Module title (FR)"}<input lang="fr" className={inputCls} value={edit.title_fr ?? ""} onChange={(e) => setEdit({ ...edit, title_fr: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "عنوان الوحدة (EN)" : fr ? "Titre du module (EN)" : "Module title (EN)"}<input lang="en" className={inputCls} value={edit.title_en ?? ""} onChange={(e) => setEdit({ ...edit, title_en: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "عنوان الوحدة (AR، اختياري)" : fr ? "Titre du module (AR, facultatif)" : "Module title (AR, optional)"}<input lang="ar" dir="rtl" className={inputCls} value={edit.title_ar ?? ""} onChange={(e) => setEdit({ ...edit, title_ar: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "المحتوى (FR)" : fr ? "Contenu (FR)" : "Content (FR)"}<textarea lang="fr" rows={5} className={inputCls + " font-mono"} value={edit.body_fr ?? ""} onChange={(e) => setEdit({ ...edit, body_fr: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "المحتوى (EN)" : fr ? "Contenu (EN)" : "Content (EN)"}<textarea lang="en" rows={5} className={inputCls + " font-mono"} value={edit.body_en ?? ""} onChange={(e) => setEdit({ ...edit, body_en: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "المحتوى (AR، اختياري)" : fr ? "Contenu (AR, facultatif)" : "Content (AR, optional)"}<textarea lang="ar" dir="rtl" rows={5} className={inputCls + " font-mono"} value={edit.body_ar ?? ""} onChange={(e) => setEdit({ ...edit, body_ar: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "المورد (https، اختياري)" : fr ? "Ressource (https, facultatif)" : "Resource (https, optional)"}<input type="url" className={inputCls} placeholder="https://" value={edit.resource_url ?? ""} onChange={(e) => setEdit({ ...edit, resource_url: e.target.value })} /></label>
            <label className="block text-caption font-medium">{ar ? "المدة (بالدقائق)" : fr ? "Durée (minutes)" : "Duration (minutes)"}<input type="number" min={1} className={inputCls} value={edit.duration_minutes ?? ""} onChange={(e) => setEdit({ ...edit, duration_minutes: e.target.value === "" ? null : Number(e.target.value) })} /></label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setEdit(null)}>{ar ? "إلغاء" : fr ? "Annuler" : "Cancel"}</Button>
            <Button size="sm" onClick={() => {
              if (!edit.title_fr?.trim() && !edit.title_en?.trim()) return setErr(ar ? "تحتاج الوحدة إلى عنوان." : fr ? "Le module doit avoir un titre." : "The module needs a title.");
              if (edit.resource_url && !/^https:\/\//.test(edit.resource_url)) return setErr(ar ? "يجب أن يبدأ المورد بـ https://" : fr ? "La ressource doit commencer par https://" : "The resource must start with https://");
              run(() => learningApi.saveModule({ ...edit, title_fr: edit.title_fr?.trim() ?? "", title_en: edit.title_en?.trim() ?? "", title_ar: edit.title_ar?.trim() || null, resource_url: edit.resource_url?.trim() || null }), ar ? "حُفظت الوحدة." : fr ? "Module enregistré." : "Module saved.");
            }}>{ar ? "حفظ الوحدة" : fr ? "Enregistrer le module" : "Save module"}</Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setEdit({ course_id: course.id, position: nextPos, title_fr: "", title_en: "", body_fr: "", body_en: "" })}><Plus aria-hidden className="size-3.5" />{ar ? "إضافة وحدة" : fr ? "Ajouter un module" : "Add a module"}</Button>
      )}
    </div>
  );
}

/** Certificates issued for a course, with revocation (administrators only, reason required). */
function CertificatesDrawer({ course, onClose }: { course: Course; onClose: () => void }) {
  const { lang, to } = useLocale();
  const fr = lang === "fr";
  const ar = lang === "ar";
  const res = useAsync(() => learningApi.courseCertificates(course.id), [course.id]);
  const [msg, setMsg] = useState<string | null>(null);
  const revoke = async (c: Certificate) => {
    const reason = prompt(ar ? `سبب إلغاء الشهادة ${c.code} (إلزامي):` : fr ? `Motif de la révocation du certificat ${c.code} (obligatoire) :` : `Reason for revoking certificate ${c.code} (required):`);
    if (!reason?.trim()) return;
    try { await learningApi.revokeCertificate(c.id, reason.trim()); setMsg(ar ? `أُلغيت الشهادة ${c.code}.` : fr ? `Certificat ${c.code} révoqué.` : `Certificate ${c.code} revoked.`); res.reload(); }
    catch (e) { setMsg(errMsg(e, lang)); }
  };
  const rows = res.data ?? [];
  return (
    <Drawer title={(ar ? "الشهادات الصادرة: " : fr ? "Certificats délivrés : " : "Issued certificates: ") + pick(course, lang).text} onClose={onClose}
      footer={<Button variant="secondary" onClick={onClose}>{ar ? "إغلاق" : fr ? "Fermer" : "Close"}</Button>}>
      <div role="status" aria-live="polite" className="min-h-[1.25rem] text-small font-medium text-forest">{msg}</div>
      {res.status === "loading" && <ListSkeleton />}
      {res.status === "error" && <LoadError error={res.error} onRetry={res.reload} />}
      {res.status === "ready" && rows.length === 0 && <p className="text-small text-ink-secondary">{ar ? "لم تصدر أي شهادة لهذه الدورة." : fr ? "Aucun certificat délivré pour cette formation." : "No certificate issued for this course."}</p>}
      {rows.length > 0 && (
        <ul className="divide-y divide-line-subtle rounded-lg border hairline">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-small">
              <span><span className="font-medium">{c.holder_name}</span>
                <span className="block text-caption text-ink-secondary"><Link className="link font-mono" to={`${to("certificates")}/${c.code}`}>{c.code}</Link> · {new Date(c.issued_at).toLocaleDateString(intlLocale(lang))}
                  {c.revoked_at && <> · <span className="font-semibold text-status-error">{ar ? "ملغاة" : fr ? "révoqué" : "revoked"}</span>{c.revoked_reason ? ` (${c.revoked_reason})` : ""}</>}</span></span>
              {!c.revoked_at && <Button variant="ghost" size="sm" onClick={() => revoke(c)}>{ar ? "إلغاء" : fr ? "Révoquer" : "Revoke"}<span className="sr-only">{` ${c.code}`}</span></Button>}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
