/* Wstęp portalu: jedna przewijana strona. Góra: wyszukiwarka gminy i mapa z kropek.
   Dalej lista zakładek; na komputerze obok stoi duży prawdziwy zrzut i zmienia się przy przewijaniu,
   najechaniu i wejściu klawiaturą, na telefonie każdy opis ma pod sobą zrzut z telefonu. Na końcu pytania z gry.
   Zrzuty: wstep/<id>.webp (1440×1080), wstep/tel-<id>.webp (780×1000) i wstep/gra-*.webp. Mapa ładuje się pod spodem. */
window.MPWstep = (() => {
  "use strict";
  const html = document.documentElement;
  const ruch = () => !html.classList.contains("bez-ruchu") && (window.Przejscie?.ruch?.() ?? true) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pamietaj = () => { try { localStorage.setItem("mp.wstep", "1"); } catch { /* bez pamięci pokaże się jeszcze raz */ } };
  const ic = n => `<svg viewBox="0 0 256 256" aria-hidden="true"><use href="icons/phosphor.svg#${n}"/></svg>`;
  const KROKI = [
    { id:"mapa", k:"Mapa", t:"Sprawdź swój adres", p:"Plan miejscowy, zagrożenie powodzią, ceny mieszkań i zdjęcia lotnicze z różnych lat.", a:"Adres w Tychach i panel z planem miejscowym i zagrożeniem powodzią", action:"adres", cta:"Szukaj na mapie" },
    { id:"warstwy", k:"Warstwy", t:"Ponad sto warstw", p:"Kolej, zabytki, lasy, ceny mieszkań. W 4FUN znajdziesz herby, krasnale i niezwykłe nazwy.", a:"Mapa Polski z herbami gmin i otwarty panel warstw", z:"herby: Wikimedia Commons", action:"warstwy", cta:"Włącz warstwy" },
    { id:"profil", k:"Profil gminy", t:"Wszystko o Twojej gminie", p:"Ludność, budżet, szkoły, zdjęcia i ciekawostki. Dane z rocznikami i pozycją w Polsce.", a:"Profil Tychów z liczbą mieszkańców, powierzchnią i dochodami", action:"gmina", cta:"Wybierz gminę" },
    { id:"polska", k:"Polska", t:"Polska w liczbach", p:"Porównuj gminy: lesistość, bezrobocie, migracje i inne wskaźniki.", a:"Mapa lesistości gmin w Polsce", action:"polska", cta:"Pokaż mapę Polski" },
    { id:"wykresy", k:"Wykresy", t:"Porównaj z sąsiadami", p:"Gmina, powiat, województwo i Polska na jednym wykresie. Zobacz zmiany rok po roku.", a:"Wykres liczby mieszkańców Tychów na tle sąsiednich gmin", action:"wykresy", cta:"Otwórz wykresy" },
    { id:"opowiesci", k:"Opowieści", t:"Jak zmieniała się Polska", p:"Stare mapy, zdjęcia i animacje. Zobacz, jak powstawały miasta i zmieniały się granice.", a:"Opowieść o budowie Tychów na mapie z 1953 roku", z:"stara mapa: Archiwum Map Zachodniej Polski; zdjęcia: H. Adamczewska-Wejchert, K. Wejchert, Jak powstawało miasto, Tychy 1995", action:"opowiesci", cta:"Czytaj opowieści" },
    { id:"asystent", k:"Asystent", t:"Zapytaj zwykłym zdaniem", p:"„Ile osób mieszka w Tychach?” Asystent znajdzie dane, źródło i wykres.", a:"Asystent odpowiada, że w Tychach mieszka 120 081 osób", action:"kamerdyner", pyt:"Ile osób mieszka w Tychach?", cta:"Zapytaj o to" }
  ];
  // Rotacyjna redakcyjna propozycja, z już opublikowanych opowieści i ich okładek.
  // Nie sugeruje, że powstała dzisiaj; data zmienia wybór (czas polski), a nie dane.
  const DZIEN = [
    ["tychy","Tychy od A do Z","Jak z pól obok browaru wyrosło całe miasto.","Tychy from A to Z","How a whole city grew out of the fields next to a brewery."],
    ["zabory","Zabory wciąż widać","Granica sprzed ponad 100 lat nadal dzieli Polskę.","The partitions are still visible","A border drawn over 100 years ago still divides Poland."],
    ["zkolei","Miasta, które przywiózł pociąg","Katowice, Koluszki, Krzyż i port bez morza.","The towns the railway brought","Katowice, Koluszki, Krzyż and a port with no sea."],
    ["wieze","Co słychać z wieży","Hejnał, dzwony i zegar, który słucha gwiazd.","What you can hear from the tower","A bugle call, bells and a clock that listens to the stars."],
    ["mosty","Mosty z charakterem","Zaprawa z jajek, próba z krowami i most, który ustępuje.","Bridges with character","Mortar made with eggs, a test with cows and a bridge that gives way."],
    ["jeziora","Jeziora z charakterem","Dno niżej niż morze, głębia wśród szczytów i woda w kolorze purpury.","Lakes with character","A lake bed below sea level, deep water among the peaks and purple water."]
  ];
  const GAME = "https://xoogklastry.github.io/Miasta-pl/";
  const dwujezycznie = (pl,en) => window.Jezyk?.en ? en : pl;
  function opowiescDnia(data = new Date()){
    const dataPL = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(data);
    const v = k => +dataPL.find(p=>p.type===k).value;
    const nr = Date.UTC(v("year"),v("month")-1,v("day"))/86400000;
    return DZIEN[((nr%DZIEN.length)+DZIEN.length)%DZIEN.length];
  }
  function dzisHtml(){
    const [id,tyt,p,tytEN,pEN] = opowiescDnia(), en = !!window.Jezyk?.en;
    return `<section class="w-dzis" aria-labelledby="w-dzis-h"><figure><img src="img/opowiesci/${id}.webp?v=1" alt="" width="640" height="400" loading="lazy" decoding="async"><figcaption>${dwujezycznie("Okładka opowieści · źródła w opowieści","Story cover · sources in the story")}</figcaption></figure><div><h2 id="w-dzis-h">${dwujezycznie("Dziś do odkrycia","Discover today")}</h2><h3>${en?tytEN:tyt}</h3><p>${en?pEN:p}</p><div class="w-dzis-actions"><a class="w-action" data-w-dzien href="?opowiesc=${id}&amp;krok=1${en?'&amp;lang=en':''}">${dwujezycznie("Otwórz na mapie","Open on map")}${ic("arrow-right")}</a><button type="button" class="w-link w-dzis-share" data-w-share="${en?'en/':''}o/${id}.html?krok=1" data-w-share-title="${en?tytEN:tyt}">${dwujezycznie("Udostępnij","Share")}</button><a class="w-action" href="?mapadnia=1${en?'&amp;lang=en':''}" data-w-dzien>${dwujezycznie("Mapa dnia","Map of the day")}${ic("arrow-right")}</a></div><p class="w-share-status" role="status"></p><input class="w-share-url" hidden readonly aria-label="${dwujezycznie("Link do opowieści","Story link")}"></div></section>`;
  }
  async function udostepnij(b){
    // Użytkownik sam zatwierdza udostępnienie; przy niedostępnej funkcji może skopiować adres.
    const host=box, status=$(".w-share-status"),pole=$(".w-share-url");
    if(!status||!pole)return;
    const url=new URL(b.dataset.wShare,document.baseURI).href;
    if(navigator.share){try{await navigator.share({title:b.dataset.wShareTitle,url});return;}catch(e){if(e.name==="AbortError")return;}}
    if(host!==box)return;
    try{await navigator.clipboard.writeText(url);if(host===box){pole.hidden=true;status.textContent=dwujezycznie("Skopiowano link","Link copied");}}
    catch{if(host===box){pole.value=url;pole.hidden=false;status.textContent=dwujezycznie("Skopiuj zaznaczony link","Copy the selected link");pole.focus();pole.select();}}
  }
  const WIDOKI = [["energia","Energia"],["inwestycje","Planowanie inwestycji"],["gra","Polski Atlas: The Game"],["caly","Cały serwis"]];
  const GRY = [["gdzie","Gdzie to jest?"],["herb","Jaki to herb?"],["tablice","Tablice"],["wiecej","Więcej czy mniej?"]];
  // Reguły zgodne z KartyModel z gry Polski Atlas: The Game, edycja 2026.
  // Wagi są względnym znaczeniem ocen statystycznych, nie liczbą punktów za działanie.
  const OVR = {
    miasto:[["PIT na mieszkańca","↑",2],["Bezrobocie","↓",2],["Firmy na 1000 os.","↑",1.5],["Saldo migracji","↑",1.5],["Ludność","↑",1],["Gęstość zaludnienia","↑",1],["Mieszkanie na osobę","↑",1],["Obciążenie demograficzne","↓",1]],
    wies:[["Lesistość","↑",2],["Saldo migracji","↑",1.5],["Przyrost naturalny","↑",1.5],["Drogi twarde","↑",1],["Szkoły podstawowe","↑",1],["Bezrobocie","↓",1],["Obciążenie demograficzne","↓",1],["Ludność","↓",1],["Gęstość zaludnienia","↓",1]]
  };
  const RZADKOSC=[["Zwykła",3],["Srebrna",4],["Złota",5],["Diamentowa",6],["Legendarna",7]];
  const wagi = gr => OVR[gr].map(([n,k,w])=>`<li><span>${n}</span><b class="w-ovr-kier" aria-label="${k==="↑"?"więcej daje wyższą ocenę":"mniej daje wyższą ocenę"}">${k}</b><i aria-hidden="true"><em style="--waga:${w/2}"></em></i><strong>×${String(w).replace(".",",")}</strong></li>`).join("");
  function karty(){
    return `<section class="w-karty" aria-labelledby="w-karty-h">
      <div class="w-karty-copy"><h2 id="w-karty-h">Zbieraj karty gmin</h2><p>Herby i pytania o gminy dają fragmenty. Rozpoznanie konturu odblokowuje całą kartę od razu. 25 żetonów to paczka kart.</p>
      <ul class="w-rzad" aria-label="Fragmenty do odblokowania karty">${RZADKOSC.map(([n,v],i)=>`<li data-rz="${i}"><span>${n}</span><b>${v}</b><small>fragm.</small></li>`).join("")}</ul>
      <p class="w-karty-small">Rzadkość wynika z rekordów gminy, nie z OVR. Legenda zajmuje 1. miejsce w Polsce, diament 2–3. Złoto oznacza 1., srebro 2–3. miejsce w województwie.</p>
      <a class="w-action" href="https://xoogklastry.github.io/Miasta-pl/karty.html" data-przejscie="#7DB36B">Zobacz album kart${ic("arrow-right")}</a></div>
      <div class="w-ovr">
        <div class="w-ovr-top"><div><h3>Co oznacza OVR?</h3><p>Oceny wskaźników tworzą średnią ważoną. Jej pozycja w grupie daje OVR 40–94. Liczymy osobno miasta (także miejsko-wiejskie) i wsie.</p></div><img class="w-ovr-kulka" src="mapapolski/kulka.svg" alt="" width="58" height="58"></div>
        <div class="w-ovr-switch" aria-label="Grupa gmin"><button type="button" data-ovr-grupa="miasto" aria-pressed="true">Miasta</button><button type="button" data-ovr-grupa="wies" aria-pressed="false">Wsie</button></div>
        <ul class="w-ovr-list" aria-label="Wagi wskaźników w OVR">${wagi("miasto")}</ul>
        <p class="w-ovr-note">↑ wyższa wartość daje lepszą ocenę, ↓ niższa. Waga ×2 wpływa dwukrotnie mocniej niż ×1. PIT/os. to dochód gminy z PIT, nie wynagrodzenie. W edycji 2026 zadłużenie jest wstrzymane; wskaźnik wymaga danych dla 80% grupy, a karta potrzebuje co najmniej 75% pokrycia wagami.</p>
        <div class="w-ovr-demo"><div><small>Przykład premii</small><b><span data-ovr-liczba>70</span><em data-ovr-plus hidden>+5</em></b></div><div><p>+1 za każde 10 trafień konturu (maks. +4) i +1 za zebranie całego powiatu (nie dotyczy miast na prawach powiatu). +5 daje hologram; limit 99.</p><button type="button" data-ovr-premia aria-pressed="false">Pokaż ulepszenie</button></div></div>
      </div>
    </section>`;
  }
  function zmienOVR(gr){
    if(!OVR[gr]||!box)return;
    for(const b of box.querySelectorAll("[data-ovr-grupa]"))b.setAttribute("aria-pressed",String(b.dataset.ovrGrupa===gr));
    const l=$(".w-ovr-list");if(l)l.innerHTML=wagi(gr);
  }
  function premiaOVR(b){
    const on=b.getAttribute("aria-pressed")!=="true",demo=$(".w-ovr-demo"),liczba=$("[data-ovr-liczba]"),plus=$("[data-ovr-plus]");
    if(!demo||!liczba||!plus)return;
    b.setAttribute("aria-pressed",String(on));b.textContent=on?"Cofnij przykład":"Pokaż ulepszenie";
    demo.classList.toggle("ulepszona",on);liczba.textContent=on?"75":"70";plus.hidden=!on;
  }
  const WOJ = {"02":"dolnośląskie","04":"kujawsko-pomorskie","06":"lubelskie","08":"lubuskie",10:"łódzkie",12:"małopolskie",14:"mazowieckie",16:"opolskie",18:"podkarpackie",20:"podlaskie",22:"pomorskie",24:"śląskie",26:"świętokrzyskie",28:"warmińsko-mazurskie",30:"wielkopolskie",32:"zachodniopomorskie"};
  let box = null, punkty = [], wybr = null, klatka = 0, scrollFrame = 0, t0 = 0, bylo = null, inertStates = [], naKropce = null, aktywny = -1;
  const $ = q => box?.querySelector(q);

  function uklad(){
    const c=$("canvas"),w=c.clientWidth,h=c.clientHeight,s=Math.min(w/6.3,h/6);
    return {c,w,h,s,x:lo=>w/2+(lo-19.12)*.616*s,y:la=>h/2-(la-51.93)*s};
  }
  function rysuj(t){
    if(!box)return;const u=uklad(),g=u.c.getContext("2d"),d=Math.min(2,devicePixelRatio||1);if(!u.w||!u.h||!g)return;
    const W=Math.round(u.w*d),H=Math.round(u.h*d);if(u.c.width!==W||u.c.height!==H){u.c.width=W;u.c.height=H;}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,u.w,u.h);t0=t0||t;
    const f=ruch()?(t-t0)/1350:9,r=Math.max(1.3,u.s*.026);
    for(const p of punkty){const a=Math.max(0,Math.min(1,(f-(54.9-p[1])/5.9*.6)/.4));if(!a)continue;const e=1-(1-a)**3;
      g.fillStyle="#306078";g.globalAlpha=(wybr? .45:.8)*e;g.beginPath();g.arc(u.x(p[0]),u.y(p[1])-(1-e)*20,r*e,0,7);g.fill();}
    g.globalAlpha=1;
    if(wybr){const x=u.x(wybr[0]),y=u.y(wybr[1]);g.fillStyle="rgba(214,84,40,.22)";g.beginPath();g.arc(x,y,r*5.5,0,7);g.fill();g.fillStyle="#D65428";g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.arc(x,y,r*2.7,0,7);g.fill();g.stroke();}
    const n=naKropce&&naKropce!==wybr?naKropce:null;
    if(n){g.fillStyle="#306078";g.beginPath();g.arc(u.x(n[0]),u.y(n[1]),r*2.6,0,7);g.fill();}
    for(const k of [wybr,n])if(k)podpis(g,u,k);
    if(f<1.05)klatka=requestAnimationFrame(rysuj);
  }
  function podpis(g,u,k){
    g.font="600 14px 'Plus Jakarta Sans',sans-serif";const s=g.measureText(k[2]).width+18,x=Math.max(2,Math.min(u.w-s-2,u.x(k[0])-s/2)),y=Math.max(2,u.y(k[1])-42);
    g.fillStyle="#16242b";g.beginPath();g.roundRect(x,y,s,27,7);g.fill();g.fillStyle="#fff";g.textBaseline="middle";g.fillText(k[2],x+9,y+14);
  }
  function odswiez(){cancelAnimationFrame(klatka);if(box)klatka=requestAnimationFrame(rysuj);}
  function wybierz(w){
    if(!box||!w)return;wybr=w;naKropce=null;
    const pole=$(".w-pole");if(pole)pole.value=w[2];lista("");
    $(".w-open-place").hidden=false;$(".w-open-place").textContent="Otwórz "+w[2];$(".w-selected").textContent="Wybrano: "+w[2]+", "+(WOJ[w[3].slice(0,2)]||"");odswiez();
  }
  function najblizsza(e){
    if(!punkty.length)return null;const u=uklad(),b=u.c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    let m=23,w=null;for(const p of punkty){const d=Math.hypot(u.x(p[0])-x,u.y(p[1])-y);if(d<m){m=d;w=p;}}
    return w;
  }
  const wskaz = e => wybierz(najblizsza(e));
  function najedz(e){if(e.pointerType!=="mouse")return;const w=najblizsza(e);if(w!==naKropce){naKropce=w;odswiez();}}
  /* Wyszukiwarka gmin: najpierw nazwy zaczynające się od wpisu, bez polskich znaków też działa. */
  const prosto = s => s.toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
  function szukaj(q){q=prosto(q);if(q.length<2)return [];const z=[],w=[];for(const p of punkty){const n=prosto(p[2]);if(n.startsWith(q))z.push(p);else if(n.includes(q))w.push(p);}
    return z.sort((a,b)=>a[2].length-b[2].length||a[2].localeCompare(b[2],"pl")).concat(w).slice(0,6);}
  function lista(q){const l=$(".w-lista");if(!l)return;const z=szukaj(q);l.hidden=!z.length;l.innerHTML=z.map(p=>`<button type="button" data-teryt="${p[3]}"><b>${p[2]}</b> ${WOJ[p[3].slice(0,2)]||""}</button>`).join("");}

  /* Otwieranie rzeczywistych modułów w tym samym dokumencie przez istniejące API. */
  const aplikacja = () => window;
  async function gotowa(){for(let i=0;i<150;i++){const w=aplikacja();try{if(w?.PlotsState&&w.PLOTS_GMINY&&w.Dashboard)return w;}catch{return null;}await new Promise(r=>setTimeout(r,100));}return null;}
  const zakladka = async t => {zamknij();if(await gotowa())document.querySelector(`#atlasNav [data-t="${t}"]`)?.click();};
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
    widok:async e=>{const k=e.dataset.widok;zamknij();const w=await gotowa();for(let i=0;i<50&&!w?.Widok;i++)await new Promise(r=>setTimeout(r,100));w?.Widok?.ustaw(k);},
    kropka:async()=>{const k=wybr?.[3];if(!k)return;const w=await doMapy();if(w){await w.PLOTS_GMINY.select(k,true);w.PLOTS_GMINY.openDetails();}}
  };
  const zrzut = (k,tel) => k.id==="asystent"
    ? `<img class="w-asystent-znak${tel?' w-foto':''}" src="mapapolski/asystent.svg?v=4" loading="lazy" alt="${tel?'Znak Asystenta Polskiego Atlasu':''}" width="360" height="360">`
    : `<img${tel?' class="w-foto"':""} src="mapapolski/wstep/${tel?"tel-":""}${k.id}.webp?v=3" loading="lazy" decoding="async" alt="${tel?k.a:""}" width="${tel?780:1440}" height="${tel?1000:1080}">`;
  const zrodlo = k => k.id==="asystent"?"Asystent Polskiego Atlasu · otwórz, by wypróbować":"Mapa: © OpenStreetMap, GUGiK"+(k.z?"; "+k.z:"");
  function chapter(k,i){
    return `<section class="w-chapter" id="w-${k.id}" data-i="${i}" aria-labelledby="w-h-${k.id}"><p class="w-gdzie">${k.k}</p><h2 id="w-h-${k.id}">${k.t}</h2><p>${k.p}</p><button type="button" class="w-action" data-idz="${k.action}"${k.pyt?` data-pytanie="${k.pyt}"`:""}>${k.cta}${ic("arrow-right")}</button>${zrzut(k,true)}<p class="w-zr">${zrodlo(k)}</p></section>`;
  }
  /* Który opis jest teraz przy zrzucie: przewijanie, mysz i klawiatura ustawiają to samo. */
  function pokazZrzut(i){
    if(!box||i===aktywny||!KROKI[i])return;
    const poprzedni=aktywny,scena=$(".w-scena");aktywny=i;
    if(scena)scena.dataset.kierunek=poprzedni>=0&&i<poprzedni?"gora":"dol";
    box.querySelectorAll(".w-chapter").forEach(s=>s.classList.toggle("teraz",+s.dataset.i===i));
    // Tylko dwa widoki są w ruchu: nowy i poprzedni. Następne dwa są gotowe do przejścia.
    box.querySelectorAll(".w-scena img").forEach((m,j)=>{
      m.classList.toggle("odchodzi",j===poprzedni&&j!==i);
      m.classList.toggle("teraz",j===i);
      if(Math.abs(j-i)<=1&&matchMedia("(min-width:901px)").matches)m.loading="eager";
    });
    const z=$(".w-zrodlo");if(z)z.textContent=zrodlo(KROKI[i]);
  }
  function updateScroll(){
    scrollFrame=0;if(!box)return;
    $(".w-top")?.classList.toggle("zjechane",box.scrollTop>8);
    const top=box.getBoundingClientRect().top, h=box.clientHeight, srodek=top+h*.52;let i=0;
    for(const s of box.querySelectorAll(".w-chapter"))if(s.getBoundingClientRect().top<=srodek)i=+s.dataset.i;
    pokazZrzut(i);
    // Telefon: zwyczajny scroll, bez przyciągania do ekranów. Ujawnienie raz przy wejściu
    // obrazu w pole widzenia, potem pozostaje nieruchomy, także przy przewijaniu wstecz.
    if(ruch()&&matchMedia("(max-width:900px)").matches){
      for(const img of box.querySelectorAll(".w-foto:not(.w-widoczne)")){
        const r=img.getBoundingClientRect();
        if(r.top<top+h*.90&&r.bottom>top+60)img.classList.add("w-widoczne");
      }
    }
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
    box=document.createElement("section");box.id="wstep";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Poznaj Polski Atlas");
    box.innerHTML=`<header class="w-top"><img class="w-logo" src="mapapolski/logo.svg?v=2" alt="polskiatlas.pl" width="320" height="48"><button type="button" class="jez" data-jezyk="en" lang="en" aria-label="English version">EN</button><button type="button" class="pom" data-koniec>Pomiń</button></header>
    <main><section class="w-hero"><div class="w-hero-copy"><h1>Cała Polska na jednej mapie</h1><p class="w-lead">Statystyki gmin, mapy historyczne i opowieści. Bezpłatnie, bez konta.</p>
      <div class="w-actions"><button type="button" class="w-btn" data-koniec>${dwujezycznie("Odkrywaj Polskę","Discover Poland")}${ic("arrow-right")}</button><a class="w-btn w-btn-gra" href="${GAME}" data-przejscie="#7DB36B"><img src="mapapolski/kulka.svg" width="30" height="30" alt="">${dwujezycznie("Zagraj","Play")}</a></div>
      <label class="w-szukaj">${ic("magnifying-glass")}<input class="w-pole" type="search" placeholder="Wpisz swoją gminę" aria-label="Wpisz nazwę gminy" autocomplete="off" spellcheck="false"></label><div class="w-lista" hidden></div>
      <div class="w-miejsce"><button type="button" class="w-btn w-open-place" data-idz="kropka" hidden>Otwórz gminę</button><p class="w-selected" role="status"></p></div>
      <button type="button" class="w-link w-funkcje" data-scroll="w-mapa">Poznaj funkcje ${ic("arrow-down")}</button></div>
      <div class="w-mapa-demo"><h2>${dwujezycznie("Znajdź swoje miejsce","Find your place")}</h2><p>${dwujezycznie("Każda kropka to gmina. Wybierz na mapie lub wpisz nazwę.","Each dot is a municipality. Select it on the map or search by name.")}</p><canvas role="img" aria-label="Mapa Polski z kropek, każda kropka to jedna gmina. To samo zrobisz, wpisując nazwę gminy w polu wyszukiwania."></canvas></div></section>
    ${dzisHtml()}
    <section class="w-widoki" aria-labelledby="w-widoki-h"><div class="w-widoki-head"><h2 id="w-widoki-h">Wybierz moduł</h2><p>${dwujezycznie("Energia, inwestycje, gra lub cały atlas. W każdej chwili możesz przejść do innego modułu.","Choose a set of tools. You can change it at any time.")}</p></div><div class="w-widoki-grid">${WIDOKI.map(([k,n])=>`<button type="button" data-idz="widok" data-widok="${k}"><span><img src="img/widok/${k==="inwestycje"?"dom":k}.webp?v=${k==="gra"?1:2}" alt="" width="320" height="180" decoding="async" loading="lazy"><img src="${k==="caly"||k==="gra"?"mapapolski/kulka.svg":`img/widok/k-${k==="inwestycje"?"dom":k}.svg?v=2`}" alt="" width="40" height="47" decoding="async" loading="lazy"></span>${n}${k==="inwestycje"?' <small class="w-kod">Na kod</small>':""}</button>`).join("")}</div></section>
    <div class="w-uklad"><div class="w-chapters">${KROKI.map(chapter).join("")}</div><div class="w-scena" aria-hidden="true"><div>${KROKI.map(k=>zrzut(k)).join("")}</div><p class="w-zrodlo"></p></div></div>
    <section class="w-gra"><div><h2>Polski Atlas: The Game</h2><p>Sprawdź, ile wiesz o Polsce. Miasta, herby, rzeki i tablice rejestracyjne.</p><a class="w-btn" href="${GAME}" data-przejscie="#7DB36B">Zagraj</a></div><ul>${GRY.map(g=>`<li><img src="mapapolski/wstep/gra-${g[0]}.webp?v=1" loading="lazy" decoding="async" alt="Pytanie z gry: ${g[1]}" width="480" height="886"></li>`).join("")}</ul></section>
    ${karty()}<aside data-atlas-slot="wstep" hidden></aside><footer class="w-footer"><button type="button" class="w-btn" data-koniec>Otwórz mapę</button><button type="button" class="w-link" data-atlas-about>O projekcie · Wesprzyj</button><button type="button" class="w-link" data-kontakt>Napisz do nas</button><a class="w-link" href="g/index.html" data-w-dzien>${dwujezycznie("Katalog gmin","Municipality catalogue (PL)")}</a><a class="w-link" href="${window.Jezyk?.en?'en/':''}o/index.html" data-w-dzien>${dwujezycznie("Katalog opowieści","Story catalogue")}</a></footer></main>`;
    document.body.append(box);window.Jezyk?.przyciski?.();window.AtlasProject?.refreshSlots?.();if(ruch())box.classList.add("w-ruch");reszta(true);html.classList.remove("ze-wstepem");
    const current=box;
    box.addEventListener("click",e=>{const grupa=e.target.closest("[data-ovr-grupa]"),premia=e.target.closest("[data-ovr-premia]");const share=e.target.closest("[data-w-share]");if(share){void udostepnij(share);return;}if(grupa){zmienOVR(grupa.dataset.ovrGrupa);return;}if(premia){premiaOVR(premia);return;}const action=e.target.closest("[data-idz]"),scroll=e.target.closest("[data-scroll]"),dot=e.target.closest("[data-teryt]");if(action)void IDZ[action.dataset.idz]?.(action);else if(scroll)scrollToChapter("#"+scroll.dataset.scroll);else if(dot)wybierz(punkty.find(p=>p[3]===dot.dataset.teryt));else if(e.target.closest("[data-koniec]"))zamknij();else if(e.target.closest("a[data-przejscie],a[data-w-dzien]"))pamietaj();});
    $("canvas").addEventListener("click",wskaz);$("canvas").addEventListener("pointermove",najedz);$("canvas").addEventListener("pointerleave",()=>{naKropce=null;odswiez();});
    const pole=$(".w-pole");if(pole){pole.addEventListener("input",()=>lista(pole.value));pole.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const w=szukaj(pole.value)[0];if(w){wybierz(w);$(".w-open-place").focus();}}else if(e.key==="ArrowDown"){const b=$(".w-lista button");if(b){e.preventDefault();b.focus();}}});}
    aktywny=-1;for(const n of ["pointerover","focusin"])box.addEventListener(n,e=>{if(n==="pointerover"&&e.pointerType!=="mouse")return;const s=e.target.closest(".w-chapter");if(s)pokazZrzut(+s.dataset.i);});
    box.addEventListener("scroll",onScroll,{passive:true});
    addEventListener("keydown",klaw);addEventListener("resize",odswiez);addEventListener("resize",onScroll);
    box.tabIndex=-1;box.focus({preventScroll:true});updateScroll();
    if(!punkty.length)punkty=await fetch("mapapolski/kropki.json").then(r=>{if(!r.ok)throw Error("Brak punktów");return r.json();}).catch(()=>[]);
    if(box!==current)return;
    if(!punkty.length)$(".w-selected").textContent="Lista gmin chwilowo się nie wczytała. Mapa działa normalnie.";
    t0=0;odswiez();
  }
  function zamknij(){
    if(!box)return;pamietaj();const b=box;box=null;cancelAnimationFrame(klatka);cancelAnimationFrame(scrollFrame);scrollFrame=0;
    removeEventListener("keydown",klaw);removeEventListener("resize",odswiez);removeEventListener("resize",onScroll);reszta(false);
    b.classList.add("znika");b.inert=true;setTimeout(()=>b.remove(),ruch()?280:0);bylo?.focus?.({preventScroll:true});dispatchEvent(new Event("mp:wstep-koniec"));
  }
  if(html.classList.contains("ze-wstepem"))pokaz();
  return {pokaz,otwarty:()=>!!box};
})();
