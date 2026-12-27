"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), J = u => JSON.parse(fs.readFileSync(path.join(docs, u.split("?")[0]), "utf8")), src = fs.readFileSync(path.join(docs, "warstwy-odkrycia.js"), "utf8");
const w = {}; vm.runInNewContext(src, { window: w }); const XW = {};
const L = w.WARSTWY_ODKRYCIA.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, link: (u, t) => `<a href="${u}">${t}</a>`, esc: String, map: null, fmt: (v, d = 0) => Number(v).toFixed(d).replace(".", ","), wybor: (id, V) => V.map(q => q[1]).join(" "), XW });
const ID = ["browary", "dalekie-szlaki", "drzewa-drogi", "krzyze-kamienne", "meteoryty", "mosty-zwierzat", "okragle", "pregierze", "ronda", "slupy", "teznie", "tunele", "wieze-widokowe", "wodospady", "wstrzasy", "wyciagi", "zegary-sloneczne", "zrodla"];
const dane = l => { const d = J(l.url); return l.toGeo ? l.toGeo(d) : d; }, wspol = g => g.type === "Point" ? [g.coordinates] : g.type === "LineString" ? g.coordinates : g.coordinates.flat();
test("osiemnaście warstw ma dane, legendę ze źródłem, miejsce w panelu i opowieść", () => {
  assert.equal(L.map(l => l.id).sort().join(), ID.join()); const G = fs.readFileSync(path.join(docs, "layer-regroup.js"), "utf8"), M = fs.readFileSync(path.join(docs, "opowiesci-miejsca.js"), "utf8");
  for (const l of L) { assert.ok(fs.existsSync(path.join(docs, l.url.split("?")[0])), l.id); assert.match(l.legend(), /Źródło: /, l.id); assert.ok(!/—|laser/i.test(l.legend() + l.desc), l.id); assert.ok(G.includes(`"x-${l.id}"`), l.id); assert.ok(M.includes(`"x-${l.id}"`), l.id); assert.equal(l.layers("s")[0].id.startsWith("x-" + l.id), true, l.id); }
});
test("ikony warstw istnieją", () => {
  const z = fs.readFileSync(path.join(docs, "icons/phosphor-duo.svg"), "utf8"), i = fs.readFileSync(path.join(docs, "icons.js"), "utf8");
  for (const l of L) assert.ok(z.includes(`id="${l.icon[0]}"`) || new RegExp(`\\b${l.icon[0]}:L\\(`).test(i), l.icon[0]);
});
test("punkty i linie leżą w Polsce albo tuż za granicą", () => {
  for (const l of L.filter(l => l.id !== "drzewa-drogi" && l.id !== "okragle")) for (const x of dane(l).features) for (const [a, b] of wspol(x.geometry)) assert.ok(a > 13.5 && a < 24.6 && b > 48.7 && b < 55.4, `${l.id} ${a},${b}`);
});
test("karty mają tytuł, źródło i żadnych pustych pól, a rankingi się liczą", () => {
  for (const l of L.filter(l => l.id !== "drzewa-drogi")) {
    const d = dane(l), raw = J(l.url); for (const x of d.features.filter(x => x.geometry.type === "Point" || l.id === "dalekie-szlaki")) { const c = l.card(x.properties, raw, x, null, x.geometry.coordinates), t = c.title + c.body + c.src; assert.ok(c.title && c.src, l.id); assert.ok(!/undefined|NaN|null/.test(t), l.id + " " + t); }
    if (l.rank) for (const g of l.rank(l.toGeo ? raw : d)) { assert.ok(g.items.length >= 5, l.id + " " + g.t); for (const i of g.items) assert.ok(i[0] && !/undefined|NaN/.test(i[0] + i[1] + i[4]) && i[3].every(Number.isFinite), l.id + " " + i[0]); }
  }
});
test("drzewa przy drogach: każda gmina ma nazwę i sensowną gęstość", () => {
  const D = Object.values(J("data/granice/drzewa_drogi.json")); assert.ok(D.length > 2400, String(D.length)); for (const [km, v, n] of D) assert.ok(n && km >= 0 && v >= 0 && v < 1.5, n);
});
test("na mapie trzęsień nie ma punktów o niepewnej przyczynie", () => {
  for (const x of J("data/granice/wstrzasy.geojson").features.filter(x => x.properties.k === "nat")) { const [a, b] = x.geometry.coordinates; assert.ok(b < 49.75 || b > 54.2 || x.properties.o, `${a},${b}`); }
});
