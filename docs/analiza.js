/* Pomiary i analizy: jedno okno z pięcioma trybami. Punkt i obszar sprawdzają wszystko, co da się odczytać z urzędowych źródeł, razem z energią
   (analiza-dane.js), odległość i pole liczą się w układzie PL-1992, profil terenu bierze wysokości z modelu GUGiK, a cienie powstają z obrysów i wysokości budynków.
   Otwiera je przycisk [data-analiza] (wartość jak w adresie), window.AtlasAnaliza albo ?analiza=typ:lon,lat;lon,lat. Rachunki i testy: analiza-model.js. */
window.Analiza = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map, M = window.AnalizaModel, D = window.AnalizaDane; if (!map || !M || !D) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = D.fmt, odm = D.odm, mobil = () => innerWidth < 768, ruch = () => document.documentElement.matches(".bez-ruchu,.no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 700;
  const dl = m => m < 1000 ? `${fmt(m, m < 100 ? 1 : 0)}\u00a0m` : `${fmt(m / 1000, m < 1e5 ? 2 : 0)}\u00a0km`, zeg = m => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
  const TRYBY = [["punkt", "Punkt"], ["obszar", "Obszar"], ["odleglosc", "Odległość"], ["profil", "Profil terenu"], ["cien", "Cienie"]], MAX_HA = 5000;
  const POLA = { punkt: "Stuknij miejsce na mapie. Sprawdzimy plan, teren, sieci, zagrożenia i energię.", obszar: "Stuknij kolejne rogi obszaru. Kończysz na pierwszym punkcie.", odleglosc: "Stuknij początek i kolejne punkty trasy.", profil: "Stuknij początek i koniec linii. Pokażemy, jak wznosi się teren.", cien: "Stuknij miejsce, a pokażemy cienie budynków o wybranej porze." };
  const css = `
body.analiza-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab,#analizaFab){display:none!important}body.analiza-on .maplibregl-canvas-container.maplibregl-interactive{cursor:crosshair}
.an[hidden],.an [hidden]{display:none!important}
.an{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:410px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 8px 30px rgba(20,30,40,.18);font:15px/1.45 var(--ui);overscroll-behavior:contain;scrollbar-width:thin}
.an button,.an input{font:inherit;color:inherit}.an button{cursor:pointer;touch-action:manipulation}.an svg{fill:currentColor}
.an-g{display:flex;align-items:flex-start;gap:10px}.an-g>div{flex:1;min-width:0}.an h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}
.an-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.an-x svg{width:18px;height:18px}
.an-p{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:12px;padding:4px;border-radius:14px;background:#eef1f3}.an-p button{grid-column:span 2;min-height:40px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14.5px;font-weight:600;color:#4a515c;line-height:1.15}.an-p button:nth-child(n+4){grid-column:span 3}.an-p.c button{grid-column:auto}.an-p.c{grid-template-columns:repeat(var(--n),1fr)}.an-p button[aria-pressed=true]{background:#306078;color:#fff}
.an-i{margin:12px 0 0;color:#3d434c}.an-s{margin-top:10px}.an-s input,.an-d input{width:100%;box-sizing:border-box;min-height:44px;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;font-size:16px}
.an-l{margin:4px 0 0;padding:0;list-style:none}.an-l button{display:block;width:100%;min-height:44px;padding:6px 12px;border:0;border-radius:10px;background:none;text-align:left}.an-l button:hover,.an-l button:focus-visible{background:#eef1f3}.an-l small{display:block;color:#6b7078;font-size:12.5px}
.an-m{margin-top:12px}.an-m strong{display:block;font-size:30px;line-height:1.1;letter-spacing:-.02em;color:#254b5d}.an-m p{margin:4px 0 0;color:#3d434c}.an-m.t strong{font-size:21px;line-height:1.2}
.an-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.an-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important}.an-2 .an-b{margin:0}.an-b svg{width:18px;height:18px}.an-b.gl{background:#306078;color:#fff}.an-b:disabled{opacity:.45;cursor:default}
.an-t{width:100%;border-collapse:collapse;font-size:14px}.an-t td{padding:7px 0;border-bottom:1px solid #eceef1;vertical-align:baseline;color:#1b1e24}.an-t td:last-child{text-align:right;font-weight:650;padding-left:12px}.an-t small{display:block;color:#6b7078;font-size:12.5px;font-weight:400;line-height:1.35}.an-t tr:last-child td{border:0}
.an-o{margin:10px 0 0;padding:0;list-style:none}.an-o li{display:flex;gap:9px;padding:5px 0;font-size:14.5px;line-height:1.4}.an-o svg{flex:none;width:20px;height:20px;margin-top:1px;fill:currentColor}.an-o .ok svg{color:#2b8a3e}.an-o .uw svg{color:#c77700}.an-o .zle svg{color:#c92a2a}
.an-f{margin:0;border-top:1px solid #e6e8ec}.an-r0{margin-top:14px}.an .an-f>summary{min-height:60px;display:flex;align-items:center;gap:12px;padding:8px 0;box-sizing:border-box;list-style:none;cursor:pointer;color:#1b1e24}.an-f>summary::-webkit-details-marker{display:none}.an-f>summary>span{flex:1;min-width:0}.an-f>summary b{display:block;font-size:15.5px;font-weight:650;line-height:1.25}.an-f>summary small{display:block;margin-top:2px;font-size:14px;line-height:1.35;color:#565b66}.an-f>summary>svg{flex:none;width:22px;height:22px;color:#306078}.an-f>summary>svg:last-child{width:18px;height:18px;transition:transform .2s}.an-f[open]>summary>svg:last-child{transform:rotate(180deg)}.an-f>div{padding:2px 0 16px}.an-f p{margin:0 0 10px;color:#3d434c;font-size:14.5px;line-height:1.5}.an-f h4,.an-rp h4{margin:14px 0 2px;font-size:14.5px;font-weight:650;letter-spacing:0;text-transform:none;color:#254b5d}.an-f h4:first-child{margin-top:0}
.an-f .an-u,.an-f .an-z,.an-u{margin:8px 0 0;color:#6b7078;font-size:13px;line-height:1.45}.an-pa{margin:0 0 8px;padding:0;list-style:none;font-size:14px}.an-pa li{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:5px 0}.an-pa i{grid-column:1/-1;display:block;height:7px;margin-top:3px;border-radius:4px;background:#eef1f3}.an-pa s{display:block;height:100%;border-radius:4px;background:#306078}.an-pa small{grid-column:1/-1;color:#6b7078;font-size:12.5px;margin-top:2px}
.an-hip{display:block;width:100%;height:auto;margin:12px 0 0}.an-kl,.an-f .an-kl{display:flex;align-items:center;gap:3px;margin:8px 0 0;font-size:13px;color:#3d434c}.an-kl i{width:24px;height:12px;border-radius:3px;background:var(--c)}.an-kl span:first-child{margin-right:6px}.an-kl span:last-child{margin-left:6px}
.an-sl,.an-w svg.an-pr{display:block;width:100%;height:auto}.an-sl text,.an-pr text{font:11.5px var(--ui);fill:#565b66}.an-pr{touch-action:pan-y}.an-kw{position:relative;margin-top:10px}.an-dy{position:absolute;top:0;z-index:1;padding:6px 10px;border-radius:10px;background:#1b1e24;color:#fff;font-size:12.5px;line-height:1.4;pointer-events:none;white-space:nowrap}
.an-pl .plan-result{margin:0 0 10px;padding:0;border:0;background:none;box-shadow:none}.an-pl .plan-result h3{margin:0 0 4px;font-size:14px}.an-pl a{color:#254b5d}
.an-d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.an-cz{display:flex;align-items:center;gap:10px;margin-top:10px}.an-cz b{font-size:24px;letter-spacing:-.02em;color:#254b5d;min-width:64px}.an-cz button{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:#306078;color:#fff}.an-cz button svg{width:18px;height:18px}.an-cz span{color:#565b66;font-size:14px;line-height:1.3}
.an-cs{margin-top:8px}.an-cs input{display:block;width:100%;height:30px;margin:0;accent-color:#306078;cursor:pointer;touch-action:pan-y}.an-sp{position:relative;height:9px;border-radius:5px;background:#c3ccd3;overflow:hidden}.an-sp i{position:absolute;top:0;bottom:0;background:#f0b000}.an-ko{display:flex;justify-content:space-between;color:#6b7078;font-size:13px}
.an-w1{width:18px;height:18px;border:3px solid #306078;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(20,30,40,.4);box-sizing:border-box;cursor:grab}.an-w1::before{content:"";position:absolute;inset:-13px}.an-w1.p{background:#306078;border-color:#fff}.an-w1.kon{border-color:#c2255c}.an-pk{width:26px;height:26px;border:4px solid #fff;border-radius:50%;background:#c2255c;box-shadow:0 2px 8px rgba(20,30,40,.45);box-sizing:border-box}.an-mp{width:14px;height:14px;border:3px solid #fff;border-radius:50%;background:#c2255c;box-shadow:0 1px 5px rgba(20,30,40,.45);box-sizing:border-box;pointer-events:none}
.an :is(button,input,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
.an-rps{columns:2;column-gap:34px;margin-top:22px}.an-rp{margin:0 0 24px;break-inside:avoid}.an-rp h2{margin:0;font-size:17px}.an-rp p{margin:0 0 6px}.an-rp h2+p{margin:2px 0 6px;color:#254b5d;font-weight:600}.an-rp .an-b{display:none}.an-rp .an-z{color:#6e6e73;font-size:11px;margin:6px 0 0}.report .an-t{font-size:12.5px}.report .an-t td{padding:5px 0}.report .an-pa{font-size:12.5px}.report .an-hip{max-width:240px!important}.report .an-pl h3{font-size:12.5px}.report .an-o{columns:2;column-gap:24px}.report .an-o li{font-size:12.5px;break-inside:avoid}.an-rps~.rep-doc .rep-src,.rep-doc:has(.an-rps)~.rep-doc .rep-src{columns:2;column-gap:34px}.an-rps~.rep-doc li,.rep-doc:has(.an-rps)~.rep-doc li{break-inside:avoid}
@media screen and (max-width:767px){.an{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:52dvh;padding:12px 14px;border-radius:18px}.an h2{font-size:19px}.an-g{align-items:center}.an-p{margin-top:8px}.an-p button{min-height:38px}.an-i{margin-top:9px;font-size:14.5px}.an-m strong{font-size:26px}.report .an-o,.an-rps{columns:auto}
 body.analiza-on.layers-open .an{display:none}body.analiza-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}}
html:not(.no-anim):not(.bez-ruchu) .an:not([hidden]){animation:an .3s cubic-bezier(.2,1,.4,1)}@keyframes an{from{opacity:0;transform:translateY(12px)}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  let box = null, okno = null, on = false, tryb = "punkt", P = [], gotowy = false, promien = 0, kolo = null, wyn = null, otw = new Set(), nr = 0, kur = null, t = 0, rf = 0, znaki = [], mapaPkt = null, prof = null, szuk = [], wroc = null;
  const FC = f => ({ type: "FeatureCollection", features: f }), obiekt = (type, coordinates, properties = {}) => ({ type: "Feature", properties, geometry: { type, coordinates } });
  const margines = () => mobil() ? { top: 90, left: 40, right: 40, bottom: (box?.offsetHeight || 300) + 100 } : { top: 70, right: 100, bottom: 70, left: 490 };

  /* ---------- rysunek na mapie ---------- */
  function warstwy() {
    if (!on || !map.isStyleLoaded() && !map.style?._loaded) return; for (const i of ["an-g", "an-e"]) if (!map.getSource(i)) { map.addSource(i, { type: "geojson", data: FC([]) }); app.registerOverlaySource?.(i); }
    const lay = l => { if (!map.getLayer(l.id)) map.addLayer(l); };
    lay({ id: "an-f", type: "fill", source: "an-g", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#306078", "fill-opacity": .14 } });
    lay({ id: "an-l0", type: "line", source: "an-g", filter: ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#fff", "line-width": 6 } });
    lay({ id: "an-l", type: "line", source: "an-g", filter: ["==", ["geometry-type"], "LineString"], layout: { "line-join": "round" }, paint: { "line-color": "#306078", "line-width": 3, "line-opacity": ["case", ["==", ["get", "s"], 1], .5, 1] } });
    lay({ id: "an-p", type: "circle", source: "an-g", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 8, "circle-color": "#c2255c", "circle-stroke-color": "#fff", "circle-stroke-width": 3 } }); // widoczny też na zdjęciu mapy w raporcie
    lay({ id: "an-e", type: "symbol", source: "an-e", layout: { "text-field": ["get", "n"], "text-size": 13.5, "text-font": ["Barlow Semi Condensed Medium"], "text-allow-overlap": false, "text-padding": 1 }, paint: { "text-color": "#173442", "text-halo-color": "#fff", "text-halo-width": 2.4 } });
    rysuj(); cienWarstwa();
  }
  function rysuj() {
    if (!map.getSource("an-g")) return; const linia = tryb === "odleglosc" || tryb === "profil", Q = [...P], zywy = kur && !gotowy && P.length && (linia || tryb === "obszar") && !promien, G = [], E = [];
    if (tryb === "punkt" && Q[0]) G.push(obiekt("Point", Q[0]));
    if (linia || tryb === "obszar") {
      if (tryb === "obszar" && (gotowy ? Q.length : Q.length + !!zywy) > 2) G.push(obiekt("Polygon", [[...Q, ...(zywy ? [kur] : []), Q[0]]]));
      if (Q.length > 1) G.push(obiekt("LineString", gotowy ? [...Q, Q[0]] : Q)); if (zywy) G.push(obiekt("LineString", [Q[Q.length - 1], kur], { s: 1 }));
      const O = gotowy ? [...Q, Q[0]] : zywy ? [...Q, kur] : Q; if (!kolo && O.length < 30) for (let i = 1; i < O.length; i++) { const [a, b] = [O[i - 1], O[i]], A = map.project(a), B = map.project(b); if (Math.hypot(A.x - B.x, A.y - B.y) > 54) E.push(obiekt("Point", [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { n: dl(M.odleglosc(a, b)) })); }
    }
    map.getSource("an-g").setData(FC(G)); map.getSource("an-e").setData(FC(E));
  }
  const znak = (kl, p, o = {}) => { const e = document.createElement("div"); e.className = kl; e.setAttribute("aria-hidden", "true"); return new maplibregl.Marker({ element: e, ...o }).setLngLat(p).addTo(map); };
  function stawZnaki() {
    for (const q of znaki) q.remove(); znaki = []; if (!on) return; if (tryb === "punkt" || tryb === "cien") { if (P[0]) znaki.push(znak("an-pk", P[0])); return; } if (kolo || P.length > 80) return;
    P.forEach((p, i) => { const q = znak(`an-w1${i ? "" : " p"}${tryb === "obszar" && !i && P.length > 2 && !gotowy ? " kon" : ""}`, p, { draggable: true }); q.on("drag", () => { const l = q.getLngLat(); P[i] = [l.lng, l.lat]; kur = null; rysuj(); liczby(); }); q.on("dragend", () => zmiana()); znaki.push(q); });
  }
  const zdejmij = () => { for (const i of ["an-e", "an-p", "an-l", "an-l0", "an-f", "an-c"]) if (map.getLayer(i)) map.removeLayer(i); for (const i of ["an-g", "an-e", "an-c"]) if (map.getSource(i)) map.removeSource(i); for (const q of znaki) q.remove(); znaki = []; mapaPkt?.remove(); mapaPkt = null; };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on && !map.getLayer("an-e")) warstwy(); }, 200); };
  /* po każdej zmianie kształtu: rysunek, liczby i to, co z niego wynika */
  function zmiana() { nr++; wyn = null; prof = null; stawZnaki(); rysuj(); pokaz(); if (tryb === "profil" && P.length > 1) profil(); }

  /* ---------- klikanie ---------- */
  const blisko = (p, e, r) => { const a = map.project(p); return Math.hypot(a.x - e.point.x, a.y - e.point.y) < r; };
  function klik(e) {
    if (!on) return; const p = [e.lngLat.lng, e.lngLat.lat], r = mobil() ? 24 : 14; kur = null; if (!wPolsce(p)) return app.toast("To miejsce leży poza Polską.");
    if (tryb === "punkt") return punkt(p); if (tryb === "cien") return cienie(p);
    if (tryb === "obszar") { if (gotowy) return; if (promien) { kolo = { m: p, r: promien }; P = M.kolo({ lon: p[0], lat: p[1] }, promien); gotowy = true; zmiana(); return kadr(); } if (P.length > 2 && blisko(P[0], e, r)) return zamknij(); }
    if (P.some(q => blisko(q, e, 8))) return; if (P.length > 150) return app.toast("To już bardzo dużo punktów."); P.push(p); zmiana();
  }
  const wPolsce = p => p[0] > 14 && p[0] < 24.3 && p[1] > 48.9 && p[1] < 55;
  function zamknij() { if (P.length < 3) return; gotowy = true; kur = null; zmiana(); if (M.pole(P) / 1e4 > MAX_HA) app.toast("Obszar jest bardzo duży. Do analizy zaznacz najwyżej 50 km²."); }
  function dwuklik(e) { if (!on || tryb === "punkt" || tryb === "cien") return; e.preventDefault(); if (tryb === "obszar" && !gotowy) zamknij(); }
  function rusz(e) { if (!on || mobil() || gotowy || !P.length || promien || tryb === "punkt" || tryb === "cien") return; kur = [e.lngLat.lng, e.lngLat.lat]; cancelAnimationFrame(rf); rf = requestAnimationFrame(() => { rysuj(); liczby(); }); }
  const kadr = () => { if (P.length < 2) return map.easeTo({ center: P[0], zoom: Math.max(map.getZoom(), 15), padding: mobil() ? margines() : { left: 430, top: 0, right: 0, bottom: 0 }, duration: ruch() }); const x = P.map(p => p[0]), y = P.map(p => p[1]); map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: margines(), maxZoom: 17, duration: ruch() }); };

  /* ---------- okno ---------- */
  const seg = (k, A, v, n, c) => `<div class="an-p${c ? " c" : ""}" style="--n:${A.length}" role="group" aria-label="${n}">${A.map(([a, b]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === v}">${b}</button>`).join("")}</div>`;
  function zbuduj() {
    box = document.createElement("section"); box.className = "an"; box.setAttribute("aria-label", "Pomiary i analizy"); box.hidden = true;
    box.innerHTML = `<div class="an-g"><div><h2>Pomiary i analizy</h2></div><button type="button" class="an-x" aria-label="Zamknij pomiary i analizy">${ic("x")}</button></div>${seg("tryb", TRYBY, tryb, "Co chcesz zrobić")}<div class="an-w"></div>`; document.body.append(box);
    okno = window.Okienko?.dodaj(box, $(".an-x")); $(".an-x").addEventListener("click", () => close());
    box.addEventListener("click", e => { const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
      if (d.tryb) ustawTryb(d.tryb); else if (d.kolo != null) { promien = +d.kolo; if (gotowy) { P = []; kolo = null; gotowy = false; } zmiana(); } else if ("cofnij" in d) { if (kolo) { P = []; kolo = null; } else if (!gotowy) P.pop(); gotowy = false; zmiana(); } else if ("czysc" in d) { P = []; kolo = null; gotowy = false; kur = null; prof = null; C.m = null; cienZdejmij(); zmiana(); }
      else if ("koniec" in d) zamknij(); else if ("licz" in d) wejdz(analizuj); else if ("profil" in d) ustawTryb("profil", true); else if ("dystans" in d) ustawTryb("odleglosc", true); else if ("link" in d) link(); else if ("raport" in d) raport(); else if ("reszta" in d) { U5.add(wyn); naglowek(); } else if ("obrys" in d) obrys(); else if ("cienie" in d) { const m = wyn?.G.m || C.m; if (m) { ustawTryb("cien"); cienie([m.lon, m.lat]); } } else if (d.jeszcze) sprawdz(d.jeszcze, wyn, nr);
      else if (d.planer) { const k = d.planer; close(); window.AtlasEnergia?.({ adres: k }); } else if (d.opo) opowiesc(d.opo); else if (d.ktory) { const s = szuk[+d.ktory]; szuk = []; const p = [s.lon, s.lat]; if (tryb === "punkt") { punkt(p); kadr(); } else if (tryb === "cien") cienie(p); else { map.easeTo({ center: p, zoom: 16, duration: ruch() }); $(".an-l").innerHTML = ""; } }
      else if (d.dzien) { C.dzien = d.dzien; cienDzien(); } else if ("graj" in d) graj(); else if (d.widok) { C.widok = d.widok; stop(); pokaz(); cienRysuj(); } });
    box.addEventListener("toggle", e => { const f = e.target.dataset?.f; if (f) otw[e.target.open ? "add" : "delete"](f); }, true);
    box.addEventListener("input", e => { if (e.target.matches("[data-szukaj]")) { clearTimeout(box.sz); box.sz = setTimeout(() => szukaj(e.target.value), 350); } else if (e.target.matches("[data-min]")) { stop(); C.min = +e.target.value; cienRysuj(); } });
    box.addEventListener("change", e => { if (e.target.matches("[data-data]") && /^\d{4}-\d\d-\d\d$/.test(e.target.value)) { C.dzien = e.target.value; cienDzien(); } });
    for (const z of ["pointermove", "pointerdown", "pointerleave"]) box.addEventListener(z, e => { if (prof && (z === "pointerleave" || e.target.closest?.(".an-pr"))) naProfilu(e, z === "pointerleave"); else if (prof && mapaPkt) naProfilu(e, true); }, z === "pointerleave");
  }
  const wejdz = fn => window.Dostep ? window.Dostep.wejdz("analiza-terenu", fn) : fn();
  async function szukaj(q) { const n = ++szukaj.n || (szukaj.n = 1); if (q.trim().length < 3) { szuk = []; $(".an-l").innerHTML = ""; return; } const w = (await window.Punkt.adres(q).catch(() => ({ wyniki: [] }))).wyniki; if (n !== szukaj.n || !$(".an-l")) return; szuk = w.slice(0, 5); $(".an-l").innerHTML = szuk.map((s, i) => `<li><button type="button" data-ktory="${i}">${esc([s.ulica || s.miejscowosc, s.numer].filter(Boolean).join(" "))}<small>${esc([s.ulica && s.miejscowosc, s.gmina && `gmina ${s.gmina}`].filter(Boolean).join(", "))}</small></button></li>`).join("") || "<li><small>Nie ma takiego adresu.</small></li>"; }
  function ustawTryb(k, zostaw) { if (k === tryb && !zostaw) return; const linia = q => q === "odleglosc" || q === "profil"; stop(); if (!(zostaw || linia(k) && linia(tryb))) { P = []; kolo = null; } gotowy = false; promien = 0; kur = null; prof = null; if (tryb === "cien") { C.m = null; cienZdejmij(); } mapaPkt?.remove(); mapaPkt = null; tryb = k; szuk = []; otw.clear(); box.scrollTop = 0; box.querySelectorAll("[data-tryb]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tryb === k)); zmiana(); window.Track?.("pomiary", { tryb: k }); }
  const pusty = () => `<p class="an-i">${POLA[tryb]}</p><div class="an-s"><input type="search" data-szukaj placeholder="Albo wpisz adres" aria-label="Wpisz adres" autocomplete="off"></div><ul class="an-l"></ul>`;
  const dwa = (...b) => `<div class="an-2">${b.join("")}</div>`, guz = (d, n, i, x = "") => `<button type="button" class="an-b ${x}" ${d}>${i ? ic(i) : ""}${n}</button>`;
  function pokaz() {
    const w = $(".an-w"); if (tryb === "cien" && C.m) return cienPanel(w); if (wyn) return wyniki(w);
    if (tryb === "punkt" || tryb === "cien") { w.innerHTML = pusty(); return; }
    if (tryb === "obszar") { w.innerHTML = !P.length ? (promien ? `<p class="an-i">Stuknij środek koła.</p>` : pusty()) + `<p class="an-i">Wolisz koło? Wybierz promień:</p>${seg("kolo", [[0, "Nie"], [250, "250 m"], [500, "500 m"], [1000, "1 km"], [2000, "2 km"]], promien, "Kształt", 1)}` : `<div class="an-m" aria-live="polite"><strong></strong><p></p></div>${gotowy ? guz("data-licz", "Analizuj ten obszar", "chart-bar", "gl") : guz("data-koniec", "Zamknij obszar", "", "gl")}${dwa(guz("data-cofnij", gotowy && !kolo ? "Dodaj punkty" : "Cofnij"), guz("data-czysc", "Od nowa"))}`; }
    else if (!P.length) w.innerHTML = pusty(); else w.innerHTML = `<div class="an-m" aria-live="polite"><strong></strong><p></p></div>${tryb === "profil" ? `<div class="an-kw"></div><div class="an-ps"></div>` : ""}${P.length > 1 ? tryb === "odleglosc" ? guz("data-profil", "Pokaż profil terenu", "mountains", "gl") : "" : ""}${dwa(guz("data-cofnij", "Cofnij"), guz("data-czysc", "Od nowa"))}${P.length > 1 ? guz("data-link", "Skopiuj link", "link") : ""}`;
    liczby();
  }
  function liczby() {
    const s = $(".an-m strong"), p = $(".an-m p"); if (!s || !p || wyn || tryb === "cien") return; const Q = kur && !gotowy ? [...P, kur] : P;
    if (tryb === "obszar") { const a = M.pole(Q); s.textContent = Q.length < 3 ? dl(M.dlugosc(Q)) : a < 1e4 ? `${fmt(a, a < 100 ? 1 : 0)} m²` : a < 1e7 ? `${fmt(a / 1e4, 2)} ha` : `${fmt(a / 1e6, 2)} km²`; p.textContent = Q.length < 3 ? P.length === 1 ? "Stuknij następny róg." : "Potrzebny jest jeszcze jeden róg." : `Obwód ${dl(M.obwod(Q))}${a >= 1e4 && a < 1e6 ? `, ${fmt(a)} m²` : a >= 1e7 ? `, ${fmt(a / 1e4)} ha` : ""}`; const b = $("[data-koniec]"); if (b) b.disabled = P.length < 3; }
    else { const L = M.dlugosc(Q); s.textContent = Q.length > 1 ? dl(L) : "Początek jest"; const a = Q[Q.length - 2], b = Q[Q.length - 1]; p.textContent = Q.length < 2 ? "Stuknij następny punkt." : `${Q.length > 2 ? `Ostatni odcinek ${dl(M.odleglosc(a, b))}, kierunek ` : "Kierunek "}${strona(a, b)}${tryb === "odleglosc" && L > 200 && L < 6e4 ? `, pieszo około ${D.godz(Math.max(1, Math.round(L / 80)))}`.replace("0\u00a0h\u00a0", "") : ""}`; }
  }
  const strona = (a, b) => { const f = M.rama({ lon: a[0], lat: a[1] }).xy(b), z = (Math.atan2(f[0], f[1]) * 180 / Math.PI + 360) % 360; return `${["północ", "północny wschód", "wschód", "południowy wschód", "południe", "południowy zachód", "zachód", "północny zachód"][Math.round(z / 45) % 8]} (${Math.round(z)}°)`; };

  /* ---------- profil terenu ---------- */
  async function profil() {
    const n = nr, Q = [...P], L = M.dlugosc(Q); if (L > 3e5) return app.toast("Linia jest za długa. Zaznacz najwyżej 300 km."); $(".an-kw").innerHTML = `<p class="an-u">Pobieram wysokości…</p>`;
    const S = M.wzdluz(Q, Math.max(40, Math.min(600, Math.ceil(L / 2)))); let H; try { H = await D.nmt(S.map(s => s.p)); } catch { if (n === nr && $(".an-kw")) $(".an-kw").innerHTML = `<p class="an-u">Usługa wysokości GUGiK nie odpowiada. Spróbuj za chwilę.</p>`; return; }
    if (n !== nr || !on) return; const O = S.map((s, i) => ({ ...s, h: H[i] })).filter(s => Number.isFinite(s.h)); if (O.length < 3) { $(".an-kw").innerHTML = `<p class="an-u">Nie ma tu danych o wysokości.</p>`; return; }
    const h = O.map(s => s.h), mn = Math.min(...h), mx = Math.max(...h), r = Math.max(mx - mn, 4), sz = 374, wy = 170, l = 40, T = 10, B = 24, sw = sz - l - 6, sh = wy - T - B, kr = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(k => r / k <= 4.5) || 500, d0 = Math.floor(mn / kr) * kr, g0 = Math.max(Math.ceil(mx / kr) * kr, d0 + kr), X = d => l + d / L * sw, Y = v => T + sh - (v - d0) / (g0 - d0) * sh; let o = "";
    for (let v = d0; v <= g0 + .01; v += kr) o += `<line x1="${l}" x2="${sz - 6}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#e6e8ec"/><text x="${l - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`;
    const lin = O.map((s, i) => `${i ? "L" : "M"}${X(s.d).toFixed(1)} ${Y(s.h).toFixed(1)}`).join(""); o += `<path d="${lin}L${X(O.at(-1).d).toFixed(1)} ${T + sh}L${l} ${T + sh}Z" fill="#306078" opacity=".16"/><path d="${lin}" fill="none" stroke="#306078" stroke-width="2" stroke-linejoin="round"/>`;
    o += [0, .5, 1].map((q, i) => `<text x="${X(L * q)}" y="${wy - 6}" text-anchor="${["start", "middle", "end"][i]}">${i ? dl(L * q) : "0"}</text>`).join("") + `<line class="an-kr" y1="${T}" y2="${T + sh}" stroke="#1b1e24" opacity="0"/>`;
    $(".an-kw").innerHTML = `<svg class="an-pr" viewBox="0 0 ${sz} ${wy}" role="img" aria-label="Profil terenu, od ${fmt(mn)} do ${fmt(mx)} m n.p.m.">${o}</svg><div class="an-dy" hidden></div>`;
    const w = M.przewyzszenia(O, r > 60 ? 2 : .5), a = O[0], z = O.at(-1), dh = z.h - a.h; let zas = null, k0 = 0; const cel = Math.atan2(z.h + 2 - a.h - 2, L); for (const s of O.slice(1, -1)) { const k = Math.atan2(s.h - s.d * (L - s.d) / (2 * 6371000) * -.87 - a.h - 2, s.d); if (k > cel && k > k0 - 9 && (zas === null || k > k0)) { zas = s; k0 = k; } }
    let stm = 0; const ok = Math.max(1, Math.round(O.length / 60)); for (let i = ok; i < O.length; i++) stm = Math.max(stm, Math.abs(O[i].h - O[i - ok].h) / (O[i].d - O[i - ok].d));
    $(".an-ps").innerHTML = `<table class="an-t">${[["Najniżej", `${fmt(mn, 1)} m n.p.m.`], ["Najwyżej", `${fmt(mx, 1)} m n.p.m.`], ["Od początku do końca", `${Math.abs(dh) < .05 ? "bez różnicy" : `${fmt(Math.abs(dh), 1)} m ${dh > 0 ? "w górę" : "w dół"}`}`], ["Razem pod górę", `${fmt(w.gora, 0)} m`], ["Razem w dół", `${fmt(w.dol, 0)} m`], ["Najbardziej stromo", `${fmt(stm * 100, 0)}%`], ...(P.length === 2 && L > 100 ? [["Czy z początku widać koniec?", zas ? `nie, zasłania teren po ${dl(zas.d)}` : "tak, sam teren nie zasłania"]] : [])].map(q => `<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join("")}</table><p class="an-u">Wysokości: GUGiK, numeryczny model terenu z lidaru. Bez drzew i budynków.</p>`;
    prof = { O, L, l, sw, sz, X, Y };
  }
  function naProfilu(e, precz) {
    const s = $(".an-pr"), d = $(".an-dy"); if (!s || !prof || precz) { if (d) d.hidden = true; s?.querySelector(".an-kr").setAttribute("opacity", 0); mapaPkt?.remove(); mapaPkt = null; return; }
    const r = s.getBoundingClientRect(), sk = r.width / prof.sz, q = Math.max(0, Math.min(1, ((e.clientX - r.left) / sk - prof.l) / prof.sw)), o = prof.O.reduce((a, b) => Math.abs(b.d - q * prof.L) < Math.abs(a.d - q * prof.L) ? b : a), x = prof.X(o.d), k = s.querySelector(".an-kr");
    k.setAttribute("x1", x); k.setAttribute("x2", x); k.setAttribute("opacity", .6); d.hidden = false; d.innerHTML = `<b>${fmt(o.h, 1)} m n.p.m.</b><br>${dl(o.d)} od początku`; const w = d.offsetWidth; d.style.left = `${x * sk + 12 + w > r.width ? Math.max(0, x * sk - w - 12) : x * sk + 12}px`; mapaPkt ? mapaPkt.setLngLat(o.p) : mapaPkt = znak("an-mp", o.p);
  }

  /* ---------- analiza ---------- */
  function punkt(p) { P = [p]; stawZnaki(); rysuj(); wejdz(analizuj); }
  const ETAPY = [["plany", "pokrycie", "teren", "zagrozenia", "przyroda"], ["energia", "sieci", "okolica", "powietrze"], ["slonce", "grunt"]];
  async function analizuj() {
    const typ = tryb === "punkt" ? "punkt" : "obszar"; if (typ === "obszar" && P.length < 3) return; const G = D.geometria(typ, [...P]); if (G.ha > MAX_HA) return app.toast("Obszar jest za duży. Zaznacz najwyżej 50 km²."); if (typ === "obszar" && G.ha < .005) return app.toast("Obszar jest za mały.");
    const n = ++nr, w = wyn = { G, R: {}, tytul: typ === "punkt" ? "Wskazane miejsce" : `Obszar ${D.ha(G.ha)}`, pod: "", start: Date.now() }; otw.clear(); box.scrollTop = 0; pokaz(); window.Track?.("analiza", { typ, ha: Math.round(G.ha) });
    (async () => { const [k, a] = await Promise.all([D.kodGminy(G.m).catch(() => null), typ === "punkt" ? window.Punkt.adresPunkt(G.m).catch(() => null) : null]), g = k && await D.nazwaGminy(k).catch(() => ""); w.gmina = k; if (a?.address && a.m < 200) { w.tytul = a.m < 30 ? a.address : `Okolice: ${a.address}`; } w.pod = [typ === "punkt" ? `${G.m.lat.toFixed(5)}, ${G.m.lon.toFixed(5)}` : `obwód ${dl(M.obwod(P))}`, g && `gmina ${g}`].filter(Boolean).join(", "); if (n === nr) naglowek(); })();
    for (const E of ETAPY) { await Promise.all(E.map(id => sprawdz(id, w, n))); if (n !== nr || !on) return; } w.koniec = true; naglowek();
  }
  async function sprawdz(id, w, n) {
    const Q = D.DZIALY.find(q => q[0] === id); w.R[id] = null; dzial(id); let r; try { r = await Promise.race([Q[2](w.G), new Promise((_, z) => setTimeout(() => z(Error("Za długo")), 45000))]); } catch (e) { console.warn("Analiza:", id, e.message); r = { blad: 1, k: "Nie udało się sprawdzić", h: `<p>Usługa nie odpowiada albo odpowiada za wolno.</p><button type="button" class="an-b" data-jeszcze="${id}">Spróbuj ponownie</button>` }; }
    if (n !== nr || wyn !== w) return; w.R[id] = r; dzial(id); naglowek();
  }
  const U5 = new WeakSet(); // analizy, w których czytelnik rozwinął całą listę uwag
  const uwagi = w => { const R = { zle: 0, uw: 1, ok: 2 }; return D.DZIALY.flatMap(([id]) => w.R[id]?.u || []).sort((a, b) => R[a[0]] - R[b[0]]); }, lista = U => `<ul class="an-o">${U.map(([k, h]) => `<li class="${k}">${ic(k === "ok" ? "check-circle" : "warning-circle")}<span>${h}</span></li>`).join("")}</ul>`;
  const zdanie = w => (w.G.typ === "punkt" ? ["pokrycie", "teren", "energia"] : ["pokrycie", "energia"]).map(i => w.R[i]).filter(r => r && !r.blad).map(r => r.k).join(". ") + ".";
  function naglowek() { const w = wyn; if (!w || !$(".an-m")) return; $(".an-m strong").textContent = w.tytul; const ile = D.DZIALY.filter(([i]) => w.R[i]).length; $(".an-m p").textContent = w.pod; $(".an-u0").innerHTML = w.koniec ? `<p class="an-i">${esc(zdanie(w).replace(/&nbsp;/g, " "))}</p>${lista(uwagi(w).slice(0, U5.has(w) || uwagi(w).length < 7 ? 99 : 5))}${uwagi(w).length > 6 && !U5.has(w) ? `<button type="button" class="an-b" data-reszta>Pokaż pozostałe, ${uwagi(w).length - 5}</button>` : ""}` : `<p class="an-i">Sprawdzam, ${ile} z ${D.DZIALY.length} gotowe…</p>`; box.querySelectorAll("[data-raport]").forEach(b => b.disabled = !w.koniec); }
  function dzial(id) { const e = $(`[data-f="${id}"]`), r = wyn?.R[id]; if (!e) return; e.querySelector("summary small").innerHTML = r ? r.k : "Sprawdzam…"; e.querySelector(":scope>div").innerHTML = r ? r.h + (r.z ? `<p class="an-z">Źródło: ${r.z}</p>` : "") + (OPO[id] ? `<button type="button" class="an-b" data-opo="${OPO[id][0]}">${ic("book-open")}${OPO[id][1]}</button>` : "") : `<p>Sprawdzam…</p>`; }
  const OPO = { energia: ["prad", "Opowieść: skąd bierze się prąd"] };
  function wyniki(w) {
    w.innerHTML = `<div class="an-m t"><strong></strong><p></p></div><div class="an-u0" aria-live="polite"></div><div class="an-r0">${D.DZIALY.map(([id, n, , i]) => `<details class="an-f" data-f="${id}" ${otw.has(id) ? "open" : ""}><summary>${ic(i)}<span><b>${n}</b><small></small></span>${ic("caret-down")}</summary><div></div></details>`).join("")}</div>${guz("data-raport disabled", "Raport PDF", "file-text", "gl")}${dwa(guz("data-link", "Skopiuj link"), wyn.G.typ === "obszar" ? guz("data-obrys", "Pobierz obrys") : guz("data-cienie", "Cienie"))}${guz("data-czysc", wyn.G.typ === "obszar" ? "Nowy obszar" : "Inne miejsce")}<p class="an-u">Wyniki są orientacyjne. Nie zastępują wypisu z planu, mapy do celów projektowych ani warunków przyłączenia.</p>`;
    for (const [id] of D.DZIALY) dzial(id); naglowek();
  }
  const adres = () => { const u = new URL(location.href.split(/[?#]/)[0]); u.search = "?analiza=" + (tryb === "obszar" && kolo ? M.doAdresu("kolo", [kolo.m], kolo.r) : M.doAdresu(tryb, tryb === "cien" ? [[C.m.lon, C.m.lat]] : P, tryb === "cien" ? `${C.dzien},${C.min}` : "")); return u.href; };
  function link() { const u = adres(); (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast("Link skopiowany"), () => prompt("Skopiuj link:", u)); }
  function obrys() { const a = document.createElement("a"), G = wyn.G; a.href = URL.createObjectURL(new Blob([JSON.stringify(FC([obiekt("Polygon", [[...G.P, G.P[0]]], { ha: +G.ha.toFixed(4) })]))], { type: "application/geo+json" })); a.download = "obszar.geojson"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  async function raport() {
    const w = wyn; if (!w?.koniec) return; const zr = [...new Set(D.DZIALY.flatMap(([id]) => (w.R[id]?.z || "").split(/[;,] (?=[A-ZŚŻ©])(?![^()]*\))/)).filter(Boolean))]; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); if (w.G.typ === "obszar") { const x = P.map(p => p[0]), y = P.map(p => p[1]); map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: mobil() ? 40 : 110, maxZoom: 17.5, duration: 0 }); } else map.jumpTo({ center: P[0], zoom: Math.max(16, map.getZoom()) });
    window.ReportDoc.open({ rodzaj: w.G.typ === "punkt" ? "Analiza miejsca" : "Analiza obszaru", tytul: w.tytul, pod: w.pod, m: w.G.m, link: adres(), zrodla: zr, plik: `Analiza ${w.tytul}`,
      html: `<p>${esc(zdanie(w))}</p>${lista(uwagi(w))}<div class="an-rps">${D.DZIALY.filter(([id]) => w.R[id] && !w.R[id].blad).map(([id, n]) => `<div class="an-rp"><h2>${n}</h2><p>${w.R[id].k}</p>${w.R[id].h}</div>`).join("")}</div>` });
  }
  async function opowiesc(id) { close(); try { (window.Opowiesci || await window.AtlasLoadStories()).open(id, 0); } catch { app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."); } }

  /* ---------- cienie budynków ---------- */
  const RC = 520, C = { m: null, B: [], dzien: "", min: 720, widok: "chwila", hor: null, suma: new Map(), gra: 0, cv: null, c2: null }, rok = () => new Date().getFullYear(), dzis = () => { const q = M.miejscowo(new Date()); return `${q.year}-${String(q.month).padStart(2, "0")}-${String(q.day).padStart(2, "0")}`; };
  const DNI = () => [[dzis(), "Dziś"], [`${rok()}-03-21`, "21 marca"], [`${rok()}-06-21`, "21 czerwca"], [`${rok()}-12-21`, "21 grudnia"]], PORA = ["#254b5d", "#5d8093", "#a3bcc4", "#f6e6b6", "#ffd55c"], KL = [1, 3, 5, 8];
  async function cienie(p, o = {}) {
    const n = ++nr; stop(); P = [p]; C.m = { lon: p[0], lat: p[1] }; C.B = null; C.hor = null; C.suma.clear(); if (o.dzien) C.dzien = o.dzien; C.dzien ||= dzis(); if (o.min) C.min = o.min; stawZnaki(); pokaz(); map.easeTo({ center: p, zoom: Math.max(16.2, Math.min(18, map.getZoom())), padding: mobil() ? { ...margines(), top: 60, left: 0, right: 0 } : { left: 430, top: 0, right: 0, bottom: 0 }, duration: ruch() });
    const G = D.geometria("punkt", [p]); let B; try { B = D.budynki(await D.osm(G, 900)); } catch { if (n === nr) app.toast("Nie udało się wczytać budynków. Spróbuj ponownie."); B = []; } if (n !== nr || !on) return; C.B = B; C.pod = B.find(b => M.wSrodku(b.g[0], 0, 0)); cienWarstwa(); cienDzien(true);
    try { const h = (await D.nmt([p]))[0], H = await D.horyzont(C.m, h); if (n !== nr || !on) return; C.hor = H; cienDzien(true); } catch { /* bez wzniesień terenu */ }
  }
  function cienWarstwa() {
    if (!C.m || !C.B || tryb !== "cien" || !map.getSource("an-g")) return; if (!C.cv) { C.cv = document.createElement("canvas"); C.c2 = document.createElement("canvas"); } const px = mobil() ? 1040 : 1560; if (C.cv.width !== px) C.cv.width = C.cv.height = C.c2.width = C.c2.height = px;
    const f = M.rama(C.m), wsp = [[-RC, RC], [RC, RC], [RC, -RC], [-RC, -RC]].map(f.geo), s = map.getSource("an-c"); if (s) s.setCoordinates(wsp); else { map.addSource("an-c", { type: "canvas", canvas: C.cv, coordinates: wsp, animate: false }); app.registerOverlaySource?.("an-c"); } if (!map.getLayer("an-c")) map.addLayer({ id: "an-c", type: "raster", source: "an-c", paint: { "raster-fade-duration": 0 } }, map.getStyle().layers.find(l => l.type === "symbol")?.id); cienRysuj();
  }
  const cienZdejmij = () => { if (map.getLayer("an-c")) map.removeLayer("an-c"); if (map.getSource("an-c")) map.removeSource("an-c"); };
  const slon = () => M.slonce(M.chwila(C.dzien, C.min), C.m);
  function cienRysuj() {
    cienTekst(); if (!C.cv || !C.B || !map.getSource("an-c")) return; const px = C.cv.width, k = px / (2 * RC), X = x => (x + RC) * k, Y = y => (RC - y) * k, a = C.cv.getContext("2d"), b = C.c2.getContext("2d"); a.clearRect(0, 0, px, px); a.save(); a.beginPath(); a.arc(px / 2, px / 2, px / 2, 0, 7); a.clip();
    if (C.widok === "suma") { const S = C.suma.get(C.dzien); if (S) { const e = $(".an-ls"); if (e) e.textContent = "Tyle godzin słońca pada na ziemię."; a.imageSmoothingEnabled = true; a.globalAlpha = .62; a.drawImage(S, 0, 0, px, px); a.globalAlpha = 1; } else sumuj(C.dzien); }
    else { const s = slon(); b.clearRect(0, 0, px, px); if (s.w > 0) { b.fillStyle = "#14233c"; M.rysuj(b, C.B, s, X, Y, RC); a.globalAlpha = .46; a.drawImage(C.c2, 0, 0); a.globalAlpha = 1; } else { a.fillStyle = "rgba(20,35,60,.5)"; a.fillRect(0, 0, px, px); } }
    a.beginPath(); for (const q of C.B) if (Math.abs(q.x) < RC + 80 && Math.abs(q.y) < RC + 80) for (const L of q.g) { L.forEach((v, i) => a[i ? "lineTo" : "moveTo"](X(v[0]), Y(v[1]))); a.closePath(); } a.fillStyle = "#efe9de"; a.fill("evenodd"); a.strokeStyle = "#8d949b"; a.lineWidth = Math.max(1, k * .5); a.stroke(); a.restore();
    const q = map.getSource("an-c"); q.play?.(); map.once("render", () => q.pause?.()); map.triggerRepaint();
  }
  /* ile godzin słońca pada na każde miejsce wybranego dnia: suma obrazów cienia co kwadrans */
  async function sumuj(dzien) {
    const n = nr, px = 520, c = document.createElement("canvas"); c.width = c.height = px; const x = c.getContext("2d", { willReadFrequently: true }), k = px / (2 * RC), X = v => (v + RC) * k, Y = v => (RC - v) * k, d = M.dzienny(dzien, C.m), W = new Uint8Array(px * px), kr = 15; let ile = 0;
    for (let q = Math.ceil(d.wschod / kr) * kr; q < d.zachod; q += kr) { const s = M.slonce(M.chwila(dzien, q), C.m); if (s.w < 1) continue; x.clearRect(0, 0, px, px); x.fillStyle = "#000"; M.rysuj(x, C.B, s, X, Y, RC); const o = x.getImageData(0, 0, px, px).data; for (let i = 0; i < W.length; i++) if (o[i * 4 + 3] < 128) W[i]++; if (++ile % 4 === 0) { await new Promise(r => setTimeout(r)); if (n !== nr || C.dzien !== dzien || C.widok !== "suma") return; const e = $(".an-ls"); if (e) e.textContent = `Liczę cały dzień, ${Math.round((q - d.wschod) / (d.zachod - d.wschod) * 100)}%…`; } }
    const I = x.createImageData(px, px), RGB = PORA.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); for (let i = 0; i < W.length; i++) { const g = W[i] * kr / 60, j = KL.filter(v => g >= v).length; I.data.set([...RGB[j], 255], i * 4); } x.putImageData(I, 0, 0); C.suma.set(dzien, c); if (n === nr && C.dzien === dzien) cienRysuj();
  }
  function cienDzien(zostaw) { stop(); if (!C.m) return; const d = M.dzienny(C.dzien, C.m); if (!zostaw || C.min < d.wschod || C.min > d.zachod) C.min = Math.max(Math.ceil(d.wschod / 5) * 5, Math.min(Math.floor(d.zachod / 5) * 5, C.min)); C.n = C.B ? M.naslonecznienie(C.dzien, C.m, C.B.filter(b => b !== C.pod), 0, 0, C.hor) : null; pokaz(); cienRysuj(); }
  const DOP = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"], poDniu = d => `${+d.slice(8)} ${DOP[+d.slice(5, 7) - 1]}`;
  function cienPanel(w) {
    const d = M.dzienny(C.dzien, C.m), N = C.n, a = Math.ceil(d.wschod / 5) * 5, z = Math.floor(d.zachod / 5) * 5, pr = m => ((m - a) / (z - a) * 100).toFixed(2), st = box.scrollTop;
    w.innerHTML = `<div class="an-m t" aria-live="polite"><strong>${N ? N.suma ? `${D.godz(N.suma)} słońca w ciągu dnia` : "Tego dnia nie ma tu słońca" : "Wczytuję budynki…"}</strong><p>${N?.suma ? `${poDniu(C.dzien)}, bezchmurne niebo. Słońce świeci tu ${N.P.slice(0, 4).map(q => `od ${zeg(q[0])} do ${zeg(q[1])}`).join(", ")}${N.P.length > 4 ? " i krócej" : ""}.` : N ? "Zasłaniają je budynki albo wzniesienia." : ""}</p></div>
      ${seg("widok", [["chwila", "O wybranej porze"], ["suma", "Cały dzień"]], C.widok, "Widok cieni", 1)}
      ${C.widok === "chwila" ? `<div class="an-cz"><button type="button" data-graj aria-label="${C.gra ? "Zatrzymaj" : "Odtwórz cały dzień"}">${ic(C.gra ? "pause" : "play")}</button><b></b><span></span></div><div class="an-cs"><div class="an-sp" aria-hidden="true">${(N?.P || []).map(q => `<i style="left:${pr(q[0])}%;width:${Math.max(.5, pr(q[1]) - pr(q[0]))}%"></i>`).join("")}</div><input type="range" data-min min="${a}" max="${z}" step="5" value="${C.min}" aria-label="Godzina"><div class="an-ko"><span>wschód ${zeg(d.wschod)}</span><span>zachód ${zeg(d.zachod)}</span></div></div>` : `<p class="an-i an-ls">${C.suma.has(C.dzien) ? "Tyle godzin słońca pada na ziemię." : "Liczę cały dzień…"}</p><div class="an-kl"><span>poniżej 1 h</span>${PORA.map(c => `<i style="--c:${c}"></i>`).join("")}<span>8 h i więcej</span></div>`}
      ${seg("dzien", DNI(), C.dzien, "Dzień", 1)}<div class="an-d"><input type="date" data-data value="${C.dzien}" aria-label="Inny dzień"><button type="button" class="an-b" style="margin:0" data-link>Skopiuj link</button></div>
      <p class="an-u">Stuknij inne miejsce, żeby je sprawdzić. Cienie powstają z obrysów i wysokości budynków z OpenStreetMap, bez drzew. Wzniesienia terenu liczymy tylko dla wskazanego miejsca.</p>`; box.scrollTop = st; cienTekst();
  }
  function cienTekst() { const b = $(".an-cz b"); if (!b) return; const s = slon(), sw = C.n?.P.some(q => C.min >= q[0] && C.min <= q[1]); b.textContent = zeg(C.min); $(".an-cz span").innerHTML = s.w <= 0 ? "Słońce jest pod horyzontem" : `${C.n ? sw ? "To miejsce jest w słońcu" : "To miejsce jest w cieniu" : ""}<br>Słońce ${fmt(Math.max(0, s.w))}° nad horyzontem`; const i = $("[data-min]"); if (i && +i.value !== C.min) i.value = C.min; }
  function graj() { if (C.gra) { stop(); return; } const d = M.dzienny(C.dzien, C.m); let t0 = 0; const k = t => { if (!C.gra || !on) return; if (t - t0 > 55) { t0 = t; C.min += 5; if (C.min > d.zachod) C.min = Math.ceil(d.wschod / 5) * 5; cienRysuj(); } C.gra = requestAnimationFrame(k); }; C.gra = requestAnimationFrame(k); const b = $("[data-graj]"); if (b) { b.innerHTML = ic("pause"); b.setAttribute("aria-label", "Zatrzymaj"); } }
  function stop() { if (!C.gra) return; cancelAnimationFrame(C.gra); C.gra = 0; const b = box && $("[data-graj]"); if (b) { b.innerHTML = ic("play"); b.setAttribute("aria-label", "Odtwórz cały dzień"); } }

  /* ---------- otwieranie ---------- */
  const klaw = e => { if (e.key !== "Escape" || document.body.classList.contains("layers-open") || document.querySelector("dialog[open]")) return; e.stopPropagation(); if (!gotowy && P.length && tryb !== "punkt" && tryb !== "cien") { P = []; kur = null; zmiana(); } else close(); };
  function zAdresu(s) {
    const a = M.zAdresu(s); if (!a || !a.P.length) return false; const typ = a.typ === "kolo" ? "obszar" : a.typ; if (typ !== tryb) ustawTryb(typ); if (typ === "punkt") { punkt(a.P[0]); kadr(); return true; }
    if (typ === "cien") { const [d, m] = a.extra.split(","); C.dzien = /^\d{4}-\d\d-\d\d$/.test(d || "") ? d : dzis(); cienie(a.P[0], { min: +m > 0 && +m < 1440 ? Math.round(+m / 5) * 5 : 0 }); return true; }
    if (a.typ === "kolo") { const r = Math.max(50, Math.min(3900, +a.extra || 500)); kolo = { m: a.P[0], r }; P = M.kolo({ lon: a.P[0][0], lat: a.P[0][1] }, r); gotowy = true; } else { P = a.P; gotowy = typ === "obszar" && P.length > 2; } zmiana(); kadr(); if (gotowy) wejdz(analizuj); return true;
  }
  function open(o = {}) {
    if (!on) {
      on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false); window.NazwyMapa?.close(false); window.Biogaz?.close(false); window.EnergiaPlan?.close(false); app.closeLayers?.();
      document.body.classList.add("analiza-on"); box.hidden = false; okno?.ustaw(false); P = []; kolo = null; gotowy = false; promien = 0; prof = null; wyn = null; C.m = null; window.UIHistory?.open("analiza", () => close()); map.on("click", klik); map.on("dblclick", dwuklik); map.on("mousemove", rusz); map.on("styledata", styl); addEventListener("keydown", klaw, true); warstwy();
    }
    if (o.adres && zAdresu(o.adres)) return; if (o.tryb && o.tryb !== tryb) ustawTryb(o.tryb); else pokaz();
  }
  function close() {
    if (!on) return; on = false; nr++; stop(); wyn = prof = null; C.m = null; window.UIHistory?.dismiss("analiza"); document.body.classList.remove("analiza-on"); box.hidden = true; map.off("click", klik); map.off("dblclick", dwuklik); map.off("mousemove", rusz); map.off("styledata", styl); removeEventListener("keydown", klaw, true); zdejmij(); map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
  }
  return { open, close, isOpen: () => on, stan: () => ({ tryb, P, gotowy, wyn, C: { dzien: C.dzien, min: C.min, n: C.n, ile: C.B?.length }, adres: P.length ? adres() : "" }) };
})();
