// Responsive checks on every pre-rendered public page of the GitHub Pages preview, at five widths:
// no horizontal overflow, and every tap target at least 24 x 24 px (WCAG 2.2, 2.5.8), with the
// criterion's two exceptions: links inside a sentence, and smaller targets spaced so that a 24 px
// circle centred on each touches no other target nor another such circle. Build first: npm run build:pages.
// Run: npm run test:responsive
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve("dist-pages");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
const WIDTHS = [320, 375, 768, 1024, 1440];

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const rel = u.startsWith("/AGAC") ? u.slice(5) || "/" : null;
  const file = rel && [rel, rel + ".html", path.join(rel, "index.html")].map((c) => path.join(ROOT, c))
    .find((f) => f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile());
  const f = file || path.join(ROOT, "404.html");
  res.writeHead(file ? 200 : 404, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

// One page per template: every top-level page, one partner profile, the certificate checker.
const pages = [];
for (const lang of ["fr", "en", "ar"]) {
  pages.push(`/AGAC/${lang}`);
  for (const f of fs.readdirSync(path.join(ROOT, lang))) if (f.endsWith(".html") && f !== "index.html") pages.push(`/AGAC/${lang}/${f.slice(0, -5)}`);
}
pages.push("/AGAC/fr/partenaires/pnud", "/AGAC/fr/certificats", "/AGAC/en/certificates");

(async () => {
  let pass = 0, fail = 0;
  const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log(`FAIL  ${m}`); };
  if (!fs.existsSync(path.join(ROOT, "fr.html"))) { console.error("dist-pages missing: run npm run build:pages"); process.exit(1); }
  await new Promise((r) => server.listen(0, r));
  const origin = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
    for (const url of pages) {
      const page = await ctx.newPage();
      await page.goto(origin + url, { waitUntil: "networkidle" });
      const r = await page.evaluate(() => {
        const W = innerWidth, wide = [], targets = [];
        for (const el of document.querySelectorAll("body *")) {
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none" || el.closest("[aria-hidden=true], .sr-only, [inert]")) continue;
          const rc = el.getBoundingClientRect();
          if (!rc.width || !rc.height) continue;
          // Content scrolled or clipped by an ancestor (carousels, the closed drawer) is not page overflow.
          let clipped = false;
          for (let a = el.parentElement; a; a = a.parentElement) {
            if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(a).overflowX)) { clipped = rc.right > a.getBoundingClientRect().right + 1; break; }
          }
          if (rc.right > W + 1 && !clipped) wide.push(`${el.tagName.toLowerCase()} "${(el.innerText || "").trim().slice(0, 40)}"`);
          if (!el.matches("a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary")) continue;
          if (clipped || rc.right < 0 || rc.left > W) continue;
          // WCAG 2.5.8 exception: a link inside a sentence.
          const block = el.closest("p, dd, li, td, figcaption");
          const inSentence = el.tagName === "A" && block && block !== el && (block.innerText || "").trim().length > (el.innerText || "").trim().length + 15;
          if (!inSentence) targets.push({ el, rc, under: rc.width < 23.5 || rc.height < 23.5 });
        }
        // Spacing exception, as WCAG defines it.
        const dist = (x, y, r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        const small = [];
        for (const t of targets.filter((t) => t.under)) {
          const cx = (t.rc.left + t.rc.right) / 2, cy = (t.rc.top + t.rc.bottom) / 2;
          const clash = targets.some((o) => o !== t && !o.el.contains(t.el) && !t.el.contains(o.el) && (o.under
            ? Math.hypot((o.rc.left + o.rc.right) / 2 - cx, (o.rc.top + o.rc.bottom) / 2 - cy) < 24
            : dist(cx, cy, o.rc) < 12));
          if (clash) small.push(`${t.el.tagName.toLowerCase()} "${(t.el.innerText || t.el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(t.rc.width)}x${Math.round(t.rc.height)}`);
        }
        return { overflow: document.documentElement.scrollWidth - W, wide: [...new Set(wide)].slice(0, 3), small: [...new Set(small)].slice(0, 5) };
      });
      const where = `${url.replace("/AGAC", "")} @${width}px`;
      ok(r.overflow <= 0 && !r.wide.length, `${where}: no horizontal overflow${r.wide.length ? ` (${r.wide.join("; ")})` : ""}`);
      ok(!r.small.length, `${where}: tap targets at least 24 px${r.small.length ? ` (${r.small.join("; ")})` : ""}`);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (${pages.length} pages x ${WIDTHS.length} widths)`);
  process.exit(fail ? 1 : 0);
})();
