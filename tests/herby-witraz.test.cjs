/* Witraż z herbów gmin: kafle PMTiles i lista gmin bez herbu. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const docs = path.join(__dirname, "..", "docs");
test("kafle herbów: poprawny plik PMTiles z webp, z5–z9", () => {
  const b = fs.readFileSync(path.join(docs, "data/herby/herby.pmtiles")); assert.equal(b.subarray(0, 7).toString(), "PMTiles"); assert.equal(b[7], 3); assert.deepEqual([b[99], b[100], b[101]], [4, 5, 9]);
  const dir = zlib.gunzipSync(b.subarray(127, 127 + Number(b.readBigUInt64LE(16)))); assert.ok(dir.length > 500);
  const d = Number(b.readBigUInt64LE(56)), n = Number(b.readBigUInt64LE(64)); assert.equal(b.length, d + n); assert.equal(b.subarray(d + 8, d + 12).toString(), "WEBP");
});
test("gminy bez herbu: tylko te, których nie ma w spisie herbów, i warstwa w aplikacji", () => {
  const e = JSON.parse(fs.readFileSync(path.join(docs, "data/municipality-crests.json"))).entries, F = JSON.parse(fs.readFileSync(path.join(docs, "data/herby/bez-herbu.geojson"))).features;
  assert.ok(F.length > 60 && F.length < 130, F.length); assert.equal(F.filter(f => e[f.properties.k]).length, 0);
  const w = fs.readFileSync(path.join(docs, "warstwy-miejsca.js"), "utf8"); assert.match(w, /rtiles: "data\/herby\/herby\.pmtiles"/); assert.match(fs.readFileSync(path.join(docs, "extra-layers.js"), "utf8"), /L\.rtiles \? "raster"/);
});
test("kafle herbów są w repozytorium mimo reguły *.pmtiles w .gitignore", () => {
  const o = require("child_process").execFileSync("git", ["ls-files", "docs/data/herby/herby.pmtiles"], { cwd: path.join(__dirname, ".."), encoding: "utf8" }); assert.match(o, /herby\.pmtiles/);
});
test("herby spoza kafli wczytują się z Commons: Świerklaniec i reszta czekających", () => {
  const e = JSON.parse(fs.readFileSync(path.join(docs, "data/municipality-crests.json"))).entries, C = JSON.parse(fs.readFileSync(path.join(docs, "data/herby/czeka.json")));
  for (const [k, x, y, r, f] of C) { assert.ok(e[k], k); assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55 && r > 3, k); assert.match(f, /^[0-9a-f]\/[0-9a-f]{2}\/./); }
  const w = fs.readFileSync(path.join(docs, "warstwy-miejsca.js"), "utf8"); assert.match(w, /HERBY_DOCIAG\?\.toggle/); assert.match(fs.readFileSync(path.join(docs, "index.html"), "utf8"), /herby-dociag\.js/);
});
