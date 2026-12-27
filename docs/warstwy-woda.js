/* Rowy melioracyjne: z daleka gęstość rowów w kratkach 1 km, z bliska każdy rów oraz jazy, śluzy i zapory.
   Dane: data/granice/rowy.pmtiles i rowy_gminy.json (mapgen/nowe/melioracje: rowy1.py, gminy.py, kafle.py, opdane.py) z BDOT10k. */
window.WARSTWY_WODA = (() => {
  "use strict";
  const GES = [["#d3f0ee", "od pół do 1 kilometra"], ["#96d6d6", "od 1 do 2 kilometrów"], ["#4fb0bd", "od 2 do 4 kilometrów"], ["#1f7d99", "od 4 do 7 kilometrów"], ["#0b4a6b", "ponad 7 kilometrów"]];
  const BUD = { j: ["jaz albo zastawka", "#e8590c", "Zatrzymuje wodę w rowie albo rzece. Gdy się go zamknie, woda stoi wyżej i nie ucieka z łąk."], s: ["śluza", "#7048e8", "Przepuszcza wodę, a na większych kanałach także łodzie, między dwoma poziomami."], z: ["zapora", "#c92a2a", "Przegradza całą dolinę i tworzy za sobą zbiornik."] };
  const cR = "#0b7285";
  function warstwy({ legendRow, note, map }) {
    const G = "data/granice/", BD = "GUGiK, BDOT10k", z = (...a) => ["interpolate", ["linear"], ["zoom"], ...a];
    return [
      { id: "rowy", box: "limitLayers", label: "Rowy melioracyjne", desc: "Ponad 300 tysięcy kilometrów rowów, które osuszają pola i łąki", showGmina: true, kw: "rów rowy melioracja melioracje melioracyjne odwodnienie osuszanie dren dreny drenaż łąki bagno jaz jazy zastawka zastawki śluza retencja żuławy", icon: ["drop", cR], vtiles: G + "rowy.pmtiles", attr: BD, side: G + "rowy_gminy.json?v=1",
        layers: s => [
          { id: "x-rowy-g", type: "fill", source: s, "source-layer": "siatka", maxzoom: 11, noClick: true, paint: { "fill-color": ["match", ["get", "k"], ...GES.flatMap((q, i) => [i + 1, q[0]]), "#fff"], "fill-opacity": z(9, .78, 11, .45), "fill-antialias": false } },
          { id: "x-rowy-l", type: "line", source: s, "source-layer": "rowy", minzoom: 11, noClick: true, layout: { "line-cap": "round" }, paint: { "line-color": cR, "line-width": z(11, .8, 14, 1.8, 17, 4), "line-opacity": .85 } },
          { id: "x-rowy", type: "circle", source: s, "source-layer": "jazy", minzoom: 11, paint: { "circle-color": ["match", ["get", "k"], ...Object.entries(BUD).flatMap(([k, v]) => [k, v[1]]), "#868e96"], "circle-radius": z(11, 2.6, 15, 7), "circle-stroke-color": "#fff", "circle-stroke-width": 1.2 } }],
        legend: () => `<p class="small">Ile rowów przypada na kilometr kwadratowy</p>` + legendRow(GES) + `<p class="small">Po przybliżeniu widać każdy rów</p>` + legendRow([[cR, "rów", "line"], ...Object.values(BUD).map(v => [v[1], v[0]])]) + note("Tu są rowy, które widać w terenie. Rur zakopanych pod polami nie ma na żadnej publicznej mapie całego kraju. Część rowów jest zarośnięta albo sucha. Źródło: GUGiK, BDOT10k, obliczenia własne."),
        rank: d => [{ t: "Najgęściej", c: cR, items: d.g.map(q => [q[0], q[2], "km na km²", [q[3], q[4]], "powiat " + q[5], 11.6]) }, { t: "Najwięcej razem", c: "#0b4a6b", items: d.d.map(q => [q[0], q[1], "km", [q[3], q[4]], "powiat " + q[5], 11.6]) }],
        card: p => { const b = BUD[p.k]; return b ? { title: b[0][0].toUpperCase() + b[0].slice(1), src: BD, body: `<p>${b[2]}</p>` } : null; } }];
  }
  return { warstwy, GES, BUD };
})();
