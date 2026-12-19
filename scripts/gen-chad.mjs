// Generates static SVG paths for the map of Chad (provinces, Lake Chad, main rivers, neighbouring countries).
// Run: node scripts/gen-chad.mjs  → src/data/chad.generated.ts
//
// Sources (copies kept in scripts/data/, so the map can be rebuilt offline):
// - Provinces (ADM1, 23 units): geoBoundaries gbOpen TCD ADM1, simplified, built Dec 12, 2023.
//   Underlying data: OpenStreetMap contributors, via Wambacher. Licence: ODbL 1.0.
// - Lake Chad and rivers: Natural Earth 1:10m (public domain), subset to the area of Chad.
// - Neighbouring countries: Natural Earth 1:50m (public domain) via the world-atlas package.
// - Ecoregions: RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, BioScience, doi:10.1093/biosci/bix014),
//   licence CC BY 4.0 (scripts/data/resolve-ecoregions-2017-stac.json, Earth Engine catalogue record).
//   Prepared once from https://storage.googleapis.com/teow2016/Ecoregions2017.zip with mapshaper 0.6
//   (not a project dependency):
//     outline:  mapshaper geoBoundaries-TCD-ADM1_simplified.geojson -dissolve -o chad-outline.json
//     clip:     mapshaper Ecoregions2017.shp -clip chad-outline.json -filter-fields ECO_NAME,BIOME_NAME,BIOME_NUM,ECO_ID,REALM
//               -simplify 4% keep-shapes -clean -clip chad-outline.json -o precision=0.0001 resolve-ecoregions-2017-chad.geojson
//     labels:   mapshaper resolve-ecoregions-2017-chad.geojson -explode -each 'A=this.area' -sort A descending
//               -uniq ECO_ID -points inner -filter-fields ECO_ID -o resolve-ecoregions-2017-chad-labels.geojson
//     shares:   mapshaper resolve-ecoregions-2017-chad.geojson geoBoundaries-TCD-ADM1_simplified.geojson combine-files
//               -union target=* fields=ECO_ID,shapeISO, then the area of each (province, ecoregion) piece,
//               as a percentage of the province (under 0.5 % dropped) → resolve-ecoregions-2017-chad-provinces.json
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoArea, geoCentroid, geoMercator, geoPath } from "d3-geo";

const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const adm1 = read("scripts/data/geoBoundaries-TCD-ADM1_simplified.geojson");
const meta = read("scripts/data/geoBoundaries-TCD-ADM1-metaData.json");
const lakes = read("scripts/data/naturalearth-lakes-chad.geojson");
const rivers = read("scripts/data/naturalearth-rivers-chad.geojson");
const topo = read("node_modules/world-atlas/countries-50m.json");
const eco = read("scripts/data/resolve-ecoregions-2017-chad.geojson");
const ecoLabels = read("scripts/data/resolve-ecoregions-2017-chad-labels.geojson");
const ecoShares = read("scripts/data/resolve-ecoregions-2017-chad-provinces.json").provinces;

// d3 reads polygon rings by winding order (clockwise = inside, on the sphere); RFC 7946 files wind the
// other way, which d3 reads as "the whole world minus the polygon". Rewind any polygon that d3 sees
// as covering more than half the sphere.
const rewind = (f) => {
  const fix = (rings) => {
    const area = geoArea({ type: "Polygon", coordinates: rings });
    return area > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings;
  };
  const g = f.geometry;
  if (g.type === "Polygon") g.coordinates = fix(g.coordinates);
  if (g.type === "MultiPolygon") g.coordinates = g.coordinates.map(fix);
  return f;
};
adm1.features.forEach(rewind);
lakes.features.forEach(rewind);
eco.features.forEach(rewind);

const W = 560, H = 760, PAD = 18;
const proj = geoMercator().fitExtent([[PAD, PAD], [W - PAD, H - PAD]], adm1);
const path = geoPath(proj).digits(1);
const framed = geoPath(geoMercator().scale(proj.scale()).translate(proj.translate()).clipExtent([[0, 0], [W, H]])).digits(1);

const R = 6371.0088;
const areaKm2 = (f) => Math.round(geoArea(f) * R * R);

const provinces = adm1.features
  .map((f) => {
    const [cx, cy] = proj(geoCentroid(f));
    return { iso: f.properties.shapeISO, name: f.properties.shapeName.replace(/ Region$/, ""), d: path(f), cx: +cx.toFixed(1), cy: +cy.toFixed(1), areaKm2: areaKm2(f) };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

const KEEP_RIVERS = new Set(["Chari", "Logone", "Ouham", "Bahr Aouk"]);
const NEIGHBOURS = new Set(["Libya", "Sudan", "Central African Rep.", "Cameroon", "Nigeria", "Niger"]);
const countries = feature(topo, topo.objects.countries).features;
const out = {
  viewBox: `0 0 ${W} ${H}`,
  provinces,
  lakes: lakes.features.map((f) => ({ name: f.properties.name, d: framed(f) })),
  rivers: rivers.features.filter((f) => KEEP_RIVERS.has(f.properties.name)).map((f) => ({ name: f.properties.name, d: framed(f) })),
  neighbours: countries.filter((f) => NEIGHBOURS.has(f.properties.name)).map((f) => ({ name: f.properties.name, d: framed(f) })),
  ecoregions: eco.features.map((f) => {
    const p = f.properties; const at = ecoLabels.features.find((l) => l.properties.ECO_ID === p.ECO_ID);
    const [lx, ly] = proj(at.geometry.coordinates);
    return { id: p.ECO_ID, name: p.ECO_NAME, biome: p.BIOME_NAME, d: path(f), areaKm2: areaKm2(f), lx: +lx.toFixed(1), ly: +ly.toFixed(1) };
  }).sort((a, b) => b.areaKm2 - a.areaKm2),
  ecoShares,
  source: { boundaryID: meta.boundaryID, year: meta.boundaryYear, build: meta.buildDate, licence: meta.boundaryLicense, units: +meta.admUnitCount },
};

const ts = `// AUTO-GENERATED by scripts/gen-chad.mjs — do not edit.
// Provinces: geoBoundaries ${out.source.boundaryID} (OpenStreetMap contributors, ODbL 1.0).
// Lake Chad, rivers and neighbouring countries: Natural Earth (public domain).
export type ChadProvince = { iso: string; name: string; d: string; cx: number; cy: number; areaKm2: number };
export const CHAD_VIEWBOX = ${JSON.stringify(out.viewBox)};
export const CHAD_PROVINCES: ChadProvince[] = ${JSON.stringify(out.provinces)};
export const CHAD_LAKES: { name: string; d: string }[] = ${JSON.stringify(out.lakes)};
export const CHAD_RIVERS: { name: string; d: string }[] = ${JSON.stringify(out.rivers)};
export const CHAD_NEIGHBOURS: { name: string; d: string }[] = ${JSON.stringify(out.neighbours)};
export const CHAD_BOUNDARY_SOURCE = ${JSON.stringify(out.source)};
// Ecoregions: RESOLVE Ecoregions 2017 (CC BY 4.0), clipped to the boundaries above.
export type ChadEcoregion = { id: number; name: string; biome: string; d: string; areaKm2: number; lx: number; ly: number };
export const CHAD_ECOREGIONS: ChadEcoregion[] = ${JSON.stringify(out.ecoregions)};
export const CHAD_ECO_SHARES: Record<string, { eco: number; share: number }[]> = ${JSON.stringify(out.ecoShares)};
`;
writeFileSync("src/data/chad.generated.ts", ts);
console.log(out.ecoregions.map((e) => `${e.id} ${e.name} ${e.areaKm2}`).join("\n"));
console.log(`Wrote ${provinces.length} provinces, ${out.ecoregions.length} ecoregions, ${out.rivers.length} rivers, ${out.neighbours.length} neighbours, ${(ts.length / 1024).toFixed(0)} KB`);
console.log(provinces.map((p) => `${p.name} ${p.areaKm2}`).join(", "));
