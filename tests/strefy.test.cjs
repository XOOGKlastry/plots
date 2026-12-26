// Bufory i wykluczenia: pola stref sprawdzone wzorami, łączenie i odejmowanie, pliki oraz link.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const S = require("../docs/strefy-model.js"), blisko = (a, b, p = .002) => assert.ok(Math.abs(a - b) <= Math.abs(b) * p, `${a} zamiast ${b}`);
const pkt = (x, y) => ({ t: 1, g: [[[x, y]]] }), lin = (...P) => ({ t: 2, g: [P] }), kw = (x, y, a, b = a) => ({ t: 3, g: [[[x, y], [x + a, y], [x + a, y + b], [x, y + b]]] });
/* strefa r wokół obiektów jako wielokąty */
const strefa = (O, r, ile = 4e5) => { const b = S.ramka(O), s = S.siatka([b[0] - r, b[1] - r, b[2] + r, b[3] + r], ile), D = S.odleglosci(s, O, r); return S.kontur(s, D.map(v => r - v)); };
const suma = Z => Z.reduce((a, z) => a + z.m2, 0), PI = Math.PI;

test("bufor punktu, linii i wielokąta ma pole zgodne ze wzorem", () => {
  blisko(suma(strefa([pkt(100, 50)], 500)), PI * 250000);
  blisko(suma(strefa([lin([0, 0], [1000, 0])], 100)), 200000 + PI * 10000);
  blisko(suma(strefa([kw(0, 0, 400)], 100)), 160000 + 4 * 400 * 100 + PI * 10000);
  blisko(suma(strefa([kw(0, 0, 400)], 0)), 160000);
});
test("nakładające się strefy liczą się razem tylko raz, a rozłączne zostają osobno", () => {
  const r = 500, d = 600, wspolne = 2 * r * r * Math.acos(d / 2 / r) - d / 2 * Math.sqrt(4 * r * r - d * d), Z = strefa([pkt(0, 0), pkt(d, 0)], r);
  assert.equal(Z.length, 1); blisko(suma(Z), 2 * PI * r * r - wspolne); assert.equal(strefa([pkt(0, 0), pkt(1500, 0)], r).length, 2);
});
test("odejmowanie zostawia dziurę, a pole i dziura mają przeciwny kierunek", () => {
  const O = [kw(0, 0, 1000)], s = S.siatka([0, 0, 1000, 1000], 4e5), A = S.odleglosci(s, O, 0), B = S.odleglosci(s, [pkt(500, 500)], 200), F = A.map((v, i) => Math.min(-v, B[i] - 200)), Z = S.kontur(s, F);
  assert.equal(Z.length, 1); assert.equal(Z[0].g.length, 2); blisko(Z[0].m2, 1e6 - PI * 40000); assert.ok(S.pole(Z[0].g[0]) > 0 && S.pole(Z[0].g[1]) < 0); blisko(S.pole(Z[0].g[0]) + S.pole(Z[0].g[1]), Z[0].m2, .003);
});
test("pas wykluczony w poprzek obszaru dzieli go na dwa pola", () => {
  const s = S.siatka([0, 0, 1000, 600], 4e5), A = S.odleglosci(s, [kw(0, 0, 1000, 600)], 0), B = S.odleglosci(s, [lin([400, -50], [400, 700])], 50), Z = S.kontur(s, A.map((v, i) => Math.min(-v, B[i] - 50)));
  assert.equal(Z.length, 2); blisko(Z[0].m2, 550 * 600, .004); blisko(Z[1].m2, 350 * 600, .004); assert.equal(S.kontur(s, A.map((v, i) => Math.min(-v, B[i] - 50)), 250000).length, 1);
});
test("wielokąt z dziurą i stykające się wielokąty nie zostawiają szpar", () => {
  const s = S.siatka([-50, -50, 450, 250], 2e5), z = { t: 3, g: [[[0, 0], [200, 0], [200, 200], [0, 200]], [[50, 50], [50, 150], [150, 150], [150, 50]]] }; blisko(suma(S.kontur(s, S.odleglosci(s, [z], 0).map(v => -v))), 30000, .01);
  assert.equal(S.odleglosci(s, [kw(0, 0, 200), kw(200, 0, 200)], 0).filter((v, i) => { const x = s.x0 + i % s.I * s.h, y = s.y0 + Math.floor(i / s.I) * s.h; return x > 5 && x < 395 && y > 5 && y < 195 && v > 0; }).length, 0);
});
test("odległości są takie same z przyspieszeniem i bez niego", () => {
  let z = 7; const los = () => (z = z * 16807 % 2147483647) / 2147483647, O = Array.from({ length: 300 }, (_, i) => i % 3 ? kw(los() * 3000, los() * 3000, 8 + los() * 40) : lin([los() * 3000, los() * 3000], [los() * 3000, los() * 3000])), s = S.siatka([0, 0, 3000, 3000], 6e4), A = S.odleglosci(s, O), B = S.odleglosci(s, O, 40), Q = S.odcinki(O), W = S.maska(s, O);
  for (let i = 0; i < A.length; i += 97) { const x = s.x0 + i % s.I * s.h, y = s.y0 + Math.floor(i / s.I) * s.h; let d = Infinity; for (const o of O) for (const L of o.g) { const P = o.t === 3 ? [...L, L[0]] : L; for (let k = 1; k < P.length; k++) { const [a, b] = [P[k - 1], P[k]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); } } assert.ok(Math.abs(Math.abs(A[i]) - d) < .01); assert.equal(A[i] < 0, !!W[i] && d > 0); assert.equal(B[i] > 40, A[i] > 40); }
  assert.equal(Q.length % 4, 0);
});
test("czyta GeoJSON, KML i GPX", () => {
  const g = S.zPliku(JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", properties: { nazwa: "Pole A" }, geometry: { type: "Polygon", coordinates: [[[19, 52], [19.1, 52], [19.1, 52.1], [19, 52]]] } }, { type: "Feature", properties: {}, geometry: { type: "MultiPoint", coordinates: [[19, 52], [20, 51]] } }, { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [500000, 300000] } }] }));
  assert.deepEqual(g.map(o => [o.t, o.g[0].length, o.n]), [[3, 3, "Pole A"], [1, 1, ""], [1, 1, ""]]);
  const k = S.zPliku(`<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Plik</name><Placemark><name><![CDATA[Słup & 1]]></name><Point><coordinates>19.5,52.1,0</coordinates></Point></Placemark><Placemark><name>Trasa</name><LineString><coordinates>19,52 19.1,52.1,3\n19.2,52</coordinates></LineString></Placemark><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>19,52 19.1,52 19.1,52.1 19,52</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`);
  assert.deepEqual(k.map(o => [o.t, o.g[0].length, o.n]), [[1, 1, "Słup & 1"], [2, 3, "Trasa"], [3, 3, ""]]);
  const x = S.zPliku(`<gpx version="1.1"><wpt lat="52.1" lon="19.3"><name>Start</name></wpt><trk><name>Droga</name><trkseg><trkpt lat="52" lon="19"/><trkpt lat="52.1" lon="19.1"><ele>3</ele></trkpt></trkseg></trk></gpx>`); assert.deepEqual(x.map(o => [o.t, o.g[0].length, o.n]), [[1, 1, "Start"], [2, 2, "Droga"]]);
});
test("link zachowuje obiekty, odległości i zasady", () => {
  const a = { baza: [{ t: 3, g: [[[19.1, 52.2], [19.2, 52.2], [19.2, 52.3]]], r: 0 }, { t: 1, g: [[[19.15, 52.25]]], r: 500 }, { t: 3, g: [], r: 0, kod: "1002052" }], moje: [{ t: 2, g: [[[19.1, 52.2], [19.3, 52.4]]], r: 50 }], bez: [{ id: "bud", r: 700 }], przy: [{ id: "gpz", r: 5000 }], min: 2 }, s = S.doAdresu(a);
  assert.match(s, /^strefy:[\w.,!~-]+$/); assert.deepEqual(S.zAdresu(s), a); assert.equal(S.zAdresu("strefy:-bud,100"), null); assert.equal(S.zAdresu("punkt:19,52"), null);
});
test("okno buforów jest podpięte, a zasady z linku istnieją w obu listach", () => {
  const d = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), st = d("strefy.js"), jest = (f, re) => assert.ok(re.test(d(f)), `${f}: ${re}`);
  jest("side-modules.js", /strefy-model\.js\?v=\d+/); jest("sw.js", /strefy\.js\?v=\d+/); jest("analiza.js", /\["bufory", "Bufory", "bufor"\]/); for (const id of ["bud", "las", "woda", "och", "wn", "drg", "kol"]) assert.ok(new RegExp(`\\b${id}: \\{ n: `).test(st), id); assert.doesNotMatch(st, /bezZnaku|—/);
});
test("każdy rodzaj pomiaru ma symbol, a wyniki prowadzą do istniejących warstw", () => {
  const d = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8"), a = d("analiza.js"), T = JSON.parse(/const TRYBY = (\[\[.*?\]\]),/.exec(a)[1]), ik = d("icons.js") + d("icons/phosphor.svg"), zr = fs.readdirSync(path.join(__dirname, "../docs")).filter(f => f === "index.html" || /\.js$/.test(f) && !/^(analiza|strefy|opowiesci)/.test(f)).map(d).join("\n"), DANE = d("analiza-dane.js"), ids = new Set([...DANE.matchAll(/"((?:x|en|zas|terr|plan)-[a-z0-9-]+|surPrices)"/g)].map(m => m[1]));
  assert.equal(T.length, 6); for (const [, , i] of T) assert.ok(ik.includes(`id="${i}"`) || new RegExp(`[{ ,']${i}'?:`).test(ik), i); assert.ok(ids.size > 20); for (const id of ids) assert.ok(zr.includes(id) || id.startsWith("x-") && new RegExp(`id: ?["']${id.slice(2)}["']`).test(zr) || /^(zas|en|terr)-/.test(id) && new RegExp(`["'\`]${id.replace(/^[a-z]+-/, "")}["'\`]`).test(zr), id);
});
test("nazwa serwisu to polskiatlas.pl, bez starej domeny w treściach", () => {
  const D = path.join(__dirname, "../docs"); for (const f of fs.readdirSync(D).filter(f => /\.(js|html|webmanifest)$/.test(f))) assert.ok(!/mapapolski\.com/.test(fs.readFileSync(path.join(D, f), "utf8")), f);
});
