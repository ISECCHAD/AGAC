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
// Usage: node scripts/prerender.mjs [--optional] [--out dist]
//   --optional  skip with a warning (exit 0) when no headless browser is available, so a
//               host without Chromium still builds the plain app.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const optional = args.includes("--optional");
const OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : "dist";
import { loadEnv } from "vite";
// Same sources as the app build: .env.production (and .env.local etc.), overridden by the shell.
const env = loadEnv("production", process.cwd(), "VITE_");
const rawSite = (process.env.VITE_SITE_URL ?? env.VITE_SITE_URL ?? "").trim().replace(/\/+$/, "");
const SITE = /^https:\/\/[^/\s]+$/.test(rawSite) ? rawSite : "";
if (rawSite && !SITE) console.warn(`prerender: VITE_SITE_URL "${rawSite}" ignored (must be https://host, no path)`);

// Public pages, by localised slug (mirrors src/i18n/routes.ts; checked against it below).
const PUBLIC = {
  home: ["", ""], about: ["a-propos", "about"], intelligence: ["intelligence-climatique", "climate-intelligence"],
  formation: ["formation", "learning"], datalab: ["data-lab", "data-lab"], connect: ["connect", "connect"],
  innovation: ["innovation-opportunites", "innovation-opportunities"], partners: ["partenaires", "partners"],
  archive: ["agac-2025", "agac-2025"], news: ["actualites", "news"], contact: ["contact", "contact"],
  explore: ["explorer", "explore"], assistant: ["assistant", "assistant"],
  privacy: ["confidentialite", "privacy"],
};
// Never indexed: sign-in, workspace, admin. Kept in step with the pages' noindex flags.
const DISALLOW = ["/fr/connexion", "/en/sign-in", "/fr/inscription", "/en/sign-up", "/fr/nouveau-mot-de-passe",
  "/en/new-password", "/fr/espace", "/en/workspace", "/fr/admin/", "/en/admin/", "/fr/systeme-de-design", "/en/design-system"];

const routesSrc = readFileSync("src/i18n/routes.ts", "utf8");
for (const [key, [fr, en]] of Object.entries(PUBLIC)) {
  if (!routesSrc.includes(`${key}: { fr: "${fr}", en: "${en}" }`)) {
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
const server = await preview({ preview: { port: 0, strictPort: false, open: false }, build: { outDir: OUT }, logLevel: "silent" });
const ORIGIN = server.resolvedUrls.local[0].replace(/\/$/, "");
const template = readFileSync(join(OUT, "index.html"), "utf8");
const page = await browser.newPage();

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const entry = template.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
let requested = [];
page.on("request", (r) => {
  const u = new URL(r.url());
  if (u.origin === ORIGIN && /^\/assets\/.+\.js$/.test(u.pathname) && u.pathname !== entry) requested.push(u.pathname);
});

async function capture(path) {
  requested = [];
  await page.goto(ORIGIN + path, { waitUntil: "networkidle" });
  // Seo runs in an effect after the page renders; wait until it has replaced the head.
  await page.waitForFunction(() => document.querySelector("[data-seo]") || document.querySelector('meta[name="robots"]'), null, { timeout: 15000 });
  return page.evaluate((origin) => {
    const seo = [...document.querySelectorAll("[data-seo]")]
      // Without a configured site URL, absolute links would point at this build server: drop them.
      .filter((el) => !((el.getAttribute("href") ?? el.getAttribute("content") ?? "").startsWith(origin)))
      .map((el) => el.outerHTML.replace(' data-seo=""', " data-seo"));
    return {
      lang: document.documentElement.lang,
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content ?? "",
      noindex: !!document.querySelector('meta[name="robots"][content*="noindex"]'),
      seo,
      links: [...document.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href")),
    };
  }, ORIGIN).then((h) => ({ ...h, chunks: [...new Set(requested)] }));
}

function render(head) {
  let html = template
    .replace(/<html lang="[^"]*">/, `<html lang="${esc(head.lang)}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(head.description)}$2`);
  // Fetch this page's own code in parallel with the entry script instead of after it.
  const preload = head.chunks.map((c) => `<link rel="modulepreload" crossorigin href="${esc(c)}">`);
  return html.replace("</head>", `    ${[...preload, ...head.seo].join("\n    ")}\n  </head>`);
}

const queue = [];
for (const [fr, en] of Object.values(PUBLIC)) queue.push(`/fr${fr ? "/" + fr : ""}`, `/en${en ? "/" + en : ""}`);
const seen = new Set(queue);
const written = [];
try {
  while (queue.length) {
    const path = queue.shift();
    const head = await capture(path);
    // Partner profiles: follow only the links the partners page itself shows, so the
    // app's own publication rules decide which partners appear.
    if (/^\/(fr\/partenaires|en\/partners)$/.test(path)) {
      for (const href of head.links) {
        if (/^\/(fr\/partenaires|en\/partners)\/[a-z0-9-]+$/.test(href ?? "") && !seen.has(href)) { seen.add(href); queue.push(href); }
      }
    }
    if (head.noindex) continue;
    const file = join(OUT, path === "/" ? "index.html" : `${path.slice(1)}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, render(head));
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
