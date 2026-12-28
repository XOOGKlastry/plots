/* Mapa drogowa i kolejowa: tabliczki z numerami jak na znakach, tablice z odległościami, schematy linii i przejazd trasą.
   Dane: data/drogi/numery.json i data/kolej/linie.json (OpenStreetMap, mapgen/nowe/dwudziesteosme). Krój tablic: Tablice (własny, Dz.U. 2019 poz. 2311). */
window.DROGI_NUMERY = (() => {
  "use strict";
  const KX = 111.32 * Math.cos(52 * Math.PI / 180), KY = 111.2;
  const RODZ = { A: ["Autostrada", "Autostrady", "#1f5fbf"], S: ["Droga ekspresowa", "Ekspresowe", "#c1121f"], D: ["Droga krajowa", "Krajowe", "#e5484d"], W: ["Droga wojewódzka", "Wojewódzkie", "#f2b705"], E: ["Trasa europejska", "Trasy E", "#0a7d3c"] };
  const TOR = ["#1f3b73", "#a0622d", "#98a1a8"], TOR_N = ["z prądem", "bez prądu", "nieczynna"];
  const KRAJE = { "E 28": "Berlin – Gdańsk – Mińsk", "E 30": "Cork – Berlin – Warszawa – Moskwa – Omsk", "E 40": "Calais – Kraków – Kijów – Kazachstan", "E 65": "Malmö – Świnoujście – Praga – Grecja", "E 67": "Helsinki – Warszawa – Praga", "E 75": "Vardø w Norwegii – Łódź – Kreta", "E 77": "Psków – Gdańsk – Budapeszt" };
  let map, esc, app, Icons_, stan = { A: 1, S: 1, D: 1, W: 1, E: 1 }, dr = null, ko = null, wybrane = {}, jazda = null;
  const nf = (n, d = 0) => (+n).toLocaleString("pl-PL", { maximumFractionDigits: d }), odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
  const ic = n => window.Icons ? Icons.svg(n) : "", bezRuchu = () => document.body.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const tel = () => matchMedia("(max-width: 760px)").matches;
  /* Geometria: zapis różnicowy w 1e-5 stopnia; q to początek i koniec każdego kawałka głównej trasy w kilometrach. */
  function lin(r) { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) o.push([(x += r[i]) / 1e5, (y += r[i + 1]) / 1e5]); return o; }
  const d2 = (a, b) => Math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY);
  // Oś kilometrowa ma osobne odcinki głównego przebiegu (pozostałe geometrie to np. łącznice).
  // Nie interpolujemy pomiędzy końcem jednego odcinka a początkiem kolejnego.
  function trasa(o, G) {
    const T = [], pieces = [], gaps = [];
    for (let i = 0; i * 2 < o.q.length; i++) {
      const c = G[i], k0 = o.q[2 * i], k1 = o.q[2 * i + 1], S = [0];
      if (!c?.length) continue;
      for (let j = 1; j < c.length; j++) S.push(S[j - 1] + d2(c[j - 1], c[j]));
      const f = (k1 - k0) / (S.at(-1) || 1), P = c.map((p, j) => [p[0], p[1], j === c.length - 1 ? k1 : j === 0 ? k0 : k0 + S[j] * f]);
      const prev = T.at(-1);
      if (prev && (k0 > prev[2] || d2(prev, P[0]) > .01)) gaps.push([prev[2], k0]);
      pieces.push(P); T.push(...P);
    }
    T.pieces = pieces; T.gaps = gaps; return T;
  }
  const odcinek = (T, k) => (T.pieces || [T]).find(P => k >= P[0][2] && k <= P.at(-1)[2]);
  function wKm(T, k) {
    if (!T.length || !Number.isFinite(k)) return null;
    if (k <= T[0][2]) return T[0];
    if (k >= T.at(-1)[2]) return T.at(-1);
    const P = odcinek(T, k); if (!P) return null;
    let a = 0, b = P.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; P[m][2] <= k ? a = m : b = m; }
    const p = P[a], q = P[b], f = (k - p[2]) / (q[2] - p[2] || 1);
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, k];
  }
  // Najbliższy istniejący punkt tylko dla startowego kadru i automatycznych etykiet.
  function bliskiKm(T, k) {
    const p = wKm(T, k); if (p) return p;
    return T.pieces.flatMap(P => [P[0], P.at(-1)]).reduce((a, b) => !a || Math.abs(b[2] - k) < Math.abs(a[2] - k) ? b : a, null);
  }
  const przerwa = (T, a, b) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    return T.gaps.some(([x, y]) => lo < y && hi > x);
  };
  const osDlugosc = (o, T) => T.gaps.length ? `${nf(o.km)} km osi (z przerwami)` : `${nf(o.km)} km`;
  const przerwaOpis = o => o.k === "A" && o.r === "A2" ? "Przerwa w geometrii A2 (w Warszawie przebieg kontynuuje S2)" : "Przerwa w geometrii trasy";
  function najblizej(c, x, y) {
    if (c.pieces) return c.pieces.reduce((a, P) => {const b = najblizej(P, x, y); return b[0] < a[0] ? b : a;}, [Infinity, 0]);
    let best = [Infinity, c[0]?.[2] || 0];
    for (let i = 1; i < c.length; i++) { const ax = (c[i - 1][0] - x) * KX, ay = (c[i - 1][1] - y) * KY, bx = (c[i][0] - x) * KX - ax, by = (c[i][1] - y) * KY - ay, t = Math.max(0, Math.min(1, -(ax * bx + ay * by) / (bx * bx + by * by || 1))), d = Math.hypot(ax + bx * t, ay + by * t); if (d < best[0]) best = [d, c[i][2] === undefined ? 0 : c[i - 1][2] + (c[i][2] - c[i - 1][2]) * t]; }
    return best;
  }
  const ramka = G => { let a = 180, b = 90, c = -180, d = -90; for (const l of G) for (const p of l) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; };
  const pobierz = u => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const drogi = () => dr ||= pobierz("data/drogi/numery.json?v=1").then(D => { D.forEach((o, i) => { o.i = i; o.G = o.g.map(lin); o.g = null; o.R = ramka(o.G); }); return D; }).catch(e => { dr = null; throw e; });
  const linie = () => ko ||= pobierz("data/kolej/linie.json?v=1").then(D => { D.l.forEach((o, i) => { o.i = i; o.z = o.g.map(q => q[0]); o.G = o.g.map(q => lin(q[1])); o.g = null; o.R = ramka(o.G); o.nr = o.m ? o.r : o.r || "wąskotorowa"; }); D.w = D.s.map(() => []); D.l.forEach(o => o.s.forEach(([j, k], p) => D.w[j].push([o.i, p, k]))); return D; }).catch(e => { ko = null; throw e; });
  const tr = o => o.T ||= trasa(o, o.G);

  /* Tabliczki: obrazki rozciągane pod napis (icon-text-fit). */
  const OBR = { "tab-A": ["#c1121f", "#fff"], "tab-D": ["#c1121f", "#fff"], "tab-W": ["#ffcf1f", "#111"], "tab-E": ["#0a7d3c", "#fff"], "tab-K": ["#1f3b73", "#fff"], "tab-K1": ["#a0622d", "#fff"], "tab-K2": ["#98a1a8", "#fff"], "tab-ST": ["#1f3b73", "#1f3b73"] };
  function obrazki(m) { for (const [id, [tlo, ob]] of Object.entries(OBR)) { if (m.hasImage(id)) continue; const w = 48, h = 40, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), pr = (q, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(q, q, w - 2 * q, h - 2 * q, r); x.fill(); };
    pr(0, 9, id === "tab-W" ? "#111" : tlo); if (id === "tab-W") pr(2.5, 7, tlo); else if (ob !== tlo) { pr(2.5, 7, ob); pr(5, 5.5, tlo); }
    m.addImage(id, x.getImageData(0, 0, w, h), { pixelRatio: 2, stretchX: [[16, 32]], stretchY: [[14, 26]], content: [9, 8, 39, 32] }); } }
  const ND = ["Tablice Medium"], NB = ["Barlow Semi Condensed SemiBold"];
  const tab = (id, s, filter, tlo, kol, op) => ({ id, type: "symbol", source: s, filter, noClick: true, ...(op.minzoom ? { minzoom: op.minzoom } : {}), layout: { "symbol-placement": "line", "symbol-spacing": op.co || 260, "text-field": ["get", "r"], "text-font": op.font || ND, "text-size": op.roz || 12.5, "icon-image": tlo, "icon-text-fit": "both", "icon-text-fit-padding": op.pad || [1, 3, 1, 3], "text-rotation-alignment": "viewport", "icon-rotation-alignment": "viewport", "text-pitch-alignment": "viewport", "text-padding": op.od || 14, "text-keep-upright": false, "symbol-sort-key": op.kl || 0 }, paint: { "text-color": kol } });
  const szer = (a, b, c) => ["interpolate", ["linear"], ["zoom"], 5, a, 9, b, 14, c];
  const widoczne = k => k.filter(q => stan[q]), wRodz = (...k) => ["in", ["get", "k"], ["literal", widoczne(k)]];
  const wyb = id => ["==", ["get", "i"], wybrane[id] ?? -1];

  const htab = (o, kl = "") => { const k = o.k || "K"; return `<span class="dn-tab dn-${k} ${kl}">${esc(o.r)}</span>`; };
  const hlin = (o, kl = "") => `<span class="dn-tab dn-K${o.x > 50 ? " dn-K2" : ""} ${kl}">${o.w ? "wąsk." : esc(o.r)}</span>`;
  const co = (html, zr) => app.showInfo(`<div class="en-card dn-karta">${html}<p><small class="muted">Źródło: ${esc(zr)}</small></p></div>`);

  /* Karta drogi */
  function dalej(o, k, wprzod) { // tablica z odległościami: najbliższe miasto, większe miasta, koniec trasy
    const L = o.t.filter(q => wprzod ? q[1] > k + .7 : q[1] < k - .7).map(q => [q[0], Math.abs(q[1] - k), q[2], q[1]]).sort((a, b) => a[1] - b[1]), w = [];
    const dod = q => { if (q && !w.some(z => z[0] === q[0])) w.push(q); };
    dod(L[0]); dod(L.find(q => q[2] <= 1 && q !== L[0])); dod(L.find(q => q[2] === 0 && !w.includes(q)));
    const kon = wprzod ? [o.b, o.km - k, 1, o.km] : [o.a, k, 1, 0]; if (kon[1] > 1.5 && !w.some(z => z[0] === kon[0])) w.push(kon); if (w.length < 3) dod(L[1]);
    return w.sort((a, b) => a[1] - b[1]).slice(0, 4); }
  function tablica(o, k, wprzod) {
    const w = dalej(o, k, wprzod); if (!w.length) return "";
    const T = tr(o), a = wKm(T, k), P = odcinek(T, k); if (!a || !P) return "";
    const kier = wprzod ? 1 : -1;
    let b = wKm(P, Math.max(P[0][2], Math.min(P.at(-1)[2], k + kier * 6))), odw = 1;
    if (b[0] === a[0] && b[1] === a[1]) { b = wKm(P, Math.max(P[0][2], Math.min(P.at(-1)[2], k - kier * 6))); odw = -1; }
    const az = Math.atan2((b[0] - a[0]) * KX * odw, (b[1] - a[1]) * KY * odw) * 180 / Math.PI;
    return `<div class="dn-tablica dn-t${o.k}" role="group" aria-label="Kierunek ${esc(w[w.length - 1][0])}"><div class="dn-tg"><svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${Math.round(az)}deg)"><path d="M12 2.5 5 10h4.6v11.5h4.8V10H19Z" fill="currentColor"/></svg>${htab(o)}</div>${w.map(q => `<button type="button" data-dn-km="${o.i}|${q[3]}"${wKm(T, q[3]) ? "" : " disabled"}><span>${esc(q[0])}</span><b${przerwa(T, k, q[3]) ? ' title="Odległość nieznana: przerwa w danych"' : ""}>${przerwa(T, k, q[3]) ? "—" : nf(Math.max(1, Math.round(q[1])))}</b></button>`).join("")}</div>`;
  }
  function lista(o, L, co_) { const T = tr(o); return L.map(q => `<button type="button" class="dn-ls" data-dn-km="${o.i}|${q[1]}"${wKm(T,q[1]) ? "" : " disabled"}><span>${esc(q[0])}</span><small>${co_}${przerwa(T,0,q[1]) ? "oś " : ""}${nf(q[1])} km</small></button>`).join(""); }
  function opisNr(o) { const n = +o.r.replace(/\D/g, "");
    if (o.k === "E") return (KRAJE[o.r] ? `<p>Cała trasa: ${esc(KRAJE[o.r])}.</p>` : "") + `<p>${n < 100 ? (n % 2 ? "Numer nieparzysty: trasa biegnie z północy na południe." : "Numer parzysty: trasa biegnie z zachodu na wschód.") : "Trzy cyfry oznaczają krótszą trasę, która łączy główne."}</p>`;
    if (o.k === "W") return "<p>Trzy cyfry na żółtym tle to droga wojewódzka. Dba o nią samorząd województwa.</p>";
    if (o.k === "D") return "<p>Jedna albo dwie cyfry na czerwonym tle to droga krajowa.</p>";
    return ""; }
  async function kartaDrogi(i, ll) {
    const D = await drogi(), o = D[i], T = tr(o); wybierz("numery", i);
    let k = bliskiKm(T, o.km / 2)[2], odKliku = false; if (ll) { const n = najblizej(T, ...ll); if (n[0] < 6) { k = n[1]; odKliku = true; } }
    const razem = ll ? D.filter(q => q !== o && ll[0] > q.R[0] - .006 && ll[0] < q.R[2] + .006 && ll[1] > q.R[1] - .004 && ll[1] < q.R[3] + .004 && q.G.some(l => najblizej(l, ...ll)[0] < .12)) : [];
    const mi = o.t.filter(q => q[2] < 3).length;
    co(`<div class="dn-gl">${htab(o, "dn-duza")}<div><b>${RODZ[o.k][0]}</b><span>${esc(o.a)} – ${esc(o.b)}</span></div></div>
      ${razem.length ? `<div class="dn-obok"><span>Tędy biegnie też</span>${razem.slice(0, 6).map(q => `<button type="button" data-dn-dr="${q.i}" aria-label="${esc(RODZ[q.k][0] + " " + q.r)}">${htab(q)}</button>`).join("")}</div>` : ""}
      <div class="dn-tablice">${tablica(o, k, false)}${tablica(o, k, true)}</div>
      <p>${odKliku ? "Kilometry liczone z geometrii od klikniętego odcinka." : "Kilometry od odcinka najbliższego połowie osi trasy."} ${T.gaps.length ? "Kreska zamiast odległości oznacza przerwę w przebiegu na tej mapie; pozycje osi są orientacyjne." : ""}</p>
      <p>Długość odwzorowanych odcinków: <b>${nf(o.dl, o.dl < 20 ? 1 : 0)} km</b>${T.gaps.length ? ". " + przerwaOpis(o) + ". Nie rysujemy brakujących połączeń" : ""}.</p>${opisNr(o)}
      <div class="dn-prz"><button type="button" class="dn-jedz" data-dn-jedz="d|${o.i}">${ic("play")}Jedź tą drogą</button><button type="button" data-dn-cala="d|${o.i}">${ic("poland")}Cała droga</button></div>
      ${o.w?.length ? `<details><summary>Węzły (${o.w.length})</summary><div class="dn-lista">${lista(o, o.w, "")}</div></details>` : ""}
      ${o.t.length ? `<details><summary>${mi ? `Miasta przy trasie (${mi})` : "Miejscowości przy trasie"}</summary><div class="dn-lista">${lista(o, mi ? o.t.filter(q => q[2] < 3) : o.t, "")}</div></details>` : ""}`, "© autorzy OpenStreetMap, stan z października 2026 r.; długości liczone z mapy");
    return o; }

  /* Karta linii kolejowej i stacji */
  const nazwaLin = o => o.w ? o.n : o.m ? `Metro ${o.r}` : `Linia kolejowa nr ${o.r}`;
  async function kartaLinii(i, ll) {
    const D = await linie(), o = D.l[i]; wybierz("linie", i); const T = tr(o), k = ll ? najblizej(T, ...ll)[1] : -1;
    let tu = -1; if (ll) o.s.forEach(([, q], p) => { if (tu < 0 || Math.abs(q - k) < Math.abs(o.s[tu][1] - k)) tu = p; });
    const st = o.s.map(([j, q], p) => { const s = D.s[j], inne = [...new Set(D.w[j].map(z => z[0]))].filter(z => z !== i).map(z => D.l[z]).filter(z => !z.w).slice(0, 5);
      return `<li class="dn-s${s[3]}${p === tu ? " tu" : ""}"><button type="button" data-dn-st="${j}"><span>${esc(s[0])}</span>${inne.length ? `<em>${inne.map(z => esc(z.r)).join(", ")}</em>` : ""}<small>${przerwa(T, 0, q) ? "oś " : ""}${nf(q, q < 10 ? 1 : 0)} km</small></button></li>`; }).join("");
    co(`<div class="dn-gl">${hlin(o, "dn-duza")}<div><b>${esc(nazwaLin(o))}</b><span>${esc(o.w ? "kolej wąskotorowa" : o.n || (o.s.length ? `${D.s[o.s[0][0]][0]} – ${D.s[o.s[o.s.length - 1][0]][0]}` : "łącznica"))}</span></div></div>
      <div class="dn-fakty"><span><b>${nf(o.km, o.km < 20 ? 1 : 0)}</b> km${T.gaps.length ? " osi (z przerwami)" : ""}</span>${o.v ? `<span><b>${o.v}</b> km/h najszybciej</span>` : ""}<span><b>${o.x > 90 ? "nieczynna" : o.e > 95 ? "cała" : o.e < 3 ? "bez" : o.e + "%"}</b>${o.x > 90 ? "" : o.e > 95 ? " pod prądem" : o.e < 3 ? " prądu" : " pod prądem"}</span>${o.sz ? `<span>rozstaw <b>${esc(o.sz.split(";").pop())}</b> mm</span>` : ""}</div>
      <div class="dn-prz"><button type="button" class="dn-jedz" data-dn-jedz="k|${o.i}">${ic("play")}Jedź tą linią</button><button type="button" data-dn-cala="k|${o.i}">${ic("poland")}Cała linia</button></div>
      ${st ? `<h3>Stacje i przystanki przy linii</h3><ol class="dn-schemat${o.x > 50 ? " nie" : o.e < 50 ? " bez" : ""}">${st}</ol><p class="muted small">Mały numer obok nazwy to inna linia, która tam dochodzi.${T.gaps.length ? " Kilometry osi zawierają przerwy w geometrii; nie są pomiarem odległości po torach." : ""}</p>` : ""}`, "© autorzy OpenStreetMap, stan z października 2026 r.; długości liczone z mapy");
    document.querySelector("#card .dn-schemat .tu")?.scrollIntoView?.({ block: "nearest" });
    return o; }
  const ROD_ST = ["stacja", "przystanek", "posterunek ruchu"];
  async function kartaStacji(j, lec) {
    const D = await linie(), s = D.s[j], L = D.w[j].map(([i, p, k]) => [D.l[i], p, k]).sort((a, b) => b[0].km - a[0].km);
    if (lec) map.flyTo({ center: [s[1], s[2]], zoom: Math.max(map.getZoom(), 12.5), speed: 1.7 });
    const sas = L.slice(0, 6).map(([o, p, k]) => { const w = d => { for (let q = p + d; o.s[q]; q += d) if (D.s[o.s[q][0]][3] < 2) return o.s[q]; return null; }, a = w(-1), b = w(1), g = (z, st) => z ? `<button type="button" data-dn-st="${z[0]}">${st < 0 ? "‹ " : ""}${esc(D.s[z[0]][0])}${st > 0 ? "&nbsp;›" : ""}<small>${przerwa(tr(o), z[1], k) ? "—" : nf(Math.abs(z[1] - k), 1) + " km"}</small></button>` : `<i>koniec</i>`;
      if (!a && !b) return "";
      return `<div class="dn-sas"><button type="button" data-dn-li="${o.i}" aria-label="${esc(nazwaLin(o))}">${hlin(o)}</button>${g(a, -1)}${g(b, 1)}</div>`; }).join("");
    co(`<div class="dn-peron"><b>${esc(s[0])}</b></div><p class="gs-st"><i style="background:#1f3b73"></i>${ROD_ST[s[3]]}${s[4] ? `, skrót kolejowy ${esc(s[4])}` : ""}</p>
      <p>${L.length > 1 ? `Schodzi się tu ${L.length} ${odm(L.length, "linia", "linie", "linii")}. Z lewej i z prawej są sąsiednie stacje.` : "Z lewej i z prawej są sąsiednie stacje."}</p>${sas}
      ${s[5] ? `<p><a href="https://pl.wikipedia.org/wiki/${encodeURIComponent(s[5].replace(/ /g, "_"))}" target="_blank" rel="noopener">Więcej w Wikipedii</a></p>` : ""}${app.navButtons({ lat: s[2], lon: s[1], adres: s[0] })}<section id="omObiekt" hidden></section>`, "© autorzy OpenStreetMap");
    window.OpowiesciMiejsca?.obiekt(document.getElementById("omObiekt"), s[1], s[2], "linie"); }

  function wybierz(id, i) { wybrane[id] = i; for (const l of ["sel", "selo"]) if (map.getLayer(`x-${id}-${l}`)) map.setFilter(`x-${id}-${l}`, ["all", ["==", ["geometry-type"], "LineString"], wyb(id)]); }
  function cala(o) { if (tel()) app.snap("peek"); app.frame(o.R, 13, { duration: bezRuchu() ? 1 : 1200 }); }

  /* Przejazd: kamera jedzie trasą, na dole tablica z następnym miastem. */
  function stop() { if (!jazda) return; cancelAnimationFrame(jazda.raf); clearTimeout(jazda.end); jazda.m.remove(); jazda.h.remove(); jazda = null; document.body.classList.remove("dn-jedzie"); }
  async function jedz(typ, i) {
    stop(); const D = typ === "d" ? await drogi() : await linie(), o = typ === "d" ? D[i] : D.l[i]; if (bezRuchu()) { cala(o); return; }
    const T = tr(o); if (!T.length || !(o.km > 0)) { cala(o); return; } const P = typ === "d" ? (o.k === "W" ? o.t : o.t.filter(q => q[2] < 3)) : o.s.map(([j, k]) => [D.s[j][0], k, D.s[j][3]]).filter(q => q[2] < 2), czas = Math.max(14, Math.min(60, 10 + o.km / 9)) * 1000, z = o.km > 250 ? 10.4 : o.km > 80 ? 11 : o.km > 25 ? 12 : 13.2;
    const el = document.createElement("div"); el.className = "dn-auto"; el.innerHTML = typ === "d" ? htab(o) : hlin(o); const m = new maplibregl.Marker({ element: el }).setLngLat(T[0].slice(0, 2)).addTo(map);
    const h = document.createElement("div"); h.className = `dn-hud dn-t${typ === "d" ? o.k : "K"}`; h.setAttribute("role", "status"); h.innerHTML = `<div class="dn-tg">${typ === "d" ? htab(o) : hlin(o)}<small></small></div><div class="dn-nast"></div><div class="dn-pas"><i></i></div><button type="button" class="dn-pauza" aria-label="Zatrzymaj na chwilę">${ic("pause")}</button><button type="button" class="dn-stop" aria-label="Zakończ przejazd">${ic("x")}</button>`; document.body.append(h); document.body.classList.add("dn-jedzie");
    if (tel()) app.snap("hidden");
    jazda = { m, h, raf: 0, end: 0, stoi: false }; const ja = jazda; let t0 = 0, t = 0, ost = "";
    h.querySelector(".dn-stop").onclick = () => { stop(); if (tel()) app.snap("half"); }; h.querySelector(".dn-pauza").onclick = e => { ja.stoi = !ja.stoi; t0 = 0; e.currentTarget.innerHTML = ic(ja.stoi ? "play" : "pause"); e.currentTarget.setAttribute("aria-label", ja.stoi ? "Jedź dalej" : "Zatrzymaj na chwilę"); };
    const pas = h.querySelector(".dn-pas i"), km = h.querySelector("small"), nast = h.querySelector(".dn-nast");
    const krok = now => { if (jazda !== ja) return; if (!ja.stoi) { if (t0) t += Math.min(100, now - t0); t0 = now; }
      const k = Math.min(1, t / czas) * o.km, p = wKm(T, k);
      el.style.visibility = p ? "" : "hidden";
      if (p) { m.setLngLat(p.slice(0, 2)); if (!ja.stoi) map.jumpTo({ center: p.slice(0, 2) }); }
      const L = P.filter(q => q[1] > k).slice(0, 3), s = p ? L.map(q => q[0]).join() : "przerwa";
      km.textContent = T.gaps.length ? `${nf(100 * k / o.km)}% osi trasy` : `${nf(k)} z ${nf(o.km)} km`;
      pas.style.width = `${100 * k / o.km}%`;
      if (s !== ost) { ost = s; nast.innerHTML = !p ? `<span>${przerwaOpis(o)}. Wznowienie na następnym odcinku.</span>` : L.length ? L.map(q => `<span>${esc(q[0])}<b data-k="${q[1]}"></b></span>`).join("") : `<span>Koniec trasy<b></b></span>`; }
      nast.querySelectorAll("b[data-k]").forEach(b => { b.textContent = przerwa(T,k,+b.dataset.k) ? "—" : nf(Math.max(1, Math.round(b.dataset.k - k))); });
      if (k >= o.km) { ja.end = setTimeout(() => { if (jazda === ja) stop(); }, 3500); return; } ja.raf = requestAnimationFrame(krok); };
    map.flyTo({ center: T[0].slice(0, 2), zoom: z, pitch: 0, bearing: 0, duration: 1400 }); setTimeout(() => { if (jazda === ja) ja.raf = requestAnimationFrame(krok); }, 1500); }

  /* Opowieści: linie z tabliczkami i tabliczki, które same jeżdżą po trasach. */
  const TAB = { A: "tab-A", S: "tab-A", D: "tab-D", W: "tab-W", E: "tab-E" };
  async function naTrasy(L, bezTab) { const F = []; for (const q of L) { const [t, r, kol, gr, tu] = q.split("|"), D = t === "d" ? await drogi() : (await linie()).l; for (const o of D.filter(z => r === "*" ? !z.w : /^[ASDWE]\*$/.test(r) ? z.k === r[0] : z.r === r)) { const wild = r.includes("*"), T = tr(o); F.push({ type: "Feature", geometry: { type: "MultiLineString", coordinates: o.G }, properties: { c: kol || (t === "d" ? RODZ[o.k][2] : o.x > 50 ? TOR[2] : o.e < 50 ? TOR[1] : TOR[0]), w: +gr || 4, ...(wild ? {} : { h: 1 }), t: t === "d" ? `<b>${RODZ[o.k][0]} ${o.r}</b><br>${o.a} – ${o.b}, ${nf(o.dl)} km odwzorowanych odcinków` : `<b>Linia nr ${o.r}</b><br>${o.n}, ${osDlugosc(o,T)}` } });
      if (!T.length || bezTab?.includes?.(`${t}|${o.r}`) || (wild && !("ASE".includes(o.k) && o.km > 110))) continue; /* tabliczka z numerem w stałym miejscu trasy, starsze drogi obok autostrad w innym niż one */
      for (const u of tu ? tu.split(";") : wild ? [.5] : o.k === "D" ? [.4, .85] : [.22, .68]) F.push({ type: "Feature", geometry: { type: "Point", coordinates: tu ? u.split(" ").map(Number) : bliskiKm(T, T.at(-1)[2] * u).slice(0, 2) }, properties: { r: 0, nr: o.r, tab: t === "d" ? TAB[o.k] : o.x > 50 ? "tab-K2" : o.e < 50 ? "tab-K1" : "tab-K" } }); } } return F; }
  let RU = null;
  async function ruch(L) { if (RU) { cancelAnimationFrame(RU.raf); RU.m.forEach(q => q.mk.remove()); RU = null; } if (!L?.length || bezRuchu()) return; const ja = RU = { raf: 0, m: [], stoi: false }, mp = window.PLOTS.map;
    const O = await Promise.all(L.map(async q => { const [t, r] = q.split("|"), D = t === "d" ? await drogi() : (await linie()).l; return [t, D.find(z => z.r === r)]; })); if (RU !== ja) return;
    const naj = Math.max(...O.map(q => q[1]?.km || 0)), v = naj / 20000; for (const [t, o] of O) { if (!o || !(o.km > 0)) continue; const el = document.createElement("button"); el.type = "button"; el.className = "dn-auto dn-jezdzi"; el.setAttribute("aria-label", `${o.r}: zatrzymaj albo puść ruch`); el.innerHTML = `<span class="dn-tab dn-${t === "d" ? o.k : "K"}">${o.r}</span>`; el.onclick = e => { e.stopPropagation(); ja.stoi = !ja.stoi; };
      const T = tr(o); if (!T.length) continue; ja.m.push({ o, T, el, mk: new maplibregl.Marker({ element: el }).setLngLat(T[0].slice(0, 2)).addTo(mp) }); }
    let p = 0, t = 0; const krok = now => { if (RU !== ja) return; if (p && !ja.stoi) t += Math.min(60, now - p); p = now; for (const [i, q] of ja.m.entries()) { const d = (t * v + i * .43 * q.o.km) % (2 * q.o.km), z = wKm(q.T, d < q.o.km ? d : 2 * q.o.km - d); q.el.style.visibility = z ? "" : "hidden"; if (z) q.mk.setLngLat(z.slice(0, 2)); } ja.raf = requestAnimationFrame(krok); }; ja.raf = requestAnimationFrame(krok); }

  function klik(e) { const b = e.target.closest?.("[data-dn-km],[data-dn-dr],[data-dn-li],[data-dn-st],[data-dn-jedz],[data-dn-cala]"); if (!b) return; const d = b.dataset;
    if (d.dnKm) { const [i, k] = d.dnKm.split("|").map(Number); drogi().then(D => { const z = wKm(tr(D[i]), k); if (!z) return; const p = z.slice(0, 2); map.flyTo({ center: p, zoom: Math.max(map.getZoom(), 11.5), speed: 1.7 }); kartaDrogi(i, p); }); }
    else if (d.dnDr) drogi().then(D => kartaDrogi(+d.dnDr, map.getZoom() > 9 && b.closest("#card") ? map.getCenter().toArray() : null).then(o => { if (!b.closest("#card")) cala(o); }));
    else if (d.dnLi) linie().then(() => kartaLinii(+d.dnLi).then(o => { if (!b.closest("#card")) cala(o); }));
    else if (d.dnSt) kartaStacji(+d.dnSt, true);
    else if (d.dnJedz) { const [t, i] = d.dnJedz.split("|"); jedz(t, +i); }
    else if (d.dnCala) { const [t, i] = d.dnCala.split("|"); (t === "d" ? drogi() : linie()).then(D => cala((t === "d" ? D : D.l)[+i])); } }

  /* Szukanie w panelu warstwy */
  const uprosc = s => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function szukajka(leg, id) { const we = leg.querySelector(".dn-szukaj input"), wy = leg.querySelector(".dn-wyniki"), pok = async () => {
      const q = uprosc(we.value.trim()); if (id === "numery") { const D = await drogi(), n = q.replace(/\s|^dk|^dw/g, ""); const L = !n ? D.filter(o => "ASE".includes(o.k)) : D.filter(o => { const r = o.r.toLowerCase().replace(/\s/g, ""); return r === n || r.replace(/^[a-z]/, "") === n || (n.length > 1 && r.startsWith(n)) || (n.length > 3 && o.t.some(z => uprosc(z[0]).startsWith(n)) && o.k !== "W"); }).slice(0, 40);
        wy.innerHTML = L.length ? L.map(o => `<button type="button" data-dn-dr="${o.i}" title="${esc(`${o.a} – ${o.b}`)}" aria-label="${esc(`${RODZ[o.k][0]} ${o.r}, ${o.a} – ${o.b}`)}">${htab(o)}</button>`).join("") : "<small>Nie ma takiego numeru. Wpisz na przykład A1, 7, E 75 albo nazwę miasta.</small>"; }
      else { const D = await linie(), n = q.replace(/^(linia|nr)\s*/g, ""), L = !n ? D.l.filter(o => +o.r > 0 && +o.r < 32 || o.m) : /^m?\d+$/.test(n) ? D.l.filter(o => o.r.toLowerCase() === n || (n.length > 1 && o.r.startsWith(n))).slice(0, 14) : [], S = n && !/^\d/.test(n) && n.length > 1 ? D.s.map((s, j) => [s, j]).filter(([s]) => uprosc(s[0]).startsWith(n) || (n.length > 3 && uprosc(s[0]).includes(" " + n))).sort((a, b) => a[0][3] - b[0][3] || D.w[b[1]].length - D.w[a[1]].length).slice(0, 8) : [];
        wy.innerHTML = L.map(o => `<button type="button" data-dn-li="${o.i}" title="${esc(o.n)}" aria-label="${esc(`${nazwaLin(o)} ${o.n}`)}">${hlin(o)}</button>`).join("") + S.map(([s, j]) => `<button type="button" class="dn-st" data-dn-st="${j}">${esc(s[0])}</button>`).join("") || "<small>Nic takiego nie ma. Wpisz numer linii albo początek nazwy stacji.</small>"; } };
    we.oninput = pok; pok().catch(() => {}); leg.querySelectorAll("[data-dn-r]").forEach(b => b.onclick = () => { const k = b.dataset.dnR; stan[k] = stan[k] ? 0 : 1; b.setAttribute("aria-pressed", String(!!stan[k])); filtry(); }); }
  let WZOR = null; const filtry = () => { for (const l of WZOR?.("x-numery") || []) if (l.filter && map.getLayer(l.id) && !/-selo?$/.test(l.id)) map.setFilter(l.id, l.filter); };

  function warstwy(H) {
    ({ map, esc } = H); app = window.PLOTS; document.addEventListener("click", klik);
    document.addEventListener("keydown", e => { if (e.key === "Escape") stop(); }); map.on("dragstart", stop); document.addEventListener("plots:selection", stop);
    const L = ["==", ["geometry-type"], "LineString"], PT = ["==", ["geometry-type"], "Point"], f = (...q) => ["all", L, ...q], kap = { "line-cap": "round", "line-join": "round" };
    const nr = s => { obrazki(map); return [
      { id: "x-numery-selo", type: "line", source: s, filter: f(wyb("numery")), layout: kap, paint: { "line-color": "#111827", "line-width": szer(6, 9, 15), "line-opacity": .85 }, noClick: true },
      { id: "x-numery-sel", type: "line", source: s, filter: f(wyb("numery")), layout: kap, paint: { "line-color": "#ffe066", "line-width": szer(4.4, 7, 12) }, noClick: true },
      { id: "x-numery-e", type: "line", source: s, filter: f(wRodz("E")), layout: kap, paint: { "line-color": RODZ.E[2], "line-width": szer(4, 7, 14), "line-opacity": .32 } },
      { id: "x-numery-w0", type: "line", source: s, minzoom: 8, filter: f(wRodz("W")), layout: kap, paint: { "line-color": "#8a6a00", "line-width": szer(1.2, 2.6, 7), "line-opacity": .8 }, noClick: true },
      { id: "x-numery-w", type: "line", source: s, minzoom: 6.2, filter: f(wRodz("W")), layout: kap, paint: { "line-color": RODZ.W[2], "line-width": szer(.5, 1.6, 5) } },
      { id: "x-numery-0", type: "line", source: s, filter: f(wRodz("A", "S", "D")), layout: kap, paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "k"], "D", 1.7, 3.4], 9, ["match", ["get", "k"], "D", 3.6, 5.6], 14, ["match", ["get", "k"], "D", 8.5, 11]] }, noClick: true },
      { id: "x-numery", type: "line", source: s, filter: f(wRodz("A", "S", "D")), layout: { ...kap, "line-sort-key": ["match", ["get", "k"], "A", 3, "S", 2, 1] }, paint: { "line-color": ["match", ["get", "k"], "A", RODZ.A[2], "S", RODZ.S[2], RODZ.D[2]], "line-width": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "k"], "D", .9, 2.2], 9, ["match", ["get", "k"], "D", 2.2, 4], 14, ["match", ["get", "k"], "D", 6, 8]] } },
      tab("x-numery-tw", s, f(wRodz("W")), "tab-W", "#111", { minzoom: 8.6, co: 230, roz: 11.5 }),
      tab("x-numery-te", s, f(wRodz("E")), "tab-E", "#fff", { minzoom: 5.4, co: 420, roz: 11 }),
      tab("x-numery-td", s, f(wRodz("D")), "tab-D", "#fff", { minzoom: 6.8, co: 260, roz: 12 }),
      tab("x-numery-ta", s, f(wRodz("A", "S")), "tab-A", "#fff", { co: 330, roz: 12.5, od: 6 }) ]; };
    WZOR = nr;
    const kl = s => { obrazki(map); const z = (...q) => ["in", ["get", "z"], ["literal", q]], waz = ["case", ["has", "m"], "#c1121f", ["has", "w"], "#7048e8", ["match", ["get", "z"], 0, TOR[0], 1, TOR[1], TOR[2]]]; return [
      { id: "x-linie-selo", type: "line", source: s, filter: f(wyb("linie")), layout: kap, paint: { "line-color": "#111827", "line-width": szer(6, 9, 14), "line-opacity": .85 }, noClick: true },
      { id: "x-linie-sel", type: "line", source: s, filter: f(wyb("linie")), layout: kap, paint: { "line-color": "#ffe066", "line-width": szer(4.4, 7, 11) }, noClick: true },
      { id: "x-linie-n", type: "line", source: s, filter: f(z(2)), paint: { "line-color": TOR[2], "line-width": szer(.8, 1.8, 3.5), "line-dasharray": [2, 1.6] } },
      { id: "x-linie", type: "line", source: s, filter: f(z(0, 1)), layout: { "line-join": "round" }, paint: { "line-color": waz, "line-width": szer(1.1, 2.8, 5.5) } },
      { id: "x-linie-k", type: "line", source: s, minzoom: 8.5, filter: f(z(0, 1)), paint: { "line-color": "#fff", "line-width": szer(.3, 1.2, 3), "line-dasharray": [5, 5] }, noClick: true },
      { id: "x-linie-s", type: "circle", source: s, minzoom: 6.5, filter: ["all", PT, ["any", ["all", ["<", ["get", "sk"], 2], ["any", [">=", ["zoom"], 9], [">=", ["get", "il"], 4]]], [">=", ["zoom"], 12]]], layout: { "circle-sort-key": ["get", "il"] }, paint: { "circle-color": "#fff", "circle-radius": ["interpolate", ["linear"], ["zoom"], 6.5, 2.2, 9, ["match", ["get", "sk"], 0, 3.6, 2.4], 14, ["match", ["get", "sk"], 0, 7.5, 5.5]], "circle-stroke-color": ["match", ["get", "sk"], 2, TOR[2], TOR[0]], "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 6.5, 1.2, 14, 2.6] } },
      tab("x-linie-t2", s, f(z(2)), "tab-K2", "#fff", { minzoom: 9.5, co: 300, roz: 11 }),
      tab("x-linie-t1", s, f(z(1), ["!", ["has", "w"]]), "tab-K1", "#fff", { minzoom: 7, co: 280, roz: 11.5, kl: ["-", 0, ["get", "km"]] }),
      tab("x-linie-t", s, f(z(0)), "tab-K", "#fff", { minzoom: 5.6, co: 300, roz: 11.5, kl: ["-", 0, ["get", "km"]] }),
      { id: "x-linie-sn", type: "symbol", source: s, minzoom: 7.6, noClick: true, filter: ["all", PT, ["any", ["all", ["==", ["get", "sk"], 0], ["any", [">=", ["zoom"], 9], [">=", ["get", "il"], 3]]], ["all", [">=", ["zoom"], 11], ["<", ["get", "sk"], 2]], [">=", ["zoom"], 13]]], layout: { "text-field": ["get", "r"], "text-font": NB, "text-size": ["interpolate", ["linear"], ["zoom"], 8, 11, 14, 13.5], "icon-image": "tab-ST", "icon-text-fit": "both", "icon-text-fit-padding": [1, 4, 1, 4], "text-offset": [0, 1.35], "text-padding": 5, "text-max-width": 30, "symbol-sort-key": ["-", ["*", 10, ["get", "sk"]], ["get", "il"]] }, paint: { "text-color": "#fff" } } ]; };
    const poleSz = (id, ph) => `<label class="dn-szukaj">${ic("magnifying-glass")}<input type="search" autocomplete="off" placeholder="${ph}" aria-label="${ph}"></label><div class="dn-wyniki"></div>`;
    return [
      { id: "numery", box: "transportLayers", label: "Drogi z numerami", desc: "Autostrady, ekspresówki, krajowe, wojewódzkie i trasy E", kw: "droga drogi numer numery mapa drogowa autostrada a1 a2 a4 ekspresowa s7 s8 krajowa dk wojewódzka dw trasa europejska e40 e75 drogowskaz tablica znak węzeł zjazd kilometry odległość miasta", icon: ["road-horizon", "#c1121f"], url: "numery", attr: "© OpenStreetMap",
        fetch: async () => ({ type: "FeatureCollection", features: (await drogi()).map(o => ({ type: "Feature", properties: { i: o.i, k: o.k, r: o.r }, geometry: { type: "MultiLineString", coordinates: o.G } })) }), layers: nr,
        legend: () => `${poleSz("numery", "Numer albo miasto, np. A1, 719, Elbląg")}<div class="dn-rodz" role="group" aria-label="Rodzaje dróg">${Object.entries(RODZ).map(([k, q]) => `<button type="button" data-dn-r="${k}" aria-pressed="${!!stan[k]}"><i style="background:${q[2]}"></i>${q[1]}</button>`).join("")}</div><p class="source-note">Kliknij drogę, a zobaczysz tablicę z kilometrami do najbliższych miast w obie strony. Możesz też przejechać całą trasę. Drogi wojewódzkie widać po przybliżeniu.</p>`,
        legendInit: leg => szukajka(leg, "numery"), onToggle: on => { if (!on) { stop(); wybierz("numery", -1); } },
        wiersz: p => [p.r, "", RODZ[p.k][2]], klasyListy: () => Object.values(RODZ).map(q => [q[2], q[1]]),
        card: (p, d, ft, side, ll) => { kartaDrogi(+p.i, ll); return { gotowe: true }; } },
      { id: "linie", box: "transportLayers", label: "Linie kolejowe i stacje", desc: "Numery linii, stacje i przystanki, schemat każdej linii", kw: "kolej linia linie kolejowe kolejowa numer numery stacja stacje przystanek dworzec pociąg tory pkp plk lhs cmk magistrala węglowa wąskotorowa wkd metro pkm schemat elektryfikacja prędkość", icon: ["train", "#1f3b73"], url: "linie", attr: "© OpenStreetMap",
        fetch: async () => { const D = await linie(), F = []; for (const o of D.l) { const g = {}; o.G.forEach((c, i) => (g[o.z[i]] ||= []).push(c)); for (const [z, c] of Object.entries(g)) F.push({ type: "Feature", properties: { i: o.i, z: +z, r: o.w ? "" : o.r, km: o.km, ...(o.w ? { w: 1 } : {}), ...(o.m ? { m: 1 } : {}) }, geometry: { type: "MultiLineString", coordinates: c } }); }
          D.s.forEach((s, j) => F.push({ type: "Feature", properties: { j, r: s[0], sk: s[3], il: new Set(D.w[j].map(q => q[0])).size }, geometry: { type: "Point", coordinates: [s[1], s[2]] } })); return { type: "FeatureCollection", features: F }; }, layers: kl,
        legend: () => `${poleSz("linie", "Numer linii albo stacja, np. 8, Tczew")}${H.legendRow([[TOR[0], "tory z prądem", "line"], [TOR[1], "bez prądu", "line"], [TOR[2], "nieczynne", "dash"], ["#7048e8", "wąskotorowe", "line"], ["#c1121f", "metro", "line"]])}<p class="source-note">Kliknij tory, a zobaczysz schemat linii ze wszystkimi stacjami. Kliknij stację, żeby sprawdzić, dokąd stąd pojedziesz. Numery linii nadaje zarządca torów i nie są to numery pociągów.</p>`,
        wiersz: p => p.j !== undefined ? [p.r, "", "#254b5d"] : [p.w ? "Kolejka wąskotorowa" : p.m ? `Metro ${p.r}` : `Linia nr ${p.r}`, p.km ? `${nf(p.km, p.km < 10 ? 1 : 0)} km` : "", p.w ? "#7048e8" : p.m ? "#c1121f" : TOR[p.z] || TOR[2]], klasyListy: () => [["#254b5d", "stacje i przystanki"], [TOR[0], "tory z prądem"], [TOR[1], "tory bez prądu"], [TOR[2], "tory nieczynne"], ["#7048e8", "wąskotorowe"], ["#c1121f", "metro"]],
        legendInit: leg => szukajka(leg, "linie"), onToggle: on => { if (!on) { stop(); wybierz("linie", -1); } },
        card: (p, d, ft, side, ll) => { const q = map.project(ll), st = p.j === undefined && map.getLayer("x-linie-s") ? map.queryRenderedFeatures([[q.x - 11, q.y - 11], [q.x + 11, q.y + 11]], { layers: ["x-linie-s"] })[0] : null;
          if (p.j !== undefined || st) kartaStacji(+(p.j ?? st.properties.j)); else kartaLinii(+p.i, ll); return { gotowe: true }; } } ]; }
  return { warstwy, drogi, linie, obrazki, naTrasy, ruch, trasa: tr, wKm, najblizej, przerwa, bliskiKm, lin, RODZ, TOR, pokazDroge: r => drogi().then(D => { const o = D.find(q => q.r.replace(" ", "") === r.replace(" ", "")); if (o) kartaDrogi(o.i).then(cala); }), pokazLinie: r => linie().then(D => { const o = D.l.find(q => q.r === r); if (o) kartaLinii(o.i).then(cala); }), stop };
})();
