// Loading speed of the GitHub Pages preview on a slow phone. Build first: npm run build:pages.
// Run: npm run perf. Report only (timings vary from run to run): pages over budget are marked.
// Conditions: Pixel 5, 1.6 Mb/s down, 150 ms latency, CPU slowed 4x, gzip as on GitHub Pages.
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const { chromium, devices } = require("playwright");
const ROOT = path.resolve("dist-pages");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
const BUDGET = { lcp: 2500, cls: 0.1 };
const PAGES = ["/AGAC/fr", "/AGAC/en", "/AGAC/en/climate-intelligence", "/AGAC/fr/agac-2025", "/AGAC/fr/partenaires", "/AGAC/en/about", "/AGAC/fr/formation"];

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const rel = u.startsWith("/AGAC") ? u.slice(5) || "/" : null;
  const file = rel && [rel, rel + ".html", path.join(rel, "index.html")].map((c) => path.join(ROOT, c))
    .find((f) => f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile());
  const f = file || path.join(ROOT, "404.html");
  const type = TYPES[path.extname(f)] || "application/octet-stream", gz = /text|javascript|json|svg/.test(type);
  res.writeHead(file ? 200 : 404, { "content-type": type, ...(gz ? { "content-encoding": "gzip" } : {}) });
  const s = fs.createReadStream(f); (gz ? s.pipe(zlib.createGzip()) : s).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const origin = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  console.log("page                              FCP     LCP    CLS");
  for (const url of PAGES) {
    const ctx = await browser.newContext({ ...devices["Pixel 5"] });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.__lcp = 0; window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(origin + url, { waitUntil: "networkidle", timeout: 90000 });
    await page.waitForTimeout(3000);
    const m = await page.evaluate(() => ({ fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0, lcp: window.__lcp, cls: window.__cls }));
    const over = m.lcp > BUDGET.lcp || m.cls > BUDGET.cls;
    console.log(`${url.padEnd(32)} ${String(Math.round(m.fcp)).padStart(5)} ${String(Math.round(m.lcp)).padStart(7)}  ${m.cls.toFixed(3)}${over ? "  over budget" : ""}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\nBudget: LCP ≤ ${BUDGET.lcp} ms, CLS ≤ ${BUDGET.cls} (times in ms)`);
})();
