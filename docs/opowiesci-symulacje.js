/* Symulacje w opowieściach szczegółowych. Krok ma w opisie `sym`: jedną symulację albo listę.
   Na mapie: szlak (wędrówka z przystankami), miasto (domy przybywają i płoną), osada (przenosiny), powodz, plan (dawny plan nałożony na teren).
   W karcie: zamek, woz, bruzdy, gleby, struny, plytki, quiz. Rysuje własne warstwy op-s-*, sprząta je stop(). Bez animacji pokazuje od razu stan końcowy, a suwak działa. */
window.OPOWIESCI_SYM = function (ctx) {
  "use strict"; const { map, ic, esc, json, bezRuchu, po } = ctx;
  const WAR = ["op-s-f", "op-s-l", "op-s-p", "op-s-t", "op-s-i"], FC = f => ({ type: "FeatureCollection", features: f });
  const P = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: c } }), L = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "LineString", coordinates: c } });
  let raf = 0, zegar = 0, sledzi = false, nr = 0; const pamiec = new Map();
  const css = `.op-sym{margin:4px 0 12px;user-select:none;-webkit-user-select:none}.op-sc.op-zf>.op-sym{grid-column:1/-1}.op-sy{display:grid;grid-template-columns:44px 1fr;gap:2px 11px;align-items:center;padding:9px 13px 10px 9px;border-radius:14px;background:color-mix(in srgb,var(--op-c) 8%,#fff);border:1px solid color-mix(in srgb,var(--op-c) 20%,#fff)}
.op-sy-p{grid-row:1/3;width:44px;height:44px;border:0;border-radius:50%;background:var(--op-c);color:#fff;display:grid;place-items:center;cursor:pointer}.op-sy-p .ic{width:20px;height:20px}.op-sy output{font:650 14px/1.35 system-ui,sans-serif;color:#1c1c1e;min-height:2.7em;display:flex;align-items:center}.op-sy output b{color:var(--op-c);font-weight:750}
.op-sy input{appearance:none;-webkit-appearance:none;width:100%;height:28px;margin:0;background:none;cursor:pointer;touch-action:none}.op-sy input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--op-c) var(--p,0%),#d5dbdf var(--p,0%))}.op-sy input::-moz-range-track{height:6px;border-radius:3px;background:#d5dbdf}.op-sy input::-moz-range-progress{height:6px;border-radius:3px;background:var(--op-c)}.op-sy input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-8px;border-radius:50%;background:#fff;border:3px solid var(--op-c);box-shadow:0 1px 4px rgba(0,0,0,.2)}.op-sy input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--op-c)}
.op-sy-u{margin:5px 2px 0;font-size:11.5px;line-height:1.35;color:#6b7280}.op-sg{border-radius:14px;overflow:hidden;background:#eef3f0}.op-sg svg{display:block;width:100%;height:auto}.op-sg [data-i]{cursor:pointer;outline:none}.op-sg [data-i]:focus-visible{filter:drop-shadow(0 0 3px #1c7ed6)}.op-sg .w{stroke:#c2255c;stroke-width:2.5}
.op-so{margin:8px 0 0;padding:9px 12px;border-radius:12px;background:color-mix(in srgb,var(--op-c) 8%,#fff);font-size:14px;line-height:1.4;min-height:38px}.op-so b{color:var(--op-c)}.op-sb{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.op-sb button{border:1.5px solid color-mix(in srgb,var(--op-c) 35%,#fff);background:#fff;border-radius:999px;padding:7px 13px;min-height:40px;font:600 13.5px/1.1 system-ui,sans-serif;color:#1c1c1e;cursor:pointer;transition:background .18s,color .18s,transform .18s}.op-sb button:active{transform:scale(.95)}.op-sb button[aria-pressed=true]{background:var(--op-c);border-color:var(--op-c);color:#fff}
.op-plt{display:grid;grid-template-columns:repeat(6,1fr);gap:0;border-radius:12px;overflow:hidden;max-width:380px}.op-plt button{padding:0;border:0;background:none;aspect-ratio:1;cursor:pointer}.op-plt svg{display:block;width:100%;height:100%;transition:transform .28s cubic-bezier(.3,1.4,.5,1)}body.no-anim .op-plt svg{transition:none}
.op-szcz{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:#e8a33d;color:#2b1a00;font:700 11px/1.5 system-ui,sans-serif;letter-spacing:.01em;text-transform:none;white-space:nowrap}.op-k2>span>.op-szcz{align-self:flex-start}`;
  { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }

  /* ---------- warstwy ---------- */
  function warstwy() {
    if (map.getSource("op-s")) return; map.addSource("op-s", { type: "geojson", data: FC([]), tolerance: .1 });
    const g = (t, ...f) => ["all", ["==", ["geometry-type"], t], ...f];
    map.addLayer({ id: "op-s-f", type: "circle", source: "op-s", filter: g("Point", ["has", "pl"]), paint: { "circle-color": "#ff922b", "circle-opacity": ["get", "pl"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 5, 16, 20], "circle-blur": 1 } });
    map.addLayer({ id: "op-s-l", type: "line", source: "op-s", filter: g("LineString"), layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "c"], "line-width": ["get", "w"], "line-opacity": ["get", "o"], "line-blur": ["coalesce", ["get", "b"], 0] } });
    map.addLayer({ id: "op-s-p", type: "circle", source: "op-s", filter: g("Point", ["has", "r"]), paint: { "circle-color": ["get", "c"], "circle-opacity": ["get", "o"], "circle-stroke-opacity": ["get", "o"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["*", .8, ["get", "r"]], 13, ["get", "r"], 16, ["*", 2, ["get", "r"]]], "circle-stroke-color": "#fff", "circle-stroke-width": ["get", "s"] } });
    map.addLayer({ id: "op-s-t", type: "symbol", source: "op-s", filter: g("Point", ["has", "l"]), layout: { "text-field": ["get", "l"], "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": 14, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .9, "text-padding": 2 }, paint: { "text-color": ["get", "c"], "text-opacity": ["get", "lo"], "text-halo-color": "#fff", "text-halo-width": 2.2 } });
    map.addLayer({ id: "op-s-i", type: "symbol", source: "op-s", filter: g("Point", ["has", "ik"]), layout: { "icon-image": ["get", "ik"], "icon-size": ["coalesce", ["get", "is"], 1], "icon-allow-overlap": true, "icon-ignore-placement": true }, paint: { "icon-opacity": ["coalesce", ["get", "io"], 1] } });
  }
  const rys = f => { if (!map.getSource("op-s")) return; map.getSource("op-s").setData(FC(f)); };
  /* Znaczek na mapie: biały rysunek w kolorowym kole. */
  const GLIF = {
    woz: '<path d="M14 24c4-9 28-9 32 0v9H14z"/><path d="M10 34h40l-4 7H14z"/><circle cx="20" cy="45" r="6"/><circle cx="41" cy="45" r="6"/>',
    statek: '<path d="M10 40h44l-7 11H18z"/><path d="M30 10v27H15zM34 15l14 22H34z"/>',
    zamek: '<path d="M14 18h7v6h7v-6h8v6h7v-6h7v32H37V39a5 5 0 0 0-10 0v11H14z"/>',
    pieszy: '<circle cx="34" cy="14" r="5"/><path d="M29 21l9 2 6 9-3 2-6-6-2 9 7 7 2 9h-5l-3-8-7-6-4 14h-5l6-20 1-6-5 3-2 7h-4l3-10z"/><path d="M48 20h2.500v32H48z"/>',
    film: '<rect x="12" y="26" width="28" height="22" rx="3"/><circle cx="20" cy="18" r="7"/><circle cx="34" cy="17" r="8"/><path d="M42 33l11-6v20l-11-6z"/>',
    ksiega: '<path d="M10 18c8-4 16-3 21 2v31c-6-5-14-5-21-2zM54 18c-8-4-16-3-21 2v31c6-5 14-5 21-2z"/>',
    wirus: '<circle cx="32" cy="32" r="12"/><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M32 12v40M12 32h40M18 18l28 28M46 18L18 46"/></g>' };
  const ikona = (n, c) => { const id = `op-s-${n}-${c}`; if (map.hasImage(id)) return id;
    const im = new Image(88, 88); im.onload = () => { if (map.hasImage(id)) return; const k = document.createElement("canvas"); k.width = k.height = 88; const x = k.getContext("2d"); x.drawImage(im, 0, 0, 88, 88); map.addImage(id, x.getImageData(0, 0, 88, 88), { pixelRatio: 2 }); };
    im.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="88" height="88"><circle cx="32" cy="32" r="30" fill="#fff"/><circle cx="32" cy="32" r="27" fill="${c}"/><g fill="#fff" transform="translate(7.500 7.500) scale(.766)">${GLIF[n]}</g></svg>`); return id; };

  /* ---------- odtwarzacz: przycisk, suwak i opis chwili ---------- */
  function odtwarzacz(host, s, klucz, czas, rysuj, opis) {
    host.insertAdjacentHTML("beforeend", `<div class="op-sy"><button type="button" class="op-sy-p" aria-label="Odtwórz symulację">${ic("play")}</button><output aria-live="off"></output><input type="range" min="0" max="1000" value="0" aria-label="Przesuń w czasie"></div>${s.u ? `<p class="op-sy-u">${esc(s.u)}</p>` : ""}`);
    const box = host.lastElementChild.matches(".op-sy") ? host.lastElementChild : host.lastElementChild.previousElementSibling, b = box.querySelector("button"), i = box.querySelector("input"), o = box.querySelector("output");
    let t = pamiec.get(klucz) ?? 0, gra = false, ost = 0, tekst = "", ram = 0;
    const pokaz = () => { i.value = t * 1000; i.style.setProperty("--p", t * 100 + "%"); const x = opis(t); if (x !== tekst) { o.innerHTML = tekst = x; i.setAttribute("aria-valuetext", o.textContent); } rysuj(t); pamiec.set(klucz, t); };
    const znak = () => { b.innerHTML = ic(gra ? "pause" : t >= 1 ? "clock-counter-clockwise" : "play"); b.setAttribute("aria-label", gra ? "Zatrzymaj symulację" : t >= 1 ? "Odtwórz od nowa" : "Odtwórz symulację"); };
    const krok = n => { if (!gra) return; if (n - ram > 30) { if (ost) t = Math.min(1, t + Math.min(120, n - ost) / czas); ost = ram = n; pokaz(); if (t >= 1) { gra = false; znak(); return; } } raf = requestAnimationFrame(krok); };
    const graj = on => { gra = on; cancelAnimationFrame(raf); if (on) { if (t >= 1) t = 0; ost = ram = 0; raf = requestAnimationFrame(krok); } znak(); };
    b.addEventListener("click", () => { clearTimeout(zegar); graj(!gra); window.Track?.("symulacja", { id: klucz }); });
    i.addEventListener("input", () => { clearTimeout(zegar); graj(false); t = i.value / 1000; pokaz(); znak(); });
    if (bezRuchu() && !pamiec.has(klucz)) t = 1;
    pokaz(); znak(); if (!bezRuchu() && t < 1) zegar = setTimeout(() => host.isConnected && graj(true), s.zwloka ?? 1700); // najpierw mapa dolatuje na miejsce
  }

  /* ---------- symulacje na mapie ---------- */
  /* Gładka droga przez punkty (Catmull-Rom). Punkt bez nazwy tylko wygina trasę. */
  function gladka(p) { const w = [], ost = p.length - 1; for (let i = 0; i < ost; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(ost, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); w.push([f(0), f(1)]); } } w.push(p[ost].slice(0, 2)); return w; }
  const SYM = {
    /* trasy: [{ c, ikona, pkt: [[lon, lat, nazwa, opis], …] }]; każdy odcinek trwa tym dłużej, im jest dłuższy, a na przystanku chwila na przeczytanie */
    szlak(host, s, klucz) {
      const T = s.trasy.map(r => { const w = gladka(r.pkt), st = r.pkt.map((p, i) => ({ p, i: i * 24 })).filter(x => x.p[2]); let suma = 0; const cz = []; // odcinki czasu [od, do, indeks od, indeks do]
        st.forEach((x, i) => { cz.push([suma, suma += .55, x.i, x.i]); const n = st[i + 1]; if (n) { let d = 0; for (let k = x.i; k < n.i; k++) d += Math.hypot(w[k + 1][0] - w[k][0], w[k + 1][1] - w[k][1]); cz.push([suma, suma += .45 + Math.sqrt(d) * (s.tempo || .5), x.i, n.i]); } });
        return { ...r, w, st, cz: cz.map(([a, b, i, j]) => [a / suma, b / suma, i, j]), ik: ikona(r.ikona, r.c) }; });
      const gdzie = (r, t) => { const q = r.cz.find(x => t <= x[1]) || r.cz[r.cz.length - 1]; return q[2] + (q[3] - q[2]) * Math.min(1, (t - q[0]) / (q[1] - q[0] || 1)); };
      let za1 = s.sledz && innerWidth <= 760; if (za1) map.once("dragstart", () => { za1 = false; });
      const jedz = t => { if (!za1 || t === 0) return; const r = T[0], g = gdzie(r, t), a = Math.floor(g), b = r.w[Math.min(a + 1, r.w.length - 1)], c = [r.w[a][0] + (b[0] - r.w[a][0]) * (g - a), r.w[a][1] + (b[1] - r.w[a][1]) * (g - a)], dol = innerHeight - (host.closest(".op-card")?.getBoundingClientRect().top || innerHeight); sledzi = true; map.jumpTo({ center: c, zoom: s.sledz, padding: { top: 60, bottom: Math.max(0, dol), left: 0, right: 0 } }); };
      odtwarzacz(host, s, klucz, s.czas || 16000, t => { jedz(t); rys(T.flatMap(r => { const g = gdzie(r, t), a = Math.floor(g), n = r.w[Math.min(a + 1, r.w.length - 1)], x = [r.w[a][0] + (n[0] - r.w[a][0]) * (g - a), r.w[a][1] + (n[1] - r.w[a][1]) * (g - a)], za = [...r.w.slice(0, a + 1), x];
        return [L(r.w, { c: r.c, w: 2, o: .28 }), ...(za.length > 1 ? [L(za, { c: "#fff", w: 7, o: .85 }), L(za, { c: r.c, w: 4, o: .95 })] : []), ...r.st.map(q => P(q.p.slice(0, 2), { c: r.c, r: g >= q.i ? 5.5 : 4, s: 1.6, o: g >= q.i ? 1 : .45, ...(s.ma.has(q.p[2].trim()) || q.p[2].trim() !== q.p[2] || T.some(o => o !== r && T.indexOf(o) < T.indexOf(r) && o.st.some(y => y.p[2] === q.p[2])) ? {} : { l: q.p[2].trim(), lo: g >= q.i ? 1 : .55 }) })), P(x, { ik: r.ik })]; })); },
      t => { const r = T[0], g = gdzie(r, t), q = [...r.st].reverse().find(x => g >= x.i - .01) || r.st[0]; return `<span><b>${esc(q.p[2].trim())}</b>${q.p[3] ? ": " + esc(q.p[3]) : ""}</span>`; });
    },
    /* lata: [[rok, liczba domów, opis, pewna liczba], …], pozary: [[rok, ile zostaje], …]; punkty: dzisiejsze domy, od rynku na zewnątrz */
    async miasto(host, s, klucz) {
      const my = nr, H = await json(s.punkty); if (my !== nr || !host.isConnected || !H) return; const [cx, cy] = s.srodek, los = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
      const D = H.map((c, i) => ({ c, d: Math.hypot((c[0] - cx) * 68, (c[1] - cy) * 111) * (.8 + los(i) * .4), u: los(i + 999) })).sort((a, b) => a.d - b.d), Y = s.lata, A = Y[0][0], B = Y[Y.length - 1][0];
      const ile = r => { for (let i = 1; i < Y.length; i++) if (r <= Y[i][0]) { const a = Y[i - 1], b = Y[i]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); } return Y[Y.length - 1][1]; };
      const rok = t => A + (B - A) * t;
      odtwarzacz(host, s, klucz, s.czas || 24000, t => { const r = rok(t), n = ile(r), og = s.pozary.find(q => r >= q && r < q + 9), sila = og ? 1 - (r - og) / 9 : 0, f = [];
        D.forEach((h, i) => { const pl = og && h.u < .75 && i < s.zasieg; if (i < n) f.push(P(h.c, { c: pl ? "#e8590c" : s.c, r: 2.6, s: .6, o: Math.min(1, n - i) })); if (pl && sila > 0) f.push(P(h.c, { pl: sila * (.45 + .4 * Math.sin(r * 5 + i)) })); });
        rys(f); }, t => { const r = rok(t), q = [...Y].reverse().find(x => r >= x[0]) || Y[0]; return `<span><b>${Math.round(r)}</b> ${q[2]}</span>`; });
    },
    /* Osadnicy z jednego miejsca zakładają drugie. */
    osada(host, s, klucz) {
      const los = i => { const x = Math.sin(i * 57.3) * 24634.6; return x - Math.floor(x); }, n = s.n || 70, D = Array.from({ length: n }, (_, i) => { const a = los(i) * 6.283, r = Math.sqrt(los(i + 300)) * .0032, b = los(i + 600) - .5; return { a: [s.z[0] + b * .0016 + (los(i + 77) - .5) * .003, s.z[1] + b * .0095], b: [s.na[0] + Math.cos(a) * r * 1.1, s.na[1] + Math.sin(a) * r * .72], s: i / n * .62, w: (los(i + 900) - .5) * .004, zost: i % 4 === 3 }; });
      odtwarzacz(host, s, klucz, s.czas || 12000, t => rys([L([s.z, s.na], { c: s.c, w: 2, o: .3 }), ...D.map(d => { const k = d.zost ? 0 : Math.max(0, Math.min(1, (t - .06 - d.s) / .3)), e = k * k * (3 - 2 * k); return P([d.a[0] + (d.b[0] - d.a[0]) * e + Math.sin(e * 3.14) * d.w, d.a[1] + (d.b[1] - d.a[1]) * e], { c: k > 0 ? s.c2 : s.c, r: 3.4, s: .8, o: 1 }); })]), t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },
    /* Dzieci sadzą drzewka przy drodze. */
    drzewka(host, s, klucz) {
      const n = 46, D = Array.from({ length: n }, (_, i) => { const k = (Math.floor(i / 2) + .5) / (n / 2), b = i % 2 ? 1 : -1; return [s.od[0] + (s.do[0] - s.od[0]) * k, s.od[1] + (s.do[1] - s.od[1]) * k + Math.sin(k * 3.14) * .0012 + b * .00042]; }), dr = Array.from({ length: 25 }, (_, i) => { const k = i / 24; return [s.od[0] + (s.do[0] - s.od[0]) * k, s.od[1] + (s.do[1] - s.od[1]) * k + Math.sin(k * 3.14) * .0012]; });
      odtwarzacz(host, s, klucz, s.czas, t => rys([L(dr, { c: "#c9b28a", w: 5, o: .9 }), ...D.flatMap((c, i) => { const w = Math.min(1, t * 1.25 * n - i); return w <= 0 ? [] : [P(c, { c: "#3b7a3a", r: 2 + 3.2 * w + Math.max(0, t - .8) * 9, s: .8, o: .92 })]; })]), t => { const k = Math.min(n, Math.floor(t * 1.25 * n)); return `<span>${t >= .86 ? "<b>Wiele lat później</b> drzewa dają cień" : k ? `<b>${k}.</b> drzewko z imieniem na tabliczce` : "<b>8 rano</b> Zbiórka na placu szkolnym"}</span>`; });
    },
    /* Rzeka wzbiera, zamek znika. */
    async powodz(host, s, klucz) {
      const my = nr, R = await json(s.rzeka); if (my !== nr || !host.isConnected || !R) return; const W = R.type === "MultiLineString" ? R.coordinates : [R.coordinates], ik = ikona("zamek", "#7a4a1e");
      odtwarzacz(host, s, klucz, s.czas || 13000, t => { const z = Math.pow(2, map.getZoom() - 13), w = t < .75 ? Math.pow(t / .75, 2) : 1 - (t - .75) * 2.4, k = Math.max(0, Math.min(1, (t - .45) / .28));
        rys([...W.flatMap(c => [L(c, { c: "#a5d8ff", w: 5 + 150 * w * z, o: 1 })]), ...W.map(c => L(c, { c: "#4dabf7", w: 4 + 40 * w * z, o: 1 })), P([s.zamek[0], s.zamek[1] - k * .0006], { ik, io: 1 - k, is: 1.25 - k * .5 }), ...(k < 1 ? [] : [P(s.zamek, { c: "#7a4a1e", r: 4, s: 1.5, o: .8, l: "tu miał stać zamek", lo: 1 })])]); }, t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },
    /* Dawny plan położony na dzisiejszym zdjęciu, suwak zmienia widoczność. */
    plan(host, s, klucz) {
      const daj = () => { if (map.getSource("op-s-plan")) return; map.addSource("op-s-plan", { type: "image", url: s.url, coordinates: s.rogi }); map.addLayer({ id: "op-s-plan", type: "raster", source: "op-s-plan", paint: { "raster-opacity": 0, "raster-fade-duration": 0 } }, "op-s-f"); };
      daj(); odtwarzacz(host, s, klucz, s.czas || 9000, t => { if (map.getLayer("op-s-plan")) map.setPaintProperty("op-s-plan", "raster-opacity", t < .8 ? 1 - Math.abs(t - .4) / .4 * .999 : (t - .8) * 4.5); }, t => `<span>${t < .16 ? "<b>Dziś</b> z lotu ptaka" : t < .64 ? "<b>1805</b> plan pruskiego mierniczego" : t < .86 ? "<b>Dziś</b> z lotu ptaka" : "<b>1805 i dziś</b> jedno na drugim"}</span>`);
    },

    /* ---------- symulacje w karcie ---------- */
    /* rysunek z częściami do dotknięcia: czesci [[nazwa, opis], …] w kolejności data-i */
    zamek(host, s) { dotyk(host, s, RYS.zamek, "Dotknij części zamku."); },
    gleby(host, s) { dotyk(host, s, RYS.gleby(s.czesci), "Dotknij warstwy ziemi."); },
    woz(host, s) {
      host.innerHTML = `<div class="op-sg">${RYS.woz}</div><p class="op-so" aria-live="polite"></p><div class="op-sb">${s.rzeczy.map(([n], i) => `<button type="button" aria-pressed="false" data-r="${i}">${esc(n)}</button>`).join("")}</div>`;
      const o = host.querySelector(".op-so"), ma = new Set(), pokaz = x => { host.querySelectorAll("[data-w]").forEach(e => e.style.opacity = ma.has(+e.dataset.w) ? 1 : .1); o.innerHTML = ma.size === s.rzeczy.length ? `<b>Wóz gotowy.</b> ${s.koniec}` : x != null ? `<b>${esc(s.rzeczy[x][0])}</b>: ${esc(s.rzeczy[x][1])}` : `Spakuj wóz: ${s.rzeczy.length} pozycji z listy.`; };
      host.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (!b) return; const i = +b.dataset.r, on = !ma.has(i); on ? ma.add(i) : ma.delete(i); b.setAttribute("aria-pressed", on); pokaz(on ? i : null); }); pokaz(null);
    },
    bruzdy(host, s, klucz) {
      host.innerHTML = `<div class="op-sg">${RYS.bruzdy}</div>`; const g = host.querySelector("[data-plug]"), br = [...host.querySelectorAll("[data-br]")], dl = 300;
      odtwarzacz(host, { ...s, zwloka: 900 }, klucz, s.czas || 9000, t => { const k = Math.min(2.999, t * 3), n = Math.floor(k), f = k - n; br.forEach((b, i) => b.setAttribute("stroke-dashoffset", i < n ? 0 : i > n ? dl : dl * (1 - f))); const y = 92 + n * 17; g.setAttribute("transform", `translate(${20 + f * 280} ${y}) `); }, t => `<span>${s.opis[Math.min(2, Math.floor(t * 3))]}</span>`);
    },
    struny(host, s) {
      const N = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3]; let a = null;
      host.innerHTML = `<div class="op-sg"><svg viewBox="0 0 340 120" role="group" aria-label="Struny fortepianu"><rect width="340" height="120" fill="#2b1d16"/><path d="M0 12h340M0 108h340" stroke="#b08d57" stroke-width="7"/>${N.map((_, i) => `<g data-i="${i}" role="button" tabindex="0" aria-label="Struna ${i + 1}"><rect x="${i * 42 + 2}" y="0" width="42" height="120" fill="transparent"/><path d="M${i * 42 + 23} 12Q${i * 42 + 23} 60 ${i * 42 + 23} 108" stroke="#f1e3c4" stroke-width="${4.4 - i * .4}" fill="none"/></g>`).join("")}</svg></div><p class="op-so">Uderz w strunę. Dźwięk wytwarza przeglądarka, to nie jest nagranie kompozytora.</p>`;
      const graj = g => { const i = +g.dataset.i, p = g.querySelector("path"), x = i * 42 + 23; a ||= new (window.AudioContext || window.webkitAudioContext)(); a.resume?.(); const T = a.currentTime;
        for (const [m, v] of [[1, .22], [2.01, .1], [3.98, .05], [5.4, .03]]) { const o = a.createOscillator(), h = a.createGain(); o.type = m < 2 ? "triangle" : "sine"; o.frequency.value = N[i] * m; h.gain.setValueAtTime(v, T); h.gain.exponentialRampToValueAtTime(.0001, T + 2.2 / m); o.connect(h).connect(a.destination); o.start(T); o.stop(T + 2.3 / m); }
        if (!bezRuchu()) { const t0 = performance.now(), d = n => { const q = (n - t0) / 900; if (!p.isConnected) return; p.setAttribute("d", `M${x} 12Q${x + (q < 1 ? Math.sin(q * 60) * 14 * (1 - q) : 0)} 60 ${x} 108`); if (q < 1) requestAnimationFrame(d); }; requestAnimationFrame(d); } };
      host.addEventListener("pointerdown", e => { const g = e.target.closest("[data-i]"); if (g) graj(g); }); host.addEventListener("keydown", e => { const g = e.target.closest("[data-i]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); graj(g); } });
    },
    plytki(host, s) {
      const K = ["#8c3b2a", "#e6cfa3", "#3f5d57", "#c98a3c"], kafel = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="${K[1]}"/><path d="M0 0h24A24 24 0 0 1 0 24z" fill="${K[0]}"/><path d="M0 0h13A13 13 0 0 1 0 13z" fill="${K[3]}"/><path d="M40 40V22A18 18 0 0 0 22 40z" fill="${K[2]}"/><rect x=".25" y=".25" width="39.500" height="39.500" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".5"/></svg>`, kat = Array(18).fill(0);
      host.innerHTML = `<div class="op-plt">${kat.map((_, i) => `<button type="button" data-p="${i}" aria-label="Obróć płytkę ${i + 1}">${kafel}</button>`).join("")}</div><div class="op-sb"><button type="button" data-u="0">Rozety</button><button type="button" data-u="1">Fale</button><button type="button" data-u="2">Na chybił trafił</button></div><p class="op-sy-u">${esc(s.u || "")}</p>`;
      const g = host.querySelector(".op-plt"), ust = () => [...g.children].forEach((b, i) => b.firstChild.style.transform = `rotate(${kat[i]}deg)`), wz = u => { kat.forEach((v, i) => { const x = i % 6, y = i / 6 | 0; const c = u === 0 ? (y % 2 ? (x % 2 ? 0 : 90) : (x % 2 ? 270 : 180)) : u === 1 ? (x + y) % 2 * 90 : Math.floor(Math.random() * 4) * 90; kat[i] = v + ((c - v % 360) + 360) % 360; }); ust(); };
      host.addEventListener("click", e => { const p = e.target.closest("[data-p]"), u = e.target.closest("[data-u]"); if (p) { kat[+p.dataset.p] += 90; ust(); } else if (u) wz(+u.dataset.u); }); wz(0);
    },
    /* pytanie z odpowiedziami: odp [[przycisk, wynik], …] */
    quiz(host, s) { host.innerHTML = `<p class="op-so" aria-live="polite">${esc(s.py)}</p><div class="op-sb">${s.odp.map(([n], i) => `<button type="button" aria-pressed="false" data-o="${i}">${esc(n)}</button>`).join("")}</div>`;
      host.addEventListener("click", e => { const b = e.target.closest("[data-o]"); if (!b) return; host.querySelectorAll("[data-o]").forEach(x => x.setAttribute("aria-pressed", x === b)); host.querySelector(".op-so").innerHTML = s.odp[+b.dataset.o][1]; }); },
  };
  function dotyk(host, s, svg, start) {
    host.innerHTML = `<div class="op-sg">${svg}</div><p class="op-so" aria-live="polite">${start}</p>`; const o = host.querySelector(".op-so");
    host.querySelectorAll("[data-i]").forEach(g => { g.setAttribute("role", "button"); g.setAttribute("tabindex", "0"); g.setAttribute("aria-label", s.czesci[+g.dataset.i][0]); });
    const daj = g => { host.querySelectorAll(".w").forEach(x => x.classList.remove("w")); g.classList.add("w"); const [n, t] = s.czesci[+g.dataset.i]; o.innerHTML = `<b>${esc(n)}</b>: ${esc(t)}`; };
    host.addEventListener("click", e => { const g = e.target.closest("[data-i]"); if (g) daj(g); }); host.addEventListener("keydown", e => { const g = e.target.closest("[data-i]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); daj(g); } });
  }
  const kon = (x, y, k = 1, c = "#7a5230") => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><path d="M2 12c6-3 20-3 26 0l6-10 6 2 4 6-3 3-5-1-4 8v16h-3V24H9l-1 12H5l-1-14c-2-2-3-7-2-10z"/><path d="M2 12c-4 2-5 8-4 13l2-1c-1-4 0-7 3-9z"/></g>`, czlek = (x, y, c, b = "") => `<g transform="translate(${x} ${y})"><circle cx="0" cy="-22" r="5" fill="#e0b48c"/><path d="M-6-16h12l2 16H3l-1 13h-5V0h-5z" fill="${c}"/>${b}</g>`;
  const RYS = {
    zamek: `<svg viewBox="0 0 340 178"><rect width="340" height="178" fill="#dcebf2"/><path d="M0 128q170-26 340 0v50H0z" fill="#b9cf9f"/><g data-i="1"><path d="M14 150q156 40 312 0l-8-18q-148-30-296 0z" fill="#9db6a0"/><path d="M30 146q140 30 280 0" fill="none" stroke="#7f9c86" stroke-width="2" stroke-dasharray="5 7"/></g><path d="M44 138q126-54 252 0-126 24-252 0z" fill="#8fae6f"/>
<g data-i="7"><path d="M52 104h30v32H52z" fill="#a9794a"/><path d="M48 104l19-15 19 15z" fill="#6d4a2a"/><path d="M62 120h10v16H62z" fill="#4a3019"/></g><g data-i="3"><path d="M100 78h86v52h-86z" fill="#c08a55"/><path d="M92 78l18-26h66l18 26z" fill="#7a5230"/><g fill="#fff3c4" stroke="#5c3b1e" stroke-width="1.500"><path d="M112 90h14v14h-14zM136 90h14v14h-14zM160 90h14v14h-14z"/></g></g><g data-i="4"><path d="M118 114h50v16h-50z" fill="#6b4524"/><path d="M124 130v-7a7 7 0 0 1 14 0v7zM148 130v-7a7 7 0 0 1 14 0v7z" fill="#2c1a0c"/></g>
<g data-i="5"><path d="M198 98h32v34h-32z" fill="#b98e60"/><path d="M194 98l20-14 20 14z" fill="#6d4a2a"/><path d="M220 72h7v18h-7z" fill="#8d6e63"/><path d="M223 68q8-8 2-16" stroke="#aab" stroke-width="3" fill="none"/></g><g data-i="6"><path d="M240 104h66v28h-66z" fill="#a9794a"/><path d="M234 104l12-14h54l12 14z" fill="#5c4023"/><g fill="#4a3019"><path d="M247 112h9v20h-9zM261 112h9v20h-9zM275 112h9v20h-9zM289 112h9v20h-9z"/></g></g>
<g data-i="0"><path d="M150 134h40v-22a20 14 0 0 0-40 0z" fill="#8a5f36"/><path d="M144 104l26-18 26 18z" fill="#4f3419"/><path d="M160 134v-14a10 10 0 0 1 20 0v14z" fill="#2c1a0c"/><path d="M165 100h10v7h-10z" fill="#fff3c4" stroke="#333"/></g><g data-i="2"><path d="M156 134h28l12 38h-52z" fill="#a97f4f"/><path d="M153 144h34M150 153h40M147 162h46" stroke="#6d4a2a" stroke-width="2"/><path d="M150 134l-10 36M190 134l10 36" stroke="#6d4a2a" stroke-width="3"/></g></svg>`,
    gleby: c => `<svg viewBox="0 0 340 170"><rect width="340" height="170" fill="#e7f1f5"/>${["#e9d29b", "#c9a36a", "#9c6b3f", "#e2c26b", "#4d4440"].map((k, i) => `<g data-i="${i}"><path d="M${i * 68} 52h68v118h-68z" fill="${k}"/><path d="M${i * 68} 52h68v9h-68z" fill="#5d7f3a"/>${Array.from({ length: 12 }, (_, j) => `<circle cx="${i * 68 + 8 + (j * 37) % 54}" cy="${72 + (j * 53) % 92}" r="${[1.2, 1.8, 1, 1, 4][i]}" fill="${i === 4 ? "#e9e5dc" : "#0003"}"/>`).join("")}<g stroke="#5d7f3a" stroke-width="2" fill="none">${Array.from({ length: 5 }, (_, j) => { const h = [12, 18, 30, 38, 34][i], x = i * 68 + 12 + j * 11; return `<path d="M${x} 52q2-${h / 2} 0-${h}"/><path d="M${x} ${52 - h}v-5" stroke="#d9a520" stroke-width="3.500"/>`; }).join("")}</g></g>`).join("")}</svg>`,
    woz: `<svg viewBox="0 0 340 130"><rect width="340" height="130" fill="#e9eef0"/><path d="M0 108h340v22H0z" fill="#b9c39a"/><g data-w="0">${kon(196, 66, 1.05)}${kon(212, 72, 1.05, "#8f6a45")}${kon(252, 66, 1.05, "#5f4023")}${kon(268, 72, 1.05, "#7a5230")}</g><path d="M176 92h28" stroke="#6d4a2a" stroke-width="4"/><path d="M66 74h112l-9 24H75z" fill="#a9794a"/><path d="M66 74h112M70 82h104" stroke="#6d4a2a" stroke-width="2.500"/><g fill="none" stroke="#5c3b1e" stroke-width="4"><circle cx="92" cy="102" r="15"/><circle cx="152" cy="102" r="15"/><path d="M92 87v30M77 102h30M152 87v30M137 102h30" stroke-width="2"/></g>
<g data-w="1">${czlek(166, 72, "#3b5b7a")}</g><g data-w="2">${czlek(24, 102, "#8c2f39", '<path d="M9-44V14" stroke="#5c3b1e" stroke-width="2.500"/><path d="M9-52l4 9H5z" fill="#99a"/>')}</g><g data-w="3">${czlek(46, 102, "#5b6b2f", '<path d="M9-38V14" stroke="#5c3b1e" stroke-width="2.500"/><path d="M5-46h8l-1 9H6z" fill="#889"/>')}</g><g data-w="4" fill="#c46a5a"><ellipse cx="82" cy="66" rx="9" ry="6"/><ellipse cx="92" cy="60" rx="9" ry="6"/><ellipse cx="78" cy="57" rx="9" ry="6"/></g><g data-w="5"><path d="M100 74q-3-18 8-20 11 2 8 20z" fill="#cdbf8d"/><circle cx="108" cy="54" r="3" fill="#7f9c3a"/></g><g data-w="6"><path d="M117 74q-3-20 9-22 11 2 8 22z" fill="#e3d6b0"/></g><g data-w="7" fill="#f2cf63" stroke="#c99a2e"><circle cx="140" cy="68" r="5"/><circle cx="149" cy="68" r="5"/><circle cx="144" cy="59" r="5"/></g><g data-w="8"><path d="M104 50h16l2 0v-16h-18z" fill="#8d6e43" stroke="#5c3b1e"/><path d="M103 39h20M103 45h20" stroke="#5c3b1e"/></g></svg>`,
    bruzdy: `<svg viewBox="0 0 340 150"><rect width="340" height="150" fill="#cfe3ea"/><path d="M0 58q90-18 180-4t160-6v102H0z" fill="#a9c07c"/><path d="M0 82h340v68H0z" fill="#86a55c"/><path d="M0 82h340" stroke="#f1f3e4" stroke-width="3" stroke-dasharray="8 6"/><g transform="translate(236 26)"><path d="M0 24L34 0l34 24z" fill="#8a6a3c"/><path d="M6 24h56v24H6z" fill="#6d4a2a"/><path d="M26 30h16v18H26z" fill="#3a2612"/></g>${[0, 1, 2].map(i => `<path data-br="${i}" d="M20 ${98 + i * 17}h300" stroke="#5a3a20" stroke-width="13" stroke-dasharray="300" stroke-dashoffset="300"/>`).join("")}<g data-plug transform="translate(20 92)">${kon(14, -26, .85)}<path d="M-14 4l26-8" stroke="#4a3019" stroke-width="3"/>${czlek(-20, -2, "#7a5c46")}</g></svg>`
  };
  function stop() {
    nr++; clearTimeout(zegar); cancelAnimationFrame(raf); raf = 0; for (const id of [...WAR, "op-s-plan"]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-s", "op-s-plan"]) if (map.getSource(id)) map.removeSource(id);
    if (sledzi) { sledzi = false; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); } // margines ze śledzenia popsułby następny kadr
  }
  function start(st, step, hosty) {
    stop(); const S = [].concat(step.k?.sym || []); if (!S.length) return; warstwy();
    const ma = new Set((step.k.x || []).map(p => p[2]));
    S.forEach((q, i) => { const h = hosty[i], s = { ...q, ma }; const p = h && SYM[s.typ](h, s, `${st.id}/${step.title}/${i}`), my = nr; p?.then?.(() => { if (my === nr) po?.(); }); }); // po wczytaniu danych karta rośnie, więc trzeba ją zmierzyć jeszcze raz
  }
  return { start, stop, typy: Object.keys(SYM), nowa: () => pamiec.clear() };
};
