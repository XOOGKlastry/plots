/* Bryły 3D w kartach opowieści: chata, kościół, zamek, wóz i stacja. Mały rysownik WebGL2 bez bibliotek.
   Model to lista części. Każda ma chwilę pojawienia się (0..1), sposób (rosnie, spada, pada, jedzie) i ewentualnie chwilę zniknięcia.
   Makieta sama lekko się kołysze, bez klikania. Bez animacji stoi nieruchomo. */
window.OPOWIESCI_BRYLY = (function () {
  "use strict";
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), od = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const wek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], jed = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
  const los = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
  const BAL = 1, CEG = 2, DES = 3, BLA = 4, TEK = 5; // wzory: bale, cegła, deski albo strzecha, blacha, napis

  /* ---------- klocki ---------- */
  function Model(R) {
    const cz = []; let P = null;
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
      slup(cx, cz_, r0, r1, y0, y1, n, c, w = 0, a0 = 0) { const p = (r, y, i) => [cx + Math.cos(a0 + i / n * 6.28319) * r, y, cz_ - Math.sin(a0 + i / n * 6.28319) * r]; for (let i = 0; i < n; i++) f(r1 ? [p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)] : [p(r0, y0, i), p(r0, y0, i + 1), [cx, y1, cz_]], c, w); if (r1) f(Array.from({ length: n }, (_, i) => p(r1, y1, i)), c, 0); },
      kolo(cx, cy, z, r, g, c, n = 12) { const p = (q, zz, i) => [cx + Math.cos(i / n * 6.28319) * q, cy + Math.sin(i / n * 6.28319) * q, zz]; for (let i = 0; i < n; i++) { f([p(r * .74, z + g, i), p(r, z + g, i), p(r, z + g, i + 1), p(r * .74, z + g, i + 1)], c); f([p(r, z, i), p(r * .74, z, i), p(r * .74, z, i + 1), p(r, z, i + 1)], c); f([p(r, z + g, i), p(r, z, i), p(r, z, i + 1), p(r, z + g, i + 1)], c); f([p(r * .74, z, i), p(r * .74, z + g, i), p(r * .74, z + g, i + 1), p(r * .74, z, i + 1)], c); } for (let i = 0; i < 4; i++) m.belka([cx - Math.cos(i * .785) * r * .8, cy - Math.sin(i * .785) * r * .8, z + g / 2], [cx + Math.cos(i * .785) * r * .8, cy + Math.sin(i * .785) * r * .8, z + g / 2], .05, c); },
      belka(a, b, g, c, w = 0) { const k = jed(od(b, a)), s = jed(wek(k, Math.abs(k[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = wek(s, k), r = (q, i, j) => [0, 1, 2].map(t => q[t] + s[t] * i * g + u[t] * j * g), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [p, q] = [K[i], K[(i + 1) % 4]]; f([r(a, ...p), r(a, ...q), r(b, ...q), r(b, ...p)].reverse(), c, w); } f(K.map(q => r(a, ...q)), c, w); f(K.map(q => r(b, ...q)).reverse(), c, w); },
      kula(x, y, z, r, c, s = 1) { for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) { const p = (a, b) => { const v = -1.5708 + a / 5 * 3.14159, h = b / 8 * 6.28319; return [x + Math.cos(v) * Math.cos(h) * r, y + Math.sin(v) * r * s, z - Math.cos(v) * Math.sin(h) * r]; }; f([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], c); } },
      napis(x, y, z, w, h, nr) { f([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], "#ffffff", TEK, [[0, (nr + 1) / 8], [1, (nr + 1) / 8], [1, nr / 8], [0, nr / 8]]); },
      swierk(x, z, h, c = "#3f6b45") { m.slup(x, z, h * .035, h * .03, 0, h * .3, 5, "#6d4c32"); for (let i = 0; i < 3; i++) m.slup(x, z, h * (.2 - i * .045), 0, h * (.18 + i * .22), h * (.56 + i * .22), 7, c, 0, i); },
      lipa(x, z, h) { m.slup(x, z, h * .035, h * .03, 0, h * .45, 5, "#6d4c32"); m.kula(x, h * .66, z, h * .3, "#6f9a4d", 1.1); },
      kon(x, z, c, k = 1) { const b = (a, y0, d, e, y1, g) => m.box(x + a * k, y0 * k, z + d * k, x + e * k, y1 * k, z + g * k, c); b(-.9, .85, -.25, .7, 1.5, .25); for (const [a, d] of [[-.85, -.22], [-.85, .08], [.5, -.22], [.5, .08]]) b(a, 0, d, a + .16, .9, d + .14); m.belka([x + .55 * k, 1.35 * k, z], [x + 1.05 * k, 2.05 * k, z], .15 * k, c); m.belka([x + .95 * k, 2.05 * k, z], [x + 1.45 * k, 1.82 * k, z], .12 * k, c); m.belka([x - .9 * k, 1.4 * k, z], [x - 1.12 * k, .7 * k, z], .05 * k, "#2f2018"); m.belka([x + .4 * k, 1.55 * k, z], [x + .95 * k, 2.2 * k, z], .05 * k, "#2f2018"); },
      czlek(x, z, c, y = 0) { m.slup(x, z, .24, .17, y, y + 1.25, 7, c); m.kula(x, y + 1.5, z, .19, "#e3b48c"); m.slup(x, z, .23, .1, y + 1.58, y + 1.76, 7, "#5b3f28"); }
    };
    return m;
  }

  /* ---------- modele ---------- */
  const MODELE = {
    /* las, wyrąb, pieńki, dom z bali */
    chata() {
      const m = Model(13), dr = [[-8, -5], [-5.2, -8], [-1, -9], [3.4, -8.4], [7.6, -6.4], [9.4, -2], [9, 3.4], [-9.6, .6], [-8.8, 5.4], [-4.6, 8.4], [5.4, 7.8], [.6, 9.6], [-2.4, -.4], [2.2, 1.8], [-.2, 4.8], [4.6, -2.8], [-5, 2.2]];
      dr.forEach(([x, z], i) => { const zost = i % 4 === 1 && i < 12, h = 5.6 + los(i) * 2.4; m.cz1({ od: -1, do: zost ? 2 : .05 + (i / dr.length) * .16, jak: "pada", kat: los(i + 5) * 6.28, px: x, pz: z, dl: .05 }, () => m.swierk(x, z, h, los(i) > .5 ? "#3f6b45" : "#4d7a4a")); if (!zost && i < 12) m.cz1({ od: .07 + (i / dr.length) * .16, dl: .02 }, () => { m.slup(x, z, .34, .3, 0, .42, 8, "#8a6544"); m.slup(x, z, .27, .27, .42, .44, 8, "#e2c193"); }); });
      [[-4, -2.6], [0, -2.6], [4, -2.6], [-4, 2.6], [0, 2.6], [4, 2.6]].forEach(([x, z], i) => m.cz1({ od: .25 + i * .009, jak: "spada" }, () => m.kula(x, .12, z, .48, "#9a9a92", .6)));
      const N = 9, h = .29; for (let i = 0; i < N; i++) m.cz1({ od: .31 + i * .021, jak: "spada", dl: .035 }, () => { const y = .3 + i * h, a = "#b5824f", b = "#a87546", g = .14; const z = i % 2 ? .0 : .02;
        m.belka([-4.35, y, -2.6], [4.35, y, -2.6], g, a); m.belka([-4, y + z, -2.9], [-4, y + z, 2.9], g, b); m.belka([4, y + z, -2.9], [4, y + z, 2.9], g, b); // przerwy na drzwi i okna w ścianie od frontu
        for (const [p, q] of i < 7 ? (i > 1 && i < 6 ? [[-4.35, -3], [-2, -.5], [.6, 1.7], [2.9, 4.35]] : [[-4.35, -.5], [.6, 4.35]]) : [[-4.35, 4.35]]) m.belka([p, y, 2.6], [q, y, 2.6], g, a); });
      for (let i = 0; i < 7; i++) m.cz1({ od: .52 + i * .012, jak: "spada", dl: .03 }, () => { const x = -4.2 + i * 1.4; m.belka([x, 2.75, -3.1], [x, 5.3, 0], .08, "#c99a63"); m.belka([x, 2.75, 3.1], [x, 5.3, 0], .08, "#c99a63"); });
      for (let i = 0; i < 6; i++) m.cz1({ od: .63 + i * .024, dl: .03, jak: "spada", wys: 1.5 }, () => { for (const s of [-1, 1]) { const a = i / 6, b = (i + 1) / 6, z0 = 3.45 * (1 - a), z1 = 3.45 * (1 - b), y0 = 2.62 + 2.85 * a, y1 = 2.62 + 2.85 * b, p = [[-4.8, y0, s * z0], [4.8, y0, s * z0], [4.8, y1, s * z1], [-4.8, y1, s * z1]], g = [[-4.8, y0 + .3, s * z0], [4.8, y0 + .3, s * z0], [4.8, y1 + .22, s * z1], [-4.8, y1 + .22, s * z1]], c = i % 2 ? "#cdb06a" : "#c3a45d"; if (s < 0) { p.reverse(); g.reverse(); } m.sciana(g, c, DES); m.sciana([...p].reverse(), "#8f7440"); m.sciana(s > 0 ? [p[0], p[1], g[1], g[0]] : [p[2], p[3], g[3], g[2]], "#a88a4a", DES); m.sciana(s > 0 ? [p[1], p[2], g[2], g[1]] : [p[1], p[2], g[2], g[1]], "#a88a4a"); m.sciana(s > 0 ? [p[3], p[0], g[0], g[3]] : [p[3], p[0], g[0], g[3]], "#a88a4a"); } });
      m.cz1({ od: .66 }, () => { for (const x of [-4, 4]) { const p = [[x, 2.8, 2.5], [x, 2.8, -2.5], [x, 5.1, 0]]; m.sciana(p, "#b08556", DES); m.sciana([...p].reverse(), "#b08556", DES); } });
      m.cz1({ od: .79, jak: "spada" }, () => m.box(-.45, 3.6, -.45, .45, 6.3, .45, "#d8d0c0"));
      m.cz1({ od: .8 }, () => { m.box(-.5, .2, 2.5, .6, 2.15, 2.62, "#6b4526", DES); for (const x of [-2.5, 2.3]) { m.box(x - .58, .85, 2.52, x + .62, 1.95, 2.66, "#f4efe2"); m.box(x - .46, .96, 2.6, x + .5, 1.84, 2.7, "#6f93a8"); m.box(x - .02, .96, 2.66, x + .06, 1.84, 2.73, "#f4efe2"); m.box(x - .46, 1.36, 2.66, x + .5, 1.44, 2.73, "#f4efe2"); } m.box(-.8, 0, 2.7, .9, .2, 3.4, "#a9a69a"); });
      m.cz1({ od: .85 }, () => { m.slup(6.4, 4.6, .7, .7, 0, .8, 8, "#a07a50", DES); m.belka([7.8, 0, 3.4], [7.8, 3.4, 3.4], .1, "#7d5a3a"); m.belka([9.4, 2.2, 2.2], [6.4, 4.5, 4.6], .07, "#8d6844"); m.belka([6.4, 4.5, 4.6], [6.4, 1, 4.6], .025, "#5c452f"); });
      for (let i = 0; i < 9; i++) m.cz1({ od: .87 + i * .006 }, () => { const x = -8 + i * .8, z = 6.6; m.belka([x, 0, z], [x, 1.1, z], .06, "#a98a63"); m.belka([x, .45, z], [x + .8, .45, z], .04, "#a98a63"); m.belka([x, .85, z], [x + .8, .85, z], .04, "#a98a63"); });
      m.cz1({ od: .92 }, () => { m.czlek(1.8, 4.6, "#7c3f3a"); m.czlek(2.6, 5.1, "#46607a"); }); m.dym.push({ x: 0, y: 6.4, z: 0, od: .9 }); m.srodek = [0, 2.4, 0]; m.zblizenie = .93; m.wid = [.56, .34, 0]; return m;
    },
    /* stary kościół i dzwonnica, rozbiórka, nowy neogotycki kościół z wbudowaną wieżą */
    kosciol() {
      const m = Model(31), C = "#b5694a", C2 = "#a85c40", H = "#6f7472", J = "#e8dfcf";
      const okno = (x, z, y, h, s, oz) => { const d = .12, w = .75; if (oz) m.box(x - w, y, z - d, x + w, y + h, z + d, "#dfe8ec"); else m.box(x - d, y, z - w, x + d, y + h, z + w, "#dfe8ec"); if (oz) { m.box(x - w * .55, y + h, z - d, x + w * .55, y + h + .8, z + d, "#dfe8ec"); m.box(x - .07, y, z - d * 1.6, x + .07, y + h + .7, z + d * 1.6, J); } };
      m.cz1({ od: -1, do: .24, dl: .1 }, () => { m.box(-8, 0, -5, 11, 8, 5, C, CEG); m.dach(-8, -5, 11, 5, 8, 6, "#8a4a38", BLA, { szczyt: C, szczytW: CEG }); for (const x of [-4, 1, 6]) okno(x, 5, 2.4, 3, 0, 1); m.box(11, 0, -3.4, 16, 7, 3.4, C2, CEG); m.dach(11, -3.4, 16, 3.4, 7, 4, "#8a4a38", BLA, { szczyt: C2, szczytW: CEG }); });
      m.cz1({ od: -1 }, () => { m.box(-17.5, 0, -8.5, -11.5, 17, -2.5, "#a2593f", CEG); for (const y of [9, 13]) { m.box(-15.2, y, -2.6, -13.8, y + 2.2, -2.35, "#3d2b26"); m.box(-11.65, y, -6.2, -11.35, y + 2.2, -4.8, "#3d2b26"); } });
      m.cz1({ od: -1, do: .3, dl: .08 }, () => m.slup(-14.5, -5.5, 4.6, 0, 17, 22, 4, "#7b4636", BLA, .7854));
      const lat = [.34, .43, .52]; // mury rosną warstwami
      lat.forEach((t, i) => m.cz1({ od: t, dl: .08, y: i * 4 }, () => { const a = i * 4, b = a + 4, q = i === 2 ? b - .5 : b; m.box(-11.5, a, -8, 13, q, 8, C, CEG); m.box(-9, a, 8, -1, q, 12.5, C2, CEG); m.box(-9, a, -12.5, -1, q, -8, C2, CEG); m.slup(13, 0, 8.3, 8.3, a, q, 8, C, CEG, .3927); for (const x of [1.5, 5.5, 9.5]) m.box(x - .55, a, 8, x + .55, i === 2 ? a + 1.6 : b, 9.3, C2, CEG); for (const x of [-9.4, -1.6]) m.box(x, a, 12.3, x + 1.1, i === 2 ? a + 3.4 : b, 13.6, C2, CEG); }));
      m.cz1({ od: .53, dl: .04, y: 3 }, () => { for (const x of [3.5, 7.5, 11.4]) okno(x, 8.05, 3.4, 4.4, 0, 1); okno(-5, 12.55, 3.4, 5, 0, 1); m.box(-6.4, 0, 12.5, -3.6, 0.1, 12.9, J); });
      m.cz1({ od: .6, dl: .07, y: 11.5 }, () => { m.dach(-11.5, -8, 13, 8, 11.5, 9, H, BLA, { szczyt: C, szczytW: CEG, okap: .4 }); m.slup(13, 0, 8.9, 0, 11.5, 20.5, 8, H, BLA, .3927); m.dach(-9, -12.6, -1, 12.6, 11.5, 6.5, H, BLA, { os: "z", okap: .1 }); });
      m.cz1({ od: .66, dl: .06, y: 11 }, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = 4.7 - i * .82; m.box(-5 - w, 11.5 + i * 1.35, s > 0 ? 12.3 : -13.1, -5 + w, 11.5 + (i + 1) * 1.35, s > 0 ? 13.1 : -12.3, C, CEG); } for (let i = 0; i < 7; i++) { const w = 8.4 - i * 1.25; m.box(-11.9, 11.5 + i * 1.6, -w, -11, 11.5 + (i + 1) * 1.6, w, C, CEG); } });
      m.cz1({ od: .72, dl: .06, y: 17 }, () => { m.slup(-14.5, -5.5, 3.5, 3.3, 17, 25, 8, "#aa5f45", CEG, .3927); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.belka([-14.5 + Math.cos(a) * 2.95, 20, -5.5 - Math.sin(a) * 2.95], [-14.5 + Math.cos(a) * 2.95, 23, -5.5 - Math.sin(a) * 2.95], .42, "#3d2b26"); } });
      m.cz1({ od: .78, dl: .07, y: 25 }, () => { m.slup(-14.5, -5.5, 4, 0, 25, 38, 8, "#5e6566", BLA, .3927); m.belka([-14.5, 37.6, -5.5], [-14.5, 40.4, -5.5], .11, "#d2a13a"); m.belka([-15.2, 39.5, -5.5], [-13.8, 39.5, -5.5], .11, "#d2a13a"); });
      m.cz1({ od: .9, dl: .05, y: 11.5 }, () => { const M = "#8d6a4e"; m.dach(-11.5, -8, 13, 8, 11.6, 9.03, M, BLA, { okap: .5 }); m.slup(13, 0, 9.05, 0, 11.6, 20.65, 8, M, BLA, .3927); m.dach(-9, -12.7, -1, 12.7, 11.6, 6.55, M, BLA, { os: "z", okap: .15 }); });
      m.cz1({ od: .84 }, () => { for (let i = 0; i < 22; i++) { const x = -21 + i * 2; if (i === 12) continue; m.box(x, 0, 18.6, x + 1.6, .9, 19, "#b06a4c", CEG); m.belka([x + .8, .9, 18.8], [x + .8, 2.4, 18.8], .09, "#474d50"); m.belka([x - .2, 2.2, 18.8], [x + 1.8, 2.2, 18.8], .06, "#474d50"); } });
      [[-25, 7], [-24, -13], [27, 5], [25, -9], [11, -21], [-7, -23]].forEach(([x, z], i) => m.cz1({ od: -1 }, () => m.lipa(x, z, 10 + los(i) * 4))); m.skalaY = .86; m.srodek = [0, 13.5, 0]; m.zblizenie = 1.06; m.wid = [.6, .26, 0]; return m;
    },
    /* drewniany dwór na kopcu, opis z 1565 r. */
    zamek() {
      const m = Model(27), D = "#a9794a", S = "#6d4a2a", W = "#7f9fae";
      m.cz1({ od: -1 }, () => { m.slup(0, 0, 21, 21, .02, .06, 32, "#8fa889"); m.slup(0, 0, 17, 13.5, 0, 3, 32, "#8fae6f"); });
      m.cz1({ od: .02, do: .3, dl: .12, y: .06 }, () => m.slup(0, 0, 21, 21, .05, .12, 32, W));
      const y = 3, dom = (x0, z0, x1, z1, h, r, c = D, d = S, o = {}) => { m.box(x0, y, z0, x1, y + h, z1, c, BAL); m.dach(x0, z0, x1, z1, y + h, r, d, DES, { szczyt: c, szczytW: DES, okap: .6, ...o }); };
      const okna = (z, L, h = 1.3) => { for (const x of L) { m.box(x - .7, y + h, z - .1, x + .7, y + h + 1.2, z + .1, "#f7e9b0"); m.box(x - .06, y + h, z - .15, x + .06, y + h + 1.2, z + .16, S); } };
      m.cz1({ od: .13, dl: .07 }, () => { for (let i = 0; i < 9; i++) { const z = 13 + i * 1.1, h = 3 - i * .32; m.box(-2, h - .15, z, 2, h + .1, z + .95, "#a97f4f", DES); if (i % 2 === 0) for (const x of [-1.9, 1.9]) { m.belka([x, 0, z + .4], [x, h + 1.2, z + .4], .13, S); if (i < 8) m.belka([x, h + 1.1, z + .4], [x, h + .5, z + 2.6], .09, S); } } });
      m.cz1({ od: .25, dl: .06, y }, () => { m.box(-3.4, y, 9, -1.5, y + 3, 12.4, D, BAL); m.box(1.5, y, 9, 3.4, y + 3, 12.4, D, BAL); m.box(-3.4, y + 3, 9, 3.4, y + 5.4, 12.4, "#b98a58", BAL); m.dach(-3.4, 9, 3.4, 12.4, y + 5.4, 3, S, DES, { szczyt: D, szczytW: DES }); m.box(-.55, y + 3.8, 12.3, .55, y + 4.6, 12.6, "#2f2a26"); for (const x of [-.3, 0, .3]) m.belka([x, y + 3.8, 12.64], [x, y + 4.6, 12.64], .04, "#b9bec2"); });
      m.cz1({ od: .38, dl: .07, y }, () => { dom(-7, -7, 5, -.5, 3.6, 4.2, "#c08a55", "#7a5230"); okna(-.45, [-5, -2.4, .2]); m.box(2.4, y, -.6, 3.8, y + 2.4, -.3, "#5c3b1e", DES); });
      m.cz1({ od: .53, dl: .05, y }, () => { for (const x of [-5.8, -2.4]) { m.box(x, y, -.4, x + 1.9, y + .7, .9, "#8d8a80"); m.box(x + .2, y + .7, -.3, x + 1.7, y + .8, .85, "#4a3019", DES); } });
      m.cz1({ od: .64, dl: .06, y }, () => { dom(-11.5, 1.5, -7.8, 6.3, 2.6, 2.4, "#b98e60", S, { os: "z" }); m.box(-10.2, y + 3.4, 3.2, -9.2, y + 6.4, 4.2, "#a08c80"); }); m.dym.push({ x: -9.7, y: 9.6, z: 3.7, od: .68 });
      m.cz1({ od: .77, dl: .07, y }, () => { dom(7.2, -7.5, 11, 6.5, 2.8, 2.6, "#a9794a", "#5c4023", { os: "z" }); for (let i = 0; i < 6; i++) m.box(7.05, y, -6.6 + i * 2.2, 7.3, y + 1.9, -5.4 + i * 2.2, "#3f2a18", DES); });
      m.cz1({ od: .82, dl: .04, y }, () => { m.y0 = y; m.kon(4.8, 3, "#7a5230"); m.kon(4.2, 5.4, "#5f4023"); m.kon(-3.4, 4.6, "#8f6a45"); m.y0 = 0; });
      m.cz1({ od: .89, dl: .06, y }, () => dom(-6.4, -12, 2.2, -8.6, 2.8, 2.6, "#a9794a", S));
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (Math.abs(Math.sin(a) + 1) < .03 || Math.sin(-a) > .965) continue; m.cz1({ od: .3 + i * .001, y }, () => m.slup(Math.cos(a) * 13, -Math.sin(a) * 13, .22, .06, y - .2, y + 1.7, 5, "#8a6440")); }
      m.srodek = [0, 4, 1]; m.zblizenie = .92; m.wid = [.5, .5, 0]; return m;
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
      m.wid = [.42, .3, .5]; m.srodek = [.3, 1.1, .2]; m.zblizenie = .93; return m;
    },
    /* stacja: tabliczka zmienia nazwę, pociąg znika i wraca */
    stacja() {
      const m = Model(19), Z = "#dcb765", D = "#8a5a44"; m.teksty = [["DUBIDZE", "#f4f1e6", "#1c1c1e"], ["DEUBITZ", "#f4f1e6", "#1c1c1e"], ["DUBIDZE", "#1d5fc4", "#ffffff"], ["DUBIDZE-KOLONIA", "#16307a", "#ffffff"]];
      m.cz1({ od: -1 }, () => { m.box(-18, 0, 6.2, 18, .18, 9.8, "#b7b1a4"); for (let i = 0; i < 40; i++) m.box(-17.6 + i * .9, .18, 6.7, -17.2 + i * .9, .3, 9.3, "#7a6550"); for (const z of [7.1, 8.8]) m.box(-18, .3, z, 18, .45, z + .13, "#6d6f73"); m.box(-13, 0, 2.6, 13, .5, 5.6, "#c4bfb4"); });
      m.cz1({ od: .02, dl: .1 }, () => { m.box(-6, 0, -6, 2, 6.6, 1.2, Z); m.box(2, 0, -4.8, 10, 3.5, .8, Z); m.box(-6.05, 0, -6.05, 2.05, .5, 1.25, "#8b8378"); m.box(2, 0, -4.85, 10.05, .5, .85, "#8b8378"); });
      m.cz1({ od: .1, dl: .05, y: 3.5 }, () => { m.slup(-2, -2.4, 6.6, 1.2, 6.6, 8.6, 4, D, BLA, .7854); m.dach(2, -4.8, 10, .8, 3.5, 1.5, D, BLA, { szczyt: Z, okap: .5 }); m.box(-3.4, 7.6, -3, -2.7, 9.6, -2.3, "#a7715a"); });
      m.cz1({ od: .12 }, () => { const o = (x, y, z) => { m.box(x - .6, y, z - .05, x + .6, y + 1.4, z + .08, "#f1eee4"); m.box(x - .48, y + .12, z, x + .48, y + 1.28, z + .12, "#5f7f92"); m.box(x - .04, y + .1, z, x + .04, y + 1.3, z + .16, "#f1eee4"); }; for (const x of [-4.6, .6]) { o(x, 1.3, 1.2); o(x, 4.3, 1.2); } o(-2, 4.6, 1.2); for (const x of [6.6, 8.6]) o(x, 1.2, .8); m.box(-2.7, .5, 1.15, -1.3, 2.9, 1.32, "#6b3f2c", DES); m.box(3.4, .5, .75, 4.7, 2.7, .92, "#6b3f2c", DES); });
      const tab = (nr, a, b) => m.cz1({ od: a, do: b, dl: .015, jak: "obrot", y: 3.75 }, () => { m.box(-4.95, 3.05, 1.22, .95, 4.25, 1.4, "#2a2a2c"); m.napis(-2, 3.12, 1.43, 5.7, 1.06, nr); }); tab(0, .13, .285); tab(1, .3, .435); tab(0, .45, 2);
      const peron = (nr, a, b, w, c) => m.cz1({ od: a, do: b }, () => { for (const x of [7 - w / 2 + .3, 7 + w / 2 - .3]) m.belka([x, .5, 3.4], [x, 3.4, 3.4], .08, c); m.box(7 - w / 2, 2.2, 3.4, 7 + w / 2, 3.5, 3.5, c); m.napis(7, 2.25, 3.53, w - .1, 1.2, nr); }); peron(2, .56, .87, 4.4, "#1d4f9e"); peron(3, .89, 2, 6.4, "#16307a");
      m.cz1({ od: .57 }, () => { for (const x of [-15, 0, 15]) { m.belka([x, 0, 10.6], [x, 7.6, 10.6], .14, "#8f969b"); m.belka([x, 7, 10.6], [x, 7, 7.6], .06, "#8f969b"); } m.belka([-18, 6.4, 8], [18, 6.4, 8], .03, "#565c60"); });
      const wag = (x, c, d, el) => { m.box(x, 1, 6.75, x + 9, 3.9, 9.25, c); m.box(x, 3.9, 6.9, x + 9, 4.25, 9.1, d); for (let i = 0; i < 5; i++) m.box(x + .7 + i * 1.65, 2.3, 6.7, x + 1.9 + i * 1.65, 3.35, 9.3, "#38505e"); for (const k of [1, 6.6]) m.box(x + k, .45, 7, x + k + 1.5, 1, 9, "#2f3336"); if (el) m.belka([x + 4, 4.25, 8], [x + 5, 6.3, 8], .05, "#444444"); };
      const poc = (a, b, rys) => m.cz1({ od: a, do: b, jak: "przejazd" }, rys);
      poc(.17, .29, () => { m.box(9.6, 1.2, 7.1, 15.4, 2.9, 8.9, "#24282b"); m.box(9.6, 1.2, 6.9, 11.6, 4.1, 9.1, "#2f3538"); m.slup(14.6, 8, .3, .38, 2.9, 4.2, 8, "#1c1f21"); for (let i = 0; i < 4; i++) m.box(10 + i * 1.4, .45, 6.95, 11.1 + i * 1.4, 1.35, 9.05, "#8c2f2f"); wag(0, "#4d6b4a", "#6d6f73"); });
      poc(.58, .72, () => { wag(-1, "#2f62a8", "#c9cdd1", 1); wag(8.3, "#2f62a8", "#c9cdd1"); }); poc(.9, 1.001, () => { wag(-1, "#e8e6e1", "#c2362f", 1); wag(8.3, "#e8e6e1", "#c2362f"); });
      for (let i = 0; i < 46; i++) m.cz1({ od: .73 + los(i) * .07, do: .86 + los(i + 90) * .02, dl: .04 }, () => { const x = -16 + los(i + 3) * 32, z = i % 3 ? 5.7 + los(i + 7) * 4.3 : 2.4 + los(i + 7) * 3, h = .7 + los(i + 11) * 1.7; m.slup(x, z, h * .32, 0, i % 3 ? .1 : .4, h + .3, 5, los(i + 2) > .5 ? "#7c9a4a" : "#95a85a", 0, i); });
      m.cz1({ od: .87 }, () => { m.box(-13, .5, 2.6, 13, .72, 5.6, "#d6d4cf"); m.box(-13, .72, 4.9, 13, .75, 5.2, "#e8b93c"); for (let i = 0; i < 3; i++) { m.belka([-11 + i * 7, .7, 3], [-11 + i * 7, 5, 3], .06, "#e8eaec"); m.box(-11.5 + i * 7, 4.9, 2.9, -10.2 + i * 7, 5.05, 3.2, "#e8eaec"); } });
      [[-13, -7], [13, -8], [-9, -11], [6, -11]].forEach(([x, z], i) => m.cz1({ od: -1 }, () => m.lipa(x, z, 7 + los(i) * 3))); m.srodek = [0, 3.2, 1]; m.zblizenie = .84; m.wid = [.3, .27, 0]; return m;
    }
  };

  /* ---------- rysowanie ---------- */
  const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float w;layout(location=4)in vec2 u;uniform mat4 M;uniform float cien;out vec3 N,C;out vec2 U;flat out int W;
void main(){vec3 q=p;if(cien>.5){q=vec3(p.x-p.y*.42,.09,p.z+p.y*-.34);}gl_Position=M*vec4(q,1.);N=n;C=c;U=u;W=int(w+.5);}`;
  const FS = `#version 300 es
precision highp float;in vec3 N,C;in vec2 U;flat in int W;uniform float cien;uniform sampler2D T;out vec4 o;
float ln(float x,float s,float g){float d=abs(fract(x/s)-.5)*s,f=fwidth(x);return (1.-smoothstep(g,g+f,s*.5-d))*clamp(1.4-f*3./s,0.,1.);}
void main(){if(cien>.5){o=vec4(.09,.14,.09,.26);return;}vec3 n=normalize(N),k=C;
if(W==1)k*=1.-.34*ln(U.y,.42,.03);else if(W==2){float r=floor(U.y/.34);k*=1.-.05*fract(sin(r*12.9+floor((U.x+r*.42)/.84)*78.2)*437.);k=mix(k,vec3(.86,.78,.7),.42*max(ln(U.y,.34,.02),ln(U.x+r*.42,.84,.02)));}else if(W==3)k*=1.-.22*ln(U.x,.3,.025);else if(W==4)k*=1.-.2*ln(U.x,.9,.04);else if(W==5)k=texture(T,U).rgb;
float l=max(dot(n,normalize(vec3(.62,.86,.5))),0.),h=n.y*.5+.5;o=vec4(k*(vec3(.5,.55,.63)*(.62+.38*h)+vec3(.66,.6,.5)*l),1.);if(cien<-.5)o.rgb=min(o.rgb*1.22,1.);}`;
  const VD = `#version 300 es
layout(location=0)in vec4 a;uniform mat4 M;uniform float r;out float A;void main(){gl_Position=M*vec4(a.xyz,1.);gl_PointSize=r*(.5+a.w)/gl_Position.w;A=a.w;}`, FD = `#version 300 es
precision mediump float;in float A;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(.93,.94,.95,(1.-smoothstep(.2,1.,d))*(1.-A)*.6);}`;
  const mno = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
  function kamera(m, asp, ob) {
    const [y0, wzn] = m.wid, s = m.srodek || [0, m.R * .2, 0], fov = .42, r = m.R * (m.zblizenie || 1.02), odl = Math.max(r / Math.tan(fov / 2) * .62, r / Math.tan(fov / 2) / asp * 1.02), a = y0 + ob;
    const e = [s[0] + Math.sin(a) * Math.cos(wzn) * odl, s[1] + Math.sin(wzn) * odl, s[2] + Math.cos(a) * Math.cos(wzn) * odl], z = jed(od(e, s)), x = jed(wek([0, 1, 0], z)), y = wek(z, x), d = (p, q) => -(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]), f = 1 / Math.tan(fov / 2), n = odl * .2, k = odl * 3;
    return mno(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (k + n) / (n - k), -1, 0, 0, 2 * k * n / (n - k), 0]), new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x, e), d(y, e), d(z, e), 1]));
  }
  const lad = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  /* Położenia wierzchołków w chwili t. Zwraca liczbę wierzchołków. */
  function uloz(m, t, V) {
    let n = 0; const sy = m.skalaY || 1;
    for (const p of m.cz) {
      let k = (t - p.od) / p.dl; if (k <= 0) continue; const kon = p.do ?? 2, z = (t - kon) / p.dl; if (z >= 1) continue; const a = p.v; k = Math.min(1, k);
      let dx = 0, dy = 0, dz = 0, s = 1, c = 1, q = 0;
      if (p.jak === "rosnie") s = Math.max(.001, lad(k)) * (z > 0 ? 1 - lad(z) : 1); else if (p.jak === "spada") dy = (1 - k * k) * (p.wys || m.R * .3); else if (p.jak === "jedzie") dz = (1 - lad(k)) * (p.z || 0) * -1; else if (p.jak === "obrot") s = Math.max(.001, k) * (z > 0 ? 1 - z : 1); else if (p.jak === "pada" && z > 0) { const w = z * z * 1.52; c = Math.cos(w); q = Math.sin(w); }
      else if (p.jak === "przejazd") { const u = (t - p.od) / (kon - p.od); if (u >= 1.002) continue; const e = u < .4 ? -((1 - u / .4) ** 2) : kon > 1 ? 0 : u > .65 ? ((u - .65) / .35) ** 2 : 0; dx = e * 40 - 8; }
      const kx = Math.cos(p.kat || 0), kz = Math.sin(p.kat || 0);
      for (let i = 0; i < a.length; i += 12) { let x = a[i], y = a[i + 1], zz = a[i + 2];
        if (q) { const h = y; x += kx * h * q; zz += kz * h * q; y = h * c; } else if (s !== 1) y = p.y + (y - p.y) * s;
        x += dx; if (p.jak === "przejazd") x = Math.max(-18, Math.min(18, x)); // skład wyjeżdża zza krawędzi makiety
        V[n++] = x; V[n++] = (y + dy) * sy; V[n++] = zz + dz; for (let j = 3; j < 12; j++) V[n++] = a[i + j]; }
    }
    return n / 12;
  }
  function pokaz(host, typ, bezRuchu, opis) {
    const m = MODELE[typ](), k = document.createElement("canvas"); k.className = "op-b3"; k.setAttribute("role", "img"); k.setAttribute("aria-label", opis); host.append(k);
    const gl = k.getContext?.("webgl2", { antialias: true, stencil: true, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" }); if (!gl) { k.remove(); return { rysuj() {}, stop() {} }; }
    const pr = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
    const A = pr(VS, FS), Dy = pr(VD, FD), uM = gl.getUniformLocation(A, "M"), uC = gl.getUniformLocation(A, "cien"), dM = gl.getUniformLocation(Dy, "M"), dR = gl.getUniformLocation(Dy, "r");
    const g = Model(1); g.cz1({ od: 0 }, () => { g.slup(0, 0, m.R, m.R, -.03 * m.R, 0, 48, "#a9c48a"); }); const gr = g.cz[0].v, ile = m.cz.reduce((s, p) => s + p.v.length, 0), V = new Float32Array(ile), bG = gl.createBuffer(), bV = gl.createBuffer(), bD = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bG); gl.bufferData(gl.ARRAY_BUFFER, gr, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
    const T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T);
    { const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const x = c.getContext("2d"); (m.teksty || []).forEach(([s, a, b], i) => { x.fillStyle = a; x.fillRect(0, i * 128, 1024, 128); x.fillStyle = b; x.font = "700 104px 'Barlow Semi Condensed',Arial Narrow,Arial,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, 512, i * 128 + 70, 960); }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    const atr = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [3, 24], [1, 36], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); };
    let t = 0, n = 0, raf = 0, ost = 0, brudny = true, koniec = false; const t0 = performance.now();
    const klatka = teraz => {
      if (koniec) return; if (!k.isConnected && ost) return stop(); if (!bezRuchu) raf = requestAnimationFrame(klatka); if (teraz - ost < 30 && !brudny) return; ost = teraz || 1;
      const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(k.clientWidth * d), H = Math.round(k.clientHeight * d); if (!W || !H) return; if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
      if (brudny) { n = uloz(m, t, V); gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V.subarray(0, n * 12)); brudny = false; }
      const s = bezRuchu ? 0 : (teraz - t0) / 1000, M = kamera(m, W / H, Math.sin(s * .32) * .34);
      gl.viewport(0, 0, W, H); gl.clearColor(.93, .94, .95, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.useProgram(A); gl.uniformMatrix4fv(uM, false, M); gl.uniform1f(uC, 0); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); atr(bG); gl.drawArrays(gl.TRIANGLES, 0, gr.length / 12);
      gl.disable(gl.STENCIL_TEST); atr(bV); gl.drawArrays(gl.TRIANGLES, 0, n);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniform1f(uC, 1); gl.drawArrays(gl.TRIANGLES, 0, n); gl.disable(gl.STENCIL_TEST);
      const q = m.dym.filter(z => t >= z.od).flatMap(z => Array.from({ length: 9 }, (_, i) => { const a = (s * .16 + i / 9) % 1; return [z.x + a * a * m.R * .16 + Math.sin(i * 2 + s) * a * .3, (z.y + a * m.R * .3) * (m.skalaY || 1), z.z, a]; })).flat();
      if (q.length) { gl.useProgram(Dy); gl.uniformMatrix4fv(dM, false, M); gl.uniform1f(dR, m.R * H * .3); gl.bindBuffer(gl.ARRAY_BUFFER, bD); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW); for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, q.length / 4); }
      gl.depthMask(true);
    };
    function stop() { if (koniec) return; koniec = true; cancelAnimationFrame(raf); gl.getExtension("WEBGL_lose_context")?.loseContext(); } // telefon ma mało kontekstów, oddajemy od razu
    raf = requestAnimationFrame(klatka); if (bezRuchu) addEventListener("resize", () => { if (!koniec) klatka(performance.now()); });
    return { rysuj(x) { t = x; brudny = true; if (bezRuchu) requestAnimationFrame(klatka); }, stop };
  }
  /* Warstwa mapy z wiatrakami w prawdziwych miejscach. Powiększone kilka razy, żeby było je widać z daleka. */
  function wiatraki(id, pkt, bezRuchu) {
    const W = 520, R = 270, X = l => (l + 180) / 360, Y = a => (1 - Math.asinh(Math.tan(a * Math.PI / 180)) / Math.PI) / 2, wieza = Model(1), sm = Model(1); let A = null, uM, uC, b1, b2, mapa = null, ros = pkt.map(() => 0);
    wieza.cz1({ od: 0 }, () => { wieza.slup(0, 0, 19, 10, 0, W, 12, "#f4f6f7"); wieza.box(-11, W - 9, -30, 11, W + 13, 14, "#e4e8ea"); wieza.slup(0, 0, 46, 44, 0, 3, 16, "#cfc7b4"); });
    sm.cz1({ od: 0 }, () => { for (let i = 0; i < 3; i++) { const a = i * 2.0944, c = Math.cos(a), q = Math.sin(a), p = (r, w, z) => [c * r - q * w, q * r + c * w, z], K = [[8, 6], [50, 17], [R, 3]]; for (let k = 0; k < 2; k++) { const [r, w] = K[k], [t, v] = K[k + 1], f = [p(r, -w, 22), p(t, -v, 22), p(t, v, 22), p(r, w, 22)], g = f.map(x => [x[0], x[1], 17]); sm.sciana(f, "#ffffff"); sm.sciana([...g].reverse(), "#dfe5e8"); sm.sciana([g[0], g[1], f[1], f[0]], "#ccd4d8"); sm.sciana([f[3], f[2], g[2], g[3]], "#ccd4d8"); } } sm.kula(0, 0, 18, 14, "#e4e8ea"); });
    const v1 = new Float32Array(wieza.cz[0].v), v2 = new Float32Array(sm.cz[0].v), t0 = performance.now();
    const M4 = (m, x, y, s, sy, h) => { const o = new Float32Array(16), K = [[s, 0, 0], [0, 0, s * sy], [0, s, 0], [x, y, s * h]]; // kolumny: oś x modelu, oś y (w górę), oś z (na południe), przesunięcie
      for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) o[i * 4 + r] = m[r] * K[i][0] + m[4 + r] * K[i][1] + m[8 + r] * K[i][2] + (i === 3 ? m[12 + r] : 0); return o; };
    return { wzrost(a) { ros = a; }, warstwa: { id, type: "custom", renderingMode: "3d",
      onAdd(m, gl) { mapa = m; const w2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext; if (!w2) return; const pr = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, q); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
        A = pr(VS, FS); uM = gl.getUniformLocation(A, "M"); uC = gl.getUniformLocation(A, "cien"); [b1, b2] = [v1, v2].map(v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); return b; }); },
      onRemove(m, gl) { if (A) { gl.deleteProgram(A); gl.deleteBuffer(b1); gl.deleteBuffer(b2); A = null; } },
      render(gl, arg) { if (!A) return; const m = arg.length ? arg : arg.defaultProjectionData.mainMatrix, kat = bezRuchu ? .5 : -(performance.now() - t0) / 1100, po = Math.max(1, Math.min(2.6, 2 ** (12.8 - mapa.getZoom()))); gl.useProgram(A); gl.uniform1f(uC, -1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); // z daleka większe gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
        const atr = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [3, 24], [1, 36], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); }; gl.bindVertexArray?.(null);
        for (const [b, v, sm_] of [[b1, v1, 0], [b2, v2, 1]]) { atr(b); pkt.forEach(([x, y], i) => { const k = ros[i]; if (!k || (sm_ && k < 1)) return; const s = po / (40075016.7 * Math.cos(y * Math.PI / 180)); let q = M4(m, X(x), Y(y), s, sm_ ? 1 : k, sm_ ? W : 0);
          if (sm_) { const a = kat + i * .8, c = Math.cos(a), n = Math.sin(a), o = new Float32Array(q); for (let r = 0; r < 4; r++) { o[r] = q[r] * c + q[4 + r] * n; o[4 + r] = -q[r] * n + q[4 + r] * c; } q = o; } gl.uniformMatrix4fv(uM, false, q); gl.drawArrays(gl.TRIANGLES, 0, v.length / 12); }); }
        if (!bezRuchu) mapa.triggerRepaint(); } } };
  }
  return { pokaz, uloz, wiatraki, MODELE, typy: Object.keys(MODELE) };
})();
