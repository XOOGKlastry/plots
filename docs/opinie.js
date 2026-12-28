/* Opinie o opowieściach: łapka w górę albo w dół i „Zgłoś błąd” przy każdym kroku, a na ekranie końca opowieści ocena od 1 do 5 i komentarz.
   Łapki i oceny to same liczniki: serwer dostaje nazwę opowieści i numer kroku, bez żadnego znaku, kto kliknął. Wybór czytelnika pamięta tylko jego przeglądarka.
   Przy łapkach i na kartach opowieści widać sumy głosów (funkcja atlas_opinie zwraca same liczby); gdy ich nie ma, nic się nie pokazuje.
   Komentarz i adres e-mail (nieobowiązkowy) wysyłamy dopiero po „Wyślij”. „Napisz do nas” (Opinie.kontakt) idzie tą samą drogą.
   Odczyt: opinie.html (kluczem administratora), a także panel gry, zakładki „Zgłoszenia” i „Ruch”. */
window.Opinie = (() => {
  "use strict";
  const SERWER = "https://dhzjqxhoiaroauimoepq.supabase.co/rest/v1/rpc/", KLUCZ = "sb_publishable_tfncaLD_9cjaDGmOZAbeaw_zyE4TX04"; // jawny klucz strony, ten sam co w grze
  const PAM = "plots.opinie", ic = n => window.Icons?.svg(n) || "", esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
  const slug = s => String(s).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  /* nazwa licznika: najwyżej 48 znaków, bo tyle przyjmuje serwer; panel czyta tylko opowieść i numer kroku, reszta jest dla człowieka */
  const licznik = (co, id, nr, tytul) => `pa.${co}:${id}${nr ? `:${nr}.${slug(tytul)}` : ""}`.slice(0, 48).replace(/[-.:]+$/, "");
  const GW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const css = `.op-oc{display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin:8px 0 0 -8px}.op-oc button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px;min-height:40px;padding:0 9px;border:0;border-radius:12px;background:none;color:#5a6670;font:600 13px var(--ui,system-ui,sans-serif);cursor:pointer;touch-action:manipulation}.op-oc button:hover{background:#eef1f3;color:#254b5d}.op-oc button svg{width:20px;height:20px;flex:none}.op-oc [data-oc=blad]{margin-left:auto}.op-oc [data-oc=blad] svg{width:17px;height:17px}
.op-oc .oc-n{font-variant-numeric:tabular-nums}.op-oc .oc-n:empty,.oc-sr:empty{display:none}.oc-sr{font-weight:500;font-size:13px;color:#5a6670}.op-ocn{display:inline-flex;align-items:center;gap:4px;font:600 12.5px/1.3 var(--ui,system-ui,sans-serif);color:#4c5a61;font-variant-numeric:tabular-nums}.op-ocn svg{width:15px;height:15px;flex:none}.op-ocn span{display:inline-flex;align-items:center;gap:4px;margin-right:9px}.op-ocn .oc-g1 svg{color:#d99a00;fill:currentColor}
.op-oc [aria-pressed=true]{background:#e4ebee;color:#254b5d}.op-oc button:focus-visible,.oc-okno :is(button,input,textarea):focus-visible{outline:3px solid #30607866;outline-offset:1px}body:not(.no-anim) .op-oc .oc-pop svg{animation:oc-pop .32s cubic-bezier(.2,1.6,.4,1)}@keyframes oc-pop{from{transform:scale(.6)}}@media(prefers-reduced-motion:reduce){.op-oc .oc-pop svg{animation:none!important}}
.oc-gw{display:flex;align-items:center;flex-wrap:wrap;gap:0 10px;width:100%;margin:0 0 2px;padding:6px 0 6px 8px;font:650 14.5px var(--ui,system-ui,sans-serif);color:#1b1e24}.oc-gw>div{display:flex;margin-left:-6px}.oc-gw button{min-width:40px;width:40px;min-height:40px;padding:0;border:0;background:none;color:#8a949b;cursor:pointer;display:grid;place-items:center}.oc-gw button:hover{background:none}.oc-gw svg{width:27px!important;height:27px!important;fill:none}.oc-gw .na{color:#d99a00}.oc-gw .na svg{fill:currentColor}
.oc-kon .oc-gw{justify-content:center;flex-direction:column;padding:0}.oc-kon .oc-gw>div{margin:0}.oc-kon .oc-gw button{width:48px;min-height:46px}.oc-kon .oc-gw svg{width:34px!important;height:34px!important}.oc-kon .oc-dz{min-height:24px;text-align:center;font-size:14px}.oc-dz button{padding:4px 2px;border:0;background:none;color:#254b5d;font:inherit;font-weight:650;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.oc-okno{width:440px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);box-sizing:border-box;padding:20px;border:0;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 18px 60px #14203c40;font:15px/1.45 var(--ui,system-ui,sans-serif);overflow:auto}.oc-okno::backdrop{background:#14203c55}.oc-okno .oc-g{display:flex;align-items:center;gap:10px}.oc-okno h2{flex:1;margin:0;font-size:22px;line-height:1.2;letter-spacing:-.01em}.oc-x{display:grid;place-items:center;width:44px;height:44px;margin:-8px -8px -8px 0;border:0;border-radius:50%;background:#eef1f3;cursor:pointer}.oc-x svg{width:18px;height:18px}
.oc-okno p{margin:6px 0 0;color:#4c5a61}.oc-okno .oc-gw{padding-left:0;margin-top:10px}.oc-okno label{display:block;margin-top:14px;font-weight:650}.oc-okno label small{font-weight:400;color:#6b7078;font-size:13.5px}.oc-okno :is(textarea,input){display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px 13px;border:1px solid #cfd5da;border-radius:12px;background:#fff;color:inherit;font:16px/1.4 var(--ui,system-ui,sans-serif)}.oc-okno textarea{min-height:104px;resize:vertical}.oc-okno .oc-m{font-size:13.5px;color:#6b7078}.oc-okno .oc-e{padding:9px 12px;border-radius:12px;background:#fdecec;color:#8f1d1d}.oc-w{width:100%;min-height:48px;margin-top:16px;border:0;border-radius:13px;background:#306078;color:#fff;font:650 16px var(--ui,system-ui,sans-serif);cursor:pointer}.oc-w:disabled{opacity:.55;cursor:default}
@media(max-width:760px){.op-sc>.op-oc{order:4;grid-column:1/-1;margin-top:2px}.oc-okno{width:auto;max-width:none;margin:auto 8px calc(8px + env(safe-area-inset-bottom,0px));padding:16px}.oc-okno textarea{min-height:88px}}@media(max-width:350px){.op-oc [data-oc=blad]{padding:0 6px}}`;
  let okno = null, teraz = null, t = 0, st = null, szkic = {};

  const czytaj = () => { try { const o = JSON.parse(localStorage.getItem(PAM) || "{}"); return { g: o.g || {}, o: o.o || {} }; } catch { return { g: {}, o: {} }; } };
  const stan = () => st ||= czytaj(), zapisz = () => { try { localStorage.setItem(PAM, JSON.stringify(st)); } catch { /* bez pamięci wybór znika po odświeżeniu */ } };
  const wyslij = (fn, body) => navigator.webdriver ? Promise.resolve(new Response("null")) : fetch(SERWER + fn, { method: "POST", headers: { apikey: KLUCZ, "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });

  /* Licznik wysyłamy chwilę po kliknięciu, żeby zmiana zdania nie zostawiała śladu. Zmiana późniejsza cofa poprzedni głos osobnym licznikiem.
     Wpis: [wybór teraz, co już policzył serwer, numer kroku, tytuł] */
  function odloz() { clearTimeout(t); t = setTimeout(policz, 1500); }
  function policz() {
    clearTimeout(t); const S = stan(), Z = [], P = [], G = { "1": "tak", "-1": "nie" }; for (const [k, w] of Object.entries(S.g)) if (w[0] !== w[1]) { const id = k.split("|")[0]; if (w[1]) Z.push(licznik(G[w[1]] + "-", id, w[2], w[3])); if (w[0]) Z.push(licznik(G[w[0]], id, w[2], w[3])); P.push([S.g, k, w, w[1]]); }
    for (const [id, w] of Object.entries(S.o)) if (w[0] !== w[1]) { if (w[1]) Z.push(licznik(`ocena${w[1]}-`, id)); if (w[0]) Z.push(licznik(`ocena${w[0]}`, id)); P.push([S.o, id, w, w[1]]); } if (!Z.length) return;
    for (const [, , w] of P) w[1] = w[0]; zapisz(); wyslij("licz_ruch", { p_zdarzenia: Z.slice(0, 30).map(z => ({ z })) }).then(r => { if (!r.ok) throw Error(r.status); }).catch(() => { for (const [, , w, b] of P) w[1] = b; zapisz(); }); // nie doszło: spróbujemy przy następnym kliknięciu
  }
  addEventListener("pagehide", policz); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") policz(); });

  /* ---------- sumy głosów wszystkich czytelników ---------- */
  const PAM_L = "plots.opinie.suma", MIN_OCEN = 3; let suma = null, pobieram = null; // średnią pokazujemy od trzech ocen
  /* {nazwa licznika: liczba} → { id: { k: [{ nr, t, tak, nie }], tak, nie, n, s } } */
  function uloz(d) {
    const O = {}, daj = id => O[id] ||= { k: [], tak: 0, nie: 0, n: 0, s: 0 };
    for (const [z, ile] of Object.entries(d || {})) {
      const n = Math.max(0, Math.round(+ile) || 0); if (!n) continue; let m = /^pa\.(tak|nie):([a-z0-9-]+):(\d+)(?:\.(.*))?$/.exec(z);
      if (m) { const o = daj(m[2]), t = m[4] || ""; let k = o.k.find(q => q.nr === +m[3] && (q.t.startsWith(t) || t.startsWith(q.t))); if (!k) o.k.push(k = { nr: +m[3], t, tak: 0, nie: 0 }); if (t.length > k.t.length) k.t = t; k[m[1]] += n; o[m[1]] += n; continue; }
      m = /^pa\.ocena([1-5]):([a-z0-9-]+)$/.exec(z); if (m) { const o = daj(m[2]); o.n += n; o.s += n * m[1]; }
    }
    return O;
  }
  /* w bazie nazwa jest obcięta, a numer mógł się zmienić po dopisaniu kroku: liczy się tytuł, numer tylko gdy tytułu brak */
  const glosy = (id, nr, tytul) => { const w = { tak: 0, nie: 0 }, sl = slug(tytul); for (const k of suma?.o[id]?.k || []) if (k.t ? k.t === sl || (k.t.length > 11 && sl.startsWith(k.t)) : k.nr === nr) { w.tak += k.tak; w.nie += k.nie; } return w; };
  /* suma z serwera obejmuje głos czytelnika, jeśli był wysłany przed jej pobraniem; późniejszą zmianę dodajemy sami */
  function przyKroku() { const k = `${teraz.id}|${slug(teraz.krok)}`, g = glosy(teraz.id, teraz.nr, teraz.krok), ja = stan().g[k]?.[0] || 0, byl = suma?.g[k] || 0; for (const [n, v] of [["tak", 1], ["nie", -1]]) g[n] = Math.max(ja === v ? 1 : 0, g[n] + (ja === v) - (byl === v)); return g; }
  function przyOpowiesci(id) { const o = suma?.o[id] || { n: 0, s: 0, tak: 0, nie: 0 }, ja = stan().o[id]?.[0] || 0, byl = suma?.oc[id] || 0, n = Math.max(ja ? 1 : 0, o.n + !!ja - !!byl), s = o.s + ja - byl; return { tak: o.tak, nie: o.nie, n, sr: n ? Math.min(5, Math.max(1, s / n)) : 0 }; }
  const lp = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c, sr1 = x => x.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function sumy() {
    if (suma) return Promise.resolve(suma); if (pobieram) return pobieram;
    try { const p = JSON.parse(sessionStorage.getItem(PAM_L) || "null"); if (p && Date.now() - p.t < 6e5) { suma = { o: uloz(p.d), g: p.g, oc: p.oc }; return Promise.resolve(suma); } } catch { /* pobierzemy */ }
    if (navigator.webdriver && !window.OPINIE_TEST) return Promise.resolve(null);
    const S = stan(), g = {}, oc = {}; for (const k in S.g) if (S.g[k][1]) g[k] = S.g[k][1]; for (const k in S.o) if (S.o[k][1]) oc[k] = S.o[k][1];
    return pobieram = fetch(SERWER + "atlas_opinie", { headers: { apikey: KLUCZ } }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { suma = { o: uloz(d), g, oc }; try { sessionStorage.setItem(PAM_L, JSON.stringify({ t: Date.now(), d, g, oc })); } catch { /* tylko w pamięci */ } return suma; }).catch(() => null);
  }
  const srednia = id => { const o = przyOpowiesci(id); return o.n >= MIN_OCEN ? `średnia ${sr1(o.sr)} · ${o.n} ${lp(o.n, "ocena", "oceny", "ocen")}` : ""; };
  function wpisz() { // liczby przy pokazanym kroku i na widocznych kartach
    if (teraz && suma) { const g = przyKroku(); for (const [k, n] of [["1", g.tak], ["-1", g.nie]]) for (const b of document.querySelectorAll(`.op-oc [data-oc="${k}"] .oc-n`)) b.textContent = n ? n.toLocaleString("pl-PL") : ""; for (const b of document.querySelectorAll(".oc-sr")) b.textContent = srednia(teraz.id); }
    if (suma) for (const e of document.querySelectorAll("[data-oc-id]")) e.outerHTML = znaczek(e.dataset.ocId);
  }
  /* na karcie opowieści: średnia ocena i liczba łapek w górę */
  function znaczek(id) {
    if (!suma) return `<span class="op-ocn" data-oc-id="${esc(id)}" hidden></span>`; const o = przyOpowiesci(id), T = [];
    if (o.n >= MIN_OCEN) T.push(`<span class="oc-g1" title="Średnia ocena">${GW}${sr1(o.sr)} (${o.n})</span>`); if (o.tak) T.push(`<span title="Łapki w górę">${ic("kciuk-gora")}${o.tak.toLocaleString("pl-PL")}</span>`); return T.length ? `<span class="op-ocn">${T.join("")}</span>` : "";
  }
  /* kolejność „Najlepiej oceniane”: średnia ściągnięta do 4, żeby jedna piątka nie wygrywała ze stu ocenami; łapki rozstrzygają resztę */
  const wynik = id => { const o = przyOpowiesci(id); return o.n || o.tak || o.nie ? (4 * 5 + o.sr * o.n) / (5 + o.n) + (o.tak - o.nie) / (o.tak + o.nie + 10) : null; };

  const gwiazdki = n => `<div role="group" aria-label="Ocena od 1 do 5">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-oc="gw" data-n="${i}" class="${i <= n ? "na" : ""}" aria-pressed="${i === n}" aria-label="${i} z 5">${GW}</button>`).join("")}</div>`;
  /* wiersz pod tekstem kroku */
  function rzad(o, idx) {
    styl();
    const k = o.steps[idx]; teraz = { id: o.id, tytul: o.title, nr: idx + 1, krok: k.title }; const v = stan().g[`${o.id}|${slug(k.title)}`]?.[0] || 0, g = suma ? przyKroku() : { tak: 0, nie: 0 }, lb = x => `<span class="oc-n">${x ? x.toLocaleString("pl-PL") : ""}</span>`; if (!suma) sumy().then(x => x && wpisz());
    return `<div class="op-oc"><button type="button" data-oc="1" aria-pressed="${v === 1}" aria-label="Podoba mi się ten krok" title="Podoba mi się">${ic("kciuk-gora")}${lb(g.tak)}</button><button type="button" data-oc="-1" aria-pressed="${v === -1}" aria-label="Nie podoba mi się ten krok" title="Nie podoba mi się">${ic("kciuk-dol")}${lb(g.nie)}</button><button type="button" data-oc="blad">${ic("flag")}<span>${v === -1 ? "Co poprawić?" : "Zgłoś błąd"}</span></button></div>`;
  }
  /* ekran po ostatnim kroku: same gwiazdki, a po ocenie podziękowanie i możliwość dopisania komentarza */
  function koniec(o) { styl(); const k = o.steps.length, n = stan().o[o.id]?.[0] || 0; teraz = { id: o.id, tytul: o.title, nr: k, krok: o.steps[k - 1].title }; if (!suma) sumy().then(x => x && wpisz()); return `<div class="oc-kon"><div class="oc-gw"><span>Oceń opowieść</span>${gwiazdki(n)}<small class="oc-sr">${srednia(o.id)}</small></div><p class="oc-dz" role="status">${n ? DZ : ""}</p></div>`; }
  const DZ = 'Dziękujemy za ocenę. <button type="button" data-oc="kom">Dodaj komentarz</button>';
  function lapka(b, v) {
    const S = stan(), k = `${teraz.id}|${slug(teraz.krok)}`, w = S.g[k] ||= [0, 0, teraz.nr, teraz.krok]; w[0] = w[0] === v ? 0 : v; w[2] = teraz.nr; w[3] = teraz.krok; zapisz(); odloz();
    for (const e of b.parentElement.querySelectorAll("[data-oc='1'],[data-oc='-1']")) { e.setAttribute("aria-pressed", +e.dataset.oc === w[0]); e.classList.toggle("oc-pop", e === b && !!w[0]); } const o = b.parentElement.querySelector("[data-oc=blad] span"); if (o) o.textContent = w[0] === -1 ? "Co poprawić?" : "Zgłoś błąd"; wpisz(); window.Track?.("opowiesc_lapka", { id: teraz.id, krok: teraz.nr, v: w[0] });
  }
  function ocena(n) { const S = stan(), w = S.o[teraz.id] ||= [0, 0]; w[0] = n; zapisz(); odloz(); for (const e of document.querySelectorAll(".oc-gw button")) { e.classList.toggle("na", +e.dataset.n <= n); e.setAttribute("aria-pressed", +e.dataset.n === n); } wpisz(); window.Track?.("opowiesc_ocena", { id: teraz.id, n }); }

  const TEKST = {
    blad: ["Zgłoś błąd", "Co jest nie tak?", "Na przykład zła data, złe miejsce albo podpis zdjęcia", "Napisz, co jest nie tak.", "Sprawdzimy to miejsce.", "Wróć do opowieści"],
    ocena: ["Dziękujemy za ocenę", "Chcesz coś dodać?", "Co było ciekawe, a czego zabrakło?", "Napisz kilka słów albo zamknij okno. Ocena już jest zapisana.", "Komentarz dotarł.", "Wróć do opowieści"],
    kontakt: ["Napisz do nas", "Wiadomość", "Pomysł na opowieść albo warstwę, pytanie, błąd na mapie", "Napisz kilka słów.", "Wiadomość dotarła.", "Zamknij"]
  };
  /* co czytelnik ma na ekranie: pomaga zrozumieć zdanie „tu jest zła granica” */
  function miejsce() { try { const u = new URL(location.href), c = window.PLOTS?.map?.getCenter?.(); for (const k of ["lang", "braki"]) u.searchParams.delete(k); return { adres: u.href.slice(0, 600), mapa: c ? `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}, przybliżenie ${window.PLOTS.map.getZoom().toFixed(1)}` : null, tryb: window.PlotsState?.get?.("tryb") || "mapa" }; } catch { return { adres: "" }; } }
  const styl = () => { if (!document.getElementById("ocStyl")) document.head.append(Object.assign(document.createElement("style"), { id: "ocStyl", textContent: css })); };
  function otworz(typ) { styl();
    const kon = typ === "kontakt", m = kon ? { id: "", nr: 0, krok: "", tytul: "" } : { ...teraz, typ }, kl = `${typ}|${m.id}|${typ === "blad" ? m.nr : ""}`, bl = typ === "blad", [TY, PY, PH, PUSTO, DOTARLO, WROC] = TEKST[typ], MAX = kon ? 2000 : 600; if (!okno) { okno = document.createElement("dialog"); okno.className = "oc-okno"; okno.setAttribute("aria-labelledby", "ocT"); document.body.append(okno); okno.addEventListener("close", () => window.UIHistory?.dismiss("opinia")); okno.addEventListener("click", e => { if (e.target === okno || e.target.closest(".oc-x,[data-oc-koniec]")) okno.close(); }); }
    okno.innerHTML = `<form novalidate><div class="oc-g"><h2 id="ocT">${TY}</h2><button type="button" class="oc-x" aria-label="Zamknij">${ic("x")}</button></div>${kon ? "" : `<p>${bl ? `${esc(m.tytul)}, krok „${esc(m.krok)}”` : esc(m.tytul)}</p>`}${bl || kon ? "" : `<div class="oc-gw">${gwiazdki(stan().o[m.id]?.[0] || 0)}</div>`}
      <label>${PY}<textarea name="t" rows="${kon ? 5 : 4}" maxlength="${MAX}" placeholder="${PH}">${esc(szkic[kl] || "")}</textarea></label>
      <label>Twój e-mail <small>(nieobowiązkowo)</small><input type="email" name="e" autocomplete="email" inputmode="email" maxlength="120" value="${esc(szkic.e || "")}"></label><p class="oc-m">Podaj go, jeśli chcesz odpowiedź. Do niczego innego go nie użyjemy.${kon ? " Do wiadomości dołączymy adres strony, na której jesteś." : ""}</p><p class="oc-e" role="alert" hidden></p><button class="oc-w">Wyślij</button></form>`;
    const f = okno.querySelector("form"), blad = s => { const e = okno.querySelector(".oc-e"); e.textContent = s; e.hidden = !s; }; f.t.oninput = () => { szkic[kl] = f.t.value; blad(""); }; f.e.oninput = () => { szkic.e = f.e.value; blad(""); };
    f.onsubmit = async e => {
      e.preventDefault(); const tx = f.t.value.trim(), em = f.e.value.trim(), b = f.querySelector(".oc-w"); if (!tx) { blad(PUSTO); return f.t.focus(); } if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { blad("Ten adres e-mail wygląda na niepełny."); return f.e.focus(); }
      b.disabled = true; b.textContent = "Wysyłam…"; const oc = stan().o[m.id]?.[0] || 0, u = `${location.href.split(/[?#]/)[0]}?opowiesc=${m.id}&krok=${m.nr}`;
      try {
        /* serwer przyjmuje 600 znaków uwag, dłuższa wiadomość idzie w całości w kontekście */
        const r = await wyslij("zglos_pytanie", kon ? { p_device: null, p_token: null, p_gra: "polskiatlas", p_typ: "kontakt", p_pytanie: "Wiadomość ze strony", p_poprawna: "", p_powod: "Wiadomość", p_uwagi: tx.slice(0, 600), p_kontekst: { ...miejsce(), email: em || null, ...(tx.length > 600 ? { tresc: tx } : {}), jezyk: document.documentElement.lang || "pl", ekran: `${innerWidth}×${innerHeight}` }, p_strona: "kontakt" }
          : { p_device: null, p_token: null, p_gra: "polskiatlas", p_typ: bl ? "blad" : "ocena", p_pytanie: `${m.tytul}, krok ${m.nr}: ${m.krok}`.slice(0, 400), p_poprawna: "", p_powod: bl ? "Błąd w opowieści" : oc ? `Ocena ${oc} z 5` : "Komentarz do opowieści", p_uwagi: tx.slice(0, 600), p_kontekst: { opowiesc: m.id, krok: m.nr, adres: u, email: em || null, ocena: bl ? null : oc || null, ekran: `${innerWidth}×${innerHeight}` }, p_strona: `opowiesc/${m.id}`.slice(0, 80) });
        if (!r.ok) { const j = await r.json().catch(() => null); throw Error(j?.code === "P0001" ? j.message : ""); } delete szkic[kl]; window.Track?.(kon ? "kontakt" : "opowiesc_opinia", { id: m.id, typ });
        okno.innerHTML = `<div class="oc-g"><h2 id="ocT">Dziękujemy</h2><button type="button" class="oc-x" aria-label="Zamknij">${ic("x")}</button></div><p role="status">${DOTARLO}${em ? " Jeśli będzie trzeba, odpiszemy na podany adres." : ""}</p><button type="button" class="oc-w" data-oc-koniec>${WROC}</button>`; okno.querySelector(".oc-w").focus();
      } catch (x) { b.disabled = false; b.textContent = "Wyślij"; blad(x.message && !/fetch|network|load/i.test(x.message) ? x.message : "Nie udało się wysłać. Sprawdź połączenie i spróbuj ponownie."); }
    };
    if (!okno.open) { okno.inert = false; okno.showModal(); window.UIHistory?.open("opinia", () => okno.close()); } if (!matchMedia("(pointer:coarse)").matches) f.t.focus(); // na telefonie klawiatura wyskakuje dopiero po stuknięciu
  }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-oc]"); if (!b || !teraz) return; e.stopPropagation(); const c = b.dataset.oc; if (c === "blad") otworz("blad"); else if (c === "kom") otworz("ocena"); else if (c === "gw") { ocena(+b.dataset.n); const d = b.closest(".oc-kon")?.querySelector(".oc-dz"); if (d && !d.firstChild) d.innerHTML = DZ; } else lapka(b, +c); });
  const kontakt = () => otworz("kontakt");
  return { rzad, koniec, licznik, slug, kontakt, sumy, liczby: () => !!suma, znaczek, wynik, wpisz, uloz };
})();
