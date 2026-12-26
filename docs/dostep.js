/* Rejestr narzędzi atlasu i poziom dostępu do każdego z nich. Dziś wszystkie są otwarte dla wszystkich.
   Mapa, warstwy, profil gminy, wykresy, opowieści i gra nie przechodzą przez rejestr: nie da się ich tu zamknąć.
   Każde narzędzie z listy ma jedno wejście: Dostep.wejdz("planer-energii", () => otworz()). Moduł kont, gdy powstanie,
   ustawia poziom czytelnika przez Dostep.poziom("konto") i swoje okno logowania w Dostep.logowanie.
   To tylko porządek w interfejsie. Dane, które mają być naprawdę zamknięte, musi wydawać serwer po sprawdzeniu konta. */
window.Dostep = (() => {
  "use strict";
  const RANGA = { otwarte: 0, konto: 1, plan: 2 }, DZIALA = false;
  const NARZEDZIA = {
    "planer-energii": { n: "Planer energii gminy", p: "plan", o: "Słońce, wiatr, biogaz i magazyn policzone godzina po godzinie dla wybranej gminy." },
    "planer-biogazu": { n: "Planer biogazowni", p: "plan", o: "Substraty z okolicy, wielkość instalacji i miejsca z dobrym dojazdem." },
    "analiza-terenu": { n: "Analiza miejsca i obszaru", p: "plan", o: "Plan, teren, sieci, zagrożenia, przyroda i energia dla punktu albo zaznaczonego obszaru." },
    "ranking-oze": { n: "Ranking gmin pod OZE", p: "plan", o: "Oceny wszystkich gmin i lista konkretnych miejsc pod instalacje." },
    "raport-dzialki": { n: window.WYDANIE === "dzialki" ? "Raport PDF działki" : "Raport PDF miejsca", p: "konto", o: "Adres, plan, zagrożenia i odległości w jednym dokumencie." },
    "raport-gminy": { n: "Raport PDF gminy", p: "konto", o: "Wszystkie dane gminy z wykresami i źródłami, gotowe do druku." },
    "dane-csv": { n: "Dane do arkusza", p: "konto", o: "Lata i wskaźniki w pliku CSV." },
    "prezentacja": { n: "Prezentacja gminy", p: "otwarte", o: "Gmina opowiedziana na mapie, na spotkanie albo sesję rady." }
  };
  let poziom = "otwarte", podglad = false, okno = null; const wpuszczone = new Set();
  try { const v = new URLSearchParams(location.search).get("dostep"); if (v) sessionStorage.setItem("mp.dostep", v === "podglad" ? "1" : ""); podglad = sessionStorage.getItem("mp.dostep") === "1"; } catch { /* bez pamięci podgląd nie działa */ }
  const wymaga = id => NARZEDZIA[id]?.p || "otwarte", moze = id => !(DZIALA || podglad) || wpuszczone.has(id) || RANGA[poziom] >= RANGA[wymaga(id)];
  const PODPIS = { konto: "Z kontem", plan: "W planie" }, znak = id => moze(id) ? "" : `<em class="do-znak">${PODPIS[wymaga(id)]}</em>`;
  function styl() { if (document.getElementById("doStyl")) return; const s = document.createElement("style"); s.id = "doStyl"; s.textContent = `.do-znak{flex:none;padding:3px 8px;border-radius:7px;background:#e7eff2;color:#254b5d;font:650 11.5px/1.3 var(--ui,system-ui,sans-serif);font-style:normal;white-space:nowrap}
.do-okno{width:420px;max-width:calc(100vw - 28px);box-sizing:border-box;padding:22px;border:0;border-radius:18px;background:#fff;color:#202126;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif)}.do-okno::backdrop{background:#142c3866}
.do-okno h2{margin:0 0 8px;font-size:21px;line-height:1.25}.do-okno p{margin:0 0 10px;color:#4c5a61}.do-okno div{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.do-okno button{min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#e8eff1;color:#254b5d;font:650 14.5px var(--ui,system-ui,sans-serif);cursor:pointer}.do-okno button.gl{background:#306078;color:#fff}.do-okno button:focus-visible{outline:3px solid #30607866;outline-offset:2px}`; document.head.append(s); }
  function pytaj(id, fn) {
    styl(); const q = NARZEDZIA[id], konto = wymaga(id) === "konto";
    if (!okno) { okno = document.createElement("dialog"); okno.className = "do-okno"; okno.setAttribute("aria-labelledby", "doTytul"); document.body.append(okno); okno.addEventListener("click", e => { if (e.target === okno) okno.close(); }); }
    okno.innerHTML = `<h2 id="doTytul">${q.n}</h2><p>${q.o}</p><p>${konto ? "To narzędzie wymaga konta." : "To narzędzie jest w planie rozszerzonym."}${podglad && !DZIALA ? " Tak wyglądałoby to okno. Dziś wszystkie narzędzia są otwarte." : ""}</p><div>${podglad ? `<button type="button" class="gl" data-do="wejdz">Otwórz narzędzie</button>` : api.logowanie ? `<button type="button" class="gl" data-do="konto">Zaloguj się</button>` : ""}<button type="button" data-do="x">Zamknij</button></div>`;
    okno.onclick = e => { const b = e.target.closest?.("[data-do]")?.dataset.do; if (!b) return; okno.close(); if (b === "wejdz") { wpuszczone.add(id); fn(); } else if (b === "konto") api.logowanie(id, () => moze(id) && fn()); };
    okno.showModal();
  }
  function wejdz(id, fn) { if (!moze(id)) { window.Track?.("narzedzie_dostep", { id }); return pytaj(id, fn); } window.Track?.("narzedzie", { id }); return fn(); }
  const api = { moze, wejdz, znak, logowanie: null, poziom(p) { if (p in RANGA) { poziom = p; document.dispatchEvent(new CustomEvent("plots:dostep", { detail: { poziom } })); } return poziom; }, lista: () => Object.entries(NARZEDZIA).map(([id, q]) => ({ id, ...q })), podglad: () => podglad };
  if (podglad) styl();
  return api;
})();
