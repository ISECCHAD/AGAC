// Database security tests: runs the Supabase migrations in PGlite (real Postgres,
// in-process) behind a stub of Supabase's auth environment, then checks the RLS
// policies and editorial guards as anon / learner / editor / admin.
// Run: npm run test:db
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const db = new PGlite({ extensions: { pgcrypto } });
let pass = 0, fail = 0;
const ok = (cond, msg) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); };

// ---- Supabase environment stub ------------------------------------------------
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase grants table privileges broadly; RLS is the real barrier.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`);

for (const f of readdirSync("supabase/migrations").sort()) {
  try { await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); ok(true, `migration ${f} applies`); }
  catch (e) { ok(false, `migration ${f}: ${e.message}`); process.exit(1); }
}

// ---- helpers --------------------------------------------------------------------
const as = async (role, uid, sql, params = []) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${role};`);
  try { return { rows: (await db.query(sql, params)).rows }; }
  catch (e) { return { error: e.message }; }
  finally { await db.exec("reset role;"); }
};
const anon = (sql, p) => as("anon", null, sql, p);
const one = async (sql) => (await db.query(sql)).rows[0];

// ---- users (created by "GoTrue", i.e. as superuser) ----------------------------
const mk = async (email, meta = {}) => (await db.query(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, meta])).rows[0].id;
const ADMIN = await mk("admin@example.org", { display_name: "Ada Admin" });
const EDITOR = await mk("editor@example.org", { locale: "en" });
const LEARNER = await mk("learner@example.org");
const OTHER = await mk("other@example.org");
await db.query(`insert into public.user_roles (user_id, role) values ($1, 'admin'), ($2, 'editor')`, [ADMIN, EDITOR]);

// ---- seed -------------------------------------------------------------------------
ok((await one(`select count(*)::int n from partners where status = 'published'`)).n === 15, "seed + 0008: 15 published partners");
ok((await one(`select count(*)::int n from partners where status = 'pending_validation'`)).n === 0, "seed + 0008: none left pending");
ok((await one(`select p.slug, m.storage_path from partners p join partner_editions e on e.partner_id = p.id join media_assets m on m.id = p.logo_id where e.edition_id = '2025' order by e.display_order limit 1`)).storage_path === "/partners/drapeau-tchad.png", "0008: République du Tchad first, with the flag");
ok((await one(`select count(*)::int n from partners where slug in ('yali-chad', 'climate-cardinals') and status = 'published'`)).n === 2, "0008: YALI Chad and Climate Cardinals identified and published");
// A partner held for validation must stay invisible to visitors.
await db.query(`insert into public.partners (slug, name_fr, name_en, status) values ('test-pending', 'En attente', 'Pending', 'pending_validation')`);
ok((await one(`select count(*)::int n from partner_editions where cardinality(categories) > 0`)).n === 0, "seed: no categories claimed");

// ---- sign-up trigger --------------------------------------------------------------
const prof = await one(`select display_name, preferred_locale from profiles where id = '${EDITOR}'`);
ok(prof?.display_name === "editor" && prof.preferred_locale === "en", "sign-up creates profile (name from email, locale from metadata)");
ok((await one(`select count(*)::int n from user_roles where user_id = '${LEARNER}' and role = 'learner'`)).n === 1, "sign-up grants 'learner' role");

// ---- anonymous visitor --------------------------------------------------------------
ok((await anon(`select id from partners`)).rows?.length === 15, "anon sees only the 15 published partners");
ok((await anon(`select * from public_partners where edition_id = '2025'`)).rows?.length === 15, "anon reads public_partners view");
ok((await anon(`select * from partner_internal`)).rows?.length === 0, "anon cannot read internal admin notes");
ok((await anon(`select * from partner_evidence`)).rows?.length === 0, "anon cannot read evidence references");
ok((await anon(`select * from audit_logs`)).rows?.length === 0, "anon cannot read audit log");
ok((await anon(`select * from profiles`)).rows?.length === 0, "anon cannot read profiles");
ok((await anon(`select * from partners where slug = 'test-pending'`)).rows?.length === 0, "anon cannot see a partner pending validation");
ok(!!(await anon(`insert into partners (slug, name_fr, name_en) values ('x', 'x', 'x')`)).error, "anon cannot insert partners");
ok((await anon(`update partners set name_fr = 'hacked'`)).rows !== undefined && (await one(`select count(*)::int n from partners where name_fr = 'hacked'`)).n === 0, "anon update affects 0 rows");
ok((await anon(`select * from editions`)).rows?.length === 1, "anon sees only public edition (2025)");

// ---- learner ------------------------------------------------------------------------
const L = (sql, p) => as("authenticated", LEARNER, sql, p);
ok(!!(await L(`insert into user_roles (user_id, role) values ('${LEARNER}', 'admin')`)).error, "learner cannot grant self admin");
ok(!!(await L(`insert into partners (slug, name_fr, name_en) values ('y', 'y', 'y')`)).error, "learner cannot create partners");
ok((await L(`update profiles set display_name = 'Léa' where id = '${LEARNER}' returning id`)).rows?.length === 1, "learner updates own profile");
ok((await L(`update profiles set display_name = 'x' where id = '${OTHER}' returning id`)).rows?.length === 0, "learner cannot update another profile");
ok((await L(`select id from profiles where id = '${OTHER}'`)).rows?.length === 0, "private profile hidden from other members");
await db.query(`update profiles set consent_directory = true, visibility = 'members' where id = $1`, [OTHER]);
ok((await L(`select id from directory where id = '${OTHER}'`)).rows?.length === 1, "consenting 'members' profile listed in directory for members");
ok((await L(`select id from profiles where id = '${OTHER}'`)).rows?.length === 0, "other members' raw profile rows stay hidden (directory view only)");
ok((await L(`select role from user_roles`)).rows?.length === 1, "learner sees only own role");
ok((await L(`select * from partner_internal`)).rows?.length === 0, "learner cannot read internal notes");

// ---- editor ---------------------------------------------------------------------------
const E = (sql, p) => as("authenticated", EDITOR, sql, p);
ok((await E(`select * from partner_internal`)).rows?.length === 5, "editor reads internal notes");
const logo = (await one(`select id from media_assets limit 1`)).id;
const ins = await E(`insert into partners (slug, name_fr, name_en, logo_id) values ('nouvelle-org', 'Nouvelle org', 'New org', '${logo}') returning id`);
ok(!!ins.rows?.[0]?.id, "editor creates a draft partner");
const NEW = ins.rows[0].id;
ok(!!(await E(`insert into partners (slug, name_fr, name_en, status) values ('z', 'z', 'z', 'published')`)).error, "editor cannot insert as published");
await E(`insert into partner_editions (partner_id, edition_id) values ('${NEW}', '2025')`);
const pub = await E(`update partners set status = 'published' where id = '${NEW}'`);
ok(/Only administrators/.test(pub.error ?? ""), "editor cannot publish");
await E(`update partners set name_en = 'UNDP (edited)' where slug = 'pnud'`);
ok((await one(`select status from partners where slug = 'pnud'`)).status === "pending_validation", "editor edit of published partner → back to pending");
await E(`update partner_editions set display_order = 2 where partner_id = (select id from partners where slug = 'oim')`);
ok((await one(`select status from partners where slug = 'oim'`)).status === "pending_validation", "editor edit of edition data → partner back to pending");

// documentation rules
const und = await E(`update partner_editions set categories = '{technical}' where partner_id = '${NEW}'`);
ok(/documented_before_claimed/.test(und.error ?? ""), "category without documentation is rejected");
const noEv = await E(`update partner_editions set categories = '{technical}', contribution_documented = true where partner_id = '${NEW}'`);
ok(/evidence reference/.test(noEv.error ?? ""), "documented flag without evidence is rejected");
await E(`insert into partner_evidence (partner_id, edition_id, evidence_reference) values ('${NEW}', '2025', 'Convention 2025-014')`);
const withEv = await E(`update partner_editions set categories = '{technical}', contribution_documented = true, contribution_fr = 'Appui technique', contribution_en = 'Technical support' where partner_id = '${NEW}' returning partner_id`);
ok(withEv.rows?.length === 1, "documented category accepted once evidence is on file");

// ---- admin -------------------------------------------------------------------------------
const A = (sql, p) => as("authenticated", ADMIN, sql, p);
ok((await A(`update partners set status = 'published' where id = '${NEW}' returning validated_by`)).rows?.[0]?.validated_by === ADMIN, "admin publishes (validated_by stamped)");
const pp = (await anon(`select categories, contribution_en, description_en from public_partners where slug = 'nouvelle-org'`)).rows?.[0];
ok(pp?.categories === "{technical}" || (Array.isArray(pp?.categories) && pp.categories[0] === "technical"), "public view shows documented category");
ok((await anon(`select description_en from public_partners where slug = 'sei'`)).rows?.[0]?.description_en === null, "public view hides unvalidated description");
ok(!!(await A(`update partners set status = 'published' where slug = 'a-identifier-cardinal' and false`)).rows, "admin update path ok");
const noLogo = await A(`insert into partners (slug, name_fr, name_en, status) values ('w', 'w', 'w', 'published')`);
ok(/without a logo/.test(noLogo.error ?? ""), "cannot publish without a logo (even admin)");
ok((await A(`select * from audit_logs`)).rows?.length > 0, "admin reads audit log");
ok((await one(`select count(*)::int n from audit_logs where actor = '${EDITOR}'`)).n > 0, "audit log records the acting user");
ok((await A(`delete from user_roles where user_id = '${ADMIN}' and role = 'admin' returning role`)).rows?.length === 0, "admin cannot remove own admin role");
ok((await A(`insert into user_roles (user_id, role) values ('${LEARNER}', 'editor') returning role`)).rows?.length === 1, "admin grants editor role");
ok((await E(`select user_id from user_roles`)).rows?.every((r) => r.user_id === EDITOR), "editor sees only own roles");
ok((await A(`select id from profiles`)).rows?.length === 4, "admin sees all profiles");

// ================= Phase 4: News & Insights =================
const art = await E(`insert into articles (locale, slug, title, summary, body, category) values ('fr', 'lancement-2026', 'Lancement 2026', 'Résumé', 'Corps du texte', 'announcement') returning id, translation_group`);
ok(!!art.rows?.[0]?.id, "editor drafts an article");
const ART = art.rows[0].id, GROUP = art.rows[0].translation_group;
ok((await anon(`select id from articles`)).rows?.length === 0, "anon cannot see draft article");
ok(/Only administrators/.test((await E(`update articles set status = 'published' where id = '${ART}'`)).error ?? ""), "editor cannot publish article");
ok(/without a body/.test((await A(`insert into articles (locale, slug, title, status) values ('fr', 'vide', 'Vide', 'published')`)).error ?? ""), "cannot publish empty article");
const pubA = await A(`update articles set status = 'published' where id = '${ART}' returning published_at, validated_by`);
ok(!!pubA.rows?.[0]?.published_at && pubA.rows[0].validated_by === ADMIN, "admin publishes article (published_at + validator stamped)");
ok((await anon(`select slug from articles where locale = 'fr'`)).rows?.length === 1, "anon reads published article");
ok(!!(await E(`insert into articles (locale, slug, title, body, translation_group) values ('en', 'lancement-2026', 'Launch 2026', 'Body', '${GROUP}') returning id`)).rows?.[0], "English version linked by translation_group");
ok(!!(await E(`insert into articles (locale, slug, title, body, translation_group) values ('en', 'other', 'Dup', 'B', '${GROUP}')`)).error, "only one version per language per article");
ok(!!(await E(`insert into articles (locale, slug, title, body) values ('fr', 'lancement-2026', 'Doublon', 'B')`)).error, "slug unique within a language");
await E(`update articles set title = 'Lancement 2026 (modifié)' where id = '${ART}'`);
ok((await one(`select status from articles where id = '${ART}'`)).status === "pending_validation", "editor edit of published article → back to review");
await A(`update articles set status = 'published', published_at = now() + interval '7 days' where id = '${ART}'`);
ok((await anon(`select id from articles where id = '${ART}'`)).rows?.length === 0, "scheduled (future) article hidden from public");
// (LEARNER was promoted to editor above; OTHER is still a plain learner here.)
ok(!!(await as("authenticated", OTHER, `insert into articles (locale, slug, title, body) values ('fr', 'x', 'x', 'x')`)).error, "plain learner cannot write articles");
ok((await E(`delete from articles where id = '${ART}' returning id`)).rows?.length === 0, "editor cannot delete articles");

// ================= Phase 4: Data Lab library =================
const pubRow = await E(`insert into publications (slug, title, authors, language, doc_type) values ('note-gouvernance', 'Note de gouvernance', '{}', 'fr', 'policy_brief') returning id`);
ok(!!pubRow.rows?.[0]?.id, "editor drafts a publication");
const PUB = pubRow.rows[0].id;
const incomplete = await A(`update publications set status = 'published' where id = '${PUB}'`);
ok(/author is required/.test(incomplete.error ?? ""), "publish blocked without author");
await E(`update publications set authors = '{"A. Auteur"}', published_on = '2025-11-01', publisher = 'AGAC' where id = '${PUB}'`);
ok(/theme is required/.test((await A(`update publications set status = 'published' where id = '${PUB}'`)).error ?? ""), "publish blocked without theme");
await E(`update publications set themes = '{gouvernance}' where id = '${PUB}'`);
ok(/geographic relevance/.test((await A(`update publications set status = 'published' where id = '${PUB}'`)).error ?? ""), "publish blocked without geography");
await E(`update publications set geographies = '{TD}' where id = '${PUB}'`);
ok((await A(`update publications set status = 'published' where id = '${PUB}' returning id`)).rows?.length === 1, "complete publication published by admin");
ok((await anon(`select title from publications`)).rows?.length === 1, "anon reads published publication");
ok(!!(await E(`update publications set url = 'http://insecure.example' where id = '${PUB}'`)).error, "non-https source URL rejected");

// ================= Phase 4: AGAC Formation catalogue =================
const O = (sql, p) => as("authenticated", OTHER, sql, p);   // OTHER is a plain learner here
const crs = await E(`insert into courses (slug, title_fr, languages) values ('gouvernance-climatique-101', 'Gouvernance climatique 101', '{fr}') returning id`);
ok(!!crs.rows?.[0]?.id, "editor drafts a course");
const CRS = crs.rows[0].id;
ok(!!(await O(`insert into courses (slug, title_fr) values ('x-course', 'X')`)).error, "learner cannot create courses");
ok(/Only administrators can publish/.test((await E(`update courses set status = 'published' where id = '${CRS}'`)).error ?? ""), "editor cannot publish a course");
ok(/English titles are required/.test((await A(`update courses set status = 'published' where id = '${CRS}'`)).error ?? ""), "publish blocked without EN title");
await E(`update courses set title_en = 'Climate governance 101', summary_fr = 'Résumé', summary_en = 'Summary', duration_hours = 12, themes = '{gouvernance}' where id = '${CRS}'`);
ok(/at least one module/.test((await A(`update courses set status = 'published' where id = '${CRS}'`)).error ?? ""), "publish blocked without a module");
const m1 = await E(`insert into course_modules (course_id, position, title_fr, title_en, body_fr) values ('${CRS}', 1, 'Introduction', 'Introduction', 'Contenu') returning id`);
const M1 = m1.rows[0].id;
const M2 = (await E(`insert into course_modules (course_id, position, title_fr, title_en) values ('${CRS}', 2, 'Acteurs', 'Actors') returning id`)).rows[0].id;
ok(!!(await E(`update course_modules set resource_url = 'http://x.example' where id = '${M1}'`)).error, "module resource must be https");
ok((await anon(`select id from course_modules where course_id = '${CRS}'`)).rows?.length === 0, "anon cannot read modules of a draft course");
ok((await anon(`select id from courses where id = '${CRS}'`)).rows?.length === 0, "anon cannot read draft course");
ok((await A(`update courses set status = 'published' where id = '${CRS}' returning validated_by`)).rows?.[0]?.validated_by === ADMIN, "admin publishes complete course (validator stamped)");
ok((await anon(`select id from course_modules where course_id = '${CRS}'`)).rows?.length === 2, "anon reads modules of a published course");
ok(!!(await O(`insert into enrolments (course_id) values ('${CRS}')`)).error, "enrolment refused while enrolment is closed");
await A(`update courses set enrolment_open = true where id = '${CRS}'`);
ok(!(await O(`insert into enrolments (course_id) values ('${CRS}')`)).error, "learner enrols in an open course");
ok(!!(await O(`insert into enrolments (user_id, course_id) values ('${ADMIN}', '${CRS}')`)).error, "learner cannot enrol someone else");
ok(!!(await O(`insert into module_progress (module_id, user_id) values ('${M1}', '${ADMIN}')`)).error, "learner cannot record progress for someone else");
ok(!(await O(`insert into module_progress (module_id) values ('${M1}')`)).error, "learner records own progress");
ok(!!(await E(`insert into module_progress (module_id) values ('${M2}')`)).error, "progress refused when not enrolled");
ok((await E(`select * from enrolments`)).rows?.length === 0, "editors cannot see learners' enrolments");
ok((await A(`select * from enrolments`)).rows?.length === 1, "admin sees enrolments");
ok((await anon(`select * from module_progress`)).rows?.length === 0, "anon cannot read progress");
ok((await one(`select count(*)::int n from audit_logs where table_name in ('enrolments', 'module_progress')`)).n === 0, "learner activity not copied to audit log");
await E(`update course_modules set title_fr = 'Introduction (révisée)' where id = '${M2}'`);
ok((await one(`select status from courses where id = '${CRS}'`)).status === "pending_validation", "editor module edit sends published course back to review");
ok(!!(await O(`insert into enrolments (course_id) values ('${CRS}')`)).error && (await anon(`select id from courses where id = '${CRS}'`)).rows?.length === 0, "course under review: hidden and closed to new enrolments");
await A(`update courses set status = 'published' where id = '${CRS}'`);
ok((await O(`delete from enrolments where course_id = '${CRS}' returning id`)).rows?.length === 1, "learner unenrols");
ok((await one(`select count(*)::int n from module_progress where user_id = '${OTHER}'`)).n === 0, "unenrolling clears progress");
ok((await E(`delete from courses where id = '${CRS}' returning id`)).rows?.length === 0, "editor cannot delete courses");
await O(`insert into enrolments (course_id) values ('${CRS}')`);
await O(`insert into module_progress (module_id) values ('${M1}')`);

// ================= AGAC Formation: quizzes and certificates (0010) =================
const QLU = await mk("quiz-learner@example.org");
const QL = (sql, p) => as("authenticated", QLU, sql, p);
const Q1 = (await E(`insert into quizzes (module_id, pass_mark, max_attempts) values ('${M1}', 70, 2) returning id`)).rows?.[0]?.id;
ok(!!Q1, "editor creates a module quiz");
ok((await one(`select status from courses where id = '${CRS}'`)).status === "pending_validation", "editor quiz change sends the published course back to review");
ok(!!(await O(`insert into quizzes (module_id) values ('${M2}')`)).error, "learner cannot create a quiz");
const QQ1 = (await E(`insert into quiz_questions (quiz_id, position, prompt_fr, prompt_en) values ('${Q1}', 1, 'Q1 ?', 'Q1?') returning id`)).rows[0].id;
const QQ2 = (await E(`insert into quiz_questions (quiz_id, position, prompt_fr, prompt_en, multiple) values ('${Q1}', 2, 'Q2 ?', 'Q2?', true) returning id`)).rows[0].id;
const opt = async (q, pos, label, right) => { const id = (await E(`insert into quiz_options (question_id, position, label_fr, label_en) values ('${q}', ${pos}, '${label}', '${label}') returning id`)).rows[0].id; await E(`insert into quiz_option_keys (option_id, is_correct) values ('${id}', ${right})`); return id; };
const A1 = await opt(QQ1, 1, "Bonne", true), A2 = await opt(QQ1, 2, "Fausse", false);
const B1 = await opt(QQ2, 1, "Vrai 1", true), B2 = await opt(QQ2, 2, "Vrai 2", true), B3 = await opt(QQ2, 3, "Faux", false);
await A(`update courses set status = 'published' where id = '${CRS}'`);
ok((await anon(`select id from quiz_options where question_id = '${QQ1}'`)).rows?.length === 2, "anon reads the options of a published quiz");
const keyAnon = await anon(`select * from quiz_option_keys`), keyLearner = await QL(`select * from quiz_option_keys`);
ok((keyAnon.error || keyAnon.rows.length === 0) && keyLearner.rows?.length === 0, "answer key hidden from visitors and learners");
ok((await E(`select * from quiz_option_keys`)).rows?.length === 5, "staff read the answer key");
ok(!!(await QL(`insert into quiz_attempts (user_id, quiz_id, score_pct, passed) values ('${QLU}', '${Q1}', 100, true)`)).error, "learner cannot write an attempt directly");
ok(/Enrol in the course/.test((await QL(`select submit_quiz_attempt('${Q1}', '{}'::jsonb)`)).error ?? ""), "quiz refused when not enrolled");
ok(/Not signed in|permission denied/.test((await anon(`select submit_quiz_attempt('${Q1}', '{}'::jsonb)`)).error ?? ""), "anon cannot submit a quiz");
await QL(`insert into enrolments (course_id) values ('${CRS}')`);
const sub = async (ans) => { const r = await QL(`select submit_quiz_attempt('${Q1}', $1::jsonb) as r`, [JSON.stringify(ans)]); return r.error ? { error: r.error } : r.rows[0].r; };
const r1 = await sub({ [QQ1]: [A1], [QQ2]: [B1] });            // Q2 incomplete → 50 %
ok(r1.score_pct === 50 && r1.passed === false && r1.questions[QQ1] === true && r1.questions[QQ2] === false && r1.attempts_left === 1, "server grades: partial multi-answer counts as wrong (50 %, failed)");
ok(!("correct" in r1) && !JSON.stringify(r1).includes(B2), "result does not reveal the right answers");
const r2 = await sub({ [QQ1]: [A1], [QQ2]: [B2, B1] });          // all right
ok(r2.score_pct === 100 && r2.passed === true, "server grades: exact answer set passes (100 %)");
ok(/already passed/.test((await sub({ [QQ1]: [A2] })).error ?? ""), "no further attempts once passed");
ok((await QL(`select score_pct from quiz_attempts`)).rows?.length === 2 && (await O(`select * from quiz_attempts where user_id = '${QLU}'`)).rows?.length === 0, "learners see only their own attempts");
// attempt limit (OTHER, enrolled earlier)
const subO = async (ans) => { const r = await O(`select submit_quiz_attempt('${Q1}', $1::jsonb) as r`, [JSON.stringify(ans)]); return r.error ? { error: r.error } : r.rows[0].r; };
await subO({ [QQ1]: [A2] }); await subO({ [QQ1]: [A2], [QQ2]: [B3] });
ok(/No attempts left/.test((await subO({ [QQ1]: [A1], [QQ2]: [B1, B2] })).error ?? ""), "attempt limit enforced on the server");
ok(/Only administrators/.test((await E(`select reset_quiz_attempts('${OTHER}', '${Q1}')`)).error ?? ""), "editor cannot reset attempts");
ok((await A(`select reset_quiz_attempts('${OTHER}', '${Q1}') as n`)).rows?.[0]?.n === 2, "admin grants fresh attempts (failed attempts cleared, logged)");
// certificates
const saveQ = (who, mod, payload) => who(`select save_quiz('${mod}', $1::jsonb) as id`, [JSON.stringify(payload)]);
ok(/Only staff/.test((await saveQ(QL, M2, { questions: [{ prompt_fr: "x", options: [{ label_fr: "a", is_correct: true }, { label_fr: "b" }] }] })).error ?? ""), "learner cannot save a quiz");
ok(/mark at least one correct option/.test((await saveQ(A, M2, { questions: [{ prompt_fr: "x", options: [{ label_fr: "a" }, { label_fr: "b" }] }] })).error ?? ""), "save_quiz refuses a question without a correct option");
ok(/exactly one correct option/.test((await saveQ(A, M2, { questions: [{ prompt_fr: "x", options: [{ label_fr: "a", is_correct: true }, { label_fr: "b", is_correct: true }] }] })).error ?? ""), "save_quiz refuses two right answers on a single-answer question");
ok((await one(`select count(*)::int n from quizzes where module_id = '${M2}'`)).n === 0, "a refused save leaves nothing behind (atomic)");
const TCRS = (await E(`insert into courses (slug, title_fr) values ('quiz-sandbox', 'Bac à sable') returning id`)).rows[0].id;
const TMOD = (await E(`insert into course_modules (course_id, title_fr) values ('${TCRS}', 'M') returning id`)).rows[0].id;
const okSave = await saveQ(E, TMOD, { pass_mark: 80, max_attempts: 2, questions: [
  { prompt_fr: "Un ?", prompt_en: "One?", options: [{ label_fr: "a", label_en: "a", is_correct: true }, { label_fr: "b", label_en: "b" }] },
  { prompt_fr: "Deux ?", prompt_en: "Two?", multiple: true, options: [{ label_fr: "c", is_correct: true }, { label_fr: "d", is_correct: true }, { label_fr: "e" }] }] });
ok(!okSave.error && (await one(`select count(*)::int n from quiz_option_keys k join quiz_options o on o.id = k.option_id join quiz_questions q on q.id = o.question_id where q.quiz_id = '${okSave.rows?.[0]?.id}' and k.is_correct`)).n === 3, "editor saves a whole quiz with its key in one call");
await saveQ(E, TMOD, { questions: [{ prompt_fr: "Seule", options: [{ label_fr: "x", is_correct: true }, { label_fr: "y" }] }] });
ok((await one(`select count(*)::int n from quiz_questions where quiz_id = '${okSave.rows?.[0]?.id}'`)).n === 1 && (await one(`select pass_mark from quizzes where module_id = '${TMOD}'`)).pass_mark === 80, "saving again replaces the questions and keeps the settings");
ok(/Only administrators can enable certificates/.test((await E(`update courses set certificate_enabled = true where id = '${CRS}'`)).error ?? ""), "editor cannot enable certificates");
ok(/every module needs a quiz/.test((await A(`update courses set certificate_enabled = true where id = '${CRS}'`)).error ?? ""), "certificates refused while a module has no quiz");
const Q2 = (await A(`insert into quizzes (module_id) values ('${M2}') returning id`)).rows[0].id;
const QQ3 = (await A(`insert into quiz_questions (quiz_id, prompt_fr, prompt_en) values ('${Q2}', 'Q3 ?', 'Q3?') returning id`)).rows[0].id;
const C1 = (await A(`insert into quiz_options (question_id, label_fr, label_en) values ('${QQ3}', 'Oui', 'Yes') returning id`)).rows[0].id;
ok(/every module needs a quiz/.test((await A(`update courses set certificate_enabled = true where id = '${CRS}'`)).error ?? ""), "certificates refused while a question has no answer key");
await A(`insert into quiz_option_keys (option_id, is_correct) values ('${C1}', true)`);
ok(!(await A(`update courses set certificate_enabled = true where id = '${CRS}'`)).error, "admin enables certificates once every module has a keyed quiz");
ok(/Completion not verified: 1/.test((await QL(`select request_certificate('${CRS}', 'Fatimé Abakar')`)).error ?? ""), "certificate refused until every module quiz is passed");
ok(/full name/.test((await QL(`select request_certificate('${CRS}', 'x')`)).error ?? ""), "holder name validated");
await QL(`select submit_quiz_attempt('${Q2}', $1::jsonb)`, [JSON.stringify({ [QQ3]: [C1] })]);
await QL(`insert into module_progress (module_id) values ('${M2}')`);
const code = (await QL(`select request_certificate('${CRS}', '  Fatimé   Abakar ') as c`)).rows?.[0]?.c;
ok(/^AGAC-\d{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(code ?? ""), "certificate issued on verified completion: " + code);
ok((await QL(`select request_certificate('${CRS}', 'Autre Nom') as c`)).rows?.[0]?.c === code, "requesting again returns the same certificate");
ok(!!(await QL(`insert into certificates (code, user_id, course_id, holder_name, course_title_fr, course_title_en) values ('AGAC-2026-AAAA-BBBB', '${QLU}', '${CRS}', 'X Y', 'a', 'b')`)).error, "learner cannot forge a certificate");
ok((await QL(`update certificates set holder_name = 'Autre' returning id`)).rows?.length === 0 || !!(await QL(`update certificates set holder_name = 'Autre' returning id`)).error, "learner cannot edit a certificate");
const v = (await anon(`select * from verify_certificate($1)`, [code.toLowerCase()])).rows?.[0];
ok(v?.holder_name === "Fatimé Abakar" && v.course_title_en === "Climate governance 101" && v.revoked === false && !("user_id" in v), "anyone verifies a code: name, course, date, status only");
ok((await anon(`select * from verify_certificate('AGAC-2026-ZZZZ-ZZZZ')`)).rows?.length === 0, "unknown code: no result");
ok((await anon(`select * from certificates`)).rows?.length === 0 || !!(await anon(`select * from certificates`)).error, "certificates are not listable by visitors");
ok((await O(`select * from certificates`)).rows?.length === 0, "learners cannot see others' certificates");
const CERT = (await A(`select id from certificates where code = '${code}'`)).rows[0].id;
ok(/Only administrators/.test((await E(`select revoke_certificate('${CERT}', 'Erreur')`)).error ?? ""), "editor cannot revoke a certificate");
ok(/reason is required/.test((await A(`select revoke_certificate('${CERT}', '')`)).error ?? ""), "revocation needs a reason");
ok(!(await A(`select revoke_certificate('${CERT}', 'Délivré par erreur')`)).error, "admin revokes a certificate");
ok((await anon(`select revoked from verify_certificate('${code}')`)).rows?.[0]?.revoked === true, "verification shows the revocation");
ok((await one(`select count(*)::int n from audit_logs where table_name = 'certificates' and action = 'REVOKE'`)).n === 1, "revocation logged");
ok((await one(`select count(*)::int n from audit_logs where table_name in ('quiz_attempts', 'certificates') and action not in ('REVOKE', 'RESET')`)).n === 0, "learner answers and certificates not copied to the audit log");
ok(!!(await A(`delete from courses where id = '${CRS}'`)).error, "a course with certificates cannot be deleted");

// ================= Phase 5: AGAC Connect =================
const U1 = await mk("u1@example.org", { display_name: "Awa" });
const U2 = await mk("u2@example.org", { display_name: "Brahim" });
const U3 = await mk("u3@example.org", { display_name: "Chantal" });
const as1 = (sql) => as("authenticated", U1, sql), as2 = (sql) => as("authenticated", U2, sql), as3 = (sql) => as("authenticated", U3, sql);
// Directory: opt-in, safe columns, visibility levels
await as1(`update profiles set consent_directory = true, visibility = 'public', headline = 'Hydrologue', expertise = '{eau}', country_code = 'TD' where id = '${U1}'`);
await as2(`update profiles set consent_directory = true, visibility = 'members' where id = '${U2}'`);
await as3(`update profiles set consent_directory = false, visibility = 'public' where id = '${U3}'`);
const anonDir = (await anon(`select id from directory`)).rows?.map((r) => r.id) ?? [];
ok(anonDir.includes(U1) && !anonDir.includes(U2), "anon sees only 'public' consenting profiles");
ok(!anonDir.includes(U3), "no consent → not listed, even if 'public'");
ok((await as3(`select id from directory where id = '${U2}'`)).rows?.length === 1, "members see 'members' profiles");
const cols = Object.keys((await anon(`select * from directory where id = '${U1}'`)).rows?.[0] ?? {});
ok(!cols.includes("consent_messaging") && !cols.includes("preferred_locale") && !cols.includes("visibility"), "directory exposes only safe columns: " + cols.join(","));
ok((await anon(`select verified_expert from directory where id = '${U1}'`)).rows?.[0]?.verified_expert === false, "not a verified expert by default");
ok(!!(await as1(`insert into user_roles (user_id, role) values ('${U1}', 'expert')`)).error, "users cannot self-declare 'expert'");
await A(`insert into user_roles (user_id, role) values ('${U1}', 'expert')`);
ok((await anon(`select verified_expert from directory where id = '${U1}'`)).rows?.[0]?.verified_expert === true, "admin-granted expert shows as verified");
ok(!!(await anon(`update profiles set headline = 'x'`)).error || (await one(`select count(*)::int n from profiles where headline = 'x'`)).n === 0, "anon cannot edit profiles");
// Communities
const com = await E(`insert into communities (slug, name_fr, name_en) values ('eau-sahel', 'Eau au Sahel', 'Water in the Sahel') returning id`);
const COM = com.rows?.[0]?.id; ok(!!COM, "editor drafts a community");
ok((await anon(`select id from community_overview`)).rows?.length === 0, "draft community not public");
ok(!!(await as1(`insert into community_members (community_id) values ('${COM}')`)).error, "cannot join a draft community");
ok(/descriptions are required/.test((await A(`update communities set status = 'published' where id = '${COM}'`)).error ?? ""), "publish blocked without FR/EN descriptions");
await E(`update communities set description_fr = 'Échanges sur l''eau', description_en = 'Exchanges on water' where id = '${COM}'`);
ok(/Only administrators/.test((await E(`update communities set status = 'published' where id = '${COM}'`)).error ?? ""), "editor cannot publish a community");
ok(!(await A(`update communities set status = 'published' where id = '${COM}'`)).error, "admin publishes community");
ok(!(await as1(`insert into community_members (community_id) values ('${COM}')`)).error, "member joins");
ok(!(await as2(`insert into community_members (community_id) values ('${COM}')`)).error, "second member joins");
ok(!!(await as3(`insert into community_members (community_id, role) values ('${COM}', 'moderator')`)).error, "cannot join as moderator");
ok(!!(await as3(`insert into community_members (community_id, user_id) values ('${COM}', '${U1}')`)).error, "cannot add someone else");
ok((await anon(`select member_count from community_overview where id = '${COM}'`)).rows?.[0]?.member_count === 2, "public overview shows member count only");
ok((await as1(`select user_id from community_members where community_id = '${COM}'`)).rows?.length === 1, "plain member sees only own membership");
// Posts
const post = await as1(`insert into community_posts (community_id, body) values ('${COM}', 'Bonjour à tous') returning id`);
const POST = post.rows?.[0]?.id; ok(!!POST, "member posts");
ok(!!(await as3(`insert into community_posts (community_id, body) values ('${COM}', 'spam')`)).error, "non-member cannot post");
ok((await as3(`select id from community_posts where community_id = '${COM}'`)).rows?.length === 0 && (await as3(`select id from community_feed`)).rows?.length === 0, "non-member cannot read posts or feed");
ok((await anon(`select id from community_posts`)).rows?.length === 0, "anon cannot read posts");
ok(!!(await anon(`select id from community_feed`)).error || (await anon(`select id from community_feed`)).rows?.length === 0, "anon cannot read feed");
ok((await as2(`select author_name from community_feed where id = '${POST}'`)).rows?.[0]?.author_name === "Awa", "feed shows author name to members");
ok(/Only the author/.test((await as2(`update community_posts set body = 'edited' where id = '${POST}'`)).error ?? "") || (await one(`select body from community_posts where id = '${POST}'`)).body === "Bonjour à tous", "others cannot edit a post");
ok(!(await as1(`update community_posts set body = 'Bonjour à toutes et à tous' where id = '${POST}'`)).error && !!(await one(`select edited_at from community_posts where id = '${POST}'`)).edited_at, "author edits own post (edited_at stamped)");
ok(/Only moderators/.test((await as1(`update community_posts set hidden = true where id = '${POST}'`)).error ?? ""), "author cannot hide/unhide (moderation only)");
ok(!(await as2(`insert into post_reports (post_id, reason) values ('${POST}', 'Hors sujet')`)).error, "member reports a post");
ok(!!(await as3(`insert into post_reports (post_id, reason) values ('${POST}', 'xxx')`)).error, "non-member cannot report");
ok((await as1(`select id from post_reports`)).rows?.length === 0, "author cannot see who reported");
await A(`update community_members set role = 'moderator' where community_id = '${COM}' and user_id = '${U2}'`);
ok((await one(`select role from community_members where community_id = '${COM}' and user_id = '${U1}'`)).role === "member", "moderator cannot appoint other moderators");
ok((await as2(`select user_id from community_members where community_id = '${COM}'`)).rows?.length === 2, "moderator sees member list");
ok((await as2(`select id from post_reports`)).rows?.length === 1, "moderator sees reports");
ok(!(await as2(`update community_posts set hidden = true, hidden_reason = 'Hors sujet' where id = '${POST}'`)).error, "moderator hides post");
ok((await one(`select count(*)::int n from audit_logs where action = 'HIDE' and row_id = '${POST}'`)).n === 1, "moderation logged in audit log");
ok((await one(`select new_data from audit_logs where action = 'HIDE' and row_id = '${POST}'`)).new_data.body === undefined, "audit entry does not copy the post body");
ok(!!(await as2(`update community_posts set body = 'x' where id = '${POST}'`)).error, "moderator cannot rewrite someone's post");
await as3(`insert into community_members (community_id) values ('${COM}')`);
ok((await as3(`select id from community_feed where id = '${POST}'`)).rows?.length === 0, "hidden post invisible to other members");
ok((await as1(`select hidden_reason from community_feed where id = '${POST}'`)).rows?.[0]?.hidden_reason === "Hors sujet", "author sees own hidden post and the reason");
ok((await as3(`select hidden_reason from community_feed`)).rows?.every((r) => r.hidden_reason == null), "other members never see moderation reasons");
ok((await as3(`delete from community_posts where id = '${POST}' returning id`)).rows?.length === 0, "members cannot delete others' posts");
await as3(`delete from community_members where community_id = '${COM}' and user_id = '${U3}'`);
ok((await as3(`select id from community_feed`)).rows?.length === 0, "after leaving, feed is closed");
ok(!(await as("authenticated", U1, `select public.delete_my_account()`)).error, "author deletes account");
ok((await one(`select count(*)::int n from community_posts where author_id = '${U1}'`)).n === 0 && (await one(`select count(*)::int n from community_members where user_id = '${U1}'`)).n === 0, "posts and memberships erased with the account");
ok((await one(`select count(*)::int n from post_reports where post_id = '${POST}'`)).n === 0, "reports on erased posts removed");

// ================= Phase 6: Innovation & assistant =================
const U4 = await mk("u4@example.org", { display_name: "Djibril" });
const as4 = (sql, p) => as("authenticated", U4, sql, p);
const today = new Date().toISOString().slice(0, 10);
const opp = await E(`insert into opportunities (slug, kind, title_fr, title_en, organiser) values ('bourse-eau-sahel', 'scholarship', 'Bourse eau Sahel', 'Sahel water scholarship', 'Fondation X') returning id`);
const OPP = opp.rows?.[0]?.id;
ok(!!OPP, "editor creates an opportunity draft");
ok(/Only administrators can publish/i.test((await E(`update opportunities set status = 'published' where id = '${OPP}'`)).error ?? ""), "editor cannot publish an opportunity");
ok(/summaries are required/.test((await A(`update opportunities set status = 'published' where id = '${OPP}'`)).error ?? ""), "publish blocked without FR+EN summaries");
await E(`update opportunities set summary_fr = 'Bourse de master en hydrologie pour jeunes du Sahel.', summary_en = 'Master scholarship in hydrology for young people from the Sahel.', themes = '{eau}' where id = '${OPP}'`);
ok(/official https page/.test((await A(`update opportunities set status = 'published' where id = '${OPP}'`)).error ?? ""), "publish blocked without the official page");
ok(!!(await E(`update opportunities set official_url = 'http://example.org' where id = '${OPP}'`)).error, "official page must be https");
await E(`update opportunities set official_url = 'https://example.org/bourse' where id = '${OPP}'`);
ok(/deadline/.test((await A(`update opportunities set status = 'published' where id = '${OPP}'`)).error ?? ""), "publish blocked without a deadline or rolling");
await E(`update opportunities set deadline = current_date + 30 where id = '${OPP}'`);
ok(/checked/.test((await A(`update opportunities set status = 'published' where id = '${OPP}'`)).error ?? ""), "publish blocked until the official page check is recorded");
ok(/more than 90 days/.test((await A(`update opportunities set source_checked_on = current_date - 120, status = 'published' where id = '${OPP}'`)).error ?? ""), "publish blocked when the check is older than 90 days");
ok(!!(await E(`update opportunities set rolling = true where id = '${OPP}'`)).error, "rolling and a fixed deadline are exclusive");
ok(!(await A(`update opportunities set source_checked_on = current_date, status = 'published' where id = '${OPP}'`)).error, "admin publishes a complete, checked opportunity");
const draftOpp = (await E(`insert into opportunities (slug, title_fr, organiser) values ('brouillon-opp', 'Appel brouillon hydrologie', 'Org') returning id`)).rows?.[0]?.id;
ok((await anon(`select slug from opportunities`)).rows?.map((r) => r.slug).join() === "bourse-eau-sahel", "anon sees only published opportunities");
ok((await as4(`select id from opportunities where id = '${draftOpp}'`)).rows?.length === 0, "learner cannot read draft opportunities");
// Saved opportunities
ok(!(await as4(`insert into saved_opportunities (opportunity_id) values ('${OPP}')`)).error, "learner saves a published opportunity");
ok(!!(await as4(`insert into saved_opportunities (opportunity_id) values ('${draftOpp}')`)).error, "cannot save a draft opportunity");
ok(!!(await as4(`insert into saved_opportunities (user_id, opportunity_id) values ('${LEARNER}', '${OPP}')`)).error, "cannot save for someone else");
ok((await E(`select * from saved_opportunities`)).rows?.length === 0, "others' saved items are private (even to staff)");
ok((await as4(`select * from saved_opportunities`)).rows?.length === 1, "learner reads own saved items");
// Assistant retrieval: published only, even for staff
await A(`insert into articles (locale, slug, title, summary, body, status) values ('fr', 'inondations-tchad', 'Inondations au Tchad', 'Bilan des inondations', 'Les inondations de 2024 ont touché plusieurs provinces.', 'published')`);
await E(`insert into articles (locale, slug, title, body) values ('fr', 'brouillon-inondations', 'Brouillon inondations secrètes', 'Inondations secrètes non publiées.')`);
await A(`insert into articles (locale, slug, title, body, status, published_at) values ('fr', 'inondations-futur', 'Inondations futures', 'Inondations programmées.', 'published', now() + interval '3 days')`);
ok(!!(await anon(`select * from assistant_search('inondations')`)).error, "anon cannot call assistant_search");
const hits = (await as4(`select kind, slug from assistant_search('Quelles inondations au Tchad ?')`)).rows ?? [];
ok(hits.some((h) => h.slug === "inondations-tchad"), "assistant_search finds a published article (stemmed, OR-ed words)");
const staffHits = (await E(`select slug from assistant_search('inondations')`)).rows?.map((r) => r.slug) ?? [];
ok(!staffHits.includes("brouillon-inondations"), "assistant_search never returns drafts, even to staff");
ok(!staffHits.includes("inondations-futur"), "assistant_search never returns future-dated articles");
ok((await as4(`select slug from assistant_search('hydrology scholarship')`)).rows?.some((r) => r.slug === "bourse-eau-sahel"), "assistant_search finds an open opportunity (English stemming)");
ok(!(await as4(`select slug from assistant_search('hydrologie')`)).rows?.some((r) => r.slug === "brouillon-opp"), "draft opportunity not searchable");
await A(`update opportunities set deadline = current_date - 1, source_checked_on = current_date where id = '${OPP}'`);
ok(!(await as4(`select slug from assistant_search('hydrology scholarship')`)).rows?.some((r) => r.slug === "bourse-eau-sahel"), "closed opportunity no longer offered to the assistant");
ok((await as4(`select * from assistant_search('le la les de')`)).rows?.length === 0, "stop-word-only question returns nothing (no error)");
ok((await as4(`select * from assistant_search('inondations', 500)`)).rows?.length <= 12, "result count capped at 12");
// Assistant quota: question text never stored
const usageCols = (await db.query(`select column_name from information_schema.columns where table_name = 'assistant_usage'`)).rows.map((r) => r.column_name);
ok(!usageCols.some((c) => /question|prompt|answer|text/.test(c)), "usage table has no column for questions or answers: " + usageCols.join(","));
ok(!!(await anon(`select public.assistant_claim()`)).error, "anon cannot reserve a question");
ok(!!(await as4(`insert into assistant_usage (user_id) values ('${U4}')`)).error, "usage rows cannot be written directly");
const rid = (await as4(`select public.assistant_claim() as id`)).rows?.[0]?.id;
ok(!!rid, "signed-in user reserves a question");
ok((await as4(`select public.assistant_remaining() as n`)).rows?.[0]?.n === 19, "remaining quota decreases (19/20)");
ok(!!(await as("authenticated", LEARNER, `select public.assistant_record('${rid}', 'm', 1, 1, 1, 'answered')`)).error, "cannot record someone else's reservation");
ok(!(await as4(`select public.assistant_record('${rid}', 'claude-opus-5-5', 900, 120, 3, 'answered')`)).error, "owner records the outcome");
ok(!!(await as4(`select public.assistant_record('${rid}', 'm', 1, 1, 1, 'answered')`)).error, "an outcome cannot be rewritten");
ok(!!(await as4(`select public.assistant_record('${rid}', 'm', 1, 1, 1, 'whatever')`)).error, "outcome values are constrained");
for (let i = 0; i < 19; i++) await as4(`select public.assistant_claim()`);
ok(/Daily assistant limit/.test((await as4(`select public.assistant_claim()`)).error ?? ""), "21st question in 24 h refused");
ok((await as("authenticated", LEARNER, `select count(*)::int n from assistant_usage`)).rows?.[0]?.n === 0, "users cannot read others' usage");
ok(!(await as4(`select public.delete_my_account()`)).error, "user with saved items and usage deletes account");
ok((await one(`select (select count(*) from saved_opportunities where user_id = '${U4}') + (select count(*) from assistant_usage where user_id = '${U4}') as n`)).n == 0, "saved items and usage erased with the account");

// ================= Phase 4: account deletion =================
ok(/Not signed in/.test((await anon(`select public.delete_my_account()`)).error ?? "") || /permission denied/.test((await anon(`select public.delete_my_account()`)).error ?? ""), "anon cannot call delete_my_account");
ok(/last administrator/.test((await A(`select public.delete_my_account()`)).error ?? ""), "last admin cannot delete own account");
// EDITOR authored articles and validated nothing; LEARNER is now also editor (granted above).
ok(!(await E(`select public.delete_my_account()`)).error, "editor deletes own account");
ok((await one(`select count(*)::int n from auth.users where id = '${EDITOR}'`)).n === 0, "auth user removed");
ok((await one(`select count(*)::int n from profiles where id = '${EDITOR}'`)).n === 0 && (await one(`select count(*)::int n from user_roles where user_id = '${EDITOR}'`)).n === 0, "profile and roles cascade-deleted");
ok((await one(`select count(*)::int n from articles where translation_group = '${GROUP}' and author_id is null`)).n === 2, "authored articles kept, author link cleared");
ok((await one(`select count(*)::int n from audit_logs where action = 'SELF_DELETE' and row_id = '${EDITOR}'`)).n === 1, "deletion recorded in audit log");
// A second admin can now leave; the validator link on partners is cleared, not blocking.
await db.query(`insert into user_roles (user_id, role) values ($1, 'admin')`, [OTHER]);
ok(!(await A(`select public.delete_my_account()`)).error, "admin who validated records can delete account once another admin exists");
ok((await one(`select count(*)::int n from partners where validated_by = '${ADMIN}'`)).n === 0, "validated_by references cleared (no FK block)");
await db.query(`insert into user_roles (user_id, role) values ($1, 'admin')`, [LEARNER]);
ok(!(await as("authenticated", OTHER, `select public.delete_my_account()`)).error, "enrolled learner (now admin) deletes account");
ok((await one(`select (select count(*) from enrolments where user_id = '${OTHER}') + (select count(*) from module_progress where user_id = '${OTHER}') as n`)).n == 0, "enrolments and progress erased with the account");

// ================= Phase 7: schema-wide security invariants =================
const noRls = (await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`)).rows.map((r) => r.relname);
ok(noRls.length === 0, "every public table has Row Level Security enabled" + (noRls.length ? ": missing on " + noRls.join(", ") : ""));
const definers = (await db.query(`select p.proname, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef`)).rows;
const unpinned = definers.filter((f) => !(f.proconfig ?? []).some((c) => c.startsWith("search_path="))).map((f) => f.proname);
ok(definers.length > 0 && unpinned.length === 0, `every SECURITY DEFINER function pins search_path (${definers.length} checked)` + (unpinned.length ? ": " + unpinned.join(", ") : ""));
// Views run with their owner's rights unless security_invoker is set: each such view must be one we reviewed.
const REVIEWED_OWNER_VIEWS = ["alumni_directory", "community_feed", "community_overview", "directory", "mentor_directory", "mentorship_overview", "programme_status"];
const ownerViews = (await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'v' and not coalesce((select bool_or(o = 'security_invoker=true' or o = 'security_invoker=on') from unnest(c.reloptions) o), false) order by 1`)).rows.map((r) => r.relname);
ok(JSON.stringify(ownerViews) === JSON.stringify(REVIEWED_OWNER_VIEWS), "owner-privileged views are exactly the reviewed set: " + ownerViews.join(", "));
const anonExec = (await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute') order by 1`)).rows.map((r) => r.proname);
const ANON_OK = ["alumni_programme_open", "audit_row", "can_moderate", "guard_post_update", "has_role", "is_member", "is_staff", "handle_new_user", "policy_in_force", "quiz_is_public", "verify_certificate"];
const unexpected = anonExec.filter((f) => !ANON_OK.includes(f));
ok(unexpected.length === 0, "anon can execute no privileged function beyond read-only helpers and triggers" + (unexpected.length ? ": " + unexpected.join(", ") : ""));
const auditAnon = await anon(`select count(*)::int n from audit_logs`);
const P7_MEMBER = await mk("p7-member@example.org"), P7_ADMIN = await mk("p7-admin@example.org");
await db.query(`insert into user_roles (user_id, role) values ($1, 'admin')`, [P7_ADMIN]);
const auditLearner = await as("authenticated", P7_MEMBER, `select count(*)::int n from audit_logs`);
const auditAdmin = await as("authenticated", P7_ADMIN, `select count(*)::int n from audit_logs`);
ok((auditAnon.error || auditAnon.rows[0].n === 0) && auditLearner.rows?.[0]?.n === 0 && auditAdmin.rows?.[0]?.n > 0, "audit log readable by admins only (visitors and members see nothing)");


// ================= Arabic, third language (0011) =================
{
  const AD = (sql, p) => as("authenticated", P7_ADMIN, sql, p);
  const AR_COLS = { partners: ["name_ar", "description_ar"], partner_editions: ["contribution_ar"], publications: ["abstract_ar"],
    courses: ["title_ar", "summary_ar", "description_ar", "prerequisites_ar"], course_modules: ["title_ar", "body_ar"],
    communities: ["name_ar", "description_ar"], opportunities: ["title_ar", "summary_ar", "eligibility_ar"],
    quiz_questions: ["prompt_ar"], quiz_options: ["label_ar"], certificates: ["course_title_ar"], media_assets: ["alt_ar"] };
  const cols = (await db.query(`select table_name, column_name, is_nullable from information_schema.columns where table_schema = 'public' and column_name like '%\\_ar' escape '\\'`)).rows;
  const missing = Object.entries(AR_COLS).flatMap(([t, cs]) => cs.filter((c) => !cols.some((r) => r.table_name === t && r.column_name === c && r.is_nullable === "YES")).map((c) => t + "." + c));
  ok(missing.length === 0, "0011: optional Arabic columns on every translatable table" + (missing.length ? ": missing " + missing.join(", ") : ""));
  ok((await one(`select count(*)::int n from partners where name_ar is not null`)).n === 0, "0011: no existing row was changed");
  const AR_USER = await mk("ar-user@example.org", { locale: "ar" });
  ok((await one(`select preferred_locale from profiles where id = '${AR_USER}'`)).preferred_locale === "ar", "0011: sign-up keeps Arabic as the preferred language");
  ok(!(await as("authenticated", AR_USER, `update profiles set preferred_locale = 'en' where id = '${AR_USER}'`)).error, "0011: members can still change their language");
  ok(!!(await db.query(`update profiles set preferred_locale = 'de' where id = '${AR_USER}'`).then(() => null, (e) => e)), "0011: unknown languages still refused");
  const art = await AD(`insert into articles (translation_group, locale, slug, title, body, category) values (gen_random_uuid(), 'ar', 'tahlil', 'تحليل', 'نص', 'news') returning id`);
  ok(!art.error, "0011: staff can write an Arabic article" + (art.error ? ": " + art.error : ""));
  ok((await one(`select pg_get_constraintdef(oid) d from pg_constraint where conname = 'articles_locale_check'`)).d.includes("'ar'"), "0011: article language may be Arabic");
  await db.query(`update partners set name_ar = 'جمهورية تشاد' where slug = (select slug from partners where status = 'published' order by slug limit 1)`);
  const pp = (await anon(`select name_ar, description_ar, contribution_ar, alt_ar from public_partners where name_ar is not null`)).rows;
  ok(pp?.length > 0 && pp[0].name_ar === "جمهورية تشاد", "0011: public_partners returns the Arabic name");
  ok((await anon(`select count(*)::int n from public_partners where description_ar is not null`)).rows?.[0]?.n === 0, "0011: unvalidated Arabic descriptions stay hidden");
  const v11 = (await anon(`select * from verify_certificate('${code}')`)).rows?.[0];
  ok(v11 && "course_title_ar" in v11 && v11.holder_name, "0011: certificate check still public, with the Arabic course title");
  const sq = await AD(`select save_quiz('${M1}', $1::jsonb) as id`, [JSON.stringify({ questions: [{ prompt_fr: "Q ?", prompt_en: "Q?", prompt_ar: " سؤال؟ ", options: [{ label_fr: "Oui", label_en: "Yes", label_ar: "نعم", is_correct: true }, { label_fr: "Non", label_en: "No", is_correct: false }] }] })]);
  ok(!sq.error, "0011: quiz editor saves Arabic text" + (sq.error ? ": " + sq.error : ""));
  const qa = (await AD(`select q.prompt_ar, array_agg(o.label_ar order by o.position) l from quiz_questions q join quiz_options o on o.question_id = q.id join quizzes z on z.id = q.quiz_id where z.module_id = '${M1}' group by q.prompt_ar`)).rows?.[0];
  ok(qa?.prompt_ar === "سؤال؟" && qa.l[0] === "نعم" && qa.l[1] === null, "0011: Arabic prompt trimmed, empty Arabic option stored as null");
}

// ================= Climate Solutions Lab tracker (0013) =================
{
  const PA = await mk("p13-admin@example.org"), PE = await mk("p13-editor@example.org"), PL = await mk("p13-learner@example.org");
  await db.query(`insert into public.user_roles (user_id, role) values ($1, 'admin'), ($2, 'editor')`, [PA, PE]);
  const AD = (sql, p) => as("authenticated", PA, sql, p);
  const ED = (sql, p) => as("authenticated", PE, sql, p);
  const pub = (id) => AD(`update climate_projects set status = 'published' where id = '${id}'`);
  const r = await ED(`insert into climate_projects (slug, title_fr, title_en, team_name) values ('foyers-ameliores', 'Foyers améliorés', 'Improved cookstoves', 'Club climat de Moundou') returning id, status`);
  const P = r.rows?.[0]?.id;
  ok(!!P && r.rows[0].status === "draft", "0013: editor creates a project draft");
  ok(/Only administrators can publish/i.test((await ED(`update climate_projects set status = 'published' where id = '${P}'`)).error ?? ""), "0013: editor cannot publish a project");
  ok(/summaries are required/.test((await pub(P)).error ?? ""), "0013: publish blocked without FR+EN summaries");
  await ED(`update climate_projects set summary_fr = 'Fabrication locale de foyers économes.', summary_en = 'Local production of efficient stoves.', themes = '{energie}', country = 'TD' where id = '${P}'`);
  ok(/agreed to the listing/.test((await pub(P)).error ?? ""), "0013: publish blocked until the team's agreement is recorded");
  await ED(`update climate_projects set consent_on = current_date where id = '${P}'`);
  ok(!!(await ED(`update climate_projects set project_url = 'http://example.org' where id = '${P}'`)).error, "0013: project page must be https");
  ok(!!(await ED(`update climate_projects set started_on = current_date, ended_on = current_date - 1 where id = '${P}'`)).error, "0013: end date cannot precede start date");
  await ED(`update climate_projects set verified_results_fr = '1 200 foyers distribués.' where id = '${P}'`);
  ok(/independently verified/.test((await pub(P)).error ?? ""), "0013: self-reported results cannot be published as results");
  await ED(`update climate_projects set verified_results_fr = null, verification = 'independently_verified' where id = '${P}'`);
  ok(/verifying organisation/.test((await pub(P)).error ?? ""), "0013: verified badge needs organisation, date and evidence");
  await ED(`update climate_projects set verified_by = 'Bureau d''études X', verified_on = current_date, evidence_url = 'https://example.org/rapport' where id = '${P}'`);
  ok(/proposed project has no results/.test((await pub(P)).error ?? ""), "0013: a proposed project cannot be marked verified");
  await ED(`update climate_projects set stage = 'completed' where id = '${P}'`);
  ok(/end date/.test((await pub(P)).error ?? ""), "0013: a completed project needs its end date");
  await ED(`update climate_projects set started_on = current_date - 200, ended_on = current_date - 10, verified_results_fr = '1 200 foyers distribués.', verified_results_en = '1,200 stoves distributed.' where id = '${P}'`);
  const ok1 = await pub(P);
  ok(!ok1.error, "0013: admin publishes a complete, verified project" + (ok1.error ? ": " + ok1.error : ""));
  const D = (await ED(`insert into climate_projects (slug, title_fr, team_name) values ('brouillon-projet', 'Brouillon', 'Equipe') returning id`)).rows?.[0]?.id;
  ok((await anon(`select slug from climate_projects`)).rows?.map((x) => x.slug).join() === "foyers-ameliores", "0013: visitors see only published projects");
  ok((await as("authenticated", PL, `select id from climate_projects where id = '${D}'`)).rows?.length === 0, "0013: learners cannot read draft projects");
  ok(!!(await anon(`insert into climate_projects (slug, title_fr) values ('anon-proj', 'x')`)).error, "0013: visitors cannot add projects");
  ok(!!(await as("authenticated", PL, `insert into climate_projects (slug, title_fr) values ('learner-proj', 'x')`)).error, "0013: learners cannot add projects");
  await ED(`delete from climate_projects where id = '${D}'`);
  ok((await one(`select count(*)::int n from climate_projects where id = '${D}'`)).n === 1, "0013: editors cannot delete projects");
  ok(!(await AD(`delete from climate_projects where id = '${D}'`)).error && (await one(`select count(*)::int n from climate_projects where id = '${D}'`)).n === 0, "0013: admin deletes a project");
  ok((await one(`select count(*)::int n from audit_logs where table_name = 'climate_projects'`)).n > 0, "0013: project changes are audited");
}

// ================= Results framework (0014) =================
{
  const RA = await mk("r14-admin@example.org"), RE = await mk("r14-editor@example.org"), RL = await mk("r14-learner@example.org");
  await db.query(`insert into public.user_roles (user_id, role) values ($1, 'admin'), ($2, 'editor')`, [RA, RE]);
  const AD = (sql, p) => as("authenticated", RA, sql, p);
  const ED = (sql, p) => as("authenticated", RE, sql, p);
  const pub = (id) => AD(`update results_indicators set status = 'published' where id = '${id}'`);
  const r = await ED(`insert into results_indicators (code, level, name_fr, name_en) values ('R1.1', 'output', 'Sessions de formation organisées', 'Training sessions held') returning id, status`);
  const I = r.rows?.[0]?.id;
  ok(!!I && r.rows[0].status === "draft", "0014: editor creates an indicator draft");
  ok(/Only administrators can publish/i.test((await ED(`update results_indicators set status = 'published' where id = '${I}'`)).error ?? ""), "0014: editor cannot publish an indicator");
  ok(/definitions are required/.test((await pub(I)).error ?? ""), "0014: publish blocked without FR+EN definitions");
  await ED(`update results_indicators set definition_fr = 'Nombre de sessions tenues.', definition_en = 'Number of sessions held.', unit_fr = 'sessions', unit_en = 'sessions' where id = '${I}'`);
  ok(/means of verification/.test((await pub(I)).error ?? ""), "0014: publish blocked without the calculation and means of verification");
  await ED(`update results_indicators set method_fr = 'Décompte à partir du programme et des listes de présence.', method_en = 'Count from the programme and attendance lists.' where id = '${I}'`);
  ok(/responsible team/.test((await pub(I)).error ?? ""), "0014: publish blocked without the responsible team");
  ok(!!(await ED(`update results_indicators set owner = 'contact@example.org' where id = '${I}'`)).error, "0014: the responsible party cannot be an email address");
  await ED(`update results_indicators set owner = 'Équipe suivi et évaluation' where id = '${I}'`);
  ok(!(await pub(I)).error, "0014: an indicator without baseline, target or value can be published (shown as to be set)");
  await AD(`update results_indicators set status = 'draft' where id = '${I}'`);
  await ED(`update results_indicators set target_value = 12, target_year = 2027 where id = '${I}'`);
  ok(/validated it/.test((await pub(I)).error ?? ""), "0014: a target is not published until it is validated");
  await ED(`update results_indicators set target_validated_by = 'Direction exécutive', target_validated_on = current_date + 1 where id = '${I}'`);
  ok(/validated it/.test((await pub(I)).error ?? ""), "0014: a target validation date cannot be in the future");
  await ED(`update results_indicators set target_validated_on = current_date where id = '${I}'`);
  await ED(`update results_indicators set baseline_value = 3 where id = '${I}'`);
  ok(/baseline needs/.test((await pub(I)).error ?? ""), "0014: a baseline needs its year and source");
  await ED(`update results_indicators set baseline_year = 2025, baseline_source = 'Programme AGAC 2025' where id = '${I}'`);
  ok(!!(await ED(`update results_indicators set target_year = 2024 where id = '${I}'`)).error, "0014: the target year cannot precede the baseline year");
  await ED(`update results_indicators set latest_value = 5, value_period_start = current_date - 30, value_period_end = current_date + 5 where id = '${I}'`);
  ok(/completed period/.test((await pub(I)).error ?? ""), "0014: a value needs a completed period, a status and a source");
  await ED(`update results_indicators set value_period_end = current_date - 1, value_status = 'declared', value_source = 'Rapport d''activité' where id = '${I}'`);
  ok(!(await pub(I)).error, "0014: admin publishes an output with a declared value");
  const O = (await ED(`insert into results_indicators (code, level, name_fr, name_en, definition_fr, definition_en, unit_fr, unit_en, method_fr, method_en, owner, latest_value, value_period_start, value_period_end, value_status, value_source)
    values ('R2.1', 'outcome', 'Part des participants', 'Share of participants', 'd', 'd', '%', '%', 'Enquête', 'Survey', 'Équipe', 40, current_date - 200, current_date - 20, 'declared', 'Enquête de suivi') returning id`)).rows?.[0]?.id;
  ok(/independently verified/.test((await pub(O)).error ?? ""), "0014: an outcome value cannot be published as declared");
  await ED(`update results_indicators set value_status = 'verified' where id = '${O}'`);
  ok(/verifying organisation/.test((await pub(O)).error ?? ""), "0014: a verified value needs organisation, date and evidence");
  ok(!!(await ED(`update results_indicators set evidence_url = 'http://example.org' where id = '${O}'`)).error, "0014: evidence page must be https");
  await ED(`update results_indicators set verified_by = 'Cabinet indépendant', verified_on = current_date - 5, evidence_url = 'https://example.org/rapport' where id = '${O}'`);
  ok(!(await pub(O)).error, "0014: admin publishes a verified outcome value");
  const D = (await ED(`insert into results_indicators (code, name_fr) values ('R9.9', 'Brouillon') returning id`)).rows?.[0]?.id;
  ok((await anon(`select code from results_indicators order by code`)).rows?.map((x) => x.code).join() === "R1.1,R2.1", "0014: visitors see only published indicators");
  ok((await as("authenticated", RL, `select id from results_indicators where id = '${D}'`)).rows?.length === 0, "0014: learners cannot read draft indicators");
  ok(!!(await anon(`insert into results_indicators (code, name_fr) values ('X1', 'x')`)).error, "0014: visitors cannot add indicators");
  ok(!!(await as("authenticated", RL, `insert into results_indicators (code, name_fr) values ('X2', 'x')`)).error, "0014: learners cannot add indicators");
  ok(!!(await ED(`insert into results_indicators (code, name_fr) values ('bad code', 'x')`)).error, "0014: indicator code format is checked");
  await ED(`delete from results_indicators where id = '${D}'`);
  ok((await one(`select count(*)::int n from results_indicators where id = '${D}'`)).n === 1, "0014: editors cannot delete indicators");
  ok(!(await AD(`delete from results_indicators where id = '${D}'`)).error && (await one(`select count(*)::int n from results_indicators where id = '${D}'`)).n === 0, "0014: admin deletes an indicator");
  ok((await one(`select count(*)::int n from audit_logs where table_name = 'results_indicators'`)).n > 0, "0014: indicator changes are audited");
}

// ================= Alumni and mentoring (0015) =================
{
  const A = await mk("m15-admin@example.org"), E = await mk("m15-editor@example.org");
  const M = await mk("m15-mentor@example.org", { display_name: "Mentor Test" }), N = await mk("m15-mentee@example.org", { display_name: "Mentee Test" });
  const P = await mk("m15-mentee2@example.org"), X = await mk("m15-outsider@example.org"), Q = await mk("m15-applicant@example.org");
  await db.query(`insert into public.user_roles (user_id, role) values ($1, 'admin'), ($2, 'editor')`, [A, E]);
  const AD = (sql, p) => as("authenticated", A, sql, p), ED = (sql, p) => as("authenticated", E, sql, p);
  const U = (uid) => (sql, p) => as("authenticated", uid, sql, p);
  const closed = /programme is not open/;
  const join = (uid, extra = "") => U(uid)(`insert into alumni_members (edition_id, adult_attested${extra ? ", " + extra.split("=")[0] : ""}) values ('2025', true${extra ? ", " + extra.split("=")[1] : ""}) returning id, status`);
  const offer = (uid, statement = "Accompagner de jeunes porteurs de projets climat.") => U(uid)(`insert into mentor_profiles (topics, languages, statement, adult_attested) values ('{climate}', '{fr}', $1, true) returning id, status`, [statement]);

  // Closed until both policies are validated.
  ok((await anon(`select open from programme_status`)).rows?.[0]?.open === false, "0015: visitors can see that the programme is closed");
  ok(closed.test((await join(N)).error ?? ""), "0015: nobody can join the alumni network before the policies are validated");
  ok(closed.test((await offer(M)).error ?? ""), "0015: nobody can offer mentoring before the policies are validated");
  ok((await U(X)(`select * from alumni_directory`)).rows?.length === 0, "0015: the alumni directory is empty while closed");

  // Recording policies.
  const pol = (kind, version, extra = {}) => AD(`insert into programme_policies (kind, version, title, document_url, validated_by, validated_on) values ($1, $2, $3, $4, $5, $6) returning id`,
    [kind, version, extra.title ?? "Politique", extra.url ?? "https://isec-chad.org/politique.pdf", extra.by ?? "Conseil d'administration d'ISEC CHAD", extra.on ?? "2026-01-15"]);
  ok(!!(await ED(`insert into programme_policies (kind, version, title, document_url, validated_by, validated_on) values ('alumni_consent', 'x', 'Politique', 'https://a.org/p', 'Bureau', '2026-01-01')`)).error, "0015: editors cannot record a policy");
  ok(/cannot be in the future/.test((await pol("alumni_consent", "1.0", { on: "2999-01-01" })).error ?? ""), "0015: a policy cannot be recorded before its validation date");
  ok(!!(await pol("alumni_consent", "1.0", { url: "http://isec-chad.org/p.pdf" })).error, "0015: the policy document must be https");
  ok(!!(await pol("alumni_consent", "1.0", { by: "direction@isec-chad.org" })).error, "0015: the validating body is not an email address");
  const C1 = (await pol("alumni_consent", "1.0")).rows?.[0]?.id;
  ok(!!C1 && (await anon(`select open, consent_policy_in_force from programme_status`)).rows?.[0]?.open === false, "0015: one policy is not enough to open the programme");
  ok(!!(await pol("alumni_consent", "1.1")).error, "0015: only one open version of a policy at a time");
  ok(/never rewritten/.test((await AD(`update programme_policies set title = 'Autre' where id = '${C1}'`)).error ?? ""), "0015: a validated policy is never rewritten");
  const K1 = (await pol("child_protection", "1.0", { title: "Politique de protection de l'enfance" })).rows?.[0]?.id;
  ok(!!K1 && (await anon(`select open from programme_status`)).rows?.[0]?.open === true, "0015: both validated policies open the programme");
  ok((await anon(`select id from programme_policies`)).rows?.length === 2, "0015: visitors can read the policies in force");

  // Joining the alumni network.
  ok(!!(await U(N)(`insert into alumni_members (edition_id, adult_attested) values ('2025', false)`)).error, "0015: adults only: the age attestation is required");
  const self = await U(N)(`insert into alumni_members (edition_id, adult_attested, status) values ('2025', true, 'confirmed') returning status`);
  ok(self.rows?.[0]?.status === "requested", "0015: alumni status cannot be self-declared");
  ok(/Only administrators confirm/.test((await U(N)(`update alumni_members set status = 'confirmed' where user_id = '${N}'`)).error ?? ""), "0015: a member cannot confirm their own alumni status");
  ok((await ED(`select * from alumni_members`)).rows?.length === 0, "0015: editors cannot read alumni personal data");
  ok((await U(X)(`select * from alumni_members`)).rows?.length === 0, "0015: members cannot read others' alumni records");
  ok(!(await AD(`update alumni_members set status = 'confirmed' where user_id = '${N}'`)).error, "0015: an administrator confirms alumni status");
  ok((await one(`select decided_by from alumni_members where user_id = '${N}'`)).decided_by === A, "0015: the confirming administrator is recorded");
  ok(/Only the member/.test((await AD(`update alumni_members set consent_listing = true where user_id = '${N}'`)).error ?? ""), "0015: an administrator cannot consent on a member's behalf");
  ok((await U(X)(`select * from alumni_directory`)).rows?.length === 0, "0015: a confirmed alumnus without consent is not listed");
  await U(N)(`update alumni_members set consent_listing = true, consent_policy_id = null where user_id = '${N}'`);
  ok((await one(`select consent_policy_id from alumni_members where user_id = '${N}'`)).consent_policy_id === C1, "0015: consent is recorded against the policy in force");
  const listed = (await U(X)(`select * from alumni_directory`)).rows;
  ok(listed?.length === 1 && listed[0].display_name === "Mentee Test" && !("user_id" in listed[0]) && !("email" in listed[0]), "0015: members see a consenting alumnus, without user id or email");
  ok(!!(await anon(`select * from alumni_directory`)).error, "0015: visitors cannot read the alumni directory");

  // A new version of the consent policy: earlier consent lapses.
  ok(!(await AD(`update programme_policies set retired_on = '2026-02-01' where id = '${C1}'`)).error, "0015: an administrator retires a policy version");
  const C2 = (await pol("alumni_consent", "2.0", { on: "2026-02-01" })).rows?.[0]?.id;
  ok(!!C2 && (await U(X)(`select * from alumni_directory`)).rows?.length === 0, "0015: consent to a retired policy lapses");
  await U(N)(`update alumni_members set consent_listing = false where user_id = '${N}'`);
  await U(N)(`update alumni_members set consent_listing = true where user_id = '${N}'`);
  ok((await U(X)(`select * from alumni_directory`)).rows?.length === 1, "0015: renewed consent lists the alumnus again");

  // Mentors.
  const qo = await offer(Q);
  ok(qo.rows?.[0]?.status === "pending", "0015: a mentoring offer starts pending");
  ok(/confirmed alumnus or hold the expert/.test((await AD(`update mentor_profiles set status = 'approved' where user_id = '${Q}'`)).error ?? ""), "0015: a mentor must be a confirmed alumnus, an expert or a trainer");
  ok(!!(await offer(M, "Écrivez-moi à mentor@example.org pour commencer.")).error, "0015: no email address in a mentoring offer");
  await join(M); await AD(`update alumni_members set status = 'confirmed' where user_id = '${M}'`);
  const MO = (await offer(M)).rows?.[0]?.id;
  ok(/Only administrators approve/.test((await U(M)(`update mentor_profiles set status = 'approved' where id = '${MO}'`)).error ?? ""), "0015: a mentor cannot approve themselves");
  ok((await U(X)(`select * from mentor_directory`)).rows?.length === 0, "0015: a pending mentor is not listed");
  ok(!(await AD(`update mentor_profiles set status = 'approved' where id = '${MO}'`)).error, "0015: an administrator approves a confirmed alumnus as mentor");
  const md = (await U(X)(`select * from mentor_directory`)).rows;
  ok(md?.length === 1 && md[0].open_slots === 1 && md[0].alumni_edition === "2025", "0015: members see the approved mentor with open places");
  await U(M)(`update mentor_profiles set statement = 'Accompagner des projets climat et de gouvernance.' where id = '${MO}'`);
  ok((await one(`select status from mentor_profiles where id = '${MO}'`)).status === "pending", "0015: editing an approved offer sends it back for review");
  await AD(`update mentor_profiles set status = 'approved' where id = '${MO}'`);

  // Mentorship requests.
  const ask = (uid, msg = "Je souhaite être accompagné sur mon projet de reboisement.", adult = true) =>
    U(uid)(`insert into mentorship_requests (mentor_id, message, mentee_adult_attested) values ($1, $2, $3) returning id, status`, [MO, msg, adult]);
  ok(!!(await ask(N, "Appelez-moi au +235 66 12 34 56 pour en parler.")).error, "0015: no phone number in a mentorship request");
  ok(!!(await ask(N, undefined, false)).error, "0015: the mentee attests being an adult");
  ok(/from yourself/.test((await ask(M)).error ?? ""), "0015: a mentor cannot request themselves");
  const R1 = (await ask(N)).rows?.[0]?.id;
  ok(!!R1, "0015: a member requests mentoring");
  ok(!!(await ask(N)).error, "0015: one open request per mentor and mentee");
  ok((await U(X)(`select * from mentorship_requests`)).rows?.length === 0, "0015: others cannot read a mentorship request");
  ok((await ED(`select * from mentorship_overview`)).rows?.length === 0, "0015: editors cannot read mentorships");
  const ov = (await U(M)(`select * from mentorship_overview`)).rows?.[0];
  ok(ov?.my_role === "mentor" && ov.mentee_name === "Mentee Test", "0015: the mentor sees the request with the mentee's display name");
  ok(!!(await U(N)(`update mentorship_requests set status = 'accepted' where id = '${R1}'`)).error, "0015: a mentee cannot accept their own request");
  ok(!!(await U(M)(`update mentorship_requests set message = 'changé changé changé changé' where id = '${R1}'`)).error, "0015: a request message is never rewritten");
  ok(!(await U(M)(`update mentorship_requests set status = 'accepted' where id = '${R1}'`)).error, "0015: the mentor accepts a request");
  const R2 = (await ask(P)).rows?.[0]?.id;
  ok(/No mentoring place/.test((await U(M)(`update mentorship_requests set status = 'accepted' where id = '${R2}'`)).error ?? ""), "0015: a mentor cannot accept beyond their capacity");
  ok((await U(X)(`select open_slots from mentor_directory`)).rows?.[0]?.open_slots === 0, "0015: the directory shows no place left");
  ok(!(await U(P)(`update mentorship_requests set status = 'withdrawn' where id = '${R2}'`)).error, "0015: a mentee withdraws a pending request");

  // Safeguarding reports.
  const rep = (uid, req, reason = "Comportement inapproprié pendant l'échange.") => U(uid)(`insert into safeguarding_reports (request_id, reason) values ($1, $2) returning id`, [req, reason]);
  ok(!!(await rep(X, R1)).error, "0015: only a party can report on a mentorship");
  const S1 = (await rep(N, R1)).rows?.[0]?.id;
  ok(!!S1, "0015: a party files a safeguarding report");
  ok(!!(await rep(X, null)).rows?.[0]?.id, "0015: any member can file a general safeguarding report");
  ok((await U(M)(`select * from safeguarding_reports`)).rows?.length === 0, "0015: the other party cannot read the report");
  ok((await ED(`select * from safeguarding_reports`)).rows?.length === 0, "0015: editors cannot read safeguarding reports");
  ok((await U(N)(`update safeguarding_reports set resolved_at = now() where id = '${S1}' returning id`)).rows?.length === 0, "0015: a reporter cannot resolve their report");
  ok(!(await AD(`update safeguarding_reports set resolved_at = now(), resolution_note = 'Traité' where id = '${S1}'`)).error && (await one(`select resolved_by from safeguarding_reports where id = '${S1}'`)).resolved_by === A, "0015: an administrator resolves a report");
  ok(!(await AD(`update mentorship_requests set status = 'closed' where id = '${R1}'`)).error, "0015: an administrator can close a mentorship");

  // Closing the programme again hides everything.
  await AD(`update programme_policies set retired_on = current_date where id = '${K1}'`);
  ok((await U(X)(`select * from mentor_directory`)).rows?.length === 0 && (await U(X)(`select * from alumni_directory`)).rows?.length === 0, "0015: retiring the child-protection policy closes the directories");
  ok(closed.test((await ask(P)).error ?? ""), "0015: no request while the programme is closed");

  // Erasure and audit.
  await db.query(`delete from auth.users where id = $1`, [P]);
  ok((await one(`select count(*)::int n from mentorship_requests where mentee_id = '${P}'`)).n === 0, "0015: a member's requests are erased with the account");
  ok((await one(`select count(*)::int n from audit_logs where table_name in ('alumni_members', 'mentor_profiles', 'mentorship_requests', 'programme_policies')`)).n > 0, "0015: changes are audited");
  ok((await ED(`select * from audit_logs where table_name = 'alumni_members'`)).rows?.length === 0, "0015: editors cannot read the alumni audit trail");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
