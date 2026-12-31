/* Rzeźba terenu z usługi WMTS GUGiK: przeliczanie na PL-1992, podkład „Rzeźba” w opowieściach i przejście z opowieści do warstwy. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), O = czytaj("opowiesci.js");
const WZOR = [[14.2, 53.9, 184816.095112406, 681281.286415308], [19, 52, 500000, 459309.20940161], [24.1, 50.8, 859197.900899188, 338298.948538919], [22.3, 49.1, 740795.555427351, 142184.284815161], [16.6415, 50.574, 333053.370371309, 303427.258819741]];
const w = {}; vm.runInNewContext(czytaj("cieniowanie.js"), { window: w, Math, Map, console });
test("stopnie na PL-1992: punkty kontrolne", () => {
  /* wzorzec z PROJ (EPSG:4326 → EPSG:2180) */
  for (const [lon, lat, e, n] of WZOR) { const [E, N] = w.CIENIOWANIE.pl1992(lon, lat); assert.ok(Math.hypot(E - e, N - n) < .5, `${lon},${lat}: ${E},${N}`); }
});
test("poziom usługi pasuje do przybliżenia i nie przekracza ostatniego", () => { assert.equal(w.CIENIOWANIE.poziom(19, 52), 12); let p = -1; for (let z = 5; z < 19; z++) { const q = w.CIENIOWANIE.poziom(z, 52); assert.ok(q >= p); p = q; } });
test("rzeźba jest podkładem w opowieściach i ma przejście do warstwy", () => {
  assert.match(O, /function unlayers\(\) \{ lotyOff\(\)/); // po wyjściu nie zostaje zdjęcie z opowieści
  assert.match(O, /v: "nmt", n: "Rzeźba"/); assert.match(O, /data-op-rzezba/); assert.match(O, /ExtraLayers\?\.show\("cieniowanie"\)/);
  for (const f of ["opowiesci.js", "opowiesci-dziesiate.js", "opowiesci-szesnaste.js"]) assert.doesNotMatch(czytaj(f), /[,{] lidar: (?!\["2026 Twierdza)/);
  const h = czytaj("index.html"); assert.ok(h.indexOf("cieniowanie.js") < h.indexOf('src="extra-layers.js?v=4"')); assert.match(czytaj("sw.js"), /"cieniowanie\.js"/);
});
test("pasek podkładów zawija się w wiersze", () => assert.match(O, /\.op-pk\{[^}]*flex-wrap:wrap/));
