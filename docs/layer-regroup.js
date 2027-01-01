/* Nowy układ panelu warstw (test). Przenosi gotowe wpisy warstw do nowych grup po tym, jak layer-ui.js zbuduje panel.
   Powrót do starego układu: przycisk na dole panelu (zapamiętany w przeglądarce) albo ?uklad=stary w adresie.
   Usunięcie tego pliku z index.html przywraca stary układ w całości. */
(function () {
  "use strict";
  const KEY = "plots.layoutV2", params = new URLSearchParams(location.search);
  let on = true; try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}
  if (params.get("uklad") === "stary") on = false; if (params.get("uklad") === "nowy") on = true;
  const GROUPS = [
    ["Ludzie i okolica", "users-three", "", ["terr-spis", "terr-gunb", "terr-internet", "x-noc", "x-szkoly", "x-apteki", "x-porodowki", "x-imiona", "x-osiedla", "x-wiezienia", "surPrices", "poiAll"], "gestosc_ludnosci"],
    ["Zagrożenia", "warning", "", ["terr-powodz", "x-susza", "x-podtopienia", "terr-osuwiska", "terr-egms", "terr-gornicze", "x-zaklady-awarie", "x-wstrzasy", "x-ostrzezenia", "x-straze", "x-aed", "x-ratownicy"], "powodz_1_proc"],
    ["Woda", "drop", "", ["x-rzeki-teraz", "x-gzwp", "x-studnie", "x-wp-zlewnie", "x-wp-rzeki", "x-zbiorniki", "x-stawy", "x-rowy", "x-waly", "x-kanaly", "x-starorzecza", "x-zrodla", "x-wodospady", "x-jeziora", "x-wp-podziemne", "x-wp-nadzory", "x-wp-chronione"], "wodociag_proc"],
    ["Przyroda i grunt", "tree", "", ["x-ochrona", "terr-lasy", "x-nadlesnictwa", "x-zielen", "x-geologia", "x-geostanowiska", "x-gleby", "x-cieniowanie", "x-wysokosci", "x-widoki", "x-wieze-widokowe", "x-jaskinie", "x-mosty-zwierzat", "x-meteoryty", "x-parki", "x-puszcze", "x-ladolod", "x-gatunki"], "lesistosc_proc"],
    ["Grunty i sieci", "ruler", "", ["x-uzbrojenie", "x-uzytki", "x-kowr", "x-ceny-dzialek", "x-osnowa"]],
    ["Energetyka", "lightning", "", ["en-wn", "x-przesyl", "en-moce", "en-sn", "en-wiatr", "x-wiatr-domy", "en-pv", "en-inne", "en-magazyny", "en-ladowanie", "en-odb", "x-ppe"], "turbiny_100km2"],
    ["OZE i klimat", "wind", "", ["x-pogoda-teraz", "x-biogazownie", "x-oczyszczalnie-biogaz", "x-dachy", "zas-wind", "zas-power", "zas-pvout", "zas-ghi", "zas-temp", "x-klimat-st", "x-pory-roku", "x-swieta", "x-slonce", "terr-geotermia", "x-cieplo"], "wiatr_dost2_proc"],
    ["Planowanie OZE", "target", "", ["en-miejsca", "en-wdost", "en-pog"]],
    ["Powietrze", "cloud", "", ["zas-air", "x-gios", "x-eprtr"], "ceeb_kociol_pozakl_proc"],
    ["Drogi i kolej", "road-horizon", "", ["x-numery", "x-linie", "x-canard", "x-msbd", "x-przetargi-2027", "x-mapa-drogowa", "x-drogi", "x-zrid", "terr-ruch", "x-kolej", "x-kdp", "x-kolej-daleko", "x-kolej-dawna", "x-tramwaje", "x-rowery", "x-przejscia", "x-przejazdy", "x-czarne", "x-brody", "x-bruk", "x-stacje-obok", "x-tunele", "x-ronda", "x-ekrany"], "sewik_zabici_100k"],
    ["Lotnictwo i wojsko", "airplane-tilt", "", ["x-lotniska", "x-wojsko", "x-lotnictwo", "x-widma"]],
    ["Turystyka", "person-simple-hike", "", ["x-szlaki-piesze", "x-trasy-rowerowe", "x-narty", "x-wyciagi", "x-schroniska", "x-goraca-woda", "x-szlaki-konne", "x-wspinaczka", "x-lesne", "x-kempingi", "x-dalekie-szlaki", "x-mola", "x-dinozaury", "x-teznie", "x-uzdrowiska", "x-wczasy"]],
    ["Sport, imprezy i noclegi", "soccer-ball", "", ["x-skocznie", "x-pilka", "x-zuzel", "x-hokej", "x-imprezy", "x-noclegi", "x-hotele", "x-bary"]],
    ["Kultura i nauka", "mask-happy", "", ["x-sceny", "x-kina", "x-filmy", "x-organy", "x-ikony", "x-dziwne", "x-muzea", "x-uczelnie", "x-nadajniki", "x-zwyczaje", "x-zoo", "x-murale", "x-zegary-sloneczne", "x-biblioteczki"]],
    ["Fabryki, kopalnie, rolnictwo", "factory", "", ["x-zaklady", "x-kominy", "x-lampy", "x-zaglebia", "x-handel", "x-fabryki", "x-porcelana", "x-konie", "x-kopalnie", "x-zalana", "x-szyby", "x-koncesje", "x-odwierty", "x-rolnictwo", "x-produkty", "x-sady", "x-winnice", "x-bacowki", "x-browary", "x-cukrownie", "x-cegielnie", "x-papiernie", "x-pgr"]],
    ["Miasta i wsie", "buildings", "", ["x-rodowod", "x-urodzeni", "x-patronki", "x-przepasc", "x-kody", "x-rynki", "x-gieldy", "x-numery-domow", "x-domki-pradu", "x-ogrody-dzialkowe"]],
    ["Historia", "castle-turret", "hist-section", ["x-jezyki", "x-dawne-miasta", "x-bitwy", "x-stare-mapy", "x-zabory", "x-woj49", "x-projekty98", "x-zabytki", "x-zamki", "x-szlaki", "x-kapliczki", "x-kapliczki-gdzie", "x-latarnie", "x-mlyny", "x-wieze", "x-archeo", "x-grodziska", "x-pomniki", "x-cokoly", "x-krzyze-kamienne", "x-pregierze", "x-slupy", "x-geodezja", "x-okragle"], "nid_rejestr_100km2"],
    ["Przygoda", "warning", "adv-section", ["x-urbex", "x-bunkry", "x-zanikle", "x-odludzia"]]
  ];
  /* Warstwy, które można łączyć z innymi. Pozostałe włączają się pojedynczo: nowa wyłącza poprzednią. */
  const COMBINE = new Set(["plan-mpzp", "plan-pog", "plan-pog-draft", "plan-granice", "lyrDz", "lyrParcelColors", "lyrAdr", "lyrOrthoLabels", "lyrAnim", "en-wn", "en-sn", "en-moce", "x-przesyl", "poiAll", "x-numery", "x-linie"]);
  const solo = i => i && i.type === "checkbox" && i.id && !COMBINE.has(i.id) && !i.dataset.paPrivate && i.closest("#layerPanel .layer-entry") && !i.closest("#poiCats");
  function exclusive() {
    const panel = document.getElementById("layerPanel"); if (!panel || panel.dataset.solo) return; panel.dataset.solo = "1";
    const others = keep => [...panel.querySelectorAll(".layer-entry input[type=checkbox]:checked")].filter(i => i !== keep && solo(i));
    panel.addEventListener("change", e => { const t = e.target; if (!solo(t) || !t.checked) return;
      others(t).forEach(i => { i.checked = false; i.dispatchEvent(new Event("change", { bubbles: true })); }); }, true);
    const on = others(null); on.slice(0, -1).forEach(i => { i.checked = false; i.dispatchEvent(new Event("change", { bubbles: true })); });
  }
  function section(label, iconName, cls) {
    const d = document.createElement("details"); d.className = "layer-section v2-section " + cls;
    d.innerHTML = `<summary>${Icons.svg(iconName)}<span>${label}</span><small class="group-count"></small>${Icons.svg("caret-down", "section-chevron")}</summary><div class="layer-section-body"><div class="layer-group"></div></div>`;
    d.addEventListener("toggle", () => { if (d.open && !document.getElementById("layerFilter")?.value.trim()) document.querySelectorAll("#layerPanel .layer-section").forEach(x => { if (x !== d) x.open = false; }); });
    return d;
  }
  function regroup() {
    const panel = document.getElementById("layerPanel"), fun = document.querySelector("#layerPanel .fun-section");
    if (!panel || panel.dataset.v2 || !panel.dataset.grouped || !fun || !document.getElementById("x-srodki") || (!document.getElementById("poiLayers") && tries < 40)) return false;
    panel.dataset.v2 = "1";
    const planning = document.getElementById("planningLayers")?.closest(".layer-section");
    if (planning) planning.after(fun); // 4FUN wysoko: zaraz po planowaniu, przed resztą grup
    let anchor = fun;
    for (const [label, ic, cls, ids, stat] of GROUPS) {
      const sec = section(label, ic, cls), box = sec.querySelector(".layer-group");
      for (const id of ids) {
        if (id === "poiAll") { const pl = document.getElementById("poiLayers"); if (pl) { pl.querySelector("h3")?.remove(); box.append(pl); /* cały element: na nim wiszą zdarzenia przełączników */ } continue; }
        const e = document.getElementById(id)?.closest(".layer-entry"); if (!e) continue;
        const next = e.nextElementSibling, extra = next && !next.classList.contains("layer-entry") && !next.matches("h3,p.source-note,.layer-entry") ? next : null;
        box.append(e); if (extra) box.append(extra);
      }
      if (!box.children.length) continue;
      if (label === "Planowanie OZE") { sec.dataset.tylko = "energia"; const n = document.querySelector("#energyLayers .en-nar"); if (n) box.after(n); } // dział tylko w widoku „Energia” (widok.js)
      if (stat) { const b = document.createElement("button"); b.type = "button"; b.className = "to-stats"; b.innerHTML = `${Icons.svg("poland")}<span>Gminy na tle Polski</span>${Icons.svg("caret-right")}`; b.onclick = () => window.StatsMap?.open(stat); sec.querySelector(".layer-section-body").append(b); }
      anchor.after(sec); anchor = sec;
    }
    /* 4FUN: najpierw mapa herbów, potem figurki i zabawne nazwy, a filmy z YouTube na końcu */
    const cu = document.getElementById("curioLayers");
    if (cu) for (const id of ["x-bezherbu", "x-smieszne", "x-figurki", "x-herby"]) { const e = document.getElementById(id)?.closest(".layer-entry"); if (!e) continue; const h = cu.querySelector("h3"); if (h) h.after(e); else cu.prepend(e); }
    { const f = document.getElementById("funLayers"), e = document.getElementById("x-herby")?.closest(".layer-entry"), yt = document.getElementById("youtubeLayers"); if (f && e) { f.prepend(e); if (yt) f.append(yt); } }
    /* stare grupy, z których wszystko wyjechało, znikają na dobre; klasa zamiast hidden, bo szukanie warstw samo steruje hidden */
    panel.querySelectorAll(".layer-section:not(.v2-section):not(.fun-section)").forEach(s => { if (!s.querySelector(".layer-entry")) s.classList.add("pusta"); });
    panel.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  function switcher() {
    const panel = document.getElementById("layerPanel"); if (!panel || document.getElementById("layoutSwitch")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "layoutSwitch"; b.className = "layout-switch";
    b.textContent = on ? "Wróć do starego układu warstw" : "Wypróbuj nowy układ warstw";
    b.onclick = () => { try { localStorage.setItem(KEY, on ? "0" : "1"); } catch (e) {} const u = new URL(location.href); if (u.searchParams.has("uklad")) { u.searchParams.delete("uklad"); location.href = u.href; } else location.reload(); };
    panel.append(b);
  }
  let tries = 0;
  const tick = () => { switcher(); if (!on) return exclusive(); if (regroup() || ++tries > 80) return exclusive(); setTimeout(tick, 150); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tick); else tick();
})();
