/* Seria dwudziesta: nazwy na chwilę oraz kanały i śluzy. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), dane = f => JSON.parse(czytaj("data/opowiesci/" + f)), src = czytaj("opowiesci-dwudzieste.js"), O = czytaj("opowiesci.js");
const w = {}, okno = { window: w, Math, Object, String, Number, Date, Map, Set, Promise, encodeURIComponent }; vm.runInNewContext(czytaj("opowiesci-dziewietnaste.js"), okno); vm.runInNewContext(src, okno);
const D = w.OPOWIESCI_DZIEJE, L = w.OPOWIESCI_DWUDZIESTE({ esc: String, json: async f => JSON.parse(czytaj(f)) }, { seria: () => (title, k) => ({ title, k }) });
test("seria dwudziesta: dwie opowieści z okładkami, krótkimi tytułami i rejestracją", () => {
  assert.deepEqual([...L].map(s => s.id), ["chwila", "kanaly"]); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-dwudzieste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp"))); assert.ok(s.title.length <= 23); assert.ok(!inne.includes(`S("${s.id}"`)); assert.ok(O.includes(`"${s.id}"`)); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
  assert.ok(!/—|laser/i.test(src)); assert.match(czytaj("side-modules.js"), /opowiesci-dwudzieste\.js/); assert.ok(fs.existsSync(path.join(docs, "img", "nazwy", "monitor1977.webp")));
});
test("seria dwudziesta: zdjęcie z autorem, źródło, punkty w Polsce i znane lata", () => {
  const foto = dane("kolejne.json").foto;
  for (const s of L) { const G = dane(`gal/${s.id}.json`), t = new Set(s.steps.map(k => k.title)); for (const g of Object.keys(G)) assert.ok(t.has(g), g);
    for (const { title, k } of s.steps) { assert.ok(foto[k.f]?.[1] && foto[k.f][2], title); assert.ok(k.s && k.t.length < 420, title); assert.ok((G[title] || []).length <= 5, title); assert.ok(k.view || k.na, title);
      for (const [x, y] of [...(k.x || []), ...(k.sym?.k || []).flatMap(q => (q[2].flagi || []).map(f => f.slice(1)))]) assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, title);
      if (k.sym) { const lata = k.sym.k.map(q => q[0]).filter(Number.isFinite); assert.deepEqual([...lata], [...lata].sort((a, b) => a - b), title); for (const q of k.sym.k) assert.ok(Number.isFinite(q[2].r ?? q[0]), title); } } }
});
test("nazwy z 1977 r. i kanały: pełne dane, a kroki rysują swoje linie", async () => {
  const N = dane("nazwy77.json").p; assert.equal(N.length, 122); for (const [x, y, n, d, , , c] of N) { assert.ok(x > 21 && x < 24 && y > 49 && y < 51, n); assert.ok(n && d && c && c !== d, n); }
  assert.ok(N.some(q => q[3] === "Mordownia" && q[6] === "Spokojna")); assert.deepEqual(N.filter(q => q[2] === q[6]).map(q => q[2]).sort(), ["Dębiaki", "Leszno", "Niziny", "Olszynka"]);
  const K = new Set(dane("kanaly.json").features.map(f => f.properties.n)); for (const [, a] of src.matchAll(/kanal\("([^"]+)"\)/g)) assert.ok(K.has(a), a);
  for (const { title, k } of L[1].steps) if (k.dod) { const d = await k.dod({ feats: [], html: "" }); assert.ok(d.feats.length && d.feats.every(f => f.properties.c), title); }
});
