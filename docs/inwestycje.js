/* Planer inwestycji. Trzy ekrany: od czego zacząć, lista wybranej rzeczy w całej Polsce i jedna gmina. Każdy wpis i każde dotknięcie mapy prowadzi do gminy.
   Otwiera go moduł „Planer inwestycji” (widok.js), [data-inwestycje="kod gminy"] albo adres ?inwestycje=2477011 lub ?inwestycje=przetargi,24,e (lista, województwo, rodzaj).
   Dane wydaje serwer (/api/inwestycje/…, server/dostep_dzialek.py) dopiero po kodzie ważnym jeden dzień; w repozytorium ich nie ma. Pole „pola” w pliku opisuje kolejność.
   Rodzaj wpisu: e energia, d drogi, b budynki, w woda i ścieki, z zieleń i sport, i inne. Wpisy po terminie znikają same. */
window.Inwestycje = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  const WOJ = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", 10: "łódzkie", 12: "małopolskie", 14: "mazowieckie", 16: "opolskie", 18: "podkarpackie", 20: "podlaskie", 22: "pomorskie", 24: "śląskie", 26: "świętokrzyskie", 28: "warmińsko-mazurskie", 30: "wielkopolskie", 32: "zachodniopomorskie" }, WK = Object.keys(WOJ).sort((a, b) => WOJ[a].localeCompare(WOJ[b], "pl")), TYP = { 1: "miasto", 2: "gmina wiejska", 3: "gmina miejsko-wiejska" };
  const RODZ = { e: "Energia i ciepło", d: "Drogi i ulice", b: "Budynki", w: "Woda i ścieki", z: "Zieleń i sport", i: "Inne" }, WSCH = ["06", "18", "20", "26", "28"];
  const KL = [[0, "#e6eff1"], [5, "#c3d9de"], [10, "#8fb9c3"], [20, "#5590a1"], [30, "#245a6d"]], BRAK = "#d9dcdf";
  /* c: kolor na mapie, wiele: podpis liczby, plik i to, jak z wiersza zrobić wpis { k: gminy, n, r, t: termin, kw, op, url, u: podpis linku, p: punkt, g: działki, uw } */
  const KAT = {
    p: { n: "Przetargi na budowy i remonty", s: "przetargi", i: "crane", c: "#d9480f", o: "można jeszcze złożyć ofertę", wiele: ["przetarg", "przetargi", "przetargów"], plik: "przetargi", z: q => ({ k: q[0] ? [q[0]] : [], w: q[1], n: q[2], op: q[3], t: q[4] + "Z", url: `https://ezamowienia.gov.pl/mp-client/search/list/${q[5]}`, u: "Ogłoszenie", r: q[6], p: q[9], g: q[10], nr: q[7], og: q[8] }) },
    t: { n: "Tereny na sprzedaż", s: "tereny", i: "map-pin", c: "#7048a8", o: "działki i zakłady w śląskim, małopolskim i opolskim", wiele: ["teren", "tereny", "terenów"], plik: "tereny", z: q => ({ k: [q[0]], n: q[1], op: [q[3], q[5] && `${fmt(q[5], q[5] < 1 ? 2 : 1)} ha`, q[2]].filter(Boolean).join(", "), t: q[4], ha: q[5], url: q[6], u: "Ogłoszenie", p: q[7], g: q[8], uw: q[9] }) },
    n: { n: "Co gminy już zaplanowały", s: "plany", i: "list-bullets", c: "#1f78c1", o: "inwestycje z nazwą i kwotą, na razie w 13 gminach", wiele: ["inwestycja", "inwestycje", "inwestycji"], plik: "plany", z: (q, j) => ({ k: [q[0]], n: q[1], lata: q[2], kw: q[3], rok: q[4], url: j.dok[q[6]][3] + (q[5] && !j.dok[q[6]][3].includes("#") ? `#page=${q[5]}` : ""), u: "Uchwała", r: q[7], p: q[8], g: q[9] }) },
    u: { n: "Projekty z pieniędzy Unii", s: "unia", i: "bank", c: "#0b7285", o: "trwające, w śląskim, małopolskim i opolskim", wiele: ["projekt", "projekty", "projektów"], plik: "ue", z: q => ({ k: q[0], n: q[1], op: q[2], kw: q[3], ue: q[4], kon: q[5], r: q[6], nr: q[7] }) },
    m: { n: "Mieszkania z dopłatą państwa", s: "mieszkania", i: "house-line", c: "#2b8a3e", o: "budowy i remonty w śląskim, małopolskim i opolskim", wiele: ["wpis", "wpisy", "wpisów"], plik: "mieszkania", z: q => ({ k: [q[0]], n: q[1][0].toUpperCase() + q[1].slice(1), kw: q[2], msz: q[3], lata: q[4], url: q[5], u: "Wykaz BGK", op: q[6] ? q[6].split(", ").slice(1).join(", ") : "", p: q[7] }) },
    d: { n: "Dotacje", s: "dotacje", i: "hand-coins", c: "#b26a00", o: "nabory, w których można składać wnioski", wiele: ["nabór", "nabory", "naborów"], plik: "dotacje", z: q => ({ k: [], ob: q[1], n: q[0], od: q[2], t: q[3], op: q[4], url: q[5], u: q[7] ? "Nabór" : "Zestawienie naborów", r: q[6] }) }
  };
  const css = `
body.inwest-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab){display:none!important}
.iv[hidden],.iv [hidden]{display:none!important}
.iv{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:410px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 8px 30px rgba(20,30,40,.18);font:15px/1.45 var(--ui);overscroll-behavior:contain;scrollbar-width:thin}
.iv :is(button,input,select){font:inherit;color:inherit}.iv button{cursor:pointer;touch-action:manipulation}.iv svg{fill:currentColor}
.iv-g{position:sticky;z-index:2;top:-18px;display:flex;align-items:flex-start;gap:10px;margin:-18px -18px 0;padding:18px 18px 8px;background:#fff}.iv-g>div{flex:1;min-width:0}.iv h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.iv-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.iv-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.iv-x svg{width:18px;height:18px}
.iv-ws{display:inline-flex;align-items:center;gap:6px;min-height:40px;margin:10px 0 0 -8px;padding:0 10px 0 6px;border:0;border-radius:10px;background:none;color:#254b5d!important;font-weight:650!important;font-size:14.5px!important}.iv-ws svg{width:16px;height:16px}.iv-ws:hover{background:#eef1f3}
.iv-s{margin-top:14px}.iv :is(input[type=search],select){width:100%;box-sizing:border-box;min-height:44px;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;font-size:16px}.iv-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.iv-2 label,.iv-1 label{font-size:13px;color:#565b66}.iv-2 select,.iv-1 select{display:block;margin-top:3px;padding:0 8px;font-size:15px}.iv-1{margin-top:12px}
.iv-l{margin:4px 0 0;padding:0;list-style:none}.iv-l button{display:block;width:100%;min-height:44px;padding:6px 12px;border:0;border-radius:10px;background:none;text-align:left}.iv-l :is(button:hover,button:focus-visible){background:#eef1f3}.iv-l small{display:block;color:#6b7078;font-size:12.5px}
.iv h3{margin:20px 0 4px;font-size:16px;font-weight:650}
.iv-r{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:7px 0;border:0;border-bottom:1px solid #eceef1;background:none;text-align:left}.iv-r:last-of-type{border-bottom:0}.iv-r>i{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--c);color:#fff}.iv-r>i svg{width:21px;height:21px}.iv-r>span{flex:1;min-width:0}.iv-r b{display:block;font-size:15px;font-weight:650;line-height:1.25}.iv-r small{display:block;margin-top:1px;color:#565b66;font-size:13.5px;line-height:1.3}.iv-r em{flex:none;font-style:normal;font-weight:650;color:#254b5d}.iv-r>svg{flex:none;width:15px;height:15px;color:#8a919a}.iv-r:hover b{color:#306078}
.iv-m strong{display:block;margin-top:12px;font-size:32px;line-height:1.1;letter-spacing:-.02em;color:#254b5d}.iv-m p{margin:5px 0 0;color:#3d434c;font-size:14.5px}
.iv-sl{display:grid;grid-template-columns:auto 1fr auto;gap:5px 10px;align-items:center;margin:12px 0 0;font-size:13.5px;color:#3d434c}.iv-sl i{height:12px;border-radius:0 4px 4px 0;background:#5590a1;min-width:2px;width:var(--w)}.iv-sl b{font-weight:650;white-space:nowrap}
.iv details{border-top:1px solid #e6e8ec}.iv summary{display:flex;align-items:center;gap:12px;min-height:58px;box-sizing:border-box;padding:8px 0;list-style:none;color:#1b1e24;cursor:pointer}.iv summary::-webkit-details-marker{display:none}.iv summary>i{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:var(--c);color:#fff}.iv summary>i svg{width:18px;height:18px}.iv summary>span{flex:1;min-width:0;font-weight:650;font-size:15.5px;line-height:1.25}.iv summary small{display:block;font-weight:400;font-size:13.5px;color:#565b66}.iv summary em{font-style:normal;font-weight:650;color:#254b5d}.iv summary>svg{flex:none;width:17px;height:17px;color:#306078;transition:transform .2s}.iv details[open]>summary>svg{transform:rotate(180deg)}
.iv-k{margin-top:14px}.iv-p{margin:0;padding:0 0 6px;list-style:none}.iv-p li{padding:10px 0;border-top:1px solid #eceef1}.iv-p li:first-child{border-top:0}.iv-p b{display:block;font-weight:600;font-size:14.5px;line-height:1.35;overflow-wrap:anywhere}.iv-p small{display:block;margin-top:3px;font-size:13.5px;line-height:1.4;color:#565b66}.iv-p small strong{color:#1b1e24;font-weight:650}.iv-p .uw{color:#8a4b00}
.iv-p>li>button.iv-w{display:block;width:calc(100% + 16px);margin:-10px -8px;padding:10px 8px;border:0;border-radius:10px;background:none;text-align:left}.iv-w:hover{background:#f3f6f7!important}
.iv-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}.iv-a :is(a,button){display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 11px;border:0;border-radius:10px;background:#eef1f3;color:#254b5d;font-weight:650;font-size:13.5px;text-decoration:none}.iv-a svg{width:14px;height:14px}.iv-a :is(a,button):hover{background:#dfe8ec}
.iv-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:8px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important;line-height:1.2}.iv-b svg{width:18px;height:18px;flex:none}.iv-b.gl{background:#306078;color:#fff}.iv-b:hover{background:#dfe8ec}.iv-b.gl:hover{background:#254b5d}.iv-3{display:grid;grid-template-columns:1fr 1fr;gap:0 8px;margin-top:4px}
.iv-c{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.iv-c button{min-height:40px;padding:0 12px;border:0;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 1px #b9c5cc;color:#254b5d;font-weight:600;font-size:14px}.iv-c button:hover{background:#eef1f3}
.iv-kl{margin-top:16px;font-size:13.5px;color:#3d434c}.iv-kl div{display:flex;margin-top:6px}.iv-kl span{flex:1;font-size:12.5px;line-height:1.2}.iv-kl span i{display:block;height:12px;margin-bottom:4px;background:var(--c)}.iv-kl span:first-child i{border-radius:4px 0 0 4px}.iv-kl span:last-child i{border-radius:0 4px 4px 0}
.iv-u{margin:10px 0 0;color:#565b66;font-size:13.5px;line-height:1.45}.iv .iv-zr{margin-top:14px}.iv .iv-zr summary{min-height:44px;font-size:14px;font-weight:600;color:#254b5d}.iv-zr p{margin:0 0 8px;color:#565b66;font-size:13px;line-height:1.5}.iv a{color:#254b5d}
.iv :is(button,input,select,summary,a):focus-visible{outline:3px solid #30607866;outline-offset:1px}
.iv-pop{font:14px/1.4 var(--ui);color:#1b1e24}.iv-pop b{display:block;font-weight:650;overflow-wrap:anywhere}.iv-pop span{display:block;margin-top:3px;color:#565b66;font-size:13px}.iv-pop a{display:inline-block;margin-top:6px;color:#254b5d;font-weight:650}
@media(max-width:767px){.iv{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:54dvh;padding:12px 14px;border-radius:18px}.iv .iv-g{top:-12px;margin:-12px -14px 0;padding:12px 14px 6px}.iv h2{font-size:19px}.iv-g{align-items:center}.iv-g p{font-size:13px}.iv-ws{margin-top:2px}.iv-m strong{margin-top:6px;font-size:27px}body.inwest-on.layers-open .iv{display:none}body.inwest-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}}
html:not(.no-anim):not(.bez-ruchu) .iv:not([hidden]){animation:iv .3s cubic-bezier(.2,1,.4,1)}@keyframes iv{from{opacity:0;transform:translateY(12px)}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  let box = null, okno = null, on = false, D = null, czek = null, W = { typ: "start" }, stos = [], schowane = [], bylo = null, nr = 0, t = 0, pop = null, naMapie = [];
  const Z = new Map(), mobil = () => innerWidth < 768, ruch = () => document.documentElement.classList.contains("bez-ruchu") ? 0 : 900, FC = f => ({ type: "FeatureCollection", features: f });
  const margines = () => mobil() ? { top: 66, left: 8, right: 8, bottom: innerHeight * .54 + 74 } : { top: 50, right: 80, bottom: 50, left: 470 };
  const odm = (n, [a, b, c]) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, ile = (n, w) => `${fmt(n)}\u00a0${odm(n, w)}`;
  const zl = v => v >= 999.5e6 ? `${fmt(v / 1e9, 1)}\u00a0mld\u00a0zł` : v >= 999500 ? `${fmt(v / 1e6, v < 1e7 ? 1 : 0)}\u00a0mln\u00a0zł` : v >= 1000 ? `${fmt(v / 1000)}\u00a0tys.\u00a0zł` : `${fmt(v)}\u00a0zł`;
  const dzien = s => new Date(s).toLocaleDateString("pl-PL", { day: "numeric", month: "long", ...(new Date(s).getFullYear() > new Date().getFullYear() + 1 && { year: "numeric" }) });
  const koniec = s => new Date(s.length > 10 ? s : s + "T23:59:59"), dni = s => { const a = new Date(koniec(s)), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / 864e5); };
  const termin = s => { const n = dni(s), g = s.length > 10 ? ` do ${koniec(s).toLocaleTimeString("pl-PL", { hour: "numeric", minute: "2-digit" })}` : ""; return n === 0 ? `dziś${g}` : n === 1 ? `jutro${g}` : `${dzien(koniec(s))}, zostało ${ile(n, ["dzień", "dni", "dni"])}`; };

  /* ---------- dane ---------- */
  const js = u => window.DzialkiKod.api(`/api/inwestycje/${u}`);
  const dane = () => czek ||= Promise.all([js("gminy"), window.MunicipalityContext.ready()]).then(([j, k]) => {
    const udz = {}, S = []; for (const c in j.g) { const [w, i] = j.g[c][3][1]; udz[c] = w ? 100 * i / w : null; if (udz[c] != null) S.push(udz[c]); } S.sort((a, b) => a - b);
    return D = { g: j.g, ue: new Set(j.ueGminy), k: new Map(k.map(f => [f.id, f])), udz, S };
  }).catch(e => { czek = null; throw e; });
  const zbior = q => { if (!Z.has(q)) Z.set(q, js(KAT[q].plik).then(j => j.d.map((r, i) => ({ id: q + i, kat: q, ...KAT[q].z(r, j) }))).catch(e => { Z.delete(q); throw e; })); return Z.get(q).then(L => L.filter(x => !x.t || koniec(x.t) > new Date())); };
  /* dotacja jest dla gminy, gdy obejmuje jej województwo albo cały kraj */
  const dlaWoj = (x, w) => x.ob === "Cała Polska" || x.ob === WOJ[w] || /^Interreg/.test(x.ob) || /^Polska Wschodnia/.test(x.ob) && WSCH.includes(w);
  const nalezy = (x, k) => x.kat === "d" ? dlaWoj(x, k.slice(0, 2)) : x.k.includes(k), wWoj = (x, w) => !w || (x.kat === "d" ? dlaWoj(x, w) : x.w ? x.w === w : x.k.some(k => k.startsWith(w)));
  const blad = () => window.DzialkiKod.jest() && app.toast("Serwer z danymi teraz nie odpowiada. Spróbuj później."), nazwa = k => D.g[k][0], podpis = k => `${TYP[D.g[k][1]]}, ${WOJ[k.slice(0, 2)]}`;
  const ramka = k => { let a = 99, b = 99, c = 0, d = 0; for (const p of D.k.get(k)?.polygons || []) for (const [x, y] of p[0]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [[a, b], [c, d]]; };

  /* ---------- mapa ---------- */
  const LAY = ["iv-t", "iv-b", "iv-pk", "iv-dl", "iv-d", "iv-o", "iv-k"], SRC = ["iv-t", "iv-d", "iv-o", "iv-k"];
  const R = m => ["interpolate", ["linear"], ["sqrt", ["get", "n"]], 1, 7 * m, 4, 13 * m, 12, 22 * m, 22, 30 * m];
  function warstwy() {
    if (!on || !D || !map.isStyleLoaded() && !map.style?._loaded) return; const pod = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    const add = (id, o) => { if (!map.getSource(id)) { map.addSource(id, { type: "geojson", data: FC([]), ...o }); app.registerOverlaySource?.(id); } }, lay = (l, b) => { if (!map.getLayer(l.id)) map.addLayer(l, b); };
    add("iv-k", { attribution: "Ministerstwo Finansów; Biuletyn Zamówień Publicznych; MFiPR; BGK; GUGiK", data: FC([...D.k.values()].filter(f => D.g[f.id]).map(f => ({ type: "Feature", properties: { u: D.udz[f.id] ?? -1 }, geometry: { type: "MultiPolygon", coordinates: f.polygons } }))) }); add("iv-o"); add("iv-d"); add("iv-t");
    lay({ id: "iv-k", type: "fill", source: "iv-k", paint: { "fill-color": ["step", ["get", "u"], BRAK, ...KL.flat()], "fill-opacity": .82, "fill-outline-color": ["step", ["zoom"], "rgba(255,255,255,0)", 6, "rgba(255,255,255,.55)"] } }, pod);
    lay({ id: "iv-o", type: "line", source: "iv-o", layout: { "line-join": "round" }, paint: { "line-color": "#254b5d", "line-width": 3.2 } });
    lay({ id: "iv-d", type: "fill", source: "iv-d", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": ["get", "c"], "fill-opacity": .4 } }); lay({ id: "iv-dl", type: "line", source: "iv-d", filter: ["==", ["geometry-type"], "Polygon"], paint: { "line-color": ["get", "c"], "line-width": 2 } });
    lay({ id: "iv-pk", type: "circle", source: "iv-d", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-color": ["get", "c"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 5, 14, 9], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    lay({ id: "iv-b", type: "circle", source: "iv-t", paint: { "circle-color": ["get", "c"], "circle-opacity": .9, "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, R(.4), 6, R(.75), 8.5, R(1)], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
    lay({ id: "iv-t", type: "symbol", source: "iv-t", minzoom: 5.4, filter: [">", ["get", "n"], 1], layout: { "text-field": ["to-string", ["get", "n"]], "text-size": 12.5, "text-font": ["Barlow Semi Condensed Medium"], "text-allow-overlap": true }, paint: { "text-color": "#fff" } });
    rysuj();
  }
  function rysuj() {
    if (!map.getSource("iv-t")) return; const g = W.typ === "gmina" ? W.k : null, lista = W.typ === "lista";
    map.setLayoutProperty("iv-k", "visibility", g || lista ? "none" : "visible"); map.getSource("iv-o").setData(FC(g ? [{ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: D.k.get(g)?.polygons || [] } }] : []));
    const I = new Map(); if (lista) for (const x of naMapie) for (const k of x.k) I.set(k, (I.get(k) || 0) + 1);
    map.getSource("iv-t").setData(FC([...I].filter(([k]) => D.g[k] && wWoj({ k: [k] }, W.woj)).map(([k, n]) => ({ type: "Feature", properties: { k, n, c: KAT[W.kat].c }, geometry: { type: "Point", coordinates: D.g[k][2] } }))));
    map.getSource("iv-d").setData(FC(g ? naMapie.flatMap(x => [x.g && { type: "Feature", properties: { id: x.id, c: KAT[x.kat].c }, geometry: x.g.t ? { type: x.g.t, coordinates: x.g.c } : x.g }, x.p && { type: "Feature", properties: { id: x.id, c: KAT[x.kat].c }, geometry: { type: "Point", coordinates: x.p } }]).filter(Boolean) : []));
  }
  const zdejmij = () => { pop?.remove(); pop = null; for (const i of LAY) if (map.getLayer(i)) map.removeLayer(i); for (const i of SRC) if (map.getSource(i)) map.removeSource(i); };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on && !map.getLayer("iv-k")) warstwy(); }, 200); };
  const POLSKA = [[14.1, 49], [24.2, 54.9]], lec = (r, z) => { map.stop(); map.setPadding({ top: 0, left: 0, right: 0, bottom: 0 }); map.fitBounds(r, { padding: margines(), maxZoom: z || 15.5, duration: ruch() }); };
  function kadr() { if (W.typ === "gmina") return lec(ramka(W.k)); if (!W.woj) return lec(POLSKA); const R = Object.keys(D.g).filter(k => k.startsWith(W.woj)).map(ramka); lec([[Math.min(...R.map(r => r[0][0])), Math.min(...R.map(r => r[0][1]))], [Math.max(...R.map(r => r[1][0])), Math.max(...R.map(r => r[1][1]))]]); }
  function dymek(x) { pop?.remove(); const h = document.createElement("div"); h.className = "iv-pop"; h.innerHTML = `<b>${esc(x.n)}</b><span>${opis(x)}</span>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${x.u}</a>` : ""}`; pop = new maplibregl.Popup({ offset: 10, maxWidth: "290px", closeButton: true }).setLngLat(x.p).setDOMContent(h).addTo(map); }
  function pokazNaMapie(x) { if (mobil()) okno?.ustaw(true); map.flyTo({ center: x.p, zoom: Math.max(map.getZoom(), 15), duration: ruch() }); dymek(x); }
  async function klik(e) {
    try { await dane(); } catch { return blad(); }
    const f = map.getLayer("iv-pk") && map.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ["iv-pk", "iv-d"] })[0], x = f && naMapie.find(q => q.id === f.properties.id); if (x) return dymek(x);
    const b = map.getLayer("iv-b") && map.queryRenderedFeatures(e.point, { layers: ["iv-b"] })[0], k = b?.properties.k || window.MunicipalityContext.local(e.lngLat.lng, e.lngLat.lat);
    if (!D.g[k]) return app.toast("W tym miejscu nie ma gminy."); if (W.typ === "gmina" && W.k === k) return; okno?.ustaw(false); idz({ typ: "gmina", k, kat: W.kat, r: W.r });
  }

  /* ---------- treść ---------- */
  function opis(x) {
    const T = []; if (x.kat === "p") T.push(`<strong>Oferty: ${termin(x.t)}</strong>`, esc(x.op));
    else if (x.kat === "t") T.push(x.t ? `<strong>Termin: ${termin(x.t)}</strong>` : "", esc(x.op));
    else if (x.kat === "n") T.push(x.rok[0] ? `<strong>${zl(x.rok[0])} w 2027 r.</strong>` : x.rok.some(Boolean) ? `<strong>${zl(x.rok.find(Boolean))} w ${2027 + x.rok.findIndex(Boolean)} r.</strong>` : "", x.kw ? `razem ${zl(x.kw)}, lata ${x.lata}` : `lata ${x.lata}`);
    else if (x.kat === "u") T.push(`<strong>${zl(x.kw)}${x.ue ? `, z tego ${zl(x.ue)} z Unii` : ""}</strong>`, `do ${new Date(x.kon).toLocaleDateString("pl-PL", { month: "long", year: "numeric" }).replace(/^(\S+)/, m => DOP[new Date(x.kon).getMonth()] || m)}`);
    else if (x.kat === "m") T.push(`<strong>${[x.msz ? ile(x.msz, ["mieszkanie", "mieszkania", "mieszkań"]) : "", x.kw ? `dopłata ${zl(x.kw)}` : ""].filter(Boolean).join(", ")}</strong>`, [x.op && esc(x.op), x.lata && `${x.lata} r.`].filter(Boolean).join(", "));
    else T.push(x.od && koniec(x.od) > new Date() && dni(x.od) > 0 ? `<strong>Rusza ${dzien(x.od)}, potrwa do ${dzien(x.t)}</strong>` : `<strong>Wnioski: ${termin(x.t)}</strong>`, esc(x.ob === "Cała Polska" ? "cały kraj" : x.ob), esc(x.op));
    return T.filter(Boolean).join("<br>");
  }
  const DOP = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  const wpis = x => `<li><b>${esc(x.n)}</b><small>${opis(x)}</small>${x.uw ? `<small class="uw">${esc(x.uw)}</small>` : ""}${x.url || x.p ? `<div class="iv-a">${x.p ? `<button type="button" data-map="${x.id}">${ic("map-pin")}Na mapie</button>` : ""}${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${x.u}${ic("arrow-up-right")}</a>` : ""}</div>` : ""}</li>`;
  const wpisL = x => x.kat === "d" ? wpis(x) : `<li><button type="button" class="iv-w" data-g="${x.k[0] || ""}" data-ot="${x.id}"><b>${esc(x.n)}</b><small>${x.k.length ? `<strong>${x.k.slice(0, 3).map(k => esc(nazwa(k))).join(", ")}${x.k.length > 3 ? ` i ${ile(x.k.length - 3, ["gmina", "gminy", "gmin"])} więcej` : ""}</strong><br>` : ""}${opis(x)}</small></button></li>`;
  const szukajka = () => `<div class="iv-s"><input type="search" placeholder="Wpisz gminę lub dotknij mapy" aria-label="Nazwa gminy" autocomplete="off"><ul class="iv-l"></ul></div>`;
  const legenda = () => `<div class="iv-kl">Kolor gminy: jaką część wydatków w 2027 r. przeznaczy na inwestycje<div>${KL.map(([a, c], i) => `<span><i style="--c:${c}"></i>${i ? `od ${a}%` : "mniej"}</span>`).join("")}</div></div>`;
  const wstecz = () => `<button type="button" class="iv-ws" data-wstecz>${ic("caret-left")}${stos.length > 1 && stos.at(-1).typ !== "start" ? "Wróć" : "Wszystko w planerze"}</button>`;
  const ZR = `<details class="iv-zr"><summary><span>Skąd te dane</span>${ic("caret-down")}</summary>
<p>Przetargi: Biuletyn Zamówień Publicznych, roboty budowlane ogłoszone od 9 do 30 grudnia 2026 r. Wpis stoi przy gminie, w której siedzibę ma zamawiający. Zmiany i unieważnienia sprawdź w ogłoszeniu. Największych zamówień, ogłaszanych w dzienniku Unii, tu nie ma.</p>
<p>Wydatki gmin: wieloletnie prognozy finansowe, Ministerstwo Finansów, stan na 30 września 2026 r. Budżety uchwalone w grudniu mogą się różnić.</p>
<p>Inwestycje z nazwy: uchwały rad 13 gmin, głównie z grudnia 2026 r. Punkt na mapie to adres albo ulica z nazwy inwestycji, a nie granica budowy.</p>
<p>Tereny: Spółka Restrukturyzacji Kopalń, PKP, strefy ekonomiczne, syndycy i gminy, stan na 30 grudnia 2026 r.</p>
<p>Dotacje: Ministerstwo Funduszy i Polityki Regionalnej oraz strony programów, stan na 30 grudnia 2026 r.</p>
<p>Projekty z Unii: lista projektów 2021–2027, stan na 1 listopada 2026 r. Mieszkania: wykazy Banku Gospodarstwa Krajowego. To przyznane wsparcie, a nie potwierdzenie, że budowa trwa.</p></details>`;

  function glowa(h, p) { $(".iv-g h2").textContent = h; const e = $(".iv-g p"); e.innerHTML = p || ""; e.hidden = !p; }
  function start() {
    const G = Object.values(D.g), L = { p: G.reduce((s, g) => s + g[4][0], 0) };
    glowa("Planer inwestycji", "Sprawdź, co gminy budują, co ogłosiły i skąd wziąć na to pieniądze.");
    $(".iv-t").innerHTML = `${szukajka()}
      <h3>Czego szukasz?</h3>${Object.entries(KAT).map(([q, k]) => `<button type="button" class="iv-r" style="--c:${k.c}" data-kat="${q}"><i>${ic(k.i)}</i><span><b>${k.n}</b><small>${k.o}</small></span><em data-ile="${q}"></em>${ic("caret-right")}</button>`).join("")}
      <button type="button" class="iv-r" style="--c:#306078" data-ranking><i>${ic("chart-bar")}</i><span><b>Kto inwestuje najwięcej</b><small>wszystkie gminy po kolei</small></span>${ic("caret-right")}</button>${legenda()}${ZR}`;
    for (const q in KAT) zbior(q).then(l => { const e = box.querySelector(`[data-ile="${q}"]`); if (e) e.textContent = fmt(l.length); }).catch(() => {});
  }
  const wybor = (id, n, v, L) => `<label>${n}<select data-f="${id}">${L.map(([k, a]) => `<option value="${k}"${k === (v || "") ? " selected" : ""}>${a}</option>`).join("")}</select></label>`;
  const wyborWoj = L => wybor("woj", "Województwo", W.woj, [["", "Cała Polska"], ...WK.filter(k => !L || L.has(k)).map(k => [k, WOJ[k]])]);
  const poSort = (q, L) => q === "p" ? L.sort((a, b) => a.og < b.og ? 1 : a.og > b.og ? -1 : a.t < b.t ? 1 : -1) : q === "t" || q === "d" ? L.sort((a, b) => (a.t || "9") < (b.t || "9") ? -1 : 1) : q === "n" ? L.sort((a, b) => b.rok[0] - a.rok[0] || (b.kw || 0) - (a.kw || 0)) : q === "u" ? L.sort((a, b) => b.kw - a.kw) : L.sort((a, b) => (b.lata || "") < (a.lata || "") ? -1 : (b.lata || "") > (a.lata || "") ? 1 : (b.kw || 0) - (a.kw || 0));
  async function lista(n) {
    const q = KAT[W.kat]; glowa(q.n, q.o[0].toUpperCase() + q.o.slice(1)); $(".iv-t").innerHTML = `${wstecz()}<p class="iv-u">Wczytuję…</p>`;
    let L; try { L = await zbior(W.kat); } catch { return blad(); } if (n !== nr || !on) return;
    const maR = L.some(x => x.r), wo = W.kat === "d" ? null : new Set(L.flatMap(x => x.w || x.k.map(k => k.slice(0, 2)))), S = poSort(W.kat, L.filter(x => wWoj(x, W.woj) && (!W.r || x.r === W.r))); naMapie = S; const ig = new Set(S.flatMap(x => x.k)).size;
    $(".iv-t").innerHTML = `${wstecz()}<div class="${maR ? "iv-2" : "iv-1"}">${wyborWoj(wo)}${maR ? wybor("r", "Rodzaj", W.r, [["", "Wszystkie"], ...Object.entries(RODZ)]) : ""}</div><p class="iv-u">${S.length ? `${ile(S.length, q.wiele)}${ig ? ` w ${ile(ig, ["gminie", "gminach", "gminach"])}. Dotknij wpisu albo kółka na mapie, żeby zobaczyć gminę.` : "."}` : "Nie ma tu nic takiego. Zmień województwo albo rodzaj."}</p><ul class="iv-p">${S.slice(0, W.ile || 25).map(wpisL).join("")}</ul>${S.length > (W.ile || 25) ? `<button type="button" class="iv-b" data-wiecej>Pokaż kolejne</button>` : ""}${S.length ? `<button type="button" class="iv-b" data-csv>Pobierz listę do arkusza</button>` : ""}`;
    warstwy();
  }
  function ranking() {
    const os = W.miara === "os", w = k => os ? D.g[k][3][1][1] * 1000 / D.g[k][5] : D.udz[k], S = Object.keys(D.g).filter(k => (!W.woj || k.startsWith(W.woj)) && D.udz[k] != null && w(k) >= 0).sort((a, b) => w(b) - w(a)), m = w(S[0]) || 1;
    glowa("Kto inwestuje najwięcej", "Plany gmin na 2027 r. według prognoz z września 2026 r."); naMapie = [];
    $(".iv-t").innerHTML = `${wstecz()}<div class="iv-2">${wyborWoj()}${wybor("miara", "Kolejność", W.miara, [["", "% wydatków"], ["os", "zł na osobę"]])}</div><div class="iv-l" style="margin-top:12px">${S.slice(0, W.ile || 25).map((k, i) => `<button type="button" data-g="${k}"><b style="font-weight:600">${i + 1}. ${esc(nazwa(k))}</b><span style="float:right;font-weight:650;color:#254b5d">${os ? zl(w(k)) : `${fmt(w(k))}%`}</span><small>${podpis(k)}, razem ${zl(D.g[k][3][1][1] * 1000)}</small><i style="display:block;height:5px;margin-top:4px;border-radius:3px;background:#5590a1;width:${Math.max(1, w(k) / m * 100)}%"></i></button>`).join("")}</div>${S.length > (W.ile || 25) ? `<button type="button" class="iv-b" data-wiecej>Pokaż kolejne</button>` : ""}${legenda()}`;
    warstwy();
  }
  const ILE = 8;
  async function gmina(n) {
    const k = W.k, g = D.g[k], [wyd, inw] = g[3][1], u = D.udz[k], w = k.slice(0, 2); glowa(g[0], `${podpis(k)}, ${ile(g[5], ["osoba", "osoby", "osób"])}`); naMapie = []; $(".iv-t").innerHTML = `${wstecz()}<p class="iv-u">Wczytuję…</p>`; warstwy();
    const O = {}; let zle = 0; await Promise.all(Object.keys(KAT).map(async q => { try { O[q] = (await zbior(q)).filter(x => nalezy(x, k)); } catch { O[q] = []; zle = 1; } })); if (n !== nr || !on) return; if (zle) blad();
    const wsz = Object.values(O).flat(), maR = new Set(wsz.filter(x => x.kat !== "d").map(x => x.r).filter(Boolean)).size > 1; if (!maR) W.r = ""; for (const q in O) O[q] = poSort(q, O[q].filter(x => !W.r || x.r === W.r)); naMapie = Object.values(O).flat().filter(x => x.p); W.o = O;
    const niz = D.S.filter(v => v < u).length / D.S.length * 100, naj = Math.max(1, ...g[3].map(q => q[1] || 0)), suma = (q, f) => O[q].reduce((s, x) => s + (f(x) || 0), 0);
    const OP = { p: () => `najbliższy termin: ${termin(O.p.map(x => x.t).sort()[0]).split(",")[0]}`, t: () => O.t.some(x => x.ha) ? `razem ${fmt(suma("t", x => x.ha), 1)} ha` : "", n: () => `razem ${zl(suma("n", x => x.rok[0]))} w 2027 r.`, u: () => `o wartości ${zl(suma("u", x => x.kw))}`, m: () => `razem ${zl(suma("m", x => x.kw))} dopłat`, d: () => `${WOJ[w]} i cały kraj` }, NAZ = { ...Object.fromEntries(Object.entries(KAT).map(([q, x]) => [q, x.n])), n: "Zaplanowane inwestycje", d: "Dotacje do wzięcia" };
    const pelne = Object.keys(KAT).filter(q => O[q].length), pierwsza = W.kat && O[W.kat]?.length ? W.kat : pelne[0]; W.ot ||= new Set([pierwsza]);
    const nieMa = [!O.p.length && "otwartych przetargów", !O.t.length && D.ue.has(w) && "terenów na sprzedaż"].filter(Boolean);
    $(".iv-t").innerHTML = `${wstecz()}<div class="iv-m">${inw != null && wyd ? `<strong>${zl(inw * 1000)}</strong><p>tyle gmina chce wydać na inwestycje w 2027 r. To ${fmt(u)}% jej wydatków, ${niz >= 50 ? `więcej niż w ${fmt(niz)}% gmin` : `mniej niż w ${fmt(100 - niz)}% gmin`}.</p><div class="iv-sl">${g[3].map(([, v], i) => v == null ? "" : `<span>${2026 + i}</span><i style="--w:${Math.max(1, v / naj * 100)}%"></i><b>${zl(v * 1000)}</b>`).join("")}</div>` : `<p>Nie ma danych o planowanych wydatkach tej gminy.</p>`}${g[6][1] ? `<p style="margin-top:12px">Z Unii na lata 2021–2027 przypada tu około <b>${zl(g[6][1])}</b>${g[6][0] ? `, w ${ile(g[6][0], ["projekcie", "projektach", "projektach"])}` : ""}.</p>` : ""}</div>
      ${maR ? `<div class="iv-1">${wybor("r", "Pokaż tylko", W.r, [["", "Wszystko"], ...Object.entries(RODZ)])}</div>` : ""}<div class="iv-k">${pelne.map(q => `<details data-q="${q}" style="--c:${KAT[q].c}"${W.ot.has(q) ? " open" : ""}><summary><i>${ic(KAT[q].i)}</i><span>${NAZ[q]}<small>${OP[q]()}</small></span><em>${O[q].length}</em>${ic("caret-down")}</summary><div></div></details>`).join("")}</div>
      ${nieMa.length ? `<p class="iv-u">Nie ma tu teraz ${nieMa.join(" ani ")}.</p>` : ""}${O.n.length || W.r ? "" : `<p class="iv-u">Nazwy inwestycji tej gminy są w załączniku do jej wieloletniej prognozy finansowej, w Biuletynie Informacji Publicznej gminy.</p>`}
      <h3>Co dalej z tą gminą</h3><button type="button" class="iv-b gl" data-karta>Otwórz kartę gminy</button><div class="iv-3"><button type="button" class="iv-b" data-energia>${ic("solar-panel")}Planer energii</button><button type="button" class="iv-b" data-biogaz-tu>${ic("pitchfork")}Biogazownia</button><button type="button" class="iv-b" data-link>${ic("link")}Skopiuj link</button><button type="button" class="iv-b" data-csv>${ic("file-text")}Do arkusza</button></div>
      ${g[7].length ? `<h3>Sąsiednie gminy</h3><div class="iv-c">${g[7].map(s => `<button type="button" data-g="${s}">${esc(nazwa(s))}</button>`).join("")}</div>` : ""}${ZR}`;
    box.querySelectorAll(".iv-k details").forEach(d => { if (d.open) wypelnij(d); d.addEventListener("toggle", () => { const q = d.dataset.q; d.open ? W.ot.add(q) : W.ot.delete(q); if (d.open) wypelnij(d); }); });
    warstwy(); if (W.cel) { const x = naMapie.find(q => q.id === W.cel); const c = W.cel; W.cel = null; const li = W.o[c[0]]?.findIndex(q => q.id === c); if (li >= 0) { const d = $(`details[data-q="${c[0]}"]`); if (d) { d.dataset.ile = Math.max(ILE, li + 1); wypelnij(d, true); const e = d.querySelectorAll("li")[li]; e && box.scrollTo({ top: e.offsetTop - 70 }); } } if (x) { map.once("moveend", () => { if (on && n === nr) dymek(x); }); } }
  }
  function wypelnij(d, od) { const q = d.dataset.q, L = W.o[q], i = +d.dataset.ile || ILE, e = d.querySelector("div"); if (e.innerHTML && !od) return; e.innerHTML = `<ul class="iv-p">${L.slice(0, i).map(wpis).join("")}</ul>${L.length > i ? `<button type="button" class="iv-b" style="margin:0 0 12px" data-dalej>Pokaż kolejne (${L.length - i})</button>` : ""}`; }

  /* ---------- przejścia ---------- */
  function pokaz(lot = true) { const n = ++nr; pop?.remove(); box.scrollTop = 0; if (lot) kadr(); return W.typ === "gmina" ? gmina(n) : W.typ === "lista" ? lista(n) : (W.typ === "ranking" ? ranking() : (naMapie = [], start()), warstwy()); }
  function idz(cel) {
    if (W.typ === "gmina" && cel.typ === "gmina") cel.kat ||= W.kat; if (stos.length > 20) stos.splice(1, 1); stos.push(W); W = cel; window.UIHistory?.open("inwest-2", cofnij); return pokaz();
  }
  function cofnij() { if (!on || !stos.length) return; W = stos.pop(); if (W.typ !== "start" && stos.length) setTimeout(() => on && window.UIHistory?.open("inwest-2", cofnij)); pokaz(); }
  const wroc = () => { if (window.UIHistory?.current() === "inwest-2") history.back(); else cofnij(); };
  const prosto = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  function szukaj(v) {
    const l = $(".iv-l"), q = prosto(v.trim()); if (q.length < 2) { l.innerHTML = ""; return; } const A = []; for (const k in D.g) { const p = prosto(D.g[k][0]).indexOf(q); if (p >= 0) A.push([p ? 1 : 0, -D.g[k][5], k]); } A.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    l.innerHTML = A.slice(0, 6).map(([, , k]) => `<li><button type="button" data-g="${k}">${esc(nazwa(k))}<small>${podpis(k)}</small></button></li>`).join("") || `<li class="iv-u">Nie ma takiej gminy.</li>`;
  }
  const adres = () => `${location.origin}${location.pathname}?inwestycje=${W.typ === "gmina" ? W.k : W.typ === "lista" ? [KAT[W.kat].s, W.woj, W.r].join(",").replace(/,+$/, "") : W.typ === "ranking" ? "ranking" : "1"}`;
  function csv() {
    const L = W.typ === "gmina" ? Object.values(W.o).flat() : naMapie, c = v => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+@-]/, "'$&")}"`;
    const T = [["Co", "Gmina", "Kod gminy", "Nazwa", "Kto albo gdzie", "Rodzaj", "Termin lub koniec", "Kwota zł", "Adres"], ...L.map(x => [KAT[x.kat].n, x.k.map(nazwa).join(", ") || x.ob, x.k.join(", "), x.n, x.op, RODZ[x.r], (x.t || x.kon || x.lata || "").slice(0, 10), x.kw, x.url])];
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["\ufeff" + T.map(r => r.map(c).join(";")).join("\r\n")], { type: "text/csv" })), download: `inwestycje-${W.typ === "gmina" ? prosto(nazwa(W.k)).replace(/\W+/g, "-") : KAT[W.kat].s}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
  }
  function zbuduj() {
    box = document.createElement("section"); box.className = "iv"; box.hidden = true; box.setAttribute("aria-label", "Planer inwestycji");
    box.innerHTML = `<div class="iv-g"><div><h2></h2><p></p></div><button type="button" class="iv-x" aria-label="Zamknij planer">${ic("x")}</button></div><div class="iv-t"></div>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".iv-x"));
    box.addEventListener("input", e => { if (e.target.type === "search") szukaj(e.target.value); });
    box.addEventListener("change", e => { const f = e.target.dataset.f; if (!f) return; W[f] = e.target.value; W.ile = 0; if (W.typ === "gmina") W.ot = null; pokaz(f === "woj"); });
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (b.matches(".iv-x")) close(); else if ("wstecz" in d) wroc(); else if (d.g) idz({ typ: "gmina", k: d.g, kat: d.ot?.[0], cel: d.ot, r: W.typ === "lista" ? W.r : "" }); else if ("ot" in d) app.toast("Nie wiemy, w której gminie jest ten zamawiający. Szczegóły są w ogłoszeniu.");
      else if (d.kat) idz({ typ: "lista", kat: d.kat }); else if ("ranking" in d) idz({ typ: "ranking" }); else if ("wiecej" in d) { const y = box.scrollTop; W.ile = (W.ile || 25) + 25; Promise.resolve(pokaz(false)).then(() => { box.scrollTop = y; }); }
      else if ("dalej" in d) { const q = b.closest("details"); q.dataset.ile = (+q.dataset.ile || ILE) + 20; wypelnij(q, true); } else if (d.map) { const x = naMapie.find(q => q.id === d.map); if (x) pokazNaMapie(x); }
      else if ("karta" in d) { const k = W.k; close(false); app.showGmina?.(); window.PLOTS_GMINY?.select(k, true); if (mobil()) app.snap?.("half"); } else if ("energia" in d) { const k = W.k; close(false); window.AtlasEnergia?.({ adres: k }); } else if ("biogazTu" in d) { const p = D.g[W.k][2]; close(false); window.AtlasBiogaz?.({ pt: p, r: 15 }); }
      else if ("link" in d) { const u = adres(); (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast("Link skopiowany"), () => prompt("Skopiuj link:", u)); } else if ("csv" in d) csv();
    });
  }
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open") && !document.querySelector("dialog[open]")) { e.stopPropagation(); stos.length ? wroc() : close(); } };
  const przelacz = (i, v) => { const el = document.getElementById(i); if (el && el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
  /* kod wygasł: dane znikają także z pamięci strony */
  document.addEventListener("plots:dzialki", e => { if (e.detail?.jest) return; Z.clear(); czek = null; if (on) { close(); app.toast("Kod wygasł. Planer otworzy nowy kod."); } D = null; });
  function zAdresu(s) {
    const [a, woj, r] = String(s || "").split(","); if (D.g[a]) return { typ: "gmina", k: a }; if (a === "ranking") return { typ: "ranking" };
    const q = Object.keys(KAT).find(x => KAT[x].s === a); return q ? { typ: "lista", kat: q, woj: WOJ[woj] ? woj : "", r: RODZ[r] ? r : "" } : null;
  }
  async function open(o = {}) {
    if (on) { const c = D && zAdresu(o.adres); if (c) idz(c); return; } on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false); window.NazwyMapa?.close(false); window.Biogaz?.close(false); window.EnergiaPlan?.close(false); app.closeLayers?.();
    bylo = { c: map.getCenter(), z: map.getZoom() }; schowane = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(i => i && !/^(lyr|poi)/.test(i)); for (const i of schowane) przelacz(i, false);
    document.body.classList.add("energia-on", "inwest-on"); box.hidden = false; okno?.ustaw(false); W = { typ: "start" }; stos = []; glowa("Planer inwestycji", ""); $(".iv-t").innerHTML = `<p class="iv-u">Wczytuję…</p>`;
    window.UIHistory?.open("inwestycje", () => close(true)); map.on("click", klik); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    try { await dane(); } catch { blad(); return close(); } if (!on) return; const c = zAdresu(o.adres); if (c) return idz(c); pokaz();
  }
  function close(cofnijMape = true) {
    if (!on) return; on = false; nr++; window.UIHistory?.dismiss("inwest-2"); window.UIHistory?.dismiss("inwestycje"); document.body.classList.remove("energia-on", "inwest-on"); box.hidden = true; map.off("click", klik); map.off("styledata", styl); removeEventListener("keydown", klaw, true); zdejmij();
    for (const i of schowane) przelacz(i, true); schowane = []; if (cofnijMape && bylo) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: ruch() });
  }
  return { open, close, isOpen: () => on, stan: () => ({ ...W, ile: naMapie.length, adres: adres() }) };
})();
