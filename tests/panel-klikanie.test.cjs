/* Wpisy warstw są przenoszone między grupami (layer-regroup.js), więc kliknięć w legendach
   ma słuchać cały #layerPanel albo sam przycisk, nigdy grupa, w której wpis powstał. */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const docs = path.join(__dirname, "../docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8");
test("przełączniki w legendach działają po przeniesieniu warstwy do innej grupy", () => {
  assert.match(czytaj("zasoby.js"), /getElementById\("layerPanel"\)\?\.addEventListener\("click"/);
  assert.match(czytaj("terrain.js"), /getElementById\("layerPanel"\) \|\| panel\)\.addEventListener\("click"/);
  for (const f of fs.readdirSync(docs).filter(f => f.endsWith(".js"))) {
    const t = czytaj(f), grupy = [...t.matchAll(/(?:const|let)\s+(\w+)\s*=\s*document\.getElementById\((?:"\w+Layers"|boxId)\)/g)].map(m => m[1]);
    for (const g of new Set(grupy)) assert.doesNotMatch(t, new RegExp(`\\b${g}\\.addEventListener\\("(click|input)"`), `${f}: ${g} słucha tylko starej grupy`);
  }
});
