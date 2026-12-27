/* Porównanie dwóch miejsc: okienko obok mapy z literami A i B na mapie. Drugie miejsce wskazuje się palcem albo adresem.
   Najpierw jedno zdanie o największych różnicach, potem działy zwykłym językiem, a liczby techniczne w „Więcej liczb”.
   Wejście: przycisk [data-porownaj] na dole karty miejsca (place-extras.js) albo adres ?porownaj=lon,lat;lon,lat.
   Niczego nie zapisujemy. Rachunki na początku pliku mają testy (place-compare.test.cjs). */
(function (root) {
  "use strict";
  const nf = (v, d = 0) => v.toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d }), NB = "\u00a0";
  const number = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const validPoint = p => !!p && Number.isFinite(p.lon) && Number.isFinite(p.lat) && p.lon >= -180 && p.lon <= 180 && p.lat >= -90 && p.lat <= 90;
  const samePoint = (a, b) => validPoint(a) && validPoint(b) && Math.abs(a.lon - b.lon) < 1e-5 && Math.abs(a.lat - b.lat) < 1e-5;
  /* Ta sama siatka cen dla obu miejsc. Komórka pominięta (za mało transakcji) to brak danych, nigdy zero. */
  const priceCell = (cells, p) => validPoint(p) && cells.find(c => p.lon >= c.x && p.lon < c.x + c.dx && p.lat >= c.y && p.lat < c.y + c.dy) || null;
  function floodText(f) {
    if (!f?.ok) return null; if ([10, 100, 500].includes(f.rp)) return `Woda może tu sięgnąć raz na ${f.rp} lat`;
    return f.rp ? "W zasięgu map zagrożenia" : f.wal ? "Tylko po przerwaniu wału" : "Poza mapami zagrożenia";
  }
  const met = m => m < 950 ? `${nf(Math.max(10, Math.round(m / 10) * 10))}${NB}m` : `${nf(m / 1000, m < 9950 ? 1 : 0)}${NB}km`;
  const pieszo = m => { const t = Math.max(1, Math.round(m * 1.25 / 80)); return t > 60 ? "" : `${t}${NB}min`; };
  /* nazwy z rejestrów: zwykłym pismem, bez patrona i bez powtarzania rodzaju miejsca */
  function nazwa(n, r = {}) {
    let s = String(n || "").replace(/\s+/g, " ").trim(); if (r.id === "sklep") s = s.split(/ [A-Z]{0,2}\d|,/)[0]; if (/^(poradnia|gabinet) lekarza/i.test(s) || s.toLowerCase() === String(r.label || "").toLowerCase()) return "";
    s = s.replace(/ (im\.?|imienia) .*$/i, ""); if (s.length > 6 && s === s.toUpperCase()) s = s.toLowerCase().split(" ").map((w, i) => i && /^(w|we|z|ze|i|na|nad|pod|przy|dla|nr)$/.test(w) ? w : /^[ivx]+$/.test(w) ? w.toUpperCase() : w.replace(/(^|[-"„(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join(" ");
    return s;
  }
  const D = (id, label, sieci, do_) => ({ id, label, sieci, typ: "d", lepiej: "mniej", do: do_ });
  /* lepiej: który kierunek podkreślamy; do / plus: jak nazwać przewagę w zdaniu na górze; prog: od jakiej różnicy warto o niej mówić */
  const metrics = [
    { g: "dzien", title: "Na co dzień", dop: "czas dojścia pieszo", ikona: "storefront", rows: [
      D("sklep", "Sklep spożywczy", ["zabka", "biedronka", "lidl", "dino", "netto", "kaufland", "stokrotka"], "sklepu"), D("szkola", "Szkoła podstawowa", ["szkola"], "szkoły"), D("przedszkole", "Przedszkole", ["przedszkole"], "przedszkola"),
      D("lekarz", "Lekarz rodzinny", ["poz"], "lekarza"), D("apteka", "Apteka", ["apteka"], "apteki"), D("przystanek", "Przystanek", ["przystanek", "metro"], "przystanku"), D("kolej", "Stacja kolejowa", ["przystanek_kolejowy"], "stacji kolejowej")] },
    { g: "wolny", title: "Po pracy", dop: "czas dojścia pieszo", ikona: "park", rows: [
      D("park", "Park lub skwer", ["park"], "parku"), D("plac", "Plac zabaw", ["plac_zabaw"], "placu zabaw"), D("jedzenie", "Restauracja lub kawiarnia", ["gastronomia"], "restauracji"),
      D("biblioteka", "Biblioteka", ["biblioteka"], "biblioteki"), D("basen", "Pływalnia", ["basen"], "pływalni"), D("kino", "Kino", ["kino"], "kina")] },
    { g: "spokoj", title: "Zieleń, spokój i powietrze", ikona: "leaf", rows: [
      { id: "green", label: "Zieleń do 1 km, bez pól", unit: "%", lepiej: "wiecej", plus: "więcej zieleni", prog: (a, b) => Math.abs(a - b) >= 10 },
      { id: "las", label: "Najbliższy las", typ: "m", lepiej: "mniej", do: "lasu" },
      { id: "droga", label: "Najbliższa duża droga", typ: "droga", lepiej: "wiecej", plus: "dalej od dużej drogi", prog: (a, b) => Math.min(a, b) < 600 && Math.abs(a - b) >= 300 },
      { id: "pm25", label: "Pył PM2,5, średnio w roku", unit: "µg/m³", d: 1, lepiej: "mniej", plus: "czystsze powietrze", prog: (a, b) => Math.abs(a - b) >= 1 && Math.max(a, b) / Math.min(a, b) >= 1.08 }] },
    { g: "ludzie", title: "Mieszkania i sąsiedzi", ikona: "house-line", rows: [
      { id: "price", label: "Cena mieszkań", unit: "zł za m²", lepiej: "mniej", plus: "tańsze mieszkania", prog: (a, b) => Math.max(a, b) / Math.min(a, b) >= 1.08 },
      { id: "l1000", label: "Mieszkańcy do 1 km" }, { id: "mlodzi", label: "Dzieci i młodzież do 19 lat", unit: "%" }, { id: "starsi", label: "Osoby od 60 lat", unit: "%" }] },
    { g: "gmina", title: "Gmina", ikona: "buildings", rows: [
      { id: "gmina", label: "Nazwa", typ: "t" }, { id: "miasto", label: "Najbliższe miasto powyżej 100 tys.", typ: "miasto", lepiej: "mniej" }, { id: "ludnosc", label: "Mieszkańcy gminy" },
      { id: "saldo", label: "Przeprowadzki na 1000 osób", d: 1, znak: true }, { id: "pit", label: "Podatek PIT na mieszkańca", unit: "zł" }, { id: "bezrobocie", label: "Bezrobocie", unit: "%", d: 1, lepiej: "mniej" }] },
    { g: "woda", title: "Powódź", ikona: "waves", rows: [{ id: "flood", label: "Mapy zagrożenia powodziowego", typ: "t" }] },
    { g: "liczby", title: "Więcej liczb", ikona: "chart-bar", zwin: true, rows: [
      { id: "pm10", label: "Pył PM10", unit: "µg/m³", d: 1 }, { id: "no2", label: "Dwutlenek azotu", unit: "µg/m³", d: 1 }, { id: "built", label: "Zabudowa do 1 km", unit: "%" }, { id: "water", label: "Woda do 1 km", unit: "%" },
      { id: "w100", label: "Wiatr na wysokości 100 m", unit: "m/s", d: 1 }, { id: "pvout", label: "Prąd z 1 kWp paneli w roku", unit: "kWh" }] }
  ];
  const WIERSZE = metrics.flatMap(g => g.rows), odl = r => r.typ === "d" || r.typ === "m";
  /* wartość do porównania: odległość i droga są obiektami { m }, reszta liczbami; „daleko” to brak w zasięgu wyszukiwania */
  const doPor = (r, v) => v == null ? null : typeof v === "object" ? v.daleko ? Infinity : number(v.m) : number(v);
  /* różnica jednej minuty drogi nie jest przewagą */
  function lepsze(r, a, b) { const x = doPor(r, a), y = doPor(r, b); if (!r.lepiej || x == null || y == null || x === y) return ""; if (odl(r) && (Math.abs(x - y) < 150 || Math.max(x, y) / Math.max(1, Math.min(x, y)) < 1.25)) return ""; return (x < y) === (r.lepiej === "mniej") ? "a" : "b"; }
  const lista = L => L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} ${root.Jezyk?.en ? "and" : "i"} ${L.at(-1)}`;
  /* najważniejsze przewagi każdego miejsca: najpierw to, do czego jest wyraźnie bliżej, potem reszta */
  function wnioski(A, B) {
    const W = { a: { blizej: [], plus: [] }, b: { blizej: [], plus: [] } };
    for (const r of WIERSZE) {
      const k = lepsze(r, A[r.id], B[r.id]); if (!k) continue; const x = doPor(r, A[r.id]), y = doPor(r, B[r.id]), mn = Math.min(x, y), mx = Math.max(x, y);
      if (r.do) { if (mx - mn >= 300 && mx / Math.max(mn, 80) >= 1.7 && mn < 5000) W[k].blizej.push([Math.min(mx, 2e4) / Math.max(mn, 80), r.do]); }
      else if (r.plus && r.prog(x, y)) W[k].plus.push(r.plus);
    }
    const T = root.Jezyk?.en ? root.Jezyk.czysty : x => x, zd = w => { const L = []; if (w.blizej.length) L.push(T("bliżej do {}").replace(/\{1?\}/, lista(w.blizej.sort((p, q) => q[0] - p[0]).slice(0, 3).map(p => T(p[1]))))); L.push(...w.plus.slice(0, 3).map(T)); const t = L.join(", "); return t && t[0].toUpperCase() + t.slice(1) + "."; };
    return { a: zd(W.a), b: zd(W.b) };
  }
  const parsujAdres = s => { const P = String(s || "").split(";").slice(0, 2).map(q => { const [lon, lat] = q.split(",").map(Number); return { lon, lat }; }); return P.every(p => validPoint(p) && p.lon > 14 && p.lon < 24.3 && p.lat > 48.9 && p.lat < 55) ? P : []; };
  if (typeof module !== "undefined" && module.exports) { module.exports = { priceCell, validPoint, samePoint, floodText, metrics, number, lepsze, wnioski, parsujAdres, pieszo, met, nazwa }; return; }

  const app = root.PLOTS, map = app?.map; if (!app || !map || !root.document || root.WYDANIE === "dzialki") return; // wydanie z działkami ma własną kartę
  const esc = app.esc, ic = n => root.Icons?.svg(n) || "", mobil = () => innerWidth < 768, ruch = () => document.documentElement.matches(".bez-ruchu,.no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 700;
  let box = null, okno = null, on = false, P = [null, null], V = [{}, {}], czeka = [new Set(), new Set()], noty = {}, znaki = [], nr = [0, 0], szuk = [], sz = 0, wiecej = false, ceny = null;
  const KTO = ["A", "B"], $ = q => box.querySelector(q);

  /* ---------- dane jednego miejsca; każdy dział wpada osobno ---------- */
  const cicho = p => Promise.resolve(p).catch(() => null);
  function cennik() {
    return ceny ||= (async () => { const c = (await root.PLOTS_SURROUNDINGS.ready()).price, K = root.SurroundingsModel.parsePrices(await root.SurroundingsModel.plik("price/g1.bin"), c.grids.g1, c.origin, c.min_n); return { K, lata: c.period.map(d => String(d).slice(0, 4)).filter((d, i, a) => a.indexOf(d) === i).join("–") }; })().catch(e => { ceny = null; throw e; });
  }
  async function uslugi(p, wiersze) {
    const S = root.PLOTS_SURROUNDINGS, cfg = await S.ready(), O = {};
    await Promise.all(wiersze.map(async r => {
      const ids = r.sieci.filter(x => cfg.networks.some(n => n.id === x)), h = (await S.nearest(p.lon, p.lat, ids)).filter(Boolean).sort((a, b) => a.d - b.d)[0]; if (!h) { O[r.id] = { daleko: 1 }; return; }
      const n = await cicho(S.nameFor({ network: h.network.id, tile: h.p.tile, index: h.p.index })); O[r.id] = { m: h.d, n: nazwa(r.id === "sklep" || !n ? h.network.label.split(" (")[0] : n, r), lon: h.p.lon, lat: h.p.lat };
    })); return O;
  }
  async function las(p) { // Lasy Państwowe do 3 km i większe lasy z OpenStreetMap
    const K = root.Punkt, [lp, osm] = await Promise.all([cicho(K.okolica("lasy", 13, p, 3000)), cicho(K.okolica("osm", 14, p, 1500))]); if (!lp && !osm) return {};
    const pole = f => Math.abs(f.g.reduce((s, L) => { for (let i = 1; i < L.length; i++) s += L[i - 1][0] * L[i][1] - L[i][0] * L[i - 1][1]; return s; }, 0) / 2), T = [...(lp?.lasy || []), ...(osm?.landcover || []).filter(f => f.p.class === "wood" && pole(f) > 2e4)], d = Math.min(...T.map(f => K.test.odl(f)).filter(Number.isFinite), Infinity);
    return { las: d <= 3000 ? { m: d, n: d < 1 ? "to miejsce leży w lesie" : "" } : lp ? { daleko: 1, n: "dalej niż 3 km" } : null };
  }
  /* autostrady, ekspresowe, krajowe i główne ulice z OpenStreetMap; natężenie ruchu tylko tam, gdzie był pomiar */
  async function droga(p) {
    const K = root.Punkt, [o, r] = await Promise.all([K.okolica("osm", 14, p, 1500), cicho(K.ruch(p))]), naj = (L, f) => (L || []).filter(f).map(x => ({ x, d: K.test.odl(x) })).filter(q => Number.isFinite(q.d)).sort((a, b) => a.d - b.d)[0];
    const D = naj(o?.transportation, x => /^(motorway|trunk|primary)$/.test(x.p.class) && !/tunnel/.test(x.p.brunnel || "")); if (!o) return {}; if (!D || D.d > 1500) return { droga: { daleko: 1, n: "dalej niż 1,5 km" } };
    const N = naj(o.transportation_name, x => x.p.class === D.x.p.class && (x.p.name || x.p.ref)), t = N && N.d < D.d + 25 ? N.x.p.name || N.x.p.ref : "", a = r && Math.abs(r.m - D.d) < 60 ? `${nf(Math.round(r.sdrr / 100) / 10, r.sdrr < 1e4 ? 1 : 0)} tys. aut na dobę` : "";
    return { droga: { m: D.d, n: [t, a].filter(Boolean).join(", ") } };
  }
  async function gmina(p) {
    const G = await root.PLOTS_GMINY.all(), k = root.MunicipalityContext.local(p.lon, p.lat), g = G.find(x => x.k === k), u = g?.uzupelnienia || {}, km = x => { const a = (x.lat - p.lat) * 111.2, b = (x.lon - p.lon) * 111.32 * Math.cos(p.lat * Math.PI / 180); return Math.hypot(a, b) * 1000; };
    const M = G.filter(x => x.ludnosc >= 1e5 && /^gmina miejska|miasto/.test(x.typ || "") && Number.isFinite(x.lon)).map(x => ({ n: x.n, k: x.k, m: x.k === k ? 0 : km(x) })).sort((a, b) => a.m - b.m)[0];
    p.gmina = k; return g ? { gmina: g.n, ludnosc: number(g.ludnosc), saldo: number(g.saldo_migracji), pit: number(u.pit_na_mieszk), bezrobocie: number(g.bezrobocie_proc), miasto: M || null } : {};
  }
  const ZRODLA = [ // [działy, funkcja, wiersze, które wypełnia]
    [p => uslugi(p, WIERSZE.filter(r => r.sieci)), WIERSZE.filter(r => r.sieci).map(r => r.id)],
    [async p => { const c = await root.PlaceEnvironment.cover(p, 1000); return c ? { green: number(c.green), built: number(c.built), water: number(c.water) } : {}; }, ["green", "built", "water"]],
    [las, ["las"]],
    [droga, ["droga"]],
    [async p => { const v = await root.PlotsResources.values(p.lon, p.lat); return Object.fromEntries(["pm25", "pm10", "no2", "w100", "pvout"].map(k => [k, number(v?.[k])])); }, ["pm25", "pm10", "no2", "w100", "pvout"]],
    [async p => { const c = await cennik(), k = priceCell(c.K, p); noty.price = c.lata; return { price: number(k?.median) }; }, ["price"]],
    [async p => { const v = (await app.api(`/api/ludnosc?lon=${p.lon}&lat=${p.lat}`))?.r?.["1000"], w = v?.wiek, s = w?.reduce((a, b) => a + b, 0); return { l1000: number(v?.lud), ...(s > 50 ? { mlodzi: (w[0] + w[1]) / s * 100, starsi: (w[6] + w[7] + w[8]) / s * 100 } : {}) }; }, ["l1000", "mlodzi", "starsi"]],
    [gmina, ["gmina", "miasto", "ludnosc", "saldo", "pit", "bezrobocie"]],
    [async p => ({ flood: floodText(await root.PLOTS_TERRAIN.floodAt(p)) }), ["flood"]]
  ];
  async function pobierz(i) {
    const n = ++nr[i], p = P[i]; V[i] = {}; czeka[i] = new Set(WIERSZE.map(r => r.id)); await cicho(root.MunicipalityContext.ready());
    await Promise.all(ZRODLA.map(async ([f, ids]) => { const v = await cicho(f(p)); if (n !== nr[i] || !on) return; Object.assign(V[i], v || {}); ids.forEach(k => czeka[i].delete(k)); rysujWyniki(); }));
  }
  async function nazwij(i) { // miejsce wskazane na mapie dostaje najbliższy adres
    const p = P[i], a = await cicho(root.Punkt.adresPunkt(p)); if (P[i] !== p) return; await cicho(root.MunicipalityContext.ready()); const k = root.MunicipalityContext.local(p.lon, p.lat), g = k && (await cicho(root.PLOTS_GMINY.all()))?.find(x => x.k === k);
    p.label = a?.address && a.m < 400 ? a.address : g ? `Punkt w gminie ${g.n}` : "Wskazany punkt"; rysuj();
  }

  /* ---------- okienko ---------- */
  const kropka = i => `<i class="po-k po-${i ? "b" : "a"}" aria-hidden="true">${KTO[i]}</i>`;
  function komorka(r, i) {
    const v = V[i][r.id], inna = V[1 - i][r.id], l = lepsze(r, V[0][r.id], V[1][r.id]) === (i ? "b" : "a"); if (czeka[i].has(r.id)) return `<td><span class="po-cz" aria-label="Wczytuję"></span></td>`;
    const brak = `<td><span class="po-0">brak danych</span></td>`; let t = "", m = ""; if (v == null) return brak;
    if (r.typ === "d") { if (v.daleko) return `<td><span class="po-0">dalej niż 25 km</span></td>`; m = pieszo(v.m); t = `<button type="button" data-por-do="${i}:${r.id}" title="Pokaż na mapie"><b>${m || met(v.m)}</b><small>${[m && met(v.m), esc(v.n)].filter(Boolean).join(", ")}</small></button>`; }
    else if (r.typ === "m" || r.typ === "droga") t = v.daleko ? `<span class="po-0">${esc(v.n)}</span>` : `<b>${met(v.m)}</b>${v.n ? `<small>${esc(v.n)}</small>` : ""}`;
    else if (r.typ === "miasto") t = `<b>${esc(v.n)}</b><small>${v.m ? met(v.m) : "to miejsce"}</small>`;
    else if (r.typ === "t") t = `<span>${esc(v)}</span>`;
    else { const x = number(v); if (x == null) return brak; t = `<b>${r.znak && x > 0 ? "+" : ""}${nf(x, r.d || 0).replace("-", "−")}${r.unit === "%" ? "%" : ""}</b>${r.unit && r.unit !== "%" ? `<small>${esc(r.unit)}</small>` : ""}`; }
    return `<td${l && inna != null ? ` class="po-l"` : ""}>${t}${l ? `<span class="po-sr">, korzystniej</span>` : ""}</td>`;
  }
  const tabela = g => `<table><thead><tr><th scope="col"><span class="po-sr">Co porównujemy</span></th><th scope="col">${kropka(0)}<span class="po-sr">Miejsce A</span></th><th scope="col">${kropka(1)}<span class="po-sr">Miejsce B</span></th></tr></thead><tbody>${g.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${komorka(r, 0)}${komorka(r, 1)}</tr>`).join("")}</tbody></table>`;
  const ZR = "Usługi i drogi: rejestry publiczne i OpenStreetMap, ruch z pomiaru GDDKiA 2025. Lasy: Lasy Państwowe i OpenStreetMap. Powietrze: GIOŚ, model za 2025 rok. Mieszkańcy: GUS, spis 2021. Gminy: GUS. Ceny: GUGiK, Rejestr Cen Nieruchomości. Powódź: Wody Polskie; mapy nie obejmują podtopień po ulewach. Wiatr i słońce: Global Wind Atlas i Global Solar Atlas. Czas pieszo liczymy z odległości w linii prostej, z zapasem na zakręty.";
  function rysujWyniki() {
    const w = box && $(".po-w"); if (!w || !P[0] || !P[1]) return; const gotowe = !czeka[0].size && !czeka[1].size, Z = gotowe ? wnioski(V[0], V[1]) : null, st = box.scrollTop, inne = P[0].gmina && P[1].gmina && P[0].gmina !== P[1].gmina;
    w.innerHTML = `<div class="po-z" aria-live="polite">${!Z ? "<p>Zbieram dane o obu miejscach…</p>" : Z.a || Z.b ? [Z.a, Z.b].map((t, i) => t ? `<p>${kropka(i)}<span>${esc(t)}</span></p>` : "").join("") : "<p>Te miejsca są do siebie bardzo podobne.</p>"}</div>
${metrics.map(g => g.zwin ? `<details${wiecej ? " open" : ""}><summary>${ic(g.ikona)}${g.title}${ic("caret-down")}</summary>${tabela(g)}</details>` : `<section><h3>${ic(g.ikona)}${g.title}${g.dop ? `<small>${g.dop}</small>` : ""}</h3>${tabela(g)}${g.g === "gmina" && inne ? `<button type="button" class="po-g" data-por-gminy>Porównaj całe gminy</button>` : ""}</section>`).join("")}
<button type="button" class="po-g" data-por-link>Skopiuj link do porównania</button><p class="po-u">${ZR}</p>`;
    box.scrollTop = st;
  }
  function wiersz(i) {
    const p = P[i]; if (p) return `<div class="po-m">${kropka(i)}<button type="button" class="po-n" data-por-idz="${i}" title="Pokaż na mapie">${esc(p.label || "Sprawdzam adres…")}</button><button type="button" class="po-x" data-por-usun="${i}" aria-label="Zmień miejsce ${KTO[i]}">Zmień</button></div>`;
    if (i && !P[0]) return ""; return `<div class="po-m po-p">${kropka(i)}<label><span class="po-sr">Adres miejsca ${KTO[i]}</span><input type="search" data-por-szukaj="${i}" placeholder="Wpisz adres lub miejscowość" autocomplete="off" enterkeyhint="search"></label></div><ul class="po-lista"></ul><p class="po-i">Możesz też stuknąć miejsce na mapie.</p>`;
  }
  function rysuj() { if (!on) return; const f = document.activeElement?.dataset?.porSzukaj, t = f != null ? document.activeElement.value : ""; $(".po-ms").innerHTML = wiersz(0) + wiersz(1); if (f != null && t) { const q = $(`[data-por-szukaj="${f}"]`); if (q) { q.value = t; q.focus(); } } const w = $(".po-w"); w.hidden = !(P[0] && P[1]); if (w.hidden) w.innerHTML = ""; else if (!w.innerHTML) rysujWyniki(); }
  function stawZnaki() {
    znaki.forEach(z => z.remove()); znaki = P.map((p, i) => { if (!p) return null; const e = document.createElement("div"); e.className = `po-pin po-${i ? "b" : "a"}`; e.textContent = KTO[i]; e.setAttribute("aria-hidden", "true"); return new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat([p.lon, p.lat]).addTo(map); }).filter(Boolean);
  }
  const margines = () => mobil() ? { top: 90, left: 50, right: 50, bottom: Math.round(innerHeight * .56) } : { top: 110, right: 120, bottom: 80, left: 540 };
  function kadr(L = P.filter(Boolean)) { if (!L.length) return; const x = L.map(p => p.lon), y = L.map(p => p.lat); map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: margines(), maxZoom: P[0] && P[1] ? 15 : 12, duration: ruch() }); } // drugie miejsce łatwiej wskazać z oddalenia
  function linia(a, b) { // od miejsca do wskazanej usługi
    const d = { type: "FeatureCollection", features: a ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[a.lon, a.lat], [b.lon, b.lat]] } }, { type: "Feature", properties: { n: b.n || "" }, geometry: { type: "Point", coordinates: [b.lon, b.lat] } }] : [] };
    if (map.getSource("po-l")) map.getSource("po-l").setData(d); else if (a) { map.addSource("po-l", { type: "geojson", data: d }); app.registerOverlaySource?.("po-l"); }
    if (a && !map.getLayer("po-l")) { map.addLayer({ id: "po-l", type: "line", source: "po-l", filter: ["==", ["geometry-type"], "LineString"], paint: { "line-color": "#254b5d", "line-width": 3, "line-dasharray": [1.5, 1.5] } }); map.addLayer({ id: "po-c", type: "circle", source: "po-l", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 7, "circle-color": "#254b5d", "circle-stroke-color": "#fff", "circle-stroke-width": 2.5 } }); map.addLayer({ id: "po-t", type: "symbol", source: "po-l", filter: ["==", ["geometry-type"], "Point"], layout: { "text-field": ["get", "n"], "text-size": 14, "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 12, "text-font": ["Barlow Semi Condensed SemiBold"] }, paint: { "text-color": "#173442", "text-halo-color": "#fff", "text-halo-width": 2.4 } }); }
  }
  const zdejmijLinie = () => { for (const l of ["po-t", "po-c", "po-l"]) if (map.getLayer(l)) map.removeLayer(l); if (map.getSource("po-l")) map.removeSource("po-l"); };
  function ustaw(i, p, bezKadru) {
    if (P[1 - i] && samePoint(P[1 - i], p)) return app.toast?.("To jest to samo miejsce. Wybierz inne."); P[i] = p; szuk = []; linia(); $(".po-w").innerHTML = ""; rysuj(); stawZnaki(); if (!p.label) nazwij(i); pobierz(i); if (!bezKadru) kadr();
    if (P[0] && P[1]) { okno?.ustaw(false); box.scrollTop = 0; } adresStrony();
  }
  const link = () => { const u = new URL(location.href.split(/[?#]/)[0]); u.search = `?porownaj=${P.map(p => `${p.lon.toFixed(5)},${p.lat.toFixed(5)}`).join(";")}`; return u.href; };
  function adresStrony() { try { const u = new URL(location.href); if (on && P[0] && P[1]) u.searchParams.set("porownaj", new URL(link()).searchParams.get("porownaj")); else u.searchParams.delete("porownaj"); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ } }
  async function szukaj(i, q) {
    const n = ++sz, L = $(".po-lista"); if (!L) return; if (q.trim().length < 3) { L.innerHTML = ""; return; } const w = (await root.Punkt.adres(q).catch(() => ({ wyniki: [] }))).wyniki.slice(0, 5); if (n !== sz || !L.isConnected) return; szuk = w;
    L.innerHTML = w.map((s, j) => `<li><button type="button" data-por-wynik="${i}:${j}">${esc([s.ulica || s.miejscowosc, s.numer].filter(Boolean).join(" "))}<small>${esc([s.ulica && s.miejscowosc, s.gmina && `gmina ${s.gmina}`].filter(Boolean).join(", "))}</small></button></li>`).join("") || `<li class="po-i">Nie ma takiego adresu.</li>`;
  }
  const wybierz = (i, s) => ustaw(i, { lon: s.lon, lat: s.lat, label: [[s.ulica || s.miejscowosc, s.numer].filter(Boolean).join(" "), s.ulica && s.miejscowosc].filter(Boolean).join(", ") });
  function klik(e) { if (!on) return; const p = { lon: e.lngLat.lng, lat: e.lngLat.lat }, i = P[0] ? P[1] ? -1 : 1 : 0; if (i < 0) return; if (p.lon < 14 || p.lon > 24.3 || p.lat < 48.9 || p.lat > 55 || (root.MunicipalityContext.topology?.() && !root.MunicipalityContext.local(p.lon, p.lat))) return app.toast?.("To miejsce leży poza Polską."); ustaw(i, p, true); if (P[0] && P[1]) kadr(); }
  function zbuduj() {
    box = document.createElement("section"); box.className = "po"; box.hidden = true; box.setAttribute("aria-label", "Porównanie dwóch miejsc");
    box.innerHTML = `<div class="po-h"><h2>Porównaj miejsca</h2><button type="button" class="po-z0" aria-label="Zamknij porównanie">${ic("x")}</button></div><div class="po-ms"></div><div class="po-w" hidden></div>`; document.body.append(box);
    okno = root.Okienko?.dodaj(box, $(".po-z0")); $(".po-z0").addEventListener("click", () => close());
    box.addEventListener("click", e => {
      const b = e.target.closest("button"), d = b?.dataset; if (!d) return;
      if (d.porUsun) { const i = +d.porUsun; P[i] = null; nr[i]++; if (!i && P[1]) { P = [P[1], null]; V = [V[1], {}]; czeka = [czeka[1], new Set()]; nr[0]++; if (czeka[0].size) pobierz(0); } linia(); stawZnaki(); rysuj(); adresStrony(); if (P[0]) map.easeTo({ center: [P[0].lon, P[0].lat], zoom: Math.min(map.getZoom(), 12), padding: margines(), duration: ruch() }); $("[data-por-szukaj]")?.focus(); }
      else if (d.porWynik) { const [i, j] = d.porWynik.split(":").map(Number); if (szuk[j]) wybierz(i, szuk[j]); }
      else if (d.porIdz) { linia(); kadr([P[+d.porIdz]]); }
      else if (d.porDo) { const [i, k] = d.porDo.split(":"), v = V[+i][k]; if (v?.lon) { try { linia(P[+i], v); } catch { /* mapa zmienia styl */ } kadr([P[+i], v]); if (mobil()) box.scrollTop = Math.max(0, b.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 60); } }
      else if ("porLink" in d) { const u = link(); (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast?.("Link skopiowany"), () => prompt("Skopiuj link:", u)); }
      else if ("porGminy" in d) { const [a, g] = [P[0].gmina, P[1].gmina]; close(); Promise.resolve(root.PLOTS_GMINY.select(a, false)).then(() => { root.PLOTS_GMINY.compareWith?.(g); root.PLOTS_GMINY.openDetails(false, "Porównanie"); }).catch(() => app.toast?.("Nie udało się otworzyć porównania gmin.")); }
    });
    box.addEventListener("input", e => { const i = e.target.dataset?.porSzukaj; if (i != null) { clearTimeout(box.t); box.t = setTimeout(() => szukaj(+i, e.target.value), 350); } });
    box.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset?.porSzukaj != null) { e.preventDefault(); clearTimeout(box.t); szukaj(+e.target.dataset.porSzukaj, e.target.value).then(() => { if (szuk[0]) $("[data-por-wynik]")?.focus(); }); } });
    box.addEventListener("toggle", e => { if (e.target.matches?.("details")) wiecej = e.target.open; }, true);
  }
  const klaw = e => { if (e.key === "Escape" && !document.querySelector("dialog[open]") && !document.body.classList.contains("layers-open")) { e.stopPropagation(); close(); } };
  function open(a, b) {
    if (!on) {
      on = true; if (!box) zbuduj(); if (root.HerbyMapa?.isOpen?.()) root.HerbyMapa.close(false); for (const n of ["NazwyMapa", "Biogaz", "EnergiaPlan"]) root[n]?.close?.(false); root.Analiza?.close?.(); app.closeLayers?.();
      document.body.classList.add("por-on"); box.hidden = false; okno?.ustaw(false); P = [null, null]; root.UIHistory?.open("place-compare", () => close(false)); map.on("click", klik); addEventListener("keydown", klaw, true); rysuj();
    }
    if (a) ustaw(0, a, !!b); if (b) ustaw(1, b);
  }
  function close(historia = true) {
    if (!on) return; on = false; nr = nr.map(n => n + 1); document.body.classList.remove("por-on"); box.hidden = true; map.off("click", klik); removeEventListener("keydown", klaw, true); znaki.forEach(z => z.remove()); znaki = []; zdejmijLinie(); P = [null, null]; adresStrony(); if (historia) root.UIHistory?.dismiss("place-compare");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-porownaj]"); if (!b) return; const [lon, lat] = b.dataset.porownaj.split(",").map(Number), h = document.querySelector("#card .phead h2,#card .idrow code")?.textContent?.trim(); b.closest("dialog")?.close?.();
    open(validPoint({ lon, lat }) ? { lon, lat, label: h?.slice(0, 120) || "" } : null);
  });
  const Q = parsujAdres(new URLSearchParams(location.search).get("porownaj")); if (Q.length) { const start = () => open(...Q); if (map.loaded?.()) start(); else map.once("load", () => setTimeout(start, 600)); }
  root.PlaceCompare = { open, close, isOpen: () => on, stan: () => ({ P, V, czeka: czeka.map(c => c.size) }) };
})(typeof window !== "undefined" ? window : globalThis);
