/* Wspólne dla planerów (inwestycje.js, mieszkania.js, potencjal.js, okolica.js):
   1. dział „Warstwy planera” w kontrolerze warstw. Jest tam tylko wtedy, gdy planer jest otwarty, więc nikt poza nim go nie widzi.
   2. znaki punktów na mapie, rysowane z ikon atlasu. */
window.PlanerMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, fmt = n => (+n).toLocaleString("pl-PL");
  /* znaki, których nie ma w ikonach atlasu. Pole 256 na 256: [ścieżka, kolor (pusty: kolor znaku), grubość linii (0: wypełnienie)]. Flagi wypełniają cały znak. */
  const gwiazdy = (() => { let d = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 128 + 82 * Math.sin(a), y = 128 - 82 * Math.cos(a); for (let j = 0; j < 10; j++) { const r = j % 2 ? 8.5 : 21, b = j * Math.PI / 5; d += `${j ? "L" : "M"}${(x + r * Math.sin(b)).toFixed(1)} ${(y - r * Math.cos(b)).toFixed(1)}`; } d += "Z"; } return d; })();
  const WLASNE = {
    "metka": { p: [["M26 44a18 18 0 0 1 18-18h88a18 18 0 0 1 13 5l83 83a18 18 0 0 1 0 26l-88 88a18 18 0 0 1-26 0l-83-83a18 18 0 0 1-5-13zM82 60a22 22 0 1 0 0 44a22 22 0 1 0 0-44z", "", 0]] },
    "podpis": { p: [["M178 22a14 14 0 0 1 20 0l30 30a14 14 0 0 1 0 20L128 172l-58 10 8-60z", "", 0], ["M20 226c18-34 36-34 36-12s18 14 30 2 22 12 36 10h112", "", 18]] },
    "flaga-ue": { flaga: 1, p: [["M0 0h256v256H0z", "#003399", 0], [gwiazdy, "#ffcc00", 0]] },
    "flaga-pl": { flaga: 1, p: [["M0 0h256v128H0z", "#ffffff", 0], ["M0 128h256v128H0z", "#d4213d", 0]] }
  };
  const ic = n => { const w = WLASNE[n]; return w ? `<svg viewBox="0 0 256 256" aria-hidden="true"${w.flaga ? ' class="plm-fl"' : ""}>${w.p.map(([d, c, g]) => g ? `<path d="${d}" style="fill:none;stroke:currentColor;stroke-width:${g};stroke-linecap:round;stroke-linejoin:round"/>` : `<path d="${d}" fill-rule="evenodd"${c ? ` style="fill:${c}"` : ""}/>`).join("")}</svg>` : window.Icons?.svg(n) || ""; };
  document.head.append(Object.assign(document.createElement("style"), { textContent: `
i>svg.plm-fl.plm-fl.plm-fl{width:100%!important;height:100%!important;border-radius:inherit;box-shadow:inset 0 0 0 1.5px #1b1e2440}i:has(>svg.plm-fl){overflow:hidden;box-shadow:0 0 0 1.5px #aeb8bf}
.plm-t{margin:12px 0 0;border-radius:14px;background:#eef3f5;color:#1b1e24;font:14px/1.25 var(--ui)}.plm-t>div{padding:0 10px 10px}.plm-t h4{margin:6px 0 5px;color:#3d434c;font-size:13px;font-weight:650;letter-spacing:0;text-transform:none}.plm-t h4:first-child{margin-top:0}
.plm-r{display:flex;flex-wrap:wrap;gap:6px}.plm-t.plm-t .plm-c{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:3px 11px 3px 5px;border:0;border-radius:20px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--c,#306078);color:#1b1e24;font:600 13.5px/1.15 var(--ui);text-align:left;cursor:pointer;touch-action:manipulation}.plm-t.plm-t .plm-c em{color:#565b66;font-style:normal;font-weight:500}.plm-t.plm-t .plm-c .plm-i{flex:none;display:grid;place-items:center;width:28px;height:28px;box-sizing:border-box;border-radius:50%;background:var(--c);color:#fff;font-style:normal}.plm-t.plm-t .plm-c .plm-i svg{width:16px;height:16px;margin:0;fill:currentColor}.plm-t .plm-c .plm-i.u{border:3px solid var(--c);background:#fff;color:var(--c)}.plm-t .plm-c .plm-i.o{border:2px dashed #a34a00;background:#fff6ec;color:#8a3d00;font-weight:700}
.plm-t.plm-t .plm-c[aria-checked=false]{background:#e3e8eb;box-shadow:inset 0 0 0 1px #c5ced3;color:#565b66}.plm-t .plm-c[aria-checked=false] .plm-i{filter:grayscale(1);opacity:.5}.plm-t .plm-c[aria-checked=false] span{text-decoration:line-through}.plm-t.plm-t .plm-c:hover{background:#f3f7f8}.plm-t .plm-c:focus-visible{outline:3px solid #30607866;outline-offset:1px}.plm-t.plm-t .plm-c.p{padding:3px 12px;--c:#306078}
@media(max-width:767px){.plm-r{flex-wrap:nowrap;overflow-x:auto;margin:0 -10px;padding:1px 10px 3px;scrollbar-width:none}.plm-r::-webkit-scrollbar{display:none}.plm-t.plm-t .plm-c{flex:none}.plm-t h4:not(.f){position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}.plm-r+h4+.plm-r{margin-top:6px}}
.plm{margin:0 0 14px;padding:12px;border-radius:16px;background:#eef3f5;color:#1b1e24;font:14.5px/1.35 var(--ui)}.plm h3{display:flex;align-items:center;gap:8px;margin:0;color:#254b5d;font-size:16px;font-weight:650;letter-spacing:0;text-transform:none}.plm h3 svg{width:20px;height:20px;fill:currentColor}.plm h4{margin:12px 0 4px;color:#3d434c;font-size:13px;font-weight:650;letter-spacing:0;text-transform:none}
.plm ul{margin:0;padding:0;list-style:none}.plm li{display:flex;align-items:center;gap:4px;border-top:1px solid #dbe3e7}.plm li:first-child{border-top:0}
.plm button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}.plm .plm-w{display:flex;flex:1;align-items:center;gap:10px;min-width:0;min-height:48px;padding:4px 0;border:0;background:none;text-align:left}.plm .plm-w>span{flex:1;min-width:0}.plm .plm-w>em{font-style:normal;font-weight:650;color:#254b5d;font-size:13.5px}
.plm .plm-i{flex:none;display:grid;place-items:center;width:30px;height:30px;box-sizing:border-box;border-radius:50%;background:var(--c);color:#fff}.plm .plm-i svg{width:17px;height:17px;fill:currentColor}.plm .plm-i.u{border:3px solid var(--c);background:#fff;color:var(--c)}.plm .plm-i.o{border:2px dashed #a34a00;background:#fff6ec;color:#8a3d00;font-weight:700}.plm .plm-i.l{border-radius:9px}
.plm .plm-p{flex:none;position:relative;width:40px;height:24px;border-radius:12px;background:#a9b1b7;transition:background .2s}.plm .plm-p::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}.plm [aria-checked=true] .plm-p{background:#306078}.plm [aria-checked=true] .plm-p::after{transform:translateX(16px)}.plm [aria-checked=false] .plm-i{opacity:.45}
.plm .plm-l{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:12px;background:none;color:#254b5d}.plm .plm-l svg{width:20px;height:20px;fill:currentColor}.plm .plm-l:hover{background:#dbe5ea}.plm .plm-a{width:100%;min-height:42px;margin-top:10px;border:0;border-radius:12px;background:#fff;color:#254b5d;font-weight:650}.plm .plm-a:hover{background:#dbe5ea}
.plm-g.plm-g.plm-g{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;box-sizing:border-box;margin:0;padding:0 12px;border:0;border-radius:12px;background:#eef1f3;color:#254b5d;font:650 14px/1.2 var(--ui);text-align:left;cursor:pointer}.plm-g.plm-g.plm-g:hover{background:#dfe8ec}.plm-g.plm-g.plm-g svg{flex:none;width:18px;height:18px;margin:0;fill:currentColor}.plm-g.plm-g.plm-g span{flex:1}.plm-g.plm-g.plm-g em{color:#8a3d00;font-style:normal;font-weight:500;font-size:13px}.plm-g.plm-g.plm-g em span{flex:none}.plm-g.plm-g.plm-g[aria-expanded=true]>svg:last-child{transform:rotate(180deg)}
.plm :is(button):focus-visible,.plm-g:focus-visible{outline:3px solid #30607866;outline-offset:1px}` }));

  /* ---------- dział w kontrolerze warstw ---------- */
  /* stan: { grupy: [[tytuł, [{ k, n, c, i, rodzaj, ile(), on(), lec }]]], zmien(k), wszystko(), lec(k) } */
  let st = null;
  const pozycje = () => st ? st.grupy.flatMap(g => g[1]) : [], ukryte = () => pozycje().filter(x => !x.on()).length;
  const znacznik = x => `<i class="plm-i${x.rodzaj ? ` ${x.rodzaj}` : ""}" style="--c:${x.c || "#306078"}">${x.rodzaj === "o" ? "≈" : ic(x.i || "map-pin")}</i>`;
  const wiersz = x => { const n = x.ile?.(); return `<li><button type="button" class="plm-w" role="switch" aria-checked="${x.on()}" data-plm="${esc(x.k)}">${znacznik(x)}<span>${x.n}</span>${n != null ? `<em>${fmt(n)}</em>` : ""}<b class="plm-p"></b></button>${x.lec && n ? `<button type="button" class="plm-l" data-plm-lec="${esc(x.k)}" aria-label="Pokaż na mapie" title="Pokaż na mapie">${ic("crosshair")}</button>` : ""}</li>`; };
  function rysuj() {
    const panel = document.getElementById("layerPanel"); if (!panel) return; let e = document.getElementById("planerWarstwy"); if (!st) { e?.remove(); return; }
    if (!e) { e = document.createElement("section"); e.id = "planerWarstwy"; e.className = "plm"; e.setAttribute("aria-label", "Warstwy planera"); panel.querySelector(".section-head").after(e); e.addEventListener("click", klik); }
    const f = e.contains(document.activeElement) ? document.activeElement.dataset : null; e.innerHTML = `<h3>${ic("stack")}<span>Warstwy planera</span></h3>${st.grupy.filter(g => g[1].length).map(([t, L]) => `${t ? `<h4>${t}</h4>` : ""}<ul>${L.map(wiersz).join("")}</ul>`).join("")}${st.wszystko ? `<button type="button" class="plm-a" data-plm-w>${ukryte() ? "Pokaż wszystko" : "Ukryj wszystko"}</button>` : ""}`;
    if (f) [...e.querySelectorAll("button")].find(b => f.plm ? b.dataset.plm === f.plm : "plmW" in f && "plmW" in b.dataset)?.focus();
  }
  function klik(e) { const d = e.target.closest("button")?.dataset; if (!d || !st) return; if (d.plm) st.zmien(d.plm); else if ("plmW" in d) st.wszystko(); else if (d.plmLec) { const s = st; app.closeLayers?.(); s.lec?.(d.plmLec); } }
  const licznik = () => { const n = ukryte(); return n ? `<span>ukryte</span>: ${n}` : ""; };
  /* te same przełączniki wprost w okienku planera: legenda i włączniki w jednym, bez wchodzenia w warstwy */
  let otwarte = true;
  const firmowe = () => window.PlanerFirmowy?.warstwy?.() || [];
  const plakietka = x => { const n = x.ile?.(); return `<button type="button" class="plm-c" role="switch" aria-checked="${x.on()}" data-plm="${esc(x.k)}" style="--c:${x.rodzaj === "o" ? "#a34a00" : x.c || "#306078"}">${znacznik(x)}<span>${x.n}</span>${n != null ? `<em>${fmt(n)}</em>` : ""}</button>`; };
  const wnetrze = () => { const F = firmowe(); return `<button type="button" class="plm-g" data-plm-zw aria-expanded="${otwarte}">${ic("stack")}<span>Warstwy na mapie</span><em>${licznik()}</em>${ic("caret-down")}</button>${otwarte ? `<div>${(st?.grupy || []).filter(g => g[1].length).map(([t, L]) => `${t ? `<h4>${t}</h4>` : ""}<div class="plm-r">${L.map(plakietka).join("")}</div>`).join("")}${F.length ? `<h4 class="f">Analizy firmowe</h4><div class="plm-r">${F.map(x => `<button type="button" class="plm-c p" role="switch" aria-checked="${x.on}" data-plm-f="${x.i}"><span>${esc(x.n)}</span></button>`).join("")}</div>` : ""}</div>` : ""}`; };
  function rysujTu() {
    for (const e of document.querySelectorAll("[data-plm-tu]")) { const a = e.contains(document.activeElement) ? document.activeElement.dataset : null, x = [...e.querySelectorAll(".plm-r")].map(r => r.scrollLeft); e.innerHTML = wnetrze(); e.querySelectorAll(".plm-r").forEach((r, i) => { r.scrollLeft = x[i] || 0; });
      if (a) [...e.querySelectorAll("button")].find(b => a.plm ? b.dataset.plm === a.plm : a.plmF ? b.dataset.plmF === a.plmF : "plmZw" in a && "plmZw" in b.dataset)?.focus({ preventScroll: true }); }
  }
  function odswiez() { rysuj(); rysujTu(); }
  const ustaw = s => { st = s; odswiez(); }, zdejmij = () => { st = null; rysuj(); };
  const przycisk = () => `<div class="plm-t" data-plm-tu role="group" aria-label="Warstwy na mapie">${wnetrze()}</div>`;
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-plm-tu] button"); if (!b) return; e.preventDefault(); const d = b.dataset; if ("plmZw" in d) { otwarte = !otwarte; rysujTu(); } else if (d.plmF) { window.PlanerFirmowy?.przelacz?.(+d.plmF); rysujTu(); } else if (d.plm && st) st.zmien(d.plm); });
  document.addEventListener("plots:firmowe", rysujTu);

  /* ---------- znaki ---------- */
  const B = 34, PR = 3; let sciezki = null, czek = null; const narys = new Map();
  /* kształty ikon z pliku atlasu; zanim się wczyta, znak jest samym kolorowym kółkiem */
  const wczytaj = () => czek ||= fetch("icons/phosphor-duo.svg").then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { const d = new DOMParser().parseFromString(t, "image/svg+xml"); sciezki = new Map([...d.querySelectorAll("symbol")].map(s => [s.id, [...s.querySelectorAll("path")].map(p => [p.getAttribute("d"), +(p.getAttribute("opacity") || 1)])])); for (const [id, o] of narys) if (map.hasImage(id)) map.updateImage(id, obraz(o)); }).catch(() => { czek = null; });
  /* rodzaj: 1 pełny znak (dokładne miejsce), 2 pusty w środku (tylko ulica), 3 przerywany (orientacyjne) */
  function obraz({ c, i, rodzaj }) {
    const k = document.createElement("canvas"), s = B * PR; k.width = k.height = s; const x = k.getContext("2d"); x.scale(PR, PR); const m = B / 2, r = 13.5;
    x.beginPath(); x.arc(m, m + .8, r + 1.6, 0, 7); x.fillStyle = "rgba(20,30,40,.22)"; x.fill(); x.beginPath(); x.arc(m, m, r + 1.5, 0, 7); x.fillStyle = "#fff"; x.fill();
    x.beginPath(); x.arc(m, m, rodzaj === 1 ? r : r - 1, 0, 7); if (rodzaj === 1) { x.fillStyle = c; x.fill(); } else { x.fillStyle = rodzaj === 3 ? "#fff6ec" : "#fff"; x.fill(); x.lineWidth = rodzaj === 3 ? 2 : 2.8; x.strokeStyle = rodzaj === 3 ? "#a34a00" : c; if (rodzaj === 3) x.setLineDash([4.2, 3]); x.stroke(); }
    const wl = WLASNE[i], rys = (w, f) => { x.save(); x.setLineDash([]); x.translate(m - w / 2, m - w / 2); x.scale(w / 256, w / 256); f(); x.restore(); };
    const maluj = (P, kol) => { for (const [d, c0, g] of P) { const q = new Path2D(d); if (g) { x.strokeStyle = kol; x.lineWidth = g; x.lineCap = x.lineJoin = "round"; x.stroke(q); } else { x.fillStyle = c0 || kol; x.fill(q, "evenodd"); } } };
    if (wl?.flaga) { const f = rodzaj === 1 ? r : r - 3.6; x.save(); x.beginPath(); x.arc(m, m, f, 0, 7); x.clip(); rys(2 * f, () => maluj(wl.p)); x.restore(); x.setLineDash([]); x.beginPath(); x.arc(m, m, f, 0, 7); x.lineWidth = rodzaj === 1 ? 1.6 : .8; x.strokeStyle = rodzaj === 1 ? c : "#6b7078"; x.stroke(); return x.getImageData(0, 0, s, s); }
    if (wl) { rys(17, () => maluj(wl.p, rodzaj === 1 ? "#fff" : c)); return x.getImageData(0, 0, s, s); }
    const S = sciezki?.get(i); if (S) { const w = 17; x.setLineDash([]); x.translate(m - w / 2, m - w / 2); x.scale(w / 256, w / 256); x.fillStyle = rodzaj === 1 ? "#fff" : c; for (const [d, o] of S) { x.globalAlpha = o < 1 ? .35 : 1; x.fill(new Path2D(d)); } }
    return x.getImageData(0, 0, s, s);
  }
  function znak(id, o) { narys.set(id, o); if (!map.hasImage(id)) map.addImage(id, obraz(o), { pixelRatio: PR }); if (!sciezki) wczytaj(); return id; }
  /* z daleka małe, z bliska pełne; duzy: wpis wybrany albo wskazany myszą */
  const wielkosc = (duzy = 1) => ["interpolate", ["linear"], ["zoom"], 9, .4 * duzy, 12, .62 * duzy, 14.5, .95 * duzy];
  return { ustaw, zdejmij, odswiez, przycisk, znak, wielkosc, ikona: ic };
})();
