"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const D = path.join(__dirname, "../docs/"), W = JSON.parse(fs.readFileSync(D + "data/podklady/wycinki.json", "utf8")), K = Object.keys(W).filter(k => W[k]); // 0 = sprawdzone, że dawny arkusz jest w tym miejscu pusty
const src = fs.readFileSync(D + "opowiesci.js", "utf8");
test("każdy wycinek ma miniaturę, skrót treści i kadr wokół swojego miejsca", () => {
  assert.ok(K.length > 2200, `wycinków: ${K.length}`);
  for (const k of K) {
    const [f, z, d, w, g, brzeg, skrot] = W[k], [x, y] = k.split("|")[1].split(",").map(Number);
    assert.ok(z < x && x < w && d < y && y < g, k); assert.ok(brzeg === 0 || brzeg === 1, k); assert.match(String(skrot), /^[0-9a-f]{5}$/, k);
    assert.ok(fs.existsSync(`${D}img/podklady/m/${f}.webp`), `miniatura ${k}`);
  }
});
test("duże obrazki leżą w magazynie, a w repozytorium są same miniatury", () => {
  assert.deepEqual(fs.readdirSync(D + "img/podklady").filter(f => f.endsWith(".webp")), []);
  const maja = new Set(K.map(k => W[k][0] + ".webp")); assert.deepEqual(fs.readdirSync(D + "img/podklady/m").filter(f => !maja.has(f)), []);
  assert.doesNotMatch(src, /img\/podklady\/\$\{q\[0\]\}/);
});
test("są wszystkie rodzaje podkładów: dzisiejsze i dawne zdjęcia, Warszawa, rzeźba, dawne mapy", () => {
  for (const r of [/^orto\|/, /^orto:\d{4}\|/, /^waw:\d{4}\|/, /^nmt\|/, /^zmtb_1940\|/, /^zwig_1935\|/, /^o25b_1935\|/]) assert.ok(K.some(k => r.test(k)), String(r));
});
test("opowieści biorą wycinek przed siecią, a biały kafel nie zasłania obrazu", () => {
  assert.match(src, /data\/podklady\/wycinki\.json/);
  assert.match(src, /const wy = wyciety\(v, p\.at\); if \(wy\) map\.addSource\(lotId\(v\), zWycinka\(wy\)\)/);
  assert.match(src, /zyweOrto\(p\.at\)\.then/);
  assert.match(fs.readFileSync(D + "ortofoto-rocznik.js", "utf8"), /returned a blank image/);
});
test("wycinek z magazynu: adres ze skrótem treści, dwie powtórki po odmowie, przerwanie bez powtórek", async () => {
  const a = src.indexOf("const wycUrl = "), b = src.indexOf("  const wyciety = ", a); assert.ok(a > 0 && b > a);
  let prot = null, ile = 0, odp = []; const adresy = [], ctx = vm.createContext({ window: { PLOTS_CONFIG: { KAFLE_URL: "https://x.example/kafle" } }, maplibregl: { addProtocol: (n, f) => { ile++; assert.equal(n, "wyc"); prot = f; } }, setTimeout: f => setTimeout(f, 0), Error, fetch: async u => { adresy.push(u); const s = odp.shift(); if (s === "zerwane") throw Error("sieć"); return { ok: s === 200, status: s, arrayBuffer: async () => "dane" }; } });
  vm.runInContext("let wycGotowe=false;" + src.slice(a, b) + "this.u=wycUrl;", ctx);
  assert.equal(ctx.u(["orto-1", 0, 0, 0, 0, 0, "ab12c"]), "wyc://orto-1.webp?ab12c"); ctx.u(["b"]); assert.equal(ile, 1);
  const s = { signal: { aborted: false } }, r = { url: "wyc://orto-1.webp?ab12c" };
  odp = [429, "zerwane", 200]; assert.equal((await prot(r, s)).data, "dane"); assert.deepEqual([...new Set(adresy)], ["https://x.example/kafle/podklady/orto-1.webp?ab12c"]); assert.equal(adresy.length, 3);
  adresy.length = 0; odp = [429, 429, 429, 200]; await assert.rejects(prot(r, s), /429/); assert.equal(adresy.length, 3);
  adresy.length = 0; odp = ["zerwane", 200]; await assert.rejects(prot(r, { signal: { aborted: true } })); assert.equal(adresy.length, 1);
});
