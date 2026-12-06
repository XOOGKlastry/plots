/* Opowieści o Polsce: krótkie historie z danych gmin (wzór: Our World in Data, The Pudding). Każdy krok to kartogram wskaźnika
   z trybu „Polska” i wykres median dla grup gmin: dawne zabory, wielkość gminy, odległość od dużego miasta.
   Kolory grup z palety Okabe-Ito (czytelne przy daltonizmie), kartogramy jednobarwne albo fioletowo-pomarańczowe.
   Sterowanie: Dalej/Wstecz, strzałki, Esc. Link: ?opowiesc=zabory&krok=3 */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "";
  const pl = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
  const nf = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString("pl-PL", { minimumFractionDigits: 0, maximumFractionDigits: d }) : "–";
  const css = document.createElement("style");
  css.textContent = `
body.op-open #panel,body.op-open .side-mods,body.op-open #layerPanel,body.op-open #layersFab,body.op-open .fabs,body.op-open #collapse,body.op-open #search,body.op-open .mode-switch,body.op-open #statsPanel,
body.op-open .maplibregl-ctrl-top-right,body.op-open .urz-pin,body.op-open .urz-panel,body.op-open .ext-chip,body.op-open .bm-toggle,body.op-open .distance-fab{display:none!important}
.op-card{position:fixed;z-index:60;left:16px;top:16px;bottom:16px;width:400px;display:flex;flex-direction:column;background:#fff;border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.16);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1c1e}
.op-sc{flex:1;overflow:auto;padding:18px 20px 8px}
.op-k{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;letter-spacing:.02em;color:var(--op-c,#495057);text-transform:uppercase}
.op-k .ic{width:18px;height:18px}.op-k span{flex:1}
.op-x{border:0;background:#f1f3f5;border-radius:999px;width:34px;height:34px;display:grid;place-items:center;cursor:pointer;color:#1c1c1e}.op-x .ic{width:16px;height:16px}
.op-card h2{margin:8px 0 6px;font-size:23px;line-height:1.2;letter-spacing:-.015em}
.op-t{margin:0 0 14px;color:#343a40}.op-t b{color:#1c1c1e}
.op-ch{margin:4px 0 12px}.op-ch h3{margin:0 0 8px;font-size:13px;color:#636366;font-weight:600}
.op-r{display:grid;grid-template-columns:118px 1fr 62px;gap:8px;align-items:center;font-size:13px;margin:5px 0}
.op-r span{line-height:1.2}.op-r i{position:relative;display:block;height:16px;background:#f1f3f5;border-radius:4px}
.op-r i u{position:absolute;top:0;bottom:0;border-radius:4px;transition:left .6s cubic-bezier(.2,.9,.3,1),width .6s cubic-bezier(.2,.9,.3,1)}
.op-r i s{position:absolute;top:-3px;bottom:-3px;border-left:1.5px solid #868e96}
.op-r b{text-align:right;font-variant-numeric:tabular-nums}
.op-me{display:flex;gap:8px;align-items:center;margin:10px 0 0;padding:8px 10px;background:#f8f9fa;border-radius:10px;font-size:13px}.op-me .ic{width:18px;height:18px;flex:none}
.op-leg{display:flex;height:10px;border-radius:5px;overflow:hidden;margin:6px 0 2px}.op-leg i{flex:1}
.op-legt{display:flex;justify-content:space-between;font-size:11.5px;color:#636366}
.op-src{font-size:11.5px;color:#636366;margin:10px 0 0}
.op-nav{display:flex;align-items:center;gap:10px;padding:10px 14px 14px;border-top:1px solid #f1f3f5}
.op-nav button{border:0;border-radius:12px;padding:10px 14px;font:600 14px system-ui,sans-serif;cursor:pointer;display:flex;gap:6px;align-items:center}
.op-nav .op-prev{background:#f1f3f5;color:#1c1c1e}.op-nav .op-next{background:var(--op-c,#1c1c1e);color:#fff;margin-left:auto}
.op-nav button:disabled{opacity:.35;cursor:default}.op-nav .ic{width:16px;height:16px}
.op-dots{display:flex;gap:5px}.op-dots i{width:7px;height:7px;border-radius:50%;background:#dee2e6}.op-dots i.on{background:var(--op-c,#1c1c1e)}
.op-pick{position:fixed;inset:0;z-index:61;background:rgba(245,245,247,.94);overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px}
.op-pick>div{max-width:760px;width:100%}.op-pick h2{font-size:28px;margin:0 0 4px;letter-spacing:-.02em}.op-pick>div>p{color:#636366;margin:0 0 18px}
.op-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.op-item{border:0;text-align:left;background:#fff;border-radius:16px;padding:16px;box-shadow:0 2px 10px rgba(0,0,0,.06);cursor:pointer;font:inherit;color:#1c1c1e;display:flex;flex-direction:column;gap:6px}
.op-item:hover{box-shadow:0 4px 18px rgba(0,0,0,.12)}.op-item .op-ii{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#fff}.op-item .op-ii .ic{width:22px;height:22px}
.op-item b{font-size:16.5px}.op-item small{color:#636366}
.op-pick .op-x{position:fixed;top:16px;right:16px}
.op-tip{position:fixed;z-index:62;pointer-events:none;background:#1c1c1e;color:#fff;font-size:12.5px;padding:6px 9px;border-radius:8px;white-space:nowrap}
.op-card :focus-visible,.op-pick :focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
@media (max-width:760px){.op-card{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:52vh;border-radius:16px}.op-card h2{font-size:19px}.op-sc{padding:14px 16px 6px}.op-r{grid-template-columns:96px 1fr 56px;font-size:12.5px}.op-pick{padding:24px 12px}}
@media (prefers-reduced-motion:reduce){.op-r i u{transition:none}}`;
  document.head.append(css);

  /* ---------- grupy gmin ---------- */
  const OI = { blue: "#0072B2", sky: "#56B4E9", verm: "#D55E00", green: "#009E73", orange: "#E69F00" };
  const GROUPS = {
    zab: { title: "Gminy według granic z 1914 r.", list: [["pru", "zabór pruski", OI.blue], ["zach", "ziemie zachodnie i północne", OI.sky], ["ros", "zabór rosyjski", OI.verm], ["aus", "zabór austriacki", OI.green]],
      of: k => { const z = Z.zab?.gminy?.[k]; if (!z || z[1] < 80) return null; return z[0] === "pru" ? (z[2] ? "pru" : "zach") : z[0]; } },
    size: { title: "Gminy według liczby mieszkańców", list: [[0, "do 5 tys.", "#dadaeb"], [1, "5–10 tys.", "#bcbddc"], [2, "10–20 tys.", "#9e9ac8"], [3, "20–50 tys.", "#807dba"], [4, "50–100 tys.", "#6a51a3"], [5, "ponad 100 tys.", "#3f007d"]],
      of: k => { const p = Z.pop.get(k)?.value; return p ? (p < 5e3 ? 0 : p < 1e4 ? 1 : p < 2e4 ? 2 : p < 5e4 ? 3 : p < 1e5 ? 4 : 5) : null; } },
    band: { title: "Gminy według odległości od miasta ponad 100 tys. mieszkańców", list: [[0, "duże miasto", "#3d1a00"], [1, "do 15 km", "#d94801"], [2, "15–30 km", "#fd8d3c"], [3, "30–50 km", "#fdd0a2"], [4, "ponad 50 km", "#e2e4e8"]],
      of: k => Z.band?.[k] ?? null }
  };

  /* ---------- opowieści: tekst liczony z median grup (m), żeby zawsze zgadzał się z danymi ---------- */
  const STORIES = [
    { id: "zabory", title: "Zabory widać do dziś", sub: "Granica z 1914 r. wciąż dzieli Polskę: gospodarstwa, gaz, wodociągi, rodziny i wybory.", icon: "scroll", color: "#0072B2", groups: "zab", zab: true, steps: [
      { title: "Trzy państwa, jedna mapa", groups: true, text: () => "Przed I wojną światową ziemie dzisiejszej Polski należały do Niemiec, Rosji i Austro-Węgier. Ziemie zachodnie i północne były w Niemczech aż do 1945 r. Czarna linia to granice z 1914 r. Zobaczmy, co z tego zostało w danych gmin." },
      { key: "psr_sr_pow", title: "Gospodarstwa: wielkie na zachodzie, małe na południu", text: m => `Przeciętne gospodarstwo rolne w dawnym zaborze austriackim ma <b>${nf(m.aus, 1)} ha</b>, w rosyjskim ${nf(m.ros, 1)} ha, a w pruskim <b>${nf(m.pru, 1)} ha</b>. W Galicji ziemię przez pokolenia dzielono między dzieci, w Prusach przechodziła na jednego dziedzica.` },
      { key: "gaz_proc", title: "Gaz w Galicji, węgiel w dawnej Rosji", text: m => `Z sieci gazowej korzysta <b>${nf(m.aus)}%</b> mieszkańców typowej gminy dawnego zaboru austriackiego i tylko <b>${nf(m.ros)}%</b> w rosyjskim. Na Podkarpaciu gaz wydobywano od XIX w., a gęsto zaludnione wsie łatwiej było podłączyć.` },
      { key: "wodociag_proc", title: "Wodociągi: pruski porządek", text: m => `Z wodociągu korzysta ${nf(m.pru, 1)}% mieszkańców typowej gminy dawnego zaboru pruskiego, ${nf(m.ros, 1)}% w rosyjskim i ${nf(m.aus, 1)}% w austriackim. Rozproszona zabudowa gór i pogórza wciąż opiera się na studniach.` },
      { key: "nsp_zwiazki_niesf", title: "Rodzina: śluby częściej na wschodzie i południu", text: m => `Pary bez ślubu to <b>${nf(m.zach, 1)}%</b> rodzin na ziemiach zachodnich i północnych, ale ${nf(m.aus, 1)}% w dawnym zaborze austriackim. Na zachodzie po 1945 r. osiedlali się ludzie z całej Polski, bez dawnych więzi parafialnych.` },
      { key: "pkw_sw24_0", title: "Wybory: granica sprzed stu lat", text: m => `W wyborach do sejmików 2024 r. PiS dostało w typowej gminie dawnego zaboru austriackiego <b>${nf(m.aus)}%</b> głosów, w rosyjskim ${nf(m.ros)}%, a na ziemiach zachodnich ${nf(m.zach)}%. To jeden z najbardziej znanych śladów zaborów w danych.` },
      { key: "nsp_rozwiedzeni", title: "Rozwody", text: m => `Osoby rozwiedzione to ${nf(m.zach, 1)}% dorosłych na ziemiach zachodnich i północnych i ${nf(m.aus, 1)}% w dawnej Galicji. Różnica jest prawie dwukrotna, choć gminy w obu grupach mają podobną wielkość.` }] },
    { id: "miasta", title: "Miasto i wieś w liczbach", sub: "Im większa gmina, tym więcej kanalizacji, dyplomów i rozwodów, a mniej kościołów i działek.", icon: "buildings", color: "#6a51a3", groups: "size", steps: [
      { title: "Od tysiąca do prawie 2 milionów mieszkańców", groups: true, text: () => "Najmniejsza gmina w Polsce ma około 1,3 tys. mieszkańców, Warszawa prawie 2 mln. Podzielmy gminy na sześć grup według liczby mieszkańców i porównajmy typową gminę z każdej grupy." },
      { key: "kanalizacja_proc", title: "Kanalizacja", text: m => `W typowej gminie do 5 tys. mieszkańców z kanalizacji korzysta <b>${nf(m[0])}%</b> ludzi, w miastach ponad 100 tys. <b>${nf(m[5])}%</b>. Na wsi wciąż królują szamba i przydomowe oczyszczalnie.` },
      { key: "nsp_wyzsze", title: "Wykształcenie wyższe", text: m => `Dyplom ma ${nf(m[0], 1)}% dorosłych w najmniejszych gminach i <b>${nf(m[5], 1)}%</b> w dużych miastach. Absolwenci zostają tam, gdzie studiowali i gdzie jest praca.` },
      { key: "feminizacja", title: "Miasta kobiet", text: m => `Na 100 mężczyzn przypada ${nf(m[0])} kobiet w najmniejszych gminach i <b>${nf(m[5])}</b> w dużych miastach. Młode kobiety częściej wyjeżdżają na studia i nie wracają, a w miastach żyje też więcej starszych pań.` },
      { key: "egib_mediana_m2", title: "Działki: tysiące metrów na wsi", text: m => `Typowa działka ewidencyjna ma ${nf(m[0])} m² w najmniejszych gminach i ${nf(m[5])} m² w dużych miastach. Na wsi działki to głównie pola i łąki.` },
      { key: "usl_kosciol_10k", title: "Kościoły bliżej na wsi", text: m => `Na 10 tys. mieszkańców przypada ${nf(m[0], 1)} miejsca kultu w najmniejszych gminach i ${nf(m[5], 1)} w dużych miastach. Prawie każda wieś ma swój kościół albo kaplicę.` },
      { key: "pit_na_mieszk", title: "Podatki płacone w gminie", text: m => `Udział gminy w PIT to ${nf(m[0])} zł na mieszkańca w najmniejszych gminach i <b>${nf(m[5])} zł</b> w dużych miastach. Ten sam podatek daje miastom ponad dwa razy więcej pieniędzy na mieszkańca.` }] },
    { id: "suburbia", title: "Ucieczka na przedmieścia", sub: "Duże miasta tracą mieszkańców, a gminy wokół nich rosną najszybciej w Polsce.", icon: "house-line", color: "#d94801", groups: "band", cities: true, steps: [
      { title: "34 duże miasta i ich obwarzanki", groups: true, text: () => "W Polsce są 34 miasta liczące ponad 100 tys. mieszkańców. Podzielmy pozostałe gminy według odległości od najbliższego z nich: do 15 km, 15–30 km, 30–50 km i dalej." },
      { key: "ludnosc_zmiana_1995", diverging: true, title: "Kto przybywa, kto ubywa", text: m => `Od 1995 r. typowe duże miasto straciło <b>${nf(-m[0], 1)}%</b> mieszkańców, a gmina do 15 km od niego zyskała <b>${nf(m[1], 1)}%</b>. Dalej niż 30 km od miasta ludzi ubywa jeszcze szybciej niż w samym mieście.` },
      { key: "saldo_migracji", diverging: true, title: "Przeprowadzki", text: m => `Na każdy 1000 mieszkańców typowa gmina obok dużego miasta zyskuje rocznie <b>${nf(m[1], 1)}</b> osoby z przeprowadzek, a samo miasto traci ${nf(-m[0], 1)}. Daleko od miast saldo jest ujemne.` },
      { key: "gunb_dom_10k", title: "Budowa domów", text: m => `Na 10 tys. mieszkańców składa się <b>${nf(m[1])}</b> ${pl(Math.round(m[1]), "wniosek", "wnioski", "wniosków")} o pozwolenie na budowę domu w gminach do 15 km od miasta i ${nf(m[0])} w samych miastach. Przedmieścia to dziś największy plac budowy w Polsce.` },
      { key: "nsp_wyzsze", title: "Przedmieścia z dyplomem", text: m => `Wyższe wykształcenie ma ${nf(m[1], 1)}% dorosłych w gminach tuż za miastem i ${nf(m[4], 1)}% ponad 50 km od niego. Na przedmieścia wyprowadzają się głównie dobrze wykształcone rodziny z miast.` },
      { key: "osoby_na_mieszk", title: "Pełne domy za miastem", text: m => `W mieszkaniu w dużym mieście mieszka przeciętnie ${nf(m[0], 1)} osoby, w gminie obok ${nf(m[1], 1)}. Za miasto wyprowadzają się rodziny z dziećmi, a w miastach przybywa singli i seniorów.` }] }
  ];

  /* ---------- dane ---------- */
  const Z = {}; let ready = null;
  function load() {
    return ready || (ready = (async () => {
      await window.StatsMap.ready();
      const [topo, zab, ctr] = await Promise.all(["data/municipalities.topojson", "data/zabory.json", "data/gminy-centra.json"].map(u => fetch(u).then(r => r.ok ? r.json() : null)));
      Z.zab = zab; Z.ctr = ctr || {}; Z.defs = new Map(window.StatsMap.defs().map(d => [d.key, d]));
      Z.names = new Map(window.StatsMap.gminy().map(g => [g.k, g.n]));
      Z.pop = window.StatsMap.series(Z.defs.get("ludnosc"));
      Z.geo = { type: "FeatureCollection", features: window.MunicipalityModel.decode(topo).map(f => ({ type: "Feature", properties: { k: f.id }, geometry: { type: "MultiPolygon", coordinates: f.polygons } })) };
      // odległość od najbliższego miasta ponad 100 tys. (środki gmin)
      const R = Math.PI / 180, km = (a, b) => 6371 * Math.hypot((b[0] - a[0]) * R * Math.cos((a[1] + b[1]) / 2 * R), (b[1] - a[1]) * R);
      Z.cities = [...Z.pop].filter(([k, o]) => o.value >= 1e5 && Z.ctr[k]).map(([k]) => k); const cs = new Set(Z.cities); Z.band = {};
      for (const k of Z.pop.keys()) { const c = Z.ctr[k]; if (!c) continue; const d = cs.has(k) ? 0 : Math.min(...Z.cities.map(x => km(c, Z.ctr[x]))); Z.band[k] = d === 0 ? 0 : d < 15 ? 1 : d < 30 ? 2 : d < 50 ? 3 : 4; }
    })().catch(e => { ready = null; throw e; }));
  }
  const values = key => { const d = Z.defs.get(key); return d ? window.StatsMap.series(d) : new Map(); };
  const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  function medians(G, vals) { const by = {}; for (const [k, o] of vals) { const g = G.of(k); if (g == null) continue; (by[g] = by[g] || []).push(o.value); } const m = {}; for (const [id] of G.list) m[id] = median(by[id] || []); return m; }

  /* ---------- mapa ---------- */
  const POLAND = [[14.1, 49.0], [24.15, 54.85]];
  let hidden = [], tip = null;
  const padding = () => app.isMobile() ? { top: 20, bottom: Math.round(innerHeight * .52) + 10, left: 10, right: 10 } : { top: 30, bottom: 30, left: 440, right: 30 };
  function layers(st) {
    const before = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    if (!map.getSource("op-g")) map.addSource("op-g", { type: "geojson", data: Z.geo, promoteId: "k" });
    if (!map.getLayer("op-fill")) map.addLayer({ id: "op-fill", type: "fill", source: "op-g", paint: { "fill-color": ["coalesce", ["feature-state", "c"], "#e9ecef"], "fill-opacity": .92 } }, before);
    if (!map.getLayer("op-line")) map.addLayer({ id: "op-line", type: "line", source: "op-g", paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, .15, 9, 1], "line-opacity": .7 } }, before);
    if (!map.getLayer("op-sel")) map.addLayer({ id: "op-sel", type: "line", source: "op-g", paint: { "line-color": "#1c1c1e", "line-width": ["case", ["boolean", ["feature-state", "sel"], false], 2.5, 0] } }, before);
    if (st.zab && Z.zab?.granice) { if (!map.getSource("op-zab")) map.addSource("op-zab", { type: "geojson", data: Z.zab.granice });
      if (!map.getLayer("op-zab")) map.addLayer({ id: "op-zab", type: "line", source: "op-zab", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#1c1c1e", "line-width": 2.2, "line-dasharray": [2.5, 1.5] } }); }
    if (st.cities) { if (!map.getSource("op-c")) map.addSource("op-c", { type: "geojson", data: { type: "FeatureCollection", features: Z.cities.map(k => ({ type: "Feature", properties: { n: Z.names.get(k) || k }, geometry: { type: "Point", coordinates: Z.ctr[k] } })) } });
      if (!map.getLayer("op-c")) map.addLayer({ id: "op-c", type: "circle", source: "op-c", paint: { "circle-radius": 3.5, "circle-color": "#1c1c1e", "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
      if (!map.getLayer("op-ct")) map.addLayer({ id: "op-ct", type: "symbol", source: "op-c", layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-offset": [0, .8], "text-anchor": "top", "text-padding": 3 },
        paint: { "text-color": "#1c1c1e", "text-halo-color": "#fff", "text-halo-width": 1.6 } }); }
  }
  function unlayers() { for (const id of ["op-ct", "op-c", "op-zab", "op-sel", "op-line", "op-fill"]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-c", "op-zab", "op-g"]) if (map.getSource(id)) map.removeSource(id); }
  const SEQ = ["#f7feae", "#b7e6a5", "#7ccba2", "#46aea0", "#089099", "#00718b", "#045275"], DIV = ["#b35806", "#f1a340", "#fee0b6", "#f2f2f2", "#d8daeb", "#998ec3", "#542788"];
  function scheme(vals, div) {
    const a = [...vals.values()].map(o => o.value).filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return null;
    if (div) { const m = Math.max(...a.map(Math.abs)) || 1, q = [...a].map(Math.abs).sort((x, y) => x - y), t = [.35, .7, .92].map(p => q[Math.floor(p * (q.length - 1))] || m / 2);
      const br = [-t[2], -t[1], -t[0], t[0], t[1], t[2]]; return { br, cols: DIV, lab: [nf(-t[2], 1), "0", nf(t[2], 1)] }; }
    const br = [1, 2, 3, 4, 5, 6].map(i => a[Math.floor(i / 7 * (a.length - 1))]); return { br, cols: SEQ, lab: [nf(a[0], 1), nf(a[a.length >> 1], 1), nf(a[a.length - 1], 1)] };
  }
  const colorOf = (v, s) => { let i = 0; while (i < s.br.length && v > s.br[i]) i++; return s.cols[i]; };
  function paintMap(step, story) {
    map.removeFeatureState({ source: "op-g" });
    const G = GROUPS[story.groups], gc = Object.fromEntries(G.list.map(x => [x[0], x[2]]));
    let vals = null, sc = null;
    if (step.groups) { for (const f of Z.geo.features) { const g = G.of(f.properties.k); if (g != null) map.setFeatureState({ source: "op-g", id: f.properties.k }, { c: gc[g] }); } }
    else { vals = values(step.key); sc = scheme(vals, step.diverging); if (sc) for (const [k, o] of vals) map.setFeatureState({ source: "op-g", id: k }, { c: colorOf(o.value, sc) }); }
    const me = window.PLOTS_GMINY?.current?.(); if (me) map.setFeatureState({ source: "op-g", id: me }, { sel: true });
    return { vals, sc };
  }

  /* ---------- karta ---------- */
  let ui = null, story = null, idx = 0;
  function chart(G, m, vals, step) {
    const ids = G.list.filter(([id]) => Number.isFinite(m[id]));
    if (!ids.length) return "";
    const d = Z.defs.get(step.key), u = d?.unit || "", dig = Math.max(...ids.map(([id]) => Math.abs(m[id]))) < 100 ? 1 : 0;
    const lo = Math.min(0, ...ids.map(([id]) => m[id])), hi = Math.max(0, ...ids.map(([id]) => m[id])), span = hi - lo || 1, x = v => (v - lo) / span * 100;
    const me = window.PLOTS_GMINY?.current?.(), mv = me ? vals.get(me)?.value : null, mg = me ? G.of(me) : null;
    return `<div class="op-ch"><h3>Mediana: typowa gmina w grupie${u ? ` (${esc(u)})` : ""}</h3>${ids.map(([id, lab, col]) => { const v = m[id], a = Math.min(x(0), x(v)), w = Math.abs(x(v) - x(0));
      return `<div class="op-r"><span>${esc(lab)}</span><i>${lo < 0 ? `<s style="left:${x(0)}%"></s>` : ""}<u style="left:${a}%;width:${w}%;background:${col}"></u></i><b>${nf(v, dig)}</b></div>`; }).join("")}
      ${me && Number.isFinite(mv) ? `<p class="op-me">${ic("map-pin")}<span><b>${esc(Z.names.get(me) || me)}</b>: ${nf(mv, dig)}${u ? " " + esc(u) : ""}${mg != null ? ` · grupa „${esc(G.list.find(x => x[0] === mg)?.[1] || "")}”` : ""}</span></p>` : ""}</div>`;
  }
  function legendG(G) { return `<div class="op-ch">${G.list.map(([id, lab, col]) => { const n = [...Z.pop.keys()].filter(k => G.of(k) === id).length; return `<div class="op-r"><span>${esc(lab)}</span><i><u style="left:0;width:100%;background:${col}"></u></i><b>${nf(n)}</b></div>`; }).join("")}<p class="op-src" style="margin-top:4px">Liczba gmin w grupie.</p></div>`; }
  function render() {
    const st = story, step = st.steps[idx], G = GROUPS[st.groups], { vals, sc } = paintMap(step, st);
    const m = vals ? medians(G, vals) : {}, d = step.key ? Z.defs.get(step.key) : null;
    ui.card.style.setProperty("--op-c", st.color);
    ui.card.querySelector(".op-sc").innerHTML = `<div class="op-k">${ic(st.icon)}<span>${esc(st.title)} · ${idx + 1}/${st.steps.length}</span><button type="button" class="op-x" data-op-close aria-label="Zamknij opowieść">${ic("x")}</button></div>
      <h2 tabindex="-1">${esc(step.title)}</h2><p class="op-t">${step.text(m)}</p>
      ${step.groups ? legendG(G) : chart(G, m, vals, step)}
      ${sc ? `<div class="op-leg" aria-hidden="true">${sc.cols.map(c => `<i style="background:${c}"></i>`).join("")}</div><div class="op-legt"><span>${sc.lab[0]}</span><span>${esc(d?.label || "")}</span><span>${sc.lab[2]}</span></div>` : ""}
      <p class="op-src">${d ? `Źródło: ${esc(d.source || "GUS, BDL")}. ` : ""}${st.zab ? "Granice 1914: OpenHistoricalMap. " : ""}${step.groups ? "" : "Mediana, czyli wartość typowej gminy w grupie."}${st.zab ? " Gminy przecięte granicą z 1914 r. (poniżej 80% w jednym państwie) pominięte." : ""}</p>`;
    ui.card.querySelector(".op-dots").innerHTML = st.steps.map((_, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("");
    ui.card.querySelector(".op-prev").disabled = idx === 0;
    ui.card.querySelector(".op-next").innerHTML = idx === st.steps.length - 1 ? `Inne opowieści${ic("caret-right")}` : `Dalej${ic("caret-right")}`;
    ui.card.querySelector(".op-sc").scrollTop = 0; ui.card.querySelector("h2").focus({ preventScroll: true });
    try { const u = new URL(location.href); u.searchParams.set("opowiesc", st.id); u.searchParams.set("krok", idx + 1); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ }
    window.Track?.("opowiesc", { id: st.id, krok: idx + 1 });
  }
  function go(i) { if (!story) return; if (i >= story.steps.length) { picker(); return; } idx = Math.max(0, i); render(); }
  function picker() {
    story = null; ui.card.hidden = true; ui.pick.hidden = false; unlayers();
    try { const u = new URL(location.href); u.searchParams.delete("krok"); u.searchParams.set("opowiesc", ""); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ }
    ui.pick.querySelector(".op-item")?.focus();
  }
  async function start(id, step = 0) {
    const st = STORIES.find(s => s.id === id); if (!st) return picker();
    ui.pick.hidden = true; ui.card.hidden = false; story = st; idx = Math.min(step, st.steps.length - 1);
    unlayers(); layers(st); map.fitBounds(POLAND, { padding: padding(), duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900 });
    render();
  }
  function shell() {
    const pick = document.createElement("div"); pick.className = "op-pick"; pick.setAttribute("role", "dialog"); pick.setAttribute("aria-label", "Opowieści o Polsce");
    pick.innerHTML = `<div><h2>Opowieści o Polsce</h2><p>Krótkie historie z danych 2477 gmin: mapa, wykres i kilka zdań. Gdy wybierzesz gminę, zobaczysz też jej wynik.</p><div class="op-list">${STORIES.map(s => `<button type="button" class="op-item" data-op-story="${s.id}"><span class="op-ii" style="background:${s.color}">${ic(s.icon)}</span><b>${esc(s.title)}</b><small>${esc(s.sub)}</small><small>${s.steps.length} kroków</small></button>`).join("")}</div></div><button type="button" class="op-x" data-op-close aria-label="Zamknij opowieści">${ic("x")}</button>`;
    const card = document.createElement("section"); card.className = "op-card"; card.hidden = true; card.setAttribute("aria-label", "Opowieść"); card.setAttribute("aria-live", "polite");
    card.innerHTML = `<div class="op-sc"></div><nav class="op-nav" aria-label="Kroki opowieści"><button type="button" class="op-prev">${ic("caret-left")}Wstecz</button><div class="op-dots" aria-hidden="true"></div><button type="button" class="op-next"></button></nav>`;
    document.body.append(pick, card);
    ui = { pick, card };
    pick.onclick = e => { const b = e.target.closest("[data-op-story]"); if (b) start(b.dataset.opStory); else if (e.target.closest("[data-op-close]")) close(); };
    card.onclick = e => { if (e.target.closest(".op-next")) go(idx + 1); else if (e.target.closest(".op-prev")) go(idx - 1); else if (e.target.closest("[data-op-close]")) close(); };
    // swipe na telefonie: w lewo dalej, w prawo wstecz
    let sx = null; card.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
    card.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) go(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  function onKey(e) {
    if (!ui || e.target.closest?.("input,select,textarea")) return;
    if (e.key === "Escape") { e.preventDefault(); story ? picker() : close(); }
    else if (story && (e.key === "ArrowRight" || e.key === "PageDown")) { e.preventDefault(); go(idx + 1); }
    else if (story && (e.key === "ArrowLeft" || e.key === "PageUp")) { e.preventDefault(); go(idx - 1); }
  }
  /* Aplikacja może podmienić styl podkładu (np. tuż po starcie z linku): wtedy warstwy opowieści wracają. */
  let rs = 0;
  function restyle() { if (!story || rs) return; rs = setTimeout(() => { rs = 0; if (story && map.style?._loaded && !map.getLayer("op-fill")) { layers(story); paintMap(story.steps[idx], story); } }, 120); }
  function onMove(e) {
    if (!story || app.isMobile()) return; const f = map.queryRenderedFeatures(e.point, { layers: ["op-fill"] })[0];
    if (!f) { if (tip) tip.hidden = true; return; }
    const k = f.properties.k, step = story.steps[idx], G = GROUPS[story.groups];
    const v = step.key ? values(step.key).get(k)?.value : null, g = G.of(k), lab = G.list.find(x => x[0] === g)?.[1];
    if (!tip) { tip = document.createElement("div"); tip.className = "op-tip"; document.body.append(tip); }
    tip.hidden = false; tip.innerHTML = `<b>${esc(Z.names.get(k) || k)}</b>${Number.isFinite(v) ? ` · ${nf(v, 1)} ${esc(Z.defs.get(step.key)?.unit || "")}` : ""}${lab ? `<br><small>${esc(lab)}</small>` : ""}`;
    tip.style.left = (e.originalEvent.clientX + 14) + "px"; tip.style.top = (e.originalEvent.clientY + 12) + "px";
  }
  async function open(id, step) {
    if (document.body.classList.contains("op-open")) { if (id) start(id, step); return; }
    window.Prezentacja?.isOpen?.() && window.Prezentacja.close(true);
    window.Struktura?.isOpen?.() && window.Struktura.close(true);
    window.StatsMap?.isOpen?.() && window.StatsMap.close();
    if (window.Dashboard?.isOpen?.()) await window.Dashboard.close();
    window.DistanceModule?.isOpen?.() && window.DistanceModule.close();
    document.body.classList.add("op-open"); window.UIHistory?.open("opowiesci", () => close(true));
    shell(); ui.pick.hidden = false; ui.pick.querySelector("p").textContent = "Wczytuję dane gmin…";
    try { await load(); } catch { app.toast?.("Dane gmin są chwilowo niedostępne"); close(); return; }
    if (!ui) return;
    ui.pick.querySelector("p").textContent = "Krótkie historie z danych 2477 gmin: mapa, wykres i kilka zdań. Gdy wybierzesz gminę, zobaczysz też jej wynik.";
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    hidden = map.getStyle().layers.filter(l => /^(municipal-|near-poi|poi-all|urz-link|adr-|stats-)/.test(l.id) && map.getLayoutProperty(l.id, "visibility") !== "none").map(l => l.id);
    hidden.forEach(l => map.setLayoutProperty(l, "visibility", "none"));
    addEventListener("keydown", onKey); map.on("mousemove", onMove); map.on("styledata", restyle);
    if (id) start(id, step || 0); else picker();
  }
  function close(silent) {
    if (!document.body.classList.contains("op-open")) return;
    document.body.classList.remove("op-open"); removeEventListener("keydown", onKey); map.off("mousemove", onMove); map.off("styledata", restyle); tip?.remove(); tip = null;
    unlayers(); hidden.splice(0).forEach(l => map.getLayer(l) && map.setLayoutProperty(l, "visibility", "visible"));
    ui?.pick.remove(); ui?.card.remove(); ui = null; story = null;
    if (!silent) window.UIHistory?.dismiss?.("opowiesci");
    try { const u = new URL(location.href); u.searchParams.delete("opowiesc"); u.searchParams.delete("krok"); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ }
  }
  window.Opowiesci = { open, close, isOpen: () => document.body.classList.contains("op-open"), stories: () => STORIES.map(s => s.id), go: i => go(i), state: () => ({ story: story?.id, idx }) };

  /* Wejście: przycisk w przełączniku trybów, w panelu Polska i w module bocznym; link ?opowiesc= */
  const addBtn = () => {
    const sw = document.querySelector(".mode-switch"); if (sw && !sw.querySelector("[data-open-opowiesci]")) sw.insertAdjacentHTML("beforeend", `<button type="button" data-open-opowiesci>${ic("book-open")}<span>Opowieści</span></button>`);
    const st = document.getElementById("statsSelected"); if (st && !document.querySelector(".stats-to-op")) st.insertAdjacentHTML("beforebegin", `<button type="button" class="stats-to-dash stats-to-op" data-open-opowiesci>${ic("book-open")}<span><b>Opowieści o Polsce</b><small>zabory, miasto i wieś, przedmieścia</small></span>${ic("caret-right")}</button>`);
    const sm = document.querySelector(".side-mods"); if (sm && !sm.querySelector("[data-open-opowiesci]")) sm.insertAdjacentHTML("beforeend", `<button type="button" data-open-opowiesci>${ic("book-open")}<span>Opowieści</span></button>`);
  };
  addBtn(); setTimeout(addBtn, 1500);
  document.addEventListener("click", e => { const b = e.target.closest("[data-open-opowiesci]"); if (b) { e.preventDefault(); open(b.dataset.openOpowiesci || null); }
    else if (e.target.closest(".mode-switch [data-mode-go]") && document.body.classList.contains("op-open")) close(); });
  const q = new URLSearchParams(location.search); if (q.has("opowiesc")) setTimeout(() => open(q.get("opowiesc") || null, Math.max(0, (+q.get("krok") || 1) - 1)), 600);
})();
