// Public preview build for GitHub Pages (https://isecchad.github.io/AGAC/).
// Local mode (no Supabase), served under /AGAC/, banner on, no indexing,
// partner names instead of logos whose use is not yet authorised.
import { execSync } from "node:child_process";
import { copyFileSync, rmSync, writeFileSync } from "node:fs";

const OUT = "dist-pages";
execSync(`npx vite build --base=/AGAC/ --outDir ${OUT}`, {
  stdio: "inherit",
  env: { ...process.env, VITE_PREVIEW: "1", VITE_SITE_URL: "", VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "" },
});
// Partner logo files are not published until each organisation authorises their use
// (the preview shows names instead).
rmSync(`${OUT}/partners`, { recursive: true, force: true });
// GitHub Pages has no SPA rewrite: its 404 page is the app, which then routes the URL itself.
copyFileSync(`${OUT}/index.html`, `${OUT}/404.html`);
writeFileSync(`${OUT}/robots.txt`, "User-agent: *\nDisallow: /\n");
writeFileSync(`${OUT}/.nojekyll`, "");
console.log(`GitHub Pages preview built in ${OUT}/`);
