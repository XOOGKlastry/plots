"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "../docs"), R = f => fs.readFileSync(path.join(docs, f), "utf8"), J = u => JSON.parse(R(u.split("?")[0]));
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const w = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: w }); vm.runInNewContext(R("opowiesci-piecdziesiatepierwsze.js"), { window: w, encodeURIComponent, console });
const ctx = { esc: String, nf: () => ({ format: String }), gmName: String, json: async u => J(u) }, H = { seria: () => (title, k) => ({ title, k }), pt };
const L = w.OPOWIESCI_PIECDZIESIATEPIERWSZE(ctx, H), krok = L.flatMap(s => s.steps.map(q => [s.id, q])), txt = q => String(q.k.t || "");
test("Bytom, Trzcianka, Jura, osiedla i lampy: krótkie tytuły, okładki, teksty bez długich myślników", () => {
  assert.equal(L.map(s => s.id).sort().join(), "bytom,jura,lampy,osiedla,trzcianka");
  for (const s of L) { assert.ok(s.title.length <= 23, s.title); assert.ok(!/—/.test(s.sub), s.id); assert.ok(fs.existsSync(path.join(docs, "img/opowiesci", s.id + ".webp")), s.id); assert.ok(s.steps.length >= 8, s.id); }
  for (const [id, q] of krok) { assert.ok(q.title.length <= 34, q.title); assert.ok(txt(q).length > 80 && txt(q).length < 420, `${id} ${q.title} ${txt(q).length}`); assert.ok(!/—|–\s/.test(q.title + txt(q)), id + " " + q.title); assert.ok(!/laser/i.test(txt(q)), q.title); assert.ok(!/undefined|NaN|ZDJ/.test(txt(q) + (q.k.n || "")), q.title); assert.ok(q.k.s, "źródło " + q.title); }
});
test("każdy krok leży na mapie, a jego punkty są w Polsce", () => {
  for (const [id, q] of krok) { assert.ok(q.k.na || q.k.view, id + " " + q.title); for (const x of q.k.x || []) assert.ok(x[0] > 14 && x[0] < 24.2 && x[1] > 49 && x[1] < 55, `${id} ${q.title} ${x}`); }
});
test("zdjęcia: każde ma plik, autora, licencję i podpis, a kroki galerii istnieją", () => {
  const F = J("data/opowiesci/kolejne.json").foto; let n = 0;
  for (const [, q] of krok) if ("f" in q.k) { n++; assert.ok(F[q.k.f]?.length === 3 && F[q.k.f].every(Boolean), q.k.f); assert.ok(!/unknown|machine/i.test(F[q.k.f][1]), q.k.f); assert.ok(q.k.n, "podpis " + q.title); }
  assert.ok(n >= 6, String(n));
  for (const s of L) { const f = s.steps.map(q => q.k.f).filter(Boolean); assert.equal(new Set(f).size, f.length, s.id); for (const [k, g] of Object.entries(J(`data/opowiesci/gal/${s.id}.json`))) { assert.ok(g.length <= 5, s.id + " " + k); assert.ok(s.steps.some(q => q.title === k), s.id + " " + k); for (const z of g) assert.ok(z.length === 4 && z.every(Boolean), z[0]); } }
});
test("odsyłacze prowadzą do istniejących opowieści i podają ich tytuły", () => {
  const T = J("data/opowiesci-tytuly.json");
  for (const [id, q] of krok) if (q.k.cala) { assert.ok(q.k.cala.length === 3 && q.k.cala.every(Boolean), q.title); assert.notEqual(q.k.cala[0], id, q.title); assert.equal(q.k.cala[1], [].concat(T[q.k.cala[0]])[0], q.title); }
});
test("opowieści są w kolejce, w pamięci podręcznej, w spisie tytułów i po angielsku", () => {
  const op = R("opowiesci.js"), i = op.indexOf("const KOLEJ = ["), kolej = op.slice(i, op.indexOf("]", i)), T = J("data/opowiesci-tytuly.json"), sm = R("sitemap.xml");
  for (const s of L) { assert.ok(kolej.includes(`"${s.id}"`), s.id); assert.ok(T[s.id], s.id); assert.ok(sm.includes(`/o/${s.id}.html`), s.id); const E = J(`data/en/o/${s.id}.json`); for (const q of s.steps) assert.ok(Object.keys(E).some(k => k === txt(q).replace(/\s+/g, " ")), s.id + " " + q.title); for (const f of [`o/${s.id}.html`, `en/o/${s.id}.html`, `img/og/${s.id}.jpg`]) assert.ok(fs.existsSync(path.join(docs, f)), f); }
  for (const f of ["sw.js", "side-modules.js"]) assert.match(R(f), /opowiesci-piecdziesiatepierwsze\.js\?v=\d+/);
});
test("mapy z danymi mają legendę i obiekty", async () => { for (const [, q] of krok) if (typeof q.k.dod === "function") { const r = await q.k.dod({ feats: [], leg: [] }); assert.ok(r.leg.length, q.title); if (!r.leg[0][2]) assert.ok(r.feats?.length, q.title); } });
test("liczby w tekstach zgadzają się z danymi", () => {
  const O = J("data/miejsca/osiedla.geojson").features.map(f => f.properties), S = J("data/granice/przyroda_obiekty.geojson").features.filter(f => f.properties.k === "sk" && f.geometry.coordinates[0] > 19 && f.geometry.coordinates[0] < 20.05 && f.geometry.coordinates[1] > 50 && f.geometry.coordinates[1] < 50.95);
  assert.ok(O.length >= 140 && O.length < 150, String(O.length)); assert.ok(S.length > 900 && S.length < 950, String(S.length)); assert.ok(S.every(f => f.properties.n));
  for (const n of ["Wielbłąd", "Muminek", "Fortepian", "Dinozaur"]) assert.ok(S.some(f => f.properties.n.includes(n)), n);
});
test("nowe warstwy mają punkty w Polsce i rodzaje z legendy", () => {
  const m = {}; vm.runInNewContext(R("warstwy-miejsca.js"), { window: m });
  for (const id of ["osiedla", "lampy"]) { const F = J(`data/miejsca/${id}.geojson`).features; assert.ok(F.length > 15, id); for (const f of F) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, JSON.stringify(f.properties)); assert.ok(m.MIEJSCA.K[id][f.properties.k], id + " " + f.properties.k); } }
});

test("Bytom: spójne rozdziały, realne lokalne archiwa, daty narracji nie udają dat mapy",()=>{
 for(const f of ["opowiesci-podklady.js","opowiesci-czas.js","podklad-znak.js"]) vm.runInNewContext(R(f),{window:w});
 const model=w.OPOWIESCI_PODKLADY, story=L.find(s=>s.id==="bytom"), idx=J("data/stare/p/index.json");
 assert.equal(story.steps.length,15);
 assert.equal(new Set(story.steps.map(q=>q.rozdz)).size,4);
 assert.equal(story.steps[0].title,"Kościół trzymany w rękach");
 let historical=0;
 for(const q of story.steps){
  const era=model.timeFor(story,q), d=w.OPOWIESCI_CZAS_KROK(story,q);
  assert.ok(d&&era,q.title);assert.equal(d.rok,q.k.rokOpowiesci,q.title);
  const candidates=model.exactCatalog(idx,q.k.na,w.PLOTS_PODKLAD_ZNAK.resolve);
  const selected=model.pick([{v:"mapa"},{v:"orto"},...candidates],era,{pk:q.k.pk,preferPhoto:q.k.pk==="orto"});
  if(!era.today&&era.to<1700) assert.equal(selected,"mapa",q.title);
  else if(!era.today&&era.from>=1870&&era.to<=1950){assert.ok(candidates.some(x=>x.v===selected),q.title);historical++;}
  else if(era.today) assert.equal(selected,q.k.pk);
 }
 assert.equal(historical,5);
});
