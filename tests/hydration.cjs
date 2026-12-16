// GitHub Pages preview: every pre-rendered page hydrates without a mismatch.
// Build first: npm run build:pages. Run: npm run test:hydration
// It serves dist-pages/ itself under /AGAC/, the way GitHub Pages does (page.html for /page).
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve("dist-pages");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  if (!u.startsWith("/AGAC")) { res.writeHead(404); return res.end(); }
  const rel = u.slice(5) || "/";
  for (const c of [rel, rel + ".html", path.join(rel, "index.html")]) {
    const f = path.join(ROOT, c);
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404, { "content-type": "text/html" });
  fs.createReadStream(path.join(ROOT, "404.html")).pipe(res);
});

const pages = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f), rel = path.relative(ROOT, p);
    if (fs.statSync(p).isDirectory()) { if (/^(fr|en|ar)(\/|$)/.test(rel)) walk(p); }
    else if (/^(fr|en|ar)(\/.+)?\.html$/.test(rel) || /^(fr|en|ar)\/index\.html$/.test(rel)) pages.push("/AGAC/" + rel.replace(/(\/index)?\.html$/, ""));
  }
})(ROOT);

(async () => {
  let pass = 0, fail = 0;
  const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };
  if (!fs.existsSync(path.join(ROOT, "fr.html"))) { console.error("dist-pages/fr.html missing: run npm run build:pages"); process.exit(1); }
  ok(fs.readFileSync(path.join(ROOT, "404.html"), "utf8").includes('<div id="root"></div>'), "404.html keeps the empty shell");
  await new Promise((r) => server.listen(0, r));
  const origin = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const ctx = await browser.newContext({ reducedMotion });
    for (const url of [...new Set(pages)].sort()) {
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 120)); });
      const html = fs.readFileSync(path.join(ROOT, url.slice(6) + (fs.existsSync(path.join(ROOT, url.slice(6) + ".html")) ? ".html" : "/index.html")), "utf8");
      const prerendered = /<div id="root"><.+<h1/s.test(html);
      await page.goto(origin + url, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      const h1 = await page.locator("main h1").count();
      ok(prerendered && h1 > 0 && !errors.length, `${url} [${reducedMotion}] pre-rendered, hydrated${errors.length ? `: ${errors[0]}` : ""}`);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
