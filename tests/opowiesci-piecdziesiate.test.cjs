"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(R(u.split("?")[0]));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: w }); vm.runInNewContext(R("opowiesci-piecdziesiate.js"), { window: w, encodeURIComponent, console });
const ctx = { esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, H = { seria: () => (title, k) => ({ title, k }), pt };
const L = w.OPOWIESCI_PIECDZIESIATE(ctx, H), krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("porodówki, radio, imiona, uczelnie i sławojki: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "imiona,porodowki,radio,slawojka,uczelnie");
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
  for (const f of ["sw.js", "side-modules.js"]) assert.match(R(f), /opowiesci-piecdziesiate\.js\?v=\d+/);
});
test("mapy z danymi mają legendę i obiekty", async () => { for (const [, q] of krok) if (typeof q.k.dod === "function") { const r = await q.k.dod({ feats: [], leg: [] }); assert.ok(r.leg.length, q.title); if (!r.leg[0][2]) assert.ok(r.feats?.length, q.title); } });
test("klatki rysują punkty bez błędów", async () => {
  const R = { L: (g, o) => { assert.ok(g.length > 1); return { l: 1, ...o }; }, P: (g, o) => { assert.ok(g.every(Number.isFinite)); return { p: 1, ...o }; } };
  for (const [, q] of krok) if (q.k.sym) { const g = await q.k.sym.obraz(R); for (let i = 0; i < q.k.sym.k.length; i++) for (const t of [0, .5, 1]) for (const f of g.obiekty(i, t)) if (f.geometry) assert.ok(f.geometry.coordinates.flat(9).every(Number.isFinite), q.title); }
});
test("liczby w tekstach zgadzają się z rejestrami", () => {
  const F = f => J(`data/miejsca/${f}.geojson`).features.map(q => q.properties), P = F("porodowki"), sum = i => P.reduce((a, p) => a + p.r[i], 0), U = F("uczelnie"), I = F("imiona"), N = F("nadajniki"), L = Object.values(J("data/miejsca/lazienki.json"));
  assert.equal(Math.round(sum(0) / 1000), 403); assert.equal(Math.round(sum(15) / 1000), 231); assert.equal(P.filter(p => p.r[0] > 0).length, 406); assert.equal(P.filter(p => p.r[15] > 0).length, 306); assert.equal(Math.max(...P.map(p => p.r[15])), 5470); assert.equal(P.filter(p => p.k === "z" && !p.in).length, 109);
  const u = k => U.filter(p => p.k === k).length; assert.deepEqual([u("p"), u("n"), u("k"), u("x")], [136, 190, 18, 171]); assert.equal(U.filter(p => p.r === 2001).length, 44); assert.equal(U.filter(p => p.k !== "x" && p.m === "Warszawa").length, 67);
  assert.equal(I.length, 326); assert.equal(I.find(p => p.n === "Zakopane").td, "Maria"); const c = N.flatMap(p => p.p); assert.ok(c.length > 1300 && N.length < 600); assert.equal(c.filter(q => q[0] === "Radio Maryja").length, 145); assert.equal(c.filter(q => /Kaszëbë/.test(q[0])).length, 10);
  assert.equal(L.filter(v => v[1] < 75).length, 192); assert.equal(L.filter(v => v[0] && v[0] < 75).length, 870); assert.equal(Math.max(...L.map(v => v[1])), 99.8);
});
test("nowe warstwy mają punkty w Polsce i rodzaje z legendy", () => {
  const m = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: m });
  for (const id of ["porodowki", "nadajniki", "uczelnie"]) { const F = J(`data/miejsca/${id}.geojson`).features; assert.ok(F.length > 20, id); for (const f of F) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, JSON.stringify(f.properties)); assert.ok(m.MIEJSCA.K[id][f.properties.k], id + " " + f.properties.k); } }
});
test('podpis w cudzysłowie tłumaczy się także z kropką na końcu',()=>{
  const J=require('../docs/jezyk.js');J.dodaj({'„Berta”, nadajnik na dachu':'“Berta”, a transmitter on a roof'});
  assert.equal(J.t('„Berta”, nadajnik na dachu.'),'“Berta”, a transmitter on a roof.');
});
