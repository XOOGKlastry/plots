"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(R(u.split("?")[0]));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(R("opowiesci-trzydziestesiodme.js"), { window: w });
const L = w.OPOWIESCI_TRZYDZIESTESIODME({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, { seria: () => (title, k) => ({ title, k }), pt });
const krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("dwie opowieści: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "karp,zalane");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN/.test(txt(q)), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każdy krok leży na mapie, a jego punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, galerie do pięciu, a ich kroki istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 28, String(n));
  for (const s of L) for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("odsyłacze do innych opowieści prowadzą do istniejących", () => {
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", q.k.cala[0] + ".webp")), `${q.title} → ${q.k.cala[0]}`); }
});
test("opowieści są w kolejce, w pamięci podręcznej, w spisie tytułów i po angielsku", () => {
  const op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i)), T = J("data/opowiesci-tytuly.json");
  for (const s of L) { assert.ok(kolej.includes(`"${s.id}"`), s.id); assert.ok(T[s.id], s.id); for (const f of [`o/${s.id}.html`, `en/o/${s.id}.html`, `img/og/${s.id}.jpg`, `data/en/o/${s.id}.json`]) assert.ok(fs.existsSync(path.join(docs, f)), f); }
  assert.match(R("sw.js"), /opowiesci-trzydziestesiodme\.js\?v=\d+/); assert.match(R("side-modules.js"), /opowiesci-trzydziestesiodme\.js\?v=\d+/);
});
test("zalew: każde jezioro z animacji ma stopnie wody w Polsce, a punkty wsi leżą w pobliżu", () => {
  for (const [, q] of krok) if (q.k.sym?.typ === "zalew") { const s = q.k.sym, t = R(`data/opowiesci/zalew/${s.woda}.json`), xy = [...t.matchAll(/\[(\d+\.\d+),(\d+\.\d+)\]/g)].map(m => [+m[1], +m[2]]); assert.ok(xy.length > 100, s.woda);
    for (const [a, b] of xy) assert.ok(a > 14 && a < 24.2 && b > 49 && b < 55, s.woda); const lon = xy.map(c => c[0]), lat = xy.map(c => c[1]);
    for (const [a, b, n] of s.pkt) assert.ok(a >= Math.min(...lon) && a <= Math.max(...lon) && b >= Math.min(...lat) && b <= Math.max(...lat), n); assert.equal(s.k.length, 3); }
});
test("schematy wzrostu karpia i mnicha istnieją w silniku animacji", () => {
  const S = R("opowiesci-symulacje.js"); for (const [, q] of krok) if (q.k.sym?.typ === "schemat") { assert.ok(S.includes(`"${q.k.sym.rodzaj}"`), q.title); assert.equal(q.k.sym.sceny.length, 3); assert.ok(q.k.sym.alt, q.title); }
});
