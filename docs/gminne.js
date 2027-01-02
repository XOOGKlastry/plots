/* Działki gminne w planerach energii i biogazowni. Podaje je serwer działek, dopiero z kodem (dzialki-kod.js).
   Tylko działki gmin bez użytkowników wieczystych (grupa rejestrowa 4), bez dróg i wąskich pasków. Tu są: pobieranie, punkty próbne w środku działki, warstwa na mapie i dymek. */
window.Gminne = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, K = window.DzialkiKod, C = "#d9480f", pam = new Map(); let pop = null, lista = [];
  const pierscienie = g => g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : [];
  /* pytanie: "gminy=kod,kod" albo "lon=&lat=&r="; stan: ile działek sprawdzono i ile z nich ma rodzaj własności */
  async function pobierz(q) {
    if (pam.has(q)) return pam.get(q); const r = await K.api("/api/gminne?" + q), n = r.stan.reduce((s, x) => s + x[1], 0), z = r.stan.reduce((s, x) => s + x[2], 0);
    const o = { znane: n ? z / n : 0, d: r.d.map(([id, nr, obreb, ha, g]) => ({ id, nr, obreb, ha, g })) }; if (pam.size > 12) pam.clear(); pam.set(q, o); return o;
  }
  /* punkty co `krok` w środku działki, we współrzędnych px(lon, lat); zawsze co najmniej jeden */
  function punkty(g, px, krok) {
    const R = pierscienie(g).map(r => r.map(px)); let a = 1e12, b = 1e12, c = -1e12, d = -1e12; for (const r of R) for (const [x, y] of r) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    const O = [], nx = Math.max(1, Math.round((c - a) / krok)), ny = Math.max(1, Math.round((d - b) / krok));
    for (let j = 0; j < ny; j++) { const y = b + (j + .5) * (d - b) / ny, X = []; for (const r of R) for (let i = 1; i < r.length; i++) { const [x1, y1] = r[i - 1], [x2, y2] = r[i]; if (y1 > y !== y2 > y) X.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1)); } X.sort((p, q) => p - q);
      for (let i = 0; i < nx; i++) { const x = a + (i + .5) * (c - a) / nx; let n = 0; while (n < X.length && X[n] < x) n++; if (n % 2) O.push([x, y]); } }
    return O.length ? O : [[(a + c) / 2, (b + d) / 2]];
  }
  /* z punktów, które pasują, ten najbliżej ich środka */
  const srodek = P => { if (!P.length) return null; let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } x /= P.length; y /= P.length; return P.reduce((a, p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < (a[0] - x) ** 2 + (a[1] - y) ** 2 ? p : a); };
  const ramka = g => { let a = 99, b = 99, c = 0, d = 0; for (const r of pierscienie(g)) for (const [x, y] of r) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [[a, b], [c, d]]; };

  /* ---------- mapa ---------- */
  function rysuj(d) {
    lista = d || []; const dane = { type: "FeatureCollection", features: lista.map(q => ({ type: "Feature", properties: { id: q.id, u: q.ok ? 1 : 0 }, geometry: q.g })) }, s = map.getSource("gm-d"); if (s) return s.setData(dane); if (!d) return;
    const pod = map.getStyle().layers.find(l => l.type === "symbol")?.id; map.addSource("gm-d", { type: "geojson", attribution: "EGiB: starostwa powiatowe, GeoPortal Mikołów", data: dane }); app.registerOverlaySource?.("gm-d");
    map.addLayer({ id: "gm-f", type: "fill", source: "gm-d", paint: { "fill-color": C, "fill-opacity": ["case", ["==", ["get", "u"], 1], .5, .1] } }, pod);
    map.addLayer({ id: "gm-l", type: "line", source: "gm-d", paint: { "line-color": C, "line-width": ["interpolate", ["linear"], ["zoom"], 9, ["case", ["==", ["get", "u"], 1], 1.4, .4], 14, 2], "line-opacity": ["case", ["==", ["get", "u"], 1], 1, .55] } }, pod);
    map.addLayer({ id: "gm-w", type: "line", source: "gm-d", filter: ["==", ["get", "id"], ""], paint: { "line-color": "#1b1e24", "line-width": 3 } }, pod);
  }
  const zdejmij = () => { pop?.remove(); pop = null; lista = []; for (const i of ["gm-w", "gm-l", "gm-f"]) if (map.getLayer(i)) map.removeLayer(i); if (map.getSource("gm-d")) map.removeSource("gm-d"); };
  const trafiona = e => { if (!map.getLayer("gm-f")) return null; const f = map.queryRenderedFeatures(e.point, { layers: ["gm-f"] })[0]; return f && lista.find(q => q.id === f.properties.id) || null; };
  const wybierz = id => { if (map.getLayer("gm-w")) map.setFilter("gm-w", ["==", ["get", "id"], id || ""]); };
  function dymek(q, c, html, przycisk) {
    pop?.remove(); wybierz(q.id); const h = document.createElement("div"); h.className = "bg-pop"; h.style.cssText = "font:14px/1.45 var(--ui)"; h.innerHTML = `<b style="display:block">${nazwa(q)}</b><span style="color:#565b66">${html}</span>`; if (przycisk) { const b = Object.assign(document.createElement("button"), { type: "button", textContent: przycisk[0] }); b.onclick = () => { pop?.remove(); przycisk[1](); }; h.append(b); }
    pop = new maplibregl.Popup({ offset: 8, closeButton: false, maxWidth: "260px" }).setLngLat(c).setDOMContent(h).addTo(map); pop.on("close", () => wybierz(""));
  }
  const nazwa = q => `Działka ${app.esc(q.nr || q.id)}${q.obreb ? `, ${app.esc(q.obreb.toLowerCase().replace(/(^|[\s-])\p{L}/gu, s => s.toUpperCase()))}` : ""}`;
  /* czyja jest działka w tym miejscu */
  const wlasciciel = async ([x, y]) => { const r = await K.api(`/api/at?lon=${x.toFixed(6)}&lat=${y.toFixed(6)}`), n = r.grupy?.[0]?.nr; return { nr: r.numer_dzialki, obreb: r.nazwa_obrebu, ha: r.powierzchnia_geom_m2 / 1e4, grupa: n || "", opis: r.grupy?.[0]?.opis || "" }; };
  return { pobierz, punkty, srodek, ramka, rysuj, zdejmij, trafiona, wybierz, dymek, nazwa, wlasciciel, kod: () => K.jest(), pytaj: () => K.pytaj() };
})();
