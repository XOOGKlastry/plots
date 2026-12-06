/* Prezentacja gminy: opowieść o gminie na mapie w rozdziałach. Każdy rozdział zaczyna się planszą tytułową, potem mapa
   pokazuje dane z warstw: ludzie (kropki ze Spisu 2021), usługi, ceny mieszkań, tramwaje, przyroda i obszary chronione
   zależne od wód, historia, sieć energetyczna, odnawialne źródła i duzi odbiorcy, ciekawostki (budynki, ulice, wieżowce,
   enklawy), inwestycje drogowe i kolejowe, zagrożenia, finał na mapie Polski.
   Tryb wyłączny jak Struktura: zamyka inne moduły, chowa panele, po zakończeniu przywraca włączone warstwy.
   Sterowanie jak w relacjach: stuknięcie w prawą część ekranu to dalej, w lewą to wstecz, przytrzymanie wstrzymuje.
   Rozdział bez danych jest pomijany. Przy „ogranicz ruch” bez przelotów, plansz i animacji linii. */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const map = app.map, esc = app.esc, BASE = app.base;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ic = n => window.Icons?.svg(n) || "";
  const nf = (v, d = 0) => Number(v).toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const json = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const memo = new Map(), cached = u => { if (!memo.has(u)) memo.set(u, json(u)); return memo.get(u); };
  const JD = "https://xoogklastry.github.io/jakdaleko/";
  const bin = u => { const k = "bin:" + u; if (!memo.has(k)) memo.set(k, fetch(JD + u, { signal: AbortSignal.timeout(15000) }).then(r => r.ok ? r.arrayBuffer() : null).catch(() => { memo.delete(k); return null; })); return memo.get(k); };
  const pl = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
  const cnt = (n, a, b, c) => `${nf(n)} ${pl(n, a, b, c)}`;
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services";
  const arc = (svc, layers) => `${PIG}/${svc}/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&dpi=96&format=png32&transparent=true&layers=show:${layers}&f=image`;
  const W = (a, b) => ["interpolate", ["linear"], ["zoom"], 8, a, 14, b];

  const css = document.createElement("style");
  css.textContent = `
.pz-card{--pz-c:#ff3b30;position:fixed;z-index:60;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));background:rgba(255,255,255,.93);-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);border-radius:22px;box-shadow:0 14px 44px rgba(16,24,40,.2),0 0 0 1px rgba(16,24,40,.05);padding:13px 16px 11px 20px;font-family:var(--ui,-apple-system,system-ui,sans-serif);color:#1c1c1e;transform:translateY(calc(100% + 40px));opacity:0;transition:transform .6s cubic-bezier(.2,1.1,.3,1),opacity .35s;max-height:40vh;overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
.pz-card::-webkit-scrollbar{display:none}
.pz-card:before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:4px;border-radius:0 4px 4px 0;background:var(--pz-c)}
.pz-card.in{transform:none;opacity:1}
@media(min-width:900px){.pz-card{left:20px;right:auto;bottom:20px;width:390px;max-height:calc(100vh - 110px);padding:16px 20px 13px 24px}}
.pz-k{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pz-c)}
.pz-ic{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;flex:none;background:var(--pz-c)}.pz-ic .ic{width:15px;height:15px;color:#fff}
.pz-n{margin-left:auto;font-variant-numeric:tabular-nums;color:#aeaeb2;font-weight:600;letter-spacing:0}
.pz-t{font-size:20px;font-weight:700;letter-spacing:-.02em;margin:7px 0 0;line-height:1.18}
.pz-big{display:flex;align-items:baseline;gap:7px;margin-top:4px;flex-wrap:wrap}.pz-big:has(b:empty){display:none}
.pz-big b{font-size:40px;font-weight:800;letter-spacing:-.035em;font-variant-numeric:tabular-nums;line-height:1.02;color:var(--pz-c)}.pz-big small{font-size:14px;color:#48484a;font-weight:600}
.pz-tx{font-size:14.5px;line-height:1.42;margin:5px 0 0;color:#3a3a3c}.pz-tx b{color:#1c1c1e}
.pz-chips{display:flex;gap:6px;margin:10px -16px 0 -20px;padding:0 16px 2px 20px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap}.pz-chips::-webkit-scrollbar{display:none}.pz-chips:empty{display:none}
@media(min-width:900px){.pz-chips{flex-wrap:wrap;margin:10px 0 0;padding:0;overflow:visible}}
.pz-chip{flex:none;display:inline-flex;align-items:center;gap:6px;background:#f2f2f7;border-radius:999px;padding:5px 10px;font-size:12.5px;font-weight:600;transition:background .3s,color .3s,opacity .3s,transform .3s;white-space:nowrap}
.pz-chip i{width:10px;height:10px;border-radius:50%;flex:none}.pz-chip i.pz-grad{width:84px;height:8px;border-radius:5px}.pz-chip i.ring{background:#fff!important;border:2.5px solid currentColor;box-sizing:border-box}
.pz-chip.on{background:#1c1c1e;color:#fff;transform:scale(1.04)}.pz-chip.dim{opacity:.42}
.pz-foot{display:flex;align-items:center;gap:10px;margin-top:9px}
.pz-src{flex:1;font-size:11px;color:#8e8e93;margin:0;line-height:1.3}
.pz-ctl{display:flex;gap:6px;flex:none}
.pz-ctl button{width:36px;height:36px;border-radius:50%;border:0;background:#f2f2f7;color:#1c1c1e;display:grid;place-items:center;cursor:pointer}
.pz-ctl button .ic{width:18px;height:18px}.pz-ctl button[data-pz=play]{background:var(--pz-c);color:#fff}.pz-ctl button:active{transform:scale(.93)}
.pz-ctl .pz-wide{width:auto;border-radius:999px;padding:0 14px;font:600 13.5px -apple-system,system-ui,sans-serif;display:flex;gap:6px;align-items:center;height:38px}
.pz-top{position:fixed;z-index:61;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 18px;display:flex;align-items:center;gap:10px;pointer-events:none;background:linear-gradient(rgba(255,255,255,.8),rgba(255,255,255,0))}
.pz-bars{flex:1;display:flex;gap:3px}.pz-bars span{flex:1;height:4px;border-radius:2px;background:rgba(60,60,67,.18);overflow:hidden}.pz-bars i{display:block;height:100%;width:0;border-radius:2px}
.pz-x{pointer-events:auto;border:0;border-radius:999px;background:rgba(255,255,255,.95);color:#1c1c1e;font:600 13px -apple-system,system-ui,sans-serif;padding:7px 12px;cursor:pointer;box-shadow:0 4px 16px rgba(16,24,40,.16);display:flex;gap:5px;align-items:center}.pz-x .ic{width:14px;height:14px}
.pz-tap{position:fixed;z-index:58;inset:0;touch-action:none;-webkit-tap-highlight-color:transparent}
.pz-paused .pz-bars i{filter:grayscale(1) opacity(.6)}
.pz-intro{position:fixed;z-index:59;inset:0;display:grid;place-items:center;pointer-events:none;background:radial-gradient(closest-side,rgba(255,255,255,.92),rgba(255,255,255,.55) 70%,rgba(255,255,255,0));opacity:0;transition:opacity .45s}
.pz-intro.on{opacity:1}
.pz-intro>div{text-align:center;transform:translateY(10px) scale(.96);transition:transform .7s cubic-bezier(.2,1.2,.3,1);max-width:80vw;font-family:var(--ui,-apple-system,system-ui,sans-serif)}
.pz-intro.on>div{transform:none}
.pz-intro .pz-ii{width:62px;height:62px;border-radius:20px;display:grid;place-items:center;margin:0 auto 12px;box-shadow:0 12px 30px rgba(0,0,0,.18)}.pz-intro .pz-ii .ic{width:34px;height:34px;color:#fff}
.pz-intro small{display:block;font-size:12.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8e8e93}
.pz-intro h2{font-size:34px;font-weight:800;letter-spacing:-.03em;margin:4px 0 0;color:#1c1c1e;line-height:1.08}
.pz-intro p{font-size:15.5px;color:#48484a;margin:6px 0 0}
.pz-in{animation:pzIn .55s cubic-bezier(.2,1,.3,1) both}@keyframes pzIn{from{opacity:0;transform:translateY(8px);filter:blur(6px)}}
.pz-spin{width:16px;height:16px;border:2.5px solid #e5e5ea;border-top-color:var(--pz-c);border-radius:50%;animation:pzSp .8s linear infinite;display:inline-block;vertical-align:-3px;margin-right:6px}@keyframes pzSp{to{transform:rotate(360deg)}}
.pz-pin{background:#1c1c1e;color:#fff;font:600 12.5px -apple-system,system-ui,sans-serif;padding:5px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis;transform-origin:50% 100%;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both;position:relative;margin-bottom:9px}
.pz-pin:after{content:"";position:absolute;left:50%;bottom:-5px;width:10px;height:10px;background:inherit;transform:translateX(-50%) rotate(45deg);border-radius:2px}
.pz-pin small{opacity:.75;font-weight:500;margin-left:4px}
.pz-mk{display:flex;flex-direction:column;align-items:center;pointer-events:none}.pz-dot{width:14px;height:14px;border-radius:50%;background:#ff3b30;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);box-sizing:border-box;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both}
@keyframes pzPin{from{opacity:0;transform:translateY(8px) scale(.6)}}
body.pz-open #panel,body.pz-open .side-mods,body.pz-open #layerPanel,body.pz-open #layersFab,body.pz-open .layer-fab,body.pz-open .fabs,body.pz-open #collapse,body.pz-open #search,body.pz-open .maplibregl-ctrl-top-right,body.pz-open .maplibregl-ctrl-scale,body.pz-open .maplibregl-ctrl-bottom-right .maplibregl-ctrl-group,
body.pz-open .urz-pin,body.pz-open .urz-panel,body.pz-open .urz-view,body.pz-open .ext-chip,body.pz-open .bm-toggle,body.pz-open .maplibregl-popup,body.pz-open .distance-fab,body.pz-open .mode-switch{display:none!important}`;
  document.head.append(css);

  /* ---------- geometria ---------- */
  let G = null; // { k, n, g (wiersz gminy), polys, bbox, center, diag (m) }
  const inR = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inside = p => !!G && p[0] >= G.bbox[0] && p[0] <= G.bbox[2] && p[1] >= G.bbox[1] && p[1] <= G.bbox[3] && G.polys.some(poly => inR(p, poly[0]) && !poly.slice(1).some(h => inR(p, h)));
  const near = (p, m = .01) => !!G && p[0] >= G.bbox[0] - m && p[0] <= G.bbox[2] + m && p[1] >= G.bbox[1] - m && p[1] <= G.bbox[3] + m;
  const centroid = ring => { let x = 0, y = 0; for (const c of ring) { x += c[0]; y += c[1]; } return [x / ring.length, y / ring.length]; };
  const km = (a, b) => { const dx = (b[0] - a[0]) * 111.32 * Math.cos((a[1] + b[1]) * Math.PI / 360), dy = (b[1] - a[1]) * 110.57; return Math.hypot(dx, dy); };
  const bboxOf = cs => { let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const c of cs) { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; } return [x0, y0, x1, y1]; };
  const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2) * 111.32 * 110.57 * Math.cos((r[0]?.[1] || 52) * Math.PI / 180); };
  const polysOf = g => g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
  const linesOf = g => g?.type === "LineString" ? [g.coordinates] : g?.type === "MultiLineString" ? g.coordinates : [];
  const lineIn = g => linesOf(g).some(l => l.some(inside));
  const kmIn = g => { let s = 0; for (const l of linesOf(g)) for (let i = 1; i < l.length; i++) if (inside(l[i - 1]) && inside(l[i])) s += km(l[i - 1], l[i]); return s; };
  const fc = features => ({ type: "FeatureCollection", features });

  /* ---------- mapa: warstwy należące do prezentacji ---------- */
  const owned = { scene: { layers: [], sources: [], markers: [], stop: [] }, global: { layers: [], sources: [], markers: [], stop: [] } };
  function addSrc(id, spec, scope = "scene") { if (!map.getSource(id)) { map.addSource(id, spec); owned[scope].sources.push(id); } return map.getSource(id); }
  function addLyr(spec, before, scope = "scene") { if (map.getLayer(spec.id)) return; try { map.addLayer(spec, before && map.getLayer(before) ? before : undefined); owned[scope].layers.push(spec.id); } catch (e) { console.warn("Prezentacja:", spec.id, e.message); } }
  function pin(lngLat, html, scope = "scene") { const el = document.createElement("div"); el.className = "pz-mk"; el.innerHTML = `<div class="pz-pin">${html}</div><i class="pz-dot"></i>`;
    const m = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 7] }).setLngLat(lngLat).addTo(map); owned[scope].markers.push(m); return m; }
  const unpin = () => owned.scene.markers.splice(0).forEach(m => m.remove());
  function clear(scope) { const o = owned[scope];
    o.stop.splice(0).forEach(f => { try { f(); } catch { /* już zatrzymane */ } });
    o.markers.splice(0).forEach(m => m.remove());
    o.layers.splice(0).reverse().forEach(id => map.getLayer(id) && map.removeLayer(id));
    o.sources.splice(0).forEach(id => map.getSource(id) && map.removeSource(id)); }
  const paint = (id, p, v) => map.getLayer(id) && map.setPaintProperty(id, p, v);
  const lineFull = () => { if (!map.getLayer("pz-line")) return; map.setPaintProperty("pz-line", "line-gradient", undefined); map.setPaintProperty("pz-line", "line-color", "#e03131"); };
  /* Pętla klatek dla animacji sceny; fn zwraca false, żeby skończyć. Zatrzymywana przy zmianie sceny. */
  function frames(fn, scope = "scene") { let on = true, r = 0; const f = t => { if (!on) return; if (fn(t) === false) { on = false; return; } r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); owned[scope].stop.push(() => { on = false; cancelAnimationFrame(r); }); }
  /* Animacja od 0 do 1 w czasie ms (np. rysowanie linii, pojawianie się kropek). */
  function tween(ms, fn) { const t0 = performance.now(), L = calm ? 1 : ms; frames(now => { const p = Math.min(1, (now - t0) / L); fn(1 - Math.pow(1 - p, 2)); if (p >= 1) return false; }); }
  function idle(src, ms = 7000) { return new Promise(r => { const t0 = performance.now(); const f = () => { if (!document.body.classList.contains("pz-open")) return r(false);
    if ((map.getSource(src) && map.isSourceLoaded(src) && !map.isMoving()) || performance.now() - t0 > ms) return r(true); setTimeout(f, 150); }; setTimeout(f, 250); }); }
  function pad() { const card = ui?.card; if (app.isMobile()) return { top: 56, bottom: Math.min(innerHeight * .4, Math.max(card?.offsetHeight || 0, innerHeight * .37)) + 16, left: 20, right: 20 };
    return { top: 64, bottom: 50, left: 440, right: 60 }; }
  /* Kamera na obszar: środek obszaru w środku widocznej części mapy (nad kartą), zoom liczony w Mercatorze, przy pochyleniu nieco mniejszy. */
  const merc = ([x, y]) => [(x + 180) / 360 * 512, (1 - Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / Math.PI) / 2 * 512];
  function camFor(bounds, extra = {}) {
    const p = pad(), [[x0, y0], [x1, y1]] = bounds, a = merc([x0, y1]), b = merc([x1, y0]), Wd = map.getCanvas().clientWidth, H = map.getCanvas().clientHeight;
    const z = Math.log2(Math.min((Wd - p.left - p.right) / Math.max(1e-9, b[0] - a[0]), (H - p.top - p.bottom) / Math.max(1e-9, b[1] - a[1])));
    const tilt = (extra.pitch || 0) / 220 + Math.abs(extra.bearing || 0) / 300;
    return { center: [(x0 + x1) / 2, (y0 + y1) / 2], zoom: Math.max(2, Math.min(16, z - .08 - tilt + (extra.dz || 0))), padding: p, pitch: extra.pitch || 0, bearing: extra.bearing || 0 };
  }
  function fly(cam, ms) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.flyTo({ ...c, duration: ms, essential: true, curve: 1.3 }); }
  function ease(cam, ms, linear) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.easeTo({ ...c, duration: ms, ...(linear ? { easing: x => x } : {}), essential: true }); }
  const gBounds = () => [[G.bbox[0], G.bbox[1]], [G.bbox[2], G.bbox[3]]];
  const bnds = b => [[b[0], b[1]], [b[2], b[3]]];
  /* Powolny najazd kamery w trakcie sceny, żeby mapa żyła także wtedy, gdy nic się nie zmienia. */
  const drift = (ms, dz = .3, db = 0) => { if (!calm) map.easeTo({ zoom: map.getZoom() + dz, bearing: map.getBearing() + db, duration: ms, easing: x => x, essential: true }); };

  /* ---------- karta, plansze i sterowanie ---------- */
  const INTRO = 1300;
  let ui = null, scenes = [], cur = -1, t = 0, dur = 1, steps = [], paused = false, held = false, loading = false, raf = 0, last = 0, token = 0, saved = [], ended = false, off = 0;
  const ctlHtml = () => `<button type="button" data-pz="prev" aria-label="Poprzedni rozdział">${ic("caret-left")}</button><button type="button" data-pz="play" aria-label="${paused ? "Odtwarzaj" : "Wstrzymaj"}">${ic(paused ? "play" : "pause")}</button><button type="button" data-pz="next" aria-label="Następny rozdział">${ic("caret-right")}</button>`;
  function shell() {
    ui?.root.forEach(e => e.remove());
    const top = document.createElement("div"); top.className = "pz-top"; top.innerHTML = `<div class="pz-bars"></div><button type="button" class="pz-x">${ic("x")}Zakończ</button>`;
    const tap = document.createElement("div"); tap.className = "pz-tap"; tap.setAttribute("aria-hidden", "true");
    const intro = document.createElement("div"); intro.className = "pz-intro"; intro.setAttribute("aria-hidden", "true"); intro.innerHTML = `<div><i class="pz-ii"></i><small></small><h2></h2><p></p></div>`;
    const card = document.createElement("section"); card.className = "pz-card"; card.setAttribute("aria-label", "Prezentacja gminy"); card.setAttribute("aria-live", "polite");
    card.innerHTML = `<div class="pz-k"><i class="pz-ic"></i><span class="pz-kl"></span><span class="pz-n"></span></div><h2 class="pz-t"></h2><div class="pz-big"><b></b><small></small></div><p class="pz-tx"></p><div class="pz-chips"></div>
      <div class="pz-foot"><p class="pz-src"></p><div class="pz-ctl">${ctlHtml()}</div></div>`;
    document.body.append(tap, intro, card, top);
    ui = { root: [top, tap, intro, card], top, tap, intro, card, bars: top.querySelector(".pz-bars"), q: s => card.querySelector(s) };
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
  }
  function setPaused(v) { paused = v; ui.top.classList.toggle("pz-paused", v); const b = ui.q("[data-pz=play]"); if (b) { b.innerHTML = ic(v ? "play" : "pause"); b.setAttribute("aria-label", v ? "Odtwarzaj" : "Wstrzymaj"); } }
  function bars() { ui.bars.innerHTML = scenes.map(s => `<span><i style="background:${s.color}"></i></span>`).join(""); }
  function barFill() { if (!ui) return; [...ui.bars.children].forEach((s, i) => { s.firstChild.style.width = i < cur ? "100%" : i > cur ? "0" : Math.min(100, t / dur * 100) + "%"; }); }
  function showIntro(s) {
    const q = s2 => ui.intro.querySelector(s2);
    q(".pz-ii").style.background = s.color; q(".pz-ii").innerHTML = ic(s.icon);
    q("small").textContent = `Rozdział ${cur + 1} z ${scenes.length}`; q("h2").textContent = s.title || s.label; q("p").textContent = s === S.gmina ? (G.g.typ || "") : s.sub || "";
    ui.intro.classList.add("on"); ui.card.classList.remove("in");
  }
  function hideIntro() { if (!ui) return; ui.intro.classList.remove("on"); ui.card.classList.add("in"); }
  /* Karta: nagłówek rozdziału, tytuł, duża liczba, tekst, legenda i źródło. Podane pola zastępują poprzednie. */
  function card(o, animate = true) {
    if (!ui) return; const q = ui.q, s = scenes[cur];
    if (s) { ui.card.style.setProperty("--pz-c", s.color); q(".pz-ic").innerHTML = ic(s.icon); q(".pz-kl").textContent = o.kicker || s.label; q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; }
    const set = (sel, html) => { const el = q(sel); el.innerHTML = html; if (animate && !calm) { el.classList.remove("pz-in"); void el.offsetWidth; el.classList.add("pz-in"); } };
    if ("title" in o) set(".pz-t", esc(o.title || ""));
    if ("big" in o) { const b = q(".pz-big b"); b.dataset.n = ""; b.textContent = o.big == null ? "" : typeof o.big === "number" ? nf(0, o.dec || 0) : o.big; q(".pz-big small").textContent = o.unit || "";
      if (typeof o.big === "number") count(b, o.big, o.dec || 0, o.countMs); }
    if ("text" in o) set(".pz-tx", o.text || "");
    if ("chips" in o) q(".pz-chips").innerHTML = (o.chips || []).map((c, i) => `<span class="pz-chip" data-i="${i}"${c.ring ? ` style="color:${c.c}"` : ""}>${c.c ? `<i${c.ring ? ` class="ring"` : ""} style="background:${c.c}"></i>` : ""}${c.html || esc(c.t)}</span>`).join("");
    if ("src" in o) q(".pz-src").textContent = o.src ? "Źródło: " + o.src : "";
  }
  function chipState(i, cls = "on") { if (!ui) return; ui.card.querySelectorAll(".pz-chip").forEach(c => { const k = +c.dataset.i; c.classList.toggle("on", cls === "on" && k === i); if (cls === "upto") c.classList.toggle("dim", k > i); if (cls === "on" && k === i) c.scrollIntoView?.({ inline: "center", block: "nearest", behavior: calm ? "auto" : "smooth" }); }); }
  function count(el, to, dec, ms = 1300) { const t0 = performance.now(), my = String(++count.n); el.dataset.n = my;
    const f = now => { if (el.dataset.n !== my) return; const q = calm ? 1 : Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3); el.textContent = nf(to * e, dec); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  count.n = 0;
  const bigNow = (v, unit, dec = 0) => { if (!ui) return; const b = ui.q(".pz-big b"); ui.q(".pz-big small").textContent = unit || ""; if (typeof v === "number") count(b, v, dec, 900); else { b.dataset.n = ""; b.textContent = v ?? ""; } };
  const at = (ms, fn) => { steps.push({ at: (calm ? Math.min(ms, 50) : ms) + off, fn }); steps.sort((a, b) => a.at - b.at); };
  const setDur = ms => { dur = Math.max(dur, (calm ? Math.max(4000, ms * .8) : ms) + off); };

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
    const s = scenes[i]; off = calm ? 0 : INTRO; dur = 0; setDur(s.dur);
    if (s !== S.gmina) { lineFull(); mask(.86); } paint("pz-veil", "fill-opacity", .38); paint("pz-line-glow", "line-opacity", .22);
    card({ kicker: s.label, title: s.title || G.n, big: null, text: `<span class="pz-spin"></span>Wczytuję…`, chips: [], src: "" }, false);
    ui.q(".pz-ctl").innerHTML = ctlHtml();
    if (off) showIntro(s); else hideIntro();
    steps.push({ at: off, fn: hideIntro });
    loading = true;
    let ok = true;
    try { ok = (await s.play()) !== false; } catch (e) { console.warn("Prezentacja:", s.key, e); ok = false; }
    if (my !== token) return;
    loading = false;
    if (!ok) { clear("scene"); steps = []; const j = i + (dir < 0 ? -1 : 1); if (j >= 0 && j < scenes.length) go(j, dir); else hideIntro(); }
  }
  function restart() { ended = false; setPaused(false); mask(.86); go(0, 1); }
  function mask(op) { paint("pz-mask", "fill-opacity", op); }

  /* ---------- dane ---------- */
  let D = {};
  const yearOf = d => { if (!d) return null; const s = String(d), m = s.match(/\b(9\d{2}|1\d{3}|20[0-2]\d)\b/); if (m) return +m[1];
    const r = s.match(/\b([IVX]+)\s*w\b/); if (!r) return null; const R = { I: 1, V: 5, X: 10 }; let n = 0, p = 0; for (const ch of r[1].split("").reverse()) { const v = R[ch]; n += v < p ? -v : v; p = Math.max(p, v); }
    if (!n || n > 21) return null; return (n - 1) * 100 + (/1\s*poł|pocz/.test(s) ? 25 : /2\s*poł|koni|kon\./.test(s) ? 75 : 50); };
  const short = (s, n = 40) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 2) + "…" : s; };

  /* ---------- rozdziały ---------- */
  const S = {};
  S.gmina = { key: "gmina", label: "Gmina", icon: "map-trifold", color: "#e03131", dur: 8500, async play() {
    const g = G.g, area = g.powierzchnia, region = window.PLOTS_GMINY.report?.region?.(g) || "";
    const fit = camFor(gBounds(), { pitch: 38, bearing: -12 });
    map.jumpTo({ center: G.center, zoom: Math.max(5, (fit?.zoom || 10) - 3.2), pitch: 0, bearing: 0 });
    paint("pz-line", "line-gradient", ["step", ["line-progress"], "#e03131", .0001, "rgba(224,49,49,0)"]);
    card({ title: G.n, big: g.ludnosc || null, unit: g.ludnosc ? pl(g.ludnosc, "mieszkaniec", "mieszkańców", "mieszkańców") + (g.ludnosc_rok ? " · " + g.ludnosc_rok : "") : "",
      text: esc([g.typ, region].filter(Boolean).join(" · ")),
      chips: [area && { t: nf(area, 2) + " km²" }, area && g.ludnosc && { t: nf(g.ludnosc / area) + " os./km²" }, g.lesistosc_proc != null && { t: "lasy " + nf(g.lesistosc_proc, 1) + "%" }].filter(Boolean),
      src: "GUS (Bank Danych Lokalnych), GUGiK (PRG)" });
    fly(fit, calm ? 0 : 4200); mask(.86);
    at(-700, () => tween(2600, p => { if (p >= 1) lineFull(); else paint("pz-line", "line-gradient", ["step", ["line-progress"], "#e03131", Math.max(.0001, p), "rgba(224,49,49,0)"]); }));
  } };

  S.ludzie = { key: "ludzie", label: "Ludzie", sub: "Gdzie mieszkają i w jakim są wieku", icon: "users-three", color: "#f76707", dur: 12500, async play() {
    ease(camFor(gBounds()), 900);
    const tk = token; await idle("pz-spis"); if (tk !== token || !ui) return false;
    const by = new Map();
    for (const f of map.querySourceFeatures("pz-spis", { sourceLayer: "spis" })) { const p = f.properties; let e = by.get(p.id); if (!e) by.set(p.id, e = { p, parts: [], keys: new Set() });
      for (const poly of polysOf(f.geometry)) { const key = poly[0].length + ":" + poly[0][0].join(); if (!e.keys.has(key)) { e.keys.add(key); e.parts.push(poly); } } }
    const rows = [...by.values()].filter(e => e.parts.some(q => inside(centroid(q[0]))));
    const lud = rows.reduce((a, e) => a + (+e.p.lud || 0), 0); if (!lud) return false;
    // każda kropka to kilka osób w losowym miejscu swojego obwodu spisowego, kolor to grupa wieku
    const unit = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(u => lud / u <= 8000) || 1000;
    // budynki z modułu odległości: kropki stają przy domach, a nie na polach i w lasach
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel, homes = new Map();
    if (cfg?.tiles && M) { const [x0, y0, x1, y1] = G.bbox, o = cfg.origin, T = cfg.tile, keys = [];
      for (let x = Math.floor((x0 - o[0]) / T); x <= Math.floor((x1 - o[0]) / T); x++) for (let y = Math.floor((y0 - o[1]) / T); y <= Math.floor((y1 - o[1]) / T); y++) if (cfg.tiles[x + "_" + y]) keys.push(x + "_" + y);
      const bufs = await Promise.all(keys.map(k => bin(`p/${k}.bin`))); if (tk !== token || !ui) return false;
      const grid = new Map(), cell = .02, gk = (x, y) => Math.floor(x / cell) + ":" + Math.floor(y / cell);
      rows.forEach(e => { e.bb = bboxOf(e.parts.flatMap(q => q[0])); for (let x = Math.floor(e.bb[0] / cell); x <= Math.floor(e.bb[2] / cell); x++) for (let y = Math.floor(e.bb[1] / cell); y <= Math.floor(e.bb[3] / cell); y++) { const k = x + ":" + y; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); } });
      keys.forEach((k, i) => { if (!bufs[i]) return; let B; try { B = M.parseBuildings(bufs[i], k, cfg); } catch { return; }
        for (let j = 0; j < B.n; j++) { const q = B.point(j), c = [q.lon, q.lat]; if (c[0] < x0 || c[0] > x1 || c[1] < y0 || c[1] > y1) continue;
          const e = (grid.get(gk(c[0], c[1])) || []).find(e => c[0] >= e.bb[0] && c[0] <= e.bb[2] && c[1] >= e.bb[1] && c[1] <= e.bb[3] && e.parts.some(pp => inR(c, pp[0])));
          if (e) { if (!homes.has(e)) homes.set(e, []); homes.get(e).push(c); } } }); }
    const pts = []; let kids = 0, sen = 0;
    const jit = () => (Math.random() - .5) * .00035;
    for (const e of rows) { const p = e.p, L = +p.lud || 0; if (!L) continue;
      const pd = Math.max(0, +p.p_dzieci || 0) / 100, ps = Math.max(0, +p.p_senior || 0) / 100; kids += L * pd; sen += L * ps;
      const n = Math.floor(L / unit + Math.random()); if (!n) continue;
      const hs = homes.get(e);
      if (hs?.length) { for (let k = 0; k < n; k++) { const h = hs[Math.floor(Math.random() * hs.length)], c = [h[0] + jit(), h[1] + jit() * .65], r = Math.random();
        pts.push({ type: "Feature", geometry: { type: "Point", coordinates: c }, properties: { a: r < pd ? 0 : r < pd + ps ? 2 : 1, o: Math.random() } }); } continue; }
      const areas = e.parts.map(q => ringArea(q[0])), A = areas.reduce((a, b) => a + b, 0) || 1;
      e.parts.forEach((q, i) => { let k = Math.round(n * areas[i] / A), tries = 0; const b = bboxOf(q[0]);
        while (k > 0 && tries++ < k * 40 + 40) { const c = [b[0] + Math.random() * (b[2] - b[0]), b[1] + Math.random() * (b[3] - b[1])];
          if (!inR(c, q[0]) || q.slice(1).some(h => inR(c, h)) || !inside(c)) continue; const r = Math.random();
          pts.push({ type: "Feature", geometry: { type: "Point", coordinates: c }, properties: { a: r < pd ? 0 : r < pd + ps ? 2 : 1, o: Math.random() } }); k--; } }); }
    if (!pts.length) return false;
    const AC = ["#0ca678", "#4c6ef5", "#f76707"];
    addSrc("pz-dots", { type: "geojson", data: fc(pts) });
    addLyr({ id: "pz-dots", type: "circle", source: "pz-dots", paint: { "circle-color": ["match", ["get", "a"], 0, AC[0], 2, AC[2], AC[1]],
      "circle-radius": ["interpolate", ["exponential", 1.6], ["zoom"], 8, 1.3, 11, 2.1, 13, 3.3, 16, 6], "circle-opacity": 0, "circle-stroke-width": 0 } }, "pz-mask");
    const big = rows.filter(r => +r.p.lud >= 500), top = (big.length ? big : rows).reduce((a, r) => (+r.p.gest || 0) > (+a.p.gest || 0) ? r : a);
    card({ title: "Gdzie mieszkają ludzie", big: lud, unit: "osób w spisie 2021",
      text: `Każda kropka to <b>${unit === 1 ? "jedna osoba" : cnt(unit, "osoba", "osoby", "osób")}</b>, przy losowym budynku w swoim obwodzie spisowym. Kolor to grupa wieku.`,
      chips: [{ c: AC[0], t: `dzieci i młodzież ${nf(kids / lud * 100)}%` }, { c: AC[1], t: `wiek produkcyjny ${nf((lud - kids - sen) / lud * 100)}%` }, { c: AC[2], t: `wiek emerytalny ${nf(sen / lud * 100)}%` }],
      src: "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe), GUGiK (budynki BDOT10k)" });
    at(0, () => tween(3200, p => paint("pz-dots", "circle-opacity", ["case", ["<", ["get", "o"], p * 1.01], .88, 0])));
    at(400, () => drift(11000, .35, 0));
    const only = (a, i) => () => { chipState(i); paint("pz-dots", "circle-opacity", ["match", ["get", "a"], a, .95, .1]); };
    at(4600, only(0, 0)); at(6800, only(2, 2));
    at(9000, () => { chipState(-1); paint("pz-dots", "circle-opacity", .88); const c = centroid(top.parts[0][0]); if (inside(c)) pin(c, `${nf(+top.p.gest)} os./km² <small>najgęściej</small>`); });
  } };

  const SV = [["szkola", "#3b5bdb", ["szkoła podstawowa", "szkoły podstawowe", "szkół podstawowych"]], ["przedszkole", "#ae3ec9", ["przedszkole", "przedszkola", "przedszkoli"]],
    ["poz", "#e03131", ["przychodnia POZ", "przychodnie POZ", "przychodni POZ"]], ["apteka", "#2f9e44", ["apteka", "apteki", "aptek"]],
    ["biblioteka", "#f08c00", ["biblioteka publiczna", "biblioteki publiczne", "bibliotek publicznych"]], ["any_locker", "#495057", ["automat paczkowy", "automaty paczkowe", "automatów paczkowych"]]];
  S.uslugi = { key: "uslugi", label: "Usługi", sub: "Szkoły, lekarze, apteki, paczkomaty", icon: "storefront", color: "#3b5bdb", dur: 11000, async play() {
    ease(camFor(gBounds()), 900);
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel; if (!cfg || !M) return false;
    const [x0, y0, x1, y1] = G.bbox, o = cfg.origin, T = cfg.tile, keys = [];
    for (let x = Math.floor((x0 - o[0]) / T); x <= Math.floor((x1 - o[0]) / T); x++) for (let y = Math.floor((y0 - o[1]) / T); y <= Math.floor((y1 - o[1]) / T); y++) keys.push(x + "_" + y);
    const tk = token;
    const res = await Promise.all(SV.map(async ([id]) => { const n = cfg.networks.find(v => v.id === id); if (!n) return [];
      const out = [];
      if (n.ptiles) { for (const k of keys) { const e = n.ptiles[k]; if (!e) continue; const b = await bin(`poi/${id}/t/${k}.bin`); if (b) try { out.push(...M.parsePoi(b, e[1])); } catch { /* uszkodzony kafel */ } } }
      else { const b = await bin(`poi/${id}/all.bin`); if (b) try { out.push(...M.parsePoi(b)); } catch { /* uszkodzony plik */ } }
      return out.filter(p => inside([p.lon, p.lat])); }));
    if (tk !== token || !ui) return false;
    const total = res.reduce((a, r) => a + r.length, 0); if (!total) return false;
    addSrc("pz-sv", { type: "geojson", data: fc(res.flatMap((r, c) => r.map(p => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { c } })))) });
    const col = ["match", ["get", "c"], ...SV.flatMap(([, c], i) => [i, c]), "#888"];
    addLyr({ id: "pz-sv", type: "circle", source: "pz-sv", paint: { "circle-color": col, "circle-radius": W(3.5, 7), "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-opacity": 0, "circle-stroke-opacity": 0,
      "circle-radius-transition": { duration: 400 } } }, "pz-mask");
    const lud = G.g.ludnosc;
    card({ title: "Codzienne sprawy", big: total, unit: "miejsc w granicach gminy", text: "Szkoły, przedszkola, przychodnie, apteki, biblioteki i automaty paczkowe.",
      chips: SV.map(([, c, f], i) => ({ c, t: res[i].length ? cnt(res[i].length, ...f) : "brak: " + f[2] })),
      src: "rejestry szkół i bibliotek, NFZ (RPWDL), Rejestr Aptek, operatorzy automatów paczkowych" });
    const per = 1350;
    SV.forEach(([, c, f], i) => at(300 + i * per, () => {
      if (!res[i].length) return; chipState(i);
      const op = ["case", ["<=", ["get", "c"], i], 1, 0]; paint("pz-sv", "circle-opacity", op); paint("pz-sv", "circle-stroke-opacity", op);
      paint("pz-sv", "circle-radius", ["case", ["==", ["get", "c"], i], W(6, 11), W(3, 6)]);
      bigNow(res[i].length, pl(res[i].length, ...f)); if (ui) ui.q(".pz-tx").innerHTML = lud ? `Jedna na <b>${nf(lud / res[i].length)}</b> mieszkańców.` : "";
    }));
    at(300 + SV.length * per, () => { chipState(-1); paint("pz-sv", "circle-radius", W(3.5, 7)); bigNow(total, "miejsc w granicach gminy"); if (ui) ui.q(".pz-tx").textContent = "Szkoły, przedszkola, przychodnie, apteki, biblioteki i automaty paczkowe."; });
    setDur(300 + SV.length * per + 2600);
  } };

  const PRICE = [[0, "#fff2bc", "< 5 tys."], [5000, "#fed381", "5–8 tys."], [8000, "#fda85b", "8–11 tys."], [11000, "#ef6c45", "11–14 tys."], [14000, "#b93338", "≥ 14 tys. zł/m²"]];
  S.ceny = { key: "ceny", label: "Mieszkania", sub: "Ile kosztuje metr kwadratowy", icon: "house-line", color: "#d9480f", dur: 10500, async play() {
    ease(camFor(gBounds()), 900);
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel; if (!cfg?.price || !M) return false;
    let cells = [];
    for (const key of ["g1", "g5"]) { const b = await bin(`price/${key}.bin`); if (!b) continue;
      const all = M.parsePrices(b, cfg.price.grids[key], cfg.price.origin, cfg.price.min_n);
      cells = key === "g1" ? all.filter(c => [[c.x + c.dx / 2, c.y + c.dy / 2], [c.x, c.y], [c.x + c.dx, c.y], [c.x, c.y + c.dy], [c.x + c.dx, c.y + c.dy]].some(inside))
        : all.filter(c => inside([c.x + c.dx / 2, c.y + c.dy / 2]) || (G.center[0] >= c.x && G.center[0] < c.x + c.dx && G.center[1] >= c.y && G.center[1] < c.y + c.dy));
      if (cells.length) break; }
    if (!ui || !cells.length) return false;
    cells.sort((a, b) => a.median - b.median);
    const tx = cells.reduce((a, c) => a + c.count, 0), mean = cells.reduce((a, c) => a + c.median * c.count, 0) / tx;
    addSrc("pz-rcn", { type: "geojson", data: fc(cells.map((c, i) => ({ type: "Feature", properties: { m: c.median, o: (i + .5) / cells.length, l: nf(c.median / 1000, 1) },
      geometry: { type: "Polygon", coordinates: [[[c.x, c.y], [c.x + c.dx, c.y], [c.x + c.dx, c.y + c.dy], [c.x, c.y + c.dy], [c.x, c.y]]] } }))) });
    const step = ["step", ["get", "m"], PRICE[0][1]]; PRICE.slice(1).forEach(([v, c]) => step.push(v, c));
    addLyr({ id: "pz-rcn", type: "fill", source: "pz-rcn", paint: { "fill-color": step, "fill-opacity": 0 } }, "pz-mask");
    addLyr({ id: "pz-rcn-l", type: "line", source: "pz-rcn", paint: { "line-color": "#fff", "line-width": 1.5, "line-opacity": 0 } }, "pz-mask");
    addLyr({ id: "pz-rcn-t", type: "symbol", source: "pz-rcn", layout: { "text-field": ["get", "l"], "text-size": ["interpolate", ["linear"], ["zoom"], 9, 10, 13, 14], "text-font": ["Noto Sans Bold"] },
      paint: { "text-color": "#3b0d0c", "text-halo-color": "rgba(255,255,255,.85)", "text-halo-width": 1.4, "text-opacity": 0 } }, "pz-mask");
    const PLm = cfg.price.median_pl || 8968, d = mean / PLm - 1, per = cfg.price.period || [];
    const yr = s => String(s || "").slice(0, 7).split("-").reverse().join(".");
    card({ title: "Ceny mieszkań", big: Math.round(mean / 10) * 10, unit: "zł/m² średnio",
      text: `Mediany cen z ${cnt(tx, "transakcji", "transakcji", "transakcji")} mieszkaniami (${yr(per[0])}–${yr(per[1])}), w kwadratach ok. 1 km, w tysiącach zł/m². ${Math.abs(d) < .03 ? "Tyle co mediana Polski" : `O <b>${nf(Math.abs(d) * 100)}%</b> ${d > 0 ? "drożej" : "taniej"} niż mediana Polski`} (${nf(PLm)} zł/m²).`,
      chips: PRICE.map(([, c, t]) => ({ c, t })), src: "GUGiK, Rejestr Cen Nieruchomości (opendata.geoportal.gov.pl), obliczenia własne" });
    at(0, () => tween(2600, p => { const o = ["case", ["<", ["get", "o"], p * 1.01], 1, 0]; paint("pz-rcn", "fill-opacity", ["*", .72, o]); paint("pz-rcn-l", "line-opacity", o); paint("pz-rcn-t", "text-opacity", o); }));
    const ctr = c => [c.x + c.dx / 2, c.y + c.dy / 2], mid = cells.filter(c => inside(ctr(c)));
    if (mid.length >= 3) {
      const lo = mid[0], hi = mid.at(-1);
      at(4200, () => { pin(ctr(hi), `${nf(hi.median)} zł/m² <small>najdrożej</small>`); });
      at(6600, () => { unpin(); pin(ctr(lo), `${nf(lo.median)} zł/m² <small>najtaniej</small>`); });
      at(9200, unpin);
    }
    at(500, () => drift(9500, .25, 0));
  } };

  S.tram = { key: "tram", label: "Tramwaje i trolejbusy", sub: "Sieć komunikacji szynowej i trakcyjnej", icon: "train", color: "#c2255c", dur: 9500, async play() {
    const d = await cached("data/granice/tramwaje.geojson");
    const fs = (d?.features || []).filter(f => f.properties.g === G.n && lineIn(f.geometry));
    if (!ui || !fs.length) return false;
    const len = k => fs.filter(f => f.properties.k === k).reduce((a, f) => a + (+f.properties.l || 0), 0), tr = len("t"), tb = len("tb");
    addSrc("pz-tram", { type: "geojson", lineMetrics: true, data: fc(fs) });
    const C = { t: "#c2255c", tb: "#1c7ed6" };
    for (const k of ["t", "tb"]) {
      addLyr({ id: "pz-tram-g-" + k, type: "line", source: "pz-tram", filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C[k], "line-width": W(6, 14), "line-blur": 6, "line-opacity": 0 } }, "pz-mask");
      addLyr({ id: "pz-tram-" + k, type: "line", source: "pz-tram", filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": W(2.2, 5), "line-gradient": ["step", ["line-progress"], C[k], .0001, "rgba(0,0,0,0)"] } }, "pz-mask");
    }
    let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const f of fs) for (const l of linesOf(f.geometry)) { const b = bboxOf(l); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    ease(camFor([[x0, y0], [x1, y1]], { pitch: 30, bearing: -8 }), 1500);
    card({ title: tr ? "Sieć tramwajowa" : "Sieć trolejbusowa", big: Math.round(tr || tb), unit: tr ? "km torów tramwajowych" : "km sieci trolejbusowej",
      text: (tr && tb ? `Do tego <b>${nf(tb)} km</b> sieci trolejbusowej. ` : "") + "Długość liczona po torach i przewodach, więc odcinek dwutorowy liczy się podwójnie.",
      chips: [tr && { c: C.t, t: "tramwaj" }, tb && { c: C.tb, t: "trolejbus" }].filter(Boolean), src: "© OpenStreetMap (stan 2026), obliczenia własne" });
    at(0, () => tween(3600, p => { for (const k of ["t", "tb"]) { if (p >= 1) { paint("pz-tram-" + k, "line-gradient", undefined); paint("pz-tram-" + k, "line-color", C[k]); }
      else paint("pz-tram-" + k, "line-gradient", ["step", ["line-progress"], C[k], Math.max(.0001, p), "rgba(0,0,0,0)"]); paint("pz-tram-g-" + k, "line-opacity", .35 * p); } }));
    at(3800, () => drift(5500, .2, 14));
  } };

  const OCH = { PN: ["park narodowy", "#2b8a3e"], PK: ["park krajobrazowy", "#74b816"], Rez: ["rezerwat", "#087f5b"], "N2k SOO": ["Natura 2000, siedliska", "#1971c2"], "N2k OSO": ["Natura 2000, ptaki", "#4dabf7"],
    UE: ["użytek ekologiczny", "#f08c00"], OchK: ["obszar chronionego krajobrazu", "#a9e34b"], ZPK: ["zespół przyrodniczo-krajobrazowy", "#94d82d"] };
  S.przyroda = { key: "przyroda", label: "Przyroda", sub: "Lasy, wysokości i obszary chronione", icon: "tree", color: "#2f9e44", dur: 15500, async play() {
    const o = D.fun?.g?.[G.k] || {}, g = G.g;
    if (map.getSource("openmaptiles")) addLyr({ id: "pz-las", type: "fill", source: "openmaptiles", "source-layer": "landcover", filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": "#2f9e44", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 1200 } } }, "pz-mask");
    const pom = (D.pomniki?.features || []).filter(f => String(f.properties.i || "").startsWith(G.k));
    if (pom.length) { addSrc("pz-pom", { type: "geojson", data: fc(pom) });
      addLyr({ id: "pz-pom", type: "circle", source: "pz-pom", paint: { "circle-color": "#2b8a3e", "circle-radius": W(3, 7), "circle-stroke-color": "#fff", "circle-stroke-width": 1.5,
        "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 600 }, "circle-stroke-opacity-transition": { duration: 600 } } }); }
    // obszary chronione zależne od wód (rejestr z planów Wód Polskich), bez pomników przyrody i stanowisk
    const och = await cached("data/wody/chronione.geojson"); if (!ui) return false;
    const chr = (och?.features || []).filter(f => { if (!OCH[f.properties.t]) return false; const polys = polysOf(f.geometry); if (!polys.length) return false;
      const b = bboxOf(polys.flatMap(p => p[0])); if (b[2] < G.bbox[0] || b[0] > G.bbox[2] || b[3] < G.bbox[1] || b[1] > G.bbox[3]) return false;
      return polys.some(p => p[0].some((c, i) => i % 3 === 0 && inside(c))) || G.polys.some(gp => gp[0].some((c, i) => i % 7 === 0 && polys.some(p => inR(c, p[0])))); });
    const types = [...new Set(chr.map(f => f.properties.t))].sort((a, b) => Object.keys(OCH).indexOf(a) - Object.keys(OCH).indexOf(b));
    if (chr.length) { addSrc("pz-och", { type: "geojson", data: fc(chr) });
      const oc = ["match", ["get", "t"], ...Object.entries(OCH).flatMap(([k, v]) => [k, v[1]]), "#868e96"];
      addLyr({ id: "pz-och", type: "fill", source: "pz-och", paint: { "fill-color": oc, "fill-opacity": 0, "fill-opacity-transition": { duration: 900 } } }, "pz-mask");
      addLyr({ id: "pz-och-l", type: "line", source: "pz-och", paint: { "line-color": oc, "line-width": 2, "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-mask"); }
    const hasH = Number.isFinite(o.hmax) && o.cmax && o.cmin;
    if (!hasH && g.lesistosc_proc == null && !pom.length && !chr.length) return false;
    const SP = { SO: "sosna", DB: "dąb", BK: "buk", JD: "jodła", "ŚW": "świerk", OL: "olsza", BRZ: "brzoza", JS: "jesion", GB: "grab", MD: "modrzew" };
    const chips = [hasH && { t: `najwyżej ${nf(o.hmax, 1)} m n.p.m.`, c: "#8c6d31" }, hasH && { t: `najniżej ${nf(o.hmin, 1)} m`, c: "#5aa9c9" },
      pom.length && { t: cnt(pom.length, "pomnik przyrody", "pomniki przyrody", "pomników przyrody"), c: "#2b8a3e" }, o.ls && { t: `w lasach państwowych najwięcej: ${SP[o.ls] || o.ls}` }].filter(Boolean);
    card({ title: "Przyroda", big: g.lesistosc_proc ?? null, dec: 1, unit: g.lesistosc_proc != null ? "% powierzchni to lasy" : "",
      text: hasH ? `Różnica wysokości w gminie to <b>${nf(o.hmax - o.hmin)} m</b>. Lecimy od najniższego do najwyższego punktu.` : "Lasy w gminie zaznaczone na zielono.",
      chips, src: "GUS (lesistość), GUGiK (NMT), Bank Danych o Lasach, GDOŚ (pomniki przyrody), OpenStreetMap (lasy na mapie)" });
    ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1400);
    at(-400, () => paint("pz-las", "fill-opacity", .5));
    const zz = () => Math.min(14, (camFor(gBounds())?.zoom || 11) + 2.2);
    if (hasH) {
      at(2200, () => { chipState(1); pin(o.cmin, `${ic("caret-down")} ${nf(o.hmin, 1)} m <small>najniżej</small>`); fly({ center: o.cmin, zoom: zz(), pitch: 50, bearing: -25 }, 2600); });
      at(5800, () => { chipState(0); pin(o.cmax, `${ic("mountains")} ${nf(o.hmax, 1)} m <small>najwyżej</small>`); fly({ center: o.cmax, zoom: zz(), pitch: 55, bearing: 25 }, 3000); });
    }
    const t3 = hasH ? 9600 : 2600;
    at(t3, () => { chipState(-1); unpin(); ease(camFor(gBounds(), { pitch: 20, bearing: 0 }), 1800); paint("pz-pom", "circle-opacity", 1); paint("pz-pom", "circle-stroke-opacity", 1);
      if (!chr.length) return; paint("pz-las", "fill-opacity", .18); paint("pz-och", "fill-opacity", .45); paint("pz-och-l", "line-opacity", .9);
      card({ kicker: "Przyroda · ochrona", title: "Obszary chronione zależne od wód", big: chr.length, unit: pl(chr.length, "obszar", "obszary", "obszarów"),
        text: "Tereny, których przyroda zależy od wód: plany gospodarowania wodami chronią je przed osuszaniem i zanieczyszczeniem.",
        chips: types.map(k => ({ c: OCH[k][1], t: OCH[k][0] })).concat(pom.length ? [{ c: "#2b8a3e", t: cnt(pom.length, "pomnik przyrody", "pomniki przyrody", "pomników przyrody") }] : []),
        src: "Wody Polskie, rejestr obszarów chronionych (plany gospodarowania wodami), GDOŚ (pomniki przyrody)" }); });
    setDur(t3 + (chr.length ? 5600 : 3000));
  } };

  S.historia = { key: "historia", label: "Historia", sub: "Zabory i zabytki", icon: "scroll", color: "#a61e4d", dur: 14000, async play() {
    const zb = D.zabory?.gminy?.[G.k], NAME = { pru: ["Cesarstwa Niemieckiego (Prusy)", "#5c7cfa", "Cesarstwo Niemieckie"], ros: ["Imperium Rosyjskiego", "#e03131", "Imperium Rosyjskie"], aus: ["Austro-Węgier", "#f59f00", "Austro-Węgry"] };
    const zab = (D.dz?.gminy?.[G.k]?.z || []).filter(z => Array.isArray(z.c)).map(z => ({ ...z, y: yearOf(z.d) })).filter(z => z.y).sort((a, b) => a.y - b.y).slice(0, 14);
    const zn = D.dz?.gminy?.[G.k]?.zn;
    if (!zb && zab.length < 2) return false;
    let tt = 0; dur = 0;
    if (zb && D.zabory?.obszary) {
      addSrc("pz-zab", { type: "geojson", data: D.zabory.obszary }); addSrc("pz-zab-g", { type: "geojson", data: D.zabory.granice });
      addLyr({ id: "pz-zab", type: "fill", source: "pz-zab", paint: { "fill-color": ["match", ["get", "z"], "pru", NAME.pru[1], "ros", NAME.ros[1], NAME.aus[1]], "fill-opacity": 0, "fill-opacity-transition": { duration: 900 } } }, "pz-line-glow");
      addLyr({ id: "pz-zab-g", type: "line", source: "pz-zab-g", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#343a40", "line-width": 2, "line-dasharray": [2, 1.5], "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-line-glow");
      const [z, pct, ii] = zb, nm = NAME[z] || [z, "#868e96"];
      card({ title: "Historia", big: "1914", unit: "", text: `W 1914 r. ${pct >= 99 ? "cały teren gminy" : nf(pct) + "% terenu gminy"} leżał w granicach <b>${nm[0]}</b>. ${ii ? "Po I wojnie światowej znalazł się w odrodzonej Polsce." : "W dwudziestoleciu międzywojennym był poza granicami Polski."}`,
        chips: Object.values(NAME).map(([, c, t]) => ({ c, t })), src: "OpenHistoricalMap (granice 1914)" });
      ui.card.querySelectorAll(".pz-chip").forEach((c, i) => c.classList.toggle("on", Object.keys(NAME)[i] === z));
      mask(.35); const c = camFor(gBounds()); fly({ center: G.center, zoom: Math.max(5.2, (c?.zoom || 10) - 3.4), pitch: 0, bearing: 0 }, 2600);
      at(-300, () => { paint("pz-zab", "fill-opacity", .28); paint("pz-zab-g", "line-opacity", .9); });
      at(4200, () => { paint("pz-zab", "fill-opacity", 0); paint("pz-zab-g", "line-opacity", 0); mask(.86); });
      tt = 4400;
    }
    if (zab.length >= 2) {
      const fs = zab.map((z, i) => ({ type: "Feature", geometry: { type: "Point", coordinates: z.c }, properties: { o: i } }));
      addSrc("pz-zbt", { type: "geojson", data: fc(fs) });
      addLyr({ id: "pz-zbt", type: "circle", source: "pz-zbt", filter: ["<", ["get", "o"], 0], paint: { "circle-color": "#a61e4d", "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 5, 15, 9], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
      const b = bboxOf(zab.map(z => z.c)), e = Math.max(.004, (b[2] - b[0]) * .15);
      const go1 = () => { ease(camFor([[b[0] - e, b[1] - e], [b[2] + e, b[3] + e]], { pitch: 40, bearing: -10 }), 1800);
        card({ title: "Zabytki w kolejności lat", big: String(zab[0].d), unit: "", text: zn ? `W rejestrze zabytków gminy jest ${cnt(zn, "obiekt", "obiekty", "obiektów")}. Na mapie te z ustaloną datą i położeniem.` : "Zabytki z rejestru w kolejności powstania.", chips: [], src: "Narodowy Instytut Dziedzictwa (rejestr zabytków)" }); };
      if (tt) at(tt + 100, go1); else go1();
      const per = Math.max(450, Math.min(900, (14000 - tt - 2200) / zab.length));
      zab.forEach((z, i) => at(tt + 1500 + i * per, () => {
        map.setFilter("pz-zbt", ["<=", ["get", "o"], i]); unpin();
        pin(z.c, `${esc(short(z.n || "zabytek"))} <small>${esc(z.d)}</small>`);
        if (ui) { const bb = ui.q(".pz-big b"); bb.dataset.n = ""; bb.textContent = String(z.d).replace(/\s*r\.$/, ""); } }));
      setDur(tt + 1500 + zab.length * per + 1800);
    } else setDur(Math.max(5500, tt + 800));
  } };

  S.energia = { key: "energia", label: "Sieć energetyczna", sub: "Linie wysokiego napięcia i stacje", icon: "lightning", color: "#c92a2a", dur: 9500, async play() {
    ease(camFor(gBounds(), { pitch: 35, bearing: 10 }), 1500);
    // granica gminy grafitowa, żeby nie myliła się z czerwonymi liniami
    paint("pz-line", "line-color", "#343a40"); paint("pz-line-glow", "line-opacity", 0);
    const kvc = ["case", [">=", ["get", "kv"], 380], "#5c0a0a", [">=", ["get", "kv"], 220], "#8f1414", "#b51f1f"];
    addLyr({ id: "pz-wn-glow", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ff2d2d", "line-width": W(8, 18), "line-blur": 7, "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-mask");
    addLyr({ id: "pz-wn", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": kvc, "line-width": W(2.4, 5.5), "line-opacity": 0, "line-opacity-transition": { duration: 700 } } }, "pz-mask");
    addLyr({ id: "pz-wn-flow", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-color": "#ff4d4d", "line-width": W(1.4, 3), "line-opacity": 0, "line-dasharray": [0, 4, 3] } }, "pz-mask");
    addLyr({ id: "pz-gpz", type: "circle", source: "pz-en", "source-layer": "gpz", paint: { "circle-color": "#fff", "circle-radius": W(4.5, 9), "circle-stroke-color": "#c92a2a", "circle-stroke-width": 3, "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 500 }, "circle-stroke-opacity-transition": { duration: 500 } } }, "pz-mask");
    const tk = token; await idle("pz-en"); if (tk !== token || !ui) return false;
    let lenKm = 0; const segSeen = new Set(), kvs = new Set(), gpz = new Set();
    for (const f of map.querySourceFeatures("pz-en", { sourceLayer: "wn" })) for (const ln of linesOf(f.geometry)) for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], b = ln[i]; if (!inside(a) || !inside(b)) continue;
      const key = [a, b].map(p => p.map(v => v.toFixed(5)).join()).sort().join("|"); if (segSeen.has(key)) continue; segSeen.add(key); lenKm += km(a, b); kvs.add(f.properties.kv); }
    for (const f of map.querySourceFeatures("pz-en", { sourceLayer: "gpz" })) { const g = f.geometry; const p = g.type === "Point" ? g.coordinates : g.type === "Polygon" ? centroid(g.coordinates[0]) : null; if (p && inside(p)) gpz.add(p.map(v => v.toFixed(4)).join()); }
    const kvl = [...kvs].filter(Boolean).sort((a, b) => a - b);
    card({ title: "Sieć energetyczna", big: lenKm >= .5 ? Math.round(lenKm) : null, unit: lenKm >= .5 ? "km linii wysokiego napięcia (około)" : "",
      text: lenKm >= .5 ? `Przez gminę biegną linie ${kvl.map(v => v + " kV").join(", ")}${gpz.size ? `, a prąd rozdziela ${cnt(gpz.size, "stacja GPZ", "stacje GPZ", "stacji GPZ")}` : ""}.`
        : gpz.size ? `W gminie ${gpz.size === 1 ? "jest" : "są"} ${cnt(gpz.size, "stacja GPZ", "stacje GPZ", "stacji GPZ")}.` : "Przez gminę nie biegną linie wysokiego napięcia. Na mapie widać sieć w okolicy.",
      chips: kvl.map(v => ({ c: v >= 380 ? "#5c0a0a" : v >= 220 ? "#8f1414" : "#b51f1f", t: v + " kV" })).concat(gpz.size ? [{ c: "#c92a2a", ring: true, t: cnt(gpz.size, "stacja GPZ", "stacje GPZ", "stacji GPZ") }] : []),
      src: "OpenStreetMap (linie i stacje, stan 2023)" });
    at(0, () => { paint("pz-wn", "line-opacity", .95); paint("pz-wn-glow", "line-opacity", .3); });
    at(700, () => { if (calm) return; paint("pz-wn-flow", "line-opacity", 1);
      const seq = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0], [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]];
      let k = -1, tPrev = 0; frames(now => { if (now - tPrev < 55) return; tPrev = now; k = (k + 1) % seq.length; paint("pz-wn-flow", "line-dasharray", seq[k]); }); });
    at(1600, () => { paint("pz-gpz", "circle-opacity", 1); paint("pz-gpz", "circle-stroke-opacity", 1); });
    at(2000, () => drift(7000, .15, 12));
  } };

  S.oze = { key: "oze", label: "Odnawialne źródła energii", sub: "Wiatraki, farmy słoneczne, biogazownie i duzi odbiorcy", icon: "wind", color: "#1971c2", dur: 14000, async play() {
    ease(camFor(gBounds(), { pitch: 30, bearing: -6 }), 1500);
    addSrc("pz-oze", { type: "vector", tiles: [BASE + "/tiles/oze/{z}/{x}/{y}.pbf"], minzoom: 7, maxzoom: 14, attribution: "GUGiK (BDOT10k)" });
    const [wp, en] = await Promise.all([cached("data/energia/wiatr_pozwolenia.geojson"), cached(`data/energia/${G.k.slice(0, 2)}.json`)]);
    const e = en?.gminy?.[G.k] || {};
    const poz = (wp?.features || []).filter(f => !f.properties.u && inside(f.geometry.coordinates));
    if (poz.length) addSrc("pz-wpoz", { type: "geojson", data: fc(poz) });
    const L = [["turbiny", "#1565c0"], ["wpoz", "#1565c0"], ["turbiny_plan", "#91a7ff"], ["pv", "#f59f00"], ["biogaz", "#2f9e44"], ["woda", "#0c8599"], ["odb", "#495057"]];
    for (const [l, c] of L) addLyr({ id: "pz-o-" + l, type: "circle", source: l === "wpoz" ? "pz-wpoz" : l === "odb" ? "pz-oze" : "pz-en", ...(l === "wpoz" ? {} : { "source-layer": l }),
      paint: { "circle-color": l === "wpoz" ? "#fff" : c, "circle-radius": l === "wpoz" ? W(6, 12) : W(4, 8), "circle-stroke-color": l === "wpoz" ? c : "#fff", "circle-stroke-width": l === "wpoz" ? 3 : 1.6,
        "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 500 }, "circle-stroke-opacity-transition": { duration: 500 }, "circle-radius-transition": { duration: 400 } } }, "pz-mask");
    const tk = token; await Promise.all([idle("pz-en"), idle("pz-oze")]); if (tk !== token || !ui) return false;
    const n = { wpoz: poz.length };
    for (const [l] of L) { if (l === "wpoz") continue; const s = new Set(); for (const f of map.querySourceFeatures(l === "odb" ? "pz-oze" : "pz-en", { sourceLayer: l })) { const g = f.geometry;
      const p = g.type === "Point" ? g.coordinates : g.type === "Polygon" ? centroid(g.coordinates[0]) : null; if (p && inside(p)) s.add(p.map(v => v.toFixed(4)).join()); } n[l] = s.size; }
    const pozT = poz.reduce((a, f) => a + (f.properties.n || 0), 0), yrs = poz.map(f => +String(f.properties.d).slice(0, 4)).filter(Boolean);
    const odbTop = Object.entries(e.odb || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const groups = [
      (n.turbiny || n.wpoz || n.turbiny_plan) && { ls: ["turbiny", "wpoz", "turbiny_plan"], title: "Wiatraki", big: n.turbiny + pozT || n.turbiny || n.wpoz, unit: n.turbiny + pozT ? pl(n.turbiny + pozT, "turbina wiatrowa", "turbiny wiatrowe", "turbin wiatrowych") + (pozT ? " (działające i z pozwoleniem)" : "") : pl(n.wpoz, "pozwolenie na budowę", "pozwolenia na budowę", "pozwoleń na budowę"),
        text: [n.turbiny && `${cnt(n.turbiny, "turbina działa", "turbiny działają", "turbin działa")} według rejestru URE`, n.wpoz && `${cnt(n.wpoz, "pozwolenie", "pozwolenia", "pozwoleń")} na budowę ${pozT ? `(${cnt(pozT, "turbina", "turbiny", "turbin")})` : "farm wiatrowych"} wydane ${Math.min(...yrs) === Math.max(...yrs) ? `w ${yrs[0]} roku` : `w latach ${Math.min(...yrs)}–${Math.max(...yrs)}`}`, n.turbiny_plan && `${cnt(n.turbiny_plan, "planowana turbina", "planowane turbiny", "planowanych turbin")} z decyzji środowiskowych`].filter(Boolean).join(", ") + "." },
      n.pv && { ls: ["pv"], title: "Farmy fotowoltaiczne", big: n.pv, unit: pl(n.pv, "farma słoneczna", "farmy słoneczne", "farm słonecznych"), text: "Elektrownie słoneczne na gruncie." + (e.mioze?.pv_mw ? ` Do tego małe instalacje fotowoltaiczne z rejestru URE: <b>${nf(e.mioze.pv_mw, 1)} MW</b>.` : "") },
      (n.biogaz || n.woda) && { ls: ["biogaz", "woda"], title: n.biogaz ? "Biogazownie" + (n.woda ? " i elektrownie wodne" : "") : "Elektrownie wodne", big: n.biogaz || n.woda, unit: n.biogaz ? pl(n.biogaz, "biogazownia", "biogazownie", "biogazowni") : pl(n.woda, "elektrownia wodna", "elektrownie wodne", "elektrowni wodnych"),
        text: [n.biogaz && "Biogazownie rolnicze z rejestru KOWR.", n.woda && `${cnt(n.woda, "elektrownia wodna", "elektrownie wodne", "elektrowni wodnych")}.`].filter(Boolean).join(" ") },
      n.odb && { ls: ["odb"], title: "Duzi odbiorcy energii", big: n.odb, unit: pl(n.odb, "zakład lub obiekt", "zakłady i obiekty", "zakładów i obiektów"), text: odbTop.length ? "Najwięcej: " + odbTop.map(([k, v]) => `${esc(k)} (${v})`).join(", ") + "." : "Zakłady, fermy, oczyszczalnie i inne obiekty, które zużywają dużo energii lub ciepła." }
    ].filter(Boolean);
    if (!groups.length) return false;
    const SRC = "Prezes URE, GUNB (pozwolenia na budowę), GDOŚ i RDOŚ, KOWR, bazamocy.pl, GUGiK (BDOT10k)";
    const chips = [n.turbiny && { c: "#1565c0", t: "działająca turbina" }, n.wpoz && { c: "#1565c0", ring: true, t: "pozwolenie na budowę" }, n.turbiny_plan && { c: "#91a7ff", t: "planowana turbina" },
      n.pv && { c: "#f59f00", t: "farma PV" }, n.biogaz && { c: "#2f9e44", t: "biogazownia" }, n.woda && { c: "#0c8599", t: "elektrownia wodna" }, n.odb && { c: "#495057", t: "duży odbiorca" }].filter(Boolean);
    const per = 3300, show = (ls, on) => ls.forEach(l => { paint("pz-o-" + l, "circle-opacity", on ? 1 : .35); paint("pz-o-" + l, "circle-stroke-opacity", on ? 1 : .35); });
    groups.forEach((gr, i) => at(200 + i * per, () => {
      groups.slice(0, i).forEach(p => { show(p.ls, false); p.ls.forEach(l => paint("pz-o-" + l, "circle-radius", l === "wpoz" ? W(4, 8) : W(3, 6))); });
      show(gr.ls, true); gr.ls.forEach(l => paint("pz-o-" + l, "circle-radius", l === "wpoz" ? W(7, 14) : W(5.5, 10)));
      card({ title: gr.title, big: gr.big, unit: gr.unit, text: gr.text, chips, src: SRC });
    }));
    const tEnd = 200 + groups.length * per;
    at(tEnd, () => { L.forEach(([l]) => { show([l], true); paint("pz-o-" + l, "circle-radius", l === "wpoz" ? W(6, 12) : l === "odb" ? W(2.5, 5) : W(4.5, 9)); });
      card({ title: "Energia z odnawialnych źródeł", big: e.mioze?.mw ? e.mioze.mw : null, dec: 1, unit: e.mioze?.mw ? "MW w małych instalacjach OZE (URE)" : "",
        text: e.mioze?.n ? `Poza dużymi farmami w gminie działa ${cnt(e.mioze.n, "mała instalacja", "małe instalacje", "małych instalacji")} OZE z rejestru URE (od 50 kW do 1 MW).` : "Wszystkie źródła i odbiorcy na jednej mapie.", chips, src: SRC }); });
    at(600, () => drift(tEnd + 2000, .2, -10));
    setDur(tEnd + 3200);
  } };

  S.ciekawe = { key: "ciekawe", label: "Ciekawostki", sub: "Budynki, ulice i granice", icon: "trophy", color: "#5f3dc4", dur: 12000, async play() {
    const n = G.n, items = [];
    const bg = D.bud?.features.find(f => f.properties.k === "G" && f.properties.g === n && inside(f.geometry.coordinates));
    if (bg) { const p = bg.properties; items.push({ c: bg.geometry.coordinates, t: "Największy budynek", d: `${nf(p.v)} m², ${p.f}${p.nz ? " " + p.nz : ""}`, z: 15.5 }); }
    const [bw, enk] = await Promise.all([cached("data/granice/bud_wysokie.geojson"), cached("data/granice/enklawy.geojson")]); if (!ui) return false;
    const tall = (bw?.features || []).filter(f => f.properties.k === "W" && inside(f.geometry.coordinates)).sort((a, b) => b.properties.n - a.properties.n);
    if (tall.length) { const p = tall[0].properties; items.push({ c: tall[0].geometry.coordinates, t: "Najwyższy budynek", d: `${p.n} kondygnacji${p.nz ? ", " + p.nz : ""}${tall.length > 1 ? ` · w gminie ${cnt(tall.length, "budynek", "budynki", "budynków")} od 15 kondygnacji` : ""}`, z: 15.5, tall: tall.slice(0, 40) }); }
    const hall = (bw?.features || []).filter(f => f.properties.k === "H" && inside(f.geometry.coordinates)).sort((a, b) => b.properties.a - a.properties.a)[0];
    if (hall) { const p = hall.properties; items.push({ c: hall.geometry.coordinates, t: "Największa hala", d: `${nf(p.a / 10000, 1)} ha pod dachem${p.nz ? ", " + p.nz : ""}`, z: 15 }); }
    for (const f of (D.daleko?.features || [])) { const p = f.properties; if (p.g !== n) continue;
      if (p.k === "u") { const cs = linesOf(f.geometry).flat(); if (!cs.some(inside)) continue; items.push({ c: cs[cs.length >> 1], line: f, b: bnds(bboxOf(cs)), t: "Najdłuższa ulica", d: `ul. ${p.n}, ${nf(p.d / 1000, 1)} km` }); }
      if (p.k === "w" && f.geometry.type === "LineString" && inside(f.geometry.coordinates[0])) items.push({ c: f.geometry.coordinates[0], line: f, b: [f.geometry.coordinates[0], f.geometry.coordinates.at(-1)], t: "Najdalej do urzędu", d: `${p.n}, ${nf(p.d, 1)} km` }); }
    // enklawy i eksklawy: gmina otoczona inną, otaczająca enklawę, oderwane kawałki
    for (const f of (enk?.features || [])) { const p = f.properties, g = f.geometry, pt = g.type === "Point" ? g.coordinates : null, polys = polysOf(g);
      const c = pt || centroid(polys[0]?.[0] || []); if (!c.length || !near(c, .3)) continue;
      if (p.e === "enk" && p.n === n && inside(c)) items.push({ c, t: "Enklawa", d: `cała gmina leży w środku gminy ${p.s}`, z: 11 });
      else if (p.e === "enk" && p.s === n && !inside(c)) items.push({ c, t: "Enklawa w środku", d: `w gminie leży ${p.t || "gmina"} ${p.n}`, z: 11 });
      else if (p.e === "eks" && p.n === n && inside(c)) items.push({ c, poly: f, b: bnds(bboxOf(polys.flatMap(q => q[0]))), t: "Eksklawa", d: `kawałek gminy oderwany od reszty, ${nf(p.a, 1)} km²` });
      else if (p.e === "dziw" && polys.length && ((p.n === n && inside(c)) || (p.s === n && !inside(c)))) items.push({ c, poly: f, b: bnds(bboxOf(polys.flatMap(q => q[0]))), t: inside(c) ? "Kawałek w obcej gminie" : "Obcy kawałek w gminie", d: inside(c) ? `część gminy w środku gminy ${p.s}` : `kawałek gminy ${p.n} w środku tej gminy` }); }
    if (!items.length) return false;
    const lines = items.filter(i => i.line).map(i => i.line), polys = items.filter(i => i.poly).map(i => i.poly), tallAll = items.find(i => i.tall)?.tall || [];
    if (lines.length) { addSrc("pz-rek-l", { type: "geojson", data: fc(lines) });
      addLyr({ id: "pz-rek-l", type: "line", source: "pz-rek-l", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#7048e8", "line-width": 5, "line-opacity": 0, "line-opacity-transition": { duration: 500 } } }); }
    if (polys.length) { addSrc("pz-rek-p", { type: "geojson", data: fc(polys) });
      addLyr({ id: "pz-rek-p", type: "fill", source: "pz-rek-p", paint: { "fill-color": "#7048e8", "fill-opacity": 0, "fill-opacity-transition": { duration: 500 } } }); }
    if (tallAll.length) { addSrc("pz-rek-w", { type: "geojson", data: fc(tallAll) });
      addLyr({ id: "pz-rek-w", type: "circle", source: "pz-rek-w", paint: { "circle-color": "#c2255c", "circle-radius": W(4, 8), "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-opacity": 0, "circle-stroke-opacity": 0 } }); }
    card({ title: "Ciekawostki", big: null, text: "Miejsca, które wyróżniają gminę na mapie.", chips: items.map(i => ({ t: i.t })), src: "GUGiK (PRG, BDOT10k), KAPP gov.pl, obliczenia własne" });
    const per = 3300;
    items.forEach((it, i) => at(i * per, () => {
      chipState(i); unpin();
      paint("pz-rek-l", "line-opacity", it.line ? .95 : .25); paint("pz-rek-p", "fill-opacity", it.poly ? .5 : .15);
      if (it.tall) { paint("pz-rek-w", "circle-opacity", 1); paint("pz-rek-w", "circle-stroke-opacity", 1); }
      if (ui) { ui.q(".pz-t").textContent = it.t; ui.q(".pz-tx").innerHTML = esc(it.d); }
      if (it.b) fly(camFor(it.b, { pitch: 35, bearing: 0, dz: -.3 }), 2200); else fly({ center: it.c, zoom: it.z || 14, pitch: 50, bearing: (i % 2 ? 1 : -1) * 20 }, 2200);
      const my = token; setTimeout(() => { if (my === token) pin(it.c, `${esc(it.t)} <small>${esc(short(it.d))}</small>`); }, calm ? 0 : 1500);
    }));
    at(items.length * per, () => { chipState(-1); unpin(); if (ui) ui.q(".pz-t").textContent = "Ciekawostki"; ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1500); });
    dur = 0; setDur(items.length * per + 1800);
  } };

  S.inwest = { key: "inwest", label: "Inwestycje", sub: "Drogi i kolej w budowie i w planach", icon: "road-horizon", color: "#d9480f", dur: 12000, async play() {
    const [dr, kol, dec] = await Promise.all(["data/drogi/inwestycje.geojson", "data/kolej/inwestycje.geojson", "data/drogi/decyzje.geojson"].map(cached)); if (!ui) return false;
    const roads = (dr?.features || []).filter(f => lineIn(f.geometry)), rails = (kol?.features || []).filter(f => f.properties.c !== "st" && lineIn(f.geometry));
    const st = (kol?.features || []).filter(f => f.properties.c === "st" && inside(f.geometry.coordinates)), zr = (dec?.features || []).filter(f => inside(f.geometry.coordinates));
    if (!roads.length && !rails.length && !st.length && !zr.length) return false;
    const RC = { b: "#d9480f", p: "#7048e8" }, KC = { b: "#1971c2", p: "#4dabf7" };
    const sum = (fs, k) => fs.filter(f => f.properties.k === k).reduce((a, f) => a + kmIn(f.geometry), 0);
    const rb = sum(roads, "b"), rp = sum(roads, "p"), kb = sum(rails, "b"), kp = sum(rails, "p");
    const lbl = p => p.c === "rail" ? (p.ref ? "linia kolejowa " + p.ref : "") : p.c === "tram" ? "linia tramwajowa" : p.ref ? (/^\d/.test(p.ref) ? (p.c === "DK" ? "DK " : p.c === "DW" ? "DW " : "") : "") + p.ref.split(";")[0] : p.n;
    const names = (fs, k) => [...new Set(fs.filter(f => f.properties.k === k).map(f => lbl(f.properties)).filter(Boolean))].slice(0, 4);
    addSrc("pz-inw-d", { type: "geojson", lineMetrics: true, data: fc(roads) }); addSrc("pz-inw-k", { type: "geojson", lineMetrics: true, data: fc(rails) });
    const lyr = (id, src, k, col, wd) => addLyr({ id, type: "line", source: src, filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" },
      paint: k === "b" ? { "line-width": wd, "line-gradient": ["step", ["line-progress"], col, .0001, "rgba(0,0,0,0)"] } : { "line-color": col, "line-width": wd, "line-dasharray": [1.4, 1.2], "line-opacity": 0, "line-opacity-transition": { duration: 800 } } }, "pz-mask");
    lyr("pz-inw-dp", "pz-inw-d", "p", RC.p, W(2.5, 6)); lyr("pz-inw-db", "pz-inw-d", "b", RC.b, W(3, 7)); lyr("pz-inw-kp", "pz-inw-k", "p", KC.p, W(2, 5)); lyr("pz-inw-kb", "pz-inw-k", "b", KC.b, W(2.5, 6));
    if (st.length) { addSrc("pz-inw-s", { type: "geojson", data: fc(st) });
      addLyr({ id: "pz-inw-s", type: "circle", source: "pz-inw-s", paint: { "circle-color": "#fff", "circle-stroke-color": KC.b, "circle-stroke-width": 3, "circle-radius": W(4.5, 8), "circle-opacity": 0, "circle-stroke-opacity": 0 } }, "pz-mask"); }
    if (zr.length) { addSrc("pz-inw-z", { type: "geojson", data: fc(zr) });
      addLyr({ id: "pz-inw-z", type: "circle", source: "pz-inw-z", paint: { "circle-color": ["match", ["get", "z"], 1, "#e8590c", "#f59f00"], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-radius": W(3.5, 7), "circle-opacity": 0, "circle-stroke-opacity": 0 } }, "pz-mask"); }
    ease(camFor(gBounds(), { pitch: 32, bearing: 8 }), 1500);
    const SRC = "GDDKiA (Mapa Stanu Budowy Dróg), PKP PLK, GUNB (decyzje drogowe od 2023 r.), przebieg z OpenStreetMap";
    const draw = (id, col) => tween(2600, p => { if (p >= 1) { paint(id, "line-gradient", undefined); paint(id, "line-color", col); } else paint(id, "line-gradient", ["step", ["line-progress"], col, Math.max(.0001, p), "rgba(0,0,0,0)"]); });
    const chips = [rb && { c: RC.b, t: `droga w budowie ${nf(rb, 1)} km` }, rp && { c: RC.p, t: `droga planowana ${nf(rp, 1)} km` }, kb && { c: KC.b, t: `kolej w budowie ${nf(kb, 1)} km` }, kp && { c: KC.p, t: `kolej planowana ${nf(kp, 1)} km` },
      st.length && { c: KC.b, ring: true, t: cnt(st.length, "nowy przystanek", "nowe przystanki", "nowych przystanków") }, zr.length && { c: "#e8590c", t: cnt(zr.length, "decyzja drogowa", "decyzje drogowe", "decyzji drogowych") }].filter(Boolean);
    let tt = 0;
    if (roads.length) { at(tt, () => { card({ title: "Drogi", big: Math.round((rb + rp) * 10) / 10, dec: 1, unit: "km dróg w budowie i w planach",
        text: [rb && `W budowie: ${names(roads, "b").map(esc).join(", ") || "odcinki dróg"}.`, rp && `W planach: ${names(roads, "p").map(esc).join(", ") || "odcinki dróg"}.`].filter(Boolean).join(" "), chips, src: SRC });
      draw("pz-inw-db", RC.b); paint("pz-inw-dp", "line-opacity", .95); }); tt += 3600; }
    if (rails.length || st.length) { at(tt, () => { card({ title: "Kolej", big: Math.round((kb + kp) * 10) / 10, dec: 1, unit: "km linii w budowie i w planach",
        text: [kb && `Modernizacja lub budowa ${nf(kb, 1)} km torów.`, kp && `Planowane ${nf(kp, 1)} km.`, st.length && `Nowe przystanki: ${st.map(f => esc(f.properties.n || "bez nazwy")).slice(0, 4).join(", ")}.`].filter(Boolean).join(" "), chips, src: SRC });
      draw("pz-inw-kb", KC.b); paint("pz-inw-kp", "line-opacity", .95); paint("pz-inw-s", "circle-opacity", 1); paint("pz-inw-s", "circle-stroke-opacity", 1); }); tt += 3600; }
    if (zr.length) { at(tt, () => { const z1 = zr.filter(f => f.properties.z === 1).length;
      card({ title: "Decyzje na budowę dróg", big: zr.length, unit: pl(zr.length, "decyzja od 2023 r.", "decyzje od 2023 r.", "decyzji od 2023 r."), text: `${z1 ? `${cnt(z1, "zezwolenie", "zezwolenia", "zezwoleń")} na realizację inwestycji drogowej (ZRID) i ` : ""}${cnt(zr.length - z1, "pozwolenie", "pozwolenia", "pozwoleń")} na budowę dróg i ulic.`, chips, src: SRC });
      paint("pz-inw-z", "circle-opacity", 1); paint("pz-inw-z", "circle-stroke-opacity", 1); }); tt += 3400; }
    at(800, () => drift(tt + 1500, .18, -8));
    dur = 0; setDur(tt + 1800);
  } };

  S.zagrozenia = { key: "zagrozenia", label: "Zagrożenia", sub: "Powódź, osuwiska, ruchy terenu, górnictwo", icon: "warning", color: "#e8590c", dur: 17000, async play() {
    const T = window.TerrainTiles, FL = T?.FLOOD || { 10: "#0d2f81", 100: "#1e88e5", 500: "#90caf9", wal: "#f4a261" };
    const L = [
      { id: "pow", name: "Powódź", tiles: T ? [T.flood("NZ.Fluvial")] : null, size: 512, minzoom: 8, op: .9, text: "Obszary, które zalewa woda przy powodzi raz na 10, 100 i 500 lat. Pomarańczowe dopiero po przerwaniu wału. Brak koloru oznacza brak zagrożenia na mapach ISOK.", src: "Wody Polskie, ISOK (mapy zagrożenia powodziowego)",
        chips: [{ t: "raz na 10 lat", c: FL[10] }, { t: "raz na 100 lat", c: FL[100] }, { t: "raz na 500 lat", c: FL[500] }, { t: "po przerwaniu wału", c: FL.wal }] },
      { id: "osuw", name: "Osuwiska", tiles: [arc("geozagrozenia/sopo_obszary", "14,12")], size: 512, op: .9, text: "Osuwiska i tereny zagrożone ruchami masowymi z rejestru SOPO. Czysta mapa oznacza brak zarejestrowanych osuwisk.", src: "PIG-PIB, SOPO",
        chips: [{ t: "osuwiska i tereny zagrożone", c: "#e8590c" }] },
      { id: "egms", name: "Ruchy terenu", tiles: [BASE + "/tiles/egms/{z}/{x}/{y}.png"], size: 256, maxzoom: 13, op: .9, text: "Pomiar satelitarny 2016–2020: czerwone miejsca osiadają, niebieskie się podnoszą. Bez koloru teren jest stabilny.", src: "Copernicus EGMS, PIG-PIB",
        chips: [{ t: "osiada > 10 mm/rok", c: "#b30000" }, { t: "osiada 3–10 mm", c: "#fc8d59" }, { t: "podnosi się", c: "#2171b5" }] },
      { id: "gorn", name: "Tereny górnicze i złoża", tiles: [arc("midas", "0,2")], size: 512, op: .8, text: "Udokumentowane złoża kopalin i tereny górnicze, na których kopalnia może wpływać na powierzchnię.", src: "PIG-PIB, MIDAS",
        chips: [{ t: "złoża i tereny górnicze", c: "#b08968" }] }
    ].filter(l => l.tiles);
    for (const l of L) { addSrc("pz-z-" + l.id, { type: "raster", tiles: l.tiles, tileSize: l.size, ...(l.maxzoom ? { maxzoom: l.maxzoom } : {}), ...(l.minzoom ? { minzoom: l.minzoom } : {}), attribution: l.src });
      addLyr({ id: "pz-z-" + l.id, type: "raster", source: "pz-z-" + l.id, paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: calm ? 0 : 700 }, "raster-fade-duration": 0 } }, "pz-mask"); }
    // płaski widok i jaśniejszy podkład w gminie, żeby rastry zagrożeń były dobrze widoczne; kafle wczytują się przed startem
    ease(camFor(gBounds(), { pitch: 0, bearing: 0 }), 1200); paint("pz-veil", "fill-opacity", .55);
    const tk = token; await Promise.all(L.map(l => idle("pz-z-" + l.id, 6000))); if (tk !== token || !ui) return false;
    const step = 4200;
    L.forEach((l, i) => at(i * step, () => {
      L.forEach((o, j) => paint("pz-z-" + o.id, "raster-opacity", j === i ? o.op : 0));
      card({ kicker: `Zagrożenia · ${i + 1}/${L.length}`, title: l.name, big: null, text: l.text, chips: l.chips, src: l.src });
    }));
    dur = 0; setDur(L.length * step + 300);
  } };

  S.final = { key: "final", label: "Polska", sub: "Gmina na mapie kraju", icon: "map-pin", color: "#1c7ed6", dur: 8000, async play() {
    addSrc("pz-pulse", { type: "geojson", data: { type: "Feature", geometry: { type: "Point", coordinates: G.center }, properties: {} } });
    addLyr({ id: "pz-pulse", type: "circle", source: "pz-pulse", paint: { "circle-color": "#e03131", "circle-opacity": 0, "circle-radius": 6, "circle-stroke-color": "#e03131", "circle-stroke-width": 2 } });
    addLyr({ id: "pz-dot", type: "circle", source: "pz-pulse", paint: { "circle-color": "#e03131", "circle-radius": 6, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    const g = G.g;
    card({ title: G.n, big: null, text: `${esc(g.typ || "Gmina")}${g.ludnosc ? `, ${cnt(g.ludnosc, "mieszkaniec", "mieszkańców", "mieszkańców")}` : ""}${g.powierzchnia ? `, ${nf(g.powierzchnia, 1)} km²` : ""}. Czerwona kropka pokazuje ją na mapie Polski.`, chips: [], src: "" });
    mask(.5); fly({ ...camFor([[14.1, 49.0], [24.15, 54.85]], { pitch: 0, bearing: 0 }) }, 4200);
    at(0, () => { if (calm) return; const t0 = performance.now(); frames(now => { const q = ((now - t0) % 1600) / 1600; paint("pz-pulse", "circle-radius", 6 + q * 26); paint("pz-pulse", "circle-stroke-opacity", 1 - q); }); });
    at(3600, () => { if (ui) ui.q(".pz-ctl").innerHTML = `<button type="button" class="pz-wide" data-pz="again">${ic("clock-counter-clockwise")}Jeszcze raz</button><button type="button" class="pz-wide" data-pz="end" style="background:var(--pz-c);color:#fff">Zakończ</button>`; });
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
    shell(); ui.card.classList.add("in"); ui.q(".pz-tx").innerHTML = `<span class="pz-spin"></span>Przygotowuję prezentację…`;
    const all = await window.PLOTS_GMINY.all?.(), g = all?.find(x => x.k === k);
    const shp = await window.MunicipalityContext?.shape?.(k);
    if (!g || !shp?.polygons?.length) { if (ui) ui.q(".pz-tx").textContent = "Nie udało się wczytać granic gminy."; return; }
    const b = shp.bbox; G = { k, n: g.n, g, polys: shp.polygons, bbox: b, center: [g.lon ?? (b[0] + b[2]) / 2, g.lat ?? (b[1] + b[3]) / 2], diag: km([b[0], b[1]], [b[2], b[3]]) * 1000 };
    const [fun, dz, zabory, bud, daleko, pomniki] = await Promise.all(["data/ciekawostki.json", `data/dziedzictwo/${k.slice(0, 2)}.json`, "data/zabory.json",
      "data/granice/bud_rekordy.geojson", "data/granice/daleko.geojson", "data/granice/pomniki_przyrody.geojson"].map(cached));
    D = { fun, dz, zabory, bud, daleko, pomniki };
    if (!document.body.classList.contains("pz-open")) return;
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    // maska świata poza gminą, jasna zasłona podkładu w gminie (pod napisami) i granica rysowana od zera
    const world = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
    const firstSym = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    addSrc("pz-mask", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [world, ...G.polys.map(p => p[0])] } } }, "global");
    addSrc("pz-in", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: G.polys } } }, "global");
    addSrc("pz-line", { type: "geojson", lineMetrics: true, data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: G.polys.flat() } } }, "global");
    addLyr({ id: "pz-veil", type: "fill", source: "pz-in", paint: { "fill-color": "#ffffff", "fill-opacity": .38, "fill-opacity-transition": { duration: 600 } } }, firstSym, "global");
    addLyr({ id: "pz-mask", type: "fill", source: "pz-mask", paint: { "fill-color": "#eceef2", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 900 } } }, null, "global");
    addLyr({ id: "pz-line-glow", type: "line", source: "pz-line", layout: { "line-join": "round" }, paint: { "line-color": "#e03131", "line-width": 12, "line-blur": 8, "line-opacity": .22 } }, null, "global");
    addLyr({ id: "pz-line-halo", type: "line", source: "pz-line", layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 6, "line-opacity": .85 } }, null, "global");
    addLyr({ id: "pz-line", type: "line", source: "pz-line", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-width": 3, "line-gradient": ["step", ["line-progress"], "#e03131", .0001, "rgba(224,49,49,0)"] } }, null, "global");
    // kafle spisu i energii wczytują się od początku, żeby ich rozdziały nie czekały
    addSrc("pz-spis", { type: "vector", tiles: [BASE + "/tiles/spis/{z}/{x}/{y}.pbf"], minzoom: 8, maxzoom: 14, attribution: "GUS, NSP 2021" }, "global");
    addSrc("pz-en", { type: "vector", tiles: [BASE + "/tiles/energia/{z}/{x}/{y}.pbf"], minzoom: 5, maxzoom: 14, attribution: "URE, GDOŚ, KOWR, © OpenStreetMap" }, "global");
    addLyr({ id: "pz-pre-spis", type: "fill", source: "pz-spis", "source-layer": "spis", paint: { "fill-opacity": 0 } }, "pz-mask", "global");
    addLyr({ id: "pz-pre-en", type: "line", source: "pz-en", "source-layer": "wn", paint: { "line-opacity": 0 } }, "pz-mask", "global");
    for (const id of ["pz-mask", "pz-in", "pz-line", "pz-spis", "pz-en"]) app.registerOverlaySource?.(id);
    scenes = [S.gmina, S.ludzie, S.uslugi, S.ceny, S.tram, S.przyroda, S.historia, S.energia, S.oze, S.ciekawe, S.inwest, S.zagrozenia, S.final];
    bars(); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop);
    go(0, 1);
  }
  function close(silent) {
    if (!document.body.classList.contains("pz-open")) return;
    ++token; cancelAnimationFrame(raf); steps = [];
    clear("scene"); clear("global");
    document.body.classList.remove("pz-open");
    const r = ui?.root; ui?.card.classList.remove("in"); ui?.intro.classList.remove("on"); ui = null; setTimeout(() => r?.forEach(e => e.remove()), 500);
    map.stop(); map.easeTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: calm ? 0 : 900 });
    for (const id of saved) { const i = document.getElementById(id); if (i && !i.checked) { i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); } }
    saved = []; G = null; D = {}; if (!silent) window.UIHistory?.dismiss?.("prezentacja");
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-open-prezentacja]")) open(); else if (e.target.closest(".mode-switch [data-mode-go]") && document.body.classList.contains("pz-open")) close(); });
  addEventListener("keydown", e => { if (!document.body.classList.contains("pz-open")) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(cur + 1, 1); else if (e.key === "ArrowLeft") go(cur - 1, -1); else if (e.key === " ") { e.preventDefault(); if (ended) restart(); else setPaused(!paused); } });
  window.PlotsState?.on(({ changed, state }) => { if (changed.includes("tryb") && state.tryb !== "mapa") close(); });
  document.addEventListener("stats:open", () => close());
  window.Prezentacja = { open, close, isOpen: () => document.body.classList.contains("pz-open"), go: i => go(i, 1), goKey: k => go(scenes.findIndex(s => s.key === k), 1), pause: v => setPaused(v), state: () => ({ cur, t, dur, scene: scenes[cur]?.key, loading, ended, scenes: scenes.map(s => s.key) }) };
})();
