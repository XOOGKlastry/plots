/* Seria dwunasta: opowieść szczegółowa z symulacjami i cztery opowieści z encyklopedii. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), src = fs.readFileSync(path.join(docs, "opowiesci-dwunaste.js"), "utf8"), json = n => JSON.parse(fs.readFileSync(path.join(docs, "data", "opowiesci", n + ".json"), "utf8"));
const w = {}, pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
vm.runInNewContext(src, { window: w, Promise, Math, Object, console });
const seria = () => (title, o) => ({ title, k: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })), html: `<p class="op-t">${o.t}</p>` }; return { ...r, ...await o.dod(r) }; } });
const L = w.OPOWIESCI_DWUNASTE({ esc: String }, { seria, W: "pl.wikipedia.org" });
const el = () => { const e = { remove() {}, getContext: () => ({ clearRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {} }), style: { setProperty() {} }, dataset: {}, classList: { toggle() {}, remove() {}, add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, querySelector: () => el(), querySelectorAll: () => [], insertAdjacentHTML() {}, matches: () => true, append() {}, isConnected: true, children: [] }; Object.defineProperty(e, "lastElementChild", { get: () => el() }); return e; };
test("seria dwunasta: pięć opowieści, jedna szczegółowa, okładki i krótkie tytuły", () => {
  assert.equal(L.length, 5); assert.deepEqual(L.filter(s => s.szczeg).map(s => s.id), ["dubidze"]); const D = L.find(s => s.id === "dubidze"); assert.ok(D.steps.length >= 40); assert.equal(new Set(D.steps.map(k => k.rozdz)).size, 9); assert.ok(D.steps.every(k => k.rozdz)); assert.ok(!/samiswoi|Kargul/.test(src));
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(src)); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
});
test("seria dwunasta: punkty leżą w Polsce, zdjęcia są w spisie albo w katalogu, symulacja ma swoje miejsce w karcie", async () => {
  const foto = json("kolejne").foto; for (const k of new Set(src.match(/"(?:s1\d|sl)_\w+"/g).map(x => x.slice(1, -1)))) assert.ok(foto[k], k);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(), n = [].concat(k.k.sym || []).length; assert.ok(d.feats.length || n, k.title); assert.equal((d.html.match(/op-sym/g) || []).length, n, k.title); for (const z of [k.k.im, ...(k.k.im2 || []), ...[].concat(k.k.sym || []).flatMap(q => q.mapy || [])]) if (z) assert.ok(fs.existsSync(path.join(docs, "img", "brzeznica", z[0] + ".webp")), z[0]); for (const z of [k.k.im, ...(k.k.im2 || [])]) if (z) assert.match(z[2], /Fot\.|Autor nieznany|AGAD|Cytat/, "każde zdjęcie ma autora i źródło: " + z[0]);
    for (const f of d.feats) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, `${s.id}: ${k.title}`); if (k.k.okolo) assert.ok(f.properties.blisko); } }
});
test("symulacje: każdy rodzaj istnieje, startuje bez błędu i po sobie sprząta", async () => {
  const S = {}, zr = new Map(), wr = new Map(), okno = {}, ram = [], PODPISY = ["label_state", "label_country_1", "label_city"].map(id => ({ id, "source-layer": "place", filter: ["==", ["get", "class"], id], widok: "visible" }));
  const map = { once() {}, on() {}, off() {}, getContainer: () => ({ clientWidth: 1200, clientHeight: 800, querySelector: () => el() }), isMoving: () => false, getBearing: () => 0, easeTo() {}, getTerrain() { return this.teren3d; }, setTerrain(t) { if (t) assert.ok(zr.has(t.source)); this.teren3d = t; }, jumpTo() {}, setPadding() {}, getSource: id => zr.get(id), addSource: (id, s) => zr.set(id, { ...s, setData(d) { this.d = d; } }), setFeatureState(q, v) { assert.ok(zr.has(q.source)); for (const w of Object.values(v)) if (typeof w === "number") assert.ok(Number.isFinite(w)); }, removeSource: id => zr.delete(id), getLayer: id => wr.get(id), addLayer: l => wr.set(l.id, l), removeLayer: id => wr.delete(id), hasImage: () => true, setPaintProperty() {}, getZoom: () => 13,
    getStyle: () => ({ layers: PODPISY }), getFilter: id => PODPISY.find(q => q.id === id)?.filter, setFilter: (id, v) => { const q = PODPISY.find(q => q.id === id) || wr.get(id); assert.ok(q, id); q.filter = v; }, getLayoutProperty: id => PODPISY.find(q => q.id === id)?.widok, setLayoutProperty: (id, n, v) => { const q = PODPISY.find(q => q.id === id); if (q) q.widok = v; else assert.ok(wr.has(id), id); } };
  const BAZA = PODPISY.map(q => JSON.stringify(q)); map.getLayer = id => wr.get(id) || PODPISY.find(q => q.id === id);
  vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-symulacje.js"), "utf8"), { maplibregl: { Marker: class { setLngLat() { return this; } setRotation() { return this; } addTo() { return this; } getElement() { return el(); } remove() {} } }, window: Object.assign(okno, { OPOWIESCI_BRYLY: { wiatraki: (id, p) => { assert.ok(p.length >= 1); return { wzrost() {}, stoj() {}, warstwa: { id, type: "custom" } }; } } }), document: { createElement: el, head: el(), body: el() }, requestAnimationFrame: f => ram.push(f), cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, Math, Map, Set, matchMedia: () => ({ matches: false }), innerWidth: 1200, innerHeight: 800, Object, Array, Promise, performance, Image: class {}, encodeURIComponent });
  const sym = okno.OPOWIESCI_SYM({ map, ic: () => "", esc: String, json: async u => JSON.parse(fs.readFileSync(path.join(docs, u), "utf8")), bezRuchu: () => true });
  vm.runInNewContext(fs.readFileSync(path.join(docs, "warstwy-grupa.js"), "utf8"), { window: w });
  for (const [file, name] of [["trzydziesteosme", "TRZYDZIESTEOSME"], ["wiejskie", "WIEJSKIE"], ["czterdzieste", "CZTERDZIESTE"], ["trzydziestesiodme", "TRZYDZIESTESIODME"], ["trzynaste", "TRZYNASTE"], ["czternaste", "CZTERNASTE"], ["tychy", "TYCHY"], ["dziewietnaste", "DZIEWIETNASTE"], ["dwudzieste", "DWUDZIESTE"], ["dwudziestepierwsze", "DWUDZIESTEPIERWSZE"], ["dwudziestedrugie", "DWUDZIESTEDRUGIE"], ["dwudziestetrzecie", "DWUDZIESTETRZECIE"], ["dwudziesteczwarte", "DWUDZIESTECZWARTE"], ["dwudziestepiate", "DWUDZIESTEPIATE"], ["dwudziesteszoste", "DWUDZIESTESZOSTE"], ["dwudziestedziewiate", "DWUDZIESTEDZIEWIATE"], ["trzydzieste", "TRZYDZIESTE"]]) {
    vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-" + file + ".js"), "utf8"), { window: w, Promise, encodeURIComponent });
  } okno.OPOWIESCI_DZIEJE = w.OPOWIESCI_DZIEJE;
  const inne = (title, o) => ({title,k:o});
  const wszystkie = [...L, ...w.OPOWIESCI_TRZYNASTE({esc:String},{seria:()=>inne,W:"wiki"}),
    ...w.OPOWIESCI_CZTERNASTE({esc:String},{seria:()=>inne,W:"wiki"}), ...w.OPOWIESCI_TYCHY({esc:String},{seria:()=>inne,W:"wiki"}), ...w.OPOWIESCI_DZIEWIETNASTE({ esc: String }, { seria: () => inne }), ...w.OPOWIESCI_DWUDZIESTE({ esc: String }, { seria: () => inne }), ...w.OPOWIESCI_DWUDZIESTEPIERWSZE({ esc: String }, { seria: () => inne }), ...["DRUGIE", "TRZECIE", "CZWARTE", "PIATE", "SZOSTE"].flatMap(n => w["OPOWIESCI_DWUDZIESTE" + n]({ esc: String }, { seria: () => inne })),
    ...w.OPOWIESCI_DWUDZIESTEDZIEWIATE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8")) }, { seria: () => inne }),
    ...w.OPOWIESCI_TRZYDZIESTE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8")) }, { seria: () => inne, pt }),
    ...w.OPOWIESCI_TRZYDZIESTESIODME({ json: async u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8")) }, { seria: () => inne })];
  for (const s of wszystkie) for (const k of s.steps) { const l = [].concat(k.k.sym || []); for (const q of l) { assert.ok(sym.typy.includes(q.typ), q.typ); S[q.typ] = 1; } sym.start(s, k, l.map(el)); await new Promise(r => setImmediate(r));
    if (l.some(q => ["szlak", "osada", "powodz", "drzewka"].includes(q.typ))) { const F = zr.get("op-s").d.features; assert.ok(F.length, k.title); for (const f of F) for (const c of [f.geometry.coordinates].flat(f.geometry.type === "Point" ? 0 : 1)) assert.ok(c.every(Number.isFinite), k.title); } }
  assert.deepEqual(sym.typy.filter(q => !S[q]), [], "każdy rodzaj symulacji jest użyty"); sym.stop(); assert.equal(zr.size, 0); assert.equal(wr.size, 0);
  assert.deepEqual(PODPISY.map(q => JSON.stringify(q)), BAZA, "dzisiejsze podpisy mapy wracają po opowieści");
});
test("makiety: każdy etap ma obraz i opis, a pod spodem jest wzór i autor", () => {
  const K = L.flatMap(s => s.steps).flatMap(k => [].concat(k.k.sym || [])).filter(q => q.typ === "kadry"); assert.ok(K.length >= 4);
  for (const q of K) { assert.ok(q.kadry.length >= 3); assert.match(q.u, /ChatGPT według zdję/); for (const [u, o] of q.kadry) { assert.ok(fs.existsSync(path.join(docs, "img", "brzeznica", u + ".webp")), u); assert.ok(o.length < 90, o); } }
});
test("animacje: bez suwaków, w pętli, kliknięcie zatrzymuje i puszcza dalej", () => {
  const okno = {}, ram = [], kl = {}; let czas = 0; const kla = new Set(), out = { innerHTML: "" };
  const guz = { querySelector: () => out, setAttribute(n, v) { this[n] = v; }, addEventListener: (n, f) => { kl[n] = f; } }, host = { isConnected: true, innerHTML: "", insertAdjacentHTML(_, h) { this.h = h; }, querySelector: q => q === ".op-sy" ? guz : q === "[data-plug]" ? { setAttribute() {} } : null, querySelectorAll: () => [], classList: { add: c => kla.add(c), remove: c => kla.delete(c), toggle: (c, v) => v ? kla.add(c) : kla.delete(c) } };
  const map = { getSource: () => 1, getLayer: () => 0, removeSource() {}, removeLayer() {} };
  vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-symulacje.js"), "utf8"), { window: okno, document: { createElement: el, head: el() }, requestAnimationFrame: f => ram.push(f), cancelAnimationFrame: () => { ram.length = 0; }, setTimeout: f => { f(); return 1; }, clearTimeout() {}, Math, Map, Set });
  const sym = okno.OPOWIESCI_SYM({ map, ic: () => "", esc: String, bezRuchu: () => false }), licz = ms => { for (const k = czas + ms; czas < k;) { czas += 40; ram.splice(0).forEach(f => f(czas)); } };
  sym.start({ id: "a" }, { title: "b", k: { sym: { typ: "kadry", czas: 3000, postoj: 2600, alt: "", kadry: [["a", "jeden"], ["b", "dwa"], ["c", "trzy"]] } } }, [host]);
  assert.doesNotMatch(host.h, /type="range"/); licz(400); assert.match(out.innerHTML, /jeden/); licz(2900); assert.match(out.innerHTML, /trzy/); licz(3300); assert.match(out.innerHTML, /jeden/, "po końcu zaczyna od nowa");
  kl.click(); assert.ok(kla.has("op-stoi")); licz(9000); assert.match(out.innerHTML, /jeden/, "stoi"); sym.klik(); assert.ok(!kla.has("op-stoi")); licz(1600); assert.match(out.innerHTML, /dwa/, "gra dalej od tego miejsca");
});
test("krok z ukosa: mapa prostuje się przy każdym innym locie i po wyjściu", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"); assert.match(s, /pitch: 0, bearing: 0, \.\.\.d/); assert.match(s, /story = null; prosto\(\);/);
});
test("krok z ukosa: makieta bez terenu dostaje jeden lot z nachyleniem, teren dodatkowo dosuwa cel", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"), i = s.indexOf("const flyTo = (b, z) => {"), kod = s.slice(i, s.indexOf("const prosto = ", i)); assert.ok(i > 0);
  for (const [k, loty, dos] of [[{ skos: 60 }, ["ease60"], 0], [{ skos: 60, teren: 1.5 }, ["ease60"], 1], [{}, ["fit0"], 0]]) {
    const L = []; let ile = 0;
    vm.runInNewContext(`let widok, bliskiModel = false; const idx = 0; ${kod}; flyTo([[21, 52], [21.01, 52.01]], 17);`, { story: { steps: [{ k }] }, calm: () => true, padding: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), osadz: () => ile++, window: { OPOWIESCI_KAMERA: require("../docs/opowiesci-kamera.js") }, map: { getContainer: () => ({ clientWidth: 900, clientHeight: 700 }), easeTo: o => L.push("ease" + o.pitch), fitBounds: (b, o) => L.push("fit" + o.pitch) } });
    assert.deepEqual(L, loty); assert.equal(ile, dos);
  }
});
test("symulacje znikają przy zmianie kroku i po wyjściu z opowieści", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"), cialo = n => { const i = s.indexOf(n); assert.ok(i > 0, n); return s.slice(i, i + 900); };
  for (const n of ["function close(", "function wizOff("]) assert.match(cialo(n), /sym\?\.stop\(\)/, n);
});
test("Brzeźnica: przeniesienie miasta w 1287, datowane dane historyczne i koronacja w Białogrodzie Królewskim", () => {
  const B = L.find(s => s.id === "dubidze").steps;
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
