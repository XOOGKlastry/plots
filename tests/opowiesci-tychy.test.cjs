/* Tychy od A do Z: wyróżniona opowieść w widoku tematycznym. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), jest = f => fs.existsSync(path.join(docs, f)), src = czytaj("opowiesci-tychy.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w });
const [S] = w.OPOWIESCI_TYCHY({ esc: String }, { seria: () => (title, k) => ({ title, k }), W: "wiki" }), FOTO = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto, GAL = JSON.parse(czytaj("data/opowiesci/gal/tychy.json"));
test("Tychy wyróżnione przed działami tylko przy sortowaniu tematycznym", () => {
  assert.match(O, /const NA_GORZE = "tychy"/); assert.match(O, /const KOLEJ = \["tychy"/); assert.match(O, /mapami\.<\/p>\$\{groups \? baner\(pos\) : ""\}/); const B = O.slice(O.indexOf("function baner(pos)"), O.indexOf("</section>`; }")); assert.doesNotMatch(B, /op-roz|krok(i|ów)|Czytaj dalej,/, "baner bez rozdziałów i liczenia kroków"); assert.match(czytaj("side-modules.js"), /opowiesci-tychy\.js/);
  assert.equal(S.id, "tychy"); assert.ok(S.title.length <= 23); assert.ok(jest("img/opowiesci/tychy.webp")); assert.ok(!/"tychy"/.test(czytaj("opowiesci-szoste.js")));
});
test("kroki: rozdziały po kolei, krótkie teksty, punkty w Polsce, zdjęcia z autorem", () => {
  assert.ok(S.steps.length >= 50); const R = S.steps.map(k => k.rozdz), bez = R.filter((r, i) => r !== R[i - 1]); assert.equal(new Set(bez).size, bez.length, "rozdział jest jednym ciągiem"); assert.ok(bez.length >= 10);
  assert.equal(new Set(S.steps.map(k => k.title)).size, S.steps.length);
  for (const { title, k } of S.steps) { assert.ok(k.t.length < 420, `${title}: ${k.t.length}`); assert.ok(k.s, title); for (const [x, y] of k.x || []) assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, title);
    for (const f of [k.f, k.f2?.[0]].filter(Boolean)) assert.ok(FOTO[f]?.[0] && FOTO[f][1] && FOTO[f][2], `${title}: ${f}`); for (const z of [k.im, ...(k.im2 || [])].filter(Boolean)) assert.ok(jest(`img/tychy/${z[0]}.webp`), z[0]);
    for (const q of [].concat(k.sym || [])) for (const [u] of q.kadry || []) assert.ok(jest(u + ".webp"), u); }
  for (const [t, L] of Object.entries(GAL)) { assert.ok(S.steps.some(k => k.title === t), t); assert.ok(L.length <= 5, t); for (const z of L) assert.ok(z.length === 4 && z.every(Boolean), z[0]); }
});
test("w opowieściach i warstwach piszemy lidar", () => { assert.ok(!/—/.test(src)); for (const f of fs.readdirSync(docs).filter(f => /^(opowiesci.*|extra-layers|cieniowanie)\.js$/.test(f))) assert.doesNotMatch(czytaj(f).replace(/laser: "lidar"/, ""), /\blaser(?!ow\w* wyci|em wyci)/i, f); });
test("rosnące miasto: każda bryła ma okres i poprawny kształt", () => { const B = JSON.parse(czytaj("data/opowiesci/tychy_bryly.json")); assert.ok(B.length > 2000);
  for (const [okres, wys, ...xy] of B) { assert.ok(Number.isInteger(okres) && okres >= 1 && okres <= 9, "okres " + okres); assert.ok(wys > 0 && wys <= 80, "wysokość " + wys); assert.ok(xy.length >= 6 && xy.length % 2 === 0 && xy.every(Number.isInteger)); } });
test("opowieść jest lekka: pokazuje się bez danych gmin, bo z nich nie korzysta; inne nadal na nie czekają", () => {
  assert.ok(S.lekka); assert.match(src, /const \{ esc \} = ctx, /); assert.doesNotMatch(src, /ctx\.|\bfill:/);
  assert.match(O, /if \(!lekka\(id\) && !await dane\(\)\) return;/); assert.match(O, /if \(!lekka\(id\)\) \{ if \(!Z\.geo && !await dane\(\)\) return;/); assert.match(O, /data: Z\.geo \|\| \{ type: "FeatureCollection", features: \[\] \}/);
});
test("rosnące miasto uwzględnia domy sprzed budowy: stoją od początku na dawnej mapie, a przyszłe bloki są wtedy niewidoczne", () => {
  const q = S.steps.find(k => k.title === "Miasto, które wyrosło").k.sym, B = JSON.parse(czytaj("data/opowiesci/tychy_stare.json")), SYM = czytaj("opowiesci-symulacje.js");
  assert.equal(q.stare, "data/opowiesci/tychy_stare.json"); assert.ok(q.dawna && q.przed.length === 4); assert.ok(B.length > 1000);
  for (const [znika, wys, ...xy] of B) { assert.ok(Number.isInteger(znika) && znika >= 0 && znika <= q.okresy.length); assert.ok(wys > 0 && wys <= 20); assert.ok(xy.length >= 6 && xy.length % 2 === 0 && xy.every(Number.isInteger)); }
  assert.ok(B.some(b => b[0] === 0) && B.some(b => b[0] > 0)); assert.match(SYM, /pokazB\("op-s-3" \+ o, koniec \|\| t >= W && o <= i\)/); assert.match(czytaj("opowiesci.js"), /OPOWIESCI_SYM\?\.\(\{ map, dawneKafle,/);
  assert.equal(S.steps[1].title, "Te adresy już tu były");
});
