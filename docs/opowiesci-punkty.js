/* Miejsca opowieści: karta nad interfejsem, dokładny punkt na zwykłej mapie
   i powrót do tego samego kroku. Zdjęcie tylko przypisane do obiektu. */
window.OPOWIESCI_PUNKTY = function (ctx) {
  "use strict";
  const { app, map, esc, ic, calm, wszystkie, stan, idz, otworz, wyjdz } = ctx;
  const css = document.createElement("style");
  css.textContent = `
.op-place-dialog{box-sizing:border-box;border:0;border-radius:22px;padding:0;width:min(380px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);margin:auto;overflow:auto;background:#fff;color:#1c1c1e;box-shadow:0 12px 48px #132a3c55;font:14px/1.45 var(--ui,system-ui,sans-serif)}
.op-place-dialog:not([open]){display:none}.op-place-dialog::backdrop{background:#10232e42}
.op-place-inner{padding:16px;display:grid;gap:12px}
.op-place-head{display:flex;align-items:flex-start;gap:11px}.op-place-head>i{width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--op-c) 15%,#fff);color:var(--op-c)}.op-place-head>i .ic{width:24px;height:24px}.op-place-head>div{flex:1;min-width:0}.op-place-head small{display:block;color:#60737d;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}.op-place-head h2{font-size:20px;line-height:1.2;margin:3px 0 0;overflow-wrap:anywhere}
.op-place-close{flex:none;width:44px;height:44px;padding:0;border:0;border-radius:13px;background:#edf2f3;color:#344a55;font-size:24px;cursor:pointer}
.op-place-desc{margin:0;color:#46535a;overflow-wrap:anywhere;white-space:pre-line}.op-place-note{margin:0;font-size:12px;color:#60737d}
.op-place-photo{margin:0}.op-place-photo img{width:100%;height:auto;max-height:140px;display:block;object-fit:contain;background:#f2f4f3;border-radius:12px}.op-place-photo figcaption{font-size:11px;color:#566a74;padding:5px 0}.op-place-photo a{color:inherit}
.op-place-actions{display:grid;gap:7px}.op-place-actions button,.op-place-related button{display:flex;align-items:center;gap:9px;min-height:44px;padding:10px 12px;border:0;border-radius:13px;background:#eff3f3;color:#234b5b;text-align:left;font:650 14px/1.25 var(--ui,system-ui,sans-serif);cursor:pointer}.op-place-actions button .ic,.op-place-related button .ic{width:19px;height:19px;flex:none}.op-place-actions button.op-g1{background:color-mix(in srgb,var(--op-c) 72%,#142e3b);color:white}.op-place-actions button.op-g1 .ic:last-child{margin-left:auto}.op-place-related{display:grid;gap:5px}.op-place-related small{font-weight:700;color:#60737d}.op-place-dialog [hidden]{display:none!important}
.op-place-dialog :focus-visible,.op-mj :focus-visible,.op-powrot :focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
.op-mj{display:contents}.op-mjl{display:flex;flex-wrap:wrap;gap:7px;flex:1 1 100%;max-height:152px;overflow:auto}.op-mjl[hidden]{display:none}.op-mj [data-op-lista] .ic:last-child{transition:transform .2s}.op-mj [aria-expanded=true] .ic:last-child{transform:rotate(180deg)}.op-mj button{display:flex;align-items:center;gap:6px;min-height:44px;padding:6px 12px 6px 9px;border:0;border-radius:999px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.1 var(--ui,system-ui,sans-serif);cursor:pointer;transition:background .15s}
.op-mj button:hover{background:#e6e9ed}.op-mj button .ic{width:16px;height:16px;flex:none;color:var(--op-c)}.op-mj .op-namape{background:color-mix(in srgb,var(--op-c) 13%,#fff)}.op-mj .op-namape:hover{background:color-mix(in srgb,var(--op-c) 22%,#fff)}
.op-powrot{position:fixed;z-index:6;left:calc(50% + 150px);bottom:84px;transform:translateX(-50%);display:flex;align-items:stretch;max-width:min(400px,calc(100vw - 440px));border-radius:999px;background:#fff;box-shadow:0 8px 30px rgba(20,30,60,.26);overflow:hidden;font:600 14.5px/1.2 var(--ui,system-ui,sans-serif)}
.op-powrot button{border:0;background:none;color:#1c1c1e;font:inherit;cursor:pointer;min-height:48px}.op-powrot .op-wr{display:flex;align-items:center;gap:9px;min-width:0;padding:0 6px 0 8px;text-align:left}.op-powrot .op-wr>i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--op-c);color:#fff}.op-powrot .op-wr .ic{width:17px;height:17px}
.op-powrot span{min-width:0}.op-powrot small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:500;color:#5f636c}.op-powrot .op-xx{flex:none;width:44px;color:#5f636c;font-size:20px}
body:is(.op-open,.op-menu-on,.stats-open,.dash-open,.struct-open,.distance-mode,.transit-module,.layers-open) .op-powrot{display:none}
body:not(.no-anim) .op-powrot{animation:op-pw .35s cubic-bezier(.2,1.1,.4,1)}@keyframes op-pw{from{opacity:0;transform:translate(-50%,14px)}}
@media (max-width:1100px) and (min-width:768px){.op-powrot{left:calc(50% + 180px)}}
@media (max-width:767px){.op-powrot{left:72px;right:72px;bottom:auto;top:calc(130px + env(safe-area-inset-top));transform:none;max-width:none;justify-content:space-between}body.op-powrot-on #mpKamerdyner .mk-ball{min-width:46px;width:46px;height:46px;padding:1px}body.op-powrot-on #mpKamerdyner .mk-launch-label{display:none}body.op-powrot-on .ext-chip{top:calc(env(safe-area-inset-top) + 190px)}@keyframes op-pw{from{opacity:0;transform:translateY(-12px)}}
  .op-place-dialog{margin:auto auto calc(10px + env(safe-area-inset-bottom,0px));max-height:calc(100dvh - 20px - env(safe-area-inset-bottom,0px) - env(safe-area-inset-top,0px))}.op-place-inner{padding:14px}.op-place-photo img{max-height:112px}.op-powrot .op-wr{font-size:12.5px}.op-powrot .op-wr>i{width:28px;height:28px}}`;
  document.head.append(css);

  const km = (a, b) => Math.hypot((a[0] - b[0]) * 68, (a[1] - b[1]) * 111);
  const czysty = h => { const d = document.createElement("i"); d.innerHTML = String(h || "").replace(/<br\s*\/?\s*>/gi, " · "); return d.textContent.trim(); };
  const fold = x => String(x || "").normalize("NFC").trim().toLocaleLowerCase("pl");
  const valid = c => Array.isArray(c) && c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;
  const nazwa = m => m.l || czysty(m.t).split(" · ")[0] || "Miejsce z opowieści";
  const plik = (f, a, l, c) => { const u = encodeURIComponent(f.replace(/ /g, "_")); return { a, l, c, m: "https://commons.wikimedia.org/wiki/Special:FilePath/" + u + "?width=500", u: "https://commons.wikimedia.org/wiki/File:" + u }; };
  // Bez zdjęć gminy i bez zgadywania po sąsiedztwie. Wymagamy przypisania i metadanych.
  const zdjecie = m => { const q = m.q || {}; return !q.bz && typeof q.it === "string" && q.it.trim() && typeof q.ia === "string" && q.ia.trim() && typeof q.il === "string" && q.il.trim() ? plik(q.it, q.ia, q.il, q.n || nazwa(m)) : null; };
  function powiazane(m) {
    if (m.q?.bz || !m.l) return [];
    const { story, idx } = stan(), name = fold(m.l);
    return wszystkie().flatMap(s => s.steps.flatMap((st, i) => {
      const o = st.k?.x;
      if (s === story && i === idx || !Array.isArray(o) || o.length !== 1) return [];
      const x = o[0] || [], c = Array.isArray(x[0]) ? x[0] : x.slice(0, 2), l = x[2];
      return valid(c) && fold(l || st.k?.n) === name && km(c, m.c) <= .08 ? [{ s, st, i }] : [];
    })).slice(0, 2);
  }

  /* Karta dialogowa jest w najwyższej warstwie przeglądarki; nie przesuwa mapy. */
  let pop = null;
  function zamknij() { if (pop) { const p = pop; pop = null; if (p.open) p.close(); p.remove(); } }
  function pokaz(m) {
    if (!m || !valid(m.c) || !stan().story) return false;
    zamknij();
    const { story } = stan(), name = nazwa(m), opis = czysty(m.t).replace(name, "").replace(/^[\s·]+/, "").trim(), bl = ctx.blisko?.(m);
    const photo = zdjecie(m), links = powiazane(m);
    const box = document.createElement("dialog"); box.className = "op-place-dialog"; box.setAttribute("aria-label", name); box.style.setProperty("--op-c", story.color || "#306078");
    box.innerHTML = `<div class="op-place-inner"><div class="op-place-head"><i aria-hidden="true">${ic("map-pin")}</i><div><small>Miejsce z opowieści</small><h2>${esc(name)}</h2></div><button type="button" class="op-place-close" aria-label="Zamknij kartę miejsca">×</button></div>${opis ? `<p class="op-place-desc">${esc(opis)}</p>` : ""}${photo ? `<figure class="op-place-photo"><img src="${esc(photo.m)}" alt="${esc(photo.c)}" decoding="async"><figcaption><a href="${esc(photo.u)}" target="_blank" rel="noopener">Fot. ${esc(photo.a)}, ${esc(photo.l)}</a></figcaption></figure>` : ""}<p class="op-place-note">Przejdziesz do położenia wskazanego w opowieści.</p><div class="op-place-actions"><button type="button" data-op-tam class="op-g1" autofocus>${ic("map-trifold")}Zobacz na mapie${ic("caret-right")}</button>${bl ? `<button type="button" data-op-zbliz>${ic("magnifying-glass")}Z bliska w opowieści</button>` : ""}</div><div class="op-place-related" hidden></div></div>`;
    pop = box; document.body.append(box);
    box.querySelector(".op-place-close").onclick = zamknij;
    box.addEventListener("cancel", e => { e.preventDefault(); zamknij(); });
    box.addEventListener("close", () => { if (pop === box) { pop = null; box.remove(); } });
    box.addEventListener("click", e => { if (e.target === box) zamknij(); });
    box.querySelector("[data-op-tam]").onclick = () => naMape(m);
    if (bl) box.querySelector("[data-op-zbliz]").onclick = () => { zamknij(); ctx.zbliz(bl); };
    const im = box.querySelector(".op-place-photo img"); if (im) im.onerror = () => im.closest("figure")?.remove();
    const rel = box.querySelector(".op-place-related");
    if (links.length) {
      rel.hidden = false; rel.innerHTML = "<small>Powiązane rozdziały</small>";
      for (const x of links) { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${ic("book-open")}<span>${esc(x.st.title)}</span>`; b.onclick = () => { zamknij(); x.s === stan().story ? idz(x.i) : otworz(x.s.id, x.i); }; rel.append(b); }
    }
    box.showModal();
    window.Track?.("opowiesc-punkt", { id: story.id });
    return true;
  }

  /* ---------- punkty pod palcem ---------- */
  const WARSTWY = ["op-v-k", "op-v-p", "op-v-t", "op-rec-p", "op-c", "op-ct"];
  function trafiony(pkt, r) {
    const l = WARSTWY.filter(i => map.getLayer(i)); if (!l.length) return null;
    const f = map.queryRenderedFeatures([[pkt.x - r, pkt.y - r], [pkt.x + r, pkt.y + r]], { layers: l }).filter(x => x.geometry.type === "Point" && valid(x.geometry.coordinates) && (x.properties.l || x.properties._l || x.properties.n || x.properties.t)); if (!f.length) return null;
    const d = x => { const p = map.project(x.geometry.coordinates); return Math.hypot(p.x - pkt.x, p.y - pkt.y) - (x.properties.l ? 6 : 0); };
    const w = f.sort((a, b) => d(a) - d(b))[0], q = w.properties;
    return { c: w.geometry.coordinates.slice(0, 2), l: String(q.l || q._l || q.n || ""), t: q.t || "", q };
  }
  /* Karta: przyciski z nazwami miejsc i przejście do mapy. */
  let cel = null, lista = [], krok = [];
  function akcje(feats) {
    const m = []; krok = feats || [];
    const named = (feats || []).filter(f => f.geometry?.type === "Point" && !f.properties?.bp && (f.properties?.l || f.properties?._l));
    // Nie zasłaniaj ręcznie opisanych obiektów tysiącami punktów tła.
    for (const f of named.length ? named : (feats || [])) {
      const q = f.properties || {}, l = q.l || q._l || q.n; if (q.bp) continue; // sam podpis linii albo stacji, bez przycisku
      if (f.geometry?.type !== "Point" || !valid(f.geometry.coordinates) || !l) continue;
      const c = f.geometry.coordinates.slice(0, 2);
      if (!m.some(x => x.l === String(l) && km(x.c, c) < .001)) m.push({ c, l: String(l), t: q.t || "", q });
    }
    lista = m.length > 14 ? [] : m; cel = m[0] || null;
    if (!cel && stan().story?.kind === "rec") {
      let c = feats?.[0]?.geometry?.coordinates; while (Array.isArray(c?.[0])) c = c[Array.isArray(c[0][0]) ? 0 : c.length >> 1];
      if (valid(c)) cel = { c: c.slice(0, 2), l: feats[0].properties?._l || "" };
    }
    const direct = `<button type="button" class="op-namape" data-op-mapa aria-label="Zobacz na mapie${m.length < 2 && cel ? ": " + esc(nazwa(cel)) : ""}">${ic("map-trifold")}Zobacz na mapie</button>`;
    const guziki = lista.map((x, i) => `<button type="button" data-op-m="${i}" aria-label="Miejsce: ${esc(x.l)}">${ic("map-pin")}${esc(x.l)}${ic("caret-right")}</button>`).join("");
    return `<div class="op-mj" aria-label="Miejsca z tego kroku">${direct}${lista.length > 2 ? `<button type="button" data-op-lista aria-expanded="false">${ic("map-pin")}Miejsca (${lista.length})${ic("caret-down")}</button><span class="op-mjl" hidden>${guziki}</span>` : guziki}${m.length > 14 ? `<button type="button" data-op-los>${ic("map-pin")}Wybierz punkt na mapie</button>` : ""}</div>`;
  }
  /* Punkty z nazwą dają o sobie znać dwoma kręgami, żeby było wiadomo, że można ich dotknąć. */
  let puls = 0;
  function kregi() {
    cancelAnimationFrame(puls); if (map.getLayer("op-v-a")) map.setPaintProperty("op-v-a", "circle-opacity", 0); if (calm() || !lista.length || !map.getLayer("op-v-a")) return;
    const t0 = performance.now() + 900, id = stan().idx, st = stan().story;
    const r = t => { if (!map.getLayer("op-v-a") || stan().idx !== id || stan().story !== st) return; const x = (t - t0) / 1100; if (x >= 3) { map.setPaintProperty("op-v-a", "circle-opacity", 0); return; }
      if (x >= 0) { const f = x % 1; map.setPaintProperty("op-v-a", "circle-radius", 7 + f * 17); map.setPaintProperty("op-v-a", "circle-opacity", .42 * (1 - f)); } puls = requestAnimationFrame(r); };
    puls = requestAnimationFrame(r);
  }
  function klik(e) { const m = trafiony(e.point, app.isMobile() ? 16 : 7); if (m) { return pokaz(m); } zamknij(); return false; }
  function wKarcie(e) { const b = e.target.closest("[data-op-m]"); if (b) { const m = lista[+b.dataset.opM]; if (m) pokaz(m); return true; } if (e.target.closest("[data-op-mapa]")) { naWidok(); return true; }
    const roz = e.target.closest("[data-op-lista]"); if (roz) { const l = roz.nextElementSibling; l.hidden = !l.hidden; roz.setAttribute("aria-expanded", String(!l.hidden)); return true; }
    if (e.target.closest("[data-op-los]")) { app.toast?.("Dotknij dowolnego punktu na mapie"); return true; }
    const z = e.target.closest(".op-foto img"); if (z) { const I = [...z.closest(".op-sc").querySelectorAll(".op-foto img")]; // wszystkie zdjęcia kroku, od klikniętego
      window.GminaWiki?.openPhoto?.(I.map(q => { const a = q.closest("figure").querySelector("figcaption a"), [, au = "", li = ""] = a?.textContent.match(/^\S+\s(.*),\s([^,]*)$/) || []; return { f: q.alt, c: q.alt, t: q.src.replace(/width=\d+/, "width=1280"), a: au, l: li, u: a?.href || "" }; }), I.indexOf(z), z.alt); return true; }
    return false; }

  /* ---------- na mapę i z powrotem ---------- */
  let pas = null, slad = null;
  /* Krok z wieloma punktami: idą z czytelnikiem na zwykłą mapę i znikają razem z paskiem „Wróć do opowieści”. */
  const SLAD = ["op-tam-t", "op-tam-p", "op-tam-l"];
  function rysujSlad() {
    if (!slad || !map.style?._loaded || map.getSource("op-tam")) return; const pkt = ["==", ["geometry-type"], "Point"], kol = ["coalesce", ["get", "c"], slad.c], napis = ["coalesce", ["get", "l"], ["get", "_l"], ""];
    map.addSource("op-tam", { type: "geojson", data: { type: "FeatureCollection", features: slad.f } });
    map.addLayer({ id: "op-tam-l", type: "line", source: "op-tam", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": kol, "line-width": 2.5 } });
    map.addLayer({ id: "op-tam-p", type: "circle", source: "op-tam", filter: ["all", pkt, ["!=", ["coalesce", ["get", "r"], 5], 0]], paint: { "circle-color": kol, "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 4, 12, 7], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
    map.addLayer({ id: "op-tam-t", type: "symbol", source: "op-tam", filter: ["all", pkt, ["!=", napis, ""]], layout: { "text-field": napis, "text-font": ["Barlow Semi Condensed Medium"], "text-size": 13, "text-max-width": 11, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .8, "text-optional": true }, paint: { "text-color": "#1c1c1e", "text-halo-color": "#fff", "text-halo-width": 1.8 } });
  }
  function bezSladu() { if (!slad) return; slad = null; map.off("styledata", rysujSlad); for (const i of SLAD) if (map.getLayer(i)) map.removeLayer(i); if (map.getSource("op-tam")) map.removeSource("op-tam"); }
  function bezPasa(historia = true) { if (!pas) return; bezSladu(); pas.remove(); pas = null; document.body.classList.remove("op-powrot-on"); if (historia) window.UIHistory?.dismiss?.("oppowrot"); }
  async function naMape(m) {
    if (m && !valid(m.c)) return; const { story, idx } = stan(); if (!story) return; const w = { id: story.id, i: idx, t: story.title, c: story.color, n: m ? nazwa(m) : story.steps[idx].title };
    const zostaje = m ? [] : krok.filter(f => f.geometry && !f.properties?.bp).slice(0, 5000);
    zamknij(); wyjdz(); bezPasa();
    pas = document.createElement("div"); pas.className = "op-powrot"; pas.style.setProperty("--op-c", w.c);
    pas.innerHTML = `<button type="button" class="op-wr" aria-label="Wróć do opowieści: ${esc(w.t)}"><i>${ic("caret-left")}</i><span>Wróć do opowieści<small>${esc(w.n)}</small></span></button><button type="button" class="op-xx" aria-label="Zostań na mapie">×</button>`;
    document.body.append(pas); document.body.classList.add("op-powrot-on");
    pas.querySelector(".op-wr").onclick = () => { bezPasa(); otworz(w.id, w.i); }; pas.querySelector(".op-xx").onclick = () => bezPasa();
    window.UIHistory?.open("oppowrot", () => { if (!pas) return; bezPasa(false); setTimeout(() => otworz(w.id, w.i), 0); }); // wstecz w telefonie też wraca do opowieści
    window.Track?.("opowiesc-mapa", { id: w.id }); if (!m) { if (zostaje.length) { slad = { f: zostaje, c: w.c || "#306078" }; map.on("styledata", rysujSlad); rysujSlad();
      const P = zostaje.flatMap(f => f.geometry.type === "Point" ? [f.geometry.coordinates] : (f.geometry.coordinates || []).flat(9).reduce((o, v, i, t) => i % 2 ? o : (o.push([v, t[i + 1]]), o), [])).filter(valid);
      if (P.length) app.frame?.([Math.min(...P.map(c => c[0])), Math.min(...P.map(c => c[1])), Math.max(...P.map(c => c[0])), Math.max(...P.map(c => c[1]))], 16); } return; } // krok bez jednego miejsca: zwykła mapa w tym samym kadrze
    // Nie otwieraj karty gminy ani poprzedniej działki i nie przelatuj do centrum miasta.
    const [lon, lat] = m.c; app.clearPlace?.(); map.stop(); map.jumpTo({ pitch: 0, bearing: 0 });
    app.markPoint([lon, lat]); app.framePoint(lon, lat, 16);
    const tenPas = pas;
    try { await window.MunicipalityContext.ready(); const k = window.MunicipalityContext.local(lon, lat); if (k && pas === tenPas) await window.PLOTS_GMINY?.setContext?.(k); } catch { /* sama mapa wystarczy */ }
  }
  /* „Zobacz na mapie”: przy jednym miejscu prowadzi do niego, przy kilku albo żadnym zostawia widok z opowieści */
  const naWidok = () => naMape(lista.length < 2 ? cel : null);
  return { klik, trafiony, naWidok, akcje, kregi, wKarcie, zamknij, otwarty: () => !!pop, bezPasa, pokaz, naMape };
};
