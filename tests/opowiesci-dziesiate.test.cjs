/* Seria dziesiąta i śląska: każdy krok ma rysować punkty z prawdziwymi współrzędnymi, a dane mają istnieć. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), src = fs.readFileSync(path.join(docs, "opowiesci-dziesiate.js"), "utf8");
const json = n => JSON.parse(fs.readFileSync(path.join(docs, "data", "opowiesci", n + ".json"), "utf8"));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const seria = () => (title, o) => ({ title, seria: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })) }; return o.dod ? { ...r, ...await o.dod(r) } : r; } });
const slask = fs.readFileSync(path.join(docs, "opowiesci-slask.js"), "utf8");
const slask2 = fs.readFileSync(path.join(docs, "opowiesci-slask2.js"), "utf8");
const jeden = fs.readFileSync(path.join(docs, "opowiesci-jedenaste.js"), "utf8");
const w = {}; vm.runInNewContext(src + "\n" + slask + "\n" + slask2 + "\n" + jeden, { window: w, Promise, Math, Object, console });
const P = [{ esc: String, nf: x => String(x) }, { D: async n => json(n), pt, p: t => `<p>${t}</p>`, seria, fo: async k => `<figure class="op-foto">${k}</figure>`, W: "pl.wikipedia.org" }], L = [...w.OPOWIESCI_DZIESIATE(...P), ...w.OPOWIESCI_SLASK(...P), ...w.OPOWIESCI_SLASK2(...P), ...w.OPOWIESCI_JEDENASTE(...P)];
test("serie dziesiąta i śląska: dwadzieścia siedem opowieści z okładkami i krótkimi tytułami", () => {
  assert.equal(L.length, 27);
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub)); }
});
test("serie dziesiąta i śląska: punkty mają współrzędne z okolic Polski, zdjęcia są w spisie", async () => {
  const foto = json("kolejne").foto, brak = [...new Set((src + slask + slask2 + jeden).match(/"(?:s10|sl|sm|s11)_\w+"/g).map(x => x.slice(1, -1)))].filter(k => !foto[k]); assert.deepEqual(brak, []);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(k.v0); assert.ok(d.feats.length, `${s.id}: ${k.title}`);
    for (const f of d.feats) if (f.geometry.type === "Point") { const [x, y] = f.geometry.coordinates; assert.ok(x > 13 && x < 26 && y > 48 && y < 56, `${s.id}: ${k.title} ${JSON.stringify(f).slice(0, 150)}`); } }
});
