"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(R(u.split("?")[0]));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(R("opowiesci-trzydziesteszoste.js"), { window: w });
const L = w.OPOWIESCI_TRZYDZIESTESZOSTE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, { seria: () => (title, k) => ({ title, k }), pt });
const krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("dwie opowieści: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "ameryka,rowy");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN/.test(txt(q)), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każdy krok leży na mapie, a jego punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, galerie do pięciu, a ich kroki istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 22, String(n));
  for (const s of L) for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("odsyłacze do innych opowieści prowadzą do istniejących", () => {
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", q.k.cala[0] + ".webp")), `${q.title} → ${q.k.cala[0]}`); }
});
test("opowieści są w kolejce, w pamięci podręcznej, w spisie tytułów i po angielsku", () => {
  const op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i)), T = J("data/opowiesci-tytuly.json");
  for (const s of L) { assert.ok(kolej.includes(`"${s.id}"`), s.id); assert.ok(T[s.id], s.id); for (const f of [`o/${s.id}.html`, `en/o/${s.id}.html`, `img/og/${s.id}.jpg`, `data/en/o/${s.id}.json`]) assert.ok(fs.existsSync(path.join(docs, f)), f); }
  assert.match(R("sw.js"), /opowiesci-trzydziesteszoste\.js\?v=\d+/); assert.match(R("side-modules.js"), /opowiesci-trzydziesteszoste\.js\?v=\d+/);
});
test("rowy i kanały do animacji leżą w Polsce, a każda animacja znajduje swoje linie", () => {
  const d = J("data/granice/melioracje.json"), src = R("opowiesci-trzydziesteszoste.js"); assert.ok(d.siatka.length > 2500);
  for (const [, k] of src.matchAll(/sym: rowy\("([a-z]+)"/g)) { assert.ok(d[k]?.length > 300, k); for (const l of d[k]) for (const [a, b] of l) assert.ok(a > 14 && a < 24.2 && b > 49 && b < 55, k); }
  for (const [, k] of src.matchAll(/kanal\("([^"]+)"/g)) assert.ok(d.kanaly[k]?.length, k);
});
test("schematy drenu i zastawki istnieją w silniku animacji", () => {
  const S = R("opowiesci-symulacje.js"); for (const [, q] of krok) if (q.k.sym?.typ === "schemat") { assert.ok(S.includes(`"${q.k.sym.rodzaj}"`), q.title); assert.equal(q.k.sym.sceny.length, 3); assert.ok(q.k.sym.alt, q.title); }
});
