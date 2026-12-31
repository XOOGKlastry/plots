"use strict";
const test = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const R = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), e = R("extra-layers.js"), F = JSON.parse(R("data/energia/dachy-tychy.geojson")).features;
const D = F.filter(f => f.properties.o), Q = F.filter(f => f.properties.q === 1 && !f.properties.o);
test("dachy w Tychach: jeden obrys na dach, panele osobno, bez działek i właścicieli", () => {
  A.equal(D.length, 1089); A.equal(D.length + Q.length, F.length); A.equal(Q.length, D.filter(f => f.properties.p === "p").length); A.ok(Q.length > 120);
  for (const { properties: p } of F) { A.ok(Object.keys(p).every(k => ["o", "t", "f", "a", "p", "m", "q", "s", "kw", "mwh", "n", "pl", "c", "w"].includes(k)), JSON.stringify(p)); A.ok(p.s.length === 2 && Math.hypot(p.s[0] * .64, p.s[1]) < 25 / 111320, "przesunięcie na zdjęcie do 25 m"); if (p.o === 1) A.ok(p.kw >= 50); if (p.o && p.q) A.ok(p.q <= p.m * 1.02, JSON.stringify(p)); }
  A.doesNotMatch(R("data/energia/dachy-tychy.geojson"), /247701_|"fid"/);
});
test("dachy: na zdjęciu dach leży na zdjęciu, na mapie tam, gdzie stoi", () => {
  const f = new Function(e.match(/const DACHY = [^\n]+/)[0] + e.slice(e.indexOf("  const dachyGeo"), e.indexOf("  const PPE_K")) + "return dachyGeo;")();
  const o = f({ features: [{ properties: { o: 1, p: "p", q: 1, s: [1, 2] }, geometry: { type: "Polygon", coordinates: [[[0, 0], [2, 0], [2, 2], [0, 0]]] } }, { properties: { q: 1, s: [1, 2] }, geometry: { type: "MultiPolygon", coordinates: [[[[0, 0], [1, 0], [1, 1], [0, 0]]]] } }] }).features;
  A.equal(o.length, 5); A.deepEqual(o[1].geometry.coordinates[0][0], [1, 2]); A.deepEqual(o[2].geometry.coordinates, [1, 1]); A.deepEqual(o[4].geometry.coordinates[0][0][1], [2, 2]); A.ok(o.every(q => !("s" in q.properties)));
  A.match(e, /foto = app\.basemap\?\.\(\) === "gp-orto"/);
});
test("PPE: numery są, a karta nie ma opisów z wykazów i mówi o położeniu", () => {
  A.match(e, /ppe-20261231\.pmtiles/); A.match(e, /PPE \$\{esc\(nr\)\}/); A.match(e, /Zużycia mieszkań nie podajemy/); A.match(e, /Położenie przybliżone: środek miejscowości/);
  const g = R("layer-regroup.js"), E = JSON.parse(R("data/en/ui.json")); for (const i of ["x-ppe", "x-dachy"]) A.ok(g.includes(`"${i}"`)); for (const t of ["Punkty poboru prądu gmin (PPE)", "Dachy pod panele: Tychy", "Paneli nie widać"]) A.ok(E[t], t);
});
