"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(R(u.split("?")[0]));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: w }); vm.runInNewContext(R("opowiesci-czterdziesteosme.js"), { window: w, encodeURIComponent });
const ctx = { esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, H = { seria: () => (title, k) => ({ title, k }), pt };
const L = w.OPOWIESCI_CZTERDZIESTEOSME(ctx, H), krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("namiot, konie, porcelana i grody: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "grody,konie,namiot,porcelana");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN|ZDJ/.test(txt(q) + (q.k.n || "")), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każdy krok leży na mapie, a jego punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, a kroki galerii istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(!/unknown|machine/i.test(F[q.k.f][1]), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 6, String(n));
  for (const s of L) { const f = s.steps.map(q => q.k.f).filter(Boolean); assert.equal(new Set(f).size, f.length, s.id); for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); } }
});
test("odsyłacze prowadzą do istniejących opowieści i podają ich tytuły", () => {
  const T = J("data/opowiesci-tytuly.json");
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.equal(q.k.cala[1], [].concat(T[q.k.cala[0]])[0], q.title); }
});
test("opowieści są w kolejce, w pamięci podręcznej, w spisie tytułów i po angielsku", () => {
  const op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i)), T = J("data/opowiesci-tytuly.json"), sm = R("sitemap.xml");
  for (const s of L) { assert.ok(kolej.includes(`"${s.id}"`), s.id); assert.ok(T[s.id], s.id); assert.ok(sm.includes(`/o/${s.id}.html`), s.id); const E = J(`data/en/o/${s.id}.json`); for (const q of s.steps) assert.ok(Object.keys(E).some(k => k === txt(q).replace(/\s+/g, " ")), s.id + " " + q.title); for (const f of [`o/${s.id}.html`, `en/o/${s.id}.html`, `img/og/${s.id}.jpg`]) assert.ok(fs.existsSync(path.join(docs, f)), f); }
  for (const f of ["sw.js", "side-modules.js"]) assert.match(R(f), /opowiesci-czterdziesteosme\.js\?v=\d+/);
});
test("mapy z danymi mają legendę i obiekty", async () => { for (const [, q] of krok) if (typeof q.k.dod === "function") { const r = await q.k.dod({ feats: [], leg: [] }); assert.ok(r.leg.length, q.title); assert.ok(r.feats?.length || r.fill, q.title); } });
test("klatki rysują punkty bez błędów", async () => {
  const R = { L: (g, o) => { assert.ok(g.length > 1); return { l: 1, ...o }; }, P: (g, o) => { assert.ok(g.every(Number.isFinite)); return { p: 1, ...o }; } };
  for (const [, q] of krok) if (q.k.sym) { const g = await q.k.sym.obraz(R); for (let i = 0; i < q.k.sym.k.length; i++) for (const t of [0, .5, 1]) for (const f of g.obiekty(i, t)) if (f.geometry) assert.ok(f.geometry.coordinates.flat(9).every(Number.isFinite), q.title); }
});
test("liczby w tekstach zgadzają się z warstwami", () => {
  const L = J("data/turystyka/lesne.json"), K = J("data/turystyka/kempingi.geojson").features.map(f => f.properties), ha = L.o.reduce((a, x) => a + x.properties.h, 0), ile = k => L.r.filter(x => x[2] === k).length;
  assert.equal(L.o.length, 1236); assert.ok(ha > 618000 && ha < 620000); assert.equal(Math.round(Math.max(...L.o.map(x => x.properties.h))), 2354); assert.equal(ile("b"), 325); assert.ok(ile("p") > 4350 && ile("p") < 4400);
  assert.ok(L.s.length > 1150 && L.s.length < 1200); assert.ok(L.s.reduce((a, x) => a + (x.properties.d || 0), 0) > 4000);
  assert.equal(K.filter(p => p.gw).length, 126); assert.equal(K.filter(p => p.gw === 4).length, 31);
  assert.ok(J("data/zabytki/grodziska.geojson").features.filter(f => f.properties.k === "g").length > 2000);
});
test("stadniny i porcelana: warstwy mają punkty w Polsce, rodzaje z legendy i trzynaście spółek", () => {
  const m = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: m });
  for (const id of ["konie", "porcelana"]) { const F = J(`data/miejsca/${id}.geojson`).features; assert.ok(F.length >= 15, id); for (const f of F) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, f.properties.n); assert.ok(m.MIEJSCA.K[id][f.properties.k], f.properties.n); assert.ok(f.properties.n && !/—/.test(f.properties.o || ""), f.properties.n); } }
});
