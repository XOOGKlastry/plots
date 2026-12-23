/* Opowieści bliżej mapy:
   1) punkt na mapie (albo przycisk z jego nazwą w karcie) otwiera dymek ze zdjęciami miejsca: najpierw zdjęcie z innego kroku opowieści
      albo własne zdjęcie zamku, potem zdjęcia z gminy (data/foto, Wikimedia Commons), i odnośniki do innych opowieści o tym miejscu;
   2) „Zobacz na mapie” przechodzi w to miejsce na zwykłej mapie, a tam czeka przycisk „Wróć do opowieści”.
   Stan opowieści trzyma opowiesci.js i podaje go tutaj przez ctx. */
window.OPOWIESCI_PUNKTY = function (ctx) {
  "use strict";
  const { app, map, esc, ic, calm, padding, wszystkie, stan, idz, otworz, wyjdz } = ctx;
  const css = document.createElement("style");
  css.textContent = `
.op-pop{z-index:61}.op-pop .maplibregl-popup-content{padding:0;width:270px;border-radius:16px;overflow:hidden;box-shadow:0 12px 40px rgba(20,30,60,.28);font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1c1e}
.op-pop .maplibregl-popup-close-button{top:7px;right:7px;z-index:2;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.94);color:#1c1c1e;font-size:20px;line-height:30px;padding:0;box-shadow:0 1px 5px rgba(0,0,0,.25)}
.op-ph{position:relative;height:min(152px,21vh);background:#eceef2}.op-ph>button{border:0;cursor:pointer}
.op-ph .op-zd{display:block;width:100%;height:100%;padding:0;background:none;cursor:zoom-in}.op-ph img{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}.op-ph img.ok{opacity:1}
.op-ph .op-st{position:absolute;top:50%;width:34px;height:34px;margin-top:-17px;border-radius:50%;background:rgba(255,255,255,.94);color:#1c1c1e;display:grid;place-items:center;box-shadow:0 1px 5px rgba(0,0,0,.25)}.op-ph .op-st .ic{width:16px;height:16px}
.op-ph .op-st[data-o="-1"]{left:7px}.op-ph .op-st[data-o="1"]{right:7px}
.op-ph u{position:absolute;left:8px;bottom:8px;padding:2px 8px;border-radius:999px;background:rgba(20,22,28,.72);color:#fff;font-size:11.5px;font-weight:600;text-decoration:none}
.op-pb{padding:10px 12px 12px}.op-pb>b{display:block;font-size:16px;line-height:1.2}.op-pb>p{margin:3px 0 0;font-size:13px;color:#495057}
.op-pb .op-au{height:28px;margin:6px 0 8px;overflow:hidden;font-size:10.5px;line-height:14px;color:#6b7280}.op-pb .op-au a{color:inherit}
.op-pb button{display:flex;align-items:center;gap:7px;width:100%;min-height:40px;margin-top:6px;padding:7px 10px;border:0;border-radius:11px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.25 system-ui,sans-serif;text-align:left;cursor:pointer}.op-pb button .ic{width:17px;height:17px;flex:none}
.op-dwa{display:flex;gap:6px}.op-pb button.op-g1{background:var(--op-c,#1c1c1e);color:#fff}.op-pop :focus-visible,.op-mj :focus-visible,.op-powrot :focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
.op-mj{display:flex;flex-wrap:wrap;gap:7px;max-height:200px;overflow:auto;padding:12px 20px 4px;border-top:1px solid #eceef1}.op-mj button{display:flex;align-items:center;gap:6px;min-height:38px;padding:6px 12px 6px 9px;border:0;border-radius:999px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.1 system-ui,sans-serif;cursor:pointer;transition:background .15s}
.op-mj button:hover{background:#e6e9ed}.op-mj button .ic{width:16px;height:16px;flex:none;color:var(--op-c)}.op-mj .op-namape{background:color-mix(in srgb,var(--op-c) 13%,#fff)}.op-mj .op-namape:hover{background:color-mix(in srgb,var(--op-c) 22%,#fff)}
.op-powrot{position:fixed;z-index:6;left:calc(50% + 150px);bottom:84px;transform:translateX(-50%);display:flex;align-items:stretch;max-width:min(400px,calc(100vw - 440px));border-radius:999px;background:#fff;box-shadow:0 8px 30px rgba(20,30,60,.26);overflow:hidden;font:600 14.5px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}
.op-powrot button{border:0;background:none;color:#1c1c1e;font:inherit;cursor:pointer;min-height:48px}.op-powrot .op-wr{display:flex;align-items:center;gap:9px;min-width:0;padding:0 6px 0 8px;text-align:left}.op-powrot .op-wr>i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--op-c);color:#fff}.op-powrot .op-wr .ic{width:17px;height:17px}
.op-powrot span{min-width:0}.op-powrot small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:500;color:#5f636c}.op-powrot .op-xx{flex:none;width:44px;color:#5f636c;font-size:20px}
body:is(.op-open,.op-menu-on,.stats-open,.dash-open,.struct-open,.distance-mode,.transit-module,.layers-open) .op-powrot{display:none}
body:not(.no-anim) .op-powrot{animation:op-pw .35s cubic-bezier(.2,1.1,.4,1)}@keyframes op-pw{from{opacity:0;transform:translate(-50%,14px)}}
@media (max-width:1100px) and (min-width:768px){.op-powrot{left:calc(50% + 180px)}}
@media (max-width:767px){.op-powrot{left:14px;right:72px;bottom:auto;top:calc(130px + env(safe-area-inset-top));transform:none;max-width:none;justify-content:space-between}body.op-powrot-on .ext-chip{top:calc(env(safe-area-inset-top) + 190px)}@keyframes op-pw{from{opacity:0;transform:translateY(-12px)}}
  .op-mj{flex-wrap:nowrap;overflow-x:auto;padding:10px 16px 2px;scrollbar-width:none}.op-mj::-webkit-scrollbar{display:none}.op-mj button{flex:none}
  .op-pop .maplibregl-popup-content{width:250px}.op-pb .op-au{height:14px;margin:4px 0 4px;white-space:nowrap;text-overflow:ellipsis}.op-pb>b{font-size:15px}}`;
  document.head.append(css);

  const km = (a, b) => Math.hypot((a[0] - b[0]) * 68, (a[1] - b[1]) * 111);
  const czysty = h => { const d = document.createElement("i"); d.innerHTML = String(h || "").replace(/<br>/g, " · "); return d.textContent.trim(); };
  const plik = (f, a, l, c) => { const u = encodeURIComponent(f.replace(/ /g, "_")), s = `https://commons.wikimedia.org/wiki/Special:FilePath/${u}`; return { f, a, l, c, m: s + "?width=500", t: s + "?width=1280", u: `https://commons.wikimedia.org/wiki/File:${u}` }; };

  /* Kroki o jednym miejscu: z nich biorą się zdjęcia do map zbiorczych i odnośniki „Tu też”. */
  let spis = null;
  const miejsca = () => spis = spis || wszystkie().flatMap(s => s.steps.flatMap((st, i) => st.k?.f && st.k.x?.length === 1 ? [{ s, st, i, c: st.k.x[0][0] }] : []));
  async function zdjecia(m) {
    const { story, idx } = stan(), q = m.q || {}, lista = [], blisko = miejsca().filter(x => km(x.c, m.c) < 3 && !(x.s === story && x.i === idx)).sort((a, b) => km(a.c, m.c) - km(b.c, m.c));
    const tu = blisko.find(x => x.s === story), inne = blisko.filter((x, i) => x.s !== story && blisko.findIndex(y => y.s === x.s) === i).slice(0, 1);
    if (q.it) lista.push(plik(q.it, q.ia, q.il, q.n));
    { const o = story?.steps[idx]?.k, f = o?.f && o.x?.length === 1 && (await ctx.foto())?.[o.f]; if (f) lista.push(plik(f[0], f[1], f[2], o.n)); }
    if (tu) { const f = (await ctx.foto())?.[tu.st.k.f]; if (f) lista.push(plik(f[0], f[1], f[2], tu.st.k.n)); }
    let gmina = "";
    try { await window.MunicipalityContext.ready(); const k = window.MunicipalityContext.local(m.c[0], m.c[1]);
      if (k) { gmina = ctx.gmName(k); for (const p of (await window.GminaWiki.loadPhotos(k)).slice(0, 8)) lista.push({ ...p, m: String(p.t).replace(/\/\d+px-/, "/500px-"), g: gmina }); } } catch { /* bez zdjęć z gminy */ }
    if (!lista.length) { const o = stan().story?.steps[idx]?.k, f = o?.f && (await ctx.foto())?.[o.f]; if (f) lista.push(plik(f[0], f[1], f[2], o.n)); }
    return { lista, tu, inne, gmina };
  }

  /* ---------- dymek ---------- */
  let pop = null, nr = 0;
  function zamknij() { nr++; if (pop) { const p = pop; pop = null; p.remove(); } }
  const podpis = p => `${esc(p.c || (p.g ? `Zdjęcie z gminy ${p.g}` : ""))}${p.c || p.g ? ". " : ""}<a href="${esc(p.u)}" target="_blank" rel="noopener">Fot. ${esc(p.a || "autor nieznany")}, ${esc(p.l || "licencja w opisie")}</a>`;
  /* Dymek zawsze nad punktem; mapa przesuwa się tylko o tyle, ile trzeba, żeby było go widać w całości. */
  function dosun() { const e = pop?.getElement()?.querySelector(".maplibregl-popup-content"); if (!e) return; if (map.isMoving()) { map.once("moveend", dosun); return; } const q = map.project(pop.getLngLat()), w = e.offsetWidth / 2, dol = q.y - 23, b = { left: q.x - w, right: q.x + w, top: dol - e.offsetHeight, bottom: dol }; // z punktu, nie z ekranu: dymek rośnie w animacji
    const p = padding(), g = 12, L = p.left - 20 + g, R = innerWidth - g, T = g, B = innerHeight - p.bottom + g;
    const dx = b.left < L ? b.left - L : b.right > R ? b.right - R : 0, dy = b.top < T ? b.top - T : b.bottom + 16 > B ? Math.min(b.bottom + 16 - B, b.top - T) : 0;
    if (dx || dy) map.panBy([dx, dy], { duration: calm() ? 0 : 420 }); }
  async function pokaz(m) {
    zamknij(); const my = nr, { story } = stan(), opis = czysty(m.t).replace(m.l, "").replace(/^[\s·]+/, "");
    const bl = ctx.blisko?.(m), box = document.createElement("div"); box.style.setProperty("--op-c", story?.color || "#1c1c1e");
    box.innerHTML = `${m.q?.bz ? "" : `<div class="op-ph"><button type="button" class="op-zd" aria-label="Powiększ zdjęcie"><img alt=""></button></div>`}<div class="op-pb"><b>${esc(m.l || czysty(m.t) || "To miejsce")}</b>${opis && m.l ? `<p>${esc(opis)}</p>` : ""}${m.q?.bz ? "" : `<div class="op-au">Szukam zdjęć…</div>`}<div class="op-li"></div><div class="op-dwa">${bl ? `<button type="button" class="op-g1" data-op-zbliz>${ic("magnifying-glass")}Z bliska</button>` : ""}<button type="button" class="${bl ? "" : "op-g1"}" data-op-tam>${ic("map-trifold")}${bl ? "Na mapie" : "Zobacz na mapie"}</button></div></div>`;
    const p = pop = new maplibregl.Popup({ className: "op-pop", anchor: "bottom", offset: 13, maxWidth: "none", closeOnClick: false, focusAfterOpen: false }).setLngLat(m.c).setDOMContent(box).addTo(map);
    p.on("close", () => { if (pop === p) { pop = null; nr++; } });
    p.getElement().querySelector(".maplibregl-popup-close-button")?.setAttribute("aria-label", "Zamknij");
    dosun();
    if (bl) box.querySelector("[data-op-zbliz]").onclick = () => ctx.zbliz(bl);
    box.querySelector("[data-op-tam]").onclick = () => naMape(m);
    window.Track?.("opowiesc-punkt", { id: story?.id });
    if (m.q?.bz) return; // punkt bez zdjęć (krasnal): sama nazwa, bo przypadkowe zdjęcia z gminy wprowadzałyby w błąd
    const z = await zdjecia(m).catch(() => ({ lista: [], inne: [] })); if (my !== nr || pop !== p) return;
    const li = box.querySelector(".op-li"), odn = (x, t) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `${ic("book-open")}<span>${t}</span>`; b.onclick = () => { zamknij(); x.s === stan().story ? idz(x.i) : otworz(x.s.id, x.i); }; li.append(b); };
    if (z.tu) odn(z.tu, `Czytaj: ${esc(z.tu.st.title)}`); else for (const x of z.inne || []) odn(x, `Tu też: ${esc(x.st.title)}`);
    const ph = box.querySelector(".op-ph"), au = box.querySelector(".op-au"), im = ph.querySelector("img");
    if (!z.lista.length) { ph.remove(); au.remove(); requestAnimationFrame(dosun); return; }
    let i = 0;
    const rys = () => { const q = z.lista[i]; im.classList.remove("ok"); im.onload = () => { im.style.objectFit = im.naturalHeight > im.naturalWidth ? "contain" : ""; im.classList.add("ok"); };
      im.onerror = () => { z.lista.splice(i, 1); if (!z.lista.length) { ph.remove(); au.remove(); return; } i %= z.lista.length; rys(); };
      im.src = q.m; im.alt = q.c || `${m.l || ""} (${q.g || ""})`; au.innerHTML = podpis(q); const u = ph.querySelector("u"); if (u) u.textContent = `${i + 1} z ${z.lista.length}`; };
    if (z.lista.length > 1) ph.insertAdjacentHTML("beforeend", `<button type="button" class="op-st" data-o="-1" aria-label="Poprzednie zdjęcie">${ic("caret-left")}</button><button type="button" class="op-st" data-o="1" aria-label="Następne zdjęcie">${ic("caret-right")}</button><u></u>`);
    let x0 = null, przes = false;
    const krok = o => { i = (i + o + z.lista.length) % z.lista.length; rys(); };
    ph.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; przes = false; }, { passive: true });
    ph.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 35) { przes = true; krok(dx < 0 ? 1 : -1); } }, { passive: true });
    ph.onclick = e => { const s = e.target.closest(".op-st"); if (s) krok(+s.dataset.o); else if (e.target.closest(".op-zd") && !przes) window.GminaWiki?.openPhoto?.(z.lista, i, m.l || "Zdjęcie"); przes = false; };
    rys(); requestAnimationFrame(dosun);
  }

  /* ---------- punkty pod palcem ---------- */
  const WARSTWY = ["op-v-p", "op-v-t", "op-rec-p", "op-c", "op-ct"];
  function trafiony(pkt, r) {
    const l = WARSTWY.filter(i => map.getLayer(i)); if (!l.length) return null;
    const f = map.queryRenderedFeatures([[pkt.x - r, pkt.y - r], [pkt.x + r, pkt.y + r]], { layers: l }).filter(x => x.geometry.type === "Point" && (x.properties.l || x.properties._l || x.properties.n || x.properties.t)); if (!f.length) return null;
    const d = x => { const p = map.project(x.geometry.coordinates); return Math.hypot(p.x - pkt.x, p.y - pkt.y) - (x.properties.l ? 6 : 0); };
    const w = f.sort((a, b) => d(a) - d(b))[0], q = w.properties;
    return { c: w.geometry.coordinates.slice(0, 2), l: String(q.l || q._l || q.n || ""), t: q.t || "", q };
  }
  /* Karta: przyciski z nazwami miejsc i przejście do mapy. */
  let cel = null, lista = [];
  function akcje(feats) {
    const m = []; for (const f of feats || []) { const q = f.properties || {}, l = q.l || q._l; if (f.geometry?.type === "Point" && l && !m.some(x => x.l === String(l))) m.push({ c: f.geometry.coordinates.slice(0, 2), l: String(l), t: q.t || "", q }); }
    lista = m.length > 14 ? [] : m; cel = m[0] || null; if (!cel && stan().story?.kind === "rec") { let c = feats?.[0]?.geometry?.coordinates; while (Array.isArray(c?.[0])) c = c[Array.isArray(c[0][0]) ? 0 : c.length >> 1]; if (c) cel = { c: c.slice(0, 2) }; }
    if (!cel) return "";
    return `<div class="op-mj" aria-label="Miejsca z tego kroku">${m.length < 2 ? `<button type="button" class="op-namape" data-op-mapa>${ic("map-trifold")}Zobacz na mapie</button>` : ""}${lista.map((x, i) => `<button type="button" data-op-m="${i}">${ic("image")}${esc(x.l)}</button>`).join("")}${m.length > 14 ? `<button type="button" data-op-los>${ic("image")}Dotknij punktu, zobacz zdjęcia</button>` : ""}</div>`;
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
  function klik(e) { const m = trafiony(e.point, app.isMobile() ? 16 : 7); if (m) { pokaz(m); return true; } zamknij(); return false; }
  function wKarcie(e) { const b = e.target.closest("[data-op-m]"); if (b) { pokaz(lista[+b.dataset.opM]); return true; } if (e.target.closest("[data-op-mapa]")) { naMape(cel); return true; }
    if (e.target.closest("[data-op-los]")) { app.toast?.("Dotknij dowolnego punktu na mapie"); return true; }
    const z = e.target.closest(".op-foto img"); if (z) { const I = [...z.closest(".op-sc").querySelectorAll(".op-foto img")]; // wszystkie zdjęcia kroku, od klikniętego
      window.GminaWiki?.openPhoto?.(I.map(q => { const a = q.closest("figure").querySelector("figcaption a"), [, au = "", li = ""] = a?.textContent.match(/^\S+\s(.*),\s([^,]*)$/) || []; return { f: q.alt, c: q.alt, t: q.src.replace(/width=\d+/, "width=1280"), a: au, l: li, u: a?.href || "" }; }), I.indexOf(z), z.alt); return true; }
    return false; }

  /* ---------- na mapę i z powrotem ---------- */
  let pas = null;
  function bezPasa(historia = true) { if (!pas) return; pas.remove(); pas = null; document.body.classList.remove("op-powrot-on"); if (historia) window.UIHistory?.dismiss?.("oppowrot"); }
  async function naMape(m) {
    if (!m) return; const { story, idx } = stan(); if (!story) return; const w = { id: story.id, i: idx, t: story.title, c: story.color };
    zamknij(); wyjdz(); bezPasa();
    pas = document.createElement("div"); pas.className = "op-powrot"; pas.style.setProperty("--op-c", w.c);
    pas.innerHTML = `<button type="button" class="op-wr"><i>${ic("caret-left")}</i><span>Wróć do opowieści<small>${esc(w.t)}</small></span></button><button type="button" class="op-xx" aria-label="Zostań na mapie">×</button>`;
    document.body.append(pas); document.body.classList.add("op-powrot-on");
    pas.querySelector(".op-wr").onclick = () => { bezPasa(); otworz(w.id, w.i); }; pas.querySelector(".op-xx").onclick = () => bezPasa();
    window.UIHistory?.open("oppowrot", () => { if (!pas) return; bezPasa(false); setTimeout(() => otworz(w.id, w.i), 0); }); // wstecz w telefonie też wraca do opowieści
    if (app.isMobile()) app.snap("peek");
    const [lon, lat] = m.c; app.markPoint([lon, lat]); app.framePoint(lon, lat, 14.5); window.Track?.("opowiesc-mapa", { id: w.id });
    try { await window.MunicipalityContext.ready(); const k = window.MunicipalityContext.local(lon, lat); if (k && pas) { await window.PLOTS_GMINY?.setContext?.(k); if (!app.isMobile() && pas) app.showGmina(); } } catch { /* sama mapa wystarczy */ }
  }
  return { klik, trafiony, akcje, kregi, wKarcie, zamknij, otwarty: () => !!pop, bezPasa, pokaz, naMape };
};
