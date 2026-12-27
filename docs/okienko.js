/* Zwijanie okienek nad mapą (dawne nazwy, herby, planery). Zostaje tytuł i ewentualnie karta wskazanego miejsca, a tryb działa dalej.
   Krzyżyk obok jak dawniej zamyka cały tryb. Na telefonie okienko leży na dole, więc strzałka pokazuje w dół. */
window.Okienko = (() => {
  "use strict";
  const st = document.createElement("style"); st.textContent = `
.okn-z{flex:none;width:44px;height:44px;margin:-6px 0 0;padding:0;border:0;border-radius:50%;background:#eef1f3;color:inherit;display:grid;place-items:center;cursor:pointer}.okn-z:hover{background:#e1e8eb}
.okn-z svg{width:18px;height:18px;fill:currentColor;transform:rotate(180deg)}.okn-zw .okn-z svg{transform:none}
.okn-zw>:not(.okn-g):not(.okn-k),.okn-zw .okn-g p{display:none!important}
.okn.okn-zw{width:auto;padding:10px 12px 10px 18px}.okn-zw .okn-g{align-items:center;margin:0;padding:0;cursor:pointer}.okn-zw .okn-g h2{font-size:18px}.okn-zw .okn-g button{margin:0}
.okn-zw .okn-k{max-width:300px;margin-top:8px;padding-top:10px}
@media(max-width:767px){.okn-z{margin:-4px 0}.okn-z svg{transform:none}.okn-zw .okn-z svg{transform:rotate(180deg)}.okn.okn-zw{padding:8px 10px 8px 16px}.okn-zw .okn-k{max-width:none}
/* w tych trybach nie ma wyszukiwarki, więc przyciski mapy stoją na samej górze (miniatura podkładu ustawia się do nich sama) */
body:is(.nazwy-on,.biogaz-on,.energia-on,.analiza-on,.por-on):not(.layers-open) #layersFab{top:calc(12px + var(--st,0px))}}
html:not(.no-anim) .okn-z svg{transition:transform .22s}
@media(prefers-reduced-motion:reduce){.okn-z svg{transition:none!important}}`;
  document.head.append(st);
  /* box: okienko, x: jego krzyżyk, karta: co zostaje widoczne po zwinięciu, po: co zrobić po zmianie */
  function dodaj(box, x, { karta = "", po } = {}) {
    const b = document.createElement("button"), g = x.parentElement, zw = () => box.classList.contains("okn-zw");
    b.type = "button"; b.className = "okn-z"; b.innerHTML = window.Icons?.svg("caret-down") || ""; x.before(b);
    box.classList.add("okn"); g.classList.add("okn-g"); if (karta) box.querySelector(karta)?.classList.add("okn-k");
    const opis = () => { const t = zw() ? "Rozwiń okienko" : "Zwiń okienko"; b.setAttribute("aria-expanded", String(!zw())); b.setAttribute("aria-label", t); b.title = t; };
    const ustaw = v => { if (zw() === v) return; box.classList.toggle("okn-zw", v); box.scrollTop = 0; opis(); po?.(v); };
    b.addEventListener("click", () => ustaw(!zw())); g.addEventListener("click", e => { if (zw() && !e.target.closest("button")) ustaw(false); }); opis();
    return { ustaw, zwiniete: zw };
  }
  return { dodaj };
})();
