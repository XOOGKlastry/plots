/* Tryby niezależne: Opowieści, Polska (wskaźniki), Wykresy, Struktura, Odległości i Komunikacja pokazują na mapie tylko własne warstwy.
   Po wejściu w tryb wszystkie inne warstwy tematyczne są ukrywane, a po wyjściu wracają te, które były włączone. */
(function () {
  "use strict";
  const DIST = ["distance-buildings", "address-directions", "adresy", "municipal-boundaries", "near-poi", "near-poi-lines", "poi-all", "poi-all-lines"];
  // kolejność ma znaczenie: pierwszy pasujący tryb decyduje o dozwolonych warstwach
  // trzecie pole to wspólna nazwa: przejście z galerii opowieści do opowieści nie włącza warstw na chwilę
  const OP = s => s === "base" || s.startsWith("op-");
  const MODES = [
    ["op-open", OP, "op"],
    ["op-menu-on", OP, "op"],
    ["herby-on", s => s.startsWith("x-herby") || s === "hm-g"],
    ["struct-open", s => s.startsWith("st-")],
    ["dash-open", () => false],
    ["stats-open", s => s === "stats-gminy" || s.startsWith("zabory-")],
    ["transit-module", s => s.startsWith("transit-") || DIST.includes(s)],
    ["distance-mode", s => DIST.includes(s)]
  ];
  const hidden = new Set(); let cur = null, raf = 0, wlasne = false;
  const map = () => window.PLOTS?.map;
  function mode() { const c = document.body.classList; return MODES.find(([k]) => c.contains(k)) || null; }
  const ustaw = (m, id, v) => { wlasne = true; try { m.setLayoutProperty(id, "visibility", v); } finally { wlasne = false; } };
  const oddaj = m => { for (const id of hidden) if (m.getLayer(id)) ustaw(m, id, "visible"); hidden.clear(); };
  /* Przełącznik użyty w trakcie trybu ma pierwszeństwo: wyłączona warstwa nie wraca po wyjściu, a włączona czeka ukryta. */
  function pilnuj(m) {
    if (m.__solo) return; m.__solo = true; const org = m.setLayoutProperty;
    m.setLayoutProperty = function (id, k, v, ...r) {
      if (!wlasne && k === "visibility" && hidden.has(id)) { if (v !== "none") return this; hidden.delete(id); }
      return org.call(this, id, k, v, ...r);
    };
  }
  /* Strażnik: warstwa z wyłączonym przełącznikiem nie może zostać na mapie (np. po zmianie podkładu w trakcie wyłączania). */
  let wlasciciel = null, stT = 0;
  function mapaWarstw() {
    const E = window.ExtraLayers?.LAYERS, T = window.TerrainTiles?.layerIds, N = window.PLOTS_ENERGY?.layerIds;
    if (!E || !T || !N) return null;
    const w = new Map(), d = (cb, ids) => ids.forEach(id => w.set(id, cb));
    for (const k in T) d("terr-" + k, T[k]);
    for (const k in N) d("en-" + k, N[k]);
    for (const L of E) d("x-" + L.id, L.layers("x-" + L.id).map(x => x.id));
    document.querySelectorAll("#planningLayers input[data-plan]").forEach(i => w.set("plan-source-" + i.dataset.plan, i.id));
    return w;
  }
  function straznik() {
    const m = map(); if (!m?.style?._loaded) return; wlasciciel = wlasciciel || mapaWarstw(); if (!wlasciciel) return;
    for (const [id, cb] of wlasciciel) { const i = document.getElementById(cb); if (i && !i.checked && m.getLayer(id) && (m.getLayoutProperty(id, "visibility") ?? "visible") !== "none") { hidden.delete(id); ustaw(m, id, "none"); } }
  }
  const pozniej = () => { clearTimeout(stT); stT = setTimeout(straznik, 500); };
  function apply() {
    raf = 0; const m = map(); if (!m?.getStyle || !m.isStyleLoaded?.() && !m.style?._loaded) return;
    const md = mode();
    if (!md) { // wyjście z trybu: przywróć ukryte
      oddaj(m); cur = null; pozniej(); return;
    }
    const nazwa = md[2] || md[0];
    if (cur && cur !== nazwa) oddaj(m);
    cur = nazwa;
    for (const id of hidden) if (!m.getLayer(id)) hidden.delete(id);
    for (const l of m.getStyle().layers) {
      if (!l.source || l.source === "openmaptiles" || l.source.startsWith("zapas") || md[1](l.source)) continue; // zapas: własna mapa pod podkładem (mapa-zapas.js)
      if ((l.layout?.visibility ?? "visible") === "none") continue;
      hidden.add(l.id); ustaw(m, l.id, "none");
    }
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(apply); };
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  // warstwy dodane lub włączone w trakcie trybu też są ukrywane
  const hook = () => { const m = map(); if (!m) return setTimeout(hook, 300); pilnuj(m); m.on("styledata", () => { if (cur || mode()) later(); pozniej(); }); later(); };
  hook();
  window.SoloMode = { refresh: later, active: () => cur, straznik };
})();
