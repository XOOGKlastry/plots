/* Witraż z herbów gmin: kafle PMTiles i lista gmin bez herbu. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const docs = path.join(__dirname, "..", "docs");
test("kafle herbów: poprawny plik PMTiles z webp, z4–z9", () => {
  const b = fs.readFileSync(path.join(docs, "data/herby/herby.pmtiles")); assert.equal(b.subarray(0, 7).toString(), "PMTiles"); assert.equal(b[7], 3); assert.deepEqual([b[99], b[100], b[101]], [4, 4, 9]);
  const dir = zlib.gunzipSync(b.subarray(127, 127 + Number(b.readBigUInt64LE(16)))); assert.ok(dir.length > 500);
  const d = Number(b.readBigUInt64LE(56)), n = Number(b.readBigUInt64LE(64)); assert.equal(b.length, d + n); assert.equal(b.subarray(d + 8, d + 12).toString(), "WEBP");
});
test("gminy bez herbu: tylko te, których nie ma w spisie herbów, i warstwa w aplikacji", () => {
  const e = JSON.parse(fs.readFileSync(path.join(docs, "data/municipality-crests.json"))).entries, F = JSON.parse(fs.readFileSync(path.join(docs, "data/herby/bez-herbu.geojson"))).features;
  assert.ok(F.length > 60 && F.length < 130, F.length); assert.equal(F.filter(f => e[f.properties.k]).length, 0);
  const w = fs.readFileSync(path.join(docs, "warstwy-miejsca.js"), "utf8"); assert.match(w, /rtiles: "data\/herby\/herby\.pmtiles\?v=\d+"/); assert.match(fs.readFileSync(path.join(docs, "extra-layers.js"), "utf8"), /L\.rtiles \? "raster"/);
});
test("kafle herbów są w repozytorium mimo reguły *.pmtiles w .gitignore", () => {
  const o = require("child_process").execFileSync("git", ["ls-files", "docs/data/herby/herby.pmtiles"], { cwd: path.join(__dirname, ".."), encoding: "utf8" }); assert.match(o, /herby\.pmtiles/);
});
test("herby spoza kafli wczytują się z Commons: Świerklaniec i reszta czekających", () => {
  const e = JSON.parse(fs.readFileSync(path.join(docs, "data/municipality-crests.json"))).entries, C = JSON.parse(fs.readFileSync(path.join(docs, "data/herby/czeka.json")));
  for (const [k, x, y, r, f] of C) { assert.ok(e[k], k); assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55 && r > 3, k); assert.match(f, /^[0-9a-f]\/[0-9a-f]{2}\/./); }
  const w = fs.readFileSync(path.join(docs, "warstwy-miejsca.js"), "utf8"); assert.match(w, /HERBY_DOCIAG\?\.toggle/); assert.match(fs.readFileSync(path.join(docs, "index.html"), "utf8"), /herby-dociag\.js/);
});
test("barwy herbów: każda gmina raz, bez białych, a widok pełnoekranowy ma swój adres", () => {
  const B = JSON.parse(fs.readFileSync(path.join(docs, "data/herby/barwy.json"))), w = Object.values(B).flat(); assert.equal(w.length, 2479); assert.equal(new Set(w).size, 2479);
  assert.deepEqual(Object.keys(B).sort(), ["brak", "c", "f", "inne", "n", "y", "z"]); for (const b of ["c", "n", "z", "y"]) assert.ok(B[b].length > 100, b);
  const { nowy } = (() => { const okno = {}; new Function("window", "location", "document", fs.readFileSync(path.join(docs, "adres.js"), "utf8"))(okno, { search: "" }, undefined); return okno.Adres; })();
  assert.equal(nowy("?herby=1", {}), ""); assert.equal(nowy("?q=2477011", { herby: true, gmina: "2477011" }), "?herby=1"); assert.equal(nowy("?herby=1", { czeka: new Set(["herby"]) }), "?herby=1");
});
test("herby są pierwszą warstwą 4FUN, 4FUN stoi zaraz po planowaniu, a na mapie nie ma osobnego kafelka herbów", () => {
  const R = fs.readFileSync(path.join(docs, "layer-regroup.js"), "utf8"); assert.match(R, /planning\.after\(fun\)/); assert.match(R, /f\.prepend\(e\)/);
  assert.doesNotMatch(fs.readFileSync(path.join(docs, "herby-mapa.js"), "utf8"), /herby-fab/); assert.doesNotMatch(fs.readFileSync(path.join(docs, "mapapolski/index.html"), "utf8"), /data-t="herby"/);
  const w = fs.readFileSync(path.join(docs, "mapapolski/wstep.js"), "utf8"); assert.match(w, /4FUN/); assert.match(w, /data-idz="warstwy"/); assert.ok(fs.statSync(path.join(docs, "mapapolski/wstep/warstwy.webp")).size > 1000);
});
