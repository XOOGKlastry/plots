"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8");
const w = {}; vm.runInNewContext(C("warstwy-opowiesci.js"), { window: w }); const XW = {};
const L = w.WARSTWY_OPOWIESCI.warstwy({ legendRow: r => r.map(q => q[1]).join(" "), note: t => t, map: { getLayer: () => true }, XW, wybor: () => "", z: (...a) => a, esc: String, st: (c, t) => t, nf: String });
const dane = id => JSON.parse(C(`data/opowiesci/warstwy/${id}.json`)).features;
test("warstwy z opowieści: legenda ze źródłem, panel, asystent, opowieść, ikona i pamięć podręczna", () => {
  assert.equal(L.length, 18); const h = C("index.html"), s = C("sw.js"), r = C("layer-regroup.js"), k = C("kamerdyner-model.js"), o = C("opowiesci-miejsca.js"), ik = C("icons/phosphor-duo.svg"); assert.ok(h.indexOf("warstwy-opowiesci.js") > 0 && h.indexOf("warstwy-opowiesci.js") < h.indexOf('src="extra-layers.js')); assert.match(s, /"warstwy-opowiesci\.js\?v=\d+"/);
  for (const l of L) { const t = l.legend() + l.desc + l.label; assert.match(l.legend(), /Źródł[oa]:/, l.id); assert.ok(!/—|laser|undefined/i.test(t), l.id); assert.ok(ik.includes(`id="${l.icon[0]}"`), l.icon[0]); assert.ok(k.includes(`"x-${l.id}"`) && o.includes(`"x-${l.id}": [`), l.id); if (l.id !== "nazwy-od") assert.ok(r.includes(`"x-${l.id}"`), l.id); for (const q of l.layers("s")) assert.ok(q.id.startsWith("x-" + l.id), q.id); }
});
test("karty nowych warstw nie mają dziur, a obiekty leżą w Polsce albo tuż za granicą", () => {
  for (const l of L) { const F = dane(l.id); assert.ok(F.length > 15, l.id); for (const f of F) { const c = l.card(f.properties); if (!c) continue; assert.ok(c.title && !/undefined|NaN|null|—|laser/.test(c.title + c.body + c.src), l.id + c.title); if (f.geometry.type === "Point") { const [x, y] = f.geometry.coordinates; assert.ok(x > 9 && x < 32 && y > 41 && y < 57, l.id + " " + c.title); } } }
});
test("kolory tematów warstwy nazw odpowiadają danym", () => {
  for (const [id, T] of [["nazwy-od", w.WARSTWY_OPOWIESCI.NAZWY], ["gatunki", w.WARSTWY_OPOWIESCI.ZWIERZETA]]) { const F = dane(id); for (const t of T) { const K = F.filter(f => f.properties.w === t[0]).map(f => f.properties.k); assert.ok(K.length, id + t[0]); assert.ok(Math.max(...K) < t[2].length, id + t[0]); } }
  const r = dane("nazwy-od").filter(f => f.properties.w === "ruskie"), n = w.WARSTWY_OPOWIESCI.NAZWY.find(q => q[0] === "ruskie")[2]; for (const f of r) if (/\bRusk/.test(f.properties.n)) assert.match(n[f.properties.k][1], /Ruska/, f.properties.n);
});
test("przypisania kroków do warstw wskazują istniejące warstwy", () => {
  const o = { window: {} }; vm.runInNewContext(C("opowiesci-warstwy.js"), o); const W = o.window.OPOWIESCI_WARSTWY, zr = fs.readdirSync(docs).filter(f => /^(warstwy-.*|extra-layers|drogi-numery|.*-layers|urzedowe|pogoda.*|kolej.*)\.js$/.test(f)).map(C).join("\n") + C("index.html") + C("energy.js") + C("terrain.js");
  for (const [id, v] of Object.entries(W.T)) for (const x of [].concat(JSON.stringify(v).match(/"(?:x|en|terr)-[\w-]+/g) || [])) { const q = x.slice(1); assert.ok(zr.includes(`"${q}"`) || zr.includes(`"${q.slice(2)}"`) || zr.includes(q.replace(/^\w+-/, "")), id + " " + q); }
  assert.equal(W.dla("bary", "").id, "x-bary"); assert.equal(W.dla("tego-nie-ma", ""), null);
});
test("lista kroku: klasy z legendy, scalanie odcinków, obiekty bez nazw i rysunek terenu poza listą", () => {
  const g = { document: { createElement: () => ({ set innerHTML(v) { this.textContent = v.replace(/<[^>]+>/g, ""); } }), head: { append() {} }, body: { classList: { contains: () => false } }, addEventListener() {} }, addEventListener() {}, Intl }; g.window = g; vm.runInNewContext(C("lista-obiektow.js"), g); const LO = g.ListaObiektow;
  const pt = (n, c, x) => ({ type: "Feature", geometry: { type: "Point", coordinates: [x, 52] }, properties: { t: `<b>${n}</b>`, c, r: 5 } }), li = (n, c, x) => ({ type: "Feature", geometry: { type: "LineString", coordinates: [[x, 52], [x + .1, 52]] }, properties: { t: `<b>${n}</b>`, c } });
  const d = { leg: [["#ff0000", "Czynne"], ["#0000ff", "Dawne"]], feats: [pt("A", "#ff0000", 17), pt("B", "#0000ff", 18), pt("C", "#0000ff", 19), li("Linia 1", "#ff0000", 20), li("Linia 1", "#ff0000", 21)] };
  const p = LO.policz(d); assert.equal(p.razem, 4); assert.deepEqual([...p.klasy], [2, 2]); assert.equal(p.bezNazw, false);
  const b = LO.policz({ leg: [], feats: [li("", "#000", 17), li("", "#000", 17.01)].map(f => ((f.properties = { c: "#000" }), f)) }); assert.equal(b.bezNazw, true); assert.equal(b.miejsc, 1);
});
test("lista i przejście na mapę są podłączone do opowieści i panelu warstw", () => {
  const p = C("opowiesci-punkty.js"), o = C("opowiesci.js"), e = C("extra-layers.js"), m = C("side-modules.js"), s = C("sw.js"), css = C("design.css");
  for (const q of ["data-op-lista", "data-op-klasa", "przywroc(w)", "wlaczWarstwe(warstwa)"]) assert.ok(p.includes(q), q); assert.ok(o.includes("ListaObiektow?.otwarta()") && o.includes('data-op-klasa="')); assert.ok(e.includes("data-lo-kolor") && css.includes(".lo-lw{") && css.includes("data-lo-kolor"));
  for (const f of ["lista-obiektow.js", "opowiesci-warstwy.js"]) { const v = new RegExp(f.replace(".", "\\.") + "\\?v=(\\d+)"); assert.equal(v.exec(m)[1], v.exec(s)[1], f); }
});
