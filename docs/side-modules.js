/* Module buttons on the right edge of the map (Polska, Odległości, Komunikacja). They show when the place panel is folded
   away: collapsed on a computer, pulled down on a phone. Clicks go through the same data-open-* handlers as the panel buttons. */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const box = document.createElement("nav");
  box.className = "side-mods"; box.setAttribute("aria-label", "Moduły mapy"); box.hidden = true;
  const ic = n => window.Icons?.svg(n) || "";
  box.innerHTML = `<button type="button" data-open-stats>${ic("poland")}<span>Polska</span></button>`;
  document.body.append(box);
  // Moduły dostępności pozostają w źródłach, ale nie są udostępniane w Atlasie.
  /* Struktura gminy: przycisk w szybkich akcjach panelu i moduł ładowany osobno */
  const qa = document.querySelector(".quick-actions");
  if (false && qa) { const b = document.createElement("button"); b.type = "button"; b.dataset.openStruktura = ""; b.innerHTML = `<span>${ic("leaf")}</span>Struktura`; qa.append(b); }
  const requested=new Map();
  function load(src, name){
    if(window[name])return Promise.resolve(window[name]);
    // Serwer czasem chwilowo odmawia jednego pliku. Dwie ponowne próby wystarczą, żeby opowieść nie została na „Wczytuję…”.
    if(!requested.has(src))requested.set(src,new Promise((resolve,reject)=>{
      let proby=0;
      const wstaw=()=>{
        const s=document.createElement("script");s.src=src;s.async=false;
        s.addEventListener("load",()=>window[name]?resolve(window[name]):reject(Error("Brak modułu: "+name)),{once:true});
        s.addEventListener("error",()=>{s.remove();if(proby++<2)setTimeout(wstaw,700*proby);else reject(Error("Nie udało się wczytać: "+src));},{once:true});
        document.body.append(s);
      };
      wstaw();
    }).catch(e=>{requested.delete(src);throw e;}));
    return requested.get(src);
  }
  load("dostepnosc.js?v=2", "A11y").catch(()=>{});
  const presentation=()=>Promise.all([load("struktura.js?v=20","Struktura"),load("prezentacja.js?v=29","Prezentacja")]);
  // Opowieści to duży, rosnący katalog. Nie pobieramy go na zwykłej mapie,
  // dopóki użytkownik nie otworzy galerii, obiektu, warstwy z opowieścią albo profilu gminy.
  const stories=[
    ["opowiesci-nowe.js?v=10", "OPOWIESCI_NOWE"],
    ["opowiesci-kolejne.js?v=10", "OPOWIESCI_KOLEJNE"],
    ["opowiesci-trzecie.js?v=5", "OPOWIESCI_TRZECIE"],
    ["opowiesci-czwarte.js?v=10", "OPOWIESCI_CZWARTE"],
    ["opowiesci-piate.js?v=5", "OPOWIESCI_PIATE"],
    ["opowiesci-szoste.js?v=6", "OPOWIESCI_SZOSTE"],
    ["opowiesci-siodme.js?v=4", "OPOWIESCI_SIODME"],
    ["opowiesci-osme.js?v=5", "OPOWIESCI_OSME"],
    ["opowiesci-dziewiate.js?v=3", "OPOWIESCI_DZIEWIATE"],
    ["opowiesci-dziesiate.js?v=9", "OPOWIESCI_DZIESIATE"],
    ["opowiesci-slask.js?v=3", "OPOWIESCI_SLASK"],
    ["opowiesci-slask2.js?v=3", "OPOWIESCI_SLASK2"],
    ["opowiesci-jedenaste.js?v=5", "OPOWIESCI_JEDENASTE"],
    ["opowiesci-dwunaste.js?v=10", "OPOWIESCI_DWUNASTE"],
    ["opowiesci-trzynaste.js?v=8", "OPOWIESCI_TRZYNASTE"],
    ["opowiesci-czternaste.js?v=7", "OPOWIESCI_CZTERNASTE"],
    ["opowiesci-pietnaste.js?v=1", "OPOWIESCI_PIETNASTE"],
    ["opowiesci-szesnaste.js?v=4", "OPOWIESCI_SZESNASTE"],
    ["opowiesci-siedemnaste.js?v=1", "OPOWIESCI_SIEDEMNASTE"],
    ["opowiesci-osiemnaste.js?v=2", "OPOWIESCI_OSIEMNASTE"],
    ["opowiesci-dziewietnaste.js?v=5", "OPOWIESCI_DZIEWIETNASTE"],
    ["opowiesci-dwudzieste.js?v=3", "OPOWIESCI_DWUDZIESTE"],
    ["opowiesci-dwudziestepierwsze.js?v=2", "OPOWIESCI_DWUDZIESTEPIERWSZE"],
      ["opowiesci-dwudziestedrugie.js?v=3", "OPOWIESCI_DWUDZIESTEDRUGIE"],
      ["opowiesci-dwudziestetrzecie.js?v=2", "OPOWIESCI_DWUDZIESTETRZECIE"],
      ["opowiesci-dwudziesteczwarte.js?v=2", "OPOWIESCI_DWUDZIESTECZWARTE"],
      ["opowiesci-dwudziestepiate.js?v=4", "OPOWIESCI_DWUDZIESTEPIATE"],
      ["opowiesci-dwudziesteszoste.js?v=9", "OPOWIESCI_DWUDZIESTESZOSTE"],
      ["opowiesci-dwudziestedziewiate.js?v=2", "OPOWIESCI_DWUDZIESTEDZIEWIATE"],
      ["opowiesci-trzydzieste.js?v=5", "OPOWIESCI_TRZYDZIESTE"],
      ["opowiesci-trzydziestepierwsze.js?v=1", "OPOWIESCI_TRZYDZIESTEPIERWSZE"],
      ["opowiesci-trzydziestedrugie.js?v=1", "OPOWIESCI_TRZYDZIESTEDRUGIE"],
      ["opowiesci-trzydziestetrzecie.js?v=1", "OPOWIESCI_TRZYDZIESTETRZECIE"],
      ["opowiesci-trzydziesteczwarte.js?v=3", "OPOWIESCI_TRZYDZIESTECZWARTE"],
      ["opowiesci-trzydziestepiate.js?v=1", "OPOWIESCI_TRZYDZIESTEPIATE"],
      ["opowiesci-trzydziesteszoste.js?v=1", "OPOWIESCI_TRZYDZIESTESZOSTE"], ["opowiesci-trzydziestesiodme.js?v=1", "OPOWIESCI_TRZYDZIESTESIODME"], ["opowiesci-trzydziesteosme.js?v=5", "OPOWIESCI_TRZYDZIESTEOSME"], ["opowiesci-wiejskie.js?v=1", "OPOWIESCI_WIEJSKIE"], ["opowiesci-czterdzieste.js?v=2", "OPOWIESCI_CZTERDZIESTE"], ["opowiesci-czterdziestepierwsze.js?v=5", "OPOWIESCI_CZTERDZIESTEPIERWSZE"], ["opowiesci-czterdziestedrugie.js?v=1", "OPOWIESCI_CZTERDZIESTEDRUGIE"], ["opowiesci-czterdziestetrzecie.js?v=1", "OPOWIESCI_CZTERDZIESTETRZECIE"], ["opowiesci-czterdziesteczwarte.js?v=3", "OPOWIESCI_CZTERDZIESTECZWARTE"], ["opowiesci-czterdziestepiate.js?v=1", "OPOWIESCI_CZTERDZIESTEPIATE"], ["opowiesci-czterdziesteszoste.js?v=1", "OPOWIESCI_CZTERDZIESTESZOSTE"], ["opowiesci-czterdziestesiodme.js?v=1", "OPOWIESCI_CZTERDZIESTESIODME"], ["opowiesci-czterdziesteosme.js?v=2", "OPOWIESCI_CZTERDZIESTEOSME"], ["opowiesci-czterdziestedziewiate.js?v=1", "OPOWIESCI_CZTERDZIESTEDZIEWIATE"], ["opowiesci-piecdziesiate.js?v=4", "OPOWIESCI_PIECDZIESIATE"], ["opowiesci-piecdziesiatepierwsze.js?v=2", "OPOWIESCI_PIECDZIESIATEPIERWSZE"], ["opowiesci-piecdziesiatedrugie.js?v=4", "OPOWIESCI_PIECDZIESIATEDRUGIE"], ["opowiesci-piecdziesiatetrzecie.js?v=3", "OPOWIESCI_PIECDZIESIATETRZECIE"],
    ["opowiesci-tychy.js?v=6", "OPOWIESCI_TYCHY"],
    ["opowiesci-bryly.js?v=4", "OPOWIESCI_BRYLY"],
    ["opowiesci-czas.js?v=16", "OPOWIESCI_CZAS"],
    ["opowiesci-symulacje.js?v=39", "OPOWIESCI_SYM"],
    ["opowiesci-warstwy.js?v=14", "OPOWIESCI_WARSTWY"],
    ["lista-obiektow.js?v=6", "ListaObiektow"],
    ["opowiesci-punkty.js?v=18", "OPOWIESCI_PUNKTY"],
    ["opowiesci-podklady.js?v=6", "OPOWIESCI_PODKLADY"],
    ["opowiesci-daty.js?v=63", "OPOWIESCI_DATY"],
    ["opowiesci-kamera.js?v=1", "OPOWIESCI_KAMERA"],
    ["opowiesci-kadr.js?v=3", "OPOWIESCI_KADR"],
    ["opinie.js?v=4", "Opinie"],
    ["opowiesci-okolica.js?v=3", "OpowiesciOkolica"],
    ["opowiesci-udostepnij.js?v=3", "OpowiesciUdostepnij"],
  ];
  let storiesPending=null;
  function loadStories(){
    if(window.Opowiesci)return Promise.resolve(window.Opowiesci);
    if(!storiesPending)storiesPending=Promise.all(stories.map(([src,name])=>load(src,name)))
      .then(()=>load("opowiesci.js?v=134","Opowiesci")).catch(e=>{storiesPending=null;throw e;});
    return storiesPending;
  }
  window.AtlasLoadStories=loadStories;
  // Lista obiektów warstwy jest osobno, więc panel warstw nie ciągnie całego katalogu opowieści.
  window.AtlasLoadModule=name=>name==="ListaObiektow"?load("lista-obiektow.js?v=6",name):Promise.reject(Error("Nieznany moduł: "+name));
  const q = new URLSearchParams(location.search);
  if(q.has("opowiesc")||q.get("tryb")==="opowiesci")loadStories().catch(()=>app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."));
  // Prezentacja i pokrycie terenu jak dotąd w tle, ale niezależnie od dużej kolekcji opowieści.
  if(q.has("pz")||q.has("struktura"))presentation().catch(()=>{});
  else{
    const go=()=>presentation().catch(()=>{});
    const idle=()=>window.requestIdleCallback?requestIdleCallback(go,{timeout:1500}):setTimeout(go,300);
    if(app.map?.loaded?.())idle();else{app.map?.once?.("load",idle);setTimeout(go,3500);}
  }
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-open-prezentacja],[data-open-struktura],[data-open-opowiesci],[data-rek-list]");if(!b)return;
    const story=b.matches("[data-open-opowiesci],[data-rek-list]"),name=story?"Opowiesci":b.matches("[data-open-prezentacja]")?"Prezentacja":"Struktura";
    if(window[name])return;
    e.preventDefault();e.stopPropagation();if(b.dataset.moduleLoading)return;b.dataset.moduleLoading="1";b.setAttribute("aria-busy","true");
    (story?loadStories():presentation()).then(()=>{if(b.isConnected)b.click();}).catch(()=>app.toast("Nie udało się wczytać modułu. Spróbuj ponownie."))
      .finally(()=>{delete b.dataset.moduleLoading;b.removeAttribute("aria-busy");});
  },true);
  // Formularz kontaktu: przycisk [data-kontakt] gdziekolwiek w serwisie albo adres ?kontakt=1.
  const kontakt=()=>load("opinie.js?v=4","Opinie").then(o=>o.kontakt()).catch(()=>app.toast("Nie udało się wczytać formularza. Spróbuj ponownie."));
  document.addEventListener("click",e=>{const b=e.target.closest?.("[data-kontakt]");if(b){e.preventDefault();kontakt();}});
  if(q.get("kontakt")==="1")kontakt();
  // Planer biogazowni: wczytywany dopiero po kliknięciu przycisku [data-biogaz] albo z adresu ?biogaz=1 (?biogaz=lon,lat,promień).
  const przez=(id,fn,o)=>window.Dostep?window.Dostep.wejdz(id,fn,o):fn(); // rejestr narzędzi (dostep.js)
  // Bez kodu planery otwierają się tylko na przykładach (Dostep.PRZYKLADY), a dla innego miejsca najpierw pokazuje się wyjaśnienie.
  const PR=()=>window.Dostep?.PRZYKLADY||{gminy:[],biogaz:[]},przykladB=p=>!p||PR().biogaz.some(q=>Math.abs(q[1][0]-p[0])<.001&&Math.abs(q[1][1]-p[1])<.001),przykladG=a=>!a||PR().gminy.some(q=>q[0]===String(a).split(",")[0]);
  const biogaz=o=>przez("planer-biogazu",()=>load("biogaz.js?v=13","Biogaz").then(b=>b.open(o)).catch(()=>app.toast("Nie udało się wczytać planera. Spróbuj ponownie.")),{wolno:przykladB(o?.pt),przyklad:()=>biogaz({pt:PR().biogaz[0][1],r:15})});
  window.AtlasBiogaz=biogaz;
  document.addEventListener("click",e=>{
    const b=e.target.closest?.("[data-biogaz]");if(!b)return;
    const v=(b.dataset.biogaz||"").split(",").map(Number),s=window.Opowiesci?.isOpen?.()?window.Opowiesci.state?.():null;
    if(s)window.Opowiesci.leave?.();
    setTimeout(()=>biogaz({pt:v.length>1&&v.every(Number.isFinite)?v.slice(0,2):null,r:v[2],wroc:s?.story?s:null}),s?80:0);
  });
  if(q.has("biogaz")){const v=q.get("biogaz").split(",").map(Number),start=()=>biogaz({pt:v.length>1&&v.every(Number.isFinite)?v.slice(0,2):null,r:v[2]});
    if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  // Działki: wejście na kod ważny jeden dzień (dzialki-kod.js) i działki gminne w planerach (gminne.js). Bez adresu serwera ich nie ma.
  const wejscieDzialki=()=>load("dzialki-kod.js?v=10","DzialkiKod");
  window.AtlasDzialkiKod=wejscieDzialki;
  window.AtlasGminne=()=>wejscieDzialki().then(k=>k.dostepne()?load("gminne.js?v=2","Gminne"):null).catch(()=>null);
  if(window.WYDANIE==="dzialki"||q.has("dzien"))wejscieDzialki().then(k=>k.start()).catch(()=>app.toast("Nie udało się wczytać wejścia do działek. Odśwież stronę."));
  // Planer inwestycji: moduł w menu, przycisk [data-inwestycje="kod gminy"] albo adres ?inwestycje=kod gminy lub nazwa listy. Dane wydaje serwer po kodzie dziennym, tak jak działki.
  // granice działek, uzbrojenie i sprzedaż w okolicy: wspólne dla trzech planerów; bez tego pliku planer też działa
  const okolica=()=>load("planer-mapa.js?v=1","PlanerMapa").then(()=>load("okolica.js?v=6","Okolica")).catch(()=>null);
  const inwest=o=>wejscieDzialki().then(async k=>{await k.czekaj();return k;}).then(k=>k.jest()?okolica().then(()=>load("inwestycje.js?v=15","Inwestycje")).then(b=>b.open(o)):k.pytaj({inwest:true,potem:()=>inwest(o)})).catch(()=>app.toast("Nie udało się wczytać planera. Spróbuj ponownie."));
  window.AtlasInwestycje=inwest;
  document.addEventListener("click",e=>{const b=e.target.closest?.("[data-inwestycje]");if(!b)return;const d=b.closest("dialog"),adres=b.dataset.inwestycje;if(d?.open)d.close();setTimeout(()=>inwest({adres}),d?250:0);});
  if(q.has("inwestycje")){const start=()=>inwest({adres:/^(1|)$/.test(q.get("inwestycje"))?"":q.get("inwestycje")});if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  // Potencjał gminy: prezentacja ograniczeń i miejsc pod słońce, wiatr, biogaz i inne inwestycje. Też za kodem dziennym. Przycisk [data-potencjal="kod gminy"] albo adres ?potencjal=kod.
  const potencjal=o=>wejscieDzialki().then(async k=>{await k.czekaj();return k;}).then(k=>k.jest()?okolica().then(()=>load("potencjal.js?v=8","Potencjal")).then(b=>b.open(o)):k.pytaj({potencjal:true,potem:()=>potencjal(o)})).catch(()=>app.toast("Nie udało się wczytać modułu. Spróbuj ponownie."));
  window.AtlasPotencjal=potencjal;
  document.addEventListener("click",e=>{const b=e.target.closest?.("[data-potencjal]");if(!b)return;const d=b.closest("dialog"),adres=b.dataset.potencjal;if(d?.open)d.close();setTimeout(()=>potencjal({adres}),d?250:0);});
  // Mieszkania i hale: miejsca pod bloki, domy, hale i usługi oraz puste budynki. Też za kodem dziennym. Przycisk [data-mieszkania="kod gminy"] albo adres ?mieszkania=kod.
  const mieszkania=o=>wejscieDzialki().then(async k=>{await k.czekaj();return k;}).then(k=>k.jest()?okolica().then(()=>load("mieszkania.js?v=7","Mieszkania")).then(b=>b.open(o)):k.pytaj({mieszkania:true,potem:()=>mieszkania(o)})).catch(()=>app.toast("Nie udało się wczytać modułu. Spróbuj ponownie."));
  window.AtlasMieszkania=mieszkania;
  document.addEventListener("click",e=>{const b=e.target.closest?.("[data-mieszkania]");if(!b)return;const d=b.closest("dialog"),adres=b.dataset.mieszkania;if(d?.open)d.close();setTimeout(()=>mieszkania({adres}),d?250:0);});
  if(q.has("mieszkania")){const start=()=>mieszkania({adres:q.get("mieszkania")});if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  if(q.has("potencjal")){const start=()=>potencjal({adres:q.get("potencjal")});if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  // Planer energii gminy: przycisk [data-energia-plan="kod gminy"] albo adres ?energia=kod.kod,zużycie,słońce,wiatraki,biogaz,magazyn.
  const energia=o=>przez("planer-energii",()=>load("energia-plan.js?v=14","EnergiaPlan").then(b=>b.open(o)).catch(()=>app.toast("Nie udało się wczytać planera. Spróbuj ponownie.")),{wolno:przykladG(o?.adres),przyklad:()=>energia({adres:PR().strefy.k})});
  window.AtlasEnergia=energia;
  document.addEventListener("click",e=>{
    const b=e.target.closest?.("[data-energia-plan]");if(!b)return;
    const s=window.Opowiesci?.isOpen?.()?window.Opowiesci.state?.():null,adres=b.dataset.energiaPlan||"";
    if(s)window.Opowiesci.leave?.();
    const d=b.closest("dialog");if(d?.open)d.close();
    setTimeout(()=>energia({adres,wroc:s?.story?s:null}),s?80:d?.open===false?250:0);
  });
  if(q.has("energia")){const start=()=>energia({adres:q.get("energia")});
    if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  // Dwie mapy obok siebie z linią do przesuwania: panel warstw albo adres ?suwak=lewa,prawa.
  const styl=href=>new Promise(r=>{if(document.querySelector(`link[href="${href}"]`))return r();const l=document.createElement("link");l.rel="stylesheet";l.href=href;l.onload=l.onerror=()=>r();document.head.append(l);});
  const dwie=o=>Promise.all([load("dwie-mapy.js?v=2","DwieMapy"),styl("dwie-mapy.css?v=1")]).then(([d])=>d.open(o)).catch(()=>app.toast("Nie udało się wczytać porównania map. Spróbuj ponownie."));
  window.AtlasDwieMapy=dwie;
  if(q.has("suwak")){const [l,r]=q.get("suwak").split(","),start=()=>dwie({...(l?{l}:{}),...(r?{r}:{})});
    if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  // Pomiary i analizy (punkt, obszar, bufory, odległość, profil terenu, cienie): przycisk [data-analiza] albo adres ?analiza=typ:lon,lat;lon,lat.
  // same dane analizy, bez okna: korzysta z nich okolica.js
  window.AtlasAnalizaDane=()=>load("analiza-model.js?v=1","AnalizaModel").then(()=>Promise.all([load("analiza-dane.js?v=10","AnalizaDane"),load("zakup-model.js?v=1","ZakupModel"),load("strefy-model.js?v=1","StrefyModel")])).then(()=>load("analiza-zakup.js?v=1","AnalizaZakup").catch(()=>null)).then(()=>window.AnalizaDane);
  const analiza=o=>load("analiza-model.js?v=1","AnalizaModel").then(()=>Promise.all([load("analiza-dane.js?v=10","AnalizaDane"),load("zakup-model.js?v=1","ZakupModel"),load("strefy-model.js?v=1","StrefyModel"),load("strefy.js?v=2","Strefy")])).then(()=>load("analiza-zakup.js?v=1","AnalizaZakup").catch(()=>null)).then(()=>load("analiza.js?v=8","Analiza")).then(a=>a.open(o)).catch(()=>app.toast("Nie udało się wczytać narzędzia. Spróbuj ponownie."));
  window.AtlasAnaliza=analiza;
  document.addEventListener("click",e=>{
    const b=e.target.closest?.("[data-analiza]");if(!b)return;
    const s=window.Opowiesci?.isOpen?.(),a=b.dataset.analiza||"";if(s)window.Opowiesci.leave?.();
    const d=b.closest("dialog");if(d?.open)d.close();
    setTimeout(()=>analiza(a.includes(":")?{adres:a}:{tryb:a}),s?80:d?.open===false?250:0);
  });
  if(q.has("analiza")){const start=()=>analiza({adres:q.get("analiza")});
    if(app.map?._loaded)start();else app.map?.once?.("load",()=>setTimeout(start,600));}
  const BUSY = /\b(stats-open|distance-mode|transit-module|layers-open)\b/;
  function sync() {
    const b = document.body, folded = app.isMobile() ? /^(peek|hidden)$/.test(b.dataset.snap || "") : b.classList.contains("collapsed");
    box.hidden = !folded || BUSY.test(b.className);
  }
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class", "data-snap"] });
  addEventListener("resize", sync); sync();
})();
