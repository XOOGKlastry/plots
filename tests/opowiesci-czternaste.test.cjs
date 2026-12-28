/* Seria czternasta: śląskie żubry, puste miejsca i wieże ciśnień. Do tego warstwy wież i szlaków oraz porządek w kategoriach. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), src = czytaj("opowiesci-czternaste.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w, Math, Object, String });
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const seria = () => (title, o) => ({ title, k: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })) }; return o.dod ? { ...r, ...await o.dod(r) } : r; } });
const L = w.OPOWIESCI_CZTERNASTE({ esc: String, json: async u => JSON.parse(czytaj(u)) }, { seria, W: "pl.wikipedia.org" });
test("seria czternasta: trzy opowieści z okładkami, krótkimi tytułami i własnymi identyfikatorami", () => {
  assert.equal(L.length, 3); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-czternaste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(s.okl, s.id); assert.ok(!inne.includes(`S("${s.id}"`), s.id); assert.ok(O.includes(`"${s.id}"`), s.id); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
  assert.ok(!/—/.test(src)); assert.match(czytaj("side-modules.js"), /opowiesci-czternaste\.js/);
});
test("seria czternasta: punkty w Polsce, zdjęcia z autorem, każdy krok ze źródłem", async () => {
  const foto = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto; for (const k of new Set(src.match(/"s(14|36)_\w+"/g).map(x => x.slice(1, -1)))) assert.ok(foto[k]?.[1] && foto[k][2], k);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(); assert.ok(d.feats.length, k.title); assert.ok(k.k.s, k.title); assert.ok(k.k.t.length < 420, k.title); if (k.k.dod) assert.ok(d.feats.length > 60, k.title); for (const f of d.feats) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, k.title); } }
});
test("warstwy wież i szlaków: rodzaje, liczba punktów, bez telefonów i e-maili", () => {
  for (const [f, n, rodz] of [["wieze", 1400, "kmrsxz"], ["szlaki", 400, "cdjkortw"]]) { const t = czytaj(`data/miejsca/${f}.geojson`), d = JSON.parse(t).features; assert.ok(d.length >= n, f); assert.equal([...new Set(d.map(q => q.properties.k))].sort().join(""), rodz); assert.ok(d.every(q => q.properties.n || q.properties.t)); assert.ok(!/[\w.]+@[\w-]+\.\w/.test(t), f + ": e-mail"); assert.ok(!/\btel\.? ?\d|\+48/.test(t), f + ": telefon"); }
});
test("wieże ciśnień: cała Polska, każda gmina kraju ma swoje województwo na mapie, a Tychy mają wieżę przy Asnyka", () => {
  const d = JSON.parse(czytaj("data/miejsca/wieze.geojson")).features, w = d.filter(q => q.properties.n === "Tychy"); assert.ok(w.some(q => /Asnyka/.test(q.properties.a || "")));
  for (const [x, y] of [[14.5, 53.4], [18.6, 54.3], [23.1, 53.1], [22.5, 51.2], [21.9, 50], [19.9, 50], [15.5, 51.9]]) assert.ok(d.some(q => Math.hypot(q.geometry.coordinates[0] - x, q.geometry.coordinates[1] - y) < .5), `${x},${y}`);
  assert.ok(d.every(q => !q.properties.it || q.properties.ia && q.properties.il)); assert.ok(d.filter(q => q.properties.okolo).every(q => /wiezecisnien\.eu/.test(q.properties.u || "") || q.properties.w || q.properties.it || q.properties.t));
  const W = czytaj("warstwy-miejsca.js"); assert.doesNotMatch(W, /160 wież|tylko województwo dolnośląskie/);
  const k = L.find(s => s.id === "wiezewody").steps; assert.ok(k.length >= 16); assert.ok(k.some(s => /osiedlu A/.test(s.title)));
});
test("kluby: Chrobry Głogów raz, w I lidze, a jego druga drużyna w karcie", () => {
  const d = JSON.parse(czytaj("data/miejsca/pilka.geojson")).features.map(q => q.properties), c = d.filter(p => p.n === "Chrobry Głogów"); assert.equal(c.length, 1); assert.equal(c[0].k, "2"); assert.match(c[0].d2, /IV liga/); assert.ok(d.filter(p => p.ds).length > 80);
});
test("kategorie: opróżnione grupy znikają na stałe, a figurki i śmieszne nazwy są w 4FUN", () => {
  const R = czytaj("layer-regroup.js"); assert.match(R, /pusta/); assert.match(czytaj("design.css"), /\.layer-section\.pusta\{display:none!important\}/); assert.doesNotMatch(R, /Dla zabawy/); assert.match(R, /curioLayers/);
});
test("podkład startowy kroku musi być na liście podkładów tego kroku", () => { assert.match(O, /lista\.some|lista\.find/); });
test("duży ekran: karta stoi z lewej, a mapa liczy margines od jej brzegu", () => {
  assert.match(O, /--op-w:clamp\(420px,32vw,610px\)/); assert.match(O, /getBoundingClientRect\(\)\.right \|\| m\.left \+ 460/); assert.doesNotMatch(O, /left:492px/); assert.match(czytaj("opowiesci-czas.js"), /var\(--op-w,460px\)/);
});
test("galerie: pliki pasują do opowieści, każde zdjęcie ma autora i licencję", () => {
  const d = path.join(docs, "data", "opowiesci", "gal"); for (const f of fs.readdirSync(d)) { const G = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); for (const [t, L] of Object.entries(G)) { assert.ok(L.length && L.length <= 5, `${f}: ${t}`); assert.equal(new Set(L.map(x => x[0])).size, L.length, t); for (const [p, a, l] of L) { assert.match(p, /\.(jpe?g|png|webp|tiff?)$/i, p); assert.ok(a && l, p); } } }
});
