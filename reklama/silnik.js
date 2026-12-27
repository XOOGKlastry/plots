/* Wspólny silnik filmów reklamowych: układ formatów, mapa z danych atlasu, napisy oraz logo.
   Logo na początku i końcu to oryginalna animacja z docs/mapapolski/przejscie.js (gra → mapa), tylko sterowana czasem filmu.
   Klatka zależy wyłącznie od czasu: window.klatka(sekundy). Podgląd: ?format=pion|poziom|post&graj=1 */
(function () {
  "use strict";
  const ADRES = "polskiatlas.pl"; // adres pod logo na końcu
  const FMT = {
    pion: { w: 540, h: 960, logo: [30, 62, 158], txt: [30, 108, 470], hs: 41, ps: 19, map: [20, 285, 480, 470], zr: [30, 772, 440, 10.5] },
    poziom: { w: 960, h: 540, logo: [42, 36, 160], txt: [42, 118, 360], hs: 40, ps: 18.5, map: [430, 24, 500, 490], zr: [42, 498, 360, 10] },
    post: { w: 540, h: 675, logo: [28, 26, 144], txt: [28, 66, 484], hs: 34, ps: 17, map: [40, 196, 460, 445], zr: [28, 650, 484, 10] }
  };
  const q = new URLSearchParams(location.search), F = FMT[q.get("format")] || FMT.pion, INK = "#17303b", KREM = "#F7F6EE", PAL = ["#f6fdb3", "#bce7aa", "#85cea8", "#54b3a6", "#1b989f", "#137b92", "#175e7e"];
  F.nazwa = FMT[q.get("format")] ? q.get("format") : "pion";
  const cl = x => Math.min(1, Math.max(0, x)), out = x => 1 - (1 - cl(x)) ** 4, io = x => { x = cl(x); return x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2; };
  const skok = x => { x = cl(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }; // z lekkim przestrzeleniem
  const nf = (v, d = 0) => v.toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const el = (t, css, p) => { const e = document.createElement(t); if (css) e.style.cssText = css; (p || document.body).append(e); return e; };
  const json = f => fetch("/docs/" + f).then(r => { if (!r.ok) throw Error(f); return r.json(); });

  el("style", "", document.head).textContent = `
@font-face{font-family:PJ;src:url(/docs/czcionki/plus-jakarta-sans.woff);font-weight:200 800}@font-face{font-family:Gotyk;src:url(/docs/czcionki/gotyk.woff)}
*{box-sizing:border-box;margin:0}html,body{width:${F.w}px;height:${F.h}px;overflow:hidden;background:${KREM};color:${INK};font-family:PJ,sans-serif;font-variant-numeric:tabular-nums}
canvas.sc{position:absolute;inset:0;width:${F.w}px;height:${F.h}px}
.nap{position:absolute;left:${F.txt[0]}px;top:${F.txt[1]}px;width:${F.txt[2]}px;opacity:0}
.nap small{display:block;font-size:${F.ps * .8}px;font-weight:700;color:#306078;margin-bottom:.35em}
.nap h1{font-size:${F.hs}px;font-weight:750;letter-spacing:-.035em;line-height:1.07;text-wrap:balance}
.nap p{font-size:${F.ps}px;font-weight:500;line-height:1.35;color:#4a5c65;margin-top:.55em;text-wrap:pretty}
.zr{position:absolute;left:${F.zr[0]}px;top:${F.zr[1]}px;width:${F.zr[2]}px;font-size:${F.zr[3]}px;color:#5b6a71;opacity:0}`;

  /* ---- mapa ---- */
  const my = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
  function rzut([x, y, w, h], B = [14.12, 48.99, 24.16, 54.84]) {
    const s = Math.min(w / (B[2] - B[0]), h / (my(B[3]) - my(B[1]))), ox = x + (w - s * (B[2] - B[0])) / 2, oy = y + (h - s * (my(B[3]) - my(B[1]))) / 2;
    return (lo, la) => [ox + (lo - B[0]) * s, oy + (my(B[3]) - my(la)) * s];
  }
  const P = rzut(F.map);
  function sciezka(geo, p = P) {
    const r = new Path2D(), linia = (l, z) => { l.forEach((c, i) => { const [x, y] = p(c[0], c[1]); i ? r.lineTo(x, y) : r.moveTo(x, y); }); if (z) r.closePath(); };
    const g = geo.geometry || geo, c = g.coordinates;
    if (g.type === "Polygon") c.forEach(l => linia(l, 1)); else if (g.type === "MultiPolygon") c.forEach(w => w.forEach(l => linia(l, 1)));
    else if (g.type === "LineString") linia(c); else if (g.type === "MultiLineString") c.forEach(l => linia(l));
    return r;
  }
  function topo(t, ob) {
    const { scale: s, translate: o } = t.transform, A = t.arcs.map(a => { let x = 0, y = 0; return a.map(([p, r]) => [(x += p) * s[0] + o[0], (y += r) * s[1] + o[1]]); });
    const zszyj = r => r.flatMap((i, n) => { const a = i < 0 ? A[~i].slice().reverse() : A[i]; return n ? a.slice(1) : a; });
    const ile = new Map(), G = t.objects[ob].geometries.filter(g => g.type);
    const gm = G.map(g => ({ k: g.properties.k, n: g.properties.n, g: { type: "MultiPolygon", coordinates: (g.type === "Polygon" ? [g.arcs] : g.arcs).map(w => w.map(zszyj)) } }));
    G.forEach(g => g.arcs.flat(3).forEach(i => { const k = i < 0 ? ~i : i; ile.set(k, (ile.get(k) || 0) + 1); }));
    // granica kraju: łuki należące do jednej gminy, sklejone w pierścienie
    const wolne = G.flatMap(g => g.arcs.flat(3)).filter(i => ile.get(i < 0 ? ~i : i) === 1).map(i => i < 0 ? A[~i].slice().reverse() : A[i]), kon = c => c.map(v => v.toFixed(6)).join(), od = new Map(wolne.map(a => [kon(a[0]), a])), pier = [];
    while (od.size) { const [k0, a0] = od.entries().next().value; od.delete(k0); let r = a0.slice(), n; while ((n = od.get(kon(r[r.length - 1])))) { od.delete(kon(n[0])); r = r.concat(n.slice(1)); } pier.push([r]); }
    return { gm, kraj: { type: "MultiPolygon", coordinates: pier } };
  }

  /* ---- logo ---- */
  let PR, nr = 0;
  async function wczytajLogo() {
    let s = await (await fetch("/docs/mapapolski/przejscie.js")).text();
    const zam = (a, b) => { if (!s.includes(a)) throw Error("przejscie.js się zmienił: " + a); s = s.replaceAll(a, b); };
    zam("root.location.href=adres", "void 0"); zam("d.head.append(l)", "void 0"); zam("trwa=true;", ""); zam("url(mapapolski/", "url(/docs/mapapolski/"); zam("logo-gry.svg?v=1", "/reklama/gra-zasoby/logo.svg");
    zam("odslon();\n  root.Przejscie=api;", "root.Przejscie=Object.assign(api,{scenaMapy,scenaGry,zaslona,kolo,ruszaj,el,KREM});");
    (0, eval)(s); PR = window.Przejscie;
  }
  const lap = z => { const a = z.getAnimations({ subtree: true }); a.forEach(x => x.pause()); return a; };
  const naCzas = (a, ms) => a.forEach(x => { x.currentTime = Math.max(0, ms); });
  /* gra → mapa: kulka toczy się od (x, y), rozpłaszcza w warstwę, spadają kolejne, wyskakuje nazwa */
  function logo(od, x, y, odlotPo, doGry) { // doGry: znak atlasu zwija się w kulkę i wyskakuje nazwa gry
    const TLO = doGry ? "#7DB36B" : PR.KREM; PR.do(doGry ? "https://example.invalid/gra/" : "https://polskiatlas.pl/", { x, y }); const z1 = document.getElementById("pzPrzejscie"); z1.id = "";
    // osobny identyfikator maski kulki: druga kulka nie może sięgać do maski z ukrytej pierwszej
    const m = "pzPr" + ++nr; z1.innerHTML.includes("pzPr") && z1.querySelectorAll("#pzPr").forEach(e => { e.id = m; }); z1.querySelectorAll('[clip-path="url(#pzPr)"]').forEach(e => e.setAttribute("clip-path", `url(#${m})`));
    const a1 = lap(z1);
    const z2 = PR.zaslona(); z2.id = ""; const tlo = PR.el("inset:0;background:" + TLO); z2.append(tlo);
    const sc = PR[doGry ? "scenaGry" : "scenaMapy"](z2, false); document.body.append(z2); sc.zagraj(() => { }); const a2 = lap(z2);
    let a3 = [];
    if (odlotPo) { // koło zbiega się do małego logo w rogu, a znak leci na jego miejsce
      const r = maly.getBoundingClientRect(), o = PR.kolo(r.left + r.width / 2, r.top + r.height / 2, TLO); z2.insertBefore(o, tlo); o.dataset.o = 1;
      PR.ruszaj(o, [{ transform: "scale(1)" }, { transform: "scale(0)" }], { duration: 620, easing: "cubic-bezier(.65,0,.25,1)" }); sc.odlot(doGry ? { e: el("i"), r: { left: r.left + r.width * .091, top: r.top + 2, width: r.width * .115, height: r.width * .115 } } : { e: maly, r }); a3 = lap(z2).filter(a => !a2.includes(a));
    }
    const V1 = doGry ? .74 : 1, V2 = doGry ? .66 : 1, PR0 = doGry ? .99 / V1 : .96; // do gry spokojniej niż na stronie
    return t => {
      const u = t - od, w = u >= PR0, kon = odlotPo && u >= odlotPo + .62;
      z1.style.display = u >= 0 && !w ? "" : "none"; z2.style.display = w && !kon ? "" : "none";
      if (u >= 0 && !w) naCzas(a1, u * 1000 * V1);
      if (w) { naCzas(a2, (u - PR0) * 1000 * V2); if (u < odlotPo) a3.forEach(x => x.cancel()); else naCzas(a3, (u - odlotPo) * 1000); tlo.style.display = odlotPo && u >= odlotPo ? "none" : ""; }
    };
  }
  let maly;

  /* ---- film ---- */
  /* scena „włącz to w atlasie”: ekrany z wlacz/ (przed dotknięciem i po), wspólna dla wszystkich filmów */
  const WL = 5.4;
  const wlaczScena = (od, w) => {
    const post = F.nazwa === "post", po = F.nazwa === "poziom", W = post ? 420 : 470, H = po ? 500 : post ? 444 : 478, X = F.map[0] + (F.map[2] - W) / 2, Y = po ? 20 : F.map[1] - 4, sk = W / 390, wid = H / sk;
    return { od, do: od + WL + .6, async start() {
      const o = async i => { const g = new Image(); g.src = `../wlacz/${w.id}-${i}.webp`; await g.decode(); return g; }, [a, b, m] = await Promise.all([o(1), o(2), fetch("../wlacz/miejsca.json").then(r => r.json())]); return { a, b, m: m[w.id] };
    }, rysuj(c, u, D, { a, b, m }) {
      const ekr = (i, y, dx = 0) => { const k = i.naturalWidth / 390; c.drawImage(i, 0, y * k, 390 * k, wid * k, X + dx, Y, W, H); }, y1 = Math.max(0, Math.min(760 - wid, m[1] + m[3] / 2 - wid * .5)), T = 1.75;
      c.save(); c.shadowColor = "rgba(23,48,59,.22)"; c.shadowBlur = 26; c.shadowOffsetY = 8; c.fillStyle = "#fff"; c.beginPath(); c.roundRect(X, Y, W, H, 20); c.fill(); c.restore();
      c.save(); c.beginPath(); c.roundRect(X, Y, W, H, 20); c.clip(); ekr(a, y1);
      const r = [X + m[0] * sk, Y + (m[1] - y1) * sk, m[2] * sk, m[3] * sk], g = out((u - .55) / .4);
      if (g > 0) { c.globalAlpha = g; c.fillStyle = "rgba(23,48,59,.34)"; c.beginPath(); c.rect(X, Y, W, H); c.roundRect(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12, 14); c.fill("evenodd"); c.strokeStyle = "#d8434f"; c.lineWidth = 3.5; c.beginPath(); c.roundRect(r[0] - 6, r[1] - 6, r[2] + 12, r[3] + 12, 14); c.stroke(); c.globalAlpha = 1; }
      const v = (u - 1.15) / .75, tx = r[0] + r[2] * (w.palec ?? .5), ty = r[1] + r[3] / 2;
      if (v > 0 && v < 1) { c.globalAlpha = v < .4 ? out(v / .4) : 1 - cl((v - .8) / .2); c.fillStyle = "rgba(216,67,79,.3)"; c.beginPath(); c.arc(tx, ty, 16 + (v > .45 ? (v - .45) * 46 : 0), 0, 7); c.fill(); c.fillStyle = "#d8434f"; c.beginPath(); c.arc(tx, ty, 9.5, 0, 7); c.fill(); c.globalAlpha = 1; }
      if (u > T) ekr(b, Math.min(760 - wid, w.y ?? 0), (1 - out((u - T) / .45)) * W);
      c.restore();
    } };
  };
  /* styl gry: zielone sukno, napisy Bungee i Rubik (czcionki na licencji OFL) */
  function stylGry() {
    F.gra = 1; const f = (n, p, w) => ["latin", "latin-ext"].map(s => `@font-face{font-family:${n};src:url(../gra-zasoby/${p}-${s}-${w}.woff2);${n === "Rubik" ? "font-weight:300 900;" : ""}unicode-range:${s === "latin" ? "U+0-FF,U+2000-206F,U+20AC,U+2122" : "U+100-2FF,U+1E00-1EFF"}}`).join("");
    el("style", "", document.head).textContent = f("Bungee", "bungee", "400-normal") + f("Rubik", "rubik", "wght-normal") + `
html,body{background:#7DB36B;color:#2F210F}body{background:radial-gradient(circle at 50% 38%,#93C382,#74A963 78%)}
.nap small{color:#2F210F;font-family:Rubik;font-weight:800}.nap h1{font-family:Bungee;font-weight:400;font-size:${F.hs * .79}px;letter-spacing:-.01em;line-height:1.1}.nap p{font-family:Rubik;font-weight:600;color:#2F210F}.zr{color:#2c3d22;font-family:Rubik}`;
  }
  async function film({ czas, sceny, napisy, koniec, dane, wlacz, gra, haslo }) {
    if (gra) stylGry();
    if (wlacz) { // dotychczasowa treść kończy się w dawnym „koniec”, potem scena z atlasu i dopiero logo
      const k = koniec, utnij = o => ({ ...o, do: Math.min(o.do, k - .05) });
      sceny = [...sceny.map(utnij), wlaczScena(k, wlacz)]; koniec += WL; czas += WL; window.ZMIANA = k - .4;
      napisy = [...napisy.map(utnij), { od: k + .12, do: koniec + .5, h: wlacz.h || "Włącz to w atlasie", p: wlacz.sciezka.join(" › "), zr: "Ekrany z Polskiego Atlasu" }];
    }
    window.CZAS = czas; window.KONIEC = koniec;
    await Promise.all([wczytajLogo(), ...["750 20px PJ", "500 20px PJ", "20px Gotyk", ...(gra ? ["20px Bungee", "700 20px Rubik"] : [])].map(f => document.fonts.load(f, "aąłöß"))]);
    const D = dane ? await dane() : {}, S = [];
    for (const s of sceny) {
      const c = el("canvas"); c.className = "sc"; c.width = F.w * 2; c.height = F.h * 2; const x = c.getContext("2d"); let dom = null;
      if (s.dom) { dom = el("div", "position:absolute;inset:0;overflow:hidden"); }
      const st = s.start ? await s.start(D, dom) : null; S.push({ ...s, c, x, dom, st });
    }
    const N = napisy.map(n => {
      const e = el("div"); e.className = "nap"; if (n.k) el("small", "", e).textContent = n.k; if (n.h) el("h1", "", e).textContent = n.h; if (n.p) el("p", "", e).textContent = n.p;
      const z = el("div"); z.className = "zr"; z.textContent = n.zr || ""; return { ...n, e, z };
    });
    maly = el("img", `position:absolute;left:${F.logo[0]}px;top:${F.logo[1]}px;width:${F.logo[2]}px`); maly.src = gra ? "../gra-zasoby/logo-kompakt.svg" : "/docs/mapapolski/logo.svg"; await maly.decode();
    // film o grze: składa się logo atlasu, po 2,1 s zwija się w kulkę, a z niej wyskakuje nazwa gry
    const INTRO = gra ? 5.75 : 3.3, atlas = gra && logo(-.96, 0, 0, 0), wGre = gra && logo(2.1, F.w / 2 - Math.min(F.w * .8, 460) * .406, F.h / 2, INTRO - 2.1, 1);
    const L = [gra ? t => { atlas(t < 3 ? t : -9); wGre(t); } : logo(0, F.w * .12, F.h * .84, 3.3), logo(koniec, F.map[0] + F.map[2] / 2, F.map[1] + F.map[3] / 2, 0)];
    const ad = el("div", `position:absolute;z-index:2147483001;left:0;right:0;top:${F.h / 2 + (F.nazwa === "pion" ? 56 : 58)}px;text-align:center`);
    ad.innerHTML = `<div style="font-size:${F.ps * 1.15}px;font-weight:600;color:#254B5D">${haslo || wlacz?.haslo || "Cała Polska na jednej mapie"}</div><div style="display:inline-block;margin-top:18px;background:#306078;color:#fff;font-weight:700;font-size:${F.ps * 1.02}px;padding:.55em .95em;border-radius:.5em">${gra ? "Graj" : "Wejdź"} na ${ADRES}</div>`;
    window.klatka = t => {
      S.forEach(s => {
        const a = Math.min(s.od ? cl((t - s.od) / .3) : 1, 1), wid = t >= s.od && t < s.do + .3 && t < koniec + .6; s.c.style.display = wid ? "" : "none"; if (s.dom) s.dom.style.display = wid ? "" : "none";
        if (!wid) return; const o = Math.min(a, 1 - cl((t - s.do) / .3)); s.c.style.opacity = o; if (s.dom) s.dom.style.opacity = o;
        { const n = N.find(n => s.od + .6 >= n.od && s.od + .6 < n.do); F.dol = n ? n.e.offsetTop + n.e.offsetHeight : F.txt[1]; } /* dolny brzeg podpisu sceny */ s.x.setTransform(2, 0, 0, 2, 0, 0); s.x.clearRect(0, 0, F.w, F.h); s.rysuj(s.x, t - s.od, D, s.st, s.dom);
      });
      N.forEach(n => { const a = out((t - n.od) / .4), b = cl((n.do - t) / .16), o = t < n.od ? 0 : Math.min(a, b); n.e.style.opacity = n.z.style.opacity = o; n.e.style.transform = `translateY(${(1 - a) * 16}px)`; });
      maly.style.visibility = t >= INTRO + .6 && t < koniec + .5 ? "" : "hidden";
      L.forEach(l => l(t));
      const k = out((t - koniec - 2.75) / .5); ad.style.opacity = k; ad.style.transform = `translateY(${(1 - k) * 14}px)`;
    };
    klatka(+q.get("t") || 0);
    if (q.get("graj")) { const s = performance.now(); (function n() { klatka((performance.now() - s) / 1000 % czas); requestAnimationFrame(n); })(); }
  }
  const tekst = (c, s, x, y, r, o = {}) => { c.font = `${o.w || 700} ${r}px ${o.f || "PJ"}`; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.letterSpacing = o.ls || "0px"; if (o.ob !== 0) { c.lineJoin = "round"; c.lineWidth = o.ob || r * .28; c.strokeStyle = o.obk || KREM; c.strokeText(s, x, y); } c.fillStyle = o.c || INK; c.fillText(s, x, y); c.letterSpacing = "0px"; };
  const legenda = (c, pal, a, b) => { const r = F.zr[3] * 1.15, x = F.zr[0], y = F.zr[1] - 13; tekst(c, a, x, y, r, { ob: 4, w: 600 }); let z = x + c.measureText(a).width + 7; pal.forEach(k => { c.fillStyle = k; c.fillRect(z, y - 5, 15, 10); z += 15; }); tekst(c, b, z + 7, y, r, { ob: 4, w: 600 }); };
  /* wspólne klocki map */
  async function mapa(p = P) { // gminy jako gotowe kształty i środki na ekranie
    const [t, ce] = await Promise.all(["data/municipalities.topojson", "data/gminy-centra.json"].map(json)), { gm, kraj } = topo(t, "gminy1");
    return { ce, geo: kraj, kraj: sciezka(kraj, p), gm: gm.map(g => ({ k: g.k, n: g.n, p: sciezka(g.g, p), ll: ce[g.k], xy: ce[g.k] && p(...ce[g.k]) })) };
  }
  const maluj = (c, D, f) => { const m = new Map(); for (const g of D.gm) { const k = f(g); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(g.p); } c.lineWidth = .7; for (const [k, l] of m) { c.fillStyle = c.strokeStyle = k; for (const p of l) { c.fill(p); c.stroke(p); } } };
  const kontur = (c, D, k = "#1c1c1e", w = 1.5) => { c.strokeStyle = k; c.lineWidth = w; c.lineJoin = "round"; c.stroke(D.kraj); };
  const plakietka = (c, s, x, y, r, o = {}) => { c.font = `${o.w || 750} ${r}px ${o.f || "PJ"}`; const w = c.measureText(s).width + r * 1.3, h = r * 2.05, X = o.a === "left" ? x : o.a === "right" ? x - w : x - w / 2; c.fillStyle = o.tlo || INK; c.beginPath(); c.roundRect(X, y - h / 2, w, h, o.rr ?? r * .55); c.fill(); if (o.br) { c.strokeStyle = o.br; c.lineWidth = o.bw || 1.5; c.stroke(); } tekst(c, s, X + r * .65, y + r * .04, r, { c: o.c || "#fff", ob: 0, w: o.w || 750, f: o.f }); return [X, w, h]; };
  // miękkie krawędzie okna mapy (na płótnie musi być wtedy sama mapa)
  const zanik = (c, [x, y, w, h], m = 16) => { c.save(); c.globalCompositeOperation = "destination-in"; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#0000"); g.addColorStop(m / h, "#000"); g.addColorStop(1 - m / h, "#000"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.fillRect(x, y, w, h); c.beginPath(); c.rect(0, 0, F.w, F.h); c.rect(x, y, w, h); c.restore(); };
  const OKNO = { pion: [0, 272, 540, 494], poziom: [410, 0, 550, 540], post: [0, 188, 540, 456] }[F.nazwa];
  const lin = r => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) o.push([(x += r[i]) / 1e5, (y += r[i + 1]) / 1e5]); return o; };
  window.R = { mapa, maluj, kontur, plakietka, zanik, OKNO, lin, legenda, F, P, INK, KREM, PAL, cl, out, io, skok, nf, el, json, rzut, sciezka, topo, film, tekst };
})();
