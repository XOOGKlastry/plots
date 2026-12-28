/* Lista obiektów: jedna dla opowieści, zwykłej mapy i legendy w panelu warstw.
   Kilka klas to przyciski z kolorami z legendy, jedna klasa to zwykła lista. Kliknięcie wiersza pokazuje obiekt na mapie i jego opis.
   Obiekty biorą się z tego, co krok albo warstwa naprawdę rysuje, a klasa z koloru, więc lista zawsze zgadza się z mapą. */
window.ListaObiektow = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map, esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), ic = n => window.Icons?.svg(n) || "";
  const goly = s => String(s ?? "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, ""), PL = typeof Intl === "undefined" ? null : new Intl.Collator("pl", { numeric: true }), porown = (a, b) => PL ? PL.compare(a, b) : a < b ? -1 : a > b ? 1 : 0;
  const ENT = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" }, tekst = h => String(h ?? "").replace(/<br\s*\/?>|<\/(?:p|div|li|h\d)>/gi, " · ").replace(/<[^>]*>/g, "").replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, m => ENT[m]).replace(/\s+/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").replace(/(?: · )+/g, " · ");
  const duza = s => s ? s[0].toUpperCase() + s.slice(1) : s, liczba = n => n.toLocaleString("pl-PL"), kolor = c => typeof c === "string" ? c.trim().toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3") : "";

  /* ---------- kolor obiektu według stylu warstwy ---------- */
  function licz(e, f, z = 12) {
    if (!Array.isArray(e)) return e; const p = f.properties || {}, w = i => licz(e[i], f, z), pole = i => typeof e[i] === "string" ? e[i] === "$type" ? f.geometry?.type.replace("Multi", "") : p[e[i]] : w(i);
    switch (e[0]) {
      case "literal": return e[1]; case "get": return p[w(1)] ?? null; case "has": return p[w(1)] !== undefined; case "!has": return p[e[1]] === undefined;
      case "all": return e.slice(1).every((_, i) => w(i + 1)); case "any": return e.slice(1).some((_, i) => w(i + 1)); case "none": return !e.slice(1).some((_, i) => w(i + 1)); case "!": return !w(1);
      case "==": return pole(1) === w(2); case "!=": return pole(1) !== w(2); case ">": return pole(1) > w(2); case ">=": return pole(1) >= w(2); case "<": return pole(1) < w(2); case "<=": return pole(1) <= w(2);
      case "in": { if (typeof e[1] === "string" && !Array.isArray(e[2])) return e.slice(2).includes(pole(1)); const t = w(2); return t ? t.includes(w(1)) : false; } case "!in": return !e.slice(2).includes(pole(1));
      case "match": { const x = w(1); let i = 2; for (; i < e.length - 1; i += 2) if (Array.isArray(e[i]) ? e[i].includes(x) : e[i] === x) return w(i + 1); return w(e.length - 1); }
      case "case": { let i = 1; for (; i < e.length - 1; i += 2) if (w(i)) return w(i + 1); return w(e.length - 1); }
      case "coalesce": for (let i = 1; i < e.length; i++) { const v = w(i); if (v != null) return v; } return null;
      case "step": { const x = w(1); let v = w(2); for (let i = 3; i < e.length; i += 2) if (x >= e[i]) v = w(i + 1); return v; }
      case "interpolate": { const x = licz(e[2], f, z); let v = w(4); for (let i = 3; i < e.length; i += 2) if (x >= e[i]) v = w(i + 1); return v; }
      case "geometry-type": return f.geometry?.type; case "zoom": return z; case "to-number": case "number": return Number(w(1) ?? 0); case "to-string": case "string": return String(w(1) ?? ""); case "boolean": case "to-boolean": return !!w(1); case "concat": return e.slice(1).map((_, i) => w(i + 1)).join("");
      case "+": return e.slice(1).reduce((s, _, i) => s + w(i + 1), 0); case "*": return e.slice(1).reduce((s, _, i) => s * w(i + 1), 1); case "-": return e.length > 2 ? w(1) - w(2) : -w(1); case "/": return w(1) / w(2); case "%": return w(1) % w(2); case "floor": return Math.floor(w(1)); case "max": return Math.max(...e.slice(1).map((_, i) => w(i + 1))); case "min": return Math.min(...e.slice(1).map((_, i) => w(i + 1))); case "length": return w(1)?.length ?? 0;
      default: return null;
    }
  }
  const KOL = { circle: "circle-color", line: "line-color", fill: "fill-color" }, BIALE = new Set(["#ffffff", "white", "#fff"]);
  const rodzaj = (s, f) => { const t = f.geometry?.type.replace("Multi", ""); return s.type === "circle" ? t === "Point" : s.type === "line" ? t !== "Point" : t === "Polygon"; };
  function barwa(S, f) { for (const s of S) if (rodzaj(s, f) && (!s.filter || licz(s.filter, f))) { let c = licz(s.paint?.[KOL[s.type]], f); if (BIALE.has(kolor(c)) && s.type === "circle") c = licz(s.paint["circle-stroke-color"], f); if (typeof c === "string" && !BIALE.has(kolor(c)) && c !== "transparent") return c; } return null; }
  /* legenda warstwy to gotowy HTML z legendRow: kolor i opis każdej klasy */
  const klasyZLegendy = h => [...String(h).matchAll(/<span[^>]*><i style="([^"]*)"><\/i>([\s\S]*?)<\/span>/g)].map(m => [(/border:\d+px solid (#[0-9a-f]{3,8})/i.exec(m[1]) || /(#[0-9a-f]{3,8})/i.exec(m[1]) || [])[1] || "", tekst(m[2])]).filter(q => q[0]);

  /* ---------- z obiektów na wiersze ---------- */
  const srodek = g => { let c = g.coordinates; if (g.type === "Point") return c; while (Array.isArray(c?.[0])) c = c[Array.isArray(c[0][0]) ? 0 : c.length >> 1]; return c; };
  const wierzch = (g, fn) => { const r = c => typeof c[0] === "number" ? fn(c) : c.forEach(r); if (g?.coordinates) r(g.coordinates); };
  const ramka = F => { let a = 180, b = 90, c = -180, d = -90; for (const f of F) wierzch(f.geometry, q => { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; }); return a > c ? null : [a, b, c, d]; };
  const gmina = at => { const M = window.MunicipalityContext; try { const k = at && M?.local?.(at[0], at[1]); return k ? nazwaGm(k) : ""; } catch { return ""; } };
  let NG = null; const nazwaGm = k => NG?.get(k) || "", przygotuj = () => Promise.all([window.MunicipalityContext?.ready?.(), NG || window.PLOTS_GMINY?.all?.().then(L => { NG = new Map(L.map(g => [g.k, g.n])); })]);
  /* Wiersze bez nazwy (np. „Kino” sto razy albo same kropki) układamy gminami: to jedyna nazwa, po której da się ich szukać. */
  /* Tunel, most albo park bywa narysowany dwa razy: linią lub polem i punktem do kliknięcia. Na liście jest raz. */
  function bezPowtorzen(W) {
    const m = new Map(), klucz = w => w.n ? w.n + "|" + w.k : w.html || w.o ? "||" + w.k + "|" + (w.html || w.o) : ""; for (const w of W) if (w.F[0].geometry.type !== "Point" && klucz(w)) { const k = klucz(w), r = ramka(w.F); if (r) (m.get(k) || m.set(k, []).get(k)).push(r); }
    return m.size ? W.filter(w => { if (w.F[0].geometry.type !== "Point") return true; const [x, y] = w.F[0].geometry.coordinates; return !(klucz(w) && m.get(klucz(w)) || []).some(r => x > r[0] - .02 && x < r[2] + .02 && y > r[1] - .02 && y < r[3] + .02); }) : W;
  }
  /* droga przez pół kraju nie leży „w gminie” */
  const daleka = w => { if (w.F[0].geometry.type === "Point") return false; const r = ramka(w.F); return !!r && (r[2] - r[0] > .4 || r[3] - r[1] > .3); };
  /* Odcinki o tej samej nazwie to jedna rzecz, gdy leżą blisko siebie. Drogi i linie z numerem łączymy zawsze. */
  const Z_NUMEREM = /^(DK|DW|[ASE])\d+$|nr \d/;
  function sasiednie(W) {
    const m = new Map(), out = [], styka = (a, b) => a[0] <= b[2] + .06 && b[0] <= a[2] + .06 && a[1] <= b[3] + .04 && b[1] <= a[3] + .04, lacz = (a, b) => { a.F.push(...b.F); a.R = [Math.min(a.R[0], b.R[0]), Math.min(a.R[1], b.R[1]), Math.max(a.R[2], b.R[2]), Math.max(a.R[3], b.R[3])]; };
    for (const w of W) { const r = w.F[0].geometry.type !== "Point" && w.n && ramka(w.F); if (!r) { out.push(w); continue; } w.R = r; const k = w.n + "|" + w.k, L = m.get(k) || m.set(k, []).get(k), z = Z_NUMEREM.test(w.n), T = L.filter(q => z || styka(q.R, r)); if (!T.length) { L.push(w); out.push(w); continue; }
      lacz(T[0], w); for (const q of T.slice(1)) { lacz(T[0], q); L.splice(L.indexOf(q), 1); q.R = null; q.F = []; } }
    return out.filter(w => w.F.length);
  }
  const naj = W => { const m = new Map(); let n = 0; for (const w of W) { const i = (m.get(w.n) || 0) + 1; m.set(w.n, i); if (i > n) n = i; } return n; };
  function uloz(W, jeden, blisko) {
    const nazwy = new Set(W.map(w => w.n)), slabe = W.length > 2 && (nazwy.size === 1 || W.filter(w => !w.n).length > W.length * .5 || nazwy.size < W.length * .06 || blisko && naj(W) > W.length * .5), m = new Map();
    for (const w of W) { w.gm = w.gm ?? gmina(w.at); if (!slabe && !w.n) { if (!w.gm) continue; w.n = w.gm; w.gm = ""; } }
    if (!slabe && blisko) return sasiednie(W).map(w => (daleka(w) && (w.gm = ""), w));
    if (!slabe) { for (const w of W) { if (!w.n) continue; const k = w.F[0].geometry.type === "Point" ? null : w.n + "|" + w.k, s = k && m.get(k); if (s) s.F.push(...w.F); else m.set(k || w, w); } return [...m.values()].map(w => (daleka(w) && (w.gm = ""), w)); }
    /* bezimienne składamy w gminy, a to, co ma własną nazwę, zostaje osobno */
    const ile = new Map(); for (const w of W) if (w.n) ile.set(w.n, (ile.get(w.n) || 0) + 1);
    for (const w of W) { if (w.n && w.n !== jeden && nazwy.size > 3 && ile.get(w.n) <= Math.max(5, W.length * .02)) { const k = w.F[0].geometry.type === "Point" ? w : "=" + w.n + "|" + w.k, s = m.get(k); if (s) s.F.push(...w.F); else m.set(k, w); if (daleka(w)) w.gm = ""; continue; } const g = w.gm || "Poza granicami Polski", k = g + "|" + w.k, s = m.get(k); if (s) { s.F.push(...w.F); s.ile++; } else m.set(k, { ...w, n: g, gm: "", o: w.n && w.n !== jeden ? w.n : w.o, grupa: true, ile: 1 }); }
    return [...m.values()];
  }
  /* Krok opowieści: d = { feats, leg, fill, tip, gminy: [klucze], nazwaGm } */
  function surowe(d) {
    const L = (d.leg || []).map(q => [kolor(q[0]), q[1], q[0]]), F = (d.feats || []).filter(f => f.geometry && !f.properties?.bp && f.properties?.t !== "las" && f.properties?.typ !== "las"), klasa = c => L.findIndex(q => q[0] === kolor(c)), W = [], tla = new Set();
    const nazwij = p => { const h = String(p.t || p.tip || ""), b = /<b>([\s\S]*?)<\/b>/.exec(h), n = tekst(p.n || p._l || (b ? b[1] : "") || (p.l && p.l.length > 1 ? p.l.replace(/\n/g, " ") : "") || (h ? h.split(/<br\s*\/?>/)[0] : "")); let o = tekst(b ? h.replace(b[0], " ") : h); if (o === n) o = ""; else if (o.startsWith(n + " · ")) o = o.slice(n.length + 3); return { n: duza(n), o }; };
    for (const f of F) { const p = f.properties || {}, g = f.geometry, t = g.type.replace("Multi", ""); if (t === "LineString" && BIALE.has(kolor(p.c))) continue; if (t !== "Point" && !p.t && !p.l && !p.n && !p._l && L.length && klasa(p.c) < 0) continue;
      const q = nazwij(p); if (t !== "Point" && q.n) tla.add(q.n); W.push({ ...q, c: p.c || d.kolor || "#306078", k: klasa(p.c), F: [f], at: srodek(g), ile: 1, r: p.r }); }
    const podpis = w => { const p = w.F[0].properties || {}; return !p.t && !p.tip && !p.n && [...tla].some(x => x.startsWith(w.n + " ") || w.n.length > 5 && x.endsWith(" " + w.n)); };
    return { L, klasa, P: bezPowtorzen(W).filter(w => !(w.F[0].geometry.type === "Point" && ((w.r === 0 || w.r === undefined) && tla.has(w.n) || w.n && tla.size && tla.size < 400 && podpis(w)))) };
  }
  /* same liczby na legendę, bez szukania gmin: { razem, klasy: [ile obiektów w kolejnych wierszach], gminy: true, gdy liczą się gminy, bezNazw: większość obiektów nie ma nazwy, miejsc: ile różnych okolic } */
  function policz(d) {
    const { L, klasa, P } = surowe(d), k = L.map(() => 0), byly = new Set(), kratki = new Set(); let razem = 0, gm = false, bez = 0; for (const w of P) { if (!w.n) bez++; if (w.at) kratki.add(Math.round(w.at[0] * 6) + "," + Math.round(w.at[1] * 9)); const id = w.F[0].geometry.type === "Point" || !w.n ? null : w.n + "|" + w.k; if (id) { if (byly.has(id)) continue; byly.add(id); } razem++; if (w.k >= 0) k[w.k]++; }
    if (d.fill && d.gminy && L.length) for (const f of d.gminy) { const c = d.fill(f.properties.k), i = c ? klasa(c) : -1; if (i >= 0) { k[i]++; gm = true; } }
    return { razem, klasy: k, gminy: gm, bezNazw: bez > P.length / 2, miejsc: kratki.size };
  }
  function zKroku(d) {
    const { L, klasa, P: S } = surowe(d); let P = S;
    P = uloz(P, new Set(P.map(w => w.n)).size === 1 ? P[0]?.n : null); if (P.length > 14) P.sort((a, b) => porown(a.n, b.n));
    const G = []; if (d.fill && d.gminy) for (const f of d.gminy) { const c = d.fill(f.properties.k); if (!c) continue; const k = klasa(c); if (k < 0) continue; const n = d.nazwaGm(f.properties.k); G.push({ n, c, k, id: f.properties.k, F: [f], at: null, ile: 1, gm: "", get o() { const h = d.tip?.(f.properties.k) || "", t = tekst(h); return t.startsWith(n) ? t.slice(n.length).replace(/^[\s·:,]+/, "") : t; } }); }
    G.sort((a, b) => porown(a.n, b.n));
    return { klasy: L.map((q, i) => ({ kolor: q[2], nazwa: q[1], ile: P.filter(w => w.k === i).length + G.filter(w => w.k === i).length })), P, G };
  }
  /* Warstwa mapy: nazwy i opisy z jej własnych kart */
  const daSie = L => !!L && !L.tiles && !L.vtiles && !L.rtiles && !L.bezListy && !!(L.wiersz || L.card);
  async function zWarstwy(L) {
    const raw = await window.ExtraLayers.data(L.id), g = L.toGeo ? L.toGeo(raw) : raw, S = L.layers("x-" + L.id).filter(s => KOL[s.type] && s.paint && !s.noClick), klasy = L.klasyListy?.() || klasyZLegendy(L.legend()), side = window.ExtraLayers.bok?.(L.id), W = [];
    for (const f of g.features || []) { const p = f.properties || {}; if (!f.geometry || (L.lista && !L.lista(p))) continue; let c = L.wiersz ? "" : barwa(S, f), n, o = ""; if (!L.wiersz && !c) continue;
      if (L.wiersz) { const w = L.wiersz(p, f); if (!w) continue; [n, o, c] = w; } else { let k = null; try { k = L.card(p, raw, f, side, srodek(f.geometry)); } catch { continue; } if (!k || k.gotowe) continue; n = tekst(k.title); o = k.body || ""; }
      W.push({ n: duza(n), html: o, c, k: klasy.findIndex(q => kolor(q[0]) === kolor(c)), F: [f], at: srodek(f.geometry), ile: 1 }); }
    const B = bezPowtorzen(W), P = uloz(B, new Set(B.map(w => w.n)).size === 1 ? B[0]?.n : null, true).sort((a, b) => porown(a.n, b.n));
    return { klasy: klasy.map((q, i) => ({ kolor: q[0], nazwa: q[1], ile: P.reduce((s, w) => s + (w.k === i ? w.ile : 0), 0) })), P };
  }

  /* ---------- wybrany obiekt na mapie ---------- */
  let zazn = null; const OB = ["op-ob-f", "op-ob-h", "op-ob-l", "op-ob-p"];
  function rysuj() {
    if (!zazn || !map.style?._loaded || map.getSource("op-ob")) return; const pkt = ["==", ["geometry-type"], "Point"], c = zazn.c;
    map.addSource("op-ob", { type: "geojson", data: { type: "FeatureCollection", features: zazn.F.map(f => ({ type: "Feature", properties: {}, geometry: f.geometry })) } });
    map.addLayer({ id: "op-ob-f", type: "fill", source: "op-ob", filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]], paint: { "fill-color": c, "fill-opacity": .22 } });
    map.addLayer({ id: "op-ob-h", type: "line", source: "op-ob", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 8 } });
    map.addLayer({ id: "op-ob-l", type: "line", source: "op-ob", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": 4 } });
    map.addLayer({ id: "op-ob-p", type: "circle", source: "op-ob", filter: pkt, paint: { "circle-color": c, "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 13, 9], "circle-stroke-color": "#1c1c1e", "circle-stroke-width": 3 } });
  }
  const gumka = () => { if (!map?.style) return; for (const i of OB) if (map.getLayer(i)) map.removeLayer(i); if (map.getSource("op-ob")) map.removeSource("op-ob"); };
  function zaznacz(w) { gumka(); zazn = w || null; map.off("styledata", rysuj); if (w) { map.on("styledata", rysuj); rysuj(); } }

  /* ---------- warstwa tylko z jedną klasą ---------- */
  let filtry = null;
  function filtruj(L, k) {
    if (filtry) { for (const [id, f] of filtry.f) if (map.getLayer(id)) map.setFilter(id, f || null); filtry = null; } if (!L || k == null) return;
    const S = L.layers("x-" + L.id).filter(s => map.getLayer(s.id)), glowna = S.find(s => KOL[s.type] && Array.isArray(s.paint?.[KOL[s.type]]) && ["match", "case", "step"].includes(s.paint[KOL[s.type]][0])), war = c => ["==", ["to-string", c], k.kolor], NIC = ["==", ["literal", 1], 2]; filtry = { f: [] };
    for (const s of S) { const c = s.paint?.[KOL[s.type]], akt = map.getFilter(s.id); let w = null;
      if (typeof c === "string" && !BIALE.has(kolor(c))) w = kolor(c) === kolor(k.kolor) ? null : NIC; else if (Array.isArray(c) && ["match", "case", "step"].includes(c[0])) w = war(c); else if (glowna) w = war(glowna.paint[KOL[glowna.type]]);
      if (!w) continue; filtry.f.push([s.id, akt]); try { map.setFilter(s.id, akt ? ["all", akt, w] : w); } catch { /* starszy zapis filtra: ta warstwa zostaje cała */ } }
  }

  /* ---------- okno listy ---------- */
  const css = `.lo{box-sizing:border-box;position:fixed;z-index:61;left:16px;bottom:max(16px,env(safe-area-inset-bottom,0px));width:min(400px,calc(100vw - 32px));height:min(calc(100dvh - 104px),760px);display:flex;flex-direction:column;overflow:hidden;background:#fff;border-radius:20px;box-shadow:0 14px 44px rgba(16,24,40,.24),0 0 0 1px rgba(16,24,40,.05);font:15px/1.4 var(--ui,system-ui,sans-serif);color:#1c1c1e}
.lo.w-op{width:var(--op-w,420px);height:calc(min(100dvh - 92px - var(--op-top,0px),900px));bottom:var(--op-dol,16px)}
.lo-g{flex:none;display:flex;align-items:center;gap:10px;padding:12px 12px 8px}.lo-g>div{flex:1;min-width:0}.lo-g small{display:block;overflow:hidden;font-size:12px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;text-overflow:ellipsis;white-space:nowrap;color:color-mix(in srgb,var(--lo-c) 82%,#000)}.lo-g h2{margin:1px 0 0;font-size:20px;line-height:1.2;letter-spacing:-.01em;overflow-wrap:anywhere}.lo-g h2:focus{outline:none}
.lo-g button{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:13px;background:#f0f3f4;color:#1c1c1e;cursor:pointer}.lo-g button:hover{background:#e4e9eb}.lo-g .ic{width:19px;height:19px}
.lo-k{flex:none;display:flex;flex-wrap:wrap;gap:6px;max-height:34%;overflow:auto;padding:2px 16px 10px;scrollbar-width:thin}.lo-k button{display:flex;align-items:center;gap:7px;min-height:38px;padding:5px 12px 5px 10px;border:0;border-radius:999px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.2 var(--ui,system-ui,sans-serif);text-align:left;cursor:pointer;transition:background .15s}.lo-k button:hover{background:#e6e9ed}.lo-n1{display:inline-block}.lo-n1::first-letter{text-transform:uppercase}.lo-k i{flex:none;width:12px;height:12px;border-radius:4px;background:var(--k);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}.lo-k small{font-size:12px;font-weight:600;color:#5f636c;font-variant-numeric:tabular-nums}.lo-k [aria-pressed=true]{background:color-mix(in srgb,var(--k,#306078) 18%,#fff);box-shadow:inset 0 0 0 2px var(--k,#306078)}.lo-k [aria-pressed=true] small{color:#33383d}
.lo-s{flex:none;display:flex;align-items:center;gap:9px;height:44px;margin:0 16px 8px;padding:0 13px;border-radius:13px;background:#f1f3f5;color:#5f636c}.lo-s:focus-within{box-shadow:0 0 0 2.5px #306078}.lo-s .ic{flex:none;width:18px;height:18px}.lo-s input{flex:1;min-width:0;height:100%;border:0;outline:0!important;background:none;color:#1c1c1e;font:inherit;font-size:16px}
.lo-l{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;margin:0;padding:0 8px 12px;list-style:none;border-top:1px solid #edf0f2;scrollbar-width:thin;scrollbar-color:#cfd4da transparent}.lo-l li{border-radius:13px}.lo-l li+li{border-top:1px solid #f1f3f5}.lo-l li.on{margin:3px 0;border-color:transparent;background:color-mix(in srgb,var(--lo-c) 8%,#fff)}
.lo-w{display:flex;align-items:center;gap:11px;width:100%;min-height:50px;padding:7px 10px;border:0;border-radius:13px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.lo-w:hover{background:#f4f6f7}.on>.lo-w:hover{background:none}.lo-w>i{flex:none;width:13px;height:13px;border-radius:50%;background:var(--k);box-shadow:0 0 0 1px rgba(0,0,0,.12)}.lo-w>span{flex:1;min-width:0}.lo-w b{display:block;font-size:15px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}.lo-w small{display:-webkit-box;overflow:hidden;margin-top:1px;font-size:12.5px;line-height:1.35;color:#5f636c;-webkit-line-clamp:2;-webkit-box-orient:vertical}.lo-w em{flex:none;font-style:normal;font-size:13px;font-weight:600;color:#5f636c;font-variant-numeric:tabular-nums}
.lo-o{padding:0 12px 12px 34px;font-size:14px;line-height:1.5;color:#33383d}.lo-o p{margin:0 0 8px}.lo-o .gs-st{display:flex;align-items:center;gap:7px;font-weight:600}.lo-o .gs-st i{flex:none;width:11px;height:11px;border-radius:50%}.lo-o img{max-width:100%;border-radius:10px}.lo-d{display:flex;flex-wrap:wrap;gap:7px}.lo-d button{display:flex;align-items:center;gap:7px;min-height:44px;padding:6px 14px 6px 11px;border:0;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px #d6dde0;color:#1c1c1e;font:600 13.5px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer}.lo-d button:hover{background:#f4f6f7}.lo-d .ic{width:17px;height:17px;color:var(--lo-c)}
.lo-n{margin:18px 14px;color:#5f636c}.lo :focus-visible{outline:3px solid #1c7ed6;outline-offset:-2px}body:not(.no-anim) .lo{animation:lo-w .3s cubic-bezier(.2,1,.3,1)}@keyframes lo-w{from{opacity:0;transform:translateY(22px)}}
body.lo-on:not(.op-open) :is(#panel,#collapse){visibility:hidden}body.layers-open .lo:not(.w-op){display:none}
.lo-p{position:fixed;z-index:59;display:none;align-items:center;gap:7px;min-height:44px;padding:0 16px 0 12px;border:0;border-radius:999px;background:#fff;color:#1c1c1e;box-shadow:0 4px 16px rgba(16,24,40,.26);font:600 14px/1 var(--ui,system-ui,sans-serif);cursor:pointer;left:50%;transform:translateX(-50%);bottom:calc(var(--op-h,56dvh) + var(--op-dol,8px) + 12px);white-space:nowrap}.lo-p .ic{width:18px;height:18px;color:var(--op-c,#306078)}

@media(max-width:767px){.lo,.lo.w-op{left:8px;right:8px;width:auto;bottom:calc(var(--atlas-bottom,0px) + max(8px,env(safe-area-inset-bottom,0px)));height:52dvh;border-radius:18px}body.lo-on .op-powrot{display:none}.lo.w-op{height:max(var(--op-h,56dvh),52dvh)}.lo-g{padding:9px 9px 6px 14px}.lo-g h2{font-size:18px}.lo-k{padding:2px 14px 8px;max-height:134px}.lo-k:has([data-k=""][aria-pressed=false]) button[aria-pressed=false]:not([data-k=""]){display:none}.lo-s{height:42px;margin:0 12px 7px}body.lo-on:not(.op-open) :is(.fabs,#layersFab,.side-mods,.bm-toggle,#mpKamerdyner){visibility:hidden}body.op-open:not(.lo-on):has(.op-card[data-w="pol"]) .lo-p.ma{display:flex}}
@media(max-height:500px){.lo,.lo.w-op{height:calc(100dvh - 24px)}.lo-g{padding-block:6px 4px}.lo-k{max-height:88px}.lo-p{display:none!important}}`;
  { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }
  let okno = null, wrocF = null;
  const zamknij = (cicho = false) => { if (!okno) return; const o = okno; okno = null; o.el.remove(); document.body.classList.remove("lo-on"); zaznacz(null); filtruj(null); o.naKlase?.(null); if (!cicho) { o.poZamknieciu?.(); if (wrocF?.isConnected) wrocF.focus({ preventScroll: true }); } window.UIHistory?.dismiss?.("lista-obiektow"); };
  /* o: { nad: podpis nad tytułem, tytul, kolor, klasy, P, klasa: numer albo null, opow: true w opowieści, lec(ramka, zoom), naKlase(i), dzialania(w) → [[napis, ikona, funkcja]] } */
  function pokaz(o) {
    zamknij(true); wrocF = document.activeElement; const el = document.createElement("section"); okno = { ...o, el }; el.className = "lo" + (o.opow ? " w-op" : ""); el.setAttribute("aria-label", "Lista obiektów"); el.style.setProperty("--lo-c", o.kolor || "#306078");
    const K = o.klasy.map((k, i) => ({ ...k, i })).filter(k => k.ile), wiele = K.length > 1, wszystkich = o.P.reduce((s, w) => s + w.ile, 0), bezK = o.P.reduce((s, w) => s + (w.k < 0 ? w.ile : 0), 0); let kl = wiele && o.klasa != null && o.klasy[o.klasa]?.ile ? o.klasa : null, q = "", ile = 0, on = null, W = [];
    el.innerHTML = `<div class="lo-g"><div><small>${esc(o.nad || "Lista obiektów")}</small><h2 tabindex="-1">${esc(o.tytul)}</h2></div><button type="button" class="lo-x" aria-label="${o.opow ? "Wróć do opowieści" : "Zamknij listę"}">${ic(o.opow ? "caret-down" : "x")}</button></div>${wiele ? `<div class="lo-k" role="group" aria-label="Rodzaj obiektów"><button type="button" data-k="" aria-pressed="${kl == null}">Wszystkie <small>${liczba(wszystkich)}</small></button>${K.map(k => `<button type="button" data-k="${k.i}" style="--k:${esc(k.kolor)}" aria-pressed="${kl === k.i}"><i></i><span class="lo-n1">${esc(k.nazwa)}</span> <small>${liczba(k.ile)}</small></button>`).join("")}</div>` : ""}${o.P.length > 12 ? `<label class="lo-s">${ic("magnifying-glass")}<input type="search" placeholder="Nazwa albo gmina" aria-label="Szukaj na liście" autocomplete="off" enterkeyhint="search"></label>` : ""}<ul class="lo-l"></ul>`;
    const ul = el.querySelector(".lo-l"), opis = w => tekst(w.html !== undefined ? String(w.html).replace(/<p class="gs-st">[\s\S]*?<\/p>|<figure[\s\S]*?<\/figure>|<a [\s\S]*?<\/a>/g, "") : w.o);
    const wiersz = (w, i) => { const s = opis(w), krotko = [s.length > 110 ? s.slice(0, 107).replace(/\s\S*$/, "") + "…" : s, w.gm && w.gm !== w.n ? "gm. " + w.gm : ""].filter(Boolean).join(" · "); return `<li data-i="${i}"><button type="button" class="lo-w" aria-expanded="false"><i style="--k:${esc(w.c)}"></i><span><b${/\s/.test(w.n) ? "" : ' translate="no"'}>${esc(w.n)}</b>${krotko ? `<small>${esc(krotko)}</small>` : ""}</span>${w.w != null ? `<em>${esc(w.w)}</em>` : w.ile > 1 ? `<em>${liczba(w.ile)}</em>` : ""}</button></li>`; };
    const dorzuc = () => { if (ile >= W.length) return; ul.insertAdjacentHTML("beforeend", W.slice(ile, ile + 60).map((w, i) => wiersz(w, ile + i)).join("")); ile += 60; };
    const jedna = K.length < 2, odswiez = () => { const s = goly(q).trim(); W = o.P.filter(w => (kl == null || w.k === kl) && (!s || goly(w.n + " " + (w.gm || "")).includes(s))); if (s) W.sort((a, b) => goly(b.n).startsWith(s) - goly(a.n).startsWith(s)); ile = 0; on = null; ul.innerHTML = W.length ? "" : `<li class="lo-n">Nie ma takiego obiektu na tej liście.</li>`; ul.scrollTop = 0; dorzuc(); };
    const wybierz = li => { const w = W[+li.dataset.i]; if (!w) return; const byl = on === li; ul.querySelector("li.on")?.classList.remove("on"); ul.querySelector(".lo-o")?.remove(); for (const b of ul.querySelectorAll('[aria-expanded="true"]')) b.setAttribute("aria-expanded", "false"); if (byl) { on = null; zaznacz(null); return; }
      on = li; li.classList.add("on"); li.firstChild.setAttribute("aria-expanded", "true"); const D = o.dzialania?.(w) || [], p = w.grupa ? `<p>${esc(w.ile > 1 ? `Na mapie zaznaczono wszystkie ${liczba(w.ile)} w tej gminie.` : opis(w) || "Zaznaczono na mapie.")}</p>` : w.html !== undefined ? jedna ? String(w.html).replace(/<p class="gs-st">[\s\S]*?<\/p>/g, "") : w.html : opis(w).length > 110 ? `<p>${esc(opis(w))}</p>` : "";
      if (p || D.length) { li.insertAdjacentHTML("beforeend", `<div class="lo-o">${p}<div class="lo-d">${D.map((d, i) => `<button type="button" data-d="${i}">${ic(d[1])}${esc(d[0])}</button>`).join("")}</div></div>`); li.lastChild.onclick = e => { const b = e.target.closest("[data-d]"); if (b) D[+b.dataset.d][2](); }; }
      zaznacz(w); const r = ramka(w.F); if (r) o.lec([[r[0], r[1]], [r[2], r[3]]], w.F[0].geometry.type === "Point" && w.F.length === 1 ? 14 : 13); requestAnimationFrame(() => li.scrollIntoView({ block: "nearest", behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" })); };
    ul.addEventListener("scroll", () => { if (ul.scrollTop + ul.clientHeight > ul.scrollHeight - 500) dorzuc(); }, { passive: true }); ul.onclick = e => { const b = e.target.closest(".lo-w"); if (b) wybierz(b.parentElement); };
    const naKlase = () => { zaznacz(null); o.naKlase?.(kl); };
    el.querySelector(".lo-k")?.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; kl = b.dataset.k === "" ? null : +b.dataset.k; for (const x of el.querySelectorAll(".lo-k button")) x.setAttribute("aria-pressed", String(x === b)); odswiez(); naKlase(); });
    let t = 0; el.querySelector(".lo-s input")?.addEventListener("input", e => { q = e.target.value; clearTimeout(t); t = setTimeout(odswiez, 90); }); el.querySelector(".lo-x").onclick = () => zamknij();
    document.body.append(el); document.body.classList.add("lo-on"); odswiez(); if (kl != null) naKlase(); el.querySelector("h2").focus({ preventScroll: true }); window.UIHistory?.open?.("lista-obiektow", () => { if (okno?.el === el) zamknij(); }); window.Track?.("lista-obiektow", { t: o.tytul }); return true;
  }
  addEventListener("keydown", e => { if (!okno) return; if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); const i = okno.el.querySelector(".lo-s input"); if (i && i === document.activeElement && i.value) { i.value = ""; i.dispatchEvent(new Event("input")); } else zamknij(); }
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && okno.el.contains(document.activeElement)) { e.preventDefault(); e.stopImmediatePropagation(); const B = [...okno.el.querySelectorAll(".lo-w")], i = B.indexOf(document.activeElement), n = B[i < 0 ? 0 : i + (e.key === "ArrowDown" ? 1 : -1)]; n ? n.focus() : i <= 0 && okno.el.querySelector(".lo-s input")?.focus(); } }, true);

  /* Lista całej warstwy na zwykłej mapie (panel warstw, pasek „Wróć do opowieści”) albo w opowieści, gdy krok pokazuje jedno miejsce. */
  async function warstwa(id, { klasa = null, kolorKlasy = null, opow = null } = {}) {
    const L = window.ExtraLayers?.LAYERS.find(q => q.id === id); if (!daSie(L)) return false; let d; try { await przygotuj(); d = await zWarstwy(L); } catch { app.toast?.("Nie udało się wczytać listy"); return false; }
    if (!d.P.length) return false; if (kolorKlasy) klasa = d.klasy.findIndex(k => kolor(k.kolor) === kolor(kolorKlasy)); if (klasa < 0) klasa = null;
    if (!opow) app.closeLayers?.(); const temat = L.tematy?.find(q => q[0] === L.temat())?.[1];
    return pokaz({ nad: opow?.nad || "Warstwa mapy", tytul: temat || L.label, kolor: opow?.kolor || L.icon?.[1], klasy: d.klasy, P: d.P, klasa, opow: !!opow, lec: opow?.lec || kadr, poZamknieciu: opow?.poZamknieciu, naKlase: opow ? null : i => filtruj(i == null ? null : L, i == null ? null : d.klasy[i]),
      dzialania: opow?.dzialania || (w => w.grupa || w.F.length > 1 ? [] : [["Otwórz kartę", "map-pin", () => { const at = w.at; zamknij(true); window.ExtraLayers.karta(L.id, w.F[0], at); }]]) });
  }
  /* kadr obok listy: na komputerze lista stoi z lewej, na telefonie na dole */
  const kadr = (b, z) => { const dol = innerWidth < 768, h = okno?.el.offsetHeight || 0, w = okno?.el.offsetWidth || 0; map.stop(); map.fitBounds(b, { padding: dol ? { top: 90, left: 36, right: 36, bottom: Math.min(map.getContainer().clientHeight - 140, h + 40) } : { top: 80, left: Math.min(map.getContainer().clientWidth - 120, w + 60), right: 70, bottom: 60 }, retainPadding: false, maxZoom: z, duration: document.body.classList.contains("no-anim") ? 0 : 900, essential: true }); };
  return { przygotuj, policz, zKroku, zWarstwy, pokaz, warstwa, zamknij, otwarta: () => !!okno, daSie, klasyZLegendy, licz, barwa, tekst, ramka, uloz, kadr };
})();
