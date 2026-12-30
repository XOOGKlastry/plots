/* Dane o terenie: Spis 2021 (obwody spisowe), nowe inwestycje (GUNB RWDZ), ruchy terenu (EGMS przez PIG-PIB),
   drzewostany (Bank Danych o Lasach), osuwiska (SOPO), tereny górnicze i złoża (MIDAS), warunki dla pomp ciepła (MPGN),
   ruch na drogach krajowych (GDDKiA GPR 2025). Warstwy w panelu i sekcja „Teren i otoczenie” w karcie miejsca. */
(function () {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, BASE = app.base, DZ = window.WYDANIE === "dzialki";
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services";
  const arcExport = (svc, layers) => `${PIG}/${svc}/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&dpi=96&format=png32&transparent=true&layers=show:${layers}&f=image`;
  const GAT = { SO: ["sosna", "#e3b94f"], "ŚW": ["świerk", "#2f6b3a"], JD: ["jodła", "#3f8f6a"], MD: ["modrzew", "#9bbf4a"], DG: ["daglezja", "#5a8f3c"],
    DB: ["dąb", "#8c6d31"], BK: ["buk", "#c0712f"], BRZ: ["brzoza", "#efe08a"], OL: ["olsza", "#6aa6a0"], OS: ["osika", "#c9d97a"], GB: ["grab", "#a07d5a"],
    JS: ["jesion", "#7e9c6b"], KL: ["klon", "#d08a4e"], JW: ["jawor", "#d08a4e"], LP: ["lipa", "#d7b77a"], TP: ["topola", "#a9bfd8"], WB: ["wierzba", "#9ccc65"],
    AK: ["robinia", "#d4a5a5"], WZ: ["wiąz", "#b39a6b"], CZR: ["czereśnia", "#d98c8c"], SO_: ["", ""] };
  const gatName = c => { const k = String(c || "").split(".")[0]; return (GAT[k] || [k.toLowerCase() || "brak danych"])[0]; };
  const FUN = { GOSP: "gospodarczy", OCHR: "ochronny", REZ: "rezerwat", "OCH": "ochronny" };
  const KAT = { I: "dom jednorodzinny", XIII: "budynek wielorodzinny", XVII: "budynek przemysłowy", XVIII: "magazyn", XVI: "budynek handlowy lub biurowy", XIV: "hotel", XII: "budynek użyteczności publicznej", IX: "kultura, nauka, sport", XI: "szkoła, szpital", II: "budynek gospodarczy", III: "budynek gospodarczy", IV: "budynek gospodarczy", XXX: "stacja paliw", XXVIII: "elektrownia" };
  const katName = k => KAT[k] || "inny obiekt";
  /* Nowe inwestycje: kwadratowe znaczki z budynkiem, żeby nie myliły się z okrągłymi znaczkami usług z modułu odległości. */
  const GLYPH = {"house": "M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z", "buildings": "M240,208H224V96a16,16,0,0,0-16-16H144V32a16,16,0,0,0-24.88-13.32L39.12,72A16,16,0,0,0,32,85.34V208H16a8,8,0,0,0,0,16H240a8,8,0,0,0,0-16ZM208,96V208H144V96ZM48,85.34,128,32V208H48ZM112,112v16a8,8,0,0,1-16,0V112a8,8,0,1,1,16,0Zm-32,0v16a8,8,0,0,1-16,0V112a8,8,0,1,1,16,0Zm0,56v16a8,8,0,0,1-16,0V168a8,8,0,0,1,16,0Zm32,0v16a8,8,0,0,1-16,0V168a8,8,0,0,1,16,0Z", "factory": "M116,176a8,8,0,0,1-8,8H80a8,8,0,0,1,0-16h28A8,8,0,0,1,116,176Zm60-8H148a8,8,0,0,0,0,16h28a8,8,0,0,0,0-16Zm64,48a8,8,0,0,1-8,8H24a8,8,0,0,1,0-16h8V88a8,8,0,0,1,12.8-6.4L96,120V88a8,8,0,0,1,12.8-6.4l38.74,29.05L159.1,29.74A16.08,16.08,0,0,1,174.94,16h18.12A16.08,16.08,0,0,1,208.9,29.74l15,105.13s.08.78.08,1.13v72h8A8,8,0,0,1,240,216Zm-77.86-94.4,8.53,6.4h36.11L193.06,32H174.94ZM48,208H208V144H168a8,8,0,0,1-4.8-1.6l-14.4-10.8,0,0L112,104v32a8,8,0,0,1-12.8,6.4L48,104Z", "storefront": "M232,96a7.89,7.89,0,0,0-.3-2.2L217.35,43.6A16.07,16.07,0,0,0,202,32H54A16.07,16.07,0,0,0,38.65,43.6L24.31,93.8A7.89,7.89,0,0,0,24,96h0v16a40,40,0,0,0,16,32v72a8,8,0,0,0,8,8H208a8,8,0,0,0,8-8V144a40,40,0,0,0,16-32V96ZM54,48H202l11.42,40H42.61Zm50,56h48v8a24,24,0,0,1-48,0Zm-16,0v8a24,24,0,0,1-35.12,21.26,7.88,7.88,0,0,0-1.82-1.06A24,24,0,0,1,40,112v-8ZM200,208H56V151.2a40.57,40.57,0,0,0,8,.8,40,40,0,0,0,32-16,40,40,0,0,0,64,0,40,40,0,0,0,32,16,40.57,40.57,0,0,0,8-.8Zm4.93-75.8a8.08,8.08,0,0,0-1.8,1.05A24,24,0,0,1,168,112v-8h48v8A24,24,0,0,1,204.93,132.2Z", "crane": "M228.12,17.14a8,8,0,0,0-7.88-.2L102,80H32A16,16,0,0,0,16,96V200a16,16,0,0,0,16,16h88a16,16,0,0,0,16-16V168a7.81,7.81,0,0,0-.34-2.3L113.54,92,216,37.33V160H200v-8a8,8,0,0,0-16,0v8a16,16,0,0,0,16,16h16a16,16,0,0,0,16-16V24A8,8,0,0,0,228.12,17.14ZM98.05,96l19.2,64H64V96ZM48,96v64H32V96ZM32,200h0V176h88v24Z"};
  const GUNB = [["dom", "#2e7d32", "house", "domy"], ["blok", "#1565c0", "buildings", "bloki"], ["prz", "#6d4c41", "factory", "przemysł, magazyny"], ["usl", "#8e24aa", "storefront", "usługi"], ["inne", "#757575", "crane", "inne"]];
  const gunbKey = ["match", ["get", "kat"], "I", "gunb-dom", "XIII", "gunb-blok", ["XVII", "XVIII"], "gunb-prz", ["XVI", "XIV", "XII", "IX", "XI"], "gunb-usl", "gunb-inne"];
  const gunbColor = ["match", ["get", "kat"], "I", "#2e7d32", "XIII", "#1565c0", ["XVII", "XVIII"], "#6d4c41", ["XVI", "XIV", "XII", "IX", "XI"], "#8e24aa", "#757575"];
  const gunbIcons = { "icon-image": gunbKey, "icon-size": ["interpolate", ["linear"], ["zoom"], 12, .5, 14, .75, 17, 1], "icon-allow-overlap": ["step", ["zoom"], false, 15, true], "icon-padding": 0 };
  const GUNB_LOCAL_CITIES=window.Punkt?.gunbLocalCities||[], GUNB_LOCAL_EMPTY={type:"FeatureCollection",features:[]};
  const gunbSource=c=>"terr-gunb-"+c.key, gunbArea=c=>gunbSource(c)+"-area";
  const gunbMapData=new Map(), gunbMapPending=new Map();
  function refreshGunbLocal() {
    if(!document.getElementById("terr-gunb")?.checked||map.getZoom()<10)return;
    const b=map.getBounds();
    for(const c of GUNB_LOCAL_CITIES){
      const source=gunbSource(c),[w,s,e,n]=c.bbox;
      if(!map.getSource(source)||b.getEast()<w||b.getWest()>e||b.getNorth()<s||b.getSouth()>n||gunbMapData.has(c.key)||gunbMapPending.has(c.key))continue;
      gunbMapPending.set(c.key,window.Punkt.gunbLocal(c.key).then(d=>{
        const data=window.Punkt.gunbLocalFeatures(d);gunbMapData.set(c.key,data);map.getSource(source)?.setData(data);
      }).catch(()=>app.toast("Uzupełnienie GUNB – "+c.label+" – chwilowo niedostępne.")).finally(()=>gunbMapPending.delete(c.key)));
    }
  }
  map.on("moveend",refreshGunbLocal);
  const SQ = 22, SPR = 2, sqCache = {};
  function sqBadge(col, glyph) {
    const n = SQ * SPR, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d");
    const rr = (o, rad) => { x.beginPath(); x.roundRect(o, o, n - 2 * o, n - 2 * o, rad); };
    x.shadowColor = "rgba(0,0,0,.3)"; x.shadowBlur = 2 * SPR; x.shadowOffsetY = SPR * .6; rr(1.5 * SPR, 5 * SPR); x.fillStyle = "#fff"; x.fill();
    x.shadowColor = "transparent"; rr(3 * SPR, 3.6 * SPR); x.fillStyle = col; x.fill();
    const k = (12.5 * SPR) / 256; x.save(); x.translate(n / 2 - 128 * k, n / 2 - 128 * k); x.scale(k, k); x.fillStyle = "#fff"; x.fill(new Path2D(GLYPH[glyph])); x.restore();
    return c;
  }
  const sqUrl = (col, glyph) => sqCache[glyph] || (sqCache[glyph] = sqBadge(col, glyph).toDataURL());
  function addGunbImages() { for (const [id, col, glyph] of GUNB) if (!map.hasImage("gunb-" + id)) { const c = sqBadge(col, glyph); map.addImage("gunb-" + id, c.getContext("2d").getImageData(0, 0, c.width, c.height), { pixelRatio: SPR }); } }
  map.on("styleimagemissing", e => { if (e.id.startsWith("gunb-")) addGunbImages(); });
  const spisModes = {
    gest: { label: "Gęstość", unit: "os./km²", field: "gest", stops: [50, 150, 500, 1500, 4000, 10000], colors: ["#fff5eb", "#fdd0a2", "#fdae6b", "#fd8d3c", "#e6550d", "#a63603", "#6b2104"] },
    senior: { label: "Seniorzy", unit: "% w wieku poprodukcyjnym", field: "p_senior", stops: [15, 20, 25, 30, 35], colors: ["#f2f0f7", "#dadaeb", "#bcbddc", "#9e9ac8", "#756bb1", "#54278f"] },
    dzieci: { label: "Dzieci", unit: "% w wieku przedprodukcyjnym", field: "p_dzieci", stops: [12, 15, 18, 21, 24], colors: ["#f7fcf5", "#c7e9c0", "#a1d99b", "#74c476", "#31a354", "#006d2c"] }
  };
  let spisMode = app.store.get("terrain.spisMode", "gest");
  const stepExpr = m => { const M = spisModes[m], e = ["step", ["coalesce", ["get", M.field], -1], "rgba(0,0,0,0)", 0, M.colors[0]]; M.stops.forEach((s, i) => e.push(s, M.colors[i + 1])); return e; };
  const legendRow = (colors, labels) => `<div class="terr-legend">${colors.map((c, i) => `<span><i style="background:${c}"></i>${esc(labels[i])}</span>`).join("")}</div>`;
  const spisLegend = () => { const M = spisModes[spisMode], l = [`< ${M.stops[0]}`, ...M.stops.map((s, i) => i < M.stops.length - 1 ? `${s}–${M.stops[i + 1]}` : `> ${s}`)]; return `<div class="stats-seg terr-seg" role="group">${Object.entries(spisModes).map(([k, v]) => `<button type="button" data-spis="${k}" aria-pressed="${k === spisMode}">${v.label}</button>`).join("")}</div>` + legendRow(M.colors, l) + `<small class="terr-unit">${esc(M.unit)}</small>`; };

  const LAYERS = [
    { id: "spis", label: "Mieszkańcy (Spis 2021)", desc: "Obwody spisowe GUS: gęstość, seniorzy, dzieci", kw: "ludność mieszkańcy spis gus gęstość seniorzy dzieci wiek",
      add() { map.addSource("terr-spis", window.Punkt.zrodlo("spis", "GUS, NSP 2021"));
        map.addLayer({ id: "terr-spis", type: "fill", source: "terr-spis", "source-layer": "spis", paint: { "fill-color": stepExpr(spisMode), "fill-opacity": .62, "fill-outline-color": "rgba(80,60,40,.25)" } }, firstSymbol());
        map.addLayer({ id: "terr-spis-lbl", type: "symbol", source: "terr-spis", "source-layer": "spis_pkt", minzoom: 13.5,
          layout: { "text-field": ["to-string", ["get", "lud"]], "text-size": 11, "text-font": ["Barlow Semi Condensed Medium"], "symbol-placement": "point", "text-allow-overlap": false },
          paint: { "text-color": "#3a2a1a", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.4 } });
        map.addLayer({ id: "terr-spis-sel", type: "line", source: "terr-spis", "source-layer": "spis", filter: ["==", ["get", "id"], "-"], paint: { "line-color": "#1c1c1e", "line-width": 2.4 } }); },
      ids: ["terr-spis", "terr-spis-lbl", "terr-spis-sel"], legend: spisLegend },
    { id: "gunb", label: "Dokumenty budowlane GUNB", desc: "Wnioski, decyzje i zgłoszenia RWDZ od 2021 r.", kw: "pozwolenia na budowę inwestycje gunb zgłoszenia budowy deweloper rwdz decyzje działki",
      add() { map.addSource("terr-gunb", window.Punkt.zrodlo("gunb", "GUNB, RWDZ"));
        addGunbImages();
        map.addLayer({ id: "terr-gunb", type: "symbol", source: "terr-gunb", "source-layer": "gunb", minzoom: 12, layout: gunbIcons });
        for(const c of GUNB_LOCAL_CITIES){
          const source=gunbSource(c);
          map.addSource(source,{type:"geojson",data:gunbMapData.get(c.key)||GUNB_LOCAL_EMPTY,attribution:"GUNB RWDZ (29.12.2026) · EGiB "+c.label+" (30.12.2026)"});
          map.addLayer({id:gunbArea(c),type:"fill",source,minzoom:15,filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":gunbColor,"fill-opacity":.28,"fill-outline-color":gunbColor}},"terr-gunb");
          map.addLayer({id:source,type:"symbol",source,minzoom:12,filter:["==",["geometry-type"],"Point"],layout:gunbIcons});
        }
        refreshGunbLocal(); },
      ids:["terr-gunb",...GUNB_LOCAL_CITIES.flatMap(c=>[gunbArea(c),gunbSource(c)])],legend:()=>`<div class="terr-legend">${GUNB.map(([,col,glyph,lab])=>`<span><img class="terr-sq" src="${sqUrl(col,glyph)}" alt="">${esc(lab)}</span>`).join("")}</div>`+
        `<small class="terr-unit">Widoczne od zbliżenia 12. Punkty wskazują lokalizację dokumentu, nie gotową budowę ani faktyczną decyzję pozytywną. Lokalne uzupełnienia: Tychy (4005) i Katowice (7363) powiązań dokument–działka. Aktualne działki EGiB od zbliżenia 15, kolor i punkt według najnowszego dokumentu (stan RWDZ 29.12.2026). Brak symbolu nie oznacza braku dokumentów. <a href="https://wyszukiwarka.gunb.gov.pl/pobranie.html" target="_blank" rel="noopener noreferrer">Źródło GUNB</a>.</small>` },
    { id: "egms", label: "Ruchy terenu", desc: "Osiadanie i wypiętrzanie 2016–2020 (Copernicus EGMS)", kw: "osiadanie ruchy terenu szkody górnicze egms satelita",
      add() { map.addSource("terr-egms", window.Punkt.zrodlo("egms", "Copernicus EGMS · PIG-PIB"));
        map.addLayer({ id: "terr-egms", type: "raster", source: "terr-egms", paint: { "raster-opacity": .8 } }, firstSymbol()); },
      ids: ["terr-egms"], legend: () => legendRow(["#7f0000", "#b30000", "#d7301f", "#fc8d59", "#fdcc8a", "#9ecae1", "#2171b5"], ["< −20", "−20…−10", "−10…−5", "−5…−3", "−3…−2", "+2…+3", "> +3"]) + `<small class="terr-unit">mm na rok, ruch pionowy; bez koloru = stabilnie</small>` },
    { id: "lasy", label: "Lasy: gatunki drzew", desc: "Drzewostany z Banku Danych o Lasach", kw: "lasy drzewostany gatunki drzew sosna dąb bdl lasy państwowe wiek",
      add() { const m = ["match", ["get", "gat"]]; for (const [k, [, c]] of Object.entries(GAT)) if (c) m.push(k, c); m.push("#8bc34a");
        map.addSource("terr-lasy", window.Punkt.zrodlo("lasy", "Bank Danych o Lasach"));
        map.addLayer({ id: "terr-lasy", type: "fill", source: "terr-lasy", "source-layer": "lasy", paint: { "fill-color": m, "fill-opacity": .6, "fill-outline-color": "rgba(30,60,30,.35)" } }, firstSymbol()); },
      ids: ["terr-lasy"], legend: () => legendRow(["SO", "ŚW", "DB", "BK", "BRZ", "OL", "JD", "MD"].map(k => GAT[k][1]), ["SO", "ŚW", "DB", "BK", "BRZ", "OL", "JD", "MD"].map(k => GAT[k][0])) + `<small class="terr-unit">Dominujący gatunek drzewostanu; widoczne po przybliżeniu</small>` },
    { id: "powodz", label: "Zagrożenie powodziowe", desc: "Obszary zalewowe z map Wód Polskich (ISOK)", kw: "powódź zalewowe zagrożenie powodziowe isok wody polskie rzeka wał zalanie",
      add() { for (const [id, name] of [["terr-powodz", "NZ.Fluvial"], ["terr-powodz-morze", "NZ.SeaWater"]]) {
          map.addSource(id, { type: "raster", tiles: [floodTiles(name)], tileSize: 512, minzoom: 13, attribution: "Wody Polskie, ISOK" });
          map.addLayer({ id, type: "raster", source: id, minzoom: 14, paint: { "raster-opacity": .85 } }, firstSymbol()); } },
      ids: ["terr-powodz", "terr-powodz-morze"], legend: () => legendRow([FLOOD[10], FLOOD[100], FLOOD[500], FLOOD.wal], ["raz na 10 lat", "raz na 100 lat", "raz na 500 lat", "po przerwaniu wału"]) + `<small class="terr-unit">Powódź rzeczna i od strony morza. Widoczne po przybliżeniu.</small>` },
    { id: "internet", label: "Internet stacjonarny", desc: "Zasięg sieci w budynkach i pod adresami (UKE, SIDUSIS)", kw: "internet światłowód zasięg sieć stacjonarny szerokopasmowy uke sidusis",
      add() { map.addSource("terr-internet", { type: "raster", tiles: [BASE + "/tiles/internet/{z}/{x}/{y}.png"], tileSize: 256, minzoom: 14, maxzoom: 18, attribution: "UKE, SIDUSIS" });
        map.addLayer({ id: "terr-internet", type: "raster", source: "terr-internet", minzoom: 14, paint: { "raster-opacity": .9 } }, firstSymbol()); },
      ids: ["terr-internet"], legend: () => legendRow(["#2479ff", "#3cd7ff", "#d446f5", "#138708", "#a0cf3f", "#fff59d", "#ffffff"], ["w zasięgu", "sieć hurtowa", "zasięg teoretyczny", "planowana prywatnie", "planowana publicznie", "dofinansowana, niezrealizowana", "brak zasięgu"]) + `<small class="terr-unit">Budynki i adresy według zasięgu. Widoczne po przybliżeniu.</small>` },
    { id: "osuwiska", label: "Osuwiska", desc: "Osuwiska i tereny zagrożone (SOPO, PIG-PIB)", kw: "osuwiska sopo zagrożenia geologiczne skarpy",
      add() { map.addSource("terr-osuwiska", { type: "raster", tiles: [arcExport("geozagrozenia/sopo_obszary", "14,13,12,8")], tileSize: 512, attribution: "PIG-PIB, SOPO" });
        map.addLayer({ id: "terr-osuwiska", type: "raster", source: "terr-osuwiska", minzoom: 9, paint: { "raster-opacity": .85, "raster-brightness-max": ["interpolate", ["linear"], ["zoom"], 11, .45, 11.6, 1] } }, firstSymbol()); },
      ids: ["terr-osuwiska"], legend: () => `<small class="terr-unit">Kolory jak w SOPO: osuwiska według aktywności i tereny zagrożone ruchami masowymi</small>` },
    { id: "gornicze", label: "Tereny górnicze i złoża", desc: "MIDAS, PIG-PIB", kw: "tereny górnicze złoża kopalnie węgiel kruszywo midas",
      add() { map.addSource("terr-gornicze", { type: "raster", tiles: [arcExport("midas", "0,2")], tileSize: 512, attribution: "PIG-PIB, MIDAS" });
        map.addLayer({ id: "terr-gornicze", type: "raster", source: "terr-gornicze", minzoom: 7, paint: { "raster-opacity": .75 } }, firstSymbol()); },
      ids: ["terr-gornicze"], legend: () => `<small class="terr-unit">Udokumentowane złoża kopalin i tereny górnicze</small>` },
    { id: "geotermia", label: "Warunki dla pomp ciepła", desc: "Odwierty pod gruntowe pompy ciepła (MPGN, PIG-PIB)", kw: "pompy ciepła geotermia płytka odwiert gruntowa mpgn",
      add() { map.addSource("terr-geotermia", { type: "raster", tiles: [arcExport("geotermia/mpgn", "7")], tileSize: 512, attribution: "PIG-PIB, MPGN" });
        map.addLayer({ id: "terr-geotermia", type: "raster", source: "terr-geotermia", minzoom: 6, paint: { "raster-opacity": .7 } }, firstSymbol()); },
      ids: ["terr-geotermia"], legend: () => `<small class="terr-unit">Zielone: odwiert bez przeciwwskazań; żółte i czerwone: z ograniczeniami lub zakazem</small>` },
    { id: "ruch", label: "Ruch na drogach krajowych", desc: "Pojazdy na dobę, GDDKiA GPR 2025", kw: "ruch drogowy natężenie gddkia gpr samochody droga krajowa",
      add() { map.addSource("terr-ruch", { type: "geojson", data: "data/gpr2025.geojson", attribution: "GDDKiA, GPR 2025" });
        map.addLayer({ id: "terr-ruch", type: "line", source: "terr-ruch", layout: { "line-cap": "round" },
          paint: { "line-color": ["step", ["get", "s"], "#ffd54f", 10000, "#ffa726", 20000, "#f4511e", 40000, "#c62828", 70000, "#6a1b9a"],
            "line-width": ["interpolate", ["linear"], ["zoom"], 5, ["step", ["get", "s"], 1, 20000, 2, 40000, 3], 12, ["step", ["get", "s"], 3, 20000, 5, 40000, 8]] } });
        map.addLayer({ id: "terr-ruch-lbl", type: "symbol", source: "terr-ruch", minzoom: 10, layout: { "symbol-placement": "line", "text-field": ["concat", ["number-format", ["get", "s"], { locale: "pl-PL" }], " poj./dobę"], "text-size": 11, "text-font": ["Barlow Semi Condensed Medium"] }, paint: { "text-color": "#4a2c00", "text-halo-color": "#fff", "text-halo-width": 1.5 } }); },
      ids: ["terr-ruch", "terr-ruch-lbl"], legend: () => legendRow(["#ffd54f", "#ffa726", "#f4511e", "#c62828", "#6a1b9a"], ["< 10 tys.", "10–20 tys.", "20–40 tys.", "40–70 tys.", "> 70 tys."]) + `<small class="terr-unit">Średni dobowy ruch roczny (SDRR) 2025</small>` }
  ];
  /* One look for every layer: the same icon and colour in the layer list and in the place card. */
  const LOOK = { spis: ["users-three", "#ff9500"], gunb: ["crane", "#af52de"], egms: ["mountains", "#a2845e"], lasy: ["tree", "#34c759"], powodz: ["waves", "#007aff"],
    internet: ["wifi-high", "#32ade6"], osuwiska: ["warning-circle", "#ff3b30"], gornicze: ["shovel", "#8e8e93"], geotermia: ["thermometer-hot", "#ff2d55"], ruch: ["road-horizon", "#5856d6"] };
  window.LayerLook = Object.assign(window.LayerLook || {}, Object.fromEntries(Object.entries(LOOK).map(([k, v]) => ["terr-" + k, v])));
  function firstSymbol() { return map.getStyle().layers.find(l => l.type === "symbol")?.id; }

  const panel = document.getElementById("terrainLayers");
  panel.innerHTML = `<h3>Dane o terenie</h3>` + LAYERS.map(L => `<div class="layer-entry" data-keywords="${esc(L.kw)}"><label class="sw"><input type="checkbox" id="terr-${L.id}"/><span></span><div>${esc(L.label)}<small>${esc(L.desc)}</small></div></label><div class="terr-legend-box" id="terr-leg-${L.id}" hidden></div></div>`).join("") +
    `<p class="source-note muted">Źródła: GUS (NSP 2021), GUNB (rejestr RWDZ, dane.gov.pl), Copernicus EGMS i PIG-PIB, Bank Danych o Lasach, GDDKiA.</p>`;
  /* Powódź: obszary zagrożenia z map Wód Polskich (ISOK). Usługa rysuje same obrysy, więc wysyłamy własny styl z wypełnieniem:
     im ciemniejszy niebieski, tym częstsza powódź; pomarańczowy to teren zalewany dopiero po przerwaniu wału. */
  const ISOK = "https://wody.isok.gov.pl/wss/INSPIRE/INSPIRE_NZ_HY_MZPMRP_WMS";
  const FLOOD = { 10: "#0d2f81", 100: "#1e88e5", 500: "#90caf9", wal: "#f4a261" };
  // One style per layer keeps the request address short: the service refuses long ones.
  const floodSLD = name => {
    const eq = rp => `<ogc:PropertyIsEqualTo><ogc:PropertyName>loo_ql_returnperiod</ogc:PropertyName><ogc:Literal>${rp}</ogc:Literal></ogc:PropertyIsEqualTo>`;
    const wal = `<ogc:PropertyIsLike wildCard="*" singleChar="?" escape="!"><ogc:PropertyName>loo_qualitativelikelihood</ogc:PropertyName><ogc:Literal>*zniszczeni*</ogc:Literal></ogc:PropertyIsLike>`;
    const rule = (filter, col, op) => `<FeatureTypeStyle><Rule><ogc:Filter>${filter}</ogc:Filter><PolygonSymbolizer><Fill><CssParameter name="fill">${col}</CssParameter><CssParameter name="fill-opacity">${op}</CssParameter></Fill></PolygonSymbolizer></Rule></FeatureTypeStyle>`;
    const noWal = rp => `<ogc:And>${eq(rp)}<ogc:Not>${wal}</ogc:Not></ogc:And>`;
    const layer = n => `<NamedLayer><Name>${n}</Name><UserStyle>${rule(wal, FLOOD.wal, .45)}${rule(noWal(500), FLOOD[500], .6)}${rule(noWal(100), FLOOD[100], .62)}${rule(noWal(10), FLOOD[10], .72)}</UserStyle></NamedLayer>`;
    return `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc">${layer(name)}</StyledLayerDescriptor>`;
  };
  // Plain fill for the point query: every scenario polygon under the point is returned with its attributes.
  const floodHitSLD = `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld">${["NZ.Fluvial", "NZ.SeaWater"].map(n => `<NamedLayer><Name>${n}</Name><UserStyle><FeatureTypeStyle><Rule><PolygonSymbolizer><Fill/></PolygonSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer>`).join("")}</StyledLayerDescriptor>`;
  const floodTiles = name => ISOK + "?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE&SLD_BODY=" + encodeURIComponent(floodSLD(name));
  // Wspólne z Prezentacją gminy: te same kafle i kolory zagrożeń co w panelu warstw.
  window.TerrainTiles = { flood: floodTiles, FLOOD, arcExport, layerIds: Object.fromEntries(LAYERS.map(L => [L.id, L.ids])), spisColors: () => spisModes.gest };
  const merc = (lon, lat) => [6378137 * lon * Math.PI / 180, 6378137 * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
  const floodCache = new Map();
  /* Flood scenarios covering a point: { ok, rp: smallest return period (10/100/500) or 0, wal: only behind a levee, sea } */
  function floodAt(place) {
    const key = place.lon.toFixed(5) + "," + place.lat.toFixed(5);
    if (!floodCache.has(key)) {
      const [x, y] = merc(place.lon, place.lat), d = 20;
      const q = new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetFeatureInfo", SLD_BODY: floodHitSLD, LAYERS: "NZ.Fluvial,NZ.SeaWater", QUERY_LAYERS: "NZ.Fluvial,NZ.SeaWater", SRS: "EPSG:3857",
        BBOX: [x - d, y - d, x + d, y + d].join(","), WIDTH: 101, HEIGHT: 101, X: 50, Y: 50, INFO_FORMAT: "application/json", FEATURE_COUNT: 30, propertyName: "loo_ql_returnperiod,loo_qualitativelikelihood,hazardcategory" });
      // The service drops connections when busy (map tiles load at the same time): try a few times before giving up.
      const get = (left = 3) => fetch(ISOK + "?" + q, { signal: AbortSignal.timeout(25000) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
        .catch(e => { if (left <= 1) throw e; return new Promise(r => setTimeout(r, 1800)).then(() => get(left - 1)); });
      const p = get().then(j => {
        // WMS can return exception JSON with HTTP 200; only an actual feature
        // array can confirm an empty mapped result. Unexpected scenarios are
        // unknown, not evidence that the point is outside mapped flood zones.
        if (!j || !Array.isArray(j.features) || j.exceptions || j.error || (j.type && j.type !== "FeatureCollection")) throw Error("Nieprawidłowa odpowiedź MZP");
        let rp = 0, wal = false, sea = false;
        for (const f of j.features) {
          const pr = f?.properties;
          if (!pr || typeof pr !== "object") throw Error("Brak atrybutów MZP");
          if (/zniszczeni|uszkodzeni/i.test(pr.loo_qualitativelikelihood || "")) { wal = true; continue; }
          const n = Number(pr.loo_ql_returnperiod);
          if (![10, 100, 500].includes(n)) throw Error("Nieznany scenariusz MZP");
          if (!rp || n < rp) { rp = n; sea = pr.hazardcategory === "seaWater"; }
        }
        return { ok: true, rp, wal: wal && !rp, sea };
      }).catch(() => { floodCache.delete(key); return { ok: false }; });
      floodCache.set(key, p); while (floodCache.size > 30) floodCache.delete(floodCache.keys().next().value);
    }
    return floodCache.get(key);
  }
  function floodView(f) {
    if (!f.ok) return { tone: "none", chip: "nie udało się sprawdzić", title: "Zagrożenie powodziowe", html: `<p>Nie udało się sprawdzić map zagrożenia powodziowego. <a href="https://wody.isok.gov.pl/imap_kzgw/?gpmap=gpMZP" target="_blank" rel="noopener noreferrer">Otwórz Hydroportal</a></p>` };
    const src = `<small class="muted">Wody Polskie, mapy zagrożenia powodziowego (ISOK). Mapy obejmują większe rzeki i wybrzeże, nie pokazują podtopień po ulewach.</small>`;
    const from = f.sea ? "od strony morza" : "rzeczna";
    if (f.rp && f.rp <= 10) return { tone: "bad", chip: "raz na 10 lat", title: "Wysokie zagrożenie powodziowe", html: `<p>Powódź ${from} zdarza się tu średnio <b>raz na 10 lat</b> (prawdopodobieństwo 10% w roku).</p>${src}` };
    if (f.rp && f.rp <= 100) return { tone: "bad", chip: "raz na 100 lat", title: "Średnie zagrożenie powodziowe", html: `<p>Powódź ${from} zdarza się tu średnio <b>raz na 100 lat</b> (1% w roku). To obszar szczególnego zagrożenia powodzią, zabudowa wymaga uzgodnień z Wodami Polskimi.</p>${src}` };
    if (f.rp) return { tone: "warn", chip: "raz na 500 lat", title: "Niskie zagrożenie powodziowe", html: `<p>Teren może zostać zalany przy powodzi ekstremalnej, średnio <b>raz na 500 lat</b> (0,2% w roku).</p>${src}` };
    if (f.wal) return { tone: "warn", chip: "teren za wałem", title: "Teren chroniony wałem", html: `<p>Poza zasięgiem zwykłej powodzi, ale <b>zalanie jest możliwe przy przerwaniu wału</b> przeciwpowodziowego.</p>${src}` };
    return { tone: "none", chip: "brak wskazania na mapach", title: "Brak wskazania na dostępnych mapach MZP", html: `<p>Usługa nie wskazała w tym punkcie scenariusza zalania na dostępnych mapach. To nie oznacza braku zagrożenia. <a href="https://wody.isok.gov.pl/imap_kzgw/?gpmap=gpMZP" target="_blank" rel="noopener noreferrer">Otwórz Hydroportal</a>.</p>${src}` };
  }
  /* Internet stacjonarny: klasy zasięgu z SIDUSIS (UKE) dla najbliższych adresów. */
  const NET = { 5: ["w zasięgu sieci", "good", "#2479ff"], 4: ["w zasięgu sieci hurtowej", "good", "#3cd7ff"], 3: ["zasięg teoretyczny", "info", "#d446f5"], 1: ["sieć planowana", "warn", "#138708"], 2: ["sieć planowana ze środków publicznych", "warn", "#a0cf3f"],
    "-2": ["inwestycja dofinansowana, jeszcze niezrealizowana", "warn", "#fff59d"], 0: ["brak zasięgu", "bad", "#ffffff"], "-1": ["brak danych", "none", "#8592a7"] };
  const netName = k => (NET[k] || NET["-1"]);
  function netView(r) {
    const src = `<small class="muted">UKE, system SIDUSIS. Operatorów i prędkości sprawdzisz na <a href="https://internet.gov.pl/map/" target="_blank" rel="noopener noreferrer">internet.gov.pl</a>.</small>`;
    if (!r || r.error) return { tone: "none", chip: "nie udało się sprawdzić", title: "Internet stacjonarny", html: `<p>Nie udało się sprawdzić zasięgu.</p>${src}` };
    const pts = r.punkty || [];
    if (!pts.length) return { tone: "none", chip: "brak adresów w pobliżu", title: "Internet stacjonarny", html: `<p>W promieniu 150 m nie ma punktów adresowych, więc zasięgu nie da się ocenić. Dla nowej zabudowy zapytaj operatorów działających w okolicy.</p>${src}` };
    const near = pts[0], n = netName(near.klasa), inRange = pts.filter(p => p.klasa === 5 || p.klasa === 4).length;
    const list = pts.slice(0, 4).map(p => `<li><i style="background:${netName(p.klasa)[2]}"></i><span>${esc(p.adres)}</span><small>${esc(netName(p.klasa)[0])} · ${p.m} m</small></li>`).join("");
    const head = near.m <= 25 ? `Adres ${esc(near.adres)}: <b>${esc(n[0])}</b>.` : `Najbliższy adres (${esc(near.adres)}, ${near.m} m): <b>${esc(n[0])}</b>.`;
    return { tone: n[1], chip: n[0], title: "Internet stacjonarny", html: `<p>${head}${pts.length > 1 ? ` W zasięgu ${inRange} z ${pts.length} najbliższych adresów.` : ""}</p><ul class="terr-net">${list}</ul>${src}` };
  }
  const added = new Set();
  function apply(L, on) {
    if (on && !added.has(L.id)) { try { L.add(); added.add(L.id); L.ids.forEach(id => app.registerOverlaySource?.(map.getLayer(id)?.source)); } catch (e) { console.warn(e); } }
    for (const id of L.ids) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    const leg = document.getElementById("terr-leg-" + L.id); leg.hidden = !on; if (on) leg.innerHTML = L.legend();
    if (on && L.id === "gunb") refreshGunbLocal();
  }
  function init() {
    for (const L of LAYERS) {
      const cb = document.getElementById("terr-" + L.id);
      cb.checked = app.store.get("terrain." + L.id, false);
      if (cb.checked) apply(L, true);
      cb.onchange = () => { app.store.set("terrain." + L.id, cb.checked); apply(L, cb.checked); syncPills(); if (cb.checked && !flying && map.getZoom() < ({ gunb: 12, lasy: 11, powodz: 14, internet: 14 }[L.id] || 0)) app.toast("Przybliż mapę, aby zobaczyć tę warstwę"); };
    }
    panel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // basemap switches rebuild the style: re-add what was on
  map.on("styledata", () => { for (const L of LAYERS) if (added.has(L.id) && !map.getLayer(L.ids[0])) { added.delete(L.id); if (document.getElementById("terr-" + L.id).checked) apply(L, true); } });
  // cały panel, nie grupa: layer-regroup.js przenosi wpisy warstw do innych grup
  (document.getElementById("layerPanel") || panel).addEventListener("click", e => {
    const b = e.target.closest("[data-spis]"); if (!b) return;
    spisMode = b.dataset.spis; app.store.set("terrain.spisMode", spisMode);
    if (map.getLayer("terr-spis")) map.setPaintProperty("terr-spis", "fill-color", stepExpr(spisMode));
    document.getElementById("terr-leg-spis").innerHTML = spisLegend();
  });
  if (map._loaded) init(); else map.once("load", init);

  /* ---------- „Teren i otoczenie” w karcie miejsca ---------- */
  const fmt = n => Math.round(n).toLocaleString("pl-PL");
  const lkIcon = (layer, icon) => { const L = LOOK[layer]; return L ? `<span class="lk-ic" style="--c:${L[1]}">${window.Icons.svg(icon || L[0])}</span>` : window.Icons.svg(icon); };
  function pill(layer, m) {
    const on = !!document.getElementById("terr-" + layer)?.checked;
    return `<button type="button" class="terr-map" data-terr-layer="${layer}"${m != null ? ` data-m="${m}"` : ""} aria-pressed="${on}">${window.Icons.svg(on ? "check-circle" : "map-trifold")}<span>${on ? "Na mapie" : "Pokaż"}</span></button>`;
  }
  function row(icon, title, html, layer, m) { return `<div class="terr-row">${layer ? lkIcon(layer, icon) : window.Icons.svg(icon)}<div><div class="terr-row-head"><strong>${esc(title)}</strong>${layer ? pill(layer, m) : ""}</div>${html}</div></div>`; }
  function syncPills() {
    document.querySelectorAll("[data-terr-layer]").forEach(b => { const on = !!document.getElementById("terr-" + b.dataset.terrLayer)?.checked; b.setAttribute("aria-pressed", on); b.innerHTML = `${window.Icons.svg(on ? "check-circle" : "map-trifold")}<span>${on ? "Na mapie" : "Pokaż"}</span>`; });
  }
  /* Tap "Pokaż": the layer goes on and the map moves to a scale where it can be read
     (out a little for ground movement and deposits, in for floods and internet). */
  let flying = false, cardPlace = null;
  function layerZoom(id, m) {
    const z = map.getZoom(), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    return { spis: 12.6, gunb: 15, lasy: cl(16 - Math.log2(Math.max(+m || 150, 150) / 150), 11.5, 16), egms: cl(z - 1.5, 10, 13), gornicze: cl(z - 2, 9, 12),
      ruch: cl(15 - Math.log2(Math.max(+m || 200, 200) / 200), 11, 15), powodz: Math.max(z, 15.5), internet: Math.max(z, 17), osuwiska: 14, geotermia: 13 }[id] ?? z;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-terr-layer]"); if (!b) return;
    const id = b.dataset.terrLayer, cb = document.getElementById("terr-" + id); if (!cb) return;
    cb.checked = !cb.checked; flying = true; cb.onchange(); flying = false;
    if (cb.checked && cardPlace) app.framePoint(cardPlace.lon, cardPlace.lat, layerZoom(id, b.dataset.m));
    app.toast(cb.checked ? `Włączono warstwę: ${LAYERS.find(L => L.id === id).label}` : "Warstwa wyłączona");
  });
  /* Returns [main, tail]: residents and forest go to the end of the card (tail), after hazards, grid and investments. */
  function render(t, l) {
    const out = [], tail = [], res = [];
    if (l && l.r) {
      const r1 = l.r["1000"], ages = ["0–9", "10–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70–79", "80+"], mx = Math.max(1, ...r1.wiek);
      out.push(row("users-three", "Mieszkańcy w okolicy", `<p>${["500", "1000", "3000"].map(k => `<span class="terr-chip"><b>${fmt(l.r[k].lud)}</b> do ${k === "1000" ? "1 km" : k === "3000" ? "3 km" : "500 m"}</span>`).join("")}</p>` +
        (r1.lud > 30 ? agesHTML(r1.wiek, l.polska || null, "mieszkańców w promieniu 1 km") : ""), "spis"));
      res.push(out.pop());
    }
    if (t) {
      if (Array.isArray(t.pozwolenia)) {
        const list = t.pozwolenia.slice().sort((a,b) => String(b.data||b.rok||"").localeCompare(String(a.data||a.rok||"")) || (+a.m||0)-(+b.m||0));
        const type = p => { if(p.source&&p.dateKind==="D")return "Wniosek / decyzja"; const t=String(p.typ||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g,"l"); return t.includes("zglosz") ? "Zgłoszenie" : /wniosek|pozwol/.test(t) ? "Wniosek o pozwolenie" : "Dokument RWDZ"; };
        const by = new Map(), years = new Map(); for (const p of list){const k=type(p);by.set(k,(by.get(k)||0)+1);const y=String(p.data||p.rok||"").slice(0,4);if(/^\d{4}$/.test(y))years.set(y,(years.get(y)||0)+1);}
        const count=Number.isInteger(t.pozwolenia_ogolem)?t.pozwolenia_ogolem:list.length, limited=count>list.length||(!Number.isInteger(t.pozwolenia_ogolem)&&list.length>=60);
        const items=rows=>rows.map(p=>`<li>${esc((p.opis||p.zam||katName(p.kat)).replace(/\s+/g," ").slice(0,160))}<small>${esc(p.data||(p.rok?p.rok+" (brak dnia)":"Brak daty"))}${p.dateKind==="D"?" (data decyzji)":p.dateKind==="Z"?" (wpływ zgłoszenia)":p.dateKind==="W"?" (wpływ wniosku)":""} · ${esc(p.m)} m · ${esc(type(p))} · ${esc(katName(p.kat))}${p.pid?` · <a href="https://wyszukiwarka.gunb.gov.pl/wyniki/?document_type=${p.typ==="zgłoszenie"?"rz":"rwd"}&amp;parcel_full=${encodeURIComponent(p.pid)}" target="_blank" rel="noopener noreferrer">działka ${esc(p.pid)}</a>`:""}</small></li>`).join("");
        const summary=list.length?`<div class="pe-gunb-kpis">${[...by].map(([k,n])=>`<span><b>${n}</b> · ${esc(k)}</span>`).join("")}</div><p class="pe-gunb-year">${[...years].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,n])=>`${k}: <b>${n}</b>`).join(" · ")}${limited?" · zestawienie do 60 pozycji":""}</p><ul class="terr-list">${items(list.slice(0,5))}</ul>${list.length>5?`<details class="pe-gunb-more"><summary>Pokaż kolejne pozycje (${list.length-5})</summary><ul class="terr-list">${items(list.slice(5))}</ul></details>`:""}`:`<p class="muted small">Brak zlokalizowanych pozycji w obecnym zbiorze w tym promieniu. Nie oznacza braku dokumentów w RWDZ.</p>`;
        out.push(row("crane", `Wnioski i zgłoszenia budowlane · 500 m`, `<p><b>${limited && count===list.length ? "Co najmniej " : ""}${count}</b> · liczba pozycji w zbiorze (ostatnie 3 lata).</p>${summary}${(t.gunb_uzupelnienia||[]).map(c=>c.dostepne?`<p class="muted small">Uzupełnienie – ${esc(c.label)}, stan ${esc(c.snapshot)}: ${fmt(c.rekordy)} powiązań dokument–działka na ${fmt(c.dzialki)} działkach. ${fmt(c.bezLokalizacji)} wiersze z rejestru nie uzyskały wiarygodnego przypisania. Są to liczby dla miasta, nie dla promienia.</p>`:`<p class="muted small">Uzupełnienie – ${esc(c.label)} – chwilowo niedostępne.</p>`).join("")}${t.gunb_kraj_dostepny===false?`<p class="muted small">Kafle krajowe chwilowo niedostępne.</p>`:""}<small class="muted">Źródło: GUNB, Rejestr wniosków, decyzji i zgłoszeń; lokalne uzupełnienia lokalizowane według EGiB (punkt wewnątrz aktualnej działki). Nie jest to liczba unikatowych inwestycji ani potwierdzenie wydania pozwolenia czy rozpoczęcia budowy. <a href="https://wyszukiwarka.gunb.gov.pl/" target="_blank" rel="noopener noreferrer">Sprawdź w RWDZ</a>.</small>`, "gunb"));
      } else if (t.pozwolenia === null) out.push(row("crane", "Wnioski i zgłoszenia budowlane · 500 m", `<p class="muted small">Dane GUNB chwilowo niedostępne.</p>`, "gunb"));
      if (t.las) tail.push(row("tree", "Las w tym miejscu", `<p>${t.las.gatunek ? `Drzewostan: <b>${esc(gatName(t.las.gatunek))}</b>${t.las.wiek && t.las.wiek !== "0" ? `, ${esc(t.las.wiek)} lat` : ""}` : "Grunt leśny bez drzewostanu"}${t.las.funkcja ? `, las ${esc(FUN[t.las.funkcja] || t.las.funkcja.toLowerCase())}` : ""}.</p><small class="muted">${esc((t.las.nadlesnictwo || "").replace(/^BDL_\d+_\d+_/, "Nadleśnictwo ").replace(/_\d{4}$/, "").replace(/_/g, " ").toLowerCase().replace(/^n/, "N").replace(/ (\p{L})/gu, (m, c) => " " + c.toUpperCase()))}</small>`, "lasy"));
      else if (t.las_najblizszy) tail.push(row("tree", "Najbliższy las", `<p><b>${fmt(t.las_najblizszy.m)} m</b>, ${esc(gatName(t.las_najblizszy.gatunek))}${t.las_najblizszy.wiek ? `, ${t.las_najblizszy.wiek} lat` : ""}</p>`, "lasy", t.las_najblizszy.m));
      if (t.ruch) out.push(row("road-horizon", `Droga krajowa nr ${t.ruch.droga}`, `<p><b>${fmt(t.ruch.sdrr)}</b> pojazdów na dobę, ${fmt(t.ruch.m)} m stąd</p><small class="muted">${esc(t.ruch.odcinek || "")} · GDDKiA GPR ${t.ruch.rok}</small>`, "ruch", t.ruch.m));
      if (t.energia) out.push(energyRows(t.energia));
      if (t.egms != null) { const v = t.egms, txt = v <= -10 ? "szybko osiada" : v <= -3 ? "osiada" : v <= -1.5 ? "lekko osiada" : v >= 3 ? "wypiętrza się" : v >= 1.5 ? "lekko się wypiętrza" : "stabilny";
        out.push(row(v <= -3 ? "warning-circle" : "mountains", "Ruch terenu 2016–2020", `<p>Teren <b>${txt}</b>: ${v > 0 ? "+" : ""}${String(v).replace(".", ",")} mm/rok</p><small class="muted">Copernicus EGMS, pomiar satelitarny, uśrednienie ok. 150 m</small>`, "egms")); }
      if (t.tereny_gornicze?.length || t.zloza?.length) out.push(row("shovel", t.tereny_gornicze?.length ? "Teren górniczy" : "Złoże kopaliny", `<p>${[...(t.tereny_gornicze || []).map(x => `Teren górniczy <b>${esc(x.nazwa)}</b> (${esc((x.kopalina || "").toLowerCase())})`), ...(t.zloza || []).map(x => `Złoże <b>${esc(x.nazwa)}</b>: ${esc((x.kopalina || "").toLowerCase())}`)].join("<br>")}</p><small class="muted">PIG-PIB, MIDAS</small>`, "gornicze"));
      if (t.osuwiska?.length) out.push(row("warning-circle", "Osuwisko", `<p>${t.osuwiska.map(o => `${esc((o.warstwa || "").replace(/^SOPO\s*.\s*/, ""))}${o.aktywnosc ? `: ${esc(o.aktywnosc)}` : ""}`).join("<br>")}</p><small class="muted">PIG-PIB, SOPO</small>`, "osuwiska"));
      if (t.geotermia?.length) { const g = t.geotermia[0], txt = g["Opis klasy"] || Object.values(g).find(v => typeof v === "string") || "";
        out.push(row("thermometer-hot", "Gruntowa pompa ciepła", `<p>${esc(txt.charAt(0).toUpperCase() + txt.slice(1))}</p><small class="muted">PIG-PIB, mapa potencjału geotermii niskotemperaturowej</small>`, "geotermia")); }
    }
    return [out.join("") || (tail.length || res.length ? "" : `<p class="muted small">Brak danych dla tego miejsca.</p>`), res.join(""), tail.join("")];
  }
  /* Grid distances, the plan's renewable zone and whether a wind turbine may stand here. */
  const km = m => m >= 1000 ? `${(m / 1000).toLocaleString("pl-PL", { maximumFractionDigits: m >= 10000 ? 0 : 1 })} km` : `${fmt(m)} m`;
  const WHY = { bud700: "do 700 m od budynku mieszkalnego", pn: "w parku narodowym lub do 2 km od niego (10H)", rez: "w rezerwacie przyrody lub do 500 m od niego", pk: "w parku krajobrazowym",
    n2k: "na obszarze Natura 2000", nn: "przy linii 220 lub 400 kV (pas 480 m)", las: "w lesie", pgl100: "do 100 m od gruntów Lasów Państwowych", rzeka: "do 500 m od rzeki", potok: "do 300 m od strumienia lub potoku", woda: "na wodach powierzchniowych", las200: "do 200 m od lasu", staw: "do 200 m od jeziora lub stawu", chron: "w parku, rezerwacie albo na obszarze Natura 2000 lub tuż przy ich granicy", blisko: "do 200 m stąd jest las, jezioro albo staw", skraj: "na skraju obszaru wykluczonego", uzytek: "w użytku ekologicznym", zpk: "w zespole przyrodniczo-krajobrazowym" };
  const TWARDE = ["las", "pgl100", "rzeka", "potok", "woda", "skraj"]; // nasze zasady ostrożniejsze niż ustawa, zob. warstwa „Obszary dla elektrowni wiatrowych”
  window.TerenInfo = { WHY, TWARDE, powodz: floodAt }; // dla analizy punktu i obszaru (analiza-dane.js)
  const enBtn = (layer, label) => `<button type="button" class="terr-map" data-en-layer="${layer}">${window.Icons.svg("map-trifold")}<span>${label}</span></button>`;
  function energyRows(e) {
    const out = [], chips = [];
    if (e.gpz) chips.push(`<span class="terr-chip"><b>${km(e.gpz.m)}</b> do stacji GPZ${e.gpz.n ? ` ${esc(e.gpz.n.replace(/^[„"]|[”"]$/g, ""))}` : ""}</span>`);
    if (e.kv110) chips.push(`<span class="terr-chip"><b>${km(e.kv110.m)}</b> do linii 110 kV</span>`);
    if (e.kv220) chips.push(`<span class="terr-chip"><b>${km(e.kv220.m)}</b> do linii ${e.kv220.kv >= 380 ? "400" : "220"} kV</span>`);
    if (e.sn) chips.push(`<span class="terr-chip"><b>${km(e.sn.m)}</b> do linii średniego napięcia</span>`);
    if (e.lad) chips.push(`<span class="terr-chip"><b>${km(e.lad.m)}</b> do stacji ładowania</span>`);
    if (chips.length) out.push(row("lightning", "Sieć elektroenergetyczna", `<p>${chips.join("")}</p><small class="muted">Odległości w linii prostej. Linie i GPZ: OpenStreetMap 2023, sieć SN: BDOT10k, ładowarki: EIPA (UDT).</small><p>${enBtn("wn", "Pokaż sieć")}</p>`));
    if (e.pog_oze) { const z = e.pog_oze, oze = [z.pv && "elektrownie słoneczne", z.biogaz && "biogazownie", z.wiatr && "elektrownie wiatrowe"].filter(Boolean);
      out.push(row("solar-panel", "Plan ogólny dopuszcza OZE", `<p>Strefa <b>${esc(z.ozn || "")}</b> ${esc(z.strefa || "")}${oze.length ? `: ${esc(oze.join(", "))}` : ""}.</p><small class="muted">Plan ogólny gminy ${esc(z.gmina || "")} ${z.status === "uchwalony" ? "uchwalony" : "w trakcie uchwalania"}. Rejestr Urbanistyczny.</small>`)); }
    if (e.wiatr) { const w = e.wiatr, u = w.ustawa.map(z => WHY[z]).filter(Boolean), t = w.wytyczne.filter(z => TWARDE.includes(z)), g = (t.length ? t : w.wytyczne).map(z => WHY[z]).filter(Boolean);
      const txt = u.length ? `<p>Elektrownia wiatrowa <b>niedozwolona</b>: ${esc(u.join(", "))}.</p>` : t.length ? `<p>Ustawa jej nie zabrania, ale miejsce <b>odradzamy</b>: ${esc(g.join(", "))}.</p>` : g.length ? `<p>Ustawa <b>dopuszcza</b>, ale ${esc(g.join(", "))}. Potrzebne są dokładniejsze badania ptaków i nietoperzy.</p>` : `<p>Miejsce <b>bez zastrzeżeń</b>: poza strefami zakazu z ustawy wiatrakowej, z dala od lasów, rzek i strumieni.</p>`;
      out.push(row("wind", "Elektrownia wiatrowa", txt + (w.ochk ? `<p class="small">Obszar chronionego krajobrazu: sprawdź zakazy w uchwale sejmiku.</p>` : "") + `<small class="muted">Ustawa o inwestycjach w zakresie elektrowni wiatrowych (Dz.U. 2024 poz. 317), turbina 200 m, 700 m od budynków mieszkalnych. Rozstrzyga plan miejscowy.</small><p>${enBtn("wdost", "Pokaż obszary")}</p>`)); }
    return out.join("");
  }
  /* Interactive age bars: tap a bar to see the count and share; the thin mark shows the share in Poland. */
  const AGES10 = ["0–9", "10–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70–79", "80+"];
  function agesHTML(wiek, pl, label) {
    const tot = wiek.reduce((a, b) => a + b, 0) || 1, plTot = pl ? pl.reduce((a, b) => a + b, 0) : 0;
    const sh = wiek.map(v => v / tot * 100), plSh = pl ? pl.map(v => v / plTot * 100) : null, mx = Math.max(...sh, ...(plSh || [0]));
    const data = { w: wiek, s: sh, p: plSh, l: label };
    return `<div class="terr-ages2" data-ages='${esc(JSON.stringify(data))}'><div class="terr-ages">${wiek.map((v, i) => `<button type="button" data-i="${i}" aria-label="${AGES10[i]} lat"><i style="height:${Math.max(2, sh[i] / mx * 40)}px"></i>${plSh ? `<b style="bottom:${(plSh[i] / mx * 40 + 14).toFixed(1)}px"></b>` : ""}<small>${AGES10[i]}</small></button>`).join("")}</div>
      <p class="terr-ages-info">${plSh ? `<span class="terr-pl-mark"></span> udział w Polsce · ` : ""}Stuknij słupek, aby zobaczyć liczbę osób.</p></div>`;
  }
  function bindAges(root) {
    root.querySelectorAll(".terr-ages2[data-ages]").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      const d = JSON.parse(el.dataset.ages), info = el.querySelector(".terr-ages-info"), def = info.innerHTML;
      let sel = -1;
      el.addEventListener("click", e => {
        const b = e.target.closest("button[data-i]"); if (!b) return;
        const i = +b.dataset.i; sel = sel === i ? -1 : i;
        el.querySelectorAll("button[data-i]").forEach(x => x.classList.toggle("on", +x.dataset.i === sel));
        el.classList.toggle("has-sel", sel >= 0);
        if (sel < 0) { info.innerHTML = def; return; }
        const diff = d.p ? d.s[i] - d.p[i] : 0;
        info.innerHTML = `<b>${AGES10[i]} lat: ${fmt(d.w[i])} ${window.GminaProfile?.plural ? window.GminaProfile.plural(Math.round(d.w[i]), "osoba", "osoby", "osób") : "osób"}</b> · ${d.s[i].toFixed(1).replace(".", ",")}% ${esc(d.l)}` +
          (d.p ? `<br>W Polsce ${d.p[i].toFixed(1).replace(".", ",")}%${Math.abs(diff) >= .5 ? `, tu ${diff > 0 ? "więcej" : "mniej"} o ${Math.abs(diff).toFixed(1).replace(".", ",")} pkt proc.` : ", podobnie jak tutaj."}` : "");
      });
    });
  }
  const pct = v => (+v).toFixed(1).replace(".", ",");
  function femLine(m, k) {
    if (!m || !k) return "";
    const f = k / m * 100, d = Math.abs(k - m);
    return `${fmt(f)} kobiet na 100 mężczyzn${d ? `, przewaga ${k > m ? "kobiet" : "mężczyzn"} o ${fmt(d)}` : ""}`;
  }
  function obwodHTML(r) {
    const o = r.obwod, g = r.gmina, pl = r.polska;
    const gName = r.gminaNazwa || (o.gmina || "").replace(/^gm\.\s*(m\.|w\.|m\.-w\.)?\s*/i, "");
    const sexW = o.m + o.k ? o.k / (o.m + o.k) * 100 : 50;
    const top = (p, more, less) => p >= 90 ? `<span class="terr-tag hi">${more} niż w ${p}% obwodów w Polsce</span>` : p <= 10 ? `<span class="terr-tag nisko">${less} niż w ${100 - p}% obwodów w Polsce</span>` : "";
    return `<div class="terr-obwod">
      <p class="terr-obw-big"><b>${fmt(o.lud)}</b> ${window.GminaProfile?.plural ? window.GminaProfile.plural(o.lud, "mieszkaniec", "mieszkańców", "mieszkańców") : "mieszkańców"}</p>
      <p><span class="terr-chip"><b>${fmt(o.gestosc || 0)}</b> os./km²</span><span class="terr-chip">${o.km2 < 1 ? `${fmt(o.km2 * 100)} ha` : `${pct(o.km2)} km²`}</span></p>
      <p class="terr-sex-txt">${o.gn > 1 ? `${o.gr === 1 ? "Najludniejszy" : o.gr <= 10 ? `${o.gr}. najludniejszy` : "Jeden"} z ${fmt(o.gn)} obwodów ${gName ? `gminy ${esc(gName)}` : "w gminie"}` : `Jedyny obwód ${gName ? `gminy ${esc(gName)}` : "w gminie"}`}${g.lud ? `, ${(o.lud / g.lud * 100).toLocaleString("pl-PL", { maximumFractionDigits: o.lud / g.lud < .01 ? 2 : 1 })}% jej mieszkańców` : ""}.</p>
      ${top(o.pg, "Gęściej zaludniony", "Rzadziej zaludniony")}
      <div class="terr-sex"><span class="m" style="flex:${o.m}">Mężczyźni ${fmt(o.m)}</span><span class="k" style="flex:${o.k}">Kobiety ${fmt(o.k)}</span></div>
      <p class="terr-sex-txt">${femLine(o.m, o.k)}. <small>Gmina: ${fmt(g.k / g.m * 100)}, Polska: ${fmt(pl.k / pl.m * 100)} kobiet na 100 mężczyzn.</small></p>
      ${agesHTML(o.wiek, pl.wiek, "mieszkańców obwodu")}
      <p class="terr-sex-txt">W wieku poprodukcyjnym <b>${pct(o.p_poprod)}%</b>, przedprodukcyjnym <b>${pct(o.p_przedprod)}%</b>.</p>
      ${top(o.ps, "Więcej seniorów", "Mniej seniorów")}${top(o.pd, "Więcej dzieci i młodzieży", "Mniej dzieci i młodzieży")}
      <small class="muted">Obwód statystyczny ${esc(o.nr || o.id)} · GUS, Narodowy Spis Powszechny 2021</small></div>`;
  }
  function showSel(id) { if (map.getLayer("terr-spis-sel")) map.setFilter("terr-spis-sel", ["==", ["get", "id"], id ?? "-"]); }
  const spisOn = () => !!map.getLayer("terr-spis") && map.getLayoutProperty("terr-spis", "visibility") !== "none";
  let obwSeq = 0;
  async function gminaName(k) {
    try { const all = await window.PLOTS_GMINY?.all(); const g = all && all.find(x => x.k === k); return g ? g.n : ""; } catch { return ""; }
  }
  async function obwodInto(place, el, bare) {
    const my = ++obwSeq;
    const r = await app.api(`/api/obwod?lon=${place.lon}&lat=${place.lat}`).catch(() => null);
    if (my !== obwSeq || !el.isConnected) return;
    if (!r || !r.obwod || !r.obwod.lud) { el.innerHTML = bare ? `<p class="muted small">W tym miejscu nikt nie mieszka według Spisu 2021.</p>` : ""; return; }
    r.gminaNazwa = await gminaName(r.obwod.teryt);
    if (my !== obwSeq || !el.isConnected) return;
    el.innerHTML = bare ? obwodHTML(r) : row("users-three", "Obwód spisowy (Spis 2021)", obwodHTML(r), "spis");
    bindAges(el);
    if (spisOn()) showSel(r.obwod.id);
  }
  // Dokumenty GUNB mają własną kartę, aby punkt/działka wygrywały z kartogramem WPF i obszarem PSI.
  let gunbCardSeq = 0;
  const gunbLink = (pid, kind) => "https://wyszukiwarka.gunb.gov.pl/wyniki/?document_type=" + (kind === "Z" ? "rz" : "rwd") + "&parcel_full=" + encodeURIComponent(pid);
  const gunbDateLabel = k => k === "D" ? "data decyzji" : k === "Z" ? "wpływ zgłoszenia" : k === "W" ? "wpływ wniosku" : "data w rejestrze";
  function gunbParcelHTML(parcel, snapshot, city) {
    const [pid,,, records] = parcel, list = records.map(([,kind,kat,date,dateKind]) =>
      `<li><b>${esc(kind === "Z" ? "Zgłoszenie" : "Wniosek / decyzja")}</b> · ${esc(katName(kat))}<small>${esc(date)} · ${gunbDateLabel(dateKind)} · <a href="${esc(gunbLink(pid,kind))}" target="_blank" rel="noopener noreferrer">Sprawdź na stronie GUNB</a></small></li>`).join("");
    return `<p><b>${esc(pid)}</b></p><p><b>${fmt(records.length)}</b> powiązań dokument–działka od 2021 r. · stan ${esc(snapshot)}</p><ul class="terr-list">${list}</ul><p class="muted small">Geometria z obecnej EGiB – ${esc(city)}, nie granica robót. Wpis nie oznacza wydania pozytywnej decyzji ani rozpoczęcia budowy. Źródło: GUNB RWDZ, EGiB ${esc(city)}.</p>`;
  }
  function gunbClick(e) {
    if (!document.getElementById("terr-gunb")?.checked || map.getZoom() < 12) return false;
    const visible = id => !!map.getLayer(id) && map.getLayoutProperty(id,"visibility") !== "none";
    const r = window.matchMedia("(max-width:760px)").matches ? 13 : 8, p = e.point, box = [[p.x-r,p.y-r],[p.x+r,p.y+r]];
    const layers=[...GUNB_LOCAL_CITIES.map(gunbSource),"terr-gunb"].filter(visible), areas=GUNB_LOCAL_CITIES.map(gunbArea).filter(visible);
    let fs = [];
    try { if(layers.length)fs=map.queryRenderedFeatures(box,{layers}); if(!fs.length&&map.getZoom()>=15&&areas.length)fs=map.queryRenderedFeatures(p,{layers:areas}); } catch { return false; }
    if(!fs.length)return false;
    const dist = f => { if(f.geometry?.type !== "Point")return 0; const q=map.project(f.geometry.coordinates); return Math.hypot(q.x-p.x,q.y-p.y); };
    const f=fs.slice().sort((a,b)=>dist(a)-dist(b))[0], data=f.properties||{}, seq=++gunbCardSeq;
    const city=GUNB_LOCAL_CITIES.find(c=>[gunbSource(c),gunbArea(c)].includes(f.layer?.id));
    if(city && data.pid && /^\d{6}_[1-9]\.[0-9A-Z_.\/]+$/.test(String(data.pid))){
      app.showInfo(`<div class="phead"><h2>Dokumenty budowlane na działce</h2></div><div class="en-card" id="gunbParcelCard"><p role="status">Wczytuję dokumenty GUNB…</p></div>`);
      const el=document.getElementById("gunbParcelCard");
      window.Punkt.gunbLocal(city.key).then(({meta,parcels})=>{if(seq!==gunbCardSeq||!el?.isConnected)return;const parcel=parcels.find(q=>q[0]===data.pid);el.innerHTML=parcel?gunbParcelHTML(parcel,meta.snapshot,city.label):'<p>Nie znaleziono dokumentów tej działki w aktualnym uzupełnieniu.</p>';}).catch(()=>{if(seq===gunbCardSeq&&el?.isConnected)el.textContent="Dane działki chwilowo niedostępne.";});
    } else {
      const dt=String(data.data||"").match(/^\d{4}-\d{2}-\d{2}(?=$|T| )/)?.[0] || (Number.isInteger(+data.rok)&&+data.rok>2000?String(data.rok)+" (brak dnia)":"Brak daty");
      app.showInfo(`<div class="phead"><h2>Dokument budowlany GUNB</h2></div><div class="en-card"><p><b>${esc(katName(data.kat))}</b></p><p>${esc(dt)}</p><p class="muted small">Położenie z krajowych danych RWDZ. To nie granica działki ani potwierdzenie realizacji. <a href="https://wyszukiwarka.gunb.gov.pl/" target="_blank" rel="noopener noreferrer">Sprawdź w RWDZ</a>.</p></div>`);
    }
    return true;
  }
  // Below the parcel zoom a tap on the census layer opens the district card.
  function handleClick(e) {
    if (gunbClick(e)) return true;
    if (!spisOn() || map.getZoom() >= (window.PLOTS_CFG_MINZ || 13)) return false;
    if (!map.queryRenderedFeatures(e.point, { layers: ["terr-spis"] }).length) return false;
    const place = { lon: e.lngLat.lng, lat: e.lngLat.lat };
    app.showInfo(`<div class="phead"><h2>Obwód spisowy</h2></div><div id="terrObwod"><p class="muted small">Wczytuję dane spisu…</p></div>`);
    obwodInto(place, document.getElementById("terrObwod"), true);
    return true;
  }

  /* „Najważniejsze”: trzy odpowiedzi na górze karty miejsca (plan, powódź i internet; bez własnego serwera zamiast internetu mieszkańcy w okolicy). Stuknięcie przewija do szczegółów. */
  const KEYS = [["plan", "map-trifold", "Plan miejscowy"], ["powodz", "waves", "Powódź"], DZ ? ["net", "wifi-high", "Internet"] : ["lud", "users-three", "Mieszkańcy do 1 km"]];
  let keyPlace = null;
  function keyStrip(sec, place) {
    keyPlace = place;
    let strip = document.getElementById("placeKey");
    // Right under the card header, above the first section, so the answers show without scrolling.
    if (!strip) { (sec.parentElement?.querySelector(":scope > details.place-section") || sec).insertAdjacentHTML("beforebegin", `<div class="key-strip" id="placeKey" aria-label="Najważniejsze o miejscu"></div>`); strip = document.getElementById("placeKey"); }
    strip.innerHTML = KEYS.map(([k, icon, label]) => `<button type="button" class="key-chip wait" data-key="${k}">${window.Icons.svg(icon)}<span><small>${label}</small><b>sprawdzam…</b></span></button>`).join("");
    strip.onclick = e => {
      const b = e.target.closest("[data-key]"); if (!b) return;
      const target = b.dataset.key === "plan" ? document.getElementById("placePlans") : document.querySelector(`#placeTerrain [data-slot="${b.dataset.key === "lud" ? "tail" : b.dataset.key}"]`);
      const det = target?.closest("details"); if (det) det.open = true;
      target?.scrollIntoView({ behavior: window.Motion?.on() ? "smooth" : "auto", block: "start" });
    };
  }
  function setKey(kind, place, v) {
    if (!keyPlace || place.lon !== keyPlace.lon || place.lat !== keyPlace.lat) return;
    const b = document.querySelector(`#placeKey [data-key="${kind}"]`); if (!b) return;
    b.className = "key-chip " + (v.tone || "none");
    b.querySelector("b").textContent = v.text;
  }
  document.addEventListener("plots:verdict", e => { const d = e.detail || {}; if (d.kind === "plan" && d.point && d.verdict) setKey("plan", d.point, d.verdict); });
  const slotIcon = { good: "check-circle", warn: "warning-circle", bad: "warning-circle", info: "check-circle", none: "minus-circle" };
  function fillSlot(el, kind, place, view, icon) {
    const slot = el.querySelector(`[data-slot="${kind}"]`);
    const layer = { powodz: "powodz", net: "internet" }[kind];
    if (slot) slot.innerHTML = `<div class="terr-row tone-${view.tone}">${view.tone === "good" || view.tone === "none" ? lkIcon(layer, icon) : window.Icons.svg(slotIcon[view.tone] || icon)}<div><div class="terr-row-head"><strong>${esc(view.title)}</strong>${layer ? pill(layer) : ""}</div>${view.html}</div></div>`;
    setKey(kind, place, { tone: view.tone, text: view.chip });
  }
  let seq = 0;
  async function loadInto(place, el) {
    if (!place || !el) return;
    cardPlace = place; const my = ++seq; el.innerHTML = `<div data-slot="powodz"><p class="muted small">Sprawdzam zagrożenie powodziowe…</p></div><div data-slot="rest"><p class="muted small">Wczytuję dane o terenie…</p></div><div data-slot="net"></div><div data-slot="tail"></div>`;
    const q = `?lon=${place.lon}&lat=${place.lat}`, live = () => my === seq && el.isConnected;
    floodAt(place).then(f => { if (live()) fillSlot(el, "powodz", place, floodView(f), "waves"); });
    if (DZ) app.api("/api/internet" + q).catch(() => null).then(r => { if (live()) fillSlot(el, "net", place, netView(r), "wifi-high"); });
    const [t, l] = await Promise.all([app.api("/api/teren" + q).catch(() => null), app.api("/api/ludnosc" + q).catch(() => null)]);
    if (!live()) return;
    if (!DZ) { setKey("lud", place, l?.r?.["1000"] ? { tone: "info", text: fmt(l.r["1000"].lud) } : { tone: "none", text: "brak danych" });
      el.querySelector('[data-slot="net"]').innerHTML = `<p class="source-note muted">Zasięg internetu stacjonarnego pod adresem pokazuje <a href="https://internet.gov.pl/map/" target="_blank" rel="noopener noreferrer">internet.gov.pl</a> (UKE).</p>`; }
    const rest = el.querySelector('[data-slot="rest"]');
    const [main, res, forest] = render(t, l), end = el.querySelector('[data-slot="tail"]');
    rest.innerHTML = main;
    // residents (with the census district) and forest close the card
    end.innerHTML = res + `<div class="terr-obw-slot"></div>` + forest;
    bindAges(end);
    obwodInto(place, end.querySelector(".terr-obw-slot"));
  }
  window.PLOTS_TERRAIN = { loadInto, handleClick, floodAt };
  // Every place card has the MPZP section (#placePlans): put „Teren i otoczenie” right after it.
  const P = window.PLOTS_PLANNING;
  if (P && P.loadInto) {
    const orig = P.loadInto;
    P.loadInto = function (place, el) {
      const r = orig.apply(this, arguments);
      try {
        const sec = el && el.closest("details");
        if (sec) {
          let box = document.getElementById("placeTerrain");
          if (!box) { sec.insertAdjacentHTML("afterend", `<details class="place-section terr-section" open><summary>${window.Icons.svg("mountains")}Teren i otoczenie</summary><div id="placeTerrain"></div></details>`); box = document.getElementById("placeTerrain"); }
          keyStrip(sec, place);
          loadInto(place, box);
        }
      } catch (e) { console.warn(e); }
      return r;
    };
  }
})();
