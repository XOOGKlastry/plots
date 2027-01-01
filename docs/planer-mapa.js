/* Wspólne dla planerów (inwestycje.js, mieszkania.js, potencjal.js, okolica.js):
   1. dział „Warstwy planera” w kontrolerze warstw. Jest tam tylko wtedy, gdy planer jest otwarty, więc nikt poza nim go nie widzi.
   2. znaki punktów na mapie, rysowane z ikon atlasu. */
window.PlanerMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", fmt = n => (+n).toLocaleString("pl-PL");
  document.head.append(Object.assign(document.createElement("style"), { textContent: `
.plm{margin:0 0 14px;padding:12px;border-radius:16px;background:#eef3f5;color:#1b1e24;font:14.5px/1.35 var(--ui)}.plm h3{display:flex;align-items:center;gap:8px;margin:0;color:#254b5d;font-size:16px;font-weight:650;letter-spacing:0;text-transform:none}.plm h3 svg{width:20px;height:20px;fill:currentColor}.plm h4{margin:12px 0 4px;color:#3d434c;font-size:13px;font-weight:650;letter-spacing:0;text-transform:none}
.plm ul{margin:0;padding:0;list-style:none}.plm li{display:flex;align-items:center;gap:4px;border-top:1px solid #dbe3e7}.plm li:first-child{border-top:0}
.plm button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}.plm .plm-w{display:flex;flex:1;align-items:center;gap:10px;min-width:0;min-height:48px;padding:4px 0;border:0;background:none;text-align:left}.plm .plm-w>span{flex:1;min-width:0}.plm .plm-w>em{font-style:normal;font-weight:650;color:#254b5d;font-size:13.5px}
.plm .plm-i{flex:none;display:grid;place-items:center;width:30px;height:30px;box-sizing:border-box;border-radius:50%;background:var(--c);color:#fff}.plm .plm-i svg{width:17px;height:17px;fill:currentColor}.plm .plm-i.u{border:3px solid var(--c);background:#fff;color:var(--c)}.plm .plm-i.o{border:2px dashed #a34a00;background:#fff6ec;color:#8a3d00;font-weight:700}.plm .plm-i.l{border-radius:9px}
.plm .plm-p{flex:none;position:relative;width:40px;height:24px;border-radius:12px;background:#a9b1b7;transition:background .2s}.plm .plm-p::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}.plm [aria-checked=true] .plm-p{background:#306078}.plm [aria-checked=true] .plm-p::after{transform:translateX(16px)}.plm [aria-checked=false] .plm-i{opacity:.45}
.plm .plm-l{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:12px;background:none;color:#254b5d}.plm .plm-l svg{width:20px;height:20px;fill:currentColor}.plm .plm-l:hover{background:#dbe5ea}.plm .plm-a{width:100%;min-height:42px;margin-top:10px;border:0;border-radius:12px;background:#fff;color:#254b5d;font-weight:650}.plm .plm-a:hover{background:#dbe5ea}
.plm-g.plm-g.plm-g{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;box-sizing:border-box;margin:10px 0 0;padding:0 12px;border:0;border-radius:12px;background:#eef1f3;color:#254b5d;font:650 14px/1.2 var(--ui);text-align:left;cursor:pointer}.plm-g.plm-g.plm-g:hover{background:#dfe8ec}.plm-g.plm-g.plm-g svg{flex:none;width:18px;height:18px;margin:0;fill:currentColor}.plm-g.plm-g.plm-g span{flex:1}.plm-g.plm-g.plm-g em{color:#8a3d00;font-style:normal;font-weight:500;font-size:13px}.plm-g.plm-g.plm-g em span{flex:none}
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
  function odswiez() { rysuj(); document.querySelectorAll("[data-plm-otworz] em").forEach(e => { e.innerHTML = licznik(); }); }
  const ustaw = s => { st = s; odswiez(); }, zdejmij = () => { st = null; rysuj(); };
  const przycisk = () => `<button type="button" class="plm-g" data-plm-otworz>${ic("stack")}<span>Warstwy na mapie</span><em>${licznik()}</em>${ic("caret-right")}</button>`;
  document.addEventListener("click", e => { if (!e.target.closest?.("[data-plm-otworz]")) return; e.preventDefault(); app.openLayers?.(); const p = document.getElementById("layerPanel"); if (p) p.scrollTop = 0; });

  /* ---------- znaki ---------- */
  const B = 34, PR = 3; let sciezki = null, czek = null; const narys = new Map();
  /* kształty ikon z pliku atlasu; zanim się wczyta, znak jest samym kolorowym kółkiem */
  const wczytaj = () => czek ||= fetch("icons/phosphor-duo.svg").then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { const d = new DOMParser().parseFromString(t, "image/svg+xml"); sciezki = new Map([...d.querySelectorAll("symbol")].map(s => [s.id, [...s.querySelectorAll("path")].map(p => [p.getAttribute("d"), +(p.getAttribute("opacity") || 1)])])); for (const [id, o] of narys) if (map.hasImage(id)) map.updateImage(id, obraz(o)); }).catch(() => { czek = null; });
  /* rodzaj: 1 pełny znak (dokładne miejsce), 2 pusty w środku (tylko ulica), 3 przerywany (orientacyjne) */
  function obraz({ c, i, rodzaj }) {
    const k = document.createElement("canvas"), s = B * PR; k.width = k.height = s; const x = k.getContext("2d"); x.scale(PR, PR); const m = B / 2, r = 13.5;
    x.beginPath(); x.arc(m, m + .8, r + 1.6, 0, 7); x.fillStyle = "rgba(20,30,40,.22)"; x.fill(); x.beginPath(); x.arc(m, m, r + 1.5, 0, 7); x.fillStyle = "#fff"; x.fill();
    x.beginPath(); x.arc(m, m, rodzaj === 1 ? r : r - 1, 0, 7); if (rodzaj === 1) { x.fillStyle = c; x.fill(); } else { x.fillStyle = rodzaj === 3 ? "#fff6ec" : "#fff"; x.fill(); x.lineWidth = rodzaj === 3 ? 2 : 2.8; x.strokeStyle = rodzaj === 3 ? "#a34a00" : c; if (rodzaj === 3) x.setLineDash([4.2, 3]); x.stroke(); }
    const S = sciezki?.get(i); if (S) { const w = 17; x.setLineDash([]); x.translate(m - w / 2, m - w / 2); x.scale(w / 256, w / 256); x.fillStyle = rodzaj === 1 ? "#fff" : c; for (const [d, o] of S) { x.globalAlpha = o < 1 ? .35 : 1; x.fill(new Path2D(d)); } }
    return x.getImageData(0, 0, s, s);
  }
  function znak(id, o) { narys.set(id, o); if (!map.hasImage(id)) map.addImage(id, obraz(o), { pixelRatio: PR }); if (!sciezki) wczytaj(); return id; }
  /* z daleka małe, z bliska pełne; duzy: wpis wybrany albo wskazany myszą */
  const wielkosc = (duzy = 1) => ["interpolate", ["linear"], ["zoom"], 9, .4 * duzy, 12, .62 * duzy, 14.5, .95 * duzy];
  return { ustaw, zdejmij, odswiez, przycisk, znak, wielkosc };
})();
