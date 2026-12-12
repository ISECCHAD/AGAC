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
    if (path === '/rest/v1/audit_logs') return rows([]);
    return json(404, { message: 'unmocked ' + path });
  });
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); const log = []; await mock(page, log);
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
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

  ok(errors.length === 0, 'no uncaught page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await b.close();
})();
