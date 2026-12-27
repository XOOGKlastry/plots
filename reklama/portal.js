/* Filmy-przewodniki: telefon z prawdziwym portalem, palec i kamera podjeżdżająca do klikanego miejsca. Wczytywać po silnik.js.
   R.przewodnik({haslo, czesci:[{h, p, kroki:[["trasa", nr, {…}]]}]}); ekrany robi portal-ekrany/zdejmij.js.
   Opcje kroku: dl = czas, y = środek kadru, z = przybliżenie, bez = bez dotknięcia, t = własne miejsce dotknięcia, plik = inny ekran */
(function () {
  "use strict";
  const { F, cl, out, io } = R, OD = 3.75, CZ = "#d8434f";
  const G = { pion: { v: [0, 222, 540, 592], w: 290 }, poziom: { v: [410, 0, 550, 540], w: 256 }, post: { v: [0, 158, 540, 488], w: 238 } }[F.nazwa];
  const obraz = async s => { const i = new Image(); i.src = s; await i.decode(); return i; };
  async function przewodnik({ czesci, haslo, kroki }) {
    if (F.nazwa === "pion") R.el("style", "", document.head).textContent = ".zr{top:822px;left:0;width:100%;text-align:center}";
    const trasy = {}, K = []; let t = OD; const napisy = [];
    for (const [n, c] of czesci.entries()) {
      const t0 = t;
      for (const [tr, nr, o = {}] of c.kroki) {
        const L = trasy[tr] ||= await (await fetch(`../portal-ekrany/${tr}/kroki.json`)).json(), q = { ...L[nr], ...o };
        q.pliki = o.plik ? [o.plik] : [].concat(L[nr].i).map(i => `../portal-ekrany/${tr}/${i}.webp`); q.od = t; q.t = q.bez ? null : q.t;
        const wst = q.pisz ? q.pliki.length * .15 + .7 : .45; q.tap = q.t ? wst + .95 : null;
        q.dl ||= q.s ? .7 + (q.pliki.length - 1) * 1.15 : q.t ? wst + 1.4 : q.pisz ? wst + .2 : 2.7; t += q.dl; K.push(q);
      }
      napisy.push({ od: t0 + .1, do: t - .08, k: kroki !== false ? `Krok ${n + 1} z ${czesci.length}` : "", h: c.h, p: c.p, zr: c.zr || "Ekrany z Polskiego Atlasu" });
    }
    const koniec = t + .1;
    const kadr = q => { const z = q.z || (q.t ? 1.32 : q.pisz ? 1.32 : 1), y = q.y ?? (q.t ? q.t[1] + q.t[3] / 2 : q.pisz ? 200 : 380); return [q.x ?? (q.t && z > 1.2 ? 195 + (q.t[0] + q.t[2] / 2 - 195) * .35 : 195), y, z]; };
    const scena = {
      od: OD - .2, do: koniec + .5, async start() { for (const q of K) q.o = await Promise.all(q.pliki.map(obraz)); }, rysuj(c, u0) {
        const T = Math.max(OD, u0 + OD - .2), n = Math.max(0, K.findLastIndex(q => T >= q.od)), q = K[n], pop = K[n - 1], u = T - q.od, [vx, vy, vw, vh] = G.v;
        const a = kadr(pop || { ...q, t: null, pisz: 0, y: 380, z: 1 }), b = kadr(q), e = io(u / .75), kam = a.map((v, i) => v + (b[i] - v) * e), sk = G.w / 390 * kam[2], pol = vh / 2 / sk;
        // kadr nie wyjeżdża poza telefon dalej niż o margines
        const lim = pol >= 392 ? 380 : Math.min(760 + 14 - pol, Math.max(pol - 14, kam[1]));
        c.save(); c.beginPath(); c.rect(vx, vy, vw, vh); c.clip(); c.translate(vx + vw / 2, vy + vh / 2); c.scale(sk, sk); c.translate(-kam[0], -lim);
        c.save(); c.shadowColor = "rgba(23,48,59,.35)"; c.shadowBlur = 40; c.shadowOffsetY = 14; c.fillStyle = "#17242b"; c.beginPath(); c.roundRect(-9, -9, 408, 778, 40); c.fill(); c.restore();
        c.beginPath(); c.roundRect(0, 0, 390, 760, 31); c.clip(); c.imageSmoothingQuality = "high";
        const ekran = (q, u) => {
          if (q.s) { // zdjęcia kolejnych położeń listy sklejone w jeden płynny ruch, nagłówek i menu stoją
            const [g, d] = q.pas, m = q.s.length - 1, p = cl((u - .5) / (q.dl - .9)) * m, j = Math.min(m - 1, Math.floor(p)), y = m ? q.s[j] + (q.s[j + 1] - q.s[j]) * io(p - j) : 0;
            c.drawImage(q.o[0], 0, 0, 390, 760); c.save(); c.beginPath(); c.rect(0, g, 390, d - g); c.clip(); const kk = q.o[0].naturalWidth / 390;
            q.o.forEach((o, i) => { const dy = q.s[i] - y; if (Math.abs(dy) < d - g) c.drawImage(o, 0, g * kk, 390 * kk, (d - g) * kk, 0, g + dy, 390, d - g); }); c.restore();
          } else c.drawImage(q.o[q.pisz ? Math.min(q.o.length - 1, Math.max(0, Math.floor((u - .3) / .15))) : 0], 0, 0, 390, 760);
        };
        const w = out(u / .38);
        if (pop && w < 1) { ekran(pop, pop.dl); c.save(); c.globalAlpha = w; ekran(q, u); c.restore(); } else ekran(q, u);
        if (q.t) {
          const [x, y, W, H] = q.t, g = out((u - q.tap + .55) / .3) * (1 - cl((u - q.tap - .3) / .15)), v = (u - q.tap + .3) / .65;
          if (g > 0) { c.globalAlpha = g; c.fillStyle = "rgba(23,48,59,.22)"; c.beginPath(); c.rect(0, 0, 390, 760); c.roundRect(x - 4, y - 4, W + 8, H + 8, 13); c.fill("evenodd"); c.strokeStyle = CZ; c.lineWidth = 3.2; c.beginPath(); c.roundRect(x - 4, y - 4, W + 8, H + 8, 13); c.stroke(); }
          if (v > 0 && v < 1) { const X = x + W * (q.palec ?? .5), Y = y + H * .5; c.globalAlpha = v < .4 ? out(v / .4) : 1 - cl((v - .8) / .2); c.fillStyle = "rgba(216,67,79,.3)"; c.beginPath(); c.arc(X, Y, 15 + (v > .45 ? (v - .45) * 42 : 0), 0, 7); c.fill(); c.fillStyle = CZ; c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); }
          c.globalAlpha = 1;
        }
        c.restore();
        if (F.nazwa !== "poziom") R.zanik(c, G.v, 12);
      }
    };
    return R.film({ czas: koniec + 5, koniec, haslo, sceny: [scena], napisy });
  }
  R.przewodnik = przewodnik;
})();
