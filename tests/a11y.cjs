const { chromium } = require('playwright'); const axe = require('fs').readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd()] }), 'utf8');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
for (const path of ['/fr', '/en/climate-intelligence', '/fr/partenaires', '/en/partners/sei', '/fr/agac-2025', '/en/contact', '/fr/admin/partenaires', '/en/design-system', '/fr/formation', '/en/explore', '/fr/a-propos', '/fr/actualites', '/en/data-lab', '/fr/admin/actualites', '/en/admin/library', '/fr/actualites/inexistant', '/fr/formation', '/en/learning/x', '/fr/admin/formations', '/fr/connect', '/en/connect/x', '/fr/admin/communautes', '/fr/innovation-opportunites', '/en/innovation-opportunities/x', '/fr/assistant', '/en/assistant', '/fr/admin/opportunites', '/fr/data-lab']) {
  await p.goto((process.env.E2E_URL || 'http://localhost:4173') + path); await p.waitForTimeout(500); await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map(v => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0,2).map(n => n.target.join(' ')).join(' | ')}`));
  console.log(path, r.length ? '\n  ' + r.join('\n  ') : 'OK');
} await b.close(); })();
