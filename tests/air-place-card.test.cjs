const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "../docs", f), "utf8");
const zs = read("zasoby.js"), extra = read("extra-layers.js");
const meta = JSON.parse(read("data/zasoby/meta.json"));
const stations = JSON.parse(read("data/gios/stacje.json"));
const layers = Object.fromEntries(meta.layers.map(l => [l.id, l]));
const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const svg = n => '<svg data-test-icon="' + n + '"></svg>';
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const render = vm.runInNewContext(between(zs, "  const share =", "  window.PlotsResources") +
  between(zs, "  function airNorms(", '  document.getElementById("card")') +
  "\n({airStatus, airNorms, airHtml})", {esc, svg});
const stationRenderer = (data) => {
  const window = {ExtraLayers:{data:async () => data}};
  vm.runInNewContext(between(extra, "  const fmt =", "  const link =") +
    between(extra, "  const dist =", "  /* ---------- Susza") +
    between(extra, "  const NORM =", "  const ST_COL =") +
    between(extra, "  window.GiosNear =", '  document.getElementById("card")'), {window, esc, svg});
  return window.GiosNear;
};
test("PM10 w 36. dobie nie jest oceniane wg 19. wartości wymaganej przez UE 2030", () => {
  assert.equal(render.airStatus(layers.pm10_36, 47)[0], "ok");
  assert.equal(render.airStatus(layers.pm10_36, 51)[0], "bad");
  assert.equal(render.airNorms(layers.pm10_36).length, 1);
  assert.match(extra, /pm10_36: \[50, 50\]/);
});
test("model: nie ma oceny bieżącej; progi i braki danych nie są utożsamiane z bezpieczeństwem", () => {
  assert.equal(render.airStatus(layers.pm25, 4)[0], "ok");
  assert.equal(render.airStatus(layers.pm25, 7)[0], "mid");
  assert.equal(render.airStatus(layers.pm25, 13)[0], "warn");
  assert.equal(render.airStatus(layers.pm25, 21)[0], "bad");
  const h = render.airHtml(meta, layers, {pm25:13.8,pm10:21.8,pm10_36:41.6,bap:1.76,no2:17.8,o3_dni:11,arsen:null});
  assert.match(h, /1 z 6 wskaźników powyżej progu/);
  assert.match(h, /6 dostępnych z 7 wskaźników/);
  assert.match(h, /PM2,5 na tle Polski/);
  assert.match(h, /Model w tym miejscu/);
  assert.match(h, /Brak porównania dobowego z normą UE 2030/);
  assert.ok(h.indexOf("data-aq-station") < h.indexOf("Źródła i sposób interpretacji"));
  assert.doesNotMatch(h, /wszystkie normy dotrzymane/i);
  assert.match(render.airHtml(meta,layers,{pm25:null,pm10:NaN}), /Brak danych modelowych/);
});
test("Tychy — rzeczywiste wartości najbliższej stacji, jednostki i pomiar bez modelu", async () => {
  const s = stations.stacje.find(s => s.id === 841), box = {isConnected:true, innerHTML:""};
  await stationRenderer(stations)({lat:s.lat+.008,lon:s.lon},box);
  assert.match(box.innerHTML,/Tychy, ul. Tołstoja/);
  for(const n of ["20,9","21,8","41,0","41,6","18,0","17,8","6,5"]) assert.ok(box.innerHTML.includes(n), n);
  assert.match(box.innerHTML, /SO₂<small>µg\/m³<\/small><\/th><td><strong>6,5<\/strong><\/td><td>–<\/td>/);
  assert.match(box.innerHTML, /data-gios-show="841"/);
  assert.match(box.innerHTML,/station_details\/info\/841/);
  assert.match(box.innerHTML,/aq-station-table/);
  assert.doesNotMatch(box.innerHTML,/class="[^"]*gs-near/);
  const css = read("design.css");
  assert.match(css,/\.aq-model,\.aq-station\{[^}]*width:100%/);
  assert.match(css,/\.aq-station-table\{width:100%/);
});
test("stara odpowiedź stacji nie może nadpisać nowego miejsca", async () => {
  const stale = {isConnected:false, innerHTML:"poprzedni element"};
  await stationRenderer(stations)({lat:50.1,lon:19},stale);
  assert.equal(stale.innerHTML,"poprzedni element");
  assert.match(zs,/airBox\.querySelector\("\[data-aq-station\]"\)/);
  assert.match(zs,/window\.GiosNear\(place, station\)/);
});
