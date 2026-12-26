/* Stacje ładowania z EIPA i OSM, Trakt Diory, Ścieżka STARa, karta „Obiekt”, przyciski podziałów w wierszach. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8");
test("stacje ładowania: ponad 7 tysięcy miejsc w Polsce, starsze oznaczone, bez powtórzeń", () => {
  const F = JSON.parse(czytaj("data/ladowanie.geojson")).features; assert.ok(F.length > 7000); assert.ok(F.filter(f => f.properties.e === 1).length > 5800);
  assert.equal(new Set(F.map(f => f.geometry.coordinates.join())).size, F.length);
  for (const f of F) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.3 && y > 48.9 && y < 55); assert.ok([0, 1, 2].includes(f.properties.e)); }
  const E = czytaj("energy.js"); assert.match(E, /data\/ladowanie\.geojson/); assert.match(E, /może już nie działać/);
});
test("radia i ciężarówki: jedenaście radioodbiorników ze zdjęciem i dziewięć Starów", () => {
  const P = JSON.parse(czytaj("data/miejsca/figurki.geojson")).features.map(f => f.properties), r = P.filter(p => p.z === "Trakt Diory, Dzierżoniów");
  assert.equal(r.length, 11); assert.ok(r.every(p => p.it && p.ia && p.il && p.o && p.r)); assert.equal(P.filter(p => p.z === "Ścieżka STARa, Starachowice").length, 9);
  assert.equal(P.find(p => p.g && p.m === "Dzierżoniów").g, 11); assert.equal(P.find(p => p.g && p.m === "Starachowice").g, P.filter(p => String(p.z).endsWith(", Starachowice")).length);
  assert.match(czytaj("opowiesci-trzynaste.js"), /na imię Słupcio/);
});
test("karta: zakładka nazywa się Obiekt, Miejsce albo Działka, a przyciski podziałów łamią się w wiersze", () => {
  assert.match(czytaj("app.js"), /miejsce=DZ\?"Działka":"Miejsce"/); assert.match(czytaj("app.js"), /obiekt\?"Obiekt":miejsce/); assert.match(czytaj("service-places.js"), /data-obiekt-dzialka/); assert.match(czytaj("design.css"), /\.zab-chips\{display:flex;flex-wrap:wrap/); assert.doesNotMatch(czytaj("design.css"), /\.zab-chips\{[^}]*overflow-x/);
});
