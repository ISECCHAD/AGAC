// Unit tests for small security-relevant helpers. Run: npm run test:unit
import { safeInternalPath } from "../src/lib/safePath.ts";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${m}`); };

for (const good of ["/fr", "/en/", "/fr/espace", "/fr/connect/gouvernance-locale?x=1#top", "/en/assistant"])
  ok(safeInternalPath(good) === good, `accepts internal path ${good}`);
for (const bad of ["//evil.example", "/\\evil.example", "/fr/\\..\\..\\evil", "https://evil.example/fr", "javascript:alert(1)", "/fr\t/x", "/fr\n//evil.example",
  " /fr", "/de/x", "/evil", "fr/espace", "", null, undefined, "/fr/" + "a".repeat(600), "/%2F%2Fevil.example", "/fr/x\u0000"])
  ok(safeInternalPath(bad) === null, `rejects ${JSON.stringify(bad)?.slice(0, 40)}`);
ok(safeInternalPath("/fr/../../evil") === null, "dot segments cannot climb out of /fr or /en");
ok(safeInternalPath("/fr/a/../espace") === "/fr/espace", "harmless dot segments are normalised");

// Every photo record has the files its srcset asks for (src/lib/base.ts photoSrcSet).
import { existsSync, readFileSync } from "node:fs";
for (const src of ["src/content/photos.ts", "src/content/backdrops.ts"]) {
  const text = readFileSync(src, "utf8");
  for (const m of text.matchAll(/file: "(\/photos\/[^"]+)"(?:, large: (\d+))?/g)) {
    const large = Number(m[2] ?? 1600);
    const widths = [800, ...(large > 1200 ? [1200] : []), large];
    const missing = widths.filter((w) => !existsSync(`public${m[1]}-${w}.webp`));
    ok(!missing.length, `${m[1]} has ${widths.join("/")} px files${missing.length ? ` (missing ${missing})` : ""}`);
  }
}

// No photo goes live without its credit.
{
  const text = readFileSync("src/content/photos.ts", "utf8");
  const pending = [...text.matchAll(/credit: CREDIT_PENDING/g)].length;
  ok(pending === 0, `every photo has its credit${pending ? ` (${pending} still marked CREDIT_PENDING in src/content/photos.ts)` : ""}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
