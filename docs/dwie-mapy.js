/* Dwie mapy obok siebie: linia na mapie, z lewej jedno wydanie, z prawej drugie, każde do wyboru z tej samej listy
   (dzisiejsza mapa, zdjęcie, rzeźba terenu, dawne zdjęcia lotnicze i dawne mapy, które obejmują oglądane miejsce).
   Lewą stronę rysuje główna mapa, prawą druga mapa przycięta do linii; druga powstaje dopiero po włączeniu porównania.
   Wydania, adresy kafli i lata zdjęć pochodzą z extra-layers.js (ExtraLayers.wydania).
   Otwiera: window.AtlasDwieMapy({ l, r }) albo adres ?suwak=lewa,prawa (np. ?suwak=p:plwig100_1935,now). */
window.DwieMapy = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "", W = () => window.ExtraLayers.wydania, Z = () => window.PLOTS_PODKLAD_ZNAK;
  const DZIS = { mapa: ["Mapa", "ulice, nazwy i warstwy"], now: ["Zdjęcie z lotu ptaka", "najnowsze"], "topo:bdot": ["Mapa topograficzna", "dzisiejsza"], nmt: ["Rzeźba terenu", "pomiar lidarem"] };
  /* Najlepsze na początek: duża skala przed małą. Reszta wydań jest pod przyciskiem „Więcej wydań”. */
  const NAJPIERW = ["rwig_1933", "wig_1933", "rmtb_1940", "mtb_1883", "kuk75_1901", "ros84_1914", "plwig100_1935", "ussr50_1944", "ams50_1956"];
  let box, okno, on = false, V = { l: "", r: "" }, m2 = null, wrap = null, x = .5, blad = false, otwarta = "", wiecej = false, bylo = "", raf = 0;
  const pkt = () => { const c = map.getCenter(); return [c.lng, c.lat]; };
  const wBb = (b, p = pkt()) => !b || p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
  const opt = v => v === "mapa" ? { minz: 0, src: "OpenFreeMap, OpenStreetMap" } : v === "nmt" ? { minz: 5, src: "GUGiK, numeryczny model terenu", bb: [14, 48.9, 24.3, 55] } : W().opt(v);
  /* Czy wydanie obejmuje środek mapy. Mozaiki mają dziury, więc dla nich pytamy o pokrycie arkuszami. */
  const tu = v => wBb(opt(v).bb) && (!v.startsWith("p:") || Z()?.resolve(v, {}, pkt()) !== null);
  function nazwa(v) { // [nazwa, rok albo „dziś”, czyje]
    if (DZIS[v]) return [DZIS[v][0], "dziś", ""];
    const [t, k] = v.split(":");
    if (t === "orto") return ["Zdjęcie z lotu ptaka", k, "GUGiK"];
    if (t === "topo") return ["Mapa topograficzna", "1990–2000", "GUGiK"];
    if (t === "waw") { const n = W().warszawa[k]?.[1] || ""; return [/^Plan/.test(n) ? n.split(/,| z /)[0] : "Zdjęcie z lotu ptaka", k === "1900" ? "ok. 1900" : k === "1994" ? "1990–1994" : k, "Warszawa"]; }
    const o = t === "p" ? Z()?.resolve(v, {}, pkt()) : null;
    return [t === "p" ? (W().serie[W().ser(k)] || k).split(/,| \(/)[0] : W().nazwa(v).split(",")[0], o?.year || (t === "p" ? W().rok(k) : ""), (o?.source || "").replace(/ · WIG$|^Seria WIG$/, "")];
  }
  function stareTu() {
    const I = Object.keys(W().indeks() || {}).map(k => "p:" + k).filter(tu), lata = v => +(nazwa(v)[1].match(/\d{4}/) || [9999])[0], wg = L => [...L].sort((a, b) => lata(a) - lata(b));
    const gl = NAJPIERW.map(k => "p:" + k).filter(v => I.includes(v)), pierwsze = gl.slice(0, 6);
    return [wg([...pierwsze, "topo:92"]), wg(I.filter(v => !pierwsze.includes(v)))];
  }
  /* Gdy nikt nic nie wybrał: najlepsza dawna mapa tej okolicy obok dzisiejszego zdjęcia. */
  const domyslna = () => { const z = map.getZoom(), ok = v => tu(v) && z >= (opt(v).minz || 0); return ["waw:1935", ...stareTu()[0]].find(v => /^(waw|p):/.test(v) && ok(v)) || "p:plwig100_1935"; };

  /* ---------- lista map ---------- */
  function wiersz(v) { const [n, r, c] = nazwa(v), jest = V[otwarta] === v; return `<button type="button" class="dm-o" data-v="${esc(v)}" aria-pressed="${jest}"><b>${esc(r === "dziś" ? n : r)}</b><span>${esc(r === "dziś" ? DZIS[v][1] : [n, c].filter(Boolean).join(" · "))}</span></button>`; }
  function lista() {
    const L = W().lata(), z = map.getZoom(), [gl, reszta] = stareTu(), waw = Object.keys(W().warszawa).map(k => "waw:" + k).filter(tu);
    const lata = z < 11 ? `<p class="dm-i">Przybliż mapę, a pokażę tu roczniki zdjęć.</p>` : L.trwa ? `<p class="dm-i" role="status">Sprawdzam, z których lat są zdjęcia tej okolicy: ${L.ile} z ${L.razem}</p>` : L.lata?.length ? `<div class="dm-lata">${L.lata.map(y => `<button type="button" data-v="orto:${y}" aria-pressed="${V[otwarta] === "orto:" + y}">${y}</button>`).join("")}</div>${L.blad ? `<p class="dm-i">Serwer GUGiK nie odpowiedział na czas, więc niektóre lata mogą być puste.</p>` : ""}` : `<p class="dm-i">Nie ma tu dawnych zdjęć w zasobie GUGiK.</p>`;
    return `<h3>Dziś</h3><div class="dm-g">${Object.keys(DZIS).map(wiersz).join("")}</div>` +
      (waw.length ? `<h3>Dawna Warszawa</h3><div class="dm-g">${waw.map(wiersz).join("")}</div>` : "") +
      `<h3>Dawne mapy</h3><div class="dm-g">${gl.map(wiersz).join("")}${wiecej ? reszta.map(wiersz).join("") : ""}</div>${reszta.length && !wiecej ? `<button type="button" class="dm-w" data-wiecej>Więcej wydań (${reszta.length})</button>` : ""}` +
      `<h3>Zdjęcia z lotu ptaka według lat</h3>${lata}`;
  }
  function stan() { const z = map.getZoom(); return ["l", "r"].map(s => { const v = V[s], n = nazwa(v), t = `${n[0]}${n[1] && n[1] !== "dziś" ? ", " + n[1] : ""}`;
    return !tu(v) ? `Mapy „${t}” tu nie ma. Wybierz inną albo przesuń mapę.` : z < (opt(v).minz || 0) ? `Przybliż mapę, żeby zobaczyć „${t}”.` : s === "r" && blad ? `Serwer mapy „${t}” nie oddał części obrazu.` : ""; }).filter(Boolean).join(" "); }
  function rysuj(zLista = true) {
    if (!on) return;
    for (const s of ["l", "r"]) { const [n, r] = nazwa(V[s]), b = box.querySelector(`[data-s=${s}]`); b.querySelector("b").textContent = r === "dziś" ? n : r; b.querySelector("span").textContent = r === "dziś" ? r : n; b.setAttribute("aria-expanded", String(otwarta === s));
      const t = wrap?.querySelector(".dm-t-" + s); if (t) t.textContent = r !== "dziś" ? r || n : nazwa(V.l)[1] === nazwa(V.r)[1] ? n : r; }
    const s = box.querySelector(".dm-s"), tx = stan(); if (s.textContent !== tx) s.textContent = tx;
    s.hidden = !tx;
    const L = box.querySelector(".dm-l"); L.hidden = !otwarta; if (otwarta && zLista) { const y = L.scrollTop; L.innerHTML = lista(); L.scrollTop = y; L.setAttribute("aria-label", otwarta === "l" ? "Mapa po lewej" : "Mapa po prawej"); }
    const o = opt(V.l), p = opt(V.r); box.querySelector(".dm-z").textContent = "Źródła: " + [...new Set([o.src, p.src].filter(Boolean))].join("; ") + ".";
  }

  /* ---------- lewa strona: warstwa na samej górze głównej mapy ---------- */
  const zrodlo = v => v === "nmt" ? window.CIENIOWANIE.zrodlo() : { type: "raster", tiles: [W().url(v)], tileSize: 256, minzoom: opt(v).minz || 0, maxzoom: opt(v).maxz || 19, attribution: opt(v).src || "", ...(opt(v).bb ? { bounds: opt(v).bb } : {}) };
  function lewa() {
    if (!on || !map.style?._loaded) return;
    const v = V.l, S = map.getSource("dm-l"), jest = map.getStyle().layers;
    if (S && S._dm !== v) { if (map.getLayer("dm-l")) map.removeLayer("dm-l"); map.removeSource("dm-l"); }
    if (v !== "mapa" && !map.getLayer("dm-l")) { if (!map.getSource("dm-l")) { map.addSource("dm-l", zrodlo(v)); map.getSource("dm-l")._dm = v; } map.addLayer({ id: "dm-l", type: "raster", source: "dm-l", paint: { "raster-fade-duration": 0 } }); }
    else if (v !== "mapa" && jest[jest.length - 1].id !== "dm-l") map.moveLayer("dm-l");
    if (map.getLayer("x-stare") && map.getLayoutProperty("x-stare", "visibility") !== "none") map.setLayoutProperty("x-stare", "visibility", "none");
  }
  /* ---------- prawa strona: druga mapa ---------- */
  const styl = v => v === "mapa" ? new URL("styles/map-light.json", document.baseURI).href : { version: 8, sources: { b: zrodlo(v) }, layers: [{ id: "bg", type: "background", paint: { "background-color": "#eef0f2" } }, { id: "b", type: "raster", source: "b", paint: { "raster-fade-duration": 0 } }] };
  function prawa() { blad = false; m2?.setStyle(styl(V.r), { diff: false }); }
  const kamera = () => ({ center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() });
  const za = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; m2?.jumpTo(kamera()); }); }, rozmiar = () => { m2?.resize(); za(); };
  function linia() { const p = (x * 100).toFixed(2) + "%"; wrap.querySelector(".dm-m").style.clipPath = `inset(0 0 0 ${p})`; wrap.querySelector(".dm-li").style.left = p; const h = wrap.querySelector(".dm-h0"); h.setAttribute("aria-valuenow", Math.round(x * 100)); h.setAttribute("aria-valuetext", `Lewa mapa ${Math.round(x * 100)}%, prawa ${Math.round((1 - x) * 100)}%`); }
  function dwie() {
    const host = map.getContainer(); wrap = document.createElement("div"); wrap.className = "dm-map";
    wrap.innerHTML = `<div class="dm-m" aria-hidden="true"></div><div class="dm-li"><button type="button" class="dm-h0" role="slider" aria-label="Położenie linii między mapami" aria-valuemin="10" aria-valuemax="90" aria-valuenow="50"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 6 3 12l6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="dm-t dm-t-l"></span><span class="dm-t dm-t-r"></span></div>`;
    host.insertBefore(wrap, host.querySelector(".maplibregl-control-container"));
    try { m2 = new maplibregl.Map({ container: wrap.querySelector(".dm-m"), style: styl(V.r), interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: Math.min(1.5, window.devicePixelRatio || 1), refreshExpiredTiles: false, ...kamera() }); }
    catch (e) { wrap.remove(); wrap = null; return false; }
    m2.on("error", e => { if (e.sourceId === "b" && !blad) { blad = true; rysuj(false); } });
    map.on("move", za); map.on("resize", rozmiar);
    const li = wrap.querySelector(".dm-li"), h = li.querySelector(".dm-h0"), ustaw = v => { x = Math.min(.9, Math.max(.1, v)); linia(); };
    li.addEventListener("pointerdown", e => { e.preventDefault(); h.focus({ preventScroll: true }); li.setPointerCapture(e.pointerId);
      const mv = q => { const r = host.getBoundingClientRect(); ustaw((q.clientX - r.left) / r.width); }, up = () => { li.removeEventListener("pointermove", mv); li.removeEventListener("pointerup", up); li.removeEventListener("pointercancel", up); };
      li.addEventListener("pointermove", mv); li.addEventListener("pointerup", up); li.addEventListener("pointercancel", up); });
    h.addEventListener("keydown", e => { if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); ustaw(e.key === "Home" ? .1 : e.key === "End" ? .9 : x + (e.key === "ArrowLeft" ? -.05 : .05)); });
    linia(); return true;
  }

  /* ---------- okienko na dole mapy ---------- */
  function zbuduj() {
    box = document.createElement("section"); box.className = "dm"; box.hidden = true; box.setAttribute("aria-label", "Dwie mapy obok siebie");
    const pole = (s, t) => `<button type="button" class="dm-p" data-s="${s}" aria-expanded="false"><small>${t}</small><b></b><span></span>${ic("caret-down")}</button>`;
    box.innerHTML = `<div class="dm-h"><h2>Dwie mapy obok siebie</h2><button type="button" class="dm-x" aria-label="Zakończ porównanie">${ic("x")}</button></div><div class="dm-l" role="group" hidden></div><div class="dm-pp">${pole("l", "Po lewej")}<button type="button" class="dm-zam" aria-label="Zamień mapy stronami" title="Zamień stronami">${ic("arrows-left-right")}</button>${pole("r", "Po prawej")}</div><p class="dm-s" role="status" hidden></p><details class="dm-d"><summary>Skąd te mapy</summary><p class="dm-z"></p><p>Dawne arkusze są ustawione według narożników ramki, więc mogą być przesunięte o 100 do 200 metrów.</p></details>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, box.querySelector(".dm-x"));
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.matches(".dm-x")) return zamknij();
      if (b.dataset.s) { otwarta = otwarta === b.dataset.s ? "" : b.dataset.s; wiecej = false; if (otwarta) { W().sprawdz(); } rysuj(); if (otwarta) box.querySelector(".dm-l").scrollTop = 0; return; }
      if (b.matches(".dm-zam")) { [V.l, V.r] = [V.r, V.l]; zmiana(); return; }
      if ("wiecej" in b.dataset) { wiecej = true; rysuj(); return; }
      if (b.dataset.v) { V[otwarta] = b.dataset.v; otwarta = ""; zmiana(); }
    });
  }
  function zmiana() { app.store.set("dwie", V); if ((V.l === "mapa") && app.basemap() === "gp-orto") { bylo = "gp-orto"; app.setBasemap("map", false); } lewa(); prawa(); rysuj(); }
  const ruch = () => rysuj(!!otwarta), klaw = e => { if (e.key !== "Escape" || !on) return; e.stopPropagation(); if (otwarta) { otwarta = ""; rysuj(); } else zamknij(); };
  const lataZm = () => otwarta && rysuj();
  /* Inny tryb (opowieść, planer, statystyki) kończy porównanie. */
  const straz = new MutationObserver(() => { if (on && document.body.matches(".op-open,.op-menu-on,.stats-open,.dash-open,.struct-open,.pz-open,.herby-on,.nazwy-on,.biogaz-on,.energia-on,.analiza-on,.por-on,.urz-open")) zamknij(); });
  async function open(o = {}) {
    if (on) { if (o.l || o.r) { Object.assign(V, o); zmiana(); } return; }
    if (!box) zbuduj();
    await Promise.all([Z()?.katalog?.(), W().gotowe]);
    const wyd = v => !String(v).startsWith("p:") || !!W().indeks()?.[v.slice(2)]; // zapamiętane albo polecone wydanie mogło zniknąć ze spisu
    for (const s of ["l", "r"]) if (o[s] && !wyd(o[s])) o = { ...o, [s]: "" };
    const p = app.store.get("dwie", null) || {}, znane = v => typeof v === "string" && (DZIS[v] || /^(p|orto|topo|waw|mtb|wig)(:|$)/.test(v) && opt(v)) && wyd(v) && tu(v);
    V.l = o.l || (znane(p.l) ? p.l : domyslna()); V.r = o.r || (znane(p.r) && p.r !== V.l ? p.r : "now"); if (V.l === V.r) V.r = V.l === "now" ? "mapa" : "now";
    document.querySelectorAll("dialog[open]").forEach(d => d.close()); app.closeLayers?.();
    x = .5; otwarta = ""; bylo = ""; on = true; if (!dwie()) { on = false; app.toast("Ta przeglądarka nie potrafi pokazać dwóch map naraz."); return; }
    document.body.classList.add("dwie-on"); box.hidden = false; okno?.ustaw(false); Z()?.history("__compare");
    straz.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    map.on("styledata", lewa); map.on("moveend", ruch); addEventListener("keydown", klaw, true); document.addEventListener("plots:lata", lataZm);
    setTimeout(() => { if (on) window.UIHistory?.open("dwie-mapy", () => zamknij(false)); }, 0); zmiana(); rozmiar();
    document.dispatchEvent(new CustomEvent("plots:dwie", { detail: true }));
  }
  function zamknij(historia = true) {
    if (!on) return; on = false; straz.disconnect(); document.body.classList.remove("dwie-on"); box.hidden = true;
    map.off("move", za); map.off("resize", rozmiar); map.off("moveend", ruch); map.off("styledata", lewa); removeEventListener("keydown", klaw, true); document.removeEventListener("plots:lata", lataZm); cancelAnimationFrame(raf); raf = 0;
    try { m2?.remove(); } catch { /* mapa mogła już stracić kontekst */ } m2 = null; wrap?.remove(); wrap = null;
    if (map.getLayer("dm-l")) map.removeLayer("dm-l"); if (map.getSource("dm-l")) map.removeSource("dm-l");
    if (map.getLayer("x-stare") && document.getElementById("x-stare-mapy")?.checked) map.setLayoutProperty("x-stare", "visibility", "visible");
    if (bylo) app.setBasemap(bylo, false); Z()?.history(null); W().znak();
    if (historia) window.UIHistory?.dismiss("dwie-mapy"); document.dispatchEvent(new CustomEvent("plots:dwie", { detail: false }));
  }
  return { open, zamknij, jest: () => on, stan: () => ({ ...V }), lista: s => { otwarta = s; rysuj(); } };
})();
