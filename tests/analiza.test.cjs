const test = require("node:test"), assert = require("node:assert/strict"), M = require("../docs/analiza-model.js");
const blisko = (a, b, t, co = "") => assert.ok(Math.abs(a - b) <= t, `${co} ${a} zamiast ${b} ± ${t}`);
const TY = { lon: 18.9983, lat: 50.1121 };
test("układ PL-1992, odległość i pole zgadzają się z odwzorowaniem GUGiK", () => {
  const [n, e] = M.pl92([18.9983, 50.1121]); blisko(n, 249428.62, .02); blisko(e, 499878.49, .02);
  blisko(M.odleglosc([21.0122, 52.2297], [19.945, 50.0647]), 251980, 400, "Warszawa–Kraków");
  const f = M.rama(TY), K = [[0, 0], [100, 0], [100, 100], [0, 100]].map(p => M.kolo && f.geo(p)); blisko(M.pole(K), 10000, 60, "hektar"); blisko(M.obwod(K), 400, 1.5);
  assert.equal(M.pole([[19, 50], [19.1, 50]]), 0);
});
test("siatka, środek i linia", () => {
  const P = [[0, 0], [100, 0], [100, 50], [0, 50]], S = M.siatka(P, 200); blisko(S.T.length, 200, 20); assert.ok(S.T.every(t => M.wSrodku(P, t[0], t[1]))); assert.equal(M.odObszaru(P, 50, 20), 0); blisko(M.odObszaru(P, 130, 90), 50, .01);
  const L = M.wzdluz([[19, 50], [19.01, 50], [19.01, 50.01]], 5); assert.equal(L.length, 5); assert.deepEqual(L[0].p, [19, 50]); blisko(L[4].d, M.dlugosc([[19, 50], [19.01, 50], [19.01, 50.01]]), .01);
  assert.ok(M.punktWewnatrz(P, S.T)[1] > 15);
});
test("rzeźba: zbocze opadające na południe", () => {
  const S = M.siatka([[0, 0], [100, 0], [100, 100], [0, 100]], 100), r = M.rzezba(S, S.T.map(t => 200 + t[1] * .1)); blisko(r.nach, 5.71, .05); assert.equal(r.strona, "południe"); assert.equal(r.lekki, 1); assert.equal(r.poludnie, 1);
  const q = M.przewyzszenia([{ d: 0, h: 100 }, { d: 100, h: 110 }, { d: 200, h: 105 }]); assert.equal(q.gora, 10); assert.equal(q.dol, 5); assert.ok(q.po > 200);
});
test("Słońce w Tychach: wschód, zachód, wysokość w południe, czas letni i zimowy", () => {
  assert.equal(M.chwila("2026-06-21", 720).toISOString(), "2026-06-21T10:00:00.000Z"); assert.equal(M.chwila("2026-12-21", 720).toISOString(), "2026-12-21T11:00:00.000Z");
  const c = M.dzienny("2026-06-21", TY), g = M.dzienny("2026-12-21", TY); blisko(c.wschod, 4 * 60 + 34, 3, "wschód w czerwcu"); blisko(c.zachod, 20 * 60 + 59, 3, "zachód w czerwcu"); blisko(g.wschod, 7 * 60 + 41, 3, "wschód w grudniu"); blisko(g.zachod, 15 * 60 + 45, 3, "zachód w grudniu");
  blisko(c.naj, 90 - TY.lat + 23.44, .15); blisko(g.naj, 90 - TY.lat - 23.44, .2); const p = M.slonce(M.chwila("2026-03-20", 11 * 60 + 51), TY); blisko(p.az, 180, 2, "azymut w południe słoneczne");
});
test("cień budynku ma dobrą długość i kierunek, a punkt za blokiem traci słońce", () => {
  const [x, y] = M.cien(10, { az: 180, w: 45 }); blisko(x, 0, 1e-6); blisko(y, 10, 1e-6);
  const B = [{ h: 20, g: [[[-30, -20], [30, -20], [30, -10], [-30, -10], [-30, -20]]] }]; assert.ok(M.zaslania(B, 0, 0, { az: 180, w: 30 })); assert.equal(M.zaslania(B, 0, 0, { az: 180, w: 70 }), null); assert.equal(M.zaslania(B, 0, 0, { az: 0, w: 10 }), null);
  const bez = M.naslonecznienie("2026-12-21", TY, [], 0, 0), za = M.naslonecznienie("2026-12-21", TY, B, 0, 0); blisko(bez.suma, 480, 15); assert.ok(za.suma < bez.suma / 2); assert.equal(M.naslonecznienie("2026-06-21", TY, [], 0, 0, Array(36).fill(80)).suma, 0);
});
test("link do analizy wraca w tej samej postaci i odrzuca punkty spoza Polski", () => {
  const s = M.doAdresu("obszar", [[19.1, 51.1], [19.2, 51.1], [19.2, 51.2]]); assert.equal(s, "obszar:19.1,51.1;19.2,51.1;19.2,51.2"); assert.deepEqual(M.zAdresu(s).P.length, 3); assert.equal(M.zAdresu("cien:19,50@2026-06-21,720").extra, "2026-06-21,720"); assert.equal(M.zAdresu("punkt:2,48").P.length, 0); assert.equal(M.zAdresu("x"), null);
});
test("wiatrak w punkcie: plan ogólny i linia 110 kV są w uwagach, plan miejscowy w opisie", () => {
  const d = require("node:fs").readFileSync(require("node:path").join(__dirname, "../docs/analiza-dane.js"), "utf8");
  assert.match(d, /nie przewiduje tu wiatraków/); assert.match(d, /kv110\?\.m < 200/); assert.match(d, /tylko tam, gdzie pozwala na to plan miejscowy/); assert.match(d, /Projekt planu ogólnego/);
});
test("raport analizy drukuje się w dwóch kolumnach, a układ telefonu nie wchodzi do druku", () => {
  const d = require("node:fs").readFileSync(require("node:path").join(__dirname, "../docs/analiza.js"), "utf8");
  assert.match(d, /\.an-rps\{columns:2/); assert.match(d, /@media screen and \(max-width:767px\)/); assert.doesNotMatch(d, /@media\(max-width:767px\)/);
});
