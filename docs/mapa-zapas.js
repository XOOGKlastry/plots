/* Własna mapa Polski pod podkładem z sieci. Jasna mapa przychodzi z OpenFreeMap: jedno zerwane połączenie ze spisem kafli zostawiało gładkie tło
   aż do odświeżenia strony, a na widoku całego kraju była prawie jednolita. Dlatego pod nią leży zdjęcie satelitarne w kolorach mapy
   (Sentinel-2 cloudless 2016, EOX, CC BY 4.0; robi je mapgen/nowe/zapas) razem z resztą plików strony.
   W opowieściach widać je zawsze, poza nimi tylko wtedy, gdy podkład się nie wczytał: wtedy dochodzą nazwy miast i granica. */
(function () {
  "use strict";
  const ZRODLO = "openmaptiles", CZEKA = 4500, PRZERWY = [1200, 3000, 7000, 15000, 30000, 60000];
  const adres = p => new URL("data/zapas/" + p, document.baseURI).href;
  let map = null, wOpowiesci = false, brak = false, proby = 0, naprawa = 0, minal = 0;
  const widoczne = on => on ? "visible" : "none";
  const krycie = () => brak ? 1 : ["interpolate", ["linear"], ["zoom"], 9.5, 1, 12, .6, 14.5, .12]; // z bliska zostaje sam odcień pól i lasów pod mapą z sieci
  /* Dokłada do stylu jasnej mapy własne warstwy: zdjęcie zaraz nad tłem, nazwy na samej górze. */
  function styl(s) {
    if (!window.pmtiles || !s?.sources?.[ZRODLO] || s.sources.zapas) return s;
    try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch { return s; }
    const kafle = { type: "raster", tiles: [`pmtiles://${adres("polska.pmtiles")}/{z}/{x}/{y}`], tileSize: 256, attribution: 'Sentinel-2 cloudless 2016 © <a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOX</a>' };
    const zdjecie = (id, source) => ({ id, type: "raster", source, layout: { visibility: widoczne(wOpowiesci || brak) }, paint: { "raster-opacity": krycie(), "raster-fade-duration": 0 } });
    const napis = { "text-font": ["Barlow Semi Condensed Medium"], "text-field": ["get", "n"], "text-size": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "r"], 1, 13, 11], 9, ["match", ["get", "r"], 1, 18, 15]], "text-variable-anchor": ["bottom", "top", "left", "right"], "text-radial-offset": .35, "text-padding": 3 };
    /* Pokrycie terenu z tych samych kafli, którego jasny styl nie rysuje: bez niego widok miasta albo wsi jest gładki. */
    const teren = (id, warstwa, filter, kolor, od = 10) => ({ id: "zapas-l-" + id, type: "fill", source: ZRODLO, "source-layer": warstwa, minzoom: od, filter, layout: { visibility: widoczne(wOpowiesci) }, paint: { "fill-color": kolor, "fill-antialias": false, "fill-opacity": ["interpolate", ["linear"], ["zoom"], od, 0, od + 1.6, 1] } });
    const klasa = (...k) => ["match", ["get", "class"], k, true, false];
    const pokrycie = [teren("pola", "landcover", klasa("farmland"), "#f2ebcf"), teren("laki", "landcover", klasa("grass"), "#dcebc6"), teren("mokre", "landcover", klasa("wetland"), "#cfe3d3"), teren("piach", "landcover", klasa("sand", "rock"), "#f3e6c4"), teren("lasy", "landcover", klasa("wood"), "#bcd6a6"),
      teren("domy", "landuse", klasa("residential", "suburb", "neighbourhood"), "#e9e2da"), teren("zaklady", "landuse", klasa("industrial", "commercial", "retail", "quarry", "railway", "garages"), "#ddd8e2"), teren("nauka", "landuse", klasa("school", "university", "college", "hospital", "kindergarten"), "#f3dfd2"), teren("cmentarze", "landuse", klasa("cemetery", "pitch", "playground", "stadium", "zoo", "theme_park", "track"), "#c9dfba")];
    const tlo = s.layers.findIndex(l => l.type === "background") + 1;
    return { ...s, sources: { ...s.sources, "zapas-d": { ...kafle, minzoom: 4, maxzoom: 7, bounds: [0, 43, 38, 60] }, zapas: { ...kafle, minzoom: 8, maxzoom: 9, bounds: [10.6, 47.7, 27.7, 56.2] }, "zapas-n": { type: "geojson", data: adres("nazwy.geojson") } },
      layers: [...s.layers.slice(0, tlo), zdjecie("zapas-d", "zapas-d"), zdjecie("zapas", "zapas"), ...pokrycie, ...s.layers.slice(tlo),
        { id: "zapas-g", type: "line", source: "zapas-n", filter: ["==", ["geometry-type"], "LineString"], layout: { visibility: widoczne(brak), "line-join": "round" }, paint: { "line-color": "#8d938c", "line-width": 1.4 } },
        { id: "zapas-t", type: "symbol", source: "zapas-n", filter: ["all", ["==", ["geometry-type"], "Point"], ["<=", ["get", "r"], ["step", ["zoom"], 1, 5.4, 2, 6.8, 3]]], layout: { ...napis, visibility: widoczne(brak) }, paint: { "text-color": ["case", ["has", "o"], "#5d625c", "#1c1c1e"], "text-halo-color": "#fffdf7", "text-halo-width": 1.3 } }] };
  }
  function pokaz() {
    for (const id of ["zapas-d", "zapas"]) if (map?.getLayer(id)) { map.setLayoutProperty(id, "visibility", widoczne(wOpowiesci || brak)); map.setPaintProperty(id, "raster-opacity", krycie()); }
    for (const l of map?.style?._loaded ? map.getStyle().layers : []) if (l.id.startsWith("zapas-l-")) map.setLayoutProperty(l.id, "visibility", widoczne(wOpowiesci));
    for (const id of ["zapas-g", "zapas-t"]) if (map?.getLayer(id)) map.setLayoutProperty(id, "visibility", widoczne(brak));
  }
  function ustaw(b) { if (brak === b) return; brak = b; pokaz(); document.dispatchEvent(new CustomEvent("plots:podklad-zapas", { detail: b })); }
  /* Spis kafli wczytuje się od nowa, a z pojedynczych kafli tylko te zerwane; przerwy rosną, żeby nie zasypywać serwera pytaniami. */
  function napraw() {
    naprawa = 0; const z = map?.getSource(ZRODLO); if (!z) return;
    try { if (!z.tiles) { z.setUrl(z.url); return; }
      const sc = map.style.sourceCaches[ZRODLO]; for (const id in sc._tiles) if (sc._tiles[id].state === "errored") sc._reloadTile(id, "loading"); } catch { /* następna próba przy kolejnym błędzie */ }
  }
  function zaplanuj() { if (!naprawa) naprawa = setTimeout(napraw, PRZERWY[Math.min(proby++, PRZERWY.length - 1)]); }
  function pilnuj(m) {
    map = m;
    m.on("error", e => { if (e.sourceId !== ZRODLO || e.error?.status === 404 && m.getSource(ZRODLO)?.tiles) return; if (!m.getSource(ZRODLO)?.tiles) ustaw(true); zaplanuj(); });
    m.on("sourcedata", e => { if (e.sourceId !== ZRODLO || e.tile?.state !== "loaded") return; clearTimeout(minal); minal = 0; proby = 0; ustaw(false); });
    addEventListener("online", () => { proby = 0; clearTimeout(naprawa); napraw(); });
  }
  /* Nowy styl: jeśli przez chwilę nie przyjdzie żaden kafel, zapasowa mapa pokazuje się z nazwami. */
  function start() { clearTimeout(minal); minal = map?.getSource(ZRODLO) ? setTimeout(() => { if (!Object.values(map.style?.sourceCaches?.[ZRODLO]?._tiles || {}).some(t => t.state === "loaded")) ustaw(true); }, CZEKA) : 0; if (!map?.getSource(ZRODLO)) brak = false; }
  window.MAPA_ZAPAS = { styl, pilnuj, start, opowiesc: on => { wOpowiesci = !!on; pokaz(); }, brak: () => brak };
})();
