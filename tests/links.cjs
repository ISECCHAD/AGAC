// Link and language audit. Build first: npm run build (production) and npm run build:pages (preview).
// Run: npm run test:links
//
// 1. Production build (dist), static files only: every page has the right <html lang>, a canonical
//    URL pointing at itself, hreflang fr/en/ar/x-default links that lead to existing pages and point back,
//    and the sitemap lists only pages that exist.
// 2. GitHub Pages preview (dist-pages), in a browser: starting from both home pages, follow every
//    internal link. Each linked page must exist (no "Page not found"), its images and #anchors must
//    exist, the FR/EN switch must lead to the same page in the other language and back, and external
//    links must use https and open safely. External sites are listed, not fetched.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const settle = require("./settle.cjs");

let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log(`FAIL  ${m}`); };

// ---------- 1. production build ----------
const DIST = path.resolve("dist");
const siteOf = (html) => (html.match(/<link rel="canonical" href="(https:\/\/[^/"]+)/) || [])[1];
function staticAudit() {
  if (!fs.existsSync(path.join(DIST, "fr.html"))) { console.error("dist missing: run npm run build"); process.exit(1); }
  const files = [];
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : f.endsWith(".html") && files.push(p); } };
  walk(path.join(DIST, "fr")); walk(path.join(DIST, "en")); walk(path.join(DIST, "ar"));
  files.push(path.join(DIST, "fr.html"), path.join(DIST, "en.html"), path.join(DIST, "ar.html"));
  const urlOf = (f) => { const r = path.relative(DIST, f).replace(/\\/g, "/").replace(/\.html$/, "").replace(/\/index$/, ""); return "/" + r; };
  const fileFor = (p) => [p + ".html", path.join(p, "index.html")].map((c) => path.join(DIST, c)).find((f) => fs.existsSync(f));
  const heads = new Map(files.map((f) => [urlOf(f), fs.readFileSync(f, "utf8")]));
  let site = null;
  for (const [url, html] of heads) {
    const lang = url.split("/")[1];
    ok(new RegExp(`<html lang="${lang}"`).test(html), `${url}: <html lang="${lang}">`);
    site = site || siteOf(html);
    const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    ok(canon === site + url, `${url}: canonical points at itself (${canon})`);
    const alt = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
    ok(alt.fr && alt.en && alt.ar && alt["x-default"], `${url}: hreflang fr, en, ar and x-default`);
    ok(alt[lang] === site + url, `${url}: hreflang ${lang} is the page itself`);
    for (const other of ["fr", "en", "ar"].filter((l) => l !== lang)) {
      const target = alt[other] && alt[other].slice(site.length);
      const th = target && heads.get(target);
      ok(!!(target && fileFor(target)), `${url}: hreflang ${other} leads to an existing page (${target})`);
      if (th) {
        const back = (th.match(new RegExp(`<link rel="alternate" hreflang="${lang}" href="([^"]+)"`)) || [])[1];
        ok(back === site + url, `${url}: ${target} points back with hreflang ${lang} (${back})`);
      }
    }
    if (lang === "ar") ok(/<html lang="ar" dir="rtl">/.test(html), `${url}: <html dir="rtl">`);
  }
  const sm = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  ok(locs.length > 0, "sitemap lists pages");
  for (const l of locs) ok(l.startsWith(site) && !!fileFor(l.slice(site.length)), `sitemap entry exists: ${l}`);
  const robots = fs.readFileSync(path.join(DIST, "robots.txt"), "utf8");
  ok(robots.includes(`Sitemap: ${site}/sitemap.xml`), "robots.txt names the sitemap");
  for (const f of ["_headers", "_redirects"]) ok(fs.existsSync(path.join(DIST, f)), `dist/${f} present`);
  // Hosting: Vercel must serve /fr/a-propos from fr/a-propos.html (its own head), never rewrite a
  // static folder to the page shell, and send the same security headers as _headers.
  const v = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
  ok(v.cleanUrls === true, "vercel.json: cleanUrls serves each pre-rendered page");
  const rw = new RegExp("^" + v.rewrites[0].source.slice(1).replace(/\(\?!/, "(?!") + "$");
  for (const d of fs.readdirSync(DIST).filter((d) => fs.statSync(path.join(DIST, d)).isDirectory() && !["fr", "en", "ar"].includes(d)))
    ok(!rw.test(`${d}/missing.file`), `vercel.json: /${d}/ is not rewritten to the page shell`);
  const block = (fs.readFileSync("public/_headers", "utf8").split(/\n(?=\S)/).find((b) => b.startsWith("/*")) || "");
  const nh = Object.fromEntries(block.split("\n").slice(1).filter((l) => l.includes(":")).map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  const vh = Object.fromEntries((v.headers.find((h) => h.source === "/(.*)") || { headers: [] }).headers.map((h) => [h.key, h.value]));
  ok(Object.keys(nh).length > 5 && JSON.stringify(nh) === JSON.stringify(vh), "security headers identical in _headers and vercel.json");
  console.log(`static: ${heads.size} pages, ${locs.length} sitemap entries, site ${site}`);
}

// ---------- 2. preview build, in a browser ----------
const ROOT = path.resolve("dist-pages");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain", ".pdf": "application/pdf" };
const exists = (u) => {
  const rel = u.startsWith("/AGAC") ? u.slice(5) || "/" : null;
  return rel && [rel, rel + ".html", path.join(rel, "index.html")].map((c) => path.join(ROOT, c))
    .find((f) => f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile());
};
const server = http.createServer((req, res) => {
  const file = exists(decodeURIComponent(req.url.split("?")[0]));
  const f = file || path.join(ROOT, "404.html");
  res.writeHead(file ? 200 : 404, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

async function crawl() {
  if (!fs.existsSync(path.join(ROOT, "fr.html"))) { console.error("dist-pages missing: run npm run build:pages"); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const origin = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const queue = ["/AGAC/fr", "/AGAC/en", "/AGAC/ar"], seen = new Set(queue), external = new Map();
  let pages = 0;
  while (queue.length) {
    const url = queue.shift();
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(origin + url, { waitUntil: "networkidle" });
    await settle(page);
    pages++;
    const info = await page.evaluate(() => {
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      const links = [...document.querySelectorAll("a[href]")].map((a) => ({
        href: a.getAttribute("href"), abs: a.href, target: a.target, rel: a.rel,
        inSwitch: !!a.closest('[role="group"]') && a.hasAttribute("hreflang"), hreflang: a.getAttribute("hreflang"), text: a.textContent.trim().slice(0, 40),
      }));
      const imgs = [...document.querySelectorAll("img")].flatMap((i) => [i.currentSrc || i.src, ...(i.srcset ? i.srcset.split(",").map((s) => new URL(s.trim().split(" ")[0], location.href).href) : [])]).filter(Boolean);
      const ids = new Set([...document.querySelectorAll("[id]")].map((e) => e.id));
      return { h1, lang: document.documentElement.lang, links, imgs, ids: [...ids] };
    });
    const lang = url.split("/")[2];
    ok(!/^(Page introuvable|Page not found|الصفحة غير موجودة)$/.test(info.h1), `${url}: page exists`);
    ok(info.lang === lang, `${url}: html lang is ${lang} (${info.lang})`);
    ok(errors.length === 0, `${url}: no script error (${errors.join("; ")})`);
    for (const src of new Set(info.imgs)) {
      const u = new URL(src);
      if (u.origin === origin) ok(!!exists(decodeURIComponent(u.pathname)), `${url}: image exists ${u.pathname}`);
    }
    for (const l of info.links) {
      if (/^(mailto|tel):/.test(l.href)) continue;
      const u = new URL(l.abs);
      if (u.origin !== origin) {
        ok(u.protocol === "https:", `${url}: external link uses https (${l.abs})`);
        if (l.target === "_blank") ok(/noopener/.test(l.rel), `${url}: external link opens safely (${l.abs})`);
        if (!external.has(u.origin)) external.set(u.origin, url);
        continue;
      }
      ok(u.pathname.startsWith("/AGAC/"), `${url}: internal link keeps the /AGAC/ base (${l.href})`);
      if (u.hash && u.pathname === new URL(origin + url).pathname) ok(info.ids.includes(decodeURIComponent(u.hash.slice(1))), `${url}: anchor ${u.hash} exists`);
      const p = u.pathname.replace(/\/$/, "");
      if (p.startsWith("/AGAC/") && !seen.has(p)) { seen.add(p); queue.push(p); }
    }
    // Language switch: same page in the next language (fr → en → ar → fr), and back.
    const other = { fr: "en", en: "ar", ar: "fr" }[lang];
    const sw = info.links.find((l) => l.inSwitch && l.hreflang === other);
    ok(!!sw, `${url}: language switch present`);
    if (sw) {
      const p2 = await ctx.newPage();
      await p2.goto(sw.abs, { waitUntil: "networkidle" });
      const r = await p2.evaluate(() => ({ h1: document.querySelector("h1")?.textContent?.trim() || "", lang: document.documentElement.lang,
        back: [...document.querySelectorAll('[role="group"] a[hreflang]')].map((a) => [a.getAttribute("hreflang"), new URL(a.href).pathname]) }));
      ok(r.lang === other && !/^(Page introuvable|Page not found|الصفحة غير موجودة)$/.test(r.h1), `${url}: switch to ${other} opens an existing page (${new URL(sw.abs).pathname})`);
      const back = (r.back.find(([h]) => h === lang) || [])[1];
      ok(back && back.replace(/\/$/, "") === url, `${url}: switching back returns to the same page (${back})`);
      await p2.close();
    }
    await page.close();
  }
  await browser.close();
  server.close();
  console.log(`crawl: ${pages} pages reached from the two home pages`);
  console.log(`external sites linked (${external.size}, listed, not fetched):`);
  for (const [o, from] of [...external].sort()) console.log(`  ${o}   (first seen on ${from})`);
}

(async () => {
  staticAudit();
  await crawl();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
