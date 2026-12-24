/* Seria dziewiętnasta: tysiąc lat granic i zasiedlanie ziem zachodnich. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), src = czytaj("opowiesci-dziewietnaste.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w, Math, Object, String, Number, Date, Map, Set, Promise, encodeURIComponent });
const D = w.OPOWIESCI_DZIEJE, L = w.OPOWIESCI_DZIEWIETNASTE({ esc: String, nf: String, gmName: String, values: () => new Map(), json: async () => null }, { seria: () => (title, k) => ({ title, k }) });
const d = JSON.parse(czytaj("data/opowiesci/dzieje.json")), z = JSON.parse(czytaj("data/opowiesci/zachod.json")), kod = (g, y) => D.kod(d.d[d.g[g]], y);
test("seria dziewiętnasta: dwie opowieści z okładkami, krótkimi tytułami i własnymi identyfikatorami", () => {
  assert.equal(L.length, 2); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-dziewietnaste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(s.okl, s.id); assert.ok(!inne.includes(`S("${s.id}"`), s.id); assert.ok(O.includes(`"${s.id}"`), s.id); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); assert.ok(s.steps[0].rozdz); }
  assert.ok(!/—/.test(src)); assert.ok(!/laser/i.test(src)); assert.match(czytaj("side-modules.js"), /opowiesci-dziewietnaste\.js/);
});
test("seria dziewiętnasta: zdjęcie z autorem, źródło i galeria w każdym kroku", () => {
  const foto = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto;
  for (const s of L) { const G = JSON.parse(czytaj(`data/opowiesci/gal/${s.id}.json`)), t = new Set(s.steps.map(k => k.title)); for (const g of Object.keys(G)) assert.ok(t.has(g), g);
    for (const { title, k } of s.steps) { assert.ok(foto[k.f]?.[1] && foto[k.f][2], title); assert.ok(k.s && k.t.length < 420, title); assert.ok(k.dod || k.sym, title); assert.ok((G[title] || []).length <= 5 && !(G[title] || []).some(q => q[0] === foto[k.f][0]), title); } }
});
test("dzieje: sceny idą w czasie, a flagi mają znane kody", () => {
  for (const s of L) for (const { title, k } of s.steps) for (const q of [].concat(k.sym || []).filter(q => q.typ === "dzieje")) {
    const lata = q.k.map(x => x[0]).filter(Number.isFinite); assert.deepEqual([...lata], [...lata].sort((a, b) => a - b), title);
    for (const x of q.k) { assert.ok(Number.isFinite(x[2]?.r ?? x[0]), `${title}: rok mapy`); for (const [f, lon, lat] of x[2]?.flagi || []) { assert.ok(f[0] === "@" || D.kto[f], `${title}: ${f}`); assert.ok(lon > 11 && lon < 39 && lat > 43 && lat < 58, title); } }
  }
});
test("dzieje: przynależność znanych miast w przełomowych latach", () => {
  const G = { Szczecin: "3262011", Gdansk: "2261011", Krakow: "1261011", Poznan: "3064011", Wroclaw: "0264011", Olsztyn: "2862011", Bialystok: "2061011" };
  for (const [m, r, k] of [["Szczecin", 1121, "P"], ["Szczecin", 1700, "S"], ["Szczecin", 1930, "N"], ["Szczecin", 1950, "P"], ["Gdansk", 1400, "K"], ["Gdansk", 1500, "P"], ["Gdansk", 1930, "F"], ["Krakow", 1000, "P"], ["Krakow", 1900, "A"], ["Krakow", 1942, "g"], ["Poznan", 1850, "R"], ["Poznan", 1942, "w"], ["Wroclaw", 1000, "P"], ["Wroclaw", 1400, "C"], ["Wroclaw", 1700, "H"], ["Olsztyn", 1500, "P"], ["Olsztyn", 1800, "R"], ["Bialystok", 1900, "Q"], ["Bialystok", 1930, "P"]]) assert.equal(kod(G[m], r), k, `${m} ${r}`);
  for (const [m, i] of Object.entries(G)) assert.equal(kod(i, 2026), "P", m);
  assert.ok(Object.keys(d.g).length > 2400); const uzyte = new Set(d.d.join("").replace(/\d/g, "")); for (const q of uzyte) assert.ok(D.kto[q], q);
  assert.equal(D.lata("966C1003P1010C2000P", 2026), 7 + 27);
});
test("zachód: języki, plebiscyty i pochodzenie mieszkańców mieszczą się w stu procentach", () => {
  for (const v of [...Object.values(z.j), ...Object.values(z.p)]) assert.ok(v >= 0 && v <= 100, v);
  for (const [n, a, b, c] of z.w) assert.ok(a >= 0 && b >= 0 && c >= 0 && a + b + c <= 100.2, n); for (const i of Object.values(z.a)) assert.ok(z.w[i], i);
  assert.equal(z.p["2862011"], 2); assert.equal(z.p["2814042"], 13.3); // Olsztyn i dawny powiat olsztyński
});
test("nazwy: tysiące miejscowości z nazwą niemiecką i dzisiejszą, a trzy sceny pokazują właściwe pola", () => {
  const N = JSON.parse(czytaj("data/opowiesci/nazwy.json")), para = (n, d) => N.p.some(q => q[2] === n && q[3] === d); assert.ok(N.p.length > 10000);
  for (const [x, y, n, d, r, g] of N.p) { assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, n); assert.ok(n && d && n !== d, n); assert.ok(r >= 0 && r <= 3); assert.ok(z.a[N.g[g]] !== undefined, n); }
  for (const [n, d] of [["Szczecin", "Stettin"], ["Wrocław", "Breslau"], ["Kętrzyn", "Rastenburg"], ["Nidzica", "Neidenburg"], ["Pisz", "Johannisburg"], ["Lubsko", "Sommerfeld"]]) assert.ok(para(n, d), n);
  assert.equal(N.p.find(q => q[2] === "Giżycko")[6], "Lec"); const po = N.p.filter(q => q[6]); assert.ok(po.length > 100, po.length); for (const q of po) { assert.ok(q[6] !== q[2] && q[6] !== q[3], q[2]); assert.match(q[6], /^[A-ZŁŚŻŹĆ]/, q[2]); }
  assert.equal(N.o.type, "MultiPolygon");
  const k = L.flatMap(s => s.steps).find(k => [].concat(k.k.sym || []).some(q => q.nazwy)); assert.deepEqual([...[].concat(k.k.sym).find(q => q.nazwy).k.map(q => q[2].pole)], ["d", "w", "n"]);
});
test("mapa dawnych nazw: warstwa, trzy przyciski, wyszukiwarka, wejście z opowieści i własny adres", () => {
  const m = czytaj("nazwy-mapa.js"), e = czytaj("extra-layers.js"), okno = {}; assert.match(czytaj("index.html"), /nazwy-mapa\.js\?v=\d+/); assert.match(czytaj("sw.js"), /nazwy-mapa\.js\?v=\d+/);
  assert.match(e, /id: "dawne-nazwy", box: "curioLayers"/); assert.match(e, /NazwyMapa\?\.przelacz\(on\)/); assert.match(m, /data-p=/); assert.match(m, /type="search"/); assert.ok(!/—/.test(m)); assert.doesNotMatch(m, /flyTo/); // flyTo z marginesem przesuwa potem mapę opowieści
  assert.equal(L.find(s => s.id === "zachod").steps.filter(k => k.k.mapaNazw).length, 2); assert.match(O, /data-nazwy-mapa/);
  for (const f of ["app.js", "kamerdyner.js"]) assert.match(czytaj(f), /nazwy-on/, f); assert.equal(czytaj("atlas-shell.js").match(/NazwyMapa/g).length >= 2, true);
  new Function("window", "location", "document", czytaj("adres.js"))(okno, { search: "" }, undefined); const { nowy } = okno.Adres;
  assert.equal(nowy("?nazwy=1", {}), ""); assert.equal(nowy("?q=2477011", { nazwy: true, gmina: "2477011" }), "?nazwy=1"); assert.equal(nowy("?nazwy=1", { czeka: new Set(["nazwy"]) }), "?nazwy=1");
});
