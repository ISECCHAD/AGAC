// Build-time head prerender for search engines and link previews.
//
// The site is a single-page app: without JavaScript every URL returns the same generic
// <head>. This script serves the finished build, opens each public page once in a headless
// browser, and writes a static copy of index.html per page (dist/fr/a-propos.html, ...)
// with that page's own <html lang>, title, description, canonical, hreflang and Open Graph
// tags. The <body> stays the empty app shell: page content always comes from the live app,
// so nothing goes stale between deploys.
//
// It also writes dist/robots.txt and, only when VITE_SITE_URL is set, dist/sitemap.xml.
//
// Usage: node scripts/prerender.mjs [--optional] [--out dist] [--base /] [--body]
//   --optional  skip with a warning (exit 0) when no headless browser is available, so a
//               host without Chromium still builds the plain app.
//   --base      the base path the build was made for (e.g. /AGAC/ for GitHub Pages).
//   --body <file>  also write each page's <body>, rendered by the server build of
//               src/entry-server.tsx (<file>), which the app then hydrates (src/main.tsx).
//               Text and the hero image show before any JS runs. Only for builds whose
//               content is all in the bundle (the GitHub Pages preview): a page fed by
//               Supabase would otherwise freeze build-time data into its HTML.
//   --keep-noindex  write pages that ask not to be indexed too (preview builds).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const optional = args.includes("--optional");
const OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : "dist";
const BASE = args.includes("--base") ? args[args.indexOf("--base") + 1].replace(/\/?$/, "/") : "/";
const BODY = args.includes("--body") ? args[args.indexOf("--body") + 1] : "";
// The GitHub Pages preview marks every page noindex; its pages are still written.
const KEEP_NOINDEX = args.includes("--keep-noindex");
import { loadEnv } from "vite";
// Same sources as the app build: .env.production (and .env.local etc.), overridden by the shell.
const env = loadEnv("production", process.cwd(), "VITE_");
const rawSite = (process.env.VITE_SITE_URL ?? env.VITE_SITE_URL ?? "").trim().replace(/\/+$/, "");
const SITE = /^https:\/\/[^/\s]+$/.test(rawSite) ? rawSite : "";
if (rawSite && !SITE) console.warn(`prerender: VITE_SITE_URL "${rawSite}" ignored (must be https://host, no path)`);

// Public pages, by localised slug [fr, en, ar] (mirrors src/i18n/routes.ts; checked against it below).
const PUBLIC = {
  home: ["", "", ""], about: ["a-propos", "about", "about"], intelligence: ["intelligence-climatique", "climate-intelligence", "climate-intelligence"],
  formation: ["formation", "learning", "learning"], datalab: ["data-lab", "data-lab", "data-lab"], connect: ["connect", "connect", "connect"],
  innovation: ["innovations-opportunites-marketplace", "innovations-opportunities-marketplace", "innovations-opportunities-marketplace"], partners: ["partenaires", "partners", "partners"],
  archive: ["agac-2025", "agac-2025", "agac-2025"], news: ["actualites", "news", "news"], contact: ["contact", "contact", "contact"],
  explore: ["explorer", "explore", "explore"], assistant: ["assistant", "assistant", "assistant"],
  privacy: ["confidentialite", "privacy", "privacy"],
};
// Never indexed: sign-in, workspace, admin. Kept in step with the pages' noindex flags.
const DISALLOW = ["/fr/connexion", "/en/sign-in", "/fr/inscription", "/en/sign-up", "/fr/nouveau-mot-de-passe",
  "/en/new-password", "/fr/espace", "/en/workspace", "/fr/admin/", "/en/admin/", "/fr/systeme-de-design", "/en/design-system",
  "/ar/sign-in", "/ar/sign-up", "/ar/new-password", "/ar/workspace", "/ar/admin/", "/ar/design-system"];

const routesSrc = readFileSync("src/i18n/routes.ts", "utf8");
for (const [key, [fr, en, ar]] of Object.entries(PUBLIC)) {
  if (!routesSrc.includes(`${key}: { fr: "${fr}", en: "${en}", ar: "${ar}" }`)) {
    console.error(`prerender: route "${key}" no longer matches src/i18n/routes.ts; update PUBLIC`);
    process.exit(1);
  }
}

const writeRobots = (withSitemap) => {
  const lines = ["User-agent: *", ...DISALLOW.map((p) => `Disallow: ${p}`), "Allow: /"];
  if (withSitemap) lines.push("", `Sitemap: ${SITE}/sitemap.xml`);
  writeFileSync(join(OUT, "robots.txt"), lines.join("\n") + "\n");
};

let chromium;
// require (not import) so a globally installed Playwright is found via NODE_PATH too.
try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { /* not installed */ }
let browser;
try { browser = chromium && (await chromium.launch()); } catch { /* no browser binary */ }
if (!browser) {
  writeRobots(false);
  const msg = "prerender: no headless browser available; pages keep the generic <head> (robots.txt written)";
  if (optional) { console.warn(msg); process.exit(0); }
  console.error(msg); process.exit(1);
}

const { preview } = await import("vite");
const server = await preview({ base: BASE, preview: { port: 0, strictPort: false, open: false }, build: { outDir: OUT }, logLevel: "silent" });
// resolvedUrls already carry the base path: keep the origin only.
const ORIGIN = new URL(server.resolvedUrls.local[0]).origin;
const template = readFileSync(join(OUT, "index.html"), "utf8");
const page = await browser.newPage();

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const entry = template.match(new RegExp(`src="(${BASE}assets/[^"]+\\.js)"`))?.[1];
if (BODY && !template.includes('<div id="root"></div>')) { console.error("prerender: empty #root not found in index.html"); process.exit(1); }
const ssr = BODY ? await import(pathToFileURL(resolve(BODY)).href) : null;
let requested = [];
page.on("request", (r) => {
  const u = new URL(r.url());
  if (u.origin === ORIGIN && u.pathname.startsWith(`${BASE}assets/`) && u.pathname.endsWith(".js") && u.pathname !== entry) requested.push(u.pathname);
});

async function capture(path) {
  requested = [];
  await page.goto(ORIGIN + BASE.slice(0, -1) + path, { waitUntil: "networkidle" });
  // Seo runs in an effect after the page renders; wait until it has replaced the head.
  await page.waitForFunction(() => document.querySelector("[data-seo]") || document.querySelector('meta[name="robots"]'), null, { timeout: 15000 });
  return page.evaluate((origin) => {
    const seo = [...document.querySelectorAll("[data-seo]")]
      // Without a configured site URL, absolute links would point at this build server: drop them.
      .filter((el) => !((el.getAttribute("href") ?? el.getAttribute("content") ?? "").startsWith(origin)))
      .map((el) => el.outerHTML.replace(' data-seo=""', " data-seo"));
    return {
      lang: document.documentElement.lang,
      dir: document.documentElement.dir || "ltr",
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content ?? "",
      noindex: !!document.querySelector('meta[name="robots"][content*="noindex"]'),
      seo,
      links: [...document.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href")),
    };
  }, ORIGIN).then(async (h) => ({ ...h, chunks: [...new Set(requested)], body: ssr ? await ssr.render(path) : "" }));
}

function render(head) {
  let html = template
    .replace(/<html lang="[^"]*">/, `<html lang="${esc(head.lang)}" dir="${esc(head.dir)}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(head.description)}$2`);
  // Fetch this page's own code in parallel with the entry script instead of after it.
  const preload = head.chunks.map((c) => `<link rel="modulepreload" crossorigin href="${esc(c)}">`);
  if (BODY) html = html.replace('<div id="root"></div>', () => `<div id="root">${head.body}</div>`);
  return html.replace("</head>", `    ${[...preload, ...head.seo].join("\n    ")}\n  </head>`);
}

const queue = [];
for (const [fr, en, ar] of Object.values(PUBLIC)) queue.push(`/fr${fr ? "/" + fr : ""}`, `/en${en ? "/" + en : ""}`, `/ar${ar ? "/" + ar : ""}`);
const seen = new Set(queue);
const written = [];
try {
  while (queue.length) {
    const path = queue.shift();
    const head = await capture(path);
    // Partner profiles: follow only the links the partners page itself shows, so the
    // app's own publication rules decide which partners appear.
    if (/^\/(fr\/partenaires|en\/partners|ar\/partners)$/.test(path)) {
      for (const href of head.links.map((h) => (h ?? "").replace(BASE.slice(0, -1), ""))) {
        if (/^\/(fr\/partenaires|en\/partners|ar\/partners)\/[a-z0-9-]+$/.test(href ?? "") && !seen.has(href)) { seen.add(href); queue.push(href); }
      }
    }
    if (head.noindex && !KEEP_NOINDEX) continue;
    const file = join(OUT, path === "/" ? "index.html" : `${path.slice(1)}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, render(head));
    // GitHub Pages answers "/fr" with "/fr/" when a "fr/" folder exists: serve the page there too.
    if (BODY && /^\/(fr|en|ar)$/.test(path)) { mkdirSync(join(OUT, path.slice(1)), { recursive: true }); writeFileSync(join(OUT, path.slice(1), "index.html"), render(head)); }
    written.push({ path, head });
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

writeRobots(!!SITE);
if (SITE) {
  const alt = (p) => {
    const h = written.find((w) => w.path === p)?.head;
    return (h?.seo ?? []).filter((t) => t.startsWith('<link rel="alternate"'))
      .map((t) => t.replace(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" data-seo>/, '<xhtml:link rel="alternate" hreflang="$1" href="$2"/>'));
  };
  const urls = written.map(({ path }) => `  <url>\n    <loc>${SITE}${path}</loc>\n${alt(path).map((l) => "    " + l).join("\n")}\n  </url>`);
  writeFileSync(join(OUT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
} else if (existsSync(join(OUT, "sitemap.xml"))) {
  console.warn("prerender: stale sitemap.xml left in output");
}
console.log(`prerender: ${written.length} pages${SITE ? ` + sitemap.xml for ${SITE}` : " (no VITE_SITE_URL: no sitemap, no canonical/hreflang/og:url in static heads)"} + robots.txt`);
