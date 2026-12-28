/* Energetyka: sieci elektroenergetyczne, stacje GPZ i źródła energii jako warstwy mapy (grupa „Energetyka” w panelu warstw).
   Dane: kafle /tiles/energia z serwera (podwarstwy wn, sn, gpz, turbiny, turbiny_plan, pv, woda, biogaz, cieplownie).
   Stuknięcie w obiekt otwiera krótką kartę z nazwą, mocą i źródłem. */
(function () {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc;
  const SRC = "energia";
  const KV = { 400: "#7f0000", 220: "#c62828", 110: "#ef5350" };
  const SOURCES = {
    wn: "OpenStreetMap (linie elektroenergetyczne, stan 2023)", sn: "BDOT10k, GUGiK (linie średniego napięcia)", gpz: "OpenStreetMap (stacje elektroenergetyczne)",
    turbiny: "Prezes URE, rejestr koncesji", wpoz: "GUNB, Rejestr wniosków, decyzji i zgłoszeń (dane.gov.pl)", turbiny_plan: "GDOŚ i RDOŚ, decyzje środowiskowe dla farm wiatrowych (zestawienie bazamocy.pl)",
    pv: "bazamocy.pl, GDOŚ", woda: "bazamocy.pl, GDOŚ", biogaz: "KOWR, rejestr wytwórców biogazu rolniczego", cieplownie: "bazamocy.pl",
    ladowanie: "rejestr EIPA (Urząd Dozoru Technicznego), © OpenStreetMap, stan 23.12.2026", magazyny: "OpenStreetMap (magazyny energii), stan 17.11.2026",
    miejsca: "plany ogólne gmin (Rejestr Urbanistyczny, zestawienie bazamocy.pl), BDOT10k (GUGiK), CRFOP (GDOŚ), Energa-Operator i PSE; obliczenia własne",
    pog: "plany ogólne gmin (Rejestr Urbanistyczny, zestawienie bazamocy.pl)", odb: "BDOT10k, GUGiK (kompleksy przemysłowo-gospodarcze)",
    wiatr: "obliczenia własne na podstawie BDOT10k (GUGiK), CRFOP (GDOŚ) i ustawy o inwestycjach w zakresie elektrowni wiatrowych"
  };
  const OZE = "oze";
  const dot = (id, layer, color, r, extra = {}) => ({ id, type: "circle", source: SRC, "source-layer": layer, ...extra,
    paint: { "circle-color": color, "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, r * .45, 10, r * .8, 15, r * 1.2], "circle-stroke-color": "#fff", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, .6, 12, 1.6] } });
  const LAYERS = [
    { id: "wn", label: "Linie wysokich napięć i stacje GPZ", desc: "110, 220 i 400 kV oraz stacje elektroenergetyczne", kw: "linie elektroenergetyczne wysokie napięcie 110 kv 220 kv 400 kv gpz stacje sieć przesyłowa pse",
      layers: () => [
        { id: "en-wn", type: "line", source: SRC, "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": ["case", [">=", ["get", "kv"], 380], KV[400], [">=", ["get", "kv"], 220], KV[220], KV[110]],
            "line-width": ["interpolate", ["linear"], ["zoom"], 5, ["case", [">=", ["get", "kv"], 380], 1.6, [">=", ["get", "kv"], 220], 1.1, .6], 12, ["case", [">=", ["get", "kv"], 380], 4, [">=", ["get", "kv"], 220], 3, 2]] } },
        { id: "en-wn-lbl", type: "symbol", source: SRC, "source-layer": "wn", minzoom: 10,
          layout: { "symbol-placement": "line", "symbol-spacing": 350, "text-field": ["concat", ["to-string", ["get", "kv"]], " kV"], "text-size": ["interpolate", ["linear"], ["zoom"], 10, 10, 15, 12], "text-font": ["Barlow Semi Condensed Medium"], "text-keep-upright": true, "text-max-angle": 30 },
          paint: { "text-color": ["case", [">=", ["get", "kv"], 380], KV[400], [">=", ["get", "kv"], 220], KV[220], "#b71c1c"], "text-halo-color": "#fff", "text-halo-width": 1.8 } },
        { id: "en-gpz", type: "circle", source: SRC, "source-layer": "gpz", minzoom: 7,
          paint: { "circle-color": "#fff", "circle-stroke-color": KV[220], "circle-stroke-width": 2.2, "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 2.5, 12, 6] } },
        { id: "en-gpz-lbl", type: "symbol", source: SRC, "source-layer": "gpz", minzoom: 11,
          layout: { "text-field": ["get", "n"], "text-size": 11, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 12 },
          paint: { "text-color": "#7f0000", "text-halo-color": "#fff", "text-halo-width": 1.5 } }],
      legend: () => legendRow([[KV[400], "400 kV", "line"], [KV[220], "220 kV", "line"], [KV[110], "110 kV", "line"], ["#fff", "stacja GPZ", "ring"]]) + note("Napięcie linii widać na mapie po przybliżeniu. Źródło: OpenStreetMap, stan 2023. Przebieg linii orientacyjny.") },
    { id: "moce", label: "Wolne moce przyłączeniowe przy GPZ", desc: "Energa-Operator i PSE: ile MW źródeł można jeszcze przyłączyć", kw: "wolne moce przyłączeniowe dostępna moc przyłączeniowa gpz odmowy przyłączenia warunki przyłączenia energa pse osd",
      layers: () => [{ id: "en-moce", type: "circle", source: "energia-moce",
        paint: { "circle-color": ["case", ["!=", ["typeof", ["get", "v"]], "number"], "#9e9e9e", ["<=", ["get", "v"], 0], "#d32f2f", ["<", ["get", "v"], 30], "#f9a825", "#2e7d32"],
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3, 9, 6, 13, 9], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } }],
      legend: () => legendRow([["#2e7d32", "30 MW i więcej"], ["#f9a825", "do 30 MW"], ["#d32f2f", "brak wolnej mocy"], ["#9e9e9e", "tylko rejestr wniosków"]]) +
        note("Wolna moc wytwórcza w 2026 r. dla grupy stacji 110 kV (Energa-Operator, stan 31.08.2026) lub węzła 220/400 kV (PSE, stan 31.10.2026). PGE Dystrybucja, Tauron Dystrybucja, Enea Operator i Stoen Operator nie publikują danych w formie, którą można wczytać. Dane informacyjne: nie gwarantują przyłączenia.") },
    { id: "sn", label: "Linie średniego napięcia", desc: "Sieć SN z BDOT10k, widoczna po przybliżeniu", kw: "linie średniego napięcia sn 15 kv 20 kv sieć dystrybucyjna bdot",
      layers: () => [{ id: "en-sn", type: "line", source: SRC, "source-layer": "sn", minzoom: 12, paint: { "line-color": "#f57c00", "line-width": ["interpolate", ["linear"], ["zoom"], 12, .8, 16, 2], "line-opacity": .85 } }],
      legend: () => legendRow([["#f57c00", "linia SN", "line"]]) + note("Źródło: BDOT10k (GUGiK). Widoczne od skali około 1:100 000."), minz: 12 },
    { id: "wiatr", label: "Elektrownie wiatrowe", desc: "Działające (URE) i planowane (decyzje środowiskowe)", kw: "wiatraki elektrownie wiatrowe turbiny farmy wiatrowe planowane gdoś rdoś",
      layers: () => [dot("en-turb-plan", "turbiny_plan", "#90caf9", 7), dot("en-turb", "turbiny", "#1565c0", 7),
        { id: "en-turb-poz", type: "circle", source: "energia-wpoz", filter: ["==", ["get", "u"], 0],
          paint: { "circle-color": "#fff", "circle-stroke-color": "#1565c0", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 1.5, 12, 3], "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3, 10, 6, 14, 10] } },
        { id: "en-turb-poz-lbl", type: "symbol", source: "energia-wpoz", minzoom: 9, filter: ["all", ["==", ["get", "u"], 0], ["has", "n"]],
          layout: { "text-field": ["concat", "pozwolenie ", ["slice", ["get", "d"], 0, 4], ", ", ["to-string", ["get", "n"]], " szt."], "text-size": 11, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, 1.2], "text-anchor": "top" },
          paint: { "text-color": "#0d47a1", "text-halo-color": "#fff", "text-halo-width": 1.5 } }],
      legend: () => legendRow([["#1565c0", "działająca"], ["#90caf9", "planowana"], ["#fff", "pozwolenie na budowę", "ringb"]]) + note("Działające: rejestr koncesji URE, część danych sprzed kilku lat. Pozwolenia na budowę: GUNB, rejestr RWDZ (od 2015 r., punkt w środku działek z wniosku, bez farm, przy których rejestr URE ma już turbiny), więc pokazują też nowe farmy, których brakuje w rejestrze. Planowane: decyzje środowiskowe GDOŚ i RDOŚ (zestawienie bazamocy.pl).") },
    { id: "pv", label: "Farmy fotowoltaiczne", desc: "Elektrownie słoneczne", kw: "fotowoltaika farmy pv panele słoneczne elektrownie słoneczne",
      layers: () => [dot("en-pv", "pv", "#f9a825", 7)], legend: () => legendRow([["#f9a825", "farma PV"]]) + note("Źródło: bazamocy.pl, GDOŚ.") },
    { id: "inne", label: "Biogazownie, elektrownie wodne i ciepłownie", desc: "Pozostałe źródła energii i ciepła", kw: "biogazownie biogaz elektrownie wodne hydro ciepłownie elektrociepłownie kowr",
      layers: () => [dot("en-woda", "woda", "#0097a7", 7), dot("en-bio", "biogaz", "#43a047", 8), dot("en-cie", "cieplownie", "#6d4c41", 8)],
      legend: () => legendRow([["#43a047", "biogazownia"], ["#0097a7", "elektrownia wodna"], ["#6d4c41", "ciepłownia, elektrociepłownia"]]) + note("Biogazownie: KOWR. Elektrownie wodne i ciepłownie: bazamocy.pl, GDOŚ.") },
    { id: "magazyny", label: "Magazyny energii", desc: "Bateryjne i szczytowo-pompowe", kw: "magazyny energii bess baterie akumulatory elektrownie szczytowo-pompowe szczytowo pompowe",
      layers: () => [(({ "source-layer": _, ...s }) => ({ ...s, source: "energia-mag" }))(dot("en-mag", "magazyny", "#d81b60", 9)), { id: "en-mag-lbl", type: "symbol", source: "energia-mag", minzoom: 9,
          layout: { "text-field": ["coalesce", ["get", "n"], ""], "text-size": 11, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 12 },
          paint: { "text-color": "#880e4f", "text-halo-color": "#fff", "text-halo-width": 1.5 } }],
      legend: () => legendRow([["#d81b60", "magazyn energii"]]) + note("Źródło: OpenStreetMap. Rejestry URE nie podają położenia magazynów, więc lista może być niepełna.") },
    { id: "ladowanie", label: "Stacje ładowania samochodów", desc: "Ponad 7 tysięcy miejsc: EIPA i OpenStreetMap", kw: "stacje ładowania ładowarki samochody elektryczne elektromobilność eipa udt",
      layers: () => [{ id: "en-lad", type: "circle", source: "energia-lad", layout: { "circle-sort-key": ["coalesce", ["get", "w"], 0] }, paint: { "circle-color": ["case", ["==", ["get", "e"], 2], "#adb5bd", [">=", ["coalesce", ["get", "w"], 0], 100], "#c2255c", [">=", ["coalesce", ["get", "w"], 0], 40], "#7b1fa2", "#1c7ed6"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 1.7, 9, 4, 13, 7.5], "circle-stroke-color": "#fff", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, .2, 10, 1.3] } }],
      legend: () => legendRow([["#c2255c", "bardzo szybka, od 100 kW"], ["#7b1fa2", "szybka, 40–99 kW"], ["#1c7ed6", "zwykła albo bez podanej mocy"], ["#adb5bd", "ze starszego wykazu, może już nie działać"]]) + note("Rejestr EIPA (Urząd Dozoru Technicznego) i OpenStreetMap, stan na 23.12.2026. Jeden punkt to jedno miejsce, czasem z kilkoma stanowiskami.") },
    { id: "miejsca", label: "Miejsca pod wiatraki i fotowoltaikę", desc: "Strefy planów ogólnych dopuszczające OZE, na wolnym terenie", kw: "miejsca inwestycji oze gdzie budować farma wiatrowa fotowoltaiczna plan ogólny pog teren pod inwestycję ocena działki pod farmę",
      layers: () => [{ id: "oze-miejsca", type: "fill", source: OZE, "source-layer": "miejsca", minzoom: 8,
          paint: { "fill-color": ["match", ["get", "pv"], 1, "#ef6c00", "#1565c0"], "fill-opacity": ["interpolate", ["linear"], ["get", "s"], 20, .15, 60, .4, 85, .7] } },
        { id: "oze-miejsca-line", type: "line", source: OZE, "source-layer": "miejsca", minzoom: 10,
          paint: { "line-color": ["match", ["get", "pv"], 1, "#e65100", "#0d47a1"], "line-width": ["case", ["==", ["get", "u"], 1], 1.6, .8], "line-dasharray": ["case", ["==", ["get", "u"], 1], ["literal", [1, 0]], ["literal", [3, 2]]] } }],
      legend: () => legendRow([["#1565c0", "elektrownia wiatrowa", "box"], ["#ef6c00", "elektrownia słoneczna", "box"]]) +
        note("Części stref planów ogólnych gmin, w których plan dopuszcza elektrownię wiatrową lub słoneczną. Dla wiatru tylko teren poza strefami zakazu ustawy wiatrakowej, poza lasami i z dala od rzek i strumieni, dla fotowoltaiki tylko grunty rolne, łąki i nieużytki (BDOT10k, GUGiK) bez parków narodowych i rezerwatów. Im mocniejszy kolor, tym wyższa ocena miejsca. Linia ciągła: plan uchwalony, przerywana: w trakcie uchwalania. Budowę i tak musi dopuścić plan miejscowy. Widoczne od skali około 1:2 000 000.") +
        `<p class="small"><a href="oze.html?t=miejsca">Lista miejsc w arkuszu</a></p>`, minz: 8 },
    { id: "wdost", label: "Obszary dla elektrowni wiatrowych", desc: "Z dala od domów, lasów, rzek i obszarów chronionych", kw: "obszary dostępne wiatraki elektrownie wiatrowe 700 m 10h lokalizacja farmy wiatrowej natura 2000 ustawa wiatrakowa",
      layers: () => [{ id: "oze-wiatr", type: "fill", source: OZE, "source-layer": "wiatr", minzoom: 7,
        paint: { "fill-color": ["match", ["get", "c"], 1, "#2e7d32", "#c0ca33"], "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7, .55, 14, .35] } }],
      legend: () => legendRow([["#2e7d32", "bez zastrzeżeń", "box"], ["#c0ca33", "potrzebne dokładniejsze badania przyrody", "box"]]) +
        note("Na mapie zostaje teren poza wykluczeniami z ustawy o inwestycjach w zakresie elektrowni wiatrowych (Dz.U. 2024 poz. 317): 700 m od budynków mieszkalnych, parki narodowe z pasem 10H, rezerwaty z pasem 500 m, parki krajobrazowe, Natura 2000, linie 220 i 400 kV z pasem 480 m. Przyjęto turbinę o wysokości 200 m i wirniku 160 m. Ostrożniej niż w ustawie odejmujemy też każdy las (BDOT10k, także prywatny), pas 100 m od gruntów Lasów Państwowych (Bank Danych o Lasach), 500 m od rzek, 300 m od strumieni i potoków oraz wody. Kolor oliwkowy: do 200 m od lasu albo od jeziora lub stawu większego niż 1 ha (wytyczne EUROBATS 2014 o nietoperzach), użytek ekologiczny lub zespół przyrodniczo-krajobrazowy. Zabudowy dopiero planowanej nie sprawdzamy. Mapa orientacyjna: nie zastępuje planu miejscowego ani oceny oddziaływania na środowisko."), minz: 7 },
    { id: "pog", label: "Strefy OZE w planach ogólnych", desc: "Strefy planów ogólnych dopuszczające źródła odnawialne", kw: "plan ogólny pog strefy oze fotowoltaika biogazownie wiatraki strefa planistyczna uchwalony projekt",
      layers: () => [{ id: "oze-pog", type: "fill", source: OZE, "source-layer": "pog", minzoom: 9, paint: { "fill-color": ["match", ["get", "u"], 1, "#7e57c2", "#d1c4e9"], "fill-opacity": .35 } },
        { id: "oze-pog-line", type: "line", source: OZE, "source-layer": "pog", minzoom: 11, paint: { "line-color": "#5e35b1", "line-width": .7 } }],
      legend: () => legendRow([["#7e57c2", "plan uchwalony", "box"], ["#d1c4e9", "plan w trakcie uchwalania", "box"]]) + note("Strefy planów ogólnych gmin, w których profil dopuszcza elektrownie słoneczne, biogazownie lub wiatrowe. Źródło: Rejestr Urbanistyczny (zestawienie bazamocy.pl). Widoczne od skali około 1:1 000 000."), minz: 9 },
    { id: "odb", label: "Duzi odbiorcy energii", desc: "Zakłady, kopalnie, oczyszczalnie, fermy i inne", kw: "duzi odbiorcy energii zakłady przemysłowe kopalnie oczyszczalnie ścieków fermy hodowlane huty odbiorcy mocy",
      layers: () => [dot("en-odb", "odb", "#455a64", 6, { source: OZE, minzoom: 9 })], legend: () => legendRow([["#455a64", "zakład lub obiekt"]]) + note("Kompleksy przemysłowo-gospodarcze z BDOT10k (GUGiK): zakłady produkcyjne, fermy, oczyszczalnie, kopalnie, wodociągi, huty i inne. Widoczne od skali około 1:1 000 000."), minz: 9 }
  ];
  const LOOK = { wn: ["lightning", "#c62828"], sn: ["plug", "#f57c00"], wiatr: ["wind", "#1565c0"], pv: ["solar-panel", "#f9a825"], inne: ["factory", "#43a047"], magazyny: ["battery-charging", "#d81b60"], ladowanie: ["charging-station", "#7b1fa2"], moce: ["lightning", "#2e7d32"], wdost: ["wind", "#2e7d32"], pog: ["map-trifold", "#7e57c2"], miejsca: ["target", "#1565c0"], odb: ["factory", "#455a64"] };
  window.LayerLook = Object.assign(window.LayerLook || {}, Object.fromEntries(Object.entries(LOOK).map(([k, v]) => ["en-" + k, v])));
  function legendRow(items) {
    return `<div class="terr-legend">${items.map(([c, l, kind]) => `<span><i style="${kind === "line" ? `background:${c};height:3px;border-radius:2px` : kind === "box" ? `background:${c};opacity:.7;border-radius:2px` : kind === "ring" ? `background:#fff;border:2px solid ${KV[220]};border-radius:50%` : kind === "ringb" ? `background:#fff;border:2px solid #1565c0;border-radius:50%` : `background:${c};border-radius:50%`}"></i>${esc(l)}</span>`).join("")}</div>`;
  }
  const note = t => `<small class="terr-unit">${esc(t)}</small>`;

  const panel = document.getElementById("energyLayers");
  if (!panel) return;
  panel.innerHTML = `<h3>Energetyka</h3>` + LAYERS.map(L => `<div class="layer-entry" data-keywords="${esc(L.kw)}"><label class="sw"><input type="checkbox" id="en-${L.id}"/><span></span><div>${esc(L.label)}<small>${esc(L.desc)}</small></div></label><div class="terr-legend-box" id="en-leg-${L.id}" hidden></div></div>`).join("") +
    `<div class="en-nar"></div><p class="source-note muted">Źródła: Prezes URE, GDOŚ i RDOŚ, KOWR, GUGiK (BDOT10k), Rejestr Urbanistyczny, OpenStreetMap, bazamocy.pl.</p>`;

  /* Narzędzia działu „Planowanie OZE” (layer-regroup.js); bez kodu otwierają się na przykładach. */
  const nar = panel.querySelector(".en-nar"), rysujNar = () => { nar.innerHTML = [["planer-energii", "data-energia-plan", "Planer energii gminy", "czy starczy jej własnego prądu"], ["planer-biogazu", "data-biogaz", "Planer biogazowni", "obornik, zakłady i dobre pola"], ["ranking-oze", "", "Ranking gmin pod OZE", "arkusz z ocenami i miejscami"]].map(([id, a, n, o]) => { const t = `<span><b>${n}</b><small>${o}</small></span>${window.Dostep?.znak(id) || ""}`; return a ? `<button type="button" ${a}>${t}</button>` : `<a href="oze.html">${t}</a>`; }).join(""); };
  rysujNar(); document.addEventListener("plots:dostep", rysujNar);

  const firstSymbol = () => map.getStyle().layers.find(l => l.type === "symbol")?.id;
  function ensureSource() {
    if (!map.getSource(SRC)) { map.addSource(SRC, window.Punkt.zrodlo("energia", "URE, GDOŚ, KOWR, UDT, GUGiK, © OpenStreetMap")); app.registerOverlaySource?.(SRC); }
    if (!map.getSource(OZE)) { map.addSource(OZE, window.Punkt.zrodlo("oze", "GUGiK, GDOŚ, Rejestr Urbanistyczny")); app.registerOverlaySource?.(OZE); }
    if (D && !map.getSource(PRZ)) { map.addSource(PRZ, { type: "geojson", data: "data/oze-przyklad.json?v=1", attribution: "GUGiK, GDOŚ, Rejestr Urbanistyczny" }); app.registerOverlaySource?.(PRZ); }
    if (!map.getSource("energia-moce")) map.addSource("energia-moce", { type: "geojson", data: "data/gpz-moce.geojson", attribution: "Energa-Operator, PSE, © OpenStreetMap" });
    if (!map.getSource("energia-wpoz")) map.addSource("energia-wpoz", { type: "geojson", data: "data/energia/wiatr_pozwolenia.geojson", attribution: "GUNB (RWDZ)" });
    if (!map.getSource("energia-lad")) map.addSource("energia-lad", { type: "geojson", data: "data/ladowanie.geojson", attribution: "UDT (EIPA), © OpenStreetMap" });
    if (!map.getSource("energia-mag")) map.addSource("energia-mag", { type: "geojson", data: "data/magazyny-energii.geojson", attribution: "© OpenStreetMap" });
  }
  /* Strefy OZE: bez kodu widać je tylko w gminie przykładowej (data/oze-przyklad.json: te same pola co w kaflach, nazwa podwarstwy w „l”). */
  const STREFY = new Set(["miejsca", "wdost", "pog"]), PRZ = "oze-prz", D = window.Dostep, zam = id => STREFY.has(id) && !!D && !D.moze("strefy-oze"), wzor = () => D.PRZYKLADY.strefy;
  const warstwy = L => !zam(L.id) ? L.layers() : [...L.layers().map(({ "source-layer": l, minzoom, ...s }) => ({ ...s, source: PRZ, filter: ["==", ["get", "l"], l] })), { id: "oze-prz-" + L.id, type: "line", source: PRZ, filter: ["==", ["get", "l"], "gmina"], paint: { "line-color": "#254b5d", "line-width": 2, "line-dasharray": [3, 2] } }];
  const podwarstwa = f => f.source === PRZ ? f.properties.l : f.sourceLayer;
  function pokazWzor() { const { ramka, n } = wzor(); map.fitBounds(ramka, { padding: app.isMobile() ? { top: 90, bottom: 170, left: 24, right: 24 } : { top: 90, bottom: 60, left: 420, right: 90 }, duration: document.documentElement.classList.contains("bez-ruchu") ? 0 : 1600 }); app.toast(`Przykład: gmina ${n}. Reszta Polski jest na razie zamknięta.`); }
  const added = new Set();
  function apply(L, on) {
    if (on && !added.has(L.id)) {
      try { ensureSource(); for (const spec of warstwy(L)) if (!map.getLayer(spec.id)) map.addLayer(spec, spec.type === "line" || spec.type === "fill" ? firstSymbol() : undefined); added.add(L.id); } catch (e) { console.warn(e); }
    }
    for (const spec of warstwy(L)) if (map.getLayer(spec.id)) map.setLayoutProperty(spec.id, "visibility", on ? "visible" : "none");
    const leg = document.getElementById("en-leg-" + L.id); leg.hidden = !on; if (on) leg.innerHTML = (zam(L.id) ? D.pas("strefy-oze", `Na razie tylko przykład: gmina ${wzor().n}.`) : "") + L.legend();
  }
  /* Po wpisaniu kodu przykład ustępuje warstwom z całej Polski. */
  document.addEventListener("plots:dostep", () => { for (const L of LAYERS) { if (!STREFY.has(L.id) || zam(L.id) || !added.has(L.id)) continue; for (const i of [...L.layers().map(s => s.id), "oze-prz-" + L.id]) if (map.getLayer(i)) map.removeLayer(i); added.delete(L.id); apply(L, document.getElementById("en-" + L.id).checked); } });
  /* ?en=miejsca,moce włącza warstwy z linku (np. z arkusza OZE). */
  const ON = (new URLSearchParams(location.search).get("en") || "").split(",");
  function init() {
    for (const L of LAYERS) {
      const cb = document.getElementById("en-" + L.id);
      cb.checked = ON.includes(L.id) || app.store.get("energy." + L.id, false);
      if (cb.checked) { apply(L, true); if (zam(L.id) && ON.includes(L.id)) pokazWzor(); }
      cb.onchange = () => { app.store.set("energy." + L.id, cb.checked); apply(L, cb.checked); if (cb.checked && zam(L.id)) return pokazWzor(); if (cb.checked && L.minz && map.getZoom() < L.minz) app.toast("Przybliż mapę, aby zobaczyć tę warstwę"); };
    }
    panel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  map.on("styledata", () => { for (const L of LAYERS) if (added.has(L.id) && !map.getLayer(L.layers()[0].id)) { added.delete(L.id); if (document.getElementById("en-" + L.id).checked) apply(L, true); } });
  if (map._loaded) init(); else map.once("load", init);

  /* Karta obiektu: tylko punkty (linie nie przechwytują stuknięć, żeby nie zasłaniać działek). */
  const POINTS = ["en-moce", "en-mag", "en-turb", "en-turb-poz", "en-turb-plan", "en-pv", "en-woda", "en-bio", "en-cie", "en-gpz", "en-lad", "en-odb"];
  const AREAS = ["oze-miejsca", "oze-pog", "oze-wiatr"];
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
  const fmt = (v, d = 1) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  /* GPZ card: free generation capacity by year, consumer capacity and what is already queued at the station. */
  const J = v => { try { return typeof v === "string" ? JSON.parse(v) : v; } catch (e) { return null; } };
  function mocCard(p) {
    const Y = ["2026", "2027", "2028", "2029", "2030", "2031", "2035"], w = J(p.w), o = J(p.o), pw = J(p.pse_w), rej = J(p.rej), typ = J(p.rej_typ);
    const TYP = { PV: "fotowoltaika", FW: "wiatr", MEE: "magazyny", MIX: "hybrydy", BG: "biogaz", BM: "biomasa", EW: "woda", OSDN: "sieci innych operatorów", INNE: "inne" };
    let h = "";
    if (w) h += `<p class="ext-sub">Wolna moc dla źródeł, grupa stacji <b>${esc(p.grp)}</b></p><div class="en-years">${Y.map((y, i) => w[i] == null ? "" : `<span><small>${y}</small><b class="${w[i] <= 0 ? "zero" : w[i] < 30 ? "low" : "ok"}">${fmt(w[i], 0)}</b></span>`).join("")}</div>` +
      (o ? `<p class="small">Wolna moc dla odbiorców: <b>${fmt(o[0], 0)} MW</b> w 2026 r., ${fmt(o[4], 0)} MW w 2030 r.</p>` : "") + `<p><small class="muted">MW, Energa-Operator, stan na ${esc(p.stan_w)}. Grupa stacji 110 kV połączonych tak, że dzielą wolną moc.</small></p>`;
    if (pw) h += `<p class="ext-sub">Sieć przesyłowa 220/400 kV: węzeł <b>${esc(p.pse)}</b></p><p>Wolna moc dla źródeł: <b>${fmt(pw[0], 0)} MW</b> w 2026 r., <b>${fmt(pw[1], 0)} MW</b> w 2031 r. (po uwzględnieniu warunków wydanych do sieci 110 kV).</p><p><small class="muted">PSE, stan na ${esc(p.stan_p)}, grupa ${esc((p.pse_grp || "").toLowerCase())}.</small></p>`;
    if (rej) {
      const it = [["um", "umowy o przyłączenie"], ["wp", "wydane warunki"], ["wn", "wnioski w toku"], ["odm", "odmowy"]].filter(([k]) => rej[k]);
      h += `<p class="ext-sub">Źródła zgłoszone do tej stacji</p><ul class="terr-list">${it.map(([k, l]) => `<li>${esc(l)}: <b>${rej[k]}</b><small>${fmt(rej["mw_" + k] || 0)} MW</small></li>`).join("")}</ul>` +
        (typ && Object.keys(typ).length ? `<p class="small">Moc z umów i warunków: ${Object.entries(typ).map(([k, v]) => `${esc(TYP[k] || k.toLowerCase())} ${fmt(v)} MW`).join(", ")}.</p>` : "") +
        `<p><small class="muted">Rejestr Energa-Operator (wnioski, warunki, umowy i odmowy dla sieci powyżej 1 kV), stan na ${esc(p.stan_r)}. Bez odbiorców.</small></p>`;
    }
    return h + `<p><small class="muted">Informacja operatorów ma charakter orientacyjny i nie gwarantuje przyłączenia.</small></p>`;
  }
  function card(f, ll) {
    const p = f.properties || {}, l = podwarstwa(f);
    const row = (k, v) => v ? `<p><span class="muted">${esc(k)}:</span> <b>${esc(v)}</b></p>` : "";
    let title = "", body = "";
    if (l === "turbiny") { title = "Elektrownia wiatrowa"; body = `<p>Działająca turbina wiatrowa.</p>`; }
    else if (l === "turbiny_plan") { title = "Planowana elektrownia wiatrowa"; body = row("Przedsięwzięcie", p.n) + row("Moc farmy", p.mw ? `${fmt(p.mw)} MW` : "") + row("Turbin w farmie", p.t) + row("Wysokość całkowita", p.h ? `${fmt(p.h, 0)} m` : "") + row("Decyzja środowiskowa", p.org); }
    else if (l === "pv") { title = "Farma fotowoltaiczna"; }
    else if (l === "woda") { title = "Elektrownia wodna"; }
    else if (l === "biogaz") { title = "Biogazownia rolnicza"; body = row("Wytwórca", p.n) + row("Moc elektryczna", p.mw ? `${fmt(p.mw, 3)} MW` : "") + `<p><button type="button" class="bg-otworz" data-biogaz>Otwórz planer biogazowni</button></p>`; }
    else if (l === "cieplownie") { title = p.r ? p.r.charAt(0).toUpperCase() + p.r.slice(1) : "Ciepłownia"; }
    else if (f.source === "energia-lad") { title = p.n || "Stacja ładowania samochodów"; body = row("Sieć", p.o) + row("Moc", p.w ? `do ${fmt(p.w)} kW` : "") + row("Złącza", p.z) + row(p.e === 1 ? "Stacje w tym miejscu" : "Stanowiska", p.i) + row("Dostęp", p.a) +
      (p.s ? `<p><b>Stacja czasowo wyłączona</b></p>` : "") + (p.e === 2 ? `<p>Punkt ze starszego wykazu. Rejestr EIPA już go nie pokazuje, więc stacja może nie działać.</p>` : p.e === 1 ? `<p>Ceny i to, czy stacja jest wolna, sprawdzisz w <a href="https://eipa.udt.gov.pl/" target="_blank" rel="noopener noreferrer">EIPA</a>.</p>` : `<p>Stację zaznaczyli użytkownicy OpenStreetMap. Nie ma jej w rejestrze EIPA.</p>`); }
    else if (f.source === "energia-wpoz") { title = "Pozwolenie na budowę elektrowni wiatrowych"; body = row("Decyzja", p.d) + row("Liczba turbin", p.n) + `<p>${esc(p.o || "")}${(p.o || "").length >= 160 ? "…" : ""}</p><p class="muted small">Punkt w środku ${p.dz} działek z wniosku, turbiny stoją na części z nich. Pozwolenie nie oznacza, że farma już działa.</p>`; }
    else if (f.source === "energia-moce") { title = p.n || "Stacja elektroenergetyczna"; body = mocCard(p); }
    else if (f.source === "energia-mag") { title = p.typ === "szczytowo-pompowy" ? "Elektrownia szczytowo-pompowa" : "Magazyn energii"; body = row("Nazwa", p.n) + row("Operator", p.op) + row("Moc", p.mw ? `${fmt(p.mw)} MW` : "") + row("Pojemność", p.mwh ? `${fmt(p.mwh)} MWh` : ""); }
    else if (l === "odb") { title = cap(p.r) || "Duży odbiorca energii"; body = row("Opis", p.i) + `<p class="muted small">Kompleks przemysłowo-gospodarczy z bazy BDOT10k, potencjalny duży odbiorca energii lub ciepła.</p>`; }
    else if (l === "miejsca") {
      const OCH = { n2k: "Natura 2000", pk: "park krajobrazowy", ochk: "obszar chronionego krajobrazu" };
      title = p.pv ? "Miejsce pod elektrownię słoneczną" : "Miejsce pod elektrownię wiatrową";
      body = `<p class="en-score"><b class="${p.s >= 70 ? "ok" : p.s >= 45 ? "low" : "zero"}">${p.s}</b><span>na 100 w ocenie miejsc ${p.pv ? "pod fotowoltaikę" : "pod wiatraki"}</span></p>` +
        row("Plan ogólny", (p.u ? "uchwalony" : "w trakcie uchwalania") + (p.o ? `, strefa ${p.o}` : "")) + row("Rodzaj strefy", p.st) +
        row("Powierzchnia", `${fmt(p.ha)} ha` + (!p.pv && p.k1 != null ? `, w tym ${fmt(p.k1)} ha bez zastrzeżeń` : "")) +
        row("Orientacyjnie", p.pv ? `do ${fmt(p.szac)} MW` : `${fmt(p.szac, 0)} ${p.szac == 1 ? "turbina" : p.szac < 5 ? "turbiny" : "turbin"}`) +
        row("Linia 110 kV", p.kv != null ? `${fmt(p.kv / 1000)} km` : "") + row("Najbliższa stacja GPZ", p.gm != null ? `${(p.gpz || "").replace(/[„”"]/g, "") || "bez nazwy"}, ${fmt(p.gm / 1000)} km` : "") +
        row("Wolna moc u operatora", p.mn ? `${fmt(p.mv, 0)} MW (${p.mn})` : "brak danych operatora") + row("Najbliższy dom", p.bm != null ? `${fmt(p.bm, 0)} m` : "") +
        row("Ochrona przyrody", (p.ochr || "").split(",").filter(Boolean).map(x => OCH[x] || x).join(", ") || "poza obszarami chronionymi") +
        `<p class="muted small">Plan ogólny dopuszcza tu tę technologię, ale inwestycję musi jeszcze umożliwić plan miejscowy, decyzja środowiskowa i warunki przyłączenia. ${p.pv ? "Grunty klas I–III mają dodatkowe ograniczenia." : "Założono turbinę 200 m, 700 m od domów, 100 m od Lasów Państwowych, 500 m od rzek i 300 m od strumieni."} Szacunek: ${p.pv ? "1 MW na 1,4 ha" : "1 turbina na 40 ha"}.</p>` +
        `<p><a href="oze.html?t=miejsca&id=${p.id}&k=${esc(p.k)}">Porównaj w arkuszu</a></p>`; }
    else if (l === "pog") { title = cap(p.n) || "Strefa planu ogólnego"; body = row("Oznaczenie", p.o) + row("Gmina", p.gm) + row("Plan ogólny", p.u ? "uchwalony" : "w trakcie uchwalania") +
        row("Dopuszczone OZE", [p.pv && "elektrownie słoneczne", p.bio && "biogazownie", p.wi && "elektrownie wiatrowe"].filter(Boolean).join(", ")) + row("Powierzchnia strefy", p.ha ? `${fmt(p.ha)} ha` : ""); }
    else if (l === "wiatr") { title = "Obszar dla elektrowni wiatrowych"; body = p.c === 1 ? `<p>Miejsce <b>bez zastrzeżeń</b>: poza strefami zakazu z ustawy wiatrakowej, ponad 200 m od lasu, 500 m od rzeki i 300 m od strumienia.</p>` : `<p>Ustawa <b>dopuszcza</b> tu wiatraki, a rzeki i lasy państwowe są dość daleko. Do 200 m jest jednak las, jezioro lub staw albo teren jest użytkiem ekologicznym lub zespołem przyrodniczo-krajobrazowym. Potrzebne są dokładniejsze badania ptaków i nietoperzy.</p>`;
      body += `<p class="muted small">Założono turbinę o wysokości 200 m i wirniku 160 m oraz 700 m od budynków mieszkalnych (minimum, które może ustalić plan miejscowy). Lokalizację rozstrzyga plan miejscowy i decyzja środowiskowa.</p>`; }
    else if (l === "gpz") { title = "Stacja elektroenergetyczna (GPZ)"; body = row("Nazwa", (p.n || "").trim().replace(/^[„"]|[”"]$/g, "")); }
    const [lon, lat] = ll || f.geometry.coordinates;
    app.showInfo(`<div class="phead"><h2>${esc(title)}</h2></div><div class="en-card">${body}${f.source === "energia-moce" ? "" : `<p><small class="muted">Źródło: ${esc(SOURCES[f.source === "energia-mag" ? "magazyny" : f.source === "energia-wpoz" ? "wpoz" : f.source === "energia-lad" ? "ladowanie" : l] || "")}</small></p>`}
      ${app.navButtons({ lat, lon, adres: title })}</div>`);
  }
  function handleClick(e) {
    const vis = id => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none";
    const ids = POINTS.filter(vis);
    const r = window.matchMedia("(max-width: 760px)").matches ? 14 : 8;
    const hits = ids.length ? map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ids }) : [];
    if (!hits.length) {
      // Areas answer only below parcel scale; closer in the parcel card says the same for the clicked parcel.
      const aids = AREAS.filter(vis);
      if (!aids.length || map.getZoom() >= (app.minZoom || 13)) return false;
      const a = map.queryRenderedFeatures(e.point, { layers: aids });
      if (!a.length) return false;
      card(a.find(f => podwarstwa(f) === "miejsca") || a.find(f => podwarstwa(f) === "pog") || a[0], [e.lngLat.lng, e.lngLat.lat]);
      return true;
    }
    const near = hits.map(f => { const q = map.project(f.geometry.coordinates); return [Math.hypot(q.x - e.point.x, q.y - e.point.y), f]; }).sort((a, b) => a[0] - b[0])[0][1];
    card(near);
    return true;
  }
  /* „Pokaż na mapie” w karcie gminy: włącza warstwę (karta sama się zamyka i pokazuje gminę na mapie). */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-en-layer]"); if (!b) return;
    const L = LAYERS.find(x => x.id === b.dataset.enLayer), cb = document.getElementById("en-" + b.dataset.enLayer);
    if (!L || !cb || cb.checked) return;
    cb.checked = true; app.store.set("energy." + L.id, true); apply(L, true);
    panel.dispatchEvent(new Event("change", { bubbles: true }));
    if (zam(L.id)) return pokazWzor(); app.toast(`Włączono warstwę: ${L.label}`);
  }, true);
  window.PLOTS_ENERGY = { handleClick, layers: LAYERS.map(L => L.id), layerIds: Object.fromEntries(LAYERS.map(L => [L.id, L.layers().map(x => x.id)])) };
})();
