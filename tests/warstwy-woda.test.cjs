"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8");
const w = {}; vm.runInNewContext(C("warstwy-woda.js"), { window: w });
const L = w.WARSTWY_WODA.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, map: { getLayer: () => true } }), W = L[0];
test("rowy melioracyjne: legenda ze źródłem, panel, opowieści, asystent i pamięć podręczna", () => {
  assert.equal(L.map(l => l.id).join(), "rowy"); assert.match(W.legend(), /Źródło: GUGiK, BDOT10k/); assert.ok(!/—|laser/i.test(W.legend() + W.desc + W.label));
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
