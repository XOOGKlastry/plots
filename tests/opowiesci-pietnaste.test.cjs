/* Seria piętnasta: ogrody, dworce, młyny, cmentarze, neony i biblioteki; każdy krok z galerią zdjęć. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), src = czytaj("opowiesci-pietnaste.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w, Math, Object, String });
const L = w.OPOWIESCI_PIETNASTE({ esc: String }, { seria: () => (title, k) => ({ title, k }), W: "pl.wikipedia.org" });
test("seria piętnasta: sześć opowieści z okładkami, krótkimi tytułami i własnymi identyfikatorami", () => {
  assert.equal(L.length, 6); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-pietnaste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(s.okl, s.id); assert.ok(!inne.includes(`S("${s.id}"`), s.id); assert.ok(O.includes(`"${s.id}"`), s.id); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
  assert.ok(!/—/.test(src)); assert.match(czytaj("side-modules.js"), /opowiesci-pietnaste\.js/);
});
test("seria piętnasta: punkt w Polsce, zdjęcie z autorem, źródło i galeria w każdym kroku", () => {
  const foto = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto;
  for (const s of L) { const G = JSON.parse(czytaj(`data/opowiesci/gal/${s.id}.json`)), t = new Set(s.steps.map(k => k.title)); for (const g of Object.keys(G)) assert.ok(t.has(g), g);
    for (const { title, k } of s.steps) { assert.ok(foto[k.f]?.[1] && foto[k.f][2], title); assert.ok(k.s && k.t.length < 420, title); assert.ok(k.km <= 1.4, title); const [x, y] = k.x[0]; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, title); assert.ok(G[title]?.length, title); assert.ok(!G[title].some(z => z[0] === foto[k.f][0]), title); } }
});
