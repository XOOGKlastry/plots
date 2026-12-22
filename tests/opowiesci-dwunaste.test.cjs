/* Seria dwunasta: opowieść szczegółowa z symulacjami i cztery opowieści z encyklopedii. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), src = fs.readFileSync(path.join(docs, "opowiesci-dwunaste.js"), "utf8"), json = n => JSON.parse(fs.readFileSync(path.join(docs, "data", "opowiesci", n + ".json"), "utf8"));
const w = {}, pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
vm.runInNewContext(src, { window: w, Promise, Math, Object, console });
const seria = () => (title, o) => ({ title, k: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })), html: `<p class="op-t">${o.t}</p>` }; return { ...r, ...await o.dod(r) }; } });
const L = w.OPOWIESCI_DWUNASTE({ esc: String }, { seria, W: "pl.wikipedia.org" });
const el = () => { const e = { style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [], insertAdjacentHTML() {}, matches: () => true, append() {}, isConnected: true, children: [] }; Object.defineProperty(e, "lastElementChild", { get: () => el() }); return e; };
test("seria dwunasta: pięć opowieści, jedna szczegółowa, okładki i krótkie tytuły", () => {
  assert.equal(L.length, 5); assert.deepEqual(L.filter(s => s.szczeg).map(s => s.id), ["brzeznica"]); assert.ok(L[0].steps.length >= 18);
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(src)); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
});
test("seria dwunasta: punkty leżą w Polsce, zdjęcia są w spisie albo w katalogu, symulacja ma swoje miejsce w karcie", async () => {
  const foto = json("kolejne").foto; for (const k of new Set(src.match(/"(?:s1\d|sl)_\w+"/g).map(x => x.slice(1, -1)))) assert.ok(foto[k], k);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(), n = [].concat(k.k.sym || []).length; assert.ok(d.feats.length, k.title); assert.equal((d.html.match(/op-sym/g) || []).length, n, k.title); if (k.k.im) assert.ok(fs.existsSync(path.join(docs, "img", "brzeznica", k.k.im[0] + ".webp")));
    for (const f of d.feats) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, `${s.id}: ${k.title}`); if (k.k.okolo) assert.ok(f.properties.blisko); } }
});
test("symulacje: każdy rodzaj istnieje, startuje bez błędu i po sobie sprząta", async () => {
  const S = {}, zr = new Map(), wr = new Map(), okno = {}, ram = [];
  const map = { once() {}, jumpTo() {}, setPadding() {}, getSource: id => zr.get(id), addSource: (id, s) => zr.set(id, { ...s, setData(d) { this.d = d; } }), removeSource: id => zr.delete(id), getLayer: id => wr.get(id), addLayer: l => wr.set(l.id, l), removeLayer: id => wr.delete(id), hasImage: () => true, setPaintProperty() {}, getZoom: () => 13 };
  vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-symulacje.js"), "utf8"), { window: okno, document: { createElement: el, head: el(), body: el() }, requestAnimationFrame: f => ram.push(f), cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, Math, Map, Set, innerWidth: 1200, innerHeight: 800, Object, Array, Promise, performance });
  const sym = okno.OPOWIESCI_SYM({ map, ic: () => "", esc: String, json: async u => JSON.parse(fs.readFileSync(path.join(docs, u), "utf8")), bezRuchu: () => true });
  for (const s of L) for (const k of s.steps) { const l = [].concat(k.k.sym || []); for (const q of l) { assert.ok(sym.typy.includes(q.typ), q.typ); S[q.typ] = 1; } sym.start(s, k, l.map(el)); await new Promise(r => setImmediate(r)); 
    if (l.some(q => ["szlak", "miasto", "osada", "powodz", "drzewka"].includes(q.typ))) { const F = zr.get("op-s").d.features; assert.ok(F.length, k.title); for (const f of F) for (const c of [f.geometry.coordinates].flat(f.geometry.type === "Point" ? 0 : 1)) assert.ok(c.every(Number.isFinite), k.title); } }
  assert.equal(Object.keys(S).length, sym.typy.length, "każdy rodzaj symulacji jest użyty"); sym.stop(); assert.equal(zr.size, 0); assert.equal(wr.size, 0);
});
test("symulacje znikają przy zmianie kroku i po wyjściu z opowieści", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"), cialo = n => { const i = s.indexOf(n); assert.ok(i > 0, n); return s.slice(i, i + 700); };
  for (const n of ["function close(", "function wizOff("]) assert.match(cialo(n), /sym\?\.stop\(\)/, n);
});
