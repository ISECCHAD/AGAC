// Downloads the Our World in Data CO₂ & greenhouse-gas dataset at a PINNED commit,
// keeps African countries + the Africa and World aggregates for a few indicators,
// and writes src/data/emissions.generated.json with full provenance.
// Run: npm run data:emissions   (re-run to refresh; review the diff before committing)
// Licence: OWID data CC BY 4.0; underlying sources are cited per indicator.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const REPO = "owid/co2-data";
const FROM_YEAR = 1990;
const INDICATORS = ["co2_per_capita", "ghg_per_capita", "total_ghg", "share_of_temperature_change_from_ghg"];
const AGGREGATES = { Africa: "AFRICA", World: "WORLD" };
const AFRICA_ISO3 = new Set(["DZA","AGO","BEN","BWA","BFA","BDI","CMR","CPV","CAF","TCD","COM","COG","COD","CIV","DJI","EGY","GNQ","ERI","SWZ","ETH","GAB","GMB","GHA","GIN","GNB","KEN","LSO","LBR","LBY","MDG","MWI","MLI","MRT","MUS","MAR","MOZ","NAM","NER","NGA","RWA","STP","SEN","SYC","SLE","SOM","ZAF","SSD","SDN","TZA","TGO","TUN","UGA","ESH","ZMB","ZWE"]);

// curl honours the environment's HTTPS proxy; Node's fetch does not.
const get = (url) => execFileSync("curl", ["-sSfL", "--max-time", "120", url], { maxBuffer: 64 << 20 }).toString("utf8");
const sha = execFileSync("git", ["ls-remote", `https://github.com/${REPO}`, "HEAD"]).toString().split(/\s/)[0];
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("Could not resolve dataset commit");
const raw = (f) => `https://raw.githubusercontent.com/${REPO}/${sha}/${f}`;

/** Minimal RFC 4180 CSV parser (quoted fields, embedded commas/newlines). */
function parseCsv(text) {
  const rows = []; let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const sig = (v) => Number(Number(v).toPrecision(4));

const codebook = Object.fromEntries(parseCsv(get(raw("owid-co2-codebook.csv"))).map((r) => [r.column, r]));
const data = parseCsv(get(raw("owid-co2-data.csv")));

const series = {};
for (const r of data) {
  const key = AFRICA_ISO3.has(r.iso_code) ? r.iso_code : AGGREGATES[r.country];
  const year = Number(r.year);
  if (!key || year < FROM_YEAR) continue;
  const s = (series[key] ??= { name: r.country, values: {} });
  for (const ind of INDICATORS) {
    if (r[ind] === "" || r[ind] === undefined) continue;
    (s.values[ind] ??= []).push([year, sig(r[ind])]);
  }
}
const indicators = Object.fromEntries(INDICATORS.map((id) => {
  const c = codebook[id];
  if (!c) throw new Error("Indicator missing from codebook: " + id);
  return [id, { title: c.title, description: c.description, unit: c.unit, source: c.source, dateRange: c.date_range }];
}));
const out = {
  meta: {
    publisher: "Our World in Data",
    dataset: "CO₂ and Greenhouse Gas Emissions",
    url: `https://github.com/${REPO}`,
    commit: sha,
    retrieved: new Date().toISOString().slice(0, 10),
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    citation: "Our World in Data, “CO₂ and Greenhouse Gas Emissions” (github.com/owid/co2-data), with the underlying sources named for each indicator.",
    fromYear: FROM_YEAR,
  },
  indicators,
  series,
};
writeFileSync("src/data/emissions.generated.json", JSON.stringify(out));
const missing = [...AFRICA_ISO3].filter((k) => !series[k]);
console.log(`commit ${sha.slice(0, 7)} · ${Object.keys(series).length} series · ${(JSON.stringify(out).length / 1024).toFixed(0)} KB` + (missing.length ? ` · no data: ${missing.join(", ")}` : ""));
