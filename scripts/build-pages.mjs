// Public preview build for GitHub Pages (https://isecchad.github.io/AGAC/).
// Local mode (no Supabase), served under /AGAC/, banner on, no indexing,
// partner names instead of logos whose use is not yet authorised.
import { execSync } from "node:child_process";
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const OUT = "dist-pages";
execSync(`npx vite build --base=/AGAC/ --outDir ${OUT}`, {
  stdio: "inherit",
  env: { ...process.env, VITE_PREVIEW: "1", VITE_SITE_URL: "", VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "" },
});
// Only logo files whose use is authorised in the partner register are published;
// the preview shows names for the others.
const seed = readFileSync("src/content/partners.seed.ts", "utf8");
const authorised = new Set([...seed.matchAll(/logo: "\/partners\/([^"]+)", logoUsage: "authorised"/g)].map((m) => m[1]));
for (const f of readdirSync(`${OUT}/partners`)) if (!authorised.has(f)) rmSync(`${OUT}/partners/${f}`);
console.log(`Partner logos published: ${[...authorised].sort().join(", ") || "none"}`);
// Each public page gets its own HTML, body included: the content shows before the JS runs.
// index.html (the root redirect) stays the empty shell, and so does 404.html copied from it.
// The server build renders that HTML; it is a build tool, never published.
const SSR = "node_modules/.cache/agac-ssr";
const env = { ...process.env, VITE_PREVIEW: "1", VITE_SITE_URL: "", VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "" };
execSync(`npx vite build --ssr src/entry-server.tsx --base=/AGAC/ --outDir ${SSR} --emptyOutDir`, { stdio: "inherit", env });
execSync(`node scripts/prerender.mjs --out ${OUT} --base /AGAC/ --body ${SSR}/entry-server.js --keep-noindex`, { stdio: "inherit", env });
// GitHub Pages has no SPA rewrite: its 404 page is the app, which then routes the URL itself.
copyFileSync(`${OUT}/index.html`, `${OUT}/404.html`);
writeFileSync(`${OUT}/robots.txt`, "User-agent: *\nDisallow: /\n");
writeFileSync(`${OUT}/.nojekyll`, "");
console.log(`GitHub Pages preview built in ${OUT}/`);
