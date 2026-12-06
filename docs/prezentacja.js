/* Prezentacja gminy: krótki pokaz na mapie w kilku scenach. Gmina i liczby, mieszkańcy w 3D (Spis 2021), zagrożenia
   (PIG-PIB, EGMS, ISOK), energia, przyroda, historia, rekordy gminy i finał na mapie Polski.
   Tryb wyłączny jak Struktura: zamyka inne moduły, chowa panele, po zakończeniu przywraca włączone warstwy.
   Sterowanie jak w relacjach: stuknięcie w prawą część ekranu to dalej, w lewą to wstecz, przytrzymanie wstrzymuje.
   Scena bez danych jest pomijana. Przy „ogranicz ruch” bez przelotów i animacji linii. */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const map = app.map, esc = app.esc, BASE = app.base;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ic = n => window.Icons?.svg(n) || "";
  const nf = (v, d = 0) => Number(v).toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const json = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const pl = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
  const cnt = (n, a, b, c) => `${nf(n)} ${pl(n, a, b, c)}`;
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services";
  const arc = (svc, layers) => `${PIG}/${svc}/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&dpi=96&format=png32&transparent=true&layers=show:${layers}&f=image`;
  const KV = { 400: "#7f0000", 220: "#c62828", 110: "#ef5350" };

  const css = document.createElement("style");
  css.textContent = `
.pz-card{position:fixed;z-index:60;left:0;right:0;bottom:0;background:rgba(255,255,255,.94);-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);border-radius:26px 26px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.14);padding:14px 18px calc(12px + env(safe-area-inset-bottom));font-family:var(--ui,-apple-system,system-ui,sans-serif);color:#1c1c1e;transform:translateY(110%);transition:transform .6s cubic-bezier(.2,1.15,.3,1);max-height:46vh;overflow:auto;overscroll-behavior:contain}
.pz-card.in{transform:none}
@media(min-width:900px){.pz-card{left:16px;right:auto;bottom:16px;width:380px;border-radius:26px;max-height:calc(100vh - 110px)}}
.pz-k{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;color:#636366}
.pz-ic{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;flex:none}.pz-ic .ic{width:16px;height:16px;color:#fff}
.pz-n{margin-left:auto;font-variant-numeric:tabular-nums;color:#8e8e93}
.pz-t{font-size:22px;font-weight:700;letter-spacing:-.02em;margin:8px 0 0;line-height:1.15}
.pz-big{display:flex;align-items:baseline;gap:6px;margin-top:6px;min-height:6px}.pz-big b{font-size:34px;font-weight:750;letter-spacing:-.03em;font-variant-numeric:tabular-nums;line-height:1.05}.pz-big small{font-size:14px;color:#48484a;font-weight:600}
.pz-tx{font-size:14.5px;line-height:1.4;margin:6px 0 0;color:#3a3a3c}
.pz-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.pz-chips:empty{display:none}
.pz-chip{display:inline-flex;align-items:center;gap:6px;background:#f2f2f7;border-radius:999px;padding:5px 10px;font-size:13px;font-weight:600;transition:background .3s,color .3s,opacity .3s}
.pz-chip i{width:10px;height:10px;border-radius:3px;flex:none}.pz-chip i.pz-grad{width:96px;height:9px;border-radius:5px}.pz-chip.on{background:#1c1c1e;color:#fff}.pz-chip.dim{opacity:.45}
.pz-src{font-size:11.5px;color:#8e8e93;margin:10px 0 0;line-height:1.35}
.pz-ctl{display:flex;justify-content:center;gap:14px;margin-top:10px}
.pz-ctl button{width:44px;height:44px;border-radius:50%;border:0;background:#f2f2f7;color:#1c1c1e;display:grid;place-items:center;cursor:pointer}
.pz-ctl button .ic{width:20px;height:20px}.pz-ctl button[data-pz=play]{background:#007aff;color:#fff}.pz-ctl button:active{transform:scale(.94)}
.pz-ctl .pz-wide{width:auto;border-radius:999px;padding:0 16px;font:600 14px -apple-system,system-ui,sans-serif;display:flex;gap:6px;align-items:center}
.pz-top{position:fixed;z-index:61;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 8px;display:flex;align-items:center;gap:10px;pointer-events:none;background:linear-gradient(rgba(255,255,255,.75),rgba(255,255,255,0))}
.pz-bars{flex:1;display:flex;gap:4px}.pz-bars span{flex:1;height:4px;border-radius:2px;background:rgba(60,60,67,.22);overflow:hidden}.pz-bars i{display:block;height:100%;width:0;background:#1c1c1e;border-radius:2px}
.pz-x{pointer-events:auto;border:0;border-radius:999px;background:#007aff;color:#fff;font:600 13px -apple-system,system-ui,sans-serif;padding:7px 13px;cursor:pointer;box-shadow:0 6px 18px rgba(0,122,255,.3)}
.pz-tap{position:fixed;z-index:58;inset:0;touch-action:none;-webkit-tap-highlight-color:transparent}
.pz-paused .pz-bars i{background:#8e8e93}
.pz-in{animation:pzIn .55s cubic-bezier(.2,1,.3,1) both}@keyframes pzIn{from{opacity:0;transform:translateY(8px);filter:blur(6px)}}
.pz-spin{width:18px;height:18px;border:2.5px solid #e5e5ea;border-top-color:#007aff;border-radius:50%;animation:pzSp .8s linear infinite;display:inline-block;vertical-align:-4px;margin-right:6px}@keyframes pzSp{to{transform:rotate(360deg)}}
.pz-pin{background:#1c1c1e;color:#fff;font:600 12.5px -apple-system,system-ui,sans-serif;padding:5px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis;transform-origin:50% 100%;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both;position:relative;margin-bottom:9px}
.pz-pin:after{content:"";position:absolute;left:50%;bottom:-5px;width:10px;height:10px;background:inherit;transform:translateX(-50%) rotate(45deg);border-radius:2px}
.pz-pin small{opacity:.75;font-weight:500;margin-left:4px}
.pz-mk{display:flex;flex-direction:column;align-items:center;pointer-events:none}.pz-dot{width:14px;height:14px;border-radius:50%;background:#ff3b30;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);box-sizing:border-box;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both}
@keyframes pzPin{from{opacity:0;transform:translateY(8px) scale(.6)}}
body.pz-open #panel,body.pz-open .side-mods,body.pz-open #layerPanel,body.pz-open #layersFab,body.pz-open .layer-fab,body.pz-open .fabs,body.pz-open #collapse,body.pz-open #search,body.pz-open .maplibregl-ctrl-top-right,body.pz-open .maplibregl-ctrl-scale,body.pz-open .maplibregl-ctrl-bottom-right .maplibregl-ctrl-group,
body.pz-open .urz-pin,body.pz-open .urz-panel,body.pz-open .urz-view,body.pz-open .ext-chip,body.pz-open .bm-toggle,body.pz-open .maplibregl-popup,body.pz-open .distance-fab,body.pz-open .mode-switch{display:none!important}`;
  document.head.append(css);

  /* ---------- geometria gminy ---------- */
  let G = null; // { k, n, g (wiersz gminy), polys, bbox, center, diag (m) }
  const inR = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inside = p => !!G && p[0] >= G.bbox[0] && p[0] <= G.bbox[2] && p[1] >= G.bbox[1] && p[1] <= G.bbox[3] && G.polys.some(poly => inR(p, poly[0]) && !poly.slice(1).some(h => inR(p, h)));
  const near = (p, m = .01) => !!G && p[0] >= G.bbox[0] - m && p[0] <= G.bbox[2] + m && p[1] >= G.bbox[1] - m && p[1] <= G.bbox[3] + m;
  const centroid = ring => { let x = 0, y = 0; for (const c of ring) { x += c[0]; y += c[1]; } return [x / ring.length, y / ring.length]; };
  const firstRing = g => g.type === "Polygon" ? g.coordinates[0] : g.type === "MultiPolygon" ? g.coordinates[0][0] : null;
  const km = (a, b) => { const dx = (b[0] - a[0]) * 111.32 * Math.cos((a[1] + b[1]) * Math.PI / 360), dy = (b[1] - a[1]) * 110.57; return Math.hypot(dx, dy); };

  /* ---------- mapa: warstwy należące do prezentacji ---------- */
  const owned = { scene: { layers: [], sources: [], markers: [], stop: [] }, global: { layers: [], sources: [], markers: [], stop: [] } };
  function addSrc(id, spec, scope = "scene") { if (!map.getSource(id)) { map.addSource(id, spec); owned[scope].sources.push(id); } return map.getSource(id); }
  function addLyr(spec, before, scope = "scene") { if (map.getLayer(spec.id)) return; try { map.addLayer(spec, before && map.getLayer(before) ? before : undefined); owned[scope].layers.push(spec.id); } catch (e) { console.warn("Prezentacja:", spec.id, e.message); } }
  function pin(lngLat, html, scope = "scene") { const el = document.createElement("div"); el.className = "pz-mk"; el.innerHTML = `<div class="pz-pin">${html}</div><i class="pz-dot"></i>`;
    const m = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 7] }).setLngLat(lngLat).addTo(map); owned[scope].markers.push(m); return m; }
  function clear(scope) { const o = owned[scope];
    o.stop.splice(0).forEach(f => { try { f(); } catch { /* już zatrzymane */ } });
    o.markers.splice(0).forEach(m => m.remove());
    o.layers.splice(0).reverse().forEach(id => map.getLayer(id) && map.removeLayer(id));
    o.sources.splice(0).forEach(id => map.getSource(id) && map.removeSource(id)); }
  const paint = (id, p, v) => map.getLayer(id) && map.setPaintProperty(id, p, v);
  const lineFull = () => { if (!map.getLayer("pz-line")) return; map.setPaintProperty("pz-line", "line-gradient", undefined); map.setPaintProperty("pz-line", "line-color", "#ff3b30"); };
  /* Pętla klatek dla animacji sceny (np. płynący prąd); zatrzymywana przy zmianie sceny. */
  function frames(fn, scope = "scene") { let on = true, r = 0; const f = t => { if (!on) return; if (fn(t) === false) { on = false; return; } r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); owned[scope].stop.push(() => { on = false; cancelAnimationFrame(r); }); }
  function idle(src, ms = 7000) { return new Promise(r => { const t0 = performance.now(); const f = () => { if (!document.body.classList.contains("pz-open")) return r(false);
    if ((map.getSource(src) && map.isSourceLoaded(src) && !map.isMoving()) || performance.now() - t0 > ms) return r(true); setTimeout(f, 150); }; setTimeout(f, 250); }); }
  function pad() { const card = ui?.card; if (app.isMobile()) return { top: 56, bottom: Math.min(innerHeight * .46, card?.offsetHeight || innerHeight * .36) + 14, left: 22, right: 22 };
    return { top: 60, bottom: 50, left: 420, right: 60 }; }
  /* Kamera na obszar: środek obszaru w środku widocznej części mapy (nad kartą), zoom liczony w Mercatorze, przy pochyleniu nieco mniejszy. */
  const merc = ([x, y]) => [(x + 180) / 360 * 512, (1 - Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / Math.PI) / 2 * 512];
  function camFor(bounds, extra = {}) {
    const p = pad(), [[x0, y0], [x1, y1]] = bounds, a = merc([x0, y1]), b = merc([x1, y0]), W = map.getCanvas().clientWidth, H = map.getCanvas().clientHeight;
    const z = Math.log2(Math.min((W - p.left - p.right) / Math.max(1e-9, b[0] - a[0]), (H - p.top - p.bottom) / Math.max(1e-9, b[1] - a[1])));
    const tilt = (extra.pitch || 0) / 220 + Math.abs(extra.bearing || 0) / 300;
    return { center: [(x0 + x1) / 2, (y0 + y1) / 2], zoom: Math.max(2, Math.min(16, z - .08 - tilt + (extra.dz || 0))), padding: p, pitch: extra.pitch || 0, bearing: extra.bearing || 0 };
  }
  function fly(cam, ms) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.flyTo({ ...c, duration: ms, essential: true, curve: 1.3 }); }
  function ease(cam, ms, linear) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.easeTo({ ...c, duration: ms, ...(linear ? { easing: x => x } : {}), essential: true }); }
  const gBounds = () => [[G.bbox[0], G.bbox[1]], [G.bbox[2], G.bbox[3]]];

  /* ---------- karta i sterowanie ---------- */
  let ui = null, scenes = [], cur = -1, t = 0, dur = 1, steps = [], paused = false, held = false, loading = false, raf = 0, last = 0, token = 0, saved = [], ended = false;
  function shell() {
    ui?.root.forEach(e => e.remove());
    const top = document.createElement("div"); top.className = "pz-top"; top.innerHTML = `<div class="pz-bars"></div><button type="button" class="pz-x">Zakończ</button>`;
    const tap = document.createElement("div"); tap.className = "pz-tap"; tap.setAttribute("aria-hidden", "true");
    const card = document.createElement("section"); card.className = "pz-card"; card.setAttribute("aria-label", "Prezentacja gminy"); card.setAttribute("aria-live", "polite");
    card.innerHTML = `<div class="pz-k"><i class="pz-ic"></i><span class="pz-kl"></span><span class="pz-n"></span></div><h2 class="pz-t"></h2><div class="pz-big"><b></b><small></small></div><p class="pz-tx"></p><div class="pz-chips"></div><p class="pz-src"></p>
      <div class="pz-ctl"><button type="button" data-pz="prev" aria-label="Poprzednia scena">${ic("caret-left")}</button><button type="button" data-pz="play" aria-label="Wstrzymaj">${ic("pause")}</button><button type="button" data-pz="next" aria-label="Następna scena">${ic("caret-right")}</button></div>`;
    document.body.append(tap, card, top);
    ui = { root: [top, tap, card], top, tap, card, bars: top.querySelector(".pz-bars"), q: s => card.querySelector(s) };
    top.querySelector(".pz-x").onclick = () => close();
    card.querySelector(".pz-ctl").onclick = e => { const b = e.target.closest("[data-pz]"); if (!b) return; const a = b.dataset.pz;
      if (a === "prev") { setPaused(false); go(cur - 1, -1); } else if (a === "next") { setPaused(false); go(cur + 1, 1); } else if (a === "play") { if (ended) restart(); else setPaused(!paused); } else if (a === "again") restart(); else if (a === "end") close(); };
    // stuknięcie: lewa część wstecz, reszta dalej; przytrzymanie wstrzymuje
    let down = 0, hold = 0;
    tap.addEventListener("pointerdown", e => { down = performance.now(); hold = setTimeout(() => { held = true; ui.top.classList.add("pz-paused"); }, 230); e.preventDefault(); });
    const up = e => { clearTimeout(hold); const wasHeld = held; held = false; ui.top.classList.toggle("pz-paused", paused);
      if (!down) return; down = 0; if (wasHeld) return; if (e.type === "pointercancel") return;
      if (ended) return; setPaused(false); if (e.clientX < innerWidth * .3) go(cur - 1, -1); else go(cur + 1, 1); };
    tap.addEventListener("pointerup", up); tap.addEventListener("pointercancel", up);
    tap.addEventListener("wheel", e => e.preventDefault(), { passive: false });
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add("in")));
  }
  function setPaused(v) { paused = v; ui.top.classList.toggle("pz-paused", v); const b = ui.q("[data-pz=play]"); if (b) { b.innerHTML = ic(v ? "play" : "pause"); b.setAttribute("aria-label", v ? "Odtwarzaj" : "Wstrzymaj"); } }
  function bars() { ui.bars.innerHTML = scenes.map(() => "<span><i></i></span>").join(""); }
  function barFill() { if (!ui) return; [...ui.bars.children].forEach((s, i) => { s.firstChild.style.width = i < cur ? "100%" : i > cur ? "0" : Math.min(100, t / dur * 100) + "%"; }); }
  /* Karta: kicker sceny, tytuł, duża liczba, tekst, etykiety i źródło. Podane pola zastępują poprzednie. */
  function card(o, animate = true) {
    if (!ui) return; const q = ui.q, s = scenes[cur];
    if (s) { q(".pz-ic").style.background = s.color; q(".pz-ic").innerHTML = ic(s.icon); q(".pz-kl").textContent = o.kicker || s.label; q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; }
    const set = (sel, html) => { const el = q(sel); el.innerHTML = html; if (animate && !calm) { el.classList.remove("pz-in"); void el.offsetWidth; el.classList.add("pz-in"); } };
    if ("title" in o) set(".pz-t", esc(o.title || ""));
    if ("big" in o) { const b = q(".pz-big b"); b.dataset.v = "0"; b.textContent = o.big == null ? "" : typeof o.big === "number" ? nf(0, o.dec || 0) : o.big; q(".pz-big small").textContent = o.unit || "";
      if (typeof o.big === "number") count(b, o.big, o.dec || 0, o.countMs); }
    if ("text" in o) set(".pz-tx", o.text || "");
    if ("chips" in o) q(".pz-chips").innerHTML = (o.chips || []).map((c, i) => `<span class="pz-chip" data-i="${i}">${c.c ? `<i style="background:${c.c}"></i>` : ""}${c.html || esc(c.t)}</span>`).join("");
    if ("src" in o) q(".pz-src").textContent = o.src ? "Źródło: " + o.src : "";
  }
  function chipState(i, cls) { ui?.card.querySelectorAll(".pz-chip").forEach(c => { c.classList.toggle("on", cls === "on" && +c.dataset.i === i); if (cls === "dim") c.classList.toggle("dim", +c.dataset.i > i); }); }
  function count(el, to, dec, ms = 1400) { const t0 = performance.now(), my = ++count.n; el.dataset.n = my;
    const f = now => { if (el.dataset.n != my) return; const q = calm ? 1 : Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3); el.textContent = nf(to * e, dec); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  count.n = 0;
  const at = (ms, fn) => { steps.push({ at: calm ? Math.min(ms, 50) : ms, fn }); steps.sort((a, b) => a.at - b.at); };

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(100, now - (last || now)); last = now;
    if (paused || held || loading || document.hidden || ended) return;
    t += dt;
    while (steps.length && steps[0].at <= t) { const s = steps.shift(); try { s.fn(); } catch (e) { console.warn("Prezentacja:", e); } }
    barFill();
    if (t >= dur) { if (cur >= scenes.length - 1) { ended = true; barFill(); } else go(cur + 1, 1); }
  }
  async function go(i, dir = 1) {
    if (i < 0) i = 0; if (i >= scenes.length) return;
    const my = ++token; clear("scene"); steps = []; t = 0; ended = false; cur = i; barFill();
    const s = scenes[i]; dur = calm ? Math.max(4000, s.dur * .8) : s.dur;
    if (s !== S.gmina) { lineFull(); mask(.86); }
    card({ kicker: s.label, title: s.title || G.n, big: null, text: `<span class="pz-spin"></span>Wczytuję…`, chips: [], src: "" });
    ui.q(".pz-ctl").innerHTML = `<button type="button" data-pz="prev" aria-label="Poprzednia scena">${ic("caret-left")}</button><button type="button" data-pz="play" aria-label="${paused ? "Odtwarzaj" : "Wstrzymaj"}">${ic(paused ? "play" : "pause")}</button><button type="button" data-pz="next" aria-label="Następna scena">${ic("caret-right")}</button>`;
    loading = true;
    let ok = true;
    try { ok = (await s.play()) !== false; } catch (e) { console.warn("Prezentacja:", s.key, e); ok = false; }
    if (my !== token) return;
    loading = false;
    if (!ok) { clear("scene"); steps = []; const j = i + (dir < 0 ? -1 : 1); if (j >= 0 && j < scenes.length) go(j, dir); }
  }
  function restart() { ended = false; setPaused(false); mask(.86); go(0, 1); }
  function mask(op) { paint("pz-mask", "fill-opacity", op); }

  /* ---------- dane ---------- */
  let D = {};
  const yearOf = d => { if (!d) return null; const s = String(d), m = s.match(/\b(9\d{2}|1\d{3}|20[0-2]\d)\b/); if (m) return +m[1];
    const r = s.match(/\b([IVX]+)\s*w\b/); if (!r) return null; const R = { I: 1, V: 5, X: 10 }; let n = 0, p = 0; for (const ch of r[1].split("").reverse()) { const v = R[ch]; n += v < p ? -v : v; p = Math.max(p, v); }
    if (!n || n > 21) return null; return (n - 1) * 100 + (/1\s*poł|pocz/.test(s) ? 25 : /2\s*poł|koni|kon\./.test(s) ? 75 : 50); };

  /* ---------- sceny ---------- */
  const S = {};
  S.gmina = { key: "gmina", label: "Gmina", icon: "map-trifold", color: "#ff3b30", dur: 9000, async play() {
    const g = G.g, area = g.powierzchnia, region = window.PLOTS_GMINY.report?.region?.(g) || "";
    const fit = camFor(gBounds(), { pitch: 42, bearing: -14 });
    map.jumpTo({ center: G.center, zoom: Math.max(5, (fit?.zoom || 10) - 3.2), pitch: 0, bearing: 0 });
    paint("pz-line", "line-gradient", ["step", ["line-progress"], "#ff3b30", .0001, "rgba(255,59,48,0)"]);
    card({ title: G.n, big: g.ludnosc || null, unit: g.ludnosc ? pl(g.ludnosc, "mieszkaniec", "mieszkańców", "mieszkańców") + (g.ludnosc_rok ? " · " + g.ludnosc_rok : "") : "",
      text: esc([g.typ, region].filter(Boolean).join(" · ")),
      chips: [area && { t: nf(area, 2) + " km²" }, area && g.ludnosc && { t: nf(g.ludnosc / area) + " os./km²" }, g.lesistosc_proc != null && { t: "lasy " + nf(g.lesistosc_proc, 1) + "%" }].filter(Boolean),
      src: "GUS (Bank Danych Lokalnych), GUGiK (PRG)" });
    at(150, () => { mask(.86); fly(fit, 3800); });
    at(500, () => { const t0 = performance.now(), L = calm ? 1 : 2600; frames(now => { const p = Math.min(1, (now - t0) / L);
      if (p >= 1) { lineFull(); return false; } paint("pz-line", "line-gradient", ["step", ["line-progress"], "#ff3b30", Math.max(.0001, p), "rgba(255,59,48,0)"]); }); });
  } };
  S.ludzie = { key: "ludzie", label: "Gdzie mieszkają ludzie", icon: "users-three", color: "#ff9500", dur: 11500, async play() {
    const fit = camFor(gBounds(), { pitch: 0, bearing: 0 }); ease(fit, 900);
    addSrc("pz-spis", { type: "vector", tiles: [BASE + "/tiles/spis/{z}/{x}/{y}.pbf"], minzoom: 8, maxzoom: 14, attribution: "GUS, NSP 2021" });
    const M = window.TerrainTiles?.spisColors?.() || { stops: [50, 150, 500, 1500, 4000, 10000], colors: ["#fff5eb", "#fdd0a2", "#fdae6b", "#fd8d3c", "#e6550d", "#a63603", "#6b2104"] };
    const color = ["step", ["coalesce", ["get", "gest"], 0], M.colors[0]]; M.stops.forEach((s, i) => color.push(s, M.colors[i + 1]));
    addLyr({ id: "pz-spis", type: "fill-extrusion", source: "pz-spis", "source-layer": "spis", filter: ["==", ["get", "id"], -1],
      paint: { "fill-extrusion-color": color, "fill-extrusion-height": 0, "fill-extrusion-opacity": .92, "fill-extrusion-height-transition": { duration: calm ? 0 : 2200, delay: 0 } } });
    const tk = token; await idle("pz-spis"); if (tk !== token || !ui) return false;
    const seen = new Map();
    for (const f of map.querySourceFeatures("pz-spis", { sourceLayer: "spis" })) { const p = f.properties; if (seen.has(p.id)) continue; const r = firstRing(f.geometry); if (!r) continue;
      if (inside(centroid(r))) seen.set(p.id, p); }
    if (!seen.size) return false;
    const rows = [...seen.values()], ids = rows.map(r => r.id), lud = rows.reduce((a, r) => a + (+r.lud || 0), 0);
    // skala słupków od 95. percentyla: pojedynczy mały obwód z rekordową gęstością nie spłaszcza reszty
    const gs = rows.map(r => +r.gest || 0).sort((a, b) => a - b), maxG = Math.max(1, gs[Math.floor(gs.length * .95)] || gs.at(-1));
    const big = rows.filter(r => +r.lud >= 500), top = (big.length ? big : rows).reduce((a, r) => (+r.gest || 0) > (+a.gest || 0) ? r : a);
    const hmax = Math.max(300, G.diag * .13);
    map.setFilter("pz-spis", ["in", ["get", "id"], ["literal", ids]]);
    card({ title: "Gdzie mieszkają ludzie", big: lud, unit: "osób w spisie 2021",
      text: `Słupki to obwody spisowe: im wyższy, tym gęściej. Najgęściej: <b>${nf(+top.gest)}</b> os./km².`,
      chips: [{ html: `rzadko<i class="pz-grad" style="background:linear-gradient(90deg,${M.colors.join(",")})"></i>gęsto` }],
      src: "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe)" });
    at(200, () => { ease(camFor(gBounds(), { pitch: 58, bearing: -20, dz: .35 }), 2200); });
    at(700, () => paint("pz-spis", "fill-extrusion-height", ["*", ["^", ["min", 1, ["/", ["coalesce", ["get", "gest"], 0], maxG]], .6], hmax]));
    at(3000, () => { if (!calm) map.easeTo({ bearing: map.getBearing() + 55, duration: dur - 3200, easing: x => x, essential: true }); });
  } };
  S.zagrozenia = { key: "zagrozenia", label: "Zagrożenia", icon: "warning", color: "#ff3b30", dur: 15000, async play() {
    const T = window.TerrainTiles, FL = T?.FLOOD || { 10: "#0d2f81", 100: "#1e88e5", 500: "#90caf9", wal: "#f4a261" };
    const L = [
      { id: "gorn", name: "Tereny górnicze i złoża", tiles: [arc("midas", "0,2")], size: 512, op: .75, text: "Udokumentowane złoża kopalin i tereny górnicze, na których kopalnia może wpływać na powierzchnię.", src: "PIG-PIB, MIDAS",
        chips: [{ t: "złoża i tereny górnicze", c: "#b08968" }] },
      { id: "egms", name: "Ruchy terenu", tiles: [BASE + "/tiles/egms/{z}/{x}/{y}.png"], size: 256, maxzoom: 13, op: .85, text: "Pomiar satelitarny 2016–2020: czerwone miejsca osiadają, niebieskie się podnoszą. Bez koloru teren jest stabilny.", src: "Copernicus EGMS, PIG-PIB",
        chips: [{ t: "osiada > 10 mm/rok", c: "#b30000" }, { t: "osiada 3–10 mm", c: "#fc8d59" }, { t: "podnosi się", c: "#2171b5" }] },
      { id: "osuw", name: "Osuwiska", tiles: [arc("geozagrozenia/sopo_obszary", "14,12")], size: 512, op: .85, text: "Osuwiska i tereny zagrożone ruchami masowymi z rejestru SOPO. Czysta mapa oznacza brak zarejestrowanych osuwisk.", src: "PIG-PIB, SOPO",
        chips: [{ t: "osuwiska i tereny zagrożone", c: "#e8590c" }] },
      { id: "pow", name: "Powódź", tiles: T ? [T.flood("NZ.Fluvial")] : null, size: 512, minzoom: 10, op: .85, text: "Obszary, które zalewa woda przy powodzi raz na 10, 100 i 500 lat. Pomarańczowe dopiero po przerwaniu wału.", src: "Wody Polskie, ISOK",
        chips: [{ t: "raz na 10 lat", c: FL[10] }, { t: "raz na 100 lat", c: FL[100] }, { t: "raz na 500 lat", c: FL[500] }, { t: "po przerwaniu wału", c: FL.wal }] }
    ].filter(l => l.tiles);
    for (const l of L) { addSrc("pz-z-" + l.id, { type: "raster", tiles: l.tiles, tileSize: l.size, ...(l.maxzoom ? { maxzoom: l.maxzoom } : {}), ...(l.minzoom ? { minzoom: l.minzoom } : {}), attribution: l.src });
      addLyr({ id: "pz-z-" + l.id, type: "raster", source: "pz-z-" + l.id, paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: calm ? 0 : 700 }, "raster-fade-duration": 0 } }, "pz-mask"); }
    ease(camFor(gBounds(), { pitch: 25, bearing: 0 }), 1500);
    const step = dur / L.length;
    L.forEach((l, i) => at(i * step + 60, () => {
      L.forEach((o, j) => paint("pz-z-" + o.id, "raster-opacity", j === i ? o.op : 0));
      card({ kicker: `Zagrożenia · ${i + 1}/${L.length}`, title: l.name, big: null, text: l.text, chips: l.chips, src: l.src });
    }));
  } };
  S.energia = { key: "energia", label: "Energia", icon: "lightning", color: "#ffcc00", dur: 11000, async play() {
    ease(camFor(gBounds(), { pitch: 35, bearing: 10 }), 1500);
    addSrc("pz-en", { type: "vector", tiles: [BASE + "/tiles/energia/{z}/{x}/{y}.pbf"], minzoom: 5, maxzoom: 14, attribution: "URE, GDOŚ, KOWR, © OpenStreetMap" });
    const kvc = ["case", [">=", ["get", "kv"], 380], KV[400], [">=", ["get", "kv"], 220], KV[220], KV[110]];
    const w = (a, b) => ["interpolate", ["linear"], ["zoom"], 8, a, 13, b];
    addLyr({ id: "pz-wn", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": kvc, "line-width": w(2, 5), "line-opacity": 0, "line-opacity-transition": { duration: 700 } } }, "pz-mask");
    addLyr({ id: "pz-wn-flow", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-color": "#fff8c4", "line-width": w(1, 2.4), "line-opacity": 0, "line-dasharray": [0, 4, 3] } }, "pz-mask");
    const SRCS = [["gpz", "#ffffff", "stacja GPZ", ["stacja GPZ", "stacje GPZ", "stacji GPZ"]], ["turbiny", "#1565c0", "elektrownia wiatrowa", ["wiatrak", "wiatraki", "wiatraków"]], ["turbiny_plan", "#90caf9", "planowany wiatrak", ["planowany wiatrak", "planowane wiatraki", "planowanych wiatraków"]],
      ["pv", "#f9a825", "farma PV", ["farma fotowoltaiczna", "farmy fotowoltaiczne", "farm fotowoltaicznych"]], ["woda", "#0097a7", "elektrownia wodna", ["elektrownia wodna", "elektrownie wodne", "elektrowni wodnych"]],
      ["biogaz", "#43a047", "biogazownia", ["biogazownia", "biogazownie", "biogazowni"]], ["cieplownie", "#6d4c41", "ciepłownia", ["ciepłownia", "ciepłownie", "ciepłowni"]]];
    for (const [l, c] of SRCS) addLyr({ id: "pz-en-" + l, type: "circle", source: "pz-en", "source-layer": l,
      paint: { "circle-color": c, "circle-radius": l === "gpz" ? w(4, 8) : w(4, 9), "circle-stroke-color": l === "gpz" ? KV[220] : "#fff", "circle-stroke-width": l === "gpz" ? 2.5 : 1.6,
        "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 500 }, "circle-stroke-opacity-transition": { duration: 500 } }  }, "pz-mask");
    const tk = token; await idle("pz-en"); if (tk !== token || !ui) return false;
    const n = {}; let lenKm = 0; const segSeen = new Set();
    for (const [l] of SRCS) { const s = new Set(); for (const f of map.querySourceFeatures("pz-en", { sourceLayer: l })) { const g = f.geometry; const p = g.type === "Point" ? g.coordinates : g.type === "Polygon" ? centroid(g.coordinates[0]) : null;
      if (p && inside(p)) s.add(p.map(v => v.toFixed(4)).join()); } n[l] = s.size; }
    const kvs = new Set();
    for (const f of map.querySourceFeatures("pz-en", { sourceLayer: "wn" })) { const g = f.geometry, lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
      for (const ln of lines) for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], b = ln[i]; if (!inside(a) || !inside(b)) continue; const key = [a, b].map(p => p.map(v => v.toFixed(5)).join()).sort().join("|"); if (segSeen.has(key)) continue; segSeen.add(key); lenKm += km(a, b); kvs.add(f.properties.kv); } }
    const srcSum = SRCS.slice(1).reduce((a, [l]) => a + n[l], 0);
    const chips = SRCS.filter(([l]) => n[l]).map(([l, c, , f]) => ({ c: l === "gpz" ? KV[220] : c, t: `${nf(n[l])} ${pl(n[l], ...f)}` }));
    card({ title: "Energia", big: lenKm >= .5 ? Math.round(lenKm) : null, unit: lenKm >= .5 ? "km linii wysokiego napięcia (około)" : "",
      text: lenKm >= .5 || srcSum || n.gpz ? (lenKm >= .5 ? `Przez gminę biegną linie ${[...kvs].filter(Boolean).sort((a, b) => a - b).map(v => v + " kV").join(", ")}. ` : "") + (srcSum ? `Źródła energii w granicach gminy według rejestrów: <b>${nf(srcSum)}</b>.` : "W rejestrach nie ma tu elektrowni wiatrowych, słonecznych ani biogazowni.")
        : "Przez gminę nie biegną linie wysokiego napięcia i nie ma tu elektrowni z rejestrów. Na mapie widać sieć w okolicy.",
      chips, src: "OpenStreetMap (linie i stacje), URE, GDOŚ, KOWR, bazamocy.pl" });
    at(100, () => { paint("pz-wn", "line-opacity", .95); });
    at(900, () => { if (calm) return; paint("pz-wn-flow", "line-opacity", .95);
      const seq = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0], [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]];
      let k = -1, tPrev = 0; frames(now => { if (now - tPrev < 55) return; tPrev = now; k = (k + 1) % seq.length; paint("pz-wn-flow", "line-dasharray", seq[k]); }); });
    SRCS.forEach(([l], i) => at(1800 + i * 420, () => { paint("pz-en-" + l, "circle-opacity", 1); paint("pz-en-" + l, "circle-stroke-opacity", 1); }));
  } };
  S.przyroda = { key: "przyroda", label: "Przyroda", icon: "tree", color: "#34c759", dur: 14000, async play() {
    const o = D.fun?.g?.[G.k] || {}, g = G.g;
    // lasy z mapy podkładowej (widoczne w każdej skali), pod maską, żeby świeciły tylko w gminie
    if (map.getSource("openmaptiles")) addLyr({ id: "pz-las", type: "fill", source: "openmaptiles", "source-layer": "landcover", filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": "#2f9e44", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 1200 } } }, "pz-mask");
    const pom = (D.pomniki?.features || []).filter(f => String(f.properties.i || "").startsWith(G.k));
    if (pom.length) { addSrc("pz-pom", { type: "geojson", data: { type: "FeatureCollection", features: pom } });
      addLyr({ id: "pz-pom", type: "circle", source: "pz-pom", paint: { "circle-color": "#2b8a3e", "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 3, 14, 7], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5,
        "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 600 }, "circle-stroke-opacity-transition": { duration: 600 } } }); }
    const hasH = Number.isFinite(o.hmax) && o.cmax && o.cmin;
    if (!hasH && g.lesistosc_proc == null && !pom.length) return false;
    const SP = { SO: "sosna", DB: "dąb", BK: "buk", JD: "jodła", "ŚW": "świerk", OL: "olsza", BRZ: "brzoza", JS: "jesion", GB: "grab", MD: "modrzew" };
    const chips = [hasH && { t: `najwyżej ${nf(o.hmax, 1)} m n.p.m.`, c: "#8c6d31" }, hasH && { t: `najniżej ${nf(o.hmin, 1)} m`, c: "#5aa9c9" },
      pom.length && { t: cnt(pom.length, "pomnik przyrody", "pomniki przyrody", "pomników przyrody"), c: "#2b8a3e" }, o.ls && { t: `w lasach państwowych najwięcej: ${SP[o.ls] || o.ls}` }].filter(Boolean);
    card({ title: "Przyroda", big: g.lesistosc_proc ?? null, dec: 1, unit: g.lesistosc_proc != null ? "% powierzchni to lasy" : "",
      text: hasH ? `Różnica wysokości w gminie to <b>${nf(o.hmax - o.hmin)} m</b>. Lecimy od najniższego do najwyższego punktu.` : "Lasy w gminie zaznaczone na zielono.",
      chips, src: "GUS (lesistość), GUGiK (NMT), Bank Danych o Lasach, GDOŚ (pomniki przyrody), OpenStreetMap (lasy na mapie)" });
    at(100, () => { paint("pz-las", "fill-opacity", .55); ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1400); });
    if (hasH) {
      at(2800, () => { chipState(1, "on"); pin(o.cmin, `${ic("caret-down")} ${nf(o.hmin, 1)} m <small>najniżej</small>`); fly({ center: o.cmin, zoom: Math.min(14, (camFor(gBounds())?.zoom || 11) + 2.2), pitch: 50, bearing: -25 }, 2600); });
      at(6600, () => { chipState(0, "on"); pin(o.cmax, `${ic("mountains")} ${nf(o.hmax, 1)} m <small>najwyżej</small>`); fly({ center: o.cmax, zoom: Math.min(14, (camFor(gBounds())?.zoom || 11) + 2.2), pitch: 55, bearing: 25 }, 3000); });
    }
    at(hasH ? 10400 : 3000, () => { chipState(-1, "on"); ease(camFor(gBounds(), { pitch: 20, bearing: 0 }), 1800); paint("pz-pom", "circle-opacity", 1); paint("pz-pom", "circle-stroke-opacity", 1); });
  } };
  S.historia = { key: "historia", label: "Historia", icon: "scroll", color: "#a61e4d", dur: 14000, async play() {
    const zb = D.zabory?.gminy?.[G.k], NAME = { pru: ["Cesarstwa Niemieckiego (Prusy)", "#5c7cfa", "Cesarstwo Niemieckie"], ros: ["Imperium Rosyjskiego", "#e03131", "Imperium Rosyjskie"], aus: ["Austro-Węgier", "#f59f00", "Austro-Węgry"] };
    const zab = (D.dz?.gminy?.[G.k]?.z || []).filter(z => Array.isArray(z.c)).map(z => ({ ...z, y: yearOf(z.d) })).filter(z => z.y).sort((a, b) => a.y - b.y).slice(0, 14);
    const zn = D.dz?.gminy?.[G.k]?.zn;
    if (!zb && zab.length < 2) return false;
    let tt = 0;
    if (zb && D.zabory?.obszary) {
      addSrc("pz-zab", { type: "geojson", data: D.zabory.obszary }); addSrc("pz-zab-g", { type: "geojson", data: D.zabory.granice });
      addLyr({ id: "pz-zab", type: "fill", source: "pz-zab", paint: { "fill-color": ["match", ["get", "z"], "pru", NAME.pru[1], "ros", NAME.ros[1], NAME.aus[1]], "fill-opacity": 0, "fill-opacity-transition": { duration: 900 } } }, "pz-line");
      addLyr({ id: "pz-zab-g", type: "line", source: "pz-zab-g", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#343a40", "line-width": 2, "line-dasharray": [2, 1.5], "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-line");
      const [z, pct, ii] = zb, nm = NAME[z] || [z, "#868e96"];
      card({ title: "Historia", big: "1914", unit: "", text: `W 1914 r. ${pct >= 99 ? "cały teren gminy" : nf(pct) + "% terenu gminy"} leżał w granicach <b>${nm[0]}</b>. ${ii ? "Po I wojnie światowej znalazł się w odrodzonej Polsce." : "W dwudziestoleciu międzywojennym był poza granicami Polski."}`,
        chips: Object.values(NAME).map(([, c, t]) => ({ c, t })), src: "OpenHistoricalMap (granice 1914)" });
      ui.card.querySelectorAll(".pz-chip").forEach((c, i) => c.classList.toggle("on", Object.keys(NAME)[i] === z));
      at(100, () => { mask(.35); paint("pz-zab", "fill-opacity", .28); paint("pz-zab-g", "line-opacity", .9); const c = camFor(gBounds()); fly({ center: G.center, zoom: Math.max(5.2, (c?.zoom || 10) - 3.4), pitch: 0, bearing: 0 }, 2600); });
      at(4600, () => { paint("pz-zab", "fill-opacity", 0); paint("pz-zab-g", "line-opacity", 0); mask(.86); });
      tt = 4800;
    }
    if (zab.length >= 2) {
      const fs = zab.map((z, i) => ({ type: "Feature", geometry: { type: "Point", coordinates: z.c }, properties: { o: i } }));
      addSrc("pz-zbt", { type: "geojson", data: { type: "FeatureCollection", features: fs } });
      addLyr({ id: "pz-zbt", type: "circle", source: "pz-zbt", filter: ["<", ["get", "o"], 0], paint: { "circle-color": "#a61e4d", "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 5, 15, 9], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
      let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const z of zab) { x0 = Math.min(x0, z.c[0]); x1 = Math.max(x1, z.c[0]); y0 = Math.min(y0, z.c[1]); y1 = Math.max(y1, z.c[1]); }
      const e = Math.max(.004, (x1 - x0) * .15);
      at(tt + 100, () => { ease(camFor([[x0 - e, y0 - e], [x1 + e, y1 + e]], { pitch: 40, bearing: -10 }), 1800);
        card({ title: "Zabytki w kolejności lat", big: String(zab[0].d), unit: "", text: zn ? `W rejestrze zabytków gminy jest ${cnt(zn, "obiekt", "obiekty", "obiektów")}. Na mapie te z ustaloną datą i położeniem.` : "Zabytki z rejestru w kolejności powstania.", chips: [], src: "Narodowy Instytut Dziedzictwa (rejestr zabytków)" }); });
      const per = Math.max(450, Math.min(900, (dur - tt - 2200) / zab.length));
      zab.forEach((z, i) => at(tt + 1500 + i * per, () => {
        map.setFilter("pz-zbt", ["<=", ["get", "o"], i]); owned.scene.markers.splice(0).forEach(m => m.remove());
        const nm = z.n || "zabytek"; pin(z.c, `${esc(nm.length > 38 ? nm.slice(0, 36) + "…" : nm)} <small>${esc(z.d)}</small>`);
        const b = ui.q(".pz-big b"); b.dataset.n = ""; b.textContent = String(z.d).replace(/\s*r\.$/, ""); }));
      dur = Math.max(dur, tt + 1500 + zab.length * per + 1800);
    } else dur = Math.max(5500, tt + 800);
  } };
  S.rekordy = { key: "rekordy", label: "Rekordy gminy", icon: "trophy", color: "#5f3dc4", dur: 14000, async play() {
    const n = G.n, items = [];
    const sr = D.srodki?.features.find(f => f.properties.l === "g" && f.properties.n === n && near(f.geometry.coordinates, .05));
    if (sr) { const p = sr.properties; items.push({ c: sr.geometry.coordinates, t: "Środek geometryczny", d: [p.p, p.m && "przy: " + p.m].filter(Boolean).join(", ") + (p.o ? " · poza gminą" : ""), z: 14.5 }); }
    const bg = D.bud?.features.find(f => f.properties.k === "G" && f.properties.g === n && inside(f.geometry.coordinates));
    if (bg) { const p = bg.properties; items.push({ c: bg.geometry.coordinates, t: "Największy budynek", d: `${nf(p.v)} m², ${p.f}${p.nz ? " " + p.nz : ""}`, z: 15.5 }); }
    for (const f of (D.daleko?.features || [])) { const p = f.properties; if (p.g !== n) continue;
      if (p.k === "u") { const cs = f.geometry.type === "LineString" ? f.geometry.coordinates : f.geometry.coordinates.flat(); if (!cs.some(inside)) continue; let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const c of cs) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); }
        items.push({ c: cs[cs.length >> 1], line: f, b: [[x0, y0], [x1, y1]], t: "Najdłuższa ulica", d: `ul. ${p.n}, ${nf(p.d / 1000, 1)} km` }); }
      if (p.k === "w" && f.geometry.type === "LineString" && inside(f.geometry.coordinates[0])) items.push({ c: f.geometry.coordinates[0], line: f, b: [f.geometry.coordinates[0], f.geometry.coordinates.at(-1)], t: "Najdalej do urzędu", d: `${p.n}, ${nf(p.d, 1)} km` }); }
    const tri = (D.wezly?.features || []).filter(f => f.properties.l === "g" && (f.properties.g || []).includes(n) && near(f.geometry.coordinates, .005)).slice(0, 2);
    tri.forEach((f, j) => items.push({ c: f.geometry.coordinates, t: (f.properties.n === 4 ? "Czwórstyk gmin" : "Trójstyk gmin") + (tri.length > 1 ? " " + (j + 1) : ""), d: f.properties.g.filter(x => x !== n).join(", "), z: 14 }));
    if (!items.length) return false;
    const lines = items.filter(i => i.line).map(i => i.line);
    if (lines.length) { addSrc("pz-rek-l", { type: "geojson", data: { type: "FeatureCollection", features: lines } });
      addLyr({ id: "pz-rek-l", type: "line", source: "pz-rek-l", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#e8590c", "line-width": 5, "line-opacity": 0, "line-opacity-transition": { duration: 500 } } }); }
    card({ title: "Rekordy gminy", big: null, text: "Miejsca, które wyróżniają gminę na mapie.", chips: items.map(i => ({ t: i.t })), src: "GUGiK (PRG, BDOT10k, PRNG), KAPP gov.pl, obliczenia własne" });
    const per = 3200; dur = 600 + items.length * per + 1600;
    items.forEach((it, i) => at(300 + i * per, () => {
      chipState(i, "on"); owned.scene.markers.splice(0).forEach(m => m.remove());
      if (it.line) paint("pz-rek-l", "line-opacity", .95);
      ui.q(".pz-tx").innerHTML = `<b>${esc(it.t)}</b>: ${esc(it.d)}`;
      if (it.b) fly(camFor(it.b, { pitch: 35, bearing: 0, dz: -.3 }), 2200); else fly({ center: it.c, zoom: it.z || 14, pitch: 50, bearing: (i % 2 ? 1 : -1) * 20 }, 2200);
      setTimeout(() => { if (scenes[cur] === S.rekordy) pin(it.c, `${esc(it.t)} <small>${esc(it.d.length > 40 ? it.d.slice(0, 38) + "…" : it.d)}</small>`); }, calm ? 0 : 1500);
    }));
    at(600 + items.length * per, () => { chipState(-1, "on"); owned.scene.markers.splice(0).forEach(m => m.remove()); ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1500); });
  } };
  S.final = { key: "final", label: "Polska", icon: "map-trifold", color: "#007aff", dur: 8000, async play() {
    addSrc("pz-pulse", { type: "geojson", data: { type: "Feature", geometry: { type: "Point", coordinates: G.center }, properties: {} } });
    addLyr({ id: "pz-pulse", type: "circle", source: "pz-pulse", paint: { "circle-color": "#ff3b30", "circle-opacity": 0, "circle-radius": 6, "circle-stroke-color": "#ff3b30", "circle-stroke-width": 2 } });
    addLyr({ id: "pz-dot", type: "circle", source: "pz-pulse", paint: { "circle-color": "#ff3b30", "circle-radius": 6, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    const g = G.g;
    card({ title: G.n, big: null, text: `${esc(g.typ || "Gmina")}${g.ludnosc ? `, ${cnt(g.ludnosc, "mieszkaniec", "mieszkańców", "mieszkańców")}` : ""}${g.powierzchnia ? `, ${nf(g.powierzchnia, 1)} km²` : ""}. Czerwona kropka pokazuje ją na mapie Polski.`, chips: [], src: "" });
    at(100, () => { mask(.5); fly({ ...camFor([[14.1, 49.0], [24.15, 54.85]], { pitch: 0, bearing: 0 }) }, 4200); });
    at(400, () => { if (calm) return; const t0 = performance.now(); frames(now => { const q = ((now - t0) % 1600) / 1600; paint("pz-pulse", "circle-radius", 6 + q * 26); paint("pz-pulse", "circle-stroke-opacity", 1 - q); }); });
    at(4600, () => { ui.q(".pz-ctl").innerHTML = `<button type="button" class="pz-wide" data-pz="again">${ic("clock-counter-clockwise")}Jeszcze raz</button><button type="button" class="pz-wide" data-pz="end" style="background:#007aff;color:#fff">Zakończ</button>`; });
  } };

  /* ---------- otwieranie i zamykanie ---------- */
  async function open() {
    const k = window.PLOTS_GMINY?.current(); if (!k) { app.toast?.("Najpierw wybierz gminę"); return; }
    if (document.body.classList.contains("pz-open")) close(true);
    window.Struktura?.isOpen?.() && window.Struktura.close(true);
    window.StatsMap?.isOpen?.() && window.StatsMap.close();
    if (window.Dashboard?.isOpen?.()) await window.Dashboard.close();
    window.DistanceModule?.isOpen?.() && window.DistanceModule.close();
    saved = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(id => id && id !== "lyrAdr");
    document.getElementById("layersOff")?.click(); app.closeLayers?.();
    document.body.classList.add("pz-open"); window.UIHistory?.open("prezentacja", () => close(true));
    paused = false; held = false; ended = false; scenes = []; cur = -1;
    shell(); ui.q(".pz-tx").innerHTML = `<span class="pz-spin"></span>Przygotowuję prezentację…`;
    const all = await window.PLOTS_GMINY.all?.(), g = all?.find(x => x.k === k);
    const shp = await window.MunicipalityContext?.shape?.(k);
    if (!g || !shp?.polygons?.length) { ui.q(".pz-tx").textContent = "Nie udało się wczytać granic gminy."; return; }
    const b = shp.bbox; G = { k, n: g.n, g, polys: shp.polygons, bbox: b, center: [g.lon ?? (b[0] + b[2]) / 2, g.lat ?? (b[1] + b[3]) / 2], diag: km([b[0], b[1]], [b[2], b[3]]) * 1000 };
    const [fun, dz, zabory, srodki, bud, wezly, daleko, pomniki] = await Promise.all(["data/ciekawostki.json", `data/dziedzictwo/${k.slice(0, 2)}.json`, "data/zabory.json", "data/granice/srodki.geojson",
      "data/granice/bud_rekordy.geojson", "data/granice/wezly.geojson", "data/granice/daleko.geojson", "data/granice/pomniki_przyrody.geojson"].map(json));
    D = { fun, dz, zabory, srodki, bud, wezly, daleko, pomniki, count: all?.length };
    if (!document.body.classList.contains("pz-open")) return;
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    // maska świata poza gminą i granica rysowana od zera
    const world = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
    addSrc("pz-mask", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [world, ...G.polys.map(p => p[0])] } } }, "global");
    addSrc("pz-line", { type: "geojson", lineMetrics: true, data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: G.polys.flat() } } }, "global");
    addLyr({ id: "pz-mask", type: "fill", source: "pz-mask", paint: { "fill-color": "#eef0f4", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 900 } } }, null, "global");
    addLyr({ id: "pz-line-halo", type: "line", source: "pz-line", layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 6, "line-opacity": .8 } }, null, "global");
    addLyr({ id: "pz-line", type: "line", source: "pz-line", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-width": 3.2, "line-gradient": ["step", ["line-progress"], "#ff3b30", .0001, "rgba(255,59,48,0)"] } }, null, "global");
    // kafle spisu i energii wczytują się od początku, żeby ich sceny nie czekały
    addSrc("pz-spis", { type: "vector", tiles: [BASE + "/tiles/spis/{z}/{x}/{y}.pbf"], minzoom: 8, maxzoom: 14, attribution: "GUS, NSP 2021" }, "global");
    addSrc("pz-en", { type: "vector", tiles: [BASE + "/tiles/energia/{z}/{x}/{y}.pbf"], minzoom: 5, maxzoom: 14, attribution: "URE, GDOŚ, KOWR, © OpenStreetMap" }, "global");
    addLyr({ id: "pz-pre-spis", type: "fill", source: "pz-spis", "source-layer": "spis", paint: { "fill-opacity": 0 } }, "pz-mask", "global");
    addLyr({ id: "pz-pre-en", type: "line", source: "pz-en", "source-layer": "wn", paint: { "line-opacity": 0 } }, "pz-mask", "global");
    for (const id of ["pz-mask", "pz-line", "pz-spis", "pz-en"]) app.registerOverlaySource?.(id);
    scenes = [S.gmina, S.ludzie, S.zagrozenia, S.energia, S.przyroda, S.historia, S.rekordy, S.final];
    bars(); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop);
    go(0, 1);
  }
  function close(silent) {
    if (!document.body.classList.contains("pz-open")) return;
    ++token; cancelAnimationFrame(raf); steps = [];
    clear("scene"); clear("global");
    document.body.classList.remove("pz-open");
    const r = ui?.root; ui?.card.classList.remove("in"); ui = null; setTimeout(() => r?.forEach(e => e.remove()), 500);
    map.stop(); map.easeTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: calm ? 0 : 900 });
    for (const id of saved) { const i = document.getElementById(id); if (i && !i.checked) { i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); } }
    saved = []; G = null; D = {}; if (!silent) window.UIHistory?.dismiss?.("prezentacja");
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-open-prezentacja]")) open(); else if (e.target.closest(".mode-switch [data-mode-go]") && document.body.classList.contains("pz-open")) close(); });
  addEventListener("keydown", e => { if (!document.body.classList.contains("pz-open")) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(cur + 1, 1); else if (e.key === "ArrowLeft") go(cur - 1, -1); else if (e.key === " ") { e.preventDefault(); if (ended) restart(); else setPaused(!paused); } });
  window.PlotsState?.on(({ changed, state }) => { if (changed.includes("tryb") && state.tryb !== "mapa") close(); });
  document.addEventListener("stats:open", () => close());
  window.Prezentacja = { open, close, isOpen: () => document.body.classList.contains("pz-open"), go: i => go(i, 1), pause: v => setPaused(v), state: () => ({ cur, t, dur, scene: scenes[cur]?.key, loading, ended }) };
})();
