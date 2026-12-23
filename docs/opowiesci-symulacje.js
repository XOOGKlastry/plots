/* Symulacje w opowieściach szczegółowych. Krok ma w opisie `sym`: jedną symulację albo listę.
   Na mapie: szlak (wędrówka z przystankami), miasto (bryły domów przybywają i płoną), osada (przenosiny), powodz, plan (dawny plan nałożony na teren), mapy (dawne mapy przenikają się w czasie), wiatraki (rosną i się kręcą).
   W karcie: kadry (makieta wykonana według zdjęć, etap po etapie), quiz. Obrazy mają grać same: klikania w części i układanek nie dodajemy. Rysuje własne warstwy op-s-*, sprząta je stop(). Wszystko gra w pętli, kliknięcie zatrzymuje. Bez animacji pokazuje od razu stan końcowy. */
window.OPOWIESCI_SYM = function (ctx) {
  "use strict"; const { map, ic, esc, json, bezRuchu, po } = ctx;
  const WAR = ["op-s-f", "op-s-l", "op-s-p", "op-s-t", "op-s-i", "op-s-fire", "op-s-smoke", "op-s-flash"], FC = f => ({ type: "FeatureCollection", features: f });
  const P = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: c } }), L = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "LineString", coordinates: c } });
  let raf = 0, zegar = 0, sledzi = false, nr = 0, klik = null, dod = []; const pamiec = new Map(), straznik = window.OPOWIESCI_CZAS?.(map);
  const css = `.op-sym{margin:4px 0 12px;user-select:none;-webkit-user-select:none}.op-sc.op-zf>.op-sym{grid-column:1/-1}.op-sy{display:flex;align-items:flex-start;gap:8px;width:100%;margin:0;padding:2px 0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}.op-sy output{flex:1;font:600 15px/1.35 system-ui,sans-serif;color:#1c1c1e;min-height:2.7em;cursor:pointer;transition:opacity .3s}.op-sy output b{color:var(--op-c);font-weight:750}.op-sy:focus-visible{outline:2px solid var(--op-c);outline-offset:3px;border-radius:6px}
.op-sy-z{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--op-c);color:#fff;opacity:0;transform:scale(.7);transition:opacity .2s,transform .2s}.op-sy-z .ic{width:15px;height:15px}.op-stoi .op-sy-z{opacity:1;transform:none}.op-maB3{position:relative;display:flex;flex-direction:column}.op-maB3 .op-sy{order:-1;padding:0 0 6px}.op-maB3 .op-sy output{min-height:1.35em}.op-maB3 .op-b3{margin-bottom:4px}.op-maB3 .op-b3{cursor:pointer}.op-maB3 .op-sy-z{position:absolute;right:10px;top:38px;width:38px;height:38px;pointer-events:none}.op-maB3 .op-sy-z .ic{width:18px;height:18px}.op-znika output{opacity:0}
.op-sy-ogien{display:inline-block;margin-top:3px;padding:2px 8px;border-radius:7px;background:#ffe4ce;color:#8f2f17;font:750 12px/1.35 system-ui,sans-serif}.op-sy-u{margin:5px 2px 0;font-size:11.5px;line-height:1.35;color:#6b7280}.op-sg{border-radius:14px;overflow:hidden;background:#eef3f0}.op-sg svg{display:block;width:100%;height:auto}
.op-so{margin:8px 0 0;padding:9px 12px;border-radius:12px;background:color-mix(in srgb,var(--op-c) 8%,#fff);font-size:14px;line-height:1.4;min-height:38px}.op-so b{color:var(--op-c)}.op-sb{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.op-sb button{border:1.5px solid color-mix(in srgb,var(--op-c) 35%,#fff);background:#fff;border-radius:999px;padding:7px 13px;min-height:40px;font:600 13.5px/1.1 system-ui,sans-serif;color:#1c1c1e;cursor:pointer;transition:background .18s,color .18s,transform .18s}.op-sb button:active{transform:scale(.95)}.op-sb button[aria-pressed=true]{background:var(--op-c);border-color:var(--op-c);color:#fff}
.op-b3{position:relative;width:100%;aspect-ratio:3/2;border-radius:14px;overflow:hidden;background:#cbe1f9;margin-bottom:8px}.op-b3 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s}.op-b3 img.op-kt{opacity:1}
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
  const dodaj = (id, src, l) => { if (map.getSource(id)) return; map.addSource(id, src); map.addLayer({ id, source: id, ...l }, "op-s-f"); dod.push(id); };
  const rys = f => { if (!map.getSource("op-s")) return; map.getSource("op-s").setData(FC(f)); };
  /* Znaczek na mapie: biały rysunek w kolorowym kole. */
  const GLIF = {
    woz: '<path d="M14 24c4-9 28-9 32 0v9H14z"/><path d="M10 34h40l-4 7H14z"/><circle cx="20" cy="45" r="6"/><circle cx="41" cy="45" r="6"/>',
    statek: '<path d="M10 40h44l-7 11H18z"/><path d="M30 10v27H15zM34 15l14 22H34z"/>',
    zamek: '<path d="M14 18h7v6h7v-6h8v6h7v-6h7v32H37V39a5 5 0 0 0-10 0v11H14z"/>',
    pieszy: '<circle cx="34" cy="14" r="5"/><path d="M29 21l9 2 6 9-3 2-6-6-2 9 7 7 2 9h-5l-3-8-7-6-4 14h-5l6-20 1-6-5 3-2 7h-4l3-10z"/><path d="M48 20h2.500v32H48z"/>',
    film: '<rect x="12" y="26" width="28" height="22" rx="3"/><circle cx="20" cy="18" r="7"/><circle cx="34" cy="17" r="8"/><path d="M42 33l11-6v20l-11-6z"/>',
    ksiega: '<path d="M10 18c8-4 16-3 21 2v31c-6-5-14-5-21-2zM54 18c-8-4-16-3-21 2v31c6-5 14-5 21-2z"/>',
    pociag: '<path d="M18 12h28a6 6 0 0 1 6 6v22a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7V18a6 6 0 0 1 6-6zM19 19v11h11V19zM34 19v11h11V19zM21 35a3.500 3.500 0 1 0 .01 0zM43 35a3.500 3.500 0 1 0 .01 0z" fill-rule="evenodd"/><path d="M20 48l-6 8h6l5-8zM44 48l6 8h-6l-5-8z"/>',
    wirus: '<circle cx="32" cy="32" r="12"/><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M32 12v40M12 32h40M18 18l28 28M46 18L18 46"/></g>' };
  const ikona = (n, c) => { const id = `op-s-${n}-${c}`; if (map.hasImage(id)) return id;
    const im = new Image(88, 88); im.onload = () => { if (map.hasImage(id)) return; const k = document.createElement("canvas"); k.width = k.height = 88; const x = k.getContext("2d"); x.drawImage(im, 0, 0, 88, 88); map.addImage(id, x.getImageData(0, 0, 88, 88), { pixelRatio: 2 }); };
    im.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="88" height="88"><circle cx="32" cy="32" r="30" fill="#fff"/><circle cx="32" cy="32" r="27" fill="${c}"/><g fill="#fff" transform="translate(7.500 7.500) scale(.766)">${GLIF[n]}</g></svg>`); return id; };

  /* Rysunkowe efekty pożaru: nie rekonstrukcja rzeczywistego przebiegu. Przezroczyste duszki nad konkretnymi bryłami. */
  const OGIEN = [
    '<path d="M47 86C12 82 7 52 24 32c-2 17 10 19 10 19C30 24 51 18 51 4c18 20 25 36 16 48 9-5 12-14 11-22 25 33 12 53-10 56Z" fill="#ec4d19" stroke="#812b15" stroke-width="2"/><path d="M48 81C33 76 30 62 40 49c2 10 6 10 6 10-1-14 11-21 11-31 13 14 17 32 6 42-4 5-7 11-15 11Z" fill="#ffb331"/><path d="M50 79c-6-4-7-10 2-23 8 13 8 19-2 23Z" fill="#fff2a3"/>',
    '<path d="M50 86C20 87 7 67 21 41c3 7 7 10 11 10C18 27 52 19 43 2c23 15 34 39 22 49 6 3 12-3 15-15 23 31 1 50-30 50Z" fill="#f06418" stroke="#812b15" stroke-width="2"/><path d="M53 81C36 82 28 64 43 48c4 11 7 10 7 10-4-16 12-19 10-31 19 25 15 46-7 54Z" fill="#ffc638"/><path d="M53 80q-17-8 1-27 14 20-1 27Z" fill="#fff6c4"/>',
    '<path d="M50 87C19 84 11 65 21 38c2 14 9 14 10 14C26 35 46 27 49 5c12 10 28 31 19 47 11-8 13-16 13-26 20 28 13 60-31 61Z" fill="#df3d16" stroke="#812b15" stroke-width="2"/><path d="M49 81C33 79 28 68 39 45c3 11 8 12 8 12-2-12 5-20 8-29 12 17 17 31 10 43-4 7-9 10-16 10Z" fill="#ff9e1d"/><path d="M57 81c-11 0-13-10-4-25 12 13 12 19 4 25Z" fill="#fff0a1"/>'
  ];
  const DYM = '<g fill="#4a4543"><circle cx="48" cy="69" r="13" opacity=".8"/><circle cx="41" cy="49" r="19" opacity=".75"/><circle cx="57" cy="31" r="24" opacity=".64"/><circle cx="34" cy="23" r="19" opacity=".55"/><circle cx="72" cy="18" r="18" opacity=".34"/></g><g fill="#817c77"><circle cx="39" cy="48" r="10" opacity=".5"/><circle cx="51" cy="29" r="14" opacity=".43"/></g>';
  const BLYSK = '<path d="M48 5 54 28 75 13 67 36 92 36 75 52 90 74 64 68 48 91 40 67 15 80 22 54 4 38 29 34 19 12 40 27Z" fill="#ff8625" opacity=".87" stroke="#be4816" stroke-width="2"/><path d="M48 21 56 39 74 43 58 54 60 72 46 61 29 67 35 50 21 38 40 37Z" fill="#ffdc61"/><circle cx="48" cy="48" r="13" fill="#fff6d5"/>';
  function duszek(id, html) {
    if (map.hasImage(id)) return;
    const im = new Image(96, 96); im.onload = () => { if (map.hasImage(id)) return; const k = document.createElement("canvas"); k.width = k.height = 96; const x = k.getContext("2d"); if (!x) return; x.drawImage(im, 0, 0, 96, 96); map.addImage(id, x.getImageData(0, 0, 96, 96), { pixelRatio: 2 }); };
    im.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">${html}</svg>`);
  }
  function warstwyOgnia() {
    OGIEN.forEach((s, i) => duszek("op-ogien-" + i, s)); duszek("op-dym", DYM); duszek("op-blysk", BLYSK);
    const war = (id, klucz, off) => {
      if (map.getLayer(id)) return;
      map.addLayer({ id, type: "symbol", source: "op-s", filter: ["has", klucz], layout: { "icon-image": ["get", klucz], "icon-size": ["get", "rozmiar"], "icon-anchor": "bottom", "icon-offset": [0, off], "icon-allow-overlap": true, "icon-ignore-placement": true }, paint: { "icon-opacity": ["get", "wid"] } });
    };
    war("op-s-fire", "plomien", -4); war("op-s-smoke", "dym", -22); war("op-s-flash", "blysk", -4);
  }
  const ogranicz = (x) => Math.max(0, Math.min(1, x)), gladko = x => { x = ogranicz(x); return x * x * (3 - 2 * x); };
  /* Zegar sceny. Czas wydarzenia jest stały przez całe ujęcie, zmienia się tylko faza efektu. */
  function planMiasta(Y, s) {
    let ms = 0; const etapy = [], ognie = new Set(s.pozary || []), a = Y[0][0], b = Y[Y.length-1][0], jazda = s.czas || 20000;
    const dod = (i, tryb, dur) => { etapy.push({ i, tryb, od: ms, do: ms + dur }); ms += dur; };
    Y.forEach((q, i) => {
      if (i) dod(i - 1, "przejscie", Math.max(240, jazda * (q[0] - Y[i-1][0]) / (b - a || 1)));
      dod(i, ognie.has(q[0]) ? "pozar" : "postoj", ognie.has(q[0]) ? (s.postojPozaru || 4800) : (s.postojRoku || 950));
    });
    const stan = t => {
      const m = ogranicz(t) * ms, e = etapy.find(e => m < e.do) || etapy[etapy.length - 1], q = ogranicz((m - e.od) / (e.do - e.od));
      const rok = e.tryb === "przejscie" ? Math.min(Y[e.i + 1][0] - 1, Math.floor(Y[e.i][0] + (Y[e.i + 1][0] - Y[e.i][0]) * q)) : Y[e.i][0];
      return { ...e, rok, q };
    };
    return { czas: ms, stan };
  }
  /* ---------- odtwarzacz: animacja gra w pętli, kliknięcie obrazu, podpisu albo mapy zatrzymuje ją i puszcza dalej ---------- */
  const metaCzas = (q) => q && (Array.isArray(q) ? { rok: q[0], mina: q[1] } : { rok: q });
  const etapCzas = (s, t) => { const q = [...(s.datyEtapow || [])].reverse().find(x => t >= x[0]); return q && { rok: q[1], mina: q[2] }; };
  const maCzas = q => q.typ === "miasto" || [q.datyEtapow, q.datyMap, q.datyKadrow, q.datyPrzystankow].some(Array.isArray);
  function odtwarzacz(host, s, klucz, czas, rysuj, opis, stoj, daneCzasu) {
    const myNr = nr, czasTu = s.straznik ? straznik : null;
    const aktualny = () => myNr === nr && host.isConnected;
    const pokazCzas = t => { if (czasTu) czasTu.pokaz(daneCzasu ? daneCzasu(t) : etapCzas(s, t)); };
    host.insertAdjacentHTML("beforeend", `<button type="button" class="op-sy"><output aria-live="off"></output><i class="op-sy-z" aria-hidden="true">${ic("play")}</i></button>${s.u ? `<p class="op-sy-u">${esc(s.u)}</p>` : ""}`);
    const b = host.querySelector(".op-sy"), o = b.querySelector("output"), b3 = host.querySelector(".op-b3"), POSTOJ = s.postoj ?? 2600; if (b3) host.classList.add("op-maB3");
    let t = pamiec.get(klucz) ?? 0, gra = false, ost = 0, tekst = "", ram = 0, koniec = 0; if (t >= 1) t = 0;
    const pokaz = () => { if (!aktualny()) return; const x = opis(t); if (x !== tekst) o.innerHTML = tekst = x; rysuj(t); pokazCzas(t); pamiec.set(klucz, t); };
    const krok = n => { if (!gra || !aktualny()) return; if (bezRuchu()) { graj(false); t = 1; pokaz(); return; } if (n - ram > 30) { const d = ost ? Math.min(120, n - ost) : 0; ost = ram = n;
        if (t < 1) { t = Math.min(1, t + d / czas); pokaz(); } else { koniec += d; host.classList.toggle("op-znika", koniec > POSTOJ - 320); if (koniec > POSTOJ) { koniec = t = 0; pokaz(); host.classList.remove("op-znika"); } } } // na końcu chwila na obejrzenie, potem od nowa
      raf = requestAnimationFrame(krok); };
    const graj = on => { if (!aktualny()) return; if (on && bezRuchu()) { t = 1; pokaz(); on = false; } gra = on; czasTu?.ruch(on); cancelAnimationFrame(raf); host.classList.toggle("op-stoi", !on); host.classList.remove("op-znika"); b.setAttribute("aria-label", on ? "Zatrzymaj animację" : "Puść animację"); stoj?.(!on); if (on) { ost = ram = 0; raf = requestAnimationFrame(krok); } };
    klik = () => { clearTimeout(zegar); graj(!gra); window.Track?.("symulacja", { id: klucz }); }; const k = klik; b.addEventListener("click", k); b3?.addEventListener("click", k);
    b.idz = v => { clearTimeout(zegar); graj(false); t = v; pokaz(); }; // do podglądu wybranej chwili
    if (bezRuchu()) { t = 1; pokaz(); graj(false); } else { pokaz(); b.setAttribute("aria-label", "Zatrzymaj animację"); zegar = setTimeout(() => aktualny() && graj(true), s.zwloka ?? 1700); } // najpierw mapa dolatuje na miejsce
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
      t => { const r = T[0], g = gdzie(r, t), q = [...r.st].reverse().find(x => g >= x.i - .01) || r.st[0]; return `<span><b>${esc(q.p[2].trim())}</b>${q.p[3] ? ": " + esc(q.p[3]) : ""}</span>`; }, undefined,
      t => { const r = T[0], g = gdzie(r, t), i = r.st.findLastIndex(x => g >= x.i - .01), q = s.datyPrzystankow ? metaCzas(s.datyPrzystankow[Math.max(0, i)]) : etapCzas(s, t); if (!q) return; const a = Math.floor(g), b = r.w[Math.min(a + 1, r.w.length - 1)]; return { ...q, punkt: r.w[a].map((v, j) => v + (b[j] - v) * (g - a)) }; });
    },
    /* lata: [[rok, liczba domów, opis], …], pozary: [rok, …]; bryly: dzisiejsze domy [wysokość, x, y, x, y, …] w stutysięcznych stopnia od [19, 51], stawiane od rynku na zewnątrz */
    async miasto(host, s, klucz) {
      const my = nr, H = await json(s.bryly); if (my !== nr || !host.isConnected || !H) return;
      const [cx, cy] = s.srodek, los = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
      const D = H.map((h, i) => {
        const c = []; for (let k = 1; k < h.length; k += 2) c.push([19 + h[k] / 1e5, 51 + h[k + 1] / 1e5]);
        const p = c.reduce((a, v) => [a[0] + v[0] / c.length, a[1] + v[1] / c.length], [0, 0]); c.push(c[0]);
        return { c, p, h: h[0], d: Math.hypot((c[0][0] - cx) * 68, (c[0][1] - cy) * 111) * (.8 + los(i) * .4), u: los(i + 999), k: -1, f: -1 };
      }).sort((a, b) => a.d - b.d), Y = s.lata, skala = D.length / Y[Y.length - 1][1], ognie = new Set(s.pozary || []);
      if (!D.length || !Number.isFinite(skala)) return;
      dodaj("op-s-3", { type: "geojson", data: FC(D.map((d, i) => ({ type: "Feature", id: i, properties: { h: d.h * 1.5 }, geometry: { type: "Polygon", coordinates: [d.c] } }))) }, { type: "fill-extrusion", paint: {
        "fill-extrusion-color": ["match", ["number", ["feature-state", "f"], 0], 1, "#ffb52e", 2, "#f36a1d", 3, "#e33e16", 4, "#46372f", s.c],
        "fill-extrusion-height": ["*", ["get", "h"], ["coalesce", ["feature-state", "k"], 0]], "fill-extrusion-opacity": .94, "fill-extrusion-vertical-gradient": true
      } });
      warstwyOgnia();
      const rank = a => { const R = []; a.forEach((v, i) => { R[v] = i; }); return R; };
      // Wybieramy deterministycznie stojące modele. Po pożarze ocalone pozostają na swoich miejscach;
      // zniszczone mogą wracać w dalszych latach. Liczby są proporcją źródłowych etapów, a nie rekonstrukcją konkretnych działek.
      let kolejnosc = D.map((_, i) => i);
      const M = Y.map((q, i) => {
        const przed = q[1] * skala, po = Math.min(przed, (Y[i + 1]?.[1] ?? q[1]) * skala), R0 = rank(kolejnosc);
        if (!ognie.has(q[0])) return { przed, po: przed, R0, R1: R0, spalone: new Set(), punkty: [] };
        const wid = kolejnosc.slice(0, Math.ceil(przed)), zgon = Math.max(0, Math.ceil(przed) - Math.ceil(po));
        const ile = Math.min(wid.length, Math.max(1, zgon));
        const cele = wid.slice().sort((x, y) => (D[x].d * .32 + los(x + q[0])) - (D[y].d * .32 + los(y + q[0]))).slice(0, ile);
        const spalone = new Set(cele);
        if (zgon) kolejnosc = [...wid.filter(j => !spalone.has(j)), ...cele, ...kolejnosc.slice(wid.length)];
        const R1 = rank(kolejnosc);
        // Całe modele zmieniają kolor; dodatkowe duże, czytelne płomienie i dym na maks. 22 rzeczywiście dotkniętych bryłach.
        const cap = Math.min(22, cele.length), punkty = Array.from({ length: cap }, (_, j) => cele[Math.floor(j * cele.length / cap)]);
        return { przed, po, R0, R1, spalone, punkty };
      });
      const plan = planMiasta(Y, s), smooth = gladko;
      const obraz = t => {
        const e = plan.stan(t), q = Y[e.i], m = M[e.i], f = [], fire = e.tryb === "pozar", faza = e.q;
        const n = e.tryb === "przejscie" ? m.po + (Y[e.i+1][1] * skala - m.po) * faza : m.przed;
        const ranki = e.tryb === "przejscie" ? m.R1 : m.R0;
        const spadek = smooth((faza - .44) / .42);
        D.forEach((h, j) => {
          let k = ogranicz(n - ranki[j]), kolor = 0;
          if (fire && m.spalone.has(j)) {
            const po = m.po < m.przed ? ogranicz(m.po - m.R1[j]) : k * .92;
            k = k + (po - k) * spadek;
            kolor = faza < .14 ? 1 : faza < .68 ? 1 + (Math.floor(faza * 48 + h.u * 12) % 3) : 4;
          } else if (e.tryb === "przejscie" && m.spalone.has(j) && faza < .12 && k > .02) kolor = 4;
          k = Math.round(k * 50) / 50;
          if (k !== h.k || kolor !== h.f) { h.k = k; h.f = kolor; map.setFeatureState({ source: "op-s-3", id: j }, { k, f: kolor }); }
        });
        if (fire && m.punkty.length) {
          const szczyt = ogranicz(faza / .19) * (1 - smooth((faza - .62) / .3));
          if (faza < .20) f.push(P(D[m.punkty[0]].p, { blysk: "op-blysk", rozmiar: .9 + faza * 4.4, wid: 1 - smooth(faza / .20) }));
          m.punkty.forEach((j, i) => {
            const h = D[j], lag = (i % 7) * .017, w = ogranicz((faza - lag) / .17) * szczyt;
            if (w > .03) {
              f.push(P(h.p, { plomien: "op-ogien-" + ((Math.floor(faza * 32 + h.u * 10)) % 3), rozmiar: (.68 + h.u * .48) * (.65 + w * .65), wid: Math.min(1, .2 + w) }));
              f.push(P(h.p, { pl: w * .72 }));
            }
            const dym = smooth((faza - .11 - lag) / .26) * (1 - smooth((faza - .87) / .13));
            if (dym > .02) f.push(P([h.p[0] + faza * .00012, h.p[1] + faza * .000055], { dym: "op-dym", rozmiar: .65 + faza * .8, wid: dym * .86 }));
          });
        }
        rys(f);
      };
      const opis = t => { const e = plan.stan(t), q = Y[e.i], etap = e.tryb === "pozar" ? e.q < .20 ? "Rozbłysk" : e.q < .70 ? "Płomienie i dym" : "Zgliszcza" : "";
        return `<span><b>${e.rok}</b> ${q[2]}${etap ? '<br><span class="op-sy-ogien">' + etap + '</span>' : ""}</span>`; };
      odtwarzacz(host, s, klucz, plan.czas, obraz, opis, undefined, t => {
        const e = plan.stan(t), mina = e.tryb === "pozar" ? (e.q < .24 ? "fear" : "sad") : e.tryb === "postoj" ? (s.minY || {})[Y[e.i][0]] || "neutral" : (s.minY || {})[Y[e.i][0]] === "focus" ? "focus" : "neutral";
        return { rok: e.rok, mina };
      });
    },
    /* Dawne mapy tego samego miejsca: jedna przechodzi w drugą, na końcu zostaje dzisiejsze zdjęcie. mapy: [[plik, opis], …]; las: zarys lasu, domy: miejsca, które go zastąpiły */
    mapy(host, s, klucz) {
      const n = s.mapy.length, ids = s.mapy.map(([u], i) => { const id = "op-s-m" + i; dodaj(id, { type: "image", url: `img/brzeznica/${u}.webp`, coordinates: s.rogi }, { type: "raster", paint: { "raster-opacity": i ? 0 : 1, "raster-fade-duration": 0 } }); return id; });
      if (s.las) dodaj("op-s-las", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [s.las] } } }, { type: "fill", paint: { "fill-color": "#2f7d3a", "fill-opacity": 0 } });
      const gdzie = t => Math.min(n, t * (n + .55)), etap = t => Math.min(n, Math.floor(gdzie(t) + .14)); let pop = "";
      odtwarzacz(host, s, klucz, s.czas || (n + 1) * 4600, t => { const g = gdzie(t), i = Math.floor(g), q = Math.max(0, (g - i - .72) / .28), o = ids.map((_, k) => k === i ? (i === n - 1 ? 1 - q : 1) : k === i + 1 ? q : 0);
        o.forEach((v, k) => { if (map.getLayer(ids[k])) map.setPaintProperty(ids[k], "raster-opacity", v); });
        const l = s.las ? Math.max(0, 1 - Math.max(0, g - .55) / .5) : 0; if (s.las && map.getLayer("op-s-las")) map.setPaintProperty("op-s-las", "fill-opacity", l * .42);
        const d = s.domy && g >= .8 ? Math.min(s.domy.length, Math.ceil((g - .8) * 26)) : 0, kl = d + ""; if (kl !== pop) { pop = kl; rys((s.domy || []).slice(0, d).map(c => P(c, { c: s.c, r: 5, s: 1.6, o: 1 }))); }
      }, t => { const i = etap(t); return `<span>${i < n ? s.mapy[i][1] : s.dzis}</span>`; }, undefined, t => metaCzas(s.datyMap?.[etap(t)]));
    },
    /* Wiatraki w miejscach z mapy: rosną po kolei, potem kręcą się same. Bryły rysuje warstwa z opowiesci-bryly.js. */
    wiatraki(host, s, klucz) {
      const n = s.pkt.length, w = window.OPOWIESCI_BRYLY?.wiatraki("op-s-w", s.pkt, bezRuchu()); if (w && !map.getLayer("op-s-w")) { map.addLayer(w.warstwa); dod.push("op-s-w"); }
      odtwarzacz(host, s, klucz, s.czas || 11000, t => { w?.wzrost(s.pkt.map((_, i) => Math.max(0, Math.min(1, t * 1.25 * n - i)))); map.triggerRepaint?.(); }, t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`, on => w?.stoj(on));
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
    /* Dawny plan położony na dzisiejszym zdjęciu, pojawia się i znika. */
    plan(host, s, klucz) {
      const daj = () => { if (map.getSource("op-s-plan")) return; map.addSource("op-s-plan", { type: "image", url: s.url, coordinates: s.rogi }); map.addLayer({ id: "op-s-plan", type: "raster", source: "op-s-plan", paint: { "raster-opacity": 0, "raster-fade-duration": 0 } }, "op-s-f"); };
      daj(); odtwarzacz(host, s, klucz, s.czas || 9000, t => { if (map.getLayer("op-s-plan")) map.setPaintProperty("op-s-plan", "raster-opacity", t < .8 ? 1 - Math.abs(t - .4) / .4 * .999 : (t - .8) * 4.5); }, t => `<span>${t < .16 ? "<b>Dziś</b> z lotu ptaka" : t < .64 ? "<b>1805</b> plan pruskiego mierniczego" : t < .86 ? "<b>Dziś</b> z lotu ptaka" : "<b>1805 i dziś</b> jedno na drugim"}</span>`);
    },

    /* ---------- symulacje w karcie ---------- */
    /* makieta: obrazy tego samego miejsca przenikają się po kolei. kadry: [[plik w img/brzeznica, opis], …] */
    kadry(host, s, klucz) {
      const n = s.kadry.length; host.insertAdjacentHTML("beforeend", `<div class="op-b3" role="img" aria-label="${esc(s.alt)}">${s.kadry.map(([u]) => `<img src="img/brzeznica/${u}.webp?v=2" alt="" width="900" height="600" decoding="async">`).join("")}</div>`); const I = [...host.querySelectorAll(".op-b3 img")]; let b = -1;
      odtwarzacz(host, { zwloka: 900, postoj: 3200, ...s }, klucz, s.czas || (n - 1) * 3400, t => { const k = Math.min(n - 1, Math.floor(t * (n - 1) + .001)); if (k === b) return; b = k; I.forEach((x, i) => x.classList.toggle("op-kt", i <= k)); }, t => `<span>${s.kadry[Math.min(n - 1, Math.floor(t * (n - 1) + .001))][1]}</span>`, undefined, t => metaCzas(s.datyKadrow?.[Math.min(n - 1, Math.floor(t * (n - 1) + .001))]));
    },
    /* pytanie z odpowiedziami: odp [[przycisk, wynik], …] */
    quiz(host, s) { host.innerHTML = `<p class="op-so" aria-live="polite">${esc(s.py)}</p><div class="op-sb">${s.odp.map(([n], i) => `<button type="button" aria-pressed="false" data-o="${i}">${esc(n)}</button>`).join("")}</div>`;
      host.addEventListener("click", e => { const b = e.target.closest("[data-o]"); if (!b) return; host.querySelectorAll("[data-o]").forEach(x => x.setAttribute("aria-pressed", x === b)); host.querySelector(".op-so").innerHTML = s.odp[+b.dataset.o][1]; }); },
  };
  function stop() {
    nr++; straznik?.stop(); clearTimeout(zegar); cancelAnimationFrame(raf); raf = 0; klik = null; for (const id of [...WAR, "op-s-plan", ...dod]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-s", "op-s-plan", ...dod]) if (map.getSource(id)) map.removeSource(id); dod = [];
    if (sledzi) { sledzi = false; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); } // margines ze śledzenia popsułby następny kadr
  }
  function start(st, step, hosty) {
    stop(); const S = [].concat(step.k?.sym || []); if (!S.length) return; warstwy();
    const ma = new Set((step.k.x || []).map(p => p[2])), z = st.szczeg ? S.findIndex(maCzas) : -1;
    S.forEach((q, i) => { const h = hosty[i], s = { ...q, ma, straznik: i === z }; const p = h && SYM[s.typ](h, s, `${st.id}/${step.title}/${i}`), my = nr; p?.then?.(() => { if (my === nr) po?.(); }); }); // po wczytaniu danych karta rośnie, więc trzeba ją zmierzyć jeszcze raz
  }
  return { start, stop, klik: () => klik?.(), typy: Object.keys(SYM), nowa: () => pamiec.clear() };
};
