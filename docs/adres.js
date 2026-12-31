/* Adres strony zawsze zgodny z tym, co widać. Zamknięcie panelu cofa historię przeglądarki, a z nią wracał stary adres
   (inna gmina, zamknięty wskaźnik, dawna karta danych). Tu jest jedno miejsce, które po każdej zmianie widoku usuwa to, co już nieaktualne.
   Parametry z otwartego odnośnika czekają, aż ich widok się wczyta. */
(function () {
  "use strict";
  const WIDOK = { opowiesc: "op", krok: "op", stat: "wsk", rok: "wsk", miara: "wsk", tab: "karta", tryb: "tryb", gmina: "tryb", q: "gmina", pz: "pz", herby: "herby", nazwy: "nazwy" };
  const start = new URLSearchParams(location.search), czeka = new Set(Object.keys(WIDOK).filter(p => start.has(p)).map(p => WIDOK[p]));
  /* Czysta funkcja (testowana): jakie parametry mają zostać przy danym stanie widoku. */
  function nowy(search, s) {
    const p = new URLSearchParams(search), usun = (...k) => k.forEach(x => p.delete(x)), trzyma = s.czeka || new Set();
    if (!s.op && !trzyma.has("op")) usun("opowiesc", "krok");
    if (!s.wsk && !trzyma.has("wsk")) usun("stat", "rok", "miara");
    if (!s.karta && !trzyma.has("karta")) usun("tab");
    if (!s.tryb && !trzyma.has("tryb")) usun("tryb", "gmina");
    if (s.herby) { usun("q", "tab"); p.set("herby", "1"); } else if (!trzyma.has("herby")) usun("herby");
    if (s.nazwy) { usun("q", "tab"); p.set("nazwy", "1"); } else if (!trzyma.has("nazwy")) usun("nazwy");
    if (!trzyma.has("gmina") && !s.herby && !s.nazwy) {
      if (s.op || s.tryb) usun("q", "tab"); // karta zostaje pod spodem, a wraca razem z gminą
      else if (s.gmina) { if (p.get("q") !== s.gmina) p.set("q", s.gmina); }
      else if (/^\d{7}$/.test(p.get("q") || "")) usun("q");
    }
    const t = p.toString(); return t ? "?" + t : "";
  }
  function stan() {
    const b = document.body.classList, op = b.contains("op-open"), dash = b.contains("dash-open"), wsk = !!window.StatsMap?.isOpen?.() || dash, menu = b.contains("op-menu-on");
    const s = { op, wsk, tryb: dash || menu, karta: !!document.getElementById("gminaDialog")?.open, gmina: window.PLOTS_GMINY?.current?.() || null, pz: b.contains("pz-open"), herby: b.contains("herby-on"), nazwy: b.contains("nazwy-on") };
    for (const k of [...czeka]) if (s[k]) czeka.delete(k);
    if ((op && !start.has("opowiesc")) || (menu && !start.has("tryb"))) czeka.clear(); // otwarto coś innego niż w odnośniku, więc na resztę już nie czekamy
    s.czeka = czeka; return s;
  }
  let t = 0;
  function popraw() { t = 0; try { const n = nowy(location.search, stan()); if (n !== location.search) history.replaceState(history.state, "", location.pathname + n + location.hash); } catch { /* adres to tylko wygoda */ } }
  const pozniej = () => { if (!t) t = setTimeout(popraw, 80); };
  if (typeof document !== "undefined") {
    new MutationObserver(pozniej).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    const d = document.getElementById("gminaDialog"); if (d) new MutationObserver(pozniej).observe(d, { attributes: true, attributeFilter: ["open"] });
    for (const z of ["plots:gmina", "plots:state", "stats:close"]) document.addEventListener(z, pozniej);
    /* Cofnięcie po zamknięciu karty gminy wraca do wpisu, który ma jeszcze tab=…: czyścimy go od razu, bo odświeżenie w tej chwili otworzyłoby kartę od nowa. */
    addEventListener("popstate", () => { if (!czeka.has("karta") && !document.getElementById("gminaDialog")?.open && new URLSearchParams(location.search).has("tab")) popraw(); pozniej(); });
    setTimeout(() => { czeka.clear(); pozniej(); }, 25000); // odnośnik, którego widoku nie dało się otworzyć
  }
  window.Adres = { nowy, popraw };
})();
