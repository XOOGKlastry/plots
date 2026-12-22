/* Seria dwunasta: opowieść szczegółowa z symulacjami i cztery opowieści z encyklopedii. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), src = fs.readFileSync(path.join(docs, "opowiesci-dwunaste.js"), "utf8"), json = n => JSON.parse(fs.readFileSync(path.join(docs, "data", "opowiesci", n + ".json"), "utf8"));
const w = {}, pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
vm.runInNewContext(src, { window: w, Promise, Math, Object, console });
const seria = () => (title, o) => ({ title, k: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })), html: `<p class="op-t">${o.t}</p>` }; return { ...r, ...await o.dod(r) }; } });
const L = w.OPOWIESCI_DWUNASTE({ esc: String }, { seria, W: "pl.wikipedia.org" });
const bw = {}; vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-bryly.js"), "utf8"), { window: bw, Math, Float32Array }); const bryly = bw.OPOWIESCI_BRYLY;
const el = () => { const e = { style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [], insertAdjacentHTML() {}, matches: () => true, append() {}, isConnected: true, children: [] }; Object.defineProperty(e, "lastElementChild", { get: () => el() }); return e; };
test("seria dwunasta: sześć opowieści, dwie szczegółowe, okładki i krótkie tytuły", () => {
  assert.equal(L.length, 6); assert.deepEqual(L.filter(s => s.szczeg).map(s => s.id), ["brzeznica", "dubidze"]); assert.ok(L[0].steps.length >= 18); assert.ok(L[1].steps.length >= 12);
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(src)); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
});
test("seria dwunasta: punkty leżą w Polsce, zdjęcia są w spisie albo w katalogu, symulacja ma swoje miejsce w karcie", async () => {
  const foto = json("kolejne").foto; for (const k of new Set(src.match(/"(?:s1\d|sl)_\w+"/g).map(x => x.slice(1, -1)))) assert.ok(foto[k], k);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(), n = [].concat(k.k.sym || []).length; assert.ok(d.feats.length || n, k.title); assert.equal((d.html.match(/op-sym/g) || []).length, n, k.title); for (const z of [k.k.im, ...(k.k.im2 || []), ...[].concat(k.k.sym || []).flatMap(q => q.mapy || [])]) if (z) assert.ok(fs.existsSync(path.join(docs, "img", "brzeznica", z[0] + ".webp")), z[0]); for (const z of [k.k.im, ...(k.k.im2 || [])]) if (z) assert.match(z[2], /Fot\.|Autor nieznany|AGAD|Cytat/, "każde zdjęcie ma autora i źródło: " + z[0]);
    for (const f of d.feats) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, `${s.id}: ${k.title}`); if (k.k.okolo) assert.ok(f.properties.blisko); } }
});
test("symulacje: każdy rodzaj istnieje, startuje bez błędu i po sobie sprząta", async () => {
  const S = {}, zr = new Map(), wr = new Map(), okno = {}, ram = [];
  const map = { once() {}, jumpTo() {}, setPadding() {}, getSource: id => zr.get(id), addSource: (id, s) => zr.set(id, { ...s, setData(d) { this.d = d; } }), setFeatureState(q, v) { assert.ok(zr.has(q.source)); for (const w of Object.values(v)) if (typeof w === "number") assert.ok(Number.isFinite(w)); }, removeSource: id => zr.delete(id), getLayer: id => wr.get(id), addLayer: l => wr.set(l.id, l), removeLayer: id => wr.delete(id), hasImage: () => true, setPaintProperty() {}, getZoom: () => 13 };
  vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-symulacje.js"), "utf8"), { window: Object.assign(okno, { OPOWIESCI_BRYLY: { pokaz: (h, m) => { assert.ok(bryly.MODELE[m], m); return { rysuj() {}, stop() {} }; }, wiatraki: (id, p) => { assert.ok(p.length === 8); return { wzrost() {}, warstwa: { id, type: "custom" } }; } } }), document: { createElement: el, head: el(), body: el() }, requestAnimationFrame: f => ram.push(f), cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, Math, Map, Set, innerWidth: 1200, innerHeight: 800, Object, Array, Promise, performance });
  const sym = okno.OPOWIESCI_SYM({ map, ic: () => "", esc: String, json: async u => JSON.parse(fs.readFileSync(path.join(docs, u), "utf8")), bezRuchu: () => true });
  for (const s of L) for (const k of s.steps) { const l = [].concat(k.k.sym || []); for (const q of l) { assert.ok(sym.typy.includes(q.typ), q.typ); S[q.typ] = 1; } sym.start(s, k, l.map(el)); await new Promise(r => setImmediate(r)); 
    if (l.some(q => ["szlak", "osada", "powodz", "drzewka"].includes(q.typ))) { const F = zr.get("op-s").d.features; assert.ok(F.length, k.title); for (const f of F) for (const c of [f.geometry.coordinates].flat(f.geometry.type === "Point" ? 0 : 1)) assert.ok(c.every(Number.isFinite), k.title); } }
  assert.equal(Object.keys(S).length, sym.typy.length, "każdy rodzaj symulacji jest użyty"); sym.stop(); assert.equal(zr.size, 0); assert.equal(wr.size, 0);
});
test("makiety 3D: każda jest użyta, a w każdej chwili ma skończone współrzędne i coś do pokazania", () => {
  const uzyte = new Set(L.flatMap(s => s.steps).flatMap(k => [].concat(k.k.sym || [])).map(q => q.model).filter(Boolean)); assert.deepEqual([...uzyte].sort(), [...bryly.typy].sort());
  for (const t of bryly.typy) { const m = bryly.MODELE[t](), V = new Float32Array(m.cz.reduce((s, p) => s + p.v.length, 0)); for (let i = 0; i <= 20; i++) { const n = bryly.uloz(m, i / 20, V); assert.ok(n > 60 && n % 3 === 0, t); assert.ok(V.subarray(0, n * 12).every(Number.isFinite), t); } }
});
test("krok z ukosa: mapa prostuje się przy każdym innym locie i po wyjściu", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"); assert.match(s, /pitch: 0, bearing: 0, \.\.\.d/); assert.match(s, /story = null; prosto\(\);/);
});
test("symulacje znikają przy zmianie kroku i po wyjściu z opowieści", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"), cialo = n => { const i = s.indexOf(n); assert.ok(i > 0, n); return s.slice(i, i + 700); };
  for (const n of ["function close(", "function wizOff("]) assert.match(cialo(n), /sym\?\.stop\(\)/, n);
});
test("Brzeźnica: przeniesienie miasta w 1287, datowane dane historyczne i koronacja w Białogrodzie Królewskim", () => {
  const B = L.find(s => s.id === "brzeznica").steps;
  const osada = B.find(k => k.title === "Dwie Brzeźnice").k;
  assert.match(osada.t, /W 1287 r\. przeniesiono tam ośrodek miejski/);
  const miasto = B.find(k => k.title === "Miasto, które płonęło").k.sym;
  for (const [rok, domy, ludnosc] of [[1827,152,1393],[1859,228,1282],[1880,178,1512]]) {
    const q = miasto.lata.find(q => q[0] === rok);
    assert.equal(q[1],domy); assert.ok(q[2].includes(String(rok))); assert.ok(q[2].includes(String(ludnosc)));
  }
  assert.match(miasto.u,/proporcjonalna/);
  const punkty = B.find(k => k.title === "Długosz pakuje się w drogę").k.sym.trasy[0].pkt;
  const koronacja = punkty.find(p => p[2] === "Białogród Królewski");
  assert.equal(koronacja[0],18.4107); assert.equal(koronacja[1],47.1917);
  assert.match(koronacja[3],/16 lipca 1440/);
});
