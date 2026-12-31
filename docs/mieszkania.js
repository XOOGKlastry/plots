/* Mieszkania i domy: gdzie gmina może zbudować bloki i domy. Krok po kroku: strefy mieszkaniowe planu ogólnego, to, co trzeba od nich odjąć, wolna ziemia
   i miejsca na działkach gminnych ze szkicem budynków, liczbą mieszkań, planem i odległością do szkoły. Wynik zapisuje się jako PDF.
   Otwiera go window.AtlasMieszkania, [data-mieszkania="kod gminy"] albo adres ?mieszkania=kod. Dane (działki, własność) wydaje serwer po kodzie dziennym,
   adresy mieszkania i mieszkania/<kod>. Liczy je osobny program, dlatego nie ma ich w repozytorium. */
window.Mieszkania = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  const STR = { SW: ["Bloki", "#d6336c"], SJ: ["Domy", "#e8890c"], SZ: ["Zagrody", "#a07a3b"] }, KB = "#d6336c", KD = "#e8890c";
  /* co odejmujemy: nazwa, opis, kolor na mapie */
  const OGR = {
    zab: ["Zabudowane działki", "Budynki z pasem 8 m i działki, na których już coś stoi.", "#c2410c"],
    drogi: ["Drogi i kolej", "Jezdnie z pasem od 6 do 30 m, zależnie od drogi, place i 30 m od torów.", "#5c6670"],
    ziel: ["Szkoły, parki i place zabaw", "Także boiska, parkingi, garaże, ogródki działkowe, szpitale i cmentarze z pasem 50 m.", "#5c9e4a"],
    las: ["Lasy", "Las i pas 12 m, żeby ogień nie przeszedł na budynki.", "#2b7a3d"],
    woda: ["Woda i tereny zalewowe", "Rzeki, potoki i stawy z pasem 15 m, 50 m od wałów i tereny, które zalewa powódź zdarzająca się raz na 100 lat.", "#1971c2"],
    przyr: ["Chroniona przyroda", "Parki narodowe, rezerwaty, Natura 2000 i użytki ekologiczne.", "#6741d9"],
    linie: ["Linie wysokiego napięcia", "Pas 20 m po obu stronach linii.", "#495057"]
  };
  const CZYJE = [[["g"], "gmina", "#d9480f"], [["s", "u"], "spółki gminne i użytkowanie wieczyste", "#f08c4b"], [["p", "w"], "państwo i województwo", "#1971c2"], [["o"], "osoby prywatne", "#8a94a0"], [["f", "i"], "firmy, spółdzielnie, kościoły", "#5c6670"], [[""], "nie wiadomo", "#cfd5da"]];
  const WIE = [["Małe", 40], ["Zwykłe", 55], ["Duże", 70]];
  const css = `
body.mieszkania-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab){display:none!important}
.mz[hidden],.mz [hidden]{display:none!important}
.mz{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:420px;max-height:calc(100dvh - 98px);display:flex;flex-direction:column;box-sizing:border-box;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 8px 30px rgba(20,30,40,.18);font:15px/1.45 var(--ui);overflow:hidden}
.mz :is(button,input){font:inherit;color:inherit}.mz button{cursor:pointer;touch-action:manipulation}.mz svg{fill:currentColor}
.mz-g{display:flex;align-items:flex-start;gap:10px;padding:16px 18px 0}.mz-g>div{flex:1;min-width:0}.mz h2{margin:0;font-size:22px;line-height:1.15;letter-spacing:-.02em}.mz-g p{margin:3px 0 0;color:#565b66;font-size:14px}
.mz-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.mz-x svg{width:18px;height:18px}
.mz-t{flex:1;min-height:0;overflow:auto;padding:12px 18px 16px;overscroll-behavior:contain;scrollbar-width:thin}
.mz h3{margin:4px 0 0;font-size:20px;line-height:1.2;letter-spacing:-.015em}.mz h4{margin:18px 0 4px;font-size:15.5px;font-weight:650;letter-spacing:0;text-transform:none;color:#1b1e24}
.mz-t p{margin:7px 0 0;color:#3d434c}.mz-t p.ma{font-size:13.5px;color:#565b66}
.mz-l{margin-top:12px}.mz-l strong{display:block;font-size:34px;line-height:1.05;letter-spacing:-.025em;color:var(--c);font-variant-numeric:tabular-nums}.mz-l span{font-size:14px;color:#565b66}
.mz-pas{display:flex;height:12px;margin-top:9px;border-radius:6px;overflow:hidden;background:#dfe4e8}.mz-pas i{display:block;height:100%}
.mz-f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.mz-f>div{padding:9px 12px;border-radius:13px;background:#f1f4f5}.mz-f b{display:block;font-size:20px;line-height:1.15;letter-spacing:-.015em}.mz-f small{color:#565b66;font-size:13px;line-height:1.3;display:block}
.mz dl{display:grid;grid-template-columns:minmax(0,auto) auto;gap:7px 14px;margin:14px 0 0;font-size:14px}.mz dt{color:#565b66}.mz dd{margin:0;text-align:right;font-weight:600;overflow-wrap:break-word}
.mz-u{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;margin-top:12px;padding:4px;border-radius:14px;background:#eef1f3}.mz-u button{min-height:44px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;line-height:1.15;color:#4a515c}.mz-u button[aria-pressed=true]{background:#306078;color:#fff}
.mz-r{display:block;width:100%;margin:0;padding:0;list-style:none}.mz-r button{display:flex;align-items:center;gap:11px;width:100%;min-height:52px;margin-top:6px;padding:8px 12px;border:0;border-radius:13px;background:#f1f4f5;text-align:left}.mz-r button:hover{background:#e6ebee}.mz-r span{flex:1;min-width:0}.mz-r b{display:block;font-weight:650;line-height:1.25}.mz-r small{color:#565b66;font-size:13px;line-height:1.3;display:block}.mz-r svg{flex:none;width:22px;height:22px;color:var(--c,#306078)}
.mz-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;margin-top:10px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important;color:inherit;box-sizing:border-box}.mz-b svg{width:18px;height:18px}.mz-b.gl{background:#306078;color:#fff}
.mz-s input{width:100%;box-sizing:border-box;min-height:46px;margin-top:12px;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;font-size:16px}
.mz-n{position:relative;display:grid;grid-template-columns:auto auto 1fr auto;gap:8px;align-items:center;padding:12px 18px 14px;border-top:1px solid #e6eaed}.mz-n button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:46px;height:46px;padding:0;border:0;border-radius:14px;background:#eef1f3;font-weight:650}.mz-n svg{width:20px;height:20px}.mz-n .e{justify-self:start;padding:0 14px}.mz-n .d{padding:0 16px;background:#306078;color:#fff}
.mz-n>i{position:absolute;left:0;top:-1px;height:3px;width:100%;transform-origin:0 0;transform:scaleX(0);background:#306078}
.mz-lg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:12px;font-size:13px;color:#3d434c}.mz-lg span{display:inline-flex;align-items:center;gap:6px}.mz-lg i{width:14px;height:14px;border-radius:4px;background:var(--c)}
.mz details{margin-top:14px;font-size:13.5px;color:#565b66}.mz summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:650;color:#3d434c}.mz details p{font-size:13.5px;color:#565b66}.mz a{color:#254b5d;font-weight:650}
.mz-tb{width:100%;margin-top:6px;border-collapse:collapse;font-size:14px}.mz-tb :is(td,th){padding:7px 0 7px 8px;border-top:1px solid #e6eaed;text-align:right;white-space:nowrap}.mz-tb :is(td,th):first-child{padding-left:0;text-align:left;color:#565b66}.mz-tb th{border:0;font-weight:600;font-size:13px;color:#565b66}
.mz :is(button,input,a,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
@media(max-width:767px){.mz{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:51dvh;border-radius:18px}.mz-g{align-items:center;padding:10px 14px 0}.mz h2{font-size:18px}.mz-g p{font-size:13px}.mz-t{padding:8px 14px 12px}.mz h3{font-size:18px}.mz-l{margin-top:7px}.mz-l strong{font-size:28px}.mz-n{padding:8px 14px 10px;gap:6px}}
html:not(.no-anim):not(.bez-ruchu) .mz:not([hidden]){animation:mz .3s cubic-bezier(.2,1,.4,1)}@keyframes mz{from{opacity:0;transform:translateY(12px)}}
@media(prefers-reduced-motion:reduce){.mz{animation:none!important}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  let box = null, okno = null, on = false, L = null, D = null, S = [], nr = -1, graj = false, klatka = 0, bylo = null, schowane = [], wejscie = 0, wie = 1, skladam = false;
  const bezRuchu = () => document.documentElement.classList.contains("bez-ruchu") || document.documentElement.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches, mobil = () => innerWidth < 768;
  const F = (geometry, properties = {}) => ({ type: "Feature", properties, geometry }), FC = f => ({ type: "FeatureCollection", features: f.filter(q => q?.geometry) });
  const odm = (n, [a, b, c]) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, ile = (n, w) => `${fmt(n)}\u00a0${odm(n, w)}`, MIE = ["mieszkanie", "mieszkania", "mieszkań"], DOM = ["dom", "domy", "domów"], MSC = ["miejsce", "miejsca", "miejsc"], BLO = ["blok", "bloki", "bloków"];
  const ha = v => `${fmt(v, v < 10 ? 2 : v < 100 ? 1 : 0)}\u00a0ha`, met = v => v >= 1000 ? `${fmt(v / 1000, 1)}\u00a0km` : `${fmt(v < 100 ? v : Math.round(v / 10) * 10)}\u00a0m`;
  const js = u => window.DzialkiKod.api("/api/" + u), lista = async () => L ||= await js("mieszkania");
  const dl = T => `<dl>${T.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`, kafle = T => `<div class="mz-f">${T.map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`).join("")}</div>`;
  const pol = g => !g ? [] : g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [], rama = gg => { let a = 99, b = 99, c = 0, d = 0; for (const g of gg) for (const p of pol(g)) for (const [x, y] of p[0]) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [[a, b], [c, d]]; };
  const liczba = s => s.t === "b" ? s.n[wie] : s.n, coT = s => s.t === "b" ? ile(liczba(s), MIE) : ile(s.n, DOM), kol = s => s.t === "b" ? KB : KD;
  /* szkic: tyle bloków, ile potrzeba na wybraną wielkość mieszkań; dla domów także granice działek */
  const szkic = s => [...(s.dz || []).map(g => F(g, { c: "#fff", o: .15 })), ...(s.t === "b" ? s.b.slice(0, s.bu[wie]) : s.b).map(r => F({ type: "Polygon", coordinates: [r] }, { c: kol(s), o: .95 }))];

  /* ---------- mapa ---------- */
  const FOTO = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTOFOTOMAPA&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=EPSG:3857&TILEMATRIX=EPSG:3857:{z}&TILEROW={y}&TILECOL={x}";
  const LAY = ["mz-pl", "mz-p", "mz-kr", "mz-sl", "mz-s", "mz-gr", "mz-o", "mz-st", "mz-foto"], SRC = ["mz-p", "mz-k", "mz-s", "mz-gr", "mz-o", "mz-st", "mz-foto"];
  const zdejmij = () => { for (const i of LAY) if (map.getLayer(i)) map.removeLayer(i); for (const i of SRC) if (map.getSource(i)) map.removeSource(i); };
  function warstwy() {
    if (map.getSource("mz-s") || !on) return; const pod = map.getStyle().layers.find(l => l.type === "symbol")?.id, W = (o, nad) => map.addLayer(o, nad ? undefined : pod);
    map.addSource("mz-foto", { type: "raster", tileSize: 256, maxzoom: 19, minzoom: 12, attribution: "© GUGiK geoportal.gov.pl", tiles: [FOTO] }); app.registerOverlaySource?.("mz-foto");
    for (const [i, a] of [["mz-st", "Plany ogólne gmin © GUGiK"], ["mz-o", "BDOT10k © GUGiK, © OpenStreetMap"], ["mz-gr"], ["mz-s", "EGiB: starostwa powiatowe"], ["mz-p"], ["mz-k"]]) { map.addSource(i, { type: "geojson", data: FC([]), ...(a && { attribution: a }) }); app.registerOverlaySource?.(i); }
    W({ id: "mz-foto", type: "raster", source: "mz-foto", minzoom: 12, layout: { visibility: "none" }, paint: { "raster-fade-duration": 200 } });
    W({ id: "mz-st", type: "fill", source: "mz-st", paint: { "fill-color": ["get", "c"], "fill-opacity": ["get", "o"], "fill-antialias": false } });
    W({ id: "mz-o", type: "fill", source: "mz-o", paint: { "fill-color": ["get", "c"], "fill-opacity": ["get", "o"], "fill-antialias": false } });
    W({ id: "mz-gr", type: "line", source: "mz-gr", paint: { "line-color": "#254b5d", "line-width": 2.6 } });
    W({ id: "mz-s", type: "fill", source: "mz-s", paint: { "fill-color": ["get", "c"], "fill-opacity": .22 } });
    W({ id: "mz-sl", type: "line", source: "mz-s", paint: { "line-color": "#fff", "line-width": 3 } });
    W({ id: "mz-p", type: "fill", source: "mz-p", paint: { "fill-color": ["get", "c"], "fill-opacity": ["get", "o"] } });
    W({ id: "mz-pl", type: "line", source: "mz-p", paint: { "line-color": "#fff", "line-width": 1.2 } });
    W({ id: "mz-kr", type: "circle", source: "mz-k", paint: { "circle-color": ["get", "c"], "circle-radius": 7, "circle-stroke-color": "#fff", "circle-stroke-width": 2.5 } }, true);
  }
  const daj = (id, f) => map.getSource(id)?.setData(FC(f));
  function rysuj(m, lot = true) {
    warstwy(); if (!map.getSource("mz-s")) return; daj("mz-gr", [F(D.obr)]); daj("mz-st", (m.strefy || []).map(([g, c, o]) => F(g, { c, o }))); daj("mz-o", (m.ogr || []).map(([g, c, o]) => F(g, { c, o }))); daj("mz-s", (m.miejsca || []).map(s => F(s.g, { c: kol(s) }))); daj("mz-p", m.szkic || []);
    daj("mz-k", (m.punkty || []).map(s => F({ type: "Point", coordinates: s.c }, { c: kol(s), id: id(s) }))); map.setLayoutProperty("mz-foto", "visibility", m.foto ? "visible" : "none"); if (!lot) return;
    const pd = mobil() ? { top: 60, left: 14, right: 14, bottom: Math.min(box.offsetHeight || 300, innerHeight * .51) + 86 } : { top: 60, right: 90, bottom: 60, left: 480 }; map.stop(); map.setPadding({ top: 0, left: 0, right: 0, bottom: 0 }); map.fitBounds(rama(m.lec || [D.obr]), { padding: pd, maxZoom: 17.6, duration: bezRuchu() ? 0 : 1100 });
  }

  /* ---------- treść kroków ---------- */
  /* w dużej gminie strefy to małe plamki, więc po pierwszym kroku pokazujemy z bliska okolicę, w której jest większość miejsc */
  const blisko = () => { const C = D.gm.map(s => s.c); if (D.pocz > D.gmina * .1 || C.length < 4) return null; const q = i => { const A = C.map(c => c[i]).sort((a, b) => a - b), a = A[Math.floor(A.length * .15)], b = A[Math.ceil(A.length * .85) - 1], m = Math.max(0, (i ? .03 : .05) - (b - a)) / 2 + .004; return [a - m, b + m]; }, [a, c] = q(0), [b, d] = q(1); return [{ type: "Polygon", coordinates: [[[a, b], [c, b], [c, d], [a, d], [a, b]]] }]; };
  const miejsca = () => D.gm, id = s => s.t + miejsca().filter(q => q.t === s.t).indexOf(s), stref = () => Object.keys(STR).filter(k => D.plan.ha[k]).map(k => [D.strefy[k], STR[k][1], .5]);
  const suma = () => { const g = D.gr || {}; return { m: g.m?.[wie] || 0, d: g.d || 0, n: g.n || 0 }; };
  const wieP = () => `<div class="mz-u" role="group" aria-label="Wielkość mieszkań">${WIE.map(([n, m], i) => `<button type="button" data-wie="${i}" aria-pressed="${i === wie}">${n}<br>${m}\u00a0m²</button>`).join("")}</div>`;
  const planS = () => D.plan.stan === "uchwalony" ? "Plan ogólny obowiązuje." : D.plan.stan === "projekt" ? "To projekt planu ogólnego, strefy mogą się jeszcze zmienić." : "";
  function uwagi(s) {
    const U = []; if (s.ob === "ogr") U.push("Na zdjęciu widać ogródki. Ktoś pewnie dzierżawi tę ziemię od gminy, więc nie liczymy jej w sumie."); if (s.ob === "plan") U.push(`Plan miejscowy przewiduje tu coś innego niż mieszkania: ${esc(s.mp[2])}. Nie liczymy tego miejsca w sumie, bo gmina musiałaby najpierw zmienić plan.`); if (s.ob === "park") U.push("Na zdjęciu widać parking, więc nie liczymy tego miejsca w sumie."); if (s.hal?.length) U.push(`Ruchliwa droga albo tory są ${met(s.hal[0])} stąd. Sprawdź hałas.`);
    const limit = s.mi ? 1500 : 3000; if (s.sp > limit) U.push(`Do szkoły podstawowej jest dalej niż ${met(limit)}. Gmina może tego wymagać w planie ogólnym.`);
    if (s.wod != null && s.wod < 100) U.push(`Woda jest ${met(s.wod)} stąd. Sprawdź, czy grunt nie jest podmokły.`); if (s.ochw) U.push("To obszar chronionego krajobrazu blisko wody. Może tu obowiązywać zakaz budowy."); if (s.dr > 20) U.push("Trzeba dobudować dojazd."); if (s.t === "b" && s.n[wie] > 20) U.push("Przy bloku na ponad 20 mieszkań trzeba zrobić plac zabaw.");
    return U;
  }
  const okolica = s => [s.sp != null && ["Szkoła podstawowa", met(s.sp)], s.pr != null && ["Przedszkole", met(s.pr)], s.st != null && ["Stacja kolejowa", met(s.st)], s.zp > 0 && ["Parki do 1,5 km", ha(s.zp)], ["Droga", s.dr < 15 ? "przy terenie" : met(s.dr)]];
  const strefaT = z => [z.sym && ["Strefa planu", `${z.sym === "SW" ? "bloki" : z.sym === "SJ" ? "domy" : "zagrody"} (${esc(z.ozn || z.sym)})`], z.wys && ["Najwyższy budynek", `${fmt(z.wys, 1)}\u00a0m`], z.bio != null && ["Zieleń co najmniej", `${fmt(z.bio)}%`]];
  const dzialki = s => [s.nd > 1 ? "Działki" : "Działka", s.d.slice(0, 5).map(esc).join("<br>") + (s.nd > 5 ? `<br>i ${ile(s.nd - 5, ["inna", "inne", "innych"])}` : "")];
  const budynki = s => s.t === "b" ? `${ile(s.bu[wie], BLO)}, ${ile(s.k, ["kondygnacja", "kondygnacje", "kondygnacji"])}` : `${ile(s.n, DOM)}, działki po około 800\u00a0m²`;
  const ekranM = s => `${kafle([[coT(s), s.t === "b" ? budynki(s) : "na działkach po około 800\u00a0m²"], [ha(s.ha), "gminnej ziemi"]])}${s.t === "b" ? wieP() : ""}${uwagi(s).map(u => `<p>${u}</p>`).join("")}<h4>W okolicy</h4>${dl(okolica(s))}<h4>Plany</h4>${dl(strefaT(s.z))}<div data-plan="${id(s)}"><p class="ma">Sprawdzam plan miejscowy…</p></div><h4>Ziemia</h4>${dl([dzialki(s), s.uz?.length && ["Grunty", s.uz.map(esc).join(", ")]])}<p class="ma">Obejrzyj teren na zdjęciu i na miejscu. Mogą tam być rury, kable albo plac zabaw, których nie ma w danych.</p>`;
  const planT = P => { const m = P.mpzp; return m.stan === "jest" ? [m.symbol && `<b>${esc(m.symbol)}</b>`, m.opis && esc(m.opis.slice(0, 130)), /^https:/.test(m.url || "") && `<a href="${esc(m.url)}" target="_blank" rel="noopener">Otwórz uchwałę</a>`].filter(Boolean).join("<br>") || "jest" : { rysunek: "jest, symbol sprawdź na rysunku", brak: "nie ma go w krajowej bazie", "brak-uslugi": "gmina nie udostępnia planów", blad: "usługa gminy nie odpowiada" }[m.stan]; };
  const planD = P => P.mpzp.stan === "jest" && P.mpzp.opis ? /mieszka|zagrod/i.test(P.mpzp.opis) ? "Plan miejscowy pozwala tu na mieszkania. Szczegóły sprawdź w uchwale." : "Plan miejscowy nie przewiduje tu mieszkań. Gmina musiałaby go zmienić." : ["jest", "rysunek"].includes(P.mpzp.stan) ? "Obowiązuje tu plan miejscowy. Sprawdź w uchwale, czy pozwala na mieszkania." : P.mpzp.stan === "brak" ? "Bez planu miejscowego potrzebne są warunki zabudowy. Gmina wyda je tylko tam, gdzie plan ogólny pozwala uzupełniać zabudowę." : "Nie wiemy, czy jest tu plan miejscowy. Zapytaj w gminie.";
  const planM = s => window.PLOTS_PLANNING?.odczyt ? window.PLOTS_PLANNING.odczyt(...s.c) : Promise.resolve({ mpzp: { stan: "blad" } });
  const wolneT = () => CZYJE.map(([k, n, c]) => [n, c, k.reduce((s, q) => s + (D.wolne.czyje[q] || 0), 0)]).filter(q => q[2] >= .1);
  const rokT = () => { const R = Object.entries(D.poz || {}).slice(-6); return R.length ? `<table class="mz-tb"><tr><th>Rok</th><th>Domy</th><th>Bloki</th></tr>${R.map(([r, [d, b]]) => `<tr><td>${r}</td><td>${fmt(d)}</td><td>${fmt(b)}</td></tr>`).join("")}</table>` : ""; };
  const metoda = `<details><summary>Jak to liczymy</summary><p>Strefy: plany ogólne gmin z Geoportalu. Budynki, drogi, lasy i wody: BDOT10k (GUGiK). Place zabaw, parkingi i garaże: OpenStreetMap. Działki i własność: starostwa, bez nazwisk. Szkoły i przedszkola: rejestr RSPO.</p><p>Liczbę mieszkań ograniczają wysokość, intensywność i zieleń z planu, a także miejsce na bloki i parking. Gdy plan ogólny nie podaje liczb, przyjmujemy 12 m wysokości, intensywność 0,8 i 30% zieleni. Na mieszkanie liczymy 1,2 miejsca do parkowania.</p><p>Odległości do szkół i parków mierzymy w linii prostej, więc droga pieszo jest dłuższa. Pasy 8 m od budynków i 15 m od wody to nasze założenia, a nie przepisy.</p><p>To szkic do rozmowy, a nie projekt. Nie znamy sieci w ziemi, nośności gruntu ani umów dzierżawy.</p></details>`;
  function kroki() {
    const O = [], dod = (t, h, m, x = {}) => O.push({ t, h, m, s: 7, ...x }), K = D.kroki.filter(o => o.ha > 0), M = miejsca();
    if (D.pocz > 0) dod("Gdzie plan pozwala mieszkać", () => `<div class="mz-l" style="--c:${KB}"><strong>${fmt(D.pocz)}\u00a0ha</strong><span>to strefy mieszkaniowe, ${fmt(D.pocz / D.gmina * 100)}% gminy</span></div>${dl(Object.keys(STR).filter(k => D.plan.ha[k]).map(k => [STR[k][0], ha(D.plan.ha[k])]))}<p>${planS()}</p><div class="mz-lg">${Object.keys(STR).filter(k => D.plan.ha[k]).map(k => `<span style="--c:${STR[k][1]}"><i></i>${STR[k][0]}</span>`).join("")}</div>`, () => ({ strefy: stref() }));
    K.forEach((o, i) => dod(OGR[o.t][0], () => `<p>${OGR[o.t][1]}</p><div class="mz-l" style="--c:${OGR[o.t][2]}"><strong>${fmt(o.zost)}\u00a0ha</strong><span>zostaje z ${fmt(D.pocz)} ha</span></div><div class="mz-pas"><i style="width:${o.zost / D.pocz * 100}%;background:#6aa84f"></i></div>`, () => ({ strefy: stref().map(q => [q[0], q[1], .25]), ogr: K.slice(0, i + 1).map((q, j) => [q.g, j === i ? OGR[q.t][2] : "#5c6670", j === i ? .75 : .45]), lec: blisko() }), { s: 5 }));
    dod("Tyle ziemi jest wolne", () => { const T = wolneT(), s = T.reduce((a, q) => a + q[2], 0) || 1; return `<div class="mz-l" style="--c:#2b7a3d"><strong>${ha(D.wolne.ha)}</strong><span>można jeszcze zabudować</span></div><div class="mz-pas">${T.map(q => `<i style="width:${q[2] / s * 100}%;background:${q[1]}"></i>`).join("")}</div><h4>Czyja to ziemia</h4>${dl(T.map(q => [q[0], ha(q[2])]))}<p class="ma">Liczymy też wąskie skrawki, na których nic nie stanie. Miejsca na budowę pokazujemy osobno.</p>`; }, () => ({ ogr: [[D.wolne.g, "#2b7a3d", .7]], lec: blisko() }));
    if (M.length) dod("Miejsca na gminnej ziemi", () => { const q = suma(); return `${kafle([[ile(q.m, MIE), "w blokach"], [ile(q.d, DOM), "na osobnych działkach"]])}${wieP()}<p>${q.n + (D.gr.ob || 0) > M.length ? `Miejsc jest ${fmt(q.n)}. Dalej pokazujemy ${fmt(M.length)} najlepszych.` : "Najwyżej są miejsca blisko szkoły, przedszkola, stacji i drogi."}${D.gr.poza?.[0] ? ` Pominęliśmy zieleń między blokami i ogrody przy szkołach: ${ha(D.gr.poza[1])}.` : ""}</p>${M.some(s => s.mp?.[0] === "jest" && !s.mp[2] && !s.ob) ? "<p>Są tu plany miejscowe, ale krajowa baza nie podaje, co dopuszczają. Sprawdź uchwały, bo liczba mieszkań może być mniejsza.</p>" : ""}<ul class="mz-r">${M.map(s => `<li><button type="button" data-m="${id(s)}" style="--c:${kol(s)}">${ic(s.t === "b" ? "buildings" : "house-line")}<span><b>${coT(s)}</b><small>${ha(s.ha)}${s.sp != null ? `, szkoła ${met(s.sp)} stąd` : ""}${s.ob === "ogr" ? ", dziś ogródki" : s.ob === "park" ? ", dziś parking" : s.ob === "plan" ? ", plan na to nie pozwala" : ""}</small></span></button></li>`).join("")}</ul>`; }, () => ({ punkty: M, miejsca: M }), { s: 9, lista: true });
    else dod("Na gminnej ziemi nie ma miejsca", () => `<p>${D.znane < .5 ? "Starostwo nie podaje, czyje są działki w tej gminie." : "Po odjęciu ograniczeń nie zostaje żadna gminna działka, na której zmieści się dom albo blok."}</p>`, () => ({ ogr: [[D.wolne.g, "#2b7a3d", .7]] }));
    M.forEach((s, i) => dod(`${s.t === "b" ? "Bloki" : "Domy"}: miejsce ${+id(s).slice(1) + 1}`, () => ekranM(s), () => ({ foto: 1, miejsca: [s], szkic: szkic(s), lec: [s.g] }), { id: id(s), s: 9 }));
    const c = D.cen?.[0]; dod("Co się tu buduje i ile kosztuje ziemia", () => `${rokT() ? `<h4 style="margin-top:8px">Pozwolenia na budowę</h4>${rokT()}` : "<p>Nie mamy danych o pozwoleniach w tej gminie.</p>"}${c ? `<h4>Ceny działek</h4>${kafle([[`${fmt(c[0])}\u00a0zł za m²`, "połowa działek sprzedała się taniej"], [`${fmt(c[1])} do ${fmt(c[2])}\u00a0zł`, "w tych granicach mieści się połowa sprzedaży"]])}<p class="ma">Ceny z aktów notarialnych od 2024 r., małe działki bez budynków, ${ile(c[3], ["sprzedaż", "sprzedaże", "sprzedaży"])}. Domy i bloki policzone według pozwoleń z rejestru GUNB.</p>` : ""}`, () => ({ strefy: stref() }));
    return O;
  }

  /* ---------- sterowanie ---------- */
  const glowa = (a, b) => { $("h2").textContent = a; $(".mz-g p").textContent = b; $(".mz-g p").hidden = !b; }, prosto = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  const wiersze = K => K.map(k => `<li><button type="button" data-g="${k}"><span><b>${esc(L[k][0])}</b><small>${ile(L[k][2], MIE)} i ${ile(L[k][3], DOM)}</small></span></button></li>`).join("");
  function szukaj(v) { const q = prosto(v.trim()), K = Object.keys(L).filter(k => !q || prosto(L[k][0]).includes(q)).sort((a, b) => L[b][2] - L[a][2]).slice(0, 12); $("[data-lista]").innerHTML = wiersze(K) || "<li><p>Tej gminy jeszcze nie policzyliśmy.</p></li>"; }
  function start() {
    nr = -1; stop(); $(".mz-n").hidden = true; const t = $(".mz-t"); t.scrollTop = 0;
    if (!D) { zdejmij(); glowa("Mieszkania i domy", ""); t.innerHTML = `<p style="margin-top:0">Pokażemy krok po kroku, gdzie gmina ma wolną ziemię pod bloki i domy.</p><div class="mz-s"><input type="search" placeholder="Wpisz gminę" aria-label="Nazwa gminy" autocomplete="off"></div><ul class="mz-r" data-lista></ul>`; szukaj(""); return; }
    const q = suma(); glowa(D.n, "Mieszkania i domy"); t.innerHTML = `${miejsca().length ? kafle([[ile(q.m, MIE), "zmieści się w blokach na gminnej ziemi"], [ile(q.d, DOM), "na osobnych działkach gminy"]]) : `<p style="margin-top:0">Na gminnej ziemi nie znaleźliśmy miejsca na bloki ani domy.</p>`}<p>${planS() || "W krajowej bazie nie ma planu ogólnego tej gminy."}</p><button type="button" class="mz-b gl" data-od="0">${ic("play")}Obejrzyj po kolei</button>${miejsca().length ? `<button type="button" class="mz-b" data-miejsca>${ic("map-pin")}Przejdź do miejsc</button>` : ""}<button type="button" class="mz-b" data-pdf>${ic("file-text")}PDF o całej gminie</button><button type="button" class="mz-b" data-inna>${ic("magnifying-glass")}Inna gmina</button>${metoda}`;
    rysuj({ strefy: stref(), punkty: miejsca() });
  }
  function krok(i, { lot = true, zost = false } = {}) {
    if (i < 0) return start(); if (i >= S.length) return; nr = i; const s = S[i], t = $(".mz-t"), y = t.scrollTop; glowa(D.n, `${i + 1} z ${S.length}`); $(".mz-n").hidden = false; t.innerHTML = `<h3>${s.t}</h3>${s.h()}`; t.scrollTop = zost ? y : 0; $(".mz-n .d span").textContent = i === S.length - 1 ? "Początek" : "Dalej"; rysuj(s.m(), lot); czas();
    const e = t.querySelector("[data-plan]"), m = e && miejsca().find(q => id(q) === e.dataset.plan); if (m) planM(m).then(P => { if (e.isConnected) e.innerHTML = `${dl([["Plan miejscowy", planT(P)]])}<p>${planD(P)}</p>`; }).catch(() => { if (e.isConnected) e.innerHTML = "<p>Usługa z planami teraz nie odpowiada.</p>"; });
  }
  function czas() {
    cancelAnimationFrame(klatka); const p = $(".mz-n>i"), b = $("[data-graj]"); b.innerHTML = ic(graj ? "pause" : "play"); b.setAttribute("aria-label", graj ? "Zatrzymaj" : "Odtwarzaj"); b.title = graj ? "Zatrzymaj" : "Odtwarzaj"; p.style.transform = "scaleX(0)"; const s = S[nr]; if (!graj || !s || nr < 0) return;
    const t0 = performance.now(), k = t => { if (!graj || !on) return; const q = (t - t0) / (s.s * 1000); p.style.transform = `scaleX(${Math.min(1, q)})`; if (q >= 1) return nr < S.length - 1 ? krok(nr + 1) : stop(); klatka = requestAnimationFrame(k); }; klatka = requestAnimationFrame(k);
  }
  function stop() { if (!graj) return; graj = false; czas(); }
  const doMiejsca = q => { const i = S.findIndex(s => s.id === q); if (i >= 0) krok(i); };

  /* ---------- PDF ---------- */
  /* zdjęcie lotnicze pod szkic: kafle GUGiK składane w jeden obrazek, żeby PDF nie zależał od sieci */
  async function rysunek(s) {
    const [[a, b], [c, d]] = rama([s.g]), lat = (b + d) / 2, sk = 1 / Math.cos(lat * Math.PI / 180), kx = l => (l + 180) / 360, ky = f => (1 - Math.asinh(Math.tan(f * Math.PI / 180)) / Math.PI) / 2, m = 40075016.7 / sk, w = Math.max((kx(c) - kx(a)) * 1.25, (ky(b) - ky(d)) * 1.25 * 2.1, 170 / m), h = w / 2.1, x0 = (kx(a) + kx(c)) / 2 - w / 2, y0 = (ky(b) + ky(d)) / 2 - h / 2, W = 1200, H = Math.round(W / 2.1); let z = 19; while (z > 12 && w * 2 ** z > 5) z--;
    const n = 2 ** z, o = document.createElement("canvas"), g = o.getContext("2d"), Z = [], r = W / w; o.width = W; o.height = H; g.fillStyle = "#dfe5e1"; g.fillRect(0, 0, W, H); let ok = 0;
    for (let x = Math.floor(x0 * n); x <= (x0 + w) * n; x++) for (let y = Math.floor(y0 * n); y <= (y0 + h) * n; y++) Z.push(new Promise(k => { const i = new Image(), t = setTimeout(k, 9000); i.crossOrigin = "anonymous"; i.onerror = () => { clearTimeout(t); k(); }; i.onload = () => { clearTimeout(t); g.drawImage(i, (x / n - x0) * r, (y / n - y0) * r, r / n + .6, r / n + .6); ok++; k(); }; i.src = FOTO.replace("{z}", z).replace("{x}", x).replace("{y}", y); }));
    await Promise.all(Z); let f = ""; try { f = ok ? o.toDataURL("image/jpeg", .82) : ""; } catch { /* bez zdjęcia zostaje sam szkic */ }
    const p = q => pol(q).map(P => P.map(R => "M" + R.map(([x, y]) => `${((kx(x) - x0) * r).toFixed(1)} ${((ky(y) - y0) * r).toFixed(1)}`).join("L") + "Z").join("")).join(""), mm = [10, 20, 50, 100, 200].filter(q => q / m * r < W / 4).pop() || 10, l = mm / m * r;
    return `<svg class="rep-szkic" viewBox="0 0 ${W} ${H}" style="display:block;width:100%;margin:8px 0 12px;border-radius:8px;background:#eef1f3" role="img" aria-label="Szkic budynków na zdjęciu lotniczym">${f ? `<image href="${f}" width="${W}" height="${H}"/>` : ""}<path d="${p(s.g)}" fill="${kol(s)}" fill-opacity=".2" stroke="#fff" stroke-width="7"/><path d="${p(s.g)}" fill="none" stroke="${kol(s)}" stroke-width="4"/>${szkic(s).map(q => `<path d="${p(q.geometry)}" fill="${q.properties.c}" fill-opacity="${q.properties.o}" stroke="#fff" stroke-width="2"/>`).join("")}<path d="M0 ${H - 52}h${l + 110}v52h-${l + 110}z" fill="#fff" fill-opacity=".88"/><path d="M16 ${H - 20}h${l}" stroke="#1b1e24" stroke-width="6"/><text x="${l + 28}" y="${H - 14}" font-size="24" fill="#1b1e24">${mm} m</text></svg>`;
  }
  async function raport() {
    if (skladam || !window.ReportDoc) return; skladam = true; stop(); app.toast("Składam raport…"); const b = D;
    try {
      const jeden = S[nr]?.id, M = jeden ? miejsca().filter(s => id(s) === jeden) : [...miejsca().filter(s => s.t === "b").slice(0, 6), ...miejsca().filter(s => s.t === "d").slice(0, 4)], R = [], tab = T => `<table class="rep-tab">${T.filter(Boolean).map(([a, c]) => `<tr><td>${a}</td><td>${c}</td></tr>`).join("")}</table>`;
      for (const s of M) { const [r, P] = await Promise.all([rysunek(s), planM(s).catch(() => ({ mpzp: { stan: "blad" } }))]); if (D !== b) return; R.push(`<section style="break-inside:avoid;margin-top:22px"><h2>${s.t === "b" ? "Bloki" : "Domy"}, miejsce ${+id(s).slice(1) + 1}: ${coT(s)}</h2>${r}${tab([["Powierzchnia", ha(s.ha)], ["Na szkicu", budynki(s)], s.t === "b" && ["Średnie mieszkanie", `${WIE[wie][1]} m²`], ...strefaT(s.z), ["Plan miejscowy", planT(P)], ...okolica(s), dzialki(s), ["Współrzędne", `${s.c[1]}, ${s.c[0]}`]])}<p>${planD(P)}</p>${uwagi(s).map(u => `<p>${u}</p>`).join("")}</section>`); }
      const q = suma(), wst = jeden ? "" : `<h2>Najważniejsze liczby</h2>${tab([["Mieszkania w blokach na gminnej ziemi", fmt(q.m)], ["Domy na gminnej ziemi", fmt(q.d)], ["Strefy mieszkaniowe w planie ogólnym", ha(D.pocz)], ["Wolna ziemia w tych strefach", ha(D.wolne.ha)]])}<p>${planS()}</p><h2>Co odjęliśmy</h2>${tab([["<b>Ograniczenie</b>", "<b>Tyle zostaje</b>"], ...D.kroki.filter(o => o.ha > 0).map(o => [OGR[o.t][0], ha(o.zost)])])}<h2>Czyja jest wolna ziemia</h2>${tab(wolneT().map(w => [w[0], ha(w[2])]))}`;
      window.ReportDoc.open({ rodzaj: "Mieszkania i domy", tytul: D.n, pod: jeden ? coT(M[0]) : `${ile(q.m, MIE)} i ${ile(q.d, DOM)} na gminnej ziemi`, m: null, link: adres(), plik: `Mieszkania i domy ${D.n}`, html: wst + R.join("") + `<p>To szkic do rozmowy, a nie projekt. Przed decyzją sprawdź plan miejscowy, sieci w ziemi i sam teren.</p>`, zrodla: ["Plany ogólne i miejscowe, BDOT10k, ortofotomapa: GUGiK", "Ewidencja gruntów i budynków: starostwa powiatowe", "OpenStreetMap, licencja ODbL", "Rejestr Szkół i Placówek Oświatowych", "Obszary zagrożenia powodzią: Wody Polskie", "Formy ochrony przyrody: GDOŚ"] });
    } catch (e) { console.error(e); app.toast("Nie udało się złożyć raportu. Spróbuj jeszcze raz."); } finally { skladam = false; }
  }
  const adres = () => `${location.origin}${location.pathname}?mieszkania=${D ? D.k : "1"}`;

  /* ---------- okno ---------- */
  function zbuduj() {
    box = document.createElement("section"); box.className = "mz"; box.hidden = true; box.setAttribute("aria-label", "Mieszkania i domy");
    box.innerHTML = `<div class="mz-g"><div><h2></h2><p></p></div><button type="button" class="mz-x" aria-label="Zamknij mieszkania i domy">${ic("x")}</button></div><div class="mz-t" aria-live="polite"></div><div class="mz-n" hidden><i></i><button type="button" data-wstecz aria-label="Wstecz" title="Wstecz">${ic("caret-left")}</button><button type="button" data-graj></button><button type="button" class="e" data-pdf aria-label="Zapisz PDF" title="Zapisz PDF">${ic("file-text")}<span>PDF</span></button><button type="button" class="d" data-dalej><span>Dalej</span>${ic("caret-right")}</button></div>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".mz-x"), { po: () => stop() }); box.addEventListener("input", e => { if (e.target.type === "search") szukaj(e.target.value); });
    box.addEventListener("click", e => {
      const b = e.target.closest("button,a,summary"); if (!b) return; const d = b.dataset; if (b.matches(".mz-x")) return close(); if ("graj" in d) { graj = !graj; if (graj && nr === S.length - 1) return krok(0); return czas(); } if ("dalej" in d) return nr === S.length - 1 ? start() : krok(nr + 1); if ("wstecz" in d) return krok(nr - 1);
      if (!b.matches(".okn-z")) stop(); if (d.g) wczytaj(d.g); else if ("pdf" in d) raport(); else if (d.od) { graj = !bezRuchu(); krok(0); } else if ("miejsca" in d) krok(S.findIndex(s => s.lista)); else if (d.m) doMiejsca(d.m); else if ("inna" in d) { D = null; start(); } else if (d.wie) { wie = +d.wie; krok(nr, { lot: false, zost: true }); box.querySelector(`[data-wie="${wie}"]`)?.focus({ preventScroll: true }); }
    });
    box.addEventListener("wheel", stop, { passive: true }); box.addEventListener("touchmove", stop, { passive: true });
  }
  const klaw = e => { if (document.body.classList.contains("layers-open") || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key !== "Escape") return; if (e.key === "Escape") { e.stopPropagation(); nr >= 0 ? start() : close(); } else if (nr >= 0 && e.key === "ArrowRight" && nr < S.length - 1) { e.preventDefault(); e.stopPropagation(); stop(); krok(nr + 1); } else if (nr >= 0 && e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); stop(); krok(nr - 1); } };
  const klik = e => { stop(); if (!D || !map.getLayer("mz-kr")) return; const f = map.queryRenderedFeatures([[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]], { layers: ["mz-kr"] })[0]; if (f) doMiejsca(f.properties.id); };
  const styl = () => { if (on && D && !map.getSource("mz-s") && map.isStyleLoaded()) rysuj(nr >= 0 ? S[nr].m() : { strefy: stref(), punkty: miejsca() }, false); }, chwyt = e => { if (e.originalEvent) stop(); };
  const przelacz = (i, v) => { const el = document.getElementById(i); if (el && el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
  document.addEventListener("plots:dzialki", e => { if (e.detail?.jest) return; L = null; if (on) { close(); app.toast("Kod wygasł. Moduł otworzy nowy kod."); } D = null; S = []; });
  async function wczytaj(k) {
    const n = ++wejscie; glowa("Mieszkania i domy", L?.[k]?.[0] || ""); $(".mz-n").hidden = true; $(".mz-t").innerHTML = "<p>Wczytuję mapy i działki…</p>"; let d; try { d = await js("mieszkania/" + k); } catch (e) { if (!on || n !== wejscie) return; app.toast(e.status === 404 ? "Tej gminy jeszcze nie policzyliśmy." : "Serwer z danymi teraz nie odpowiada. Spróbuj później."); D = null; return start(); }
    if (!on || n !== wejscie) return; D = d; S = kroki(); start(); okno?.ustaw(false);
  }
  async function open(o = {}) {
    const k = /^\d{7}$/.test(o.adres || "") ? o.adres : ""; if (on) { if (k && k !== D?.k) wczytaj(k); return; } on = true; if (!box) zbuduj(); for (const m of [window.Potencjal, window.Biogaz, window.EnergiaPlan, window.Inwestycje]) if (m?.isOpen?.()) m.close(false); window.HerbyMapa?.isOpen?.() && window.HerbyMapa.close(false); window.NazwyMapa?.close?.(false); app.closeLayers?.();
    bylo = { c: map.getCenter(), z: map.getZoom() }; schowane = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(i => i && !/^(lyr|poi)/.test(i)); for (const i of schowane) przelacz(i, false);
    document.body.classList.add("energia-on", "mieszkania-on"); box.hidden = false; okno?.ustaw(false); $(".mz-n").hidden = true; glowa("Mieszkania i domy", ""); $(".mz-t").innerHTML = "<p>Wczytuję…</p>";
    window.UIHistory?.open("mieszkania", () => close(true)); map.on("click", klik); map.on("styledata", styl); map.on("dragstart", chwyt); addEventListener("keydown", klaw, true);
    try { await lista(); } catch { if (on) { app.toast("Serwer z danymi teraz nie odpowiada. Spróbuj później."); close(); } return; } if (!on) return; if (k && L[k]) return wczytaj(k); if (k) D = null; start();
  }
  function close(cofnijMape = true) {
    if (!on) return; on = false; wejscie++; graj = false; cancelAnimationFrame(klatka); nr = -1; window.UIHistory?.dismiss("mieszkania"); document.body.classList.remove("energia-on", "mieszkania-on"); box.hidden = true; map.off("click", klik); map.off("styledata", styl); map.off("dragstart", chwyt); removeEventListener("keydown", klaw, true); zdejmij();
    for (const i of schowane) przelacz(i, true); schowane = []; if (cofnijMape && bylo) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: bezRuchu() ? 0 : 900 });
  }
  return { open, close, isOpen: () => on, krok, doMiejsca, stan: () => ({ nr, ile: S.length, kroki: S.map(s => s.t), graj, k: D?.k }) };
})();
