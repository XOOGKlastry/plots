/* Seria trzynasta oraz lista opowieści: szukanie, „Czytaj dalej”, losowanie. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const docs = path.join(__dirname, "..", "docs"), czytaj = f => fs.readFileSync(path.join(docs, f), "utf8"), src = czytaj("opowiesci-trzynaste.js"), O = czytaj("opowiesci.js");
const w = {}; vm.runInNewContext(src, { window: w, Math, Object, String });
const pt = (x, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: x } });
const seria = () => (title, o) => ({ title, k: o, draw: async () => { const r = { feats: (o.x || []).map(([a, b, l]) => pt([a, b], { l })) }; return o.dod ? { ...r, ...await o.dod(r) } : r; } });
const L = w.OPOWIESCI_TRZYNASTE({ esc: String, json: async u => JSON.parse(czytaj(u)) }, { seria, W: "pl.wikipedia.org" });
test("seria trzynasta: pięć opowieści, okładki, krótkie tytuły, identyfikatory niczyje poza nią", () => {
  assert.equal(L.length, 5); const inne = fs.readdirSync(docs).filter(f => /^opowiesci.*\.js$/.test(f) && f !== "opowiesci-trzynaste.js").map(czytaj).join("\n");
  for (const s of L) { assert.ok(fs.existsSync(path.join(docs, "img", "opowiesci", s.id + ".webp")), s.id); assert.ok(s.title.length <= 23, s.title); assert.ok(s.okl, s.id); assert.ok(!new RegExp(`\\bS\\("${s.id}"|\\bid: "${s.id}"`).test(inne), "zajęty: " + s.id); assert.ok(O.includes(`"${s.id}"`), "kolejność: " + s.id); assert.equal(new Set(s.steps.map(k => k.title)).size, s.steps.length); }
  assert.ok(!/—/.test(src));
});
test("seria trzynasta: punkty w Polsce, zdjęcia w spisie, każdy krok ma źródło, a figurki swoje kropki", async () => {
  const foto = JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto; for (const k of new Set(src.match(/"s1\d_\w+"/g).map(x => x.slice(1, -1)))) assert.ok(foto[k]?.[1] && foto[k][2], k);
  for (const s of L) for (const k of s.steps) { const d = await k.draw(); assert.ok(d.feats.length, k.title); assert.ok(k.k.s, k.title); assert.ok(k.k.t.length < 420, k.title); if (k.k.dod) assert.ok(d.feats.length > 9, k.title); for (const f of d.feats) { const [x, y] = f.geometry.coordinates; assert.ok(x > 14 && x < 24.2 && y > 49 && y < 55, k.title); } }
});
/* Wycinek opowiesci.js: funkcje szukania z małą listą na próbę. */
const wyt = O.slice(O.indexOf("  const fold = t =>"), O.indexOf("  function szukaj(q)"));
const proba = STORIES => { const o = { STORIES }; vm.runInNewContext(wyt + "\nthis.trafienie = trafienie;", o); return o.trafienie; };
test("szukanie: bez polskich znaków, w tytule, w kroku i w miejscach, a pusty wpis pokazuje wszystko", () => {
  const s = { id: "a", title: "Żółte łodzie", sub: "Nad morzem.", steps: [{ title: "Port", k: { t: "Stoi tu <b>żuraw</b>.", x: [[1, 2, "Łeba"]] } }, { title: "Sztorm" }] }, t = proba([s]);
  assert.equal(t(s, "").krok, -1); assert.equal(t(s, "zolte lodz").krok, -1); assert.equal(t(s, "leba").krok, 0); assert.equal(t(s, "żuraw").krok, 0); assert.equal(t(s, "SZTORM").krok, 1); assert.equal(t(s, "kaktus"), null);
});
test("lista: pole szukania, losowanie, dalszy ciąg i bez obietnicy minuty czytania", () => {
  assert.match(O, /type="search"/); assert.match(O, /class="op-los"/); assert.match(O, /\$\{dalej\(pos\)\}/); assert.doesNotMatch(O, /minuta czytania/); assert.match(O, /p\._ = id/);
});
test("Orzesze: grupa i dwie indywidualne figurki, źródła lokalne oraz zachowana legenda OSM", async () => {
  const d=JSON.parse(czytaj("data/miejsca/figurki.geojson")).features;
  const grp=d.find(f=>f.properties.m==="Orzesze");
  assert.equal(grp.properties.g,2);
  assert.equal(d.filter(f=>f.properties.g).length,35);
  const pts=d.filter(f=>String(f.properties.z).endsWith(", Orzesze"));
  assert.equal(pts.length,2);
  assert.deepEqual(pts.map(f=>f.properties.n),["Wiewiórka z herbem","OKejko"]);
  const s=L.find(s=>s.id==="figurki"), r=await s.steps[7].draw();
  assert.equal(r.feats.length,35);
  assert.ok(r.feats.some(f=>f.properties.n==="Orzesze"&&f.properties.t==="Wiewiórki: 2"));
  assert.doesNotMatch(s.steps[7].k.t,/Wszystkie są na mapie/);
  const q={};vm.runInNewContext(czytaj("warstwy-miejsca.js"),{window:q});
  const layer=q.MIEJSCA.warstwy({legendRow:()=>"",note:String,link:()=>"",esc:String}).find(l=>l.id==="figurki");
  assert.equal(layer.attr,"© OpenStreetMap");
  assert.match(layer.card(pts[0].properties).src,/Portal Miasta Orzesze/);
  assert.match(layer.card(pts[1].properties).body,/Rynek 6/);
  assert.equal(layer.card(d[0].properties).src,"© OpenStreetMap");
  assert.equal(layer.layers("s").find(l=>l.id==="x-figurki").minzoom,9.5);
  assert.equal(layer.layers("s").find(l=>l.id==="x-figurki-m").maxzoom,9.5);
});
test("oryginał niedźwiadka i warszawska kolumna mają odpowiadające im pinezki oraz podpisy",()=>{
  const bear=L.find(s=>s.id==="figurki").steps[4].k;
  assert.equal(bear.x[1][0],14.55499);assert.equal(bear.x[1][1],53.42791);
  assert.match(bear.n,/2010 r\./);assert.match(bear.t,/Staromłyńskiej 27/);
  const clock=L.find(s=>s.id==="zegary").steps[3].k;
  assert.equal(clock.x[0][0],21.00918);assert.equal(clock.x[0][1],52.24397);
  assert.match(clock.t,/6°/);assert.match(clock.t,/cztery minuty/);assert.match(clock.t,/5 sierpnia 1915/);
  const foto=JSON.parse(czytaj("data/opowiesci/kolejne.json")).foto[clock.f];
  assert.deepEqual(foto,["Warsaw meridian.JPG","PawełMM","CC BY-SA 3.0"]);
});
