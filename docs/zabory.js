/* Podziały na mapie Polski: czy wskaźnik „widać” zaborami, podziałem na miasta i wsie, miastami wojewódzkimi (obecnymi i dawnymi) albo małymi miastami.
   Dane: data/zabory.json (gmina -> zabór wg granic OpenHistoricalMap; generator mapgen/zabory/zabory.py), dawne-woj.js (siedziby województw),
   typ gminy i ludność z karty gminy.
   To druga zakładka panelu „Polska”: na górze zabory (zdanie, mediany, kolory na mapie, wskaźniki, w których je najlepiej widać), pod spodem inne podziały.
   Miary na rangach: dla podziału na kilka grup epsilon² Kruskala-Wallisa (jaka część różnic między gminami przypada na różnice między grupami),
   dla jednej grupy (np. 18 miast wojewódzkich) prawdopodobieństwo, że gmina z grupy ma wyższą wartość niż gmina spoza niej (AUC). */
(function () {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, S = window.StatsModel;
  const $ = s => document.querySelector(s);
  const icon = (n, c = "") => `<svg class="ic ${c}" aria-hidden="true"><use href="icons/phosphor.svg#${n}"/></svg>`;
  const NAME = { ros: "rosyjski", pru: "pruski", aus: "austriacki" };
  const COLOR = { ros: "#c92a2a", pru: "#1c4fa1", aus: "#e8a317" };
  const MULTI = [0.15, 0.06], BIN = [0.7, 0.5]; // strong / weak: epsilon², |2·AUC − 1|
  const DW = window.DawneWoj || { dawne: {}, obecne: [] };
  let data = null, last = null, sel = null, overlay = null, rankFactor = "typ", sets = null, tlo = "w", ile = 8;
  const ranking = {}, liczy = {}, panel = $("#statsPanel"), ZP = "zakladka", naZaborach = () => panel?.dataset.zak === "zab";
  const load = () => data || (data = fetch("data/zabory.json").then(r => r.ok ? r.json() : null).catch(() => null));

  const TYP = { "gmina miejska": "m", "gmina miejsko-wiejska": "mw", "gmina wiejska": "w" };
  function groups() {
    if (sets) return sets;
    const g = window.StatsMap.gminy() || [], typ = {}, pop = {}, male = new Set();
    for (const x of g) { typ[x.k] = TYP[x.typ]; pop[x.k] = x.ludnosc; if (TYP[x.typ] === "m" && x.ludnosc > 0 && x.ludnosc < 20000) male.add(x.k); }
    sets = { typ, pop, male, woj: new Set(DW.obecne), dawne: new Set(Object.keys(DW.dawne)), ref: {} };
    // Cities are compared with gminy of similar size, otherwise every count (libraries, parcel lockers) just shows population.
    const range = set => { const p = [...set].map(k => pop[k]).filter(v => v > 0); return [Math.min(...p) * 0.8, Math.max(...p) * 1.25]; };
    const pick = (set, [lo, hi], ok = () => true) => new Set(g.filter(x => !set.has(x.k) && x.ludnosc >= lo && x.ludnosc <= hi && ok(x)).map(x => x.k));
    const rw = range(sets.woj), rd = range(sets.dawne), rm = range(male);
    sets.ref.woj = pick(sets.woj, [rw[0], Infinity]); sets.lo = { woj: rw[0] };
    sets.ref.dawne = pick(new Set([...sets.dawne, ...sets.woj]), rd, x => TYP[x.typ] !== "w"); sets.lo.dawne = rd;
    sets.ref.male = pick(male, rm); sets.lo.male = rm;
    return sets;
  }
  const FACTORS = [
    { id: "zab", name: "Zabory", verdict: "Widać zabory", kind: "multi", of: (k, Z) => Z[k]?.[0],
      rows: [["ros", "Rosyjski", COLOR.ros], ["aus", "Austriacki", COLOR.aus], ["pru1", "Pruski, w II RP", COLOR.pru], ["pru0", "Pruski, Niemcy do 1945", "#6d8fd0"]],
      sub: (k, Z) => { const z = Z[k]; return z && (z[0] === "pru" ? "pru" + z[2] : z[0]); } },
    { id: "typ", name: "Miasta i wsie", verdict: "Widać podział na miasta i wsie", kind: "multi", of: k => sets.typ[k],
      rows: [["m", "Gminy miejskie", "#5f3dc4"], ["mw", "Miejsko-wiejskie", "#1098ad"], ["w", "Wiejskie", "#5c940d"]] },
    { id: "woj", name: "Miasta wojewódzkie", verdict: "Widać tylko miasta wojewódzkie", kind: "bin", set: () => sets.woj, label: "18 siedzib województw",
      refLabel: () => `inne gminy od ${tys(sets.lo.woj)} mieszk.` },
    { id: "dawne", name: "Byłe miasta wojewódzkie", verdict: "Widać byłe miasta wojewódzkie", kind: "bin", set: () => sets.dawne, label: "31 dawnych stolic (1975–1998)",
      refLabel: () => `inne miasta ${tys(sets.lo.dawne[0])}–${tys(sets.lo.dawne[1])} mieszk.` },
    { id: "male", name: "Małe miasta", verdict: "Widać tylko małe miasta", kind: "bin", set: () => sets.male, label: "gminy miejskie do 20 tys. mieszkańców",
      refLabel: () => `inne gminy do ${tys(sets.lo.male[1])} mieszk.` }
  ];

  const tys = v => v >= 1e4 ? `${Math.round(v / 1e3)} tys.` : Math.round(v).toLocaleString("pl-PL");
  /* Spearman correlation of the indicator with population: above SIZE the city comparisons only repeat "big towns have more". */
  const SIZE = 0.75;
  function sizeDriven(R) {
    const P = R.map(([k], i) => [i, sets.pop[k]]).filter(x => x[1] > 0).sort((a, b) => a[1] - b[1]);
    const n = P.length; if (n < 100) return false;
    let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
    P.forEach(([i], j) => { const x = R[i][1], y = j + 1; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; });
    const r = (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
    return r > SIZE;
  }
  /* Ranks of all gminy with a value: [[k, rank]], ties get the mean rank. */
  function ranked(values) {
    const rows = [];
    for (const [k, o] of values) if (Number.isFinite(o.value)) rows.push([k, o.value]);
    rows.sort((a, b) => a[1] - b[1]);
    const n = rows.length, out = new Array(n);
    for (let i = 0; i < n;) { let j = i; while (j + 1 < n && rows[j + 1][1] === rows[i][1]) j++; for (let t = i; t <= j; t++) out[t] = [rows[t][0], (i + j) / 2 + 1]; i = j + 1; }
    return out; // ranks are monotone in the value, so they also order the city comparisons
  }
  /* Strength of one factor: {e, norm, level, auc?}. */
  function measure(f, R, Z, size) {
    if (f.kind === "multi") {
      const sum = {}, cnt = {}; let n = 0;
      for (const [k, r] of R) { const gr = f.of(k, Z); if (!gr) continue; sum[gr] = (sum[gr] || 0) + r; cnt[gr] = (cnt[gr] || 0) + 1; n++; }
      if (n < 100 || Object.keys(cnt).length < 2) return null;
      // ranks restricted to gminy in a group; R covers nearly all of them, so the mean rank is used as is
      let h = 0; const all = Object.values(sum).reduce((a, b) => a + b, 0) / n;
      for (const gr in sum) h += cnt[gr] * (sum[gr] / cnt[gr] - all) ** 2;
      h *= 12 / (n * (n + 1));
      const e = Math.max(0, Math.min(1, h / (n - 1)));
      return { e, norm: e / MULTI[0], level: e >= MULTI[0] ? "strong" : e >= MULTI[1] ? "weak" : "none" };
    }
    if (size) return { e: 0, norm: 0, level: "size" };
    const set = f.set(), ref = sets.ref[f.id], rr = [];
    for (const [k, v] of R) if (set.has(k)) rr.push([v, 1]); else if (ref.has(k)) rr.push([v, 0]);
    rr.sort((a, b) => a[0] - b[0]);
    let r1 = 0, n1 = 0;
    for (let i = 0; i < rr.length;) { let j = i; while (j + 1 < rr.length && rr[j + 1][0] === rr[i][0]) j++; for (let t = i; t <= j; t++) if (rr[t][1]) { r1 += (i + j) / 2 + 1; n1++; } i = j + 1; }
    const n0 = rr.length - n1;
    if (n1 < 8 || n0 < 12) return null;
    const auc = (r1 - n1 * (n1 + 1) / 2) / (n1 * n0), e = Math.abs(2 * auc - 1);
    return { e, auc, norm: e / BIN[0], level: e >= BIN[0] ? "strong" : e >= BIN[1] ? "weak" : "none" };
  }
  const say = (f, m) => m.level === "size" ? "zależy od wielkości gminy" : f.kind === "multi" ? `${Math.round(m.e * 100)}% różnic` : m.auc >= 0.5 ? `wyżej niż ${Math.round(m.auc * 100)}% podobnych gmin` : `niżej niż ${Math.round((1 - m.auc) * 100)}% podobnych gmin`;
  function medians(values, f, Z) {
    const g = {};
    const add = (key, v) => (g[key] || (g[key] = [])).push(v);
    for (const [k, o] of values) {
      if (!Number.isFinite(o.value)) continue;
      if (f.kind === "bin") { if (f.set().has(k)) add("in", o.value); else if (sets.ref[f.id].has(k)) add("out", o.value); }
      else { const key = f.sub ? f.sub(k, Z) : f.of(k, Z); if (key) add(key, o.value); }
    }
    const med = a => { a.sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    return Object.fromEntries(Object.entries(g).map(([k, a]) => [k, { m: med(a), n: a.length }]));
  }

  /* --- map overlays: partition lines, or an outline of the chosen group of gminy --- */
  function zabLayers(d) {
    if (!map.getSource("zabory-lines")) {
      map.addSource("zabory-lines", { type: "geojson", data: d.granice, attribution: "Granice 1914: OpenHistoricalMap" });
      const pos = { ros: [21.2, 52.0], pru: [16.9, 52.9], aus: [21.0, 49.9] };
      map.addSource("zabory-labels", { type: "geojson", data: { type: "FeatureCollection", features: Object.entries(pos).map(([z, c]) => ({ type: "Feature", properties: { t: "Zabór " + NAME[z] }, geometry: { type: "Point", coordinates: c } })) } });
    }
    const font = ["Barlow Semi Condensed Medium"];
    if (!map.getSource("zabory-obszary")) map.addSource("zabory-obszary", { type: "geojson", data: d.obszary });
    if (!map.getLayer("zabory-tlo")) map.addLayer({ id: "zabory-tlo", type: "fill", source: "zabory-obszary", filter: ["has", "z"], paint: { "fill-color": ["match", ["get", "z"], "ros", COLOR.ros, "pru", COLOR.pru, COLOR.aus], "fill-opacity": 0.72 } });
    if (!map.getLayer("zabory-case")) map.addLayer({ id: "zabory-case", type: "line", source: "zabory-lines", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 4.5, 9, 8], "line-opacity": 0.9 } });
    if (!map.getLayer("zabory-1939")) map.addLayer({ id: "zabory-1939", type: "line", source: "zabory-lines", filter: ["==", ["get", "t"], "1939"], paint: { "line-color": "#111318", "line-opacity": 0.75, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.3, 9, 2.2], "line-dasharray": [2, 1.6] } });
    if (!map.getLayer("zabory-line")) map.addLayer({ id: "zabory-line", type: "line", source: "zabory-lines", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#111318", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 2.2, 9, 4] } });
    if (!map.getLayer("zabory-label")) map.addLayer({ id: "zabory-label", type: "symbol", source: "zabory-labels", layout: { "text-field": ["get", "t"], "text-font": font, "text-size": ["interpolate", ["linear"], ["zoom"], 5, 13, 8, 18], "text-letter-spacing": 0.08, "text-transform": "uppercase", "text-allow-overlap": true }, paint: { "text-color": "#111318", "text-halo-color": "#ffffff", "text-halo-width": 2.2 } });
  }
  function groupLayer(keys) {
    if (!map.getSource("stats-gminy")) return;
    const filter = ["in", ["get", "k"], ["literal", keys]];
    if (!map.getLayer("podzial-case")) {
      map.addLayer({ id: "podzial-case", type: "line", source: "stats-gminy", filter, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 3.4, 9, 6] } });
      map.addLayer({ id: "podzial-line", type: "line", source: "stats-gminy", filter, paint: { "line-color": "#111318", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.6, 9, 3] } });
    }
    map.setFilter("podzial-case", filter); map.setFilter("podzial-line", filter);
  }
  function hideAll() {
    for (const id of ["zabory-tlo", "zabory-case", "zabory-1939", "zabory-line", "zabory-label", "podzial-case", "podzial-line"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
  }
  async function setOverlay(id) {
    overlay = id; hideAll(); if (!id) return;
    if (id === "zab") {
      const d = await load(); if (!d) { app.toast("Dane zaborów są chwilowo niedostępne"); return; }
      zabLayers(d); if (overlay !== "zab") return; for (const l of ["zabory-tlo", "zabory-case", "zabory-1939", "zabory-line", "zabory-label"]) if (map.getLayer(l)) map.setLayoutProperty(l, "visibility", l !== "zabory-tlo" || tlo === "z" ? "visible" : "none");
      return;
    }
    const f = FACTORS.find(x => x.id === id);
    const keys = f.kind === "bin" ? [...f.set()] : Object.keys(sets.typ).filter(k => sets.typ[k] === "m");
    groupLayer(keys); for (const l of ["podzial-case", "podzial-line"]) map.setLayoutProperty(l, "visibility", "visible");
  }

  /* --- panel card --- */
  function selLine(k, Z) {
    if (!k) return "";
    const g = window.StatsMap.gminy().find(x => x.k === k); if (!g) return "";
    const z = Z[k], bits = [];
    if (z) bits.push(`zabór ${NAME[z[0]]}${z[0] === "pru" ? (z[2] ? ", w II RP" : ", w Niemczech do 1945") : ""}${z[1] < 90 ? ` (granica przecinała gminę, ${z[1]}% powierzchni)` : ""}`);
    if (sets.woj.has(k)) bits.push("miasto wojewódzkie");
    if (DW.dawne[k]) bits.push(`kiedyś stolica województwa ${DW.dawne[k][0]}`);
    if (sets.male.has(k)) bits.push("małe miasto");
    return `<p class="zab-sel">${esc(g.n)}: ${esc(bits.join(", ") || g.typ || "")}.</p>`;
  }
  /* Pogoda, słońce i gleby układają się same: różnica między zaborami nic tu nie mówi o historii. */
  const PRZYRODA = /^(slonce_|imgw_|pory_|ghi|pvout|wiatr|susza_|lasy_|geotermia|wysok|spadek)/;
  const wiersz = (def, m, f) => `<li><button type="button" data-zab-show="${esc(def.key)}" data-zab-sf="${f.id}"${last?.def.key === def.key ? ' aria-current="true"' : ""}><span>${esc(def.label)}<small>${esc(def.category)}</small></span><b>${esc(say(f, m))}</b></button></li>`;
  async function render(detail) {
    last = detail;
    const box = $("#statsZabory"); if (!box || !naZaborach()) return;
    const d = await load(); if (last !== detail || !naZaborach()) return;
    if (!d) { box.innerHTML = `<p class="zab-src">Dane zaborów są chwilowo niedostępne. Spróbuj za chwilę.</p>`; return; }
    groups(); if (!overlay) setOverlay("zab");
    const Z = d.gminy, def = detail.def, kat = !!def.cat, otw = box.querySelector(".zab-inne")?.open;
    const R = kat ? [] : ranked(detail.values), size = !kat && sizeDriven(R), res = kat ? [] : FACTORS.map(f => ({ f, m: measure(f, R, Z, size) })).filter(x => x.m), zb = res.find(x => x.f.id === "zab"), inne = res.filter(x => x.f.id !== "zab");
    const zdanie = kat ? ["Tu nie ma czego mierzyć", "Ta mapa pokazuje komitety, a nie liczby. Wybierz wskaźnik z listy niżej."] : PRZYRODA.test(def.key) ? ["To sprawa przyrody, nie zaborów", "Słońce, pogoda i gleby różnią się między częściami kraju same z siebie. Wybierz niżej wskaźnik, który zależał od ludzi."] : !zb ? ["Za mało danych", "Ten wskaźnik zna zbyt mało gmin, żeby porównać zabory."] :
      [{ strong: "Tu zabory widać wyraźnie", weak: "Tu zabory widać słabo", none: "Tu zaborów prawie nie widać" }[zb.m.level], `Dawna granica odpowiada za ${Math.round(zb.m.e * 100)}% różnic między gminami. Niżej typowa gmina w każdej części kraju.`];
    const lvl = { strong: "wyraźnie", weak: "słabo", none: "prawie wcale", size: "nie oceniam" };
    const row = x => { const open = sel === x.f.id && overlay === sel;
      return `<li class="zab-f is-${x.m.level}${open ? " is-open" : ""}"><button type="button" data-zab-f="${x.f.id}" aria-expanded="${open}"${x.m.level === "size" ? " disabled" : ""}><span>${esc(x.f.name)}<small>${lvl[x.m.level]} · ${esc(say(x.f, x.m))}</small></span><em><s style="width:${Math.min(100, x.m.norm * 100).toFixed(0)}%"></s></em><i>${open ? "Ukryj" : "Pokaż"}</i></button>${open ? detailHtml(x, detail, Z) : ""}</li>`; };
    box.innerHTML = `<div class="zab-head${zb?.m.level === "strong" ? " is-strong" : ""}">${icon("zabory", "zab-ic")}<div><b>${zdanie[0]}</b><p>${zdanie[1]}</p></div></div>
      ${zb ? detailHtml(zb, detail, Z) : ""}${selLine(detail.selectedId, Z)}
      <div class="stats-seg zab-tlo" role="group" aria-label="Kolory na mapie"><button type="button" data-zab-tlo="w" aria-pressed="${tlo === "w"}">Kolory wskaźnika</button><button type="button" data-zab-tlo="z" aria-pressed="${tlo === "z"}">Kolory zaborów</button></div>
      <h3 class="zab-h">Gdzie zabory widać najlepiej</h3><div id="zabTop"></div>
      <button type="button" class="zab-more" data-zab-op>${icon("book-open")}Przeczytaj opowieść „Zabory wciąż widać”</button>
      <details class="zab-inne"${otw || sel && sel !== "zab" ? " open" : ""}><summary>Inne podziały Polski</summary>${inne.length ? `<ol class="zab-fs">${inne.map(row).join("")}</ol>` : ""}<h3 class="zab-h">Gdzie je najlepiej widać</h3><div id="zabRank"></div></details>
      <p class="zab-src">Liczby przy kolorach to mediany: połowa gmin ma więcej, połowa mniej. Granice z 1914 r. według <a href="https://www.openhistoricalmap.org/" target="_blank" rel="noopener noreferrer">OpenHistoricalMap</a>, linia przerywana to granica polsko-niemiecka z lat 1922–1939. Miasta porównujemy z gminami podobnej wielkości, a dawne stolice to podział z 1975 r.</p>`;
    drawTop(); if (box.querySelector(".zab-inne").open) drawRank();
  }
  function detailHtml(x, detail, Z) {
    const M = medians(detail.values, x.f, Z), def = detail.def;
    const rows = x.f.kind === "bin" ? [["in", x.f.label[0].toUpperCase() + x.f.label.slice(1), "#111318"], ["out", x.f.refLabel()[0].toUpperCase() + x.f.refLabel().slice(1), "#adb5bd"]] : x.f.rows;
    const vals = rows.map(r => M[r[0]]?.m).filter(Number.isFinite), lo = Math.min(0, ...vals), hi = Math.max(...vals, 1e-9);
    const li = ([key, label, color]) => { const v = M[key]; if (!v?.n) return ""; const w = Math.max(2, ((v.m - lo) / (hi - lo || 1)) * 100);
      return `<li><span><i style="background:${color}"></i>${esc(label)}<small>${v.n.toLocaleString("pl-PL")} gmin</small></span><em><s style="width:${w.toFixed(1)}%;background:${color}"></s></em><b>${esc(S.format(v.m, def.digits))}</b></li>`; };
    return `<ol class="zab-med" aria-label="Mediana wskaźnika w grupach">${rows.map(li).join("")}</ol>`;
  }

  /* Wszystkie wskaźniki ustawione według siły jednego podziału; liczone raz, na żądanie, porcjami, żeby strona nie stanęła. */
  const buildRank = fid => liczy[fid] || (liczy[fid] = (async () => {
    const d = await load(); if (!d) { delete liczy[fid]; return null; }
    groups(); const f = FACTORS.find(x => x.id === fid), out = []; let t0 = performance.now();
    for (const def of window.StatsMap.defs().filter(x => !x.cat && !(fid === "zab" && PRZYRODA.test(x.key)))) {
      const R = ranked(window.StatsMap.series(def)), m = measure(f, R, d.gminy, f.kind === "bin" && sizeDriven(R));
      if (m && m.level !== "size") out.push([def, m]);
      if (performance.now() - t0 > 24) { await new Promise(r => setTimeout(r)); t0 = performance.now(); }
    }
    return ranking[fid] = out.sort((a, b) => b[1].norm - a[1].norm);
  })());
  async function drawTop() {
    const el = $("#zabTop"); if (!el) return; const f = FACTORS[0];
    if (!ranking.zab) { el.innerHTML = `<p class="zab-src" role="status">Sprawdzam wszystkie wskaźniki…</p>`; await buildRank("zab"); if (!el.isConnected) return; }
    const W = ranking.zab || [], ile1 = {}, L = ile > 8 ? W : W.filter(([d]) => { const g = d.key.split("_")[0]; return (ile1[g] = (ile1[g] || 0) + 1) <= 2; }); el.innerHTML = `<ol class="zab-rank">${L.slice(0, ile).map(([d, m]) => wiersz(d, m, f)).join("")}</ol>${L.length > ile && ile < 40 ? `<button type="button" class="zab-more" data-zab-wiecej>Pokaż więcej</button>` : ""}`;
  }
  async function drawRank() {
    const el = $("#zabRank"); if (!el) return; const f = FACTORS.find(x => x.id === rankFactor);
    const chips = `<div class="zab-chips">${FACTORS.slice(1).map(x => `<button type="button" data-zab-rf="${x.id}" aria-pressed="${x.id === rankFactor}">${esc(x.name)}</button>`).join("")}</div>`;
    if (!ranking[f.id]) { el.innerHTML = chips + `<p class="zab-src" role="status">Sprawdzam wszystkie wskaźniki…</p>`; await buildRank(f.id); if (!el.isConnected || rankFactor !== f.id) return; }
    el.innerHTML = chips + `<ol class="zab-rank">${(ranking[f.id] || []).slice(0, 10).map(([d, m]) => wiersz(d, m, f)).join("")}</ol>`;
  }

  /* --- zakładka --- */
  function adres(on) { try { const u = new URL(location.href); on ? u.searchParams.set(ZP, "zabory") : u.searchParams.delete(ZP); history.replaceState(history.state, "", u); } catch { /* adres to tylko ułatwienie */ } }
  async function zakladka(id) {
    if (!panel || panel.dataset.zak === id) return; panel.dataset.zak = id;
    panel.querySelectorAll("[data-stab]").forEach(b => { const j = b.dataset.stab === id; b.setAttribute("aria-selected", String(j)); b.tabIndex = j ? 0 : -1; });
    sel = null; adres(id === "zab"); panel.scrollTop = 0; await setOverlay(id === "zab" ? "zab" : null); if (last) render(last);
  }
  async function open() { app.closeLayers?.(); if (!window.StatsMap.isOpen()) await window.Dashboard?.go("statystyki"); await zakladka("zab"); if (app.isMobile?.() && document.body.classList.contains("stats-mini")) $("#statsHandle")?.click(); }
  if (new URLSearchParams(location.search).get(ZP) === "zabory") { let raz = 0; document.addEventListener("stats:render", () => { if (!raz++) zakladka("zab"); }); }
  panel?.querySelector(".stats-tabs")?.addEventListener("keydown", e => { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); const b = panel.querySelector('[data-stab][aria-selected="false"]'); zakladka(b.dataset.stab); b.focus(); });

  document.addEventListener("stats:render", e => render(e.detail));
  document.addEventListener("stats:close", () => { overlay = null; hideAll(); if (naZaborach()) adres(false); });
  document.addEventListener("plots:basemap", () => { if (overlay) setTimeout(() => setOverlay(overlay), 300); });
  document.addEventListener("toggle", e => { if (e.target.matches?.(".zab-inne") && e.target.open) drawRank(); }, true);
  document.addEventListener("click", async e => {
    const zk = e.target.closest("[data-stab]"); if (zk) return zakladka(zk.dataset.stab);
    if (e.target.closest("[data-zabory]")) return open();
    const tb = e.target.closest("[data-zab-tlo]"); if (tb) { tlo = tb.dataset.zabTlo; sel = null; panel.dataset.tlo = tlo; await setOverlay("zab"); if (last) render(last); return; }
    if (e.target.closest("[data-zab-op]")) { try { (await (window.Opowiesci || window.AtlasLoadStories())).open("zabory"); } catch { app.toast("Opowieść nie wczytała się. Spróbuj jeszcze raz."); } return; }
    if (e.target.closest("[data-zab-wiecej]")) { ile += 16; return drawTop(); }
    const fb = e.target.closest("[data-zab-f]");
    if (fb) { const id = fb.dataset.zabF, off = sel === id && overlay === id; sel = off ? null : id; await setOverlay(off ? "zab" : id); if (last) render(last); return; }
    const rf = e.target.closest("[data-zab-rf]"); if (rf) { rankFactor = rf.dataset.zabRf; drawRank(); return; }
    const b = e.target.closest("[data-zab-show]");
    if (b) { sel = b.dataset.zabSf === "zab" ? null : b.dataset.zabSf; tlo = panel.dataset.tlo = "w"; await setOverlay(sel || "zab"); window.StatsMap.open(b.dataset.zabShow, { keepView: true }); }
  });
  window.Zabory = { toggle: v => setOverlay(v === false ? null : "zab"), measure, open, zakladka };
})();
