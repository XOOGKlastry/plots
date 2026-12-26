/* Zdjęcia w trybie kinowym opowieści. Karta czytania ma zdjęcia ułożone w mozaikę albo rząd; w kinie te same zdjęcia
   wypełniają jeden duży kadr obok tekstu (na telefonie nad tekstem) i przechodzą jedno w drugie. Stuknięcie w zdjęcie
   otwiera je w całości i zatrzymuje zmianę, miniatura wybiera konkretne. Pionowe i bardzo szerokie obrazy nie są
   przycinane: widać je w całości na rozmytym tle z nich samych. Przy ograniczonym ruchu zdjęcia zmienia tylko czytelnik. */
window.KINO_ZDJECIA = (() => {
  "use strict";
  const CO = 6500;
  let karta = null, kadr = null, L = [], nr = 0, zegar = 0, gra = false, stoi = false;
  const spokoj = () => document.documentElement.classList.contains("bez-ruchu") || matchMedia("(prefers-reduced-motion: reduce)").matches || (() => { try { return localStorage.getItem("plots.anim") === "0"; } catch { return false; } })();
  const duze = u => u.replace(/([?&]width=)(?:500|640)\b/, "$1960");
  /* Zdjęcia kroku w kolejności czytania; rysunki SVG i symulacje zostają w tekście. */
  const zbierz = sc => { const byly = new Set(); return [...sc.querySelectorAll(".op-foto img")].filter(im => { const u = im.getAttribute("src") || ""; if (!u || byly.has(duze(u))) return false; byly.add(duze(u)); return true; })
    .sort((a, b) => !!b.closest(".op-gl") - !!a.closest(".op-gl")).map(im => ({ im, u: im.getAttribute("src"), alt: im.alt, pod: im.closest(".op-foto").querySelector("figcaption")?.innerHTML || "" })); };
  function pokaz(i, od) {
    if (!kadr || !L.length) return; nr = (i + L.length) % L.length; const z = L[nr], my = nr, lista = L;
    const nowe = document.createElement("div"); nowe.className = "kz-z"; const im = new Image(); im.decoding = "async"; im.alt = z.alt; im.tabIndex = 0; im.setAttribute("role", "button");
    im.onload = () => { if (L !== lista || nr !== my) return; const p = im.naturalWidth / im.naturalHeight; if (p < 1.05 || p > 2.3) { nowe.classList.add("kz-cale"); nowe.style.setProperty("--kz", `url("${im.src.replace(/"/g, "%22")}")`); }
      const stare = [...kadr.querySelectorAll(".kz-z")]; kadr.prepend(nowe); stare.forEach(e => { e.classList.add("kz-znika"); setTimeout(() => e.remove(), spokoj() ? 0 : 900); });
      kadr.querySelector("figcaption").innerHTML = z.pod; kadr.classList.remove("kz-czeka"); znacz(); if (!od) dalej(); };
    im.onerror = () => { if (L !== lista) return; L = L.filter(q => q !== z); lista.length && L.length ? (miniatury(), pokaz(my, od)) : uklad(); };
    im.onclick = () => { zatrzymaj(); z.im.isConnected && z.im.click(); }; im.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); im.click(); } };
    nowe.append(im); im.src = duze(z.u);
  }
  function dalej() { clearTimeout(zegar); if (!gra || stoi || L.length < 2 || spokoj()) return; const n = new Image(); n.src = duze(L[(nr + 1) % L.length].u); zegar = setTimeout(() => { document.hidden ? dalej() : pokaz(nr + 1); }, CO); }
  function zatrzymaj() { stoi = true; clearTimeout(zegar); }
  const znacz = () => karta?.querySelectorAll(".kz-min button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === nr)));
  function miniatury() {
    const sc = karta.querySelector(".op-sc"); sc.querySelector(".kz-min")?.remove(); if (L.length < 2) return;
    const m = document.createElement("div"); m.className = "kz-min"; m.setAttribute("role", "group"); m.setAttribute("aria-label", "Zdjęcia w tym kroku");
    L.slice(0, 6).forEach((z, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Zdjęcie ${i + 1} z ${L.length}`); const im = new Image(); im.alt = ""; im.decoding = "async"; im.src = z.u; b.append(im); b.onclick = e => { e.stopPropagation(); zatrzymaj(); pokaz(i, true); }; m.append(b); });
    sc.append(m);
  }
  /* Zwraca true, gdy karta zmieniła wielkość i mapa musi ustawić kadr od nowa. */
  function uklad() { const ma = gra && L.length > 0, bylo = karta?.classList.contains("kz-ma"); karta?.classList.toggle("kz-ma", ma); if (!ma && kadr) { kadr.remove(); kadr = null; } return !!bylo !== ma; }
  function start(card) {
    karta = card; gra = true; stoi = false; clearTimeout(zegar); const sc = card.querySelector(".op-sc"); L = sc && card.getAttribute("aria-busy") !== "true" ? zbierz(sc) : []; nr = 0;
    const zmiana = uklad(); if (!L.length) return zmiana;
    if (!kadr) { kadr = document.createElement("figure"); kadr.className = "kz-kadr kz-czeka"; kadr.innerHTML = "<figcaption></figcaption>"; card.prepend(kadr); }
    miniatury(); pokaz(0); return zmiana;
  }
  function stop() { gra = false; clearTimeout(zegar); karta?.querySelector(".kz-min")?.remove(); L = []; uklad(); }
  const css = document.createElement("style"); css.textContent = `
.kz-kadr,.kz-min{display:none}
html body.op-film .op-card.op-card.kz-ma{--kz-w:calc(var(--op-film-b,var(--op-film-h))*1.5);width:min(calc(100% - 32px),calc(var(--kz-w) + 620px));padding-left:var(--kz-w)}
body.op-film .kz-ma .kz-kadr{display:block;position:absolute;left:0;top:0;bottom:0;width:var(--kz-w);margin:0;overflow:hidden;background:#dfe6e9}
.kz-z{position:absolute;inset:0;overflow:hidden;animation:kz-wejdz .9s ease both}.kz-z img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 38%;cursor:zoom-in;animation:kz-ruch 9s ease-out both}
.kz-cale::before{content:"";position:absolute;inset:-30px;background:var(--kz) center/cover;filter:blur(20px) brightness(.72)}.kz-cale img{position:relative;object-fit:contain;animation:none}
.kz-znika{animation:kz-zejdz .9s ease both}
.kz-kadr figcaption{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:7px 12px 8px;background:#13242ccc;color:#fff;font-size:12px;line-height:1.35}.kz-kadr figcaption a{color:#fff;text-decoration:underline;text-underline-offset:2px}.kz-czeka figcaption,.kz-kadr figcaption:empty{display:none}
.kz-kadr img:focus-visible,.kz-min button:focus-visible{outline:3px solid #1c7ed6;outline-offset:-3px}
@keyframes kz-wejdz{from{opacity:0}}@keyframes kz-zejdz{to{opacity:0}}@keyframes kz-ruch{from{transform:scale(1.07)}}
.bez-ruchu :is(.kz-z,.kz-z img){animation:none!important}@media(prefers-reduced-motion:reduce){.kz-z,.kz-z img{animation:none!important}}
@media(min-width:761px){
 body.op-film:has(.kz-ma){--op-film-h:min(50dvh,540px)}
 html body.op-film .op-card.op-card:not(.kz-ma){width:min(760px,calc(100% - 32px))}
 html body.op-film .op-card .op-sc>.op-t{margin:2px 0 6px;font-size:15px;line-height:1.5}
 html body.op-film .op-card.kz-ma .op-sc{padding:18px 26px 8px}html body.op-film .op-card.kz-ma .op-sc>.op-t{font-size:16.5px;line-height:1.55;margin:6px 0 10px;color:#2b3f47}html body.op-film .op-card.kz-ma .op-nav{padding:8px 18px 14px}
 html body.op-film .op-card.kz-ma .op-sc>.kz-min{display:flex!important;gap:7px;margin:auto 0 4px;padding-top:10px;order:3;flex:none}
 .kz-min button{width:68px;height:48px;padding:0;border:0;border-radius:9px;overflow:hidden;background:#e3eaed;cursor:pointer;opacity:.72}.kz-min button img{display:block;width:100%;height:100%;object-fit:cover}.kz-min button:hover{opacity:1}.kz-min button[aria-pressed=true]{opacity:1;box-shadow:0 0 0 3px var(--op-c,#306078)}
}
@media(min-width:761px) and (max-width:1180px) and (min-height:501px){body.op-film:has(.kz-ma){--op-film-h:min(57dvh,560px)}html body.op-film .op-card.kz-ma .op-nav{flex-wrap:wrap}html body.op-film .op-card.kz-ma .op-nav .op-film-czytaj{order:-4}html body.op-film .op-card.kz-ma .op-nav .op-film-mapa{order:-3}html body.op-film .op-card.kz-ma .op-nav :is(.op-film-czytaj,.op-film-mapa){flex:1 1 calc(50% - 8px)}}
@media(min-width:761px) and (max-width:1100px){html body.op-film .op-card.op-card.kz-ma{--kz-w:min(44vw,calc(var(--op-film-b,var(--op-film-h))*1.3))}}
@media(min-width:761px) and (max-height:500px){body.op-film:has(.kz-ma){--op-film-h:min(56dvh,230px)}html body.op-film .op-card.kz-ma .op-sc{padding:8px 14px 2px}html body.op-film .op-card.kz-ma .op-sc>.op-t{font-size:13px;line-height:1.4;margin:2px 0}html body.op-film .op-card.kz-ma .op-sc>.kz-min{display:none!important}html body.op-film .op-card.kz-ma .op-nav{padding:2px 8px 4px}.kz-kadr figcaption{font-size:10.5px;padding:4px 8px}}
@media(max-width:760px){
 body.op-film:has(.kz-ma){--kz-h:min(21dvh,190px);--op-film-h:calc(var(--kz-h) + min(37dvh,296px))}
 html body.op-film .op-card.op-card.kz-ma{width:calc(100% - 16px);padding-left:0;padding-top:var(--kz-h)}body.op-film .kz-ma .kz-kadr{right:0;bottom:auto;width:auto;height:var(--kz-h)}
 .kz-kadr figcaption{padding:4px 10px 5px;font-size:10.5px;line-height:1.3}
}
@media(max-width:760px) and (max-height:500px){body.op-film:has(.kz-ma){--op-film-h:min(58dvh,230px)}html body.op-film .op-card.op-card.kz-ma{padding-top:0;padding-left:34%}body.op-film .kz-ma .kz-kadr{right:auto;bottom:0;width:34%;height:auto}}`; document.head.append(css);
  return { start, stop, zatrzymaj };
})();
