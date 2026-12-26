/* Rachunki dla narzędzia „Pomiary i analizy” (analiza.js): układ PL-1992, odległości i pola, próbkowanie obszaru,
   nachylenie terenu, położenie Słońca i cienie budynków. Bez mapy i bez sieci, więc wszystko sprawdzają testy. */
(function (root) {
  "use strict";
  const RAD = Math.PI / 180, A = 6378137, E2 = .00669438002290, K0 = .9993, R = 6371000;

  /* ---------- układ PL-1992 (EPSG:2180): [na północ, na wschód] w metrach ---------- */
  function pl92([lon, lat]) {
    const p = lat * RAD, l = (lon - 19) * RAD, ep = E2 / (1 - E2), c = Math.cos(p), N = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep * c * c, q = l * c;
    const M = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * p - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * Math.sin(2 * p) + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * Math.sin(4 * p) - 35 * E2 ** 3 / 3072 * Math.sin(6 * p));
    return [K0 * (M + N * Math.tan(p) * (q * q / 2 + (5 - T + 9 * C + 4 * C * C) * q ** 4 / 24)) - 5300000, K0 * N * (q + (1 - T + C) * q ** 3 / 6) + 500000];
  }
  /* skala odwzorowania w danym miejscu: odległość na mapie 1992 dzielona przez skalę to odległość w terenie */
  const skala = e => K0 * (1 + ((e - 500000) / K0) ** 2 / (2 * R * R));
  function odleglosc(a, b) { const p = pl92(a), q = pl92(b); return Math.hypot(p[0] - q[0], p[1] - q[1]) / skala((p[1] + q[1]) / 2); }
  const dlugosc = L => { let s = 0; for (let i = 1; i < L.length; i++) s += odleglosc(L[i - 1], L[i]); return s; };
  /* pole w m² (pierścień bez powtórzonego punktu) */
  function pole(P) {
    if (P.length < 3) return 0; const Q = P.map(pl92), [n0, e0] = Q[0]; let s = 0, e = 0;
    Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; s += (a[1] - e0) * (b[0] - n0) - (b[1] - e0) * (a[0] - n0); e += a[1]; });
    return Math.abs(s) / 2 / skala(e / Q.length) ** 2;
  }
  const obwod = P => P.length < 2 ? 0 : dlugosc([...P, P[0]]);

  /* ---------- lokalne metry od punktu m (jak w kaflach) ---------- */
  const mercY = lat => Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2));
  function rama(m) { const k = A * Math.cos(m.lat * RAD), y0 = mercY(m.lat); return { xy: ([lon, lat]) => [(lon - m.lon) * RAD * k, (mercY(lat) - y0) * k], geo: ([x, y]) => [m.lon + x / k / RAD, (2 * Math.atan(Math.exp(y0 + y / k)) - Math.PI / 2) / RAD] }; }
  const wSrodku = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const naOdcinku = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  /* odległość punktu od wielokąta: 0 w środku */
  const odObszaru = (P, x, y) => { if (wSrodku(P, x, y)) return 0; let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, naOdcinku([x, y], P[j], P[i])); return d; };
  const srodek = P => { const x = P.map(p => p[0]), y = P.map(p => p[1]); return { lon: (Math.min(...x) + Math.max(...x)) / 2, lat: (Math.min(...y) + Math.max(...y)) / 2 }; };
  /* punkt, który na pewno leży w środku obszaru: najdalszy od granicy spośród próbek */
  function punktWewnatrz(P, S) { let n = null, d = -1; for (const s of S) { let q = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) q = Math.min(q, naOdcinku(s, P[j], P[i])); if (q > d) { d = q; n = s; } } return n; }
  /* równa siatka punktów w środku wielokąta P (metry); zwraca krok i punkty z numerem kolumny i wiersza */
  function siatka(P, ile, minKrok = 1) {
    const x = P.map(p => p[0]), y = P.map(p => p[1]), x0 = Math.min(...x), y0 = Math.min(...y), sz = Math.max(...x) - x0, wy = Math.max(...y) - y0;
    let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    const krok = Math.max(minKrok, Math.sqrt(Math.abs(s) / 2 / ile)), T = [];
    for (let i = 0; (i + .5) * krok < sz + krok / 2; i++) for (let j = 0; (j + .5) * krok < wy + krok / 2; j++) { const a = x0 + (i + .5) * krok, b = y0 + (j + .5) * krok; if (wSrodku(P, a, b)) T.push([a, b, i, j]); }
    if (!T.length) T.push([x.reduce((a, b) => a + b, 0) / x.length, y.reduce((a, b) => a + b, 0) / y.length, 0, 0]);
    return { krok, T };
  }
  /* punkty co równy odstęp wzdłuż linii; zwraca też odległość od początku */
  function wzdluz(L, ile) {
    const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + odleglosc(L[i - 1], L[i])); const c = D[D.length - 1], O = []; let j = 1;
    for (let i = 0; i < ile; i++) { const d = c * i / (ile - 1); while (j < L.length - 1 && D[j] < d) j++; const t = D[j] === D[j - 1] ? 0 : (d - D[j - 1]) / (D[j] - D[j - 1]); O.push({ d, p: [L[j - 1][0] + (L[j][0] - L[j - 1][0]) * t, L[j - 1][1] + (L[j][1] - L[j - 1][1]) * t] }); }
    return O;
  }
  const kolo = (m, r, n = 48) => { const f = rama(m); return Array.from({ length: n }, (_, i) => f.geo([r * Math.sin(i / n * 2 * Math.PI), r * Math.cos(i / n * 2 * Math.PI)])); };

  /* ---------- rzeźba terenu ---------- */
  const STRONY = ["północ", "północny wschód", "wschód", "południowy wschód", "południe", "południowy zachód", "zachód", "północny zachód"];
  /* H: wysokości punktów siatki. Zwraca min, max, średnią, średnie nachylenie w stopniach, udziały klas i stron świata. */
  function rzezba(S, H) {
    const M = new Map(S.T.map((t, i) => [t[2] + "_" + t[3], H[i]])), h = H.filter(Number.isFinite), n = { sr: 0, plaski: 0, lekki: 0, stromy: 0, strony: Array(8).fill(0), ile: 0, poludnie: 0 }; if (!h.length) return null;
    for (const [, , i, j] of S.T) {
      const g = (a, b) => M.get(a + "_" + b), c = g(i, j), roz = (a, b) => Number.isFinite(a) && Number.isFinite(b) ? (a - b) / (2 * S.krok) : Number.isFinite(a) ? (a - c) / S.krok : Number.isFinite(b) ? (c - b) / S.krok : null;
      const dx = roz(g(i + 1, j), g(i - 1, j)), dy = roz(g(i, j + 1), g(i, j - 1)); if (!Number.isFinite(c) || dx == null || dy == null) continue;
      const s = Math.atan(Math.hypot(dx, dy)) / RAD; n.ile++; n.sr += s; if (s < 3) n.plaski++; else if (s < 8) n.lekki++; else n.stromy++;
      if (s >= 1) { const az = (Math.atan2(-dx, -dy) / RAD + 360) % 360; n.strony[Math.round(az / 45) % 8]++; if (az > 112 && az < 248) n.poludnie++; } else n.poludnie++;
    }
    const k = n.ile || 1, w = Math.max(...n.strony);
    return { min: Math.min(...h), max: Math.max(...h), sr: h.reduce((a, b) => a + b, 0) / h.length, krok: S.krok, nach: n.sr / k, plaski: n.plaski / k, lekki: n.lekki / k, stromy: n.stromy / k, poludnie: n.poludnie / k, strona: w > k * .25 ? STRONY[n.strony.indexOf(w)] : "" };
  }
  /* przewyższenia wzdłuż profilu; drobne falowanie poniżej `prog` metrów pomijamy */
  function przewyzszenia(P, prog = 1) { let gora = 0, dol = 0, z = P[0]?.h, po = 0; P.forEach((p, i) => { if (i) po += Math.hypot(p.d - P[i - 1].d, p.h - P[i - 1].h); const r = p.h - z; if (Math.abs(r) >= prog) { r > 0 ? gora += r : dol -= r; z = p.h; } }); return { gora, dol, po }; }

  /* ---------- Słońce ---------- */
  const PAS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const miejscowo = t => { const o = Object.fromEntries(PAS.formatToParts(t).map(p => [p.type, +p.value])); return { ...o, min: o.hour * 60 + o.minute }; };
  /* chwila podana czasem w Polsce: „2026-06-21”, minuty od północy */
  function chwila(dzien, min) { const [r, m, d] = dzien.split("-").map(Number), t = Date.UTC(r, m - 1, d, 0, min), q = miejscowo(new Date(t)), roz = Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute) - t; return new Date(t - roz); }
  /* azymut (od północy w prawo) i wysokość nad horyzontem w stopniach, z załamaniem światła */
  function slonce(t, m) {
    const T = (t.getTime() / 86400000 + 2440587.5 - 2451545) / 36525, L = (280.46646 + T * (36000.76983 + T * .0003032)) % 360, g = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * (.000042037 + .0000001267 * T);
    const C = Math.sin(g * RAD) * (1.914602 - T * (.004817 + .000014 * T)) + Math.sin(2 * g * RAD) * (.019993 - .000101 * T) + Math.sin(3 * g * RAD) * .000289, om = 125.04 - 1934.136 * T, la = L + C - .00569 - .00478 * Math.sin(om * RAD);
    const ob = 23 + (26 + (21.448 - T * (46.815 + T * (.00059 - T * .001813))) / 60) / 60 + .00256 * Math.cos(om * RAD), de = Math.asin(Math.sin(ob * RAD) * Math.sin(la * RAD)), y = Math.tan(ob * RAD / 2) ** 2;
    const rc = 4 / RAD * (y * Math.sin(2 * L * RAD) - 2 * e * Math.sin(g * RAD) + 4 * e * y * Math.sin(g * RAD) * Math.cos(2 * L * RAD) - .5 * y * y * Math.sin(4 * L * RAD) - 1.25 * e * e * Math.sin(2 * g * RAD));
    const min = t.getUTCHours() * 60 + t.getUTCMinutes() + t.getUTCSeconds() / 60, ha = ((min + rc + 4 * m.lon + 1440) % 1440 / 4 - 180) * RAD, p = m.lat * RAD;
    const s = Math.asin(Math.sin(p) * Math.sin(de) + Math.cos(p) * Math.cos(de) * Math.cos(ha)), az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(p) - Math.tan(de) * Math.cos(p)) / RAD + 540) % 360, w = s / RAD;
    return { az, w: w + (w > -1 ? 1.02 / Math.tan((w + 10.3 / (w + 5.11)) * RAD) / 60 : 0) };
  }
  /* wschód i zachód w minutach od północy (czas w Polsce); górny brzeg tarczy na horyzoncie */
  function dzienny(dzien, m) {
    const f = q => slonce(chwila(dzien, q), m).w + .27, zero = (a, b) => { for (let i = 0; i < 24; i++) { const c = (a + b) / 2; f(a) * f(c) <= 0 ? b = c : a = c; } return (a + b) / 2; }; let pol = 720, x = -90;
    for (let q = 600; q < 900; q += 5) { const v = f(q); if (v > x) { x = v; pol = q; } } return { wschod: zero(pol - 720 < 0 ? 0 : pol - 720, pol), zachod: zero(pol, Math.min(1439, pol + 720)), poludnie: pol, naj: x - .27 };
  }

  /* ---------- cienie ----------
     Budynek: { g: [pierścienie w metrach], h: wysokość }. Cień to obrys przesunięty o wektor cienia i wszystko, przez co po drodze przeszedł. */
  const cien = (h, s) => { const d = Math.min(1500, h / Math.tan(Math.max(.5, s.w) * RAD)); return [-Math.sin(s.az * RAD) * d, -Math.cos(s.az * RAD) * d]; };
  /* rysuje cienie jednym kolorem na płótnie; X i Y zamieniają metry na piksele */
  /* każdy budynek osobno (jeden wspólny kształt z tysięcy części liczyłby się sekundami); poza kwadratem ±R metrów nie rysujemy */
  function rysuj(ctx, B, s, X, Y, R = Infinity) {
    if (s.w <= 0) return; R += 80;
    for (const b of B) { const [vx, vy] = cien(b.h, s); if (Math.max(b.x, b.x + vx) < -R || Math.min(b.x, b.x + vx) > R || Math.max(b.y, b.y + vy) < -R || Math.min(b.y, b.y + vy) > R) continue; ctx.beginPath();
      for (const L of b.g) for (let i = 1; i < L.length; i++) { let a = L[i - 1], c = L[i]; if ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx < 0) [a, c] = [c, a]; // ten sam kierunek obiegu, żeby części się nie znosiły
        ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(c[0]), Y(c[1])); ctx.lineTo(X(c[0] + vx), Y(c[1] + vy)); ctx.lineTo(X(a[0] + vx), Y(a[1] + vy)); ctx.closePath(); }
      ctx.fill("nonzero"); ctx.beginPath(); for (const L of b.g) { L.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](X(q[0] + vx), Y(q[1] + vy))); ctx.closePath(); } ctx.fill("evenodd"); }
  }
  /* czy budynek zasłania Słońce punktowi [x, y] na wysokości h0 */
  function zaslania(B, x, y, s, h0 = 1.5) {
    const ux = Math.sin(s.az * RAD), uy = Math.cos(s.az * RAD), tg = Math.tan(Math.max(.1, s.w) * RAD);
    for (const b of B) { if (b.h <= h0) continue; const zas = (b.h - h0) / tg;
      for (const L of b.g) for (let i = 1; i < L.length; i++) { const ax = L[i - 1][0] - x, ay = L[i - 1][1] - y, dx = L[i][0] - L[i - 1][0], dy = L[i][1] - L[i - 1][1], w = ux * dy - uy * dx; if (Math.abs(w) < 1e-9) continue; const t = (ax * dy - ay * dx) / w, u = (ax * uy - ay * ux) / w; if (t > .3 && t < zas && u >= 0 && u <= 1) return b; } }
    return null;
  }
  /* godziny słońca w punkcie w danym dniu: przedziały [od, do] w minutach i suma. horyzont: 36 kątów co 10 stopni */
  function naslonecznienie(dzien, m, B, x, y, horyzont, krok = 5) {
    const d = dzienny(dzien, m), P = []; let od = null, suma = 0;
    const hor = az => { if (!horyzont) return 0; const i = az / 10, a = Math.floor(i) % 36; return horyzont[a] + (horyzont[(a + 1) % 36] - horyzont[a]) * (i - Math.floor(i)); };
    for (let q = Math.ceil(d.wschod / krok) * krok; q <= d.zachod; q += krok) { const s = slonce(chwila(dzien, q), m), j = s.w > Math.max(.3, hor(s.az)) && !zaslania(B, x, y, s); if (j) { suma += krok; if (od == null) od = q; } else if (od != null) { P.push([od, q]); od = null; } }
    if (od != null) P.push([od, d.zachod]);
    const Z = []; for (const q of P) { const o = Z[Z.length - 1]; if (o && q[0] - o[1] <= 10) o[1] = q[1]; else Z.push([...q]); } /* krótkie zasłonięcia nie dzielą opisu dnia */
    return { ...d, P: Z, suma };
  }
  /* kąt, pod jakim widać teren w danej odległości, z krzywizną Ziemi i załamaniem */
  const kat = (h, h0, d) => Math.atan((h - h0 - d * d / (2 * R) * .87) / d) / RAD;

  /* ---------- adres strony: ?analiza=typ:lon,lat;lon,lat ---------- */
  const doAdresu = (typ, P, extra = "") => `${typ}:${P.map(p => p.map(v => +v.toFixed(5)).join(",")).join(";")}${extra ? "@" + extra : ""}`;
  function zAdresu(s) {
    const w = /^(punkt|obszar|kolo|odleglosc|profil|cien):([-\d.,;]*)(?:@(.*))?$/.exec(String(s || "")); if (!w) return null;
    const P = w[2].split(";").filter(Boolean).map(q => q.split(",").map(Number)).filter(q => q.length === 2 && q[0] > 13.5 && q[0] < 24.6 && q[1] > 48.6 && q[1] < 55.3).slice(0, 200); return { typ: w[1], P, extra: w[3] || "" };
  }

  const api = { pl92, odleglosc, dlugosc, pole, obwod, rama, wSrodku, odObszaru, srodek, punktWewnatrz, siatka, wzdluz, kolo, rzezba, przewyzszenia, chwila, miejscowo, slonce, dzienny, cien, rysuj, zaslania, naslonecznienie, kat, doAdresu, zAdresu };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.AnalizaModel = api;
})(typeof window !== "undefined" ? window : globalThis);
