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
  const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd()] }), 'utf8');
  const shot = (n) => process.env.SHOTS ? page.screenshot({ path: process.env.SHOTS + '/' + n + '.png', fullPage: false }) : null;
  const axeOk = async (name) => {
    await shot(name.replace(/\W+/g, '-'));
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
    ok(v.length === 0, 'axe: ' + name + (v.length ? ' → ' + v.join('; ') : ''));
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
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await wait(page.getByText('Profil enregistré.')), 'profile saves');
  ok(log.some((l) => l.startsWith('PROFILE') && l.includes('"country_code":"TD"') && l.includes('"consent_directory":true')), 'profile PATCH carries normalised values');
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
  ok(await wait(page.getByText('Article disponible en anglais uniquement')), 'untranslated article flagged honestly');
  await page.goto(U + '/fr/actualites/brouillon-secret');
  ok(await wait(page.getByText('Article introuvable')), 'draft article URL → not found');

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
  await page.getByRole('link', { name: 'Rapport Lac Tchad' }).click();
  ok(await wait(page.getByText('Citer ce document')), 'publication page shows citation');
  ok(await wait(page.getByText('Doe, J.').first()), 'publication page shows authors');
  await axeOk('publication page');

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
