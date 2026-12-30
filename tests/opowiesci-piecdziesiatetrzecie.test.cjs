const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const D = path.join(__dirname, "..", "docs"), J = f => JSON.parse(fs.readFileSync(path.join(D, f), "utf8")), S = ["domytowarowe", "krzywe", "dziwnedomy", "beton", "organy"];
const W = {}; new Function("window", fs.readFileSync(path.join(D, "opowiesci-piecdziesiatetrzecie.js"), "utf8"))(W);
const L = W.OPOWIESCI_PIECDZIESIATETRZECIE({ json: async () => null, esc: String, gmName: String }, { seria: () => (title, k) => ({ title, k }) });
test("domy towarowe, dziwne domy, budynki PRL i organy: każdy punkt ma dokładne miejsce, zdjęcie z autorem i źródło", () => {
  const ui = J("data/en/ui.json");
  for (const [f, n] of [["handel", 56], ["dziwne", 28], ["ikony", 44], ["organy", 25]]) {
    const F = J(`data/miejsca/${f}.geojson`).features; assert.equal(F.length, n, f); assert.equal(new Set(F.map(q => q.geometry.coordinates.join())).size, n, f);
    for (const { properties: p, geometry: g } of F) { assert.ok(g.coordinates[0] > 14 && g.coordinates[0] < 24.2 && g.coordinates[1] > 49 && g.coordinates[1] < 54.9, p.n); assert.ok((p.it && p.ia && p.il) || (p.io && fs.existsSync(path.join(D, `img/miejsca/${p.io}.webp`))), "zdjęcie: " + p.n); assert.ok(p.z, "źródło: " + p.n); assert.doesNotMatch(p.ia || "", /@| at gmail/); assert.ok(ui[p.n] && ui[p.t], "angielski: " + p.n); }
  }
});
test("pięć opowieści serii ma wersję angielską każdego kroku", () => {
  assert.deepEqual(L.map(s => s.id).sort(), [...S].sort());
  for (const s of L) { const e = J(`data/en/o/${s.id}.json`); for (const q of s.steps) assert.ok(e[q.title] && e[q.k.t], s.id + ": " + q.title); assert.ok(fs.existsSync(path.join(D, `img/opowiesci/${s.id}.webp`))); }
});
