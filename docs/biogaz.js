/* Planer biogazowni: wskazujesz miejsce i promień, a planer liczy nawóz z okolicy, szacuje moc, pokazuje zakłady z odpadami,
   działające biogazownie, najbliższe stacje sieci oraz tereny rolne daleko od domów i poza obszarami chronionymi.
   Na wierzchu jest prosta odpowiedź (dla ilu osób starczy prądu, ile ciężarówek dziennie), reszta rozwija się po dotknięciu pytania.
   Otwiera go warstwa „Biogazownie rolnicze”, skrót w widoku Analityk energii, opowieść „biogaz” albo adres ?biogaz=1 (?biogaz=lon,lat,promień).
   Działki gminne (gminne.js, z osobnym kodem na jeden dzień): lista miejsc w promieniu i właściciel wskazanej działki.
   Dane: data/biogaz: instalacje.json (rejestr KOWR: x, y, miejscowość, MW, m3 na rok, liczba instalacji, 1 = położenie przybliżone),
   zrodla.json (x, y, rodzaj, nazwa), poglowie.json (kod gminy: bydło, świnie), gpz.json (x, y, nazwa, wolna moc MW),
   kafle/x-y.webp: siatka z 10, bity 0-2 odległość od domu, 3 ochrona przyrody, 4 ziemia rolna, 5 i 6 plan ogólny dopuszcza biogaz (uchwalony, projekt), 128 = poza Polską. */
window.Biogaz = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  /* Przeliczniki. Nawóz na sztukę: Dz.U. 2023 poz. 244, tabela 9, średnia dla typowego stada. Uzysk gazu: FNR. Moc: mediana z rejestru KOWR (4,4 mln m3 biogazu na 1 MW). Kukurydza: FNR, środek przedziału. Ciężarówka 25 t. Osoba: GUS, prąd w domach w MWh na rok. */
  const L = { bydlo: 9, swinie: 1.7, ferma: 680, gBydlo: 45, gSwinie: 28, gDrob: 80, gHa: 9500, tHa: 47, mw: .228 / 1e6, auto: 25, osoba: .823 };
  const ROD = { s: ["#d6336c", "duża ferma świń", "duże fermy świń"], d: ["#f08c00", "duża ferma drobiu", "duże fermy drobiu"], u: ["#c92a2a", "ubojnia lub zakład mięsny", "ubojnie i zakłady mięsne"], m: ["#1971c2", "mleczarnia", "mleczarnie"], g: ["#7048e8", "gorzelnia lub browar", "gorzelnie i browary"], c: ["#5c940d", "cukrownia", "cukrownie"], w: ["#0ca678", "zakład warzywny lub owocowy", "zakłady warzywne i owocowe"], t: ["#495057", "zakład przerobu odpadów zwierzęcych", "zakłady przerobu odpadów zwierzęcych"], h: ["#a98467", "inne gospodarstwo hodowlane", "inne gospodarstwa hodowlane"] };
  const DOM = ["bliżej niż 100 m", "100 do 200 m", "200 do 300 m", "300 do 500 m", "500 do 700 m", "700 m do 1 km", "1 do 1,5 km", "dalej niż 1,5 km"], ODL = { 300: 3, 500: 4, 700: 5 };
  const css = `
.bg.ma :is(.bg-a,.bg-g p){display:none}
body.biogaz-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab){display:none!important}
.bg[hidden],.bg [hidden]{display:none!important}
.bg{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:380px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 10px 34px rgba(20,30,60,.18);font-size:15px;line-height:1.45;overscroll-behavior:contain}
.bg button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}.bg svg{fill:currentColor}
.bg-g{display:flex;align-items:flex-start;gap:10px}.bg-g>div{flex:1;min-width:0}.bg h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.bg-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.bg-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.bg-x svg{width:18px;height:18px}
.bg-e{display:block;margin:14px 0 5px;font-size:13.5px;font-weight:600;color:#3d434c}
.bg-p{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:14px;background:#eef1f3}
.bg-p button{min-height:40px;padding:0 2px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;color:#4a515c;white-space:nowrap}.bg-p button[aria-pressed=true]{background:#306078;color:#fff}
.bg-m{margin-top:16px;padding-top:14px;border-top:1px solid #e6e8ec}.bg-m strong{display:block;font-size:30px;line-height:1.1;letter-spacing:-.02em;color:#2b6a3f}.bg-m>p{margin:5px 0 0;color:#3d434c;font-size:14.5px}
.bg h3{margin:18px 0 4px;font-size:16px;font-weight:650}
.bg-t{width:100%;border-collapse:collapse;font-size:14px}.bg-t td{padding:6px 0;border-bottom:1px solid #eceef1;vertical-align:baseline}.bg-t td:last-child{text-align:right;font-weight:650;white-space:nowrap;padding-left:10px}.bg-t small{display:block;color:#6b7078;font-size:12.5px;font-weight:400}
.bg-t i{display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:var(--c)}
.bg-o{margin:4px 0 0;padding:0;list-style:none}.bg-o li{display:flex;gap:9px;padding:5px 0;font-size:14.5px;line-height:1.4}.bg-o svg{flex:none;width:20px;height:20px;margin-top:1px}.bg-o .ok svg{color:#2b8a3e}.bg-o .uw svg{color:#c77700}.bg-o .zle svg{color:#c92a2a}
.bg-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important}.bg-b svg{width:18px;height:18px}.bg-b.gl{background:#306078;color:#fff}.bg-2{display:flex;gap:8px}.bg-2 .bg-b{flex:1}
.bg details{margin-top:14px;border-top:1px solid #e6e8ec}.bg summary{min-height:44px;display:flex;align-items:center;font-size:14px;font-weight:600;color:#254b5d;cursor:pointer}.bg details p{margin:0 0 8px;color:#565b66;font-size:13px;line-height:1.5}
.bg-f0{display:grid;grid-template-columns:1fr 16px 1fr 16px 1fr;align-items:start;margin-top:14px;padding:12px 6px;border-radius:16px;background:#f1f6f1;text-align:center;font-size:13px;line-height:1.25;color:#3d434c}.bg-f0>svg{width:16px;height:16px;margin-top:12px;color:#7d9a85}.bg-f0 div svg{display:block;width:34px;height:34px;margin:0 auto 4px;color:#2b6a3f}.bg-f0 b{display:block;font-size:17px;line-height:1.2;color:#1b1e24}
.bg-c0{display:flex;flex-wrap:wrap;gap:6px}.bg-c0 button{min-height:40px;padding:0 12px;border:0;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 1px #b9c5cc;color:#254b5d;font-weight:650;font-size:14.5px}
.bg details.bg-f{margin:0}.bg details.bg-f:first-of-type{margin-top:16px}.bg .bg-f>summary{min-height:58px;gap:10px;padding:8px 0;box-sizing:border-box;list-style:none;color:#1b1e24}.bg-f>summary::-webkit-details-marker{display:none}.bg-f>summary>span{flex:1;min-width:0}.bg-f>summary b{display:block;font-size:15.5px;font-weight:650;line-height:1.25}.bg-f>summary small{display:block;margin-top:2px;font-size:14px;font-weight:400;line-height:1.35;color:#565b66}.bg-f>summary>svg{flex:none;width:18px;height:18px;color:#306078;transition:transform .2s}.bg-f>summary>.st{width:24px;height:24px;transform:none!important}.bg-f>summary .st.ok{color:#2b8a3e}.bg-f>summary .st.uw{color:#c77700}.bg-f>summary .st.zle{color:#c92a2a}.bg-f[open]>summary svg{transform:rotate(180deg)}.bg .bg-f>div{padding:2px 0 16px}.bg .bg-f p{margin:0 0 10px;color:#3d434c;font-size:14.5px;line-height:1.45}.bg .bg-f .bg-e{margin-top:12px}
.bg-gl{margin:0 0 10px;padding:0;list-style:none}.bg-gl button{display:flex;gap:10px;align-items:center;justify-content:space-between;width:100%;min-height:48px;padding:7px 0;border:0;border-bottom:1px solid #eceef1;background:none;text-align:left;font-size:14px}.bg-gl small{display:block;color:#6b7078;font-size:12.5px}.bg-gl b{flex:none;font-weight:650}
.bg-u{margin:12px 0 0;color:#6b7078;font-size:12.5px;line-height:1.45}
.bg-pop b{display:block;font-size:14px}.bg-pop span{color:#565b66;font-size:13px}.bg-pop button{display:block;margin-top:7px;padding:7px 10px;border:0;border-radius:9px;background:#eef1f3;font:600 13px var(--ui);cursor:pointer}
.bg :is(button,input,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
@media(max-width:767px){.bg{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:50dvh;padding:12px 14px;border-radius:18px}.bg h2{font-size:19px}.bg.ma .bg-g p{display:none}.bg-g{align-items:center;position:sticky;top:-12px;margin:-12px -14px 0;padding:12px 14px 6px;background:#fff;z-index:1}.bg-x{margin:-4px -6px -4px 0}.bg-e{margin-top:8px}.bg-m{margin-top:12px;padding-top:12px}.bg-m strong{font-size:25px}
 body.biogaz-on.layers-open .bg{display:none}body.biogaz-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}}
html:not(.no-anim):not(.bez-ruchu) .bg:not([hidden]){animation:bg .3s cubic-bezier(.2,1,.4,1)}@keyframes bg{from{opacity:0;transform:translateY(12px)}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
  let box = null, okno = null, on = false, D = null, pt = null, R = 15, udz = 25, ha = 0, dom = 500, bylo = null, schowane = [], wynik = null, nr = 0, t = 0, pop = null, siatka = null, wroc = null, otw = new Set(), GM = null, gmStan = "", gm = null, wlas = null;
  const mobil = () => innerWidth < 768, ruch = () => document.documentElement.classList.contains("bez-ruchu") ? 0 : 900;
  const margines = () => mobil() ? { top: 112, left: 12, right: 12, bottom: (box?.offsetHeight || 300) + 84 } : { top: 30, right: 80, bottom: 30, left: 420 };
  const km = (a, b) => { const k = Math.cos((a[1] + b[1]) / 2 * Math.PI / 180); return Math.hypot((a[0] - b[0]) * 111.32 * k, (a[1] - b[1]) * 111.2); };
  const FC = f => ({ type: "FeatureCollection", features: f }), P = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: c } });
  const kolo = (c, r) => { const o = [], k = Math.cos(c[1] * Math.PI / 180); for (let i = 0; i <= 96; i++) { const a = i / 48 * Math.PI; o.push([c[0] + r / 111.32 / k * Math.cos(a), c[1] + r / 111.2 * Math.sin(a)]); } return o; };

  /* ---------- dane ---------- */
  const js = n => fetch(`data/biogaz/${n}.json?v=1`).then(r => { if (!r.ok) throw Error(n); return r.json(); });
  let czek = null;
  const dane = () => czek ||= Promise.all([js("instalacje"), js("zrodla"), js("poglowie"), js("gpz"), window.MunicipalityContext.ready(), fetch("data/energia-plan/gminy.json?v=2").then(r => r.json()).catch(() => ({ g: [] }))]).then(([i, z, p, g, k, n]) => (D = { n: new Map(n.g.map(q => [q[0], q[1]])), i: i.p, stan: i.stan, z, p, g, k: new Map(k.map(f => [f.id, f])), pow: new Map() })).catch(e => { czek = null; throw e; });
  /* powierzchnia gminy w km2 z jej granic */
  const pow = id => { if (D.pow.has(id)) return D.pow.get(id); let s = 0; for (const p of D.k.get(id)?.polygons || []) p.forEach((r, n) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] * r[i][1] - r[i][0] * r[j][1]); const y = r[0][1]; s += (n ? -1 : 1) * Math.abs(a / 2) * 111.32 * Math.cos(y * Math.PI / 180) * 111.2; }); D.pow.set(id, s); return s; };
  /* zwierzęta w kole: pogłowie gminy razy część jej powierzchni, która leży w kole */
  function zwierzeta(c, r) {
    const n = 60, q = 2 * r / n, k = Math.cos(c[1] * Math.PI / 180), ile = new Map();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -r + (i + .5) * q, y = -r + (j + .5) * q; if (x * x + y * y > r * r) continue; const g = window.MunicipalityContext.local(c[0] + x / 111.32 / k, c[1] + y / 111.2); if (g) ile.set(g, (ile.get(g) || 0) + 1); }
    let b = 0, s = 0; for (const [g, m] of ile) { const v = D.p[g]; if (!v) continue; const u = Math.min(1, m * q * q / pow(g)); b += v[0] * u; s += v[1] * u; } return { b, s, gmin: ile.size };
  }

  /* ---------- siatka terenu ---------- */
  const SW = 1024 * 256, px = ([lo, la]) => { const s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * SW, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * SW]; }, ll = (x, y) => [x / SW * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / SW))) * 180 / Math.PI];
  const kaf = new Map();
  const kafel = (x, y) => { const k = x + "-" + y; if (!kaf.has(k)) kaf.set(k, fetch(`data/biogaz/kafle/${k}.webp?v=3`).then(r => r.ok ? r.blob() : null).then(b => b && createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" })).catch(() => { kaf.delete(k); return null; })); return kaf.get(k); };
  async function teren(c, r) {
    const [cx, cy] = px(c), pr = r * 1000 / (40075016.7 * Math.cos(c[1] * Math.PI / 180) / SW), x0 = Math.floor(cx - pr) - 2, y0 = Math.floor(cy - pr) - 2, w = Math.ceil(2 * pr) + 5;
    const cv = Object.assign(document.createElement("canvas"), { width: w, height: w }), g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#808080"; g.fillRect(0, 0, w, w); const Z = [];
    for (let x = x0 >> 8; x <= (x0 + w) >> 8; x++) for (let y = y0 >> 8; y <= (y0 + w) >> 8; y++) Z.push(kafel(x, y).then(b => b && g.drawImage(b, x * 256 - x0, y * 256 - y0)));
    await Promise.all(Z); const d = g.getImageData(0, 0, w, w).data, v = new Uint8Array(w * w); for (let i = 0; i < v.length; i++) v[i] = d[i * 4];
    return { v, w, x0, y0, cx: cx - x0, cy: cy - y0, pr, cv, g, m: 40075016.7 * Math.cos(c[1] * Math.PI / 180) / SW };
  }
  const dobry = v => v < 128 && (v & 7) >= ODL[dom] && !(v & 8) && !!(v & 16);
  /* zielone tereny jako obraz na mapie; przy okazji liczy ich powierzchnię */
  function maluj() {
    const s = siatka; if (!s || !on) return; const im = s.g.createImageData(s.w, s.w); let n = 0, np = 0;
    for (let y = 0, i = 0; y < s.w; y++) for (let x = 0; x < s.w; x++, i++) { if ((x - s.cx) ** 2 + (y - s.cy) ** 2 > s.pr ** 2 || !dobry(s.v[i])) continue; n++; const pog = s.v[i] & 32; if (pog) np++; im.data.set(pog ? [18, 92, 48, 215] : [55, 166, 84, 150], i * 4); }
    s.g.putImageData(im, 0, 0); if (wynik) { wynik.ha = n * s.m * s.m / 1e4; wynik.pog = np > 3; } const u = s.cv.toDataURL(), c = [ll(s.x0, s.y0), ll(s.x0 + s.w, s.y0), ll(s.x0 + s.w, s.y0 + s.w), ll(s.x0, s.y0 + s.w)];
    s.u = u; s.c = c; const q = map.getSource("bg-t"); if (q) q.updateImage({ url: u, coordinates: c }); else warstwy(); const h = $(".bg-ha"); if (h && wynik) h.textContent = `${fmt(wynik.ha / 100, wynik.ha < 1000 ? 1 : 0)} km²`;
    widac();
  }
  /* najbliższe miejsce, gdzie spełnione są wszystkie warunki także po sąsiedzku (około 8 hektarów w jednym kawałku) */
  function lepsze() {
    const s = siatka; if (!s) return null; let b = null, m = 1e9; const ok = (x, y) => x > 0 && y > 0 && x < s.w && y < s.w && dobry(s.v[y * s.w + x]);
    for (let y = 1; y < s.w - 1; y++) for (let x = 1; x < s.w - 1; x++) { const d = (x + .5 - s.cx) ** 2 + (y + .5 - s.cy) ** 2; if (d >= m || d > s.pr ** 2 || !ok(x, y)) continue; let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += ok(x + i, y + j); if (n === 9) { m = d; b = [x, y]; } }
    return b && ll(s.x0 + b[0] + .5, s.y0 + b[1] + .5);
  }

  /* ---------- działki gminne ---------- */
  /* Ile hektarów działki spełnia te same warunki co zielone pola (domy, ochrona, ziemia rolna); punkty próbne co 25 m. Pasuje działka z co najmniej 1 ha. */
  function policzGm() {
    const s = siatka; if (!gm || !s) return; for (const q of gm.d) { const P = q.P ||= GM.punkty(q.g, px, 25 / s.m), T = P.filter(p => { const x = Math.floor(p[0] - s.x0), y = Math.floor(p[1] - s.y0); return x >= 0 && y >= 0 && x < s.w && y < s.w && dobry(s.v[y * s.w + x]); }); q.dobre = T.length / P.length * q.ha; q.ok = q.dobre >= 1; const c = GM.srodek(T.length ? T : P); q.c = ll(c[0], c[1]); q.km = km(pt, q.c); }
    gm.d.sort((a, b) => b.ok - a.ok || a.km - b.km);
  }
  async function wczytajGm(n) {
    gmStan = ""; gm = wlas = null; if (zam()) return; GM ||= await window.AtlasGminne?.() || null; if (!GM || n !== nr || !on) return; if (!GM.kod()) { gmStan = "kod"; return; } gmStan = "czeka";
    try { const [r, w] = await Promise.all([GM.pobierz(`lon=${pt[0].toFixed(5)}&lat=${pt[1].toFixed(5)}&r=${R}`), GM.wlasciciel(pt).catch(() => null)]); if (n !== nr || !on) return; gm = { znane: r.znane, d: r.d.map(q => ({ ...q })) }; wlas = w; policzGm(); gmStan = "ok"; } catch (e) { if (n === nr) gmStan = e.status === 403 ? "kod" : "blad"; }
  }
  const poGm = () => { if (!on || !wynik) return; const y = box.scrollTop; warstwy(); rysuj(); pokaz(); box.scrollTop = y; };
  function sekGm() {
    if (!gmStan) return ""; let o, h; const T = gm?.d.filter(q => q.ok) || [], tu = wlas?.grupa === "4";
    if (gmStan === "kod") { o = "Potrzebny kod do działek"; h = `<p>Rodzaj własności działek otwiera osobny kod, ważny jeden dzień. Planer pokaże wtedy działki gminne, na których biogazownia może stanąć.</p><button type="button" class="bg-b gl" data-gmkod>${ic("map-pin")}Wpisz kod do działek</button>`; }
    else if (gmStan === "blad") { o = "Serwer działek nie odpowiada"; h = `<p>Reszta planera działa bez niego.</p><button type="button" class="bg-b" data-gmznow>Spróbuj ponownie</button>`; }
    else if (gmStan === "czeka") { o = "Sprawdzam działki"; h = "<p>Sprawdzam działki.</p>"; }
    else { o = tu ? "Tak, ten punkt leży na działce gminnej" : T.length ? `${fmt(T.length)} ${odm(T.length, "pasująca działka", "pasujące działki", "pasujących działek")}, najbliższa ${fmt(T[0].km, 1)} km stąd` : gm.znane < .1 ? "Nie wiadomo, które działki są gminne" : "Nie ma pasującej działki w tym promieniu";
      h = `<p>${T.length ? `Tyle działek gminnych w promieniu ${R} km ma co najmniej hektar pola daleko od domów i poza ochroną przyrody. Na mapie są pomarańczowe.` : gm.znane < .1 ? "Powiaty w tej okolicy nie podają rodzaju własności działek. Listę działek gminnych ma urząd gminy." : "Żadna działka gminna w tym promieniu nie ma hektara pola daleko od domów i poza ochroną przyrody. Zwiększ odległość albo zmniejsz odstęp od domów."}${gm.znane >= .1 && gm.znane < .9 ? " Część powiatów w tej okolicy nie podaje właścicieli, więc może być ich więcej." : ""}</p>${T.length ? `<ul class="bg-gl">${T.slice(0, 6).map(q => `<li><button type="button" data-gm="${esc(q.id)}"><span>${GM.nazwa(q)}<small>${fmt(q.ha, 1)} ha, z tego pasuje ${fmt(q.dobre, 1)} ha</small></span><b>${fmt(q.km, 1)} km</b></button></li>`).join("")}</ul><p>Dotknij działki, a planer policzy biogazownię w tym miejscu. Sprawdź w urzędzie, czy nie jest wydzierżawiona.</p>` : ""}`; }
    return sek("gm", "Czy jest tu działka gminna?", o, h);
  }

  /* ---------- mapa ---------- */
  function warstwy() {
    if (!on || !D || !map.isStyleLoaded() && !map.style?._loaded) return; const add = (id, s) => { if (!map.getSource(id)) { map.addSource(id, s); app.registerOverlaySource?.(id); } }, lay = (l, b) => { if (!map.getLayer(l.id)) map.addLayer(l, b); };
    if (siatka?.u) { add("bg-t", { type: "image", url: siatka.u, coordinates: siatka.c }); lay({ id: "bg-t", type: "raster", source: "bg-t", layout: { visibility: otw.has("miejsce") ? "visible" : "none" }, paint: { "raster-fade-duration": 0, "raster-opacity": ["interpolate", ["linear"], ["zoom"], 9, .85, 14, .55] } }, map.getStyle().layers.find(l => l.type === "symbol")?.id); }
    add("bg-k", { type: "geojson", data: FC([]) }); add("bg-z", { type: "geojson", data: FC([]) }); add("bg-i", { type: "geojson", attribution: "KOWR; GUS; EEA; GUGiK; GDOŚ; © OpenStreetMap", data: FC(D.i.map(q => P([q[0], q[1]], { n: q[2], mw: q[3], gaz: q[4], ile: q[5], ok: q[6] }))) });
    lay({ id: "bg-k", type: "line", source: "bg-k", paint: { "line-color": "#254b5d", "line-width": 2.4, "line-dasharray": [2.5, 1.6] } });
    lay({ id: "bg-z", type: "circle", source: "bg-z", layout: { visibility: otw.has("skad") ? "visible" : "none", "circle-sort-key": ["case", ["==", ["get", "k"], "h"], 0, 1] }, paint: { "circle-color": ["match", ["get", "k"], ...Object.entries(ROD).flatMap(([k, v]) => [k, v[0]]), "#888"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, ["case", ["==", ["get", "k"], "h"], 2.4, 5], 11, ["case", ["==", ["get", "k"], "h"], 3.4, 6.5], 14, 9], "circle-stroke-color": "#fff", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, .5, 11, 1.4] } });
    lay({ id: "bg-i", type: "circle", source: "bg-i", paint: { "circle-color": "#2b8a3e", "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["interpolate", ["linear"], ["get", "mw"], 0, 3, 1, 4.5, 5, 9], 11, ["interpolate", ["linear"], ["get", "mw"], 0, 7, 1, 10, 5, 17]], "circle-stroke-color": "#fff", "circle-stroke-width": 1.6 } });
    lay({ id: "bg-il", type: "symbol", source: "bg-i", minzoom: 8, layout: { "text-field": ["get", "n"], "text-size": 12, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, 1.1], "text-anchor": "top" }, paint: { "text-color": "#1d5c2b", "text-halo-color": "#fff", "text-halo-width": 1.7 } });
    add("bg-p", { type: "geojson", data: FC([]) }); lay({ id: "bg-p", type: "circle", source: "bg-p", paint: { "circle-color": "#fff", "circle-radius": 8, "circle-stroke-color": "#254b5d", "circle-stroke-width": 5 } });
    rysuj();
  }
  function rysuj() {
    if (GM && gm) GM.rysuj(gm.d);
    if (!map.getSource("bg-k")) return; map.getSource("bg-k").setData(FC(pt ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: kolo(pt, R) } }] : []));
    map.getSource("bg-p").setData(FC(pt ? [P(pt, {})] : [])); map.getSource("bg-z").setData(FC(pt && wynik ? wynik.z.map(q => P([q[0], q[1]], { k: q[2], n: q[3] || "" })) : []));
  }
  const widac = () => { for (const [i, k] of [["bg-t", "miejsce"], ["bg-z", "skad"]]) if (map.getLayer(i)) map.setLayoutProperty(i, "visibility", otw.has(k) ? "visible" : "none"); };
  const zdejmij = () => { GM?.zdejmij(); for (const i of ["bg-p", "bg-il", "bg-i", "bg-z", "bg-k", "bg-t"]) if (map.getLayer(i)) map.removeLayer(i); for (const i of ["bg-p", "bg-i", "bg-z", "bg-k", "bg-t"]) if (map.getSource(i)) map.removeSource(i); };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on && !map.getLayer("bg-p")) warstwy(); }, 200); };

  /* ---------- wynik ---------- */
  const moc = v => v < .095 ? `${fmt(Math.max(5, Math.round(v * 200) * 5))}\u00a0kW` : v < .995 ? `${fmt(Math.round(v * 100) * 10)}\u00a0kW` : `${fmt(v, 1)}\u00a0MW`, tony = v => v < 1000 ? `${fmt(Math.round(v / 10) * 10)} t` : v < 1e6 ? `${fmt(v / 1000, v < 1e4 ? 1 : 0)} tys. t` : `${fmt(v / 1e6, 1)} mln t`;
  const seg = (k, W, v, n) => `<div class="bg-p" role="group" aria-label="${n}">${W.map(([a, b]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === v}">${b}</button>`).join("")}</div>`;
  function licz() { const u = udz / 100, w = wynik, f = w.ile.d || 0; w.tb = w.zw.b * L.bydlo * u; w.ts = w.zw.s * L.swinie * u; w.td = f * L.ferma * u; w.nawoz = (w.tb * L.gBydlo + w.ts * L.gSwinie + w.td * L.gDrob) * L.mw; w.kuk = ha * L.gHa * L.mw; w.mw = w.nawoz + w.kuk; w.osob = w.mw * 8000 / L.osoba; w.aut = (w.tb + w.ts + w.td + ha * L.tHa) / L.auto / 365; }
  const okragla = v => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1); return Math.round(v / p) * p; }, UDZ = { 10: "co dziesiątą tonę", 25: "co czwartą tonę", 50: "połowę", 75: "trzy czwarte" };
  const sek = (id, t, o, h, st = "") => `<details class="bg-f" data-f="${id}" ${otw.has(id) ? "open" : ""}><summary>${st}<span><b>${t}</b><small>${o}</small></span>${ic("caret-down")}</summary><div>${h}</div></details>`;
  function pokaz() {
    const w = wynik, e = $(".bg-w"); if (!w) { e.innerHTML = ""; return; } licz();
    const podobna = [...D.i].filter(q => q[3]).sort((a, b) => Math.abs(a[3] - w.mw) - Math.abs(b[3] - w.mw))[0], f = w.ile.d || 0, v = w.tu, li = (k, i, h) => `<li class="${k}">${ic(i)}<span>${h}</span></li>`, OK = "check-circle", UW = "warning-circle";
    const M = v == null ? [li("uw", UW, "Nie udało się sprawdzić terenu. Spróbuj ponownie za chwilę.")] : v >= 128 ? [li("zle", UW, "Punkt leży poza granicami Polski.")] : [
      li((v & 7) >= 4 ? "ok" : (v & 7) >= 3 ? "uw" : "zle", (v & 7) >= 4 ? OK : UW, `Najbliższy dom: <b>${DOM[v & 7]}</b>`), li(v & 16 ? "ok" : "uw", v & 16 ? OK : UW, v & 16 ? "Pole albo łąka" : "To nie jest pole ani łąka"),
      li(v & 8 ? "zle" : "ok", v & 8 ? UW : OK, v & 8 ? "Obszar chroniony: park, rezerwat albo Natura 2000" : "Poza parkami, rezerwatami i Naturą 2000"),
      li(v & 32 ? "ok" : "uw", v & 32 ? OK : UW, v & 32 ? "Uchwalony plan ogólny dopuszcza tu biogazownię" : v & 64 ? "Projekt planu ogólnego dopuszcza tu biogazownię" : "Brak strefy pod biogaz w planach ogólnych, które znamy. Sprawdź w gminie."), ...(wlas?.grupa ? [li(wlas.grupa === "4" ? "ok" : "uw", wlas.grupa === "4" ? OK : UW, wlas.grupa === "4" ? `Działka gminna nr <b>${esc(wlas.nr)}</b>, ${fmt(wlas.ha, 1)} ha` : `Działka nr <b>${esc(wlas.nr)}</b> nie jest gminna. Właściciel: ${esc(wlas.opis.charAt(0).toLowerCase() + wlas.opis.slice(1))}`)] : [])];
    const Z = Object.entries(ROD).filter(([k]) => w.ile[k]).map(([k, r]) => { const n = w.ile[k], N = w.z.filter(q => q[2] === k && q[3]).slice(0, 3).map(q => `${esc(q[3])} (${fmt(q.km, 0)} km)`).join(", "); return `<tr><td><i style="--c:${r[0]}"></i>${n === 1 ? r[1] : r[2]}${N ? `<small>${N}</small>` : ""}</td><td>${fmt(n)}</td></tr>`; }).join("");
    const G = w.g.map(q => `<tr><td>${esc(q[2] || "stacja bez nazwy")}<small>${q[3] == null ? "o wolne miejsce trzeba zapytać operatora" : q[3] > 0 ? `wolne miejsce w 2026 r.: ${fmt(q[3])} MW` : "brak wolnego miejsca w 2026 r."}</small></td><td>${fmt(q.km, 1)} km</td></tr>`).join("");
    const zly = v == null || v >= 128 ? 2 : v & 8 || (v & 7) < 3 ? 2 : (v & 7) < 4 || !(v & 16) ? 1 : 0, ocena = v == null ? "Nie udało się sprawdzić terenu" : v >= 128 ? "Punkt leży poza granicami Polski" : v & 8 ? "Nie, to obszar chroniony" : (v & 7) < 3 ? `Nie, najbliższy dom jest ${v & 7 ? DOM[v & 7] + " stąd" : DOM[0]}` : (v & 7) < 4 ? "Raczej nie, najbliższy dom jest 300 do 500 m stąd" : v & 16 ? `Tak, to pole, a najbliższy dom jest ${DOM[v & 7]} stąd` : "Daleko od domów, ale to nie jest pole ani łąka", stan = ["ok", "uw", "zle"][zly];
    const st0 = w.g[0], nZak = w.z.filter(q => q[2] !== "h").length, glowne = [["bydła", w.tb * L.gBydlo], ["świń", w.ts * L.gSwinie], ["drobiu", w.td * L.gDrob]].sort((a, b) => b[1] - a[1])[0][0], auta = Math.round(w.aut), mala = w.mw < .03, gm = D.n.get(window.MunicipalityContext.local(pt[0], pt[1])), sztuk = w.zw.b + w.zw.s;
    $("h2").textContent = gm ? `Biogazownia w gminie ${gm}` : "Biogazownia w tym miejscu";
    e.innerHTML = `<div class="bg-m"><strong>${mala ? "Za mało surowca" : `Prąd dla ${fmt(okragla(w.osob))} osób`}</strong><p>${mala ? `W promieniu ${R} km nie zbierze się dość nawozu na osobną biogazownię. Zwiększ odległość.` : `Tyle osób miałoby w domu prąd z ${ha ? "nawozu i kukurydzy" : "nawozu"} z okolicy. Podobnej wielkości biogazownia działa w miejscowości ${esc(podobna[2])}.`}</p></div>
      <div class="bg-f0"><div>${ic("cow")}<b>${fmt(okragla(sztuk))}</b>krów i świń w okolicy</div>${ic("arrow-right")}<div>${ic("tractor")}<b>${auta < 1 ? "mniej niż 1" : fmt(auta)}</b>${auta < 2 ? "ciężarówka" : odm(auta, "ciężarówka", "ciężarówki", "ciężarówek")} ${ha ? "surowca" : "nawozu"} dziennie</div>${ic("arrow-right")}<div>${ic("lightning")}<b>${moc(w.mw)}</b>mocy, dzień i noc</div></div>
      <span class="bg-e">Z jak daleka wozić nawóz</span><div class="bg-r">${promien()}</div>
      ${sek("miejsce", "Czy to dobre miejsce?", ocena, `<ul class="bg-o">${M.join("")}</ul><p style="margin-top:10px">Na zielono: pola daleko od domów i poza ochroną przyrody, razem <span class="bg-ha">${w.ha == null ? "liczę" : `${fmt(w.ha / 100, w.ha < 1000 ? 1 : 0)} km²`}</span>.${w.pog ? " Na ciemnozielonych biogazownię dopuszcza już uchwalony plan ogólny gminy." : ""}</p><span class="bg-e">Jak daleko od domów</span>${seg("dom", [[300, "od 300 m"], [500, "od 500 m"], [700, "od 700 m"]], dom, "Najmniejsza odległość od domów")}`, ic(zly ? "warning-circle" : "check-circle").replace('class="', `class="st ${stan} `))}
      ${v != null && v < 128 && !dobry(v) ? `<button type="button" class="bg-b" data-lepsze style="margin:0 0 10px">${ic("map-pin")}Znajdź lepsze miejsce obok</button>` : ""}
      ${sekGm()}
      ${sek("skad", "Skąd wziąć surowiec?", `Głównie od ${glowne}${nZak ? `, obok ${odm(nZak, "działa", "działają", "działa")} też ${fmt(nZak)} ${odm(nZak, "duża ferma lub zakład", "duże fermy i zakłady", "dużych ferm i zakładów")}` : ""}`, `<table class="bg-t"><tr><td>Bydło<small>${fmt(Math.round(w.zw.b / 10) * 10)} sztuk, obornik</small></td><td>${tony(w.tb)}</td></tr><tr><td>Świnie<small>${fmt(Math.round(w.zw.s / 10) * 10)} sztuk, gnojowica</small></td><td>${tony(w.ts)}</td></tr>${f ? `<tr><td>Duże fermy drobiu<small>${fmt(f)}, liczone po najmniejszej wielkości</small></td><td>${tony(w.td)}</td></tr>` : ""}${ha ? `<tr><td>Kukurydza<small>${fmt(ha)} ha</small></td><td>${tony(ha * L.tHa)}</td></tr>` : ""}</table>${Z ? `<p style="margin-top:12px">Biogazownia przyjmie też odpady z zakładów. Kolorowe kropki na mapie:</p><table class="bg-t">${Z}</table>` : ""}`)}
      ${sek("wiecej", "A gdyby zebrać więcej?", `Teraz liczymy ${UDZ[udz]} nawozu${ha ? ` i ${fmt(ha)} ha kukurydzy` : ", bez kukurydzy"}`, `<p>Całego nawozu nie da się zebrać: część zostaje na polach, część rolnicy zużywają sami.</p><span class="bg-e">Ile nawozu trafi do biogazowni</span>${seg("udz", [[10, "10%"], [25, "25%"], [50, "50%"], [75, "75%"]], udz, "Ile nawozu trafi do biogazowni")}<span class="bg-e">Do tego kukurydza z pól</span>${seg("ha", [[0, "bez"], [100, "100 ha"], [250, "250 ha"], [500, "500 ha"]], ha, "Kukurydza na kiszonkę")}`)}
      ${sek("kto", "Czy ktoś już tu to robi?", w.i.length ? `Tak, najbliżej ${esc(w.i[0][2])}, ${fmt(w.i[0].km, 0)} km stąd` : `Nie w tym promieniu. Najbliżej: ${esc(w.nb[2])}, ${fmt(w.nb.km, 0)} km`, `<p>${w.i.length ? `W promieniu ${R} km ${odm(w.i.length, "działa", "działają", "działa")} ${fmt(w.i.length)} ${odm(w.i.length, "biogazownia rolnicza", "biogazownie rolnicze", "biogazowni rolniczych")}, razem ${moc(w.i.reduce((a, q) => a + q[3], 0))}. One też potrzebują surowca z tej okolicy.` : "Nikt nie zbiera tu jeszcze surowca, więc cały jest do wzięcia."} Działające biogazownie to duże zielone kropki na mapie.</p>`)}
      ${sek("siec", "Gdzie podłączyć do sieci?", `${esc(st0?.[2] || "Najbliższa stacja")}, ${fmt(st0?.km, 0)} km stąd${st0?.[3] > 0 ? ", jest wolne miejsce" : st0?.[3] === 0 ? ", brak wolnego miejsca" : ""}`, `<table class="bg-t">${G}</table>`)}
      <div class="bg-2"><button type="button" class="bg-b" data-link>${ic("link")}Kopiuj link</button><button type="button" class="bg-b gl" data-opo>${ic("book-open")}Opowieść</button></div><button type="button" class="bg-b" data-ener>${ic("lightning")}Policz prąd dla całej gminy</button>
      <p class="bg-u">To wstępny szacunek, a nie projekt. O budowie decydują plan gminy, ocena środowiskowa, zgoda na przyłączenie i umowy z rolnikami.</p>`;
    e.querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => { d.open ? otw.add(d.dataset.f) : otw.delete(d.dataset.f); widac(); }));
    box.classList.add("ma");
  }
  /* Bez kodu planer liczy tylko przykłady. */
  const PRZ = window.Dostep?.PRZYKLADY.biogaz || [];
  const zam = () => !!window.Dostep && !window.Dostep.moze("planer-biogazu"), wolno = c => !zam() || PRZ.some(q => Math.abs(q[1][0] - c[0]) < .001 && Math.abs(q[1][1] - c[1]) < .001), odmowa = () => app.toast("Własne miejsca są na razie zamknięte. Wybierz jeden z przykładów.");
  function napisy() { if (!box) return; const z = zam(); $(".bg-zam").innerHTML = z ? window.Dostep.pas("planer-biogazu", "Na razie działają tylko przykłady.") : ""; $(".bg-g p").textContent = `Biogazownia zamienia nawóz i odpady w prąd i ciepło. ${z ? "Wybierz przykład" : "Dotknij mapy tam, gdzie mogłaby stanąć"}, a zobaczysz, ile da i czy to dobre miejsce.`; $(".bg-a .bg-e").textContent = z ? "Wybierz przykład" : "Albo zobacz przykład"; $(".bg-in").hidden = !z; }
  document.addEventListener("plots:dostep", () => { if (on) napisy(); });
  document.addEventListener("plots:dzialki", async e => { if (!on || !pt || !wynik) return; if (!e.detail.jest) { gm = wlas = null; gmStan = "kod"; GM?.zdejmij(); return poGm(); } otw.add("gm"); await wczytajGm(nr); poGm(); });
  async function wskaz(c, lec = true) {
    if (!wolno(c)) return odmowa();
    const n = ++nr; pt = c; pop?.remove(); okno?.ustaw(false); try { await dane(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } if (n !== nr || !on) return;
    const blisko = (A, r) => { const o = []; for (const q of A) { if (Math.abs(q[1] - c[1]) * 111.2 > r) continue; const d = km(c, q); if (d <= r) { q.km = d; o.push(q); } } return o.sort((a, b) => a.km - b.km); }, z = blisko(D.z, R), ile = {}; for (const q of z) ile[q[2]] = (ile[q[2]] || 0) + 1;
    for (const q of D.i) q.km = km(c, q); const nb = [...D.i].sort((a, b) => a.km - b.km)[0]; let g = []; for (const r of [15, 40, 120]) if ((g = blisko(D.g, r)).length > 2) break;
    wynik = { z, ile, i: blisko(D.i, R), nb, g: g.slice(0, 3), zw: zwierzeta(c, R), tu: undefined, ha: null }; siatka = null; gm = wlas = null; gmStan = ""; GM?.zdejmij();
    warstwy(); rysuj(); if (lec) kadr();
    const s = await teren(c, R).catch(() => null); if (n !== nr || !on) return; siatka = s; if (s) wynik.tu = s.v[Math.floor(s.cy) * s.w + Math.floor(s.cx)]; else wynik.tu = null; maluj(); pokaz(); wczytajGm(n).then(() => { if (n === nr) poGm(); });
    if (lec) { if (mobil()) kadr(); box.scrollTop = 0; } window.Track?.("biogaz");
  }
  const kadr = () => { const k = kolo(pt, R); map.fitBounds([[k[48][0], k[72][1]], [k[0][0], k[24][1]]], { padding: margines(), duration: ruch() }); };
  function klik(e) {
    const H = map.getLayer("bg-i") ? map.queryRenderedFeatures([[e.point.x - 7, e.point.y - 7], [e.point.x + 7, e.point.y + 7]], { layers: ["bg-i", "bg-z"] }) : []; pop?.remove(); const dz = !H.length && GM?.trafiona(e);
    if (dz) return GM.dymek(dz, [e.lngLat.lng, e.lngLat.lat], `${fmt(dz.ha, 1)} ha, działka gminna. ${dz.ok ? `Pasuje ${fmt(dz.dobre, 1)} ha.` : "Leży za blisko domów, w lesie, na wodzie albo pod ochroną."}`, ["Licz od tego miejsca", () => wskaz(dz.ok ? dz.c : [e.lngLat.lng, e.lngLat.lat])]);
    if (H.length) { const p = H[0].properties, c = H[0].geometry.coordinates, i = H[0].layer.id === "bg-i";
      const h = document.createElement("div"); h.className = "bg-pop"; h.innerHTML = i ? `<b>Biogazownia: ${esc(p.n)}</b><span>${[+p.mw ? moc(+p.mw) : "", +p.gaz ? `${fmt(p.gaz / 1e6, 1)} mln m³ biogazu rocznie` : ""].filter(Boolean).join(", ")}${+p.ok ? ". Położenie przybliżone" : ""}</span>` : `<b>${esc(p.n || ROD[p.k][1][0].toUpperCase() + ROD[p.k][1].slice(1))}</b>${p.n ? `<span>${ROD[p.k][1]}</span>` : ""}`;
      const b = document.createElement("button"); b.type = "button"; b.textContent = "Licz od tego miejsca"; b.onclick = () => wskaz(c); h.append(b); pop = new maplibregl.Popup({ offset: 12, closeButton: false, maxWidth: "260px" }).setLngLat(c).setDOMContent(h).addTo(map); return; }
    wskaz([e.lngLat.lng, e.lngLat.lat]);
  }
  function zbuduj() {
    box = document.createElement("section"); box.className = "bg"; box.hidden = true; box.setAttribute("aria-label", "Planer biogazowni");
    box.innerHTML = `<div class="bg-g"><div><h2></h2><p></p></div><button type="button" class="bg-x" aria-label="Zamknij planer">${ic("x")}</button></div><div class="bg-zam"></div>
      <div class="bg-a"><span class="bg-e">Albo zobacz przykład</span><div class="bg-c0">${PRZ.map(([n], i) => `<button type="button" data-przyklad="${i}">${n}</button>`).join("")}</div><p class="bg-u">Zielone kropki na mapie to działające biogazownie.</p></div><div class="bg-w" aria-live="polite"></div><div class="bg-in" hidden><span class="bg-e">Inny przykład</span><div class="bg-c0">${PRZ.map(([n], i) => `<button type="button" data-przyklad="${i}">${n}</button>`).join("")}</div></div>
      <details><summary>Skąd te liczby</summary><p>Zwierzęta: GUS, Powszechny Spis Rolny 2020. Gdy koło obejmuje część gminy, bierzemy taką samą część jej zwierząt.</p><p>Nawóz: 9 t obornika na sztukę bydła i 1,7 t gnojowicy na świnię rocznie, średnio dla stada, według tabeli 9 w rozporządzeniu z 31 stycznia 2023 r. (Dz.U. poz. 244). Duża ferma drobiu to ponad 40 tysięcy miejsc, liczymy 680 t rocznie.</p><p>Gaz z tony: obornik bydlęcy 45 m³, gnojowica świńska 28 m³, obornik kurzy 80 m³; hektar kukurydzy około 9500 m³ (FNR, Niemcy). Moc: 4,4 mln m³ biogazu rocznie na 1 MW, tak jak w połowie instalacji z rejestru KOWR.</p><p>Prąd dla ilu osób: biogazownia pracuje około 8000 godzin w roku, a jedna osoba zużywa w domu średnio 823 kWh rocznie (GUS, 2025). Ciężarówka zabiera 25 t.</p><p>Biogazownie: KOWR, rejestr z 21.12.2026. Fermy i zakłady: Europejska Agencja Środowiska (2024) i BDOT10k, GUGiK; część mogła już zniknąć. Stacje: © OpenStreetMap, wolna moc: Energa-Operator. Domy i pola: BDOT10k, w kratkach po około 100 m. Ochrona przyrody: GDOŚ. Plany ogólne: Rejestr Urbanistyczny.</p><p>Działki gminne: ewidencja gruntów i budynków z powiatów, grupa rejestrowa 4, czyli gminy bez użytkowników wieczystych.</p></details>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".bg-x"));
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, y = box.scrollTop, odswiez = () => { pokaz(); box.scrollTop = y; };
      if (b.matches(".bg-x")) close(); else if (d.r) { R = +d.r; b.parentNode.querySelectorAll("button").forEach(q => q.setAttribute("aria-pressed", q === b)); if (pt) wskaz(pt); } else if (d.udz) { udz = +d.udz; odswiez(); } else if (d.ha) { ha = +d.ha; odswiez(); } else if (d.dom) { dom = +d.dom; maluj(); policzGm(); rysuj(); odswiez(); }
      else if (d.przyklad) { R = 15; wskaz(PRZ[+d.przyklad][1]); } else if (d.gm) { const q = gm?.d.find(q => q.id === d.gm); if (q) wskaz(q.c); } else if ("gmkod" in d) GM?.pytaj(); else if ("gmznow" in d) wczytajGm(nr).then(poGm); else if ("lepsze" in d) { if (zam()) return odmowa(); const c = lepsze(); if (c) wskaz(c); else app.toast("W tym promieniu nie ma takiego miejsca. Zmniejsz odległość od domów albo zwiększ promień."); }
      else if ("link" in d) { const u = `${location.origin}${location.pathname}?biogaz=${pt[0].toFixed(4)},${pt[1].toFixed(4)},${R}`; (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast("Link skopiowany"), () => prompt("Skopiuj link do tego miejsca:", u)); }
      else if ("opo" in d) opowiesc(); else if ("ener" in d) { const g = window.MunicipalityContext.local(pt[0], pt[1]); close(false); window.AtlasEnergia?.({ adres: g || "" }); } });
  }
  const promien = () => seg("r", [[5, "5 km"], [10, "10 km"], [15, "15 km"], [20, "20 km"], [30, "30 km"]], R, "Promień");
  async function opowiesc() { const w = wroc; close(false); try { (window.Opowiesci || await window.AtlasLoadStories()).open("biogaz", w?.story === "biogaz" ? w.idx : 0); } catch { app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."); } }
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open")) { e.stopPropagation(); close(); } };
  /* Na czas planera inne warstwy znikają, a po zamknięciu wracają. */
  const przelacz = (i, v) => { const el = document.getElementById(i); if (el && el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
  async function open(o = {}) {
    if (on) { if (o.pt) wskaz(o.pt); return; } on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false); window.NazwyMapa?.close(false); window.EnergiaPlan?.close(false); window.Inwestycje?.close(false); window.Potencjal?.close(false); app.closeLayers?.();
    bylo = { c: map.getCenter(), z: map.getZoom() }; wroc = o.wroc || null; schowane = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(i => i && !/^(lyr|poi)/.test(i)); for (const i of schowane) przelacz(i, false);
    document.body.classList.add("biogaz-on"); box.hidden = false; okno?.ustaw(false); box.classList.remove("ma"); pt = wynik = siatka = null; if (o.r && [5, 10, 15, 20, 30].includes(o.r)) R = o.r; otw.clear(); $("h2").textContent = "Co da biogazownia w tej okolicy?"; napisy(); pokaz();
    window.UIHistory?.open("biogaz", () => close(true)); map.on("click", klik); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    if (o.pt) return wskaz(o.pt); if (map.getZoom() < 6 || o.wroc) map.fitBounds([[14.1, 49], [24.2, 54.9]], { padding: margines(), duration: ruch() });
    try { await dane(); warstwy(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); }
  }
  function close(cofnij = true) {
    if (!on) return; on = false; nr++; window.UIHistory?.dismiss("biogaz"); document.body.classList.remove("biogaz-on"); box.hidden = true; pop?.remove(); map.off("click", klik); map.off("styledata", styl); removeEventListener("keydown", klaw, true); zdejmij();
    for (const i of schowane) przelacz(i, true); schowane = []; if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: ruch() });
  }
  return { open, close, isOpen: () => on, stan: () => ({ pt, R, wynik }) };
})();
