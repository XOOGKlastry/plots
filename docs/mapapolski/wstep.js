/* Wstęp: przy pierwszym wejściu na mapapolski krótko pokazuje, o co tu chodzi. Pierwszy ekran to mapa z kropek (każda to gmina i można
   ją otworzyć), potem cztery obrazki z aplikacji i wybór, od czego zacząć. Mapa wczytuje się w tym czasie pod spodem.
   Decyzję o pokazaniu podejmuje skrypt w <head> portalu (klasa „ze-wstepem”); ponownie: przycisk „?” albo „Jak to działa” w Warstwach. */
window.MPWstep = (() => {
  "use strict";
  const html = document.documentElement, ruch = () => !html.classList.contains("bez-ruchu") && (window.Przejscie?.ruch?.() ?? true);
  const pamietaj = () => { try { localStorage.setItem("mp.wstep", "1"); } catch { /* bez pamięci pokaże się jeszcze raz */ } };
  const ic = n => `<svg viewBox="0 0 256 256" aria-hidden="true"><use href="../icons/phosphor.svg#${n}"/></svg>`;
  const KROKI = [
    { t: "Cała Polska na jednej mapie", p: "Każda kropka to gmina. O każdej możesz tu znaleźć dane, zdjęcia albo ciekawostkę. <b>Dotknij dowolnej.</b>" },
    { i: "map-trifold", k: "Mapa", t: "Sprawdź dowolne miejsce", p: "Wpisz adres albo dotknij mapy. Zobaczysz, co&nbsp;jest w&nbsp;okolicy, czy obowiązuje plan zabudowy i czy grozi tam powódź.", o: 1, a: "Mapa Torunia z panelem wybranego miejsca" },
    { i: "stack", k: "Warstwy", o: "warstwy", t: "Włącz, co chcesz zobaczyć", p: "Zagrożenia, zabytki, drogi, stare mapy: ponad sto warstw. W grupie <b>4FUN</b> zabawa: herby gmin jak witraż, krasnale i śmieszne nazwy.", a: "Mapa Polski z herbami gmin i otwarty panel warstw z grupą 4FUN", z: "Mapa: © OpenStreetMap, GUGiK, herby: Wikimedia Commons" },
    { i: "buildings", k: "Profil", t: "Poznaj swoją gminę", p: "Zdjęcia, ciekawostki, historia i setki liczb. Przy każdej widać, które to miejsce w Polsce.", o: 2, a: "Profil Torunia z najważniejszymi liczbami" },
    { i: "poland", k: "Polska", t: "Porównaj wszystkie gminy", p: "Wybierz temat: gaz, lasy albo wiek mieszkańców. Mapa od razu pokaże, gdzie jest najwięcej, a&nbsp;gdzie najmniej.", o: 3, a: "Mapa Polski z gminami w różnych kolorach" },
    { i: "book-open", k: "Opowieści", t: "Posłuchaj, co&nbsp;opowiada mapa", p: "Smoki, wraki, zaginione wsie i dawne granice. Ponad 50 krótkich historii. Dotknij punktu, a&nbsp;zobaczysz zdjęcie.", o: 4, a: "Opowieść o legendach z otwartym zdjęciem Krzywej Wieży" },
    { i: "chart-bar", k: "Wykresy", t: "Zobacz, jak zmienia się Polska", p: "Porównaj wybraną gminę z sąsiadami, powiatem i krajem. Odczytaj wartość, rocznik i źródło, a potem sprawdź przebieg zmian.", demo: "wykres" },
    { i: "chat-circle", k: "Asystent", t: "Zapytaj mapę po swojemu", p: "Nie musisz znać nazw wszystkich narzędzi. Asystent znajdzie właściwą warstwę, porówna dane i odczyta opowieść. Przeciągnij kulkę, a wskoczy do Warstw.", demo: "kamerdyner" },
    { t: "Od czego zaczynasz?", p: "Wszystko jest za darmo i bez zakładania konta." }];
  const CSS = `
#wstep{position:fixed;inset:0;z-index:50;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);background:#FBFAF5;color:var(--ink);transition:opacity .35s}
#wstep.znika{opacity:0;pointer-events:none}
#wstep .wg{display:flex;align-items:center;justify-content:space-between;padding:14px max(28px,env(safe-area-inset-right)) 0 max(28px,env(safe-area-inset-left))}#wstep .wg .logo{--h:42px}
#wstep button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#wstep .pom{border:0;background:none;min-height:44px;padding:0 14px;border-radius:999px;font-weight:600;font-size:15px;color:var(--muted)}#wstep .pom:hover{background:#EFEEE6}
#wstep .ws{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:min(5vw,72px);align-items:center;width:min(1180px,100%);margin:0 auto;padding:8px 28px;min-height:0}
#wstep .wt{min-width:0;min-height:290px;display:flex;flex-direction:column;justify-content:flex-start}
#wstep .wk{display:flex;align-items:center;gap:8px;margin:0 0 12px;height:24px;font-size:15px;font-weight:700;color:var(--blue)}#wstep .wk svg{width:24px;height:24px;fill:currentColor}
#wstep h1{margin:0;font-size:clamp(30px,4vw,50px);line-height:1.08;letter-spacing:-.025em;outline:none;text-wrap:balance}
#wstep .wt p{margin:16px 0 0;font-size:18px;line-height:1.5;color:#43474f;max-width:31em}#wstep .wt p b{color:var(--ink)}
#wstep .wo{position:relative;height:min(66vh,600px);min-height:0}
#wstep .wo>*{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .4s,transform .5s cubic-bezier(.2,.9,.3,1),visibility 0s .4s;transform:translateX(26px)}
#wstep .wo>.on{opacity:1;visibility:visible;transform:none;transition-delay:0s}
#wstep .wo canvas{width:100%;height:100%;cursor:pointer;touch-action:manipulation}
#wstep .wo figure{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}#wstep figcaption{font-size:12px;color:var(--muted)}#wstep .wo figure img{display:block;width:min(100%,88vh - 40px);height:auto;aspect-ratio:4/3;border-radius:22px;box-shadow:0 0 0 1px rgba(20,30,60,.08),0 20px 60px rgba(20,30,60,.2)}
#wstep .wn{height:54px;margin-top:18px;display:flex}#wstep .wn button{display:flex;align-items:center;gap:10px;min-height:48px;max-width:100%;padding:0 18px 0 14px;border:0;border-radius:999px;background:var(--sel);color:var(--ciemny);font-weight:700;font-size:16px}#wstep .wn svg{width:20px;height:20px;flex:none;fill:currentColor}#wstep .wn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#wstep .wn [hidden]{display:none}
#wstep .wb{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start;overflow:auto;overscroll-behavior:contain}
#wstep .w-demo{margin:0;display:grid;align-content:start;gap:9px;padding:12px;overflow:auto}
#wstep .w-demo-card{padding:18px;border-radius:20px;background:#fff;box-shadow:0 6px 26px #173a4d16;border:1px solid #dfe5df;font-size:15px;color:#294c5b}
#wstep .w-demo-card strong{display:block;font-size:19px;margin-bottom:8px}#wstep .w-demo-card img{width:58px;height:58px;float:left;margin:0 12px 4px 0}
#wstep .w-demo-card p{margin:0 0 8px;line-height:1.35;color:#52666e}#wstep .w-demo-card .w-demo-q{display:flex;flex-direction:column;gap:6px;clear:both}
#wstep .w-demo-card button{min-height:44px;background:#f0f5f2;border:1px solid #d7e3de;border-radius:12px;padding:8px 12px;text-align:left;font-weight:650;font-size:14px}
#wstep .w-demo-card button:hover{background:#e2edef}#wstep .w-demo-card .w-demo-row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}#wstep .w-demo-card .w-demo-row span{padding:5px 10px;border-radius:999px;background:#e6efee;font-size:12px;font-weight:650}
#wstep .w-demo-card .w-demo-k{font-size:11px;color:#64747d;font-weight:700;letter-spacing:.045em}
@media(max-width:767px){#wstep .w-demo-card{padding:12px;border-radius:16px}#wstep .w-demo-card strong{font-size:16px;margin-bottom:5px}#wstep .w-demo-card img{width:43px;height:43px}#wstep .w-demo-card button{font-size:12px;min-height:38px}#wstep .w-demo-card p{font-size:12px}#wstep .w-demo-card .w-demo-q{gap:4px}#wstep .w-demo{padding:2px}}

#wstep .wb>*{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:132px;padding:18px;border:0;border-radius:22px;background:var(--c);text-align:left;text-decoration:none;color:var(--ink);font-size:14.5px;line-height:1.35;transition:transform .2s cubic-bezier(.3,1.4,.5,1)}#wstep .wb>*:hover{transform:translateY(-3px)}#wstep .wb>*:active{transform:scale(.97)}
#wstep .wb b{font-size:19px;letter-spacing:-.01em}#wstep .wb svg,#wstep .wb img{width:34px;height:34px;margin-bottom:auto;color:var(--d);fill:currentColor}#wstep .wb img{width:44px;height:44px}
#wstep .wb .wh{grid-column:1/3;min-height:104px;justify-content:flex-end;color:#fff;background:linear-gradient(90deg,rgba(20,14,8,.86) 35%,rgba(20,14,8,.1) 85%),url(wstep/herby-pas.webp) center/cover}
#wstep .wd{display:flex;align-items:center;gap:16px;width:min(1180px,100%);margin:0 auto;padding:10px 28px calc(24px + env(safe-area-inset-bottom))}
#wstep .wd i{width:8px;height:8px;border-radius:4px;background:#d5d8df;transition:width .3s,background .3s}#wstep .wd i.on{width:24px;background:var(--blue)}#wstep .wd>div{display:flex;gap:7px;margin-right:auto}
#wstep .dal,#wstep .wst{white-space:nowrap;min-height:52px;padding:0 26px;border:0;border-radius:999px;font-weight:700;font-size:17px}#wstep .dal{background:var(--blue);color:#fff}#wstep .dal:hover{background:var(--ciemny)}#wstep .wst{background:#EBEAE1}#wstep .wst[disabled]{visibility:hidden}
html.bez-ruchu #wstep,html.bez-ruchu #wstep *{transition:none!important}
@media(max-width:767px){#wstep .wg{padding:calc(10px + env(safe-area-inset-top)) 12px 0 18px}#wstep .wg .logo{--h:32px}
  #wstep .ws{grid-template:minmax(0,1fr) auto/minmax(0,1fr);gap:14px;padding:10px 20px 0;align-items:stretch}#wstep .wo{order:-1;height:auto}#wstep .wt{min-height:226px;justify-content:flex-start}
  #wstep .wk{margin-bottom:6px;font-size:14px}#wstep h1{font-size:28px}#wstep .wt p{margin-top:9px;font-size:16px;line-height:1.45}#wstep .wn{margin-top:12px}#wstep .wo figure img{border-radius:18px;width:min(100%,(100dvh - 430px)*1.33)}
  #wstep .wb{gap:10px}#wstep .wb .wh{min-height:78px}#wstep .wb>*{min-height:0;padding:14px;font-size:13px;border-radius:18px}#wstep .wb b{font-size:16px}#wstep .wb svg{width:28px;height:28px}#wstep .wb img{width:34px;height:34px}
  #wstep .wd>div{gap:5px}#wstep .wd i{width:6px;height:6px}#wstep .wd i.on{width:16px}#wstep .wd{padding:8px 20px calc(16px + env(safe-area-inset-bottom));gap:10px}#wstep .dal,#wstep .wst{padding:0 20px;font-size:16px}}
@media(max-width:767px) and (max-height:700px){#wstep .wt{min-height:196px}#wstep h1{font-size:24px}#wstep .wt p{font-size:15px}}
@media(max-height:480px){#wstep .wg{padding-top:6px}#wstep .wg .logo{--h:26px}#wstep .ws{grid-template:minmax(0,1fr)/1fr 1fr}#wstep .wo{order:0;height:100%}#wstep .wo figure img{width:min(100%,(100dvh - 150px)*1.33)}#wstep .wt{min-height:0}#wstep h1{font-size:22px}#wstep .wt p{font-size:14px;margin-top:6px}#wstep .wn{margin-top:6px}#wstep .wd{padding:4px 28px 8px}#wstep .dal,#wstep .wst{min-height:44px}}`;

  let box = null, nr = 0, punkty = [], wybr = null, klatka = 0, t0 = 0, bylo = null;
  const $ = q => box.querySelector(q);
  // kolory warstw ze znaku, z północy na południe: morski, szałwia, piasek (ciemniejszy niż w logo, żeby kropki było widać)
  const PAS = [[48, 96, 120], [96, 147, 134], [201, 165, 92]], kolor = t => { const u = Math.max(0, Math.min(.999, t)) * 2, i = u | 0, a = PAS[i], b = PAS[i + 1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * (u - i))).join()})`; };

  /* ---------- mapa z kropek ---------- */
  const uklad = () => { const c = $("canvas"), w = c.clientWidth, h = c.clientHeight, s = Math.min(w / 6.35, h / 6.05); return { c, w, h, s, x: lo => w / 2 + (lo - 19.12) * .616 * s, y: la => h / 2 - (la - 51.93) * s }; };
  function rysuj(t) {
    if (!box || nr) return; const u = uklad(), g = u.c.getContext("2d"), d = Math.min(2, devicePixelRatio || 1); if (!u.w) return;
    if (u.c.width !== Math.round(u.w * d)) { u.c.width = Math.round(u.w * d); u.c.height = Math.round(u.h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, u.w, u.h); t0 = t0 || t; const f = ruch() ? (t - t0) / 1500 : 9, r = Math.max(1.7, u.s * .031);
    for (const p of punkty) { const a = Math.max(0, Math.min(1, (f - (54.9 - p[1]) / 5.9 * .6) / .4)); if (!a) continue; const e = 1 - (1 - a) ** 3;
      g.fillStyle = kolor((54.9 - p[1]) / 5.9); g.globalAlpha = wybr ? .5 * e : e; g.beginPath(); g.arc(u.x(p[0]), u.y(p[1]) - (1 - e) * 26, r * e, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (wybr) { const x = u.x(wybr[0]), y = u.y(wybr[1]); g.fillStyle = "rgba(214,84,40,.24)"; g.beginPath(); g.arc(x, y, r * 5.5, 0, 7); g.fill(); g.fillStyle = "#D65428"; g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r * 2.8, 0, 7); g.fill(); g.stroke(); }
    if (f < 1.05) klatka = requestAnimationFrame(rysuj);
  }
  const odswiez = () => { cancelAnimationFrame(klatka); klatka = requestAnimationFrame(rysuj); };
  function wskaz(e) { const u = uklad(), b = u.c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 34, w = null;
    for (const p of punkty) { const d = Math.hypot(u.x(p[0]) - x, u.y(p[1]) - y); if (d < m) { m = d; w = p; } }
    if (!w || w === wybr) return; wybr = w; const n = $(".wn button"); n.hidden = false; n.querySelector("span").textContent = `Otwórz: ${w[2]}`; odswiez(); }

  /* ---------- przejście do aplikacji ---------- */
  const ramka = () => document.querySelector("iframe")?.contentWindow;
  async function gotowa() { for (let i = 0; i < 150; i++) { const w = ramka(); try { if (w?.PlotsState && w.PLOTS_GMINY && w.Dashboard) return w; } catch { return null; } await new Promise(r => setTimeout(r, 100)); } return null; }
  const zakladka = async t => { zamknij(); if (await gotowa()) document.querySelector(`nav [data-t="${t}"]`)?.click(); };
  const IDZ = {
    adres: async () => { zamknij(); const w = await gotowa(); w?.document.querySelector("#search input")?.focus(); },
    gmina: () => zakladka("profil"), opowiesci: () => zakladka("opowiesci"),
    wykresy: () => zakladka("dashboard"),
    kamerdyner: async e => { const q=e?.dataset?.pytanie||null; zamknij(); const w=await gotowa(); if(!w)return; await w.Dashboard.go("mapa"); for(let i=0;i<50&&!(w.AsystentMapy||w.Kamerdyner);i++)await new Promise(r=>setTimeout(r,100)); (w.AsystentMapy||w.Kamerdyner)?.show(q); },
    warstwy: async () => { zamknij(); (await gotowa())?.HerbyMapa?.warstwa(); },
    kropka: async () => { const k = wybr?.[3]; zamknij(); const w = await gotowa(); if (w && k) { await w.PLOTS_GMINY.select(k, true); w.PLOTS_GMINY.openDetails(); } } };

  function krok(i) {
    nr = Math.max(0, Math.min(KROKI.length - 1, i)); const k = KROKI[nr], koniec = nr === KROKI.length - 1;
    $(".wt").innerHTML = `${k.i ? `<div class="wk">${ic(k.i)}${k.k}</div>` : ""}<h1 tabindex="-1">${k.t}</h1><p>${k.p}</p>${nr ? "" : `<div class="wn"><button type="button" data-idz="kropka" hidden>${ic("buildings")}<span></span></button></div>`}`;
    if (!nr && wybr) { const n = $(".wn button"); n.hidden = false; n.querySelector("span").textContent = `Otwórz: ${wybr[2]}`; }
    [...$(".wo").children].forEach((e, j) => e.classList.toggle("on", j === nr)); [...box.querySelectorAll(".wd i")].forEach((e, j) => e.classList.toggle("on", j === nr));
    box.querySelectorAll(".wo img[data-src]").forEach((e, j) => { if (j <= nr) { e.src = e.dataset.src; e.removeAttribute("data-src"); } }); // następny obrazek z wyprzedzeniem
    $(".wst").disabled = !nr; $(".dal").textContent = koniec ? "Pokaż mapę" : nr ? "Dalej" : "Jak to działa"; $(".pom").style.visibility = koniec ? "hidden" : "";
    if (!nr) odswiez(); $("h1").focus({ preventScroll: true });
  }
  const klaw = e => { if (e.key === "Escape") zamknij(); else if (e.key === "ArrowRight" && nr < KROKI.length - 1) krok(nr + 1); else if (e.key === "ArrowLeft" && nr) krok(nr - 1); };
  const reszta = on => document.querySelectorAll("body>:not(#wstep):not(script)").forEach(e => { e.inert = on; });

  async function pokaz() {
    if (box) return; bylo = document.activeElement; nr = 0; wybr = null; t0 = 0;
    if (!document.getElementById("wstepStyl")) { const s = document.createElement("style"); s.id = "wstepStyl"; s.textContent = CSS; document.head.append(s); }
    box = document.createElement("section"); box.id = "wstep"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Jak działa mapapolski");
    box.innerHTML = `<div class="wg"><div class="logo"><img src="logo.svg" alt="mapapolski.com" width="320" height="48"></div><button type="button" class="pom" data-koniec>Pomiń</button></div>
      <div class="ws"><div class="wt"></div><div class="wo"><canvas role="img" aria-label="Mapa Polski z kropek, każda to jedna gmina"></canvas>${KROKI.slice(1,-1).map(k => k.a ? `<figure><img data-src="wstep/${k.o}.webp" alt="${k.a}" width="800" height="600"><figcaption>${k.z || "Mapa: © OpenStreetMap, GUGiK"}</figcaption></figure>` : k.demo === "wykres" ? `<div class="w-demo"><div class="w-demo-card"><span class="w-demo-k">WYPRÓBUJ PRAWDZIWE DANE</span><strong>Mieszkańcy · Tychy</strong><p>Wybierz wskaźnik i rok. Porównaj z innymi gminami albo zobacz, jak zmieniał się w czasie.</p><div class="w-demo-row"><span>Gmina</span><span>Powiat</span><span>Województwo</span><span>Polska</span></div><div class="w-demo-q"><button data-idz="kamerdyner" data-pytanie="Ile mieszkańców ma Tychy?">Sprawdź wartość i źródło →</button><button data-idz="kamerdyner" data-pytanie="Pokaż wykres ludności w Tychach">Zobacz wykres →</button><button data-idz="wykresy">Otwórz Wykresy →</button></div></div></div>` : `<div class="w-demo"><div class="w-demo-card"><img src="kulka.svg" alt=""><strong>Jak mogę Ci pomóc?</strong><p>Kliknij przykład, porozmawiaj z Asystentem lub posłuchaj opowieści.</p><div class="w-demo-q"><button data-idz="kamerdyner" data-pytanie="Włącz zagrożenie powodziowe">Czy grozi mi powódź?</button><button data-idz="kamerdyner" data-pytanie="Pokaż stare mapy">Otwórz starą mapę</button><button data-idz="kamerdyner" data-pytanie="Opowiedz o zaborach">Pokaż opowieść o zaborach</button><button data-idz="kamerdyner">Wpisz własne pytanie →</button></div></div></div>`).join("")}
        <div class="wb"><button type="button" data-idz="kamerdyner" style="--c:#E7EFEB;--d:#306078"><img src="kulka.svg" alt=""><b>Zapytaj mapę</b>pomoc i podpowiedzi</button><button type="button" class="wh" data-idz="warstwy"><b>Warstwy 4FUN</b>herby gmin, krasnale, śmieszne nazwy</button><button type="button" data-idz="adres" style="--c:#E3EDF1;--d:#306078">${ic("magnifying-glass")}<b>Znajdź adres</b>Twój dom i okolica</button><button type="button" data-idz="gmina" style="--c:#F6EDD3;--d:#8A6416">${ic("buildings")}<b>Moja gmina</b>zdjęcia, liczby, ciekawostki</button>
        <button type="button" data-idz="opowiesci" style="--c:#F9E6DC;--d:#A84B24">${ic("book-open")}<b>Opowieści</b>krótkie historie na mapie</button><a href="../../Miasta-pl/" data-przejscie="#7DB36B" style="--c:#E6F3DF"><img src="kulka.svg" alt=""><b>PolskoZnawca</b>gra o geografii Polski</a></div></div></div>
      <div class="wd"><div aria-hidden="true">${KROKI.map(() => "<i></i>").join("")}</div><button type="button" class="wst">Wstecz</button><button type="button" class="dal"></button></div>`;
    document.body.append(box); reszta(true); html.classList.remove("ze-wstepem"); krok(0);
    box.addEventListener("click", e => { const i = e.target.closest("[data-idz]"); if (i) IDZ[i.dataset.idz]?.(i); else if (e.target.closest("[data-koniec]")) zamknij(); else if (e.target.closest(".dal")) nr === KROKI.length - 1 ? zamknij() : krok(nr + 1); else if (e.target.closest(".wst")) krok(nr - 1); else if (e.target.closest("a[data-przejscie]")) pamietaj(); });
    const c = $("canvas"); c.addEventListener("pointermove", e => { if (e.pointerType === "mouse") wskaz(e); }); c.addEventListener("pointerdown", wskaz); c.addEventListener("click", e => { wskaz(e); });
    let x0 = null; box.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) { if (dx < 0 && nr < KROKI.length - 1) krok(nr + 1); else if (dx > 0 && nr) krok(nr - 1); } }, { passive: true });
    addEventListener("keydown", klaw); addEventListener("resize", odswiez);
    if (!punkty.length) punkty = await fetch("kropki.json").then(r => r.json()).catch(() => []);
    t0 = 0; if (box) odswiez();
  }
  function zamknij() {
    if (!box) return; pamietaj(); const b = box; box = null; cancelAnimationFrame(klatka); removeEventListener("keydown", klaw); removeEventListener("resize", odswiez);
    reszta(false); b.classList.add("znika"); setTimeout(() => b.remove(), ruch() ? 350 : 0); bylo?.focus?.(); dispatchEvent(new Event("mp:wstep-koniec"));
  }
  if (html.classList.contains("ze-wstepem")) pokaz();
  return { pokaz, otwarty: () => !!box };
})();
