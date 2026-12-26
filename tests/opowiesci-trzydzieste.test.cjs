"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), J = u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8"));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(docs, "warstwy-grupa.js"), "utf8"), { window: w }); vm.runInNewContext(fs.readFileSync(path.join(docs, "opowiesci-trzydzieste.js"), "utf8"), { window: w });
const L = w.OPOWIESCI_TRZYDZIESTE({ esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, { seria: () => (title, k) => ({ title, k }), pt });
const krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("trzynaście opowieści: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.length, 13);
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(!/[—–]\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN/.test(txt(q)), q.title); }
});
test("zdjęcia: każde ma plik, autora i podpis, galerie do pięciu, a ich kroki istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if (q.k.f) { n++; assert.ok(F[q.k.f] && F[q.k.f].every(Boolean), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n > 85);
  for (const s of L) for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("mapy gmin: każda odsłona koloruje gminy prawdziwymi barwami", async () => {
  let n = 0;
  for (const [, q] of krok) for (const s of [].concat(q.k.sym || [])) if (s.typ === "klatki") {
    n++; const o = await s.obraz({ L: (c, p) => ({ c, p }), P: (c, p) => ({ c, p }) }); assert.ok(o.gminy.length > 2400, q.title);
    assert.ok(s.k.length, q.title); s.k.forEach((_, i) => { for (const g of o.gminy) assert.match(o.kolor(g, i, .5) || "#e9ecef", /^(#|rgb)/, `${q.title} ${i} ${g}`); assert.ok(Array.isArray(o.obiekty?.(i, .5) || []), q.title); });
  }
  assert.ok(n >= 8, n);
});
test("warstwy do tych opowieści: pliki mają obiekty z danymi i leżą w Polsce", () => {
  const w = c => typeof c[0] === "number" ? [c] : c.flatMap(w);
  for (const [f, min] of [["bruk", 16562], ["stacje_obok", 146], ["nazwy_litery", 61], ["biale_swieta", 148], ["urodzeni", 335], ["kody_pocztowe", 80], ["przepasc", 855], ["patronki", 930], ["slonce", 57], ["metro_rzek", 114], ["geodezja", 14]]) {
    const F = J(`data/granice/${f}.geojson`).features; assert.ok(F.length >= min, f + " " + F.length);
    for (const q of F) { assert.ok(Object.keys(q.properties).length, f); for (const [x, y] of w(q.geometry.coordinates)) assert.ok(x > 14 && x < 24.3 && y > 48.9 && y < 55, `${f} ${x} ${y}`); }
  }
  const T = J("data/granice/trojkaty.json"); assert.ok(Object.keys(T).length >= 2);
});
