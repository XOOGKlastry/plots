"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8"), J = f => JSON.parse(C("data/granice/" + f));
const w = {}; vm.runInNewContext(C("warstwy-wies.js"), { window: w });
const L = w.WARSTWY_WIES.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, map: { getLayer: () => true } }), pl = (x, y, n) => assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, n);
test("pięć warstw: legenda ze źródłem, panel, opowieści, asystent i pamięć podręczna", () => {
  assert.equal(L.map(l => l.id).join(), "kapliczki-gdzie,sady,winnice,bacowki,widma"); const h = C("index.html"), s = C("sw.js"), o = C("opowiesci-miejsca.js"); assert.ok(h.indexOf("warstwy-wies.js") > 0 && h.indexOf("warstwy-wies.js") < h.indexOf('src="extra-layers.js')); assert.match(s, /warstwy-wies\.js/);
  for (const l of L) { const t = l.legend() + l.desc + l.label; assert.match(l.legend(), /Źródł[oa]:/); assert.ok(!/—|laser|undefined/i.test(t), l.id); assert.ok(C("icons/phosphor-duo.svg").includes(`id="${l.icon[0]}"`), l.icon[0]);
    for (const f of ["layer-regroup.js", "opowiesci-miejsca.js", "kamerdyner-model.js"]) assert.ok(C(f).includes(`"x-${l.id}"`), f + " " + l.id); for (const q of l.layers("s")) assert.ok(q.id.startsWith("x-" + l.id), q.id); }
  for (const [id, op] of [["kapliczki-gdzie", "kapliczki"], ["sady", "jablko"], ["winnice", "wino"], ["bacowki", "redyk"], ["widma", "widma"]]) assert.ok(o.includes(`"x-${id}": ["${op}"`), id);
});
test("kafle są całe i nieduże", () => { for (const f of ["kaplice", "sady"]) { const p = path.join(docs, `data/granice/${f}.pmtiles`); assert.equal(fs.readFileSync(p).subarray(0, 7).toString(), "PMTiles"); assert.ok(fs.statSync(p).size < 6e6, f); } });
test("rankingi gmin maleją i leżą w Polsce", () => {
  const k = J("kapliczki_gminy.json"), s = J("sady_gminy.json"); assert.equal(k.l[0][0], "Suchowola"); assert.equal(s.u[0][0], "Obrazów");
  for (const T of [k.l, k.g, s.l, s.u]) { T.reduce((a, b) => (assert.ok(a[1] >= b[1]), b)); for (const q of T) { pl(q[2], q[3], q[0]); assert.ok(q[4] && !/gmina/.test(q[0]), q[0]); } } assert.ok(s.u.every(q => q[1] <= 100));
});
test("winnice, bacówki i lotniska: karty bez dziur, miejsca w Polsce", () => {
  for (const [id, n] of [["winnice", 300], ["bacowki", 50], ["widma", 30]]) { const l = L.find(q => q.id === id), P = J(id + ".json").features.filter(f => f.geometry.type === "Point"); assert.ok(P.length >= n, id);
    for (const f of P) { pl(...f.geometry.coordinates, f.properties.n); const c = l.card(f.properties), t = c.title + c.body + c.src; assert.ok(c.title && !/undefined|NaN|null|—|laser/.test(t), t); if (f.properties.w) assert.match(f.properties.w, /^https?:\/\//); } }
});
