/* Module buttons on the right edge of the map (Polska, Odległości, Komunikacja). They show when the place panel is folded
   away: collapsed on a computer, pulled down on a phone. Clicks go through the same data-open-* handlers as the panel buttons. */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const box = document.createElement("nav");
  box.className = "side-mods"; box.setAttribute("aria-label", "Moduły mapy"); box.hidden = true;
  const ic = n => window.Icons?.svg(n) || "";
  box.innerHTML = `<button type="button" data-open-stats>${ic("poland")}<span>Polska</span></button>
    <button type="button" data-open-distance>${ic("person-simple-walk")}<span>Odległości</span></button>
    <button type="button" data-open-transit>${ic("bus")}<span>Komunikacja</span></button>`;
  document.body.append(box);
  // moduł Komunikacja ukryty; zostaje dostępny pod adresem z ?komunikacja=1 (archiwum: tag archiwum-komunikacja-2026-12-06)
  if (new URLSearchParams(location.search).has("komunikacja")) document.body.classList.add("komunikacja-on");
  /* Struktura gminy: przycisk w szybkich akcjach panelu i moduł ładowany osobno */
  const qa = document.querySelector(".quick-actions");
  if (false && qa) { const b = document.createElement("button"); b.type = "button"; b.dataset.openStruktura = ""; b.innerHTML = `<span>${ic("leaf")}</span>Struktura`; qa.append(b); }
  if (!window.Struktura) { const s = document.createElement("script"); s.src = "struktura.js?v=17"; document.body.append(s); }
  if (!window.Prezentacja) { const s = document.createElement("script"); s.src = "prezentacja.js?v=12"; document.body.append(s); }
  if (!window.A11y) { const s = document.createElement("script"); s.src = "dostepnosc.js?v=1"; document.body.append(s); }
  if (!window.Opowiesci) { const s = document.createElement("script"); s.src = "opowiesci.js?v=3"; document.body.append(s); }
  const BUSY = /\b(stats-open|distance-mode|transit-module|layers-open)\b/;
  function sync() {
    const b = document.body, folded = app.isMobile() ? /^(peek|hidden)$/.test(b.dataset.snap || "") : b.classList.contains("collapsed");
    box.hidden = !folded || BUSY.test(b.className);
  }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class", "data-snap"] });
  addEventListener("resize", sync); sync();
})();
