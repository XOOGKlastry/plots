"use strict";
const test = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const R = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), F = JSON.parse(R("data/energia/oczyszczalnie-biogaz.geojson")).features;
test("biogaz z oczyszczalni: Tychy leżą w Tychach i mają biogaz oraz Wodny Park w zasięgu", () => {
  const t = F.find(f => f.properties.a === "Tychy"), [x, y] = t.geometry.coordinates; A.equal(t.properties.k, 0); A.ok(t.properties.mw > 3); A.match(t.properties.b[0], /Wodny Park/); A.ok(Math.abs(x - 19.03) < .08 && Math.abs(y - 50.1) < .08, `${x} ${y}`);
});
test("biogaz z oczyszczalni: grupy zgadzają się z wielkością, a kandydat ma odbiorcę do 6,25 km", () => {
  A.ok(F.length > 480); for (const { properties: p, geometry: g } of F) { const [x, y] = g.coordinates; A.ok(x > 14 && x < 24.2 && y > 49 && y < 55, p.n); A.ok(p.r >= 10000, p.n);
    A.equal(p.k === 0, "mw" in p, p.n); if (p.k === 1) A.ok(p.r >= 30000 && (p.b || p.h || p.s), p.n); if (p.k === 2) A.ok(p.r >= 30000 && !p.b && !p.h && !p.s, p.n); if (p.k === 3) A.ok(p.r < 30000, p.n);
    for (const v of [p.b?.[1], p.h, p.s]) if (v != null) A.ok(v <= 6.3, p.n); }
});
test("biogaz z oczyszczalni: warstwa jest w panelu, w spisie gmin i po angielsku, a brak wpisu nie udaje braku biogazu", () => {
  const e = R("extra-layers.js"); A.match(e, /id: "oczyszczalnie-biogaz"/); A.match(R("layer-regroup.js"), /"x-oczyszczalnie-biogaz"/); A.match(e, /Brak wpisu nie znaczy, że biogazu nie ma/);
  for (const w of ["02", "24", "32"]) A.ok(JSON.parse(R(`data/warstwy-gminy/${w}.json`)).w.includes("x-oczyszczalnie-biogaz"));
  const E = JSON.parse(R("data/en/ui.json")); for (const t of ["Biogaz z oczyszczalni", "Rejestr URE nie wykazuje tu prądu z biogazu", "Położenie jest przybliżone."]) A.ok(E[t], t);
});
test("Pozwolenia GUNB: z daleka liczby, z bliska punkty, z nowego pliku kafli",()=>{const assert=A,r=f=>fs.readFileSync("docs/"+f,"utf8"),t=r("terrain.js");assert.match(r("punkt.js"),/gunb: "gunb-20261231"/);assert.match(t,/ids: \["terr-gunb", "terr-gunb-n", "terr-gunb-nt"\]/);assert.match(t,/"source-layer": "gunb_n", maxzoom: 12/);});
