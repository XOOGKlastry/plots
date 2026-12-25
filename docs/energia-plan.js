/* Planer energii gminy: wybierasz gminę (najwyżej trzy sąsiednie), a planer liczy godzina po godzinie, ile jej prądu dadzą
   słońce, wiatr, biogaz i magazyn, oraz sprawdza warunki spółdzielni energetycznej.
   Otwiera go skrót w widoku Analityk energii, [data-energia-plan] albo adres ?energia=kod.kod,zużycie,słońce,wiatraki,biogaz,magazyn.
   Dane: data/energia-plan/gminy.json (g: kod, nazwa, rodzaj 1 miasto 2 wieś 3 miejsko-wiejska, ludność, MWh domów, MWh usług, MWh rolnictwa,
   kWh z 1 kWp, wiatr 100 m w m/s, MW małych instalacji, wiatraki, sąsiedzi; v: średni wiatr z danych godzinowych),
   data/energia-plan/<województwo>.bin: po 8760 bajtów zużycia w kraju, mocy słońca i wiatru (m/s razy 8), godziny 2025 r. w UTC. */
window.EnergiaPlan = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  const H = 8760, TURB = 3, BIOH = 8000, SPR = Math.sqrt(.88), MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"], DNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MIESIACE = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"], DN = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];
  const DOP = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  const ZR = [["bio", "Biogaz", "#3f9b57"], ["wi", "Wiatr", "#1f78c1"], ["pv", "Słońce", "#f0b000"], ["mag", "Z magazynu", "#5b3a8c"]];
  const WOJ = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", 10: "łódzkie", 12: "małopolskie", 14: "mazowieckie", 16: "opolskie", 18: "podkarpackie", 20: "podlaskie", 22: "pomorskie", 24: "śląskie", 26: "świętokrzyskie", 28: "warmińsko-mazurskie", 30: "wielkopolskie", 32: "zachodniopomorskie" }, TYP = { 1: "miasto", 2: "gmina wiejska", 3: "gmina miejsko-wiejska" };
  const css = `
body.energia-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab){display:none!important}
.ep[hidden],.ep [hidden]{display:none!important}
.ep{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:410px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 8px 30px rgba(20,30,40,.18);font:15px/1.45 var(--ui);overscroll-behavior:contain;scrollbar-width:thin}
.ep button,.ep input{font:inherit;color:inherit}.ep button{cursor:pointer;touch-action:manipulation}.ep svg{fill:currentColor}
.ep-g{display:flex;align-items:flex-start;gap:10px}.ep-g>div{flex:1;min-width:0}.ep h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.ep-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.ep-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.ep-x svg{width:18px;height:18px}
.ep-e{display:block;margin:16px 0 5px;font-size:13.5px;font-weight:600;color:#3d434c}.ep h3{margin:20px 0 6px;font-size:16px;font-weight:650}
.ep-s{position:relative;margin-top:12px}.ep-s input,.ep-w input{width:100%;box-sizing:border-box;min-height:44px;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;font-size:16px}
.ep-l{margin:4px 0 0;padding:0;list-style:none}.ep-l button{display:block;width:100%;min-height:44px;padding:6px 12px;border:0;border-radius:10px;background:none;text-align:left}.ep-l button:hover,.ep-l button:focus-visible{background:#eef1f3}.ep-l small{display:block;color:#6b7078;font-size:12.5px}
.ep-c{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.ep-c button{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:#dfe8ec;color:#254b5d;font-weight:650;font-size:14.5px}.ep-c svg{width:14px;height:14px}.ep-c .do{background:#fff;box-shadow:inset 0 0 0 1px #b9c5cc}.ep-c .do[aria-pressed=true]{background:#306078;color:#fff}
.ep-p{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:14px;background:#eef1f3}.ep-p button{min-height:40px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;color:#4a515c;line-height:1.15}.ep-p button[aria-pressed=true]{background:#306078;color:#fff}
.ep-w{display:grid;grid-template-columns:130px 1fr;gap:10px;align-items:center;margin-top:8px;font-size:14px;color:#565b66}
.ep-m{margin-top:16px;padding-top:14px;border-top:1px solid #e6e8ec}.ep-m strong{display:block;font-size:32px;line-height:1.1;letter-spacing:-.02em;color:#254b5d}.ep-m p{margin:5px 0 0;color:#3d434c;font-size:14.5px}
.ep-r{display:grid;grid-template-columns:22px 1fr auto;gap:0 8px;align-items:center;margin-top:8px;font-size:14.5px}.ep-r svg{width:20px;height:20px;color:var(--c)}.ep-r output{font-weight:650;white-space:nowrap}.ep-r input{grid-column:1/-1;width:100%;height:30px;margin:0;accent-color:#306078;cursor:pointer;touch-action:pan-y}
.ep-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important}.ep-b svg{width:18px;height:18px}.ep-b.gl{background:#306078;color:#fff}.ep-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.ep-k{position:relative;margin-top:10px}.ep-k svg{display:block;width:100%;height:auto;touch-action:pan-y}.ep-k text{font:11.5px var(--ui);fill:#565b66}
.ep-d{position:absolute;top:0;z-index:1;padding:7px 10px;border-radius:10px;background:#1b1e24;color:#fff;font-size:12.5px;line-height:1.45;pointer-events:none;white-space:nowrap}.ep-d i{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:2px;background:var(--c)}
.ep-n{display:flex;flex-wrap:wrap;gap:3px 14px;margin:6px 0 0;padding:0;list-style:none;font-size:13px;color:#3d434c}.ep-n i{display:inline-block;width:11px;height:11px;margin-right:6px;border-radius:3px;background:var(--c);vertical-align:-1px}.ep-n .l i{height:3px;width:15px;vertical-align:3px}
.ep-t{width:100%;border-collapse:collapse;font-size:14px}.ep-t td{padding:6px 0;border-bottom:1px solid #eceef1;vertical-align:baseline}.ep-t td:last-child{text-align:right;font-weight:650;white-space:nowrap;padding-left:10px}.ep-t small{display:block;color:#6b7078;font-size:12.5px;font-weight:400}
.ep-o{margin:4px 0 0;padding:0;list-style:none}.ep-o li{display:flex;gap:9px;padding:5px 0;font-size:14.5px;line-height:1.4}.ep-o svg{flex:none;width:20px;height:20px;margin-top:1px}.ep-o .ok svg{color:#2b8a3e}.ep-o .uw svg{color:#c77700}.ep-o .zle svg{color:#c92a2a}
.ep-z{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14.5px;font-weight:600;cursor:pointer}.ep-z input{width:20px;height:20px;margin:0;accent-color:#1f78c1}
.ep details{margin-top:14px;border-top:1px solid #e6e8ec}.ep summary{min-height:44px;display:flex;align-items:center;font-size:14px;font-weight:600;color:#254b5d;cursor:pointer}.ep details p{margin:0 0 8px;color:#565b66;font-size:13px;line-height:1.5}.ep-u{margin:8px 0 0;color:#6b7078;font-size:13px;line-height:1.45}
.ep :is(button,input,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
@media(max-width:767px){.ep{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:52dvh;padding:12px 14px;border-radius:18px}.ep h2{font-size:19px}.ep.ma .ep-g p{display:none}.ep-g{align-items:center}
 body.energia-on.layers-open .ep{display:none}body.energia-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}}
html:not(.no-anim):not(.bez-ruchu) .ep:not([hidden]){animation:ep .3s cubic-bezier(.2,1,.4,1)}@keyframes ep{from{opacity:0;transform:translateY(12px)}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
  let box = null, on = false, D = null, W = [], godz = null, czyje = "u", wlasne = 500, Z = { pv: 0, wi: 0, bio: 0, mag: 0 }, X = { pv: 1, wi: 1, bio: 1, mag: 1 }, okres = "rok", dod = false, wyn = null, ter = null, pokazTer = true, bylo = null, schowane = [], nr = 0, t = 0, rf = 0, osie = null;
  const mobil = () => innerWidth < 768, ruch = () => document.documentElement.classList.contains("bez-ruchu") ? 0 : 900;
  const margines = () => mobil() ? { top: 100, left: 16, right: 16, bottom: (box?.offsetHeight || 300) + 84 } : { top: 40, right: 80, bottom: 40, left: 460 };
  const FC = f => ({ type: "FeatureCollection", features: f });
  const en = v => v < 995 ? `${fmt(v, v < 10 ? 1 : 0)}\u00a0MWh` : `${fmt(v / 1000, v < 1e5 ? 1 : 0)}\u00a0GWh`, moc = v => !v ? "0" : v < .995 ? `${fmt(v * 1000)}\u00a0kW` : `${fmt(v, 1)}\u00a0MW`, proc = v => `${fmt(Math.round(v * 100))}%`;
  const ladna = v => { const p = 10 ** Math.floor(Math.log10(v)), q = v / p; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 3 ? 3 : q <= 5 ? 5 : 10) * p; };

  /* ---------- dane ---------- */
  const js = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });
  let czek = null; const G = new Map();
  const dane = () => czek ||= Promise.all([js("data/energia-plan/gminy.json?v=1"), js("data/biogaz/poglowie.json?v=1"), js("data/biogaz/gpz.json?v=1"), window.MunicipalityContext.ready()]).then(([d, p, g, k]) => (D = { ...d, p, gpz: g, k: new Map(k.map(f => [f.id, f])), po: new Map(d.g.map((q, i) => [q[0], i])) })).catch(e => { czek = null; throw e; });
  const godziny = w => { if (!G.has(w)) G.set(w, fetch(`data/energia-plan/${w}.bin?v=1`).then(r => { if (!r.ok) throw Error(w); return r.arrayBuffer(); }).then(b => { const a = new Uint8Array(b), s = i => { let n = 0; for (let j = i * H; j < (i + 1) * H; j++) n += a[j]; return n; }; return { a, sz: s(0), sp: s(1) }; }).catch(e => { G.delete(w); throw e; })); return G.get(w); };
  const suma = i => W.reduce((s, q) => s + D.g[q][i], 0), potrzeba = () => czyje === "w" ? wlasne : suma(4) + (czyje === "u" ? suma(5) + suma(6) : 0);
  const srednia = i => W.reduce((s, q) => s + D.g[q][i], 0) / W.length;
  /* krzywa mocy typowego wiatraka na lądzie, z 13% strat; wiatr godzinowy skalowany do średniej z atlasu wiatru dla gminy */
  const wiatrak = v => v < 3 || v > 25 ? 0 : Math.min(1, (v ** 3 - 27) / (10.8 ** 3 - 27)) * .87;
  let krzywa = null, krzywaK = 0;
  const wspolcz = () => { const k = srednia(8) / D.v[D.g[W[0]][0].slice(0, 2)]; if (k !== krzywaK) { krzywaK = k; krzywa = Float32Array.from({ length: 256 }, (_, i) => wiatrak(i / 8 * k)); } return krzywa; };
  /* rok godzina po godzinie; zwraca sumy, a z `pelne` także przebieg */
  function symuluj(z, rok, pelne) {
    const { a, sz, sp } = godz, K = wspolcz(), kz = rok / sz, kp = z.pv * srednia(7) / sp, kw = z.wi * TURB, b = z.bio * BIOH / H, cap = z.mag, mocM = cap / 2, S = pelne ? { zu: new Float32Array(H), pv: new Float32Array(H), wi: new Float32Array(H), bio: new Float32Array(H).fill(b), mag: new Float32Array(H), br: new Float32Array(H) } : null;
    let e = cap / 2, pro = 0, wpr = 0, brak = 0, poz = 0;
    for (let h = 0; h < H; h++) {
      const u = a[h] * kz, p = a[H + h] * kp, w = K[a[2 * H + h]] * kw, g = p + w + b; let r = g - u, m = 0; pro += g;
      if (r > 0) { const l = Math.min(r, mocM, (cap - e) / SPR); e += l * SPR; r -= l; wpr += r; } else if (r < 0) { m = Math.min(-r, mocM, e * SPR); e -= m / SPR; r += m; brak -= r; }
      poz += m; if (S) { S.zu[h] = u; S.pv[h] = p; S.wi[h] = w; S.mag[h] = m; S.br[h] = r < 0 ? -r : 0; }
    }
    return { rok, pro, wpr, brak, poz, pok: 1 - brak / rok, S };
  }
  function skala() {
    const r = potrzeba(); X = { pv: ladna(Math.max(.05, r / 750)), wi: Math.max(1, Math.min(40, Math.ceil(r / 5200))), bio: ladna(Math.max(.05, r / 16000)), mag: ladna(Math.max(.1, r / 365)) };
    if (X.wi > 5) X.wi = Math.ceil(X.wi / 5) * 5; for (const k in Z) Z[k] = Math.min(Z[k], X[k]);
  }
  const krok = k => k === "wi" ? 1 : X[k] / 100, dokroku = (k, v) => +(Math.round(Math.max(0, Math.min(X[k], v)) / krok(k)) * krok(k)).toFixed(5);
  /* zestaw, który w roku daje mniej więcej tyle, ile trzeba, i najczęściej trafia w godziny zużycia; gdy się da, mieści się w 10 MW */
  function dobierz() {
    const r = potrzeba(); let bs = 0; for (const q of W) { const v = D.p[D.g[q][0]]; if (v) bs += (v[0] * 9 * 45 + v[1] * 1.7 * 28) * .25 * .228 / 1e6; }
    let bio = dokroku("bio", Math.min(bs, r * .3 / BIOH)); if (bio < .02) bio = 0; const mag = dokroku("mag", r / 365 * .2), c = TURB * wspolcz1(), pvk = srednia(7), miejsce = zmiesci(), pvMax = ter && !ter.blad ? ter.pvHa / 2 : 1e9, prob = lim => { let b = null; for (let n = 0; n <= Math.min(miejsce, X.wi); n++) { let pv = Math.min(pvMax, Math.max(0, (r - bio * BIOH - n * c) / pvk)); if (lim) pv = Math.min(pv, 10 - bio - n * TURB); if (pv < 0) break; if (n && n * c > r * 1.05) break; const z = { pv: Math.floor(dokroku("pv", pv) / krok("pv") + 1e-6) * krok("pv"), wi: n, bio, mag }, w = symuluj(z, r); if (!b || w.pok > b.w.pok) b = { z, w }; } return b; };
    let b = prob(true); if (!b || b.w.pro < r * .7) b = prob(false); if (b) Z = b.z;
  }
  /* ile wiatraków się zmieści przy odstępach około 500 m, czyli 25 ha na jeden */
  const zmiesci = () => !ter || ter.blad ? 99 : ter.wiHa < 5 ? 0 : Math.max(1, Math.floor(ter.wiHa / 25));
  const wspolcz1 = () => { const K = wspolcz(), a = godz.a; let s = 0; for (let h = 0; h < H; h++) s += K[a[2 * H + h]]; return s; };

  /* ---------- teren: siatka planera biogazowni (bity 0-2 odległość od domu, 3 ochrona, 4 pole, 128 poza Polską) ---------- */
  const SW = 1024 * 256, px = ([lo, la]) => { const s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * SW, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * SW]; }, ll = (x, y) => [x / SW * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / SW))) * 180 / Math.PI];
  const kaf = new Map(), kafel = (x, y) => { const k = x + "-" + y; if (!kaf.has(k)) kaf.set(k, fetch(`data/biogaz/kafle/${k}.webp?v=1`).then(r => r.ok ? r.blob() : null).then(b => b && createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" })).catch(() => { kaf.delete(k); return null; })); return kaf.get(k); };
  const obrys = q => D.k.get(D.g[q][0])?.polygons || [], ramka = Q => { let a = 99, b = 99, c = 0, d = 0; for (const q of Q) for (const p of obrys(q)) for (const [x, y] of p[0]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
  async function teren() {
    const [a, b, c, d] = ramka(W), [x1, y1] = px([a, d]), [x2, y2] = px([c, b]), x0 = Math.floor(x1) - 1, y0 = Math.floor(y1) - 1, w = Math.ceil(x2) - x0 + 2, h = Math.ceil(y2) - y0 + 2;
    const cv = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); const C = [];
    for (let x = x0 >> 8; x <= (x0 + w) >> 8; x++) for (let y = y0 >> 8; y <= (y0 + h) >> 8; y++) C.push(kafel(x, y).then(k => k && g.drawImage(k, x * 256 - x0, y * 256 - y0)));
    await Promise.all(C); const v = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.fillStyle = "#000"; g.beginPath(); for (const q of W) for (const p of obrys(q)) for (const r of p) { r.forEach((o, i) => { const [x, y] = px(o); i ? g.lineTo(x - x0, y - y0) : g.moveTo(x - x0, y - y0); }); g.closePath(); } g.fill("evenodd");
    const m = g.getImageData(0, 0, w, h).data, im = g.createImageData(w, h), ha = (40075016.7 * Math.cos((b + d) / 2 * Math.PI / 180) / SW) ** 2 / 1e4; let nw = 0, np = 0;
    for (let i = 0; i < w * h; i++) { const o = v[i * 4]; if (m[i * 4 + 3] < 128 || o >= 128 || o & 8 || !(o & 16)) continue; if ((o & 7) >= 1) np++; if ((o & 7) >= 5) { nw++; im.data.set([31, 120, 193, 165], i * 4); } }
    g.putImageData(im, 0, 0); return { wiHa: nw * ha, pvHa: np * ha, u: cv.toDataURL(), c: [ll(x0, y0), ll(x0 + w, y0), ll(x0 + w, y0 + h), ll(x0, y0 + h)] };
  }

  /* ---------- mapa ---------- */
  const LAY = ["ep-gl", "ep-g", "ep-s", "ep-w", "ep-n", "ep-nl", "ep-t"], SRC = ["ep-g", "ep-n", "ep-w", "ep-t"];
  function warstwy() {
    if (!on || !D || !map.isStyleLoaded() && !map.style?._loaded) return; const add = (id, s) => { if (!map.getSource(id)) { map.addSource(id, s); app.registerOverlaySource?.(id); } }, lay = (l, b) => { if (!map.getLayer(l.id)) map.addLayer(l, b); }, pod = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    add("ep-n", { type: "geojson", data: FC([]) }); add("ep-w", { type: "geojson", data: FC([]) }); add("ep-g", { type: "geojson", attribution: "GUS; PSE; Global Solar Atlas; Global Wind Atlas; Open-Meteo; GUGiK; GDOŚ; © OpenStreetMap", data: FC([]) });
    lay({ id: "ep-n", type: "fill", source: "ep-n", paint: { "fill-color": "#306078", "fill-opacity": .16 } }, pod); lay({ id: "ep-nl", type: "line", source: "ep-n", paint: { "line-color": "#306078", "line-width": 1.6, "line-dasharray": [2, 1.6] } }, pod);
    if (ter?.u) { add("ep-t", { type: "image", url: ter.u, coordinates: ter.c }); lay({ id: "ep-t", type: "raster", source: "ep-t", layout: { visibility: pokazTer ? "visible" : "none" }, paint: { "raster-fade-duration": 0, "raster-opacity": .8 } }, pod); }
    lay({ id: "ep-w", type: "line", source: "ep-w", layout: { "line-join": "round" }, paint: { "line-color": "#254b5d", "line-width": 3.2 } });
    lay({ id: "ep-g", type: "circle", source: "ep-g", minzoom: 7.5, paint: { "circle-color": ["case", [">", ["coalesce", ["get", "w"], 0], 0], "#c2255c", "#fff"], "circle-radius": 6, "circle-stroke-color": "#c2255c", "circle-stroke-width": 2.2 } });
    lay({ id: "ep-gl", type: "symbol", source: "ep-g", minzoom: 9, layout: { "text-field": ["get", "n"], "text-size": 12, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, .9], "text-anchor": "top" }, paint: { "text-color": "#8c1840", "text-halo-color": "#fff", "text-halo-width": 1.7 } });
    rysuj();
  }
  const F = q => ({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: obrys(q) } }), sasiedzi = () => [...new Set(W.flatMap(q => D.g[q][11]))].filter(q => !W.includes(q));
  function rysuj() {
    if (!map.getSource("ep-w")) return; map.getSource("ep-w").setData(FC(W.map(F))); map.getSource("ep-n").setData(FC(dod ? sasiedzi().map(F) : []));
    map.getSource("ep-g").setData(FC(W.length ? stacje().map(q => ({ type: "Feature", properties: { n: q[2] || "stacja", w: q[3] }, geometry: { type: "Point", coordinates: [q[0], q[1]] } })) : []));
  }
  const stacje = () => { const [a, b, c, d] = ramka(W), x = (a + c) / 2, y = (b + d) / 2, k = Math.cos(y * Math.PI / 180); return D.gpz.map(q => [q[0], q[1], q[2], q[3] ?? null, Math.hypot((q[0] - x) * 111.32 * k, (q[1] - y) * 111.2)]).sort((p, q) => p[4] - q[4]).slice(0, 4); };
  const zdejmij = () => { for (const i of LAY) if (map.getLayer(i)) map.removeLayer(i); for (const i of SRC) if (map.getSource(i)) map.removeSource(i); };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on && !map.getLayer("ep-g")) warstwy(); }, 200); };
  const kadr = () => { const [a, b, c, d] = ramka(dod ? [...W, ...sasiedzi()] : W); map.fitBounds([[a, b], [c, d]], { padding: margines(), duration: ruch() }); };

  /* ---------- panel ---------- */
  const seg = (k, A, v, n) => `<div class="ep-p" role="group" aria-label="${n}">${A.map(([a, b]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === v}">${b}</button>`).join("")}</div>`;
  const opisZ = { pv: ["solar-panel", "Panele słoneczne", "#c98f00"], wi: ["windmill", "Wiatraki po 3 MW", "#1f78c1"], bio: ["plant", "Biogaz", "#3f9b57"], mag: ["battery-charging", "Magazyn energii", "#5b3a8c"] }, wartZ = { pv: moc, bio: moc, wi: v => fmt(v), mag: v => v < 1 ? `${fmt(v * 1000)}\u00a0kWh` : `${fmt(v, 1)}\u00a0MWh` };
  function pokaz() {
    box.classList.toggle("ma", !!W.length); $(".ep-s").hidden = !!W.length && !dod; const c = $(".ep-c"), w = $(".ep-b0");
    c.innerHTML = W.map(q => `<button type="button" data-usun="${q}" aria-label="Usuń gminę ${esc(D.g[q][1])}">${esc(D.g[q][1])}${ic("x")}</button>`).join("") + (W.length && W.length < 3 ? `<button type="button" class="do" data-dodaj aria-pressed="${dod}">${dod ? "Wskaż sąsiednią gminę" : "Dodaj sąsiednią gminę"}</button>` : "");
    $(".ep-a").hidden = !!W.length; if (!W.length) { w.innerHTML = ""; return; } const g = D.g[W[0]], miasto = W.some(q => D.g[q][2] === 1), st = stacje().slice(0, 3), male = suma(9), tur = suma(10);
    w.innerHTML = `<span class="ep-e">Czyje zużycie pokryć</span>${seg("czyje", [["d", "Domy"], ["u", "Domy, usługi i rolnictwo"], ["w", "Własna liczba"]], czyje, "Czyje zużycie pokryć")}${czyje === "w" ? `<label class="ep-w"><input type="number" inputmode="numeric" min="10" max="5000000" value="${wlasne}"><span>MWh na rok, na przykład z faktur szkoły, urzędu i wodociągu</span></label>` : ""}
      <div class="ep-m" aria-live="polite"></div>
      <h3>Z czego brać prąd</h3>${Object.entries(opisZ).map(([k, o]) => `<label class="ep-r" style="--c:${o[2]}">${ic(o[0])}<span>${o[1]}</span><output></output><input type="range" data-z="${k}" min="0" max="${X[k]}" step="${krok(k)}" value="${Z[k]}"></label>`).join("")}<ul class="ep-o ep-mu" hidden></ul><button type="button" class="ep-b" data-dobierz>${ic("magic-wand")}Dobierz zestaw za mnie</button>
      <h3>Kiedy starczy, a kiedy zabraknie</h3>${seg("okres", [["rok", "Cały rok"], ["lato", "Tydzień w czerwcu"], ["zle", "Najgorszy tydzień"]], okres, "Okres na wykresie")}<div class="ep-k"></div>
      <h3>Rachunek za rok</h3><table class="ep-t"></table>
      <h3>Czy wystarczy na spółdzielnię energetyczną</h3><ul class="ep-o ep-sp"></ul>
      <h3>Miejsce i sieć</h3><label class="ep-z"><input type="checkbox" ${pokazTer ? "checked" : ""}><span class="ep-tw">Sprawdzam teren</span></label><p class="ep-u ep-tp" style="margin-top:0"></p>
      <table class="ep-t">${st.map(q => `<tr><td>${esc(q[2] || "stacja bez nazwy")}<small>${q[3] == null ? "wolna moc: zapytaj operatora" : q[3] > 0 ? `wolna moc w 2026 r.: ${fmt(q[3])} MW` : "brak wolnej mocy w 2026 r."}</small></td><td>${fmt(q[4])} km</td></tr>`).join("")}</table>
      ${male || tur ? `<p class="ep-u">Już działa: ${[male ? `${fmt(male, 1)} MW w małych instalacjach z rejestru URE` : "", tur ? `${fmt(tur)} ${tur === 1 ? "wiatrak" : tur % 10 > 1 && tur % 10 < 5 && (tur % 100 < 10 || tur % 100 > 20) ? "wiatraki" : "wiatraków"}` : ""].filter(Boolean).join(" i ")}. Planer ich nie dolicza, bo zwykle sprzedają prąd komuś innemu.</p>` : ""}
      <div class="ep-2"><button type="button" class="ep-b" data-link>${ic("link")}Kopiuj link</button><button type="button" class="ep-b gl" data-opo>${ic("book-open")}Opowieść o prądzie</button></div><button type="button" class="ep-b" data-bio>${ic("plant")}Zaplanuj biogazownię w tej okolicy</button>
      <p class="ep-u">To wstępny szacunek, a nie projekt. ${miasto ? "" : "O budowie decydują plan gminy, środowisko i warunki przyłączenia."}</p>`;
    opisTeren(); przelicz();
  }
  function opisTeren() {
    const a = $(".ep-tw"), b = $(".ep-tp"); if (!a) return; if (!ter) { a.textContent = "Sprawdzam teren"; b.textContent = ""; return; } if (ter.blad) { a.textContent = "Nie udało się sprawdzić terenu"; return; }
    const k = v => v < 5 ? "brak" : v < 1000 ? `${fmt(v)} ha` : `${fmt(v / 100, v < 1e4 ? 1 : 0)} km²`; a.textContent = `Pola pod wiatraki, od 700 m od domów: ${k(ter.wiHa)}`; b.textContent = `Niebieskie na mapie, bez parków, rezerwatów i Natury 2000. Pól dalej niż 100 m od domów, dobrych pod panele, jest ${k(ter.pvHa)}, a 1 MW paneli zajmuje zwykle 1 do 2 ha.`; miejsceUwaga();
  }
  function miejsceUwaga() { const e = $(".ep-mu"); if (!e || !ter || ter.blad) return; const n = zmiesci(), W1 = Z.wi > n, S1 = Z.pv * 1.5 > ter.pvHa; e.hidden = !W1 && !S1; e.innerHTML = [W1 ? (n ? `Tyle wiatraków się nie zmieści. Przy odstępach około 500 m jest miejsce najwyżej na ${fmt(n)}.` : "W tej okolicy nie ma pola pod wiatrak oddalonego o 700 m od domów.") : "", S1 ? "Na tyle paneli brakuje pól. Część musiałaby stanąć na dachach." : ""].filter(Boolean).map(q => `<li class="uw">${ic("warning-circle")}<span>${q}</span></li>`).join(""); }
  function przelicz() {
    const r = potrzeba(); wyn = symuluj(Z, r, true); const w = wyn, moce = Z.pv + Z.bio + Z.wi * TURB, miasto = W.some(q => D.g[q][2] === 1), OK = "check-circle", UW = "warning-circle", li = (k, h) => `<li class="${k}">${ic(k === "ok" ? OK : UW)}<span>${h}</span></li>`, po = Math.max(0, w.brak - .6 * w.wpr);
    $(".ep-m").innerHTML = `<strong>${proc(w.pok)} prądu z okolicy</strong><p>${czyje === "w" ? "Potrzeba" : W.length > 1 ? "Te gminy zużywają około" : "Gmina zużywa około"} <b>${en(r)}</b> rocznie. Przez ${proc(ileGodzin(w))} godzin w roku starcza własnego prądu.</p>`;
    box.querySelectorAll(".ep-r").forEach(l => { const i = l.querySelector("input"), k = i.dataset.z, o = wartZ[k](Z[k]); l.querySelector("output").textContent = o; i.setAttribute("aria-valuetext", o); });
    $("table.ep-t").innerHTML = [["Wytworzone", "", w.pro], ["Zużyte od razu albo z magazynu", "", r - w.brak], ["Nadwyżka oddana do sieci", "", w.wpr], ["Pobrane z sieci, gdy zabraknie", "", w.brak], ["Do kupienia po rozliczeniu spółdzielni", "za 1 kWh oddaną do sieci odbiera się 0,6 kWh", po]].map(([a, b, v]) => `<tr><td>${a}${b ? `<small>${b}</small>` : ""}</td><td>${en(v)}</td></tr>`).join("");
    $(".ep-sp").innerHTML = li(w.pro >= r * .7 ? "ok" : "zle", `Prąd z zestawu to <b>${proc(w.pro / r)}</b> rocznych potrzeb. Wymagane jest co najmniej 70%.`) + li(moce <= 10.0001 ? "ok" : "zle", `Moc źródeł: <b>${moc(moce)}</b>. Limit to 10 MW.${moce > 10.0001 ? " Większy zestaw pasuje do klastra energii, który może objąć powiat albo 5 sąsiednich gmin." : ""}`) + li("ok", `${W.length === 1 ? "Jedna gmina" : W.length === 2 ? "Dwie sąsiednie gminy" : "Trzy sąsiednie gminy"}. Można połączyć najwyżej trzy.`) + (miasto ? li("uw", "W miastach trzeba jeszcze poczekać: przepis o spółdzielniach w gminach miejskich działa dopiero po zgodzie Komisji Europejskiej.") : "") + li("uw", "Sprawdź u operatora: wszyscy członkowie muszą być w sieci tego samego operatora.");
    miejsceUwaga(); wykres();
  }
  const ileGodzin = w => { let n = 0; for (let h = 0; h < H; h++) if (w.S.br[h] < 1e-6 * w.rok / H) n++; return n / H; };

  /* ---------- wykres ---------- */
  function wykres() {
    const S = wyn.S, e = $(".ep-k"), sz = 374, wy = 190, L = 40, T = 10, B = 24, w = sz - L - 4, h = wy - T - B; let pt = [], jed = "MWh", os = [];
    if (okres === "rok") { let i = 0; DNI.forEach((d, m) => { const q = { n: MIESIACE[m], zu: 0, pv: 0, wi: 0, bio: 0, mag: 0 }; for (const k = i + d * 24; i < k; i++) for (const s of ["zu", "pv", "wi", "bio"]) q[s] += S[s][i]; pt.push(q); os.push([m + .5, MIES[m]]); }); }
    else { jed = "MW"; let p = 166 * 24 - 2; if (okres === "zle") { let m = -1; for (let i = 5 * 24 - 1; i + 168 < H; i += 168) { let s = 0; for (let j = i; j < i + 168; j++) s += S.br[j]; if (s > m) { m = s; p = i; } } } const lato = okres === "lato" ? 2 : p > 88 * 24 && p < 299 * 24 ? 2 : 1; if (okres === "zle") p = p + 1 - lato;
      for (let j = 0; j < 168; j++) { const i = p + j, d = new Date(Date.UTC(2025, 0, 1, i + lato)); pt.push({ d: `${d.getUTCDate()} ${DOP[d.getUTCMonth()]}`, n: `${DN[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}, godz. ${d.getUTCHours()}`, zu: S.zu[i], pv: S.pv[i], wi: S.wi[i], bio: S.bio[i], mag: S.mag[i] }); if (d.getUTCHours() === 12) os.push([j + .5, `${["pn", "wt", "śr", "cz", "pt", "so", "nd"][(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}`]); } }
    const mx = Math.max(...pt.map(q => Math.max(q.zu, q.pv + q.wi + q.bio + q.mag))) || 1, kr = ladna(mx / 3.2), gora = Math.max(mx * 1.04, kr), y = v => T + h - v / gora * h, n = pt.length, dx = w / n, x = i => L + i * dx, dz = kr >= 1000 ? 1000 : 1, jd = dz > 1 ? "GWh" : jed; let o = "";
    for (let v = 0; v <= gora; v += kr) o += `<line x1="${L}" x2="${sz - 4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${v ? "#e6e8ec" : "#aab1b9"}"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v / dz, 2)}</text>`;
    const baza = new Float64Array(n), AKT = ZR.filter(([k]) => pt.some(q => q[k] > gora / 400));
    for (const [k, , c] of AKT) { if (okres === "rok") pt.forEach((q, i) => { const a = y(baza[i]), b = y(baza[i] + q[k]); if (a - b > .4) o += `<rect x="${(x(i) + 3).toFixed(1)}" y="${b.toFixed(1)}" width="${(dx - 6).toFixed(1)}" height="${Math.max(.6, a - b - (baza[i] ? 1.6 : 0)).toFixed(1)}" fill="${c}"/>`; baza[i] += q[k]; });
      else { let d = "", u = ""; pt.forEach((q, i) => { const X0 = (x(i) + dx / 2).toFixed(1); d += `${i ? "L" : "M"}${X0} ${y(baza[i] + q[k]).toFixed(1)}`; u = `L${X0} ${y(baza[i]).toFixed(1)}` + u; baza[i] += q[k]; }); o += `<path d="${d}${u}Z" fill="${c}" stroke="#fff" stroke-width=".7"/>`; } }
    if (okres === "rok") pt.forEach((q, i) => { o += `<line x1="${(x(i) + 1).toFixed(1)}" x2="${(x(i + 1) - 1).toFixed(1)}" y1="${y(q.zu).toFixed(1)}" y2="${y(q.zu).toFixed(1)}" stroke="#1b1e24" stroke-width="2.4"/>`; }); else o += `<path d="${pt.map((q, i) => `${i ? "L" : "M"}${(x(i) + dx / 2).toFixed(1)} ${y(q.zu).toFixed(1)}`).join("")}" fill="none" stroke="#1b1e24" stroke-width="2" stroke-linejoin="round"/>`;
    o += os.map(([i, s]) => `<text x="${x(i).toFixed(1)}" y="${wy - 7}" text-anchor="middle">${s}</text>`).join("") + `<line class="ep-kr" y1="${T}" y2="${T + h}" stroke="#1b1e24" stroke-width="1" opacity="0"/>`;
    e.innerHTML = `<svg viewBox="0 0 ${sz} ${wy}" role="img" aria-label="Wytwarzanie i zużycie prądu, ${okres === "rok" ? "miesiąc po miesiącu" : "godzina po godzinie"}">${o}</svg><div class="ep-d" hidden></div><ul class="ep-n">${[...AKT].reverse().map(([, a, c]) => `<li><i style="--c:${c}"></i>${a}</li>`).join("")}<li class="l"><i style="--c:#1b1e24"></i>Zużycie</li><li>${okres === "rok" ? `${jd} w miesiącu` : `${pt[0].d} do ${pt[167].d} 2025, ${jd}`}</li></ul>`;
    osie = { pt, L, dx, n, sz, jed, AKT };
  }
  function dymek(ev) {
    const o = osie, s = $(".ep-k svg"), d = $(".ep-d"); if (!o || !s || !d) return; const r = s.getBoundingClientRect(), sk = r.width / o.sz, i = Math.floor(((ev.clientX - r.left) / sk - o.L) / o.dx); if (ev.type === "pointerleave" || i < 0 || i >= o.n || ev.clientY > r.bottom || ev.clientY < r.top) { d.hidden = true; s.querySelector(".ep-kr").setAttribute("opacity", 0); return; }
    const q = o.pt[i], j = v => o.jed === "MWh" ? en(v) : moc(v), X0 = o.L + (i + .5) * o.dx; d.hidden = false; d.innerHTML = `<b>${q.n}</b><br>${[...o.AKT].reverse().filter(([k]) => q[k] > 0).map(([k, a, c]) => `<i style="--c:${c}"></i>${a}: ${j(q[k])}<br>`).join("")}<i style="--c:#fff"></i>Zużycie: ${j(q.zu)}`;
    const l = X0 * sk, sw = d.offsetWidth; d.style.left = `${l + 12 + sw > r.width ? Math.max(0, l - sw - 12) : l + 12}px`; const k = s.querySelector(".ep-kr"); k.setAttribute("x1", X0); k.setAttribute("x2", X0); k.setAttribute("opacity", .5);
  }

  /* ---------- wybór gminy ---------- */
  async function ustaw(nowe, o = {}) {
    const n = ++nr; try { await dane(); godz = nowe.length ? await godziny(D.g[nowe[0]][0].slice(0, 2)) : null; } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } if (n !== nr || !on) return;
    W = nowe; dod = false; ter = null; if (map.getLayer("ep-t")) map.removeLayer("ep-t"); if (map.getSource("ep-t")) map.removeSource("ep-t"); warstwy(); rysuj(); if (!W.length) { pokaz(); return; }
    skala(); if (o.z) for (const k in Z) Z[k] = dokroku(k, o.z[k] || 0); if (o.lec !== false) kadr();
    ter = await teren().catch(() => ({ blad: 1, wiHa: 99, pvHa: 99 })); if (n !== nr || !on) return; if (!o.z) dobierz(); warstwy(); pokaz(); box.scrollTop = 0; if (mobil() && o.lec !== false) kadr(); window.Track?.("energia-plan");
  }
  function wskaz(i) {
    if (i == null) return; if (dod) { if (W.includes(i)) return; if (sasiedzi().includes(i)) return ustaw([...W, i]); app.toast("Ta gmina nie sąsiaduje z wybraną. Wskaż jedną z podświetlonych."); return; }
    if (W.length === 1 && W[0] === i) return; ustaw([i]);
  }
  async function klik(e) { try { await dane(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } const id = window.MunicipalityContext.local(e.lngLat.lng, e.lngLat.lat), i = D.po.get(id); if (i == null) app.toast("W tym miejscu nie ma gminy."); else wskaz(i); }
  const prosto = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  async function szukaj(v) {
    const l = $(".ep-l"), q = prosto(v.trim()); if (q.length < 2) { l.innerHTML = ""; return; } try { await dane(); } catch { return; } const S = dod ? new Set(sasiedzi()) : null, A = [];
    D.g.forEach((g, i) => { if (S && !S.has(i)) return; const p = prosto(g[1]).indexOf(q); if (p >= 0) A.push([p ? 1 : 0, -g[3], i]); }); A.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    l.innerHTML = A.slice(0, 6).map(([, , i]) => `<li><button type="button" data-g="${i}">${esc(D.g[i][1])}<small>${TYP[D.g[i][2]]}, ${WOJ[D.g[i][0].slice(0, 2)]}</small></button></li>`).join("") || `<li class="ep-u">Nie ma takiej gminy${dod ? " wśród sąsiednich" : ""}.</li>`;
  }
  const adres = () => `${location.origin}${location.pathname}?energia=${W.map(q => D.g[q][0]).join(".")},${czyje === "w" ? wlasne : czyje},${["pv", "wi", "bio", "mag"].map(k => +Z[k].toFixed(3)).join(",")}`;
  function zbuduj() {
    box = document.createElement("section"); box.className = "ep"; box.hidden = true; box.setAttribute("aria-label", "Planer energii gminy");
    box.innerHTML = `<div class="ep-g"><div><h2>Planer energii gminy</h2><p>Sprawdź, ile prądu gmina może mieć z własnego słońca, wiatru i biogazu, godzina po godzinie przez cały rok.</p></div><button type="button" class="ep-x" aria-label="Zamknij planer">${ic("x")}</button></div>
      <div class="ep-c"></div><div class="ep-s"><input type="search" placeholder="Wpisz gminę albo dotknij jej na mapie" aria-label="Nazwa gminy" autocomplete="off"><ul class="ep-l"></ul></div><div class="ep-a"><button type="button" class="ep-b" data-przyklad>${ic("sparkle")}Pokaż przykład</button></div><div class="ep-b0"></div>
      <details><summary>Skąd te liczby</summary><p>Zużycie domów: GUS 2025, średnia na mieszkańca w powiecie razy ludność gminy. Usługi, urzędy i rolnictwo: GUS podaje je tylko dla województw (2024), więc dzielimy je na gminy według liczby mieszkańców, pracujących i gospodarstw. Dużych zakładów przemysłowych tu nie ma. Prawdziwe liczby są na fakturach i u operatora sieci.</p><p>Godziny zużycia: cały kraj w 2025 r., Polskie Sieci Elektroenergetyczne. Mały odbiorca zużywa prąd mniej równo, więc jego wynik będzie trochę gorszy.</p><p>Słońce i wiatr godzina po godzinie: pogoda z 2025 r. dla jednego miejsca w województwie (Open-Meteo, dane ERA5), dopasowana do rocznych wartości dla gminy z Global Solar Atlas i Global Wind Atlas. Dla całego kraju ten sposób dobrze odtwarza prawdziwą produkcję z PSE: korelacja 0,97 dla słońca i 0,92 dla wiatru.</p><p>Biogaz pracuje 8000 godzin w roku. Magazyn oddaje 88% włożonego prądu i ładuje się w dwie godziny.</p><p>Spółdzielnie i klastry: ustawa o odnawialnych źródłach energii (Dz.U. 2026 poz. 68 i 1347), art. 38ab, 38c i 38e, oraz warunki KOWR z 26 listopada 2026 r.</p><p>Teren: BDOT10k, GUGiK, i GDOŚ, w kratkach po około 100 m. Stacje: © OpenStreetMap, wolna moc: Energa-Operator. Odległość do stacji liczymy od środka gminy.</p></details>`;
    document.body.append(box);
    box.addEventListener("input", e => { const i = e.target; if (i.dataset.z) { Z[i.dataset.z] = +i.value; cancelAnimationFrame(rf); rf = requestAnimationFrame(przelicz); } else if (i.type === "search") szukaj(i.value); });
    box.addEventListener("change", e => { const i = e.target; if (i.matches(".ep-z input")) { pokazTer = i.checked; if (map.getLayer("ep-t")) map.setLayoutProperty("ep-t", "visibility", pokazTer ? "visible" : "none"); } else if (i.type === "number") { wlasne = Math.max(10, Math.min(5e6, Math.round(+i.value) || 500)); nowaSkala(); } });
    box.addEventListener("pointermove", e => { if (e.target.closest(".ep-k")) dymek(e); }); box.addEventListener("pointerdown", e => { if (e.target.closest(".ep-k")) dymek(e); }); box.addEventListener("pointerleave", dymek); box.addEventListener("pointerout", e => { if (e.target.closest(".ep-k") && !e.relatedTarget?.closest?.(".ep-k")) dymek({ type: "pointerleave" }); });
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, y = box.scrollTop;
      if (b.matches(".ep-x")) close(); else if (d.g) { const i = $(".ep-s input"); i.value = ""; $(".ep-l").innerHTML = ""; wskaz(+d.g); } else if (d.usun) ustaw(W.filter(q => q !== +d.usun)); else if ("dodaj" in d) { dod = !dod; pokaz(); rysuj(); if (dod) kadr(); }
      else if (d.czyje) { czyje = d.czyje; nowaSkala(); box.scrollTop = y; } else if ("dobierz" in d) { dobierz(); pokaz(); box.scrollTop = y; } else if (d.okres) { okres = d.okres; b.parentNode.querySelectorAll("button").forEach(q => q.setAttribute("aria-pressed", q === b)); wykres(); }
      else if ("przyklad" in d) dane().then(() => ustaw([D.po.get("3007102")])).catch(() => app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."));
      else if ("link" in d) { const u = adres(); (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast("Link skopiowany"), () => prompt("Skopiuj link do tego planu:", u)); }
      else if ("opo" in d) opowiesc(); else if ("bio" in d) { const [a, q, c, f] = ramka(W); close(false); window.AtlasBiogaz?.({ pt: [(a + c) / 2, (q + f) / 2], r: 15 }); } });
  }
  const nowaSkala = () => { skala(); dobierz(); pokaz(); };
  async function opowiesc() { const w = wroc; close(false); try { (window.Opowiesci || await window.AtlasLoadStories()).open("prad", w?.story === "prad" ? w.idx : 0); } catch { app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."); } }
  let wroc = null;
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open")) { e.stopPropagation(); if (dod) { dod = false; pokaz(); rysuj(); } else close(); } };
  /* Na czas planera inne warstwy znikają, a po zamknięciu wracają. */
  const przelacz = (i, v) => { const el = document.getElementById(i); if (el && el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
  /* ?energia=kod.kod,zużycie,słońce,wiatraki,biogaz,magazyn */
  async function zAdresu(s) {
    const [k, c, ...z] = String(s).split(","); try { await dane(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } const w = [...new Set(k.split(".").map(q => D.po.get(q)).filter(q => q != null))].slice(0, 3).filter((q, i, a) => !i || a.slice(0, i).some(p => D.g[p][11].includes(q))); if (!w.length) return;
    if (c === "d" || c === "u") czyje = c; else if (+c >= 10) { czyje = "w"; wlasne = Math.min(5e6, Math.round(+c)); } const l = z.map(Number); return ustaw(w, { z: l.length === 4 && l.every(q => Number.isFinite(q) && q >= 0) ? { pv: l[0], wi: l[1], bio: l[2], mag: l[3] } : null });
  }
  async function open(o = {}) {
    if (on) { if (o.adres) zAdresu(o.adres); return; } on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false); window.NazwyMapa?.close(false); window.Biogaz?.close(false); app.closeLayers?.();
    bylo = { c: map.getCenter(), z: map.getZoom() }; wroc = o.wroc || null; schowane = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(i => i && !/^(lyr|poi)/.test(i)); for (const i of schowane) przelacz(i, false);
    document.body.classList.add("energia-on"); box.hidden = false; W = []; ter = null; dod = false; pokaz();
    window.UIHistory?.open("energia-plan", () => close(true)); map.on("click", klik); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    if (o.adres && /^\d{7}/.test(o.adres)) return zAdresu(o.adres); if (map.getZoom() < 6 || o.wroc) map.fitBounds([[14.1, 49], [24.2, 54.9]], { padding: margines(), duration: ruch() });
    try { await dane(); warstwy(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); }
  }
  function close(cofnij = true) {
    if (!on) return; on = false; nr++; window.UIHistory?.dismiss("energia-plan"); document.body.classList.remove("energia-on"); box.hidden = true; map.off("click", klik); map.off("styledata", styl); removeEventListener("keydown", klaw, true); zdejmij();
    for (const i of schowane) przelacz(i, true); schowane = []; if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: ruch() });
  }
  return { open, close, isOpen: () => on, stan: () => ({ W: W.map(q => D.g[q][0]), Z, wyn, ter, adres: W.length ? adres() : "" }) };
})();
