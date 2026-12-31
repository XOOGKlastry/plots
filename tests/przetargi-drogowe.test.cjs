"use strict";
const test = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const R = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), D = JSON.parse(R("data/drogi/przetargi-2027.geojson")), F = D.features;
test("przetargi drogowe 2027: pełna lista GDDKiA z podziałem na programy", () => {
  A.equal(F.length, 21); A.equal(new Set(F.map(f => f.properties.id)).size, 21);
  const ile = p => F.filter(f => f.properties.p === p).length; A.deepEqual([ile("r"), ile("o"), ile("i")], [12, 8, 1]);
  A.deepEqual(F.filter(f => f.properties.w).map(f => f.properties.id).sort(), ["brzesc", "s5", "wielun"]);
  // długości podane przez GDDKiA dla ośmiu obwodnic razem: 73,3 km (Błaszki bez podanej długości)
  const ob = F.filter(f => f.properties.p === "o").reduce((s, f) => s + (f.properties.km || 0), 0); A.ok(ob > 60 && ob < 73.3, String(ob));
});
test("przetargi drogowe 2027: przebieg leży w Polsce, a długość zgadza się z podaną", () => {
  const km = c => { let s = 0; for (let i = 1; i < c.length; i++) s += Math.hypot((c[i][0] - c[i - 1][0]) * Math.cos(c[i][1] * Math.PI / 180) * 111.32, (c[i][1] - c[i - 1][1]) * 111.2); return s; };
  for (const f of F) { const p = f.properties, L = f.geometry.type === "Point" ? [[f.geometry.coordinates]] : f.geometry.coordinates; A.equal(p.src === "punkt", f.geometry.type === "Point", p.id);
    for (const [x, y] of L.flat()) A.ok(x > 14 && x < 24.2 && y > 49 && y < 55, p.id);
    for (const u of p.u) A.match(u, /^https:\/\/www\.gov\.pl\/web\/gddkia\//);
    if (p.src !== "punkt" && p.km && p.id !== "s19") { const l = L.reduce((s, c) => s + km(c), 0); A.ok(l > p.km * .84 && l < p.km * 1.12, `${p.id}: ${l} z ${p.km}`); } } // S19 ma w danych obie jezdnie
});
test("przetargi drogowe 2027: warstwa jest w panelu, w spisie gmin i po angielsku", () => {
  A.match(R("extra-layers.js"), /id: "przetargi-2027"/); A.match(R("layer-regroup.js"), /"x-przetargi-2027"/);
  for (const w of ["02", "20", "22"]) A.ok(JSON.parse(R(`data/warstwy-gminy/${w}.json`)).w.includes("x-przetargi-2027"));
  const E = { ...JSON.parse(R("data/en/ui.json")), ...JSON.parse(R("data/en/dane.json")) };
  for (const { properties: p } of F) for (const t of [p.e, p.uw].filter(Boolean)) A.ok(E[t], t);
  for (const t of ["Przetargi drogowe na 2027 r.", "Przetarg warunkowy w 2027 r."]) A.ok(E[t], t);
});
