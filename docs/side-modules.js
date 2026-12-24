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
  // moduł Odległości ukryty tak samo: wraca pod adresem z ?odleglosci=1 (archiwum: tag archiwum-odleglosci-2026-12-19)
  if (new URLSearchParams(location.search).has("odleglosci")) document.body.classList.add("odleglosci-on");
  /* Struktura gminy: przycisk w szybkich akcjach panelu i moduł ładowany osobno */
  const qa = document.querySelector(".quick-actions");
  if (false && qa) { const b = document.createElement("button"); b.type = "button"; b.dataset.openStruktura = ""; b.innerHTML = `<span>${ic("leaf")}</span>Struktura`; qa.append(b); }
  const requested=new Set();const load = (src, has) => { if (!has()&&!requested.has(src)) { requested.add(src);const s = document.createElement("script"); s.src = src; s.async = false;s.addEventListener("error",()=>requested.delete(src),{once:true});document.body.append(s); } };
  load("dostepnosc.js?v=2", () => window.A11y); // od razu: ustawienia dostępności (duży tekst, kontrast) bez mignięcia
  // Szybszy start: większe moduły (struktura, prezentacja, opowieści) po starcie mapy, gdy przeglądarka ma wolną chwilę;
  // link z ?pz= albo ?opowiesc= wczytuje je od razu
  const later = () => { load("struktura.js?v=19", () => window.Struktura); load("prezentacja.js?v=23", () => window.Prezentacja); load("opowiesci-nowe.js?v=10", () => window.OPOWIESCI_NOWE); load("opowiesci-kolejne.js?v=8", () => window.OPOWIESCI_KOLEJNE); load("opowiesci-trzecie.js?v=5", () => window.OPOWIESCI_TRZECIE); load("opowiesci-czwarte.js?v=10", () => window.OPOWIESCI_CZWARTE); load("opowiesci-piate.js?v=5", () => window.OPOWIESCI_PIATE); load("opowiesci-szoste.js?v=5", () => window.OPOWIESCI_SZOSTE); load("opowiesci-siodme.js?v=4", () => window.OPOWIESCI_SIODME); load("opowiesci-osme.js?v=5", () => window.OPOWIESCI_OSME); load("opowiesci-dziewiate.js?v=3", () => window.OPOWIESCI_DZIEWIATE); load("opowiesci-dziesiate.js?v=9", () => window.OPOWIESCI_DZIESIATE); load("opowiesci-slask.js?v=3", () => window.OPOWIESCI_SLASK); load("opowiesci-slask2.js?v=3", () => window.OPOWIESCI_SLASK2); load("opowiesci-jedenaste.js?v=5", () => window.OPOWIESCI_JEDENASTE); load("opowiesci-dwunaste.js?v=9", () => window.OPOWIESCI_DWUNASTE); load("opowiesci-trzynaste.js?v=8", () => window.OPOWIESCI_TRZYNASTE); load("opowiesci-czternaste.js?v=2", () => window.OPOWIESCI_CZTERNASTE); load("opowiesci-pietnaste.js?v=1", () => window.OPOWIESCI_PIETNASTE); load("opowiesci-szesnaste.js?v=4", () => window.OPOWIESCI_SZESNASTE); load("opowiesci-siedemnaste.js?v=1", () => window.OPOWIESCI_SIEDEMNASTE); load("opowiesci-osiemnaste.js?v=2", () => window.OPOWIESCI_OSIEMNASTE); load("opowiesci-dziewietnaste.js?v=1", () => window.OPOWIESCI_DZIEWIETNASTE); load("opowiesci-tychy.js?v=2", () => window.OPOWIESCI_TYCHY); load("opowiesci-bryly.js?v=3", () => window.OPOWIESCI_BRYLY); load("opowiesci-czas.js?v=9", () => window.OPOWIESCI_CZAS); load("opowiesci-symulacje.js?v=16", () => window.OPOWIESCI_SYM); load("opowiesci-punkty.js?v=10", () => window.OPOWIESCI_PUNKTY); load("opowiesci-podklady.js?v=2", () => window.OPOWIESCI_PODKLADY); load("opowiesci.js?v=64", () => window.Opowiesci); };
  window.AtlasLoadStories=later;
  const q = new URLSearchParams(location.search);
  if (q.has("pz") || q.has("opowiesc") || q.get("tryb") === "opowiesci" || q.has("struktura")) later();
  else { let done = false; const go = () => { if (!done) { done = true; later(); } };
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300));
    if (app.map?.loaded?.()) idle(); else { app.map?.once?.("load", idle); setTimeout(go, 3500); }
    // klik w przycisk modułu przed jego wczytaniem: wczytaj od razu i powtórz klik
    document.addEventListener("click", e => { const b = e.target.closest("[data-open-prezentacja],[data-open-struktura],[data-open-opowiesci],[data-rek-list],[data-mode-go=opowiesci]"); if (!b || done) return;
      e.preventDefault(); e.stopPropagation(); go(); const t0 = Date.now(), retry = () => { if (window.Prezentacja && window.Struktura && window.Opowiesci) b.click(); else if (Date.now() - t0 < 8000) setTimeout(retry, 100); }; retry(); }, true); }
  const BUSY = /\b(stats-open|distance-mode|transit-module|layers-open)\b/;
  function sync() {
    const b = document.body, folded = app.isMobile() ? /^(peek|hidden)$/.test(b.dataset.snap || "") : b.classList.contains("collapsed");
    box.hidden = !folded || BUSY.test(b.className);
  }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class", "data-snap"] });
  addEventListener("resize", sync); sync();
})();
