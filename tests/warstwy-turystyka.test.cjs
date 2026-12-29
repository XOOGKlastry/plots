"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(C(u.split("?")[0]));
const listeners = [], filtry = {}, ruch = [];
const el = () => ({ append() {}, set textContent(v) {} });
const w = {}, document = { createElement: el, head: el(), addEventListener: (n, f) => listeners.push([n, f]) };
vm.runInNewContext(C("warstwy-turystyka.js"), { window: w, document, console, fetch: () => Promise.reject(Error("bez sieci")) });
const map = { getLayer: () => true, setFilter: (l, q) => { filtry[l] = q; }, fitBounds: b => ruch.push(b) }, XW = {};
const L = w.WARSTWY_TURYSTYKA.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, link: (u, t) => `<a href="${u}">${t}</a>`, esc: String, map, fmt: (v, d = 0) => Number(v).toFixed(d).replace(".", ","), wybor: (id, V) => V.map(q => q[1]).join(" "), XW });
const W = id => L.find(l => l.id === id), KAFLE = { "szlaki-piesze": "piesze", "trasy-rowerowe": "rowery" };
test("trzynaście warstw: dane, źródło w legendzie, miejsce w panelu, opowieść i ikona", () => {
  assert.equal(L.length, 14); const G = C("layer-regroup.js"), M = C("opowiesci-miejsca.js"), I = C("icons/phosphor-duo.svg");
  for (const l of L) {
    assert.ok(fs.existsSync(path.join(docs, (l.url || l.vtiles).split("?")[0])), l.id); assert.match(l.legend(), /Źródło: /, l.id); assert.ok(!/—|laser/i.test(l.legend() + l.desc + l.label), l.id);
    assert.ok(G.includes(`"x-${l.id}"`), l.id); assert.ok(M.includes(`"x-${l.id}"`), l.id); assert.ok(I.includes(`id="${l.icon[0]}"`), l.icon[0]); assert.ok(l.layers("s").some(q => q.id === "x-" + l.id), l.id);
    for (const q of l.layers("s")) { assert.ok(q.id.startsWith("x-" + l.id), q.id); if (q.layout?.["text-font"]) assert.match(q.layout["text-font"][0], /^Barlow/); if (l.vtiles) assert.ok(q["source-layer"], q.id); }
  }
  const h = C("index.html"); assert.ok(h.indexOf("warstwy-turystyka.js") > 0 && h.indexOf("warstwy-turystyka.js") < h.indexOf('src="extra-layers.js')); assert.match(C("sw.js"), /warstwy-turystyka\.js/);
});
test("punkty i linie leżą w Polsce albo tuż za granicą, a karty nie mają pustych pól", () => {
  const wsp = g => g.type === "Point" ? [g.coordinates] : g.coordinates.flat(g.type === "LineString" ? 0 : g.type === "MultiPolygon" ? 2 : 1);
  for (const l of L.filter(l => l.url)) {
    const raw = J(l.url), d = l.toGeo ? l.toGeo(raw) : raw; assert.ok(d.features.length > 15, l.id);
    for (const x of d.features) {
      for (const [a, b] of wsp(x.geometry)) assert.ok(a > 14 && a < 24.3 && b > 48.9 && b < 55, `${l.id} ${a},${b}`);
      const c = l.card(x.properties, raw, x, null, [19, 52]), t = c.title + c.body + c.src; assert.ok(c.title && c.src, l.id); assert.ok(!/undefined|NaN|null|\[object/.test(t), l.id + " " + t);
    }
    if (l.rank) for (const g of l.rank(raw)) { assert.ok(g.items.length >= 5, l.id + " " + g.t); for (const i of g.items) assert.ok(i[0] && !/undefined|NaN/.test(i[0] + i[1] + i[4]) && i[3].every(Number.isFinite), l.id + " " + i[0]); }
  }
});
test("szlaki z kafli: lista, karta z kilkoma szlakami, podświetlenie i ranking", () => {
  for (const [id, plik] of Object.entries(KAFLE)) {
    const l = W(id), S = J(l.side), ids = Object.keys(S); assert.ok(ids.length > 3000, id);
    for (const q of Object.values(S)) { assert.equal(q.length, 6); assert.ok(q[2] > 0 && q[5].length === 4 && q[5][0] <= q[5][2]); assert.ok(!/ part Poland|Slovakia|Deutschland/.test(q[0]), q[0]); }
    const [a, b] = ids, c = l.card({ i: `,${a},${b},`, c: "r", o: 1 }, null, {}, S); assert.match(c.title, /^2 szlaki w tym miejscu$/); assert.equal((c.body.match(/data-szlak=/g) || []).length, 2); assert.equal(filtry[`x-${id}-h`][0], "in");
    assert.match(l.card({ c: "r" }, null, {}, S).body, /Przybliż mapę/); assert.ok(!/undefined|NaN/.test(c.body));
    for (const g of l.rank(S)) { assert.ok(g.items.length > 5, g.t); const n = g.items.map(i => i[0]); assert.equal(new Set(n).size, n.length); const k = ruch.length; g.items[0][6](); assert.equal(ruch.length, k + 1); }
    assert.ok(fs.statSync(path.join(docs, `data/turystyka/${plik}.pmtiles`)).size < 12e6);
  }
});
test("wybór zawęża warstwę także po stronie obrysu i podpisów", () => {
  XW["trasy-rowerowe"] = "e"; W("trasy-rowerowe").wybierz(); assert.equal(filtry["x-trasy-rowerowe"].join(), filtry["x-trasy-rowerowe-t"].join()); XW["trasy-rowerowe"] = "";
  XW.narty = "b"; W("narty").wybierz(); assert.equal(filtry["x-narty"][0], "all"); XW.narty = "";
  XW["szlaki-piesze"] = "19.75,49.17,20.13,49.33"; W("szlaki-piesze").wybierz(); assert.equal(ruch.at(-1)[0][0], 19.75); XW["szlaki-piesze"] = "";
});
test("ośrodki narciarskie: długości tras są prawdopodobne, a Szczyrk to osobne stacje", () => {
  const o = J("data/turystyka/narty.geojson").features.filter(x => x.properties.k === "o"), n = o.map(x => x.properties.n); assert.ok(o.length > 150); for (const x of o) assert.ok(!(x.properties.l > 40), x.properties.n);
  for (const q of ["Szczyrk Mountain Resort", "COS Szczyrk", "Zieleniec", "Czarna Góra Resort"]) assert.ok(n.includes(q), q);
});
test("lodowisko w Wyszkowie jest na mapie, a Częstochowa nie ma już stacji rowerów", () => {
  const h = J("data/miejsca/hokej.geojson").features, r = J("data/miejsca/rowery.geojson").features; assert.ok(h.some(x => x.properties.n === "Lodowisko w Wyszkowie" && /Pułtuska 84/.test(x.properties.a))); assert.ok(h.length > 250);
  assert.ok(!r.some(x => /Częstochowski|Koniński Rower/.test(x.properties.s || ""))); const c = r.find(x => x.properties.k === "x" && /Częstochowa/.test(x.properties.n)); assert.match(c.properties.o, /zrezygnowała z roweru miejskiego w 2025 r\./);
});
