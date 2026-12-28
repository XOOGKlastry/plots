/* Widok serwisu: ten sam atlas ułożony pod to, po co ktoś przyszedł: zwiedza, sprawdza swoją gminę, sprawdza dom i okolicę, planuje energię
   albo pracuje w urzędzie i porównuje dane. Widok zmienia kolejność i liczbę zakładek, działy warstw, kolejność działów gminy i skróty.
   Skróty dzielą się na zadania (mapa i dane) i narzędzia (planery, raporty). Narzędzia przechodzą przez rejestr dostep.js.
   Niczego nie wyłącza na dobre: szukanie warstw obejmuje wszystko, linki działają, a zakładka otwarta z linku pokazuje się na pasku.
   Wybór jest w przeglądarce (mp.widok); link: ?widok=odkrywca|gmina|dom|energia|samorzad|caly (dawne „wskazniki” to dziś „samorzad”, a „dzialka” to „dom”).
   Ukrywanie zakładek jest w widok.css, po atrybucie <html data-widok>, ustawianym już w nagłówku strony, żeby pasek nie mrugał. */
(function () {
  "use strict";
  const app = window.PLOTS, html = document.documentElement, nav = document.getElementById("atlasNav"), panel = document.getElementById("layerPanel");
  if (!app || !nav || !panel) return;
  const KEY = "mp.widok", ic = n => window.Icons?.svg(n) || "", esc = app.esc, $ = s => document.querySelector(s);
  const P = () => window.PlotsState, G = () => window.PLOTS_GMINY;

  /* Skrót: [ikona, nazwa, opis, co robi, miniatura]. Narzędzie ma jeszcze szóste pole: nazwę w rejestrze dostep.js. */
  const warstwa = (...ids) => () => wlacz(ids), zBliska = (i, z, lon, lat, txt) => () => wlacz([i], z, lon, lat, txt), mapaPolski = k => () => polska(k), dzial = d => () => G()?.openDetails(false, d), opowiesc = (id, k) => ({ op: id, k }), link = f => ({ href: f });
  const planer = () => { app.closeLayers?.(); window.AtlasEnergia?.({ adres: G()?.current?.() || "" }); }, biogaz = () => { app.closeLayers?.(); window.AtlasBiogaz?.(); };
  const raport = () => poGminie(() => { G().openDetails(); window.GminaReport?.open(); }, "raport"), prezentacja = () => poGminie(() => $("#gminaCard [data-open-prezentacja]")?.click(), "prezentację");
  const analiza = () => { app.closeLayers?.(); window.AtlasAnaliza?.({}); };
  const arkusz = k => () => { const f = "oze.html" + (k ? "?k=" + k : ""), idz = () => { location.href = f; }; window.Dostep ? window.Dostep.wejdz("ranking-oze", idz, { wolno: !k || k === window.Dostep.PRZYKLADY.strefy.k, przyklad: () => { location.href = "oze.html"; } }) : idz(); };
  /* Strefy OZE bez kodu mają tylko przykład: warstwa sama do niego leci (energy.js). */
  const strefa = (i, ...cel) => () => window.Dostep && !window.Dostep.moze("strefy-oze") ? wlacz([i]) : zBliska(i, ...cel)();
  const DZ = window.WYDANIE === "dzialki"; // wydanie z działkami (wydanie.js)
  const N = { planer: ["solar-panel", "Planer energii gminy", "czy starczy jej własnego prądu", planer, "planer", "planer-energii"], biogaz: ["pitchfork", "Planer biogazowni", "obornik, zakłady i dobre pola", biogaz, "biogaz", "planer-biogazu"], an: ["ruler", "Pomiary i analizy", "teren, energia, cienie, odległości", analiza, "analiza", "pomiary"],
    ranking: ["chart-bar", "Ranking gmin pod OZE", "arkusz z ocenami i miejscami", arkusz(), "ranking", "ranking-oze"], raport: ["file-text", "Raport PDF gminy", "dane, wykresy i źródła do druku", raport, "raport", "raport-gminy"],
    prez: ["play", "Prezentacja gminy", "na spotkanie albo sesję rady", prezentacja, "prezentacja", "prezentacja"], dz: ["file-text", `Raport PDF ${DZ ? "działki" : "miejsca"}`, "adres, plan i zagrożenia do druku", () => { szukajAdresu(); app.toast("Wybierz adres albo punkt na mapie. Raport PDF jest na jego karcie."); }, "raport", "raport-dzialki"] };
  const WIDOKI = {
    caly: { n: "Cały serwis", i: "stack", o: "Wszystkie mapy, dane i opowieści" },
    odkrywca: { n: "Zwiedzam Polskę", i: "castle-turret", o: "Opowieści, zamki, stare mapy i niezwykłe miejsca",
      tabs: ["mapa", "opowiesci", "profil"], dzialy: ["O gminie", "Turystyka", "Edukacja i kultura", "Szkoły i rekreacja"],
      grupy: ["4FUN", "Historia", "Przygoda", "Miasta i wsie", "Kultura i nauka", "Przyroda i grunt", "Drogi i kolej", "Sport, imprezy i noclegi", "Lotnictwo i wojsko", "Fabryki, kopalnie, rolnictwo", "Zabytki"],
      start: () => idz("opowiesci"),
      skroty: [["sparkle", "Wylosuj opowieść", "krótka historia opowiedziana mapą", losuj, "opowiesc"], ["play", "Opowieść sama się przewija", "zdjęcia i mapa bez klikania", () => losuj(true), "przewija"], ["castle-turret", "Zamki i pałace", "także ruiny i rezydencje", warstwa("x-zamki"), "zamek"], ["scroll", "Stare mapy", "ta sama okolica sto lat temu", warstwa("x-stare-mapy"), "stare"], ["shield", "Herby gmin", "cała Polska jak witraż", () => window.HerbyMapa?.warstwa(), "herby"], ["users", "Kto się tu urodził", "znane osoby z całej Polski", warstwa("x-urodzeni"), "urodzeni"], ["house", "Opuszczone miejsca", "to, co zostało bez gospodarza", warstwa("x-urbex"), "urbex"]],
      gmina: [["sparkle", "Ciekawostki", "zdjęcia, historia i rekordy gminy", dzial("O gminie")], ["castle-turret", "Zamki i pałace w okolicy", "włącz na mapie", warstwa("x-zamki")], ["scroll", "Stara mapa tego miejsca", "włącz na mapie", warstwa("x-stare-mapy")]] },
    gmina: { n: "Moja gmina", i: "users", o: "Ludzie, szkoły, powietrze i historia okolicy",
      tabs: ["profil", "mapa", "dashboard", "opowiesci"], dzialy: ["O gminie", "Ludność", "Warunki życia", "Szkoły i rekreacja", "Zdrowie i służby", "Środowisko", "Transport"], wsk: "ludnosc",
      grupy: ["Ludzie i okolica", "Powietrze", "Miasta i wsie", "Kultura i nauka", "Sport, imprezy i noclegi", "Drogi i kolej", "Historia", "Zagrożenia"],
      start: async () => { await idz("mapa"); szukajGminy(); },
      skroty: [["crosshair", "Pokaż, gdzie jestem", "gmina i miejsce pod stopami", () => { app.closeLayers?.(); $("#locate")?.click(); }, "adres"], ["wind", "Czym oddychamy", "pył w powietrzu w całej Polsce", warstwa("zas-air"), "powietrze"], ["users", "Kto się tu urodził", "znane osoby z okolicy", warstwa("x-urodzeni"), "urodzeni"], ["money", "Ceny mieszkań", "z aktów notarialnych", warstwa("surPrices"), "ceny"]],
      gmina: [["sparkle", "Ciekawostki", "zdjęcia, historia i rekordy", dzial("O gminie")], ["users", "Ludzie", "ilu nas jest i w jakim wieku", dzial("Ludność")], ["graduation-cap", "Szkoły i rekreacja", "szkoły, przedszkola, boiska", dzial("Szkoły i rekreacja")], ["leaf", "Środowisko", "powietrze, lasy i woda", dzial("Środowisko")], ["scroll", "Stara mapa tego miejsca", "włącz na mapie", warstwa("x-stare-mapy")]],
      narzedzia: [], narzGminy: [N.prez, N.raport] },
    dom: { n: "Dom i okolica", i: "house-line", o: "Plany, zagrożenia, ceny i sąsiedztwo",
      tabs: ["mapa", "profil"], dzialy: ["Planowanie", "Infrastruktura", "Środowisko", "Transport"],
      grupy: ["Planowanie przestrzenne", "Zagrożenia", "Ludzie i okolica", "Przyroda i grunt", "Woda", "Powietrze", "Drogi i kolej"],
      start: async () => { await idz("mapa"); if (!app.isMobile()) szukajAdresu(); else pokazSkroty(); },
      skroty: [["map-pin", DZ ? "Znajdź adres albo działkę" : "Sprawdź swój adres", DZ ? "granice i dane z ewidencji" : "plan, powódź i sąsiedztwo", szukajAdresu, "adres"], ["map-trifold", "Plany miejscowe", "co wolno zbudować", zBliska("plan-mpzp", 15.2, 18.9969, 50.1145, "Tychy"), "plan"], ["waves", "Zagrożenie powodzią", "obszary z map urzędowych", zBliska("terr-powodz", 14.3, 17.09, 51.1, "Odra we Wrocławiu"), "powodz"], ["money", "Ceny mieszkań", "z aktów notarialnych", warstwa("surPrices"), "ceny"], ["warning", "Osuwiska", "i tereny zagrożone", zBliska("terr-osuwiska", 12.6, 20.65, 49.69, "Beskid Wyspowy"), "osuwiska"]],
      gmina: [["map-trifold", "Planowanie", "plany w tej gminie", dzial("Planowanie")], ["map-trifold", "Plan miejscowy na mapie", "włącz warstwę", zBliska("plan-mpzp", 15.2)], ["waves", "Zagrożenie powodzią", "włącz warstwę", zBliska("terr-powodz", 14.3)]],
      narzedzia: [N.an, N.dz], narzGminy: [N.an, N.dz] },
    energia: { n: "Energia", narzNajpierw: true, i: "lightning", o: "Sieci, wolne moce, wiatr, słońce i biogaz",
      tabs: ["mapa", "statystyki", "dashboard", "profil"], dzialy: ["Energia i ciepło", "Infrastruktura", "Planowanie", "Środowisko"], wsk: "turbiny_100km2",
      grupy: ["Energetyka", "Planowanie OZE", "OZE i klimat", "Planowanie przestrzenne", "Powietrze"],
      start: async () => { await idz("mapa"); wlacz(["en-wn", "en-moce"]); pokazSkroty(); },
      skroty: [["plug", "Wolne moce przyłączeniowe", "przy głównych punktach zasilania", warstwa("en-wn", "en-moce"), "moce"], ["pinwheel", "Miejsca pod wiatraki i fotowoltaikę", "wskazane tereny z odległością do sieci", strefa("en-miejsca", 9.5, 18.3, 52.3, "okolice Konina"), "miejsca", "strefy-oze"], ["map-trifold", "Strefy OZE w planach ogólnych", "gdzie gminy je przewidują", strefa("en-pog", 10.8, 16.95, 51.6, "okolice Rawicza"), "pog", "strefy-oze"], ["poland", "Wiatraki w gminach", "ile działa na 100 km²", mapaPolski("turbiny_100km2"), "wiatraki"], ["book-open", "Skąd się bierze prąd", "opowieść", opowiesc("prad"), "prad"]],
      gmina: [["lightning", "Energia i ciepło", "wskaźniki tej gminy", dzial("Energia i ciepło")], ["plug", "Wolne moce w okolicy", "włącz na mapie", warstwa("en-wn", "en-moce")], ["map-trifold", "Plany w gminie", "ile terenu obejmują", dzial("Planowanie")]],
      narzedzia: [N.an, N.planer, N.biogaz, N.ranking], narzGminy: [N.an, N.planer, N.biogaz, ["chart-bar", "Ocena pod OZE", "arkusz dla tej gminy", k => arkusz(k), "ranking", "ranking-oze"]] },
    samorzad: { n: "Samorząd i dane", i: "chart-bar", o: "Gmina na tle sąsiadów, rankingi i wykresy",
      tabs: ["statystyki", "dashboard", "profil", "mapa"], dzialy: ["Ludność", "Migracje", "Finanse i firmy", "Warunki życia", "Planowanie", "Porównanie"], wsk: "saldo_migracji",
      grupy: ["Ludzie i okolica", "Planowanie przestrzenne", "Zagrożenia", "Powietrze", "Miasta i wsie"],
      start: () => polska(P()?.get("wskaznik") || "saldo_migracji"),
      skroty: [["arrows-left-right", "Kto zyskuje mieszkańców", "saldo migracji w gminach", mapaPolski("saldo_migracji"), "saldo"], ["coins", "Dochody na mieszkańca", "mapa i ranking", mapaPolski("dochod_na_mieszk"), "dochod"], ["briefcase", "Bezrobocie", "mapa i ranking", mapaPolski("bezrobocie_proc"), "bezrobocie"], ["calendar-dots", "Gdzie Polska się starzeje", "seniorzy na 100 dzieci", mapaPolski("indeks_starosci"), "starosc"], ["chart-bar", "Wykresy", "gmina, sąsiedzi, województwo, Polska", () => idz("dashboard"), "wykresy"]],
      gmina: [["arrows-left-right", "Porównanie", "ta gmina i podobne", dzial("Porównanie")], ["chart-bar", "Wykresy", "na tle sąsiadów i Polski", () => idz("dashboard")], ["coins", "Finanse i firmy", "dochody, wydatki, podatki", dzial("Finanse i firmy")], ["poland", "Na tle Polski", "mapa i ranking wskaźnika", () => polska(P()?.get("wskaznik") || "saldo_migracji")]],
      narzedzia: [N.raport, N.prez, N.an], narzGminy: [N.raport, N.prez, N.an] }
  };
  const DAWNE = { wskazniki: "samorzad", dzialka: "dom" }, ktory = k => { k = DAWNE[k] || k; return WIDOKI[k] ? k : null; };
  /* Obraz widoku i kulka w przebraniu: img/widok (mapy z atlasu i ortofotomapa GUGiK). */
  const obraz = k => `img/widok/${k}.webp?v=2`, kulka = k => `<img class="wi-ku" src="${k === "caly" ? "mapapolski/kulka.svg" : `img/widok/k-${k}.svg?v=2`}" alt="" width="40" height="47" decoding="async">`;
  const KAFLE = Object.keys(WIDOKI).filter(k => k !== "caly");
  const kafel = (k, atr) => `<button type="button" class="wi-kafel" ${atr}><span class="wi-ob"><img src="${obraz(k)}" alt="" width="320" height="180" decoding="async">${kulka(k)}</span><b>${WIDOKI[k].n}</b><small>${WIDOKI[k].o}</small></button>`;
  const ZAWSZE = new Set(["Wygląd i informacje", "Działki i adresy"]);
  const czytaj = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const params = new URLSearchParams(location.search), zLinku = ktory(params.get("widok")), poprzedni = ktory(czytaj());
  let id = zLinku || poprzedni || "caly";
  /* Warstwy włączone przez widok. Pamięta je przeglądarka, żeby po powrocie z linku do innego widoku nie zostały na mapie. */
  let moje = (() => { try { return JSON.parse(localStorage.getItem("mp.widok.w") || "[]"); } catch { return []; } })();
  const zapiszMoje = () => { try { localStorage.setItem("mp.widok.w", JSON.stringify([...new Set(moje)])); } catch { /* bez pamięci sprząta tylko w tej wizycie */ } };
  const posprzataj = () => { for (const i of moje) przelacz(document.getElementById(i), false); moje = []; zapiszMoje(); };
  const W = () => WIDOKI[id];

  /* --- działania skrótów --- */
  const idz = async t => { const d = $("#gminaDialog"); if (d?.open) { d.close(); await window.UIHistory?.settled?.(); } return window.Dashboard?.go(t); };
  async function polska(k) { P()?.set({ wskaznik: k, rok: null }, "widok"); if (window.StatsMap?.isOpen()) return window.StatsMap.open(k, { year: null }); return idz("statystyki"); }
  const przelacz = (el, on) => { if (!el || el.checked === on) return false; el.checked = on; el.dispatchEvent(new Event("change", { bubbles: true })); return true; };
  /* Warstwa widoczna dopiero z bliska: w wybranej gminie przybliża mapę, a w widoku całej Polski leci do przykładu. */
  function wlacz(ids, z, lon, lat, txt) { for (const i of ids) if (przelacz(document.getElementById(i), true)) moje.push(i);
    zapiszMoje(); app.closeLayers?.(); if (app.isMobile()) app.snap?.("peek");
    if (z && app.map.getZoom() < z) { const k = G()?.current?.(), cel = { zoom: z, duration: html.classList.contains("bez-ruchu") ? 0 : 1600 }; if (!k) cel.center = [lon, lat]; app.map.flyTo(cel); app.toast(k ? "Tę warstwę widać z bliska. Przesuń mapę, żeby obejrzeć okolicę." : `Przykład: ${txt}. Przesuń mapę albo wyszukaj swoje miejsce.`); } }
  async function losuj(sama) { try { const O = await (window.Opowiesci || window.AtlasLoadStories()), L = O.catalog().filter(s => s.steps.length > 5); await O.open(L[Math.floor(Math.random() * L.length)].id); if (sama === true) O.graj(true); } catch { app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."); } }
  function szukajAdresu() { app.closeLayers?.(); $("#q")?.focus(); }
  function pokazSkroty() { if (!app.isMobile()) return; app.showGmina?.(); app.snap?.("half"); }
  function szukajGminy() { if (G()?.current?.()) return pokazSkroty(); app.showGmina?.(); if (app.isMobile()) app.snap?.("half"); else $("#gminaSearch")?.focus({ preventScroll: true }); }
  /* Narzędzie, które potrzebuje gminy: gdy żadna nie jest wybrana, prosi o wybór i rusza zaraz po nim. */
  let czeka = null;
  function poGminie(fn, co) { app.closeLayers?.(); if (G()?.current?.()) return fn(); czeka = fn; szukajGminy(); const p = $("#gminaSearch"); if (app.isMobile()) app.snap?.("full"); $("#gminaCard")?.scrollIntoView({ block: "start" }); p?.focus({ preventScroll: true }); app.toast(`Wpisz nazwę gminy, a otworzę ${co}.`); }
  document.addEventListener("plots:gmina", e => { if (!czeka || !e.detail?.id) return; const fn = czeka; czeka = null; setTimeout(fn, 500); });

  /* --- zakładki --- */
  const guzik = document.createElement("button"); guzik.type = "button"; guzik.className = "wi-btn"; guzik.setAttribute("aria-haspopup", "dialog"); guzik.addEventListener("click", () => otworz(guzik));
  const KOLEJ = ["mapa", "profil", "statystyki", "dashboard", "opowiesci"];
  function zakladki() {
    const t = W().tabs || KOLEJ, jak = nav.querySelector(".jak");
    for (const k of [...t, ...KOLEJ.filter(k => !t.includes(k))]) { const b = nav.querySelector(`[data-t="${k}"]`); if (b) nav.insertBefore(b, jak); }
    nav.insertBefore(guzik, jak);
    guzik.innerHTML = `${kulka(id)}<span class="dl">${W().n}</span><span class="kr">Widok</span>${ic("caret-down")}`;
    guzik.setAttribute("aria-label", `Widok serwisu: ${W().n}. Zmień`); guzik.title = "Zmień widok serwisu";
  }

  /* --- panel warstw: działy widoku na górze, reszta za jednym przyciskiem --- */
  let sekcje = null, znacznik = null;
  const nazwa = s => s.querySelector("summary span")?.textContent.trim() || "";
  const pasek = document.createElement("button"); pasek.type = "button"; pasek.className = "wi-panel"; pasek.addEventListener("click", () => otworz(pasek));
  const reszta = document.createElement("button"); reszta.type = "button"; reszta.className = "wi-reszta"; reszta.addEventListener("click", () => { panel.classList.toggle("wi-wszystko"); podpisReszty(); });
  function podpisReszty() { const n = sekcje?.filter(s => s.classList.contains("wi-poza") && !s.classList.contains("wi-schowana") && !s.classList.contains("pusta")).length || 0, on = panel.classList.contains("wi-wszystko");
    reszta.hidden = !n; reszta.setAttribute("aria-expanded", String(on)); reszta.innerHTML = `${ic(on ? "minus" : "stack")}<span>${on ? "Pokaż tylko działy tego widoku" : `Pozostałe działy warstw (${n})`}</span>`; }
  function warstwy() {
    if (!sekcje) return;
    const g = W().grupy, kol = g ? [...sekcje].sort((a, b) => { const x = g.indexOf(nazwa(a)), y = g.indexOf(nazwa(b)); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }) : sekcje;
    let po = znacznik; for (const s of kol) { po.after(s); po = s; const poza = !!g && !g.includes(nazwa(s)) && !ZAWSZE.has(nazwa(s)); s.classList.toggle("wi-poza", poza); s.classList.toggle("wi-schowana", !!s.dataset.tylko && s.dataset.tylko !== id); if (poza) s.open = false; }
    po.after(reszta); panel.classList.remove("wi-wszystko"); podpisReszty(); wlaczone();
    pasek.innerHTML = `${kulka(id)}<span><small>Widok</small><b>${W().n}</b></span><em>Zmień</em>`;
  }
  /* dział z włączoną warstwą jest zawsze widoczny */
  const wlaczone = () => sekcje?.forEach(s => s.classList.toggle("wi-ma", !!s.querySelector(".layer-entry input[type=checkbox]:checked")));
  let proby = 0;
  (function czekaj() {
    if (panel.dataset.v2 || ++proby > 70) { const S = [...panel.querySelectorAll(".layer-section")].filter(s => s.parentNode === panel.querySelector(".layer-section")?.parentNode); if (!S.length) return;
      sekcje = S; znacznik = document.createComment("widok"); S[0].before(znacznik); $("#layerFilter")?.addEventListener("input", e => panel.classList.toggle("wi-szuka", !!e.target.value.trim()));
      panel.addEventListener("change", wlaczone); (panel.querySelector(".section-head") || znacznik).after(pasek); warstwy(); return; }
    setTimeout(czekaj, 200);
  })();

  /* --- skróty na start --- */
  const blok = document.createElement("section"); blok.className = "wi-start"; blok.setAttribute("aria-label", "Od czego zacząć");
  let akcje = [];
  function start() {
    const card = $("#gminaCard"); if (!card) return;
    const k = G()?.current?.() || null, w = W(), L = k ? w.gmina : w.skroty, T = (k ? w.narzGminy : w.narzedzia) || []; akcje = [];
    // W widoku nastawionym na zadania skróty stoją przed wyszukiwarką gminy; w „Mojej gminie” i całym serwisie po niej.
    const przed = !k && L && id !== "gmina", wiecej = k && card.querySelector(".gmina-more");
    if (wiecej) { if (blok.previousElementSibling !== wiecej) wiecej.after(blok); } else if (przed) { if (blok.nextElementSibling !== card) card.before(blok); } else if (blok.previousElementSibling !== card) card.after(blok);
    if (!L && k) { blok.hidden = true; return; } blok.hidden = false;
    const rz = (i, n, o, a, mini, narz) => { if (typeof a === "function" && a.length && k) a = a(k); const tresc = `${mini ? `<img src="img/widok/t-${mini}.webp?v=1" alt="" width="60" height="45" loading="lazy" decoding="async">` : `<i>${ic(i)}</i>`}<span><b>${n}</b><small>${o}</small></span>${narz ? window.Dostep?.znak(narz) || "" : ""}${ic("caret-right")}`;
      return a.href ? `<a href="${esc(a.href)}">${tresc}</a>` : a.op ? `<button type="button" data-open-opowiesci="${a.op}">${tresc}</button>` : `<button type="button" data-wi="${akcje.push(a) - 1}">${tresc}</button>`; };
    const zad = (L || []).map(q => rz(...q)).join(""), narz = T.length ? `<h4>Narzędzia</h4>${T.map(q => rz(...q)).join("")}` : "";
    blok.innerHTML = L ? `${k ? `<h3 class="wi-kto">${kulka(id)}${w.n}</h3>` : `<div class="wi-baner"><img src="${obraz(id)}" alt="" width="320" height="180" decoding="async">${kulka(id)}<div><b>${w.n}</b><button type="button" data-wi="${akcje.push(() => otworz()) - 1}">Zmień widok</button></div></div>`}${w.narzNajpierw ? narz + `<h4>${k ? "Dane i mapa" : "Na mapie"}</h4>` + zad : zad + narz}`
      : `<h3>Co Cię interesuje?</h3><div class="wi-siatka">${KAFLE.map(q => kafel(q, `data-wi="${akcje.push(() => ustaw(q)) - 1}"`)).join("")}<a class="wi-kafel" href="https://xoogklastry.github.io/Miasta-pl/"><span class="wi-ob"><img src="img/widok/gra.webp?v=1" alt="" width="320" height="180" decoding="async">${kulka("caly")}</span><b>Gram</b><small>Sprawdź, jak znasz Polskę</small></a></div>`;
  }
  document.addEventListener("plots:dostep", () => start());
  blok.addEventListener("click", e => { const b = e.target.closest("[data-wi]"); if (b) akcje[+b.dataset.wi]?.(); });
  { const c = $("#gminaCard"); if (c) new MutationObserver(() => { if (!blok.isConnected || (G()?.current?.() || "") !== (blok.dataset.k || "")) { blok.dataset.k = G()?.current?.() || ""; start(); } }).observe(c, { childList: true }); }

  /* --- okno wyboru --- */
  let okno = null, skad = null;
  function otworz(od) {
    skad = od || null;
    if (!okno) { okno = document.createElement("dialog"); okno.className = "wi-okno"; okno.setAttribute("aria-labelledby", "wiTytul"); document.body.append(okno);
      okno.addEventListener("click", e => { const b = e.target.closest("[data-widok-go]"); if (b) { okno.close(); ustaw(b.dataset.widokGo); } else if (e.target === okno || e.target.closest("[data-wi-x]")) okno.close(); });
      okno.addEventListener("close", () => skad?.isConnected && skad.focus({ preventScroll: true })); }
    okno.innerHTML = `<div><header><h2 id="wiTytul">Co Cię interesuje?</h2><button type="button" class="icbtn" data-wi-x aria-label="Zamknij">${ic("x")}</button></header><div class="wi-siatka">${[...KAFLE, "caly"].map(k => kafel(k, `data-widok-go="${k}" aria-pressed="${k === id}"`)).join("")}</div><p>Widok układa zakładki, warstwy i skróty. Nic nie znika na stałe. Obrazy: mapy atlasu © OpenStreetMap, zdjęcia lotnicze i plany GUGiK.</p></div>`;
    const r = od === guzik && !app.isMobile() ? od.getBoundingClientRect() : null; okno.style.left = r ? Math.max(12, Math.min(innerWidth - 732, r.right - 720)) + "px" : ""; okno.style.top = r ? r.bottom + 8 + "px" : ""; okno.classList.toggle("wi-przy", !!r);
    okno.showModal(); okno.querySelector("[aria-pressed=true]")?.focus();
  }

  function zastosuj() { html.dataset.widok = id; zakladki(); warstwy(); start(); document.dispatchEvent(new CustomEvent("plots:widok", { detail: { id } })); }
  async function ustaw(nowy, cicho) {
    nowy = ktory(nowy); if (!nowy) return; const zmiana = nowy !== id; id = nowy; try { localStorage.setItem(KEY, id); } catch { /* bez pamięci widok obowiązuje do odświeżenia */ }
    if (zmiana) posprzataj(); czeka = null;
    if (W().wsk && zmiana) P()?.set({ wskaznik: W().wsk, rok: null }, "widok");
    zastosuj(); window.Track?.("widok", { widok: id });
    if (!cicho) app.toast?.(id === "caly" ? "Widzisz cały serwis." : `Widok: ${W().n}.`);
    app.closeLayers?.(); await W().start?.();
  }
  zastosuj();
  if (zLinku) { try { localStorage.setItem(KEY, id); } catch { /* jak wyżej */ }
    const u = new URL(location.href); u.searchParams.delete("widok"); history.replaceState(history.state, "", u);
    if (![...u.searchParams.keys()].some(k => /^(opowiesc|tryb|gmina|stat|dzialka|id|q|warstwy|view)$/.test(k))) { const s = () => { if (poprzedni !== id) posprzataj(); return W().start?.(); }; app.map?._loaded ? s() : app.map?.once("load", s); } }
  window.Widok = { get: () => id, ustaw, otworz, dzialy: () => W().dzialy || [], WIDOKI };
  document.dispatchEvent(new CustomEvent("plots:widok", { detail: { id } }));
})();
