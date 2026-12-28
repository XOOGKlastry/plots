/* Warstwy z publicznych usług urzędowych, rysowane na żywo przez serwer urzędu: ochrona przyrody (GDOŚ), uzbrojenie terenu, użytki, osnowa i zieleń (GUGiK),
   grunty KOWR, podział lasów (Lasy Państwowe), geologia, odwierty, studnie, zbiorniki wód podziemnych, podtopienia, geostanowiska i koncesje (PIG-PIB)
   oraz pogoda, stan rzek i ostrzeżenia (IMGW-PIB). Obrazów nie zapisujemy. extra-layers.js dokłada te warstwy do swojej listy.
   Pole `pytaj` odpowiada na stuknięcie w miejsce: zwraca { title, body } albo null, gdy usługa nic tam nie zna. */
window.URZEDOWE = (() => {
  "use strict";
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services", INT = "https://integracja.gugik.gov.pl/cgi-bin", GPW = "https://mapy.geoportal.gov.pl/wss", IMGW = "https://danepubliczne.imgw.pl/api/data/";
  const js = (u, ms = 15000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const wms = (u, l) => `${u}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${l}&STYLES=&SRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE`;
  const pig = (s, l) => `${PIG}/${s}/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&dpi=96&format=png32&transparent=true&layers=show:${l}&f=image`;
  const liczba = v => v == null || v === "" || !Number.isFinite(+v) ? null : +v;
  /* czas w plikach IMGW to UTC bez znacznika strefy */
  const czas = s => s ? Date.parse(String(s).replace(" ", "T") + "Z") : NaN, swieze = (s, h) => { const d = Date.now() - czas(s); return d > -36e5 && d < h * 36e5; };
  const godzina = s => new Date(czas(s)).toLocaleString("pl-PL", { hour: "2-digit", minute: "2-digit", ...(new Date(czas(s)).toDateString() === new Date().toDateString() ? {} : { day: "numeric", month: "long" }) });
  /* czas ostrzeżeń podają już w czasie polskim */
  const doKiedy = s => new Date(String(s).replace(" ", "T")).toLocaleString("pl-PL", { weekday: "long", hour: "2-digit", minute: "2-digit" });
  const STRONY = ["północny", "północno-wschodni", "wschodni", "południowo-wschodni", "południowy", "południowo-zachodni", "zachodni", "północno-zachodni"], wiatr = k => STRONY[Math.round(k / 45) % 8];
  const OCH = { ParkiNarodowe: "Park narodowy", Rezerwaty: "Rezerwat przyrody", ParkiKrajobrazowe: "Park krajobrazowy", ObszaryChronionegoKrajobrazu: "Obszar chronionego krajobrazu", SpecjalneObszaryOchrony: "Natura 2000, siedliska", ObszarySpecjalnejOchrony: "Natura 2000, ptaki", UzytkiEkologiczne: "Użytek ekologiczny", ZespolyPrzyrodniczoKrajobrazowe: "Zespół przyrodniczo-krajobrazowy", StanowiskaDokumentacyjne: "Stanowisko dokumentacyjne", PomnikiPrzyrody: "Pomnik przyrody" };
  /* nazwy pisane w bazach samymi wersalikami czyta się źle */
  const zwykle = s => { s = String(s || "").trim(); return s && s === s.toUpperCase() && /[A-ZĄĆĘŁŃÓŚŹŻ]{4}/.test(s) ? s.toLowerCase().replace(/(^|[\s"„(-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase()) : s; };
  const duza = s => { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); };

  function warstwy({ legendRow, note, link, esc, map, fmt, wybor, XW }) {
    XW["pogoda-teraz"] = "t";
    const obraz = (id, o = .8) => s => [{ id: "x-" + id, type: "raster", source: s, paint: { "raster-opacity": o, "raster-fade-duration": 0 } }];
    const lbl = (id, s, txt, o = {}) => ({ id, type: "symbol", source: s, minzoom: o.minzoom || 0, ...(o.filter ? { filter: o.filter } : {}), noClick: true, layout: { "text-field": txt, "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": o.size || 12, ...(o.srodek ? { "text-allow-overlap": false } : { "text-offset": [0, 1], "text-anchor": "top", "text-max-width": 10, "text-optional": true }), ...(o.sort ? { "symbol-sort-key": o.sort } : {}) }, paint: { "text-color": o.kolor || "#212529", "text-halo-color": "#fff", "text-halo-width": 1.7 } });
    const w = (k, v) => v || v === 0 ? `<p><span class="muted">${esc(k)}:</span> <b>${esc(String(v))}</b></p>` : "", bez = v => /^\s*(null|brak danych|0)?\s*$/i.test(String(v ?? "")) ? "" : String(v).trim();
    /* pytanie do usługi PIG o to, co leży pod palcem; tolerancja w pikselach ekranu */
    const pytajPig = async (usl, l, [lon, lat], tol) => {
      const b = map.getBounds(), c = map.getContainer(), q = new URLSearchParams({ geometry: `${lon},${lat}`, geometryType: "esriGeometryPoint", sr: 4326, layers: "all:" + l, tolerance: tol, mapExtent: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].join(","), imageDisplay: `${c.clientWidth},${c.clientHeight},96`, returnGeometry: false, f: "json" });
      const j = await js(`${PIG}/${usl}/MapServer/identify?${q}`); if (j.error) throw Error(j.error.message); return (j.results || []).map(r => ({ l: r.layerId, a: r.attributes }));
    };
    const reszta = (n, co) => n > 1 ? `<p class="muted small">Tuż obok ${n === 2 ? "jest jeszcze jeden wpis" : `są jeszcze ${n - 1} wpisy`}. Przybliż mapę, żeby je rozdzielić.</p>`.replace("są jeszcze", n > 5 ? "jest jeszcze" : "są jeszcze").replace(/wpisy/, n > 5 ? "wpisów" : "wpisy") : "";

    /* ---------- IMGW: dane na żywo ---------- */
    const punkty = (T, f) => ({ type: "FeatureCollection", features: T.map(f).filter(Boolean) });
    const pkt = (r, p) => { const x = liczba(r.lon), y = liczba(r.lat); return x > 13 && x < 25 && y > 48 && y < 56 ? { type: "Feature", geometry: { type: "Point", coordinates: [x, y] }, properties: p } : null; };
    const pogoda = async () => punkty(await js(IMGW + "meteo"), r => {
      const t = liczba(r.temperatura_powietrza), wi = liczba(r.wiatr_srednia_predkosc), op = liczba(r.opad_10min), p = { n: zwykle(r.nazwa_stacji), h: liczba(r.wysokosc_npm) };
      if (t != null && swieze(r.temperatura_powietrza_data, 3)) { p.t = t; p.kt = godzina(r.temperatura_powietrza_data); }
      if (wi != null && swieze(r.wiatr_srednia_predkosc_data, 3)) { p.w = wi; if (liczba(r.wiatr_kierunek) != null) p.wk = liczba(r.wiatr_kierunek); p.kt = p.kt || godzina(r.wiatr_srednia_predkosc_data); if (liczba(r.wiatr_poryw_10min) != null && swieze(r.wiatr_poryw_10min_data, 1)) p.wp = liczba(r.wiatr_poryw_10min); }
      if (op != null && swieze(r.opad_10min_data, 3)) { p.o = op; p.kt = p.kt || godzina(r.opad_10min_data); }
      if (liczba(r.wilgotnosc_wzgledna) != null && swieze(r.wilgotnosc_wzgledna_data, 3)) p.wi = liczba(r.wilgotnosc_wzgledna);
      if (liczba(r.temperatura_gruntu) != null && swieze(r.temperatura_gruntu_data, 3)) p.g = liczba(r.temperatura_gruntu);
      return p.t == null && p.w == null && p.o == null ? null : pkt(r, p);
    });
    const rzeki = async () => punkty(await js(IMGW + "hydro"), r => {
      const s = liczba(r.stan_wody), a = liczba(r.stan_alarmowy), o = liczba(r.stan_ostrzegawczy); if (s == null || !swieze(r.stan_wody_data_pomiaru, 24)) return null;
      return pkt(r, { n: r.stacja, r: r.rzeka, s, ...(a ? { a } : {}), ...(o ? { o } : {}), k: a && s >= a ? "a" : o && s >= o ? "o" : a || o ? "n" : "b", kt: godzina(r.stan_wody_data_pomiaru), ...(liczba(r.przeplyw) != null && swieze(r.przeplyw_data, 24) ? { q: liczba(r.przeplyw) } : {}), ...(liczba(r.temperatura_wody) != null && swieze(r.temperatura_wody_data_pomiaru, 30) ? { t: liczba(r.temperatura_wody) } : {}) });
    });
    /* ostrzeżenia mają listy powiatów: malujemy gminy tych powiatów, bo ich granice już mamy */
    const ostrzezenia = async () => {
      const O = (await js(IMGW + "warningsmeteo").catch(e => { if (e.name === "TimeoutError") throw e; return []; }) || []).filter(q => Array.isArray(q.teryt) && Date.parse(q.obowiazuje_do.replace(" ", "T")) > Date.now()), G = await window.MunicipalityContext.ready(), W = new Map();
      for (const [i, o] of O.entries()) for (const t of o.teryt) W.set(t, [...(W.get(t) || []), i]);
      return { type: "FeatureCollection", O: O.length, features: O.length ? G.filter(g => W.has(String(g.id).slice(0, 4))).map(g => { const T = W.get(String(g.id).slice(0, 4)).map(i => O[i]); return { type: "Feature", geometry: { type: "MultiPolygon", coordinates: g.polygons }, properties: { k: Math.max(...T.map(q => +q.stopien || 1)), n: [...new Set(T.map(q => q.nazwa_zdarzenia))].join(", "), T: JSON.stringify(T.map(q => [q.nazwa_zdarzenia, +q.stopien || 1, q.obowiazuje_od, q.obowiazuje_do, q.prawdopodobienstwo, q.tresc])) } }; }) : [] };
    };
    /* świeże dane przy każdym włączeniu, a potem co 10 minut, dopóki warstwa jest widoczna */
    const ZYWE = {}, zywa = (id, fn, licz) => {
      const Z = ZYWE[id] = { t: 0, c: 0 }, pokaz = d => { const e = document.querySelector(`#x-leg-${id} [data-stan]`); if (e) e.textContent = licz(d); };
      const pobierz = async () => { const d = await fn(); Z.t = Date.now(); Z.d = d; pokaz(d); return d; };
      return { url: "imgw-" + id, fetch: pobierz, legendInit: () => Z.d && pokaz(Z.d), onToggle: on => { clearInterval(Z.c); if (!on) return; const od = () => { if (Date.now() - Z.t > 54e4) pobierz().then(d => map.getSource("x-" + id)?.setData(d)).catch(() => {}); }; od(); Z.c = setInterval(od, 6e5); } };
    };
    const stan = '<p class="terr-unit" data-stan></p>', IM = "Źródłem pochodzenia danych jest IMGW-PIB, dane zostały przetworzone.";
    const PG = { t: ["Temperatura", ["step", ["get", "t"], "#4b3f9e", -10, "#2f6fb7", -5, "#5aa7d6", 0, "#a9d3e3", 5, "#c9deb0", 10, "#f2dc83", 20, "#ee9a4d", 28, "#cf4436"], [["#4b3f9e", "poniżej −10°C"], ["#2f6fb7", "−10 do −5"], ["#5aa7d6", "−5 do 0"], ["#a9d3e3", "0 do 5"], ["#c9deb0", "5 do 10"], ["#f2dc83", "10 do 20"], ["#ee9a4d", "20 do 28"], ["#cf4436", "od 28°C"]], ["concat", ["to-string", ["round", ["get", "t"]]], "°"]],
      w: ["Wiatr", ["step", ["get", "w"], "#c3d9e3", 3, "#8fbace", 6, "#5b93ad", 10, "#e0953c", 15, "#c2352b"], [["#c3d9e3", "słaby, do 3 m/s"], ["#8fbace", "3 do 6"], ["#5b93ad", "6 do 10"], ["#e0953c", "silny, 10 do 15"], ["#c2352b", "od 15 m/s"]], ["to-string", ["round", ["get", "w"]]]],
      o: ["Deszcz i śnieg", ["step", ["get", "o"], "#b4c0c6", .1, "#8ec1e0", .5, "#3f86c0", 2, "#1b4f80"], [["#b4c0c6", "nie pada"], ["#8ec1e0", "słabo"], ["#3f86c0", "od 0,5 mm w 10 minut"], ["#1b4f80", "ulewa, od 2 mm"]], ["concat", ["to-string", ["get", "o"]], " mm"]] };
    const pgF = () => ["has", XW["pogoda-teraz"]], pgR = () => XW["pogoda-teraz"] === "o" ? ["interpolate", ["linear"], ["zoom"], 5, ["case", [">", ["get", "o"], 0], 6, 3], 10, ["case", [">", ["get", "o"], 0], 13, 6]] : ["interpolate", ["linear"], ["zoom"], 5, 7, 6.5, 11, 8, 14, 11, 18];
    const pgL = () => XW["pogoda-teraz"] === "o" ? ["case", [">", ["get", "o"], 0], PG.o[3], ""] : PG[XW["pogoda-teraz"]][3];
    const STR = { a: ["ponad stanem alarmowym", "#c2352b"], o: ["ponad stanem ostrzegawczym", "#e8890c"], n: ["poniżej progów", "#3f86c0"], b: ["bez ustalonych progów", "#9aa7af"] }, OST = { 1: ["pierwszy stopień", "#f7d354"], 2: ["drugi stopień", "#f0942e"], 3: ["trzeci stopień", "#cf3b2f"] };

    return [
      { id: "ochrona", naListe: 1, box: "terrainLayers", label: "Ochrona przyrody", desc: "Parki, rezerwaty, Natura 2000 i pomniki przyrody", kw: "ochrona przyrody park narodowy krajobrazowy rezerwat natura 2000 pomnik przyrody użytek ekologiczny gdoś obszar chroniony",
        icon: ["shield-check", "#2b8a3e"], tiles: () => wms("https://sdi.gdos.gov.pl/wms", "ObszaryChronionegoKrajobrazu,ParkiKrajobrazowe,ObszarySpecjalnejOchrony,SpecjalneObszaryOchrony,ParkiNarodowe,Rezerwaty,ZespolyPrzyrodniczoKrajobrazowe,UzytkiEkologiczne,StanowiskaDokumentacyjne,PomnikiPrzyrody".split(",").map(q => "GDOS:" + q).join(",")), rozm: 512, minz: 6, attr: "GDOŚ", layers: obraz("ochrona", .62),
        legend: () => legendRow([["#4daf4a", "park narodowy", "box"], ["#ff7f00", "rezerwat", "box"], ["#f2ee2b", "park krajobrazowy, jaśniej otulina", "box"], ["#d4956a", "obszar chronionego krajobrazu", "box"], ["#e41a1c", "Natura 2000, siedliska", "box"], ["#377eb8", "Natura 2000, ptaki", "box"], ["#7cfc00", "użytek ekologiczny", "box"], ["#e600a8", "zespół przyrodniczo-krajobrazowy", "box"], ["#0b7a2b", "pomnik przyrody", "box"]]) + note("Kolory nakładają się, gdy miejsce chroni kilka form naraz. Stuknij mapę, a dostaniesz nazwy. Źródło: GDOŚ, Centralny Rejestr Form Ochrony Przyrody."),
        async pytaj(ll) {
          const c = map.getContainer(), b = map.getBounds(), q = map.project(ll), T = Object.keys(OCH).map(k => "GDOS:" + k).join(","), R = 6378137, X = x => x * Math.PI / 180 * R, Y = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * R;
          const j = await js("https://sdi.gdos.gov.pl/wms?" + new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetFeatureInfo", LAYERS: T, QUERY_LAYERS: T, STYLES: "", SRS: "EPSG:3857", BBOX: [X(b.getWest()), Y(b.getSouth()), X(b.getEast()), Y(b.getNorth())].join(","), WIDTH: c.clientWidth, HEIGHT: c.clientHeight, X: Math.round(q.x), Y: Math.round(q.y), BUFFER: 8, FEATURE_COUNT: 14, INFO_FORMAT: "application/json", propertyName: Object.keys(OCH).map(() => "(nazwa)").join("") }), 20000);
          const S = new Map(); for (const f of j.features || []) { const k = f.id.split(".")[0], n = zwykle(f.properties?.nazwa); if (OCH[k] && !S.has(k + n)) S.set(k + n, [k, n]); }
          const O = [...S.values()].sort((a, d) => Object.keys(OCH).indexOf(a[0]) - Object.keys(OCH).indexOf(d[0])); if (!O.length) return { title: "Poza ochroną przyrody", body: "<p>W tym miejscu nie ma żadnej formy ochrony przyrody.</p>" };
          return { title: O[0][1] || OCH[O[0][0]], body: O.map(([k, n]) => w(OCH[k], n || "bez nazwy")).join("") };
        }, src: "GDOŚ, Centralny Rejestr Form Ochrony Przyrody" },

      { id: "geologia", box: "terrainLayers", label: "Mapa geologiczna", desc: "Co leży pod trawą: piaski, gliny, skały i torfy", kw: "geologia mapa geologiczna piaski gliny skały torfy lessy lodowiec czwartorzęd pig podłoże grunt",
        icon: ["stack", "#a07b2c"], tiles: () => pig("kartografia/mgp500k_2022", "6,5"), rozm: 512, minz: 5, maxz: 11, attr: "PIG-PIB", layers: obraz("geologia", .68),
        legend: () => legendRow([["#f0dcb4", "lessy i gliny pylaste", "box"], ["#a9da92", "osady w dolinach rzek", "box"], ["#cfa07a", "gliny zostawione przez lodowiec", "box"], ["#fbf189", "piaski i żwiry", "box"], ["#6bbf3a", "torfy", "box"], ["#ff9f7a", "skały na powierzchni", "box"]]) + note("Mapa Geologiczna Polski 1:500 000 pokazuje osady, które leżą najbliżej powierzchni. Barw jest kilkadziesiąt, więc stuknij miejsce, a powiemy, co tam jest. Źródło: PIG-PIB."),
        async pytaj(ll) { const r = (await pytajPig("kartografia/mgp500k_2022", "6", ll, 1))[0]?.a; if (!r) return null; return { title: duza(bez(r["Opis wydzielenia"]) || "Mapa geologiczna"), body: w("Jak powstały", duza(bez(r["Procesy geologiczne"]))) + w("Kiedy", bez(r.Stratygrafia)) + "<p class=\"muted small\">Mapa w skali 1:500 000 upraszcza granice. Pod dom zamawia się badanie gruntu.</p>" }; }, src: "PIG-PIB, Mapa Geologiczna Polski 1:500 000, 2022" },

      { id: "geostanowiska", naListe: 1, box: "terrainLayers", punkty: 1, label: "Ciekawostki geologiczne", desc: "Skałki, odsłonięcia, głazy i dawne wyrobiska", kw: "geostanowiska geologia skałki odsłonięcia głazy narzutowe jaskinie kamieniołom skamieniałości minerały wycieczka",
        icon: ["mountains", "#7a5c3a"], tiles: () => pig("geosrodowisko/geostanowiska", "0"), rozm: 512, minz: 6, attr: "PIG-PIB", layers: obraz("geostanowiska", 1),
        legend: () => note("Znaki jak w rejestrze geologów: romby to odsłonięte skały, młotki to ślady górnictwa, kółka to źródła i inne wody, trójkąty to formy rzeźby. Stuknij znak, żeby poznać nazwę. Źródło: PIG-PIB, Centralny Rejestr Geostanowisk Polski."),
        async pytaj(ll) { const R = await pytajPig("geosrodowisko/geostanowiska", "0", ll, 14), r = R[0]?.a; if (!r) return null; const g = (...k) => { for (const q of k) if (bez(r[q])) return bez(r[q]); return ""; }; return { title: zwykle(g("Geostanowisko", "NAZWA")) || "Geostanowisko", body: w("Rodzaj", g("Typ obiektu", "TYPOBIEKTU")) + w("Gmina", g("Gmina", "GMINA")) + w("Stan", g("Stan zachowania", "AS_STANZACH1")) + w("Jak dojść", g("Dostępność", "AS_DOSTEPNOSC1")) + w("Ochrona", g("Stan ochrony", "STAN_OCHRONY")) + reszta(R.length) }; }, src: "PIG-PIB, Centralny Rejestr Geostanowisk Polski" },

      { id: "zielen", box: "terrainLayers", label: "Zieleń z lotu ptaka", desc: "Gdzie rośnie zdrowa roślinność, a gdzie jest beton", kw: "zieleń ndvi roślinność wegetacja drzewa beton trawniki upały wyspa ciepła zdjęcie lotnicze podczerwień",
        icon: ["leaf", "#3f9142"], tiles: () => wms(`${GPW}/service/PZGIK/ORTO/WMS/NDVI`, "0"), rozm: 512, minz: 11, attr: "GUGiK, geoportal.gov.pl", layers: obraz("zielen", .75),
        legend: () => legendRow([["#2f8a3a", "bujna zieleń, lasy", "box"], ["#a7d18b", "trawy i uprawy", "box"], ["#f6eec0", "rzadka roślinność", "box"], ["#ef7d50", "goła ziemia, dachy, beton", "box"], ["#e02b1d", "woda", "box"]]) + note("Wskaźnik NDVI liczony ze zdjęć lotniczych w podczerwieni. Pole po żniwach wygląda jak beton, bo liczy się dzień zdjęcia. Źródło: GUGiK, geoportal.gov.pl.") },

      { id: "nadlesnictwa", naListe: 1, box: "terrainLayers", label: "Nadleśnictwa i oddziały leśne", desc: "Kto gospodaruje w lesie i jaki numer ma oddział", kw: "nadleśnictwo leśnictwo oddział leśny numer słupek lasy państwowe bdl podział lasu",
        icon: ["tree", "#2f7d3b"], tiles: () => wms("https://mapserver.bdl.lasy.gov.pl/ArcGIS/services/WMS_BDL/MapServer/WMSServer", "5,4,3,2"), rozm: 512, minz: 7, attr: "Bank Danych o Lasach", layers: obraz("nadlesnictwa", 1),
        legend: () => legendRow([["#5ee617", "granica nadleśnictwa", "line"], ["#343a40", "oddziały leśne, po przybliżeniu", "dash"]]) + note("Numery oddziałów stoją w lesie na kamiennych słupkach. Pomagają trafić na miejsce i wezwać pomoc. Źródło: Lasy Państwowe, Bank Danych o Lasach.") },

      { id: "gzwp", naListe: 1, box: "terrainLayers", label: "Wielkie zbiorniki wód pod ziemią", desc: "Główne zbiorniki, z których Polska pije wodę", kw: "gzwp zbiornik wód podziemnych woda pitna wody podziemne studnia warstwa wodonośna",
        icon: ["drop", "#5f3dc4"], tiles: () => pig("hydrogeologia/gzwp", "0,1,2"), rozm: 512, minz: 5, attr: "PIG-PIB", layers: obraz("gzwp", .85),
        legend: () => legendRow([["#b9b5dd", "zbadany główny zbiornik", "box"], ["#fbe6c0", "zbiornik jeszcze niezbadany", "box"], ["#bff0e0", "zbiornik lokalny", "box"]]) + note("To nie podziemne jeziora, tylko skały i piaski nasączone wodą. Stuknij zbiornik, żeby poznać nazwę i głębokość. Źródło: PIG-PIB."),
        async pytaj(ll) { const r = (await pytajPig("hydrogeologia/gzwp", "0,1,2", ll, 1))[0]?.a; if (!r) return null; const d = bez(r["Głębokość do [m]"]); return { title: bez(r["Nazwa GZWP"]) || "Zbiornik wód podziemnych", body: w("Numer", bez(r["Nr GZWP"])) + w("Powierzchnia", bez(r["Powierzchnia [km2]"]) && `${bez(r["Powierzchnia [km2]"])} km²`) + w("Głębokość wody", d && `${bez(r["Głębokość od [m]"]) || 0} do ${d} m`) + w("Woda krąży w skale", { porowy: "między ziarnami piasku", szczelinowy: "w szczelinach", krasowy: "w kanałach i jaskiniach", "krasowo-szczelinowy": "w szczelinach i kanałach krasowych", "szczelinowo-krasowy": "w szczelinach i kanałach krasowych", "szczelinowo-porowy": "w szczelinach i między ziarnami" }[bez(r["Typ ośrodka"])] || bez(r["Typ ośrodka"])) + w("Zbadany w roku", bez(r["Rok udokumentowania"])) }; }, src: "PIG-PIB, Główne Zbiorniki Wód Podziemnych" },

      { id: "studnie", naListe: 1, box: "terrainLayers", punkty: 1, label: "Studnie głębinowe", desc: "Studnie i źródła z banku danych hydrogeologów", kw: "studnia głębinowa odwiert woda ujęcie wody hydrogeologia bank hydro głębokość studni",
        icon: ["drop", "#1c6fb5"], tiles: () => pig("hydrogeologia/cbdh_otwory", "0"), rozm: 512, minz: 12, attr: "PIG-PIB", layers: obraz("studnie", 1),
        legend: () => note("Niebieskie znaki to studnie z numerami z banku danych. Stuknij znak, żeby sprawdzić głębokość i rok. Widoczne po przybliżeniu. Źródło: PIG-PIB, Centralny Bank Danych Hydrogeologicznych."),
        async pytaj(ll) { const R = await pytajPig("hydrogeologia/cbdh_otwory", "0", ll, 12), r = R[0]?.a; if (!r) return null; const z = q => Object.entries(r).find(([k, v]) => q.test(k) && bez(v))?.[1]; const g = z(/głęboko/i); return { title: zwykle(bez(z(/^(nazwa|miejscowo)/i)).replace(/^\d{5,}\s*-\s*/, "")) || "Studnia głębinowa", body: w("Numer", z(/^(nr|numer|id)/i)) + w("Głębokość", g && `${g} m`) + w("Rok", z(/^rok/i)) + w("Rodzaj", z(/^(rodzaj|typ)/i)) + w("Woda z warstw", z(/^stratygrafia/i)) + reszta(R.length) }; }, src: "PIG-PIB, Centralny Bank Danych Hydrogeologicznych" },

      { id: "podtopienia", box: "terrainLayers", label: "Podtopienia od wód gruntowych", desc: "Tu po długich deszczach woda wychodzi z ziemi", kw: "podtopienia wody gruntowe wysoka woda mokra piwnica podmokłe dolina zalanie",
        icon: ["waves", "#3f7fd0"], tiles: () => pig("hydrogeologia/podtopienia", "0"), rozm: 512, minz: 7, maxz: 13, attr: "PIG-PIB", layers: obraz("podtopienia", .9),
        legend: () => legendRow([["#8fb8ee", "możliwe podtopienia", "box"]]) + note("Doliny, w których woda gruntowa potrafi podejść pod powierzchnię. To co innego niż powódź z rzeki: wał tu nie pomoże. Mapa w małej skali, granice są przybliżone. Źródło: PIG-PIB.") },

      { id: "koncesje", naListe: 1, box: "terrainLayers", punkty: 1, label: "Poszukiwania złóż", desc: "Gdzie firmy szukają gazu, ropy, miedzi i gorących wód", kw: "koncesje poszukiwanie złóż gaz ropa miedź węgiel metan wody termalne geotermia odwiert koncesja",
        icon: ["shovel", "#5c6b2f"], tiles: () => pig("surowce_mineralne/koncesje", "2,1,0,3,4"), rozm: 512, minz: 5, attr: "PIG-PIB", layers: obraz("koncesje", .85),
        legend: () => note("Każde pole to obszar, na którym ktoś ma zgodę na poszukiwania. Stuknij je, żeby sprawdzić, czego i kto szuka. Źródło: PIG-PIB."),
        async pytaj(ll) { const R = await pytajPig("surowce_mineralne/koncesje", "0,1,2,3,4", ll, 6), r = R[0]?.a; if (!r) return null; const z = q => bez(Object.entries(r).find(([k, v]) => q.test(k) && bez(v))?.[1]); return { title: zwykle(z(/^Nazwa/i)) || "Poszukiwania złóż", body: w("Szukają", z(/^Kopalina/i)) + w("Kto", z(/^(Grupa|Koncesjonariusz|Inwestor|Podmiot|Nazwa firmy)/i)) + w("Zgoda na", z(/^Rodzaj/i)) + w("Decyzja z dnia", z(/^Data dec/i)) + reszta(R.length) }; }, src: "PIG-PIB, koncesje na poszukiwanie i rozpoznawanie złóż" },

      { id: "odwierty", naListe: 1, box: "terrainLayers", punkty: 1, label: "Odwierty geologiczne", desc: "Miejsca, w których geolodzy zajrzeli pod ziemię", kw: "odwiert wiercenie otwór wiertniczy geologia badanie gruntu głębokość rdzeń",
        icon: ["target", "#8a5a2b"], tiles: () => pig("cbdg_otwory", "0"), rozm: 512, minz: 11, attr: "PIG-PIB", layers: obraz("odwierty", 1),
        legend: () => legendRow([["#f2e600", "odwiert"], ["#e8262a", "odwiert z danymi w archiwum"]]) + note("Stuknij znak, żeby sprawdzić, jak głęboko wiercono, kiedy i po co. Widoczne po przybliżeniu. Źródło: PIG-PIB, Centralna Baza Danych Geologicznych."),
        async pytaj(ll) { const R = await pytajPig("cbdg_otwory", "0", ll, 12), r = R[0]?.a; if (!r) return null; const g = bez(r["Głębokość [m]"]); return { title: `Odwiert ${zwykle(r.Nazwa)}`, body: w("Głębokość", g && `${g} m`) + w("Rok", bez(r["Rok wiercenia"])) + w("Po co", bez(r["Cel wiercenia"])) + w("Dowiercili się do warstw", bez(r.Stratygrafia)) + w("Miejscowość", bez(r["Miejscowość"])) + reszta(R.length) }; }, src: "PIG-PIB, Centralna Baza Danych Geologicznych" },

      { id: "uzbrojenie", box: "terrainLayers", label: "Rury i kable pod ziemią", desc: "Woda, kanalizacja, gaz, ciepło, prąd i telefony", kw: "uzbrojenie terenu rury kable wodociąg kanalizacja gaz ciepło prąd światłowód telekomunikacja kiut sieci podziemne media",
        icon: ["plug", "#c92a2a"], tiles: () => wms(`${INT}/KrajowaIntegracjaUzbrojeniaTerenu`, "przewod_wodociagowy,przewod_kanalizacyjny,przewod_gazowy,przewod_cieplowniczy,przewod_elektroenergetyczny,przewod_telekomunikacyjny,przewod_specjalny,przewod_urzadzenia"), rozm: 512, minz: 16, attr: "GUGiK, powiaty", layers: obraz("uzbrojenie", 1),
        legend: () => legendRow([["#0000fb", "woda", "line"], ["#7c2f00", "kanalizacja", "line"], ["#bfbf00", "gaz", "line"], ["#ce00ce", "ciepło", "line"], ["#fb0000", "prąd", "line"], ["#fb8d00", "telefon i internet", "line"]]) + note("Rysują to serwery powiatów, więc mapa pojawia się po chwili, a w niektórych powiatach jest pusta. Przed kopaniem zamów mapę w starostwie. Źródło: GUGiK, krajowa integracja uzbrojenia terenu.") },

      { id: "uzytki", box: "terrainLayers", label: "Użytki i klasy ziemi", desc: "Granice pól, łąk, lasów i klas gleby w ewidencji", kw: "użytki gruntowe klasa ziemi klasoużytki bonitacja grunty orne pastwisko łąka ewidencja gruntów r iiia",
        icon: ["grains", "#24a024"], tiles: () => wms(`${INT}/KrajowaIntegracjaEwidencjiGruntow`, "uzytki,kontury"), rozm: 512, minz: 16, attr: "GUGiK, powiaty", layers: obraz("uzytki", 1),
        legend: () => legendRow([["#24bc24", "granica klasy gleby", "line"], ["#000080", "granica użytku: pole, łąka, las, droga", "line"]]) + note("Im niższa klasa, tym lepsza ziemia: klasy I do III są chronione. Klasę w danym miejscu poda narzędzie „Zmierz”. Źródło: GUGiK, krajowa integracja ewidencji gruntów.") },

      { id: "kowr", box: "terrainLayers", label: "Ziemia państwowa (KOWR)", desc: "Grunty rolne, którymi gospodaruje państwo", kw: "kowr grunty państwowe skarb państwa ziemia rolna dzierżawa agencja nieruchomości rolnych pgr zasób",
        icon: ["bank", "#1f9d63"], tiles: () => wms(`${GPW}/ext/KOWR`, "dzialki_pkt,dzialki"), rozm: 512, minz: 14, attr: "KOWR", layers: obraz("kowr", .6),
        legend: () => legendRow([["#54fb9a", "ziemia w zasobie państwa", "box"]]) + note("Z daleka widać kropki z liczbą, po przybliżeniu granice. Najwięcej jest jej tam, gdzie były PGR-y. Źródło: Krajowy Ośrodek Wsparcia Rolnictwa, geoportal.gov.pl.") },

      { id: "osnowa", box: "terrainLayers", label: "Punkty geodetów", desc: "Znaki, od których geodeta zaczyna pomiar", kw: "osnowa geodezyjna punkt geodezyjny reper geodeta pomiar znak kamień graniczny",
        icon: ["crosshair", "#6b5e00"], tiles: () => wms(`${INT}/KrajowaIntegracjaSzczegolowychOsnowGeodezyjnych`, "osnowa-XYH,osnowa-XY,osnowa-H"), rozm: 512, minz: 14, attr: "GUGiK, powiaty", layers: obraz("osnowa", 1),
        legend: () => legendRow([["#fff200", "znak geodezyjny", "box"]]) + note("Betonowe słupki, metalowe trzpienie i repery w ścianach domów. Ich zniszczenie jest karalne. Źródło: GUGiK, krajowa integracja osnów geodezyjnych.") },

      { id: "pogoda-teraz", box: "terrainLayers", label: "Pogoda teraz", desc: "Temperatura, wiatr i opady ze stacji IMGW", kw: "pogoda teraz temperatura wiatr deszcz śnieg opad stacja meteorologiczna imgw na żywo ile stopni", icon: ["sun", "#e8890c"], attr: "IMGW-PIB",
        ...zywa("pogoda-teraz", pogoda, d => `${d.features.length} stacji, ostatni pomiar ${d.features.map(f => f.properties.kt).filter(q => q.length < 6).sort().pop() || ""}`),
        layers: s => [{ id: "x-pogoda-teraz", type: "circle", source: s, filter: pgF(), layout: { "circle-sort-key": ["coalesce", ["get", "o"], 0] }, paint: { "circle-color": PG[XW["pogoda-teraz"]][1], "circle-radius": pgR(), "circle-stroke-color": "#fff", "circle-stroke-width": 1.2 } }, lbl("x-pogoda-teraz-n", s, pgL(), { srodek: 1, minzoom: 6.2, size: 12, filter: pgF(), sort: ["*", -1, ["coalesce", ["get", "h"], 0]] })],
        wybierz: () => { const m = map, id = "x-pogoda-teraz"; if (!m.getLayer(id)) return; m.setFilter(id, pgF()); m.setFilter(id + "-n", pgF()); m.setPaintProperty(id, "circle-color", PG[XW["pogoda-teraz"]][1]); m.setPaintProperty(id, "circle-radius", pgR()); m.setLayoutProperty(id + "-n", "text-field", pgL()); },
        legend: () => wybor("pogoda-teraz", Object.entries(PG).map(([k, v]) => [k, v[0]])) + legendRow(PG[XW["pogoda-teraz"]][2]) + stan + note(IM),
        card: p => ({ title: p.n, src: "IMGW-PIB, dane przetworzone", body: (p.t != null ? `<p><b>${fmt(p.t, 1)}°C</b>${p.g != null ? `, przy gruncie ${fmt(p.g, 1)}°C` : ""}</p>` : "") + w("Wiatr", p.w != null && `${p.w < .3 ? "cisza" : `${p.wk != null ? wiatr(p.wk) + " " : ""}${fmt(p.w, 1)} m/s`}${p.wp ? `, w porywach ${fmt(p.wp, 0)} m/s` : ""}`) + (p.o != null ? w("Opad w ostatnich 10 minutach", p.o ? `${fmt(p.o, 1)} mm` : "nie pada") : "") + w("Wilgotność", p.wi != null && `${fmt(p.wi, 0)}%`) + w("Wysokość", p.h != null && `${fmt(p.h, 0)} m n.p.m.`) + `<p class="muted small">Pomiar z ${esc(p.kt)}</p>` }) },

      { id: "rzeki-teraz", box: "terrainLayers", label: "Stan rzek teraz", desc: "Poziom wody na wodowskazach IMGW, na żywo", kw: "stan rzek poziom wody wodowskaz powódź stan alarmowy ostrzegawczy wisła odra warta imgw na żywo hydrologia", icon: ["waves", "#c2352b"], attr: "IMGW-PIB",
        ...zywa("rzeki-teraz", rzeki, d => { const n = k => d.features.filter(f => f.properties.k === k).length, a = n("a"), o = n("o"); return `Teraz ponad stanem alarmowym: ${a}, ponad ostrzegawczym: ${o}. Wodowskazów z pomiarem: ${d.features.length}.`; }),
        layers: s => [{ id: "x-rzeki-teraz", type: "circle", source: s, layout: { "circle-sort-key": ["match", ["get", "k"], "a", 3, "o", 2, "n", 1, 0] }, paint: { "circle-color": ["match", ["get", "k"], ...Object.entries(STR).flatMap(([k, v]) => [k, v[1]]), "#9aa7af"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "k"], ["a", "o"], 7, 3.5], 11, ["match", ["get", "k"], ["a", "o"], 12, 8]], "circle-stroke-color": "#fff", "circle-stroke-width": 1.3 } }, lbl("x-rzeki-teraz-n", s, ["concat", ["get", "n"], "\n", ["to-string", ["get", "s"]], " cm"], { minzoom: 9.5 })],
        legend: () => legendRow(Object.values(STR).map(v => [v[1], v[0]])) + stan + note(IM),
        card: p => ({ title: `${p.r}, ${p.n}`, src: "IMGW-PIB, dane przetworzone", body: `<p class="gs-st"><i style="background:${STR[p.k][1]}"></i>${STR[p.k][0]}</p>` + w("Stan wody", `${fmt(p.s, 0)} cm`) + w("Stan ostrzegawczy", p.o && `${fmt(p.o, 0)} cm`) + w("Stan alarmowy", p.a && `${fmt(p.a, 0)} cm`) + w("Przepływ", p.q != null && `${fmt(p.q, p.q < 10 ? 2 : 0)} m³ na sekundę`) + w("Temperatura wody", p.t != null && `${fmt(p.t, 1)}°C`) + `<p class="muted small">Pomiar z ${esc(p.kt)}. Zero wodowskazu nie leży na dnie, więc to nie jest głębokość rzeki.</p>` }) },

      { id: "ostrzezenia", box: "terrainLayers", label: "Ostrzeżenia pogodowe", desc: "Aktualne ostrzeżenia IMGW dla powiatów", kw: "ostrzeżenie pogodowe burza wichura mróz upał gołoledź mgła śnieżyca alert imgw stopień", icon: ["warning", "#e0953c"], attr: "IMGW-PIB", fillClick: true,
        ...zywa("ostrzezenia", ostrzezenia, d => d.O ? `Teraz obowiązuje: ${[...new Set(d.features.flatMap(f => f.properties.n.split(", ")))].join(", ").toLowerCase()}.` : "Teraz nie ma żadnego ostrzeżenia."),
        layers: s => [{ id: "x-ostrzezenia", type: "fill", source: s, paint: { "fill-antialias": false, "fill-opacity": .5, "fill-color": ["match", ["get", "k"], 3, OST[3][1], 2, OST[2][1], OST[1][1]] } }],
        legend: () => legendRow(Object.values(OST).map(v => [v[1], v[0], "box"])) + stan + note(IM),
        card: p => { const T = JSON.parse(p.T || "[]"); return T.length ? { title: T.map(q => q[0]).join(", "), blisko: true, src: "IMGW-PIB, dane przetworzone", body: T.map(q => `<p class="gs-st"><i style="background:${(OST[q[1]] || OST[1])[1]}"></i>${esc(T.length > 1 ? `${q[0]}, ${(OST[q[1]] || OST[1])[0]}` : duza((OST[q[1]] || OST[1])[0]))}</p><p>${esc(q[5] || "")}</p>` + w("Od", doKiedy(q[2])) + w("Do", doKiedy(q[3])) + w("Prawdopodobieństwo", q[4] && `${q[4]}%`)).join("") } : null; } }
    ];
  }
  return { warstwy };
})();
