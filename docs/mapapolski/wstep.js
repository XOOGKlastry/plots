/* Wstęp portalu: naturalna ciągła roleta, każdy rozdział pokazuje rzeczywiste
   narzędzie i pozwala przejść do niego od razu. Mapa ładuje się pod spodem. */
window.MPWstep = (() => {
  "use strict";
  const html = document.documentElement;
  const ruch = () => !html.classList.contains("bez-ruchu") && (window.Przejscie?.ruch?.() ?? true) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pamietaj = () => { try { localStorage.setItem("mp.wstep", "1"); } catch { /* bez pamięci pokaże się jeszcze raz */ } };
  const ic = n => `<svg viewBox="0 0 256 256" aria-hidden="true"><use href="../icons/phosphor.svg#${n}"/></svg>`;
  const KROKI = [
    { id:"mapa", i:"map-trifold", k:"Mapa", t:"Zacznij od miejsca, które znasz.", p:"Twój dom, miejsce pracy, działka albo cel wycieczki. Wpisz nazwę i sprawdź, co mówi o nim mapa.", bullets:["Adresy i granice działek","Planowanie przestrzenne i zagrożenia","Zdjęcia z lotu ptaka i otoczenie"], o:1,a:"Mapa Torunia z panelem wybranego miejsca", action:"adres", cta:"Znajdź miejsce" },
    { id:"warstwy", i:"stack", k:"Warstwy",t:"Zmieniaj mapę jednym dotknięciem.", p:"Od zabytków i kolei po powodzie, lasy, energię i plany miejscowe. Wybieraj temat, zamiast oglądać wszystko naraz.", bullets:["Mapy współczesne i archiwalne","Warstwy tematyczne z różnych źródeł","4FUN: herby jak witraż, krasnale i niezwykłe nazwy"], o:"warstwy",a:"Mapa Polski z herbami gmin i otwarty panel warstw z grupą 4FUN", z:"Mapa: © OpenStreetMap, GUGiK; herby: Wikimedia Commons",action:"warstwy",cta:"Otwórz Warstwy" },
    { id:"profil", i:"buildings", k:"Profil gminy",t:"Spójrz na swoją gminę z bliska.",p:"Nie tylko liczby. Poznaj historię, lokalne ciekawostki, zdjęcia oraz to, czym gmina wyróżnia się w Polsce.",bullets:["Ludność, migracje, gospodarka i środowisko","Rankingi z objaśnieniami i latami danych","Prezentacje i ciekawostki ze źródłami"],o:2,a:"Profil Torunia z najważniejszymi liczbami",action:"gmina",cta:"Poznaj gminę" },
    { id:"polska",i:"poland",k:"Polska",t:"Zobacz, czym różnią się regiony.",p:"Zmień wskaźnik, a cała Polska nabierze nowych kolorów. Odszukaj tendencje, kontrasty i rekordy w skali kraju.",bullets:["Wybór wskaźnika i rocznika","Porównanie gmin i czytelna legenda","Od wartości do zmian w czasie"],o:3,a:"Mapa Polski z gminami w różnych kolorach",action:"polska",cta:"Porównaj Polskę" },
    { id:"wykresy",i:"chart-bar",k:"Wykresy",t:"Liczby też mają swoją historię.",p:"Sprawdź, jak zmienia się wybrane miejsce, zestaw je z innymi i zobacz, kiedy nastąpił wzrost lub spadek.",bullets:["Wartość, rok i źródło","Porównaj gminy, powiaty i kraj","Prześledź zmianę na przestrzeni lat"],demo:"wykres",action:"wykresy",cta:"Otwórz Wykresy" },
    { id:"opowiesci",i:"book-open",k:"Opowieści",t:"Cofnij czas. Zobacz, co tu było.",p:"Smoki, wraki, zaginione wsie, zabory i miasta powstające od podstaw. Odkrywaj je na mapach, zdjęciach i animacjach, krok po kroku.",bullets:["Historyczne podkłady mapowe","Strażnik czasu i ruchome sceny","Opowieści, które możesz też odsłuchać"],o:4,a:"Opowieść o legendach z otwartym zdjęciem Krzywej Wieży",action:"opowiesci",cta:"Zobacz opowieści" },
    { id:"asystent",i:"chat-circle",k:"Asystent",t:"Nie wiesz, od czego zacząć? Zapytaj.",p:"Twój przewodnik po portalu pamięta, o jakiej gminie rozmawiacie. Pomaga znaleźć liczby, źródła, warstwy i związane z miejscem opowieści.",bullets:["Napisz po prostu „Tychy”, a potem „ludność”","Przeciągnij Asystenta, żeby schować go do Warstw","Wpisz „od nowa”, żeby zmienić kontekst"],demo:"asystent",action:"kamerdyner",cta:"Porozmawiaj z Asystentem" }
  ];
  let box = null, punkty = [], wybr = null, klatka = 0, scrollFrame = 0, t0 = 0, bylo = null, observer = null, inertStates = [];
  const $ = q => box?.querySelector(q);

  // Kolory znaku portalu: morski, szałwia, piasek. Jeden punkt = jedna gmina.
  const PAS = [[48,96,120],[96,147,134],[201,165,92]];
  const kolor = t => { const u=Math.max(0,Math.min(.999,t))*2,i=u|0,a=PAS[i],b=PAS[i+1];return `rgb(${a.map((v,j)=>Math.round(v+(b[j]-v)*(u-i))).join()})`; };
  function uklad(){
    const c=$("canvas"),w=c.clientWidth,h=c.clientHeight,s=Math.min(w/6.35,h/6.05);
    return {c,w,h,s,x:lo=>w/2+(lo-19.12)*.616*s,y:la=>h/2-(la-51.93)*s};
  }
  function rysuj(t){
    if(!box)return;const u=uklad(),g=u.c.getContext("2d"),d=Math.min(2,devicePixelRatio||1);if(!u.w||!u.h||!g)return;
    const W=Math.round(u.w*d),H=Math.round(u.h*d);if(u.c.width!==W||u.c.height!==H){u.c.width=W;u.c.height=H;}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,u.w,u.h);t0=t0||t;
    const f=ruch()?(t-t0)/1350:9,r=Math.max(1.35,u.s*.029);
    for(const p of punkty){const a=Math.max(0,Math.min(1,(f-(54.9-p[1])/5.9*.6)/.4));if(!a)continue;const e=1-(1-a)**3;
      g.fillStyle=kolor((54.9-p[1])/5.9);g.globalAlpha=wybr?.[3]===p[3]?1:wybr?.[3]? .64*e:e;g.beginPath();g.arc(u.x(p[0]),u.y(p[1])-(1-e)*20,r*e,0,7);g.fill();}
    g.globalAlpha=1;
    if(wybr){const x=u.x(wybr[0]),y=u.y(wybr[1]);g.fillStyle="rgba(214,84,40,.22)";g.beginPath();g.arc(x,y,r*5.5,0,7);g.fill();g.fillStyle="#D65428";g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.arc(x,y,r*2.7,0,7);g.fill();g.stroke();}
    if(f<1.05)klatka=requestAnimationFrame(rysuj);
  }
  function odswiez(){cancelAnimationFrame(klatka);if(box)klatka=requestAnimationFrame(rysuj);}
  function wybierz(w){
    if(!box||!w||w===wybr)return;wybr=w;
    $(".w-selected").textContent=w[2]+" · wybrana gmina";
    $(".w-open-place").hidden=false;$(".w-open-place").textContent="Otwórz "+w[2];
    box.querySelectorAll("[data-teryt]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.teryt===w[3])));odswiez();
  }
  function wskaz(e){
    if(!punkty.length)return;const u=uklad(),b=u.c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    let m=23,w=null;for(const p of punkty){const d=Math.hypot(u.x(p[0])-x,u.y(p[1])-y);if(d<m){m=d;w=p;}}
    if(w)wybierz(w);
  }

  /* Otwieranie rzeczywistych modułów ramki portalu przez istniejące API. */
  const ramka = () => document.querySelector("iframe")?.contentWindow;
  async function gotowa(){for(let i=0;i<150;i++){const w=ramka();try{if(w?.PlotsState&&w.PLOTS_GMINY&&w.Dashboard)return w;}catch{return null;}await new Promise(r=>setTimeout(r,100));}return null;}
  const zakladka = async t => {zamknij();if(await gotowa())document.querySelector(`nav [data-t="${t}"]`)?.click();};
  async function doMapy(){
    zamknij();const w=await gotowa();if(!w)return null;
    const dialog=w.document.querySelector("#gminaDialog[open]");dialog?.close();
    await w.Dashboard.go("mapa");return w;
  }
  const IDZ = {
    mapa:()=>zakladka("mapa"),adres:async()=>{const w=await doMapy();w?.document.querySelector("#search input")?.focus();},
    gmina:()=>zakladka("profil"),polska:()=>zakladka("statystyki"),opowiesci:()=>zakladka("opowiesci"),wykresy:()=>zakladka("dashboard"),
    warstwy:async()=>{const w=await doMapy();w?.PLOTS?.openLayers?.();},
    czteryfun:async()=>{const w=await doMapy();w?.HerbyMapa?.warstwa();},
    kamerdyner:async e=>{const q=e?.dataset?.pytanie||null,w=await doMapy();if(!w)return;for(let i=0;i<50&&!(w.AsystentMapy||w.Kamerdyner);i++)await new Promise(r=>setTimeout(r,100));(w.AsystentMapy||w.Kamerdyner)?.show(q);},
    kropka:async()=>{const k=wybr?.[3];if(!k)return;const w=await doMapy();if(w){await w.PLOTS_GMINY.select(k,true);w.PLOTS_GMINY.openDetails();}}
  };
  const button = (action,label,icon="arrow-right") => `<button type="button" class="w-action" data-idz="${action}">${label}${ic(icon)}</button>`;
  function preview(k){
    if(k.o)return `<figure class="w-screen"><div class="w-window" aria-hidden="true"><i></i><i></i><i></i><span>mapapolski.com · ${k.k}</span></div><img src="wstep/${k.o}.webp" loading="lazy" decoding="async" alt="${k.a}" width="800" height="600"><figcaption>${k.z||"Rzeczywisty widok portalu · Mapa: © OpenStreetMap, GUGiK"}</figcaption></figure>`;
    if(k.demo==="wykres"){
      // Historyczny przykład z data/gus-energia.json, ludnosc (BDL 72305), TERYT 2477011.
      // Właściwe narzędzie pokazuje wszystkie dostępne roczniki, w tym nowsze.
      const values=[[2023,122045],[2024,121063],[2025,120081]],format=n=>n.toLocaleString("pl-PL");
      return `<div class="w-demo"><div class="w-demo-head"><div><strong>Tychy · ludność</strong><small>Przykład rzeczywistych danych GUS BDL</small></div></div><div class="w-data"><small>2025 · mieszkańcy</small><strong>${format(120081)}</strong><div class="w-bar-chart" role="img" aria-label="Liczba mieszkańców: 2023 – 122045; 2024 – 121063; 2025 – 120081. Skala od zera.">${values.map(([y,v])=>`<div class="w-bar"><b>${y}</b><span><i style="width:${v/125000*100}%"></i></span><b>${format(v)}</b></div>`).join("")}</div><div class="w-data-note">Przykład 2023–2025 · skala od zera · GUS BDL, zmienna 72305</div></div><div class="w-demo-q"><button type="button" data-idz="kamerdyner" data-pytanie="Ile mieszkańców ma Tychy?">Sprawdź bieżącą wartość i źródło</button><button type="button" data-idz="kamerdyner" data-pytanie="Pokaż wykres ludności w Tychach">Zobacz wykres i porównania</button></div></div>`;
    }
    return `<div class="w-demo"><div class="w-demo-head"><img src="asystent.svg?v=3" alt="" width="68" height="68"><div><strong>Asystent mapy</strong><small>Twój przewodnik po Polsce</small></div></div><div class="w-bubble">Cześć! Wybierz przykład, a od razu pokażę Ci odpowiednie narzędzie na mapie.</div><div class="w-demo-q"><button type="button" data-idz="kamerdyner" data-pytanie="Tychy ludność">Tychy · ludność i opowieści</button><button type="button" data-idz="kamerdyner" data-pytanie="Włącz zagrożenie powodziowe">Czy grozi mi powódź?</button><button type="button" data-idz="kamerdyner" data-pytanie="Pokaż stare mapy">Otwórz starą mapę</button><button type="button" data-idz="kamerdyner" data-pytanie="Opowiedz o zaborach">Opowiedz o zaborach</button><button type="button" data-idz="kamerdyner">Wpisz własne pytanie</button></div></div>`;
  }
  function chapter(k,i){
    return `<section class="w-chapter" id="w-${k.id}" data-chapter="${k.k}" aria-labelledby="w-h-${k.id}"><span class="w-number" aria-hidden="true">${String(i+1).padStart(2,"0")}</span><div class="w-body"><div class="w-kicker">${ic(k.i)}${k.k}</div><h2 id="w-h-${k.id}">${k.t}</h2><p>${k.p}</p><ul>${k.bullets.map(b=>`<li>${b}</li>`).join("")}</ul>${button(k.action,k.cta)}</div>${preview(k)}</section>`;
  }
  function startTiles(){
    return `<div class="wb"><button type="button" data-idz="adres">${ic("magnifying-glass")}<b>Znajdź adres</b>Twój dom i okolica</button><button type="button" data-idz="gmina">${ic("buildings")}<b>Moja gmina</b>Zdjęcia, liczby i ciekawostki</button><button type="button" data-idz="kamerdyner"><img src="asystent.svg?v=3" alt=""><b>Zapytaj mapę</b>Asystent i podpowiedzi</button><button type="button" data-idz="polska">${ic("poland")}<b>Porównaj Polskę</b>Wskaźniki na mapie</button><button type="button" data-idz="warstwy">${ic("stack")}<b>Warstwy 4FUN</b>Herby, krasnale, nietypowe nazwy</button><a href="../../Miasta-pl/" data-przejscie="#7DB36B"><img src="kulka.svg" alt=""><b>PolskoZnawca</b>Gra o geografii Polski</a></div>`;
  }
  function updateScroll(){
    scrollFrame=0;if(!box)return;
    const max=Math.max(1,box.scrollHeight-box.clientHeight),p=Math.max(0,Math.min(1,box.scrollTop/max));
    $(".w-progress span").style.transform=`scaleX(${p})`;
    $(".w-progress").setAttribute("aria-valuenow",String(Math.round(p*100)));
    const ref=box.getBoundingClientRect().top+Math.min(240,box.clientHeight*.35);let title="Wprowadzenie";
    for(const s of box.querySelectorAll("[data-chapter]"))if(s.getBoundingClientRect().top<=ref)title=s.dataset.chapter;
    $(".w-current").textContent=title;
  }
  const onScroll=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);};
  function scrollToChapter(id){const s=$(id);if(!s)return;s.scrollIntoView({block:"start",behavior:ruch()?"smooth":"auto"});}
  function klaw(e){
    if(!box)return;
    if(e.key==="Escape"){e.preventDefault();zamknij();return;}
    if(e.key!=="Tab")return;
    const focusable=[...box.querySelectorAll("button:not([disabled]):not([hidden]),a[href],input:not([disabled])")].filter(x=>x.getClientRects().length);
    if(!focusable.length)return;const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  function reszta(on){
    if(on){inertStates=[...document.querySelectorAll("body>:not(#wstep):not(script)")].map(e=>[e,e.inert]);for(const [e] of inertStates)e.inert=true;}
    else{for(const [e,old] of inertStates)e.inert=old;inertStates=[];}
  }
  async function pokaz(){
    if(box)return;bylo=document.activeElement;wybr=null;t0=0;
    box=document.createElement("section");box.id="wstep";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Poznaj możliwości mapapolski");
    box.innerHTML=`<header class="w-top"><div class="w-logo"><img src="logo.svg" alt="mapapolski.com" width="320" height="48"></div><div class="w-top-actions"><span class="w-current" aria-hidden="true">Wprowadzenie</span><button type="button" class="pom" data-koniec><span>Pomiń</span> · do mapy</button></div><div class="w-progress" role="progressbar" aria-label="Postęp wprowadzenia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></header>
    <main class="w-wrap"><section class="w-hero" data-chapter="Wprowadzenie"><div class="w-hero-copy"><div class="w-kicker">Odkrywaj Polskę na nowo</div><h1>Polska.<br><em>Warstwa po warstwie.</em></h1><p class="w-lead">Jedna mapa, tysiące miejsc i historii. Poznaj swoją okolicę, porównuj dane i podróżuj w czasie.</p><div class="w-facts"><span><b data-count>Każda</b> gmina</span><span>Mapy i dane</span><span>Historia i ciekawostki</span></div><div class="w-actions"><button type="button" class="w-btn" data-scroll="w-mapa">Odkrywaj w dół${ic("arrow-down")}</button><button type="button" class="w-btn secondary" data-koniec>Otwórz mapę</button></div></div>
    <div class="w-mapcard"><div class="w-mapmeta"><b>Mapa gmin</b><span>Dotknij kropki</span></div><canvas role="img" aria-label="Mapa Polski z kropek, każda to jedna gmina. Możesz także użyć przycisków pod mapą."></canvas><div class="w-chips"><button type="button" class="w-chip" data-teryt="2477011" aria-pressed="false">Tychy</button><button type="button" class="w-chip" data-teryt="1465011" aria-pressed="false">Warszawa</button><button type="button" class="w-chip" data-teryt="1261011" aria-pressed="false">Kraków</button></div><div class="w-selection"><span class="w-selected" role="status">Wybierz gminę na mapie.</span><button type="button" class="w-open-place" data-idz="kropka" hidden>Otwórz profil</button></div></div></section>
    <div class="w-nextline">Przewijaj, by odkrywać</div><div class="w-chapters">${KROKI.map(chapter).join("")}</div>
    <section class="w-final" data-chapter="Zaczynamy"><div class="w-kicker" style="color:#d8e6d9">Teraz Twoja kolej</div><h2>Od czego zaczynasz?</h2><p>Wejdź od razu w wybrany moduł. Wszystko jest dostępne bez zakładania konta.</p>${startTiles()}<button type="button" class="w-btn" data-koniec>Przejdź do mapy${ic("arrow-right")}</button></section>
    <footer class="w-footer">mapapolski.com · mapa, dane i polskie historie</footer></main>`;
    document.body.append(box);reszta(true);html.classList.remove("ze-wstepem");
    const current=box;
    box.addEventListener("click",e=>{const action=e.target.closest("[data-idz]"),scroll=e.target.closest("[data-scroll]"),dot=e.target.closest("[data-teryt]");if(action)void IDZ[action.dataset.idz]?.(action);else if(scroll)scrollToChapter("#"+scroll.dataset.scroll);else if(dot)wybierz(punkty.find(p=>p[3]===dot.dataset.teryt));else if(e.target.closest("[data-koniec]"))zamknij();else if(e.target.closest("a[data-przejscie]"))pamietaj();});
    $("canvas").addEventListener("click",wskaz);
    box.addEventListener("scroll",onScroll,{passive:true});
    addEventListener("keydown",klaw);addEventListener("resize",odswiez);addEventListener("resize",onScroll);
    if(typeof IntersectionObserver==="function"){observer=new IntersectionObserver(entries=>{for(const ent of entries)if(ent.isIntersecting){ent.target.classList.add("w-visible");observer?.unobserve(ent.target);}}, {root:box,threshold:.1});box.querySelectorAll(".w-chapter").forEach(s=>observer.observe(s));}
    $(".pom").focus({preventScroll:true});updateScroll();
    if(!punkty.length)punkty=await fetch("kropki.json").then(r=>{if(!r.ok)throw Error("Brak punktów");return r.json();}).catch(()=>[]);
    if(box!==current)return;
    if(punkty.length){$("[data-count]").textContent=punkty.length.toLocaleString("pl-PL");$("[data-count]").parentElement.lastChild.textContent=" gmin";}else{$(".w-selected").textContent="Mapa punktów chwilowo niedostępna. Możesz przejść do właściwej mapy.";}
    t0=0;odswiez();
  }
  function zamknij(){
    if(!box)return;pamietaj();const b=box;box=null;observer?.disconnect();observer=null;cancelAnimationFrame(klatka);cancelAnimationFrame(scrollFrame);scrollFrame=0;
    removeEventListener("keydown",klaw);removeEventListener("resize",odswiez);removeEventListener("resize",onScroll);reszta(false);
    b.classList.add("znika");b.inert=true;setTimeout(()=>b.remove(),ruch()?280:0);bylo?.focus?.({preventScroll:true});dispatchEvent(new Event("mp:wstep-koniec"));
  }
  if(html.classList.contains("ze-wstepem"))pokaz();
  return {pokaz,otwarty:()=>!!box};
})();
