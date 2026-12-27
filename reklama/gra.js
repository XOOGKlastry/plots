/* Klocki filmów o grze: pole i przyciski w stylu gry oraz gotowy quiz (pytanie, odliczanie, odpowiedź). Wczytywać po silnik.js. */
(function () {
  "use strict";
  const { F, cl, out, skok, tekst } = R, BR = "#3A2A14", KR = "#5B4830", KREM = "#FFF8E7", ZOL = "#F4BF46", ZIE = "#2F8A55", CZE = "#CC493E";
  const obraz = async s => { const i = new Image(); i.src = s; await i.decode(); return i; };
  const pole = (c, x, y, w, h, o = {}) => { c.fillStyle = KR; c.beginPath(); c.roundRect(x, y + (o.c ?? 5), w, h, o.r ?? 14); c.fill(); c.fillStyle = o.tlo || KREM; c.strokeStyle = o.br || KR; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x, y, w, h, o.r ?? 14); c.fill(); c.stroke(); };
  const wpisz = (c, i, x, y, w, h) => { const s = Math.min(w / i.width, h / i.height), W = i.width * s, H = i.height * s; c.imageSmoothingQuality = "high"; c.drawImage(i, x + (w - W) / 2, y + (h - H) / 2, W, H); };
  const B = "Bungee", U = "Rubik";
  // pole pytania, cztery odpowiedzi i pasek czasu w każdym formacie
  const Q = { pion: { p: [30, 214, 480, 314], o: [30, 546, 480, 146], t: [30, 720, 480] }, poziom: { p: [430, 40, 490, 446], o: [42, 226, 360, 200], t: [42, 456, 360] }, post: { p: [28, 142, 484, 272], o: [28, 430, 484, 134], t: [28, 590, 484] } }[F.nazwa];
  const CZAS = 3.1, DL = 5.1;
  function quiz(od, L, kulki) {
    const sceny = L.map((q, n) => ({ od: od + n * DL, do: od + (n + 1) * DL - .3, async start(D) { return { ...(q.start ? await q.start(D, Q.p) : {}), k: await Promise.all(["zwykla", "radosc"].map(m => obraz(`../gra-zasoby/kulka-${m}.svg`))) }; },
      rysuj(c, u, D, st) {
        const [x, y, w, h] = Q.p, r = u - .35 - CZAS, traf = r > 0; pole(c, x, y, w, h, { r: 18 }); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 18); c.clip(); q.rysuj(c, u, D, st, Q.p, r); c.restore();
        const [ox, oy, ow, oh] = Q.o, g = 12, W = (ow - g) / 2, H = (oh - g) / 2;
        q.odp.forEach((s, i) => { const a = out((u - .1 - i * .07) / .35), X = ox + (i % 2) * (W + g), Y = oy + (i >> 1) * (H + g) + (1 - a) * 22, ok = i === q.ok, sk = traf && ok ? 1 + .05 * Math.sin(cl(r / .4) * Math.PI) : 1; c.save(); c.globalAlpha = a * (traf && !ok ? .5 : 1); c.translate(X + W / 2, Y + H / 2); c.scale(sk, sk); c.translate(-X - W / 2, -Y - H / 2);
          pole(c, X, Y, W, H, { tlo: traf && ok ? "#BFE6B4" : "#fffdf6", br: traf && ok ? ZIE : KR }); tekst(c, "ABCD"[i], X + 14, Y + H / 2, 14, { ob: 0, w: 800, c: "#806A48", f: U }); let R = F.nazwa === "poziom" ? 17 : 20; c.font = `700 ${R}px ${U}`; while (c.measureText(s).width > W - 48 - (ok ? 18 : 0) && R > 11) c.font = `700 ${--R}px ${U}`; tekst(c, s, X + 34, Y + H / 2, R, { ob: 0, w: 700, c: BR, f: U });
          if (traf && ok) { c.strokeStyle = ZIE; c.lineWidth = 4; c.lineCap = c.lineJoin = "round"; const k = out(r / .3), X2 = X + W - 27, Y2 = Y + H / 2; c.beginPath(); c.moveTo(X2 - 2, Y2); c.lineTo(X2 + 4, Y2 + 6 * k); c.lineTo(X2 + 4 + 11 * k, Y2 + 6 - 13 * k); c.stroke(); } c.restore(); });
        const [tx, ty, tw] = Q.t, z = cl((u - .35) / CZAS), ks = 58; // kulka biegnie po pasku czasu, po odpowiedzi podskakuje
        if (!traf) { c.fillStyle = "#5B483055"; c.beginPath(); c.roundRect(tx, ty - 6, tw, 12, 6); c.fill(); c.fillStyle = z > .7 ? CZE : ZOL; c.beginPath(); c.roundRect(tx, ty - 6, Math.max(12, tw * (1 - z)), 12, 6); c.fill(); c.save(); c.translate(Math.max(tx + ks / 2 - 6, tx + tw * (1 - z)), ty); c.rotate(-z * 13); c.drawImage(st.k[0], -ks / 2, -ks * .52, ks, ks * 88 / 82); c.restore(); }
        else { const v = cl(r / .4), sko = Math.abs(Math.sin(r * 5.4)) * 16 * Math.exp(-r * 1.1); c.drawImage(st.k[1], tx, ty - ks * .6 - sko, ks, ks * 88 / 82); c.globalAlpha = v; let R = 19; c.font = `700 ${R}px ${U}`; while (c.measureText(q.fakt).width > tw - ks - 14 && R > 12) c.font = `700 ${--R}px ${U}`; tekst(c, q.fakt, tx + ks + 12, ty, R, { ob: 0, w: 700, c: BR, f: U }); c.globalAlpha = 1; }
      } }));
    return { sceny, koniec: od + L.length * DL, napisy: q => L.map((p, n) => ({ od: od + n * DL + .05, do: od + (n + 1) * DL - .2, k: `Pytanie ${n + 1} z ${L.length}`, h: q, zr: p.zr })) };
  }
  // tablica wyników po quizie
  const wynik = (od, dl) => ({ od, do: od + dl + .5, async start() { return obraz("../gra-zasoby/kulka-radosc.svg"); }, rysuj(c, u, D, k) {
    const po = F.nazwa === "poziom", [x, y, w] = po ? [430, 60, 490] : F.nazwa === "post" ? [28, 200, 484] : [30, 290, 480], L = [["5", "Mistrz Polski"], ["3 – 4", "Odkrywca"], ["0 – 2", "Pora na trening"]], H = po ? 92 : F.nazwa === "post" ? 84 : 92;
    L.forEach(([a, b], i) => { const v = out((u - .1 - i * .16) / .4), Y = y + i * (H + 16) + (1 - v) * 30; c.globalAlpha = v; pole(c, x, Y, w, H, { tlo: i ? KREM : ZOL }); tekst(c, a, x + 78, Y + H / 2, 34, { a: "center", ob: 0, w: 400, f: B, c: BR }); tekst(c, b, x + 160, Y + H / 2, 25, { ob: 0, w: 750, f: U, c: BR }); }); c.globalAlpha = 1;
    const s = 96; c.drawImage(k, x + w - s - 8, y - s * .82 - Math.abs(Math.sin(u * 4)) * 16, s, s * 88 / 82);
  } });
  const WLACZ = (sciezka, o) => ({ id: "gra", h: "Gra jest w atlasie", sciezka, haslo: "Gra o Polsce, za darmo", ...o });
  window.G = { obraz, pole, wpisz, quiz, wynik, WLACZ, B, U, BR, KR, KREM, ZOL, ZIE, CZE, OD: 3.75 };
})();
