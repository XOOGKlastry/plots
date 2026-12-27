"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), J = u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8"));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-trzydziesteczwarte.js"), "utf8"), { window: w });
const L = w.OPOWIESCI_TRZYDZIESTECZWARTE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, { seria: () => (title, k) => ({ title, k }), pt });
const krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("siedem opowieści: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "gazowe,goraca,numerdomu,ogrodki,pedzle,skocznie,smok");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN/.test(txt(q)), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każda opowieść leży na mapie, a jej punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, galerie do pięciu, a ich kroki istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 50, String(n));
  for (const s of L) for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("odsyłacze do innych opowieści prowadzą do istniejących", () => {
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", q.k.cala[0] + ".webp")), `${q.title} → ${q.k.cala[0]}`); }
});
test("kroki z lotniczym zdjęciem przy granicy zasłaniają obcy teren", () => {
  for (const t of ["Gorąca jak herbata", "Znajdź swój kolor", "Perć w dziesięć godzin"]) assert.equal(krok.find(([, q]) => q.title === t)?.[1].k.maska, 1, t);
});
test("warstwy z tych opowieści mają swoje dane, a opowieści trafiają do kolejki i do pamięci podręcznej", () => {
  for (const f of ["skocznie.geojson", "goraca_woda.geojson", "dinozaury.geojson", "ogrody_dzialkowe.json", "numery_zawoja.json", "polna1.json", "szlaki_opow.json", "szlaki_tatry.json", "latarnie_gazowe.json"]) assert.ok(fs.existsSync(path.join(docs, "data/granice", f)), f);
  const R = f => fs.readFileSync(path.join(docs, f), "utf8"), op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i));
  for (const s of L) assert.ok(kolej.includes(`"${s.id}"`), s.id);
  assert.match(R("sw.js"), /opowiesci-trzydziesteczwarte\.js\?v=\d+/); assert.match(R("side-modules.js"), /opowiesci-trzydziesteczwarte\.js\?v=\d+/);
});
test("miejsca gorącej wody stoją przy samych obiektach, tak samo w warstwie i w opowieści", () => {
  const G = J("data/granice/goraca_woda.geojson").features, gdzie = n => G.find(f => f.properties.n.startsWith(n)).geometry.coordinates, punkt = t => krok.find(([, q]) => q.title === t)[1].k.x[0].slice(0, 2).join();
  assert.equal(punkt("Palmy pod Skierniewicami"), gdzie("Suntago").join()); assert.equal(punkt("Studnia dla nurków"), gdzie("Deepspot").join()); assert.equal(punkt("Gorąca jak herbata"), gdzie("Chochołowskie").join());
});
test("szlaki Tatr mają pięć znanych kolorów i leżą w Polsce", () => {
  const d = J("data/granice/szlaki_tatry.json"); assert.ok(d.tatry.length > 100 && d.babia.length > 10);
  for (const [c, o, l] of [...d.tatry, ...d.babia]) { assert.ok("rbgyk".includes(c), c); assert.ok(Number.isInteger(o)); assert.ok(l.length > 1 && l.every(p => p[0] > 19.4 && p[0] < 20.4 && p[1] > 49.1 && p[1] < 49.7)); }
});
test("zdjęcie z poprzedniego kroku znika, gdy nowe wczytuje się długo", () => assert.match(fs.readFileSync(path.join(docs, "opowiesci-kadr.js"), "utf8"), /schowajStare\(\); pokaz\(0\)/));
test("rzeźba terenu za granicą jest zasłonięta: usługa oddaje tam czarne kafle", () => {
  const s = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8"); assert.match(s, /maska\(d\.stara === "nmt" \|\|/); assert.match(s, /moveLayer\("op-maska", "op-v-f"\)/);
});
