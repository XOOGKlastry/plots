"use strict";
/* Reguła z 31.12.2026: woda nie zabiera terenu pod wiatraki, tylko ostrzega (200 m). Lasy Państwowe i inne lasy liczone osobno. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const D = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(D, f), "utf8"), J = f => JSON.parse(R(f));
const PLIKI = ["energia-plan.js", "oze.js", "energy.js", "gmina-extra.js", "terrain.js", "punkt.js", "analiza-dane.js"];
test("w planerze i na mapie nie ma już zakazu 500 m od rzek i 300 m od strumieni", () => {
  for (const f of PLIKI) assert.doesNotMatch(R(f), /500 m od rzek|300 m od (strumie|potok)|w\.push\("(rzeka|potok)"\)/, f);
  assert.match(R("energia-plan.js"), /nie wyklucza miejsca/); assert.match(R("terrain.js"), /woda200: "do 200 m od rzeki, potoku, jeziora lub stawu"/);
  assert.doesNotMatch(/const TWARDE = \[([^\]]*)\]/.exec(R("terrain.js"))[1], /woda200|las200/);
});
test("bilans terenu pod wiatr zgadza się w każdej gminie", () => {
  const P = J("data/energia-plan/gminy.json"), O = new Map(J("data/oze-ocena.json").gminy.map(g => [g.k, g.f])); assert.equal(P.g.length, 2479); let zost = 0, czyste = 0;
  for (const g of P.g) { const [ust, las, pgl, woda, z, w] = g[12]; assert.ok(Math.abs(ust - las - pgl - woda - z) <= 4, g[0]); assert.ok(w <= z + 1, g[0]); zost += z; czyste += w;
    assert.deepEqual(O.get(g[0]).wyl, [las, pgl, woda, z], g[0]); assert.equal(O.get(g[0]).wyt_ha, w, g[0]); }
  assert.equal(zost, 1773141); assert.equal(czyste, 1019700);
});
test("wszystkie moduły czytają to samo wydanie siatki", () => {
  for (const f of ["energia-plan.js", "biogaz.js", "punkt.js", "analiza-dane.js"]) { assert.match(R(f), /biogaz\/kafle\/[^`]*\.webp\?v=4/, f); assert.doesNotMatch(R(f), /\.webp\?v=3/, f); }
});
test("nowe opisy mają angielskie tłumaczenia", () => {
  const E = J("data/en/ui.json"); for (const k of ["Zabierają Lasy Państwowe ze 100 m odstępu", "Zabierają inne lasy, głównie prywatne", "Zabierają wody i miejsca cenne przyrodniczo", "W tym ponad 200 m od lasu i wody", "do 200 m od rzeki, potoku, jeziora lub stawu", "Teren do dokładniejszych badań"]) assert.ok(E[k], k);
});
