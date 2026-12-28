"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), K = path.join(docs, "data/warstwy-gminy");
const D = Object.fromEntries(fs.readdirSync(K).map(f => [f.slice(0, 2), JSON.parse(fs.readFileSync(path.join(K, f), "utf8"))]));
test("spis warstw w gminach: 16 województw, wszystkie gminy z nazwą i poprawne numery warstw", () => {
  assert.equal(Object.keys(D).length, 16); let gm = 0; const w0 = JSON.stringify(D["02"].w);
  for (const [w, d] of Object.entries(D)) { assert.equal(JSON.stringify(d.w), w0, w); assert.equal(d.w.length, d.u.length); assert.equal(new Set(d.w).size, d.w.length);
    for (const [g, l] of Object.entries(d.g)) { gm++; assert.ok(g.startsWith(w) && g.length === 7 && d.n[g], g); assert.equal(l.length % 2, 0, g); for (let i = 0; i < l.length; i += 2) assert.ok(d.w[l[i]] && (l[i + 1] === -1 || l[i + 1] > 0), g); } }
  assert.equal(gm, 2479);
});
test("liczby zgadzają się z mapą: murale w Tychach i w całej Polsce", () => {
  const m = D["24"].w.indexOf("x-murale"), ile = (d, g) => { const l = d.g[g]; for (let i = 0; i < l.length; i += 2) if (l[i] === m) return l[i + 1]; return 0; };
  assert.equal(ile(D["24"], "2477011"), 9); let s = 0; for (const d of Object.values(D)) for (const g in d.g) s += ile(d, g);
  const F = JSON.parse(R("data/miejsca/murale.geojson")).features.length; assert.ok(s > F * .97 && s <= F, `${s} z ${F}`);
});
test("panel warstw wczytuje podpowiedź, a połysk słucha wyłączonych animacji", () => {
  assert.match(R("index.html"), /warstwy-w-gminie\.js\?v=\d+/); assert.match(R("sw.js"), /"warstwy-w-gminie\.js\?v=\d+"/);
  const css = R("map-polish.css"); assert.match(css, /\.wg-polysk/); assert.match(css, /body\.no-anim[^{]*wg-/); assert.match(css, /prefers-reduced-motion/);
});
test("napisy podpowiedzi są po angielsku", () => {
  const E = JSON.parse(R("data/en/ui.json")); for (const k of ["{} w tej gminie", "Jest w tej gminie", "Brak w tej gminie", "Coś ciekawego jest w {} warstwach", "Ukryj puste", "Pokaż wszystkie", "Pokaż na mapie gminy"]) assert.ok(E[k], k);
});
