import { getSupabase } from "@/lib/supabase";
import type { CourseFormat, CourseLevel } from "@/content/library";
import type { EditorialStatus } from "@/lib/content";

export type CourseModule = {
  id: string; course_id: string; position: number; title_fr: string; title_en: string; body_fr: string; body_en: string;
  resource_url: string | null; duration_minutes: number | null;
};
export type Course = {
  id: string; slug: string; title_fr: string; title_en: string; summary_fr: string | null; summary_en: string | null;
  description_fr: string; description_en: string; prerequisites_fr: string | null; prerequisites_en: string | null;
  level: CourseLevel; format: CourseFormat; duration_hours: number | null; languages: string[]; themes: string[];
  enrolment_open: boolean; external_url: string | null; status: EditorialStatus; published_at: string | null; updated_at: string;
  course_modules: CourseModule[];
};
export type Enrolment = { id: string; course_id: string; enrolled_at: string; courses: Pick<Course, "slug" | "title_fr" | "title_en" | "course_modules"> | null };

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const MOD_COLS = "id, course_id, position, title_fr, title_en, body_fr, body_en, resource_url, duration_minutes";
const COURSE_COLS = `id, slug, title_fr, title_en, summary_fr, summary_en, description_fr, description_en, prerequisites_fr, prerequisites_en, level, format, duration_hours, languages, themes, enrolment_open, external_url, status, published_at, updated_at, course_modules(${MOD_COLS})`;
const sortModules = (c: Course) => ({ ...c, course_modules: [...(c.course_modules ?? [])].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id)) });

/** Title/summary in the reader's language, falling back to the other one (flagged by `lang`). */
export function pick(c: { title_fr: string; title_en: string }, lang: "fr" | "en") {
  const own = lang === "fr" ? c.title_fr : c.title_en;
  return own ? { text: own, lang } : { text: lang === "fr" ? c.title_en : c.title_fr, lang: lang === "fr" ? "en" as const : "fr" as const };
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
    const { id, status: _s, published_at: _p, updated_at: _u, course_modules: _m, ...row } = c;
    if (id) { must(await sb.from("courses").update(row).eq("id", id)); return id; }
    const created = must(await sb.from("courses").insert({ ...row, status: "draft" }).select("id").single()) as { id: string };
    return created.id;
  },
  async setCourseStatus(id: string, status: EditorialStatus) { const sb = await getSupabase(); must(await sb.from("courses").update({ status }).eq("id", id)); },
  async setEnrolmentOpen(id: string, open: boolean) { const sb = await getSupabase(); must(await sb.from("courses").update({ enrolment_open: open }).eq("id", id)); },
  async deleteCourse(id: string) { const sb = await getSupabase(); must(await sb.from("courses").delete().eq("id", id)); },
  async saveModule(m: Partial<CourseModule>) {
    const sb = await getSupabase();
    const { id, ...row } = m;
    if (id) must(await sb.from("course_modules").update(row).eq("id", id));
    else must(await sb.from("course_modules").insert(row));
  },
  async deleteModule(id: string) { const sb = await getSupabase(); must(await sb.from("course_modules").delete().eq("id", id)); },

  // ---- the signed-in learner's own data. RLS limits learners to their rows; the explicit
  // user filter matters for admins, who may read everyone's.
  async myEnrolments(userId: string) {
    const sb = await getSupabase();
    return must(await sb.from("enrolments").select("id, course_id, enrolled_at, courses(slug, title_fr, title_en, course_modules(id))").eq("user_id", userId).order("enrolled_at", { ascending: false })) as unknown as Enrolment[];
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
};
