/* Mapa herbów: pełnoekranowy widok witraża z herbów gmin. Otwiera go przycisk w legendzie pierwszej warstwy grupy 4FUN.
   Dotknięcie gminy pokazuje jej herb, przyciski wybierają główną barwę, a „Wylosuj” leci do przypadkowej gminy. Adres: ?herby=1.
   Dane: data/herby/herby.pmtiles (warstwa „Herby gmin jak witraż”), data/herby/barwy.json (gminy według głównej barwy herbu). */
window.HerbyMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", PL = [[14.05, 48.98], [24.2, 54.9]], $ = q => box.querySelector(q);
  const BARWY = [["", "Wszystkie", "conic-gradient(#d3343f,#e9b92f,#2f9258,#2f74bd,#d3343f)"], ["c", "Czerwone", "#d3343f"], ["n", "Niebieskie", "#2f74bd"], ["z", "Zielone", "#2f9258"], ["y", "Żółte", "#e9b92f"]];
  const css = `
body.herby-on :is(#panel,.side-mods,#layerPanel,#layersFab,.fabs,#collapse,#search,.mode-switch,.maplibregl-ctrl-top-right,.urz-pin,.urz-panel,.ext-chip,.bm-toggle,.distance-fab,.maplibregl-marker,.maplibregl-popup,.plots-podklad-znak){display:none!important}
.hm[hidden]{display:none}
.hm{position:fixed;z-index:30;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:372px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:22px;background:#fff;color:#1b1e24;box-shadow:0 12px 40px rgba(20,30,60,.22);font:400 15px/1.45 inherit}
.hm button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hm-g{display:flex;align-items:flex-start;gap:10px}.hm-g>div{flex:1;min-width:0}.hm h2{margin:0;font-size:25px;line-height:1.12;letter-spacing:-.02em}.hm-g p{margin:4px 0 0;color:#565b66;font-size:14.5px}
.hm-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#EFEEE6;display:grid;place-items:center}.hm-x svg{width:18px;height:18px;fill:currentColor}
.hm-b{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin-top:14px}
.hm-b button{grid-column:span 2;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 6px;border:1.5px solid #dcdfe5;border-radius:13px;background:#fff;font-size:14px;font-weight:600;white-space:nowrap}
.hm-b button:nth-child(n+4){grid-column:span 3}.hm-b i{flex:none;width:15px;height:15px;border-radius:5px;background:var(--b)}
.hm-b button[aria-pressed=true]{border-color:#306078;background:#E3EDF1;color:#254B5D}
.hm-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
.hm-a button,.hm-k button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border:0;border-radius:13px;background:#EFEEE6;font-weight:650;font-size:15px}
.hm-a button svg,.hm-k button svg{width:19px;height:19px;fill:currentColor}.hm-a .hm-los,.hm-k .hm-ot{background:#306078;color:#fff}.hm-a .hm-los:hover,.hm-k .hm-ot:hover{background:#254B5D}
.hm-k{display:grid;grid-template-columns:104px 1fr;gap:4px 16px;align-items:center;margin-top:14px;padding-top:14px;border-top:1px solid #e6e8ec}.hm-k[hidden]{display:none}
.hm-k .hm-h{grid-row:1/3;display:grid;place-items:center;height:118px}.hm-k .municipality-crest,.hm-k .municipality-crest a{display:grid;place-items:center;width:104px;height:118px;margin:0;position:static}.hm-k .municipality-crest img{width:auto;height:auto;max-width:104px;max-height:118px;object-fit:contain}.hm-k .municipality-crest svg{width:64px;height:64px;fill:#b9bec8}
.hm-k h3{margin:0;align-self:end;font-size:21px;line-height:1.15;letter-spacing:-.01em}.hm-k p{margin:0;align-self:start;color:#565b66;font-size:14px}.hm-k button{grid-column:1/3;margin-top:8px}
.hm small{display:block;margin-top:12px;color:#6b7078;font-size:12px;line-height:1.4}
@media(max-width:767px){.hm{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:56dvh;padding:14px}.hm h2{font-size:21px}.hm-g p{font-size:13.5px}.hm-b{margin-top:10px;gap:6px}.hm-b button{min-height:42px;font-size:13.5px}
 .hm-k{margin-top:10px;padding-top:10px;grid-template-columns:76px 1fr}.hm-k .hm-h{height:84px}.hm-k .municipality-crest,.hm-k .municipality-crest a{width:76px;height:84px}.hm-k .municipality-crest img{max-width:76px;max-height:84px}.hm-k h3{font-size:19px}
 body.herby-on :is(.maplibregl-ctrl-bottom-right,.maplibregl-ctrl-bottom-left){bottom:calc(var(--hm,300px) + 72px)}
 .hm[data-karta="1"] :is(.hm-g p,.hm-b,small){display:none}.hm small{margin-top:8px;font-size:11px}}
@media(max-height:480px){.hm{top:8px;bottom:8px;right:auto;width:330px;max-height:none}}
.hm h2:focus{outline:none}
html:not(.no-anim) .hm:not([hidden]){animation:hm .32s cubic-bezier(.2,1,.4,1)}@keyframes hm{from{opacity:0;transform:translateY(14px)}}`;
  const WOJ = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", 10: "łódzkie", 12: "małopolskie", 14: "mazowieckie", 16: "opolskie", 18: "podkarpackie", 20: "podlaskie", 22: "pomorskie", 24: "śląskie", 26: "świętokrzyskie", 28: "warmińsko-mazurskie", 30: "wielkopolskie", 32: "zachodniopomorskie" };
  let box = null, okno = null, on = false, kto = null, barwa = "", bylo = null, F = null, KLUCZE = null, grupy = {}, GM = null;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);

  /* ---------- widok ---------- */
  const mobil = () => innerWidth < 768 && innerHeight > 480;
  const margines = () => mobil() ? { top: 14, left: 8, right: 8, bottom: Math.min(innerHeight * .6, (box?.offsetHeight || 260) + 78) } : { top: 24, right: 24, bottom: 24, left: Math.min(412, innerWidth * .45) };
  const wys = () => document.body.style.setProperty("--hm", (box?.offsetHeight || 300) + "px");
  const cala = t => map.fitBounds(PL, { padding: margines(), duration: t });
  async function dane() {
    if (!KLUCZE) { grupy = await fetch("data/herby/barwy.json").then(r => { if (!r.ok) throw Error(r.status); return r.json(); }); KLUCZE = new Map(); for (const b in grupy) for (const k of grupy[b]) KLUCZE.set(k, b); }
    if (!GM) GM = new Map((await window.PLOTS_GMINY.all()).map(g => [g.k, g]));
    if (!F) F = (await window.MunicipalityContext.ready()).map(f => ({ type: "Feature", properties: { k: f.id, b: KLUCZE.get(f.id) || "" }, bbox: f.bbox, geometry: { type: "MultiPolygon", coordinates: f.polygons } }));
  }
  function warstwy() {
    if (!on || !F || !map.getLayer("x-herby")) return;
    /* jasne tło zamiast podkładu i jego napisów: w oddaleniu widać sam witraż */
    if (!map.getLayer("hm-t")) { map.addLayer({ id: "hm-t", type: "background", paint: { "background-color": "#FBFAF5", "background-opacity": ["interpolate", ["linear"], ["zoom"], 11, 1, 13, 0] } }); map.moveLayer("x-herby"); if (map.getLayer("x-herby-cz")) map.moveLayer("x-herby-cz"); }
    if (!map.getSource("hm-g")) map.addSource("hm-g", { type: "geojson", data: { type: "FeatureCollection", features: F } });
    if (!map.getLayer("hm-f")) map.addLayer({ id: "hm-f", type: "fill", source: "hm-g", paint: { "fill-color": "#FBFAF5", "fill-opacity": .86, "fill-antialias": false } });
    if (!map.getLayer("hm-l0")) map.addLayer({ id: "hm-l0", type: "line", source: "hm-g", layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 4, 9, 8] } });
    if (!map.getLayer("hm-l")) map.addLayer({ id: "hm-l", type: "line", source: "hm-g", layout: { "line-join": "round" }, paint: { "line-color": "#1b1e24", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.8, 9, 3.6] } });
    map.setFilter("hm-f", barwa ? ["!=", ["get", "b"], barwa] : ["==", ["get", "k"], "-"]);
    for (const l of ["hm-l0", "hm-l"]) map.setFilter(l, ["==", ["get", "k"], kto || "-"]);
  }
  const sprzataj = () => { for (const l of ["hm-t", "hm-f", "hm-l0", "hm-l"]) if (map.getLayer(l)) map.removeLayer(l); if (map.getSource("hm-g")) map.removeSource("hm-g"); };
  /* po wyjściu warstwa włączona w Warstwach wraca pod napisy podkładu */
  const oddaj = () => { const s = map.getStyle()?.layers.find(l => l.type === "symbol" && l.id !== "x-herby-cz")?.id; for (const l of ["x-herby", "x-herby-cz"]) if (s && map.getLayer(l)) map.moveLayer(l, s); };
  const gmina = k => GM?.get(k) || null;
  function karta(k) {
    kto = k; box.dataset.karta = k ? "1" : ""; const e = $(".hm-k"), g = k && gmina(k); e.hidden = !g; warstwy(); wys(); if (!g) return;
    e.innerHTML = `<div class="hm-h">${window.MunicipalityCrests?.render({ k, n: g.n }) || ""}</div><h3>${esc(g.n)}</h3><p>${esc([g.typ, WOJ[k.slice(0, 2)]].filter(Boolean).join(", "))}${KLUCZE?.get(k) === "brak" ? ". Nie mamy herbu tej gminy." : ""}</p><button type="button" class="hm-ot">${ic("buildings")}Otwórz gminę</button>`; wys();
  }
  function wybierz(b) { barwa = b; box.querySelectorAll(".hm-b button").forEach(x => x.setAttribute("aria-pressed", x.dataset.b === b)); warstwy(); }
  function losuj() {
    if (!KLUCZE) return; const L = [...KLUCZE].filter(([k, b]) => k !== kto && b !== "brak" && b !== "inne" && (!barwa || b === barwa)).map(x => x[0]), k = L[Math.floor(Math.random() * L.length)], f = F?.find(x => x.properties.k === k); if (!f) return;
    karta(k); const [a, b, c, d] = f.bbox;
    map.fitBounds([[a, b], [c, d]], { padding: margines(), maxZoom: 9.6, duration: 1600 });
  }
  const klik = e => { const k = window.MunicipalityContext?.local?.(e.lngLat.lng, e.lngLat.lat); karta(k && k !== kto ? k : null); };
  const klaw = e => { if (e.key === "Escape") { e.stopPropagation(); kto ? karta(null) : close(); } };
  /* obrót telefonu albo zmiana okna: cała Polska znowu mieści się obok karty */
  let rt = 0; addEventListener("resize", () => { if (!on || kto) return; clearTimeout(rt); rt = setTimeout(() => { wys(); cala(0); }, 200); });
  async function podziel() {
    const u = "https://xoogklastry.github.io/plots/mapapolski/?herby=1", d = { title: "Herby gmin", text: "Polska jak witraż: każda gmina wypełniona swoim herbem", url: u };
    try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(u); app.toast("Skopiowano odnośnik"); } } catch { /* rezygnacja z udostępniania */ }
  }
  function zbuduj() {
    box = document.createElement("section"); box.className = "hm"; box.hidden = true; box.setAttribute("aria-label", "Mapa herbów gmin");
    box.innerHTML = `<div class="hm-g"><div><h2>Herby gmin</h2><p>Polska jak witraż. Dotknij gminy, a zobaczysz jej herb.</p></div><button type="button" class="hm-x" aria-label="Zamknij mapę herbów">${ic("x")}</button></div>
      <div class="hm-b" role="group" aria-label="Główna barwa herbu">${BARWY.map(([b, n, c]) => `<button type="button" data-b="${b}" aria-pressed="${!b}" style="--b:${c}"><i></i>${n}</button>`).join("")}</div>
      <div class="hm-k" hidden aria-live="polite"></div>
      <div class="hm-a"><button type="button" class="hm-los">${ic("sparkle")}Wylosuj herb</button><button type="button" class="hm-sh">${ic("share-network")}Udostępnij</button></div>
      <small>Herby: Wikimedia Commons, część ze stron gmin. Źródło otworzysz, dotykając herbu w karcie. Pola w romby to gminy, których herbu nie mamy.</small>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".hm-x"), { karta: ".hm-k", po: v => { if (v) karta(null); wys(); } });
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.b !== undefined) wybierz(b.dataset.b); else if (b.matches(".hm-x")) close(); else if (b.matches(".hm-los")) losuj(); else if (b.matches(".hm-sh")) podziel();
      else if (b.matches(".hm-ot")) { const k = kto; close(false); window.PLOTS_GMINY?.select(k, true).then?.(() => window.PLOTS_GMINY.openDetails()); } });
  }
  async function open() {
    if (on) return; on = true; if (!box) zbuduj();
    const cb = document.getElementById("x-herby"); bylo = { c: map.getCenter(), z: map.getZoom(), w: !!cb?.checked };
    document.body.classList.add("herby-on"); box.hidden = false; okno?.ustaw(false); kto = null; box.dataset.karta = ""; $(".hm-k").hidden = true; wybierz("");
    window.UIHistory?.open("herby", () => close(true)); map.on("click", klik); map.on("styledata", warstwy); addEventListener("keydown", klaw, true);
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change")); app.store.set("extra.herby", false); } // na czas widoku; po ponownym wejściu na stronę warstwa ma być taka jak przedtem
    wys(); cala(900); $("h2").tabIndex = -1; $("h2").focus({ preventScroll: true });
    try { await dane(); warstwy(); } catch { app.toast("Nie udało się wczytać barw herbów"); }
  }
  function close(cofnij = true) {
    if (!on) return; on = false; window.UIHistory?.dismiss("herby"); document.body.classList.remove("herby-on"); box.hidden = true;
    map.off("click", klik); map.off("styledata", warstwy); removeEventListener("keydown", klaw, true); sprzataj(); oddaj();
    const cb = document.getElementById("x-herby"); if (cb && !bylo.w) { cb.checked = false; cb.dispatchEvent(new Event("change")); }
    if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: 700 });
  }
  document.addEventListener("click", e => { if (e.target.closest?.("[data-herby-ekran]")) { app.closeLayers?.(); open(); } });
  /* wstęp portalu: panel warstw otwarty na grupie 4FUN z włączoną mapą herbów */
  function warstwa() {
    if (!document.body.classList.contains("layers-open")) document.getElementById("layersFab")?.click();
    const cb = document.getElementById("x-herby"), d = cb?.closest("details"); if (d) d.open = true;
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); }
    map.fitBounds(PL, { padding: 20, duration: 900 }); setTimeout(() => cb?.closest(".layer-entry")?.scrollIntoView({ block: "center" }), 350);
  }
  if (new URLSearchParams(location.search).has("herby")) { let n = 0; const idz = () => { if (map.style?._loaded && document.getElementById("x-herby") && window.PLOTS_GMINY) open(); else if (n++ < 600) setTimeout(idz, 100); }; idz(); }
  return { open, close, warstwa, isOpen: () => on, losuj };
})();
