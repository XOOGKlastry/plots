/* Mapa dawnych nazw: jak nazywały się miejscowości ziem zachodnich i północnych przed 1945 r., w pierwszych miesiącach po wojnie i dziś.
   Widok włącza warstwa „Dawne nazwy miejscowości”, przycisk w opowieści albo adres ?nazwy=1.
   Dane: data/opowiesci/nazwy.json (p = [x, y, dziś, po niemiecku, ranga, nr gminy, nazwa z 1945 r.], o = obrys obszaru). */
window.NazwyMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), ID = "dawne-nazwy", W = "x-dawne-nazwy";
  const POLA = [["d", "Niemiecka", "#3d5a73", "Przed 1945 r."], ["w", "W 1945 r.", "#9a5b13", "Po wojnie"], ["n", "Dzisiejsza", "#8f1226", "Dziś"]];
  const css = `
body.nazwy-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab,.maplibregl-popup){display:none!important}
.nm[hidden],.nm [hidden]{display:none!important}
.nm{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:360px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 10px 34px rgba(20,30,60,.18);font-size:15px;line-height:1.45}
.nm button,.nm input{font:inherit;color:inherit}.nm button{cursor:pointer;touch-action:manipulation}
.nm-g{display:flex;align-items:flex-start;gap:10px}.nm-g>div{flex:1;min-width:0}.nm h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.nm-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.nm-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.nm-x svg{width:18px;height:18px;fill:currentColor}
.nm-p{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:14px;padding:4px;border-radius:14px;background:#eef1f3}
.nm-p button{min-height:44px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;color:#4a515c}
.nm-p button[aria-pressed=true]{background:var(--c);color:#fff}
.nm-s{position:relative;display:block;margin-top:10px}.nm-s svg{position:absolute;left:13px;top:14px;width:18px;height:18px;fill:#6b7078;pointer-events:none}.nm-s input{width:100%;height:46px;box-sizing:border-box;padding:0 12px 0 40px;border:1.5px solid #d5dae0;border-radius:13px;background:#fff;font-size:16px}
.nm-w{display:grid;margin-top:6px}.nm-w button{display:flex;justify-content:space-between;gap:12px;min-height:44px;padding:8px 10px;border:0;border-radius:10px;background:none;text-align:left}.nm-w button:is(:hover,:focus-visible){background:#eef1f3}.nm-w b{font-weight:650}.nm-w span{color:#565b66;text-align:right}.nm-w p{margin:6px 10px;color:#565b66}
.nm-k{margin-top:14px;padding-top:14px;border-top:1px solid #e6e8ec}.nm-k dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:baseline;margin:0}.nm-k dt{color:#565b66;font-size:13.5px}.nm-k dd{margin:0;font-size:19px;font-weight:650;line-height:1.2;color:var(--c);overflow-wrap:anywhere}.nm-k p{margin:8px 0 0;color:#565b66;font-size:14px}
.nm-a{display:flex;gap:8px;margin-top:12px}.nm-a button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 10px;border:0;border-radius:13px;background:#eef1f3;font-weight:650;font-size:14.5px}.nm-a svg{width:18px;height:18px;fill:currentColor}.nm-a .nm-op{background:#306078;color:#fff}
.nm small{display:block;margin-top:12px;color:#6b7078;font-size:12px;line-height:1.4}
@media(max-width:767px){.nm{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:52dvh;padding:12px 14px;border-radius:18px}.nm h2{font-size:19px}.nm-g p,.nm small{display:none}.nm-g{align-items:center}.nm-x{margin:-4px -6px -4px 0}.nm-p{margin-top:8px}.nm-k{margin-top:10px;padding-top:10px}.nm-a{margin-top:10px}
 body.nazwy-on.layers-open .nm{display:none}body.nazwy-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}
 body.nazwy-on :is(.maplibregl-ctrl-bottom-right,.maplibregl-ctrl-bottom-left){bottom:calc(var(--nm,260px) + 74px - (100dvh - var(--nmm,782px)))}}
html:not(.no-anim) .nm:not([hidden]){animation:nm .3s cubic-bezier(.2,1,.4,1)}@keyframes nm{from{opacity:0;transform:translateY(12px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
  const goly = s => String(s).toLowerCase().replace(/ł/g, "l").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let box = null, on = false, pole = "d", kto = null, D = null, S = null, bylo = null, wroc = null, schowane = [], t = 0;

  /* ---------- mapa ---------- */
  const kol = p => p === "w" ? ["case", ["has", "w"], POLA[1][2], "#9fabb6"] : POLA.find(q => q[0] === p)[2];
  /* Pod nazwą z wybranego czasu druga, mniejsza: od razu widać, co jest czym. */
  const napis = p => { const g = ["coalesce", ["get", p], ["get", "d"]], d = ["case", ["==", p, "n"], ["get", "d"], ["get", "n"]]; return ["step", ["zoom"], ["format", g, {}], 7, ["format", g, {}, "\n", {}, d, { "font-scale": .78, "text-color": "#5b6470" }]]; };
  function maluj() {
    if (!map.getLayer(W)) return; const w = pole === "w", ma = ["has", "w"];
    map.setPaintProperty(W, "circle-color", kol(pole)); map.setPaintProperty(W, "circle-opacity", w ? ["case", ma, 1, .45] : .85);
    map.setPaintProperty(W, "circle-radius", ["interpolate", ["linear"], ["zoom"], 5, w ? ["case", ma, 3, 1] : ["match", ["get", "r"], 0, 3.8, 1, 2.6, 1.1], 11, w ? ["case", ma, 7, 3.5] : ["match", ["get", "r"], 0, 8, 1, 7, 4.5]]);
    map.setFilter(W + "-t", w ? ma : ["<", ["get", "r"], 2]); map.setFilter(W + "-w", w ? ["!", ma] : [">", ["get", "r"], 1]);
    for (const id of [W + "-t", W + "-w"]) { map.setLayoutProperty(id, "text-field", napis(pole)); map.setPaintProperty(id, "text-color", kol(pole)); }
    map.setFilter(W + "-s", ["==", ["get", "i"], kto ?? -1]);
  }
  /* Podpisy podkładu znikają tylko tam, gdzie mamy swoje: w środku Polski zostają. */
  function podklad() {
    if (!on || !D?.o) return;
    for (const w of map.getStyle()?.layers || []) { if (w.type !== "symbol" || w["source-layer"] !== "place" || /state|country|continent/.test(w.id)) continue;
      const f = map.getFilter(w.id) || null; if (JSON.stringify(f || "").includes('"within"')) continue;
      schowane.push([w.id, f]); map.setFilter(w.id, ["all", ...(f ? [f] : []), ["!", ["within", D.o]]]); }
  }
  const oddaj = () => { for (const [id, f] of schowane) if (map.getLayer(id)) map.setFilter(id, f); schowane = []; };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on) { podklad(); maluj(); } }, 250); };
  const mobil = () => innerWidth < 768, margines = () => mobil() ? { top: 60, left: 14, right: 14, bottom: (box?.offsetHeight || 220) + 14 } : { top: 30, right: 80, bottom: 30, left: 400 };
  const wys = () => { document.body.style.setProperty("--nm", (box?.offsetHeight || 260) + "px"); document.body.style.setProperty("--nmm", map.getContainer().offsetHeight + "px"); };
  const calosc = ms => map.fitBounds([[14.1, 49.95], [22.9, 54.85]], { padding: margines(), duration: ms });

  /* ---------- panel ---------- */
  const gm = p => { const g = S?.gm?.get(D.g[p[5]]); return g ? `gmina ${g}` : ""; };
  function wybierz(p) { pole = p; box.querySelectorAll(".nm-p button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p)); maluj(); $(".nm-los span").textContent = p === "w" ? "Inna taka nazwa" : "Wylosuj miejsce"; karta(kto); }
  function karta(i) {
    kto = i; const e = $(".nm-k"), q = i == null ? null : D.p[i]; e.hidden = !q; if (map.getLayer(W + "-s")) map.setFilter(W + "-s", ["==", ["get", "i"], i ?? -1]);
    if (q) e.innerHTML = `<dl>${POLA.map(([p, , c, l]) => { const v = p === "d" ? q[3] : p === "w" ? q[6] : q[2]; return v ? `<dt>${l}</dt><dd style="--c:${c}">${esc(v)}</dd>` : ""; }).join("")}</dl>${pole === "w" && !q[6] ? "<p>Nie znamy nazwy, której używano tu w pierwszych miesiącach.</p>" : gm(q) ? `<p>${esc(gm(q))}</p>` : ""}`;
    wys();
  }
  function lec(i, z) { karta(i); const q = D.p[i]; map.fitBounds([[q[0], q[1]], [q[0], q[1]]], { padding: margines(), maxZoom: z || Math.max(map.getZoom(), q[4] < 2 ? 9 : 10.5), duration: 1500 }); }
  function szukaj(v) {
    const s = goly(v.trim()), e = $(".nm-w"); if (s.length < 2 || !S) { e.innerHTML = ""; wys(); return; }
    const L = []; for (let i = 0; i < S.k.length; i++) { const m = S.k[i], a = m.findIndex(x => x === s), b = a < 0 ? m.findIndex(x => x.startsWith(s)) : a, c = b < 0 && s.length > 3 ? m.findIndex(x => x.includes(s)) : b; if (c >= 0) L.push([a >= 0 ? 0 : b >= 0 ? 1 : 2, D.p[i][4], i]); }
    L.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
    e.innerHTML = L.slice(0, mobil() ? 4 : 6).map(([, , i]) => { const q = D.p[i]; return `<button type="button" data-i="${i}"><b>${esc(q[3])}${q[6] ? ` <span>${esc(q[6])}</span>` : ""}</b><span>${esc(q[2])}</span></button>`; }).join("") || "<p>Nie ma takiej nazwy. Mapa obejmuje ziemie, które przypadły Polsce w 1945 r.</p>"; wys();
  }
  function losuj() { const L = []; D?.p.forEach((q, i) => { if (i !== kto && (pole === "w" ? q[6] : q[4] < 3)) L.push(i); }); if (L.length) lec(L[Math.floor(Math.random() * L.length)]); }
  const klik = e => { if (!map.getLayer(W)) return; const r = mobil() ? 18 : 10, H = map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: [W, W + "-t", W + "-w"] });
    const b = H.map(f => { const q = map.project(f.geometry.coordinates); return [Math.hypot(q.x - e.point.x, q.y - e.point.y) - (pole === "w" && f.properties.w ? 12 : 0), f.properties.i]; }).sort((x, y) => x[0] - y[0])[0]; karta(b ? b[1] : null); };
  const ruch = e => { map.getCanvas().style.cursor = map.getLayer(W) && map.queryRenderedFeatures(e.point, { layers: [W, W + "-t", W + "-w"] }).length ? "pointer" : ""; };
  function zbuduj() {
    box = document.createElement("section"); box.className = "nm"; box.hidden = true; box.setAttribute("aria-label", "Dawne nazwy miejscowości");
    box.innerHTML = `<div class="nm-g"><div><h2>Dawne nazwy</h2><p>Dotknij miejscowości albo wpisz nazwę, dawną lub dzisiejszą.</p></div><button type="button" class="nm-x" aria-label="Zamknij mapę dawnych nazw">${ic("x")}</button></div>
      <div class="nm-p" role="group" aria-label="Którą nazwę pokazać">${POLA.map(([p, n, c]) => `<button type="button" data-p="${p}" aria-pressed="${p === pole}" style="--c:${c}">${n}</button>`).join("")}</div>
      <label class="nm-s">${ic("magnifying-glass")}<input type="search" placeholder="Np. Breslau albo Giżycko" aria-label="Szukaj miejscowości" autocomplete="off" enterkeyhint="search"></label><div class="nm-w"></div>
      <div class="nm-k" hidden aria-live="polite"></div>
      <div class="nm-a"><button type="button" class="nm-los">${ic("sparkle")}<span>Wylosuj miejsce</span></button><button type="button" class="nm-op" hidden>${ic("book-open")}Do opowieści</button></div>
      <small>Nazwy niemieckie i dzisiejsze: © autorzy OpenStreetMap. Nazwy z pierwszych miesięcy: polska Wikipedia. Tych ostatnich nie znamy dla wszystkich miejsc.</small>`;
    document.body.append(box); const pole0 = $("input");
    pole0.addEventListener("input", () => szukaj(pole0.value)); pole0.addEventListener("keydown", e => { if (e.key === "Enter") { $(".nm-w button")?.click(); pole0.blur(); } });
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.p) wybierz(b.dataset.p); else if (b.dataset.i) { pole0.value = ""; szukaj(""); lec(+b.dataset.i); } else if (b.matches(".nm-x")) close(); else if (b.matches(".nm-los")) losuj();
      else if (b.matches(".nm-op")) { const w = wroc; close(false); window.Opowiesci?.open(w.story, w.idx); } });
  }
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open")) { e.stopPropagation(); kto != null ? karta(null) : close(); } };
  const cb = () => document.getElementById("x-" + ID);
  async function open(o = {}) {
    if (on) return; on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false);
    bylo = { c: map.getCenter(), z: map.getZoom() }; wroc = o.wroc || null; $(".nm-op").hidden = !wroc; document.body.classList.add("nazwy-on"); box.hidden = false; $("input").value = ""; $(".nm-w").innerHTML = "";
    window.UIHistory?.open("nazwy", () => close(true)); map.on("click", klik); map.on("mousemove", ruch); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    const c = cb(); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } app.store.set("extra." + ID, false); // widok nie wraca sam po odświeżeniu strony
    kto = null; $(".nm-k").hidden = true; wys(); calosc(900);
    try { D = await window.ExtraLayers.data(ID); if (!S) S = { k: D.p.map(q => [q[2], q[3], q[6]].filter(Boolean).map(goly)), gm: new Map() }; } catch { return; }
    if (!on) return; wybierz(o.pole || pole); podklad();
    window.PLOTS_GMINY?.all?.().then(L => { S.gm = new Map(L.map(g => [g.k, g.n])); }).catch(() => {});
    window.Track?.("nazwy");
  }
  function close(cofnij = true) {
    if (!on) return; on = false; window.UIHistory?.dismiss("nazwy"); document.body.classList.remove("nazwy-on"); box.hidden = true; map.getCanvas().style.cursor = "";
    map.off("click", klik); map.off("mousemove", ruch); map.off("styledata", styl); removeEventListener("keydown", klaw, true); oddaj();
    const c = cb(); if (c?.checked) { c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); }
    if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: 700 });
  }
  /* przełącznik w panelu warstw włącza i wyłącza cały widok */
  function przelacz(v) { if (v && !on) { open(); if (mobil()) app.closeLayers?.(); } else if (!v && on) close(false); else if (v) maluj(); }
  document.addEventListener("click", e => { if (!e.target.closest?.("[data-nazwy-mapa]")) return; const s = window.Opowiesci?.state?.(), w = window.Opowiesci?.isOpen?.() && s?.story ? s : null; window.Opowiesci?.leave?.(); setTimeout(() => open({ wroc: w }), 60); });
  if (new URLSearchParams(location.search).has("nazwy")) { let n = 0; const idz = () => { if (map.style?._loaded && cb() && window.ExtraLayers?.data) open(); else if (n++ < 600) setTimeout(idz, 100); }; idz(); }
  return { open, close, przelacz, isOpen: () => on, napis };
})();
