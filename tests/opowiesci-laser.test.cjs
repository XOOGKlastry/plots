/* Laser (rzeźba terenu GUGiK) w opowieściach: każde miejsce z rejestru ma gotowy obraz, a pasek podkładów zawija się zamiast przewijać. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const docs = path.join(__dirname, "..", "docs"), O = fs.readFileSync(path.join(docs, "opowiesci.js"), "utf8");
test("rejestr laserów zgadza się z obrazami w data/opowiesci/laser", () => {
  const L = [...O.match(/const LASERY = \{(.*?)\};/)[1].matchAll(/(\w+): \[([\d.]+), ([\d.]+), ([\d.]+)\]/g)];
  assert.ok(L.length >= 20); for (const [, k, x, y] of L) { assert.ok(+x > 14 && +x < 24.2 && +y > 49 && +y < 55, k); assert.ok(fs.statSync(path.join(docs, "data/opowiesci/laser", k + ".webp")).size > 40000, k); }
  assert.equal(fs.readdirSync(path.join(docs, "data/opowiesci/laser")).length, L.length);
});
test("pasek podkładów zawija się w wiersze", () => assert.match(O, /\.op-pk\{[^}]*flex-wrap:wrap/));
