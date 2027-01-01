"use strict";
const test = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), Z = require("../docs/zakup-model.js");
const R = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), bl = (a, b, t, c = "") => A.ok(Math.abs(a - b) <= t, `${c} ${a} zamiast ${b}`);
const rek = o => `<wfs:member><ms:dzialki gml:id="d"><ms:GEOMETRIA><gml:Polygon><gml:posList srsDimension="2">${o.g || "500000 400000 500000 400040 500025 400040 500025 400000 500000 400000"} </gml:posList></gml:Polygon></ms:GEOMETRIA><ms:TRAN_LOKALNY_ID_IIP>${o.t}</ms:TRAN_LOKALNY_ID_IIP><ms:TRAN_RODZAJ_TRANS>${o.r || "wolnyRynek"}</ms:TRAN_RODZAJ_TRANS><ms:TRAN_CENA_BRUTTO>${o.c}</ms:TRAN_CENA_BRUTTO><ms:DOK_DATA gml:id="x"><gml:timePosition>2025-08-05</gml:timePosition></ms:DOK_DATA><ms:NIER_PRAWO>wlasnoscNieruchomosciGruntowej</ms:NIER_PRAWO><ms:NIER_UDZIAL>${o.u || "1/1"}</ms:NIER_UDZIAL><ms:NIER_POW_GRUNTU>${o.n || ""}</ms:NIER_POW_GRUNTU><ms:DZI_ID_DZIALKI>${o.d}</ms:DZI_ID_DZIALKI><ms:DZI_PRZEZN_WMPZP>${o.p || ""}</ms:DZI_PRZEZN_WMPZP><ms:DZI_POW_EWID>${o.a}</ms:DZI_POW_EWID><ms:DZI_SPOSOB_UZYT>${o.s || "gruntyRolne"}</ms:DZI_SPOSOB_UZYT></ms:dzialki></wfs:member>`;
test("RCN: hektary i metry, udziały w drodze, akty niepełne i przymusowe", () => {
  A.equal(Z.naM2("0.4139"), 4139); A.equal(Z.naM2("663"), 663); A.equal(Z.naM2("12"), 120000); A.equal(Z.naM2("31.25"), 312500); A.equal(Z.naM2(""), 0); A.equal(Z.udzial("1/4"), .25); A.equal(Z.udzial("-/-"), null);
  const L = Z.sprzedaze(Z.czytaj("<x>" + [rek({ t: "a", c: 100000, a: "0.1", d: "1", p: "budownictwoMieszkanioweJednorodzinne" }), rek({ t: "b", c: 102000, a: "1000", d: "2" }), rek({ t: "b", c: 102000, a: "400", d: "3", u: "1/20" }), rek({ t: "c", c: 5e4, a: "0.1", d: "4", r: "sprzedazZBonifikata" }), rek({ t: "d", c: 5e4, a: "0.1", d: "5", u: "1/2" }), rek({ t: "e", c: 5e4, a: "0.1", n: "0.9", d: "6" }), rek({ t: "f", c: 8e4, a: "1.6", d: "7" }), rek({ t: "g", c: 1e4, a: "0.1", d: "8", p: "las;terenRolniczy" })].join("")));
  A.equal(L.length, 4); const [a, b, f, g] = L; A.equal(a.z, 100); A.equal(a.k, "mala"); A.ok(a.dom); A.equal(b.z, 100); A.equal(b.m2, 1020); A.equal(f.k, "rolna"); A.equal(f.z, 5); A.equal(g.k, "inna"); A.deepEqual(a.x.map(Math.round), [500010, 400016]);
  const q = Z.rozklad([1, 2, 3, 4, 100].map(z => ({ z }))); A.deepEqual([q.me, q.q1, q.q3, q.n], [3, 2, 4, 5]);
  const k = Z.wKregu(Array.from({ length: 12 }, (_, i) => ({ k: "mala", d: i * 100, z: 10 })), "mala", [500, 1000, 2000], 10); A.equal(k.r, 1000); A.equal(k.n, 11);
});
test("taksa notarialna: progi się łączą, najwyżej 25 000 zł", () => {
  A.equal(Z.taksa(3000), 100); A.equal(Z.taksa(60000), 1010); A.equal(Z.taksa(200000), 1570); bl(Z.taksa(1e6), 4770, .01); bl(Z.taksa(2e6), 6770, .01); bl(Z.taksa(5e6), 14270, .01); A.equal(Z.taksa(5e7), 25000);
  for (const p of [3e3, 1e4, 3e4, 6e4, 1e6, 2e6, 5e6]) bl(Z.taksa(p + .01), Z.taksa(p), .01, `próg ${p}`);
  const k = Z.koszty(200000); A.equal(k.W.pcc, 4000); A.equal(k.W.taksa, 1931.1); A.equal(k.W.wpis, 200); bl(k.razem, 6131.1, .01); A.equal(Z.koszty(200000, { vat: true, rolna: true, ksiega: true }).razem, 1931.1 + 150 + 100);
});
test("wyłączenie z produkcji: dom do 500 m² bez opłat, wartość gruntu zmniejsza tylko należność", () => {
  A.equal(Z.odrolnienie({ klasa: "RIIIb", m2: 500, dom: true }).razem, 0); const o = Z.odrolnienie({ klasa: "RIIIb", m2: 1000, dom: false }); bl(o.nal, 26230.5, .01); bl(o.rocz, 2623.05, .01); bl(o.razem, 52461, .01);
  const p = Z.odrolnienie({ klasa: "RIIIb", m2: 1000, dom: false, cenaM2: 100 }); A.equal(p.nal, 0); bl(p.rocz, 2623.05, .01); A.equal(Z.odrolnienie({ klasa: "wolne", m2: 1000 }).platne, false);
  A.deepEqual(["RIIIa", "ŁIII", "PsIII", "RIVa", "S-RIIIb", "PsV", "Ls", "dr", "RV"].map(Z.klucz), ["RIIIa", "ŁIII", "ŁIII", "wolne", "RIIIb", "wolne", null, null, "wolne"]);
});
test("podatek od nieruchomości: najwyższe stawki na 2027 r.", () => { A.deepEqual(Z.POD, { grunt: .8, mieszkalne: 1.29, gruntFirmy: 1.49, firmy: 36.49, pozostale: 12.33 }); A.equal(Z.podatek({ pow: 1000, dom: 120 }).razem, 955); A.equal(Z.podatek({ pow: 1000, dom: 120, firma: true }).razem, 5869); A.equal(Z.podatek({}).razem, 0); });
test("miejsce na dom: 4 m od granic, dom obrócony razem z działką", () => {
  const P = [[0, 0], [25, 0], [25, 40], [0, 40]], o = Z.koperta(P); A.equal(o.m2, 1000); bl(o.pole, 17 * 32, 35); A.deepEqual([o.dom.a, o.dom.b], [14, 10]); bl(o.szer, 25, .01);
  const w = Z.koperta([[0, 0], [16, 0], [16, 60], [0, 60]]); A.equal(w.dom.a, 12, "węższa działka mieści 12 × 8"); A.equal(Z.koperta([[0, 0], [12, 0], [12, 60], [0, 60]]).dom, null);
  const c = Math.cos(.5), s = Math.sin(.5), k = Z.koperta(P.map(([x, y]) => [x * c - y * s, x * s + y * c])); A.equal(k.dom.a, 14); bl(k.pole, 544, 45); bl(k.szer, 25, .1);
  const L = [[0, 0], [40, 0], [40, 12], [12, 12], [12, 40], [0, 40]]; A.equal(Z.koperta(L).dom, null, "wąska litera L");
});
test("ceny gmin: pełny kraj, sensowne wartości", () => {
  const d = JSON.parse(R("data/ceny-dzialek.json")), G = Object.entries(d.g), c = JSON.parse(R("data/gminy-centra.json")); A.ok(G.length > 2200, String(G.length)); A.ok(d.od >= "2024-01-01" && d.do <= "2026-12-31");
  for (const [k, v] of G) { A.ok(c[k], k); for (const q of v) if (q) { A.ok(q[1] <= q[0] && q[0] <= q[2] && q[0] > .3 && q[0] < 5000 && q[3] >= 5, k + JSON.stringify(q)); } }
  A.ok(d.g["1465011"][0][0] > 500, "Warszawa"); A.ok(!/_dz|REP\.|notariusz/.test(R("data/ceny-dzialek.json")));
});
test("zakłady GIOŚ i mapa hałasu", () => {
  const z = JSON.parse(R("data/zaklady-awarie.json")).z; A.equal(z.filter(q => q[2] === "D").length, 235); A.equal(z.filter(q => q[2] === "Z").length, 283); for (const q of z) A.ok(q[0] > 14 && q[0] < 24.2 && q[1] > 49 && q[1] < 55 && q[3], JSON.stringify(q));
  const S = JSON.parse(R("data/halas/spis.json")); A.ok(S.b.length > 80); for (const b of S.b) A.ok(fs.existsSync(path.join(__dirname, `../docs/data/halas/${b}.png`)), b); const q = Z.blok([500000, 400000]); A.deepEqual(q, { id: "9_12", x: 1568, y: 2047 - 424 });
});
test("działy przed zakupem są podpięte, a atlas nie pokazuje numeru działki", () => {
  const a = R("analiza-zakup.js"), s = R("side-modules.js"), w = R("sw.js"); for (const id of ["dom", "ceny", "obok", "uciazliwosci", "koszty", "wyjasnij"]) A.match(a, new RegExp(`\\["${id}", "[^"]+", ${id}, "`)); for (const f of ["zakup-model.js?v=1", "analiza-zakup.js?v=1", "analiza-dane.js?v=10", "analiza.js?v=8"]) A.ok(s.includes(f) && w.includes(f), f);
  A.match(a, /result=geom_wkt/); A.doesNotMatch(a, /result=[^&]*(teryt|parcel|id)/); A.doesNotMatch(a, /\b(dz|dzid|nr_dz)\b[^\n]{0,20}(esc|innerHTML)/);
  const ik = R("icons.js") + R("icons/phosphor.svg"); for (const i of ["road-horizon", "coins", "crane", "factory", "money", "check-circle"]) A.ok(ik.includes(i), i);
});
