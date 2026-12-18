// Unit tests for small security-relevant helpers. Run: npm run test:unit
import { safeInternalPath } from "../src/lib/safePath.ts";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };

for (const good of ["/fr", "/en/", "/ar", "/ar/workspace", "/fr/espace", "/fr/connect/gouvernance-locale?x=1#top", "/en/assistant"])
  ok(safeInternalPath(good) === good, `accepts internal path ${good}`);
for (const bad of ["//evil.example", "/\\evil.example", "/fr/\\..\\..\\evil", "https://evil.example/fr", "javascript:alert(1)", "/fr\t/x", "/fr\n//evil.example",
  " /fr", "/de/x", "/evil", "fr/espace", "", null, undefined, "/fr/" + "a".repeat(600), "/%2F%2Fevil.example", "/fr/x\u0000"])
  ok(safeInternalPath(bad) === null, `rejects ${JSON.stringify(bad)?.slice(0, 40)}`);
ok(safeInternalPath("/fr/../../evil") === null, "dot segments cannot climb out of /fr or /en");
ok(safeInternalPath("/ar/../../evil") === null, "dot segments cannot climb out of /ar");
ok(safeInternalPath("/fr/a/../espace") === "/fr/espace", "harmless dot segments are normalised");

// Every photo record has the files its srcset asks for (src/lib/base.ts photoSrcSet).
import { existsSync, readFileSync } from "node:fs";
for (const src of ["src/content/photos.ts", "src/content/backdrops.ts"]) {
  const text = readFileSync(src, "utf8");
  for (const m of text.matchAll(/file: "(\/photos\/[^"]+)"(?:, large: (\d+))?/g)) {
    const large = Number(m[2] ?? 1600);
    const widths = [...(large > 800 ? [800] : []), ...(large > 1200 ? [1200] : []), large]; // never upscaled: a photo smaller than 800 px has only its own width
    const missing = widths.filter((w) => !existsSync(`public${m[1]}-${w}.webp`));
    ok(!missing.length, `${m[1]} has ${widths.join("/")} px files${missing.length ? ` (missing ${missing})` : ""}`);
  }
}

// Arabic: routes, language switching, database fallbacks.
import { switchPath, pathFor, ROUTES } from "../src/i18n/routes.ts";
import { field } from "../src/i18n/field.ts";
import { dirOf, LOCALES } from "../src/i18n/locale.ts";
ok(LOCALES.join() === "fr,en,ar", "three site languages");
ok(dirOf("ar") === "rtl" && dirOf("fr") === "ltr", "Arabic is right to left");
ok(Object.values(ROUTES).every((r) => r.ar === r.en), "Arabic slugs are the English ones");
ok(switchPath("/fr/a-propos", "ar") === "/ar/about" && switchPath("/ar/about", "fr") === "/fr/a-propos", "switch FR ↔ AR keeps the page");
ok(switchPath("/ar/partners/pnud", "fr") === "/fr/partenaires/pnud", "switch keeps the sub-path");
ok(switchPath("/fr/innovations-opportunites-marketplace/x", "en") === "/en/innovations-opportunities-marketplace/x" && switchPath("/ar/innovations-opportunities-marketplace", "fr") === "/fr/innovations-opportunites-marketplace", "space 5 slugs switch between languages");
ok(pathFor("adminCourses", "ar") === "/ar/admin/courses", "admin routes exist in Arabic");
const row = { title_fr: "Titre", title_en: "Title", title_ar: "عنوان", summary_fr: "Résumé", summary_en: "Summary", summary_ar: null, body_fr: "", body_en: "Body", body_ar: " " };
ok(field(row, "title", "ar").text === "عنوان" && field(row, "title", "ar").lang === "ar", "Arabic field shown when present");
ok(field(row, "summary", "ar").text === "Résumé" && field(row, "summary", "ar").lang === "fr", "empty Arabic falls back to French, marked fr");
ok(field(row, "body", "ar").lang === "en" && field(row, "body", "fr").lang === "en", "blank fields are skipped");
ok(field(row, "summary", "en").text === "Summary", "English unchanged");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
