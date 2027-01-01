/* Co jest w miejscu, które pokazuje planer: granice działek z numerami, uzbrojenie, oferty sprzedaży w okolicy i ceny z aktów.
   Korzystają z tego: mieszkania.js, potencjal.js i inwestycje.js. Planer wstawia Okolica.pole w kartę, a potem woła karta(element, miejsce) i mapa({ d: działki, z: zbliżenie }).
   Działki i oferty wydaje serwer dopiero po kodzie (dzialki-kod.js). Sieci i ceny czytamy tymi samymi funkcjami co analiza miejsca (analiza-dane.js, analiza-zakup.js). */
window.Okolica = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d }), odm = (n, [a, b, c]) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const met = m => m < 950 ? `${fmt(Math.round(m / 10) * 10)}\u00a0m` : `${fmt(m / 1000, 1)}\u00a0km`, R = 5000, BLISKO = 60;
  /* kolory jak na mapie uzbrojenia GUGiK, więc ta lista jest od razu legendą */
  const SIECI = { wodociagowy: ["Woda", "#1f5fd6"], kanalizacyjny: ["Kanalizacja", "#8a5a2b"], elektroenergetyczny: ["Prąd", "#d92b2b"], gazowy: ["Gaz", "#c9a400"], cieplowniczy: ["Ciepło z sieci", "#c026d3"], telekomunikacyjny: ["Telefon i internet", "#e8700a"] };
  const css = `.ok{margin-top:14px}.ok h4{margin:14px 0 6px;text-transform:none;letter-spacing:0;color:#1b1e24;font-size:15px;font-weight:650}.ok p{margin:6px 0;line-height:1.45}.ok .ok-m{color:#565b66;font-size:13px}
.ok-s{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0;padding:0;list-style:none}.ok-s li{display:flex;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;padding:6px 10px;border-radius:12px;background:#eef1f3;font-size:14px;line-height:1.2}.ok-s li.t{background:#e3f1e6}.ok-s li>i{flex:none;width:12px;height:12px;border-radius:50%;background:var(--c)}.ok-s li.b>i{background:none;box-shadow:inset 0 0 0 2px #a9b1b7}.ok-s b{display:block;font-weight:650}.ok-s small{display:block;color:#3d434c;font-size:12.5px}
.ok-s li:has(button){padding:0}.ok .ok-s li>button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:6px 10px;border:0;border-radius:12px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.ok-s li>button>i{flex:none;width:12px;height:12px;border-radius:50%;background:var(--c)}.ok-s li>button>span{flex:1}.ok-s li>button[aria-pressed=false]>i{background:none;box-shadow:inset 0 0 0 2px var(--c)}.ok-s li>button[aria-pressed=false] b{text-decoration:line-through;color:#565b66}
.ok-nm{margin:8px 0}.ok-nm.ok-nm.ok-nm>summary{display:flex;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;margin:0;padding:0 12px;border:0;border-radius:12px;background:#eef1f3;color:#254b5d;font-weight:650;font-size:14px;cursor:pointer;list-style:none}.ok-nm.ok-nm.ok-nm>summary::-webkit-details-marker{display:none}.ok-nm.ok-nm.ok-nm>summary svg{flex:none;width:17px;height:17px;fill:currentColor}.ok-nm.ok-nm.ok-nm>summary span{flex:1}.ok-nm.ok-nm.ok-nm>summary svg:last-child{width:14px;height:14px;transition:transform .2s}.ok-nm.ok-nm.ok-nm[open]>summary svg:last-child{transform:rotate(180deg)}.ok-nm.ok-nm.ok-nm>summary em{font-style:normal;font-weight:500;font-size:13px;color:#8a3d00}.ok-nm.ok-nm.ok-nm>summary em:empty{display:none}
.ok-nm>div{display:flex;flex-wrap:wrap;gap:6px;padding:8px 0 2px}.ok-nm button.ok-z{display:inline-flex;align-items:center;gap:7px;width:auto;min-height:40px;margin:0;padding:0 12px;border:1.5px solid #306078;border-radius:11px;background:#e9f0f3;color:#1b1e24;font:600 13.5px/1.2 var(--ui);cursor:pointer}.ok-nm button.ok-z>i{width:11px;height:11px;border-radius:50%;background:var(--c,#306078)}.ok-nm button.ok-z[aria-pressed=false]{border-color:#c3c9ce;background:#fff;color:#565b66;text-decoration:line-through}.ok-nm button.ok-z[aria-pressed=false]>i{background:none;box-shadow:inset 0 0 0 2px #a9b1b7}.ok-nm :is(button,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
.ok-oa{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.ok .ok-oa button,.ok-pop button{display:inline-flex;align-items:center;gap:6px;min-height:36px;margin-top:4px;padding:0 11px;border:0;border-radius:10px;background:#e3eaed;color:#254b5d;font:650 13.5px/1.2 var(--ui);cursor:pointer}.ok-oa button svg{margin:0!important;width:15px!important;height:15px!important}.ok-pop .ok-or{margin-top:6px;padding:7px 9px;border:1.5px dashed #a34a00;border-radius:10px;background:#fff6ec;color:#6f3200}.ok-pop button{margin:8px 10px 0 0}
.ok-w{display:flex;align-items:flex-start;gap:8px}.ok-w svg{flex:none;width:20px;height:20px;margin-top:1px;color:#2b7a3d;fill:currentColor}.ok-w.n svg{color:#b26a00}.ok-sk{margin:10px 0 0!important;font-size:14.5px;line-height:1.4}.ok-sk:empty{display:none}
.ok-o{margin:0;padding:0;list-style:none}.ok-o li{padding:9px 0;border-top:1px solid #eceef1}.ok-o li:first-child{border-top:0;padding-top:2px}.ok-o b{display:block;font-weight:600;font-size:14.5px;line-height:1.3;overflow-wrap:anywhere}.ok-o small{display:block;margin-top:2px;color:#565b66;font-size:13px;line-height:1.35}.ok-o a{display:inline-flex;align-items:center;min-height:36px;color:#254b5d;font-weight:650;font-size:13.5px}.ok-o svg{width:13px;height:13px;margin-left:5px;fill:currentColor}
.ok button.ok-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin:8px 0 0;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px/1.2 var(--ui);cursor:pointer}.ok button.ok-b[aria-pressed=true]{box-shadow:inset 0 0 0 2px #306078;background:#e2eaee}.ok button.ok-b:hover{background:#dfe8ec}.ok button.ok-b svg{width:18px;height:18px;fill:currentColor}.ok :is(button,a,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
.ok details{margin-top:4px}.ok summary{display:flex;align-items:center;min-height:44px;color:#254b5d;font-weight:650;font-size:14px;cursor:pointer}.ok table{width:100%;border-collapse:collapse;font-size:13.5px}.ok td{padding:6px 0;border-top:1px solid #eceef1;vertical-align:top}.ok td:nth-child(2){padding-left:10px;text-align:right;font-weight:650}.ok td small{display:block;color:#565b66;font-weight:400}.ok .an-wl,.ok td:nth-child(3):has(.an-wl){display:none}.ok .an-u{color:#565b66;font-size:13px}
.ok-pop{font:14px/1.4 var(--ui);color:#1b1e24}.ok-pop b{display:block;font-weight:650}.ok-pop>span{display:block;margin-top:3px;color:#565b66;font-size:13px}.ok-pop a{display:inline-block;margin-top:6px;color:#254b5d;font-weight:650}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  /* ---------- geometria ---------- */
  const pol = g => { const t = g?.type || g?.t, c = g?.coordinates || g?.c; return !c ? [] : t === "Polygon" ? [c] : t === "MultiPolygon" ? c : []; };
  const pole = r => { let s = 0; for (let i = 1; i < r.length; i++) s += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(s); };
  const odl = ([a, b], [c, d]) => Math.hypot((a - c) * 111320 * Math.cos(b * Math.PI / 180), (b - d) * 111200);
  /* największy kawałek terenu; gęste brzegi rozrzedzamy, żeby liczenie odległości nie zacinało telefonu */
  const obrys = g => { const r = pol(g).map(p => p[0]).sort((a, b) => pole(b) - pole(a))[0]; if (!r || r.length < 4) return null; const o = r.slice(0, -1), k = Math.ceil(o.length / 120); return o.filter((_, i) => i % k === 0); };
  const klucz = s => `${s.c?.join()}|${s.ha || ""}|${s.d?.[0] || ""}`;

  /* ---------- mapa: działki, rury i oferty ---------- */
  const LAY = ["ok-o", "ok-n", "ok-w", "ok-wb", "ok-l", "ok-r", "ok-f"], SRC = ["ok-of", "ok-dz", "ok-ru", "ok-fo"]; let oferty = [], ost = null, pop = null, wyb = null;
  /* co widać na mapie: kryj to rzeczy wyłączone przez użytkownika, bezS to wyłączone pojedyncze sieci. Działa we wszystkich planerach, aż do zamknięcia strony */
  const kryj = new Set(), bezS = new Set(), zad = {}, FOTY = ["mz-foto", "pt-foto", "pt-plan"];
  const WID = { dz: ["Granice działek", ["ok-l", "ok-w", "ok-wb"], "#ffd400"], nr: ["Numery działek", ["ok-n"], "#1b1e24"], ru: ["Rury i kable", ["ok-r"], "#1f5fd6"], of: ["Oferty w okolicy", ["ok-o"], "#7048a8"], fo: ["Zdjęcie lotnicze", ["ok-f", "mz-foto", "pt-foto"], "#5b7f52"] };
  let dod = [], otwW = false; const wszW = () => [...Object.entries(WID).map(([k, w]) => [k, ...w]), ...dod];
  const sieciOn = () => Object.keys(SIECI).filter(k => !bezS.has(k));
  function zastosuj() { for (const [k, , L] of wszW()) for (const i of L) if (map.getLayer(i)) map.setLayoutProperty(i, "visibility", kryj.has(k) || (i === "ok-r" ? !ost?.z || !sieciOn().length : zad[i] === "none") ? "none" : "visible"); }
  const ileW = L => { const n = L.filter(q => kryj.has(q[0])).length; return n ? `<span>ukryte</span>: ${n}` : ""; };
  const zetony = L => L.map(([k, n, , c]) => `<button type="button" class="ok-z" data-nm="${k}" aria-pressed="${!kryj.has(k)}" style="--c:${c}"><i></i>${n}</button>`).join("");
  /* t: przewijana treść planera; L: jego własne warstwy [klucz, nazwa, warstwy, kolor]. Pole stoi zaraz pod tytułem kroku */
  function widok(t, L = []) {
    dod = L; zastosuj(); const jest = i => map.getLayer(i) && zad[i] !== "none", W = wszW().filter(([k, , w]) => L.some(q => q[0] === k) || ost && (k === "dz" ? ost.z || ost.d?.length : k === "fo" ? w.some(jest) : ost.z)), h = t?.querySelector("h3"); t?.querySelector(".ok-nm")?.remove(); if (!h || !W.length) return;
    const e = document.createElement("details"); e.className = "ok-nm"; e.open = otwW; e.innerHTML = `<summary>${ic("stack")}<span>Co widać na mapie</span><em>${ileW(W)}</em>${ic("caret-down")}</summary><div role="group" aria-label="Co widać na mapie">${zetony(W)}</div>`; h.after(e); e.addEventListener("toggle", () => { otwW = e.open; });
    e.addEventListener("click", v => { const b = v.target.closest("[data-nm]"); if (b) przelacz(b.dataset.nm); });
  }
  function przelacz(k, v = kryj.has(k)) {
    v ? kryj.delete(k) : kryj.add(k); if (k === "ru" && v && !sieciOn().length) { bezS.clear(); kafleR(); } zastosuj(); odswiez(); if (k === "ru" && v && map.getZoom() < 15) app.toast("Przybliż mapę, żeby zobaczyć rury i kable."); if (k === "of" && !v) pop?.remove();
  }
  function odswiez() {
    document.querySelectorAll(".ok-nm [data-nm]").forEach(b => b.setAttribute("aria-pressed", !kryj.has(b.dataset.nm))); document.querySelectorAll(".ok-nm").forEach(e => { if (!e.querySelector("[data-nm]")) return; const n = e.querySelectorAll('[data-nm][aria-pressed="false"]').length; e.querySelector("summary em").innerHTML = n ? `<span>ukryte</span>: ${n}` : ""; });
    document.querySelectorAll("[data-ok-rury]").forEach(b => b.setAttribute("aria-pressed", !kryj.has("ru"))); document.querySelectorAll("[data-ok-siec]").forEach(b => b.setAttribute("aria-pressed", !kryj.has("ru") && !bezS.has(b.dataset.okSiec)));
  }
  const kafleR = () => { if (sieciOn().length) map.getSource("ok-ru")?.setTiles([RURY()]); };
  /* dotknięcie jednej sieci; gdy wszystkie były wyłączone, włącza tylko tę jedną */
  function siecNaMapie(k) {
    if (kryj.has("ru")) { bezS.clear(); for (const s of Object.keys(SIECI)) if (s !== k) bezS.add(s); kafleR(); return przelacz("ru", true); }
    bezS.has(k) ? bezS.delete(k) : bezS.add(k); if (!sieciOn().length) { bezS.clear(); kafleR(); return przelacz("ru", false); } kafleR(); zastosuj(); odswiez();
  }
  const RURY = () => `https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaUzbrojeniaTerenu?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${sieciOn().map(k => "przewod_" + k).join(",")}&STYLES=&SRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE`;
  const FOTO = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTOFOTOMAPA&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=EPSG:3857&TILEMATRIX=EPSG:3857:{z}&TILEROW={y}&TILECOL={x}";
  function zdejmij() { pop?.remove(); pop = null; ost = null; oferty = []; wyb = null; for (const i of LAY) if (map.getLayer(i)) map.removeLayer(i); for (const i of SRC) if (map.getSource(i)) map.removeSource(i); }
  /* d: numery działek z propozycji, z: czy to widok jednego miejsca (wtedy także rury i oferty), foto: dołóż zdjęcie lotnicze (mieszkania.js i potencjal.js mają własne) */
  function mapa(o) {
    for (const i of FOTY) { zad[i] = map.getLayer(i) ? map.getLayoutProperty(i, "visibility") || "visible" : "none"; } if (!o || !window.DzialkiKod?.jest()) return zdejmij(), zastosuj(); ost = o; const d = [...new Set(o.d || [])];
    if (!map.getSource("ok-dz")) {
      const pod = map.getStyle().layers.find(l => l.type === "symbol")?.id, W = (l, nad) => map.addLayer(l, nad ? undefined : pod), dz = { source: "ok-dz", "source-layer": "dzialki" };
      map.addSource("ok-ru", { type: "raster", tileSize: 512, minzoom: 15, maxzoom: 20, attribution: "GUGiK, powiaty", tiles: [RURY()] }); map.addSource("ok-dz", { type: "vector", tiles: [window.DzialkiKod.kafle()], minzoom: 13, maxzoom: 16, attribution: "EGiB: starostwa powiatowe" }); map.addSource("ok-of", { type: "geojson", data: { type: "FeatureCollection", features: [] } }); for (const i of ["ok-ru", "ok-dz", "ok-of"]) app.registerOverlaySource?.(i);
      if (o.foto) { map.addSource("ok-fo", { type: "raster", tileSize: 256, minzoom: 12, maxzoom: 19, attribution: "© GUGiK geoportal.gov.pl", tiles: [FOTO] }); app.registerOverlaySource?.("ok-fo"); W({ id: "ok-f", type: "raster", source: "ok-fo", minzoom: 12, paint: { "raster-fade-duration": 200 } }); }
      W({ id: "ok-r", type: "raster", source: "ok-ru", minzoom: 15, paint: { "raster-fade-duration": 200 } });
      W({ id: "ok-l", type: "line", ...dz, minzoom: 14, paint: { "line-color": "#fff", "line-opacity": .75, "line-width": ["interpolate", ["linear"], ["zoom"], 14, .4, 18, 1.4] } });
      W({ id: "ok-wb", type: "line", ...dz, minzoom: 13, paint: { "line-color": "#1b1e24", "line-opacity": .75, "line-width": ["interpolate", ["linear"], ["zoom"], 13, 2.4, 17, 5] } });
      W({ id: "ok-w", type: "line", ...dz, minzoom: 13, paint: { "line-color": "#ffd400", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1.2, 17, 2.8] } });
      W({ id: "ok-n", type: "symbol", ...dz, minzoom: 16, layout: { "text-field": ["get", "numer_dzialki"], "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": 13, "text-padding": 6, "symbol-sort-key": 0 }, paint: { "text-color": "#1b1e24", "text-halo-color": "#fff", "text-halo-width": 1.8 } }, true);
      W({ id: "ok-o", type: "circle", source: "ok-of", paint: { "circle-color": ["case", ["get", "b"], "#fff6ec", "#7048a8"], "circle-radius": ["case", ["get", "w"], 11, 8], "circle-stroke-color": ["case", ["get", "b"], "#a34a00", ["get", "w"], "#ffd400", "#fff"], "circle-stroke-width": ["case", ["get", "w"], 3.5, 2.5] } }, true);
    }
    const f = ["in", ["get", "id_dzialki"], ["literal", d]]; map.setFilter("ok-w", f); map.setFilter("ok-wb", f); map.setLayoutProperty("ok-n", "symbol-sort-key", ["case", f, 0, 1]);
    if (!o.z) { oferty = []; wyb = null; pop?.remove(); } zastosuj(); kropki();
  }
  const kropki = () => map.getSource("ok-of")?.setData({ type: "FeatureCollection", features: oferty.map((x, i) => ({ type: "Feature", properties: { i, b: !!x.b, w: x === wyb }, geometry: { type: "Point", coordinates: x.p } })) });
  /* dotknięcie oferty na mapie; planer pyta o to przed swoją obsługą kliknięcia */
  function trafiona(e) {
    if (!map.getLayer("ok-o") || kryj.has("of")) return false; const f = map.queryRenderedFeatures([[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]], { layers: ["ok-o"] })[0], x = f && oferty[f.properties.i]; if (!x) return false;
    dymek(x); return true;
  }
  function dymek(x, wroc) {
    pop?.remove(); const h = document.createElement("div"); h.className = "ok-pop"; h.innerHTML = `<b>${esc(x.n)}</b><span>${opisO(x)}</span>${x.b ? `<div class="ok-or">Położenie orientacyjne. Źródło podaje tylko miejscowość albo okolicę.</div>` : ""}${wroc ? `<button type="button">Wróć do karty</button>` : ""}${adresO(x)}`; pop = new maplibregl.Popup({ offset: 12, maxWidth: "280px" }).setLngLat(x.p).setDOMContent(h).addTo(map); h.querySelector("button")?.addEventListener("click", wroc);
  }
  /* z oferty na liście do jej miejsca na mapie i z powrotem; na telefonie okienko zwija się, żeby było widać mapę */
  function pokazO(x, el, L) {
    const maly = matchMedia("(max-width:767px)").matches, okn = el.closest(".okn"), zwin = v => { if (okn && okn.classList.contains("okn-zw") !== v) okn.querySelector(".okn-z")?.click(); }, kam = { center: map.getCenter(), zoom: map.getZoom() }, y = okn?.scrollTop, lot = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 1100;
    if (kryj.has("of")) przelacz("of", true); wyb = x; oferty = L.filter(q => !q.b || q === x); kropki(); if (maly) zwin(true); map.stop(); map.setPadding({ top: 0, left: 0, right: 0, bottom: 0 });
    map.fitBounds([x.p, x.p], { padding: maly ? { top: 190, bottom: 170, left: 20, right: 20 } : { top: 200, bottom: 60, left: 460, right: 90 }, maxZoom: x.b ? 12.5 : x.u ? 15 : 17, duration: lot });
    dymek(x, () => { pop?.remove(); wyb = null; kropki(); map.stop(); map.easeTo({ ...kam, duration: lot }); if (maly) zwin(false); if (okn && y != null) okn.scrollTop = y; });
  }

  /* ---------- oferty sprzedaży z planera inwestycji ---------- */
  /* b: znamy tylko miejscowość, u: znamy tylko ulicę; oferty z portali nigdy nie podają działki */
  const polozenie = (q, r, x) => r ? { ...x, p: [r[0], r[1]], b: r[2] > 2, u: r[2] === 2 } : (b => ({ ...x, b, u: !q[8] && !b }))(!q[8] && !/OpenStreetMap/.test(q[9] || "") && (/^Oferta rynkowa/.test(q[3]) || /przybliżon|orientacyjn/i.test(q[9] || "")));
  let T = null; const tereny = () => T ||= Promise.all([window.DzialkiKod.api("/api/inwestycje/tereny"), window.DzialkiKod.api("/api/inwestycje/polozenie").catch(() => ({}))]).then(([j, P]) => j.d.map(q => polozenie(q, P.t?.[q[6]], { k: q[0], n: q[1], kto: q[2], r: q[3], t: q[4], ha: q[5], url: q[6], p: q[7], of: q[10] })).filter(x => x.p)).catch(e => { T = null; throw e; });
  const wazna = x => !x.t || new Date(x.t.length > 10 ? x.t : x.t + "T23:59:59") > new Date();
  const wOkolicy = (L, c, r = R) => L.filter(wazna).map(x => ({ ...x, m: odl(c, x.p) })).filter(x => x.m <= r).sort((a, b) => a.b - b.b || a.m - b.m).filter((x, i, W) => W.findIndex(y => y.n === x.n && y.ha === x.ha) === i);
  const opisO = x => [x.b ? "<span>położenie znane tylko co do miejscowości</span>" : x.u ? `<span>znamy tylko ulicę</span>, <span>około ${met(x.m)} stąd</span>` : x.m != null && `<span>${x.m < 50 ? "w tym miejscu" : `${met(x.m)} stąd`}</span>`, x.ha && `${fmt(x.ha, x.ha < 1 ? 2 : 1)}\u00a0ha`, x.r && `<span>${esc(x.r.replace(/^Oferta rynkowa \((.+)\)$/, "$1"))}</span>`, x.of && x.of.split("; ").map(s => `<span>${esc(s)}</span>`).join(", "), x.t && `<span>termin</span> ${x.t.slice(0, 10).split("-").reverse().join(".")}`].filter(Boolean).join(", ");
  const adresO = x => /^https?:/.test(x.url || "") ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">Ogłoszenie${ic("arrow-up-right")}</a>` : "";
  /* na to województwo mamy zbiór ofert tylko wtedy, gdy jest ich tu choć kilka */
  const mamy = (L, k) => L.filter(x => x.k.slice(0, 2) === k).length >= 5;

  /* ---------- treść karty ---------- */
  function sieciHTML(W, punkt) {
    const jest = W.filter(q => Number.isFinite(q[2])), od = k => W.find(q => q[0] === k)?.[2], tuz = k => od(k) != null && od(k) < BLISKO, NAZ = { wodociagowy: "woda", kanalizacyjny: "kanalizacja", elektroenergetyczny: "prąd" }, P = Object.keys(NAZ);
    if (!jest.length) return `<p class="ok-w n">${ic("warning")}<span>${W.some(q => q[2] === null) ? "Nie udało się teraz sprawdzić sieci. Spróbuj później." : "Nie widać tu żadnych sieci. Może ich nie być albo powiat nie udostępnia danych, więc zapytaj w starostwie."}</span></p>`;
    const br = P.filter(k => od(k) != null && !tuz(k)), nw = P.filter(k => od(k) == null), zd = !br.length && !nw.length ? "Woda, kanalizacja i prąd są przy tym miejscu." : br.length === 3 ? "Teren nieuzbrojony: woda, kanalizacja i prąd są dalej niż 60 m." : br.length ? `Przy tym miejscu brakuje: ${br.map(k => `<span>${NAZ[k]}</span>`).join(", ")}.` : "Części sieci nie udało się sprawdzić.";
    return `<p class="ok-w${br.length || nw.length ? " n" : ""}">${ic(br.length || nw.length ? "warning" : "check-circle")}<strong>${zd}</strong></p><ul class="ok-s">${W.map(([k, , v]) => { const [n, c] = SIECI[k]; return `<li class="${v != null && v < BLISKO ? "t" : v === Infinity || v == null ? "b" : ""}" style="--c:${c}">${Number.isFinite(v) ? `<button type="button" data-ok-siec="${k}" aria-pressed="${!kryj.has("ru") && !bezS.has(k)}">` : ""}<i></i><span><b>${n}</b><small>${v == null ? "nie sprawdzono" : v === Infinity ? "nie widać w pobliżu" : v === 0 ? punkt ? "w tym miejscu" : "na tym terenie" : v < 8 ? "tuż obok" : met(Math.max(10, v))}</small></span>${Number.isFinite(v) ? "</button>" : ""}</li>`; }).join("")}</ul><button type="button" class="ok-b" data-ok-rury aria-pressed="${!kryj.has("ru")}">${ic("plug")}Rury i kable na mapie</button><p class="ok-m">Dotknij sieci na liście, żeby włączyć ją albo wyłączyć na mapie.</p><p class="ok-m">Odległości czytamy z mapy powiatów. Kanalizacja może być też deszczowa. Możliwość przyłączenia potwierdza właściciel sieci.</p>`;
  }
  /* cena z ogłoszeń: wartość środkowa dla działek budowlanych, od pięciu ofert */
  const cenaO = L => { const C = L.filter(x => /działki budowlane/.test(x.of || "")).map(x => +(/\(([\d\s\u00a0]+) zł\/m²\)/.exec(x.of)?.[1] || "").replace(/\D/g, "")).filter(v => v > 4 && v < 5000).sort((a, b) => a - b); return C.length < 5 ? "" : `<p>Za działki budowlane sprzedający chcą około <strong>${fmt(C[C.length >> 1])}\u00a0zł za m²</strong>. Połowa ofert mieści się między ${fmt(C[C.length >> 2])} a ${fmt(C[Math.floor(C.length * .75)])}\u00a0zł.</p>`; };
  const ofertyHTML = (L, wsz, k) => !L.length ? `<p>${mamy(wsz, k) ? "W promieniu 5 km nie znamy żadnej oferty." : "W tym województwie nie zbieramy jeszcze ofert sprzedaży."}</p>` : `<p><strong>${fmt(L.length)} ${odm(L.length, ["oferta", "oferty", "ofert"])} do 5 km</strong></p>${cenaO(L)}<ul class="ok-o">${L.slice(0, 3).map(wierszO).join("")}</ul>${L.length > 3 ? `<button type="button" class="ok-b" data-ok-wiecej>Pokaż więcej ofert</button>` : ""}`;
  const wierszO = (x, i) => `<li><b>${esc(x.n)}</b><small>${opisO(x)}</small><div class="ok-oa"><button type="button" data-ok-mapa="${i}">${ic("map-pin")}Pokaż na mapie</button>${adresO(x)}</div></li>`;
  const PAM = new Map(), zapas = (k, f) => { if (!PAM.has(k)) { if (PAM.size > 60) PAM.clear(); PAM.set(k, f().catch(e => { PAM.delete(k); throw e; })); } return PAM.get(k); };
  /* jedno zdanie na górę karty, żeby stan uzbrojenia było widać bez przewijania */
  const skrot = W => { const od = k => W.find(q => q[0] === k)?.[2], P = [["wodociagowy", "woda"], ["kanalizacyjny", "kanalizacja"], ["elektroenergetyczny", "prąd"]]; if (!W.some(q => Number.isFinite(q[2])) || P.some(([k]) => od(k) == null)) return ""; const br = P.filter(([k]) => od(k) >= BLISKO); return `${ic(br.length ? "warning" : "check-circle")}<span>${!br.length ? "Teren uzbrojony: woda, kanalizacja i prąd są na miejscu albo obok." : br.length === 3 ? "Teren nieuzbrojony: woda, kanalizacja i prąd są dalej niż 60 m." : `Przy tym miejscu brakuje: ${br.map(q => `<span>${q[1]}</span>`).join(", ")}.`}</span>`; };
  const pole_ = `<div class="ok" data-ok></div>`; let nr = 0, zegar = 0;
  /* s: { c: środek, g: granice albo nic, d: działki, ha }; woj: kod województwa */
  function karta(el, s, woj) {
    clearTimeout(zegar); const n = ++nr; oferty = []; wyb = null; if (!el || !s?.c) return;
    el.innerHTML = `<h4>Uzbrojenie</h4><div data-a><p class="ok-m">Sprawdzam sieci…</p></div><h4>Na sprzedaż w okolicy</h4><div data-b><p class="ok-m">Szukam ofert…</p></div><details data-c><summary>Za ile sprzedawano tu ziemię</summary><p class="ok-m">Sprawdzam akty notarialne…</p></details>`;
    const A = el.querySelector("[data-a]"), B = el.querySelector("[data-b]"), C = el.querySelector("[data-c]"), zyje = () => n === nr && el.isConnected, k = klucz(s); let L = [];
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; if ("okRury" in b.dataset) przelacz("ru"); else if (b.dataset.okSiec) siecNaMapie(b.dataset.okSiec); else if (b.dataset.okMapa) { const x = L[b.dataset.okMapa]; if (x) pokazO(x, el, L); } else if ("okWiecej" in b.dataset) { const u = B.querySelector("ul"), i = u.children.length; u.insertAdjacentHTML("beforeend", L.slice(i, i + 20).map((x, j) => wierszO(x, i + j)).join("")); if (i + 20 >= L.length) b.remove(); } };
    tereny().then(W => { if (!zyje()) return; L = wOkolicy(W, s.c).filter(x => !s.url || x.url !== s.url); B.innerHTML = ofertyHTML(L, W, woj); oferty = L.filter(x => !x.b); kropki(); }, () => { if (zyje()) B.innerHTML = `<p class="ok-m">Nie udało się wczytać ofert. Spróbuj później.</p>`; });
    /* podczas odtwarzania kroki szybko się zmieniają, więc usługi GUGiK pytamy dopiero po chwili */
    const G = () => window.AtlasAnalizaDane().then(D => { const o = obrys(s.g), a = o && D.geometria("obszar", o); return a && a.r <= 1000 ? a : D.geometria("punkt", [s.c]); }), dzial = (i, g) => window.AnalizaDane.DZIALY.find(q => q[0] === i)[2](g);
    const siec = () => zapas("s" + k, () => G().then(async g => { await dzial("sieci", g); return { W: g.sieci, p: g.typ === "punkt" }; }));
    zegar = setTimeout(() => siec().then(r => { if (!zyje()) return; A.innerHTML = sieciHTML(r.W, r.p); const e = el.parentElement.querySelector("[data-ok-s]"); if (e) { e.innerHTML = skrot(r.W); e.classList.toggle("n", !!e.querySelector('[data-ic="warning"]') || /brakuje|nieuzbrojony/.test(e.textContent)); } }, () => { if (zyje()) A.innerHTML = sieciHTML([["", "", null]]); }), 450);
    C.addEventListener("toggle", () => { if (!C.open || C.dataset.jest) return; C.dataset.jest = 1; zapas("c" + k, () => G().then(g => dzial("ceny", g))).then(r => { if (zyje()) C.innerHTML = `<summary>Za ile sprzedawano tu ziemię</summary>${r.h}`; }, () => { if (!zyje()) return; delete C.dataset.jest; C.querySelector("p").textContent = "Rejestr cen teraz nie odpowiada. Zamknij i otwórz jeszcze raz."; }); });
  }
  const skrot_ = `<p class="ok-w ok-sk" data-ok-s></p>`;
  const stopKarta = () => { clearTimeout(zegar); nr++; };
  document.addEventListener("plots:dzialki", e => { if (e.detail?.jest) return; T = null; PAM.clear(); stopKarta(); zdejmij(); });
  return { pole: pole_, skrot: skrot_, karta, mapa, widok, zdejmij: () => { stopKarta(); zdejmij(); }, trafiona, test: { wOkolicy, obrys, sieciHTML, ofertyHTML, odl, polozenie } };
})();
