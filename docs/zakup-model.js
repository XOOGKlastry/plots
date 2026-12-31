/* Rachunki dla działów „przed zakupem” w analizie miejsca (analiza-zakup.js): ceny z Rejestru Cen Nieruchomości, miejsce na dom,
   koszty zakupu i wyłączenia gruntu z produkcji rolnej. Bez mapy i bez sieci, więc wszystko sprawdzają testy (tests/zakup.test.cjs).
   Te same zasady dla cen gmin stosuje mapgen/nowe/rcn_dzialki/licz.py. */
(function (root) {
  "use strict";
  /* ---------- ceny: Rejestr Cen Nieruchomości ---------- */
  const odkoduj = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  /* powiaty podają powierzchnię raz w hektarach, raz w metrach; hektary mają ułamek, a pełna liczba od 30 w górę to metry */
  const naM2 = v => { const n = +String(v ?? "").replace(",", "."); if (!(n > 0)) return 0; return n >= 500 || n >= 30 && Number.isInteger(n) ? n : n * 1e4; };
  const udzial = s => { if (!s) return 1; const m = /^(\d+)\/(\d+)$/.exec(String(s).trim()); return m && +m[2] ? Math.min(1, m[1] / m[2]) : null; };
  /* odpowiedź WFS (GML) → lista działek ze sprzedaży; współrzędne [północ, wschód] w PL-1992 */
  function czytaj(gml) {
    return gml.split("<wfs:member>").slice(1).map(t => {
      const p = n => { const m = new RegExp(`<ms:${n}(?: [^>]*)?>(?:<gml:timePosition>)?([^<]*)<`).exec(t); return m ? odkoduj(m[1]).trim() : ""; }, g = /<gml:posList[^>]*>([^<]*)</.exec(t); let x = null, m2 = 0;
      if (g) { const L = g[1].trim().split(/\s+/).map(Number), n = L.length / 2; let a = 0, sn = 0, se = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += (L[2 * i + 1] - L[1]) * (L[2 * j] - L[0]) - (L[2 * j + 1] - L[1]) * (L[2 * i] - L[0]); sn += L[2 * i]; se += L[2 * i + 1]; } m2 = Math.abs(a) / 2; x = [sn / n, se / n]; }
      return { t: p("TRAN_LOKALNY_ID_IIP"), rodz: p("TRAN_RODZAJ_TRANS"), prawo: p("NIER_PRAWO"), cena: +p("TRAN_CENA_BRUTTO") || 0, data: p("DOK_DATA").slice(0, 10), ud: p("NIER_UDZIAL"), nier: naM2(p("NIER_POW_GRUNTU")), dz: p("DZI_ID_DZIALKI"), plan: p("DZI_PRZEZN_WMPZP"), uz: p("DZI_SPOSOB_UZYT"), m2: naM2(p("DZI_POW_EWID")) || m2, x };
    });
  }
  const DOM = /MieszkanioweJednorodzinne|decyzjaWarunkiZabudowy|ZabudowyZagrodowej/;
  /* działki z jednego aktu składamy w jedną sprzedaż. Udziały (na przykład 1/34 drogi osiedlowej) liczymy tylko w swojej części. */
  function sprzedaze(R) {
    const T = new Map(), W = []; for (const r of R) { const g = T.get(r.t) || T.set(r.t, new Map()).get(r.t); g.set(r.dz + "|" + r.ud, r); }
    for (const g of T.values()) {
      const L = [...g.values()], a = L[0]; if (!/^(wolnyRynek|sprzedazPrzetargowa)$/.test(a.rodz) || !(a.cena > 0) || L.some(r => r.prawo && r.prawo !== "wlasnoscNieruchomosciGruntowej")) continue;
      let m2 = 0, cale = 0, wsz = 0, zle = false; for (const r of L) { const u = udzial(r.ud); if (u === null) { zle = true; break; } m2 += r.m2 * u; wsz += r.m2; if (u === 1) cale += r.m2; }
      if (zle || m2 < 50 || cale < .7 * m2 || Math.max(...L.map(r => r.nier)) > 1.1 * wsz) continue; // brak części działek z aktu: cena za metr wyszłaby zawyżona
      const z = a.cena / m2; if (z < .3 || z > 20000) continue;
      const gl = L.filter(r => udzial(r.ud) === 1).sort((p, q) => q.m2 - p.m2)[0], plan = gl.plan, dom = DOM.test(plan), poza = /^(las|terenRolniczy|terenDrog\w*|wodySrodladowe)(;(las|terenRolniczy|terenDrog\w*))*$/.test(plan) || /gruntyLesne|terenyKomunikacyjne/.test(gl.uz);
      W.push({ m2, cena: a.cena, z, data: a.data, x: gl.x, dz: gl.dz, dom, k: m2 >= 300 && m2 <= 3000 && !poza ? "mala" : m2 > 3000 && gl.uz === "gruntyRolne" && !dom ? "rolna" : "inna" });
    }
    return W;
  }
  const kwantyl = (S, q) => { const i = (S.length - 1) * q, a = Math.floor(i); return S[a] + (S[Math.min(a + 1, S.length - 1)] - S[a]) * (i - a); };
  function rozklad(L) { const S = L.map(t => t.z).sort((a, b) => a - b); return S.length ? { n: S.length, me: kwantyl(S, .5), q1: kwantyl(S, .25), q3: kwantyl(S, .75) } : null; }
  /* najmniejszy krąg, w którym jest co najmniej ile sprzedaży danego rodzaju */
  function wKregu(L, k, R, ile) { const S = L.filter(t => t.k === k && t.d != null); for (const r of R) { const W = S.filter(t => t.d <= r); if (W.length >= ile) return { r, ...rozklad(W), L: W }; } const r = R[R.length - 1], W = S.filter(t => t.d <= r); return W.length >= 3 ? { r, ...rozklad(W), L: W, malo: true } : null; }

  /* ---------- koszty zakupu ---------- */
  /* maksymalna taksa notarialna bez VAT: rozporządzenie z 28.06.2004 (Dz.U. 2024 poz. 1566) ze zmianą obowiązującą od 5.11.2026 (Dz.U. 2026 poz. 1370) */
  const TAKSA = [[0, 100, 0], [3e3, 100, .03], [1e4, 310, .02], [3e4, 710, .01], [6e4, 1010, .004], [1e6, 4770, .002], [2e6, 6770, .0025], [5e6, 14270, .0015]];
  function taksa(v) { let t = TAKSA[0]; for (const q of TAKSA) if (v > q[0]) t = q; return Math.min(25000, t[1] + (v - t[0]) * t[2]); }
  /* o: { vat: sprzedaje firma z VAT, wiec bez PCC; rolna: grunt rolny do 5 ha (niższa opłata sądowa); ksiega: trzeba założyć nową księgę } */
  function koszty(cena, o = {}) { const t = taksa(cena), W = [["pcc", o.vat ? 0 : Math.round(cena * .02)], ["taksa", Math.round(t * 1.23 * 100) / 100], ["wpis", o.rolna ? 150 : 200], ["ksiega", o.ksiega ? 100 : 0]]; return { W: Object.fromEntries(W), razem: W.reduce((s, q) => s + q[1], 0) }; }

  /* ---------- wyłączenie z produkcji rolnej: ustawa o ochronie gruntów rolnych i leśnych, art. 11, 12 i 12a ---------- */
  /* zł za hektar; "org" to gleby organiczne (torfowe), za które płaci się także w klasach IV do VI */
  const NAL = { RI: 437175, RII: 378885, RIIIa: 320595, RIIIb: 262305, "ŁI": 437175, "ŁII": 361398, "ŁIII": 291450, orgRIVa: 204015, orgRIVb: 145725, orgRV: 116580, orgRVI: 87435, "orgŁIV": 174870, "orgŁV": 145725, orgPsV: 116580, "orgŁVI": 87435 };
  function odrolnienie({ klasa, m2, dom, cenaM2 = 0 }) {
    const st = NAL[klasa]; if (!st || !(m2 > 0)) return { platne: false, nal: 0, rocz: 0, razem: 0, m2: 0 };
    const p = Math.max(0, m2 - (dom ? 500 : 0)), pelna = st * p / 1e4, nal = Math.max(0, pelna - cenaM2 * p), rocz = pelna * .1; return { platne: true, m2: p, pelna, nal, rocz, razem: nal + rocz * 10 };
  }
  /* oznaczenie z ewidencji (RIIIa, ŁIV, PsIII, S-RIIIb, Br-RIVa) → klucz stawki; klasy IV do VI bez torfu są bez opłat */
  function klucz(o) { const m = /(R|Ł|Ps)(I{1,3}[ab]?|IV[ab]?|VI?z?)$/.exec(String(o || "").replace(/\s/g, "")); if (!m) return null; const k = m[1] === "Ps" ? "Ł" + m[2] : m[1] + m[2]; return NAL[k] ? k : /I{3}$/.test(k) && m[1] === "R" ? "RIIIa" : "wolne"; }

  /* ---------- miejsce na dom ---------- */
  const odcD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const doGranicy = (P, x, y) => { let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, odcD(x, y, P[i], P[(i + 1) % P.length])); return d; };
  const wewn = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const poleP = P => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); return Math.abs(s) / 2; };
  /* najmniejsza szerokość działki: rozstaw równoległych prostych wzdłuż jej boków */
  function szerokosc(P) { let m = Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) continue; const T = P.map(q => ((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / l); m = Math.min(m, Math.max(...T) - Math.min(...T)); } return m; }
  const DOMY = [[14, 10], [12, 8], [10, 10], [9, 7]];
  /* P: granica działki w metrach; odst: odległość ścian od granicy. Zwraca pole do zabudowy i największy dom z listy, który się w nim mieści. */
  function koperta(P, odst = 4, domy = DOMY) {
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, m2 = poleP(P), s = Math.max(.5, Math.max(w, h) / 160), I = Math.ceil(w / s), J = Math.ceil(h / s), M = new Uint8Array(I * J); let n = 0;
    for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) { const x = x0 + (i + .5) * s, y = y0 + (j + .5) * s; if (wewn(P, x, y) && doGranicy(P, x, y) >= odst - s * .25) { M[j * I + i] = 1; n++; } }
    const wolne = (x, y) => { const i = Math.floor((x - x0) / s), j = Math.floor((y - y0) / s); return i >= 0 && j >= 0 && i < I && j < J && M[j * I + i] === 1; };
    const K = new Set(); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) K.add(Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI + 360) % 90); }); for (let a = 0; a < 90; a += 15) K.add(a);
    let dom = null; const kr = Math.max(1, Math.floor(1 / s)); szukaj: for (const [a, b] of domy) for (const k0 of [...K].slice(0, 24)) for (const k of [k0, k0 + 90]) {
      const c = Math.cos(k * Math.PI / 180), z = Math.sin(k * Math.PI / 180), B = []; for (let u = -a / 2; u <= a / 2 + .01; u += a / Math.ceil(a / 2)) for (const v of [-b / 2, b / 2]) B.push([u, v]); for (let v = -b / 2; v <= b / 2 + .01; v += b / Math.ceil(b / 2)) for (const u of [-a / 2, a / 2]) B.push([u, v]);
      const O = B.map(([u, v]) => [u * c - v * z, u * z + v * c]); O.sort((p, q) => Math.hypot(...q) - Math.hypot(...p));
      let naj = null; for (let j = 0; j < J; j += kr) for (let i = 0; i < I; i += kr) { if (!M[j * I + i]) continue; const x = x0 + (i + .5) * s, y = y0 + (j + .5) * s; if (!O.every(q => wolne(x + q[0] * (1 - s / Math.hypot(...q)), y + q[1] * (1 - s / Math.hypot(...q))))) continue; const d = doGranicy(P, x, y); if (naj && d <= naj.d) continue;
        /* siatka tylko wskazuje miejsce; o wyniku decyduje dokładna odległość ścian od granic */
        for (const [u, v] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) { const X1 = x + u * s / 2, Y1 = y + v * s / 2; if (O.every(q => wewn(P, X1 + q[0], Y1 + q[1]) && doGranicy(P, X1 + q[0], Y1 + q[1]) >= odst - .05)) { naj = { a, b, k, x: X1, y: Y1, d }; break; } } }
      if (naj) { dom = naj; break szukaj; }
    }
    return { m2, pole: n * s * s, s, I, J, x0, y0, M, dom, szer: szerokosc(P) };
  }

  /* ---------- hałas: siatka 20 m w PL-1992, bloki 40,96 km ---------- */
  const BLOK = 40960, blok = ([n, e]) => { const i = Math.floor(e / BLOK), j = Math.floor(n / BLOK); return { id: `${i}_${j}`, x: Math.floor((e - i * BLOK) / 20), y: 2047 - Math.floor((n - j * BLOK) / 20) }; };
  const DB = ["", "55 do 60 dB", "60 do 65 dB", "65 do 70 dB", "70 do 75 dB", "75 do 80 dB", "ponad 80 dB"];

  /* najwyższe stawki podatku od nieruchomości na 2027 r. (M.P. 2026 poz. 741), zł za m² rocznie; gmina może ustalić niższe */
  const POD = { grunt: .80, mieszkalne: 1.29, gruntFirmy: 1.49, firmy: 36.49, pozostale: 12.33 };
  /* pow: cała działka; dom: powierzchnia użytkowa; firma: działalność gospodarcza. Podatek zaokrągla się do pełnych złotych. */
  const podatek = ({ pow = 0, dom = 0, firma = false }) => { const g = pow * (firma ? POD.gruntFirmy : POD.grunt), b = dom * (firma ? POD.firmy : POD.mieszkalne); return { grunt: g, dom: b, razem: Math.round(g + b) }; };
  root.ZakupModel = { podatek, POD, naM2, udzial, czytaj, sprzedaze, rozklad, wKregu, taksa, koszty, odrolnienie, klucz, NAL, koperta, wewn, doGranicy, odcD, poleP, szerokosc, blok, DB };
  if (typeof module === "object" && module.exports) module.exports = root.ZakupModel;
})(typeof window === "object" ? window : globalThis);
