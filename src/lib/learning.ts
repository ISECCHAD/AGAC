import { field } from "@/i18n/field";
import type { Locale } from "@/i18n/locale";
import { getSupabase } from "@/lib/supabase";
import type { CourseFormat, CourseLevel } from "@/content/library";
import type { EditorialStatus } from "@/lib/content";

export type QuizOption = { id: string; position: number; label_fr: string; label_en: string; label_ar?: string | null };
export type QuizQuestion = { id: string; position: number; prompt_fr: string; prompt_en: string; prompt_ar?: string | null; multiple: boolean; quiz_options: QuizOption[] };
/** Public part of a quiz. The answer key never leaves the server for learners. */
export type Quiz = { id: string; module_id?: string; pass_mark: number; max_attempts: number; quiz_questions: QuizQuestion[] };
export type CourseModule = {
  id: string; course_id: string; position: number; title_fr: string; title_en: string; title_ar?: string | null; body_fr: string; body_en: string; body_ar?: string | null;
  resource_url: string | null; duration_minutes: number | null;
  quizzes?: Quiz | Quiz[] | null;
};
export type QuizResult = { score_pct: number; passed: boolean; pass_mark: number; attempts_left: number; questions: Record<string, boolean> };
export type Attempt = { quiz_id: string; score_pct: number; passed: boolean; submitted_at: string };
export type Certificate = {
  id: string; code: string; course_id: string; holder_name: string; course_title_fr: string; course_title_en: string; course_title_ar?: string | null;
  duration_hours: number | null; issued_at: string; revoked_at: string | null; revoked_reason: string | null;
};
export type CertificateCheck = {
  code: string; holder_name: string; course_title_fr: string; course_title_en: string; course_title_ar?: string | null; duration_hours: number | null;
  issued_at: string; revoked: boolean; revoked_at: string | null;
};
export type QuizDraft = { pass_mark: number; max_attempts: number; questions: { prompt_fr: string; prompt_en: string; prompt_ar?: string | null; multiple: boolean; options: { label_fr: string; label_en: string; label_ar?: string | null; is_correct: boolean }[] }[] };
/** Admin view: the quiz with its answer key. */
export type QuizKeyed = Omit<Quiz, "quiz_questions"> & { quiz_questions: (Omit<QuizQuestion, "quiz_options"> & { quiz_options: (QuizOption & { is_correct: boolean })[] })[] };

/** PostgREST returns a one-to-one embed as an object; older versions as an array. */
export function quizOf(m: CourseModule): Quiz | null {
  const q = Array.isArray(m.quizzes) ? m.quizzes[0] : m.quizzes;
  if (!q) return null;
  const questions = [...(q.quiz_questions ?? [])].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
    .map((qq) => ({ ...qq, quiz_options: [...(qq.quiz_options ?? [])].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)) }));
  return { ...q, quiz_questions: questions };
}
export type Course = {
  id: string; slug: string; title_fr: string; title_en: string; title_ar?: string | null; summary_fr: string | null; summary_en: string | null; summary_ar?: string | null;
  description_fr: string; description_en: string; description_ar?: string | null; prerequisites_fr: string | null; prerequisites_en: string | null; prerequisites_ar?: string | null;
  level: CourseLevel; format: CourseFormat; duration_hours: number | null; languages: string[]; themes: string[];
  enrolment_open: boolean; certificate_enabled: boolean; external_url: string | null; status: EditorialStatus; published_at: string | null; updated_at: string;
  course_modules: CourseModule[];
};
export type Enrolment = { id: string; course_id: string; enrolled_at: string; courses: Pick<Course, "slug" | "title_fr" | "title_en" | "course_modules"> | null };

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const QUIZ_COLS = "quizzes(id, pass_mark, max_attempts, quiz_questions(id, position, prompt_fr, prompt_en, prompt_ar, multiple, quiz_options(id, position, label_fr, label_en, label_ar)))";
const MOD_COLS = `id, course_id, position, title_fr, title_en, title_ar, body_fr, body_en, body_ar, resource_url, duration_minutes, ${QUIZ_COLS}`;
const COURSE_COLS = `id, slug, title_fr, title_en, title_ar, summary_fr, summary_en, summary_ar, description_fr, description_en, description_ar, prerequisites_fr, prerequisites_en, prerequisites_ar, level, format, duration_hours, languages, themes, enrolment_open, certificate_enabled, external_url, status, published_at, updated_at, course_modules(${MOD_COLS})`;
const sortModules = (c: Course) => ({ ...c, course_modules: [...(c.course_modules ?? [])].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)) });

/** Title in the reader's language, falling back (flagged by `lang`). */
export function pick(c: { title_fr: string; title_en: string; title_ar?: string | null }, lang: Locale) {
  return field(c, "title", lang);
}

export const learningApi = {
  async publicCourses() {
    const sb = await getSupabase();
    return (must(await sb.from("courses").select(COURSE_COLS).eq("status", "published").order("published_at", { ascending: false })) as Course[]).map(sortModules);
  },
  async courseBySlug(slug: string) {
    const sb = await getSupabase();
    const r = (must(await sb.from("courses").select(COURSE_COLS).eq("slug", slug).eq("status", "published")) as Course[])[0];
    return r ? sortModules(r) : null;
  },
  async staffCourses() {
    const sb = await getSupabase();
    return (must(await sb.from("courses").select(COURSE_COLS).order("updated_at", { ascending: false })) as Course[]).map(sortModules);
  },
  async saveCourse(c: Partial<Course>): Promise<string> {
    const sb = await getSupabase();
    const { id, status: _s, published_at: _p, updated_at: _u, course_modules: _m, certificate_enabled: _c, ...row } = c;
    if (id) { must(await sb.from("courses").update(row).eq("id", id)); return id; }
    const created = must(await sb.from("courses").insert({ ...row, status: "draft" }).select("id").single()) as { id: string };
    return created.id;
  },
  async setCourseStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("courses").update({ status }).eq("id", id)); },
  async setEnrolmentOpen(id: string, open: boolean) { const sb = await getSupabase(); must(await sb.from("courses").update({ enrolment_open: open }).eq("id", id)); },
  async deleteCourse(id: string) { const sb = await getSupabase(); must(await sb.from("courses").delete().eq("id", id)); },
  async setCertificateEnabled(id: string, on: boolean) { const sb = await getSupabase(); must(await sb.from("courses").update({ certificate_enabled: on }).eq("id", id)); },
  async saveModule(m: Partial<CourseModule>) {
    const sb = await getSupabase();
    const { id, quizzes: _q, ...row } = m;
    if (id) must(await sb.from("course_modules").update(row).eq("id", id));
    else must(await sb.from("course_modules").insert(row));
  },
  async deleteModule(id: string) { const sb = await getSupabase(); must(await sb.from("course_modules").delete().eq("id", id)); },

  // ---- the signed-in learner's own data. RLS limits learners to their rows; the explicit
  // user filter matters for admins, who may read everyone's.
  async myEnrolments(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("enrolments").select("id, course_id, enrolled_at, courses(slug, title_fr, title_en, title_ar, course_modules(id))").eq("user_id", userId).order("enrolled_at", { ascending: false })) as unknown as Enrolment[];
  },
  async myProgress(userId: string) {
    const sb = await getSupabase();
    return (must(await sb.from("module_progress").select("module_id").eq("user_id", userId)) as { module_id: string }[]).map((r) => r.module_id);
  },
  async enrol(courseId: string) { const sb = await getSupabase(); must(await sb.from("enrolments").insert({ course_id: courseId })); },
  async unenrol(courseId: string, userId: string) { const sb = await getSupabase(); must(await sb.from("enrolments").delete().eq("course_id", courseId).eq("user_id", userId)); },
  async setModuleDone(moduleId: string, done: boolean, userId: string) {
    const sb = await getSupabase();
    if (done) must(await sb.from("module_progress").insert({ module_id: moduleId }));
    else must(await sb.from("module_progress").delete().eq("module_id", moduleId).eq("user_id", userId));
  },

  // ---- quizzes: graded on the server; learners never see the answer key
  async submitQuiz(quizId: string, answers: Record<string, string[]>) {
    const sb = await getSupabase();
    return must(await sb.rpc("submit_quiz_attempt", { p_quiz_id: quizId, p_answers: answers })) as QuizResult;
  },
  async myAttempts(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("quiz_attempts").select("quiz_id, score_pct, passed, submitted_at").eq("user_id", userId).order("submitted_at", { ascending: false })) as Attempt[];
  },

  // ---- certificates: issued by the server on verified completion only
  async requestCertificate(courseId: string, holderName: string) {
    const sb = await getSupabase();
    return must(await sb.rpc("request_certificate", { p_course_id: courseId, p_holder_name: holderName })) as string;
  },
  async myCertificates(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("certificates").select("id, code, course_id, holder_name, course_title_fr, course_title_en, course_title_ar, duration_hours, issued_at, revoked_at, revoked_reason").eq("user_id", userId).order("issued_at", { ascending: false })) as Certificate[];
  },
  async verifyCertificate(code: string) {
    const sb = await getSupabase();
    return ((must(await sb.rpc("verify_certificate", { p_code: code })) as CertificateCheck[]) ?? [])[0] ?? null;
  },

  // ---- staff: quiz editing (answer key included) and certificate administration
  async staffQuiz(moduleId: string): Promise<QuizKeyed | null> {
    const sb = await getSupabase();
    type RawOption = QuizOption & { quiz_option_keys: { is_correct: boolean } | { is_correct: boolean }[] | null };
    type RawQuiz = Omit<Quiz, "quiz_questions"> & { quiz_questions: (Omit<QuizQuestion, "quiz_options"> & { quiz_options: RawOption[] })[] };
    const rows = must(await sb.from("quizzes").select("id, module_id, pass_mark, max_attempts, quiz_questions(id, position, prompt_fr, prompt_en, prompt_ar, multiple, quiz_options(id, position, label_fr, label_en, label_ar, quiz_option_keys(is_correct)))").eq("module_id", moduleId)) as unknown as RawQuiz[];
    const q = rows[0];
    if (!q) return null;
    const keyed = { ...q, quiz_questions: q.quiz_questions.map((qq) => ({ ...qq, quiz_options: qq.quiz_options.map(({ quiz_option_keys: k, ...o }) => ({ ...o, is_correct: !!(Array.isArray(k) ? k[0]?.is_correct : k?.is_correct) })) })) };
    return quizOf({ quizzes: keyed } as unknown as CourseModule) as unknown as QuizKeyed;
  },
  /** Replaces a module's quiz (questions, options and key) in one server-side transaction. */
  async saveQuiz(moduleId: string, quiz: QuizDraft) {
    const sb = await getSupabase();
    must(await sb.rpc("save_quiz", { p_module_id: moduleId, p_payload: quiz }));
  },
  async deleteQuiz(moduleId: string) { const sb = await getSupabase(); must(await sb.from("quizzes").delete().eq("module_id", moduleId)); },
  async courseCertificates(courseId: string) {
    const sb = await getSupabase();
    return must(await sb.from("certificates").select("id, code, course_id, holder_name, course_title_fr, course_title_en, course_title_ar, duration_hours, issued_at, revoked_at, revoked_reason").eq("course_id", courseId).order("issued_at", { ascending: false })) as Certificate[];
  },
  async revokeCertificate(id: string, reason: string) { const sb = await getSupabase(); must(await sb.rpc("revoke_certificate", { p_certificate_id: id, p_reason: reason })); },
};
