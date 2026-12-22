/* Bryły 3D w kartach opowieści: chata, kościół, zamek, wóz i stacja. Mały rysownik WebGL2 bez bibliotek.
   Model to lista części. Każda ma chwilę pojawienia się (0..1), sposób (rosnie, spada, pada, jedzie) i ewentualnie chwilę zniknięcia.
   Światło: słońce z mapą cienia, światło nieba z zacienieniem zakamarków (AO), faktury liczone w cieniowaniu, korony drzew z listków. Trawa i drzewa ruszają się na wietrze.
   Makieta sama lekko się kołysze. Bez animacji stoi nieruchomo. */
window.OPOWIESCI_BRYLY = (function () {
  "use strict";
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), od = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const wek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], jed = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
  const los = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
  const BAL = 1, CEG = 2, DES = 3, BLA = 4, TEK = 5, LIS = 6, SZY = 7, WOD = 8, STR = 9, GON = 10, DRE = 11, TRA = 12, ZIE = 13; // wzory: bale, cegła, deski, blacha, napis, liście, szyba, woda, strzecha, gont albo dachówka, drewno okrągłe, trawa, ziemia

  /* ---------- klocki ---------- */
  function Model(R) {
    const cz = []; let P = null;
    const w3 = (q, n, k, w, u) => P.v.push(q[0], q[1] + (m.y0 || 0), q[2], ...n, ...k, w, ...u);
    /* gładka powierzchnia: normalna w każdym rogu osobno */
    const gl4 = (p, n, c, w, u) => { const k = typeof c === "string" ? hex(c) : c; for (const j of [0, 1, 2, 0, 2, 3]) w3(p[j], n[j], k, w, u[j]); };
    /* listek widoczny z obu stron, cieniowany jak cała korona; k: kolor w każdym rogu */
    const lisc = (p, n, k) => { for (const j of p.length < 4 ? [0, 1, 2, 2, 1, 0] : [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) w3(p[j], n, k[j], LIS, [0, 0]); };
    const f = (p, c, w = 0, uv) => { const n = jed(wek(od(p[1], p[0]), od(p[2], p[0]))), k = typeof c === "string" ? hex(c) : c, poz = Math.abs(n[1]) > .98, s = poz ? [1, 0, 0] : jed([n[2], 0, -n[0]]), g = wek(n, s), sk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      for (let i = 1; i < p.length - 1; i++) for (const j of [0, i, i + 1]) { const q = m.y0 ? [p[j][0], p[j][1] + m.y0, p[j][2]] : p[j], t = uv ? uv[j] : [sk(q, s), sk(q, g)]; P.v.push(...q, ...n, ...k, w, ...t); } };
    const m = {
      R, cz, dym: [],
      cz1(o, rys) { P = { v: [], jak: "rosnie", dl: .05, y: 0, ...o }; rys(); P.v = new Float32Array(P.v); cz.push(P); return m; },
      sciana: f,
      box(x0, y0, z0, x1, y1, z1, c, w) { const a = [x0, y0, z1], b = [x1, y0, z1], d = [x1, y1, z1], e = [x0, y1, z1], A = [x0, y0, z0], B = [x1, y0, z0], D = [x1, y1, z0], E = [x0, y1, z0]; f([a, b, d, e], c, w); f([B, A, E, D], c, w); f([b, B, D, d], c, w); f([A, a, e, E], c, w); f([e, d, D, E], c, w); },
      /* dach dwuspadowy, kalenica wzdłuż x albo z */
      dach(x0, z0, x1, z1, y, h, c, w = DES, o = {}) { const k = o.okap ?? .5, s = h / ((o.os === "z" ? x1 - x0 : z1 - z0) / 2), g = o.szczyt, gw = o.szczytW || 0;
        if (o.os === "z") { const xm = (x0 + x1) / 2, L = [x0 - k, y - k * s], Q = [x1 + k, y - k * s]; f([[L[0], L[1], z0 - k], [L[0], L[1], z1 + k], [xm, y + h, z1 + k], [xm, y + h, z0 - k]], c, w); f([[Q[0], Q[1], z1 + k], [Q[0], Q[1], z0 - k], [xm, y + h, z0 - k], [xm, y + h, z1 + k]], c, w); f([[xm, y + h, z0 - k], [xm, y + h, z1 + k], [L[0], L[1], z1 + k], [L[0], L[1], z0 - k]], c, w); f([[xm, y + h, z1 + k], [xm, y + h, z0 - k], [Q[0], Q[1], z0 - k], [Q[0], Q[1], z1 + k]], c, w); if (g) { f([[x0, y, z1], [x1, y, z1], [xm, y + h, z1]], g, gw); f([[x1, y, z0], [x0, y, z0], [xm, y + h, z0]], g, gw); } }
        else { const zm = (z0 + z1) / 2, L = [z0 - k, y - k * s], Q = [z1 + k, y - k * s]; f([[x0 - k, Q[1], Q[0]], [x1 + k, Q[1], Q[0]], [x1 + k, y + h, zm], [x0 - k, y + h, zm]], c, w); f([[x1 + k, L[1], L[0]], [x0 - k, L[1], L[0]], [x0 - k, y + h, zm], [x1 + k, y + h, zm]], c, w); f([[x0 - k, y + h, zm], [x1 + k, y + h, zm], [x1 + k, Q[1], Q[0]], [x0 - k, Q[1], Q[0]]], c, w); f([[x1 + k, y + h, zm], [x0 - k, y + h, zm], [x0 - k, L[1], L[0]], [x1 + k, L[1], L[0]]], c, w); if (g) { f([[x1, y, z1], [x1, y, z0], [x1, y + h, zm]], g, gw); f([[x0, y, z0], [x0, y, z1], [x0, y + h, zm]], g, gw); } } },
      /* graniastosłup albo ostrosłup o n bokach */
      slup(cx, cz_, r0, r1, y0, y1, n, c, w = 0, a0 = 0) { const p = (r, y, i) => [cx + Math.cos(a0 + i / n * 6.28319) * r, y, cz_ - Math.sin(a0 + i / n * 6.28319) * r]; if (n >= 7 && w !== CEG && w !== BLA) { const d = r0 - r1, h = y1 - y0, l = Math.hypot(d, h), nn = i => { const a = a0 + i / n * 6.28319; return [Math.cos(a) * h / l, d / l, -Math.sin(a) * h / l]; }; for (let i = 0; i < n; i++) gl4([p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)], [nn(i), nn(i + 1), nn(i + 1), nn(i)], c, w, [[i * 6.28 / n * r0, y0], [(i + 1) * 6.28 / n * r0, y0], [(i + 1) * 6.28 / n * r0, y1], [i * 6.28 / n * r0, y1]]); }
        else for (let i = 0; i < n; i++) f(r1 ? [p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)] : [p(r0, y0, i), p(r0, y0, i + 1), [cx, y1, cz_]], c, w); if (r1) f(Array.from({ length: n }, (_, i) => p(r1, y1, i)), c, 0); },
      kolo(cx, cy, z, r, g, c, n = 12) { const p = (q, zz, i) => [cx + Math.cos(i / n * 6.28319) * q, cy + Math.sin(i / n * 6.28319) * q, zz]; for (let i = 0; i < n; i++) { f([p(r * .74, z + g, i), p(r, z + g, i), p(r, z + g, i + 1), p(r * .74, z + g, i + 1)], c); f([p(r, z, i), p(r * .74, z, i), p(r * .74, z, i + 1), p(r, z, i + 1)], c); f([p(r, z + g, i), p(r, z, i), p(r, z, i + 1), p(r, z + g, i + 1)], c); f([p(r * .74, z, i), p(r * .74, z + g, i), p(r * .74, z + g, i + 1), p(r * .74, z, i + 1)], c); } for (let i = 0; i < 4; i++) m.belka([cx - Math.cos(i * .785) * r * .8, cy - Math.sin(i * .785) * r * .8, z + g / 2], [cx + Math.cos(i * .785) * r * .8, cy + Math.sin(i * .785) * r * .8, z + g / 2], .05, c); },
      belka(a, b, g, c, w = 0) { const k = jed(od(b, a)), s = jed(wek(k, Math.abs(k[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = wek(s, k), r = (q, i, j) => [0, 1, 2].map(t => q[t] + s[t] * i * g + u[t] * j * g), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [p, q] = [K[i], K[(i + 1) % 4]]; f([r(a, ...p), r(a, ...q), r(b, ...q), r(b, ...p)].reverse(), c, w); } f(K.map(q => r(a, ...q)), c, w); f(K.map(q => r(b, ...q)).reverse(), c, w); },
      /* okrągły bal albo żerdź: gładki bok, na końcach słoje */
      walec(a, b, r0, r1, c, w = DRE, n = 8) { const k = jed(od(b, a)), t = jed(wek(k, Math.abs(k[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = wek(t, k), dl = Math.hypot(...od(b, a)), N = i => { const q = i / n * 6.28319, x = Math.cos(q), y = Math.sin(q); return [0, 1, 2].map(j => t[j] * x + u[j] * y); }, p = (q, r, i) => { const o = N(i); return [0, 1, 2].map(j => q[j] + o[j] * r); };
        for (let i = 0; i < n; i++) gl4([p(a, r0, i + 1), p(a, r0, i), p(b, r1, i), p(b, r1, i + 1)], [N(i + 1), N(i), N(i), N(i + 1)], c, w, [[0, (i + 1) / n * r0 * 6.28], [0, i / n * r0 * 6.28], [dl, i / n * r0 * 6.28], [dl, (i + 1) / n * r0 * 6.28]]);
        const ko = w === DRE ? hex(typeof c === "string" ? c : "#b98a58").map(v => Math.min(1, v * 1.28 + .06)) : c; f(Array.from({ length: n }, (_, i) => p(a, r0, i)), ko); f(Array.from({ length: n }, (_, i) => p(b, r1, -i)), ko); },
      /* gładka elipsoida, obrócona o kąt k w pionie */
      elip(x, y, z, rx, ry, rz, c, k = 0, w = 0, a = 7, b = 10) { const ck = Math.cos(k), sk = Math.sin(k), p = (i, j) => { const v = -1.5708 + i / a * 3.14159, h = j / b * 6.28319, e = [Math.cos(v) * Math.cos(h), Math.sin(v), -Math.cos(v) * Math.sin(h)], o = (X, Y, Z) => [X * ck - Y * sk, X * sk + Y * ck, Z], q = o(e[0] * rx, e[1] * ry, e[2] * rz), n = jed(o(e[0] / rx, e[1] / ry, e[2] / rz)); return [[x + q[0], y + q[1], z + q[2]], n, [h * rx, v * ry]]; };
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; gl4(q.map(v => v[0]), q.map(v => v[1]), c, w, q.map(v => v[2])); } },
      kula(x, y, z, r, c, s = 1) { m.elip(x, y, z, r, r * s, r, c); },
      napis(x, y, z, w, h, nr) { f([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], "#ffffff", TEK, [[0, (nr + 1) / 8], [1, (nr + 1) / 8], [1, nr / 8], [0, nr / 8]]); },
      swierk(x, z, h, c = "#3f6b45") { const b = hex(c), T = 14; m.walec([x, 0, z], [x, h * .95, z], h * .03, h * .006, "#6a4a33", DRE, 6);
        for (let i = 0; i < T; i++) { const e = i / T, r = h * (.225 * (1 - e) ** .85 + .018), y = h * (.15 + .78 * e), n = 17 - i; for (let j = 0; j < n; j++) { const l = los(i * 31 + j * 7 + x * 3 + z), a = (j + (i % 2) * .5 + (l - .5) * .5) / n * 6.283, q = r * (.82 + .32 * l), sz = r * .2 + h * .009, C = Math.cos(a), S = Math.sin(a), yy = y + (l - .5) * h * .03, o = q * .52, k = .72 + .45 * los(j + i * 5 + z), w = v => b.map((g, t) => Math.min(1, g * v * k + (t === 1 ? .02 : 0)));
          lisc([[x, yy + r * .3, z], [x + C * o - S * sz, yy + r * .03, z + S * o + C * sz], [x + C * q, yy - r * .3, z + S * q], [x + C * o + S * sz, yy + r * .03, z + S * o - C * sz]], jed([C * .8, .62, S * .8]), [w(.5), w(.95), w(1.4), w(.95)]); } }
        m.slup(x, z, h * .024, 0, h * .9, h * 1.02, 5, c); },
      lipa(x, z, h, c = "#6f9a4d") { const b = hex(c); m.walec([x, 0, z], [x + h * .01, h * .5, z], h * .036, h * .022, "#6b5140", DRE, 8);
        const K = [[0, .74, 0, .2], [.15, .62, .05, .17], [-.14, .63, .08, .17], [.03, .6, -.16, .17], [-.05, .57, .17, .15], [.09, .83, -.02, .13], [-.1, .79, -.06, .14]];
        K.forEach(([dx, y, dz, r], i) => { const X = x + dx * h * (.9 + .3 * los(i + x)), Y = y * h, Z = z + dz * h * (.9 + .3 * los(i + z)), R = r * h; if (i < 5) m.walec([x, h * .4, z], [X, Y, Z], h * .016, h * .007, "#6b5140", DRE, 5); m.elip(X, Y, Z, R * .8, R * .74, R * .8, b.map(v => v * .5), 0, LIS, 5, 8);
          for (let j = 0; j < 150; j++) { const v = 1 - 2 * (j + .5) / 150, q = Math.sqrt(1 - v * v), a = j * 2.39996 + i, n = [Math.cos(a) * q, v, Math.sin(a) * q], l = los(j * 3 + i * 17 + x), l2 = los(j * 5 + i * 29 + z), d = R * (.8 + .32 * l), s = h * (.015 + .014 * l2), t = jed(wek(n, [l - .5, .4, l2 - .5])), u = wek(n, t), g = [X + n[0] * d, Y + n[1] * d * .92, Z + n[2] * d], e = (A, B, N) => [0, 1, 2].map(k => g[k] + t[k] * A * s + u[k] * B * s + n[k] * N * s), o = (.72 + .24 * (v * .5 + .5) + .2 * (l2 - .4)) * (.8 + (Y + n[1] * d - h * .45) / h * .8), kk = b.map((w, k) => Math.min(1, w * o + (k === 0 ? .06 * l : 0)));
            lisc([e(-1, 0, .1), e(0, -.8, .5), e(1, 0, -.35), e(0, .8, .5)], jed([n[0] + dx, n[1] + .35, n[2] + dz]), [kk, kk, kk, kk]); } }); },
      /* kępa trawy albo zielska */
      kepa(x, z, y, h, c, n = 7) { const b = hex(c); for (let i = 0; i < n; i++) { const l = los(i * 13 + x * 7 + z * 3), a = l * 6.283, q = h * (.6 + .5 * los(i + x)), C = Math.cos(a), S = Math.sin(a), g = h * .07, X = x + C * h * .12, Z = z + S * h * .12, d = b.map(v => v * .62), t = b.map(v => Math.min(1, v * (1 + .35 * l))); lisc([[X - S * g, y, Z + C * g], [X + S * g, y, Z - C * g], [X + C * q * .45, y + q, Z + S * q * .45]], jed([C * .3, 1, S * .3]), [d, d, t]); } },
      kon(x, z, c, k = 1) { const X = v => x + v * k, Y = v => v * k, Z = v => z + v * k, g = "#2f2018", w = (a, b, r0, r1, kol = c) => m.walec([X(a[0]), Y(a[1]), Z(a[2])], [X(b[0]), Y(b[1]), Z(b[2])], r0 * k, r1 * k, kol, 0, 8), e = (a, y, rx, ry, rz, kat, kol = c) => m.elip(X(a), Y(y), z, rx * k, ry * k, rz * k, kol, kat);
        e(-.1, 1.22, .86, .36, .3, 0); e(-.68, 1.27, .4, .4, .32, 0); e(.48, 1.26, .38, .4, .3, 0);
        for (const [a, b] of [[-.74, .19], [-.74, -.19], [.52, .17], [.52, -.17]]) { const o = a < 0 ? -.07 : .03; w([a, 1.15, b], [a + o, .55, b], .16, .075); w([a + o, .57, b], [a + o * .4, .1, b], .07, .05); w([a + o * .4, .12, b], [a + o * .4 + .03, 0, b], .06, .085, g); }
        w([.6, 1.35, 0], [1.08, 2, 0], .27, .15); e(1.12, 2.02, .2, .19, .14, -.6); w([1.14, 2.03, 0], [1.52, 1.72, 0], .14, .085); e(1.52, 1.72, .1, .09, .08, -.6, g); for (const b of [-.07, .07]) w([1.05, 2.14, b], [1.02, 2.32, b], .045, .012);
        w([.62, 1.62, 0], [1.02, 2.24, 0], .07, .05, g); w([-1.02, 1.42, 0], [-1.22, .62, 0], .07, .09, g); },
      czlek(x, z, c, y = 0) { const b = hex(c), nog = b.map(v => v * .45), w = (a, d, r0, r1, k) => m.walec([x + a[0], y + a[1], z + a[2]], [x + d[0], y + d[1], z + d[2]], r0, r1, k, 0, 8); for (const s of [-.1, .1]) { w([s, .72, 0], [s, .08, 0], .095, .07, nog); m.elip(x + s, y + .06, z + .05, .075, .06, .13, "#33261d"); }
        m.slup(x, z, .25, .19, y + .5, y + 1.05, 10, c); m.elip(x, y + 1.1, z, .22, .22, .15, c); for (const s of [-1, 1]) { w([s * .2, 1.2, 0], [s * .29, .88, .04], .065, .055, c); w([s * .29, .88, .04], [s * .24, .64, .15], .05, .04, "#dcae88"); } m.elip(x, y + 1.47, z, .135, .16, .14, "#e3b48c"); m.slup(x, z, .23, .22, y + 1.55, y + 1.58, 12, "#4e3726"); m.slup(x, z, .15, .12, y + 1.57, y + 1.74, 10, "#5b3f28"); }
    };
    return m;
  }

  /* ---------- modele ---------- */
  const MODELE = {
    /* las, wyrąb, pieńki, dom z bali */
    chata() {
      const m = Model(13), dr = [[-8, -5], [-5.2, -8], [-1, -9], [3.4, -8.4], [7.6, -6.4], [9.4, -2], [9, 3.4], [-9.6, .6], [-8.8, 5.4], [-4.6, 8.4], [5.4, 7.8], [.6, 9.6], [-2.4, -.4], [2.2, 1.8], [-.2, 4.8], [4.6, -2.8], [-5, 2.2]];
      dr.forEach(([x, z], i) => { const zost = i % 4 === 1 && i < 12, h = 5.6 + los(i) * 2.4; m.cz1({ od: -1, do: zost ? 2 : .05 + (i / dr.length) * .16, jak: "pada", kat: los(i + 5) * 6.28, px: x, pz: z, dl: .05 }, () => m.swierk(x, z, h, los(i) > .5 ? "#3f6b45" : "#4d7a4a")); if (!zost && i < 12) m.cz1({ od: .07 + (i / dr.length) * .16, dl: .02 }, () => { m.walec([x, 0, z], [x, .42, z], .33, .27, "#7d5b3f", DRE, 11); m.slup(x, z, .22, .22, .42, .425, 11, "#e8cda3"); }); });
      [[-4, -2.6], [0, -2.6], [4, -2.6], [-4, 2.6], [0, 2.6], [4, 2.6]].forEach(([x, z], i) => m.cz1({ od: .25 + i * .009, jak: "spada" }, () => m.kula(x, .12, z, .48, "#a3a199", .6)));
      const N = 9, h = .29; for (let i = 0; i < N; i++) m.cz1({ od: .31 + i * .021, jak: "spada", dl: .035 }, () => { const y = .3 + i * h, a = "#b5824f", b = "#a87546", g = .14; const z = i % 2 ? .0 : .02;
        const W = (p, q, k) => m.walec(p, q, .165, .155, k); W([-4.4, y, -2.6], [4.4, y, -2.6], a); W([-4, y + .14, -3], [-4, y + .14, 3], b); W([4, y + .14, -3], [4, y + .14, 3], b); // przerwy na drzwi i okna w ścianie od frontu
        for (const [p, q] of i < 7 ? (i > 1 && i < 6 ? [[-4.35, -3], [-2, -.5], [.6, 1.7], [2.9, 4.35]] : [[-4.35, -.5], [.6, 4.35]]) : [[-4.35, 4.35]]) W([p, y, 2.6], [q, y, 2.6], a); });
      for (let i = 0; i < 7; i++) m.cz1({ od: .52 + i * .012, jak: "spada", dl: .03 }, () => { const x = -4.2 + i * 1.4; m.walec([x, 2.75, -3.1], [x, 5.3, 0], .09, .08, "#c99a63"); m.walec([x, 2.75, 3.1], [x, 5.3, 0], .09, .08, "#c99a63"); });
      for (let i = 0; i < 6; i++) m.cz1({ od: .63 + i * .024, dl: .03, jak: "spada", wys: 1.5 }, () => { for (const s of [-1, 1]) { const a = i / 6, b = (i + 1) / 6, z0 = 3.45 * (1 - a), z1 = 3.45 * (1 - b), y0 = 2.62 + 2.85 * a, y1 = 2.62 + 2.85 * b, p = [[-4.8, y0, s * z0], [4.8, y0, s * z0], [4.8, y1, s * z1], [-4.8, y1, s * z1]], g = [[-4.8, y0 + .3, s * z0], [4.8, y0 + .3, s * z0], [4.8, y1 + .22, s * z1], [-4.8, y1 + .22, s * z1]], c = i % 2 ? "#cdb06a" : "#c3a45d"; if (s < 0) { p.reverse(); g.reverse(); } m.sciana(g, c, STR); m.sciana([...p].reverse(), "#8f7440"); m.sciana(s > 0 ? [p[0], p[1], g[1], g[0]] : [p[2], p[3], g[3], g[2]], "#b8995a", STR); m.sciana(s > 0 ? [p[1], p[2], g[2], g[1]] : [p[1], p[2], g[2], g[1]], "#b8995a", STR); m.sciana(s > 0 ? [p[3], p[0], g[0], g[3]] : [p[3], p[0], g[0], g[3]], "#b8995a", STR); } });
      m.cz1({ od: .66 }, () => { for (const x of [-4, 4]) { const p = [[x, 2.8, 2.5], [x, 2.8, -2.5], [x, 5.1, 0]]; m.sciana(p, "#b08556", DES); m.sciana([...p].reverse(), "#b08556", DES); } });
      m.cz1({ od: .79, jak: "spada" }, () => m.box(-.45, 3.6, -.45, .45, 6.3, .45, "#d8d0c0"));
      m.cz1({ od: .8 }, () => { m.box(-.5, .2, 2.5, .6, 2.15, 2.62, "#6b4526", DES); for (const x of [-2.5, 2.3]) { m.box(x - .58, .85, 2.52, x + .62, 1.95, 2.66, "#f4efe2"); m.box(x - .46, .96, 2.6, x + .5, 1.84, 2.7, "#6f93a8", SZY); m.box(x - .02, .96, 2.66, x + .06, 1.84, 2.73, "#f4efe2"); m.box(x - .46, 1.36, 2.66, x + .5, 1.44, 2.73, "#f4efe2"); } m.box(-.8, 0, 2.7, .9, .2, 3.4, "#a9a69a"); });
      m.cz1({ od: .85 }, () => { m.slup(6.4, 4.6, .7, .7, 0, .8, 8, "#a07a50", DES); m.walec([7.8, 0, 3.4], [7.8, 3.4, 3.4], .12, .1, "#7d5a3a"); m.walec([9.4, 2.2, 2.2], [6.4, 4.5, 4.6], .09, .05, "#8d6844"); m.belka([6.4, 4.5, 4.6], [6.4, 1, 4.6], .025, "#5c452f"); });
      for (let i = 0; i < 9; i++) m.cz1({ od: .87 + i * .006 }, () => { const x = -8 + i * .8, z = 6.6; m.walec([x, 0, z], [x, 1.15, z], .07, .06, "#a98a63"); m.walec([x, .45, z], [x + .8, .47, z], .045, .035, "#a98a63"); m.walec([x, .87, z], [x + .8, .85, z], .04, .045, "#a98a63"); });
      m.cz1({ od: .92 }, () => { m.czlek(1.8, 4.6, "#7c3f3a"); m.czlek(2.6, 5.1, "#46607a"); }); m.dym.push({ x: 0, y: 6.4, z: 0, od: .9 }); m.bez = [[-4.2, -2.8, 4.2, 2.8]]; m.srodek = [0, 2.4, 0]; m.zblizenie = .93; m.wid = [.56, .34, 0]; return m;
    },
    /* stary kościół i dzwonnica, rozbiórka, nowy neogotycki kościół z wbudowaną wieżą */
    kosciol() {
      const m = Model(31), C = "#b5694a", C2 = "#a85c40", H = "#7d8386", J = "#e8dfcf";
      const okno = (x, z, y, h, s, oz) => { const d = .12, w = .75; if (oz) m.box(x - w, y, z - d, x + w, y + h, z + d, "#6f8b99", SZY); else m.box(x - d, y, z - w, x + d, y + h, z + w, "#6f8b99", SZY); if (oz) { m.box(x - w * .55, y + h, z - d, x + w * .55, y + h + .8, z + d, "#6f8b99", SZY); m.box(x - .07, y, z - d * 1.6, x + .07, y + h + .7, z + d * 1.6, J); } };
      m.cz1({ od: -1, do: .24, dl: .1 }, () => { m.box(-8, 0, -5, 11, 8, 5, C, CEG); m.dach(-8, -5, 11, 5, 8, 6, "#9a4a36", GON, { szczyt: C, szczytW: CEG }); for (const x of [-4, 1, 6]) okno(x, 5, 2.4, 3, 0, 1); m.box(11, 0, -3.4, 16, 7, 3.4, C2, CEG); m.dach(11, -3.4, 16, 3.4, 7, 4, "#9a4a36", GON, { szczyt: C2, szczytW: CEG }); });
      m.cz1({ od: -1 }, () => { m.box(-17.5, 0, -8.5, -11.5, 17, -2.5, "#a2593f", CEG); for (const y of [9, 13]) { m.box(-15.2, y, -2.6, -13.8, y + 2.2, -2.35, "#3d2b26"); m.box(-11.65, y, -6.2, -11.35, y + 2.2, -4.8, "#3d2b26"); } });
      m.cz1({ od: -1, do: .3, dl: .08 }, () => m.slup(-14.5, -5.5, 4.6, 0, 17, 22, 4, "#7b4636", BLA, .7854));
      const lat = [.34, .43, .52]; // mury rosną warstwami
      lat.forEach((t, i) => m.cz1({ od: t, dl: .08, y: i * 4 }, () => { const a = i * 4, b = a + 4, q = i === 2 ? b - .5 : b; m.box(-11.5, a, -8, 13, q, 8, C, CEG); m.box(-9, a, 8, -1, q, 12.5, C2, CEG); m.box(-9, a, -12.5, -1, q, -8, C2, CEG); m.slup(13, 0, 8.3, 8.3, a, q, 8, C, CEG, .3927); for (const x of [1.5, 5.5, 9.5]) m.box(x - .55, a, 8, x + .55, i === 2 ? a + 1.6 : b, 9.3, C2, CEG); for (const x of [-9.4, -1.6]) m.box(x, a, 12.3, x + 1.1, i === 2 ? a + 3.4 : b, 13.6, C2, CEG); }));
      m.cz1({ od: .53, dl: .04, y: 3 }, () => { for (const x of [3.5, 7.5, 11.4]) okno(x, 8.05, 3.4, 4.4, 0, 1); okno(-5, 12.55, 3.4, 5, 0, 1); m.box(-6.4, 0, 12.5, -3.6, 0.1, 12.9, J); });
      m.cz1({ od: .6, dl: .07, y: 11.5 }, () => { m.dach(-11.5, -8, 13, 8, 11.5, 9, H, BLA, { szczyt: C, szczytW: CEG, okap: .4 }); m.slup(13, 0, 8.9, 0, 11.5, 20.5, 8, H, BLA, .3927); m.dach(-9, -12.6, -1, 12.6, 11.5, 6.5, H, BLA, { os: "z", okap: .1 }); });
      m.cz1({ od: .66, dl: .06, y: 11 }, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = 4.7 - i * .82; m.box(-5 - w, 11.5 + i * 1.35, s > 0 ? 12.3 : -13.1, -5 + w, 11.5 + (i + 1) * 1.35, s > 0 ? 13.1 : -12.3, C, CEG); } for (let i = 0; i < 7; i++) { const w = 8.4 - i * 1.25; m.box(-11.9, 11.5 + i * 1.6, -w, -11, 11.5 + (i + 1) * 1.6, w, C, CEG); } });
      m.cz1({ od: .72, dl: .06, y: 17 }, () => { m.slup(-14.5, -5.5, 3.5, 3.3, 17, 25, 8, "#aa5f45", CEG, .3927); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.belka([-14.5 + Math.cos(a) * 2.95, 20, -5.5 - Math.sin(a) * 2.95], [-14.5 + Math.cos(a) * 2.95, 23, -5.5 - Math.sin(a) * 2.95], .42, "#3d2b26"); } });
      m.cz1({ od: .78, dl: .07, y: 25 }, () => { m.slup(-14.5, -5.5, 4, 0, 25, 38, 8, "#5e6566", BLA, .3927); m.belka([-14.5, 37.6, -5.5], [-14.5, 40.4, -5.5], .11, "#d2a13a"); m.belka([-15.2, 39.5, -5.5], [-13.8, 39.5, -5.5], .11, "#d2a13a"); });
      m.cz1({ od: .9, dl: .05, y: 11.5 }, () => { const M = "#a56f4a"; m.dach(-11.5, -8, 13, 8, 11.6, 9.03, M, BLA, { okap: .5 }); m.slup(13, 0, 9.05, 0, 11.6, 20.65, 8, M, BLA, .3927); m.dach(-9, -12.7, -1, 12.7, 11.6, 6.55, M, BLA, { os: "z", okap: .15 }); });
      m.cz1({ od: .84 }, () => { for (let i = 0; i < 22; i++) { const x = -21 + i * 2; if (i === 12) continue; m.box(x, 0, 18.6, x + 1.6, .9, 19, "#b06a4c", CEG); m.belka([x + .8, .9, 18.8], [x + .8, 2.4, 18.8], .09, "#474d50"); m.belka([x - .2, 2.2, 18.8], [x + 1.8, 2.2, 18.8], .06, "#474d50"); } });
      [[-25, 7], [-24, -13], [27, 5], [25, -9], [11, -21], [-7, -23]].forEach(([x, z], i) => m.cz1({ od: -1 }, () => m.lipa(x, z, 10 + los(i) * 4))); m.skalaY = .86; m.srodek = [0, 13.5, 0]; m.zblizenie = 1.06; m.wid = [.6, .26, 0]; return m;
    },
    /* drewniany dwór na kopcu, opis z 1565 r. */
    zamek() {
      const m = Model(27), D = "#a9794a", S = "#7c5836", W = "#7f9fae";
      m.cz1({ od: -1 }, () => { m.slup(0, 0, 21, 21, .02, .06, 48, "#7d9560", TRA); m.slup(0, 0, 17, 13.5, 0, 3, 48, "#8fae62", TRA); m.sciana(Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * 6.28319) * 13.5, 3.01, -Math.sin(i / 48 * 6.28319) * 13.5]), "#b7a673", TRA); });
      m.cz1({ od: .02, do: .3, dl: .12, y: .06 }, () => m.sciana(Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * 6.28319) * 21, .13, -Math.sin(i / 48 * 6.28319) * 21]), W, WOD));
      const y = 3, dom = (x0, z0, x1, z1, h, r, c = D, d = S, o = {}) => { m.box(x0, y, z0, x1, y + h, z1, c, BAL); m.dach(x0, z0, x1, z1, y + h, r, d, GON, { szczyt: c, szczytW: DES, okap: .6, ...o }); };
      const okna = (z, L, h = 1.3) => { for (const x of L) { m.box(x - .7, y + h, z - .1, x + .7, y + h + 1.2, z + .1, "#7f8f7e", SZY); m.box(x - .06, y + h, z - .15, x + .06, y + h + 1.2, z + .16, S); } };
      m.cz1({ od: .13, dl: .07 }, () => { for (let i = 0; i < 9; i++) { const z = 13 + i * 1.1, h = 3 - i * .32; m.box(-2, h - .15, z, 2, h + .1, z + .95, "#a97f4f", DES); if (i % 2 === 0) for (const x of [-1.9, 1.9]) { m.belka([x, 0, z + .4], [x, h + 1.2, z + .4], .13, S); if (i < 8) m.belka([x, h + 1.1, z + .4], [x, h + .5, z + 2.6], .09, S); } } });
      m.cz1({ od: .25, dl: .06, y }, () => { m.box(-3.4, y, 9, -1.5, y + 3, 12.4, D, BAL); m.box(1.5, y, 9, 3.4, y + 3, 12.4, D, BAL); m.box(-3.4, y + 3, 9, 3.4, y + 5.4, 12.4, "#b98a58", BAL); m.dach(-3.4, 9, 3.4, 12.4, y + 5.4, 3, S, GON, { szczyt: D, szczytW: DES }); m.box(-.55, y + 3.8, 12.3, .55, y + 4.6, 12.6, "#2f2a26"); for (const x of [-.3, 0, .3]) m.belka([x, y + 3.8, 12.64], [x, y + 4.6, 12.64], .04, "#b9bec2"); });
      m.cz1({ od: .38, dl: .07, y }, () => { dom(-7, -7, 5, -.5, 3.6, 4.2, "#c08a55", "#7a5230"); okna(-.45, [-5, -2.4, .2]); m.box(2.4, y, -.6, 3.8, y + 2.4, -.3, "#5c3b1e", DES); });
      m.cz1({ od: .53, dl: .05, y }, () => { for (const x of [-5.8, -2.4]) { m.box(x, y, -.4, x + 1.9, y + .7, .9, "#8d8a80"); m.box(x + .2, y + .7, -.3, x + 1.7, y + .8, .85, "#4a3019", DES); } });
      m.cz1({ od: .64, dl: .06, y }, () => { dom(-11.5, 1.5, -7.8, 6.3, 2.6, 2.4, "#b98e60", S, { os: "z" }); m.box(-10.2, y + 3.4, 3.2, -9.2, y + 6.4, 4.2, "#a08c80"); }); m.dym.push({ x: -9.7, y: 9.6, z: 3.7, od: .68 });
      m.cz1({ od: .77, dl: .07, y }, () => { dom(7.2, -7.5, 11, 6.5, 2.8, 2.6, "#a9794a", "#6f4f30", { os: "z" }); for (let i = 0; i < 6; i++) m.box(7.05, y, -6.6 + i * 2.2, 7.3, y + 1.9, -5.4 + i * 2.2, "#3f2a18", DES); });
      m.cz1({ od: .82, dl: .04, y }, () => { m.y0 = y; m.kon(4.8, 3, "#7a5230"); m.kon(4.2, 5.4, "#5f4023"); m.kon(-3.4, 4.6, "#8f6a45"); m.y0 = 0; });
      m.cz1({ od: .89, dl: .06, y }, () => dom(-6.4, -12, 2.2, -8.6, 2.8, 2.6, "#a9794a", S));
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (Math.abs(Math.sin(a) + 1) < .03 || Math.sin(-a) > .965) continue; m.cz1({ od: .3 + i * .001, y }, () => (m.walec([Math.cos(a) * 13, y - .2, -Math.sin(a) * 13], [Math.cos(a) * 13, y + 1.5, -Math.sin(a) * 13], .22, .2, "#8a6440"), m.slup(Math.cos(a) * 13, -Math.sin(a) * 13, .2, .02, y + 1.5, y + 2, 8, "#a87d52"))); }
      m.bezR = 21.3; m.srodek = [0, 4, 1]; m.zblizenie = .92; m.wid = [.5, .5, 0]; return m;
    },
    /* wóz na wyprawę wojenną, lista z 1521 r. */
    woz() {
      const m = Model(6.4), D = "#a9794a", S = "#6d4a2a";
      m.cz1({ od: -1 }, () => { m.box(-3.6, 1, -.8, .4, 1.12, .8, D, DES); for (const z of [-.86, .78]) m.box(-3.6, 1.1, z, .4, 1.65, z + .08, D, BAL); for (const x of [-3.66, .34]) m.box(x, 1.1, -.86, x + .08, 1.65, .86, D, BAL); for (const x of [-2.8, -.4]) { m.belka([x, .62, -1.1], [x, .62, 1.1], .06, S); for (const z of [-1.15, 1.02]) m.kolo(x, .62, z, .62, .12, S); } m.belka([.4, .85, 0], [3.6, .95, 0], .06, S); });
      [[1.6, -.62, "#7a5230"], [1.6, .62, "#8f6a45"], [4, -.62, "#5f4023"], [4, .62, "#7a5230"]].forEach(([x, z, c], i) => m.cz1({ od: .02 + i * .022, jak: "jedzie", z: 4, dl: .05 }, () => m.kon(x, z, c, .82)));
      m.cz1({ od: .14, jak: "spada" }, () => { m.box(-.35, 1.65, -.7, .1, 1.75, .7, D, DES); m.czlek(-.1, 0, "#3b5b7a", 1.75); });
      m.cz1({ od: .25, jak: "jedzie", z: -4, dl: .05 }, () => { m.czlek(-1.4, 2.4, "#8c2f39"); m.belka([-1.1, 0, 2.45], [-1.1, 2.9, 2.45], .03, S); m.slup(-1.1, 2.45, .09, 0, 2.85, 3.3, 4, "#aab2b8"); m.belka([-1.65, .4, 2.5], [-1.9, 1.1, 2.5], .03, "#aab2b8"); });
      m.cz1({ od: .36, jak: "jedzie", z: -4, dl: .05 }, () => { m.czlek(-3.2, 2.5, "#5b6b2f"); m.belka([-2.9, 0, 2.55], [-2.9, 2.5, 2.55], .03, S); m.slup(-2.9, 2.55, .06, 0, 2.45, 3.1, 4, "#aab2b8"); });
      for (let i = 0; i < 3; i++) m.cz1({ od: .47 + i * .02, jak: "spada" }, () => { m.kula(-3.1 + i * .42, 1.36, -.45, .22, "#c0604e", 1.25); m.belka([-3.1 + i * .42, 1.55, -.45], [-3.1 + i * .42, 1.85, -.45], .04, "#efe6d2"); });
      const wor = (x, z, c) => { m.slup(x, z, .27, .3, 1.12, 1.6, 8, c); m.slup(x, z, .3, .1, 1.6, 1.86, 8, c); m.slup(x, z, .1, .17, 1.86, 1.98, 8, c); };
      m.cz1({ od: .56, jak: "spada" }, () => { wor(-3.1, .4, "#cdbf8d"); wor(-2.5, .42, "#c5b680"); }); m.cz1({ od: .66, jak: "spada" }, () => { wor(-1.9, .4, "#e3d6b0"); wor(-1.8, -.35, "#dccfa6"); wor(-1.3, .42, "#e3d6b0"); });
      for (let i = 0; i < 30; i++) m.cz1({ od: .755 + i * .0035, jak: "spada", dl: .03 }, () => { const x = -1.18 + (i % 3) * .32, z = -.5 + (Math.floor(i / 3) % 2) * .34 - 0, y = 1.12 + Math.floor(i / 6) * .14; m.slup(x, z, .155, .155, y, y + .125, 9, i % 2 ? "#f2cf63" : "#eac050"); });
      m.cz1({ od: .9, jak: "spada" }, () => { m.slup(-.5, .45, .2, .24, 1.12, 1.4, 10, "#8d6e43", DES); m.slup(-.5, .45, .24, .2, 1.4, 1.7, 10, "#8d6e43", DES); m.slup(-.5, .45, .245, .245, 1.36, 1.44, 10, "#4a4f52"); });
      m.bezR = 0; m.wid = [.42, .3, .5]; m.srodek = [.3, 1.1, .2]; m.zblizenie = .93; return m;
    },
    /* stacja: tabliczka zmienia nazwę, pociąg znika i wraca */
    stacja() {
      const m = Model(19), Z = "#dcb765", D = "#a5563c"; m.teksty = [["DUBIDZE", "#f4f1e6", "#1c1c1e"], ["DEUBITZ", "#f4f1e6", "#1c1c1e"], ["DUBIDZE", "#1d5fc4", "#ffffff"], ["DUBIDZE-KOLONIA", "#16307a", "#ffffff"]];
      m.cz1({ od: -1 }, () => { m.box(-18, 0, 6.2, 18, .18, 9.8, "#b7b1a4"); for (let i = 0; i < 40; i++) m.box(-17.6 + i * .9, .18, 6.7, -17.2 + i * .9, .3, 9.3, "#7a6550"); for (const z of [7.1, 8.8]) m.box(-18, .3, z, 18, .45, z + .13, "#6d6f73"); m.box(-13, 0, 2.6, 13, .5, 5.6, "#c4bfb4"); });
      m.cz1({ od: .02, dl: .1 }, () => { m.box(-6, 0, -6, 2, 6.6, 1.2, Z); m.box(2, 0, -4.8, 10, 3.5, .8, Z); m.box(-6.05, 0, -6.05, 2.05, .5, 1.25, "#8b8378"); m.box(2, 0, -4.85, 10.05, .5, .85, "#8b8378"); });
      m.cz1({ od: .1, dl: .05, y: 3.5 }, () => { m.slup(-2, -2.4, 6.6, 1.2, 6.6, 8.6, 4, D, GON, .7854); m.dach(2, -4.8, 10, .8, 3.5, 1.5, D, GON, { szczyt: Z, okap: .5 }); m.box(-3.4, 7.6, -3, -2.7, 9.6, -2.3, "#a7715a"); });
      m.cz1({ od: .12 }, () => { const o = (x, y, z) => { m.box(x - .6, y, z - .05, x + .6, y + 1.4, z + .08, "#f1eee4"); m.box(x - .48, y + .12, z, x + .48, y + 1.28, z + .12, "#5f7f92", SZY); m.box(x - .04, y + .1, z, x + .04, y + 1.3, z + .16, "#f1eee4"); }; for (const x of [-4.6, .6]) { o(x, 1.3, 1.2); o(x, 4.3, 1.2); } o(-2, 4.6, 1.2); for (const x of [6.6, 8.6]) o(x, 1.2, .8); m.box(-2.7, .5, 1.15, -1.3, 2.9, 1.32, "#6b3f2c", DES); m.box(3.4, .5, .75, 4.7, 2.7, .92, "#6b3f2c", DES); });
      const tab = (nr, a, b) => m.cz1({ od: a, do: b, dl: .015, jak: "obrot", y: 3.75 }, () => { m.box(-4.95, 3.05, 1.22, .95, 4.25, 1.4, "#2a2a2c"); m.napis(-2, 3.12, 1.43, 5.7, 1.06, nr); }); tab(0, .13, .285); tab(1, .3, .435); tab(0, .45, 2);
      const peron = (nr, a, b, w, c) => m.cz1({ od: a, do: b }, () => { for (const x of [7 - w / 2 + .3, 7 + w / 2 - .3]) m.belka([x, .5, 3.4], [x, 3.4, 3.4], .08, c); m.box(7 - w / 2, 2.2, 3.4, 7 + w / 2, 3.5, 3.5, c); m.napis(7, 2.25, 3.53, w - .1, 1.2, nr); }); peron(2, .56, .87, 4.4, "#1d4f9e"); peron(3, .89, 2, 6.4, "#16307a");
      m.cz1({ od: .57 }, () => { for (const x of [-15, 0, 15]) { m.belka([x, 0, 10.6], [x, 7.6, 10.6], .14, "#8f969b"); m.belka([x, 7, 10.6], [x, 7, 7.6], .06, "#8f969b"); } m.belka([-18, 6.4, 8], [18, 6.4, 8], .03, "#565c60"); });
      /* wagon: zaokrąglony przekrój, pas pod oknami, drzwi, wózki z kołami */
      const kolko = (x, r) => { for (const q of [6.93, 9.07]) m.walec([x, r + .45, q - .07], [x, r + .45, q + .07], r, r, "#3a3d40", 0, 14); };
      const wag = (x, c, d, p, el, czolo) => { const H = [[6.75, 1], [6.75, 3.55], [6.95, 4.05], [7.45, 4.38], [8, 4.46], [8.55, 4.38], [9.05, 4.05], [9.25, 3.55], [9.25, 1]], K = [c, d, d, d, d, d, d, c], n = H.length;
        for (let i = 0; i < n - 1; i++) { const [a, b] = H[i], [e, g] = H[i + 1]; m.sciana([[x, b, a], [x, g, e], [x + 9, g, e], [x + 9, b, a]], K[i]); } for (const [X, r] of [[x, 0], [x + 9, 1]]) { const w = H.map(([a, b]) => [X, b, a]); m.sciana(r ? w.reverse() : w, c); }
        m.box(x + .02, 1.55, 6.72, x + 8.98, 1.85, 9.28, p); for (let i = 0; i < 6; i++) if (i !== 1 && i !== 4) m.box(x + .55 + i * 1.38, 2.35, 6.71, x + 1.6 + i * 1.38, 3.35, 9.29, "#4b6675", SZY); for (const i of [1, 4]) { m.box(x + .6 + i * 1.38, 1.15, 6.7, x + 1.55 + i * 1.38, 3.45, 9.3, p); m.box(x + .75 + i * 1.38, 2.4, 6.69, x + 1.4 + i * 1.38, 3.3, 9.31, "#4b6675", SZY); }
        if (czolo) { m.box(x + 8.9, 2.3, 7.05, x + 9.04, 3.5, 8.95, "#4b6675", SZY); for (const q of [7.2, 8.6]) m.box(x + 8.9, 1.35, q, x + 9.06, 1.6, q + .25, "#fff6d0"); } m.box(x + .3, .8, 7.05, x + 8.7, 1.05, 8.95, "#33373a"); for (const k of [1.1, 2.4, 6.6, 7.9]) kolko(x + k, .36); if (el) { m.belka([x + 3.6, 4.46, 8], [x + 4.7, 5.4, 8], .05, "#53585c"); m.belka([x + 4.7, 5.4, 8], [x + 3.9, 6.35, 8], .05, "#53585c"); m.belka([x + 3.9, 6.37, 7.3], [x + 3.9, 6.37, 8.7], .06, "#53585c"); } };
      const poc = (a, b, rys) => m.cz1({ od: a, do: b, jak: "przejazd" }, rys);
      poc(.17, .29, () => { const C = "#23282b", R = "#a5342c"; m.walec([11.9, 2.35, 8], [15.7, 2.35, 8], .92, .92, C, 0, 18); m.walec([15.7, 2.35, 8], [15.95, 2.35, 8], .94, .7, "#15181a", 0, 18); for (const q of [12.8, 14]) m.walec([q, 2.35, 8], [q + .1, 2.35, 8], .95, .95, "#c79a45", 0, 18); m.walec([15.1, 3.1, 8], [15.1, 4.3, 8], .24, .32, C, 0, 12); m.elip(13.4, 3.25, 8, .35, .35, .35, C);
        m.box(9.6, 1.2, 6.85, 11.9, 3.9, 9.15, C); m.box(9.45, 3.9, 6.7, 12.1, 4.1, 9.3, "#15181a"); m.box(10.2, 2.6, 6.82, 11.4, 3.5, 9.18, "#4b6675", SZY); m.box(9.6, 1.05, 6.9, 16.1, 1.3, 9.1, R); for (const q of [10.4, 12, 13.6]) for (const y of [6.86, 9.02]) m.kolo(q, 1.15, y, .72, .12, R, 16); m.belka([10.4, 1.05, 9.22], [13.6, 1.05, 9.22], .06, "#c9cdd0"); kolko(15.2, .4); m.walec([16, 1.9, 8.6], [16.12, 1.9, 8.6], .16, .16, "#fff6d0", 0, 10); wag(.1, "#54704d", "#75706a", "#46603f"); });
      poc(.58, .72, () => { wag(-1, "#3b6fae", "#b9bec2", "#e3d9b8", 1); wag(8.3, "#3b6fae", "#b9bec2", "#e3d9b8", 0, 1); }); poc(.9, 1.001, () => { wag(-9.6, "#eceae4", "#8b9196", "#c4372f", 1); wag(-.3, "#eceae4", "#8b9196", "#c4372f", 0, 1); });
      for (let i = 0; i < 46; i++) m.cz1({ od: .73 + los(i) * .07, do: .86 + los(i + 90) * .02, dl: .04 }, () => { const x = -16 + los(i + 3) * 32, z = i % 3 ? 5.7 + los(i + 7) * 4.3 : 2.4 + los(i + 7) * 3, h = .7 + los(i + 11) * 1.7; m.kepa(x, z, i % 3 ? .1 : .4, h * 1.1, los(i + 2) > .5 ? "#7c9a4a" : "#95a85a", 11); });
      m.cz1({ od: .87 }, () => { m.box(-13, .5, 2.6, 13, .72, 5.6, "#d6d4cf"); m.box(-13, .72, 4.9, 13, .75, 5.2, "#e8b93c"); for (let i = 0; i < 3; i++) { m.belka([-11 + i * 7, .7, 3], [-11 + i * 7, 5, 3], .06, "#e8eaec"); m.box(-11.5 + i * 7, 4.9, 2.9, -10.2 + i * 7, 5.05, 3.2, "#e8eaec"); } });
      [[-13, -7], [13, -8], [-9, -11], [6, -11]].forEach(([x, z], i) => m.cz1({ od: -1 }, () => m.lipa(x, z, 7 + los(i) * 3))); m.cz1({ od: -1 }, () => { for (let i = 0; i < 420; i++) { const r = .1 + los(i + 5) * .13; m.elip(-17.8 + los(i) * 35.6, .17, 6.3 + los(i + 777) * 3.4, r, r * .7, r, los(i + 3) > .5 ? "#a39c90" : "#8d867b", 0, 0, 3, 5); } }); m.bez = [[-18.5, 2.4, 18.5, 10], [-6, -6, 10, 1.2]]; m.srodek = [0, 3.2, 1]; m.zblizenie = .84; m.wid = [.3, .27, 0]; return m;
    }
  };

  /* ---------- rysowanie ---------- */
  /* prostszy zestaw dla wiatraków na mapie */
  const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float w;layout(location=4)in vec2 u;uniform mat4 M;uniform float cien;out vec3 N,C;out vec2 U;flat out int W;
void main(){vec3 q=p;if(cien>.5){q=vec3(p.x-p.y*.42,.09,p.z+p.y*-.34);}gl_Position=M*vec4(q,1.);N=n;C=c;U=u;W=int(w+.5);}`;
  const FS = `#version 300 es
precision highp float;in vec3 N,C;in vec2 U;flat in int W;uniform float cien;uniform sampler2D T;out vec4 o;
float ln(float x,float s,float g){float d=abs(fract(x/s)-.5)*s,f=fwidth(x);return (1.-smoothstep(g,g+f,s*.5-d))*clamp(1.4-f*3./s,0.,1.);}
void main(){if(cien>.5){o=vec4(.09,.14,.09,.26);return;}vec3 n=normalize(N),k=C;
if(W==1)k*=1.-.34*ln(U.y,.42,.03);else if(W==2){float r=floor(U.y/.34);k*=1.-.05*fract(sin(r*12.9+floor((U.x+r*.42)/.84)*78.2)*437.);k=mix(k,vec3(.86,.78,.7),.42*max(ln(U.y,.34,.02),ln(U.x+r*.42,.84,.02)));}else if(W==3)k*=1.-.22*ln(U.x,.3,.025);else if(W==4)k*=1.-.2*ln(U.x,.9,.04);else if(W==5)k=texture(T,U).rgb;
float l=max(dot(n,normalize(vec3(.62,.86,.5))),0.),h=n.y*.5+.5;o=vec4(k*(vec3(.5,.55,.63)*(.62+.38*h)+vec3(.66,.6,.5)*l),1.);if(cien<-.5)o.rgb=min(o.rgb*1.22,1.);}`;
  const mno = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  function kamera(m, asp, ob) {
    const [y0, wzn] = m.wid, s = m.srodek || [0, m.R * .2, 0], fov = .42, r = m.R * (m.zblizenie || 1.02), odl = Math.max(r / Math.tan(fov / 2) * .62, r / Math.tan(fov / 2) / asp * 1.02), a = y0 + ob;
    const e = [s[0] + Math.sin(a) * Math.cos(wzn) * odl, s[1] + Math.sin(wzn) * odl, s[2] + Math.cos(a) * Math.cos(wzn) * odl], z = jed(od(e, s)), x = jed(wek([0, 1, 0], z)), y = wek(z, x), d = (p, q) => -(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]), f = 1 / Math.tan(fov / 2), n = odl * .2, k = odl * 3;
    return { e, f, asp, n, k, M: mno(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (k + n) / (n - k), -1, 0, 0, 2 * k * n / (n - k), 0]), new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x, e), d(y, e), d(z, e), 1])) };
  }
  const lad = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  /* Stan części w chwili t: null (jeszcze albo już jej nie ma) lub [przesunięcie x, y, z, skala w górę, od wysokości, cos i sin przechyłu, kierunek x, z, przycięcie do krawędzi]. */
  function stan(p, t, R) {
    let k = (t - p.od) / p.dl; if (k <= 0) return null; const kon = p.do ?? 2, z = (t - kon) / p.dl; if (z >= 1) return null; k = Math.min(1, k);
    let dx = 0, dy = 0, dz = 0, s = 1, c = 1, q = 0, tn = 0;
    if (p.jak === "rosnie") s = Math.max(.001, lad(k)) * (z > 0 ? 1 - lad(z) : 1); else if (p.jak === "spada") dy = (1 - k * k) * (p.wys || R * .3); else if (p.jak === "jedzie") dz = (1 - lad(k)) * (p.z || 0) * -1; else if (p.jak === "obrot") s = Math.max(.001, k) * (z > 0 ? 1 - z : 1); else if (p.jak === "pada" && z > 0) { const w = z * z * 1.52; c = Math.cos(w); q = Math.sin(w); }
    else if (p.jak === "przejazd") { const u = (t - p.od) / (kon - p.od); if (u >= 1.002) return null; const e = u < .4 ? -((1 - u / .4) ** 2) : kon > 1 ? 0 : u > .65 ? ((u - .65) / .35) ** 2 : 0; dx = e * 40 - 8; tn = 1; } // skład wyjeżdża zza krawędzi makiety
    return [dx, dy, dz, s, p.y, c, q, Math.cos(p.kat || 0), Math.sin(p.kat || 0), tn];
  }
  const RUCH = `uniform vec4 a,b,d;uniform float sy,czas;
vec3 ust(vec3 p,float w){vec3 o=p;if(b.z>0.){o.x+=d.x*p.y*b.z;o.z+=d.y*p.y*b.z;o.y=p.y*b.y;}else o.y=b.x+(p.y-b.x)*a.w;o+=a.xyz;if(d.z>.5)o.x=clamp(o.x,-18.,18.);o.y*=sy;if(w>5.5&&w<6.5){float f=sin(czas*1.7+p.x*.6+p.z*.45)+.5*sin(czas*3.1+p.x*2.3+p.y*1.7);o.x+=f*.0045*p.y;o.z+=f*.003*p.y;}return o;}`;
  const VG = `#version 300 es
layout(location=0)in vec3 p;layout(location=3)in float w;uniform mat4 M;${RUCH}
void main(){gl_Position=M*vec4(ust(p,w),1.);}`, FG = `#version 300 es
precision mediump float;void main(){}`;
  const VA = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`, FA = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D G;uniform vec4 K;uniform float R;out vec4 o;
vec3 poz(vec2 u){float z=texture(G,u).r*2.-1.,e=2.*K.z*K.w/(K.w+K.z-z*(K.w-K.z));vec2 n=u*2.-1.;return vec3(n.x*e*K.x,n.y*e*K.y,-e);}
void main(){float g=texture(G,v).r;if(g>.9999){o=vec4(1.);return;}vec3 p=poz(v),n=normalize(cross(dFdx(p),dFdy(p)));vec2 r=vec2(R/K.x,R/K.y)/-p.z*.5;ivec2 q=ivec2(gl_FragCoord.xy)&3;float f=float(q.x*4+q.y)*.3927+float(q.y&1)*.19,s=0.;
for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,h=f+t*15.7;vec3 d=poz(v+vec2(cos(h),sin(h))*r*t)-p;float l=length(d)+1e-4;s+=max(0.,dot(d,n)/l-.12)*smoothstep(R*1.6,R*.3,l);}
o=vec4(clamp(1.-s/14.*2.1,0.,1.));}`;
  const VN = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float w;layout(location=4)in vec2 u;uniform mat4 M;${RUCH}
out vec3 N,C,Q;out vec2 U;flat out int W;void main(){Q=ust(p,w);gl_Position=M*vec4(Q,1.);N=n;C=c;U=u;W=int(w+.5);}`;
  const FN = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,C,Q;in vec2 U;flat in int W;uniform sampler2D T,O;uniform sampler2DShadow S;uniform mat4 L;uniform vec3 e,sl;uniform vec2 roz;uniform float czas,R,tx;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float sz3(vec2 p){return sz(p)*.55+sz(p*2.1+7.)*.3+sz(p*4.3+3.)*.15;}
float ln(float x,float s,float g){float d=abs(fract(x/s)-.5)*s,f=fwidth(x);return (1.-smoothstep(g,g+f,s*.5-d))*clamp(1.4-f*3./s,0.,1.);}
vec3 niebo(vec3 d){return mix(vec3(.86,.84,.76),vec3(.3,.5,.78),clamp(d.y*1.2,0.,1.))*(d.y<0.?.45:1.);}
float cien(vec3 n){vec4 q=L*vec4(Q+n*R*.006,1.);vec3 s=q.xyz*.5+.5;float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,a=0.;for(int i=0;i<12;i++){float t=sqrt((float(i)+.5)/12.),h=float(i)*2.4+g;a+=texture(S,vec3(s.xy+vec2(cos(h),sin(h))*t*2.6/tx,s.z-.0012));}return a/12.;}
void main(){vec3 n=normalize(N),k=pow(C,vec3(2.2)),V=normalize(e-Q);float bl=0.,pr=0.,q;
if(W==0)k*=.93+.14*sz3(U*2.3);
else if(W==1){float y=fract(U.y/.42)-.5;n=normalize(n+vec3(0,1,0)*y*1.1);k*=(.72+.5*sz(vec2(U.x*.7,U.y*16.)))*(1.-.75*smoothstep(.36,.5,abs(y)));}
else if(W==2){float r=floor(U.y/.34),x=U.x+mod(r,2.)*.42;k*=.72+.5*h2(vec2(r,floor(x/.84)))+.12*(sz3(U*.35)-.5);k=mix(k,vec3(.55,.47,.39),.6*max(ln(U.y,.34,.02),ln(x,.84,.02)));}
else if(W==3)k*=(.74+.46*sz(vec2(U.x*13.,U.y*.9)))*(.88+.24*h2(vec2(floor(U.x/.3),4.)))*(1.-.6*ln(U.x,.3,.02));
else if(W==4){k*=(1.-.4*ln(U.x,.9,.03))*(.86+.28*sz3(U*.8));bl=.35;pr=24.;}
else if(W==5){k=pow(texture(T,U).rgb,vec3(2.2));}
else if(W==7){vec3 r=reflect(-V,n);k=mix(k*.22,niebo(r)*.9,.28+.6*pow(1.-max(dot(n,V),0.),3.));bl=1.;pr=90.;}
else if(W==8){float a=Q.x*1.7+czas*.8,c=Q.z*2.1-czas*.6;n=normalize(vec3((sz(vec2(a,c))-.5)*.22,1.,(sz(vec2(c,a)+9.)-.5)*.22));k=mix(vec3(.05,.13,.13),niebo(reflect(-V,n)),.25+.7*pow(1.-max(dot(n,V),0.),3.));bl=1.2;pr=120.;}
else if(W==9){q=fract(U.y/.55);k*=(.5+.95*sz(vec2(U.x*22.,U.y*1.6)))*(.78+.4*sz3(U*.9))*(.74+.36*q);n=normalize(n+vec3((sz(vec2(U.x*22.,U.y*2.))-.5)*.5,0.,0.));}
else if(W==10){float r=floor(U.y/.42),x=U.x/.36+mod(r,2.)*.5,g=fract(U.y/.42);k*=(.68+.62*h2(vec2(r,floor(x))))*(.62+.5*smoothstep(0.,.3,g))*(1.-.45*ln(x*.36,.36,.015));}
else if(W==11)k*=(.62+.72*sz(vec2(U.x*1.1,U.y*15.)))*(.86+.28*sz3(U*2.));
else if(W==12){float a=sz3(Q.xz*9./R),c=sz3(Q.xz*46./R+5.);k*=.62+.5*a+.42*c;k=mix(k,vec3(.36,.27,.15),smoothstep(.66,.86,a)*.55);}
else if(W==13)k*=.6+.55*sz3(vec2(U.x*20./R,U.y*70./R))+.3*sz(vec2(1.,U.y*40./R));
float A=1.;{vec2 x=gl_FragCoord.xy/roz,d=1./vec2(textureSize(O,0));A=(texture(O,x+d*vec2(-1,-1)).r+texture(O,x+d*vec2(1,-1)).r+texture(O,x+d*vec2(-1,1)).r+texture(O,x+d).r)*.25;}
float nl=dot(n,sl),l=W==6?clamp((nl+.35)/1.35,0.,1.):max(nl,0.),c=nl>-.35?cien(n):0.;if(W==6)A=mix(1.,A,.7);
vec3 sw=mix(vec3(.3,.25,.17),vec3(.5,.62,.82),n.y*.5+.5)*.82*A,x=k*(sw+vec3(1.,.83,.61)*2.35*l*c*mix(.75,1.,A));
if(W==6)x+=k*vec3(1.,.95,.35)*.45*c*pow(max(dot(-V,sl),0.),2.);if(W==7||W==8)x=k*mix(.55,1.,c)*mix(.6,1.,A);
if(bl>0.)x+=vec3(1.,.9,.7)*bl*c*pow(max(dot(reflect(-sl,n),V),0.),pr);
x*=.88;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);o=vec4(pow(clamp(x,0.,1.),vec3(1./2.2)),1.);}`;
  const VD = `#version 300 es
layout(location=0)in vec4 a;uniform mat4 M;uniform float r;out float A;void main(){gl_Position=M*vec4(a.xyz,1.);gl_PointSize=r*(.35+1.1*a.w)/gl_Position.w;A=a.w;}`, FD = `#version 300 es
precision mediump float;in float A;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(.95,.95,.94,exp(-d*d*3.2)*(1.-d)*(1.-A)*min(1.,A*8.)*.62);}`;
  const SLO = jed([-.62, .74, .6]);
  /* Podstawa: krążek ziemi z trawą. */
  function podstawa(m) {
    const g = Model(m.R), R = m.R, n = 72, p = (r, y, i) => [Math.cos(i / n * 6.28319) * r, y, -Math.sin(i / n * 6.28319) * r];
    g.cz1({ od: -1 }, () => { for (let i = 0; i < n; i++) { g.sciana([p(R, 0, i), p(R, 0, i + 1), [0, 0, 0]], "#73914c", TRA); g.sciana([p(R * .965, -.075 * R, i), p(R * .965, -.075 * R, i + 1), p(R, 0, i + 1), p(R, 0, i)], "#8a6a48", ZIE, [[i / n * 6.28 * R, -.075 * R], [(i + 1) / n * 6.28 * R, -.075 * R], [(i + 1) / n * 6.28 * R, 0], [i / n * 6.28 * R, 0]]); }
      for (let i = 0; i < 2600; i++) { const a = los(i) * 6.283, r = Math.sqrt(los(i + 4000)) * R * .985, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < (m.bezR || 0) || (m.bez || []).some(b => x > b[0] && z > b[1] && x < b[2] && z < b[3])) continue; g.kepa(x, z, 0, R * (.016 + .022 * los(i + 9000) ** 2), los(i + 77) > .8 ? "#9c9a5c" : los(i + 78) > .5 ? "#71914a" : "#628343", 4); } });
    return g.cz[0];
  }
  function pokaz(host, typ, bezRuchu, opis) {
    const m = MODELE[typ](), k = document.createElement("canvas"); k.className = "op-b3"; k.setAttribute("role", "img"); k.setAttribute("aria-label", opis); host.append(k); const nic = { rysuj() {}, stoj() {}, stop() {} };
    const gl = k.getContext?.("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" }); if (!gl) { k.remove(); return nic; }
    const pr = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    const G = pr(VG, FG), A = pr(VA, FA), N = pr(VN, FN), D = pr(VD, FD), CZ = [podstawa(m), ...m.cz]; let ile = 0; for (const p of CZ) { p.od0 = ile; ile += p.v.length / 12; }
    const V = new Float32Array(ile * 12); CZ.forEach(p => { V.set(p.v, p.od0 * 12); p.n = p.v.length / 12; p.v = null; }); // wierzchołki siedzą w karcie graficznej, ruch części liczy cieniowanie
    const vao = gl.createVertexArray(), bV = gl.createBuffer(), bD = gl.createBuffer(), vD = gl.createVertexArray(), pus = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); [[3, 0], [3, 12], [3, 24], [1, 36], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); });
    gl.bindVertexArray(vD); gl.bindBuffer(gl.ARRAY_BUFFER, bD); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const tek = (w, h, wew, fmt, typ, fil) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, wew, w, h, 0, fmt, typ, null); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, fil], [gl.TEXTURE_MAG_FILTER, fil], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); return t; };
    const ram = (t, gdzie) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gdzie, gl.TEXTURE_2D, t, 0); return f; };
    const SM = innerWidth <= 760 ? 1024 : 2048, tS = tek(SM, SM, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const fS = ram(tS, gl.DEPTH_ATTACHMENT);
    const T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T);
    { const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const x = c.getContext("2d"); (m.teksty || []).forEach(([s, a, b], i) => { x.fillStyle = a; x.fillRect(0, i * 128, 1024, 128); x.fillStyle = b; x.font = "700 104px 'Barlow Semi Condensed',Arial Narrow,Arial,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, 512, i * 128 + 70, 960); }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    let gb = null; const bufory = (w, h) => { if (gb) { gl.deleteTexture(gb.tG); gl.deleteTexture(gb.tO); gl.deleteFramebuffer(gb.fG); gl.deleteFramebuffer(gb.fO); } const tG = tek(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), fG = ram(tG, gl.DEPTH_ATTACHMENT), tO = tek(w, h, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR), fO = ram(tO, gl.COLOR_ATTACHMENT0); gb = { tG, fG, tO, fO, w, h }; };
    /* macierz słońca: rzut równoległy obejmujący całą podstawę */
    const sy = m.skalaY || 1, sr = [0, m.R * .2, 0], zz = SLO, xx = jed(wek([0, 1, 0], zz)), yy = wek(zz, xx), r = m.R * 1.12, il = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], Lm = new Float32Array([xx[0] / r, yy[0] / r, -zz[0] / r / 1.6, 0, xx[1] / r, yy[1] / r, -zz[1] / r / 1.6, 0, xx[2] / r, yy[2] / r, -zz[2] / r / 1.6, 0, -il(xx, sr) / r, -il(yy, sr) / r, il(zz, sr) / r / 1.6, 1]);
    let t = 0, raf = 0, ost = 0, brudny = true, koniec = false, stoi = false, s = 0, stany = [];
    /* Rysuje części; stojące obok siebie idą jednym wywołaniem. */
    const czesci = P => { let od1 = -1, do1 = 0; const u = P.u, pch = () => { if (od1 >= 0 && do1 > od1) gl.drawArrays(gl.TRIANGLES, od1, do1 - od1); od1 = -1; }, zero = () => { gl.uniform4f(u.a, 0, 0, 0, 1); gl.uniform4f(u.b, 0, 1, 0, 0); gl.uniform4f(u.d, 1, 0, 0, 0); }; gl.uniform1f(u.sy, sy); gl.uniform1f(u.czas, s); zero();
      CZ.forEach((p, i) => { const q = stany[i]; if (!q) return pch(); if (!q[0] && !q[1] && !q[2] && q[3] === 1 && !q[6] && !q[9]) { if (od1 < 0) od1 = p.od0; do1 = p.od0 + p.n; return; } pch(); gl.uniform4f(u.a, q[0], q[1], q[2], q[3]); gl.uniform4f(u.b, q[4], q[5], q[6], 0); gl.uniform4f(u.d, q[7], q[8], q[9], 0); gl.drawArrays(gl.TRIANGLES, p.od0, p.n); zero(); }); pch(); };
    const klatka = teraz => {
      if (koniec) return; if (!k.isConnected && ost) return stop(); if (!bezRuchu && !stoi) raf = requestAnimationFrame(klatka); if (teraz - ost < 30 && !brudny) return; const dt = ost ? Math.min(100, teraz - ost) / 1000 : 0; ost = teraz || 1; if (!bezRuchu && !stoi) s += dt;
      const d = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1)), W = Math.round(k.clientWidth * d), H = Math.round(k.clientHeight * d); if (!W || !H) return; if (k.width !== W || k.height !== H) { k.width = W; k.height = H; } if (!gb || gb.w !== W >> 1 || gb.h !== H >> 1) bufory(W >> 1, H >> 1);
      const K = kamera(m, W / H, Math.sin(s * .32) * .34); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(vao);
      if (brudny) { stany = CZ.map(p => stan(p, t, m.R)); brudny = false; gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(G.p); gl.uniformMatrix4fv(G.u.M, false, Lm); czesci(G); gl.disable(gl.POLYGON_OFFSET_FILL); }
      gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, gb.fG); gl.viewport(0, 0, gb.w, gb.h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(G.p); gl.uniformMatrix4fv(G.u.M, false, K.M); czesci(G);
      gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(pus); gl.bindFramebuffer(gl.FRAMEBUFFER, gb.fO); gl.useProgram(A.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gb.tG); gl.uniform1i(A.u.G, 0); gl.uniform4f(A.u.K, K.asp / K.f, 1 / K.f, K.n, K.k); gl.uniform1f(A.u.R, m.R * .085); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(.93, .94, .95, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.useProgram(N.p); const u = N.u;
      [[T, "T"], [gb.tO, "O"], [tS, "S"]].forEach(([x, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], i); }); gl.uniformMatrix4fv(u.M, false, K.M); gl.uniformMatrix4fv(u.L, false, Lm); gl.uniform3f(u.e, ...K.e); gl.uniform3f(u.sl, ...SLO); gl.uniform2f(u.roz, W, H); gl.uniform1f(u.R, m.R); gl.uniform1f(u.tx, SM); czesci(N);
      const q = m.dym.filter(z => t >= z.od).flatMap(z => Array.from({ length: 26 }, (_, i) => { const a = (s * .13 + i / 26) % 1; return [z.x + a * a * m.R * .2 + Math.sin(i * 2.4 + s * .7) * a * m.R * .02, (z.y + a * m.R * .3) * sy, z.z + Math.cos(i * 1.7) * a * m.R * .015, a]; })).flat();
      if (q.length) { gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.M, false, K.M); gl.uniform1f(D.u.r, m.R * H * .3); gl.bindVertexArray(vD); gl.bindBuffer(gl.ARRAY_BUFFER, bD); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, q.length / 4); gl.depthMask(true); }
    };
    const naRoz = () => { if (!koniec) { brudny = true; requestAnimationFrame(klatka); } }; addEventListener("resize", naRoz);
    function stop() { if (koniec) return; koniec = true; cancelAnimationFrame(raf); removeEventListener("resize", naRoz); gl.getExtension("WEBGL_lose_context")?.loseContext(); } // telefon ma mało kontekstów, oddajemy od razu
    raf = requestAnimationFrame(klatka);
    return { rysuj(x) { t = x; brudny = true; if (bezRuchu || stoi) requestAnimationFrame(klatka); }, stoj(on) { if (on === stoi) return; stoi = on; if (!on && !bezRuchu) { cancelAnimationFrame(raf); ost = 0; raf = requestAnimationFrame(klatka); } }, stop };
  }
  /* Warstwa mapy z wiatrakami w prawdziwych miejscach. Powiększone kilka razy, żeby było je widać z daleka. */
  function wiatraki(id, pkt, bezRuchu) {
    const W = 520, R = 270, X = l => (l + 180) / 360, Y = a => (1 - Math.asinh(Math.tan(a * Math.PI / 180)) / Math.PI) / 2, wieza = Model(1), sm = Model(1); let A = null, uM, uC, b1, b2, mapa = null, ros = pkt.map(() => 0);
    wieza.cz1({ od: 0 }, () => { wieza.slup(0, 0, 19, 10, 0, W, 12, "#f4f6f7"); wieza.box(-11, W - 9, -30, 11, W + 13, 14, "#e4e8ea"); wieza.slup(0, 0, 46, 44, 0, 3, 16, "#cfc7b4"); });
    sm.cz1({ od: 0 }, () => { for (let i = 0; i < 3; i++) { const a = i * 2.0944, c = Math.cos(a), q = Math.sin(a), p = (r, w, z) => [c * r - q * w, q * r + c * w, z], K = [[8, 6], [50, 17], [R, 3]]; for (let k = 0; k < 2; k++) { const [r, w] = K[k], [t, v] = K[k + 1], f = [p(r, -w, 22), p(t, -v, 22), p(t, v, 22), p(r, w, 22)], g = f.map(x => [x[0], x[1], 17]); sm.sciana(f, "#ffffff"); sm.sciana([...g].reverse(), "#dfe5e8"); sm.sciana([g[0], g[1], f[1], f[0]], "#ccd4d8"); sm.sciana([f[3], f[2], g[2], g[3]], "#ccd4d8"); } } sm.kula(0, 0, 18, 14, "#e4e8ea"); });
    const v1 = new Float32Array(wieza.cz[0].v), v2 = new Float32Array(sm.cz[0].v), t0 = performance.now(); let stoi = null, prze = 0;
    const M4 = (m, x, y, s, sy, h) => { const o = new Float32Array(16), K = [[s, 0, 0], [0, 0, s * sy], [0, s, 0], [x, y, s * h]]; // kolumny: oś x modelu, oś y (w górę), oś z (na południe), przesunięcie
      for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) o[i * 4 + r] = m[r] * K[i][0] + m[4 + r] * K[i][1] + m[8 + r] * K[i][2] + (i === 3 ? m[12 + r] : 0); return o; };
    return { wzrost(a) { ros = a; }, stoj(on) { if (on === (stoi !== null)) return; if (on) stoi = performance.now(); else { prze += performance.now() - stoi; stoi = null; mapa?.triggerRepaint(); } }, warstwa: { id, type: "custom", renderingMode: "3d",
      onAdd(m, gl) { mapa = m; const w2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext; if (!w2) return; const pr = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, q); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
        A = pr(VS, FS); uM = gl.getUniformLocation(A, "M"); uC = gl.getUniformLocation(A, "cien"); [b1, b2] = [v1, v2].map(v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); return b; }); },
      onRemove(m, gl) { if (A) { gl.deleteProgram(A); gl.deleteBuffer(b1); gl.deleteBuffer(b2); A = null; } },
      render(gl, arg) { if (!A) return; const m = arg.length ? arg : arg.defaultProjectionData.mainMatrix, kat = bezRuchu ? .5 : -((stoi ?? performance.now()) - t0 - prze) / 1100, po = Math.max(1, Math.min(2.6, 2 ** (12.8 - mapa.getZoom()))); gl.useProgram(A); gl.uniform1f(uC, -1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); // z daleka większe gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
        const atr = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [3, 24], [1, 36], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); }; gl.bindVertexArray?.(null);
        for (const [b, v, sm_] of [[b1, v1, 0], [b2, v2, 1]]) { atr(b); pkt.forEach(([x, y], i) => { const k = ros[i]; if (!k || (sm_ && k < 1)) return; const s = po / (40075016.7 * Math.cos(y * Math.PI / 180)); let q = M4(m, X(x), Y(y), s, sm_ ? 1 : k, sm_ ? W : 0);
          if (sm_) { const a = kat + i * .8, c = Math.cos(a), n = Math.sin(a), o = new Float32Array(q); for (let r = 0; r < 4; r++) { o[r] = q[r] * c + q[4 + r] * n; o[4 + r] = -q[r] * n + q[4 + r] * c; } q = o; } gl.uniformMatrix4fv(uM, false, q); gl.drawArrays(gl.TRIANGLES, 0, v.length / 12); }); }
        if (!bezRuchu && stoi === null) mapa.triggerRepaint(); } } };
  }
  return { pokaz, stan, wiatraki, MODELE, typy: Object.keys(MODELE) };
})();
