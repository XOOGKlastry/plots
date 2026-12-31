/* Rejestr narzędzi atlasu i dostęp do nich. Mapa, warstwy, profil gminy, wykresy, opowieści, gra, odległość i profil terenu są bezpłatne i nie dają się tu zamknąć.
   Płatne są analizy punktu, obszaru, wielu obiektów i cieni oraz raporty. Planery energii i strefy OZE są na razie zamknięte: bez kodu działają tylko przykłady (PRZYKLADY niżej). Każde narzędzie ma jedno wejście: Dostep.wejdz("analiza-terenu", () => licz(), { klucz }).
   Dostęp otwiera kod: wpisany ręcznie albo z linku ?kod=… Kod to dane i podpis cyfrowy (ECDSA P-256), więc strona sprawdza go sama, bez serwera:
     PA1.<zakres>.<ważny do RRRRMMDD>.<ile miejsc, 0 = bez limitu>.<numer>.<podpis>   zakres: w = wszystko, a = analizy z raportem, r = raporty
   Krótki kod to słowo, którym odszyfrowuje się pełny kod zapisany w tym samym pliku co klucz publiczny (pole krotkie: PBKDF2 i AES-GCM).
   Kod na jeden dzień (dzialki-kod.js, sprawdza go serwer) otwiera wszystko: działki, planery, analizy i raporty. Można go wpisać w każdym oknie z kodem.
   Klucz publiczny leży w data/dostep-klucz.json, prywatny nigdy nie trafia do repozytorium. Kod na określoną liczbę miejsc pamięta, które miejsca już otworzył, i wraca do nich bez końca.
   To zamek w przeglądarce: porządkuje sprzedaż, ale nie chroni przed kimś, kto umie zmieniać kod strony. Pełna ochrona wymaga liczenia na serwerze. */
window.Dostep = (() => {
  "use strict";
  const DZ = window.WYDANIE === "dzialki", SPRZEDAZ = window.PLOTS_CONFIG?.SPRZEDAZ || null; // { url } sklepu; dopóki go nie ma, okno nie proponuje zakupu
  const NARZEDZIA = {
    "pomiary": { n: "Odległość i profil terenu", p: "otwarte", o: "Miarka po mapie i przekrój przez teren." },
    "planer-energii": { n: "Planer energii gminy", p: "zamkniete", z: "w", o: "Słońce, wiatr, biogaz i magazyn policzone godzina po godzinie dla wybranej gminy." },
    "planer-biogazu": { n: "Planer biogazowni", p: "zamkniete", z: "w", o: "Substraty z okolicy, wielkość instalacji i miejsca z dobrym dojazdem." },
    "ranking-oze": { n: "Ranking gmin pod OZE", p: "zamkniete", z: "w", o: "Oceny wszystkich gmin i lista konkretnych miejsc pod instalacje." },
    "strefy-oze": { n: "Miejsca pod wiatraki i fotowoltaikę", p: "zamkniete", z: "w", o: "Obszary dla wiatraków, strefy z planów ogólnych i konkretne miejsca w całej Polsce." },
    "dane-csv": { n: "Dane do arkusza", p: "otwarte", o: "Lata i wskaźniki w pliku CSV." },
    "prezentacja": { n: "Prezentacja gminy", p: "otwarte", o: "Gmina opowiedziana na mapie, na spotkanie albo sesję rady." },
    "analiza-terenu": { n: "Analiza miejsca", p: "platne", z: "wa", o: "Plan, teren, sieci, zagrożenia, przyroda i energia dla punktu albo obszaru, z raportem do druku." },
    "analiza-buforow": { n: "Szukanie miejsca", p: "platne", z: "wa", o: "Kilka gmin, obszarów albo plik naraz. Odejmujemy domy, lasy, rzeki i linie, a potem liczymy to, co zostaje." },
    "analiza-cieni": { n: "Cienie budynków", p: "platne", z: "wa", o: "Ile słońca ma wybrane miejsce o każdej porze roku i co je zasłania." },
    "raport-analizy": { n: "Raport PDF z analizy", p: "platne", z: "war", o: "Wyniki, mapa i źródła w jednym dokumencie." },
    "raport-dzialki": { n: DZ ? "Raport PDF działki" : "Raport PDF miejsca", p: "platne", z: "war", o: "Adres, plan, zagrożenia i odległości w jednym dokumencie." },
    "raport-gminy": { n: "Raport PDF gminy", p: "platne", z: "war", o: "Wszystkie dane gminy z wykresami i źródłami, gotowe do druku." }
  };
  /* To, co z zamkniętych narzędzi widać bez kodu. */
  const PRZYKLADY = { gminy: [["3007102", "Szczytniki"], ["2807043", "Kisielice"], ["1205092", "Sękowa"], ["2477011", "Tychy"]], biogaz: [["Krowy na Podlasiu", [22.52, 52.92]], ["Świnie koło Gostynia", [17.01, 51.88]], ["Fermy koło Żuromina", [19.8392, 52.9904]]],
    strefy: { k: "2807043", n: "Kisielice", ramka: [[19.128, 53.519], [19.4, 53.675]] } };
  const KEY = "mp.kody", dzis = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  /* bilet kodu dziennego leży w mp.dzialki: { t, do }; dopóki jest ważny, wszystkie narzędzia są otwarte */
  const dzienny = () => { try { const b = JSON.parse(localStorage.getItem("mp.dzialki")); return b && b.do * 1000 > Date.now() ? b : null; } catch { return null; } }, DZIENNY = { z: "w", ile: 0, uzyte: [], nr: "DZIEN", do: 99991231 };
  let kody = [], okno = null, klucz = null, pliki = null, gotowe = null; // kody: [{ kod, z, do, ile, nr, uzyte }], tylko ze sprawdzonym podpisem
  const pamiec = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }, zapisz = () => { try { localStorage.setItem(KEY, JSON.stringify(kody.map(k => ({ kod: k.kod, uzyte: k.uzyte })))); } catch { /* bez pamięci kod działa do zamknięcia strony */ } };

  /* ---------- kody ---------- */
  function rozbierz(s) { const m = /^PA1\.([war])\.(\d{8})\.(\d{1,4})\.([A-Z0-9]{4,12})\.([\w-]{80,100})$/.exec(String(s || "").replace(/\s+/g, "")); return m && { kod: m[0], z: m[1], do: +m[2], ile: +m[3], nr: m[4], dane: m[0].slice(0, m[0].lastIndexOf(".")), podpis: m[5] }; }
  const bajty = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const plik = () => pliki ||= fetch("data/dostep-klucz.json").then(r => { if (!r.ok) throw 0; return r.json(); });
  async function zeSlowa(s) {
    const w = String(s || "").trim().toLowerCase(); if (!/^\S{4,40}$/.test(w)) return null; const S = crypto.subtle, baza = await S.importKey("raw", new TextEncoder().encode(w), "PBKDF2", false, ["deriveKey"]);
    for (const q of (await plik()).krotkie || []) { const k = await S.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bajty(q.s), iterations: q.n }, baza, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); try { return rozbierz(new TextDecoder().decode(await S.decrypt({ name: "AES-GCM", iv: bajty(q.iv) }, k, bajty(q.t)))); } catch { /* inne słowo */ } }
    return null;
  }
  async function sprawdz(s) {
    let k = rozbierz(s); if (!k) { try { k = await zeSlowa(s); } catch { pliki = null; return { blad: "Nie udało się sprawdzić kodu. Spróbuj za chwilę." }; } }
    if (!k) return { blad: "Ten kod jest nieprawidłowy. Sprawdź, czy jest wklejony w całości." };
    klucz ||= plik().then(j => crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: j.x, y: j.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]));
    let dobry; try { dobry = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await klucz, bajty(k.podpis), new TextEncoder().encode(k.dane)); } catch { klucz = pliki = null; return { blad: "Nie udało się sprawdzić kodu. Spróbuj za chwilę." }; }
    if (!dobry) return { blad: "Ten kod jest nieprawidłowy. Sprawdź, czy jest wklejony w całości." }; if (k.do < dzis()) return { blad: "Ten kod już wygasł.", wygasl: 1 }; return { k };
  }
  /* moduł kodu dziennego: w atlasie daje go side-modules.js, w arkuszu OZE wczytujemy go tutaj */
  const skrypt = s => new Promise((ok, zle) => { setTimeout(zle, 15000); document.head.append(Object.assign(document.createElement("script"), { src: s, onload: ok, onerror: zle })); });
  async function modulDnia() {
    if (window.DzialkiKod) return window.DzialkiKod; if (document.getElementById("map")) { for (let i = 0; i < 60 && !window.AtlasDzialkiKod; i++) await new Promise(r => setTimeout(r, 200)); return window.AtlasDzialkiKod?.(); }
    if (!window.PLOTS_CONFIG) await skrypt("config.js"); await skrypt("dzialki-kod.js"); return window.DzialkiKod;
  }
  async function zDnia(s) { try { const m = await modulDnia(); if (!m?.dostepne()) return {}; const w = await m.wejdz(s); return w.blad ? w : { k: { ...DZIENNY, sek: w.do } }; } catch { return {}; } }
  /* tylkoPodpis: bez pytania serwera o kod dzienny */
  async function dodaj(s, uzyte = [], tylkoPodpis = false) { const { k, blad, wygasl } = await sprawdz(s); if (!k) { if (tylkoPodpis || wygasl || /^\s*PA1\./.test(s)) return { blad }; const d = await zDnia(s); return d.k ? d : { blad: d.blad || blad }; } if (!kody.some(q => q.nr === k.nr)) kody.push({ ...k, uzyte }); zapisz(); oglos(); return { k }; }
  const oglos = () => { klasa(); document.dispatchEvent(new CustomEvent("plots:dostep", { detail: { kody: kody.length } })); };
  const klasa = () => document.documentElement?.classList.toggle("oze-otwarte", moze("planer-energii")); // widok.css: przyciski planerów poza widokiem „Energia” tylko z kodem
  function start() {
    let zLinku = null; try { const u = new URL(location.href); zLinku = u.searchParams.get("kod"); if (zLinku) { u.searchParams.delete("kod"); history.replaceState(history.state, "", u); } } catch { /* bez adresu */ }
    const stare = pamiec(); let dzien = false; try { dzien = new URL(location.href).searchParams.has("dzien"); } catch { /* bez adresu */ } if (!stare.length && !zLinku && !dzien) return;
    gotowe = (async () => { for (const q of stare) { const { k, wygasl } = await sprawdz(q.kod); if (k && !wygasl) kody.push({ ...k, uzyte: q.uzyte || [] }); } if (zLinku) { const { k, blad } = await dodaj(zLinku); window.PLOTS?.toast?.(k ? `Kod przyjęty, ważny do ${termin(k)}` : blad); } if (dzien) try { await (await modulDnia())?.czekaj(); } catch { /* kod z linku nie zadziałał */ } if (kody.length) oglos(); gotowe = null; })();
  }
  const termin = k => k.sek ? new Date(k.sek * 1000).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : data(k.do), data = n => `${n % 100}.${String(Math.floor(n / 100) % 100).padStart(2, "0")}.${Math.floor(n / 1e4)}`;

  /* ---------- wejście ---------- */
  const platne = id => !!NARZEDZIA[id] && NARZEDZIA[id].p !== "otwarte", zamkniete = id => NARZEDZIA[id]?.p === "zamkniete", pasuje = (k, id) => NARZEDZIA[id].z.includes(k.z) && k.do >= dzis();
  /* miejsce: klucz miejsca. Kod z limitem wpuszcza do miejsc już otwartych i do nowych, dopóki starczy. */
  const jaki = (id, miejsce) => kody.find(k => pasuje(k, id) && (!k.ile || miejsce && k.uzyte.includes(miejsce))) || kody.find(k => pasuje(k, id) && k.uzyte.length < k.ile) || (dzienny() ? DZIENNY : undefined);
  const moze = (id, miejsce) => !platne(id) || !!jaki(id, miejsce);
  const znak = id => moze(id) ? "" : `<em class="do-znak">${zamkniete(id) ? "Przykład" : "Płatne"}</em>`;
  function wejdz(id, fn, o = {}) {
    if (o.wolno && !moze(id, o.klucz)) { window.Track?.("narzedzie_przyklad", { id }); return fn(); } // wejście prosto do przykładu
    if (!moze(id, o.klucz)) { if (gotowe) return gotowe.then(() => wejdz(id, fn, o)); window.Track?.("narzedzie_dostep", { id }); return pytaj(id, fn, o); }
    const k = platne(id) && jaki(id, o.klucz); if (k?.ile && o.klucz && !k.uzyte.includes(o.klucz)) { k.uzyte.push(o.klucz); zapisz(); } window.Track?.("narzedzie", { id }); return fn();
  }

  /* ---------- wygląd ---------- */
  function styl() { if (document.getElementById("doStyl")) return; const s = document.createElement("style"); s.id = "doStyl"; s.textContent = `.do-znak{flex:none;padding:3px 8px;border-radius:7px;background:#e7eff2;color:#254b5d;font:650 11.5px/1.3 var(--ui,system-ui,sans-serif);font-style:normal;white-space:nowrap}
.do-okno{width:420px;max-width:calc(100vw - 28px);box-sizing:border-box;padding:22px;border:0;border-radius:18px;background:#fff;color:#202126;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif)}.do-okno::backdrop{background:#142c3866}
.do-pas{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:10px 0 12px;padding:6px 6px 6px 12px;border-radius:12px;background:#f3efe4;color:#3d3423;font:14px/1.45 var(--ui,system-ui,sans-serif)}.do-pas p{flex:1 1 150px;min-width:0;margin:0!important;color:inherit!important;font-size:13.5px!important;line-height:1.35!important}.do-pas button{flex:none;min-height:40px;padding:0 13px;border:1px solid #cdbf9c;border-radius:11px;background:#fff;color:#254b5d;font:650 13.5px var(--ui,system-ui,sans-serif);cursor:pointer}.do-pas button:focus-visible{outline:3px solid #30607866;outline-offset:2px}
.do h2,.do h3{margin:0 0 6px;font-size:21px;line-height:1.25;letter-spacing:-.01em;color:#202126}.do p{margin:0 0 8px;color:#3d434c}.do-g{display:grid;gap:8px;margin-top:14px}.do button,.do-kup{display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;box-sizing:border-box;padding:0 16px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px var(--ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}.do :is(button.gl,.do-kup){background:#306078;color:#fff}.do :is(button,input,a):focus-visible{outline:3px solid #30607866;outline-offset:2px}
.do form{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:8px}.do form[hidden]{display:none}.do input{min-width:0;min-height:44px;box-sizing:border-box;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;color:#1b1e24;font:16px var(--ui,system-ui,sans-serif)}.do form button{width:auto}.do .do-b{grid-column:1/-1;margin:0;color:#a3341f}.do .do-b:empty{display:none}.do .do-m{margin-top:10px;font-size:13.5px;color:#565b66}`; document.head.append(s); }
  /* Treść oferty w dowolnym elemencie: w oknie albo zamiast narzędzia. przyklad i po to funkcje. */
  function oferta(el, id, { przyklad, po, zamknij, naglowek = "h3", kod } = {}) {
    styl(); const q = NARZEDZIA[id], zam = zamkniete(id); el.classList.add("do");
    el.innerHTML = `<${naglowek} id="doTytul">${q.n}</${naglowek}><p>${q.o}</p><p>${zam ? "Ta część jest na razie zamknięta. Możesz obejrzeć, jak działa, na przykładzie." : "To narzędzie jest płatne. Mapa, opowieści, miarka i profil terenu są bezpłatne."}</p><div class="do-g">${SPRZEDAZ?.url && !zam ? `<a class="do-kup" href="${SPRZEDAZ.url}" target="_blank" rel="noopener">Kup dostęp</a>` : ""}${przyklad ? `<button type="button" class="${SPRZEDAZ?.url && !zam ? "" : "gl"}" data-do="przyklad">Zobacz przykład</button>` : ""}<button type="button" data-do="kod" aria-expanded="false">Mam kod dostępu</button></div>
      <form hidden><input name="kod" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Wpisz kod" aria-label="Kod dostępu"><button type="submit" class="gl">Otwórz</button><p class="do-b" role="status"></p></form>${SPRZEDAZ?.url || zam ? "" : `<p class="do-m">Zakupu przez stronę jeszcze nie ma.</p>`}${zamknij ? `<div class="do-g"><button type="button" data-do="x">Zamknij</button></div>` : ""}`;
    if (kod) { const f = el.querySelector("form"); f.hidden = false; el.querySelector("[data-do=kod]")?.setAttribute("aria-expanded", "true"); setTimeout(() => f.elements.kod.focus()); }
    el.onclick = e => { const b = e.target.closest?.("[data-do]"); if (!b) return; e.stopPropagation?.(); const co = b.dataset.do, f = el.querySelector("form"); if (co === "x") zamknij(); else if (co === "przyklad") { zamknij?.(); window.Track?.("narzedzie_przyklad", { id }); przyklad(); } else { f.hidden = !f.hidden; b.setAttribute("aria-expanded", !f.hidden); if (!f.hidden) f.elements.kod.focus(); } };
    el.onsubmit = async e => { e.preventDefault(); e.stopPropagation?.(); const f = e.target, p = f.querySelector(".do-b"); p.textContent = "Sprawdzam…"; const { k, blad } = await dodaj(f.elements.kod.value); if (blad) { p.textContent = blad; return; } if (!pasuje(k, id)) { p.textContent = "Kod działa, ale nie obejmuje tego narzędzia."; return; } zamknij?.(); window.PLOTS?.toast?.(`Kod przyjęty, ważny do ${termin(k)}`); po?.(); };
  }
  function pytaj(id, fn, o) {
    if (!okno) { okno = document.createElement("dialog"); okno.className = "do-okno"; okno.setAttribute("aria-labelledby", "doTytul"); document.body.append(okno); okno.addEventListener("click", e => { if (e.target === okno) okno.close(); }); }
    oferta(okno, id, { przyklad: o.przyklad, po: () => wejdz(id, fn, o), zamknij: () => okno.close(), naglowek: "h2", kod: o.kod }); okno.showModal();
  }
  /* Pasek nad przykładem: co się ogląda i gdzie wpisać kod. Z kodem jest pusty. */
  const pas = (id, t) => { if (moze(id)) return ""; styl(); return `<div class="do-pas"><p>${t}</p><button type="button" data-do-kod="${id}">Mam kod</button></div>`; };
  document.addEventListener?.("click", e => { const b = e.target.closest?.("[data-do-kod]"); if (b) { e.preventDefault(); pytaj(b.dataset.doKod, () => {}, { kod: true }); } });
  document.addEventListener?.("plots:dzialki", oglos); // kod dzienny wpisany w innym oknie albo właśnie wygasł
  klasa(); start();
  return { PRZYKLADY, pas, moze, wejdz, znak: id => { const z = znak(id); if (z) styl(); return z; }, oferta, dodaj, kody: () => kody.map(({ z, nr, ile, uzyte, do: d }) => ({ z, nr, ile, uzyte: uzyte.length, do: d })), lista: () => Object.entries(NARZEDZIA).map(([id, q]) => ({ id, ...q })), rozbierz };
})();
