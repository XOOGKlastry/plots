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
      case "geometry-type": return f.geometry?.type?.replace("Multi", ""); case "zoom": return z; case "to-number": case "number": return Number(w(1) ?? 0); case "to-string": case "string": return String(w(1) ?? ""); case "boolean": case "to-boolean": return !!w(1); case "concat": return e.slice(1).map((_, i) => w(i + 1)).join("");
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
    if (!slabe) { for (const w of W) { if (!w.n) continue; const k = w.F[0].geometry.type === "Point" ? null : w.n + "|" + w.k + "|" + (w.t7 || ""), s = k && m.get(k); if (s) s.F.push(...w.F); else m.set(k || w, w); } return [...m.values()].map(w => (daleka(w) && (w.gm = ""), w)); }
    /* bezimienne składamy w gminy, a to, co ma własną nazwę, zostaje osobno */
    const ile = new Map(); for (const w of W) if (w.n) ile.set(w.n, (ile.get(w.n) || 0) + 1);
    for (const w of W) { if (w.n && w.n !== jeden && nazwy.size > 3 && ile.get(w.n) <= Math.max(5, W.length * .02)) { const k = w.F[0].geometry.type === "Point" ? w : "=" + w.n + "|" + w.k + "|" + (w.t7 || ""), s = m.get(k); if (s) s.F.push(...w.F); else m.set(k, w); if (daleka(w)) w.gm = ""; continue; } const g = w.gm || "Poza granicami Polski", k = g + "|" + w.k, s = m.get(k); if (s) { s.F.push(...w.F); s.ile++; } else m.set(k, { ...w, n: g, gm: "", o: w.n && w.n !== jeden ? w.n : w.o, grupa: true, ile: 1 }); }
    return [...m.values()];
  }
  /* Krok opowieści: d = { feats, leg, fill, tip, gminy: [klucze], nazwaGm } */
  function surowe(d) {
    const L = (d.leg || []).map(q => [kolor(q[0]), q[1], q[0]]), F = (d.feats || []).filter(f => f.geometry && !f.properties?.bp && f.properties?.t !== "las" && f.properties?.typ !== "las"), klasa = c => L.findIndex(q => q[0] === kolor(c)), W = [], tla = new Set();
    const nazwij = p => { const h = String(p.t || p.tip || ""), b = /<b>([\s\S]*?)<\/b>/.exec(h), n = tekst(p.n || p._l || (b ? b[1] : "") || (p.l && p.l.length > 1 ? p.l.replace(/\n/g, " ") : "") || (h ? h.split(/<br\s*\/?>/)[0] : "")); let o = tekst(b ? h.replace(b[0], " ") : h); if (o === n) o = ""; else if (o.startsWith(n + " · ")) o = o.slice(n.length + 3); return { n: duza(n), o }; };
    for (const f of F) { const p = f.properties || {}, g = f.geometry, t = g.type.replace("Multi", ""); if (t === "LineString" && BIALE.has(kolor(p.c))) continue; if (t !== "Point" && !p.t && !p.l && !p.n && !p._l && L.length && klasa(p.c) < 0) continue;
      const q = nazwij(p); if (t !== "Point" && q.n) tla.add(q.n); W.push({ ...q, c: p.c || d.kolor || "#306078", k: klasa(p.c), F: [f], at: srodek(g), ile: 1, r: p.r, t7: p.t7 }); }   // t7: kod gminy, bo Miedzna albo Czarna jest niejedna
    const podpis = w => { const p = w.F[0].properties || {}; return !p.t && !p.tip && !p.n && [...tla].some(x => x.startsWith(w.n + " ") || w.n.length > 5 && x.endsWith(" " + w.n)); };
    return { L, klasa, P: bezPowtorzen(W).filter(w => !(w.F[0].geometry.type === "Point" && ((w.r === 0 || w.r === undefined) && tla.has(w.n) || w.n && tla.size && tla.size < 400 && podpis(w)))) };
  }
  /* same liczby na legendę, bez szukania gmin: { razem, klasy: [ile obiektów w kolejnych wierszach], gminy: true, gdy liczą się gminy, bezNazw: większość obiektów nie ma nazwy, miejsc: ile różnych okolic } */
  function policz(d) {
    const { L, klasa, P } = surowe(d), k = L.map(() => 0), byly = new Set(), kratki = new Set(); let razem = 0, gm = false, bez = 0; for (const w of P) { if (!w.n) bez++; if (w.at) kratki.add(Math.round(w.at[0] * 6) + "," + Math.round(w.at[1] * 9)); const id = w.F[0].geometry.type === "Point" || !w.n ? null : w.n + "|" + w.k + "|" + (w.t7 || ""); if (id) { if (byly.has(id)) continue; byly.add(id); } razem++; if (w.k >= 0) k[w.k]++; }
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
  const zPliku = L => !L.tiles && !L.vtiles && !L.rtiles && !!(L.wiersz || L.card), daSie = L => !!L && !L.bezListy && (zPliku(L) || !!zEkranu(L));
  async function zWarstwy(L) {
    const raw = await window.ExtraLayers.data(L.id), g = L.toGeo ? L.toGeo(raw) : raw, S = L.layers("x-" + L.id).filter(s => KOL[s.type] && s.paint && !s.noClick), klasy = L.klasyListy?.() || klasyZLegendy(L.legend()), side = window.ExtraLayers.bok?.(L.id), W = [];
    for (const f of g.features || []) { const p = f.properties || {}; if (!f.geometry || (L.lista && !L.lista(p))) continue; let c = L.wiersz ? "" : barwa(S, f), n, o = ""; if (!L.wiersz && !c) continue;
      if (L.wiersz) { const w = L.wiersz(p, f); if (!w) continue; [n, o, c] = w; } else { let k = null; try { k = L.card(p, raw, f, side, srodek(f.geometry)); } catch { continue; } if (!k || k.gotowe) continue; n = tekst(k.title); o = k.body || ""; }
      W.push({ n: duza(n), szuk: L.szuk?.(p), html: o, c, k: klasy.findIndex(q => kolor(q[0]) === kolor(c)), F: [f], at: srodek(f.geometry), ile: 1 }); }
    const B = bezPowtorzen(W), P = uloz(B, new Set(B.map(w => w.n)).size === 1 ? B[0]?.n : null, true).sort((a, b) => porown(a.n, b.n));
    return { klasy: klasy.map((q, i) => ({ kolor: q[0], nazwa: q[1], ile: P.reduce((s, w) => s + (w.k === i ? w.ile : 0), 0) })), P };
  }

  /* ---------- warstwy z kafli i z urzędowych serwerów ----------
     Takich warstw nie da się wczytać w całości, więc lista pokazuje to, co widać na mapie, i odświeża się po jej przesunięciu.
     Zabytki, szlaki i nadleśnictwa mają też pełny spis, do przełączania i szukania w całej Polsce. */
  const tk = {}, wezJson = u => tk[u] ||= fetch(u, { signal: AbortSignal.timeout(25000) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete tk[u]; throw e; });
  const wKadrze = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3], styk = (b, r) => !!r && r[0] <= b[2] && r[2] >= b[0] && r[1] <= b[3] && r[3] >= b[1];
  const zlicz = (K, P) => K.map(([c, n], i) => ({ kolor: c, nazwa: n, ile: P.reduce((s, w) => s + (w.k === i ? w.ile : 0), 0) }));
  const ulozona = (K, P) => ({ klasy: zlicz(K, P), P: P.sort((a, b) => porown(a.n, b.n)) });
  const czysty = v => { v = String(v ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(); return /^(null|brak danych|-)?$/i.test(v) ? "" : v; };
  const bezKrzyku = s => /[a-ząćęłńóśźż]/.test(s) || !/[A-ZĄĆĘŁŃÓŚŹŻ]{4}/.test(s) ? s : s.toLowerCase().replace(/(^|[\s"„(-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
  const RK = ["#a61e4d", "#e07a5f", "#495057", "#7048e8", "#5c7a29", "#2b8a3e", "#c2571a", "#8a6d00", "#1971c2", "#0c8599", "#d6336c", "#868e96", "#adb5bd"], AK = ["#b5651d", "#7a4a12", "#5f3dc4", "#c92a2a", "#0b7285", "#868e96"];
  /* wiersz rejestru zabytków: [nazwa, klasa, wiek, adres, gmina, x, y, dokładny, numer]; reszta liczy się dopiero, gdy trzeba ją pokazać */
  class Zabytek {
    constructor(r, d, arch) { this.r = r; this.d = d; this.arch = arch; this.n = r[0]; this.k = r[1]; this.c = (arch ? AK : RK)[r[1]]; this.ile = 1; }
    get at() { return [this.r[5] / 1e4, this.r[6] / 1e4]; } get gm() { return nazwaGm(this.d.g[this.r[4]]); } get adres() { return this.arch ? "" : this.d.m[this.r[3]]; } get szuk() { return this.adres; }
    get html() { const w = this.d.e[this.r[2]], m = this.adres; return (w ? `<p>${esc(duza(w))}</p>` : "") + (m ? `<p>${esc(m)}</p>` : ""); }
    get F() { const r = this.r; return this._F ||= [{ type: "Feature", geometry: { type: "Point", coordinates: this.at }, properties: { n: r[0], c: this.d.e[r[2]], q: r[7] ? "a" : "m", i: (this.arch ? "NID_A_" : "NID_N_") + r[8], ...(this.arch ? { z: this.d.m[r[3]] } : { m: this.adres }) } }]; }
  }
  const rejestr = (plik, arch) => ({ kraj: 1, od: 9, async pobierz(b) { const d = await wezJson("data/zabytki/" + plik), W = d.W ||= d.r.map(r => new Zabytek(r, d, arch)), P = b ? W.filter(w => wKadrze(b, w.r[5] / 1e4, w.r[6] / 1e4)) : W; return { klasy: zlicz(d.k.map((n, i) => [(arch ? AK : RK)[i], n]), P), P, filtr: k => ["match", ["get", "f"], d.t[k], true, false] }; } });
  const szlaki = plik => ({ kraj: 1, od: 8, async pobierz(b, L) {
    const d = await wezJson(`data/turystyka/szlaki_${plik}.json?v=1`), K = klasyZLegendy(L.legend()), S = L.kolory; let P = [];
    for (const [j, q] of Object.entries(d)) { const c = (S[q[1]] || S.x || [])[1]; if (!q[0] || !c || b && !styk(b, q[5])) continue; const r = q[5]; P.push({ n: q[0], html: q[3] ? `<p>Znakuje: ${esc(q[3])}</p>` : "", w: `${liczba(Math.round(q[2]))} km`, c, k: K.findIndex(x => kolor(x[0]) === kolor(c)), F: [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[r[0], r[1]], [r[2], r[3]]] } }], at: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], gm: "", ile: 1, sam: () => L.zaznacz(j) }); }
    return ulozona(K, P); } });
  /* obiekty z wczytanych kafli */
  const zKafli = L => { const S = L.layers("x-" + L.id).filter(s => KOL[s.type] && s.paint && !s.noClick), od = Math.min(...S.map(s => s.minzoom ?? 0)); return { od, async pobierz(b) {
    const z = map.getZoom(), K = klasyZLegendy(L.legend()), W = [], byly = new Set(), side = window.ExtraLayers.bok?.(L.id);
    for (const s of S) { if (z < (s.minzoom ?? 0) || z >= (s.maxzoom ?? 24)) continue; const byl = filtry?.f.find(x => x[0] === s.id), f0 = byl ? byl[1] : map.getLayer(s.id) ? map.getFilter(s.id) : s.filter;
      for (const q of map.querySourceFeatures("x-" + L.id, { sourceLayer: s["source-layer"], ...(f0 ? { filter: f0 } : {}) })) { const f = { type: "Feature", properties: q.properties, geometry: q.geometry }, r = ramka([f]); if (!styk(b, r) || !rodzaj(s, f)) continue; const id = r.map(v => v.toFixed(5)).join() + "|" + JSON.stringify(f.properties); if (byly.has(id)) continue; byly.add(id);
        const c = barwa([{ ...s, filter: null }], f); let k = null; try { k = c && L.card(f.properties, null, f, side, srodek(f.geometry)); } catch { /* bez karty */ } if (!k || k.gotowe) continue; W.push({ n: duza(tekst(k.title)), html: k.body || "", c, k: K.findIndex(x => kolor(x[0]) === kolor(c)), F: [f], at: srodek(f.geometry), ile: 1 }); } }
    /* bez wiersza na legendzie klasą jest sama warstwa */
    return ulozona(K, uloz(W, new Set(W.map(w => w.n)).size === 1 ? W[0]?.n : null, true)); } }; };
  /* obiekty z serwerów Państwowego Instytutu Geologicznego */
  const geoArc = g => g?.rings ? { type: "MultiPolygon", coordinates: g.rings.map(r => [r]) } : g?.paths ? { type: "MultiLineString", coordinates: g.paths } : g?.x != null ? { type: "Point", coordinates: [+g.x, +g.y] } : null;
  const pig = (usl, war, od, K, fn) => ({ od, async pobierz(b) {
    const c = map.getContainer(), q = new URLSearchParams({ geometry: b.join(","), geometryType: "esriGeometryEnvelope", sr: 4326, layers: "all:" + war, tolerance: 0, mapExtent: b.join(","), imageDisplay: `${c.clientWidth},${c.clientHeight},96`, returnGeometry: true, maxAllowableOffset: ((b[2] - b[0]) / 500).toFixed(5), f: "json" }), j = await fetch(`https://cbdgmapa.pgi.gov.pl/arcgis/rest/services/${usl}/MapServer/identify?${q}`, { signal: AbortSignal.timeout(20000) }).then(r => r.json()); if (j.error) throw Error(j.error.message);
    const P = []; for (const r of j.results || []) { const g = geoArc(r.geometry), a = r.attributes, w = g && fn(k => czysty(a[k]), r.layerId); if (w) P.push({ n: duza(bezKrzyku(w[0])), html: w[1].filter(Boolean).map(t => `<p>${esc(duza(t))}</p>`).join(""), k: w[2], c: K[w[2]]?.[0] || "#306078", F: [{ type: "Feature", properties: {}, geometry: g }], at: srodek(g), ...(w[3] !== undefined ? { gm: w[3] } : {}), ile: 1 }); }
    for (const w of P) w.gm = w.gm ?? gmina(w.at); return { ...ulozona(K, P), pelna: (j.results || []).length >= 1000 }; } });
  const GEO = [["#8a5a2b", "formy rzeźby: skałki, głazy, wydmy", /rzeźb/], ["#c2571a", "odsłonięcia skał", /odsłon/], ["#1971c2", "źródła i inne wody", /wodn/], ["#495057", "ślady górnictwa", /górnic/], ["#868e96", "inne", /./]], KOP = [["#c2571a", "ropa i gaz", /ropa|gaz|metan/i], ["#c92a2a", "gorące i lecznicze wody", /wod|solank/i], ["#343a40", "węgiel", /węgiel/i], ["#7048e8", "metale", /rud|miedź|cynk|złot|srebr|nikiel|tytan/i], ["#868e96", "inne złoża", /./]];
  const WIERC = [["#8a5a2b", "poszukiwanie złóż", /złoż/], ["#1971c2", "woda", /hydro/], ["#2b8a3e", "badania naukowe", /badaw|kartogr/], ["#868e96", "budownictwo i inne", /./]], ktora = (T, v) => T.findIndex(q => q[2].test(v));
  const OCH = [["ParkiNarodowe", "#2f9e44", "park narodowy"], ["Rezerwaty", "#e8590c", "rezerwat"], ["ParkiKrajobrazowe", "#b8a500", "park krajobrazowy"], ["ObszaryChronionegoKrajobrazu", "#c08457", "obszar chronionego krajobrazu"], ["SpecjalneObszaryOchrony", "#e41a1c", "Natura 2000, siedliska"], ["ObszarySpecjalnejOchrony", "#377eb8", "Natura 2000, ptaki"], ["UzytkiEkologiczne", "#5fb800", "użytek ekologiczny"], ["ZespolyPrzyrodniczoKrajobrazowe", "#e600a8", "zespół przyrodniczo-krajobrazowy"], ["StanowiskaDokumentacyjne", "#5f3dc4", "stanowisko dokumentacyjne"]];
  const wfs = (typ, o) => fetch("https://sdi.gdos.gov.pl/wfs?" + new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: "GDOS:" + typ, SRSNAME: "EPSG:4326", OUTPUTFORMAT: "application/json", ...o }), { signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const Z_LISTA = {
    zabytki: () => rejestr("lista.json?v=1", false), archeo: () => rejestr("lista_archeo.json?v=1", true), "szlaki-piesze": () => szlaki("piesze"), "trasy-rowerowe": () => szlaki("rowery"),
    /* same nazwy; kształt dociąga się po wybraniu, bo granice parków są bardzo duże */
    ochrona: () => ({ od: 8, async pobierz(b) { const R = await Promise.allSettled(OCH.map(([t]) => wfs(t, { PROPERTYNAME: "nazwa", COUNT: 400, BBOX: `${b[1]},${b[0]},${b[3]},${b[2]},urn:ogc:def:crs:EPSG::4326` }))), P = []; if (R.every(r => r.status === "rejected")) throw R[0].reason;
      R.forEach((r, k) => { const byly = new Set(); for (const f of r.value?.features || []) { const n = czysty(f.properties?.nazwa); if (!n || byly.has(n)) continue; byly.add(n); P.push({ n: /^[\d.]/.test(n) ? `${duza(OCH[k][2])} ${n}` : duza(bezKrzyku(n)), html: `<p>${esc(duza(OCH[k][2]))}</p>`, k, c: OCH[k][1], F: [], at: null, gm: "", ile: 1, geo: async () => (await wfs(OCH[k][0], { CQL_FILTER: `nazwa='${n.replace(/'/g, "''")}'`, COUNT: 5 })).features.filter(q => q.geometry) }); } }); return ulozona(OCH.map(q => [q[1], q[2]]), P); } }),
    geostanowiska: () => pig("geosrodowisko/geostanowiska", "0", 8, GEO, a => [a("Geostanowisko") || "Geostanowisko", [a("Typ obiektu").replace(/^elementy rzeźby - /, ""), a("Dostępność")], ktora(GEO, a("Typ obiektu"))]),
    studnie: () => pig("hydrogeologia/cbdh_otwory", "0", 11, [["#1c6fb5", "studnia albo odwiert"], ["#0c8599", "źródło"]], a => [a("Nazwa CBDH").replace(/^\d{5,}\s*-\s*/, "") || a("Miejscowość") || "Studnia", [/[1-9]/.test(a("Głębokość [m]")) && `Głębokość ${a("Głębokość [m]")} m`, a("Rok") && `rok ${a("Rok")}`, a("Miejscowość")], /źród/i.test(a("Typ obiektu")) ? 1 : 0]),
    odwierty: () => pig("cbdg_otwory", "0", 11, WIERC, a => [a("Nazwa") || "Odwiert", [/[1-9]/.test(a("Głębokość [m]")) && `Głębokość ${a("Głębokość [m]")} m`, a("Rok wiercenia") && `rok ${a("Rok wiercenia")}`, a("Miejscowość")], ktora(WIERC, a("Cel wiercenia"))]),
    koncesje: () => pig("surowce_mineralne/koncesje", "0,1,2,3,4", 5, KOP, a => [a("Nazwa koncesji") || a("Nazwa") || "Poszukiwania złóż", [a("Kopalina"), a("Przedsiębiorca") || a("Koncesjonariusz")], ktora(KOP, a("Kopalina")), ""]),
    gzwp: () => pig("hydrogeologia/gzwp", "0,1,2", 5, [["#7a70c4", "zbadany główny zbiornik"], ["#e0a94a", "zbiornik jeszcze niezbadany"], ["#3fa98a", "zbiornik lokalny"]], (a, w) => [a("Nazwa GZWP") || "Zbiornik wód podziemnych", [a("Nr GZWP") && `Numer ${a("Nr GZWP")}`, a("Powierzchnia [km2]") && `${a("Powierzchnia [km2]")} km²`, /[1-9]/.test(a("Głębokość do [m]")) && `woda do ${a("Głębokość do [m]")} m pod ziemią`], w, ""]),
    nadlesnictwa: () => ({ kraj: 1, od: 7, async pobierz(b) { const j = await wezJson("https://mapserver.bdl.lasy.gov.pl/ArcGIS/rest/services/WMS_BDL/MapServer/1/query?where=1%3D1&outFields=inspectorate_name,st_area(inspectorate_geom)&returnGeometry=true&maxAllowableOffset=0.01&geometryPrecision=3&outSR=4326&f=json"), P = [];
      for (const f of j.features || []) { const g = geoArc(f.geometry), n = czysty(f.attributes.inspectorate_name), F = g && [{ type: "Feature", properties: {}, geometry: g }], r = F && ramka(F); if (!n || !r || b && !styk(b, r)) continue; P.push({ n: "Nadleśnictwo " + n, html: "", c: "#2f7d3b", k: 0, F, at: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], gm: "", ile: 1 }); } return ulozona([["#2f7d3b", "nadleśnictwo"]], P); } })
  };
  const zEkranu = L => Z_LISTA[L.id]?.() || (L.vtiles && L.card ? zKafli(L) : null);
  /* to, co naprawdę widać: bez części mapy pod listą */
  function widok() { const c = map.getContainer(), r = okno?.el.getBoundingClientRect(), W = c.clientWidth, H = c.clientHeight; let a = 0, h = H; if (r && r.width > W * .7) h = Math.max(120, r.top); else if (r) a = Math.min(W - 160, r.right); const p = [map.unproject([a, 0]), map.unproject([W, 0]), map.unproject([W, h]), map.unproject([a, h])], X = p.map(q => q.lng), Y = p.map(q => q.lat); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)].map(v => +v.toFixed(5)); }

  /* ---------- wybrany obiekt na mapie ---------- */
  let zazn = null, samOff = null; const OB = ["op-ob-f", "op-ob-h", "op-ob-l", "op-ob-p"];
  function rysuj() {
    if (!zazn || !map.style?._loaded || map.getSource("op-ob")) return; const pkt = ["==", ["geometry-type"], "Point"], c = zazn.c;
    map.addSource("op-ob", { type: "geojson", data: { type: "FeatureCollection", features: zazn.F.map(f => ({ type: "Feature", properties: {}, geometry: f.geometry })) } });
    map.addLayer({ id: "op-ob-f", type: "fill", source: "op-ob", filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]], paint: { "fill-color": c, "fill-opacity": .22 } });
    map.addLayer({ id: "op-ob-h", type: "line", source: "op-ob", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 8 } });
    map.addLayer({ id: "op-ob-l", type: "line", source: "op-ob", filter: ["!", pkt], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c, "line-width": 4 } });
    map.addLayer({ id: "op-ob-p", type: "circle", source: "op-ob", filter: pkt, paint: { "circle-color": c, "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 13, 9], "circle-stroke-color": "#1c1c1e", "circle-stroke-width": 3 } });
  }
  const gumka = () => { if (!map?.style) return; for (const i of OB) if (map.getLayer(i)) map.removeLayer(i); if (map.getSource("op-ob")) map.removeSource("op-ob"); };
  function zaznacz(w) { gumka(); samOff?.(); samOff = null; if (w?.sam) { samOff = w.sam(); w = null; } zazn = w || null; map.off("styledata", rysuj); if (w) { map.on("styledata", rysuj); rysuj(); } }

  /* ---------- warstwa tylko z jedną klasą ---------- */
  let filtry = null;
  function filtruj(L, k) {
    if (filtry) { for (const [id, f] of filtry.f) if (map.getLayer(id)) map.setFilter(id, f || null); filtry = null; } if (!L || k == null) return;
    if (Array.isArray(k)) { filtry = { f: [] }; for (const s of L.layers("x-" + L.id)) if (map.getLayer(s.id)) { const akt = map.getFilter(s.id); filtry.f.push([s.id, akt]); map.setFilter(s.id, akt ? ["all", akt, k] : k); } return; }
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
.lo-k[hidden]{display:none}.lo-z{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:0 16px 9px;padding:3px;border-radius:12px;background:#eef1f3}.lo-z button{min-height:38px;padding:4px 8px;border:0;border-radius:9.5px;background:none;color:#4a5058;font:600 13.5px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer}.lo-z [aria-pressed=true]{background:#fff;color:#1c1c1e;box-shadow:0 1px 3px rgba(16,24,40,.18)}.lo-b{display:inline-flex;align-items:center;min-height:40px;margin:10px 0 0;padding:4px 15px;border:0;border-radius:999px;background:#306078;color:#fff;font:600 14px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer}.lo-l[aria-busy=true]{opacity:.55}
.lo-s{flex:none;display:flex;align-items:center;gap:9px;height:44px;margin:0 16px 8px;padding:0 13px;border-radius:13px;background:#f1f3f5;color:#5f636c}.lo-s:focus-within{box-shadow:0 0 0 2.5px #306078}.lo-s .ic{flex:none;width:18px;height:18px}.lo-s input{flex:1;min-width:0;height:100%;border:0;outline:0!important;background:none;color:#1c1c1e;font:inherit;font-size:16px}
.lo-l{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;margin:0;padding:0 8px 12px;list-style:none;border-top:1px solid #edf0f2;scrollbar-width:thin;scrollbar-color:#cfd4da transparent}.lo-l li{border-radius:13px}.lo-l li+li{border-top:1px solid #f1f3f5}.lo-l li.on{margin:3px 0;border-color:transparent;background:color-mix(in srgb,var(--lo-c) 8%,#fff)}
.lo-w{display:flex;align-items:center;gap:11px;width:100%;min-height:50px;padding:7px 10px;border:0;border-radius:13px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.lo-w:hover{background:#f4f6f7}.on>.lo-w:hover{background:none}.lo-w>i{flex:none;width:13px;height:13px;border-radius:50%;background:var(--k);box-shadow:0 0 0 1px rgba(0,0,0,.12)}.lo-w>span{flex:1;min-width:0}.lo-w b{display:block;font-size:15px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}.lo-w small{display:-webkit-box;overflow:hidden;margin-top:1px;font-size:12.5px;line-height:1.35;color:#5f636c;-webkit-line-clamp:2;-webkit-box-orient:vertical}.lo-w em{flex:none;font-style:normal;font-size:13px;font-weight:600;color:#5f636c;font-variant-numeric:tabular-nums}
.lo-o{padding:0 12px 12px 34px;font-size:14px;line-height:1.5;color:#33383d}.lo-o p{margin:0 0 8px}.lo-o .gs-st{display:flex;align-items:center;gap:7px;font-weight:600}.lo-o .gs-st i{flex:none;width:11px;height:11px;border-radius:50%}.lo-o img{max-width:100%;border-radius:10px}.lo-d{display:flex;flex-wrap:wrap;gap:7px}.lo-d button{display:flex;align-items:center;gap:7px;min-height:44px;padding:6px 14px 6px 11px;border:0;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px #d6dde0;color:#1c1c1e;font:600 13.5px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer}.lo-d button:hover{background:#f4f6f7}.lo-d .ic{width:17px;height:17px;color:var(--lo-c)}
.lo-n{margin:18px 14px;color:#5f636c}.lo :focus-visible{outline:3px solid #1c7ed6;outline-offset:-2px}body:not(.no-anim) .lo{animation:lo-w .3s cubic-bezier(.2,1,.3,1)}@keyframes lo-w{from{opacity:0;transform:translateY(22px)}}
body.lo-on:not(.op-open) :is(#panel,#collapse){visibility:hidden}body.layers-open .lo:not(.w-op){display:none}
.lo-p{position:fixed;z-index:59;display:none;align-items:center;gap:7px;min-height:44px;padding:0 16px 0 12px;border:0;border-radius:999px;background:#fff;color:#1c1c1e;box-shadow:0 4px 16px rgba(16,24,40,.26);font:600 14px/1 var(--ui,system-ui,sans-serif);cursor:pointer;left:50%;transform:translateX(-50%);bottom:calc(var(--op-h,56dvh) + var(--op-dol,8px) + 12px);white-space:nowrap}.lo-p .ic{width:18px;height:18px;color:var(--op-c,#306078)}

@media(max-width:767px){.lo,.lo.w-op{left:8px;right:8px;width:auto;bottom:calc(var(--atlas-bottom,0px) + max(8px,env(safe-area-inset-bottom,0px)));height:52dvh;border-radius:18px}body.lo-on .op-powrot{display:none}.lo.w-op{height:max(var(--op-h,56dvh),52dvh)}.lo-g{padding:9px 9px 6px 14px}.lo-g h2{font-size:18px}.lo-k{padding:2px 14px 8px;max-height:134px}.lo-k:has([data-k=""][aria-pressed=false]) button[aria-pressed=false]:not([data-k=""]){display:none}.lo-s{height:42px;margin:0 12px 7px}.lo-z{margin:0 12px 7px}body.lo-on:not(.op-open) :is(.fabs,#layersFab,.side-mods,.bm-toggle,#mpKamerdyner){visibility:hidden}body.op-open:not(.lo-on):has(.op-card[data-w="pol"]) .lo-p.ma{display:flex}}
@media(max-height:500px){.lo,.lo.w-op{height:calc(100dvh - 24px)}.lo-g{padding-block:6px 4px}.lo-k{max-height:88px}.lo-p{display:none!important}}`;
  { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }
  let okno = null, wrocF = null;
  const zamknij = (cicho = false) => { if (!okno) return; const o = okno; okno = null; o.sprzataj?.(); o.el.remove(); document.body.classList.remove("lo-on"); zaznacz(null); filtruj(null); o.naKlase?.(null); if (!cicho) { o.poZamknieciu?.(); if (wrocF?.isConnected) wrocF.focus({ preventScroll: true }); } window.UIHistory?.dismiss?.("lista-obiektow"); };
  /* o: { nad: podpis nad tytułem, tytul, kolor, klasy, P, klasa: numer albo null, opow: true w opowieści, lec(ramka, zoom), naKlase(i), dzialania(w) → [[napis, ikona, funkcja]] } */
  function pokaz(o) {
    zamknij(true); wrocF = document.activeElement; const el = document.createElement("section"); okno = { ...o, el }; el.className = "lo" + (o.opow ? " w-op" : ""); el.setAttribute("aria-label", "Lista obiektów"); el.style.setProperty("--lo-c", o.kolor || "#306078");
    const Z = o.zakres; let K, wiele, wszystkich; const policzK = () => { K = o.klasy.map((k, i) => ({ ...k, i })).filter(k => k.ile); wiele = K.length > 1; wszystkich = o.P.reduce((s, w) => s + w.ile, 0); }; policzK(); let pelna = false, cisza = false, kl = wiele && o.klasa != null && o.klasy[o.klasa]?.ile ? o.klasa : null, q = "", ile = 0, on = null, W = [];
    el.innerHTML = `<div class="lo-g"><div><small>${esc(o.nad || "Lista obiektów")}</small><h2 tabindex="-1">${esc(o.tytul)}</h2></div><button type="button" class="lo-x" aria-label="${o.opow ? "Wróć do opowieści" : "Zamknij listę"}">${ic(o.opow ? "caret-down" : "x")}</button></div>${Z?.kraj ? `<div class="lo-z" role="group" aria-label="Skąd obiekty"><button type="button" data-z="ekran" aria-pressed="${Z.tryb === "ekran"}">Na ekranie</button><button type="button" data-z="kraj" aria-pressed="${Z.tryb === "kraj"}">Cała Polska</button></div>` : ""}<div class="lo-k" role="group" aria-label="Rodzaj obiektów"></div>${o.P.length > 12 || Z ? `<label class="lo-s">${ic("magnifying-glass")}<input type="search" placeholder="Nazwa albo gmina" aria-label="Szukaj na liście" autocomplete="off" enterkeyhint="search"></label>` : ""}<ul class="lo-l"></ul>`;
    const pasK = el.querySelector(".lo-k"), rysujK = () => { pasK.hidden = !wiele; pasK.innerHTML = wiele ? `<button type="button" data-k="" aria-pressed="${kl == null}">Wszystkie <small>${liczba(wszystkich)}</small></button>${K.map(k => `<button type="button" data-k="${k.i}" style="--k:${esc(k.kolor)}" aria-pressed="${kl === k.i}"><i></i><span class="lo-n1">${esc(k.nazwa)}</span> <small>${liczba(k.ile)}</small></button>`).join("")}` : ""; }; rysujK();
    const ul = el.querySelector(".lo-l"), opis = w => tekst(w.html !== undefined ? String(w.html).replace(/<p class="gs-st">[\s\S]*?<\/p>|<figure[\s\S]*?<\/figure>|<a [\s\S]*?<\/a>/g, "") : w.o);
    const wiersz = (w, i) => { const s = opis(w), krotko = [s.length > 110 ? s.slice(0, 107).replace(/\s\S*$/, "") + "…" : s, w.gm && w.gm !== w.n ? "gm. " + w.gm : ""].filter(Boolean).join(" · "); return `<li data-i="${i}"><button type="button" class="lo-w" aria-expanded="false"><i style="--k:${esc(w.c)}"></i><span><b${/\s/.test(w.n) ? "" : ' translate="no"'}>${esc(w.n)}</b>${krotko ? `<small>${esc(krotko)}</small>` : ""}</span>${w.w != null ? `<em>${esc(w.w)}</em>` : w.ile > 1 ? `<em>${liczba(w.ile)}</em>` : ""}</button></li>`; };
    const dorzuc = () => { if (ile >= W.length) return; ul.insertAdjacentHTML("beforeend", W.slice(ile, ile + 60).map((w, i) => wiersz(w, ile + i)).join("")); ile += 60; };
    const pusto = () => stan === "wczytuje" ? `<li class="lo-n" role="status">Wczytuję listę…</li>` : stan === "zoom" ? `<li class="lo-n">Przybliż mapę, a lista się zapełni. <button type="button" class="lo-b" data-lo-zoom>Przybliż</button></li>` : stan === "blad" ? `<li class="lo-n" role="status">Serwer z tymi danymi teraz nie odpowiada. <button type="button" class="lo-b" data-lo-znow>Spróbuj jeszcze raz</button></li>` : Z?.tryb === "ekran" && !q ? `<li class="lo-n">Na tym kawałku mapy nic nie ma. Przesuń mapę albo ją oddal.</li>` : `<li class="lo-n">Nie ma takiego obiektu na tej liście.</li>`; let stan = Z ? "wczytuje" : "";
    const odswiez = () => { const s = goly(q).trim(); W = o.P.filter(w => (kl == null || w.k === kl) && (!s || (w.s ??= goly(w.n + " " + (w.gm || "") + " " + (w.szuk || ""))).includes(s))); if (s) W.sort((a, b) => goly(b.n).startsWith(s) - goly(a.n).startsWith(s)); ile = 0; on = null; ul.innerHTML = W.length ? pelna ? `<li class="lo-n">Jest tu ponad tysiąc obiektów. Przybliż mapę, żeby zobaczyć wszystkie.</li>` : "" : pusto(); ul.scrollTop = 0; dorzuc(); };
    const wybierz = li => { const w = W[+li.dataset.i]; if (!w) return; const byl = on === li; ul.querySelector("li.on")?.classList.remove("on"); ul.querySelector(".lo-o")?.remove(); for (const b of ul.querySelectorAll('[aria-expanded="true"]')) b.setAttribute("aria-expanded", "false"); if (byl) { on = null; zaznacz(null); return; }
      on = li; li.classList.add("on"); li.firstChild.setAttribute("aria-expanded", "true"); const D = o.dzialania?.(w) || [], p = w.grupa ? `<p>${esc(w.ile > 1 ? `Na mapie zaznaczono wszystkie ${liczba(w.ile)} w tej gminie.` : opis(w) || "Zaznaczono na mapie.")}</p>` : w.html !== undefined ? K.length < 2 ? String(w.html).replace(/<p class="gs-st">[\s\S]*?<\/p>/g, "") : w.html : opis(w).length > 110 ? `<p>${esc(opis(w))}</p>` : "";
      if (p || D.length) { li.insertAdjacentHTML("beforeend", `<div class="lo-o">${p}<div class="lo-d">${D.map((d, i) => `<button type="button" data-d="${i}">${ic(d[1])}${esc(d[0])}</button>`).join("")}</div></div>`); li.lastChild.onclick = e => { const b = e.target.closest("[data-d]"); if (b) D[+b.dataset.d][2](); }; }
      const naMapie = () => { zaznacz(w); const r = ramka(w.F); if (r) { cisza = !!Z; o.lec([[r[0], r[1]], [r[2], r[3]]], w.F[0].geometry.type === "Point" && w.F.length === 1 ? 14 : 13); } }; if (!w.F.length && w.geo) w.geo().then(F => { w.F = F; if (on === li && okno?.el === el) naMapie(); }).catch(() => app.toast?.("Nie udało się pobrać granicy")); else naMapie(); requestAnimationFrame(() => li.scrollIntoView({ block: "nearest", behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" })); };
    ul.addEventListener("scroll", () => { if (ul.scrollTop + ul.clientHeight > ul.scrollHeight - 500) dorzuc(); }, { passive: true }); ul.onclick = e => { const b = e.target.closest(".lo-w"); if (b) wybierz(b.parentElement); else if (e.target.closest("[data-lo-zoom]")) map.easeTo({ zoom: Z.od + .4, duration: document.body.classList.contains("no-anim") ? 0 : 700 }); else if (e.target.closest("[data-lo-znow]")) zaladuj(); };
    const naKlase = () => { zaznacz(null); o.naKlase?.(kl); };
    pasK.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; kl = b.dataset.k === "" ? null : +b.dataset.k; for (const x of pasK.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b)); odswiez(); naKlase(); });
    /* lista tego, co widać: nowe dane po przesunięciu mapy, ale nie po dolocie do wybranego wiersza */
    let nr = 0, tz = 0; async function zaladuj() {
      const my = ++nr, ekran = Z.tryb === "ekran", stara = kl == null ? null : o.klasy[kl]?.nazwa; let d = { klasy: [], P: [] }; stan = "wczytuje"; if (!o.P.length) odswiez(); else ul.setAttribute("aria-busy", "true");
      if (ekran && map.getZoom() < Z.od - .01) stan = "zoom"; else try { d = await Z.pobierz(ekran ? widok() : null); stan = ""; } catch (e) { console.warn(e); stan = "blad"; }
      if (my !== nr || okno?.el !== el) return; ul.removeAttribute("aria-busy"); o.klasy = d.klasy; o.P = d.P; pelna = !!d.pelna; const i = Z.kolorKlasy ? d.klasy.findIndex(k => kolor(k.kolor) === Z.kolorKlasy && k.ile) : stara ? d.klasy.findIndex(k => k.nazwa === stara && k.ile) : -1, zmiana = (i < 0 ? null : i) !== kl; Z.kolorKlasy = null; kl = i < 0 ? null : i; policzK(); if (!wiele) kl = null; rysujK(); odswiez(); if (zmiana) naKlase(); }
    if (Z) { const ruch = () => { if (cisza) { cisza = false; return; } if (Z.tryb !== "ekran") return; clearTimeout(tz); tz = setTimeout(zaladuj, 250); }; map.on("moveend", ruch); okno.sprzataj = () => { ++nr; clearTimeout(tz); map.off("moveend", ruch); };
      el.querySelector(".lo-z")?.addEventListener("click", e => { const b = e.target.closest("[data-z]"); if (!b || Z.tryb === b.dataset.z) return; Z.tryb = b.dataset.z; for (const x of el.querySelectorAll(".lo-z button")) x.setAttribute("aria-pressed", String(x === b)); zaznacz(null); o.P = []; zaladuj(); }); }
    let t = 0; el.querySelector(".lo-s input")?.addEventListener("input", e => { q = e.target.value; clearTimeout(t); t = setTimeout(odswiez, 90); }); el.querySelector(".lo-x").onclick = () => zamknij();
    document.body.append(el); document.body.classList.add("lo-on"); odswiez(); if (Z) zaladuj(); if (kl != null) naKlase(); el.querySelector("h2").focus({ preventScroll: true }); window.UIHistory?.open?.("lista-obiektow", () => { if (okno?.el === el) zamknij(); }); window.Track?.("lista-obiektow", { t: o.tytul }); return true;
  }
  addEventListener("keydown", e => { if (!okno) return; if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); const i = okno.el.querySelector(".lo-s input"); if (i && i === document.activeElement && i.value) { i.value = ""; i.dispatchEvent(new Event("input")); } else zamknij(); }
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && okno.el.contains(document.activeElement)) { e.preventDefault(); e.stopImmediatePropagation(); const B = [...okno.el.querySelectorAll(".lo-w")], i = B.indexOf(document.activeElement), n = B[i < 0 ? 0 : i + (e.key === "ArrowDown" ? 1 : -1)]; n ? n.focus() : i <= 0 && okno.el.querySelector(".lo-s input")?.focus(); } }, true);

  /* Lista całej warstwy na zwykłej mapie (panel warstw, pasek „Wróć do opowieści”) albo w opowieści, gdy krok pokazuje jedno miejsce. */
  async function warstwa(id, { klasa = null, kolorKlasy = null, opow = null } = {}) {
    const L = window.ExtraLayers?.LAYERS.find(q => q.id === id); if (!daSie(L)) return false; const zak = zPliku(L) ? null : zEkranu(L); if (zak) { if (opow) return false; try { await przygotuj(); } catch { /* bez nazw gmin */ } app.closeLayers?.(); let d = null; return pokaz({ nad: "Warstwa mapy", tytul: L.label, kolor: L.icon?.[1], klasy: [], P: [], lec: kadr, naKlase: i => { const k = i == null ? null : d?.klasy[i]; filtruj(k ? L : null, k ? d.filtr ? d.filtr(i) : L.vtiles ? k : null : null); }, dzialania: w => !L.vtiles || w.sam || w.grupa || w.F.length > 1 ? [] : [["Otwórz kartę", "map-pin", () => { const at = w.at; zamknij(true); window.ExtraLayers.karta(L.id, w.F[0], at); }]],
      zakres: { kraj: zak.kraj, od: zak.od, tryb: zak.kraj && map.getZoom() < zak.od ? "kraj" : "ekran", kolorKlasy: kolorKlasy ? kolor(kolorKlasy) : null, pobierz: async b => d = await zak.pobierz(b, L) } }); }
    let d; try { await przygotuj(); d = await zWarstwy(L); } catch { app.toast?.("Nie udało się wczytać listy"); return false; }
    if (!d.P.length) return false; if (kolorKlasy) klasa = d.klasy.findIndex(k => kolor(k.kolor) === kolor(kolorKlasy)); if (klasa < 0) klasa = null;
    if (!opow) app.closeLayers?.(); const temat = L.tematy?.find(q => q[0] === L.temat())?.[1];
    return pokaz({ nad: opow?.nad || "Warstwa mapy", tytul: temat || L.label, kolor: opow?.kolor || L.icon?.[1], klasy: d.klasy, P: d.P, klasa, opow: !!opow, lec: opow?.lec || kadr, poZamknieciu: opow?.poZamknieciu, naKlase: opow ? null : i => filtruj(i == null ? null : L, i == null ? null : d.klasy[i]),
      dzialania: opow?.dzialania || (w => w.grupa || w.F.length > 1 ? [] : [["Otwórz kartę", "map-pin", () => { const at = w.at; zamknij(true); window.ExtraLayers.karta(L.id, w.F[0], at); }]]) });
  }
  /* kadr obok listy: na komputerze lista stoi z lewej, na telefonie na dole */
  const kadr = (b, z) => { const dol = innerWidth < 768, h = okno?.el.offsetHeight || 0, w = okno?.el.offsetWidth || 0; map.stop(); map.fitBounds(b, { padding: dol ? { top: 90, left: 36, right: 36, bottom: Math.min(map.getContainer().clientHeight - 140, h + 40) } : { top: 80, left: Math.min(map.getContainer().clientWidth - 120, w + 60), right: 70, bottom: 60 }, retainPadding: false, maxZoom: z, duration: document.body.classList.contains("no-anim") ? 0 : 900, essential: true }); };
  return { przygotuj, policz, zKroku, zWarstwy, pokaz, warstwa, zamknij, otwarta: () => !!okno, daSie, klasyZLegendy, licz, barwa, tekst, ramka, uloz, kadr };
})();
