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
.op-mj{display:contents}.op-mj button small{display:block;max-width:230px;margin-top:2px;overflow:hidden;font-size:11.5px;font-weight:500;line-height:1.2;color:#4c555b;text-align:left;text-overflow:ellipsis;white-space:nowrap}.op-mj button{display:flex;align-items:center;gap:6px;min-height:44px;padding:6px 12px 6px 9px;border:0;border-radius:999px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.1 var(--ui,system-ui,sans-serif);cursor:pointer;transition:background .15s}
.op-mj button:hover{background:#e6e9ed}.op-mj button .ic{width:16px;height:16px;flex:none;color:var(--op-c)}.op-mj .op-namape{background:color-mix(in srgb,var(--op-c) 13%,#fff)}.op-mj .op-namape:hover{background:color-mix(in srgb,var(--op-c) 22%,#fff)}
.op-powrot{position:fixed;z-index:6;left:calc(50% + 150px);bottom:84px;transform:translateX(-50%);display:flex;align-items:stretch;max-width:min(400px,calc(100vw - 440px));border-radius:999px;background:#fff;box-shadow:0 8px 30px rgba(20,30,60,.26);overflow:hidden;font:600 14.5px/1.2 var(--ui,system-ui,sans-serif)}
.op-powrot button{border:0;background:none;color:#1c1c1e;font:inherit;cursor:pointer;min-height:48px}.op-powrot .op-wr{display:flex;align-items:center;gap:9px;min-width:0;padding:0 6px 0 8px;text-align:left}.op-powrot .op-wr>i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--op-c);color:#fff}.op-powrot .op-wr .ic{width:17px;height:17px}
.op-powrot span{min-width:0}.op-powrot small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:500;color:#5f636c}.op-powrot u{text-decoration:none}.op-powrot .op-li{flex:none;display:flex;align-items:center;gap:6px;padding:0 10px;border-left:1px solid #e6eaec;color:#254b5d}.op-powrot .op-li .ic{width:18px;height:18px}.op-powrot .op-xx{flex:none;width:44px;color:#5f636c;font-size:20px}
body:is(.op-open,.op-menu-on,.stats-open:not(.op-powrot-stat),.dash-open,.struct-open,.distance-mode,.transit-module,.layers-open) .op-powrot{display:none}
body:not(.no-anim) .op-powrot{animation:op-pw .35s cubic-bezier(.2,1.1,.4,1)}@keyframes op-pw{from{opacity:0;transform:translate(-50%,14px)}}
@media (max-width:1100px) and (min-width:768px){.op-powrot{left:calc(50% + 180px)}}
@media (max-width:767px){.op-powrot{left:72px;right:72px;bottom:auto;top:calc(130px + env(safe-area-inset-top));transform:none;max-width:none;justify-content:space-between}.op-powrot:has(.op-li) u{display:none}.op-powrot .op-li{padding:0 9px;font-size:13.5px}body.op-powrot-on #mpKamerdyner .mk-ball{min-width:46px;width:46px;height:46px;padding:1px}body.op-powrot-on #mpKamerdyner .mk-launch-label{display:none}body.op-powrot-on .ext-chip{top:calc(env(safe-area-inset-top) + 190px)}@keyframes op-pw{from{opacity:0;transform:translateY(-12px)}}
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
  let cel = null, lista = [], krok = [], dane = null, licz = null;
  /* Warstwa mapy, która należy do tego kroku (opowiesci-warstwy.js), i jej nazwa z panelu warstw. */
  const polska = () => { const { story, idx } = stan(), q = story && window.OPOWIESCI_WARSTWY?.dla(story.id, story.steps[idx]?.title); return q?.stat ? q : null; };
  function warstwaKroku() {
    const { story, idx } = stan(), q = story && window.OPOWIESCI_WARSTWY?.dla(story.id, story.steps[idx]?.title); if (!q?.id || !document.getElementById(q.id)) return null;
    const L = q.id.startsWith("x-") ? window.ExtraLayers?.LAYERS.find(x => "x-" + x.id === q.id) : null; if (q.id.startsWith("x-") && !L) return null;
    const napis = L?.tematy?.find(t => t[0] === q.w)?.[1] || L?.label || document.getElementById(q.id).closest(".layer-entry")?.querySelector(".sw div")?.firstChild?.textContent.trim() || "";
    const ma = !!L && !!window.ExtraLayers.maListe?.(L.id); return { ...q, L, napis, lista: ma, kafle: ma && !!(L.tiles || L.vtiles) }; // lista z kafli bierze to, co widać, więc otwiera się na mapie z włączoną warstwą
  }
  const klucz = () => { const { story, idx } = stan(), s = story?.steps[idx]; return (story?.kind === "top" || story?.kind === "groups") && s?.key || polska()?.stat || null; };
  function akcje(feats, d) {
    const m = []; krok = feats || []; dane = d || { feats: krok }; const LO = window.ListaObiektow, warstwa = d ? warstwaKroku() : null, rek = stan().story?.kind === "rec"; licz = LO && d && !rek ? LO.policz(dane) : { razem: 0, klasy: [] };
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
    const direct = `<button type="button" class="op-namape" data-op-mapa aria-label="Zobacz na mapie${m.length < 2 && cel ? ": " + esc(nazwa(cel)) : ""}">${ic("map-trifold")}<span>Zobacz na mapie${warstwa?.napis || polska() ? `<small>${esc(warstwa?.napis || polska().napis)}</small>` : ""}</span></button>`;
    const guziki = lista.map((x, i) => `<button type="button" data-op-m="${i}" aria-label="Miejsce: ${esc(x.l)}">${ic("map-pin")}${esc(x.l)}${ic("caret-right")}</button>`).join("");
    return `<div class="op-mj" aria-label="Miejsca z tego kroku">${direct}${lista.length > 2 ? "" : guziki}${guzikListy(warstwa)}</div>`;
  }
  /* Od trzech obiektów krok ma własną listę. Gdy pokazuje jedno miejsce albo nic, lista bierze się z całej warstwy. */
  /* Obiekty bez nazw (tory, wały, wyciągi) mają lepszą listę w swojej warstwie. */
  const zrodloListy = w => dane?.ranking ? "ranking" : licz?.bezNazw && w?.lista ? "warstwa" : licz?.razem > 2 && (!licz.bezNazw || licz.miejsc > 2) ? "krok" : w?.lista ? "warstwa" : licz?.gminy ? "krok" : null;
  function guzikListy(w) {
    const z = zrodloListy(w), n = z === "krok" ? (licz.razem || licz.klasy.reduce((a, b) => a + b, 0)) : z === "ranking" ? dane.ranking.length : 0; ctx.pigulka?.(z ? n : -1); if (!z) return "";
    return `<button type="button" data-op-lista>${ic("list-bullets")}<span>${z === "warstwa" ? `Lista<small>${esc(w.napis)}</small>` : z === "ranking" || (licz.gminy && licz.razem < 3) ? `Lista gmin (${n.toLocaleString("pl-PL")})` : `Lista (${n.toLocaleString("pl-PL")})`}</span></button>`;
  }
  /* Otwiera listę w miejscu karty. klasa: numer wiersza legendy. */
  async function otworzListe(klasa = null) {
    const LO = window.ListaObiektow, { story, idx } = stan(); if (!LO || !story) return; const w = warstwaKroku(), z = klasa != null && !(licz.bezNazw && w?.lista) ? "krok" : zrodloListy(w), st = story.steps[idx], d = dane; if (!z) return;
    const kolor = story.color, opow = { nad: story.title, kolor, lec: ctx.lec, dzialania: q => dzialania(q) }; ctx.stop?.();
    if (z === "warstwa" && w.kafle) { const barwaK = klasa != null ? d.leg?.[klasa]?.[0] : null; naWidok(); const ten = pas; await new Promise(r => { const t = setTimeout(r, 2500); map.once("idle", () => { clearTimeout(t); r(); }); }); if (pas === ten && ten) LO.warstwa(w.L.id, { kolorKlasy: barwaK }); return; }
    if (z === "warstwa") { if (w.w) window.ExtraLayers.temat(w.L.id, w.w); return LO.warstwa(w.L.id, { opow, kolorKlasy: klasa != null ? d.leg[klasa][0] : null }); }
    try { await LO.przygotuj(); } catch { /* bez gmin lista też działa */ } if (stan().story !== story || stan().idx !== idx) return;
    if (z === "ranking") return LO.pokaz({ ...opow, tytul: st.title, opow: true, klasy: d.klasy || [], P: d.ranking, klasa });
    const { klasy, P, G } = LO.zKroku({ ...d, kolor }), wszystkie = klasa != null && klasy[klasa] && !P.some(q => q.k === klasa) ? G : P.length > 2 || !G.length ? P : G;
    LO.pokaz({ ...opow, tytul: st.title, opow: true, klasy: klasy.map((k, i) => ({ ...k, ile: wszystkie.reduce((s, q) => s + (q.k === i ? q.ile : 0), 0) })), P: wszystkie, klasa, naKlase: i => ctx.naKlase?.(i == null ? null : klasy[i].kolor) });
  }
  function dzialania(q) {
    const f = q.F[0], jeden = q.F.length === 1 && f.geometry.type === "Point", m = jeden ? { c: f.geometry.coordinates.slice(0, 2), l: q.n, t: f.properties.t || "", q: f.properties } : null, D = [["Zobacz na mapie", "map-trifold", () => { window.ListaObiektow.zamknij(true); naMape(m || { c: q.at || srodekRamki(q.F), l: q.n, t: "", ramka: window.ListaObiektow.ramka(q.F), q: {} }); }]];
    if (m) { const bl = ctx.blisko?.(m); if (bl) D.push(["Z bliska", "magnifying-glass", () => { window.ListaObiektow.zamknij(true); ctx.zbliz(bl); }]); if (zdjecie(m)) D.push(["Zdjęcie", "image", () => pokaz(m)]); } return D;
  }
  const srodekRamki = F => { const r = window.ListaObiektow.ramka(F); return r ? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2] : null; };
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
    const kl = e.target.closest("[data-op-klasa]"); if (kl) { otworzListe(+kl.dataset.opKlasa); return true; } if (e.target.closest("[data-op-lista]")) { otworzListe(); return true; }
    const z = e.target.closest(".op-foto img"); if (z) { const I = [...z.closest(".op-sc").querySelectorAll(".op-foto img")]; // wszystkie zdjęcia kroku, od klikniętego
      window.GminaWiki?.openPhoto?.(I.map(q => { const a = q.closest("figure").querySelector("figcaption a"), [, au = "", li = ""] = a?.textContent.match(/^\S+\s(.*),\s([^,]*)$/) || []; return { f: q.alt, c: q.alt, t: q.src.replace(/width=\d+/, "width=1280"), a: au, l: li, u: a?.href || "" }; }), I.indexOf(z), z.alt); return true; }
    return false; }

  /* ---------- na mapę i z powrotem ---------- */
  let pas = null, slad = null;
  /* Krok z wieloma punktami: idą z czytelnikiem na zwykłą mapę i znikają razem z paskiem „Wróć do opowieści”. */
  const SLAD = ["op-tam-t", "op-tam-p", "op-tam-l", "op-tam-f"];
  function rysujSlad() {
    if (!slad || !map.style?._loaded || map.getSource("op-tam")) return; const pkt = ["==", ["geometry-type"], "Point"], kol = ["coalesce", ["get", "c"], slad.c], napis = ["coalesce", ["get", "l"], ["get", "_l"], ""];
    map.addSource("op-tam", { type: "geojson", data: { type: "FeatureCollection", features: slad.f } });
    map.addLayer({ id: "op-tam-f", type: "fill", source: "op-tam", filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]], paint: { "fill-color": kol, "fill-opacity": .42 } });
    map.addLayer({ id: "op-tam-l", type: "line", source: "op-tam", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": kol, "line-width": 2.5 } });
    map.addLayer({ id: "op-tam-p", type: "circle", source: "op-tam", filter: ["all", pkt, ["!=", ["coalesce", ["get", "r"], 5], 0]], paint: { "circle-color": kol, "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 4, 12, 7], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
    map.addLayer({ id: "op-tam-t", type: "symbol", source: "op-tam", filter: ["all", pkt, ["!=", napis, ""]], layout: { "text-field": napis, "text-font": ["Barlow Semi Condensed Medium"], "text-size": 13, "text-max-width": 11, "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": .8, "text-optional": true }, paint: { "text-color": "#1c1c1e", "text-halo-color": "#fff", "text-halo-width": 1.8 } });
  }
  function bezSladu() { if (!slad) return; slad = null; map.off("styledata", rysujSlad); for (const i of SLAD) if (map.getLayer(i)) map.removeLayer(i); if (map.getSource("op-tam")) map.removeSource("op-tam"); }
  /* Przełącznik warstwy jak kliknięty ręcznie; przed zmianą zapamiętujemy, co było włączone. */
  const przelacz = (id, on) => { const cb = document.getElementById(id); if (cb && cb.checked !== on) { cb.checked = on; cb.dispatchEvent(new Event("change", { bubbles: true })); } };
  const wlaczone = () => [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(Boolean);
  function wlaczWarstwe(q) { const byly = wlaczone(); if (q.w && q.L) window.ExtraLayers.temat(q.L.id, q.w); przelacz(q.id, true); return byly; }
  /* wraca układ warstw sprzed przejścia, o ile nikt w tym czasie nie wybrał innej warstwy */
  function przywroc(w) { if (!w?.warstwa || !document.getElementById(w.warstwa.id)?.checked) return; if (!w.byly.includes(w.warstwa.id)) przelacz(w.warstwa.id, false); for (const id of w.byly) przelacz(id, true); }
  /* Czy warstwa sama pokazuje obiekty kroku? Wtedy nie rysujemy ich drugi raz. */
  async function pokrywa(q, F) {
    if (!q?.L || !F.length || q.L.tiles || q.L.vtiles || q.L.rtiles) return false; let d; try { d = await window.ExtraLayers.data(q.L.id); if (q.L.toGeo) d = q.L.toGeo(d); } catch { return false; }
    const S = F.length > 12 ? Array.from({ length: 12 }, (_, i) => F[Math.floor(i * F.length / 12)]) : F, C = S.map(f => { const r = window.ListaObiektow.ramka([f]); return f.geometry.type === "Point" ? f.geometry.coordinates : r && [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; }).filter(valid), jest = C.map(() => false); let zostalo = C.length;
    const blisko = c => { for (let i = 0; i < C.length; i++) if (!jest[i] && Math.abs(c[0] - C[i][0]) < .02 && km(c, C[i]) < 1) { jest[i] = true; zostalo--; } }, po = c => { if (!zostalo) return; if (typeof c[0] === "number") blisko(c); else for (const x of c) po(x); };
    for (const f of d.features || []) { if (!zostalo) break; if (f.geometry && (!q.L.lista || q.L.lista(f.properties || {}))) po(f.geometry.coordinates); } return zostalo <= C.length * .35;
  }
  function bezPasa(historia = true) { if (!pas) return; window.ListaObiektow?.zamknij(true); bezSladu(); pas.remove(); pas = null; document.body.classList.remove("op-powrot-on", "op-powrot-stat"); if (historia) window.UIHistory?.dismiss?.("oppowrot"); }
  async function naMape(m) {
    if (m && !valid(m.c)) return; const { story, idx } = stan(); if (!story) return; const w = { id: story.id, i: idx, t: story.title, c: story.color, n: m ? nazwa(m) : story.steps[idx].title };
    const warstwa = warstwaKroku(), k = m ? null : klucz(), d = dane, ile = licz; let zostaje = m ? [] : krok.filter(f => f.geometry && !f.properties?.bp).slice(0, 5000);
    if (!m && !warstwa && !k && d?.fill && d.leg?.length && !zostaje.length) zostaje = d.gminy.flatMap(f => { const c = d.fill(f.properties.k); return c ? [{ type: "Feature", geometry: f.geometry, properties: { c } }] : []; });
    zamknij(); wyjdz(); bezPasa(); w.warstwa = warstwa; w.byly = warstwa ? wlaczWarstwe(warstwa) : [];
    pas = document.createElement("div"); pas.className = "op-powrot"; pas.style.setProperty("--op-c", w.c);
    pas.innerHTML = `<button type="button" class="op-wr" aria-label="Wróć do opowieści: ${esc(w.t)}"><i>${ic("caret-left")}</i><span>Wróć<u> do opowieści</u><small>${esc(w.n)}</small></span></button>${warstwa?.lista || (!m && ile?.razem > 2) ? `<button type="button" class="op-li" aria-label="Lista obiektów">${ic("list-bullets")}Lista</button>` : ""}<button type="button" class="op-xx" aria-label="Zostań na mapie">×</button>`;
    document.body.append(pas); document.body.classList.add("op-powrot-on");
    if (k) document.body.classList.add("op-powrot-stat");
    const wroc = historia => { bezPasa(historia); przywroc(w); if (k) window.StatsMap?.close?.(); };
    pas.querySelector(".op-li")?.addEventListener("click", () => { if (warstwa?.lista) window.ListaObiektow.warstwa(warstwa.L.id); else listaNaMapie(d, w); });
    pas.querySelector(".op-wr").onclick = () => { wroc(); otworz(w.id, w.i); }; pas.querySelector(".op-xx").onclick = () => bezPasa();
    window.UIHistory?.open("oppowrot", () => { if (!pas) return; wroc(false); setTimeout(() => otworz(w.id, w.i), 0); }); // wstecz w telefonie też wraca do opowieści
    window.Track?.("opowiesc-mapa", { id: w.id }); if (k) { window.StatsMap?.open?.(k, { keepView: true }); return; } if (!m) { if (zostaje.length) { const tenPas = pas; pokrywa(warstwa, zostaje).then(jest => { if (jest || pas !== tenPas) return; slad = { f: zostaje, c: w.c || "#306078" }; map.on("styledata", rysujSlad); rysujSlad(); });
      const P = zostaje.flatMap(f => f.geometry.type === "Point" ? [f.geometry.coordinates] : (f.geometry.coordinates || []).flat(9).reduce((o, v, i, t) => i % 2 ? o : (o.push([v, t[i + 1]]), o), [])).filter(valid);
      if (P.length) app.frame?.([Math.min(...P.map(c => c[0])), Math.min(...P.map(c => c[1])), Math.max(...P.map(c => c[0])), Math.max(...P.map(c => c[1]))], 16); } return; } // krok bez jednego miejsca: zwykła mapa w tym samym kadrze
    // Nie otwieraj karty gminy ani poprzedniej działki i nie przelatuj do centrum miasta.
    const [lon, lat] = m.c; app.clearPlace?.(); map.stop(); map.jumpTo({ pitch: 0, bearing: 0 });
    app.markPoint([lon, lat]); if (m.ramka) app.frame(m.ramka, 15); else app.framePoint(lon, lat, warstwa ? 14 : 16); // z warstwą trochę dalej, żeby było widać sąsiednie obiekty
    const tenPas = pas;
    try { await window.MunicipalityContext.ready(); const k = window.MunicipalityContext.local(lon, lat); if (k && pas === tenPas) await window.PLOTS_GMINY?.setContext?.(k); } catch { /* sama mapa wystarczy */ }
  }
  /* Lista obiektów kroku na zwykłej mapie, gdy nie ma dla nich warstwy */
  async function listaNaMapie(d, w) {
    const LO = window.ListaObiektow; try { await LO.przygotuj(); } catch { /* jw. */ } const { klasy, P } = LO.zKroku({ ...d, fill: null, kolor: w.c });
    LO.pokaz({ nad: w.t, tytul: w.n, kolor: w.c, klasy, P, lec: LO.kadr, naKlase: i => { const s = map.getSource("op-tam"); if (s && slad) s.setData({ type: "FeatureCollection", features: i == null ? slad.f : slad.f.filter(f => f.properties.c === klasy[i].kolor) }); } });
  }
  /* „Zobacz na mapie”: przy jednym miejscu prowadzi do niego, przy kilku albo żadnym zostawia widok z opowieści */
  const naWidok = () => naMape(lista.length < 2 && (dane?.ranking || !(licz?.razem > 2)) ? cel : null);
  const maDokad = () => !!(cel || krok.length || klucz() || warstwaKroku());
  return { klik, trafiony, naWidok, akcje, otworzListe, maDokad, kregi, wKarcie, zamknij, otwarty: () => !!pop, bezPasa, pokaz, naMape };
};
