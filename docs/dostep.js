/* Rejestr narzędzi atlasu i dostęp do nich. Mapa, warstwy, profil gminy, wykresy, opowieści, gra, odległość i profil terenu są bezpłatne i nie dają się tu zamknąć.
   Płatne są analizy punktu, obszaru, wielu obiektów i cieni oraz raporty. Każde narzędzie ma jedno wejście: Dostep.wejdz("analiza-terenu", () => licz(), { klucz }).
   Dostęp otwiera kod: wpisany ręcznie albo z linku ?kod=… Kod to dane i podpis cyfrowy (ECDSA P-256), więc strona sprawdza go sama, bez serwera:
     PA1.<zakres>.<ważny do RRRRMMDD>.<ile miejsc, 0 = bez limitu>.<numer>.<podpis>   zakres: w = wszystko, a = analizy z raportem, r = raporty
   Klucz publiczny leży w data/dostep-klucz.json, prywatny nigdy nie trafia do repozytorium. Kod na określoną liczbę miejsc pamięta, które miejsca już otworzył, i wraca do nich bez końca.
   To zamek w przeglądarce: porządkuje sprzedaż, ale nie chroni przed kimś, kto umie zmieniać kod strony. Pełna ochrona wymaga liczenia na serwerze. */
window.Dostep = (() => {
  "use strict";
  const DZ = window.WYDANIE === "dzialki", SPRZEDAZ = window.PLOTS_CONFIG?.SPRZEDAZ || null; // { url } sklepu; dopóki go nie ma, okno nie proponuje zakupu
  const NARZEDZIA = {
    "pomiary": { n: "Odległość i profil terenu", p: "otwarte", o: "Miarka po mapie i przekrój przez teren." },
    "planer-energii": { n: "Planer energii gminy", p: "otwarte", o: "Słońce, wiatr, biogaz i magazyn policzone godzina po godzinie dla wybranej gminy." },
    "planer-biogazu": { n: "Planer biogazowni", p: "otwarte", o: "Substraty z okolicy, wielkość instalacji i miejsca z dobrym dojazdem." },
    "ranking-oze": { n: "Ranking gmin pod OZE", p: "otwarte", o: "Oceny wszystkich gmin i lista konkretnych miejsc pod instalacje." },
    "dane-csv": { n: "Dane do arkusza", p: "otwarte", o: "Lata i wskaźniki w pliku CSV." },
    "prezentacja": { n: "Prezentacja gminy", p: "otwarte", o: "Gmina opowiedziana na mapie, na spotkanie albo sesję rady." },
    "analiza-terenu": { n: "Analiza miejsca", p: "platne", z: "wa", o: "Plan, teren, sieci, zagrożenia, przyroda i energia dla punktu albo obszaru, z raportem do druku." },
    "analiza-buforow": { n: "Szukanie miejsca", p: "platne", z: "wa", o: "Kilka gmin, obszarów albo plik naraz. Odejmujemy domy, lasy, rzeki i linie, a potem liczymy to, co zostaje." },
    "analiza-cieni": { n: "Cienie budynków", p: "platne", z: "wa", o: "Ile słońca ma wybrane miejsce o każdej porze roku i co je zasłania." },
    "raport-analizy": { n: "Raport PDF z analizy", p: "platne", z: "war", o: "Wyniki, mapa i źródła w jednym dokumencie." },
    "raport-dzialki": { n: DZ ? "Raport PDF działki" : "Raport PDF miejsca", p: "platne", z: "war", o: "Adres, plan, zagrożenia i odległości w jednym dokumencie." },
    "raport-gminy": { n: "Raport PDF gminy", p: "platne", z: "war", o: "Wszystkie dane gminy z wykresami i źródłami, gotowe do druku." }
  };
  const KEY = "mp.kody", dzis = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  let kody = [], okno = null, klucz = null, gotowe = null; // kody: [{ kod, z, do, ile, nr, uzyte }], tylko ze sprawdzonym podpisem
  const pamiec = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }, zapisz = () => { try { localStorage.setItem(KEY, JSON.stringify(kody.map(k => ({ kod: k.kod, uzyte: k.uzyte })))); } catch { /* bez pamięci kod działa do zamknięcia strony */ } };

  /* ---------- kody ---------- */
  function rozbierz(s) { const m = /^PA1\.([war])\.(\d{8})\.(\d{1,4})\.([A-Z0-9]{4,12})\.([\w-]{80,100})$/.exec(String(s || "").replace(/\s+/g, "")); return m && { kod: m[0], z: m[1], do: +m[2], ile: +m[3], nr: m[4], dane: m[0].slice(0, m[0].lastIndexOf(".")), podpis: m[5] }; }
  const bajty = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function sprawdz(s) {
    const k = rozbierz(s); if (!k) return { blad: "To nie wygląda na kod dostępu. Wklej go w całości." };
    klucz ||= fetch("data/dostep-klucz.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: j.x, y: j.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]));
    let dobry; try { dobry = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await klucz, bajty(k.podpis), new TextEncoder().encode(k.dane)); } catch { klucz = null; return { blad: "Nie udało się sprawdzić kodu. Spróbuj za chwilę." }; }
    if (!dobry) return { blad: "Ten kod jest nieprawidłowy. Sprawdź, czy jest wklejony w całości." }; if (k.do < dzis()) return { blad: "Ten kod już wygasł.", wygasl: 1 }; return { k };
  }
  async function dodaj(s, uzyte = []) { const { k, blad } = await sprawdz(s); if (!k) return { blad }; if (!kody.some(q => q.nr === k.nr)) kody.push({ ...k, uzyte }); zapisz(); oglos(); return { k }; }
  const oglos = () => document.dispatchEvent(new CustomEvent("plots:dostep", { detail: { kody: kody.length } }));
  function start() {
    let zLinku = null; try { const u = new URL(location.href); zLinku = u.searchParams.get("kod"); if (zLinku) { u.searchParams.delete("kod"); history.replaceState(history.state, "", u); } } catch { /* bez adresu */ }
    const stare = pamiec(); if (!stare.length && !zLinku) return;
    gotowe = (async () => { for (const q of stare) { const { k, wygasl } = await sprawdz(q.kod); if (k && !wygasl) kody.push({ ...k, uzyte: q.uzyte || [] }); } if (zLinku) { const { k, blad } = await dodaj(zLinku); window.PLOTS?.toast?.(k ? `Kod przyjęty, ważny do ${data(k.do)}` : blad); } if (kody.length) oglos(); gotowe = null; })();
  }
  const data = n => `${n % 100}.${String(Math.floor(n / 100) % 100).padStart(2, "0")}.${Math.floor(n / 1e4)}`;

  /* ---------- wejście ---------- */
  const platne = id => NARZEDZIA[id]?.p === "platne", pasuje = (k, id) => NARZEDZIA[id].z.includes(k.z) && k.do >= dzis();
  /* miejsce: klucz miejsca. Kod z limitem wpuszcza do miejsc już otwartych i do nowych, dopóki starczy. */
  const jaki = (id, miejsce) => kody.find(k => pasuje(k, id) && (!k.ile || miejsce && k.uzyte.includes(miejsce))) || kody.find(k => pasuje(k, id) && k.uzyte.length < k.ile);
  const moze = (id, miejsce) => !platne(id) || !!jaki(id, miejsce);
  const znak = id => moze(id) ? "" : `<em class="do-znak">Płatne</em>`;
  function wejdz(id, fn, o = {}) {
    if (!moze(id, o.klucz)) { if (gotowe) return gotowe.then(() => wejdz(id, fn, o)); window.Track?.("narzedzie_dostep", { id }); return pytaj(id, fn, o); }
    const k = platne(id) && jaki(id, o.klucz); if (k?.ile && o.klucz && !k.uzyte.includes(o.klucz)) { k.uzyte.push(o.klucz); zapisz(); } window.Track?.("narzedzie", { id }); return fn();
  }

  /* ---------- wygląd ---------- */
  function styl() { if (document.getElementById("doStyl")) return; const s = document.createElement("style"); s.id = "doStyl"; s.textContent = `.do-znak{flex:none;padding:3px 8px;border-radius:7px;background:#e7eff2;color:#254b5d;font:650 11.5px/1.3 var(--ui,system-ui,sans-serif);font-style:normal;white-space:nowrap}
.do-okno{width:420px;max-width:calc(100vw - 28px);box-sizing:border-box;padding:22px;border:0;border-radius:18px;background:#fff;color:#202126;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif)}.do-okno::backdrop{background:#142c3866}
.do h2,.do h3{margin:0 0 6px;font-size:21px;line-height:1.25;letter-spacing:-.01em;color:#202126}.do p{margin:0 0 8px;color:#3d434c}.do-g{display:grid;gap:8px;margin-top:14px}.do button,.do-kup{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;box-sizing:border-box;padding:0 16px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px var(--ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}.do :is(button.gl,.do-kup){background:#306078;color:#fff}.do :is(button,input,a):focus-visible{outline:3px solid #30607866;outline-offset:2px}
.do form{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:8px}.do form[hidden]{display:none}.do input{min-width:0;min-height:44px;box-sizing:border-box;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;color:#1b1e24;font:16px var(--ui,system-ui,sans-serif)}.do form button{width:auto}.do .do-b{grid-column:1/-1;margin:0;color:#a3341f}.do .do-b:empty{display:none}.do .do-m{margin-top:10px;font-size:13.5px;color:#565b66}`; document.head.append(s); }
  /* Treść oferty w dowolnym elemencie: w oknie albo zamiast narzędzia. przyklad i po to funkcje. */
  function oferta(el, id, { przyklad, po, zamknij, naglowek = "h3" } = {}) {
    styl(); const q = NARZEDZIA[id]; el.classList.add("do");
    el.innerHTML = `<${naglowek} id="doTytul">${q.n}</${naglowek}><p>${q.o}</p><p>To narzędzie jest płatne. Mapa, opowieści, miarka i profil terenu są bezpłatne.</p><div class="do-g">${SPRZEDAZ?.url ? `<a class="do-kup" href="${SPRZEDAZ.url}" target="_blank" rel="noopener">Kup dostęp</a>` : ""}${przyklad ? `<button type="button" class="${SPRZEDAZ?.url ? "" : "gl"}" data-do="przyklad">Zobacz przykład</button>` : ""}<button type="button" data-do="kod" aria-expanded="false">Mam kod dostępu</button></div>
      <form hidden><input name="kod" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PA1…" aria-label="Kod dostępu"><button type="submit" class="gl">Otwórz</button><p class="do-b" role="status"></p></form>${SPRZEDAZ?.url ? "" : `<p class="do-m">Zakupu przez stronę jeszcze nie ma.</p>`}${zamknij ? `<div class="do-g"><button type="button" data-do="x">Zamknij</button></div>` : ""}`;
    el.onclick = e => { const b = e.target.closest?.("[data-do]"); if (!b) return; e.stopPropagation?.(); const co = b.dataset.do, f = el.querySelector("form"); if (co === "x") zamknij(); else if (co === "przyklad") { zamknij?.(); window.Track?.("narzedzie_przyklad", { id }); przyklad(); } else { f.hidden = !f.hidden; b.setAttribute("aria-expanded", !f.hidden); if (!f.hidden) f.elements.kod.focus(); } };
    el.onsubmit = async e => { e.preventDefault(); e.stopPropagation?.(); const f = e.target, p = f.querySelector(".do-b"); p.textContent = "Sprawdzam…"; const { k, blad } = await dodaj(f.elements.kod.value); if (blad) { p.textContent = blad; return; } if (!pasuje(k, id)) { p.textContent = "Kod działa, ale nie obejmuje tego narzędzia."; return; } zamknij?.(); window.PLOTS?.toast?.(`Kod przyjęty, ważny do ${data(k.do)}`); po?.(); };
  }
  function pytaj(id, fn, o) {
    if (!okno) { okno = document.createElement("dialog"); okno.className = "do-okno"; okno.setAttribute("aria-labelledby", "doTytul"); document.body.append(okno); okno.addEventListener("click", e => { if (e.target === okno) okno.close(); }); }
    oferta(okno, id, { przyklad: o.przyklad, po: () => wejdz(id, fn, o), zamknij: () => okno.close(), naglowek: "h2" }); okno.showModal();
  }
  start();
  return { moze, wejdz, znak: id => { const z = znak(id); if (z) styl(); return z; }, oferta, dodaj, kody: () => kody.map(({ z, nr, ile, uzyte, do: d }) => ({ z, nr, ile, uzyte: uzyte.length, do: d })), lista: () => Object.entries(NARZEDZIA).map(([id, q]) => ({ id, ...q })), rozbierz };
})();
