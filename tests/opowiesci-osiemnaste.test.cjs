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

test("Jęzor: współczesna przynależność i źródło prawne, bez zmiany punktów", () => {
  const { k } = L.find(s => s.id === "hanysy").steps.find(s => s.title === "Most na drugi świat");
  assert.match(k.t, /od 1953 r\. jest częścią Sosnowca/);
  assert.match(k.s, /Dz\.U\. 1953 nr 41 poz\. 186, § 7/);
  assert.equal(k.x.length, 2);
});

test("porównanie miast: brak danych, jednostronne dane, równe mediany i oba kierunki różnic", async () => {
  const S = "2470011", S2 = "2462011", G = "2475011", G2 = "2468011";
  const render = async entries => {
    const stories = w.OPOWIESCI_OSIEMNASTE({ esc: String, gmName: String, values: () => new Map(entries) }, { seria: () => (title, k) => ({ title, k }) });
    return stories[0].steps[2].k.dod({ html: "" });
  };
  const blank = await render([[S, { value: NaN }], [G, Infinity], [G2, null]]);
  assert.match(blank.html, /Brak danych dla tego wskaźnika/);
  assert.ok(!blank.fill && blank.zab);
  const one = await render([[G, { value: 0 }], [S, { value: null }]]);
  assert.equal(one.fill(G), "#a9afb5");
  assert.equal(one.fill(S), "#e9ecef");
  assert.equal(one.fill("unknown"), null);
  assert.match(one.html, /nie można porównać median/);
  assert.match(one.tip(S), /Brak danych/);
  assert.match(one.tip(G), /0 urodzeń/);
  assert.match(one.html, /left:50\.0%/);
  const same = await render([[S, 4], [S2, 6], [G, 3], [G2, 7]]);
  assert.match(same.html, /tę samą medianę/);
  assert.equal(same.fill(S), "#a9afb5");
  assert.equal(same.fill(G2), "#a9afb5");
  for (const [sv, gv] of [[4, 9], [9, 4]]) {
    const both = await render([[S, sv], [G, gv]]);
    assert.equal(both.fill(S), "#3a86cf");
    assert.equal(both.fill(G), "#e8913f");
    assert.match(both.html, /33 wybrane miasta/);
    assert.ok(!/∞|NaN|Infinity/.test(both.html));
  }
});
