/* Layer status next to each switched-on layer: "Wczytuję…" while its tiles are still coming, "Serwer nie odpowiada" when the
   data provider (Geoportal, PIG-PIB, GDOŚ, our tile server) fails, so a layer that is on but empty does not look broken.
   A layer's map layers are learnt when it is switched (capture listener sees the style before and after the switch);
   for layers restored at start-up they are found by naming convention. */
(function () {
  "use strict";
  const app = window.PLOTS, panel = document.getElementById("layerPanel");
  if (!app || !app.map || !panel) return;
  const map = app.map, learnt = {}, errAt = {}, slowSince = {};
  const visible = () => new Set((map.getStyle()?.layers || []).filter(l => (l.layout || {}).visibility !== "none").map(l => l.id));
  const boxes = () => [...panel.querySelectorAll(".layer-entry input[type=checkbox]")];
  let before = null;
  panel.addEventListener("change", e => { if (e.target.matches("input[type=checkbox]")) before = visible(); }, true);
  panel.addEventListener("change", e => {
    const cb = e.target; if (!cb.matches("input[type=checkbox]") || !before || !cb.checked) return;
    const b = before; before = null;
    setTimeout(() => { const added = [...visible()].filter(id => !b.has(id)); if (added.length) learnt[cb.id] = added; render(); }, 60);
  });
  function guess(id, ids) {
    if (id.startsWith("plan-")) return ids.filter(x => x === "plan-source-" + id.slice(5));
    const en = window.PLOTS_ENERGY?.layerIds?.[id.slice(3)];
    if (id.startsWith("en-") && en) return en.filter(x => ids.includes(x));
    return ids.filter(x => x === id || x.startsWith(id + "-"));
  }
  /* Warstwy z naszego serwera: po awarii sprawdzamy co 20 s, czy wrócił, i wtedy wczytujemy je jeszcze raz (mapa sama nie ponawia pustych kafli). */
  const padly = new Set(); let czuwa = 0;
  const nasze = id => { const t = map.getSource(id)?.tiles?.[0] || "", b = window.PLOTS?.base; return !!b && t.startsWith(b); };
  async function wrocil() {
    czuwa = 0; let ok = false; try { ok = (await fetch(window.PLOTS.base + "/health", { cache: "no-store" })).ok; } catch (e) {}
    if (ok) { for (const id of padly) { const s = map.getSource(id); delete errAt[id]; delete slowSince[id]; if (s?.setTiles) s.setTiles(s.tiles); } padly.clear(); }
    else if (padly.size) czuwa = setTimeout(wrocil, 20000);
  }
  map.on("error", e => { if (!e.sourceId) return; errAt[e.sourceId] = Date.now(); const k = e.error?.status;
    if ((!k || k >= 500) && nasze(e.sourceId)) { padly.add(e.sourceId); czuwa = czuwa || setTimeout(wrocil, 20000); } });
  map.on("sourcedata", e => { if (e.sourceId && e.isSourceLoaded) delete slowSince[e.sourceId]; });
  function state(cb, allIds, z) {
    const ids = (learnt[cb.id] || guess(cb.id, allIds)).filter(id => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none");
    if (!ids.length) return "";
    const live = ids.filter(id => { const l = map.getLayer(id); return z >= (l.minzoom ?? 0) && z < (l.maxzoom ?? 24); });
    if (!live.length) return "zoom";
    const srcs = [...new Set(live.map(id => map.getLayer(id).source))].filter(s => map.getSource(s));
    const now = Date.now();
    if (srcs.some(s => padly.has(s))) return "own";
    let loading = false, failed = false;
    for (const s of srcs) {
      if (errAt[s] && now - errAt[s] < 20000) { failed = true; continue; }
      let ok = true; try { ok = map.isSourceLoaded(s); } catch (e) {}
      if (ok) { delete slowSince[s]; continue; }
      slowSince[s] = slowSince[s] || now;
      // MapLibre does not always report a failed image tile, so a source still loading after 15 s counts as not answering.
      if (now - slowSince[s] > 15000) failed = true; else loading = true;
    }
    return failed ? "fail" : loading ? "load" : "ok";
  }
  const TXT = { ok: "Włączona, widać ją na mapie", zoom: "Włączona. Przybliż mapę, aby ją zobaczyć", load: "Wczytuję dane…", fail: "Serwer z danymi nie odpowiada, część mapy może być pusta", own: "Nasz serwer z danymi chwilowo nie działa. Warstwa wróci sama, gdy tylko ruszy" };
  function render() {
    if(panel.hidden || document.hidden)return;
    const inputs=boxes(), ids=(map.getStyle()?.layers||[]).map(l=>l.id), z=map.getZoom();
    let busy=false;
    for (const cb of inputs) {
      const host = cb.closest("label")?.querySelector("div"); if (!host) continue;
      let el = host.querySelector(".lst");
      let s = cb.checked ? state(cb, ids, z) : "";
      if (s === "zoom" && cb.id === "lyrDz") s = ""; // działki są włączone od startu, więc podpowiedź o przybliżaniu tylko by przeszkadzała
      if (!s) { if (el) el.remove(); continue; }
      if (!el) { el = document.createElement("em"); el.className = "lst"; host.append(el); }
      if(s==="load"||s==="fail"||s==="own")busy=true;
      if (el.dataset.s !== s) { el.dataset.s = s; el.className = "lst lst-" + s; el.textContent = TXT[s]; }
    }
    document.documentElement.classList.toggle("layers-busy", busy);
  }
  // Zamknięty panel nie skanuje DOM ani nie serializuje stylu MapLibre co sekundę.
  let watcher=0;
  function sync(){
    if(panel.hidden||document.hidden){if(watcher)clearInterval(watcher);watcher=0;document.documentElement.classList.remove("layers-busy");return;}
    render();if(!watcher)watcher=setInterval(render,1000);
  }
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",sync);sync();
})();
