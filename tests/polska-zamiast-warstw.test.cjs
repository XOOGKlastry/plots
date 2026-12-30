"use strict";
/* Dane całych gmin mieszkają w zakładce Polska, nie w osobnych warstwach. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), C = f => fs.readFileSync(path.join(docs, f), "utf8");
test("łazienki i drzewa przy drogach są wskaźnikami, nie warstwami", () => {
  for (const f of ["warstwy-miejsca.js", "warstwy-odkrycia.js", "layer-regroup.js", "kamerdyner-model.js", "opowiesci-warstwy.js", "opowiesci-miejsca.js"]) assert.ok(!/x-lazienki|x-drzewa-drogi|W\("lazienki"|id: "drzewa-drogi"/.test(C(f)), f);
  const J = f => { const V = JSON.parse(C(`data/${f}.json`)).variables; return Array.isArray(V) ? V.map(v => v.key) : Object.keys(V); }, W = new Set([...J("gus-energia"), ...J("wskazniki-inne")]);
  const w = { window: {} }; vm.runInNewContext(C("opowiesci-warstwy.js"), w); const O = w.window.OPOWIESCI_WARSTWY;
  const klucze = JSON.stringify(O.T).match(/polska:[\w]+/g).map(q => q.slice(7)); assert.ok(klucze.length >= 9); for (const k of klucze) assert.ok(W.has(k), k);
  const q = O.dla("slawojka", "Łazienka jak luksus"); assert.equal(q.stat, "mieszk_lazienka_proc"); assert.equal(q.id, undefined); assert.equal(O.dla("slawojka", "Generał od wygódek"), null); assert.equal(O.dla("aleje", "Kłodzko przed wszystkimi").stat, "drzewa_drogi_m_km2");
  const m = C("opowiesci-miejsca.js"), i = m.indexOf("const WSK = {"), S = m.slice(i, m.indexOf("};", i)); for (const [, k] of S.matchAll(/(\w+): "/g)) assert.ok(W.has(k), k);
});
test("asystent odsyła do wskaźnika", () => {
  const K = require("../docs/kamerdyner-model.js"), D = [{ key: "mieszk_lazienka_proc", label: "Mieszkania z łazienką" }, { key: "drzewa_drogi_m_km2", label: "Drzewa przy drogach" }];
  assert.equal(K.metric("mieszkania bez łazienki", D)[0].key, "mieszk_lazienka_proc"); assert.equal(K.metric("gdzie są aleje", D)[0].key, "drzewa_drogi_m_km2");
});
