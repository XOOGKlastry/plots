/* Rachunki dla buforów i wykluczeń (okno: strefy.js). Bez mapy i bez sieci, więc wszystko sprawdzają testy.
   Zasada: dla każdego węzła gęstej siatki liczymy dokładną odległość do obrysów obiektów (punktów, linii i wielokątów), potem łączymy odległości:
   strefa to „bliżej niż r”, część wspólna to minimum, suma to maksimum. Granicę wyniku prowadzimy między węzłami tam, gdzie odległość przechodzi
   przez zero, więc wynik jest znowu wielokątem, a błąd na prostych odcinkach i łukach to ułamek oczka siatki.
   Obiekt: { t: 1 punkt | 2 linia | 3 wielokąt, g: [[ [x, y], … ]] } w metrach. Siatka: { x0, y0, h, I, J }. */
(function (root) {
  "use strict";
  const siatka = (b, ile = 9e5, minH = 1) => { const sz = b[2] - b[0], wy = b[3] - b[1], h = Math.max(minH, Math.sqrt(sz * wy / ile)), I = Math.ceil(sz / h) + 5, J = Math.ceil(wy / h) + 5; return { x0: b[0] - 2 * h, y0: b[1] - 2 * h, h, I, J }; };
  const ramka = O => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const o of O) for (const L of o.g) for (const [x, y] of L) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return b; };

  /* odcinki wszystkich obiektów w jednej tablicy: x1, y1, x2, y2; punkt to odcinek bez długości */
  function odcinki(O) {
    let n = 0; for (const o of O) for (const L of o.g) n += o.t === 1 ? L.length : Math.max(0, L.length - 1) + (o.t === 3 && L.length > 2 && (L[0][0] !== L[L.length - 1][0] || L[0][1] !== L[L.length - 1][1]) ? 1 : 0);
    const S = new Float64Array(n * 4); let k = 0; const d = (a, b) => { S[k++] = a[0]; S[k++] = a[1]; S[k++] = b[0]; S[k++] = b[1]; };
    for (const o of O) for (const L of o.g) { if (o.t === 1) { for (const p of L) d(p, p); continue; } for (let i = 1; i < L.length; i++) d(L[i - 1], L[i]); if (o.t === 3 && L.length > 2 && (L[0][0] !== L[L.length - 1][0] || L[0][1] !== L[L.length - 1][1])) d(L[L.length - 1], L[0]); }
    return k === S.length ? S : S.subarray(0, k);
  }
  const doOdcinka = (S, k, x, y) => { k *= 4; const ax = S[k], ay = S[k + 1], dx = S[k + 2] - ax, dy = S[k + 3] - ay, q = dx * dx + dy * dy; let t = q ? ((x - ax) * dx + (y - ay) * dy) / q : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - t * dx, ey = y - ay - t * dy; return Math.sqrt(ex * ex + ey * ey); };

  /* wiersze siatki przykryte wielokątem (parzystość przecięć, więc dziury wypadają same): f(początek, koniec) to numery węzłów włącznie */
  function wypelnij(s, G, f) {
    const { x0, y0, h, I, J } = s; let mn = Infinity, mx = -Infinity; for (const L of G) for (const p of L) { if (p[1] < mn) mn = p[1]; if (p[1] > mx) mx = p[1]; }
    const j0 = Math.max(0, Math.ceil((mn - y0) / h - 1e-6)), j1 = Math.min(J - 1, Math.floor((mx - y0) / h + 1e-6)); if (!(j1 >= j0)) return; const W = Array.from({ length: j1 - j0 + 1 }, () => []);
    for (const L of G) for (let i = 0, k = L.length - 1; i < L.length; k = i++) { let [ax, ay] = L[k], [bx, by] = L[i]; if (ay === by) continue; if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay]; const a = Math.max(j0, Math.ceil((ay - y0) / h - 1e-7)), b = Math.min(j1, Math.ceil((by - y0) / h - 1e-7) - 1); for (let j = a; j <= b; j++) W[j - j0].push(ax + (bx - ax) * (y0 + j * h - ay) / (by - ay)); }
    W.forEach((X, j) => { if (X.length < 2) return; X.sort((a, b) => a - b); for (let i = 1; i < X.length; i += 2) { const a = Math.max(0, Math.ceil((X[i - 1] - x0) / h)), b = Math.min(I - 1, Math.floor((X[i] - x0) / h)); if (b >= a) f((j + j0) * I + a, (j + j0) * I + b); } });
  }
  const maska = (s, O) => { const W = new Uint8Array(s.I * s.J); for (const o of O) if (o.t === 3) wypelnij(s, o.g, (a, b) => W.fill(1, a, b + 1)); return W; };

  /* Odległość każdego węzła od najbliższego obiektu, w środku wielokąta ujemna. Kwadraty siatki dzielimy na coraz mniejsze i na każdym poziomie
     zostawiamy tylko odcinki, które mogą być najbliższe. Gdy podasz r, dokładnie liczymy tylko okolice odległości r; dalej wystarcza wiedzieć, po której stronie granicy leży węzeł. */
  function odleglosci(s, O, r = null) {
    const { x0, y0, h, I, J } = s, D = new Float32Array(I * J).fill(1e9), S = odcinki(O), n = S.length / 4; if (!n) return D; const W = O.some(o => o.t === 3) ? maska(s, O) : null, z = 2 * h;
    const rec = (i0, i1, j0, j1, K) => {
      const cx = x0 + (i0 + i1) / 2 * h, cy = y0 + (j0 + j1) / 2 * h, R = Math.hypot(i1 - i0, j1 - j0) / 2 * h, d = new Float64Array(K.length); let m = Infinity; for (let k = 0; k < K.length; k++) { const v = d[k] = doOdcinka(S, K[k], cx, cy); if (v < m) m = v; }
      if (r != null && (m - R > r + z || m + R < r - z && r > z)) { const pewne = m - R > r + z ? m - R : m + R; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * I + i; D[q] = W && W[q] ? -Math.max(0, m - R) : pewne; } return; }
      let c = 0; for (let k = 0; k < K.length; k++) if (d[k] <= m + 2 * R + 1e-6) c++; const T = new Int32Array(c); c = 0; for (let k = 0; k < K.length; k++) if (d[k] <= m + 2 * R + 1e-6) T[c++] = K[k];
      if (i1 - i0 < 8 && j1 - j0 < 8 || T.length < 5) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + i * h, y = y0 + j * h; let q = Infinity; for (let k = 0; k < T.length; k++) { const v = doOdcinka(S, T[k], x, y); if (v < q) q = v; } const e = j * I + i; D[e] = W && W[e] ? -q : q; } return; }
      const a = i1 - i0 > j1 - j0; if (a) { const c2 = (i0 + i1) >> 1; rec(i0, c2, j0, j1, T); rec(c2 + 1, i1, j0, j1, T); } else { const c2 = (j0 + j1) >> 1; rec(i0, i1, j0, c2, T); rec(i0, i1, c2 + 1, j1, T); }
    };
    rec(0, I - 1, 0, J - 1, Int32Array.from({ length: n }, (_, i) => i)); return D;
  }

  /* ---------- granica obszaru F > 0 jako wielokąty ---------- */
  const pole = L => { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return s / 2; };
  const wSrodku = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  /* usuwa punkty, które nic nie wnoszą do kształtu (Douglas–Peucker, pierścień zamknięty) */
  function uprosc(L, tol) {
    if (L.length < 5) return L; let a = 0, b = 0, m = -1; for (let i = 0; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[0][0], L[i][1] - L[0][1]); if (d > m) { m = d; b = i; } } const Z = new Uint8Array(L.length + 1), P = [...L, L[0]], St = [[a, b], [b, L.length]]; Z[0] = Z[b] = Z[L.length] = 1;
    while (St.length) { [a, b] = St.pop(); let x = 0, k = 0; const S = [P[a][0], P[a][1], P[b][0], P[b][1]]; for (let i = a + 1; i < b; i++) { const d = doOdcinka(S, 0, P[i][0], P[i][1]); if (d > x) { x = d; k = i; } } if (x > tol) { Z[k] = 1; St.push([a, k], [k, b]); } }
    const O = P.filter((_, i) => i < L.length && Z[i]); return O.length > 2 ? O : L;
  }
  /* zwraca [{ g: [zewnętrzny, dziura, …], m2 }] od największego; brzeg siatki musi leżeć poza obszarem */
  function kontur(s, F, minM2 = 0) {
    const { x0, y0, h, I, J } = s, dalej = new Map(), pt = e => { const p = e >> 1, i = p % I, j = (p - i) / I, a = F[p], b = F[e & 1 ? p + I : p + 1], t = Math.min(1 - 1e-6, Math.max(1e-6, a / (a - b))); return e & 1 ? [x0 + i * h, y0 + (j + t) * h] : [x0 + (i + t) * h, y0 + j * h]; };
    for (let j = 0; j < J - 1; j++) for (let i = 0; i < I - 1; i++) {
      const p = j * I + i, a = F[p] > 0, b = F[p + 1] > 0, c = F[p + I + 1] > 0, d = F[p + I] > 0, k = a | b << 1 | c << 2 | d << 3; if (!k || k === 15) continue; const D = 2 * p, P = 2 * (p + 1) + 1, G = 2 * (p + I), L = 2 * p + 1, w = (u, v) => dalej.set(u, v); /* dół, prawo, góra, lewo; obszar zostaje po lewej ręce */
      if (k === 1) w(D, L); else if (k === 2) w(P, D); else if (k === 3) w(P, L); else if (k === 4) w(G, P); else if (k === 6) w(G, D); else if (k === 7) w(G, L); else if (k === 8) w(L, G); else if (k === 9) w(D, G); else if (k === 11) w(P, G); else if (k === 12) w(L, P); else if (k === 13) w(D, P); else if (k === 14) w(L, D);
      else { const sr = F[p] + F[p + 1] + F[p + I] + F[p + I + 1] > 0; if (k === 5) { if (sr) { w(D, P); w(G, L); } else { w(D, L); w(G, P); } } else if (sr) { w(P, G); w(L, D); } else { w(P, D); w(L, G); } }
    }
    const Z = [], X = []; while (dalej.size) { const [st] = dalej.keys(); let e = st; const L = []; do { L.push(pt(e)); const q = dalej.get(e); dalej.delete(e); e = q; } while (e !== st && e != null); if (L.length < 3) continue; const m = pole(L); if (m > 0) { if (m >= minM2) Z.push({ g: [L], m2: m }); } else if (m < -h * h / 50) X.push([L, m]); }
    Z.sort((a, b) => a.m2 - b.m2); for (const [L, m] of X) { const q = L[0], w = Z.find(z => z.m2 > -m && wSrodku(z.g[0], q[0], q[1])); if (w) { w.g.push(L); w.m2 += m; } }
    const tol = Math.max(.02, h / 40); return Z.filter(z => z.m2 >= minM2).map(z => ({ g: z.g.map(L => uprosc(L, tol)), m2: z.m2 })).sort((a, b) => b.m2 - a.m2);
  }

  /* ---------- pliki: GeoJSON, KML i GPX na obiekty w stopniach [{ t, g, n }] ---------- */
  const wPl = p => Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[0] > 13.5 && p[0] < 24.6 && p[1] > 48.6 && p[1] < 55.3;
  function zGeojson(j) {
    const O = [], W = L => L.map(p => [+p[0], +p[1]]).filter(wPl), d = (t, g, n) => { g = g.map(W).filter(L => L.length > (t === 1 ? 0 : t === 2 ? 1 : 2)); if (g.length) O.push({ t, g: t === 3 ? g.map(zamkniety) : g, n }); };
    const geo = (g, n) => { if (!g) return; const c = g.coordinates; if (g.type === "Point") d(1, [[c]], n); else if (g.type === "MultiPoint") c.forEach(p => d(1, [[p]], n)); else if (g.type === "LineString") d(2, [c], n); else if (g.type === "MultiLineString") d(2, c, n); else if (g.type === "Polygon") d(3, c, n); else if (g.type === "MultiPolygon") d(3, c.flat(), n); else if (g.type === "GeometryCollection") g.geometries.forEach(q => geo(q, n)); };
    const f = o => { if (!o) return; if (o.type === "FeatureCollection") o.features.forEach(f); else if (o.type === "Feature") { const p = o.properties || {}, k = Object.keys(p).find(q => /^(name|nazwa|title|opis|label|nr|numer|id)$/i.test(q)); geo(o.geometry, k && p[k] != null ? String(p[k]).slice(0, 60) : ""); } else geo(o, ""); }; f(j); return O;
  }
  const zamkniety = L => { const a = L[0], b = L[L.length - 1]; return a[0] === b[0] && a[1] === b[1] ? L.slice(0, -1) : L; }; // pierścień bez powtórzonego punktu
  /* prosty czytnik znaczników wystarcza: współrzędne i nazwa */
  function zXml(t) {
    const O = [], txt = q => q.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&amp;/g, "&").trim(), naz = q => txt((/<(?:\w+:)?name[^>]*>([\s\S]*?)<\/(?:\w+:)?name>/.exec(q) || ["", ""])[1]).slice(0, 60);
    const wsp = q => q.trim().split(/\s+/).map(c => c.split(",").map(Number)).filter(wPl), wez = (q, z) => [...q.matchAll(new RegExp(`<(?:\\w+:)?${z}[\\s>][\\s\\S]*?</(?:\\w+:)?${z}>`, "g"))].map(m => m[0]), k = q => wez(q, "coordinates").map(c => wsp(txt(c)));
    if (/<(?:\w+:)?kml[\s>]/.test(t)) for (const m of wez(t, "Placemark")) { const n = naz(m); for (const p of wez(m, "Point")) { const c = k(p)[0]; if (c?.length) O.push({ t: 1, g: [c.slice(0, 1)], n }); } for (const l of wez(m, "LineString")) { const c = k(l)[0]; if (c?.length > 1) O.push({ t: 2, g: [c], n }); } for (const w of wez(m, "Polygon")) { const c = k(w).filter(L => L.length > 2).map(zamkniety); if (c.length) O.push({ t: 3, g: c, n }); } }
    else if (/<(?:\w+:)?gpx[\s>]/.test(t)) { const p = (q, z) => [...q.matchAll(new RegExp(`<${z}\\s([^>]*)>`, "g"))].map(m => [+(/lon="([^"]+)"/.exec(m[1]) || [])[1], +(/lat="([^"]+)"/.exec(m[1]) || [])[1]]).filter(wPl); for (const w of wez(t, "wpt")) { const c = p(w, "wpt"); if (c.length) O.push({ t: 1, g: [c], n: naz(w) }); } for (const [z, q] of [["trk", "trkpt"], ["rte", "rtept"]]) for (const w of wez(t, z)) { const c = p(w, q); if (c.length > 1) O.push({ t: 2, g: [c], n: naz(w) }); } }
    return O;
  }
  const zPliku = t => { t = String(t).replace(/^\uFEFF/, "").trim(); return t[0] === "{" ? zGeojson(JSON.parse(t)) : zXml(t); };

  /* ---------- adres strony: strefy:część!część… ----------
     p, l, o + odległość + współrzędne: punkt, linia, obszar; g + odległość + kod gminy; x przed literą: obiekt do odjęcia;
     -rodzaj,metry: unikamy; ~rodzaj,metry: tylko w pobliżu; m,ha: najmniejsze pole */
  const LIT = { 1: "p", 2: "l", 3: "o" };
  function doAdresu(S) {
    const w = o => o.kod ? `g${o.r},${o.kod}` : `${LIT[o.t]}${o.r},${o.g[0].map(p => p.map(v => +v.toFixed(5)).join(",")).join(",")}`;
    return "strefy:" + [...S.baza.map(w), ...S.moje.map(o => "x" + w(o)), ...S.bez.map(q => `-${q.id},${q.r}`), ...S.przy.map(q => `~${q.id},${q.r}`), ...(S.min ? [`m,${S.min}`] : [])].join("!");
  }
  function zAdresu(s) {
    if (!/^strefy:/.test(s || "")) return null; const O = { baza: [], moje: [], bez: [], przy: [], min: 0 }, metry = v => Math.max(0, Math.min(20000, Math.round(+v) || 0));
    for (let c of s.slice(7).split("!").slice(0, 80)) {
      if (c[0] === "-" || c[0] === "~") { const [id, r] = c.slice(1).split(","); if (/^[a-z0-9]{2,8}$/.test(id)) O[c[0] === "-" ? "bez" : "przy"].push({ id, r: metry(r) }); continue; } if (/^m,/.test(c)) { O.min = Math.max(0, Math.min(1000, +c.slice(2) || 0)); continue; }
      const x = c[0] === "x"; if (x) c = c.slice(1); const W = c.slice(1).split(","), r = metry(W.shift()), cel = x ? O.moje : O.baza; if (c[0] === "g") { if (/^\d{7}$/.test(W[0])) cel.push({ t: 3, g: [], r, kod: W[0] }); continue; }
      const t = { p: 1, l: 2, o: 3 }[c[0]]; if (!t) continue; const P = []; for (let i = 1; i < W.length; i += 2) { const p = [+W[i - 1], +W[i]]; if (wPl(p)) P.push(p); } if (P.length >= t) cel.push({ t, g: [t === 1 ? P.slice(0, 1) : P], r });
    }
    return O.baza.length ? O : null;
  }

  const api = { siatka, ramka, odcinki, wypelnij, maska, odleglosci, kontur, pole, wSrodku, uprosc, zPliku, zGeojson, zXml, doAdresu, zAdresu };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.StrefyModel = api;
})(typeof window !== "undefined" ? window : globalThis);
