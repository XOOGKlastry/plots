"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(C(u.split("?")[0]));
const filtry = {}, w = {}; vm.runInNewContext(C("warstwy-sluzby.js"), { window: w });
const map = { getLayer: () => true, setFilter: (l, q) => { filtry[l] = q; } }, XW = {};
const L = w.WARSTWY_SLUZBY.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, link: (u, t) => `<a href="${u}">${t}</a>`, esc: String, map, fmt: (v, d = 0) => Number(v).toFixed(d).replace(".", ","), wybor: (id, V) => V.map(q => q[1]).join(" "), XW });
const W = id => L.find(l => l.id === id);
test("sześć warstw: dane, źródło w legendzie, miejsce w panelu, opowieść, ikona i pamięć podręczna", () => {
  assert.equal(L.map(l => l.id).join(), "domki-pradu,straze,aed,waly,ekrany,mola"); const G = C("layer-regroup.js"), M = C("opowiesci-miejsca.js"), I = C("icons/phosphor-duo.svg"), K = C("kamerdyner-model.js");
  for (const l of L) {
    assert.ok(fs.existsSync(path.join(docs, (l.url || l.vtiles).split("?")[0])), l.id); assert.match(l.legend(), /Źródło: /, l.id); assert.ok(!/—|laser/i.test(l.legend() + l.desc + l.label), l.id);
    for (const s of [G, M, K]) assert.ok(s.includes(`"x-${l.id}"`), l.id); assert.ok(I.includes(`id="${l.icon[0]}"`), l.icon[0]); assert.ok(l.layers("s").some(q => q.id === "x-" + l.id), l.id);
    for (const q of l.layers("s")) { assert.ok(q.id.startsWith("x-" + l.id), q.id); if (q.layout?.["text-font"]) assert.match(q.layout["text-font"][0], /^Barlow/); if (l.vtiles) assert.ok(q["source-layer"], q.id); }
  }
  const h = C("index.html"); assert.ok(h.indexOf("warstwy-sluzby.js") > 0 && h.indexOf("warstwy-sluzby.js") < h.indexOf('src="extra-layers.js')); assert.match(C("sw.js"), /warstwy-sluzby\.js/);
});
test("tysiące punktów leżą w Polsce, a karty nie mają pustych pól", () => {
  const ILE = { "domki-pradu": 4000, straze: 15000, aed: 15000, mola: 30 };
  for (const l of L.filter(l => l.url)) {
    const raw = J(l.url), d = l.toGeo ? l.toGeo(raw) : raw; assert.ok(d.features.length > ILE[l.id], l.id + " " + d.features.length);
    for (const x of d.features) {
      const [a, b] = x.geometry.coordinates; assert.ok(a > 14 && a < 24.3 && b > 48.9 && b < 55, `${l.id} ${a},${b}`);
      const c = l.card(x.properties), t = c.title + c.body + c.src; assert.ok(c.title && c.src, l.id); if (/undefined|NaN|null|\[object/.test(t)) assert.fail(l.id + " " + t);
    }
    for (const g of l.rank(raw)) { assert.ok(g.items.length >= 5, l.id + " " + g.t); for (const i of g.items) assert.ok(i[0] && Number.isFinite(i[1]) && i[3].every(Number.isFinite), l.id + " " + i[0]); }
  }
});
test("wybór zawęża straże i defibrylatory", () => {
  XW.straze = "p"; W("straze").wybierz(); assert.equal(filtry["x-straze"].at(-1), "p"); assert.equal(filtry["x-straze"].join(), filtry["x-straze-n"].join()); XW.straze = "";
  XW.aed = "1"; W("aed").wybierz(); assert.equal(filtry["x-aed"].at(-1), 1); XW.aed = "d"; W("aed").wybierz(); assert.equal(filtry["x-aed"][0], "!="); XW.aed = "";
});
test("kafle wałów i ekranów są całe i nieduże, a karta wału zna każdą wysokość", () => {
  for (const f of ["waly", "ekrany"]) { const p = path.join(docs, `data/granice/${f}.pmtiles`); assert.equal(fs.readFileSync(p).subarray(0, 7).toString(), "PMTiles"); assert.ok(fs.statSync(p).size < 12e6, f); }
  for (const h of [1, 2, 3.4, 9]) assert.match(W("waly").card({ h }).body, /Średnia wysokość: <b>\d/); assert.match(W("waly").legend(), /ponad 5 metrów/);
});
