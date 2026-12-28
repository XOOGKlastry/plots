// Opinie o opowieściach: nazwy liczników mieszczą się w limicie serwera, łapki widać wszędzie, a adres e-mail nie jest wymagany.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const D = path.join(__dirname, "../docs"), czytaj = f => fs.readFileSync(path.join(D, f), "utf8"), KOD = czytaj("opinie.js");
function srodowisko(pam = {}, liczby = null) {
  const w = { addEventListener() {}, setTimeout: f => (w.odl = f, 1), clearTimeout() {}, console, URL, Response, navigator: {}, wyslane: [], localStorage: { getItem: k => pam[k] ?? null, setItem: (k, v) => { pam[k] = v; } }, document: { sl: {}, getElementById: () => ({}), addEventListener(z, f) { this.sl[z] = f; }, querySelectorAll: () => [], visibilityState: "visible" }, sessionStorage: { getItem: () => null, setItem() {} }, fetch: (u, o) => { if (u.endsWith("atlas_opinie")) return Promise.resolve({ ok: !!liczby, status: 404, json: async () => liczby }); w.wyslane.push([u.split("/").pop(), JSON.parse(o.body)]); return Promise.resolve({ ok: true }); } };
  w.window = w; vm.runInNewContext(KOD, w); return w;
}
const OP = { id: "nazwy-na-chwile", title: "Nazwy na chwilę", steps: [{ title: "Żółć i łąka, czyli dwie bardzo długie nazwy" }, { title: "Koniec" }] };
test("nazwa licznika pasuje do wzorca serwera i zachowuje opowieść oraz numer kroku", () => {
  const { Opinie: O } = srodowisko(); for (const co of ["tak", "nie", "tak-", "nie-", "ocena5", "ocena5-"]) for (const nr of [0, 7, 112]) { const z = O.licznik(co, "x".repeat(22), nr, OP.steps[0].title); assert.match(z, /^[a-z0-9:_.-]{1,48}$/); assert.ok(z.startsWith(`pa.${co}:${"x".repeat(22)}${nr ? ":" + nr : ""}`), z); }
  assert.equal(O.licznik("tak", "gorlice", 2, "Huzarzy bez koni"), "pa.tak:gorlice:2.huzarzy-bez-koni"); assert.equal(O.slug("Żółć i Łąka!"), "zolc-i-laka");
});
test("gwiazdki są tylko na ekranie końca opowieści, łapki i zgłoszenie przy każdym", () => {
  const { Opinie: O } = srodowisko(), a = O.rzad(OP, 0), b = O.rzad(OP, 1); for (const h of [a, b]) assert.doesNotMatch(h, /oc-gw/); const k = O.koniec(OP); assert.match(k, /Oceń opowieść/); assert.equal(k.match(/data-oc="gw"/g).length, 5); for (const h of [a, b]) { assert.match(h, /data-oc="1"[^>]*aria-label/); assert.match(h, /data-oc="-1"[^>]*aria-label/); assert.match(h, /Zgłoś błąd/); }
});
test("głos liczy się raz, a zmiana zdania cofa poprzedni", async () => {
  const pam = {}, w = srodowisko(pam); w.Opinie.rzad(OP, 1); const r = { querySelectorAll: () => [], querySelector: () => null }, kl = v => w.document.sl.click({ target: { closest: () => ({ dataset: { oc: String(v) }, parentElement: r }) }, stopPropagation() {} });
  kl(1); kl(-1); kl(1); w.odl(); await 0; assert.deepEqual(w.wyslane.map(q => q[1].p_zdarzenia.map(z => z.z)), [["pa.tak:nazwy-na-chwile:2.koniec"]]); w.odl(); assert.equal(w.wyslane.length, 1); kl(-1); w.odl(); assert.deepEqual(w.wyslane[1][1].p_zdarzenia.map(z => z.z), ["pa.tak-:nazwy-na-chwile:2.koniec", "pa.nie:nazwy-na-chwile:2.koniec"]);
  const w2 = srodowisko(pam); assert.match(w2.Opinie.rzad(OP, 1), /data-oc="-1" aria-pressed="true"/);
});
test("opinie są podpięte do opowieści, a e-mail jest nieobowiązkowy", () => {
  for (const [f, re] of [["opowiesci.js", /window\.Opinie\?\.rzad\(st, idx\)/], ["side-modules.js", /\["opinie\.js\?v=\d+", "Opinie"\]/], ["sw.js", /opinie\.js\?v=\d+/], ["opinie.js", /Twój e-mail <small>\(nieobowiązkowo\)/], ["opinie.js", /navigator\.webdriver \? Promise/]]) assert.ok(re.test(czytaj(f)), `${f}: ${re}`);
});
const LICZBY = { "pa.tak:nazwy-na-chwile:1.zolc-i-laka-czyli": 12, "pa.nie:nazwy-na-chwile:1.zolc-i-laka-czyli": 2, "pa.tak:nazwy-na-chwile:2.koniec": 3, "pa.ocena5:nazwy-na-chwile": 3, "pa.ocena4:nazwy-na-chwile": 1, "pa.tak:gorlice:2.huzarzy": 1, "cos innego": 9 };
test("sumy głosów widać przy łapkach i na karcie, a własny głos dolicza się od razu", async () => {
  const w = srodowisko({}, LICZBY), O = w.Opinie; assert.match(O.znaczek("nazwy-na-chwile"), /data-oc-id="nazwy-na-chwile" hidden/); await O.sumy();
  const a = O.rzad(OP, 0), b = O.rzad(OP, 1); assert.match(a, /<span class="oc-n">12<\/span>/); assert.match(a, /<span class="oc-n">2<\/span>/); assert.match(O.koniec(OP), /średnia 4,8 · 4 oceny/); assert.match(b, /<span class="oc-n">3<\/span>/);
  assert.match(O.znaczek("nazwy-na-chwile"), /4,8 \(4\)[\s\S]*15/); assert.equal(O.znaczek("nieznana"), ""); assert.ok(O.wynik("nazwy-na-chwile") > O.wynik("gorlice")); assert.equal(O.wynik("nieznana"), null);
  const r = { querySelectorAll: () => [], querySelector: () => null }; w.document.sl.click({ target: { closest: () => ({ dataset: { oc: "1" }, parentElement: r }) }, stopPropagation() {} }); assert.match(O.rzad(OP, 1), /<span class="oc-n">4<\/span>/);
});
test("bez funkcji liczącej na serwerze opinie działają jak dawniej, bez liczb", async () => {
  const { Opinie: O } = srodowisko(); assert.equal(await O.sumy(), null); assert.match(O.rzad(OP, 0), /<span class="oc-n"><\/span>/); assert.doesNotMatch(O.rzad(OP, 1), /średnia/);
});
