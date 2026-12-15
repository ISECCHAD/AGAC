const { chromium } = require('playwright');
(async () => { const b = await chromium.launch();
  for (const [url, out] of [['http://localhost:4180/AGAC/fr', 'hl-pages'], ['http://localhost:4174/fr', 'hl-mock']]) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  const sec = p.locator('section[aria-labelledby=highlights-title]'); await sec.scrollIntoViewIfNeeded(); await p.waitForTimeout(2000);
  await sec.screenshot({ path: '/tmp/claude-0/s/487300917272/scratchpad/' + out + '.png' }); await c.close(); }
  await b.close(); })();
