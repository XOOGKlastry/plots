/* Zdjęcia kroku opowieści w jednym kadrze u góry karty: na komputerze, tablecie i telefonie tak samo.
   Zdjęcia przechodzą jedno w drugie, miniatura albo przesunięcie palcem wybiera konkretne, a stuknięcie otwiera je w całości
   i zatrzymuje zmianę. Każde zdjęcie jest widoczne w całości, podpis ma własne miejsce.
   Przy ograniczonym ruchu zdjęcia zmienia tylko czytelnik. */
window.OPOWIESCI_KADR = (() => {
  "use strict";
  const CO = 6500, DUZO = matchMedia("(min-width:768px)");
  let karta = null, kadr = null, L = [], nr = 0, zegar = 0, stoi = false, jest = false, stareT = 0, obserwator = null;
  const spokoj = () => document.documentElement.classList.contains("bez-ruchu") || matchMedia("(prefers-reduced-motion: reduce)").matches || (() => { try { return localStorage.getItem("plots.anim") === "0"; } catch { return false; } })();
  /* Adres w wielkości kadru; tak samo pyta o zdjęcia przygotowanie następnego kroku, więc nic nie pobiera się dwa razy. */
  const adres = u => u.replace(/([?&]width=)(?:500|640|960)\b/, "$1" + (DUZO.matches ? 960 : 640));
  /* Zdjęcia kroku w kolejności czytania. Ich figury chowają się w tekście, a rysunki SVG i symulacje w nim zostają. */
  const zbierz = sc => { const byly = new Set(); return [...sc.querySelectorAll(".op-foto img")].filter(im => { const u = im.getAttribute("src") || ""; if (!u) return false; im.closest(".op-foto").classList.add("op-wk"); if (byly.has(adres(u))) return false; byly.add(adres(u)); return true; })
    .map(im => ({ im, u: im.getAttribute("src"), alt: im.alt, pod: im.closest(".op-foto").querySelector("figcaption")?.innerHTML || "" })); };
  function pokaz(i, od) {
    if (!kadr || !L.length) return; nr = (i + L.length) % L.length; const z = L[nr], my = nr, lista = L;
    const nowe = document.createElement("div"); nowe.className = "ok-z"; const im = new Image(); im.decoding = "async"; im.alt = z.alt; im.tabIndex = 0; im.setAttribute("role", "button");
    im.onload = () => { if (L !== lista || nr !== my) return; jest = true;
      const stare = [...kadr.querySelectorAll(".ok-z")]; kadr.prepend(nowe); stare.forEach(e => { e.classList.add("ok-znika"); setTimeout(() => e.remove(), spokoj() ? 0 : 900); });
      kadr.querySelector("figcaption").innerHTML = z.pod; kadr.classList.remove("ok-czeka"); miaraPodpisu(); znacz(); if (!od) dalej(); };
    im.onerror = () => { if (L !== lista) return; L = L.filter(q => q !== z); if (L.length) { miniatury(); pokaz(my, od); } else uklad(); };
    im.onclick = () => { zatrzymaj(); z.im.isConnected && z.im.click(); }; im.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); im.click(); } };
    nowe.append(im); im.src = adres(z.u);
  }
  function dalej() { clearTimeout(zegar); if (stoi || L.length < 2 || spokoj()) return; const n = new Image(); n.src = adres(L[(nr + 1) % L.length].u); zegar = setTimeout(() => { document.hidden ? dalej() : pokaz(nr + 1); }, CO); }
  function zatrzymaj() { stoi = true; clearTimeout(zegar); }
  const znacz = () => { karta?.querySelectorAll(".ok-min button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === nr))); const n = kadr?.querySelector(".ok-nr"); if (n) { n.textContent = `${nr + 1}/${L.length}`; n.hidden = L.length < 2; } };
  function miniatury() {
    karta.querySelector(".ok-min")?.remove(); if (L.length < 2) return;
    const m = document.createElement("div"); m.className = "ok-min"; m.setAttribute("role", "group"); m.setAttribute("aria-label", "Zdjęcia w tym kroku");
    L.slice(0, 6).forEach((z, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Zdjęcie ${i + 1} z ${L.length}`); const im = new Image(); im.alt = ""; im.decoding = "async"; im.loading = "lazy"; im.src = z.u.replace(/([?&]width=)(?:640|960)\b/, "$1500"); b.append(im); b.onclick = e => { e.stopPropagation(); zatrzymaj(); pokaz(i, true); }; m.append(b); });
    kadr.after(m);
  }
  const miaraPodpisu = () => { if(kadr) kadr.style.setProperty("--ok-pod",kadr.querySelector("figcaption").offsetHeight+"px"); };
  const uklad = () => { const ma = L.length > 0; karta?.classList.toggle("op-zkadr", ma); if (!ma) { obserwator?.disconnect(); kadr?.remove(); kadr = null; karta?.querySelector(".ok-min")?.remove(); } };
  const pusty = card => { if (kadr?.parentNode === card) return; kadr = document.createElement("figure"); kadr.className = "ok-kadr ok-czeka"; kadr.setAttribute("aria-live", "off"); kadr.innerHTML = '<span class="ok-nr" hidden></span><figcaption></figcaption>'; card.prepend(kadr); if(typeof ResizeObserver==="function") { obserwator?.disconnect(); obserwator = new ResizeObserver(miaraPodpisu); obserwator.observe(kadr.querySelector("figcaption")); } };
  /* Miejsce na zdjęcie od pierwszej chwili, żeby karta nie zmieniała wysokości po wczytaniu. */
  function czekaj(card) { karta = card; pusty(card); card.classList.add("op-zkadr"); }
  /* Zdjęcie z poprzedniego kroku nie może stać z nowym tekstem: gdy nowe wczytuje się długo, zostaje puste miejsce. */
  function schowajStare() { clearTimeout(stareT); jest = false; stareT = setTimeout(() => { if (jest || !kadr) return; kadr.querySelectorAll(".ok-z").forEach(e => e.remove()); kadr.classList.add("ok-czeka"); }, 600); }
  function start(card) {
    karta = card; stoi = false; clearTimeout(zegar); L = zbierz(card.querySelector(".op-sc")); nr = 0;
    if (L.length) pusty(card); uklad(); if (L.length) { miniatury(); schowajStare(); pokaz(0); }
  }
  function przesun(d) { if (L.length < 2) return false; zatrzymaj(); pokaz(nr + d, true); return true; }
  function stop() { obserwator?.disconnect(); obserwator=null; clearTimeout(zegar); clearTimeout(stareT); L = []; karta = kadr = null; }
  const css = document.createElement("style"); css.textContent = `
.ok-kadr,.ok-min{display:none}.op-sc .op-wk{display:none!important}
.op-zkadr .ok-kadr{display:block;position:relative;flex:none;height:min(calc(var(--op-w)*.64),38%);margin:0;overflow:hidden;background:#dfe6e9}
.op-zkadr:has(.op-sym,.op-prf,.op-mia) .ok-kadr{height:26%}
.ok-z{position:absolute;inset:0 0 var(--ok-pod,0px);overflow:hidden;animation:ok-wejdz .9s ease both}.ok-z img{display:block;width:100%;height:100%;object-fit:contain;object-position:center;cursor:zoom-in}
.ok-znika{animation:ok-zejdz .9s ease both}
.ok-kadr figcaption{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:6px 14px 7px;max-height:38%;overflow:auto;background:#e5ecee;color:#25343a;font-size:12px;line-height:1.35}.ok-kadr figcaption a{color:#306078;text-decoration:underline;text-underline-offset:2px}.ok-czeka figcaption,.ok-kadr figcaption:empty,.ok-nr[hidden]{display:none}
.ok-nr{position:absolute;z-index:2;right:10px;top:10px;padding:3px 9px;border-radius:999px;background:#13242cb8;color:#fff;font:700 12px/1.4 var(--ui,system-ui,sans-serif);font-variant-numeric:tabular-nums}
.ok-kadr img:focus-visible,.ok-min button:focus-visible{outline:3px solid #1c7ed6;outline-offset:-3px}
@keyframes ok-wejdz{from{opacity:0}}@keyframes ok-zejdz{to{opacity:0}}
.bez-ruchu :is(.ok-z,.ok-z img){animation:none!important}@media(prefers-reduced-motion:reduce){.ok-z,.ok-z img{animation:none!important}}
@media(min-width:768px) and (min-height:720px){
 .op-zkadr .ok-min{display:flex;flex:none;gap:6px;padding:8px 22px 0}.ok-nr{display:none}
 .ok-min button{flex:1 1 0;min-width:0;max-width:96px;height:46px;padding:0;border:0;border-radius:9px;overflow:hidden;background:#e3eaed;cursor:pointer;opacity:.7;transition:opacity .15s}.ok-min button img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 38%}.ok-min button:hover{opacity:1}.ok-min button[aria-pressed=true]{opacity:1;box-shadow:0 0 0 3px var(--op-c,#306078)}
}
@media(max-width:767px) and (min-height:501px){.op-zkadr .ok-kadr{height:31%}.op-zkadr:has(.op-sym,.op-prf,.op-mia) .ok-kadr{height:23%}.op-card[data-w="duza"] .ok-kadr{height:24%}.ok-kadr figcaption{padding:4px 12px 5px;font-size:11px;line-height:1.3}}
@media(max-height:500px){.op-zkadr .ok-kadr{height:34%}.ok-kadr figcaption{padding:3px 12px 4px;font-size:10.5px}}`; document.head.append(css);
  return { start, stop, zatrzymaj, czekaj, przesun, adres, ile: () => L.length, loading: () => L.length > 0 && !jest };
})();
