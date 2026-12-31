"use strict";
const test = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const R = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), e = R("extra-layers.js"), F = JSON.parse(R("data/energia/dachy-tychy.geojson")).features;
test("dachy w Tychach: każdy budynek ma obrys i punkt, bez działek i właścicieli", () => {
  A.equal(F.length, 2192); A.equal(F.filter(f => f.geometry.type === "Point").length, 1096);
  for (const { properties: p } of F) { A.ok(Object.keys(p).every(k => ["o", "t", "f", "a", "p", "j", "m", "kw", "mwh", "n", "pl", "c", "w"].includes(k)), JSON.stringify(p)); A.equal(p.o === 0, p.p === "p"); if (p.o === 1) A.ok(p.kw >= 50); A.ok(p.j > 0, "każdy dach obejrzany na aktualnym zdjęciu"); }
  A.equal(F.filter(f => f.geometry.type === "Point" && f.properties.o === 0).length, 139);
  A.doesNotMatch(R("data/energia/dachy-tychy.geojson"), /247701_/);
});
test("PPE: numery są, a karta nie ma opisów z wykazów i mówi o położeniu", () => {
  A.match(e, /ppe-20261231\.pmtiles/); A.match(e, /PPE \$\{esc\(nr\)\}/); A.match(e, /Zużycia mieszkań nie podajemy/); A.match(e, /Położenie przybliżone: środek miejscowości/);
  const g = R("layer-regroup.js"), E = JSON.parse(R("data/en/ui.json")); for (const i of ["x-ppe", "x-dachy"]) A.ok(g.includes(`"${i}"`)); for (const t of ["Punkty poboru prądu gmin (PPE)", "Dachy pod panele: Tychy", "Paneli nie widać"]) A.ok(E[t], t);
});
