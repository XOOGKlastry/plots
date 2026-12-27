"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), J = u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8"));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-trzydziestedrugie.js"), "utf8"), { window: w });
const L = w.OPOWIESCI_TRZYDZIESTEDRUGIE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, { seria: () => (title, k) => ({ title, k }), pt });
const krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("dziesięć opowieści: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "aleje,dalekie,drzy,losie,okragle,piwo,ronda,spadlo,tunele,wyciagi");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN/.test(txt(q)), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każda opowieść leży na mapie, a jej punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, galerie do pięciu, a ich kroki istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 75, String(n));
  for (const s of L) for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("odsyłacze do innych opowieści prowadzą do istniejących", () => {
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", q.k.cala[0] + ".webp")), `${q.title} → ${q.k.cala[0]}`); }
});
test("kroki z lotniczym zdjęciem przy granicy zasłaniają obcy teren", () => {
  for (const t of ["Stu dwudziestu sześciu", "Granica w środku góry", "227 dni na Kasprowy", "Najdłużej bez przerwy", "Wyspa przestała czekać"]) assert.equal(krok.find(([, q]) => q.title === t)?.[1].k.maska, 1, t);
});
test("warstwy z tych opowieści mają swoje dane, a opowieści trafiają do kolejki i do pamięci podręcznej", () => {
  for (const f of ["meteoryty.geojson", "wstrzasy.geojson", "tunele.geojson", "wyciagi.geojson", "ronda.json", "dalekie_szlaki.geojson", "drzewa_drogi.json", "browary.geojson", "przejscia_zwierzat.geojson", "rowne_wspolrzedne.geojson"]) assert.ok(fs.existsSync(path.join(docs, "data/granice", f)), f);
  const R = f => fs.readFileSync(path.join(docs, f), "utf8"), op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i));
  for (const s of L) assert.ok(kolej.includes(`"${s.id}"`), s.id);
  assert.match(R("sw.js"), /opowiesci-trzydziestedrugie\.js\?v=\d+/); assert.match(R("side-modules.js"), /opowiesci-trzydziestedrugie\.js\?v=\d+/);
});
