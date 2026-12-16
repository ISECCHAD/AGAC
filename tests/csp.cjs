// Loads every page with the production Content-Security-Policy from public/_headers
// enforced, and fails on any violation (blocked script, style, image, font or request).
const { chromium } = require('playwright');
const fs = require('fs');
const headers = fs.readFileSync('public/_headers', 'utf8');
const csp = headers.match(/^\s*Content-Security-Policy:\s*(.+)$/m)[1].replace(/\s*upgrade-insecure-requests/, '');
const U = process.env.E2E_URL || 'http://localhost:4173';
const PAGES = ['/fr', '/en/climate-intelligence', '/fr/intelligence-climatique', '/fr/partenaires', '/en/partners/sei', '/fr/agac-2025',
  '/en/contact', '/en/design-system', '/fr/formation', '/en/explore', '/fr/a-propos', '/fr/actualites', '/en/data-lab', '/fr/connect',
  '/fr/innovations-opportunites-marketplace', '/fr/assistant', '/fr/connexion', '/fr/espace', '/fr/admin/partenaires', '/fr/page-inexistante', '/en/privacy', '/ar', '/ar/about', '/ar/climate-intelligence'];
let fail = 0;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const violations = [];
  await p.route('**/*', async (route) => {
    const req = route.request();
    if (req.resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp } });
  });
  await p.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) =>
    console.error(`CSP ${e.violatedDirective} blocked ${e.blockedURI || '(inline)'} ${e.sample || ''}`)));
  p.on('console', (m) => { if (/CSP |Content Security Policy/.test(m.text())) violations.push(m.text()); });
  for (const path of PAGES) {
    violations.length = 0;
    await p.goto(U + path); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
    // Open the search dialog too: it lazy-loads its own chunk.
    if (path === '/fr') { await p.keyboard.press('Control+k'); await p.waitForTimeout(400); await p.keyboard.press('Escape'); }
    const ok = violations.length === 0;
    if (!ok) fail++;
    console.log((ok ? 'PASS ' : 'FAIL ') + path + (ok ? '' : '\n  ' + [...new Set(violations)].join('\n  ')));
  }
  await b.close();
  console.log(`\n${PAGES.length - fail} passed, ${fail} failed`);
  process.exitCode = fail ? 1 : 0;
})();
