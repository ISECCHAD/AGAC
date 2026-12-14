const { chromium } = require('playwright'); const settle = require('./settle.cjs'); const axe = require('fs').readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd()] }), 'utf8');
(async () => { const b = await chromium.launch(); let bad = 0;
for (const [vp, motion] of [[{ width: 1280, height: 900 }, 'no-preference'], [{ width: 390, height: 844 }, 'no-preference'], [{ width: 1280, height: 900 }, 'reduce']]) { const p = await b.newPage({ viewport: vp, reducedMotion: motion }); console.log(`— viewport ${vp.width}px, motion ${motion}`);
for (const path of ['/fr', '/en/climate-intelligence', '/fr/partenaires', '/en/partners/sei', '/fr/agac-2025', '/en/contact', '/fr/admin/partenaires', '/en/design-system', '/fr/formation', '/en/explore', '/fr/a-propos', '/fr/actualites', '/en/data-lab', '/fr/admin/actualites', '/en/admin/library', '/fr/actualites/inexistant', '/en/learning', '/en/learning/x', '/fr/admin/formations', '/fr/connect', '/en/connect/x', '/fr/admin/communautes', '/fr/innovation-opportunites', '/en/innovation-opportunities/x', '/fr/assistant', '/en/assistant', '/fr/admin/opportunites', '/fr/data-lab', '/fr/confidentialite', '/en/privacy', '/fr/certificats', '/en/certificates']) {
  await p.goto((process.env.E2E_URL || 'http://localhost:4173') + path); await p.waitForTimeout(500); await settle(p); await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map(v => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0,2).map(n => n.target.join(' ')).join(' | ')}`));
  if (vp.width < 500) { const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (w > 0) r.push(`serious horizontal-overflow: page is ${w}px wider than the screen`); }
  if (r.length) bad++;
  console.log(path, r.length ? '\n  ' + r.join('\n  ') : 'OK');
} await p.close(); }
console.log(bad ? `${bad} page checks with violations` : 'all pages OK'); process.exitCode = bad ? 1 : 0; await b.close(); })();
