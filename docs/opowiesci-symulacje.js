/* Symulacje w opowieściach szczegółowych. Krok ma w opisie `sym`: jedną symulację albo listę.
   Na mapie: szlak (wędrówka z przystankami), miasto (bryły domów przybywają i płoną), rosnie (prawdziwe bloki wyrastają okres po okresie), osada (przenosiny), powodz, plan (dawny plan nałożony na teren), mapy (dawne mapy przenikają się w czasie), wiatraki (rosną i się kręcą), przesuw (budynek jedzie na nowe miejsce po dawnym zdjęciu lotniczym), dzieje (granice Polski i sąsiadów rok po roku, z flagami).
   bryla (makieta 3D rośnie na mapie w prawdziwej wysokości), kronika (wydarzenia godzina po godzinie, strzałki, linia frontu, śnieg), semafor (telegraf optyczny), przejazd (kamera jedzie drogą), profil (przekrój wysokości w karcie i ten sam punkt na mapie), miara (śnieg przy drzwiach domu albo termometr, miasto po mieście), skosy (przejazdy kolejowe i ich prawdziwe kąty na zdjęciu lotniczym), klatki (ta sama mapa gmin w kilku odsłonach, np. kolejne projekty województw).
   zalew (dawna mapa doliny, którą wypełnia woda).
   W karcie: kadry (makieta wykonana według zdjęć, etap po etapie), quiz. Obrazy mają grać same: klikania w części i układanek nie dodajemy. Rysuje własne warstwy op-s-*, sprząta je stop(). Wszystko gra w pętli, kliknięcie zatrzymuje. Bez animacji pokazuje od razu stan końcowy. */
window.OPOWIESCI_SYM = function (ctx) {
  "use strict"; const { map, ic, esc, json, bezRuchu, po, dawneKafle } = ctx, dolem = () => matchMedia("(max-width:767px) and (min-height:501px)").matches; // karta na dole ekranu tylko na telefonie trzymanym pionowo
  const WAR = ["op-s-w", "op-s-f", "op-s-l", "op-s-p", "op-s-t", "op-s-i", "op-s-fire", "op-s-smoke", "op-s-flash"], FC = f => ({ type: "FeatureCollection", features: f });
  const P = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: c } }), L = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "LineString", coordinates: c } });
  let raf = 0, zegar = 0, sledzi = false, nr = 0, klik = null, dod = [], znaczniki = []; const pamiec = new Map(), straznik = window.OPOWIESCI_CZAS?.(map);
  const css = `.op-sym,.op-lo{margin:4px 0 12px;user-select:none;-webkit-user-select:none}.op-sc.op-zf>:is(.op-sym,.op-lo){grid-column:1/-1}.op-sy{display:flex;align-items:flex-start;gap:8px;width:100%;margin:0;padding:2px 0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}.op-sy output{flex:1;font:600 15px/1.35 var(--ui,system-ui,sans-serif);color:#1c1c1e;min-height:2.7em;cursor:pointer;transition:opacity .3s}.op-sy output b{color:var(--op-c);font-weight:750}.op-sy:focus-visible{outline:2px solid var(--op-c);outline-offset:3px;border-radius:6px}
.op-sy-z{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--op-c);color:#fff;opacity:0;transform:scale(.7);transition:opacity .2s,transform .2s}.op-sy-z .ic{width:15px;height:15px}.op-stoi .op-sy-z{opacity:1;transform:none}.op-maB3{position:relative;display:flex;flex-direction:column}.op-maB3 .op-sy{order:-1;padding:0 0 6px}.op-maB3 .op-sy output{min-height:1.35em}.op-maB3 .op-b3{margin-bottom:4px}.op-maB3 .op-b3{cursor:pointer}.op-maB3 .op-sy-z{position:absolute;right:10px;top:38px;width:38px;height:38px;pointer-events:none}.op-maB3 .op-sy-z .ic{width:18px;height:18px}.op-znika output{opacity:0}
.op-fm{display:flex;flex-direction:column;align-items:center;gap:1px;pointer-events:none}.op-fl{display:block;height:24px;width:auto;max-width:44px;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.95),0 1px 5px rgba(0,0,0,.4)}.op-fm span{font:600 12.5px/1.15 "Barlow Semi Condensed",var(--ui,system-ui,sans-serif);color:#1c1c1e;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff,0 0 4px #fff;white-space:nowrap}.op-fm .op-got{font-family:"Grenze Gotisch","Barlow Semi Condensed",serif;font-size:1.16em;letter-spacing:.01em}.op-fm s{display:block;order:-1;font:600 12px/1.15 "Barlow Semi Condensed",var(--ui,system-ui,sans-serif);color:#48637a;position:relative;text-decoration:none;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff}.op-fm s::after{content:"";position:absolute;left:-2px;right:-2px;top:52%;height:1.5px;background:#c92a2a}.op-fm s.op-got{font-size:15px}.op-fm-n span{font-size:15px}.op-fm-n small{font-size:12.5px}.op-fm s+.op-got,.op-fm s+span{animation:op-nowa .5s ease-out}.op-fm small{font:500 11px/1.15 "Barlow Semi Condensed",var(--ui,system-ui,sans-serif);color:#5b6470;text-shadow:0 0 3px #fff,0 0 3px #fff}@keyframes op-nowa{from{opacity:0;transform:translateY(7px)}}@media(max-width:760px){.op-fl{height:19px}.op-fm span{font-size:11.5px}}
.op-kro{font-variant-numeric:tabular-nums}.op-kro b{font-size:1.45em;line-height:1.1}.op-kro i{font-style:normal;font-weight:700}.op-snieg{position:absolute;inset:0;pointer-events:none;z-index:2;background:rgba(236,243,250,.3)}.op-smf{display:grid;justify-items:center;width:64px;pointer-events:none}.op-smf svg{width:46px;height:auto;display:block;filter:drop-shadow(0 1px 2px rgba(30,40,50,.35))}.op-smf span{font:600 14px/1.1 'Barlow Semi Condensed',system-ui,sans-serif;color:#33281c;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff;white-space:nowrap}
.op-sym-spokojna .op-sy-z{opacity:1;transform:none;width:34px;height:34px}
.op-sym-spokojna .op-sy{align-items:center;margin-top:5px}
.op-sym-spokojna .op-sg{background:#f4f6f5;border:1px solid #dfe5e2}
.op-sym-spokojna .op-sg svg{max-height:200px}
.op-sg .op-scena-grupa:not(.aktywna)>:not(text){opacity:.42}
.op-sg .op-scena-ukryta{opacity:0;transition:opacity .9s}.op-sg .op-scena-ukryta.aktywna{opacity:1}
.op-sg text{font-family:"Barlow Semi Condensed",var(--ui,system-ui,sans-serif);fill:#223c40}
.op-sy-ogien{display:inline-block;margin-top:3px;padding:2px 8px;border-radius:7px;background:#ffe4ce;color:#8f2f17;font:750 12px/1.35 var(--ui,system-ui,sans-serif)}.op-sy-u{margin:5px 2px 0;font-size:11.5px;line-height:1.35;color:#6b7280}.op-sg{border-radius:14px;overflow:hidden;background:#eef3f0}.op-sg svg{display:block;width:100%;height:auto}
.op-so{margin:8px 0 0;padding:9px 12px;border-radius:12px;background:color-mix(in srgb,var(--op-c) 8%,#fff);font-size:14px;line-height:1.4;min-height:38px}.op-so b{color:var(--op-c)}.op-sb{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.op-sb button{border:1.5px solid color-mix(in srgb,var(--op-c) 35%,#fff);background:#fff;border-radius:999px;padding:7px 13px;min-height:40px;font:600 13.5px/1.1 var(--ui,system-ui,sans-serif);color:#1c1c1e;cursor:pointer;transition:background .18s,color .18s,transform .18s}.op-sb button:active{transform:scale(.95)}.op-sb button[aria-pressed=true]{background:var(--op-c);border-color:var(--op-c);color:#fff}
.op-b3{position:relative;width:100%;aspect-ratio:3/2;border-radius:14px;overflow:hidden;background:#cbe1f9;margin-bottom:8px}.op-b3 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s}.op-b3 img.op-kt{opacity:1}
.op-szcz{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:#e8a33d;color:#2b1a00;font:700 11px/1.5 var(--ui,system-ui,sans-serif);letter-spacing:.01em;text-transform:none;white-space:nowrap}.op-k2>span>.op-szcz{align-self:flex-start}`;
  { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }

  /* ---------- warstwy ---------- */
  function warstwy() {
    if (map.getSource("op-s")) return; map.addSource("op-s", { type: "geojson", data: FC([]), tolerance: .1 });
    const g = (t, ...f) => ["all", ["==", ["geometry-type"], t], ...f];
    map.addLayer({ id: "op-s-w", type: "fill", source: "op-s", filter: g("Polygon"), paint: { "fill-color": ["get", "c"], "fill-opacity": ["coalesce", ["get", "o"], .5] } }); // woda i inne plamy w klatkach
    map.addLayer({ id: "op-s-f", type: "circle", source: "op-s", filter: g("Point", ["has", "pl"]), paint: { "circle-color": "#ff922b", "circle-opacity": ["get", "pl"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 5, 16, 20], "circle-blur": 1 } });
    map.addLayer({ id: "op-s-l", type: "line", source: "op-s", filter: g("LineString"), layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "c"], "line-width": ["get", "w"], "line-opacity": ["get", "o"], "line-blur": ["coalesce", ["get", "b"], 0] } });
    map.addLayer({ id: "op-s-p", type: "circle", source: "op-s", filter: g("Point", ["has", "r"]), paint: { "circle-color": ["get", "c"], "circle-opacity": ["get", "o"], "circle-stroke-opacity": ["get", "o"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["*", .8, ["get", "r"]], 13, ["get", "r"], 16, ["*", 2, ["get", "r"]]], "circle-stroke-color": "#fff", "circle-stroke-width": ["get", "s"] } });
    map.addLayer({ id: "op-s-t", type: "symbol", source: "op-s", filter: g("Point", ["has", "l"]), layout: { "text-field": ["case", ["has", "g"], ["format", ["get", "g"], { "text-font": ["literal", ["Grenze Gotisch Medium"]], "font-scale": 1.12 }, ["case", ["==", ["get", "l"], ""], "", ["concat", "\n", ["get", "l"]]], { "font-scale": .86 }], ["format", ["get", "l"], {}]], "text-font": ["Barlow Semi Condensed Medium"], "text-size": 14, "text-line-height": 1.15, "text-letter-spacing": .012, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .9, "text-padding": 2 }, paint: { "text-color": ["get", "c"], "text-opacity": ["get", "lo"], "text-halo-color": "#fffdf7", "text-halo-width": 2, "text-halo-blur": .22 } });
    map.addLayer({ id: "op-s-i", type: "symbol", source: "op-s", filter: g("Point", ["has", "ik"]), layout: { "icon-image": ["get", "ik"], "icon-size": ["coalesce", ["get", "is"], 1], "icon-allow-overlap": true, "icon-ignore-placement": true }, paint: { "icon-opacity": ["coalesce", ["get", "io"], 1] } });
  }
  const plik = u => (u.includes("/") ? u : "img/brzeznica/" + u) + ".webp"; // nazwa z ukośnikiem to cała ścieżka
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
    trolejbus: '<path d="M14 20h36a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4zM15 25v9h9v-9zM28 25v9h9v-9zM41 25v9h8v-9z" fill-rule="evenodd"/><circle cx="20" cy="50" r="5"/><circle cx="44" cy="50" r="5"/><path d="M30 20L14 7M36 20L20 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    kropla: '<path d="M32 6c8 12 17 21 17 32a17 17 0 0 1-34 0c0-11 9-20 17-32z"/><path d="M24 40a8 8 0 0 0 8 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    auto: '<path d="M8 36l5-3 7-12h20l9 12 7 3v10H8zM23 24l-5 9h12v-9zM34 24v9h11l-6-9z" fill-rule="evenodd"/><circle cx="19" cy="46" r="6"/><circle cx="45" cy="46" r="6"/>',
    samolot: '<path d="M32 6c3 0 5 4 5 9v9l19 11v6l-19-6v11l6 5v4l-11-3-11 3v-4l6-5V35L8 41v-6l19-11v-9c0-5 2-9 5-9z"/>',
    rower: '<path d="M17 34a11 11 0 1 0 .01 0zm0 5a6 6 0 1 1-.01 0zM47 34a11 11 0 1 0 .01 0zm0 5a6 6 0 1 1-.01 0z" fill-rule="evenodd"/><path d="M17 45l9-18h15l6 18M26 27l8 18 7-18M22 22h8M39 20h6" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
    wir: '<path d="M11 14h42M15 24h34M21 34h24M24 44h13M29 53h5" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round"/>',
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
  const metaCzas = (q) => q && (Array.isArray(q) ? { rok: q[0], mina: q[1], konflikt: q[2] === true } : { rok: q });
  const etapCzas = (s, t) => { const q = [...(s.datyEtapow || [])].reverse().find(x => t >= x[0]); return q && { rok: q[1], mina: q[2], konflikt: q[3] === true }; };
  const maCzas = q => !(window.PLOTS_PODKLAD_ZNAK && ["mapy","plan"].includes(q.typ)) && (q.typ === "miasto" || (q.typ === "klatki" && q.lata) || q.typ === "zalew" || q.typ === "dzieje" || q.typ === "rosnie" || q.typ === "przeplyw" || q.typ === "schemat" || [q.datyEtapow, q.datyMap, q.datyKadrow, q.datyPrzystankow].some(Array.isArray));
  function odtwarzacz(host, s, klucz, czas, rysuj, opis, stoj, daneCzasu) {
    const myNr = nr, czasTu = s.straznik ? straznik : null;
    const aktualny = () => myNr === nr && host.isConnected;
    const pokazCzas = t => { if (czasTu) {
      const dane = daneCzasu ? daneCzasu(t) : etapCzas(s,t);
      const poprawne = dane?.rok != null && dane.rok !== "Schemat" && (!window.OPOWIESCI_CZAS_ROK || window.OPOWIESCI_CZAS_ROK(dane.rok));
      const d = poprawne ? dane : s.czasBazowy || {bezDaty:true,mina:"curious"};
      czasTu.pokaz({...d,akcesorium:d.akcesorium || s.akcesorium});
    } };
    host.insertAdjacentHTML("beforeend", `<button type="button" class="op-sy"><output aria-live="off"></output><i class="op-sy-z" aria-hidden="true">${ic("play")}</i></button>${s.u ? `<p class="op-sy-u">${esc(s.u)}</p>` : ""}`);
    if (s.spokojna) host.classList.add("op-sym-spokojna");
    const b = host.querySelector(".op-sy"), o = b.querySelector("output"), b3 = host.querySelector(".op-b3"), POSTOJ = s.postoj ?? 2600; if (b3) host.classList.add("op-maB3");
    let t = pamiec.get(klucz) ?? 0, gra = false, ost = 0, tekst = "", ram = 0, koniec = 0; if (t >= 1) t = 0; host.setAttribute?.("data-op-cycle",bezRuchu() ? "done" : "pending");
    const pokaz = () => { if (!aktualny()) return; const x = opis(t); if (x !== tekst) o.innerHTML = tekst = x; rysuj(t); pokazCzas(t); pamiec.set(klucz, t); };
    const krok = n => { if (!gra || !aktualny()) return; if (bezRuchu()) { graj(false); t = 1; pokaz(); return; } if (n - ram > 30) { const d = ost ? Math.min(120, n - ost) : 0; ost = ram = n;
        if (t < 1) { t = Math.min(1, t + d / czas); pokaz(); if (t >= 1) host.setAttribute?.("data-op-cycle","done"); } else { koniec += d; host.classList.toggle("op-znika", koniec > POSTOJ - 320); if (koniec > POSTOJ) { koniec = t = 0; pokaz(); host.classList.remove("op-znika"); } } } // na końcu chwila na obejrzenie, potem od nowa
      raf = requestAnimationFrame(krok); };
    const graj = on => { if (!aktualny()) return; if (on && bezRuchu()) { t = 1; pokaz(); on = false; } gra = on; if(!on) host.setAttribute?.("data-op-cycle","done"); czasTu?.ruch(on); cancelAnimationFrame(raf); host.classList.toggle("op-stoi", !on); host.classList.remove("op-znika"); b.setAttribute("aria-label", on ? "Zatrzymaj animację" : "Puść animację"); if (s.spokojna) { const i = b.querySelector(".op-sy-z"); if (i) i.innerHTML = on ? '<span aria-hidden="true">Ⅱ</span>' : ic("play"); } stoj?.(!on); if (on) { ost = ram = 0; raf = requestAnimationFrame(krok); } };
    klik = () => { clearTimeout(zegar); graj(!gra); window.Track?.("symulacja", { id: klucz }); }; const k = klik; b.addEventListener("click", k); b3?.addEventListener("click", k);
    b.idz = v => { clearTimeout(zegar); graj(false); t = v; pokaz(); }; // do podglądu wybranej chwili
    if (bezRuchu()) { t = 1; pokaz(); graj(false); } else { pokaz(); b.setAttribute("aria-label", "Zatrzymaj animację"); if (s.spokojna) { const i = b.querySelector(".op-sy-z"); if (i) i.innerHTML = '<span aria-hidden="true">Ⅱ</span>'; } zegar = setTimeout(() => aktualny() && graj(true), s.zwloka ?? 1700); } // najpierw mapa dolatuje na miejsce
  }

  // Sceny rozdzielone w czasie: do przestojów nie dopisujemy nieznanych lat ani pomiarów.
  function planScen(czasy) {
    const czas = czasy.reduce((a, b) => a + b, 0);
    const stan = t => { let m = ogranicz(t) * czas; for (let i = 0; i < czasy.length; i++) {
      if (m < czasy[i] || i === czasy.length - 1) return { i, q: ogranicz(m / czasy[i]) };
      m -= czasy[i];
    } };
    return { czas, stan };
  }
  /* ------ małe schematy w karcie, nigdy dane pośrednie udające pomiar ------ */
  const ramka = (html, alt) => `<div class="op-sg" role="img" aria-label="${esc(alt)}"><svg viewBox="0 0 360 148" aria-hidden="true">${html}</svg></div>`;
  const grupa = (i, html) => `<g class="op-scena-grupa" data-etap="${i}">${html}</g>`;
  const napis = (x, y, t, size = 12, extra = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" ${extra}>${esc(t)}</text>`;
  function schemat(s) {
    if (s.rodzaj === "liczebnosc") {
      const max = Math.max(...s.wartosci.map(q => q[1]), 1);
      return ramka(s.wartosci.map(([rok, n], i) => {
        const y = 25 + i * 58;
        return grupa(i, `${napis(38, y + 22, rok, 14, 'font-weight="700"')}
          <rect x="76" y="${y}" width="226" height="32" fill="#e1e8e3" rx="8"/>
          <rect x="76" y="${y}" width="${226 * n / max}" height="32" rx="${Math.min(8, 113 * n / max)}" fill="${i ? "#a9754c" : "#547d68"}"/>
          ${napis(328, y + 22, n, 19, 'font-weight="750"')}`);
      }).join("") + napis(180, 138, "Liczba żubrów (osobniki)", 11), s.alt);
    }
    if (s.rodzaj === "cisnienie") return ramka(`
      <path d="M12 128H348" stroke="#a9b5b0" stroke-width="2"/>
      <path d="M82 49v79m42-79v79" stroke="#8c9b95" stroke-width="8"/>
      <rect x="210" y="52" width="116" height="76" fill="#fff" stroke="#9eaaa5" stroke-width="2" rx="4"/>
      <path d="M211 91H325" stroke="#9eaaa5" stroke-width="1.5"/>
      ${napis(268, 68, "piętro", 10)}
      <path d="M103 46V111H242V79H265" fill="none" stroke="#bccbc9" stroke-width="10" stroke-linejoin="round"/>
      ${grupa(0, '<rect x="56" y="12" width="94" height="43" rx="9" fill="#daeef5" stroke="#467385" stroke-width="2"/><path d="M60 33Q82 29 104 33T146 33V46Q146 51 142 51H65Q60 51 60 46Z" fill="#469cc4"/>' + napis(103, 27, "zbiornik", 11))}
      ${grupa(1, '<path data-prad="1" d="M103 55V111H242V78H254" fill="none" stroke="#237da5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path d="M96 76l7 8 7-8M165 104l8 7-8 7" fill="none" stroke="#237da5" stroke-width="2.5"/>' + napis(169, 102, "rura", 11))}
      ${grupa(2, '<path d="M254 78h17q5 0 5 5v4" fill="none" stroke="#40585d" stroke-width="5" stroke-linecap="round"/><path d="M276 91q-9 12 0 13 9-1 0-13" fill="#237da5"/>' + napis(300, 112, "kran", 11))}
      ${napis(180, 142, "Schemat zasady działania, nie przekrój rzeczywistej wieży", 10.5)}`, s.alt);
    // Pole z rurami pod ziemią i rów z zastawką. Grupy „ukryte” pojawiają się dopiero w swojej scenie.
    const potem = (i, html) => `<g class="op-scena-grupa op-scena-ukryta" data-etap="${i}">${html}</g>`;
    const zboze = (y, h, kol, x0 = 14, x1 = 262) => Array.from({ length: Math.floor((x1 - x0) / 11) }, (_, i) => `<path d="M${x0 + i * 11} ${y}q${i % 2 ? 1.6 : -1.6} ${-h / 2} 0 ${-h}" stroke="${kol}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join("");
    if (s.rodzaj === "dren") return ramka(`
      <rect width="360" height="148" fill="#e6f1f6"/><path d="M0 56H276L300 118H330L352 56H360V148H0Z" fill="#b98f63"/>
      <path d="M0 62H278L300 118H0Z" fill="#7d6a55"/>${zboze(57, 9, "#a8a35a")}
      ${grupa(0, '<path d="M20 56q22-7 46 0ZM112 56q26-8 54 0ZM206 56q20-6 40 0Z" fill="#4b9cc4"/>' + napis(140, 82, "woda stoi pod samą trawą", 12, 'style="fill:#fff"'))}
      ${potem(1, '<path d="M14 104H294" stroke="#d98a5b" stroke-width="13" stroke-linecap="butt"/><path d="M38 97v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14m24-14v14" stroke="#a65f35" stroke-width="1.6"/><path data-prad="1" d="M16 104H296Q306 105 308 114" fill="none" stroke="#2f8fc0" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path d="M301 114H329L330 118H300Z" fill="#4b9cc4"/>' + napis(326, 50, "rów", 12, 'font-weight="700"'))}
      ${potem(2, '<path d="M0 56H276L291 95H0Z" fill="#b98f63"/>' + zboze(57, 30, "#5f9440") + napis(140, 82, "korzenie mają powietrze", 12))}
      ${napis(180, 141, "Schemat, bez skali", 10.5, 'style="fill:#fff"')}`, s.alt);
    if (s.rodzaj === "zastawka") return ramka(`
      <rect width="360" height="148" fill="#e6f1f6"/><path d="M0 60H360V148H0Z" fill="#a9825a"/><path d="M0 66H360V118H0Z" fill="#d9e8ec"/>
      <path d="M0 106H360V118H0Z" fill="#4b9cc4"/>${zboze(61, 9, "#a8a35a", 12, 170)}${zboze(61, 9, "#a8a35a", 196, 352)}
      ${grupa(0, '<path d="M214 98h40m-8-6 8 6-8 6" fill="none" stroke="#237da5" stroke-width="2.5"/>' + napis(272, 88, "woda ucieka do rzeki", 12))}
      ${potem(1, '<path d="M0 74H178V118H0Z" fill="#4b9cc4"/><path d="M176 50h12v70h-12Z" fill="#7a4a24"/><path d="M176 64h12m-12 14h12m-12 14h12m-12 14h12" stroke="#5c3518" stroke-width="1.5"/><path d="M170 46h24" stroke="#5c3518" stroke-width="4" stroke-linecap="round"/>' + napis(182, 36, "zastawka", 12, 'font-weight="700"') + napis(88, 98, "woda stoi wyżej", 12, 'style="fill:#fff"'))}
      ${potem(2, zboze(61, 26, "#5f9440", 12, 170) + '<path d="M0 60H176V66H0Z" fill="#6d8a6a"/>')}
      ${napis(180, 138, "Schemat, bez skali", 10.5, 'style="fill:#fff"')}`, s.alt);
    // Ryby: łuska, płetwy i wąsik rysowane jednym kształtem w dowolnej wielkości.
    const karp = (x, y, k, kol = "#8a6a2f") => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-24 0C-14-13 8-14 20-3Q24 0 20 3C8 13-14 10-24 0Z" fill="${kol}"/><path d="M-22 0L-36-9Q-31 0-36 9Z" fill="#6e5223"/><path d="M-8-9Q0-18 10-10Z" fill="#6e5223"/><path d="M-12 1Q0 5 12 2" stroke="#d9bd7a" stroke-width="2" fill="none" stroke-dasharray="3 2"/><circle cx="14" cy="-2" r="1.9" fill="#1d1d1d"/></g>`;
    const staw = (woda, dno = 118) => `<rect width="360" height="148" fill="#e6f1f6"/><path d="M0 ${woda}H360V${dno}H0Z" fill="#6fb3d3"/><path d="M0 ${dno - 8}Q90 ${dno + 5} 180 ${dno}T360 ${dno - 6}V148H0Z" fill="#a9825a"/><path d="M0 48L34 48L62 ${dno - 2}L0 ${dno}Z" fill="#8d9a55"/><path d="M360 48L326 48L298 ${dno - 2}L360 ${dno}Z" fill="#8d9a55"/>`;
    if (s.rodzaj === "rokikarpia") return ramka(staw(62) + `
      ${grupa(0, [[118, 84], [146, 98], [172, 80], [200, 96], [230, 86]].map(([x, y]) => karp(x, y, .3)).join("") + napis(180, 32, "pierwszy rok: narybek", 14, 'font-weight="700"'))}
      ${potem(1, '<path d="M66 66H294V108H66Z" fill="#6fb3d3"/>' + [[112, 88], [180, 82], [246, 92]].map(([x, y]) => karp(x, y, .6)).join("") + '<path d="M60 16H300V40H60Z" fill="#e6f1f6"/>' + napis(180, 32, "drugi rok: kroczek", 14, 'font-weight="700"'))}
      ${potem(2, '<path d="M66 66H294V108H66Z" fill="#6fb3d3"/>' + karp(130, 88, 1.15) + karp(236, 86, 1.1, "#9a7434") + '<path d="M60 16H300V40H60Z" fill="#e6f1f6"/>' + napis(180, 32, "trzeci rok: karp na stół", 14, 'font-weight="700"'))}
      ${napis(180, 141, "Schemat, bez skali", 10.5, 'style="fill:#fff"')}`, s.alt);
    if (s.rodzaj === "mnich") { const skrz = '<path d="M250 44h20v74h-20Z" fill="#7a4a24"/><path d="M262 108H360V118H262Z" fill="#5f6b70"/>'; return ramka(staw(62) + skrz + `
      ${grupa(0, '<path d="M253 60h14v50h-14Z" fill="#c89b62"/><path d="M253 72h14m-14 12h14m-14 12h14" stroke="#7a4a24" stroke-width="1.5"/>' + karp(110, 86, .7) + karp(176, 94, .7) + karp(140, 74, .6) + karp(216, 84, .6) + napis(260, 36, "mnich", 13, 'font-weight="700"'))}
      ${potem(1, '<path d="M0 60H249V104H56L34 60Z" fill="#e6f1f6"/><path d="M0 48L34 48L62 116L0 118Z" fill="#8d9a55"/><path d="M250 44h20v62h-20Z" fill="#7a4a24"/><path d="M272 113H352m-9-5 9 5-9 5" stroke="#bfe3f5" stroke-width="3" fill="none"/>' + karp(196, 108, .62) + karp(222, 110, .62) + karp(164, 109, .62) + napis(150, 86, "woda odpływa rurą", 13))}
      ${potem(2, '<path d="M64 70H248V98H64Z" fill="#e6f1f6"/><path d="M150 72Q190 128 244 72" fill="none" stroke="#33474f" stroke-width="2.4"/><path d="M158 82L236 82M166 92H228M176 101H218M170 78L206 112M190 76L222 104M224 78L188 112M204 76L172 102" stroke="#33474f" stroke-width="1"/>' + napis(104, 90, "teraz sieć", 13, 'font-weight="700"'))}
      ${napis(180, 141, "Schemat, bez skali", 10.5, 'style="fill:#fff"')}`, s.alt); }
    if (s.rodzaj === "oscypek") { const ser = (x, y, k = 1, f = "#e3a94c") => `<path transform="translate(${x} ${y}) scale(${k})" d="M-26 0Q-17 -10 -9 -10H9Q17 -10 26 0Q17 10 9 10H-9Q-17 10 -26 0Z" fill="${f}" stroke="#8a5a2b" stroke-width="1.4"/><path transform="translate(${x} ${y}) scale(${k})" d="M-7 -9V9M0 -10V10M7 -9V9M-7 -4L0 4L7 -4" fill="none" stroke="#8a5a2b" stroke-width="1"/>`; return ramka(`
      <rect width="360" height="148" fill="#f6efe2"/><path d="M0 122H360V148H0Z" fill="#9db58a"/>
      ${grupa(0, '<path d="M28 62H98L90 104Q63 116 36 104Z" fill="#8d9aa0" stroke="#5f6b70"/><path d="M28 62Q63 76 98 62Q63 50 28 62Z" fill="#fffdf4" stroke="#5f6b70"/><path d="M28 62Q63 20 98 62" fill="none" stroke="#5f6b70" stroke-width="2"/><path d="M46 122l8-12 6 12 6-14 8 14Z" fill="#e8590c"/>' + napis(63, 22, "mleko i klag", 13, 'font-weight="700"'))}
      ${potem(1, '<path d="M134 50H226V74H134Z" fill="#c89b62" stroke="#7a4a24"/><path d="M134 92H226V116H134Z" fill="#c89b62" stroke="#7a4a24"/><path d="M152 74Q180 60 208 74Z M152 92Q180 106 208 92Z" fill="#a87843"/>' + ser(180, 83, .95, "#fbeec9") + napis(180, 34, "forma z dwóch części", 13, 'font-weight="700"'))}
      ${potem(2, '<path d="M250 56L300 26L350 56" fill="none" stroke="#7a4a24" stroke-width="5"/><path d="M258 70H342" stroke="#7a4a24" stroke-width="3"/>' + ser(279, 60, .7) + ser(320, 60, .7) + '<path d="M284 104Q276 94 284 86M300 102Q292 90 300 80M316 104Q308 94 316 86" fill="none" stroke="#8f9aa0" stroke-width="2.4" stroke-linecap="round"/><path d="M284 122l8-13 7 13 7-15 9 15Z" fill="#e8590c"/>' + napis(300, 18, "dym", 13, 'font-weight="700"'))}
      ${napis(180, 141, "Rysunek poglądowy", 10.5, 'style="fill:#fff"')}`, s.alt); }
    if (s.rodzaj === "tysiaclatka") { const okna = (x, y, n, w = 16) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * (w + 4)}" y="${y}" width="${w}" height="15" rx="1" fill="#bfe0ef" stroke="#7d99a8"/>`).join(""); return ramka(`
      <rect width="360" height="148" fill="#e6f1f6"/><path d="M0 122H360V148H0Z" fill="#9db58a"/>
      ${grupa(0, '<path d="M18 40H200V122H18Z" fill="#f2ead8" stroke="#b9aa88"/><path d="M14 36H204V42H14Z" fill="#8f9aa0"/>' + okna(26, 50, 8) + okna(26, 74, 8) + okna(26, 98, 8) + napis(109, 27, "klasy", 13, 'font-weight="700"'))}
      ${potem(1, '<path d="M200 92H256V122H200Z" fill="#e4d6b8" stroke="#b9aa88"/><path d="M198 88H258V93H198Z" fill="#8f9aa0"/><path d="M220 102h16v20h-16Z" fill="#2f6690"/>' + napis(228, 80, "łącznik", 12))}
      ${potem(2, '<path d="M256 58H342V122H256Z" fill="#f2ead8" stroke="#b9aa88"/><path d="M252 54H346V60H252Z" fill="#8f9aa0"/>' + okna(264, 68, 4, 14) + '<path d="M264 92h70v3h-70Z" fill="#d6c8a6"/>' + napis(299, 44, "sala gimnastyczna", 12, 'font-weight="700"'))}
      ${napis(180, 141, "Rysunek poglądowy", 10.5, 'style="fill:#fff"')}`, s.alt); }
    if (s.rodzaj === "delta") return ramka(`
      <rect width="360" height="148" fill="#e1eadc"/><path d="M0 0H360V33Q270 27 180 33T0 33Z" fill="#c5e1ee"/>
      ${napis(180, 19, "Zatoka Gdańska", 12, 'font-weight="700"')}
      <path d="M0 102Q50 95 92 100T174 99T247 103L291 108V148" stroke="#81bbd3" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path data-odnoga="0" d="M90 100Q85 81 91 62T90 27" stroke="#2981ab" stroke-width="10" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" fill="none" stroke-linecap="round"/>
      <path data-odnoga="1" d="M291 148V27" stroke="#2981ab" stroke-width="10" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" fill="none" stroke-linecap="round"/>
      ${napis(45, 59, "Wisła", 11)}${napis(45, 72, "Śmiała", 11)}
      <g data-przyszla>${napis(326, 59, "Przekop", 10.5)}${napis(326, 72, "Wisły", 10.5)}</g>
      <text data-wyspa="1" x="188" y="71" font-size="15" font-weight="750" text-anchor="middle" fill="#223c40">Półwysep</text>
      ${napis(181, 120, "dawne koryto Wisły", 10.5)}
      ${napis(180, 142, "Schemat połączeń wodnych, bez skali", 10.5)}`, s.alt);
    // Dwa przykładowe zegary pokazują to samo zjawisko w tym samym momencie.
    const tarcza = (x, min, label, i) => grupa(i, `<circle cx="${x}" cy="56" r="37" fill="#fff" stroke="#617c80" stroke-width="2"/>
      ${Array.from({ length: 12 }, (_, j) => { const a = j * Math.PI / 6; return `<path d="M${x + 29*Math.sin(a)} ${56-29*Math.cos(a)}L${x+33*Math.sin(a)} ${56-33*Math.cos(a)}" stroke="#617c80" stroke-width="1.6"/>`; }).join("")}
      <path d="M${x} 56v-19" stroke="#223c40" stroke-width="4" stroke-linecap="round" transform="rotate(${min/2} ${x} 56)"/>
      <path d="M${x} 56v-27" stroke="#17769a" stroke-width="3" stroke-linecap="round" transform="rotate(${min*6} ${x} 56)"/>
      <circle cx="${x}" cy="56" r="3" fill="#223c40"/>${napis(x, 109, label, 11)}${napis(x, 128, "12:" + String(min).padStart(2, "0"), 18, 'font-weight="750"')}`);
    return ramka(tarcza(87, 0, "Czas środkowoeuropejski", 0) + tarcza(273, 24, "Warszawa, czas miejscowy", 1) +
      grupa(2, '<path d="M137 56H223m-7-6 7 6-7 6" fill="none" stroke="#17769a" stroke-width="2"/>' + napis(180, 45, "+24 min", 13, 'font-weight="750"')), s.alt);
  }
  function spokojnySchemat(host, s, klucz) {
    const plan = planScen(s.sceny.map(q => q[0]));
    host.insertAdjacentHTML("beforeend", schemat(s));
    const groups = [...host.querySelectorAll(".op-scena-grupa")], prad = host.querySelector("[data-prad]");
    const odnogi = [...host.querySelectorAll("[data-odnoga]")], wyspa = host.querySelector("[data-wyspa]"), przyszla = host.querySelector("[data-przyszla]");
    let ostatni = -1;
    const obraz = t => { const e = plan.stan(t);
      if (e.i !== ostatni) { ostatni = e.i; groups.forEach(g => g.classList.toggle("aktywna", Number(g.dataset.etap) <= e.i)); }
      if (prad) prad.setAttribute("stroke-dashoffset", String(e.i < 1 ? 1 : e.i > 1 ? 0 : 1 - gladko(e.q / .6)));
      odnogi.forEach((g, i) => g.setAttribute("stroke-dashoffset", String(e.i < i ? 1 : e.i > i ? 0 : 1 - gladko(e.q / .52))));
      if (przyszla) przyszla.setAttribute("visibility", e.i === 0 ? "hidden" : "visible");
      if (wyspa) { const tekst = e.i === 1 && e.q >= .52 ? "Wyspa Sobieszewska" : "Półwysep"; if (wyspa.textContent !== tekst) wyspa.textContent = tekst; }
    };
    odtwarzacz(host, { spokojna: true, postoj: 3800, ...s }, klucz, plan.czas, obraz,
      t => `<span>${esc(s.sceny[plan.stan(t).i][3])}</span>`, undefined,
      t => { const q = s.sceny[plan.stan(t).i]; return { rok: q[1] || "Schemat", mina: q[2], konflikt: q[4] === true }; });
  }
  /* ---------- symulacje na mapie ---------- */
  /* Gładka droga przez punkty (Catmull-Rom). Punkt bez nazwy tylko wygina trasę. */
  function gladka(p) { const w = [], ost = p.length - 1; for (let i = 0; i < ost; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(ost, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); w.push([f(0), f(1)]); } } w.push(p[ost].slice(0, 2)); return w; }
  /* Podpis „@Nazwa” albo „@~Nazwa”: tylda oznacza nazwę niemiecką, pisaną krojem gotyckim. */
  const gotNazwa = q => q.startsWith("@~"), sama = q => q.replace(/^@~?/, "");
  /* Nazwy miejscowości na mapie: stara zostaje wyżej, przekreślona i w swoim kolorze, nowa stoi pod nią. Na początku pod starą widać już dzisiejszą. */
  const NK = { d: "#3d5a73", w: "#9a5b13", n: "#8f1226" };
  function dwieNazwy(p, niem = true) {
    const kroj = (k, x) => ["literal", [k === "d" && niem ? `Grenze Gotisch ${x ? "Skreslony" : "Medium"}` : `Barlow Semi Condensed ${x ? "Skreslony" : "Medium"}`]], g = k => ["get", k];
    const teraz = k => [g(k), { "text-font": kroj(k), "text-color": NK[k], ...(k === "d" && niem ? { "font-scale": 1.1 } : {}) }], stara = k => [g(k), { "text-font": kroj(k, 1), "text-color": NK[k], "font-scale": k === "d" && niem ? .92 : .82 }, "\n", {}];
    const sama = k => ["format", ...teraz(k)], inne = (a, b) => ["!=", g(a), g(b)];
    if (p === "d") return ["case", inne("d", "n"), ["format", ...teraz("d"), "\n", {}, g("n"), { "font-scale": .74, "text-color": "#6b727c", "text-font": kroj("n") }], sama("d")];
    if (p === "w") return ["case", ["!", ["has", "w"]], sama("d"), inne("d", "w"), ["format", ...stara("d"), ...teraz("w")], sama("w")];
    return ["case", ["all", ["has", "w"], ["!=", ["coalesce", g("w"), ""], g("n")], ["!=", ["coalesce", g("w"), ""], g("d")]], ["format", ...stara("d"), ...stara("w"), ...teraz("n")], inne("d", "n"), ["format", ...stara("d"), ...teraz("n")], sama("n")];
  }
  /* Kamera powoli obchodzi punkt i wraca; ruch palcem albo myszą ją zwalnia. */
  function obiegnij(os, ile) {
    let b0 = null, wolno = !!ile; const pusc = e => { if (e.originalEvent) wolno = false; }, Z = ["dragstart", "rotatestart", "zoomstart", "pitchstart"];
    for (const z of Z) map.on(z, pusc); znaczniki.push({ remove() { for (const z of Z) map.off(z, pusc); } });
    return t => { if (!wolno || t <= 0 || bezRuchu() || map.isMoving()) return; b0 ??= map.getBearing(); map.easeTo({ bearing: b0 + ile * Math.sin(Math.PI * t), around: os, duration: 0, essential: true }); };
  }
  /* Śnieg nad mapą; zwraca funkcję zatrzymującą razem z animacją. */
  function zadymka(sila) {
    const k = document.createElement("canvas"), box = map.getContainer(), w = k.width = box.clientWidth, h = k.height = box.clientHeight, x = k.getContext("2d"); k.className = "op-snieg"; k.setAttribute("aria-hidden", "true"); box.querySelector(".maplibregl-canvas-container").append(k); znaczniki.push(k);
    const n = Math.round(Math.min(420, w * h / 2600) * sila), T = Array.from({ length: n }, (_, i) => ({ x: Math.sin(i * 91.7) * 43758.5 % 1 * w, y: Math.sin(i * 47.3) * 24634.6 % 1 * h, r: 1.1 + i % 7 * .42, v: .7 + i % 5 * .33 })); T.forEach(p => { p.x = Math.abs(p.x); p.y = Math.abs(p.y); });
    let r = 0; const rysuj = () => { x.clearRect(0, 0, w, h); x.fillStyle = "#fff"; x.strokeStyle = "rgba(70,100,130,.28)"; x.lineWidth = .8; for (const p of T) { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); x.stroke(); } }, krok = () => { if (!k.isConnected) return; for (const p of T) { p.y += p.v * 1.5; p.x += p.v * 1.1 * sila; if (p.y > h) p.y = -4; if (p.x > w) p.x = -4; } rysuj(); r = requestAnimationFrame(krok); };
    rysuj(); return stoi => { cancelAnimationFrame(r); if (!stoi && !bezRuchu()) r = requestAnimationFrame(krok); };
  }
  /* Ukształtowanie terenu 3D (krok z polem `teren`: przewyższenie). Kafle wysokości ładują się tylko na taki krok. */
  function teren(ile, cien) {
    if (!ile) { if (map.getTerrain?.()) map.setTerrain(null); for (const id of ["op-teren-c", "op-teren"]) { if (map.getLayer(id)) map.removeLayer(id); if (map.getSource(id)) map.removeSource(id); } return; }
    const dem = { type: "raster-dem", tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"], encoding: "terrarium", tileSize: 512, maxzoom: 12, attribution: '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a>' };
    if (!map.getSource("op-teren")) map.addSource("op-teren", dem);
    // Na jasnej mapie bez cieniowania gór nie widać (osobne źródło: tak zaleca MapLibre).
    if (cien && !map.getSource("op-teren-c")) { map.addSource("op-teren-c", dem); const po = map.getStyle().layers.find(l => l.type === "line" || l.type === "symbol")?.id; map.addLayer({ id: "op-teren-c", type: "hillshade", source: "op-teren-c", paint: { "hillshade-exaggeration": .62, "hillshade-shadow-color": "#41576a", "hillshade-highlight-color": "#ffffff", "hillshade-accent-color": "#7b8f83" } }, po); }
    map.setTerrain({ source: "op-teren", exaggeration: ile });
  }
  /* Podpis „~Gleiwitz|Gliwice”: niemiecka nazwa z epoki gotykiem, pod nią dzisiejsza. */
  const podp = n => { if (!n.startsWith("~")) return { l: n }; const [g, l = ""] = n.slice(1).split("|"); return { g, l }; };
  const podpHtml = n => { if (!n.startsWith("~")) return esc(n.replace(/\n/g, " ")); const [g, l] = n.slice(1).split("|"); return `<span class="op-got">${esc(g)}</span>${l ? ` (${esc(l)})` : ""}`; };
  const SYM = {
    schemat: spokojnySchemat,
    // Umowny kierunek przemieszczenia między miejscami, nie odtworzony przebieg drogi.
    przeplyw(host, s, klucz) {
      const plan = planScen(s.odcinki.map(() => 5200));
      const T = s.odcinki.map(([a, b, etykieta, c, wygiecie]) => {
        const w = Array.from({ length: 33 }, (_, i) => { const t = i / 32; return [a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t + Math.sin(Math.PI*t)*wygiecie]; });
        // Strzałka w połowie kierunku, czytelna również po ukończeniu animacji i bez ruchu.
        const m = w[22], p = w[19], d = [m[0]-p[0], m[1]-p[1]], h = [d[0] * .6, d[1] * .6];
        const skrzydlo = znak => [m[0] - h[0] - znak * h[1]*.8, m[1] - h[1] + znak * h[0]*.45];
        return { w, c, etykieta, strz: [skrzydlo(1), m, skrzydlo(-1)] };
      });
      const obraz = t => { const e = plan.stan(t); rys(T.flatMap((r, i) => {
        if (i > e.i) return [];
        const q = i < e.i ? 1 : gladko(e.q / .56), k = q * 32, a = Math.floor(k), b = r.w[Math.min(32, a+1)],
          x = r.w[a].map((v, j) => v + (b[j]-v)*(k-a)), linia = [...r.w.slice(0,a+1),x];
        const f = q > 0 ? [L(linia, { c: "#fff", w: 6, o: .85 }), L(linia, { c:r.c, w: 3.5, o: .95 })] : [];
        if (q >= .72) f.push(L(r.strz,{ c:"#fff",w:6,o:.85 }), L(r.strz,{ c:r.c,w:3.5,o:1 }));
        if (q < 1) f.push(P(x,{ c:r.c,r:5,s:1.6,o:1 }));
        return f;
      })); };
      odtwarzacz(host, { spokojna:true,postoj:4000,...s }, klucz, plan.czas, obraz,
        t => { const e=plan.stan(t); return `<span><b>${esc(s.rok)}</b> ${esc(e.i === T.length-1 && e.q >= .56 ? s.podsumowanie : T[e.i].etykieta)}</span>`; }, undefined,
        t => { const e=plan.stan(t); return { rok:s.rok,mina:e.q >= .56 ? "relieved" : "focus" }; });
    },
    /* Mapa czasu: każda dzisiejsza gmina w kolorze państwa, do którego należała w danym roku. Obrys ówczesnej Polski, obrys dzisiejszej i flagi władców.
       k: [[rok, opis, { r, mina, konflikt, akcesorium, ms, bezFlag, flagi: [[kod albo "@podpis", x, y], …] }], …]; pkt: [[x, y, podpis, od sceny, do sceny, kolor], …]; linie: [{ c, xy, od, do, grot }] rysują się w swojej scenie.
       Dane i nazwy państw: window.OPOWIESCI_DZIEJE (opowiesci-dziewietnaste.js) oraz data/opowiesci/dzieje.json. */
    async dzieje(host, s, klucz) {
      const my = nr, D = window.OPOWIESCI_DZIEJE, d = await D?.dane(json); if (my !== nr || !host.isConnected || !d) return;
      const K = s.k, plan = planScen(K.map(q => q[2]?.ms || s.ms || 3400)), G = Object.keys(d.g), ostatni = new Map(); let scena = -1, stare = [];
      const rokM = q => q[2]?.r ?? q[0]; // r: rok, z którego bierzemy granice, gdy scena opowiada o innej chwili
      const geo = y => ({ type: "MultiPolygon", coordinates: d.o.filter(q => q[0] <= y).pop()?.[1] || [] }), jest = y => !(y < 966 || (y >= 1795 && y < 1807) || (y >= 1815 && y < 1918) || (y >= 1939 && y < 1945));
      const zr = (y, dzis) => FC([...(jest(y) ? [{ type: "Feature", properties: { t: "p" }, geometry: geo(y) }] : []), ...(dzis ? [{ type: "Feature", properties: { t: "d" }, geometry: geo(2026) }] : [])]);
      if (map.getLayer("op-fill")) map.setPaintProperty("op-fill", "fill-opacity", s.kryc ?? .74);
      const pod = map.getLayer("op-fill") ? "op-fill" : "op-s-f"; warstwy();
      map.addSource("op-dz", { type: "geojson", data: zr(rokM(K[0]), true), tolerance: .2 }); dod.push("op-dz-f", "op-dz-h", "op-dz-l", "op-dz-d", "op-dz");
      map.addLayer({ id: "op-dz-f", type: "fill", source: "op-dz", filter: ["==", ["get", "t"], "p"], paint: { "fill-color": D.kto.P.c, "fill-opacity": Math.min(.5, s.kryc ?? .5) } }, pod);
      map.addLayer({ id: "op-dz-d", type: "line", source: "op-dz", filter: ["==", ["get", "t"], "d"], layout: { "line-join": "round" }, paint: { "line-color": "#1c1c1e", "line-width": 1.6, "line-dasharray": [2.5, 1.6], "line-opacity": .75 } }, "op-s-f");
      map.addLayer({ id: "op-dz-h", type: "line", source: "op-dz", filter: ["==", ["get", "t"], "p"], layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 5.5, "line-opacity": .85 } }, "op-s-f");
      map.addLayer({ id: "op-dz-l", type: "line", source: "op-dz", filter: ["==", ["get", "t"], "p"], layout: { "line-join": "round" }, paint: { "line-color": "#8f1226", "line-width": 2.6 } }, "op-s-f");
      /* nazwy: plik z parami nazw; scena mówi polem `pole`, które pokazać (d niemiecka, w z 1945 r., n dzisiejsza). Podpisy same się przerzedzają i przybywają przy zbliżaniu. */
      if (s.nazwy) { const N = await json(s.nazwy); if (my !== nr || !host.isConnected) return; const niem = /nazwy\.json/.test(s.nazwy);
        map.addSource("op-naz", { type: "geojson", data: FC((N?.p || []).map(([x, y, n, d, r, , w], i) => P([x, y], { n, d, ...(w ? { w } : {}), r, i }))) }); dod.push("op-naz-t", "op-naz-w", "op-naz-c", "op-naz");
        map.addLayer({ id: "op-naz-c", type: "circle", source: "op-naz", paint: { "circle-color": NK.d, "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "r"], 0, 3.6, 1, 2.4, .9], 11, ["match", ["get", "r"], 0, 7, 1, 6, 4]], "circle-opacity": .85 } });
        /* wsie dopiero od zoomu 8: wszystkie naraz przepełniłyby kafelek */
        for (const [id, mz, ft] of [["op-naz-w", 8, [">", ["get", "r"], 1]], ["op-naz-t", 0, ["<", ["get", "r"], 2]]]) map.addLayer({ id, type: "symbol", source: "op-naz", minzoom: mz, filter: ft, layout: { "text-field": dwieNazwy("d", niem), "text-line-height": 1.08, "text-font": ["Barlow Semi Condensed Medium"], "text-size": ["match", ["get", "r"], 0, 15.5, 1, 13.5, 12], "symbol-sort-key": ["case", ["has", "w"], -1, ["get", "i"]], "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .45, "text-padding": 3 }, paint: { "text-color": NK.d, "text-halo-color": "#fffdf7", "text-halo-width": 1.3 } });
        const KL = p => p === "w" ? ["case", ["has", "w"], NK.w, "#8a9aa8"] : NK[p]; // w 1945 r. większość miejsc ma jeszcze nazwę niemiecką
        s.nazwyScena = i => { const p = K[i][2]?.pole || "n"; for (const id of ["op-naz-t", "op-naz-w"]) { map.setLayoutProperty(id, "text-field", dwieNazwy(p, niem)); map.setPaintProperty(id, "text-color", KL(p)); } map.setPaintProperty("op-naz-c", "circle-color", KL(p)); map.setPaintProperty("op-naz-c", "circle-opacity", p === "w" ? ["case", ["has", "w"], 1, .4] : .85); map.setFilter("op-naz-t", p === "w" ? ["has", "w"] : ["<", ["get", "r"], 2]); map.setFilter("op-naz-w", p === "w" ? ["!", ["has", "w"]] : [">", ["get", "r"], 1]); }; }
      const maluj = i => {
        s.nazwyScena?.(i); const y = rokM(K[i]), w = d.d.map(q => D.kod(q, y)), przed = i ? d.d.map(q => D.kod(q, rokM(K[i - 1]))) : w;
        if (map.getSource("op-g")) for (const k of G) { const n = d.g[k], c = s.przybylo !== false && w[n] === "P" && przed[n] !== "P" ? D.nowe : D.kto[w[n]]?.c || "#e9ecef"; if (ostatni.get(k) !== c) { map.setFeatureState({ source: "op-g", id: k }, { c }); ostatni.set(k, c); } }
        map.getSource("op-dz")?.setData(zr(y, true));
        stare.forEach(m => m.remove()); znaczniki = []; const rF = typeof K[i][0] === "number" ? K[i][0] : y, rokF = Object.keys(d.f).map(Number).filter(q => q <= y).pop(), F = [...(K[i][2]?.bezFlag ? [] : (s.flagiMapy === false ? [] : d.f[rokF] || [])), ...(K[i][2]?.flagi || [])];
        // na telefonie flagi z atlasu nie mogą na siebie wchodzić ani zakrywać naszych punktów: skala z kadru, bo mapa jeszcze leci
        const V = s.kadr, tel = innerWidth < 760, ppd = V ? Math.min((tel ? 360 : 780) / (V[1][0] - V[0][0]), (tel ? 200 : 740) / ((V[1][1] - V[0][1]) * 1.62)) : 0, stoja = [], wlasne = new Set(K[i][2]?.flagi || []);
        F.sort((a, b) => (wlasne.has(b) - wlasne.has(a)) || (b[0] === "P") - (a[0] === "P"));
        for (const w0 of F) { const [q, x, y0] = w0; let yy = y0;
          if (ppd && !wlasne.has(w0)) { const blisko = (a, b, m) => Math.abs(a[0] - x) * ppd < m && Math.abs(a[1] - b) * 1.62 * ppd < 30; if (stoja.some(a => blisko(a, yy, 44))) continue; for (const p of s.pkt || []) if ((p[3] || 0) <= i && (p[4] ?? 99) >= i && blisko(p, yy, 36)) { yy = p[1] - 34 / ppd / 1.62; break; } }
          stoja.push([x, yy]); const el = document.createElement("div"); el.className = "op-fm"; const got = gotNazwa(q), przed = []; let potem = "";
          if (q[0] === "@") { const tu = j => (K[j][2]?.flagi || []).find(o => o[0][0] === "@" && o[1] === x && o[2] === y0)?.[0]; for (let j = 0; j < i; j++) { const o = tu(j); if (o && o !== q && przed.at(-1) !== o) przed.push(o); } if (!przed.length) for (let j = i + 1; j < K.length && !potem; j++) { const o = tu(j); if (o && o !== q) potem = o; } }
          if (przed.length || potem) el.classList.add("op-fm-n");
          el.innerHTML = przed.slice(-2).map(o => `<s${gotNazwa(o) ? ' class="op-got"' : ""}>${esc(sama(o))}</s>`).join("") + D.flaga(q, rF) + `<span${got ? ' class="op-got"' : ""}>${esc(q[0] === "@" ? sama(q) : D.nazwa(q, rF))}</span>` + (potem ? `<small${gotNazwa(potem) ? ' class="op-got"' : ""}>${esc(sama(potem))}</small>` : ""); if (window.maplibregl) znaczniki.push(new window.maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([x, yy]).addTo(map)); }
        stare = znaczniki;
      };
      K.forEach(q => [...(q[2]?.flagi || []), ...(q[2]?.bezFlag || s.flagiMapy === false ? [] : d.f[Object.keys(d.f).map(Number).filter(r => r <= rokM(q)).pop()] || [])].forEach(([k]) => { const m = D.flaga(k, typeof q[0] === "number" ? q[0] : rokM(q)).match(/src="([^"]+)"/); if (m && !flagi.has(m[1])) { const o = new Image(); o.src = m[1]; flagi.set(m[1], o); } })); // flagi dalszych scen wczytane zawczasu
      const ruchome = (s.linie || []).length > 0; let klatka = "";
      const obraz = t => {
        const e = plan.stan(t); if (e.i !== scena) { scena = e.i; maluj(scena); klatka = ""; } if (!ruchome && klatka === "ok") return; klatka = "ok";
        const f = [];
        for (const r of s.linie || []) { if (e.i < (r.od || 0) || e.i > (r.do ?? K.length - 1)) continue; const w = r.w0 || (r.w0 = r.prosta ? r.xy : gladka(r.xy)), q = e.i > (r.od || 0) ? 1 : gladko(e.q / .75), k = q * (w.length - 1), a = Math.floor(k), b = w[Math.min(w.length - 1, a + 1)], x = w[a].map((v, j) => v + (b[j] - v) * (k - a)), za = [...w.slice(0, a + 1), x]; if (za.length < 2) continue;
          if (r.grot) { const z = za[Math.max(0, za.length - 5)], dx = (x[0] - z[0]) * .62, dy = x[1] - z[1], m = Math.hypot(dx, dy) || 1, g = r.grot === true ? .2 : r.grot, ux = dx / m, uy = dy / m, sk = n => [x[0] + (-ux * g + n * uy * g * .6) / .62, x[1] - uy * g - n * ux * g * .6]; f.push(L([sk(1), x, sk(-1)], { c: "#fff", w: 7, o: .9 })); za.grot = [sk(1), x, sk(-1)]; }
          f.push(L(za, { c: "#fff", w: (r.w || 3.5) + 3.5, o: .85 }), L(za, { c: r.c, w: r.w || 3.5, o: .95 })); if (za.grot) f.push(L(za.grot, { c: r.c, w: r.w || 3.5, o: .95 })); }
        for (const [x, y, l, od = 0, dok = K.length - 1, c = "#1c1c1e"] of s.pkt || []) if (e.i >= od && e.i <= dok) f.push(P([x, y], { c, r: 5, s: 1.8, o: 1, ...(l ? { l, lo: 1 } : {}) }));
        rys(f);
      };
      odtwarzacz(host, { postoj: 4200, zwloka: 1200, ...s }, klucz, plan.czas, obraz, t => { const q = K[plan.stan(t).i]; return `<span><b>${esc(q[2]?.napis || q[0])}</b> ${esc(q[1])}</span>`; }, undefined,
        t => { const q = K[plan.stan(t).i], o = q[2] || {}; return { rok: q[0], mina: o.mina || "curious", konflikt: o.konflikt === true, akcesorium: o.akcesorium || s.stroj, punkt: o.punkt }; });
    },
    /* trasy: [{ c, ikona, pkt: [[lon, lat, nazwa, opis], …] }]; każdy odcinek trwa tym dłużej, im jest dłuższy, a na przystanku chwila na przeczytanie */
    szlak(host, s, klucz) {
      const T = s.trasy.map(r => { const w = gladka(r.pkt), st = r.pkt.map((p, i) => ({ p, i: i * 24 })).filter(x => x.p[2]); let suma = 0; const cz = []; // odcinki czasu [od, do, indeks od, indeks do]
        st.forEach((x, i) => { cz.push([suma, suma += .55, x.i, x.i]); const n = st[i + 1]; if (n) { let d = 0; for (let k = x.i; k < n.i; k++) d += Math.hypot(w[k + 1][0] - w[k][0], w[k + 1][1] - w[k][1]); cz.push([suma, suma += .45 + Math.sqrt(d) * (s.tempo || .5), x.i, n.i]); } });
        return { ...r, w, st, cz: cz.map(([a, b, i, j]) => [a / suma, b / suma, i, j]), ik: ikona(r.ikona, r.c) }; });
      const gdzie = (r, t) => { const q = r.cz.find(x => t <= x[1]) || r.cz[r.cz.length - 1]; return q[2] + (q[3] - q[2]) * Math.min(1, (t - q[0]) / (q[1] - q[0] || 1)); };
      let za1 = s.sledz && dolem(); if (za1) map.once("dragstart", () => { za1 = false; });
      const jedz = t => { if (!za1 || t === 0) return; const r = T[0], g = gdzie(r, t), a = Math.floor(g), b = r.w[Math.min(a + 1, r.w.length - 1)], c = [r.w[a][0] + (b[0] - r.w[a][0]) * (g - a), r.w[a][1] + (b[1] - r.w[a][1]) * (g - a)], dol = innerHeight - (host.closest(".op-card")?.getBoundingClientRect().top || innerHeight); sledzi = true; map.jumpTo({ center: c, zoom: s.sledz, padding: { top: 60, bottom: Math.max(0, dol), left: 0, right: 0 } }); };
      odtwarzacz(host, s, klucz, s.czas || 16000, t => { jedz(t); rys(T.flatMap(r => { const g = gdzie(r, t), a = Math.floor(g), n = r.w[Math.min(a + 1, r.w.length - 1)], x = [r.w[a][0] + (n[0] - r.w[a][0]) * (g - a), r.w[a][1] + (n[1] - r.w[a][1]) * (g - a)], za = [...r.w.slice(0, a + 1), x];
        return [L(r.w, { c: r.c, w: 2, o: .28 }), ...(za.length > 1 ? [L(za, { c: "#fff", w: 7, o: .85 }), L(za, { c: r.c, w: 4, o: .95 })] : []), ...r.st.map(q => P(q.p.slice(0, 2), { c: r.c, r: g >= q.i ? 5.5 : 4, s: 1.6, o: g >= q.i ? 1 : .45, ...(s.ma.has(q.p[2].trim()) || q.p[2].trim() !== q.p[2] || T.some(o => o !== r && T.indexOf(o) < T.indexOf(r) && o.st.some(y => y.p[2] === q.p[2])) ? {} : { ...podp(q.p[2].trim()), lo: g >= q.i ? 1 : .55 }) })), P(x, { ik: r.ik })]; })); },
      t => { const r = T[0], g = gdzie(r, t), q = [...r.st].reverse().find(x => g >= x.i - .01) || r.st[0]; return `<span><b>${podpHtml(q.p[2].trim())}</b>${q.p[3] ? ": " + esc(q.p[3]) : ""}</span>`; }, undefined,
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
        const e = plan.stan(t), konflikt = e.tryb === "pozar" && (s.konflikty || []).includes(e.rok);
        const mina = e.tryb === "pozar" ? (e.q < .24 ? (konflikt ? "fear" : "focus") : "sad") : e.tryb === "postoj" ? (s.minY || {})[Y[e.i][0]] || "neutral" : (s.minY || {})[Y[e.i][0]] === "focus" ? "focus" : "neutral";
        return { rok: e.rok, mina, konflikt };
      });
    },
    /* Miasto rośnie osiedle po osiedlu: prawdziwe dzisiejsze budynki, każdy z okresem budowy z planu architektów.
       bryly: [[okres od 1, wysokość w m, x, y, …], …], współrzędne w 1e-5 stopnia od `zero`; okresy: [[od, do, opis, kolor], …]
       stare: domy sprzed budowy odczytane z dawnej mapy, [[okres, w którym ustąpiły nowym, 0 = zostają, wysokość, x, y, …], …]; dawna: klucz tej mapy, leży pod nimi na początku; przed: [napis roku, opis, kolor] */
    async rosnie(host, s, klucz) {
      const my = nr, [H, S] = await Promise.all([json(s.bryly), s.stare ? json(s.stare) : null]); if (my !== nr || !host.isConnected || !H?.length) return;
      const [zx, zy] = s.zero, E = s.okresy, n = E.length, ile = E.map(() => 0), W = S?.length ? .15 : 0;
      const obrys = h => { const c = []; for (let k = 2; k < h.length; k += 2) c.push([zx + h[k] / 1e5, zy + h[k + 1] / 1e5]); c.push(c[0]); return c; };
      const D = H.filter(h => h[0] <= n).map(h => ({ c: obrys(h), h: h[1], o: h[0] - 1, nr: ile[h[0] - 1]++, k: -1 })), B = W ? S.map(h => ({ c: obrys(h), h: h[1], z: h[0] - 1, k: -1 })) : [];
      /* każdy okres to osobna warstwa: niewidoczna, dopóki nie zacznie się jej budowa, żeby przyszłe bloki nie prześwitywały na dawnej mapie */
      const widac = new Map(), pokazB = (id, on) => { if (widac.get(id) !== on && map.getLayer(id)) { widac.set(id, on); map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); } };
      const bryly = (id, L, kolor) => dodaj(id, { type: "geojson", data: FC(L.map((d, i) => ({ type: "Feature", id: d.id = i, properties: { h: d.h * (s.razy || 2) }, geometry: { type: "Polygon", coordinates: [d.c] } }))) }, { type: "fill-extrusion", paint: {
        "fill-extrusion-color": kolor, "fill-extrusion-height": ["*", ["get", "h"], ["coalesce", ["feature-state", "k"], 0]], "fill-extrusion-opacity": .95, "fill-extrusion-vertical-gradient": true } });
      const kafle = W && s.dawna ? dawneKafle?.(s.dawna) : null; if (kafle) dodaj("op-s-dawna", kafle, { type: "raster", paint: { "raster-opacity": .62, "raster-fade-duration": 0 } });
      const OS = [-1, ...E.keys()].map(o => ["op-s-4" + (o + 1), B.filter(d => d.z === o), o]).filter(q => q[1].length); // stare domy według okresu, w którym ustąpiły; -1: zostają
      for (const [id, L] of OS) bryly(id, L, s.przed[2]);
      E.forEach((e, i) => bryly("op-s-3" + i, D.filter(d => d.o === i), e[3]));
      const faza = t => { const g = Math.min(n - 1e-6, ogranicz((t - W) / (.96 - W)) * n), i = Math.floor(g); return [i, g - i]; }; let kr = -1;
      const ustaw = (zr, d, j, k) => { if (k !== d.k) { d.k = k; map.setFeatureState({ source: zr, id: j }, { k }); } }, rok = (e, q) => Math.min(e[1], Math.floor(e[0] + (e[1] - e[0] + 1) * q));
      odtwarzacz(host, s, klucz, s.czas || n * 5200, t => { const [i, q] = faza(t), koniec = t >= .96;
        E.forEach((e, o) => pokazB("op-s-3" + o, koniec || t >= W && o <= i)); for (const [id, , o] of OS) pokazB(id, o < 0 || t < W || !koniec && (o > i || o === i && q < .4));
        for (const d of D) ustaw("op-s-3" + d.o, d, d.id, koniec || d.o < i ? 1 : d.o > i || t < W ? 0 : Math.round(gladko((q - d.nr / ile[i] * .86) / .14) * 20) / 20);
        for (const [id, L, o] of OS) for (const d of L) ustaw(id, d, d.id, o < 0 || o > i || t < W ? 1 : koniec || o < i ? 0 : Math.round((1 - gladko(q / .4)) * 20) / 20);
        if (kafle) { const k = Math.round(.62 * (1 - ogranicz((t < W ? 0 : i + q) / 1.7)) * 40) / 40; if (k !== kr && map.getLayer("op-s-dawna")) map.setPaintProperty("op-s-dawna", "raster-opacity", kr = k); }
      }, t => { if (t >= .985) return `<span><b>Dziś</b> ${s.dzis}</span>`; if (t < W) return `<span><b style="color:${s.przed[2]}">${s.przed[0]}</b> ${s.przed[1]}</span>`; const [i, q] = faza(t), e = E[i]; return `<span><b style="color:${e[3]}">${rok(e, q)}</b> ${e[2]}</span>`; }, undefined,
      t => { const [i, q] = faza(t); return t >= .985 ? { rok: "Dziś", mina: "proud" } : t < W ? { rok: s.przed[3], mina: "curious" } : { rok: rok(E[i], q), mina: "focus" }; });
    },
    /* Dawne mapy tego samego miejsca: jedna przechodzi w drugą, na końcu zostaje dzisiejsze zdjęcie. mapy: [[plik, opis], …]; las: zarys lasu, domy: miejsca, które go zastąpiły */
    mapy(host, s, klucz) {
      const n = s.mapy.length, ids = s.mapy.map(([u], i) => { const id = "op-s-m" + i; dodaj(id, { type: "image", url: plik(u), coordinates: s.rogi }, { type: "raster", paint: { "raster-opacity": i ? 0 : 1, "raster-fade-duration": 0 } }); return id; });
      if (s.las) dodaj("op-s-las", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [s.las] } } }, { type: "fill", paint: { "fill-color": "#2f7d3a", "fill-opacity": 0 } });
      const gdzie = t => Math.min(n, t * (n + .55)), etap = t => Math.min(n, Math.floor(gdzie(t) + .14)); let pop = "";
      odtwarzacz(host, s, klucz, s.czas || (n + 1) * 4600, t => { const g = gdzie(t), i = Math.floor(g), q = Math.max(0, (g - i - .72) / .28), o = ids.map((_, k) => k === i ? (i === n - 1 ? 1 - q : 1) : k === i + 1 ? q : 0);
        o.forEach((v, k) => { if (map.getLayer(ids[k])) map.setPaintProperty(ids[k], "raster-opacity", v); });
        // Pokazuj metadane dominanty przejścia, nie przyszłej mapy ani roku wydarzenia.
        const dom = etap(t);
        if (dom < n && map.getLayer(ids[dom])) {
          const key = s.mapy[dom][0].replace(/^m_(?:nb|pd)_/,""), data = metaCzas(s.datyMap?.[dom]);
          window.PLOTS_PODKLAD_ZNAK?.simulation(key, {image:true,year:data?.rok});
        } else window.PLOTS_PODKLAD_ZNAK?.simulation(null);
        const l = s.las ? Math.max(0, 1 - Math.max(0, g - .55) / .5) : 0; if (s.las && map.getLayer("op-s-las")) map.setPaintProperty("op-s-las", "fill-opacity", l * .42);
        const d = s.domy && g >= .8 ? Math.min(s.domy.length, Math.ceil((g - .8) * 26)) : 0, kl = d + ""; if (kl !== pop) { pop = kl; rys((s.domy || []).slice(0, d).map(c => P(c, { c: s.c, r: 5, s: 1.6, o: 1 }))); }
      }, t => { const i = etap(t); return `<span>${i < n ? s.mapy[i][1] : s.dzis}</span>`; }, undefined, t => metaCzas(s.datyMap?.[etap(t)]));
    },
    /* Wiatraki w miejscach z mapy: rosną po kolei, potem kręcą się same. Bryły rysuje warstwa z opowiesci-bryly.js. */
    wiatraki(host, s, klucz) {
      const n = s.pkt.length, w = window.OPOWIESCI_BRYLY?.wiatraki("op-s-w", s.pkt, bezRuchu(), s.dawny); if (w && !map.getLayer("op-s-w")) { map.addLayer(w.warstwa); dod.push("op-s-w"); }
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
      daj(); odtwarzacz(host, s, klucz, s.czas || 9000, t => { const opacity = t < .8 ? 1 - Math.abs(t - .4) / .4 * .999 : (t - .8) * 4.5;
        if (map.getLayer("op-s-plan")) map.setPaintProperty("op-s-plan", "raster-opacity", opacity);
        window.PLOTS_PODKLAD_ZNAK?.simulation(opacity >= .5 && !s.opis ? "plan1805" : null, {image:true,year:1805}); }, t => `<span>${t < .16 ? "<b>Dziś</b> z lotu ptaka" : t < .64 ? `<b>${s.opis?.[0] || 1805}</b> ${s.opis?.[1] || "plan pruskiego mierniczego"}` : t < .86 ? "<b>Dziś</b> z lotu ptaka" : `<b>${s.opis?.[0] || 1805} i dziś</b> jedno na drugim`}</span>`);
    },

    /* Prawdziwy budynek jedzie albo obraca się z dawnego miejsca na dzisiejsze. obrys: dzisiejszy zarys [[x, y], …]; na początku budynek stoi obrócony o kat stopni (zgodnie z zegarem) wokół os i odsunięty o dx, dy metrów. zdj, rogi: dawne zdjęcie lotnicze pod spodem, znika na koniec. */
    przesuw(host, s, klucz) {
      const [ox, oy] = s.os || s.obrys[0], ky = 111200, kx = 111320 * Math.cos(oy * Math.PI / 180), a0 = -(s.kat || 0) * Math.PI / 180;
      const poz = e => { const a = a0 * (1 - e), C = Math.cos(a), S = Math.sin(a), R = s.obrys.map(([x, y]) => { const X = (x - ox) * kx, Y = (y - oy) * ky; return [ox + (X * C - Y * S + (s.dx || 0) * (1 - e)) / kx, oy + (X * S + Y * C + (s.dy || 0) * (1 - e)) / ky]; }); return [...R, R[0]]; };
      const F1 = c => FC([{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [c] } }]), dawniej = poz(0);
      dodaj("op-s-zdj", { type: "image", url: s.zdj, coordinates: s.rogi }, { type: "raster", paint: { "raster-opacity": 1, "raster-fade-duration": 0 } });
      dodaj("op-s-tlo", { type: "geojson", data: F1(dawniej) }, { type: "fill", paint: { "fill-color": "#ffd43b", "fill-opacity": .3 } });
      dodaj("op-s-slad", { type: "geojson", data: F1(dawniej) }, { type: "line", paint: { "line-color": "#ffd43b", "line-width": 3.5 } });
      dodaj("op-s-dom", { type: "geojson", data: F1(dawniej) }, { type: "fill-extrusion", paint: { "fill-extrusion-color": s.c, "fill-extrusion-height": s.h || 14, "fill-extrusion-opacity": .93 } });
      odtwarzacz(host, s, klucz, s.czas || 12000, t => { map.getSource("op-s-dom")?.setData(F1(poz(gladko((t - .16) / .5)))); if (map.getLayer("op-s-zdj")) map.setPaintProperty("op-s-zdj", "raster-opacity", 1 - gladko((t - .72) / .16)); }, t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },

    /* ---------- makieta 3D: bryły o prawdziwej wysokości, w metrach od punktu `os` (obrót `kat`) ----------
       cz: [[kształt, od wysokości, do wysokości, kolor, chwila od, chwila do], …]; kształt: ["r", x, y, szer, głęb, obrót] prostokąt, ["o", x, y, promień, boki] koło, ["w", [[x, y], …]] wielobok.
       maszt: { h, bok, c: [kolor, kolor], odc: [[wysokość, promień], …], zlom, pad: [od, do] }. obrot: o ile stopni kamera obchodzi makietę. */
    bryla(host, s, klucz) {
      const [ox, oy] = s.os, ky = 111200, kx = 111320 * Math.cos(oy * Math.PI / 180), ka = -(s.kat || 0) * Math.PI / 180, C = Math.cos(ka), S = Math.sin(ka);
      const ll = ([x, y]) => [ox + (x * C - y * S) / kx, oy + (x * S + y * C) / ky];
      const prost = (x, y, w, d, o = 0) => { const a = o * Math.PI / 180, c = Math.cos(a), z = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + (p * c - q * z) / 2, y + (p * z + q * c) / 2]); };
      const ksz = q => q[0] === "r" ? prost(q[1], q[2], q[3], q[4], q[5]) : q[0] === "o" ? Array.from({ length: q[4] || 20 }, (_, i) => [q[1] + q[3] * Math.cos(i * 2 * Math.PI / (q[4] || 20)), q[2] + q[3] * Math.sin(i * 2 * Math.PI / (q[4] || 20))]) : q[1];
      const W = (r, b, h, c) => { const k = r.map(ll); return { type: "Feature", properties: { b: Math.max(0, b), h: Math.max(0, h), c }, geometry: { type: "Polygon", coordinates: [[...k, k[0]]] } }; };
      const cz = (s.cz || []).map(q => ({ r: ksz(q[0]), b: q[1], h: q[2], c: q[3], od: q[4] ?? .06, doo: q[5] })), m = s.maszt, wz = s.wzrost || .1;
      const tka = (x, y, z, dz, bok, c) => W(prost(x, y, bok, bok), z - dz / 2, z + dz / 2, c);
      const maszt = t => { const f = [], n = 60, d = m.h / n, up = gladko((t - .04) / .4), [p0, p1] = m.pad || [2, 3], u = ogranicz((t - p0) / (p1 - p0)), a = Math.PI * .97 * gladko(u / .62), g = Math.PI / 2 * gladko((u - .5) / .42);
        for (let i = 0; i < n; i++) { const z = (i + .5) * d; if (z > m.h * up) break; let x = 0, v = z; if (u > 0) { if (z > m.zlom) { x = Math.sin(a) * (z - m.zlom); v = m.zlom + Math.cos(a) * (z - m.zlom); } const r = Math.min(v, m.zlom); x -= Math.sin(g) * r * (z > m.zlom ? 1 : 1); v = v - r + r * Math.cos(g); }
          f.push(tka(x, x * .18, Math.max(3, v), d * (u > 0 ? .8 : 1.02), m.bok, m.c[Math.floor(i / 5) % 2])); }
        if (!u) for (const [w, r] of m.odc) if (w <= m.h * up) for (const k of [90, 210, 330]) for (let j = 1; j < 16; j++) { const q = j / 16; f.push(tka(Math.cos(k * Math.PI / 180) * r * q, Math.sin(k * Math.PI / 180) * r * q, w * (1 - q), w / 22, m.bok * .28, "#8c97a1")); }
        return f; };
      const F = t => FC([...cz.flatMap(q => { const k = gladko((t - q.od) / wz) * (q.doo ? 1 - gladko((t - q.doo) / wz) : 1); return k > .004 ? [W(q.r, q.b * (q.doo && t > q.doo ? k : 1), q.b + (q.h - q.b) * k, q.c)] : []; }), ...(m ? maszt(t) : [])]);
      if (s.rzut) dodaj("op-s-rzut", { type: "geojson", data: FC(cz.filter(q => !q.b).map(q => W(q.r, 0, 0, q.c))) }, { type: "line", paint: { "line-color": "#ffd43b", "line-width": 2.5, "line-dasharray": [2, 1.4] } });
      dodaj("op-s-bryla", { type: "geojson", data: FC([]) }, { type: "fill-extrusion", paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-base": ["get", "b"], "fill-extrusion-height": ["get", "h"], "fill-extrusion-opacity": s.kryje || .96, "fill-extrusion-vertical-gradient": true } });
      const kreci = obiegnij(s.os, s.obrot ?? 26);
      odtwarzacz(host, { postoj: 3400, ...s }, klucz, s.czas || 14000, t => { map.getSource("op-s-bryla")?.setData(F(t)); kreci(t); }, t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },
    /* ---------- kronika: wydarzenia po kolei na mapie ----------
       zd: [[godzina albo data, nazwa, lon, lat, opis, rodzaj: "b" wybuch | "w" walka | "", { strz: [[[x, y], …], …], front: [[x, y], …] }], …]; snieg: siła zadymki 0–1. */
    kronika(host, s, klucz) {
      const Z = s.zd, plan = planScen(Z.map(q => q[6]?.czas || s.tempo || 2300)), c = s.c || "#c0392b"; warstwyOgnia();
      const rowno = p => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) * .63, p[i][1] - p[i - 1][1])); const n = 70, S = d[d.length - 1]; return Array.from({ length: n + 1 }, (_, k) => { const g = S * k / n; let i = 1; while (i < d.length - 1 && d[i] < g) i++; const q = (g - d[i - 1]) / (d[i] - d[i - 1] || 1); return [0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * q); }); };
      const fr = Z.map(q => q[6]?.front && rowno(gladka(q[6].front.map(p => [...p]))));
      const strzalka = (p, q) => { const w = rowno(gladka(p.map(x => [...x]))), k = Math.max(1, Math.round(70 * gladko(q))), a = w.slice(0, k + 1), e = a[a.length - 1], b = a[Math.max(0, a.length - 6)], dx = (e[0] - b[0]) * .63, dy = e[1] - b[1], n = Math.hypot(dx, dy) || 1, r = s.grot || .16, g = o => { const K = Math.atan2(dy / n, dx / n) + o; return [e[0] - Math.cos(K) * r / .63, e[1] - Math.sin(K) * r]; }; return [a, [g(.5), e, g(-.5)]]; };
      const platki = s.snieg ? zadymka(s.snieg) : null;
      odtwarzacz(host, { zwloka: 1500, postoj: 3600, ...s }, klucz, plan.czas, t => {
        const { i, q } = plan.stan(t), f = []; let st = -1; for (let j = i; j >= 0; j--) if (fr[j]) { st = j; break; }
        if (st >= 0) { let pr = -1; for (let j = st - 1; j >= 0; j--) if (fr[j]) { pr = j; break; } const e = st === i && pr >= 0 ? gladko(q / .75) : 1, w = pr < 0 ? fr[st] : fr[st].map((p, k) => [0, 1].map(j => fr[pr][k][j] + (p[j] - fr[pr][k][j]) * e)); if (fr[0]) f.push(L(fr[0], { c, w: 1.6, o: .35 })); f.push(L(w, { c: "#fff", w: 9, o: .8 }), L(w, { c, w: 5, o: 1 })); }
        for (let j = 0; j <= i; j++) { const [, n, x, y, , rodz, d = {}] = Z[j], teraz = j === i, k = teraz ? q : 1;
          for (const p of d.strz || []) if (teraz || s.sladStrz !== 0) for (const w of strzalka(p, teraz ? q / .7 : 1)) f.push(L(w, { c: "#fff", w: teraz ? 8 : 5, o: teraz ? .85 : .4 }), L(w, { c: d.cs || "#3d4a55", w: teraz ? 4.5 : 2.5, o: teraz ? 1 : .5 }));
          if (x == null) continue;
          if (teraz) f.push(P([x, y], { c, r: 6 + 34 * ((k * 2.5) % 1), s: 0, o: .4 * (1 - (k * 2.5) % 1) }));
          f.push(P([x, y], { c: teraz ? c : "#6b2a22", r: teraz ? 7 : 5, s: 1.8, o: 1, ...(!n || (s.nap === 0 && !teraz) ? {} : { ...podp(n), lo: 1 }) }));
          if (rodz === "b" && !bezRuchu()) { if (teraz && q < .8) f.push(P([x, y], { blysk: "op-blysk", rozmiar: .5 + .75 * Math.abs(Math.sin(q * 17)), wid: .45 + .55 * Math.abs(Math.sin(q * 17)) })); f.push(P([x, y], { dym: "op-dym", rozmiar: teraz ? .5 + .4 * k : .55, wid: teraz ? Math.min(.8, k * 2) : .4 })); }
          if (rodz === "w" && teraz) f.push(P([x, y], { plomien: "op-ogien-" + Math.floor(q * 24) % OGIEN.length, rozmiar: .8, wid: Math.min(1, 3 * (1 - q)) }));
        } rys(f); }, t => { const [h, n, , , o] = Z[plan.stan(t).i]; return `<span class="op-kro"><b>${esc(h)}</b>${n ? ` <i>${podpHtml(n)}</i>` : ""}<br>${esc(o)}</span>`; }, platki,
        t => { const z = Z[plan.stan(t).i]; return { rok: z[0], mina: z[6]?.mina || s.mina || (z[5] ? "fear" : "focus"), konflikt: !!z[5] && !s.snieg }; });
    },
    /* ---------- telegraf optyczny: znak przeskakuje od wieży do wieży. st: [[lon, lat, nazwa], …] ---------- */
    semafor(host, s, klucz) {
      const N = s.st.length, ZN = [45, 135, 200, 300, 90, 250], M = s.st.map(([x, y, n], i) => { const e = document.createElement("div"); e.className = "op-smf"; e.innerHTML = `<svg viewBox="0 0 60 92" aria-hidden="true"><path d="M20 90 24 44h12l4 46z" fill="#efe6d6" stroke="#5b4a36" stroke-width="2.200"/><path d="M26 58h8v10h-8z" fill="#5b4a36"/><path d="M30 44V20" stroke="#3b3025" stroke-width="4"/><g class="op-smf-r"><path d="M30 20h22M52 11v18M30 20H17" stroke="${s.c || "#a3341f"}" stroke-width="5" stroke-linecap="round" fill="none"/></g><circle cx="30" cy="20" r="3.500" fill="#3b3025"/></svg><span>${esc(n)}</span>`; const m = new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat([x, y]).addTo(map); znaczniki.push(m); return e.querySelector(".op-smf-r"); });
      const kr = 1 / (ZN.length + N - 1);
      odtwarzacz(host, s, klucz, s.czas || 14000, t => { const f = [L(s.st.map(q => q.slice(0, 2)), { c: "#8a7a63", w: 1.6, o: .7 })];
        M.forEach((g, i) => { const v = t / kr - i, k = Math.floor(v), a = k < 0 ? -90 : ZN[Math.min(k, ZN.length - 1)], b = k <= 0 ? -90 : ZN[Math.min(k - 1, ZN.length - 1)]; g.setAttribute("transform", `rotate(${b + (a - b) * gladko((v - k) / .45)} 30 20)`); });
        for (let i = 0; i < N - 1; i++) { const v = t / kr - i, q = v - Math.floor(v); if (v > 0 && v < ZN.length && q > .5) { const [a, b] = [s.st[i], s.st[i + 1]], e = gladko((q - .5) / .45), p = [0, 1].map(j => a[j] + (b[j] - a[j]) * e); f.push(L([a.slice(0, 2), p], { c: "#e8a33d", w: 6, o: .75, b: 1 }), P(p, { c: "#fff3c4", r: 6, s: 2, o: 1 })); } } rys(f); },
        t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },
    /* ---------- profil: przekrój wysokości wzdłuż drogi, punkt jedzie jednocześnie po rysunku i po mapie. lin: [[lon, lat], …], h: wysokości co równy odcinek, pkt: [[0–1, nazwa], …] ---------- */
    profil(host, s, klucz) {
      const H = s.h, n = H.length - 1, W = 360, G = 28, D = 102, ko = Math.cos(s.lin[0][1] * Math.PI / 180), mn = s.min ?? Math.min(...H), mx = s.max ?? Math.max(...H), X = u => 8 + u * (W - 16), Y = v => D - (v - mn) / (mx - mn || 1) * (D - G), c = s.c || "#306078";
      const d = [0]; for (let i = 1; i < s.lin.length; i++) d.push(d[i - 1] + Math.hypot((s.lin[i][0] - s.lin[i - 1][0]) * ko, s.lin[i][1] - s.lin[i - 1][1]));
      const na = u => { const g = ogranicz(u) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < g) i++; const q = (g - d[i - 1]) / (d[i] - d[i - 1] || 1); return [0, 1].map(j => s.lin[i - 1][j] + (s.lin[i][j] - s.lin[i - 1][j]) * q); };
      const wys = u => { const g = ogranicz(u) * n, i = Math.min(n - 1, Math.floor(g)); return H[i] + (H[i + 1] - H[i]) * (g - i); }, linia = H.map((v, i) => `${i ? "L" : "M"}${X(i / n).toFixed(1)} ${Y(v).toFixed(1)}`).join(""), ik = s.ikona ? ikona(s.ikona, c) : null;
      const kot = u => u < .14 ? "start" : u > .86 ? "end" : "middle";
      host.insertAdjacentHTML("beforeend", `<div class="op-sg op-prf" role="img" aria-label="${esc(s.alt || "Przekrój wysokości")}"><svg viewBox="0 0 ${W} 124" aria-hidden="true"><path d="${linia}L${X(1)} 124L${X(0)} 124Z" fill="${s.kol || "#b9c9b0"}"/><path data-zimno d="" fill="#6fa8d6" opacity=".62"/><path d="${linia}" fill="none" stroke="#5d7357" stroke-width="1.6" stroke-linejoin="round"/>${(s.pkt || []).map(([u, t]) => `<line x1="${X(u)}" x2="${X(u)}" y1="${Y(wys(u)) - 3}" y2="${G - 12}" stroke="#7c8b85" stroke-width=".7"/><text x="${X(u)}" y="${G - 16}" text-anchor="${s.pkt.some(q => q[0] > u && q[0] - u < .2) && u > .5 ? "end" : kot(u)}" font-size="12">${esc(t)}</text>`).join("")}<g data-p><circle r="6" fill="${c}" stroke="#fff" stroke-width="2"/></g><text data-w x="${W / 2}" y="119" text-anchor="middle" font-size="13" font-weight="700"></text></svg></div>`);
      const g = host.querySelector("[data-p]"), w = host.querySelector("[data-w]"), z = host.querySelector("[data-zimno]"), najn = Math.min(...H);
      odtwarzacz(host, s, klucz, s.czas || 15000, t => { const u = s.zimno ? .5 : ogranicz(t / .94), v = wys(u), p = na(u);
        if (s.zimno) { const poz = najn + (s.zimno - najn) * gladko(t / .85); let a = "", on = false; for (let i = 0; i <= n * 6; i++) { const q = i / n / 6, h = wys(q); if (h < poz) { a += `${on ? "L" : "M"}${X(q).toFixed(1)} ${Y(h).toFixed(1)}`; on = true; } else if (on) { a += `V${Y(poz).toFixed(1)}`; on = false; } } z.setAttribute("d", a ? s.dno.map(([a0, b0]) => { const P = []; for (let q = a0; q <= b0; q += .01) if (wys(q) < poz) P.push([X(q), Y(wys(q))]); return P.length > 1 ? `M${P[0][0]} ${Y(poz)}L${P.map(e => e.map(k => k.toFixed(1)).join(" ")).join("L")}L${P[P.length - 1][0]} ${Y(poz)}Z` : ""; }).join("") : ""); g.style.display = "none"; }
        else { g.setAttribute("transform", `translate(${X(u).toFixed(1)} ${Y(v).toFixed(1)})`); w.textContent = `${v.toFixed(s.dz ?? 0).replace(".", ",").replace("-", "−")} m n.p.m.`; }
        const k = Math.max(2, Math.round(u * 160)), za = Array.from({ length: k + 1 }, (_, i) => na(u * i / k));
        rys([L(s.lin, { c: "#fff", w: 7, o: .8 }), L(s.lin, { c, w: 3, o: s.zimno ? .9 : .45 }), ...(s.zimno ? [] : [L(za, { c, w: 5, o: 1 })]), ...(s.pkt || []).filter(q => q[2] !== 0).map(([q, l]) => P(na(q), { c: "#1f2d3a", r: 4.5, s: 1.8, o: 1, ...(s.ma?.has(l) ? {} : { l, lo: 1 }) })), ...(s.zimno ? [] : [P(p, ik ? { ik } : { c, r: 8, s: 2.6, o: 1 })])]); },
      t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },
    /* ---------- miara: śnieg przy drzwiach i człowieku albo słupek rtęci; miasta po kolei, zaznaczone też na mapie. d: [[lon, lat, wartość, nazwa, zdanie], …] ---------- */
    miara(host, s, klucz) {
      const Z = s.d, mroz = s.rodzaj === "mroz", plan = planScen(Z.map(() => s.tempo || 2600)), c = s.c || "#2f6f9f", dol = 138, sk = s.sk || .42, T0 = 26, st = v => T0 + v * 2.7;
      host.insertAdjacentHTML("beforeend", `<div class="op-sg op-mia" role="img" aria-label="${esc(s.alt || (mroz ? "Termometr" : "Wysokość śniegu przy drzwiach domu"))}"><svg viewBox="0 0 360 148" aria-hidden="true">${mroz
        ? `<rect width="360" height="148" fill="#e9f1f8"/><rect x="92" y="10" width="22" height="122" rx="11" fill="#fff" stroke="#8ba0b4" stroke-width="1.6"/><circle cx="103" cy="132" r="13" fill="#2f6fc0"/><rect data-s x="98" width="10" rx="4" fill="#2f6fc0"/>${[0, 10, 20, 30, 40].map(q => `<line x1="117" x2="${q % 20 ? 124 : 129}" y1="${st(q)}" y2="${st(q)}" stroke="#5b7084" stroke-width="1.2"/><text x="134" y="${st(q) + 4}" font-size="11.5">${q ? "−" + q : 0}°</text>`).join("")}<text data-w x="250" y="80" text-anchor="middle" font-size="42" font-weight="700" style="fill:#1f4e9c"></text><text data-n x="250" y="108" text-anchor="middle" font-size="17"></text>`
        : `<rect width="360" height="148" fill="#dfe9f1"/><path d="M0 38h132v${dol - 38}H0z" fill="#c9a77d"/><path d="M0 38h132M0 55h132M0 72h132M0 89h132M0 106h132M0 123h132" stroke="#a8865d" stroke-width="1.4"/><path d="M-6 40 L60 6 L146 40Z" fill="#6b4a36"/><rect x="72" y="${dol - 200 * sk}" width="38" height="${200 * sk}" fill="#5a3a28"/><rect x="76" y="${dol - 200 * sk + 4}" width="30" height="${200 * sk - 4}" fill="#7a5038"/><circle cx="101" cy="${dol - 88 * sk}" r="1.8" fill="#e9c46a"/><g transform="translate(182 ${dol}) scale(${sk})" fill="#33475a"><circle cx="0" cy="-160" r="15"/><path d="M-22 -140h44q8 0 8 10v62h-14v68h-13v-62h-6v62h-13v-68h-14v-62q0-10 8-10z"/></g><g transform="translate(236 ${dol}) scale(${sk})"><path d="M0-28q0-34 30-38l34-6 34-52q4-6 12-6h70q8 0 14 7l32 48 14 5q8 3 8 12v34z" fill="#a8402f"/><path d="M78-76l24-38h32v38zM144-114h36l24 38h-60z" fill="#d7e6ef"/><circle cx="54" cy="-26" r="26" fill="#2b2b2b"/><circle cx="194" cy="-26" r="26" fill="#2b2b2b"/></g><rect y="${dol}" width="360" height="12" fill="#8c9a90"/><path data-s fill="#fff" stroke="#b7cbdb" stroke-width="1.2" opacity=".93"/><text data-w x="352" y="26" text-anchor="end" font-size="26" font-weight="700" style="fill:#1f4e73"></text><text data-n x="352" y="44" text-anchor="end" font-size="14"></text>`}</svg></div>`);
      const S = host.querySelector("[data-s]"), w = host.querySelector("[data-w]"), nn = host.querySelector("[data-n]"), platki = s.pada ? zadymka(s.pada) : null;
      odtwarzacz(host, { postoj: 3200, ...s }, klucz, plan.czas, t => { const { i, q } = plan.stan(t), a = i ? Z[i - 1][2] : 0, v = a + (Z[i][2] - a) * gladko(q / .42);
        if (mroz) { S.setAttribute("y", st(v)); S.setAttribute("height", Math.max(0, 128 - st(v))); w.textContent = "−" + v.toFixed(1).replace(".", ",") + "°"; }
        else { const y = dol - v * sk; S.setAttribute("d", `M0 ${y}q30-5 60 0t60 0 60 0 60 0 60 0 60 0V148H0Z`); w.textContent = Math.round(v) + " cm"; }
        nn.textContent = Z[i][3];
        rys(Z.map((z, j) => P([z[0], z[1]], { c: j === i ? c : "#7f96a8", r: j === i ? 9 : 5, s: 2, o: j <= i ? 1 : .45, l: j <= i ? `${z[3]} ${mroz ? "−" + String(z[2]).replace(".", ",") + "°" : z[2] + " cm"}` : z[3], lo: j <= i ? 1 : .5 }))); },
      t => { const z = Z[plan.stan(t).i]; return `<span><b>${esc(z[3])}</b> ${esc(z[4] || (mroz ? `${String(z[2]).replace(".", ",")} stopnia mrozu` : `${z[2]} cm śniegu`))}</span>`; }, platki);
    },
    /* ---------- przejazd: kamera jedzie za pojazdem, pochyl: 0 patrzy prosto z góry (np. na dawną mapę). linia: [[lon, lat], …] albo plik ---------- */
    async przejazd(host, s, klucz) {
      const my = nr, R = Array.isArray(s.linia) ? s.linia : (await json(s.linia))?.[s.czesc]; if (my !== nr || !host.isConnected || !R) return;
      const ko = Math.cos(R[0][1] * Math.PI / 180), d = [0]; for (let i = 1; i < R.length; i++) d.push(d[i - 1] + Math.hypot((R[i][0] - R[i - 1][0]) * ko, R[i][1] - R[i - 1][1]));
      const D = d[d.length - 1], na = u => { const g = ogranicz(u) * D; let a = 0, b = d.length - 1; while (b - a > 1) { const m = a + b >> 1; d[m] <= g ? a = m : b = m; } const q = (g - d[a]) / (d[b] - d[a] || 1); return [0, 1].map(j => R[a][j] + (R[b][j] - R[a][j]) * q); };
      const wyg = s.wyg || .035, kier = u => { const a = na(u - wyg * .4), b = na(u + wyg); return Math.atan2((b[0] - a[0]) * ko, b[1] - a[1]) * 180 / Math.PI; }, ik = s.ikona ? ikona(s.ikona, s.c || "#c0392b") : null;
      let za = true; const pusc = e => { if (e.originalEvent) za = false; }; for (const z of ["dragstart", "zoomstart", "rotatestart"]) map.on(z, pusc); znaczniki.push({ remove() { for (const z of ["dragstart", "zoomstart", "rotatestart"]) map.off(z, pusc); } });
      odtwarzacz(host, s, klucz, s.czas || 26000, t => { const p = na(t), n = d.findLastIndex(x => x <= t * D), prz = [...R.slice(0, n + 1), p];
        rys([L(R, { c: "#fff", w: 7, o: .75 }), L(R, { c: s.c || "#c0392b", w: 3, o: .6 }), ...(prz.length > 1 ? [L(prz, { c: s.c || "#c0392b", w: 6, o: 1 })] : []), ...(s.pkt || []).map(([x, y, l]) => P([x, y], { c: "#1f2d3a", r: 5, s: 2, o: 1, ...podp(l), lo: 1 })), P(p, ik ? { ik, is: 1.15 } : { c: s.c || "#c0392b", r: 9, s: 3, o: 1 })]);
        if (!za || t === 0 || bezRuchu()) return; const w = dolem(), dol = w ? Math.max(0, innerHeight - (host.closest(".op-card")?.getBoundingClientRect().top || innerHeight)) : 0, lewo = w ? 0 : host.closest(".op-card")?.getBoundingClientRect().right || 0; sledzi = true;
        map.jumpTo({ center: p, bearing: s.pochyl === 0 ? 0 : kier(t), pitch: s.pochyl ?? 58, zoom: s.zoom || 14, padding: { top: w ? 40 : 120, bottom: dol, left: lewo, right: 0 } }); },
        t => `<span>${[...s.opis].reverse().find(q => t >= q[0])[1]}</span>`);
    },

    /* ---------- skosy: kamera leci od przejazdu do przejazdu, na zdjęciu z lotu ptaka rysują się tory, droga i łuk kąta, a w karcie ciężarówka przejeżdża przez tory pod tym samym kątem.
       d: [[lon, lat, oś torów, oś drogi, nazwa, zdanie], …]; osie w stopniach od wschodu przeciwnie do zegara ---------- */
    skosy(host, s, klucz) {
      const Z = s.d.map(q => { const r = ((q[3] - q[2]) % 180 + 180) % 180, k = Math.min(r, 180 - r); return { x: q[0], y: q[1], tor: q[2], dr: r > 90 ? r - 180 : r, k, n: q[4], o: q[5] }; }), plan = planScen(Z.map(() => s.tempo || 6200)), c = k => k < 30 ? "#e03131" : k < 45 ? "#f76707" : k < 60 ? "#f2b705" : "#37b24d", R = Math.PI / 180;
      const m = (z, kat, d) => [z.x + Math.cos(kat * R) * d / (111320 * Math.cos(z.y * R)), z.y + Math.sin(kat * R) * d / 111320];
      host.insertAdjacentHTML("beforeend", `<div class="op-sg" role="img" aria-label="${esc(s.alt || "Ciężarówka przejeżdża przez tory pod coraz ostrzejszym kątem")}"><svg viewBox="0 0 360 148" aria-hidden="true"><rect width="360" height="148" fill="#dfe8dc"/><g data-d><path d="M-420 0H420" stroke="#fff" stroke-width="34"/><path d="M-420 0H420" stroke="#8b9197" stroke-width="30"/><path d="M-420 0H420" stroke="#fff" stroke-width="1.6" stroke-dasharray="11 9"/></g><path d="M0 74H360" stroke="#7a5a3c" stroke-width="24" stroke-dasharray="4 8"/><path data-t d="M0 74H360" stroke="#e03131" stroke-width="30" opacity="0"/><path d="M0 66H360M0 82H360" stroke="#343a40" stroke-width="2.6"/><g data-a><rect x="-30" y="0" width="44" height="13" rx="2" fill="#f1f3f5" stroke="#343a40" stroke-width="1.4"/><rect x="16" y="0" width="15" height="13" rx="3" fill="#1864ab" stroke="#343a40" stroke-width="1.4"/></g><path data-l fill="none" stroke-width="5" stroke-linecap="round"/></svg></div>`);
      const g = q => host.querySelector(`[data-${q}]`), dr = g("d"), au = g("a"), tr = g("t"), lu = g("l"); let byl = -1, za = true;
      const pusc = e => { if (e.originalEvent) za = false; }; for (const z of ["dragstart", "zoomstart"]) map.on(z, pusc); znaczniki.push({ remove() { for (const z of ["dragstart", "zoomstart"]) map.off(z, pusc); } });
      odtwarzacz(host, { postoj: 3000, zwloka: 900, ...s }, klucz, plan.czas, t => {
        const { i, q } = plan.stan(t), z = Z[i], a = i ? Z[i - 1].k : 90, k = a + (z.k - a) * gladko(q / .22), u = -230 + 460 * ogranicz((q - .3) / .62), sn = Math.sin(k * R), cs = Math.cos(k * R);
        dr?.setAttribute("transform", `translate(180 74) rotate(${-k})`); au?.setAttribute("transform", `translate(180 74) rotate(${-k}) translate(${u} 1)`); tr?.setAttribute("opacity", Math.abs(u) * sn < 13 + 31 * sn + 7 * cs ? .55 : 0);
        lu?.setAttribute("d", `M234 74A54 54 0 0 0 ${180 + 54 * cs} ${74 - 54 * sn}`); lu?.setAttribute("stroke", c(k));
        const e = gladko((q - .16) / .2), f = Z.map((w, j) => P([w.x, w.y], { c: c(w.k), r: j === i ? 0 : 6, s: 2, o: j === i ? 0 : .95 }));
        if (e > 0) { const luk = Array.from({ length: 17 }, (_, j) => m(z, z.tor + z.dr * e * j / 16, 19)), d1 = 62;
          f.push(L([m(z, z.tor, d1), m(z, z.tor + 180, d1)], { c: "#1c1c1e", w: 8, o: .55 * e }), L([m(z, z.tor, d1), m(z, z.tor + 180, d1)], { c: "#fff", w: 4, o: e }), L([m(z, z.tor + z.dr, d1 * e), m(z, z.tor + z.dr + 180, d1 * e)], { c: "#1c1c1e", w: 8, o: .55 }), L([m(z, z.tor + z.dr, d1 * e), m(z, z.tor + z.dr + 180, d1 * e)], { c: c(z.k), w: 4.5, o: 1 }), L(luk, { c: c(z.k), w: 6, o: 1 }), P(m(z, z.tor + z.dr / 2, z.k < 30 ? 40 : 30), { c: "#1c1c1e", r: 0, s: 0, o: 0, l: `${Math.round(z.k)}°`, lo: e })); }
        rys(f);
        if (i === byl) return; byl = i; if (!za) return; const w = dolem(), dol = w ? Math.max(0, innerHeight - (host.closest?.(".op-card")?.getBoundingClientRect().top || innerHeight)) : 0, lewo = w ? 0 : host.closest?.(".op-card")?.getBoundingClientRect().right || 0; sledzi = true;
        window.Opowiesci?.wycinek?.([z.x, z.y]); // pod żywe zdjęcie podkłada nasz wycinek tego przejazdu
        const cel = { center: [z.x, z.y], zoom: s.zoom || (w ? 17 : 17.4), pitch: 0, bearing: 0, padding: { top: w ? 40 : 90, bottom: dol, left: lewo, right: 0 } }; if (bezRuchu() || !map.flyTo) map.jumpTo(cel); else map.flyTo({ ...cel, duration: 1500, essential: true });
      }, t => { const z = Z[plan.stan(t).i]; return `<span><b>${esc(z.n)}, ${Math.round(z.k)}°.</b> ${esc(z.o)}</span>`; });
    },

    /* ---------- symulacje w karcie ---------- */
    /* makieta: obrazy tego samego miejsca przenikają się po kolei. kadry: [[plik w img/brzeznica, opis], …] */
    kadry(host, s, klucz) {
      const n = s.kadry.length; host.insertAdjacentHTML("beforeend", `<div class="op-b3" role="img" aria-label="${esc(s.alt)}">${s.kadry.map(([u]) => `<img src="${plik(u)}?v=2" alt="" width="900" height="600" decoding="async">`).join("")}</div>`); const I = [...host.querySelectorAll(".op-b3 img")]; let b = -1;
      odtwarzacz(host, { zwloka: 900, postoj: 3200, ...s }, klucz, s.czas || (n - 1) * 3400, t => { const k = Math.min(n - 1, Math.floor(t * (n - 1) + .001)); if (k === b) return; b = k; I.forEach((x, i) => x.classList.toggle("op-kt", i <= k)); }, t => `<span>${s.kadry[Math.min(n - 1, Math.floor(t * (n - 1) + .001))][1]}</span>`, undefined, t => metaCzas(s.datyKadrow?.[Math.min(n - 1, Math.floor(t * (n - 1) + .001))]));
    },
    /* ---------- klatki: ta sama mapa gmin w kilku odsłonach. k: [[etykieta, opis, { ms, mina }], …]; lata: etykiety są datami (pokazuje je Strażnik czasu); fala: kolory zmieniają się też w trakcie sceny.
       obraz(): obietnica { gminy: [kody], kolor(gmina, scena, q) → kolor, obiekty(scena, q) → [linie i punkty], etykieta(scena, q) → napis zamiast etykiety }. Dane liczy opowieść. ---------- */
    async klatki(host, s, klucz) {
      const my = nr, o = await s.obraz({ L, P }).catch(() => null); if (my !== nr || !host.isConnected || !o) return;
      const K = s.k, plan = planScen(K.map(q => q[2]?.ms || s.ms || 3200)), ost = new Map(); let scena = -1;
      const nap = e => String(o.etykieta?.(e.i, e.q) ?? K[e.i][0]);
      odtwarzacz(host, s, klucz, plan.czas, t => { const { i, q } = plan.stan(t);
        if ((i !== scena || s.fala) && map.getSource("op-g")) for (const g of o.gminy) { const c = o.kolor(g, i, q) || "#e9ecef"; if (ost.get(g) !== c) { map.setFeatureState({ source: "op-g", id: g }, { c }); ost.set(g, c); } }
        if (i !== scena || o.ruch) rys(o.obiekty?.(i, q) || []); scena = i; },
      t => { const e = plan.stan(t); return `<span><b>${esc(nap(e))}</b> ${esc(K[e.i][1])}</span>`; }, undefined,
      t => { const e = plan.stan(t); return { rok: nap(e), mina: K[e.i][2]?.mina || s.mina || "curious" }; });
    },
    /* ---------- zalew: dawna mapa doliny, potem woda wypełnia ją do dzisiejszego brzegu, na końcu zostaje dzisiejsze zdjęcie.
       woda: plik data/opowiesci/zalew/<woda>.json (stopnie napełniania, schemat z mapgen/nowe/zalane/zalew.py); dawna: klucz mapy; k: trzy sceny [[etykieta, opis], …]; pkt: [[x, y, nazwa], …] dawnych wsi */
    async zalew(host, s, klucz) {
      const my = nr, S = await json(`data/opowiesci/zalew/${s.woda}.json?v=1`).catch(() => null); if (my !== nr || !host.isConnected || !S) return;
      const kafle = dawneKafle?.(s.dawna || "plwig100_1935"), n = S.length, plan = planScen([4200, 5200, 4600]); if (kafle) dodaj("op-s-dawna", kafle, { type: "raster", paint: { "raster-opacity": 1, "raster-fade-duration": 0 } });
      dodaj("op-s-woda", { type: "geojson", data: FC(S.map((c, i) => ({ type: "Feature", properties: { i }, geometry: { type: "MultiPolygon", coordinates: c } }))) }, { type: "fill", filter: ["==", ["get", "i"], -1], paint: { "fill-color": "#1f7fc4", "fill-opacity": .62 } });
      let stopien = -2, kryc = "", etap = -1;
      odtwarzacz(host, s, klucz, plan.czas, t => { const { i, q } = plan.stan(t), st = i ? i > 1 ? n - 1 : Math.min(n - 1, Math.floor(q * 1.15 * n)) : -1, z = i > 1 ? Math.round(ogranicz(q / .45) * 20) / 20 : 0;
        if (st !== stopien && map.getLayer("op-s-woda")) map.setFilter("op-s-woda", ["==", ["get", "i"], stopien = st]);
        if (kryc !== z && map.getLayer("op-s-woda")) { kryc = z; if (map.getLayer("op-s-dawna")) map.setPaintProperty("op-s-dawna", "raster-opacity", 1 - z); map.setPaintProperty("op-s-woda", "fill-opacity", .62 * (1 - z)); }
        const e = i > 1 || i && q > .55 ? 1 : 0; if (e !== etap) { etap = e; rys((s.pkt || []).map(([x, y, l]) => P([x, y], { c: e ? "#0b4a7a" : "#a3321f", r: 6, s: 2, o: 1, l, lo: 1 }))); }
      }, t => { const e = plan.stan(t); return `<span><b>${esc(s.k[e.i][0])}</b> ${esc(s.k[e.i][1])}</span>`; }, undefined, t => { const e = plan.stan(t); return { rok: String(s.k[e.i][0]), mina: s.k[e.i][2] || ["curious", "sad", "spokoj"][e.i] }; });
    },
    /* pytanie z odpowiedziami: odp [[przycisk, wynik], …] */
    quiz(host, s) { host.innerHTML = `<p class="op-so" aria-live="polite">${esc(s.py)}</p><div class="op-sb">${s.odp.map(([n], i) => `<button type="button" aria-pressed="false" data-o="${i}">${esc(n)}</button>`).join("")}</div>`;
      host.addEventListener("click", e => { const b = e.target.closest("[data-o]"); if (!b) return; host.querySelectorAll("[data-o]").forEach(x => x.setAttribute("aria-pressed", x === b)); host.querySelector(".op-so").innerHTML = s.odp[+b.dataset.o][1]; }); },
  };
  /* Mapa historyczna ma własne nazwy: na jej czas znikają dzisiejsze województwa, a przy flagach także państwa i miasta podpisane przez nas. */
  const flagi = new Map(); // wczytane flagi trzymamy, żeby przy zmianie sceny stały od razu
  let schowane = [];
  function podpisy(step) {
    for (const [id, f, v] of schowane) if (map.getLayer(id)) { map.setFilter(id, f); map.setLayoutProperty(id, "visibility", v); } schowane = []; if (!step) return;
    const s = [].concat(step.k?.sym || []).find(q => q.typ === "dzieje"), n = [...(s?.pkt || []).map(q => String(q[2] || "").replace(/ \d.*$/, "")), ...(s?.k || []).flatMap(q => q[2]?.flagi || []).map(q => String(q[0]).startsWith("@") ? sama(q[0]) : "")].filter(Boolean);
    for (const w of map.getStyle()?.layers || []) { if (w["source-layer"] !== "place" || !/^label_(state|country|city|town|village)/.test(w.id)) continue; const v = map.getLayoutProperty(w.id, "visibility") || "visible", f = map.getFilter(w.id) || null, kraj = /state|country/.test(w.id);
      if (kraj ? s || /state/.test(w.id) : n.length || s?.nazwy) { schowane.push([w.id, f, v]); if (kraj) map.setLayoutProperty(w.id, "visibility", "none"); else if (s?.nazwy) map.setLayoutProperty(w.id, "visibility", "none"); else map.setFilter(w.id, ["all", ...(f ? [f] : []), ["!", ["in", ["coalesce", ["get", "name:pl"], ["get", "name"], ""], ["literal", n]]]]); } }
  }
  function stop() {
    nr++; teren(0); znaczniki.forEach(m => m.remove()); znaczniki = []; podpisy(null); if (map.getLayer("op-fill")) map.setPaintProperty("op-fill", "fill-opacity", .92); straznik?.stop(); window.PLOTS_PODKLAD_ZNAK?.simulation(null); clearTimeout(zegar); cancelAnimationFrame(raf); raf = 0; klik = null; for (const id of [...WAR, "op-s-plan", ...dod]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-s", "op-s-plan", ...dod]) if (map.getSource(id)) map.removeSource(id); dod = [];
    if (sledzi) { sledzi = false; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); } // margines ze śledzenia popsułby następny kadr
  }
  function start(st, step, hosty, html) {
    stop(); if (st.mapaDziejow) { podpisy(step); if ([].concat(step.k?.sym || []).some(q => q.typ === "szlak") && map.getLayer("op-fill")) map.setPaintProperty("op-fill", "fill-opacity", .45); } const S = [].concat(step.k?.sym || []), z = S.findIndex((q, i) => hosty[i] && maCzas(q));
    // Strażnik jest w każdym gotowym kroku, także podczas asynchronicznego
    // ładowania animacji. Zegar animacji przejmuje wyświetlacz tylko z datą.
    const akcesorium=window.OPOWIESCI_CZAS_AKCESORIUM?.(st,step);
    let data = window.OPOWIESCI_CZAS_KROK?.(st, step);
    if(!data){
      const p=window.OPOWIESCI_PODKLADY?.narrationFor(step,html);
      if(p) data={rok:p.label || (p.today?"Dziś":p.from===p.to?p.from:`${p.from}–${p.to}`),mina:"curious",konflikt:false,akcesorium};
    }
    const czasBazowy = data || {bezDaty:true,mina:"curious",konflikt:false,akcesorium};
    straznik?.pokaz({...czasBazowy,spokojnie:!bezRuchu()});
    teren(step.k?.teren, step.k?.cien); if (!S.length) return;
    if (S.some(q => !["schemat", "kadry", "quiz"].includes(q.typ))) warstwy();
    const ma = new Set((step.k.x || []).map(p => p[2]));
    S.forEach((q, i) => { const h = hosty[i], s = { ...q, ma, kadr: step.k.view, straznik: i === z, akcesorium, czasBazowy }; const p = h && SYM[s.typ](h, s, `${st.id}/${step.title}/${i}`), my = nr; p?.then?.(() => { if (my === nr) po?.(); }); }); // po wczytaniu danych karta rośnie, więc trzeba ją zmierzyć jeszcze raz
  }
  return { start, stop, czas: d => straznik?.pokaz({ ...d, spokojnie: !bezRuchu() }), klik: () => klik?.(), typy: Object.keys(SYM), nowa: () => pamiec.clear() };
};
