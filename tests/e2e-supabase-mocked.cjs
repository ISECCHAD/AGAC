// UI contract tests for Supabase mode. The Supabase API is MOCKED here (route
// interception): this checks how the UI handles real response shapes, auth
// states and server refusals. Server-side security is covered by test-db.mjs.
const { chromium } = require('playwright');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const SB = 'http://mock.supabase.test';
const U = process.env.E2E_URL || 'http://localhost:4174';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (sub, email) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, email, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const USERS = {
  'admin@agac.test': { id: '00000000-0000-4000-8000-000000000001', pw: 'correct-horse-1', roles: ['learner', 'admin'], name: 'Ada Admin' },
  'editor@agac.test': { id: '00000000-0000-4000-8000-000000000002', pw: 'correct-horse-2', roles: ['learner', 'editor'], name: 'Eli Editor' },
  'learner@agac.test': { id: '00000000-0000-4000-8000-000000000003', pw: 'correct-horse-3', roles: ['learner'], name: 'Léa Learner' },
};
const byId = (id) => Object.entries(USERS).find(([, u]) => u.id === id);
const user = (email, u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email, email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' });

const P = (i, slug, fr, en, status = 'published') => ({ id: `10000000-0000-4000-8000-00000000000${i}`, slug, name_fr: fr, name_en: en, short_name: null, website: null, website_verified: false,
  description_fr: null, description_en: null, description_validated: false, status, updated_at: '2026-12-12T00:00:00Z', logo_id: 'm' + i,
  media_assets: { storage_path: '/partners/sei.png', usage_permission: 'to_confirm' }, partner_internal: status === 'published' ? null : { admin_note: 'internal note' },
  partner_editions: [{ edition_id: '2025', categories: [], contribution_fr: null, contribution_en: null, contribution_documented: false, display_order: i, partner_evidence: null }] });
const FULL = [P(1, 'sei', 'SEI', 'SEI'), P(2, 'pnud', 'PNUD', 'UNDP'), P(3, 'brouillon', 'Brouillon', 'Draft', 'pending_validation')];
const PUBLIC = FULL.filter((p) => p.status === 'published').map((p) => ({ id: p.id, slug: p.slug, name_fr: p.name_fr, name_en: p.name_en, short_name: null, website: null,
  description_fr: null, description_en: null, logo_path: p.media_assets.storage_path, alt_fr: null, alt_en: null, edition_id: '2025', display_order: 1, contribution_documented: false, categories: [], contribution_fr: null, contribution_en: null }));

// Editorial content (in-memory, mutated by the tests)
const A = (id, group, locale, slug, title, status, body) => ({ id, translation_group: group, locale, slug, title, summary: 'Résumé ' + title, body, category: 'research', tags: ['sahel'], byline: 'Équipe AGAC', featured: false, status, published_at: status === 'published' ? '2026-12-01T10:00:00Z' : null, updated_at: '2026-12-01T10:00:00Z' });
const ARTICLES = [
  A('a1', 'g1', 'fr', 'analyse-sahel', 'Analyse Sahel', 'published', '## Contexte\n\nTexte **important** avec [lien](https://example.org).\n\n- un\n- deux'),
  A('a2', 'g1', 'en', 'sahel-analysis', 'Sahel analysis', 'published', '## Context\n\nBody.'),
  A('a3', 'g2', 'en', 'english-only', 'English only piece', 'published', 'Only in English.'),
  A('a4', 'g3', 'fr', 'brouillon-secret', 'Brouillon secret', 'draft', 'wip'),
];
const PUBS = [
  { id: 'p1', slug: 'rapport-lac-tchad', title: 'Rapport Lac Tchad', authors: ['Doe, J.'], publisher: 'Institut X', published_on: '2025-06-01', url: 'https://example.org/r.pdf', language: 'fr', doc_type: 'report', themes: ['adaptation'], geographies: ['TD'], abstract_fr: 'Résumé du rapport.', abstract_en: null, references_text: null, agac_produced: false, status: 'published', updated_at: '2026-12-01' },
  { id: 'p2', slug: 'policy-brief-water', title: 'Water policy brief', authors: ['Roe, R.'], publisher: 'Think tank Y', published_on: '2024-02-01', url: null, language: 'en', doc_type: 'policy_brief', themes: ['eau'], geographies: ['sahel'], abstract_fr: null, abstract_en: 'Brief.', references_text: null, agac_produced: true, status: 'published', updated_at: '2026-12-01' },
  { id: 'p3', slug: 'incomplet', title: 'Document incomplet', authors: [], publisher: null, published_on: null, url: null, language: 'fr', doc_type: 'report', themes: [], geographies: [], abstract_fr: null, abstract_en: null, references_text: null, agac_produced: false, status: 'pending_validation', updated_at: '2026-12-01' },
];
const RPC = [];
const MOD = (id, course_id, position, fr, en) => ({ id, course_id, position, title_fr: fr, title_en: en, body_fr: '## ' + fr + '\n\nContenu du module.', body_en: '## ' + en + '\n\nModule content.', resource_url: null, duration_minutes: 45 });
const COURSE = (id, slug, fr, en, status, extra = {}) => ({ id, slug, title_fr: fr, title_en: en, summary_fr: 'Résumé ' + fr, summary_en: 'Summary ' + en, description_fr: 'Description **riche**.', description_en: 'Rich **description**.',
  prerequisites_fr: null, prerequisites_en: null, level: 'introductory', format: 'self_paced', duration_hours: 6, languages: ['fr'], themes: ['gouvernance'], enrolment_open: true, external_url: null, status, published_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01', ...extra });
const COURSES = [
  COURSE('c1', 'gouvernance-climatique', 'Gouvernance climatique', 'Climate governance', 'published'),
  COURSE('c2', 'adaptation-avancee', 'Adaptation avancée', '', 'pending_validation', { level: 'advanced', summary_en: null }),
];
COURSES.push(COURSE('c3', 'climat-et-eau', 'Climat et eau', 'Climate and water', 'published', { certificate_enabled: true }));
const MODULES = [MOD('m1', 'c1', 1, 'Introduction', 'Introduction'), MOD('m2', 'c1', 2, 'Les acteurs', 'The actors'), MOD('m3', 'c3', 1, "Le cycle de l'eau", 'The water cycle')];
// Quizzes: public part (no key) + answer key kept apart, like the database
const QUIZZES = [{ id: 'q1', module_id: 'm3', pass_mark: 70, max_attempts: 2, quiz_questions: [
  { id: 'qq1', position: 1, prompt_fr: 'Quel lac borde N\'Djamena au nord ?', prompt_en: 'Which lake lies north of N\'Djamena?', multiple: false, quiz_options: [
    { id: 'o1', position: 1, label_fr: 'Le lac Tchad', label_en: 'Lake Chad' }, { id: 'o2', position: 2, label_fr: 'Le lac Victoria', label_en: 'Lake Victoria' }] }] }];
const KEYS = { o1: true, o2: false };
const ATTEMPTS = []; const CERTS = [];
const ENROL = []; const PROGRESS = [];
// ── Phase 5: Connect (directory view, communities, posts, reports)
const DIR = [
  { id: 'd1', display_name: 'Amina Experte', headline: 'Juriste en droit de l\'environnement', organisation: 'Institut Z', country_code: 'TD', bio: 'Dix ans de plaidoyer climatique.', expertise: ['gouvernance'], languages: ['fr', 'ar'], verified_expert: true, public_roles: ['expert'], visibility: 'public' },
  { id: 'd2', display_name: 'Moussa Membre', headline: 'Étudiant', organisation: null, country_code: 'NE', bio: null, expertise: ['eau'], languages: ['fr'], verified_expert: false, public_roles: [], visibility: 'members' },
];
const COMMS = [
  { id: 'k1', slug: 'gouvernance-locale', name_fr: 'Gouvernance locale', name_en: 'Local governance', description_fr: 'Échanges sur la gouvernance climatique locale.', description_en: 'Discussions on local climate governance.', theme: 'gouvernance', status: 'published', updated_at: '2026-12-01' },
  { id: 'k2', slug: 'communaute-brouillon', name_fr: 'Communauté brouillon', name_en: 'Draft community', description_fr: 'En préparation.', description_en: null, theme: null, status: 'pending_validation', updated_at: '2026-12-01' },
];
const EDITOR_ID = '00000000-0000-4000-8000-000000000002';
const MEMBERS = [{ community_id: 'k1', user_id: EDITOR_ID, role: 'member', joined_at: '2026-12-01T00:00:00Z' }];
const POSTS = [{ id: 'q1', community_id: 'k1', author_id: EDITOR_ID, body: 'Bienvenue à toutes et à tous !', created_at: '2026-12-02T09:00:00Z', edited_at: null, hidden: false, hidden_reason: null }];
const REPORTS = [];
// ── Phase 6: opportunities, saved items, assistant
const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
const OPP = (id, slug, fr, en, status, extra = {}) => ({ id, slug, kind: 'scholarship', title_fr: fr, title_en: en, summary_fr: 'Résumé ' + fr, summary_en: 'Summary ' + en,
  eligibility_fr: 'Être âgé·e de **18 à 30 ans**.', eligibility_en: 'Be **18 to 30** years old.', organiser: 'Fondation Exemple', official_url: 'https://example.org/' + slug,
  deadline: iso(40), rolling: false, geographies: ['TD', 'sahel'], themes: ['eau'], languages: ['fr'], source_checked_on: iso(-2), status, published_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01', ...extra });
const OPPS = [
  OPP('o1', 'bourse-hydrologie', 'Bourse hydrologie', 'Hydrology scholarship', 'published'),
  OPP('o2', 'prix-clos', 'Prix clos', 'Closed award', 'published', { kind: 'award', deadline: iso(-10) }),
  OPP('o3', 'appel-en-revue', 'Appel en revue', 'Call under review', 'pending_validation', { summary_en: null, source_checked_on: null }),
];
const SAVED = []; const ASKED = [];
// ── Lot 5: Climate Solutions Lab tracker
const PRJ = (id, slug, fr, en, status, extra = {}) => ({ id, slug, title_fr: fr, title_en: en, title_ar: null, summary_fr: 'Résumé ' + fr, summary_en: 'Summary ' + en, summary_ar: null,
  team_name: 'Club climat de Moundou', project_url: null, country: 'TD', location: 'Moundou', themes: ['attenuation'], stage: 'active', started_on: '2026-03-01', ended_on: null,
  expected_outcomes_fr: 'Former 40 jeunes.', expected_outcomes_en: 'Train 40 young people.', expected_outcomes_ar: null, verification: 'self_reported', verified_by: null, verified_on: null, evidence_url: null,
  verified_results_fr: null, verified_results_en: null, verified_results_ar: null, consent_on: '2026-11-02', status, published_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01', ...extra });
const PROJECTS = [
  PRJ('p1', 'foyers-ameliores', 'Foyers améliorés', 'Improved cookstoves', 'published', { stage: 'completed', ended_on: '2026-10-30', verification: 'independently_verified',
    verified_by: 'Bureau Exemple', verified_on: '2026-11-20', evidence_url: 'https://example.org/rapport-foyers', verified_results_fr: '310 foyers en service.', verified_results_en: '310 stoves in use.' }),
  PRJ('p2', 'jardins-scolaires', 'Jardins scolaires', 'School gardens', 'published', { themes: ['agriculture'], verified_results_fr: 'Chiffre non vérifié 999.' }),
  PRJ('p3', 'drapeau-sans-preuve', 'Reboisement sans preuve', 'Reforestation without evidence', 'published', { stage: 'completed', ended_on: '2026-09-01', verification: 'independently_verified', verified_by: 'Org', verified_on: '2026-10-01', evidence_url: null, verified_results_fr: 'Chiffre sans preuve 777.' }),
  PRJ('p4', 'projet-en-revue', 'Projet en revue', 'Project under review', 'pending_validation', { stage: 'proposed', consent_on: null, summary_en: null }),
];
const PRJ_SELECTS = [];
// ── Lot 7: results framework
const IND = (id, code, level, fr, en, status, extra = {}) => ({ id, code, level, display_order: 0, name_fr: fr, name_en: en, name_ar: null,
  definition_fr: 'Définition ' + fr, definition_en: 'Definition ' + en, definition_ar: null, unit_fr: 'sessions', unit_en: 'sessions', unit_ar: null,
  method_fr: 'Décompte à partir des listes de présence.', method_en: 'Count from attendance lists.', method_ar: null, data_source: 'Listes de présence', frequency: 'per_edition', owner: 'Équipe suivi et évaluation',
  baseline_value: null, baseline_year: null, baseline_source: null, target_value: null, target_year: null, target_validated_by: null, target_validated_on: null,
  latest_value: null, value_period_start: null, value_period_end: null, value_status: null, value_source: null, verified_by: null, verified_on: null, evidence_url: null,
  status, published_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01', ...extra });
const INDICATORS = [
  IND('i1', 'R1.1', 'output', 'Sessions de formation tenues', 'Training sessions held', 'published', { target_value: 12, target_year: 2027, target_validated_by: 'Direction exécutive ISEC CHAD', target_validated_on: '2026-11-15',
    latest_value: 8, value_period_start: '2025-10-01', value_period_end: '2025-12-31', value_status: 'declared', value_source: "Rapport d'activité 2025" }),
  IND('i2', 'R1.2', 'output', 'Ressources publiées', 'Resources published', 'published', { target_value: 50, target_year: 2027 }),
  IND('i3', 'R2.1', 'outcome', 'Participants appliquant une compétence', 'Participants applying a skill', 'published', { unit_fr: '%', unit_en: '%', latest_value: 64, value_period_end: '2026-06-30', value_status: 'declared', value_source: 'Enquête 2026' }),
  IND('i4', 'R2.2', 'outcome', 'Projets de jeunes lancés', 'Youth projects started', 'published', { unit_fr: 'projets', unit_en: 'projects', latest_value: 9, value_period_start: '2026-01-01', value_period_end: '2026-06-30', value_status: 'verified', value_source: 'Suivi des projets',
    verified_by: 'Cabinet Exemple', verified_on: '2026-09-10', evidence_url: 'https://example.org/evaluation' }),
  IND('i5', 'R9.1', 'impact', 'Indicateur en revue', 'Indicator under review', 'pending_validation', { definition_en: null, owner: null }),
];
// ── Lot 8: alumni and mentoring (closed until both policies are recorded)
const MENTOR_USER = '00000000-0000-4000-8000-000000000009';
const NAMES = { [MENTOR_USER]: 'Mentor Fixture' };
const POLICIES = []; const ALUMNI = []; const REQUESTS = []; const SG_REPORTS = [];
const MENTORS = [{ id: 'mp1', user_id: MENTOR_USER, topics: ['gouvernance'], languages: ['fr'], statement: 'Accompagner de jeunes porteurs de projets de gouvernance climatique.', capacity: 2, status: 'approved', commitment_policy_id: null, committed_at: null, decided_at: null, created_at: '2026-12-01' }];
const TODAY = new Date().toISOString().slice(0, 10);
const policyNow = (k) => POLICIES.filter((p) => p.kind === k && p.validated_on <= TODAY && (!p.retired_on || p.retired_on > TODAY)).sort((a, b) => b.validated_on.localeCompare(a.validated_on))[0];
const programmeOpen = () => !!policyNow('alumni_consent') && !!policyNow('child_protection');
const nameOf = (id) => byId(id)?.[1].name ?? NAMES[id] ?? null;
// Minimal PostgREST filter: col=eq.value (other operators ignored).
const filt = (arr, url) => arr.filter((r) => [...url.searchParams].every(([k, v]) => !v.startsWith('eq.') || String(r[k]) === v.slice(3)));

async function mock(page, log) {
  await page.route(SB + '/**', async (route) => {
    const req = route.request(); const url = new URL(req.url()); const path = url.pathname; const method = req.method();
    const auth = req.headers()['authorization'] || '';
    const sub = auth.startsWith('Bearer ') && auth.split('.').length === 3 ? JSON.parse(Buffer.from(auth.split('.')[1], 'base64url').toString()).sub : null;
    const me = sub && byId(sub);
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    const wantsObject = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    const rows = (arr) => json(200, wantsObject ? arr[0] : arr);
    log.push(`${method} ${path}${url.search}`);

    if (path === '/auth/v1/token') {
      const body = JSON.parse(req.postData() || '{}'); const u = USERS[body.email];
      if (!u || u.pw !== body.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return json(200, { access_token: jwt(u.id, body.email), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r-' + u.id, user: user(body.email, u) });
    }
    if (path === '/auth/v1/user') return me ? json(200, user(me[0], me[1])) : json(401, { msg: 'no session' });
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204 });
    if (path === '/auth/v1/signup') return json(200, { id: 'new', email: 'new@agac.test', aud: 'authenticated', role: '', user_metadata: {}, app_metadata: {}, created_at: '2026-01-01' });
    if (path === '/auth/v1/recover' || path === '/auth/v1/otp') return json(200, {});

    if (path === '/rest/v1/public_partners') return rows(PUBLIC);
    if (path === '/rest/v1/profiles') {
      if (!me) return rows([]);
      const inIds = url.searchParams.get('id');
      const lot8 = (id) => ALUMNI.some((a) => a.user_id === id) || MENTORS.some((m) => m.user_id === id);
      if (method === 'GET' && inIds?.startsWith('in.') && me[1].roles.includes('admin') && inIds.slice(4, -1).split(',').every(lot8)) return rows(inIds.slice(4, -1).split(',').map((id) => ({ id, display_name: nameOf(id) })).filter((r) => r.display_name));
      if (method === 'PATCH') { const patch = JSON.parse(req.postData()); log.push('PROFILE ' + JSON.stringify(patch)); return rows([{ id: me[1].id, preferred_locale: 'fr', country_code: null, bio: null, visibility: 'private', consent_directory: false, consent_messaging: false, display_name: me[1].name, ...patch }]); }
      return rows([{ id: me[1].id, display_name: me[1].name, preferred_locale: 'fr', country_code: null, bio: null, visibility: 'private', consent_directory: false, consent_messaging: false, created_at: '2026-01-01T00:00:00Z' }]);
    }
    if (path === '/rest/v1/user_roles') return rows(me ? me[1].roles.map((role) => ({ role, user_id: me[1].id })) : []);
    if (path === '/rest/v1/partners') {
      const staff = me && me[1].roles.some((r) => r === 'admin' || r === 'editor');
      if (method === 'GET') return rows(staff ? FULL : FULL.filter((p) => p.status === 'published'));
      if (method === 'PATCH') {
        const body = JSON.parse(req.postData());
        if (body.status === 'published' && !me[1].roles.includes('admin')) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        return route.fulfill({ status: 204 });
      }
    }
    for (const [table, store] of [['articles', ARTICLES], ['publications', PUBS]]) {
      if (path !== '/rest/v1/' + table) continue;
      const staff = me && me[1].roles.some((r) => r === 'admin' || r === 'editor');
      const visible = staff ? store : store.filter((r) => r.status === 'published');
      if (method === 'GET') return rows(filt(visible, url));
      if (!staff) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
      if (method === 'POST') { const body = JSON.parse(req.postData()); const row = { id: 'n' + store.length, translation_group: 'gn' + store.length, updated_at: '2026-12-12', ...body }; store.unshift(row); log.push('INSERT ' + table + ' ' + JSON.stringify(body)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') {
        const body = JSON.parse(req.postData()); const target = filt(store, url);
        if (body.status === 'published' && !me[1].roles.includes('admin')) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        if (body.status === 'published' && table === 'publications' && target.some((r) => !r.authors.length)) return json(400, { code: 'P0001', message: 'Cannot publish: at least one author is required' });
        target.forEach((r) => Object.assign(r, body)); log.push('PATCH ' + table + ' ' + JSON.stringify(body)); return route.fulfill({ status: 204 });
      }
      if (method === 'DELETE') { if (!me[1].roles.includes('admin')) return json(403, { message: 'denied' }); filt(store, url).forEach((r) => store.splice(store.indexOf(r), 1)); return route.fulfill({ status: 204 }); }
    }
    const isStaff = me && me[1].roles.some((r) => r === 'admin' || r === 'editor');
    const isAdmin = me && me[1].roles.includes('admin');
    const withMods = (c) => ({ certificate_enabled: false, ...c, course_modules: MODULES.filter((m) => m.course_id === c.id).map((m) => ({ ...m, quizzes: QUIZZES.find((q) => q.module_id === m.id) ?? null })) });
    if (path === '/rest/v1/courses') {
      const vis = isStaff ? COURSES : COURSES.filter((c) => c.status === 'published');
      if (method === 'GET') return rows(filt(vis, url).map(withMods));
      if (!isStaff) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
      if (method === 'POST') { const body = JSON.parse(req.postData()); const row = { ...COURSE('c' + (COURSES.length + 1), '', '', '', 'draft'), enrolment_open: false, ...body }; COURSES.unshift(row); log.push('INSERT courses ' + JSON.stringify(body)); return json(201, wantsObject ? { id: row.id } : [{ id: row.id }]); }
      if (method === 'PATCH') {
        const body = JSON.parse(req.postData()); const target = filt(COURSES, url);
        if (body.status === 'published' && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        if (body.status === 'published' && target.some((c) => !MODULES.some((m) => m.course_id === c.id))) return json(400, { code: 'P0001', message: 'Cannot publish: the course needs at least one module' });
        if (body.certificate_enabled === true && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can enable certificates' });
        if (body.certificate_enabled === true && target.some((c) => MODULES.some((m) => m.course_id === c.id && !QUIZZES.some((q) => q.module_id === m.id)))) return json(400, { code: 'P0001', message: 'Cannot enable certificates: every module needs a quiz with an answer key' });
        target.forEach((c) => Object.assign(c, body)); log.push('PATCH courses ' + JSON.stringify(body)); return route.fulfill({ status: 204 });
      }
    }
    if (path === '/rest/v1/course_modules') {
      if (!isStaff) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
      if (method === 'POST') { const body = JSON.parse(req.postData()); MODULES.push({ id: 'm' + (MODULES.length + 1), ...body }); log.push('INSERT course_modules ' + JSON.stringify(body)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const body = JSON.parse(req.postData()); filt(MODULES, url).forEach((m) => Object.assign(m, body)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { filt(MODULES, url).forEach((m) => MODULES.splice(MODULES.indexOf(m), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/enrolments') {
      if (!me) return json(401, { message: 'JWT required' });
      const mine = ENROL.filter((e) => e.user_id === me[1].id);
      if (method === 'GET') return rows(filt(isAdmin ? ENROL : mine, url).map((e) => { const c = COURSES.find((x) => x.id === e.course_id); return { ...e, courses: c && c.status === 'published' ? { slug: c.slug, title_fr: c.title_fr, title_en: c.title_en, course_modules: MODULES.filter((m) => m.course_id === c.id).map((m) => ({ id: m.id })) } : null }; }));
      if (method === 'POST') { const body = JSON.parse(req.postData()); const c = COURSES.find((x) => x.id === body.course_id);
        if (!c || c.status !== 'published' || !c.enrolment_open || (body.user_id && body.user_id !== me[1].id)) return json(403, { code: '42501', message: 'new row violates row-level security policy for table "enrolments"' });
        ENROL.push({ id: 'e' + ENROL.length, user_id: me[1].id, course_id: c.id, enrolled_at: '2026-12-12T00:00:00Z' }); log.push('ENROL ' + me[0] + ' ' + c.id); return route.fulfill({ status: 201 }); }
      if (method === 'DELETE') { filt(mine, url).forEach((e) => { ENROL.splice(ENROL.indexOf(e), 1); for (const p of PROGRESS.filter((p) => p.user_id === e.user_id && MODULES.find((m) => m.id === p.module_id)?.course_id === e.course_id)) PROGRESS.splice(PROGRESS.indexOf(p), 1); }); log.push('UNENROL ' + url.search); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/module_progress') {
      if (!me) return json(401, { message: 'JWT required' });
      const mine = PROGRESS.filter((p) => p.user_id === me[1].id);
      if (method === 'GET') return rows(filt(isAdmin ? PROGRESS : mine, url));
      if (method === 'POST') { const body = JSON.parse(req.postData()); const m = MODULES.find((x) => x.id === body.module_id);
        if (!m || !ENROL.some((e) => e.user_id === me[1].id && e.course_id === m.course_id)) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
        PROGRESS.push({ user_id: me[1].id, module_id: m.id }); return route.fulfill({ status: 201 }); }
      if (method === 'DELETE') { filt(mine, url).forEach((p) => PROGRESS.splice(PROGRESS.indexOf(p), 1)); return route.fulfill({ status: 204 }); }
    }
    // ── Quizzes and certificates (graded and issued "server-side" here, as in the database)
    if (path === '/rest/v1/quizzes') {
      if (!isStaff) return json(403, { code: '42501', message: 'denied' });
      if (method === 'GET') return rows(filt(QUIZZES, url).map((q) => ({ ...q, quiz_questions: q.quiz_questions.map((qq) => ({ ...qq, quiz_options: qq.quiz_options.map((o) => ({ ...o, quiz_option_keys: { is_correct: !!KEYS[o.id] } })) })) })));
      if (method === 'DELETE') { filt(QUIZZES, url).forEach((q) => QUIZZES.splice(QUIZZES.indexOf(q), 1)); log.push('DELETE quizzes ' + url.search); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/quiz_option_keys') { log.push('KEY READ by ' + (me ? me[0] : 'anon')); return isStaff ? rows([]) : rows([]); }
    if (path === '/rest/v1/rpc/save_quiz') {
      if (!isStaff) return json(400, { code: 'P0001', message: 'Only staff can edit quizzes' });
      const b2 = JSON.parse(req.postData()); log.push('SAVE_QUIZ ' + JSON.stringify(b2));
      const old = QUIZZES.findIndex((q) => q.module_id === b2.p_module_id); if (old >= 0) QUIZZES.splice(old, 1);
      const qid = 'q' + (QUIZZES.length + 10);
      QUIZZES.push({ id: qid, module_id: b2.p_module_id, pass_mark: b2.p_payload.pass_mark, max_attempts: b2.p_payload.max_attempts, quiz_questions: b2.p_payload.questions.map((q, i) => ({ id: qid + 'qq' + i, position: i + 1, prompt_fr: q.prompt_fr, prompt_en: q.prompt_en, multiple: q.multiple,
        quiz_options: q.options.map((o, j) => { const oid = qid + 'o' + i + j; KEYS[oid] = o.is_correct; return { id: oid, position: j + 1, label_fr: o.label_fr, label_en: o.label_en }; }) })) });
      return json(200, qid);
    }
    if (path === '/rest/v1/quiz_attempts') { if (!me) return json(401, { message: 'JWT required' }); return rows(filt(ATTEMPTS.filter((a) => isAdmin || a.user_id === me[1].id), url)); }
    if (path === '/rest/v1/rpc/submit_quiz_attempt') {
      if (!me) return json(401, { message: 'Not signed in' });
      const b2 = JSON.parse(req.postData()); const q = QUIZZES.find((x) => x.id === b2.p_quiz_id); const m = q && MODULES.find((x) => x.id === q.module_id);
      if (!m || !ENROL.some((e) => e.user_id === me[1].id && e.course_id === m.course_id)) return json(400, { code: 'P0001', message: 'Enrol in the course to take this quiz' });
      const mine = ATTEMPTS.filter((a) => a.user_id === me[1].id && a.quiz_id === q.id);
      if (mine.some((a) => a.passed)) return json(400, { code: 'P0001', message: 'Quiz already passed' });
      if (mine.length >= q.max_attempts) return json(400, { code: 'P0001', message: 'No attempts left' });
      const questions = {}; let right = 0;
      for (const qq of q.quiz_questions) { const want = qq.quiz_options.filter((o) => KEYS[o.id]).map((o) => o.id).sort().join(); const got = [...new Set(b2.p_answers[qq.id] ?? [])].sort().join(); questions[qq.id] = want === got; if (want === got) right++; }
      const pct = Math.floor(right * 100 / q.quiz_questions.length); const passed = pct >= q.pass_mark;
      ATTEMPTS.push({ user_id: me[1].id, quiz_id: q.id, score_pct: pct, passed, submitted_at: '2026-12-14T10:00:00Z' }); log.push('ATTEMPT ' + me[0] + ' ' + JSON.stringify(b2.p_answers));
      return json(200, { score_pct: pct, passed, pass_mark: q.pass_mark, attempts_left: q.max_attempts - mine.length - 1, questions });
    }
    if (path === '/rest/v1/rpc/request_certificate') {
      if (!me) return json(401, { message: 'Not signed in' });
      const b2 = JSON.parse(req.postData()); const c = COURSES.find((x) => x.id === b2.p_course_id);
      if (!c?.certificate_enabled) return json(400, { code: 'P0001', message: 'This course does not issue certificates' });
      const missing = MODULES.filter((m) => m.course_id === c.id && !ATTEMPTS.some((a) => a.user_id === me[1].id && a.passed && QUIZZES.find((q) => q.id === a.quiz_id)?.module_id === m.id)).length;
      if (missing) return json(400, { code: 'P0001', message: `Completion not verified: ${missing} module quiz(zes) not passed yet` });
      const name = String(b2.p_holder_name).trim().replace(/\s+/g, ' ');
      if (name.length < 2) return json(400, { code: 'P0001', message: 'Enter your full name as it should appear (2 to 120 characters)' });
      let cert = CERTS.find((x) => x.user_id === me[1].id && x.course_id === c.id && !x.revoked_at);
      if (!cert) { cert = { id: 'cert' + CERTS.length, code: 'AGAC-2026-7KQM-X4TP', user_id: me[1].id, course_id: c.id, holder_name: name, course_title_fr: c.title_fr, course_title_en: c.title_en, duration_hours: c.duration_hours, issued_at: '2026-12-14T10:05:00Z', revoked_at: null, revoked_reason: null }; CERTS.push(cert); }
      log.push('CERT ' + me[0] + ' ' + cert.code); return json(200, cert.code);
    }
    if (path === '/rest/v1/certificates') { if (!me) return json(401, { message: 'JWT required' }); return rows(filt(CERTS.filter((x) => isAdmin || x.user_id === me[1].id), url).map(({ user_id, ...x }) => x)); }
    if (path === '/rest/v1/rpc/verify_certificate') {
      const b2 = JSON.parse(req.postData()); const x = CERTS.find((c) => c.code === String(b2.p_code).trim().toUpperCase());
      return json(200, x ? [{ code: x.code, holder_name: x.holder_name, course_title_fr: x.course_title_fr, course_title_en: x.course_title_en, duration_hours: x.duration_hours, issued_at: x.issued_at, revoked: !!x.revoked_at, revoked_at: x.revoked_at }] : []);
    }
    if (path === '/rest/v1/rpc/revoke_certificate') {
      if (!isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can revoke a certificate' });
      const b2 = JSON.parse(req.postData()); const x = CERTS.find((c) => c.id === b2.p_certificate_id);
      if (!String(b2.p_reason || '').trim()) return json(400, { code: 'P0001', message: 'A reason is required' });
      x.revoked_at = '2026-12-14T11:00:00Z'; x.revoked_reason = b2.p_reason; log.push('REVOKE ' + x.code + ' ' + b2.p_reason); return route.fulfill({ status: 204 });
    }
    // ── Phase 5: Connect
    const isMember = (cid) => me && MEMBERS.some((m) => m.community_id === cid && m.user_id === me[1].id);
    const canMod = (cid) => isAdmin || (me && MEMBERS.some((m) => m.community_id === cid && m.user_id === me[1].id && m.role === 'moderator'));
    const body = () => JSON.parse(req.postData() || '{}');
    const denied = () => json(403, { code: '42501', message: 'new row violates row-level security policy' });
    if (path === '/rest/v1/directory') return rows(DIR.filter((d) => d.visibility === 'public' || me).map(({ visibility, ...d }) => d));
    if (path === '/rest/v1/community_overview') return rows(filt(COMMS.filter((c) => c.status === 'published'), url).map(({ status, updated_at, ...c }) => ({ ...c, member_count: MEMBERS.filter((m) => m.community_id === c.id).length })));
    if (path === '/rest/v1/communities') {
      if (method === 'GET') return rows(filt(isStaff ? COMMS : COMMS.filter((c) => c.status === 'published'), url));
      if (!isStaff) return denied();
      if (method === 'POST') { const b2 = body(); COMMS.unshift({ id: 'k' + (COMMS.length + 1), updated_at: '2026-12-12', theme: null, ...b2 }); log.push('INSERT communities ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const b2 = body(); const target = filt(COMMS, url);
        if (b2.status === 'published' && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        if (b2.status === 'published' && target.some((c) => !c.description_fr || !c.description_en)) return json(400, { code: 'P0001', message: 'Cannot publish: French and English descriptions are required' });
        target.forEach((c) => Object.assign(c, b2)); log.push('PATCH communities ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { if (!isAdmin) return denied(); filt(COMMS, url).forEach((c) => COMMS.splice(COMMS.indexOf(c), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/community_members') {
      if (!me) return json(401, { message: 'JWT required' });
      const visible = MEMBERS.filter((m) => m.user_id === me[1].id || canMod(m.community_id));
      if (method === 'GET') return rows(filt(visible, url));
      if (method === 'POST') { const b2 = body(); const c = COMMS.find((x) => x.id === b2.community_id);
        if (!c || c.status !== 'published' || (b2.role && b2.role !== 'member')) return denied();
        MEMBERS.push({ community_id: c.id, user_id: me[1].id, role: 'member', joined_at: '2026-12-12T00:00:00Z' }); log.push('JOIN ' + me[0] + ' ' + c.id); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { if (!isAdmin) return denied(); const b2 = body(); filt(MEMBERS, url).forEach((m) => Object.assign(m, b2)); log.push('ROLE ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { filt(visible, url).filter((m) => m.user_id === me[1].id || canMod(m.community_id)).forEach((m) => MEMBERS.splice(MEMBERS.indexOf(m), 1)); log.push('LEAVE ' + url.search); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/community_feed') {
      if (!me) return json(401, { message: 'JWT required' });
      const vis = POSTS.filter((p) => (isMember(p.community_id) && (!p.hidden || p.author_id === me[1].id)) || canMod(p.community_id))
        .map((p) => ({ ...p, author_name: byId(p.author_id)?.[1].name ?? null, hidden_reason: canMod(p.community_id) || p.author_id === me[1].id ? p.hidden_reason : null }));
      return rows(filt(vis, url).sort((a, b) => b.created_at.localeCompare(a.created_at)));
    }
    if (path === '/rest/v1/community_posts') {
      if (!me) return json(401, { message: 'JWT required' });
      if (method === 'POST') { const b2 = body(); if (!isMember(b2.community_id)) return denied();
        POSTS.push({ id: 'q' + (POSTS.length + 1), author_id: me[1].id, created_at: '2026-12-12T1' + POSTS.length + ':00:00Z', edited_at: null, hidden: false, hidden_reason: null, ...b2 }); log.push('POST ' + me[0]); return route.fulfill({ status: 201 }); }
      const target = filt(POSTS, url);
      if (method === 'PATCH') { const b2 = body();
        for (const p of target) {
          if ('body' in b2 && p.author_id !== me[1].id) return json(400, { code: 'P0001', message: 'Only the author can edit a post' });
          if ('hidden' in b2 && !canMod(p.community_id)) return json(400, { code: 'P0001', message: 'Only moderators can hide or restore a post' });
          Object.assign(p, b2, 'body' in b2 ? { edited_at: '2026-12-12T12:00:00Z' } : {});
        }
        log.push('PATCH post ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { target.filter((p) => p.author_id === me[1].id || isAdmin).forEach((p) => POSTS.splice(POSTS.indexOf(p), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/post_reports') {
      if (!me) return json(401, { message: 'JWT required' });
      const cidOf = (pid) => POSTS.find((p) => p.id === pid)?.community_id;
      if (method === 'POST') { const b2 = body(); if (!isMember(cidOf(b2.post_id))) return denied();
        if (REPORTS.some((r) => r.post_id === b2.post_id && r.reporter === me[1].id)) return json(409, { code: '23505', message: 'duplicate key value violates unique constraint' });
        REPORTS.push({ id: 'r' + REPORTS.length, reporter: me[1].id, created_at: '2026-12-12', resolved_at: null, ...b2 }); log.push('REPORT ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      const vis = REPORTS.filter((r) => r.reporter === me[1].id || canMod(cidOf(r.post_id)));
      if (method === 'GET') return rows(filt(vis, url).filter((r) => !r.resolved_at).map(({ reporter, ...r }) => r));
      if (method === 'PATCH') { const b2 = body(); filt(vis, url).filter((r) => canMod(cidOf(r.post_id))).forEach((r) => Object.assign(r, b2)); log.push('RESOLVE ' + url.search); return route.fulfill({ status: 204 }); }
    }
    // ── Phase 6
    if (path === '/rest/v1/climate_projects') {
      if (method === 'GET') PRJ_SELECTS.push(url.searchParams.get('select') || '');
      const vis = isStaff ? PROJECTS : PROJECTS.filter((o) => o.status === 'published');
      if (method === 'GET') return rows(filt(vis, url));
      if (!isStaff) return denied();
      if (method === 'POST') { const b2 = body(); const row = { ...PRJ('p' + (PROJECTS.length + 1), '', '', '', 'draft'), ...b2 }; PROJECTS.unshift(row); log.push('INSERT climate_projects ' + JSON.stringify(b2)); return json(201, wantsObject ? { id: row.id } : [{ id: row.id }]); }
      if (method === 'PATCH') { const b2 = body(); if (b2.status === 'published' && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        filt(PROJECTS, url).forEach((o) => Object.assign(o, b2)); log.push('PATCH climate_projects ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { if (!isAdmin) return denied(); filt(PROJECTS, url).forEach((o) => PROJECTS.splice(PROJECTS.indexOf(o), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/results_indicators') {
      const vis = isStaff ? INDICATORS : INDICATORS.filter((o) => o.status === 'published');
      if (method === 'GET') return rows(filt(vis, url));
      if (!isStaff) return denied();
      if (method === 'POST') { const b2 = body(); const row = { ...IND('i' + (INDICATORS.length + 1), '', 'output', '', '', 'draft'), ...b2 }; INDICATORS.unshift(row); log.push('INSERT results_indicators ' + JSON.stringify(b2)); return json(201, wantsObject ? { id: row.id } : [{ id: row.id }]); }
      if (method === 'PATCH') { const b2 = body(); if (b2.status === 'published' && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        filt(INDICATORS, url).forEach((o) => Object.assign(o, b2)); log.push('PATCH results_indicators ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { if (!isAdmin) return denied(); filt(INDICATORS, url).forEach((o) => INDICATORS.splice(INDICATORS.indexOf(o), 1)); return route.fulfill({ status: 204 }); }
    }
    // ── Lot 8
    const closedErr = () => json(400, { code: 'P0001', message: 'The alumni programme is not open: the consent and child-protection policies must be validated first' });
    if (path === '/rest/v1/programme_status') return rows([{ open: programmeOpen(), consent_policy_in_force: !!policyNow('alumni_consent'), child_protection_policy_in_force: !!policyNow('child_protection') }]);
    if (path === '/rest/v1/programme_policies') {
      if (method === 'GET') return rows(POLICIES);
      if (!isAdmin) return denied();
      if (method === 'POST') { const b2 = body(); if (b2.validated_on > TODAY) return json(400, { code: 'P0001', message: 'A policy can be recorded only once validated: the validation date cannot be in the future' });
        POLICIES.push({ id: 'pol' + (POLICIES.length + 1), retired_on: null, created_at: TODAY, ...b2 }); log.push('INSERT programme_policies ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const b2 = body(); filt(POLICIES, url).forEach((o) => Object.assign(o, b2)); log.push('PATCH programme_policies ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/alumni_members') {
      if (!me) return json(401, { message: 'JWT required' });
      const vis = isAdmin ? ALUMNI : ALUMNI.filter((a) => a.user_id === me[1].id);
      if (method === 'GET') return rows(filt(vis, url));
      if (method === 'POST') { if (!programmeOpen()) return closedErr(); const b2 = body();
        ALUMNI.push({ id: 'al' + (ALUMNI.length + 1), user_id: me[1].id, status: 'requested', decided_at: null, created_at: TODAY, ...b2, consent_policy_id: b2.consent_listing ? policyNow('alumni_consent').id : null, consent_at: b2.consent_listing ? TODAY : null });
        log.push('INSERT alumni_members ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const b2 = body(); if ('status' in b2 && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators confirm alumni status' });
        filt(vis, url).forEach((a) => { Object.assign(a, b2); if ('consent_listing' in b2) a.consent_policy_id = b2.consent_listing ? policyNow('alumni_consent').id : null; });
        log.push('PATCH alumni_members ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { filt(vis, url).forEach((a) => ALUMNI.splice(ALUMNI.indexOf(a), 1)); log.push('DELETE alumni_members'); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/mentor_profiles') {
      if (!me) return json(401, { message: 'JWT required' });
      const vis = isAdmin ? MENTORS : MENTORS.filter((a) => a.user_id === me[1].id);
      if (method === 'GET') return rows(filt(vis, url));
      if (method === 'POST') { if (!programmeOpen()) return closedErr(); const b2 = body();
        MENTORS.push({ id: 'mp' + (MENTORS.length + 1), user_id: me[1].id, status: 'pending', commitment_policy_id: policyNow('child_protection').id, created_at: TODAY, ...b2 });
        log.push('INSERT mentor_profiles ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const b2 = body(); if ('status' in b2 && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators approve mentors' });
        filt(vis, url).forEach((a) => Object.assign(a, b2)); log.push('PATCH mentor_profiles ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { filt(vis, url).forEach((a) => MENTORS.splice(MENTORS.indexOf(a), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/alumni_directory') {
      if (!me) return json(401, { message: 'permission denied for view alumni_directory' });
      if (!programmeOpen()) return rows([]);
      return rows(ALUMNI.filter((a) => a.status === 'confirmed' && a.consent_listing && a.consent_policy_id === policyNow('alumni_consent').id)
        .map((a) => ({ id: a.id, display_name: nameOf(a.user_id), edition_id: a.edition_id, headline: null, organisation: null, country_code: null })));
    }
    if (path === '/rest/v1/mentor_directory') {
      if (!me) return json(401, { message: 'permission denied for view mentor_directory' });
      if (!programmeOpen()) return rows([]);
      return rows(MENTORS.filter((m) => m.status === 'approved').map((m) => ({ id: m.id, display_name: nameOf(m.user_id), topics: m.topics, languages: m.languages, statement: m.statement,
        open_slots: m.capacity - REQUESTS.filter((r) => r.mentor_id === m.id && r.status === 'accepted').length, alumni_edition: null })));
    }
    if (path === '/rest/v1/mentorship_requests') {
      if (!me) return json(401, { message: 'JWT required' });
      if (method === 'POST') { if (!programmeOpen()) return closedErr(); const b2 = body();
        if (REQUESTS.some((r) => r.mentor_id === b2.mentor_id && r.mentee_id === me[1].id && ['pending', 'accepted'].includes(r.status))) return json(409, { code: '23505', message: 'duplicate key value violates unique constraint' });
        REQUESTS.push({ id: 'mr' + (REQUESTS.length + 1), mentee_id: me[1].id, status: 'pending', created_at: TODAY, decided_at: null, closed_at: null, ...b2 }); log.push('INSERT mentorship_requests ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'PATCH') { const b2 = body(); filt(REQUESTS, url).forEach((r) => Object.assign(r, b2)); log.push('PATCH mentorship_requests ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/mentorship_overview') {
      if (!me) return json(401, { message: 'JWT required' });
      const mentorUser = (r) => MENTORS.find((m) => m.id === r.mentor_id)?.user_id;
      return rows(REQUESTS.filter((r) => r.mentee_id === me[1].id || mentorUser(r) === me[1].id || isAdmin).map((r) => ({ id: r.id, mentor_id: r.mentor_id, status: r.status, message: r.message, created_at: r.created_at, decided_at: r.decided_at, closed_at: r.closed_at,
        my_role: r.mentee_id === me[1].id ? 'mentee' : mentorUser(r) === me[1].id ? 'mentor' : 'admin', mentor_name: nameOf(mentorUser(r)), mentee_name: nameOf(r.mentee_id) })));
    }
    if (path === '/rest/v1/safeguarding_reports') {
      if (!me) return json(401, { message: 'JWT required' });
      if (method === 'POST') { const b2 = body(); SG_REPORTS.push({ id: 'sg' + (SG_REPORTS.length + 1), reporter_id: me[1].id, created_at: TODAY, resolved_at: null, resolution_note: null, ...b2 }); log.push('INSERT safeguarding_reports ' + JSON.stringify(b2)); return route.fulfill({ status: 201 }); }
      if (method === 'GET') return rows(SG_REPORTS.filter((r) => isAdmin || r.reporter_id === me[1].id));
      if (method === 'PATCH') { if (!isAdmin) return denied(); const b2 = body(); filt(SG_REPORTS, url).forEach((r) => Object.assign(r, b2)); log.push('PATCH safeguarding_reports ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/opportunities') {
      const vis = isStaff ? OPPS : OPPS.filter((o) => o.status === 'published');
      if (method === 'GET') return rows(filt(vis, url));
      if (!isStaff) return denied();
      if (method === 'POST') { const b2 = body(); const row = { ...OPP('o' + (OPPS.length + 1), '', '', '', 'draft'), summary_fr: null, summary_en: null, official_url: null, deadline: null, source_checked_on: null, themes: [], ...b2 }; OPPS.unshift(row); log.push('INSERT opportunities ' + JSON.stringify(b2)); return json(201, wantsObject ? { id: row.id } : [{ id: row.id }]); }
      if (method === 'PATCH') { const b2 = body(); const target = filt(OPPS, url);
        if (b2.status === 'published' && !isAdmin) return json(400, { code: 'P0001', message: 'Only administrators can publish' });
        target.forEach((o) => Object.assign(o, b2)); log.push('PATCH opportunities ' + JSON.stringify(b2)); return route.fulfill({ status: 204 }); }
      if (method === 'DELETE') { if (!isAdmin) return denied(); filt(OPPS, url).forEach((o) => OPPS.splice(OPPS.indexOf(o), 1)); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/saved_opportunities') {
      if (!me) return json(401, { message: 'JWT required' });
      const mine = SAVED.filter((x) => x.user_id === me[1].id);
      if (method === 'GET') return rows(filt(mine, url).map((x) => ({ ...x, opportunities: OPPS.find((o) => o.id === x.opportunity_id && o.status === 'published') ?? null })));
      if (method === 'POST') { const b2 = body(); if (!OPPS.some((o) => o.id === b2.opportunity_id && o.status === 'published')) return denied();
        SAVED.push({ user_id: me[1].id, opportunity_id: b2.opportunity_id, created_at: '2026-12-12' }); log.push('SAVE ' + me[0] + ' ' + b2.opportunity_id); return route.fulfill({ status: 201 }); }
      if (method === 'DELETE') { filt(mine, url).forEach((x) => SAVED.splice(SAVED.indexOf(x), 1)); log.push('UNSAVE ' + url.search); return route.fulfill({ status: 204 }); }
    }
    if (path === '/rest/v1/rpc/assistant_remaining') return me ? json(200, 17) : json(401, { message: 'JWT required' });
    if (path === '/functions/v1/assistant') {
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      const cors = { 'access-control-allow-origin': '*' };
      const fn = (status, b) => route.fulfill({ status, contentType: 'application/json', headers: cors, body: JSON.stringify(b) });
      if (!me) return fn(401, { error: 'sign_in_required' });
      const b2 = body(); ASKED.push({ who: me[0], ...b2, auth: auth.slice(0, 7) });
      if (/quota/.test(b2.question)) return fn(429, { error: 'quota' });
      if (/serveur/.test(b2.question)) return fn(503, { error: 'not_configured' });
      if (/introuvable/.test(b2.question)) return fn(200, { status: 'no_sources', segments: [], sources: [], remaining: 16 });
      return fn(200, { status: 'answered', remaining: 16,
        segments: [{ text: 'La formation « Gouvernance climatique » compte deux modules', cites: [1] }, { text: ', et une bourse en hydrologie est ouverte', cites: [2] }, { text: '.', cites: [] }],
        sources: [{ n: 1, kind: 'course', slug: 'gouvernance-climatique', title: 'Gouvernance climatique', lang: 'fr' }, { n: 2, kind: 'opportunity', slug: 'bourse-hydrologie', title: 'Bourse hydrologie', lang: 'fr' }] });
    }
    if (path === '/rest/v1/rpc/delete_my_account') {
      if (!me) return json(401, { message: 'Not signed in' });
      RPC.push(me[0]);
      if (me[1].roles.includes('admin')) return json(400, { code: 'P0001', message: 'The last administrator cannot delete their account: appoint another administrator first' });
      return route.fulfill({ status: 204 });
    }
    if (path === '/rest/v1/audit_logs') return rows([]);
    return json(404, { message: 'unmocked ' + path });
  });
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); const log = []; await mock(page, log);
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd()] }), 'utf8');
  const shot = (n) => process.env.SHOTS ? page.screenshot({ path: process.env.SHOTS + '/' + n + '.png', fullPage: false }) : null;
  const settle = require('./settle.cjs');
  const axeOk = async (name) => {
    await settle(page);
    await shot(name.replace(/\W+/g, '-'));
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    ok(v.length === 0, 'axe: ' + name + (v.length ? ' → ' + v.join('; ') : ''));
    // Same screen on a 375 px phone: nothing wider than the viewport (connected pages are not pre-rendered,
    // so tests/responsive.cjs cannot see them).
    const vp = page.viewportSize();
    await page.setViewportSize({ width: 375, height: 800 }); await page.waitForTimeout(150);
    const [wide, culprits] = await page.evaluate(() => {
      const W = innerWidth, out = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.right <= W + 1 || !el.parentElement || el.parentElement.getBoundingClientRect().right > W + 1) continue;
        let skip = false;
        for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.position === 'fixed' || /(hidden|clip|auto|scroll)/.test(cs.overflowX)) { skip = true; break; } }
        if (!skip) out.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ').slice(0, 4).join('.') + ' (' + Math.round(r.width) + ' px)');
      }
      return [document.documentElement.scrollWidth - W, out.slice(0, 3)];
    });
    ok(wide <= 0, 'mobile 375 px, no horizontal overflow: ' + name + (wide > 0 ? ' (+' + wide + ' px: ' + culprits.join(', ') + ')' : ''));
    await page.setViewportSize(vp);
  };
  const wait = (loc) => loc.waitFor({ timeout: 6000 }).then(() => true, () => false);

  // Public data via the public view only
  await page.goto(U + '/fr/partenaires');
  ok(await wait(page.getByRole('link', { name: 'PNUD' })), 'public partners load from public_partners view');
  ok(!log.some((l) => l.startsWith('GET /rest/v1/partners')), 'visitors never query the partners table');
  ok(!(await page.getByText('Brouillon').count()), 'pending record not shown');

  // Gated pages when signed out
  await page.goto(U + '/fr/admin/partenaires');
  ok(await wait(page.getByText('Connexion requise')), 'admin page asks signed-out visitor to sign in');

  // Sign-in: wrong password → clear error
  await page.goto(U + '/fr/connexion?next=/fr/admin/partenaires');
  await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
  await page.getByLabel('Mot de passe').fill('wrong');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  ok(await wait(page.getByRole('alert').getByText('Adresse e-mail ou mot de passe incorrect.')), 'wrong password → bilingual error message');
  // Client validation
  await page.getByLabel('Adresse e-mail').fill('not-an-email');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  ok(await wait(page.getByText('Indiquez une adresse e-mail valide.')), 'invalid email → inline validation');

  // Learner signs in → redirected to next, but access denied (not staff)
  await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-3');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  ok(await wait(page.getByText('Accès refusé')), 'learner redirected to admin → access denied');
  ok(await wait(page.getByRole('link', { name: 'Mon espace' }).first()), 'header shows “Mon espace” when signed in');

  // Workspace + profile save
  await page.goto(U + '/fr/espace');
  ok(await wait(page.getByRole('heading', { name: /Bonjour, Léa Learner/ })), 'workspace greets user by profile name');
  ok(!(await page.getByText('Gestion des partenaires').count()), 'learner has no admin shortcut');
  await page.getByLabel('Pays (code ISO, facultatif)').fill('td');
  await page.getByLabel('Apparaître dans l\'annuaire des membres d\'AGAC Connect.').check();
  await page.getByLabel('Titre professionnel (facultatif)').fill('Analyste climat');
  await page.getByRole('button', { name: 'Gouvernance climatique', exact: true }).click();
  ok((await page.getByRole('button', { name: 'Gouvernance climatique', exact: true }).getAttribute('aria-pressed')) === 'true', 'expertise chip toggles (aria-pressed)');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Profil enregistré.')), 'profile saves');
  ok(log.some((l) => l.startsWith('PROFILE') && l.includes('"country_code":"TD"') && l.includes('"consent_directory":true') && l.includes('"expertise":["gouvernance"]') && l.includes('"headline":"Analyste climat"')), 'profile PATCH carries normalised values and directory fields');
  await page.getByLabel('Pays (code ISO, facultatif)').fill('T1');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Code pays : deux lettres (ex. TD).')), 'invalid country code rejected client-side');

  // Sign out
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await wait(page.getByText('Connexion requise')), 'sign-out returns to signed-out state');

  // Editor: sees admin, cannot publish (button hidden), server refusal surfaced
  await page.goto(U + '/fr/connexion');
  await page.getByLabel('Adresse e-mail').fill('editor@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-2');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/espace');
  await page.goto(U + '/fr/admin/partenaires');
  ok(await wait(page.getByText('Connecté au serveur')), 'editor reaches partner admin (server mode banner)');
  ok(await wait(page.getByText('internal note')), 'staff sees internal note (from staff-only table)');
  const pendingRow = page.locator('tr', { hasText: 'Brouillon' });
  ok(!(await pendingRow.getByRole('button', { name: /Valider & publier/ }).count()), 'editor has no publish button');
  ok(!(await page.getByRole('button', { name: 'Réinitialiser' }).count()), 'no local “reset” in server mode');
  await page.goto(U + '/fr/admin/utilisateurs');
  ok(await wait(page.getByText('Accès refusé')), 'editor cannot open user/role admin');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await wait(page.getByText('Connexion requise')), 'editor signed out');

  // Admin: publish button present; simulated server refusal is displayed, not swallowed
  await page.goto(U + '/fr/connexion');
  await page.getByLabel('Adresse e-mail').fill('admin@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/espace');
  ok(await wait(page.getByRole('link', { name: /Utilisateurs et rôles/ })), 'admin sees users & roles shortcut');
  await page.goto(U + '/fr/admin/partenaires');
  const row = page.locator('tr', { hasText: 'Brouillon' });
  ok(await wait(row.getByRole('button', { name: /Valider & publier/ })), 'admin sees publish button');
  await row.getByRole('button', { name: /Valider & publier/ }).click();
  ok(await wait(page.getByText('Brouillon → Publié')), 'publish request sent and confirmed');
  ok(log.some((l) => l.startsWith('PATCH /rest/v1/partners')), 'publish issued as PATCH to partners');

  // English sign-up → confirmation screen
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await wait(page.getByText('Connexion requise')), 'admin signed out');
  await page.goto(U + '/en/sign-up');
  await page.getByLabel('Display name').fill('New Member');
  await page.getByLabel('Email address').fill('new@agac.test');
  await page.getByLabel('Password').fill('long-enough-pw');
  await page.getByRole('button', { name: 'Create an account' }).click();
  ok(await wait(page.getByText('Your consent is required to create an account.')), 'sign-up requires consent');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create an account' }).click();
  ok(await wait(page.getByText('Check your inbox')), 'sign-up → email confirmation screen');

  // ── Phase 4: News & Insights (public)
  await page.goto(U + '/fr/actualites');
  ok(await wait(page.getByRole('link', { name: 'Analyse Sahel' })), 'news list shows published FR article');
  ok(!(await page.getByText('Brouillon secret').count()), 'draft article not listed publicly');
  await axeOk('news list');
  ok(!(await page.getByText('Sahel analysis').count()), 'FR list does not mix in EN articles');
  await page.getByRole('link', { name: 'Analyse Sahel' }).click();
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Analyse Sahel' })), 'article page renders title');
  ok(await wait(page.getByRole('heading', { level: 2, name: 'Contexte' })), 'markdown heading rendered');
  ok((await page.locator('article strong', { hasText: 'important' }).count()) === 1, 'bold rendered as element');
  ok(await wait(page.getByRole('link', { name: 'Read in English' })), 'link to the English translation');
  await axeOk('article page');
  await page.goto(U + '/fr/actualites/sahel-analysis');
  await page.waitForURL('**/en/news/sahel-analysis', { timeout: 6000 }).catch(() => {});
  ok(page.url().endsWith('/fr/actualites/analyse-sahel') || page.url().endsWith('/en/news/sahel-analysis'), 'EN slug under /fr resolves to a translation: ' + page.url());
  await page.goto(U + '/fr/actualites/english-only');
  ok(await wait(page.getByText('Article non disponible en français')), 'untranslated article flagged honestly');
  await page.goto(U + '/fr/actualites/brouillon-secret');
  ok(await wait(page.getByText('Article introuvable')), 'draft article URL → not found');

  // ── Home: published highlights (programmes, knowledge, youth innovation)
  await page.goto(U + '/fr');
  const hl = page.locator('section[aria-labelledby="highlights-title"]');
  await hl.scrollIntoViewIfNeeded();
  ok(await wait(hl.getByRole('link', { name: 'Gouvernance climatique' })), 'home highlights list a published course');
  ok(await wait(hl.getByRole('link', { name: 'Rapport Lac Tchad' })), 'home highlights list a published document');
  ok(await wait(hl.getByRole('link', { name: 'Bourse hydrologie' })), 'home highlights list an open opportunity');
  ok(!(await hl.getByText('Adaptation avancée').count()) && !(await hl.getByText('Document incomplet').count()) && !(await hl.getByText('Appel en revue').count()), 'home highlights skip unpublished content');
  ok(!(await hl.getByText('Prix clos').count()), 'home highlights skip closed opportunities');
  await axeOk('home highlights');

  // ── Phase 4: Data Lab library (public)
  await page.goto(U + '/fr/data-lab');
  ok(await wait(page.getByRole('link', { name: 'Rapport Lac Tchad' })), 'library lists published documents');
  ok(!(await page.getByText('Document incomplet').count()), 'pending document not listed');
  await axeOk('library');
  await page.getByPlaceholder('Titre, auteur, source, résumé…').fill('water');
  ok(await wait(page.getByRole('link', { name: 'Water policy brief' })) && !(await page.getByRole('link', { name: 'Rapport Lac Tchad' }).count()), 'library search filters');
  await page.getByPlaceholder('Titre, auteur, source, résumé…').fill('');
  await page.getByLabel('Langue du document').selectOption('fr');
  ok(!(await page.getByRole('link', { name: 'Water policy brief' }).count()), 'language filter works');
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  ok(await wait(page.getByRole('link', { name: 'Water policy brief' })) && await page.getByLabel('Langue du document').inputValue() === '' && !(await page.getByRole('button', { name: 'Effacer les filtres' }).count()), 'clear filters restores the full list');
  ok(JSON.stringify(await page.getByLabel('Année de publication').locator('option').allTextContents()) === JSON.stringify(['Toutes les années', '2025', '2024']), 'year filter lists publication years, newest first');
  await page.getByLabel('Année de publication').selectOption('2024');
  ok(await wait(page.getByRole('link', { name: 'Water policy brief' })) && !(await page.getByRole('link', { name: 'Rapport Lac Tchad' }).count()), 'year filter works');
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await page.getByLabel('Institution ou auteur').selectOption({ label: 'Institut X' });
  ok(await wait(page.getByRole('link', { name: 'Rapport Lac Tchad' })) && !(await page.getByRole('link', { name: 'Water policy brief' }).count()), 'institution filter works');
  await page.getByLabel('Institution ou auteur').selectOption({ label: 'Roe, R.' });
  ok(await wait(page.getByRole('link', { name: 'Water policy brief' })) && !(await page.getByRole('link', { name: 'Rapport Lac Tchad' }).count()), 'author filter works');
  ok(await page.getByLabel('Pays ou région').count() === 1 && await page.getByRole('heading', { name: 'Dépôt de connaissances climatiques' }).count() === 1, 'repository heading and country filter label');
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await page.getByRole('link', { name: 'Rapport Lac Tchad' }).click();
  ok(await wait(page.getByText('Citer ce document')), 'publication page shows citation');
  ok(await wait(page.getByText('Doe, J.').first()), 'publication page shows authors');
  ok(await wait(page.getByText(/\/fr\/data-lab\/rapport-lac-tchad$/)), 'publication page shows its permanent reference');
  await axeOk('publication page');

  // ── Phase 4: AGAC Formation catalogue (public)
  await page.goto(U + '/fr/formation');
  ok(await wait(page.getByRole('link', { name: 'Gouvernance climatique' })), 'catalogue lists published course');
  ok(!(await page.getByText('Adaptation avancée').count()), 'course under review not listed');
  await axeOk('course catalogue');
  await page.getByLabel('Niveau').selectOption('advanced');
  ok(await wait(page.getByText('Aucune formation ne correspond')), 'level filter works');
  await page.getByLabel('Niveau').selectOption('');
  await page.getByRole('link', { name: 'Gouvernance climatique' }).click();
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Gouvernance climatique' })), 'course page renders');
  ok(await wait(page.getByText('Module 2. Les acteurs')), 'syllabus lists modules in order');
  ok(await wait(page.getByRole('link', { name: 'Se connecter' }).last()), 'signed-out visitor invited to sign in to enrol');
  ok(await wait(page.getByText('ne vaut pas certificat', { exact: false })), 'progress is not presented as a certificate');
  await page.getByText('Module 1. Introduction').click();
  ok(await wait(page.getByText('Contenu du module.').first()), 'module content opens');
  await axeOk('course page');
  await page.goto(U + '/en/learning/gouvernance-climatique');
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Climate governance' })), 'course page in English uses EN title');
  // Unified search includes published courses, documents and articles — never drafts
  await page.goto(U + '/fr');
  await page.getByRole('button', { name: /Rechercher/ }).first().click();
  const sb = page.getByRole('combobox', { name: 'Rechercher' });
  await sb.fill('gouvernance');
  ok(await wait(page.getByRole('option', { name: /Gouvernance climatique.*Formation/ })), 'search finds published course');
  await sb.fill('lac tchad');
  ok(await wait(page.getByRole('option', { name: /Rapport Lac Tchad.*Document/ })), 'search finds published document');
  await sb.fill('sahel');
  ok(await wait(page.getByRole('option', { name: /Analyse Sahel.*Article/ })), 'search finds published article');
  await sb.fill('brouillon secret');
  ok(await wait(page.getByText('Aucun résultat publié pour cette recherche.')), 'search never returns drafts');
  await sb.fill('adaptation avancée');
  ok(await wait(page.getByText('Aucun résultat publié pour cette recherche.')), 'search never returns courses under review');
  await page.keyboard.press('Escape');

  // ── Phase 4: editor CMS
  await page.goto(U + '/fr/connexion');
  await page.getByLabel('Adresse e-mail').fill('editor@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-2');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/espace');
  ok(await wait(page.getByRole('link', { name: /Actualités \(CMS\)/ })), 'editor sees News CMS shortcut');
  await page.goto(U + '/fr/admin/actualites');
  ok(await wait(page.getByRole('row', { name: /Brouillon secret/ })), 'editor sees drafts in CMS');
  await axeOk('news CMS');
  await page.getByRole('button', { name: 'Nouvel article' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Le titre est requis.')), 'title required');
  await page.getByLabel('Titre', { exact: true }).fill('Énergie & climat');
  await page.getByLabel('Corps de l\'article').fill('## Partie\n\nTexte.');
  await page.getByRole('button', { name: 'Aperçu' }).click();
  ok(await wait(page.getByRole('dialog').getByRole('heading', { name: 'Partie' })), 'preview renders markdown');
  await axeOk('article editor drawer');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Article enregistré.')), 'article saved');
  ok(log.some((l) => l.startsWith('INSERT articles') && l.includes('"slug":"energie-climat"') && l.includes('"status":"draft"')), 'new article inserted as draft with slug');
  const newRow = page.getByRole('row', { name: /Énergie & climat/ });
  await newRow.getByRole('button', { name: 'Soumettre' }).click();
  ok(await wait(page.getByRole('row', { name: /Énergie & climat/ }).getByText('En attente de validation')), 'editor submits for validation');
  ok(!(await page.getByRole('row', { name: /Énergie & climat/ }).getByRole('button', { name: /Valider & publier/ }).count()), 'editor has no publish button in CMS');
  ok(!(await page.getByRole('button', { name: 'Supprimer' }).count()), 'editor has no delete button');
  await page.goto(U + '/fr/admin/bibliotheque');
  ok(await wait(page.getByRole('row', { name: /Document incomplet/ }).getByText(/Manque/)), 'library CMS shows missing metadata');
  await axeOk('library CMS');
  await page.goto(U + '/fr/admin/formations');
  ok(await wait(page.getByRole('row', { name: /Adaptation avancée/ }).getByText(/Manque/)), 'course CMS lists missing items');
  await page.getByRole('button', { name: 'Nouvelle formation' }).click();
  ok(await wait(page.getByText('Enregistrez d\'abord la formation pour ajouter des modules.')), 'modules require a saved course');
  await page.getByLabel('Titre (FR)').fill('Finance climat');
  await page.getByLabel('Titre (EN)').fill('Climate finance');
  await page.getByRole('button', { name: 'Enregistrer la formation' }).click();
  ok(await wait(page.getByRole('button', { name: 'Ajouter un module' })), 'saved course can receive modules');
  ok(log.some((l) => l.startsWith('INSERT courses') && l.includes('"slug":"finance-climat"') && l.includes('"status":"draft"')), 'course inserted as draft with slug');
  await axeOk('course editor drawer');
  await page.getByRole('button', { name: 'Ajouter un module' }).click();
  await page.getByLabel('Titre du module (FR)').fill('Les flux financiers');
  await page.getByLabel('Ressource (https, facultatif)').fill('http://insecure.example');
  await page.getByRole('button', { name: 'Enregistrer le module' }).click();
  ok(await wait(page.getByRole('dialog').getByText('La ressource doit commencer par https://')), 'module resource must be https');
  await page.getByLabel('Ressource (https, facultatif)').fill('');
  await page.getByRole('button', { name: 'Enregistrer le module' }).click();
  ok(await wait(page.getByRole('dialog').getByText('Les flux financiers')), 'module added to the course');
  ok(await wait(page.getByRole('dialog').getByText('(une seule langue)')), 'single-language module flagged');
  await page.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  ok(!(await page.getByRole('row', { name: /Gouvernance climatique/ }).getByRole('button', { name: /inscriptions/ }).count()), 'editor cannot toggle enrolment');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await wait(page.getByText('Connexion requise')), 'editor signed out (CMS)');

  // ── Phase 4: admin publishes; guard visible
  await page.goto(U + '/fr/connexion');
  await page.getByLabel('Adresse e-mail').fill('admin@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/espace');
  await page.goto(U + '/fr/admin/actualites');
  const pr = page.getByRole('row', { name: /Énergie & climat/ });
  await pr.getByRole('button', { name: /Valider & publier/ }).click();
  ok(await wait(page.getByRole('row', { name: /Énergie & climat/ }).getByText('Publié')), 'admin publishes article');
  ok(log.some((l) => l.startsWith('PATCH articles') && l.includes('"status":"published"')), 'publish sent as PATCH');
  await page.goto(U + '/fr/admin/bibliotheque');
  ok(await wait(page.getByRole('row', { name: /Document incomplet/ }).getByRole('button', { name: /Valider & publier/ })), 'admin sees publish on library row');
  ok(await page.getByRole('row', { name: /Document incomplet/ }).getByRole('button', { name: /Valider & publier/ }).isDisabled(), 'publish disabled while metadata incomplete');
  await page.goto(U + '/fr/admin/formations');
  ok(await wait(page.getByRole('row', { name: /Adaptation avancée/ }).getByRole('button', { name: /Valider & publier/ })), 'admin sees publish on course row');
  ok(await page.getByRole('row', { name: /Adaptation avancée/ }).getByRole('button', { name: /Valider & publier/ }).isDisabled(), 'course publish disabled while incomplete');
  await page.getByRole('row', { name: /Gouvernance climatique/ }).getByRole('button', { name: 'Fermer les inscriptions' }).click();
  ok(await wait(page.getByText('Inscriptions fermées.')), 'admin closes enrolment');
  ok(log.some((l) => l.startsWith('PATCH courses') && l.includes('"enrolment_open":false')), 'enrolment toggle sent to server');
  await page.goto(U + '/fr/formation/gouvernance-climatique');
  ok(await wait(page.getByText('Les inscriptions ne sont pas ouvertes pour cette formation.')), 'closed enrolment shown on course page');
  await page.goto(U + '/fr/admin/formations');
  await page.getByRole('row', { name: /Gouvernance climatique/ }).getByRole('button', { name: 'Ouvrir les inscriptions' }).click();
  ok(await wait(page.getByText('Inscriptions ouvertes.')), 'admin reopens enrolment');
  // Last-admin deletion refused, message shown
  await page.goto(U + '/fr/espace');
  const del = page.getByRole('button', { name: 'Supprimer définitivement' });
  ok(await wait(del) && await del.isDisabled(), 'delete button disabled until confirmation typed');
  await axeOk('workspace with delete form');
  await page.getByLabel('Tapez SUPPRIMER pour confirmer').fill('SUPPRIMER');
  await del.click();
  ok(await wait(page.getByText('Vous êtes le·la dernier·ère administrateur·rice.', { exact: false })), 'last admin cannot delete account (message shown)');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await wait(page.getByText('Connexion requise')), 'admin signed out (CMS)');

  // ── Phase 4: learner enrols and records progress
  await page.goto(U + '/fr/connexion?next=/fr/formation/gouvernance-climatique');
  await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-3');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/formation/gouvernance-climatique');
  await page.getByRole('button', { name: "S'inscrire" }).click();
  ok(await wait(page.getByText('Inscription confirmée.')), 'learner enrols');
  ok(log.some((l) => l === 'ENROL learner@agac.test c1'), 'enrolment written for the signed-in learner');
  ok((await page.getByRole('progressbar').getAttribute('aria-valuenow')) === '0', 'progress starts at 0%');
  await page.getByText('Module 1. Introduction').click();
  await page.getByLabel('Marquer ce module comme terminé').first().click();
  ok(await wait(page.getByText('Module marqué comme terminé.')), 'module marked done');
  await page.waitForFunction(() => document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '50', null, { timeout: 6000 }).catch(() => {});
  ok((await page.getByRole('progressbar').getAttribute('aria-valuenow')) === '50', 'progress 1/2 = 50%');
  await axeOk('course page enrolled');
  await page.goto(U + '/fr/espace');
  ok(await wait(page.getByText('1/2 modules terminés')), 'workspace shows course progress');
  await page.goto(U + '/fr/formation/gouvernance-climatique');
  await page.getByRole('button', { name: 'Se désinscrire' }).click();
  ok(await wait(page.getByText('Désinscription effectuée.')), 'learner unenrols');
  ok(PROGRESS.length === 0, 'unenrolling cleared progress');
  // ── Quizzes and certificates: learner
  await page.goto(U + '/fr/formation/climat-et-eau');
  ok(await wait(page.getByRole('heading', { name: 'Certificat AGAC' })), 'course offering a certificate shows the certificate box');
  ok(await wait(page.getByText('Inscrivez-vous pour pouvoir l\'obtenir.')), 'certificate requires enrolment');
  await page.getByText("Module 1. Le cycle de l'eau").click();
  ok(await wait(page.getByText('Ce module se termine par un quiz de 1 question(s), ouvert aux inscrit·es.')), 'quiz announced to visitors, not shown');
  await page.getByRole('button', { name: "S'inscrire" }).click();
  ok(await wait(page.getByText('Inscription confirmée.')), 'learner enrols in the certified course');
  ok(await wait(page.getByRole('heading', { name: 'Quiz du module' })), 'enrolled learner sees the module quiz');
  ok(await wait(page.getByText('1 question · réussite à 70 % · 2 tentatives restantes')), 'quiz shows pass mark and attempts left');
  ok(!(await page.getByRole('button', { name: 'Obtenir mon certificat' }).count()), 'no certificate request before passing the quizzes');
  await page.getByRole('button', { name: 'Valider mes réponses' }).click();
  ok(await wait(page.getByText('Répondez à la question 1 avant de valider.')), 'unanswered question blocked on the client');
  await axeOk('course page with quiz');
  await page.getByLabel('Le lac Victoria').check();
  await page.getByRole('button', { name: 'Valider mes réponses' }).click();
  ok(await wait(page.getByText('Score : 0 %. Il faut 70 % pour réussir.')), 'wrong answer graded by the server: failed');
  ok(await wait(page.getByText('Question 1 : à revoir')) && !(await page.getByText('Le lac Tchad').locator('xpath=ancestor::label').getByText(/bonne réponse/i).count()), 'result says which question to review, not the right option');
  ok(await wait(page.getByText('Relisez le module, puis réessayez. Tentatives restantes : 1.')), 'attempts left shown');
  await page.getByLabel('Le lac Tchad').check();
  await page.getByRole('button', { name: 'Valider mes réponses' }).click();
  ok(await wait(page.getByText('Quiz réussi, 100 %')), 'right answer passes the quiz');
  ok(!log.some((l) => l.startsWith('KEY READ')), 'the learner\'s browser never requests the answer key');
  ok(log.some((l) => l === 'ATTEMPT learner@agac.test {"qq1":["o1"]}'), 'answers sent to the server for grading');
  await page.getByLabel("Nom complet, tel qu'il figurera sur le certificat").fill('  Léa   Learner ');
  await page.getByRole('button', { name: 'Obtenir mon certificat' }).click();
  await page.waitForURL('**/fr/certificats/AGAC-2026-7KQM-X4TP');
  ok(await wait(page.getByText('Certificat authentique et valide, inscrit au registre AGAC.')), 'certificate issued after verified completion');
  ok(await wait(page.getByText('Léa Learner', { exact: true })) && await wait(page.getByText('Climat et eau', { exact: true })), 'certificate shows holder and course');
  ok(await page.evaluate(() => document.querySelector('meta[name=robots]')?.getAttribute('content') === 'noindex'), 'certificate page kept out of search engines');
  await axeOk('certificate page');
  await page.goto(U + '/fr/espace');
  ok(await wait(page.getByRole('heading', { name: 'Mes certificats' })) && await wait(page.getByText('AGAC-2026-7KQM-X4TP')), 'workspace lists my certificates');
  await page.goto(U + '/fr/formation/climat-et-eau');
  ok(await wait(page.getByRole('link', { name: /Voir mon certificat/ })), 'course page links to the issued certificate');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'learner signed out');

  // ── Certificates: public verification (signed out), then admin quiz editing and revocation
  await page.goto(U + '/fr/certificats');
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Vérifier un certificat' })), 'public verification page');
  await page.getByLabel('Code du certificat').fill('abc');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  ok(await wait(page.getByText('Format attendu : AGAC-2026-XXXX-XXXX.')), 'malformed code refused');
  await axeOk('certificate verification form');
  await page.getByLabel('Code du certificat').fill('agac-2026-7kqm-x4tp');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await page.waitForURL('**/fr/certificats/AGAC-2026-7KQM-X4TP');
  ok(await wait(page.getByText('Certificat authentique et valide, inscrit au registre AGAC.')), 'anyone verifies a valid certificate by code');
  await page.goto(U + '/fr/certificats/AGAC-2026-ZZZZ-ZZZZ');
  ok(await wait(page.getByRole('heading', { name: 'Aucun certificat ne correspond à ce code' })), 'unknown code: not found');
  await page.goto(U + '/en/certificates/AGAC-2026-7KQM-X4TP');
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Certificate of completion' })) && await wait(page.getByText('Climate and water', { exact: true })), 'certificate in English');

  await page.goto(U + '/fr/connexion?next=/fr/admin/formations');
  await page.getByLabel('Adresse e-mail').fill('admin@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/admin/formations');
  const c1row = page.getByRole('row', { name: /Gouvernance climatique/ });
  ok(await wait(c1row.getByText('Certificat : 2 module(s) sans quiz')), 'course CMS says which modules lack a quiz');
  await c1row.getByRole('button', { name: 'Activer le certificat' }).click();
  ok(await wait(page.getByText("Impossible d'activer les certificats : chaque module doit avoir un quiz avec sa bonne réponse.")), 'certificate refused while modules lack quizzes (server rule, clear message)');
  await c1row.getByRole('button', { name: 'Modifier' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Ajouter un quiz du module 1/ }).click();
  ok(await wait(page.getByLabel('Seuil de réussite (%)')), 'quiz editor opens for a module');
  await page.getByRole('button', { name: 'Enregistrer le quiz' }).click();
  ok(await wait(page.getByText(/À corriger : question 1 : énoncé manquant/)), 'incomplete quiz not sent');
  await page.getByLabel('Énoncé (FR)').fill('Qui négocie à la COP ?');
  await page.getByLabel('Énoncé (EN)').fill('Who negotiates at the COP?');
  await page.getByLabel('Réponse 1 (FR)').fill('Les États Parties');
  await page.getByLabel('Réponse 1 (EN)').fill('The States Parties');
  await page.getByLabel('Réponse 2 (FR)').fill('Les entreprises');
  await page.getByLabel('Réponse 2 (EN)').fill('Companies');
  await page.getByRole('radio', { name: 'Bonne réponse' }).first().check();
  await axeOk('quiz editor');
  await page.getByRole('button', { name: 'Enregistrer le quiz' }).click();
  ok(await wait(page.getByText('Quiz enregistré.')), 'admin saves a quiz');
  ok(log.some((l) => l.startsWith('SAVE_QUIZ') && l.includes('"is_correct":true') && l.includes('"p_module_id":"m1"')), 'quiz and answer key saved in one server call');
  ok(await wait(page.getByRole('dialog').getByRole('button', { name: /Quiz \(1\) du module 1/ })), 'module shows its quiz');
  await page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).last().click();
  const c3row = page.getByRole('row', { name: /Climat et eau/ });
  await c3row.getByRole('button', { name: 'Certificats délivrés' }).click();
  ok(await wait(page.getByRole('dialog').getByText('Léa Learner')), 'admin lists issued certificates');
  await page.evaluate(() => { window.prompt = () => 'Délivré par erreur'; });
  await page.getByRole('dialog').getByRole('button', { name: /Révoquer/ }).click();
  ok(await wait(page.getByText('Certificat AGAC-2026-7KQM-X4TP révoqué.')), 'admin revokes a certificate with a reason');
  ok(log.some((l) => l === 'REVOKE AGAC-2026-7KQM-X4TP Délivré par erreur'), 'revocation sent with its reason');
  await page.goto(U + '/fr/certificats/AGAC-2026-7KQM-X4TP');
  ok(await wait(page.getByText('Certificat révoqué')), 'verification shows the revocation');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});

  // ── Phase 5: AGAC Connect — directory and communities (signed out)
  await page.goto(U + '/fr/connect');
  ok(await wait(page.getByRole('heading', { name: 'Amina Experte' })), 'directory lists a public, consenting profile');
  ok(!(await page.getByText('Moussa Membre').count()), 'members-only profile hidden from visitors');
  ok(await wait(page.getByText('Expert·e vérifié·e').first()), 'verified badge shown with label');
  ok(await wait(page.getByRole('link', { name: 'Gouvernance locale' })), 'published community listed');
  ok(!(await page.getByText('Communauté brouillon').count()), 'draft community not listed');
  ok(!log.some((l) => /GET \/rest\/v1\/profiles\?/.test(l) && !l.includes('id=eq.')), 'directory never reads the profiles table');
  await axeOk('connect directory');
  await page.getByPlaceholder('Nom, fonction, organisation…').fill('zzz');
  ok(await wait(page.getByText('Aucun profil ne correspond')), 'directory search filters');
  await page.getByPlaceholder('Nom, fonction, organisation…').fill('');
  await page.getByRole('link', { name: 'Gouvernance locale' }).click();
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Gouvernance locale' })), 'community page renders');
  ok(await wait(page.getByText('Discussions réservées aux membres')), 'feed hidden from visitors');
  ok(!(await page.getByText('Bienvenue à toutes').count()), 'no post content for visitors');
  ok(await wait(page.getByRole('link', { name: 'Se connecter pour rejoindre' })), 'visitor invited to sign in to join');
  await axeOk('community page signed out');
  await page.goto(U + '/fr/connect/communaute-brouillon');
  ok(await wait(page.getByText('Communauté introuvable')), 'draft community URL → not found');
  await page.getByRole('button', { name: /Rechercher/ }).first().click();
  const sc = page.getByRole('combobox', { name: 'Rechercher' });
  await sc.fill('gouvernance locale');
  ok(await wait(page.getByRole('option', { name: /Gouvernance locale.*Communauté/ })), 'search finds published community');
  await sc.fill('amina');
  ok(await wait(page.getByRole('option', { name: /Amina Experte.*Membre/ })), 'search finds public directory entry');
  await sc.fill('moussa');
  ok(await wait(page.getByText('Aucun résultat publié pour cette recherche.')), 'search never returns members-only profiles to visitors');
  await sc.fill('brouillon communauté');
  ok(await wait(page.getByText('Aucun résultat publié pour cette recherche.')), 'search never returns draft communities');
  await page.keyboard.press('Escape');

  // ── Phase 5: learner joins, posts, edits, reports
  await page.goto(U + '/fr/connexion?next=/fr/connect/gouvernance-locale');
  await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-3');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/connect/gouvernance-locale');
  await page.getByRole('button', { name: 'Rejoindre' }).click();
  ok(await wait(page.getByText('Bienvenue dans la communauté !')), 'learner joins');
  ok(log.some((l) => l === 'JOIN learner@agac.test k1'), 'membership written for the signed-in user');
  ok(await wait(page.getByText('Bienvenue à toutes et à tous !')), 'member reads the feed');
  await page.getByRole('button', { name: 'Publier' }).click();
  ok(await wait(page.getByText('Le message est vide.')), 'empty post rejected client-side');
  await page.getByLabel('Nouveau message').last().fill('Qui travaille sur les plans locaux ?');
  await page.getByRole('button', { name: 'Publier' }).click();
  ok(await wait(page.getByText('Qui travaille sur les plans locaux ?')), 'post published and shown');
  const myPost = page.getByRole('listitem').filter({ hasText: 'Qui travaille sur les plans locaux ?' });
  await myPost.getByRole('button', { name: 'Modifier' }).click();
  await page.getByLabel('Modifier le message').fill('Qui travaille sur les plans climat locaux ?');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Qui travaille sur les plans climat locaux ?')), 'author edits own post');
  ok(await wait(page.getByText('· modifié')), 'edited post marked');
  const other = page.getByRole('listitem').filter({ hasText: 'Bienvenue à toutes' });
  ok(!(await other.getByRole('button', { name: 'Modifier' }).count()), 'no edit on others\' posts');
  ok(!(await page.getByRole('button', { name: 'Masquer' }).count()), 'members have no moderation tools');
  await other.getByRole('button', { name: 'Signaler' }).click();
  await page.getByLabel('Motif du signalement').fill('Hors sujet');
  await page.getByRole('button', { name: 'Envoyer le signalement' }).click();
  ok(await wait(page.getByText('Signalement envoyé aux modérateur·rice·s.')), 'report sent');
  ok(log.some((l) => l.startsWith('REPORT') && l.includes('"post_id":"q1"')), 'report written');
  await axeOk('community page member');
  await page.goto(U + '/fr/connect');
  ok(await wait(page.getByRole('heading', { name: 'Moussa Membre' })), 'members-only profile visible once signed in');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'learner signed out (connect)');
  await page.goto(U + '/fr/connect');
  ok(await wait(page.getByRole('heading', { name: 'Amina Experte' })) && !(await page.getByText('Moussa Membre').count()), 'members-only profile hidden again after sign-out');

  // ── Phase 5: admin moderates and manages communities
  await page.goto(U + '/fr/connexion?next=/fr/connect/gouvernance-locale');
  await page.getByLabel('Adresse e-mail').fill('admin@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/connect/gouvernance-locale');
  ok(await wait(page.getByText('1 signalement(s)')), 'moderator sees open report');
  await page.getByRole('button', { name: 'Marquer comme traités' }).click();
  ok(await wait(page.getByText('Signalements traités.')), 'reports resolved');
  const lp = page.getByRole('listitem').filter({ hasText: 'plans climat locaux' });
  await lp.getByRole('button', { name: 'Masquer' }).click();
  await page.getByLabel('Motif du masquage (visible par l\'auteur·e)').fill('Doublon');
  await page.getByRole('button', { name: 'Masquer le message' }).click();
  ok(await wait(page.getByText('Masqué par la modération, Doublon')), 'moderator hides a post with a reason');
  ok(await wait(page.getByRole('button', { name: 'Rétablir' })), 'hidden post can be restored');
  await axeOk('community page moderator');
  await page.goto(U + '/fr/espace');
  ok(await wait(page.getByRole('link', { name: /Communautés \(CMS\)/ })), 'staff sees communities CMS shortcut');
  await page.goto(U + '/fr/admin/communautes');
  ok(await wait(page.getByRole('row', { name: /Communauté brouillon/ }).getByText(/Manque/)), 'community CMS flags missing EN description');
  ok(await page.getByRole('row', { name: /Communauté brouillon/ }).getByRole('button', { name: /Valider & publier/ }).isDisabled(), 'publish disabled while incomplete');
  await axeOk('communities CMS');
  await page.getByRole('button', { name: 'Nouvelle communauté' }).click();
  await page.getByLabel('Nom (FR)').fill('Eau et résilience');
  await page.getByRole('button', { name: 'Enregistrer la communauté' }).click();
  ok(await wait(page.getByRole('dialog').getByText('Indiquez les noms FR et EN.')), 'both names required');
  await page.getByLabel('Nom (EN)').fill('Water and resilience');
  await axeOk('community editor drawer');
  await page.getByRole('button', { name: 'Enregistrer la communauté' }).click();
  ok(await wait(page.getByText('Communauté enregistrée.')), 'community saved');
  ok(log.some((l) => l.startsWith('INSERT communities') && l.includes('"slug":"eau-et-resilience"') && l.includes('"status":"draft"')), 'community inserted as draft with slug');
  await page.getByRole('row', { name: /Gouvernance locale/ }).getByRole('button', { name: 'Membres' }).click();
  ok(await wait(page.getByRole('dialog').getByText('Léa Learner').or(page.getByRole('dialog').getByText('Membre sans nom').first())), 'members panel lists members');
  await page.getByRole('dialog').getByRole('button', { name: /Nommer modérateur·rice/ }).first().click();
  ok(await wait(page.getByRole('dialog').getByRole('button', { name: /Retirer la modération/ })), 'admin appoints a moderator');
  ok(log.some((l) => l === 'ROLE {"role":"moderator"}'), 'role change sent to server');
  await axeOk('members panel');
  await page.getByRole('button', { name: 'Fermer', exact: true }).last().click();
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'admin signed out (connect)');

  // ── Lot 5: Climate Solutions Lab tracker (signed out)
  await page.goto(U + '/fr/innovations-opportunites-marketplace');
  const lab = page.locator('#solutions-lab');
  ok(await wait(lab.getByRole('heading', { name: 'AGAC Climate Solutions Lab' })), 'Solutions Lab section shown');
  ok(await wait(lab.getByRole('heading', { name: 'Foyers améliorés' })) && await wait(lab.getByRole('heading', { name: 'Jardins scolaires' })), 'published projects listed');
  ok(!(await lab.getByText('Projet en revue').count()), 'project under review not listed');
  ok(PRJ_SELECTS.length > 0 && PRJ_SELECTS.every((s) => !s.includes('consent_on')), 'consent date never requested by the public page');
  const verifiedCard = lab.locator('li[data-project="foyers-ameliores"]');
  ok(await wait(verifiedCard.getByText('Vérifié de façon indépendante', { exact: true })) && await wait(verifiedCard.getByText('Achevé', { exact: true })), 'verified badge and stage shown as text');
  await verifiedCard.getByText('Détails du projet').click();
  ok(await wait(verifiedCard.getByText('310 foyers en service.')) && (await verifiedCard.getByRole('link', { name: /Consulter la preuve/ }).getAttribute('href')) === 'https://example.org/rapport-foyers', 'verified results shown with the verifier and evidence link');
  const selfCard = lab.locator('li[data-project="jardins-scolaires"]');
  ok(await wait(selfCard.getByText("Déclaré par l'équipe", { exact: true })), 'self-reported project labelled as such');
  await selfCard.getByText('Détails du projet').click();
  ok(await wait(selfCard.getByText(/objectifs de l'équipe, non vérifiés/)) && await wait(selfCard.getByText('Former 40 jeunes.')), 'expected outcomes labelled as unverified aims');
  ok(!(await page.getByText('Chiffre non vérifié 999.').count()), 'unverified result text never displayed');
  const flagCard = lab.locator('li[data-project="drapeau-sans-preuve"]');
  ok(await wait(flagCard.getByText("Déclaré par l'équipe", { exact: true })) && !(await flagCard.getByText('Vérifié de façon indépendante', { exact: true }).count()) && !(await page.getByText('Chiffre sans preuve 777.').count()), 'verified flag without evidence is not shown as verified');
  await axeOk('solutions lab tracker');
  await lab.getByLabel('Vérification des résultats').selectOption('verified');
  ok(await wait(lab.getByText(/^1$/).first()) && !(await lab.getByRole('heading', { name: 'Jardins scolaires' }).count()), 'verification filter keeps only verified projects');
  await lab.getByLabel('Vérification des résultats').selectOption('');
  await lab.getByLabel('Étape du projet').selectOption('proposed');
  ok(await wait(lab.getByText('Aucun projet ne correspond')), 'empty filter result explained');
  await page.goto(U + '/en/innovations-opportunities-marketplace');
  ok(await wait(page.locator('#solutions-lab').getByRole('heading', { name: 'Improved cookstoves' })) && await wait(page.locator('li[data-project="foyers-ameliores"]').getByText('Independently verified', { exact: true })), 'tracker in English');
  await page.goto(U + '/ar/innovations-opportunities-marketplace');
  ok(await wait(page.locator('li[data-project="foyers-ameliores"]').getByText('مُتحقَّق منه بصورة مستقلة', { exact: true })), 'tracker in Arabic');
  await axeOk('solutions lab tracker (ar)');

  // ── Phase 6: opportunities (signed out)
  await page.goto(U + '/fr/innovations-opportunites-marketplace');
  ok(await wait(page.getByRole('link', { name: 'Bourse hydrologie' })), 'published, open opportunity listed');
  ok(await wait(page.getByText('Financement en préparation')), 'fund-in-preparation notice shown');
  ok(!(await page.getByText('Prix clos').count()), 'closed opportunity hidden by default');
  ok(!(await page.getByText('Appel en revue').count()), 'opportunity under review not listed');
  ok(!(await page.getByRole('button', { name: /Enregistrer/ }).count()), 'no save button for visitors');
  await axeOk('opportunities list');
  await page.getByLabel(/Afficher les opportunités clôturées/).check();
  ok(await wait(page.getByRole('link', { name: 'Prix clos' })) && await wait(page.getByText(/Clôturé ·/)), 'closed opportunity shown on request, labelled in text');
  await page.getByLabel(/Afficher les opportunités clôturées/).uncheck();
  await page.getByLabel("Type d'opportunité").selectOption('scholarship');
  ok(await wait(page.getByRole('link', { name: 'Bourse hydrologie' })), 'type filter keeps matching opportunity');
  await page.getByRole('link', { name: 'Bourse hydrologie' }).click();
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Bourse hydrologie' })), 'opportunity page renders');
  ok((await page.getByRole('link', { name: /Candidater sur le site officiel/ }).getAttribute('href')) === 'https://example.org/bourse-hydrologie', 'official page link (https) shown');
  ok(await wait(page.getByText(/Vérifié le/)), 'source check date shown');
  ok((await page.locator('article strong, main strong', { hasText: '18 à 30 ans' }).count()) >= 1, 'eligibility rendered from safe markdown');
  await axeOk('opportunity page');
  await page.goto(U + '/fr/innovations-opportunites-marketplace/prix-clos');
  ok(await wait(page.getByText(/Clôturé ·/)) && !(await page.getByRole('link', { name: /Candidater sur le site officiel/ }).count()), 'closed opportunity: no apply button');
  await page.goto(U + '/fr/innovations-opportunites-marketplace/appel-en-revue');
  ok(await wait(page.getByText('Opportunité introuvable')), 'unpublished opportunity URL → not found');
  await page.goto(U + '/en/innovations-opportunities-marketplace/bourse-hydrologie');
  ok(await wait(page.getByRole('heading', { level: 1, name: 'Hydrology scholarship' })), 'opportunity page in English');
  await page.goto(U + '/fr');
  await page.getByRole('button', { name: /Rechercher/ }).first().click();
  await page.getByRole('combobox', { name: 'Rechercher' }).fill('hydrologie');
  ok(await wait(page.getByRole('option', { name: /Bourse hydrologie.*Opportunité/ })), 'search finds published opportunity');
  await page.getByRole('combobox', { name: 'Rechercher' }).fill('appel en revue');
  ok(await wait(page.getByText('Aucun résultat publié pour cette recherche.')), 'search never returns opportunities under review');
  await page.keyboard.press('Escape');
  await page.goto(U + '/fr/assistant');
  ok(await wait(page.getByText('Connexion requise')), 'assistant asks visitors to sign in');
  ok(!ASKED.length, 'no assistant call made for visitors');
  await axeOk('assistant signed out');

  // ── Phase 6: learner saves an opportunity and uses the assistant
  await page.goto(U + '/fr/connexion?next=/fr/innovations-opportunites-marketplace');
  await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-3');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/innovations-opportunites-marketplace');
  await page.getByRole('button', { name: /Enregistrer : Bourse hydrologie/ }).click();
  ok(await wait(page.getByRole('button', { name: /Enregistrée : Bourse hydrologie/ })), 'learner saves an opportunity (aria-pressed state)');
  ok(log.some((l) => l === 'SAVE learner@agac.test o1'), 'save written for the signed-in user');
  await page.goto(U + '/fr/espace');
  ok(await wait(page.getByRole('heading', { name: 'Opportunités enregistrées' })) && await wait(page.getByRole('link', { name: 'Bourse hydrologie' })), 'workspace lists saved opportunities');
  await page.goto(U + '/fr/assistant');
  ok(await wait(page.getByText('17 question(s) restante(s) sur 24 h')), 'remaining quota shown');
  await page.getByRole('button', { name: 'Poser la question' }).click();
  ok(await wait(page.getByText("Posez une question d'au moins 3 caractères.")), 'empty question rejected client-side');
  await page.getByLabel('Votre question').fill('Quelles formations et bourses sur l\'eau ?');
  await page.getByRole('button', { name: 'Poser la question' }).click();
  ok(await wait(page.getByRole('heading', { name: 'Réponse' })), 'answer displayed');
  ok(ASKED.length === 1 && ASKED[0].lang === 'fr' && ASKED[0].auth === 'Bearer ' && /eau/.test(ASKED[0].question), 'function called with the user session token, question and language');
  ok(await wait(page.getByRole('link', { name: 'Source 1' })) && (await page.getByRole('link', { name: 'Source 2' }).getAttribute('href')) === '#source-2', 'inline citations link to the source list');
  ok((await page.getByRole('link', { name: 'Gouvernance climatique' }).last().getAttribute('href')) === '/fr/formation/gouvernance-climatique', 'cited course links to its platform page');
  ok((await page.getByRole('link', { name: 'Bourse hydrologie' }).last().getAttribute('href')) === '/fr/innovations-opportunites-marketplace/bourse-hydrologie', 'cited opportunity links to its platform page');
  ok(await wait(page.getByText('16 question(s) restante(s) sur 24 h')), 'remaining quota updated from the reply');
  await axeOk('assistant answer');
  await page.getByLabel('Votre question').fill('Sujet introuvable');
  await page.getByRole('button', { name: 'Poser la question' }).click();
  ok(await wait(page.getByText('Aucun contenu publié ne répond à cette question')), 'no-source reply says so honestly');
  await page.getByLabel('Votre question').fill('Question serveur');
  await page.getByRole('button', { name: 'Poser la question' }).click();
  ok(await wait(page.getByText("L'assistant n'est pas encore activé sur ce serveur.")), 'unconfigured server explained');
  await page.getByLabel('Votre question').fill('Question quota');
  await page.getByRole('button', { name: 'Poser la question' }).click();
  ok(await wait(page.getByText(/limite de questions pour les dernières 24 heures/)), 'daily limit explained');
  ok(await page.getByRole('button', { name: 'Poser la question' }).isDisabled(), 'ask button disabled once the limit is reached');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'learner signed out (phase 6)');

  // ── Phase 6: editor and admin manage opportunities
  await page.goto(U + '/fr/connexion?next=/fr/admin/opportunites');
  await page.getByLabel('Adresse e-mail').fill('editor@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-2');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/admin/opportunites');
  ok(await wait(page.getByRole('row', { name: /Appel en revue/ }).getByText(/Manque : .*résumés FR et EN.*date de vérification/)), 'CMS lists missing summary and source check');
  await axeOk('opportunities CMS');
  await page.getByRole('button', { name: 'Nouvelle opportunité' }).click();
  await page.getByLabel('Titre (FR)').fill('Appel innovation eau');
  await page.getByLabel('Page officielle (https)').fill('http://insecure.example');
  await page.getByRole('button', { name: "Enregistrer l'opportunité" }).click();
  ok(await wait(page.getByRole('dialog').getByText('La page officielle doit commencer par https://')), 'official page must be https');
  await page.getByLabel('Page officielle (https)').fill('https://example.org/appel');
  await page.getByRole('button', { name: "Vérifiée aujourd'hui" }).click();
  await axeOk('opportunity editor drawer');
  await page.getByRole('button', { name: "Enregistrer l'opportunité" }).click();
  ok(await wait(page.getByText('Opportunité enregistrée.')), 'opportunity saved');
  ok(log.some((l) => l.startsWith('INSERT opportunities') && l.includes('"slug":"appel-innovation-eau"') && l.includes('"status":"draft"') && l.includes('"source_checked_on":"20')), 'inserted as draft with slug and check date');
  ok(!(await page.getByRole('button', { name: /Valider & publier/ }).count()), 'editor has no publish button');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'editor signed out (phase 6)');
  await page.goto(U + '/fr/connexion?next=/fr/admin/opportunites');
  await page.getByLabel('Adresse e-mail').fill('admin@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-1');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/admin/opportunites');
  ok(await page.getByRole('row', { name: /Appel en revue/ }).getByRole('button', { name: /Valider & publier/ }).isDisabled(), 'admin publish disabled while incomplete');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'admin signed out (phase 6)');

  // ── Lot 5: editor and admin manage projects
  await page.goto(U + '/fr/connexion?next=/fr/admin/projets');
  await page.getByLabel('Adresse e-mail').fill('editor@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-2');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/admin/projets');
  ok(await wait(page.getByRole('row', { name: /Projet en revue/ }).getByText(/Manque : .*résumés FR et EN.*accord de l'équipe/)), 'projects CMS lists missing summary and team agreement');
  ok(await wait(page.getByRole('row', { name: /Reboisement sans preuve/ }).getByText(/organisme vérificateur, date et preuve/)), 'projects CMS flags verification without evidence');
  await axeOk('projects CMS');
  await page.getByRole('button', { name: 'Nouveau projet' }).click();
  await page.getByLabel('Titre (FR)').fill('Briques compressées');
  await page.getByLabel(/Page publique de l'équipe/).fill('http://insecure.example');
  await page.getByRole('button', { name: 'Enregistrer le projet' }).click();
  ok(await wait(page.getByRole('dialog').getByText('Les liens doivent commencer par https://')), 'project links must be https');
  await page.getByLabel(/Page publique de l'équipe/).fill('');
  ok(!(await page.getByRole('dialog').getByLabel('Résultats vérifiés (FR)').count()), 'no results field until independent verification is chosen');
  await page.getByRole('dialog').getByLabel('Nature des résultats').selectOption('independently_verified');
  ok(await wait(page.getByRole('dialog').getByLabel('Résultats vérifiés (FR)')), 'results field appears with verification details');
  await page.getByRole('dialog').getByLabel('Nature des résultats').selectOption('self_reported');
  await page.getByRole('button', { name: "Reçu aujourd'hui" }).click();
  await axeOk('project editor drawer');
  await page.getByRole('button', { name: 'Enregistrer le projet' }).click();
  ok(await wait(page.getByText('Projet enregistré.')), 'project saved');
  ok(log.some((l) => l.startsWith('INSERT climate_projects') && l.includes('"slug":"briques-compressees"') && l.includes('"status":"draft"') && l.includes('"consent_on":"20') && l.includes('"verified_results_fr":null')), 'project inserted as draft with consent date and no results');
  ok(!(await page.getByRole('button', { name: /Valider & publier/ }).count()), 'editor has no project publish button');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'editor signed out (lot 5)');
  await page.goto(U + '/fr/admin/projets');
  ok(await wait(page.getByRole('heading', { name: 'Connexion requise' })) && !(await page.getByRole('button', { name: 'Nouveau projet' }).count()), 'projects CMS requires sign-in');

  // ── Lot 7: results framework (signed out, then editor)
  await page.goto(U + '/fr/agac-2025#cadre-resultats');
  const rf = page.locator('#cadre-resultats');
  ok(await wait(rf.getByRole('heading', { name: 'Cadre de résultats' })) && await rf.locator('[data-results-chain] li').count() === 3, 'results framework: section and three-level results chain');
  ok(await wait(rf.locator('li[data-indicator="R1.1"]')) && await rf.locator('li[data-indicator]').count() === 4 && !(await rf.getByText('Indicateur en revue').count()), 'results framework: only published indicators listed');
  const r11 = rf.locator('li[data-indicator="R1.1"]');
  ok(await wait(r11.getByText('Cible 2027 : 12 sessions')) && await wait(r11.getByText('Valeur déclarée', { exact: true })), 'validated target and declared output value shown in the summary');
  await r11.locator('summary').click();
  ok(await wait(r11.getByText(/Validée par Direction exécutive ISEC CHAD/)) && await wait(r11.getByText(/non vérifiée de façon indépendante/)) && await wait(r11.getByText('Équipe suivi et évaluation')), 'target validation, declared status and responsible team stated');
  const r12 = rf.locator('li[data-indicator="R1.2"]');
  ok(await wait(r12.getByText('Cible à définir', { exact: true })) && !(await r12.getByText(/50/).count()), 'target without validation shown as to be set, number hidden');
  const r21 = rf.locator('li[data-indicator="R2.1"]');
  await r21.locator('summary').click();
  ok(await wait(r21.getByText('Aucune valeur publiée')) && !(await r21.getByText('64').count()), 'declared outcome value never displayed');
  const r22 = rf.locator('li[data-indicator="R2.2"]');
  await r22.locator('summary').click();
  ok(await wait(r22.getByText('Valeur vérifiée', { exact: true })) && (await r22.getByRole('link', { name: /Document de preuve/ }).getAttribute('href')) === 'https://example.org/evaluation', 'verified outcome value shown with verifier and evidence link');
  ok(await rf.locator('[data-level="impact"]').getByText('Aucun indicateur publié à ce niveau.').isVisible(), 'empty level stated, not filled');
  await axeOk('results framework section');
  await page.goto(U + '/fr/connexion?next=/fr/admin/resultats');
  await page.getByLabel('Adresse e-mail').fill('editor@agac.test');
  await page.getByLabel('Mot de passe').fill('correct-horse-2');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL('**/fr/admin/resultats');
  ok(await wait(page.getByRole('row', { name: /Indicateur en revue/ }).getByText(/Manque : .*définitions FR et EN.*équipe responsable/)), 'results CMS lists missing definition and responsible team');
  ok(await wait(page.getByRole('row', { name: /Ressources publiées/ }).getByText(/validation \(instance et date\)/)), 'results CMS flags a target without validation');
  ok(await wait(page.getByRole('row', { name: /Participants appliquant/ }).getByText(/un effet ou un impact doit être vérifié/)), 'results CMS flags an unverified outcome value');
  await axeOk('results CMS');
  await page.getByRole('button', { name: 'Nouvel indicateur' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Code').fill('R 3');
  await dlg.getByLabel('Nom (FR)').fill('Certificats délivrés');
  await page.getByRole('button', { name: "Enregistrer l'indicateur" }).click();
  ok(await wait(dlg.getByText(/Le code doit être court/)), 'indicator code format checked');
  await dlg.getByLabel('Code').fill('R1.3');
  await dlg.getByLabel('Équipe ou fonction responsable').fill('suivi@example.org');
  await page.getByRole('button', { name: "Enregistrer l'indicateur" }).click();
  ok(await wait(dlg.getByText(/pas une adresse e-mail/)), 'responsible party cannot be an email address');
  await dlg.getByLabel('Équipe ou fonction responsable').fill('Équipe pédagogique');
  ok(!(await dlg.getByLabel('Organisme indépendant').count()), 'no verifier fields until verified is chosen');
  await dlg.getByLabel('Statut de la valeur').selectOption('verified');
  ok(await wait(dlg.getByLabel('Organisme indépendant')), 'verifier fields appear for a verified value');
  await dlg.getByLabel('Statut de la valeur').selectOption('');
  await dlg.getByLabel('Valeur cible').fill('30');
  await axeOk('indicator editor drawer');
  await page.getByRole('button', { name: "Enregistrer l'indicateur" }).click();
  ok(await wait(page.getByText('Indicateur enregistré.')), 'indicator saved');
  ok(log.some((l) => l.startsWith('INSERT results_indicators') && l.includes('"code":"R1.3"') && l.includes('"status":"draft"') && l.includes('"target_value":30') && l.includes('"verified_by":null')), 'indicator inserted as draft with its target and no verifier');
  ok(!(await page.getByRole('button', { name: /Valider & publier/ }).count()), 'editor has no indicator publish button');
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
  ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'editor signed out (lot 7)');
  await page.goto(U + '/fr/admin/resultats');
  ok(await wait(page.getByRole('heading', { name: 'Connexion requise' })) && !(await page.getByRole('button', { name: 'Nouvel indicateur' }).count()), 'results CMS requires sign-in');

  // ── Lot 8: alumni and mentoring (closed, then opened by an administrator)
  const signInAs = async (email, pw, next) => {
    await page.goto(U + '/fr/connexion?next=' + next);
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(pw);
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await page.waitForURL('**' + next);
  };
  const signOut = async (label) => {
    await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
    ok(await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), label + ' signed out (lot 8)');
  };
  await page.goto(U + '/fr/connect#anciens-mentorat');
  const am = page.locator('#anciens-mentorat');
  ok(await wait(am.getByRole('heading', { name: 'Anciens et mentorat' })) && await am.locator('[data-alumni-rules] li').count() === 7, 'alumni: section and its seven rules');
  ok(await wait(am.getByText('Ouverture après validation des politiques')) && await am.locator('[data-policy]').count() === 2 && await am.getByText('En attente de validation par ISEC CHAD.').count() === 2, 'alumni: closed, both policies awaiting validation');
  ok(!(await am.locator('[data-alumni-list], [data-mentor-list]').count()), 'alumni: no list while closed');
  ok(!log.some((l) => l.includes('/rest/v1/alumni_directory')), 'alumni: directories not even requested while closed and signed out');
  await axeOk('alumni section (closed)');
  await signInAs('learner@agac.test', 'correct-horse-3', '/fr/espace');
  ok(await wait(page.locator('[data-my-alumni]').getByText(/ouvrira lorsque ISEC CHAD aura validé/)), 'workspace: alumni closed message, no form');
  ok(!(await page.getByRole('button', { name: 'Envoyer ma demande' }).count()), 'workspace: no alumni request form while closed');
  await page.goto(U + '/fr/admin/anciens');
  ok(await wait(page.getByRole('heading', { name: 'Accès refusé' })), 'alumni admin refused to a learner');
  await signOut('learner');
  await signInAs('editor@agac.test', 'correct-horse-2', '/fr/espace');
  await page.goto(U + '/fr/admin/anciens');
  ok(await wait(page.getByRole('heading', { name: 'Accès refusé' })), 'alumni admin refused to an editor');
  ok(!(await page.getByRole('link', { name: /Anciens et mentorat \(administration\)/ }).count()), 'editor has no alumni admin shortcut');
  await signOut('editor');

  await signInAs('admin@agac.test', 'correct-horse-1', '/fr/admin/anciens');
  ok(await wait(page.getByText('Réseau fermé')), 'admin: network shown as closed');
  await axeOk('alumni admin');
  const pf = page.locator('form[aria-labelledby="pf-title"]');
  await pf.getByLabel('Version').fill('1.0');
  await pf.getByLabel('Titre du document').fill('Politique de consentement du réseau AGAC');
  await pf.getByLabel(/Lien public du document/).fill('http://isec-chad.test/consentement.pdf');
  await pf.getByLabel(/Validé par/).fill("Conseil d'administration");
  await pf.getByLabel('Date de validation').fill('2026-11-20');
  await pf.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText(/doit commencer par https/)), 'admin: policy link must be https');
  await pf.getByLabel(/Lien public du document/).fill('https://isec-chad.test/consentement.pdf');
  await pf.getByLabel(/Validé par/).fill('direction@isec-chad.test');
  await pf.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText(/pas une adresse e-mail/)), 'admin: validating body is not an email address');
  await pf.getByLabel(/Validé par/).fill("Conseil d'administration");
  await pf.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Politique enregistrée.')) && log.some((l) => l.startsWith('INSERT programme_policies') && l.includes('"kind":"alumni_consent"') && l.includes('"validated_on":"2026-11-20"')), 'admin: consent policy recorded');
  ok(await wait(page.getByText('Réseau fermé')), 'admin: one policy does not open the network');
  await pf.locator('select').first().selectOption('child_protection');
  await pf.getByLabel('Version').fill('1.0');
  await pf.getByLabel('Titre du document').fill("Politique de protection de l'enfance");
  await pf.getByLabel(/Lien public du document/).fill('https://isec-chad.test/protection.pdf');
  await pf.getByLabel(/Validé par/).fill("Conseil d'administration");
  await pf.getByLabel('Date de validation').fill('2026-11-20');
  await pf.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Réseau ouvert')) && await page.locator('tr[data-policy-row]').count() === 2, 'admin: both policies open the network');
  await pf.locator('select').first().selectOption('alumni_consent');
  ok(await wait(pf.getByText(/retirez-la avant d'enregistrer/)), 'admin: a second open version of a policy is blocked');
  await signOut('admin');

  await signInAs('learner@agac.test', 'correct-horse-3', '/fr/espace');
  const my = page.locator('[data-my-alumni]');
  ok(await wait(my.getByRole('heading', { name: 'Rejoindre le réseau des anciens' })), 'workspace: alumni request form once open');
  await my.getByRole('button', { name: 'Envoyer ma demande' }).click();
  ok(await wait(my.getByText('Confirmez que vous avez 18 ans ou plus.')), 'workspace: adult attestation required');
  await my.getByLabel("J'ai 18 ans ou plus.").first().check();
  await my.getByLabel(/J'accepte d'apparaître dans la liste des anciens/).check();
  ok((await my.getByRole('link', { name: /politique de consentement \(version 1.0\)/ }).getAttribute('href')) === 'https://isec-chad.test/consentement.pdf', 'workspace: consent links to the policy in force');
  await axeOk('workspace alumni form');
  await my.getByRole('button', { name: 'Envoyer ma demande' }).click();
  ok(await wait(my.locator('[data-alumni-status="requested"]')) && log.some((l) => l.startsWith('INSERT alumni_members') && l.includes('"adult_attested":true') && l.includes('"consent_listing":true') && !l.includes('"status"')), 'workspace: alumni request sent without a self-declared status');
  ok(await wait(my.getByText('Vous avez accepté d\'apparaître dans la liste des anciens.')), 'workspace: consent recorded against the policy in force');
  await my.getByRole('button', { name: 'Préparer mon offre' }).click();
  await my.getByRole('button', { name: 'Gouvernance' }).first().click().catch(() => {});
  await my.getByLabel(/Présentation \(20 à 600/).fill('Écrivez-moi à moi@example.org pour un accompagnement.');
  await my.getByRole('button', { name: 'Envoyer mon offre' }).click();
  ok(await wait(my.getByText(/Choisissez au moins une langue|N'indiquez ni adresse/)), 'workspace: mentor offer checked before sending');
  await page.goto(U + '/fr/connect#anciens-mentorat');
  ok(await wait(am.locator('[data-alumni-list]').getByText(/Aucun ancien ou ancienne/)), 'connect: unconfirmed alumnus not listed');
  const mc = am.locator('li[data-mentor="mp1"]');
  ok(await wait(mc.getByText('Mentor Fixture', { exact: true }).first()) && await wait(mc.getByText('2 place(s) libre(s)')), 'connect: approved mentor listed with open places');
  ok(!(await am.getByText(/@/).count()), 'connect: no email address shown');
  await mc.getByRole('button', { name: /Demander un mentorat/ }).click();
  await mc.getByLabel(/Votre message/).fill('Pouvez-vous me rappeler au +235 66 12 34 56 svp ?');
  await mc.getByLabel("J'ai 18 ans ou plus.").check();
  await mc.getByRole('button', { name: 'Envoyer la demande' }).click();
  ok(await wait(mc.getByText(/N'indiquez ni adresse e-mail ni numéro/)), 'connect: no phone number in a mentoring request');
  await mc.getByLabel(/Votre message/).fill('Je prépare un projet de reboisement communautaire et cherche un accompagnement.');
  await axeOk('mentoring request form');
  await mc.getByRole('button', { name: 'Envoyer la demande' }).click();
  ok(await wait(mc.getByText(/Demande envoyée/)) && log.some((l) => l.startsWith('INSERT mentorship_requests') && l.includes('"mentor_id":"mp1"') && l.includes('"mentee_adult_attested":true')), 'connect: mentoring request sent');
  await page.goto(U + '/fr/espace');
  const ms = page.locator('[data-mentorships]');
  ok(await wait(ms.getByText('À Mentor Fixture')) && await wait(ms.getByText('En attente de réponse')), 'workspace: own request listed with its status');
  await ms.getByRole('button', { name: 'Retirer ma demande' }).click();
  ok(await wait(ms.getByText('Demande retirée.')) && log.some((l) => l.startsWith('PATCH mentorship_requests') && l.includes('"status":"withdrawn"')), 'workspace: mentee withdraws a request');
  await my.getByRole('button', { name: 'Faire un signalement' }).click();
  await my.getByLabel("Ce qui s'est passé").fill('Un message reçu en dehors de la plateforme me met mal à l\'aise.');
  await my.getByRole('button', { name: 'Envoyer le signalement' }).click();
  ok(await wait(my.getByText(/Signalement transmis aux administrateurs/)) && log.some((l) => l.startsWith('INSERT safeguarding_reports')), 'workspace: safeguarding report sent');
  await signOut('learner');

  await signInAs('admin@agac.test', 'correct-horse-1', '/fr/admin/anciens');
  const arow = page.locator('tr[data-alumni-row="requested"]');
  ok(await wait(arow.getByRole('rowheader', { name: /Léa Learner/ })), 'admin: alumni request listed with the member name');
  await arow.getByRole('button', { name: /^Confirmer/ }).click();
  ok(await wait(page.locator('tr[data-alumni-row="confirmed"]')) && log.some((l) => l.startsWith('PATCH alumni_members') && l.includes('"status":"confirmed"')), 'admin: confirms an alumni participation');
  const rep = page.locator('li[data-report="open"]');
  ok(await wait(rep.getByText(/mal à l'aise/)), 'admin: safeguarding report visible to administrators');
  await rep.getByLabel(/Note de suivi/).fill('Échange avec la personne le jour même.');
  await rep.getByRole('button', { name: 'Marquer comme traité' }).click();
  ok(await wait(page.locator('li[data-report="resolved"]')), 'admin: report marked as handled');
  await page.goto(U + '/fr/connect#anciens-mentorat');
  ok(await wait(am.locator('[data-alumni-list]').getByText('Léa Learner')), 'connect: confirmed and consenting alumnus listed for members');
  await signOut('admin');
  await page.goto(U + '/fr/connect#anciens-mentorat');
  ok(await wait(am.getByRole('link', { name: 'Se connecter' })) && !(await am.locator('[data-alumni-list]').count()), 'connect: lists hidden from visitors once open');
  ok(await wait(am.locator('[data-policy="child_protection"]').getByRole('link', { name: /Lire le document/ })), 'connect: policies in force linked publicly');

  // ── Phase 7: sign-in never redirects off-site (backslash / protocol-relative tricks)
  for (const evil of ['/\\evil.example', '//evil.example', 'https://evil.example', '/fr/../../evil']) {
    await page.goto(U + '/fr/connexion?next=' + encodeURIComponent(evil));
    await page.getByLabel('Adresse e-mail').fill('learner@agac.test');
    await page.getByLabel('Mot de passe').fill('correct-horse-3');
    await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
    await page.waitForURL('**/fr/espace', { timeout: 6000 }).catch(() => {});
    ok(page.url().startsWith(U + '/fr/espace'), `next=${evil} lands on the workspace, not off-site: ` + page.url());
    await page.getByRole('button', { name: 'Se déconnecter' }).first().click();
    await page.getByRole('link', { name: 'Mon espace' }).first().waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
  }

  // ── Phase 4: learner deletes own account (English UI)
  await page.goto(U + '/en/sign-in');
  await page.getByLabel('Email address').fill('learner@agac.test');
  await page.getByLabel('Password').fill('correct-horse-3');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/en/workspace');
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete permanently' }).click();
  await page.waitForURL(U + '/en', { timeout: 6000 }).catch(() => {});
  ok(RPC.includes('learner@agac.test'), 'delete_my_account RPC called for the signed-in user');
  ok(page.url() === U + '/en' || page.url() === U + '/en/', 'redirected home after deletion: ' + page.url());

  ok(errors.length === 0, 'no uncaught page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await b.close();
})();
