"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const D = path.join(__dirname, "../docs/"), W = JSON.parse(fs.readFileSync(D + "data/podklady/wycinki.json", "utf8")), K = Object.keys(W).filter(k => W[k]); // 0 = sprawdzone, że dawny arkusz jest w tym miejscu pusty
const src = fs.readFileSync(D + "opowiesci.js", "utf8");
test("każdy wycinek ma plik, miniaturę i kadr wokół swojego miejsca", () => {
  assert.ok(K.length > 1500, `wycinków: ${K.length}`);
  for (const k of K) {
    const [f, z, d, w, g] = W[k], [x, y] = k.split("|")[1].split(",").map(Number);
    assert.ok(z < x && x < w && d < y && y < g, k);
    const s = fs.statSync(`${D}img/podklady/${f}.webp`).size; assert.ok(s > 1500 && s < 1200000, `${k}: ${s} B`);
    assert.ok(fs.existsSync(`${D}img/podklady/m/${f}.webp`), `miniatura ${k}`);
  }
});
test("nie ma plików bez wpisu, a całość mieści się na stronie", () => {
  const maja = new Set(K.map(k => W[k][0] + ".webp")), L = fs.readdirSync(D + "img/podklady").filter(f => f.endsWith(".webp"));
  assert.deepEqual(L.filter(f => !maja.has(f)), []);
  assert.ok(L.reduce((a, f) => a + fs.statSync(D + "img/podklady/" + f).size, 0) < 420e6);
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
