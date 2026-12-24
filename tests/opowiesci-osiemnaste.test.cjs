/* Seria osiemnasta: hanysy i gorole oraz szkody górnicze. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), src = czytaj("opowiesci-osiemnaste.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w, Math, Object, String });
const L = w.OPOWIESCI_OSIEMNASTE({ esc: String }, { seria: () => (title, k) => ({ title, k }), W: "pl.wikipedia.org" });
test("seria osiemnasta: dwie opowieści z okładkami, krótkimi tytułami i własnymi identyfikatorami", () => {
  assert.equal(L.length, 2); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-osiemnaste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(s.okl, s.id); assert.ok(!inne.includes(`S("${s.id}"`), s.id); assert.ok(O.includes(`"${s.id}"`), s.id); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
  assert.ok(!/—/.test(src)); assert.match(czytaj("side-modules.js"), /opowiesci-osiemnaste\.js/);
});
test("seria osiemnasta: punkty w Polsce, zdjęcie z autorem, źródło i galeria w każdym kroku", () => {
  const foto = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto;
  for (const s of L) { const G = JSON.parse(czytaj(`data/opowiesci/gal/${s.id}.json`)), t = new Set(s.steps.map(k => k.title)); for (const g of Object.keys(G)) assert.ok(t.has(g), g);
    for (const { title, k } of s.steps) { assert.ok(foto[k.f]?.[1] && foto[k.f][2], title); assert.ok(k.s && k.t.length < 420, title); for (const [x, y] of k.x || []) assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, title); assert.ok(!(G[title] || []).some(z => z[0] === foto[k.f][0]), title); } }
});
test("seria osiemnasta: dane map są na miejscu, a Mysłowice i Jaworzno leżą po dwóch stronach porównania", () => {
  const g = JSON.parse(czytaj("data/opowiesci/hanysi.json")).g22, d = JSON.parse(czytaj("data/opowiesci/szkody.json")); assert.equal(g.type, "LineString"); assert.ok(g.coordinates.length > 30); assert.deepEqual(d.osiad.map(x => x[0]), [1, 2, 3, 4]); assert.match(d.woda.type, /Polygon/);
  const lista = n => src.match(new RegExp(n + ' = "([^"]+)"'))[1].split(" "), SL = lista("SL"), ZG = lista("ZG"); assert.ok(SL.includes("2470011") && ZG.includes("2468011") && ZG.includes("2475011")); assert.equal(new Set([...SL, ...ZG]).size, 33); assert.ok(!/laser/i.test(src));
});
