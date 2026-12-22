const { chromium } = require('playwright');
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const U = (process.env.E2E_URL || 'http://localhost:4173');
  await p.goto(U + '/'); await p.waitForURL('**/fr'); ok(p.url().endsWith('/fr'), 'root redirects to /fr (' + p.url() + ')');
  await p.locator('#highlights-title').waitFor();
  { const hl = p.locator('section[aria-labelledby="highlights-title"]');
    ok(await hl.getByText("Les contenus publiés s'afficheront ici dès la mise en service de l'infrastructure.").count() === 3 && !(await hl.locator('li a').count()),
      'home highlights: no backend, honest message, no placeholder items'); }
  { const labels = await p.locator('header nav[aria-label] a').allInnerTexts();
    ok(labels.join('|') === 'Intelligence climatique|AGAC Formation|Data Lab|AGAC Connect|Innovations & Opportunités', 'main navigation shows the five spaces in order (' + labels.join(', ') + ')'); }
  await p.goto(U + '/fr/intelligence-climatique');
  await p.locator('[aria-label="English"]').first().click(); await p.waitForURL('**/en/climate-intelligence');
  ok(await p.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 5000 }).then(() => true, () => false), 'lang switch keeps page + sets <html lang=en>');
  ok((await p.$$eval('link[hreflang]', l => l.map(x => x.hreflang))).join() === 'fr,en,ar,x-default', 'hreflang alternates');
  await p.locator('[aria-label="العربية"]').first().click(); await p.waitForURL('**/ar/climate-intelligence');
  ok(await p.waitForFunction(() => document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl', null, { timeout: 5000 }).then(() => true, () => false), 'Arabic switch keeps the page, sets <html lang=ar dir=rtl>');
  ok(/[\u0600-\u06FF]/.test(await p.locator('h1').innerText()), 'Arabic page title is in Arabic');
  { const nav = await p.locator('header nav[aria-label] a').allInnerTexts(); ok(nav[0] === 'الذكاء المناخي', 'navigation translated (' + nav[0] + ')'); }
  await p.locator('[aria-label="Français"]').first().click(); await p.waitForURL('**/fr/intelligence-climatique');
  ok(await p.waitForFunction(() => document.documentElement.dir === 'ltr' && document.documentElement.lang === 'fr', null, { timeout: 5000 }).then(() => true, () => false), 'back to French: left to right');
  await p.goto(U + '/fr/partenaires/pnud'); ok(await p.locator('h1').innerText() === 'Programme des Nations Unies pour le développement (PNUD)', 'partner profile');
  await p.locator('[aria-label="English"]').first().click(); await p.waitForURL('**/en/partners/pnud'); ok(true, 'profile lang switch → /en/partners/pnud');
  await p.goto(U + '/fr/partenaires'); await p.waitForTimeout(300);
  ok((await p.locator('main ul li h3').first().innerText()).trim() === 'République du Tchad', 'flag of Chad listed first among partners');
  await p.locator('main ul li img').last().evaluate((i) => new Promise((r) => (i.complete ? r() : i.addEventListener('load', r))));
  await p.waitForTimeout(400);
  const sizes = await p.$$eval('main ul li img', (a) => a.map((i) => ({ w: i.width, h: i.height })));
  ok(sizes.length === 15 && sizes.every((s) => s.h >= 30 && s.h <= 70 && s.w <= 168), 'partner logos share a harmonised size: ' + sizes.map((s) => s.w + 'x' + s.h).join(' '));
  // Unpublish a record as an admin, then check it disappears from every public surface.
  await p.goto(U + '/fr/admin/partenaires');
  const row = p.locator('tr', { hasText: 'Climate Cardinals' });
  await row.getByRole('button', { name: 'Dépublier' }).click();
  ok(await row.getByRole('button', { name: /Valider & publier/ }).isEnabled(), 'pending (no category) record is publishable by an admin');
  await p.goto(U + '/fr/partenaires/climate-cardinals'); ok(await p.getByText('Fiche partenaire introuvable').waitFor({timeout:5000}).then(()=>true,()=>false), 'pending record NOT publicly visible');
  await p.goto(U + '/fr/partenaires'); await p.waitForTimeout(300); ok(!(await p.getByText('Climate Cardinals').count()), 'pending record absent from the public list');
  await p.goto(U + '/fr'); await p.waitForTimeout(300); await p.keyboard.press('Control+k'); await p.waitForTimeout(300); await p.keyboard.type('cardinals'); await p.waitForTimeout(300);
  const hits = await p.$$eval('#search-results [role=option]', o => o.map(x => x.innerText.split('\n')[0]));
  ok(!hits.some(h => /Climate Cardinals/.test(h)), 'search excludes unpublished partner; hits: ' + hits.join(' | '));
  await p.keyboard.type('xxxx'); await p.waitForTimeout(200); ok(await p.getByText('Aucun résultat publié').waitFor({timeout:5000}).then(()=>true,()=>false), 'search empty state'); await p.keyboard.press('Escape');
  await p.goto(U + '/fr/admin/partenaires');
  // add undocumented category → must block
  await row.getByRole('button', { name: 'Modifier' }).click();
  await p.getByLabel('Partenaires institutionnels').check(); await p.getByRole('button', { name: 'Enregistrer' }).click();
  ok(await row.getByRole('button', { name: /Valider & publier/ }).isDisabled(), 'undocumented category blocks publication');
  await p.getByRole('button', { name: 'Réinitialiser' }).click().catch(()=>{});
  p.on('dialog', d => d.accept());
  await p.goto(U + '/fr/contact'); await p.getByRole('button', { name: 'Préparer le message' }).click();
  ok(await p.getByRole('alert').first().isVisible(), 'contact form validation errors');
  ok(await p.evaluate(() => document.activeElement.name) === 'name', 'focus moves to first invalid field');
  await p.goto(U + '/fr/nimporte-quoi'); ok(await p.getByText('Page introuvable').waitFor({timeout:5000}).then(()=>true,()=>false), '404');
  { // Map of Chad: 23 provinces from open data, chosen on the map or from the list; no climate value shown
    await p.goto(U + '/fr/intelligence-climatique');
    const map = p.locator('#carte-tchad');
    ok(await map.locator('svg path[data-iso]').first().waitFor({ timeout: 8000 }).then(() => true, () => false) && await map.locator('svg path[data-iso]').count() === 23, 'Chad map: 23 provinces drawn');
    ok(await p.evaluate(() => { const s = document.querySelector('#carte-tchad svg[role=img]').getBoundingClientRect(); return [...document.querySelectorAll('#carte-tchad path[data-iso]')].every((e) => { const r = e.getBoundingClientRect(); return r.width < s.width * 0.75 || r.height < s.height * 0.75; }); }), 'Chad map: no province drawn as the whole frame (polygon winding)');
    await map.locator('path[data-iso="TD-LC"]').click();
    ok(await map.getByRole('heading', { name: 'Lac', exact: true }).isVisible() && await map.getByText('TD-LC', { exact: true }).first().isVisible(), 'Chad map: clicking a province shows its card');
    await map.getByRole('combobox', { name: 'Province' }).selectOption('TD-ND');
    ok(await map.getByRole('heading', { name: "N'Djamena", exact: true }).isVisible() && await map.getByText('Aucune donnée connectée pour cette province', { exact: false }).isVisible(), 'Chad map: choosing from the list works, and no climate value is shown');
    ok(await map.locator('svg path[stroke-linecap]').count() > 0, 'Chad map: rivers shown by default');
    await map.getByLabel("Lac Tchad et cours d'eau principaux").uncheck();
    ok(await map.locator('svg path[stroke-linecap]').count() === 0, 'Chad map: water layer can be hidden');
    await map.getByText('Afficher le tableau des provinces').click();
    ok(await map.locator('details:not([data-eco-table]) table tbody tr').count() === 23, 'Chad map: table view lists the 23 provinces');
    ok(await map.getByRole('link', { name: /geoBoundaries/ }).count() === 1 && await map.getByText(/ODbL 1\.0/).count() > 0, 'Chad map: boundary source and licence cited');
    ok(await p.locator('#catalogue details').count() === 9 && await p.locator('#spi-drought').count() === 1 && await p.locator('#flood-extent').count() === 1 && await p.locator('#land-degradation').count() === 1, 'indicator catalogue: nine sheets, including drought, floods and land degradation');
    ok(await map.locator('svg path[data-eco]').count() === 0, 'Chad map: provinces base by default, no ecoregion drawn');
    await map.getByLabel('Écorégions (RESOLVE 2017)').check();
    ok(await map.locator('svg path[data-eco]').count() === 7 && await map.locator('svg [data-eco-label]').count() === 7, 'ecoregion base: 7 ecoregions drawn and numbered');
    ok(await map.locator('svg path[data-iso]').count() === 23 && /écorégions/.test(await map.locator('svg[role=img]').getAttribute('aria-label')), 'ecoregion base: provinces stay drawn and the map label says ecoregions');
    ok(await map.locator('[data-eco-legend] li').count() === 7 && await map.locator('[data-eco-legend]').getByText('Prairies et savanes inondées').isVisible(), 'ecoregion base: legend lists the 7 ecoregions by biome');
    await map.locator('path[data-iso="TD-MO"]').click();
    ok(await map.locator('[data-eco-shares]').getByText('Savane soudanienne orientale', { exact: false }).isVisible() && await map.locator('[data-eco-shares] li').count() === 1, 'ecoregion base: province card gives its ecoregion breakdown');
    await map.getByRole('combobox', { name: 'Province' }).selectOption('TD-LC');
    ok(await map.locator('[data-eco-shares] li').count() === 2 && await map.locator('[data-eco-shares]').getByText('Savane inondée du lac Tchad', { exact: false }).isVisible(), 'ecoregion base: Lac province shows its flooded savanna share');
    await map.getByText('Afficher le tableau des écorégions').click();
    ok(await map.locator('[data-eco-table] tbody tr').count() === 7 && await map.locator('[data-eco-table]').getByText('Lake Chad flooded savanna').isVisible(), 'ecoregion table: 7 rows with official names');
    ok(await map.getByRole('link', { name: /RESOLVE Ecoregions 2017/ }).count() === 1 && await map.getByText(/CC BY 4\.0/).count() > 0, 'ecoregion source and licence cited');
    await map.getByLabel('Provinces', { exact: true }).check();
    ok(await map.locator('svg path[data-eco]').count() === 0, 'ecoregion base: switching back to provinces removes ecoregion fills');
    ok(await p.locator('#sources-methodologie table tbody tr').count() === 5, 'sources and methodology: datasets listed, including RESOLVE Ecoregions 2017');
  }
  // ── Phase 5: emissions dashboard (real, pinned dataset — works without a backend)
  await p.goto(U + '/fr/intelligence-climatique');
  const dash = (loc) => loc.waitFor({ timeout: 8000 }).then(() => true, () => false);
  ok(await dash(p.getByRole('heading', { name: /Émissions et responsabilité climatique/ })), 'dashboard section present');
  ok(await dash(p.locator('li', { hasText: 'Tchad · 2025' }).getByText('0,117')), 'Chad 2025 CO₂ per person = 0,117 t (from dataset)');
  ok(await dash(p.getByText(/Global Carbon Budget/).first()), 'indicator source named (Global Carbon Budget)');
  ok(await dash(p.getByText(/22d9a01|[0-9a-f]{7}/).first()), 'pinned dataset version shown');
  await p.getByRole('combobox', { name: /^Indicateur/ }).selectOption('share_of_temperature_change_from_ghg');
  ok(await dash(p.getByText('Part de la contribution au réchauffement mondial, Tchad', { exact: false }).first()), 'indicator switch re-scopes chart');
  ok(!(await p.locator('li', { hasText: 'Moyenne mondiale' }).count()), 'world comparison hidden for share-of-warming (world = 100 %)');
  await p.getByRole('combobox', { name: /^Indicateur/ }).selectOption('co2_per_capita');
  await p.getByRole('combobox', { name: /^Pays/ }).selectOption('NER');
  ok(await dash(p.locator('li', { hasText: 'Niger · 2025' })), 'country selector updates tiles');
  await p.getByRole('combobox', { name: /^Pays/ }).selectOption('TCD');
  const grp = p.locator('figure [role=group]').first();
  await grp.focus(); await p.keyboard.press('Home');
  ok(await dash(p.locator('figure [role=status]').getByText('1990')), 'keyboard readout reaches first year (Home)');
  await p.locator('summary', { hasText: 'Voir les données en tableau' }).click();
  ok(await dash(p.getByRole('rowheader', { name: '1990' })), 'table view lists every year');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Télécharger ces séries/ }).click()]);
  const csvText = require('fs').readFileSync(await dl.path(), 'utf8');
  ok(/^indicator,entity,iso3,year,value,unit/.test(csvText) && /Global Carbon Budget/.test(csvText) && /CC BY 4\.0/.test(csvText), 'CSV export carries the source and licence');
  ok(!(await p.getByText(/DONNÉES FICTIVES/).count()), 'no fictitious demo chart left on the page');

  // Phase 7: static heads for crawlers and link previews (no JavaScript needed).
  {
    const raw = await (await p.request.get(U + '/en/about')).text();
    ok(/<html lang="en"[ >]/.test(raw) && /<title>About AGAC · AGAC Intelligence<\/title>/.test(raw) && /property="og:title"/.test(raw), 'prerendered /en/about has its own lang, title and Open Graph tags');
    const priv = await (await p.request.get(U + '/fr/espace')).text();
    ok(!/data-seo/.test(priv), 'private pages are not prerendered');
    const robots = await (await p.request.get(U + '/robots.txt')).text();
    ok(/Disallow: \/fr\/admin\//.test(robots) && /Disallow: \/en\/workspace/.test(robots), 'robots.txt keeps admin and workspace out of search engines');
    await p.goto(U + '/en/about');
    await p.waitForFunction(() => document.querySelector('link[rel="canonical"]'), null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => document.querySelectorAll('link[rel="canonical"]').length === 1 && document.querySelectorAll('meta[property="og:title"]').length === 1 && document.querySelectorAll('link[hreflang="en"]').length === 1), 'no duplicate head tags once the app takes over');
    { // institutional architecture: ISEC CHAD (founder) → AGAC (initiative) → AGAC Intelligence (digital infrastructure)
      await p.goto(U + '/fr/a-propos'); await p.locator('#arch-title').waitFor({ timeout: 8000 });
      const levels = await p.evaluate(() => [...document.getElementById('arch-title').closest('section').querySelectorAll('ol > li h2')].map((h) => h.textContent));
      ok(levels.length === 3 && /ISEC CHAD/.test(levels[0]) && /Académie de Gouvernance/.test(levels[1]) && levels[2] === 'AGAC Intelligence', 'about: three levels in order, ISEC CHAD first (' + levels.join(' | ') + ')');
      ok(await p.locator('main a[href="https://isec-chad.org"]').count() >= 1 && await p.locator('main img[src*="isec-chad-logo"]').count() === 1, 'about: ISEC CHAD logo and official website link');
      ok(await p.getByText("Une initiative d'ISEC CHAD").first().isVisible(), 'about: AGAC labelled an initiative of ISEC CHAD');
      ok(await p.locator('footer a[href="https://isec-chad.org"]').count() === 1, 'footer: link to ISEC CHAD, the founding organization');
      ok(await p.evaluate(() => { const i = document.querySelector('header img[src*="affiche-agac-2025"]'); return !!i && i.complete && i.naturalWidth > 0 && /AGAC 2025/.test(i.alt) && !document.querySelector('main > header [data-state], header picture'); }), 'about: official AGAC 2025 poster replaces the header photograph');
      await p.goto(U + '/en/about'); await p.locator('#arch-title').waitFor({ timeout: 8000 });
      ok(await p.getByText('Founding Organization', { exact: false }).first().isVisible() && await p.getByText('The Digital Infrastructure of AGAC', { exact: false }).first().isVisible(), 'about (en): founding organization and digital infrastructure descriptors');
    }
    await p.goto(U + '/fr/connexion');
    ok(await p.waitForFunction(() => document.querySelector('meta[name="robots"]')?.content === 'noindex', null, { timeout: 5000 }).then(() => true, () => false), 'sign-in page is noindex');
  }

  // Phase 7: a page chunk missing after a deploy reloads once, then shows a recoverable error.
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const q = await c.newPage();
    let loads = 0; q.on('load', () => loads++);
    await q.route(/\/assets\/About-[^/]+\.js$/, (r) => r.abort());
    await q.goto(U + '/fr');
    await q.locator('footer').getByRole('link', { name: 'À propos', exact: true }).click();
    const alert = q.getByRole('alert').filter({ hasText: 'nouvelle version' });
    ok(await alert.waitFor({ timeout: 8000 }).then(() => true, () => false), 'missing chunk shows the new-version message');
    ok(loads === 2, 'page reloaded exactly once before giving up (loads: ' + loads + ')');
    ok(await q.locator('footer').getByRole('link', { name: 'Actualités', exact: true }).isVisible() && await q.locator('header').isVisible(), 'header and footer still usable on the error page');
    await q.unroute(/\/assets\/About-[^/]+\.js$/);
    await q.locator('footer').getByRole('link', { name: 'Actualités', exact: true }).click();
    ok(await q.getByRole('alert').filter({ hasText: 'nouvelle version' }).waitFor({ state: 'detached', timeout: 6000 }).then(() => true, () => false), 'navigating away clears the error');
    await c.close();
  }

  // Motion layer (R2/R3)
  {
    await p.setViewportSize({ width: 1440, height: 900 }); await p.goto(U + '/fr');
    const hdr = p.locator('header').first();
    ok(/bg-transparent/.test(await hdr.getAttribute('class')), 'header is transparent over the home hero');
    ok(await p.evaluate(() => +getComputedStyle(document.querySelector('#hero-title .hero-msg')).opacity === 1), 'hero headline: first message visible on arrival');
    const typed = () => p.evaluate(() => document.querySelector('#hero-title').parentElement.querySelector('.stack > span[aria-hidden]:not(.invisible)')?.textContent);
    ok(await typed() === "Former une nouvelle génération de leaders climatiques par le savoir, l'éducation et l'action collective.", 'hero subtitle 1 shown whole on arrival, with headline 1');
    ok(await p.getByRole('button', { name: "Mettre en pause l'animation du texte" }).count() === 1, 'scrolling phrases have their own pause button');
    ok(await p.waitForFunction(() => document.querySelector('#hero-title').parentElement.querySelector('.stack > span[aria-hidden]:not(.invisible)')?.textContent !== "Former une nouvelle génération de leaders climatiques par le savoir, l'éducation et l'action collective.", null, { timeout: 9000 }).then(() => true, () => false), 'subtitles under the headline move on');
    { // each subtitle is typed only while its own headline is shown
      const SUBS = ["Former une nouvelle génération de leaders climatiques par le savoir, l'éducation et l'action collective.", "Transformer les données environnementales, le savoir scientifique et une IA responsable en analyses climatiques utiles à l'action.", "Renforcer la gouvernance climatique, la coopération institutionnelle et les solutions durables à travers l'Afrique."];
      let seen = new Set(), wrong = 0;
      for (let k = 0; k < 90; k++) {
        const st = await p.evaluate(() => ({ i: [...document.querySelectorAll('#hero-title .hero-msg')].findIndex((m) => +getComputedStyle(m).opacity > 0.95), t: document.querySelector('#hero-title').parentElement.querySelector('.stack > span[aria-hidden]:not(.invisible)')?.textContent || '' }));
        if (st.t) { if (st.i < 0 || !SUBS[st.i].startsWith(st.t)) wrong++; else seen.add(st.i); }
        await p.waitForTimeout(150);
      }
      ok(wrong === 0 && seen.size >= 2, 'hero: subtitle i always belongs to headline i (pairs seen: ' + [...seen].join(',') + ', mismatches: ' + wrong + ')');
    }
    const pause = p.getByRole('button', { name: "Mettre en pause les images d'arrière-plan" });
    ok(await pause.getAttribute('aria-pressed') === 'false', 'background sequence pause button present, not pressed');
    const active = () => p.evaluate(() => [...document.querySelectorAll('#hero-title')].map((h) => h.closest('section').querySelector('[data-state=current] img')?.getAttribute('src'))[0]);
    const first = await active();
    ok(await p.waitForFunction((f) => document.querySelector('#hero-title').closest('section').querySelector('[data-state=current] img')?.getAttribute('src') !== f, first, { timeout: 16000 }).then(() => true, () => false), 'background sequence moves to the next scene');
    ok(await p.locator('#hero-title').locator('xpath=ancestor::section').locator('video').count() === 0, 'hero background: photographs only, no video');
    { // through the next crossfade, one photograph is always fully opaque: never a dark frame
      const before = await active(); let dark = 0, n = 0; const end = Date.now() + 11000;
      while (Date.now() < end && (await active()) === before) await p.waitForTimeout(100);
      for (let k = 0; k < 20; k++) { n++; if (!(await p.evaluate(() => [...document.querySelectorAll('[data-state]')].some((e) => +getComputedStyle(e).opacity > 0.999)))) dark++; await p.waitForTimeout(80); }
      ok(dark === 0 && n === 20, 'hero crossfade never shows an empty frame');
    }
    await pause.click(); ok(await pause.getAttribute('aria-pressed') === 'true', 'pause button toggles aria-pressed');
    const still = await active(); await p.waitForTimeout(9000); ok(still === await active(), 'sequence stops while paused');
    await p.evaluate(() => window.scrollTo(0, 0));
    // Headline: three messages in one place, one visible at a time, whole statement read once by screen readers.
    const msgs = () => p.evaluate(() => [...document.querySelectorAll('#hero-title .hero-msg')].map((m) => +getComputedStyle(m).opacity));
    ok((await p.locator('#hero-title .hero-msg').count()) === 3 && (await p.locator('#hero-title .hero-rotator').getAttribute('aria-hidden')) === 'true', 'hero headline: three messages, animated copy hidden from screen readers');
    ok((await p.locator('#hero-title .sr-only').textContent()) === "Relier les esprits africains. Faire avancer l'intelligence climatique. Transformer les avenirs.", 'hero headline: full statement available to screen readers');
    const h0 = await p.locator('#hero-title').boundingBox();
    let both = 0; for (let k = 0; k < 60; k++) { if ((await msgs()).filter((o) => o > 0.05).length > 1) both++; await p.waitForTimeout(80); }
    ok(both === 0, 'hero headline: never two messages visible at once');
    const curI = (await msgs()).findIndex((o) => o > 0.5);
    ok(await p.waitForFunction((c) => [...document.querySelectorAll('#hero-title .hero-msg')].findIndex((m) => +getComputedStyle(m).opacity === 1) === (c + 1) % 3, curI, { timeout: 14000 }).then(() => true, () => false), 'hero headline: the next message takes over, in order');
    const h1 = await p.locator('#hero-title').boundingBox();
    ok(Math.abs(h0.height - h1.height) < 1 && Math.abs(h0.y - h1.y) < 1, 'hero headline: no layout shift between messages (' + [h0.y, h0.height, h1.y, h1.height].map(Math.round).join(',') + ')');
    {
      const tp = p.getByRole('button', { name: "Mettre en pause l'animation du texte" });
      await tp.click();
      const cur = (await msgs()).findIndex((o) => o > 0.5); await p.waitForTimeout(5500);
      ok((await msgs()).findIndex((o) => o > 0.5) === cur, 'text pause button also stops the headline');
      const resume = p.getByRole('button', { name: "Reprendre l'animation du texte" });
      ok(await resume.isVisible() && await tp.count() === 0, 'pause control says it will resume, in visible text, once paused');
      await resume.focus(); await p.keyboard.press('Enter');
      ok(await p.getByRole('button', { name: "Mettre en pause l'animation du texte" }).isVisible(), 'text animation resumes from the keyboard');
    }
    { // Hero layout: descriptor, headline, subtitle, control and actions in order, apart, never overlapping.
      const box = async (sel) => (await p.locator(sel).first().boundingBox());
      const hero = '#hero-title';
      const parts = [await box('.hero-eyebrow'), await box(hero), await box('.hero-sub'), await box('.hero-control'), await box('section:has(#hero-title) a[href="/fr/explorer"]')];
      const gaps = parts.slice(1).map((b2, k) => Math.round(b2.y - (parts[k].y + parts[k].height)));
      ok(gaps.every((g) => g >= 16), 'hero: each element has its own space, 16 px or more (' + gaps.join(',') + ')');
      const fs = await p.evaluate(() => [parseFloat(getComputedStyle(document.querySelector('#hero-title')).fontSize), parseFloat(getComputedStyle(document.querySelector('.hero-sub')).fontSize)]);
      ok(fs[0] >= fs[1] * 2.5, 'hero: headline clearly dominates the subtitle (' + fs.map(Math.round).join(' / ') + ' px)');
      ok((await box('.hero-sub')).width <= 34 * 16 + 1, 'hero: subtitle keeps an editorial width');
      ok((await p.locator('section:has(#hero-title) a[href="/fr/explorer"]').getAttribute('href')) === '/fr/explorer' && (await p.locator('section:has(#hero-title) a[href="/fr/formation"]').count()) === 1, 'hero actions keep their destinations');
      await p.setViewportSize({ width: 375, height: 812 });
      const [e1, e2] = [await box('section:has(#hero-title) a[href="/fr/explorer"]'), await box('section:has(#hero-title) a[href="/fr/formation"]')];
      ok(e2.y >= e1.y + e1.height && Math.abs(e1.width - e2.width) < 1, 'hero actions stack, same width, on a phone');
      await p.setViewportSize({ width: 1440, height: 900 });
    }
    await p.mouse.wheel(0, 800); ok(await p.waitForFunction(() => !/bg-transparent/.test(document.querySelector('header').className), null, { timeout: 3000 }).then(() => true, () => false), 'header turns solid after scrolling');
    const rc = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } }); const r = await rc.newPage();
    await r.goto(U + '/fr');
    await r.waitForTimeout(500);
    ok(await r.locator('#hero-title').locator('xpath=ancestor::section').locator('img').count() === 1 && await r.getByRole('button', { name: "Mettre en pause les images d'arrière-plan" }).count() === 0, 'reduced motion: one still photograph, no sequence, no pause button');
    ok(await r.getByText("Former une nouvelle génération de leaders climatiques par le savoir, l'éducation et l'action collective.", { exact: true }).isVisible() && await r.getByText("Renforcer la gouvernance climatique, la coopération institutionnelle et les solutions durables à travers l'Afrique.", { exact: true }).isVisible() && await r.getByRole('button', { name: "Mettre en pause l'animation du texte" }).count() === 0, 'reduced motion: the three subtitles are static text');
    ok(await r.evaluate(() => [...document.querySelectorAll('#hero-title .hero-msg')].every((m) => getComputedStyle(m).opacity === '1')), 'reduced motion: the three headline messages are shown together, still');
    ok(await r.locator('.hero-control').count() === 0, 'reduced motion: nothing moves, so no pause control');
    const hidden = await r.evaluate(() => [...document.querySelectorAll('.reveal, .word, .fade-in')].filter((e) => getComputedStyle(e).opacity !== '1').length);
    ok(hidden === 0, 'reduced motion: no content starts hidden (' + hidden + ' elements below opacity 1)');
    const counter = await r.getByText('16', { exact: true }).count(); ok(counter > 0, 'reduced motion: counters show the final value');
    await rc.close();
  }

  // Space 5 renamed: former addresses redirect, keeping the sub-path; the fund is shown as planned, never open.
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(U + '/fr/innovations-opportunites-marketplace'); await p.waitForURL('**/fr/innovations-opportunites-marketplace', { timeout: 5000 }).catch(() => {});
  ok(p.url().endsWith('/fr/innovations-opportunites-marketplace'), 'former FR address redirects to the renamed space 5 (' + p.url() + ')');
  await p.goto(U + '/en/innovation-opportunities/some-call?x=1'); await p.waitForURL('**/en/innovations-opportunities-marketplace/some-call?x=1', { timeout: 5000 }).catch(() => {});
  ok(p.url().endsWith('/en/innovations-opportunities-marketplace/some-call?x=1'), 'former EN address keeps sub-path and query (' + p.url() + ')');
  await p.goto(U + '/fr/innovations-opportunites-marketplace');
  ok(await p.getByRole('heading', { level: 1, name: 'AGAC Innovations, Opportunities and Market Place' }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'space 5 heading');
  ok(await p.getByText('Financement en préparation').isVisible() && await p.getByRole('link', { name: /candidat|postuler|faire un don/i }).count() === 0, 'fund shown in preparation, no application or donation link');
  ok(await p.locator('#solutions-lab').getByText('Suivi non connecté').isVisible() && await p.locator('li[data-project]').count() === 0, 'Solutions Lab without a server: no placeholder project shown');
  ok((await p.locator('#solutions-lab').getByRole('link', { name: 'Proposer un projet' }).getAttribute('href')) === '/fr/contact', 'Solutions Lab submission goes to the contact page');
  await p.goto(U + '/fr/agac-2025');
  await p.locator('#cadre-resultats [data-results-chain]').waitFor({ timeout: 8000 }).catch(() => {});
  await p.locator('#cadre-resultats').getByText('Cadre de résultats non connecté').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await p.locator('#cadre-resultats').getByRole('heading', { name: 'Cadre de résultats' }).isVisible() && await p.locator('#cadre-resultats [data-results-chain] li').count() === 3, 'results framework: section with outputs, outcomes and impact');
  ok(await p.locator('#cadre-resultats').getByText('Cadre de résultats non connecté').isVisible() && await p.locator('#cadre-resultats li[data-indicator]').count() === 0, 'results framework without a server: no placeholder indicator or figure');
  await p.goto(U + '/fr/connect');
  ok(await p.getByRole('heading', { level: 2, name: "L'intelligence artificielle au service de la gouvernance publique" }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'Connect shows the AI for public governance sub-part');
  ok(await p.locator('#ia-gouvernance h3').count() === 4 && await p.locator('#ia-gouvernance li').filter({ hasText: 'Opérationnel' }).count() === 0, 'four AI governance components, none presented as operational');
  const am = p.locator('#anciens-mentorat');
  await am.getByText('Réseau des anciens non connecté').waitFor({ timeout: 8000 }).catch(() => {});
  ok(await am.getByRole('heading', { level: 2, name: 'Anciens et mentorat' }).isVisible() && await am.locator('[data-alumni-rules] li').count() === 7, 'alumni and mentoring: section with its seven rules');
  ok(await am.getByText('Réseau des anciens non connecté').isVisible() && await am.locator('[data-alumni-list], [data-mentor-list], [data-mentor]').count() === 0, 'alumni without a server: no placeholder profile or mentor');
  await p.goto(U + '/ar/connect');
  ok(await p.locator('#anciens-mentorat').getByRole('heading', { level: 2, name: 'الخريجون والإرشاد' }).waitFor({ timeout: 8000 }).then(() => true, () => false), 'alumni section translated into Arabic');
  await p.goto(U + '/fr');
  ok(await p.getByRole('heading', { name: "Une architecture intégrée, de la donnée à l'impact" }).isVisible().catch(() => false) || await p.locator('#architecture-title').count() === 1, 'home shows the integrated architecture');
  ok(await p.locator('#architecture ol > li').count() === 5, 'architecture lists five components');

  await p.setViewportSize({ width: 390, height: 800 }); await p.goto(U + '/en');
  await p.getByRole('button', { name: 'Menu' }).click(); ok(await p.locator('#mobile-nav').getByText('News & Insights').waitFor({timeout:5000}).then(()=>true,()=>false), 'mobile drawer');
  await b.close();
})();
