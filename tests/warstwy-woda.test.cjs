"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8");
const w = {}; vm.runInNewContext(C("warstwy-woda.js"), { window: w });
const L = w.WARSTWY_WODA.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, map: { getLayer: () => true } }), W = L[0];
test("rowy melioracyjne: legenda ze źródłem, panel, opowieści, asystent i pamięć podręczna", () => {
  assert.equal(L.map(l => l.id).join(), "rowy,zbiorniki,stawy"); assert.match(W.legend(), /Źródło: GUGiK, BDOT10k/); assert.ok(!/—|laser/i.test(W.legend() + W.desc + W.label));
  for (const f of ["layer-regroup.js", "opowiesci-miejsca.js", "kamerdyner-model.js"]) assert.ok(C(f).includes('"x-rowy"'), f); assert.ok(C("icons/phosphor-duo.svg").includes(`id="${W.icon[0]}"`));
  const h = C("index.html"); assert.ok(h.indexOf("warstwy-woda.js") > 0 && h.indexOf("warstwy-woda.js") < h.indexOf('src="extra-layers.js')); assert.match(C("sw.js"), /warstwy-woda\.js/);
  for (const q of W.layers("s")) { assert.ok(q.id.startsWith("x-rowy"), q.id); assert.ok(["siatka", "rowy", "jazy"].includes(q["source-layer"]), q.id); }
});
test("kafle są całe i mieszczą się w limicie, a karty jazu, śluzy i zapory mają opis", () => {
  const p = path.join(docs, "data/granice/rowy.pmtiles"); assert.equal(fs.readFileSync(p).subarray(0, 7).toString(), "PMTiles"); assert.ok(fs.statSync(p).size < 25e6);
  const t = ["j", "s", "z"].map(k => { const c = W.card({ k }), s = c.title + c.body + c.src; assert.ok(!/undefined|NaN|null/.test(s), s); return c.title; }); assert.equal(new Set(t).size, 3);
});
test("ranking gmin: malejąco i na mapie Polski", () => {
  const d = JSON.parse(C("data/granice/rowy_gminy.json")); assert.equal(d.g[0][0], "Markusy"); d.g.reduce((a, b) => (assert.ok(a[2] >= b[2]), b));
  for (const q of [...d.g, ...d.d]) { assert.ok(q[0] && !/gmina/.test(q[0]), q[0]); assert.ok(q[3] > 14 && q[3] < 24.2 && q[4] > 49 && q[4] < 55, q[0]); }
});
test("zbiorniki i stawy: legendy, panel, odsyłacze do opowieści i asystent", () => {
  for (const id of ["zbiorniki", "stawy"]) { const l = L.find(q => q.id === id), t = l.legend() + l.desc + l.label; assert.ok(!/—|laser|undefined/i.test(t), id); assert.equal(l.fillClick, true, "kliknięcie w wodę otwiera kartę: " + id); assert.ok(C("icons/phosphor-duo.svg").includes(`id="${l.icon[0]}"`), id);
    for (const f of ["layer-regroup.js", "opowiesci-miejsca.js", "kamerdyner-model.js"]) assert.ok(C(f).includes(`"x-${id}"`), f + " " + id); for (const q of l.layers("s")) assert.ok(q.id.startsWith("x-" + id), q.id); }
});
test("sztuczne jeziora: nazwa, rok, powierzchnia i miejsce w Polsce, karty bez dziur", () => {
  const d = JSON.parse(C("data/granice/zbiorniki.json")), l = L.find(q => q.id === "zbiorniki"), W = d.features.filter(f => f.properties.w), Z = d.features.filter(f => f.properties.a); assert.ok(Z.length > 60 && W.length >= 12);
  for (const { properties: p } of Z) { assert.ok(p.n && p.c[0] > 14 && p.c[0] < 24.2 && p.c[1] > 49 && p.c[1] < 55, p.n); if (p.y) assert.ok(p.y > 1200 && p.y <= 2026, p.n + p.y); }
  for (const { properties: p } of [...Z, ...W]) { const c = l.card(p), s = c.title + c.body + c.src; assert.ok(!/undefined|NaN|null|—/.test(s), s); }
  for (const { properties: p } of W) assert.equal(l.card(p).blisko, true);
});
test("stawy: kafle są całe, a ranking gmin maleje i leży w Polsce", () => {
  const p = path.join(docs, "data/granice/stawy.pmtiles"); assert.equal(fs.readFileSync(p).subarray(0, 7).toString(), "PMTiles"); assert.ok(fs.statSync(p).size < 5e6);
  const d = JSON.parse(C("data/granice/stawy_gminy.json")); assert.equal(d.g[0][0], "Milicz"); d.g.reduce((a, b) => (assert.ok(a[1] >= b[1]), b)); for (const q of d.g) assert.ok(q[2] > 14 && q[2] < 24.2 && q[3] > 49 && q[3] < 55 && q[4], q[0]);
});
