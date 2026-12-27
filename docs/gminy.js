/* global GminyModel */
(function () {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const app = window.PLOTS, model = window.GminyModel, esc = app.esc, Pro = window.GminaProfessional;
  const icon = (name) => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const categories = ["Przegląd", "O gminie", "Ludność", "Migracje", "Dojazdy", "Rodziny", "Finanse i firmy", "Warunki życia", "Handel", "Paczki", "Transport", "Zdrowie i służby", "Szkoły i rekreacja", "Turystyka", "Energia i ciepło", "Infrastruktura", "Planowanie", "Edukacja i kultura", "Środowisko", "Wybory", "Porównanie", "Źródła"], CAT0 = [...categories];
  // Widok serwisu (widok.js) stawia swoje działy zaraz za Przeglądem; pozostałe zostają w zwykłej kolejności.
  document.addEventListener("plots:widok", () => { const w = (window.Widok?.dzialy() || []).filter(c => CAT0.includes(c)); categories.splice(0, categories.length, "Przegląd", ...w, ...CAT0.filter(c => c !== "Przegląd" && !w.includes(c))); if (selected && $("#gminaDialog").open) renderDetails({ keep: true }); });
  const dialog = $("#gminaDialog");
  let contextRevision=0;
  let indQuery = "", data = null, loading = null, selected = null, category = "Przegląd", pendingParcel = null, selectedYear = null, trackedGmina = null;
  const categoryIcons={...Object.fromEntries(Object.entries(window.IndicatorIcons?.categories||{}).map(([k,v])=>[k,v.icon])),'Źródła':'file-text','O gminie':'sparkle','Wybory':'envelope','Porównanie':'chart-bar'};
  const categoryTone = name => ({"Ludność":"blue","Finanse i firmy":"purple","Warunki życia":"orange","Usługi":"pink","Migracje":"cyan","Dojazdy":"cyan","Rodziny":"purple","Handel":"pink","Paczki":"orange","Transport":"cyan","Zdrowie i służby":"orange","Szkoły i rekreacja":"pink","Turystyka":"green","Infrastruktura":"cyan","Energia i ciepło":"orange","Planowanie":"purple","Edukacja i kultura":"pink","Środowisko":"green"}[name] || "blue");
  async function loadGus(g, force, full = force || dialog.open) {
    await window.GusClient.enrich(g, force, { includeEnergy: full });
    if(selected?.k===g.k){drawCard();if(dialog.open&&!fullLoads.has(g.k))renderDetails({keep:true});}
  }
  // Pełne dane potrzebne dopiero po wejściu do profilu, nie przy przesuwaniu mapy / zmianie kontekstu.
  const fullLoads = new Map();
  function fullProfile(g) {
    if(!fullLoads.has(g.k))fullLoads.set(g.k,window.GusClient.enrich(g,false,{includeEnergy:true}).catch(e=>console.warn(e.message)).finally(()=>{fullLoads.delete(g.k);if(selected===g){drawCard();if(dialog.open)renderDetails({keep:true});}}));
    return fullLoads.get(g.k);
  }
  function load() {
    if (data) return Promise.resolve(data);
    // wolne łącze telefonu: 30 s na próbę i druga próba po chwilowym błędzie sieci, zanim pokażemy „niedostępne”
    const get = () => fetch("data/gminy.json", { signal: AbortSignal.timeout(30000) }).then((r) => {
      if (!r.ok) throw new Error("Nie udało się pobrać danych gmin");
      return r.json();
    });
    if (!loading) loading = get().catch(() => new Promise((r) => setTimeout(r, 1500)).then(get)).then((value) => {
      if (value.schemaVersion !== 1 || !Array.isArray(value.gminy)) throw new Error("Nieobsługiwany format danych gmin");
      data = value;
      return data;
    }).catch((error) => { loading = null; throw error; });
    return loading;
  }
  function region(g) {
    const woj = data.wojewodztwa.find((w) => w.k === g.k.slice(0, 2));
    const powiat = data.powiaty.find((p) => p.k === g.k.slice(0, 4));
    return [woj?.n, powiat ? "powiat " + powiat.n : null].filter(Boolean).join(" · ");
  }
  function recentIds() { const ids = app.store.get("gminyRecent", []); return Array.isArray(ids) ? ids.filter((id) => typeof id === "string").slice(0, 5) : []; }
  function resultList(gminy) {
    return gminy.map((g) => `<li><button type="button" data-gmina="${esc(g.k)}">${esc(g.n)}${popTag(g)}<small>${esc(g.typ || "gmina")} · ${esc(region(g))} · ${esc(g.k)}</small></button></li>`).join("");
  }
  function chooser() {
    // pierwszy raz karta wyboru jest już w index.html (widoczna od razu): zostaje, żeby nie podmieniać wyrenderowanego elementu
    const card = $("#gminaCard"), staticCard = !card.dataset.drawn && $("#gminaSearch"); card.dataset.drawn = "1";
    if (!staticCard) card.innerHTML = `<div class="gmina-head"><div><h2>Poznaj gminę.</h2><div class="gmina-type">Ludność, finanse i warunki życia</div></div></div><input id="gminaSearch" class="gmina-find" type="search" placeholder="Nazwa gminy lub TERYT" aria-label="Znajdź gminę"/><ul id="gminaResults" class="gmina-results"></ul><p class="muted small" id="gminaSearchHint">${data.gminy.length.toLocaleString("pl-PL")} gmin · źródła i lata przy wskaźnikach</p>`;
    $("#gminaSearchHint").textContent = `${data.gminy.length.toLocaleString("pl-PL")} gmin · źródła i lata przy wskaźnikach`;
    const recent = recentIds().map((id) => data.gminy.find((g) => g.k === id)).filter(Boolean);
    $("#gminaResults").innerHTML = resultList(recent);
    $("#gminaSearch").addEventListener("input", (e) => {
      const found = model.search(data.gminy, e.target.value, 8);
      $("#gminaResults").innerHTML = resultList(found);
      $("#gminaSearchHint").textContent = e.target.value.trim().length < 2 ? "Wpisz co najmniej 2 znaki" : found.length ? "Wybierz właściwy typ gminy i powiat" : "Nie znaleziono gminy";
    });
  }
  function drawCard() {
    if (!selected) { chooser(); return; }
    if (trackedGmina !== selected.k) { trackedGmina = selected.k; window.Track?.("gmina_wybrana",{gmina:selected.n,teryt:selected.k,typ:selected.typ}); }
    selected._selectedYear = null;
    const pop = model.metric(selected,model.definitions.find(x=>x.key==="ludnosc")), area = model.metric(selected,model.definitions.find(x=>x.key==="powierzchnia"));
    $("#gminaCard").innerHTML = `<button type="button" class="gmina-back" data-choose-gmina>${icon("back")}Zmień gminę</button><div class="gmina-head"><div><h2>${esc(selected.n)}${popTag(selected)}</h2><div class="gmina-type">${esc(selected.typ || "Gmina")} · ${esc(region(selected))}</div>${capitalNote(selected)}</div><div class="gmina-herb">${window.MunicipalityCrests.render(selected)}<a class="gmina-gra" data-gra target="_top" href="../Miasta-pl/encyklopedia.html#g${esc(selected.k)}" aria-label="Karta gminy ${esc(selected.n)} w grze Polski Atlas: The Game"><img src="mapapolski/kulka.svg" alt="" width="40" height="40"><span class="gg-dymek" aria-hidden="true">Karta gminy w grze</span></a></div></div><div class="gmina-stats"><div class="gmina-stat"><strong>${esc(model.formatValue(pop, false))}</strong><small>mieszkańców${pop.year ? " · " + pop.year : ""}</small></div><div class="gmina-stat"><strong>${esc(model.formatValue(area, false))}</strong><small>km²${area.year ? " · " + area.year : " · rok niepodany"}</small></div></div><button type="button" class="pz-promo" data-open-prezentacja><span class="pz-promo-ic">${Icons.svg("play")}</span><span><b>Obejrzyj prezentację gminy</b><small>mapa, zdjęcia, ciekawostki i liczby · ok. 4 min</small></span></button><button type="button" class="primary" data-gmina-details>Dane gminy ${icon("arrow")}</button><div class="gmina-more"><button type="button" class="gmina-report-link" data-open-struktura>${Icons.svg("leaf")}Pokrycie terenu</button><button type="button" class="gmina-report-link" data-gmina-report>${Icons.svg("file-text")}Raport PDF</button></div>`;
    document.dispatchEvent(new CustomEvent("plots:gmina",{detail:{id:selected.k}}));
  }
  async function select(id, fly) {
    if(window.DistanceModule?.isOpen()){window.DistanceModule.close({history:false});window.UIHistory?.open("gmina",()=>app.clearPlace(),true);}
    const context=++contextRevision;document.dispatchEvent(new Event("plots:manual-gmina"));
    try {
      await load();if(context!==contextRevision)return; const g = data.gminy.find((item) => item.k === id);
      if (!g) { app.toast("Brak profilu tej gminy w bieżącym zestawie"); return; }
      selected = g;app.setCurrentPlace(null); category = "Przegląd";
      app.showGmina();const shown=fly?window.MunicipalBoundaries?.select(g.k,true):null;
      selectedYear = null;
      await window.GusClient.seed(g).catch(()=>{});if(context!==contextRevision)return;
      app.store.set("gmina", g.k); app.store.set("gminyRecent", [g.k, ...recentIds().filter((k) => k !== g.k)].slice(0, 5));
      drawCard(); app.showGmina();
      if(fly){if(!(await shown)&&context===contextRevision&&Number.isFinite(g.lon)&&Number.isFinite(g.lat))app.framePoint(g.lon,g.lat,11);}

      if (dialog.open) renderDetails();
      if (pendingTab) { const c = categories.find(c => slugCat(c) === pendingTab); pendingTab = null; if (c) window.PLOTS_GMINY.openDetails(false, c); }
      loadGus(g, false).catch(error=>console.warn(error.message));
    } catch (error) { failure(error); }
  }
  function assessment(item) {
    const definition=model.definitions.find(d=>d.key===item.key);
    const peers=model.peers(data.gminy,definition,item.year);
    const result=window.IndicatorModel.rank(item,peers),trend=window.IndicatorModel.trend(item);
    return {...result,trend,peers};
  }
  /* Pasek pozycji: ranking gmin od 1. miejsca (lewa) do ostatniego (prawa) w województwie albo w Polsce (przełącznik),
     pinezka tej gminy, podpisane końce, gminy tuż przed i tuż za. Przeciągnięcie palcem po pasku pokazuje gminę z danego miejsca. */
  const pbStore=new Map();let pbSeq=0;
  function pbData(id,scope){
    const st=pbStore.get(id);if(!st)return null;if(st[scope])return st[scope];
    const {item,a}=st,yr=p=>item.year?p.year===item.year:!p.year&&p.reference,wk=String(selected?.k||"").slice(0,2),list=[];
    a.peers.forEach((p,i)=>{const g=data.gminy[i];if(p&&yr(p)&&Number.isFinite(p.value)&&g&&(scope==="pl"||String(g.k).slice(0,2)===wk))list.push([p.value,g.k,g.n]);});
    const dir=a.direction||1;list.sort((p,r)=>(r[0]-p[0])*dir);
    const fv=v=>model.formatValue({...item,value:v},false)+(item.unit?" "+item.unit:""),n=list.length;
    return st[scope]={n,dir,key:item.key,pts:list.map(([v,k,nm],r)=>({x:n>1?r/(n-1)*100:50,k,n:nm,get v(){return fv(v);},r:r+1}))};
  }
  function pbInner(id,scope){
    const d=pbData(id,scope);if(!d||d.n<3)return "";
    const {n,dir,pts}=d,mi=pts.findIndex(p=>p.k===selected.k);if(mi<0)return "";
    const me=pts[mi],wk=String(selected.k).slice(0,2),wn=data.wojewodztwa.find(w=>w.k===wk)?.n||"";
    const nb=(p,lab)=>p?`<button type="button" class="pb-nb" data-neighbor="${esc(p.k)}"><small>${lab}</small><em><b>${p.r}.</b> ${esc(p.n)}</em><span>${esc(p.v)}</span></button>`:"";
    return `<div class="pb-head"><span class="pb-rank"><b>${me.r}.</b> miejsce na ${n.toLocaleString("pl-PL")} gmin${scope==="pl"?" w Polsce":wn?` · woj. ${esc(wn)}`:""}</span><span class="pb-seg" role="group" aria-label="Zakres rankingu"><button type="button" data-pb-scope="woj" aria-pressed="${scope==="woj"}">Województwo</button><button type="button" data-pb-scope="pl" aria-pressed="${scope==="pl"}">Polska</button></span></div>
      <div class="pb-dir">1. miejsce = ${dir>0?"najwyższa":"najniższa"} wartość</div>
      <div class="pb-track" tabindex="0" aria-label="Ranking gmin; przeciągnij, by zobaczyć gminę z danego miejsca"><span class="pb-bar"></span><i class="pb-scrub" hidden></i><b class="pb-me" style="left:${me.x.toFixed(1)}%"><span class="pb-pin pb-${me.x<50?"left":"right"}">${esc(selected.n)}</span></b></div>
      <div class="pb-lab"><span><b>1.</b> ${esc(pts[0].n)}<br>${esc(pts[0].v)}</span><span><b>${n.toLocaleString("pl-PL")}.</b> ${esc(pts[n-1].n)}<br>${esc(pts[n-1].v)}</span></div>
      <div class="pb-info" data-def="1">${nb(pts[mi-1],"tuż przed")}${nb(pts[mi+1],"tuż za")}</div>`;
  }
  function posBar(item,a){
    if(!Number.isFinite(item.value)||!a.peers)return "";
    if(pbStore.size>400)pbStore.clear();
    const id=++pbSeq;pbStore.set(id,{item,a});const h=pbInner(id,"woj");
    return h?`<div class="posbar" data-pbid="${id}" data-scope="woj">${h}</div>`:"";
  }
  function metricCard(item) {
    const a=assessment(item);
    return `<article class="indicator-card score-${a.tone}" data-ind="${esc(item.key)}"><header><span class="metric-caption">${window.IndicatorIcons?window.IndicatorIcons.html(item,'metric-symbol'):Icons.svg(categoryIcons[item.category]||'buildings','metric-symbol')}<span>${esc(item.label)}</span></span><span class="score-pill">${Icons.svg(a.tone==='good'?'check-circle':a.tone==='bad'?'warning-circle':'minus-circle')} ${esc(a.label)}</span></header><div class="indicator-value">${esc(model.formatValue(item,false))}<small>${esc(item.unit)}</small></div><div class="indicator-context"><span>${a.rank?`Pozycja <b>${a.rank.toLocaleString('pl-PL')}</b> / ${a.n.toLocaleString('pl-PL')}`:'Pozycja —'}</span><span>${a.trend.direction?Icons.svg(a.trend.direction==='up'?'trend-up':a.trend.direction==='down'?'trend-down':'minus'):""}${esc(a.trend.text)}</span></div>${posBar(item,a)}<footer><span>${item.year?item.year+' · ':''}${esc(item.source)}</span>${window.IndHistory?.available(item.key)?`<button type="button" class="stat-map-link ih-btn" data-ind-hist="${esc(item.key)}" aria-expanded="false">${Icons.svg('chart-line')}W latach</button>`:''}${window.StatsMap&&Number.isFinite(item.value)?`<button type="button" class="stat-map-link" data-stat-map="${esc(item.key)}">${Icons.svg('poland')}Polska</button>${window.Dashboard?`<button type="button" class="stat-map-link" data-stat-chart="${esc(item.key)}" data-k="${esc(selected?.k||'')}">${Icons.svg('chart-bar')}Wykresy</button>`:''}`:''}</footer></article>`;
  }
  function rows(items) {return `<div class="indicator-grid">${items.map(metricCard).join('')}</div>`;}
  /* Długie działy: grupy zwijane (pierwsza otwarta), w grupie najpierw 6 kart, reszta po „Pokaż jeszcze”. */
  const openSecs=new Set(),closedSecs=new Set();let reportAll=false;
  const plWsk=n=>n===1?"wskaźnik":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"wskaźniki":"wskaźników";
  function secHtml(g,i,many){
    const id=category+"|"+g.label,open=reportAll||openSecs.has(id)||(!closedSecs.has(id)&&i===0);
    const tones=g.items.filter(x=>Number.isFinite(x.value)).map(x=>assessment(x).tone),good=tones.filter(t=>t==="good").length,bad=tones.filter(t=>t==="bad").length;
    const ic=many?Icons.svg(window.IndicatorIcons.of(g.items[0]).gicon):Icons.svg(categoryIcons[category]||"buildings");
    const LIM=6,cut=!reportAll&&g.items.length>LIM+2,first=cut?g.items.slice(0,LIM):g.items,rest=cut?g.items.slice(LIM):[];
    return `<details class="metric-section msec" data-sec="${esc(id)}"${open?" open":""}><summary><span class="msec-ic">${ic}</span><span class="msec-t"><b>${esc(g.label)}</b><small>${g.items.length} ${plWsk(g.items.length)}${good?` · <i class="msec-g">${good} mocn${good===1?"y":"e"}</i>`:""}${bad?` · <i class="msec-b">${bad} słab${bad===1?"y":"e"}</i>`:""}</small></span>${Icons.svg("caret-down","msec-car")}</summary><div class="indicator-grid">${first.map(metricCard).join("")}</div>${cut?`<div class="indicator-grid msec-rest" hidden>${rest.map(metricCard).join("")}</div><button type="button" class="msec-more" data-msec-more>Pokaż jeszcze ${rest.length} ${plWsk(rest.length)}</button>`:""}</details>`;
  }
  const slugCat=c=>norm(c).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const arriving = new URLSearchParams(location.search);
  let pendingTab=arriving.get("tab"), initialFact=arriving.has("odkrycie")?{k:arriving.get("q")||arriving.get("gmina"),key:arriving.get("odkrycie")}:null;
  function syncUrl(open){try{const u=new URL(location.href);if(open&&selected){u.searchParams.set("q",selected.k);u.searchParams.set("tab",slugCat(category));if(category!=="O gminie"||initialFact&&initialFact.k!==selected.k||storyFocus&&storyFocus.k!==selected.k)u.searchParams.delete("odkrycie");}else{u.searchParams.delete("tab");u.searchParams.delete("odkrycie");}history.replaceState(history.state,"",u);}catch{}}
  /* Przejście do karty wskaźnika (kafelki przeglądu, wyniki szukajki): właściwy dział, rozwinięta grupa, mignięcie karty. */
  function gotoInd(key){
    const def=model.definitions.find(d=>d.key===key);if(!def||!selected)return;const cat=model.metric(selected,def).category||def.category;
    if(cat&&cat!==category&&categories.includes(cat)){category=cat;renderDetails();syncUrl(true);}
    const card=$(`#gminaDetails [data-ind="${CSS.escape(key)}"]`);if(!card)return;
    const det=card.closest("details");if(det)det.open=true;const rest=card.closest(".msec-rest");if(rest){rest.hidden=false;rest.nextElementSibling?.matches(".msec-more")&&rest.nextElementSibling.remove();}
    requestAnimationFrame(()=>{card.scrollIntoView({block:"center",behavior:!(window.Motion?.on?.() ?? true)?"auto":"smooth"});card.classList.remove("ind-flash");void card.offsetWidth;card.classList.add("ind-flash");});
  }
  function openCatGrid(){
    let g=$("#catGrid");
    if(!g){g=document.createElement("div");g.id="catGrid";g.className="cat-grid";g.hidden=true;dialog.append(g);
      g.addEventListener("click",e=>{const b=e.target.closest("[data-cat-go]");if(b){g.hidden=true;changeCategory(b.dataset.catGo);$("#gminaDetails").scrollTop=0;}else if(e.target===g||e.target.closest("[data-cat-close]"))g.hidden=true;});
      g.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();g.hidden=true;}});}
    const col=c=>window.IndicatorIcons?.categories?.[c]?.color||({"O gminie":"#e0a100","Porównanie":"#5c6ac4","Źródła":"#8e8e93"})[c]||"#306078";
    g.innerHTML=`<div class="cat-sheet" role="dialog" aria-label="Wszystkie działy"><header><b>Wszystkie działy</b><button type="button" class="icbtn" data-cat-close aria-label="Zamknij">${Icons.svg("x")}</button></header><div class="cat-tiles">${categories.map(c=>`<button type="button" data-cat-go="${esc(c)}" aria-current="${c===category}" style="--c:${col(c)}"><span>${Icons.svg(categoryIcons[c]||"buildings")}</span>${esc(c)}</button>`).join("")}</div></div>`;
    g.hidden=false;g.querySelector('[aria-current="true"]')?.focus();
  }
  // keep: background refresh (e.g. GUS data arriving) keeps the scroll position and the expanded Wikipedia text.
  let storyFacts = null, oldNames = null, gNames = null;
  /* O gminie: ciekawostki (data/gmina-fakty.json) przeplatane zdjęciami z Wikimedia Commons. */
  /* O gminie: okładka ze zdjęciem, prawa miejskie, skróty do działów, ciekawostki pogrupowane tematycznie ze zdjęciami pomiędzy,
     nazwy miejscowości, artykuł z Wikipedii. Karty pojawiają się przy przewijaniu. */
  const STORY_KAT = [["historia", "Historia", "clock-counter-clockwise", 30], ["ludzie", "Ludzie", "users", 210], ["zabytki", "Zabytki", "castle-turret", 280],
    ["legenda", "Ciekawostki", "sparkle", 330], ["kultura", "Kultura", "film-strip", 250], ["sport", "Sport", "soccer-ball", 140],
    ["transport", "Transport", "train", 195], ["natura", "Przyroda", "tree", 120], ["gospodarka", "Z czego słynie", "factory", 40]];
  const STORY_IC = { users: "ludzie", "users-three": "ludzie", student: "ludzie", "graduation-cap": "ludzie", heart: "ludzie",
    clock: "historia", "calendar-dots": "historia", stamp: "historia", poland: "historia", "map-trifold": "historia",
    church: "zabytki", "castle-turret": "zabytki", bank: "zabytki", house: "zabytki", buildings: "zabytki",
    mountains: "natura", tree: "natura", leaf: "natura", park: "natura", waves: "natura", drop: "natura", sun: "natura", wind: "natura", plant: "natura", "paw-print": "natura",
    factory: "gospodarka", coins: "gospodarka", money: "gospodarka", hammer: "gospodarka", shovel: "gospodarka", crane: "gospodarka", lightning: "gospodarka", flame: "gospodarka", "fork-knife": "gospodarka", bread: "gospodarka", "cooking-pot": "gospodarka",
    "film-strip": "kultura", "film-slate": "kultura", "speaker-high": "kultura", "mask-happy": "kultura", "book-open": "kultura", books: "kultura", ticket: "kultura",
    "soccer-ball": "sport", barbell: "sport", "swimming-pool": "sport", bicycle: "sport", bus: "transport", tram: "transport", train: "transport", subway: "transport", car: "transport", "airplane-tilt": "transport" };
  let cityRights = null;
  /* Ikona ciekawostki z treści, gdy zapisana jest ogólna (pierwsze trafienie w tekście wygrywa). */
  const FACT_IC = [[/kolej|pociąg|dworc|dworzec|parowóz|lokomotyw/, "train"], [/młyn|wiatrak/, "wind"], [/król|książ|cesarz|hrabi|magnat|szlachc/, "crown"],
    [/bitw|wojn|powstań|powstani|żołnierz|front|partyzan|okop|bunkr|schron/, "sword"], [/legend|podani|diab|czarown|duch|upiór|zaklęt|skarb/, "magic-wand"],
    [/zamek|zamk|gród|grodzisk|warown/, "castle-turret"], [/synagog/, "synagogue"], [/kości|kaplic|parafi|klasztor|ołtarz|dzwon|organy|cerkiew|cerkw/, "church"],
    [/pożar|spłon|płomie/, "fire"], [/kopal|górnik|górnic|węgl|szyb|sztolni/, "shovel"], [/browar|piwo|piwa/, "beer-stein"], [/winnic|wino |wina /, "wine"],
    [/hut[aęy]|fabryk|zakład|przemysł|cegieln|gorzel|tkalni|przędzal/, "factory"], [/szkoł|uczni|nauczyc|uniwersyt|akadem/, "student"], [/most[^a-z]|mostu|mosty/, "bridge"],
    [/lotnisk|samolot|lotnik|szybowc/, "airplane-takeoff"], [/kopiec|wzgórz|szczyt|góra |góry /, "mountains"], [/jezior|rzek|staw|źródł|wodospad/, "waves"],
    [/puszcz|las[ uóy]|lasów|dąb|dęb|lipa|lipy|drzew|pomnik przyrody/, "tree"], [/bocian|ptak|ptaki|orzeł|żuraw/, "bird"], [/ryb[ayn]|karp|pstrąg/, "fish"],
    [/koń |konie|koni|stadnin|jeździec/, "horse"], [/klub|mistrz|olimpij|medal|stadion|piłk/, "trophy"], [/muzyk|kompozyt|zespół|pieśń|piosen|koncert|festiwal|orkiestr/, "music-notes"],
    [/film|serial|kręcon|aktor/, "film-slate"], [/pisarz|poet|powieś|książk|wiersz/, "feather"], [/pałac|dwór|dwor[uz]|folwark|rezydencj/, "bank"],
    [/cmentarz|mogił|grób|grobow|nagrob/, "cross"], [/meteor|gwiazd|astronom|kosmos|kosmonaut/, "planet"], [/ratusz|prawa miejsk|lokacj|wzmiank/, "scroll"],
    [/jaskini|grota|skał/, "mountains"], [/najstarsz|największ|najwyższ|najdłuższ|jedyn|pierwsz/, "star"], [/urodził|mieszkał|zmarł|pochodzi/, "users"]];
  const GENERIC_IC = new Set(["sparkle", "clock-counter-clockwise", "stamp", "map-pin", "book-open", "clock", "calendar-dots", "poland", "map-trifold"]);
  function factIcon(f) {
    if (f.ic && !GENERIC_IC.has(f.ic) && Icons.has?.(f.ic)) return f.ic;
    const t = (f.t + " " + (f.o || "")).toLocaleLowerCase("pl-PL"); let best = null;
    for (const [re, ic] of FACT_IC) { const m = t.search(re); if (m >= 0 && (!best || m < best[0])) best = [m, ic]; }
    return best ? best[1] : (f.ic || "sparkle");
  }
  const factPhoto = f => window.FactMedia?.photo(f) || null;
  const factBook = f => window.FactMedia?.book(f) || null;
  const bookTag = p => p?.ks ? `<span class="ks-tag">${Icons.svg("book-open")}Z książki</span>` : "";
  // pod ciekawostką z ryciną: podpis, książka i przycisk powiększenia
  const bookFoot = (p, attr) => p?.ks ? `<div class="ks-foot"><p><b>${esc(p.c)}</b>Rycina z książki: ${p.u ? `<a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.ks)}</a>` : esc(p.ks)}</p><button type="button" class="dyk-btn" ${attr}>${Icons.svg("magnifying-glass")}Powiększ</button></div>` : "";
  function factPhotos(facts, gallery = []) {
    const all = gallery.slice(), match = new Map();
    facts.forEach((f, i) => { const p = factPhoto(f); if (p) { match.set(i, all.length); all.push(p); } });
    return [all, match];
  }
  // źródło ciekawostki: adres w sieci albo książka (ks), także książka z odnośnikiem do katalogu
  const factSrc = f => { const b = f.ks && !factPhoto(f)?.a && factBook(f); if (b && b.ks.startsWith(f.ks.split(",")[0])) return ""; // ta sama książka jest już pod ryciną
    const [ic, lab] = f.ks ? ["book-open", f.ks] : f.src ? srcLabel(f.src) : []; if (!lab) return ""; const cls = `gs-src${f.ks ? " gs-ks" : ""}`, in_ = `${Icons.svg(ic)}<span>${esc(lab)}</span>`;
    return f.src ? `<a class="${cls}" href="${esc(f.src)}" target="_blank" rel="noopener">${in_}</a>` : `<span class="${cls}">${in_}</span>`; };
  const srcLabel = u => { try { const a = new URL(u), h = a.hostname.replace(/^www\./, ""); if (h.endsWith("wikipedia.org")) return ["book-open", decodeURIComponent(a.pathname.split("/").pop()).replace(/_/g, " ")]; if (h.includes("opencaching")) return ["compass", "Opencaching.pl"]; return ["link", h]; } catch { return ["link", "Źródło"]; } };
  function shareFact(g, f) {
    const url = Pro.factUrl(location.href,g,f);
    const text = `${g.n}: ${f.t}. ${f.o || ""}${f.src?"\nŹródło: "+f.src:f.ks?"\nŹródło: "+f.ks:""}`.trim();
    if (navigator.share) navigator.share({ title: `Ciekawostka: ${g.n}`, text, url }).catch(err => {if(err?.name!=="AbortError")app.toast("Nie udało się udostępnić. Spróbuj ponownie.");});
    else if(navigator.clipboard) navigator.clipboard.writeText(text + "\n" + url).then(() => app.toast("Skopiowano ciekawostkę z linkiem"), () => app.toast("Nie udało się skopiować"));
    else app.toast("Udostępnianie niedostępne w tej przeglądarce");
  }
  /* Przegląd: „Czy wiesz, że…” z losową ciekawostką gminy, ze zdjęciem i przejściem do wszystkich. */
  const discoveryMeta=g=>`<div class="pro-discovery-meta">${Icons.svg("map-pin")}<span>Gmina ${esc(g.n)}</span></div>`;
  const discoveryExport=(attr)=>`<button type="button" class="pro-discovery-link" ${attr}>${Icons.svg("export")}Zapisz kartę PNG</button>`;
  async function saveDiscovery(b,g,f){if(!f||b.disabled)return;b.disabled=true;b.setAttribute("aria-busy","true");const label=b.innerHTML;b.textContent="Tworzę kartę…";try{await Pro.downloadDiscovery(g,f,location.href);app.toast("Zapisano kartę odkrycia");}catch{app.toast("Nie można utworzyć karty. Sprawdź dostępność granic i spróbuj ponownie.");}finally{b.disabled=false;b.removeAttribute("aria-busy");b.innerHTML=label;}}
  const discoveryMap=()=>`<button type="button" class="pro-discovery-link" data-gmina-map>${Icons.svg("map-trifold")}Granice gminy</button>`;
  const discoverySource=f=>factSrc(f)||(!f.src&&!f.ks?'<span class="pro-discovery-meta">Źródło niepodane</span>':"");
  let dykPick = null, storyFocus = null; // storyFocus: numer ciekawostki do pokazania po wejściu z „W okolicy”
  async function fillDyk(g) {
    const W = window.GminaWiki, J = u => fetch(u).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    if (storyFacts === null) storyFacts = await J("data/gmina-fakty.json");
    const facts = storyFacts?.gminy?.[g.k] || []; if (!facts.length) return;
    const el = $("#gminaDyk"); if (!el || selected !== g || category !== "Przegląd") return;
    const [photos, match] = factPhotos(facts);
    const draw = step => {
      if (!dykPick || dykPick.k !== g.k) dykPick = { k: g.k, i: Math.floor(Math.random() * facts.length) };
      else if (step) dykPick.i = (dykPick.i + 1) % facts.length;
      const i = dykPick.i, f = facts[i], pj = match.get(i) ?? -1, ph = pj >= 0 ? photos[pj] : null;
      el.innerHTML = `<section class="dyk${ph ? "" : " dyk-noimg"}${ph?.ks ? " is-ks" : ""}">${ph ? `<button type="button" class="dyk-ph" data-dyk-photo="${pj}" aria-label="Powiększ zdjęcie"><img data-fact-photo src="${esc(ph.t)}" alt="${esc(ph.c)}" loading="lazy" referrerpolicy="no-referrer">${bookTag(ph)}</button>` : window.FactArt?.html(f, factIcon(f)) || ""}
        <div class="dyk-b"><p class="dyk-k">${Icons.svg("sparkle")}Czy wiesz, że… <small>${i + 1}/${facts.length}</small></p>${discoveryMeta(g)}<h3>${esc(f.t)}</h3><p class="dyk-t">${esc(f.o || "")}</p>${Pro.photoCredit(ph)}${bookFoot(ph, `data-dyk-photo="${pj}"`)}
        <div class="dyk-acts"><button type="button" class="dyk-btn" data-dyk-next>${Icons.svg("arrow-right")}Następna</button><button type="button" class="dyk-btn dyk-all" data-dyk-all>Wszystkie ciekawostki</button><button type="button" class="dyk-btn dyk-sh" data-dyk-share aria-label="Udostępnij">${Icons.svg("share-network")}</button>${discoveryExport("data-dyk-export")}${discoveryMap()}${discoverySource(f)}</div></div></section>`;
      window.FactMedia?.hideBroken(el); window.FactArt?.watch(el);
    };
    draw(false);
    el.onclick = e => {
      if (e.target.closest("[data-dyk-next]")) { draw(true); return; }
      if (e.target.closest("[data-dyk-all]")) { changeCategory("O gminie"); $("#gminaDetails").scrollTop = 0; return; }
      const ex=e.target.closest("[data-dyk-export]");if(ex){saveDiscovery(ex,g,facts[dykPick.i]);return;}
      if (e.target.closest("[data-dyk-share]")) { shareFact(g, facts[dykPick.i]); return; }      const b = e.target.closest("[data-dyk-photo]"); if (b && W) W.openPhoto(photos, Number(b.dataset.dykPhoto), g.n);
    };
  }
  let cleanupStoryNavigation = null;
  function storyNavElement() {
    let nav = $("#gminaStoryNav");
    if (!nav) { // Zgodność również ze starszym dokumentem z cache PWA.
      const box = $("#gminaDetails"), wrap = document.createElement("div");
      wrap.className = "data-main";
      nav = document.createElement("nav"); nav.id = "gminaStoryNav"; nav.className = "gs-nav";
      nav.setAttribute("aria-label", "Tematy o gminie"); nav.hidden = true;
      box.before(wrap); wrap.append(nav, box);
    }
    return nav;
  }
  // Przewijamy wyłącznie treść profilu: pasek tematów nie jest częścią scrollportu.
  function storyScrollTop(box, target, center = false) {
    const rect = box.getBoundingClientRect(), item = target.getBoundingClientRect();
    const inset = center ? Math.max(8, (box.clientHeight - item.height) / 2) : 8;
    return Math.max(0, Math.min(box.scrollHeight - box.clientHeight, box.scrollTop + item.top - rect.top - inset));
  }
  async function fillStory(g, keepTop = 0) {
    const story = $("#gminaStory");
    const W = window.GminaWiki, J = u => fetch(u).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    if (storyFacts === null) storyFacts = await J("data/gmina-fakty.json");
    if (gNames === null) gNames = await J("data/nazwy-gmin.json");
    if (oldNames === null) oldNames = await J("data/dawne-nazwy.json");
    if (cityRights === null) cityRights = await J("data/prawa-miejskie.json");
    const [gal, wiki, nks] = W ? await Promise.all([W.loadPhotos(g.k).catch(() => []), W.load(g.k).catch(() => null), W.neighbours ? W.neighbours(g.k).catch(() => []) : []]) : [[], null, []];
    const el = $("#gminaStory"); if (!el || el !== story || selected !== g || category !== "O gminie") return;
    const facts = storyFacts?.gminy?.[g.k] || [], cap = p => p.c || p.f.replace(/\.[^.]+$/, "").replace(/_/g, " ");
    const wikiTitle = u => { try { const a = new URL(u); return a.hostname.endsWith("wikipedia.org") ? decodeURIComponent(a.pathname.split("/").pop()).replace(/_/g, " ") : a.hostname.replace(/^www\./, ""); } catch { return "Wikipedia"; } };
    const [photos, match] = factPhotos(facts, gal), fIdx = new Map(facts.map((f, i) => [f, i]));
    const fact = (f, n, h) => { const i = fIdx.get(f), pj = match.get(i);
      return `<article id="gs-f${i}" class="gs-fact gs-rv${pj !== undefined ? " gs-hasph" : " gs-art"}${photos[pj]?.ks ? " is-ks" : ""}" style="--h:${h};--d:${(n % 4) * 70}ms">${pj !== undefined ? `<button type="button" class="gs-fph" data-photo="${pj}" aria-label="Powiększ zdjęcie: ${esc(cap(photos[pj]))}"><img data-fact-photo src="${esc(photos[pj].t)}" alt="${esc(cap(photos[pj]))}" loading="lazy" referrerpolicy="no-referrer">${bookTag(photos[pj])}</button>` : ""}${pj !== undefined ? "" : window.FactArt?.html(f, factIcon(f)) || `<span class="gs-ic">${Icons.svg(factIcon(f))}</span>`}<div>${discoveryMeta(g)}<h3>${esc(f.t)}</h3><p>${esc(f.o || "")}</p>${Pro.photoCredit(photos[pj])}${bookFoot(photos[pj], `data-photo="${pj}"`)}<div class="gs-foot">${discoverySource(f) || "<span></span>"}${discoveryMap()}${discoveryExport(`data-gs-export="${i}"`)}<button type="button" class="gs-share" data-gs-share="${i}" aria-label="Udostępnij ciekawostkę">${Icons.svg("share-network")}</button></div></div></article>`; };
    const photo = i => `<button type="button" class="gs-photo gs-rv" data-photo="${i}" aria-label="Powiększ zdjęcie: ${esc(cap(photos[i]))}"><img src="${esc(photos[i].t)}" alt="${esc(cap(photos[i]))}" loading="lazy" referrerpolicy="no-referrer"><span>${esc(cap(photos[i]))}</span></button>`;
    const plural = (k, a, b, c) => k === 1 ? a : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? b : c;
    // okładka
    const hero = `<header class="gs-hero${gal.length ? "" : " gs-noimg"}"${gal.length ? ` data-photo="0"` : ""}>${gal.length ? `<img src="${esc(gal[0].t)}" alt="${esc(cap(gal[0]))}" referrerpolicy="no-referrer">` : ""}
      <div class="gs-hero-t"><small>${esc(selected.typ)}</small><h2>${esc(g.n)}</h2>${facts.length ? `<p>${facts.length} ${plural(facts.length, "ciekawostka", "ciekawostki", "ciekawostek")}${gal.length ? ` · ${gal.length} ${plural(gal.length, "zdjęcie", "zdjęcia", "zdjęć")}` : ""}</p>` : ""}</div></header>`;
    // prawa miejskie: [miasto, rok, opis z infoboksu, adres hasła]
    const rights = cityRights?.gminy?.[g.k] || [];
    const rightsHtml = rights.length ? `<section class="gs-rights gs-rv">${rights.map(([c, y, t, u]) => `<a class="gs-right" href="${esc(u || "https://pl.wikipedia.org/wiki/" + encodeURIComponent(c))}" target="_blank" rel="noopener"><span class="gs-ic">${Icons.svg("buildings")}</span><span><small>Prawa miejskie</small><b>${esc(c)}</b><em>${esc(y ? y + " r." : t)}</em>${y && t && t !== String(y) ? `<i>${esc(t)}</i>` : ""}</span></a>`).join("")}</section>` : "";
    // działy ciekawostek
    const groups = new Map(STORY_KAT.map(k => [k[0], []]));
    facts.forEach(f => { const k = groups.has(f.kat) ? f.kat : STORY_IC[f.ic] || "legenda"; groups.get(k).push(f); });
    // dział z jedną ciekawostką nie ma sensu: pojedyncze trafiają do Legend i ciekawostek
    for (const [k, L] of groups) if (k !== "legenda" && L.length === 1 && facts.length > 3) { groups.get("legenda").push(...L); groups.set(k, []); }
    const pool = gal.map((_, j) => j).slice(1); let n = 0; const secs = [];
    for (const [k, label, icn, h] of STORY_KAT) { const L = groups.get(k); if (!L.length) continue;
      const items = L.map(f => fact(f, n++, h));
      secs.push([k, label, icn, `<section class="gs-sec" id="gs-${k}"><h3 class="gs-h" style="--h:${h}">${Icons.svg(icn)}${esc(label)}<small>${L.length}</small></h3><div class="gs-flow">${items.join("")}</div></section>`]); }
    // nazwy
    const nm = gNames?.gminy?.[g.k], names = [];
    if (nm) { const li = [], NOPL = window.NOP || {};
      if (nm.s) li.push(nm.s[1] === 1 ? `<li><b>${esc(nm.s[0])}</b> to jedyna miejscowość o tej nazwie w Polsce.</li>` : `<li>W Polsce jest <b>${nm.s[1]}</b> miejscowości o nazwie ${esc(nm.s[0])}. Najbliższa leży w gminie ${esc(nm.s[2][0])} (woj. ${esc(nm.s[2][1])}), ${nm.s[2][2]} km stąd.</li>`);
      for (const [k, c, rk] of nm.c || []) li.push(`<li>${esc((NOPL[k] || [k])[0])}: <b>${c}</b> w gminie, ${rk === 1 ? "najwięcej w Polsce" : rk + ". miejsce wśród gmin"}.</li>`);
      if (nm.h) li.push(`<li>Dawna urzędowa nazwa: <b>${esc(nm.h)}</b>.</li>`);
      if (nm.z) li.push(`<li>Nazwę ${esc(nm.s[0])} ma w sobie też ${nm.z.length > 1 ? "miasta" : "miasto"} <b>${nm.z.map(([a, w]) => `${esc(a)}</b> (woj. ${esc(w)})`).join(", <b>")}.</li>`);
      if (nm.zw) li.push(`<li>Ta nazwa kryje się też w ${nm.zw[0]} ${nm.zw[0] === 1 ? "nazwie wsi" : "nazwach wsi"}, np. <b>${nm.zw[1].map(esc).join("</b>, <b>")}</b>.</li>`);
      if (nm.w) li.push(`<li>W nazwie kryje się ${nm.w.length > 1 ? "nazwa miast" : "miasto"} <b>${nm.w.map(([a, w]) => `${esc(a)}</b> (woj. ${esc(w)})`).join(", <b>")}.</li>`);
      if (nm.u) li.push(`<li>Nazwy jedyne w Polsce: <b>${nm.u.map(esc).join(", ")}</b>${nm.un > nm.u.length ? ` i ${nm.un - nm.u.length} innych` : ""}.</li>`);
      if (li.length) names.push(`<article class="gs-fact gs-old gs-rv" style="--h:250"><span class="gs-ic">${Icons.svg("map-pin")}</span><div><h3>Nazwy na mapie Polski</h3><ul class="gs-names">${li.join("")}</ul><a class="gs-src" href="https://www.gov.pl/web/gugik/panstwowy-rejestr-nazw-geograficznych" target="_blank" rel="noopener">${Icons.svg("link")}Państwowy Rejestr Nazw Geograficznych</a></div></article>`); }
    const dn = (oldNames?.de?.[g.k] || []).concat(oldNames?.gminy?.[g.k] || []);
    if (dn.length) names.push(`<article class="gs-fact gs-old gs-rv" style="--h:35"><span class="gs-ic">${Icons.svg("clock-counter-clockwise")}</span><div><h3>Kiedyś nazywały się inaczej</h3><ul>${dn.map(([a, o]) => `<li><s>${esc(o)}</s> <span>dziś</span> <b>${esc(a)}</b></li>`).join("")}</ul><a class="gs-src" href="https://www.gov.pl/web/gugik/panstwowy-rejestr-nazw-geograficznych" target="_blank" rel="noopener">${Icons.svg("link")}Państwowy Rejestr Nazw Geograficznych</a>${oldNames?.de?.[g.k] ? ` <a class="gs-src" href="https://www.wikidata.org" target="_blank" rel="noopener">${Icons.svg("link")}nazwy niemieckie: Wikidata</a>` : ""}</div></article>`);
    if (names.length) secs.push(["nazwy", "Nazwy", "map-pin", `<section class="gs-sec" id="gs-nazwy"><h3 class="gs-h" style="--h:250">${Icons.svg("map-pin")}Nazwy miejscowości</h3><div class="gs-flow">${names.join("")}</div></section>`]);
    if (W && wiki) secs.push(["wiki", "Wikipedia", "book-open", `<section class="gs-sec gs-rv" id="gs-wiki">${W.render(wiki, g.n).replace(/<h2>[\s\S]*?<\/h2>/, `<h3 class="gs-h" style="--h:220">${Icons.svg("book-open")}Z Wikipedii</h3>`)}</section>`]);
    const rest = pool.map(photo);
    if (rest.length) secs.push(["zdjecia", "Zdjęcia", "image", `<section class="gs-sec" id="gs-zdjecia"><h3 class="gs-h" style="--h:200">${Icons.svg("image")}Więcej zdjęć<small>${rest.length}</small></h3><div class="gs-more">${rest.join("")}</div></section>`]);
    // W okolicy: po jednej ciekawostce z sąsiednich gmin; najpierw ze zdjęciem dobranym ręcznie, potem ręczne, na końcu automatyczne
    const rank = f => factPhoto(f) ? 0 : !f.auto ? 1 : f.auto === 2 ? 2 : 3;
    const near = (nks || []).map(k => { const L = storyFacts?.gminy?.[k] || [], gx = data.gminy.find(x => x.k === k); if (!L.length || !gx) return null;
      const i = L.reduce((b, f, j) => rank(f) < rank(L[b]) ? j : b, 0); return { k, n: gx.n, f: L[i], i }; })
      .filter(Boolean).sort((a, b) => rank(a.f) - rank(b.f) || a.n.localeCompare(b.n, "pl")).slice(0, 6);
    if (near.length) secs.push(["okolica", "W okolicy", "compass", `<section class="gs-sec" id="gs-okolica"><h3 class="gs-h" style="--h:160">${Icons.svg("compass")}W okolicy<small>${near.length}</small></h3><div class="gs-near-list">${near.map(({ k, n, f, i }) =>
      `<button type="button" class="gs-near" data-near="${esc(k)}" data-near-f="${i}"><span class="gs-near-ph">${factPhoto(f) ? `<img data-fact-photo src="${esc(factPhoto(f).t)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : window.FactArt?.html(f, factIcon(f)) || Icons.svg(factIcon(f))}</span><span class="gs-near-b"><small>${esc(n)}</small><b>${esc(f.t)}</b><span>${esc(f.o || "")}</span></span></button>`).join("")}</div></section>`]);
    // Z książek: wszystkie mapy i ryciny tej gminy, a pod nimi przyciski do innych gmin z rycinami
    const books = facts.map(factBook).filter(Boolean);
    if (books.length) { const inne = Object.keys(storyFacts.gminy).filter(k => k !== g.k && storyFacts.gminy[k].some(factBook)).map(k => [k, data.gminy.find(x => x.k === k)?.n]).filter(x => x[1]).sort((a, b) => a[1].localeCompare(b[1], "pl"));
      secs.unshift(["ksiazki", "Mapy i ryciny", "books", `<section class="gs-sec" id="gs-ksiazki"><h3 class="gs-h" style="--h:35">${Icons.svg("books")}Mapy i ryciny z książek<small>${books.length}</small></h3>
        <div class="ks-grid">${books.map((p, i) => `<figure class="ks-fig"><button type="button" data-ks="${i}" aria-label="Powiększ: ${esc(p.c)}"><img src="${esc(p.t)}" alt="${esc(p.c)}" loading="lazy" style="aspect-ratio:${Number(p.r) || 1.4}"></button><figcaption><b>${esc(p.c)}</b><span>${Icons.svg("book-open")}${esc(p.ks)}</span></figcaption></figure>`).join("")}</div>
        ${inne.length ? `<p class="ks-inne">Ryciny są też w gminach:</p><div class="ks-btns">${inne.map(([k, n]) => `<button type="button" class="dyk-btn" data-ks-g="${esc(k)}">${esc(n)}</button>`).join("")}</div>` : ""}</section>`]); }
    // oś czasu: ciekawostki z rokiem (z tytułu, a gdy go nie ma, z treści) i prawa miejskie, od najstarszych
    // tylko pewna data: bez przedziałów (1922–2018, w latach, od…do, przełom, około), a bez roku w tytule jedna data w treści
    const RANGE = /\b\d{3,4}\s*[-–—\/]\s*\d{2,4}\b|\bw latach\b|\blat(a|ach)? \d0\.|\bod \d{3,4}\b.{0,40}\bdo \d{3,4}\b|\bprzełom|\bokoło \d|\bok\. \d|\bprzed \d{3,4}|\bpo \d{3,4}\b|\bdo \d{3,4}\b|\baż do\b|\b[XVI]+[-–][XVI]+ w/i;
    const YR = /\b(9[0-9]{2}|1[0-9]{3}|20[0-2][0-9])\b/g;
    const yr = f => { const t = f.t, o = f.o || "";
      if (RANGE.test(t) || RANGE.test(o)) return null;
      const inT = [...new Set(t.match(YR) || [])]; if (inT.length === 1) return +inT[0]; if (inT.length > 1) return null;
      const inO = [...new Set(o.replace(/\([^)]*\)/g, " ").match(YR) || [])]; return inO.length === 1 ? +inO[0] : null; };
    const tlT = t => t.replace(/\s*[:(]?\s*(?:\b(?:z|w|od|do|roku)\s+)?\b\d{4}(?:\s*r\.)?\)?$/, "") || t;
    const tl = []; facts.forEach((f, i) => { const y = yr(f); if (y && y <= new Date().getFullYear()) tl.push([y, i, f]); });
    rights.forEach(([c, y]) => { if (y && !tl.some(t => t[0] === +y && /praw/i.test(t[2].t))) tl.push([+y, -1, { t: `Prawa miejskie: ${c}`, ic: "buildings" }]); });
    tl.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (tl.length >= 3) secs.unshift(["os", "Oś czasu", "clock-counter-clockwise", `<section class="gs-sec" id="gs-os"><h3 class="gs-h" style="--h:35">${Icons.svg("clock-counter-clockwise")}Oś czasu<small>${tl[0][0]}–${tl.at(-1)[0]}</small></h3><ol class="gs-tl">${tl.map(([y, i, f]) => `<li><button type="button"${i >= 0 ? ` data-gs-fact="${i}"` : " disabled"}><b>${y}</b><span>${Icons.svg(factIcon(f))}${esc(tlT(f.t))}</span></button></li>`).join("")}</ol></section>`]);
    const box = $("#gminaDetails"), navEl = storyNavElement();
    const navLeft = navEl.dataset.gmina === g.k ? navEl.scrollLeft : 0;
    navEl.dataset.gmina = g.k;
    navEl.innerHTML = secs.length > 1 ? secs.map(([k, l, i]) => `<button type="button" data-gs-go="${k}" aria-controls="gs-${k}">${Icons.svg(i)}${esc(l)}</button>`).join("") : "";
    navEl.hidden = secs.length < 2;
    navEl.scrollLeft = navLeft;
    el.innerHTML = `${hero}${rightsHtml}${facts.length ? "" : `<p class="muted small">Ciekawostek o tej gminie jeszcze nie zebraliśmy.</p>`}${secs.map(s => s[3]).join("")}
      ${photos.length ? `<p class="wiki-license">Zdjęcia: Wikimedia Commons, autorzy i licencje po powiększeniu.${books.length ? " Mapy i ryciny z książek: autor, tytuł i rok pod każdą." : ""}</p>` : ""}${facts.length ? `<p class="wiki-license">Ciekawostki z Wikipedii, stron urzędów gmin i opisów skrytek Opencaching, źródło przy każdej.</p>` : ""}`;
    const smooth = () => !(window.Motion?.on?.() ?? true) ? "auto" : "smooth";
    const show = x => { x?.classList.add("in"); x?.querySelectorAll(".gs-rv").forEach(y => y.classList.add("in")); return x; }; // bez pustych miejsc po skoku
    const scrollStory = (target, center = false) => { if (target?.isConnected) box.scrollTo({ top: storyScrollTop(box, target, center), behavior: smooth() }); };
    navEl.onclick = e => { const go = e.target.closest("[data-gs-go]"); if (!go || !el.isConnected) return;
      const section = show(el.querySelector("#gs-" + go.dataset.gsGo));
      if (section) scrollStory(section.querySelector(".gs-h") || section);
    };
    el.onclick = e => { const kz = e.target.closest("[data-ks]"); if (kz && W) { W.openPhoto(books, Number(kz.dataset.ks), g.n); return; }
      const kg = e.target.closest("[data-ks-g]"); if (kg) { const k = kg.dataset.ksG; storyFocus = { k, i: storyFacts.gminy[k].findIndex(factBook), until: Date.now() + 5000 }; pendingTab = "o-gminie"; $("#gminaDetails").scrollTop = 0; select(k, false); return; }
      const nr = e.target.closest("[data-near]"); if (nr) { storyFocus = { k: nr.dataset.near, i: Number(nr.dataset.nearF), until: Date.now() + 5000 }; pendingTab = "o-gminie"; $("#gminaDetails").scrollTop = 0; select(nr.dataset.near, false); return; }
      const tf = e.target.closest("[data-gs-fact]"); if (tf) { const a = show(el.querySelector("#gs-f" + tf.dataset.gsFact)); if (a) { scrollStory(a, true); a.classList.remove("gs-flash"); void a.offsetWidth; a.classList.add("gs-flash"); } return; }
      const xp=e.target.closest("[data-gs-export]");if(xp){saveDiscovery(xp,g,facts[Number(xp.dataset.gsExport)]);return;}
      const sh = e.target.closest("[data-gs-share]"); if (sh) { shareFact(g, facts[Number(sh.dataset.gsShare)]); return; }
      const b = e.target.closest("[data-photo]"); if (b && W) W.openPhoto(photos, Number(b.dataset.photo), g.n); };
    // karty wjeżdżają przy przewijaniu
    const rv = el.querySelectorAll(".gs-rv");
    if (!("IntersectionObserver" in window) || !(window.Motion?.on?.() ?? true)) rv.forEach(x => x.classList.add("in"));
    else { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { root: $("#gminaDetails"), threshold: .08 }); rv.forEach(x => io.observe(x)); }
    window.FactMedia?.hideBroken(el); window.FactArt?.watch(el);
    // wejście z „W okolicy” innej gminy: przewiń do wybranej ciekawostki i ją podświetl
    // (panel bywa rysowany drugi raz po wczytaniu danych GUS, dlatego cel obowiązuje przez kilka sekund)
    if(initialFact?.k===g.k){const i=facts.findIndex(f=>Pro.factKey(f)===initialFact.key);if(i>=0)storyFocus={k:g.k,i,until:Date.now()+15000};else app.toast("Ta ciekawostka mogła zostać zaktualizowana albo usunięta.");initialFact=null;}
    if (storyFocus?.k === g.k && Date.now() < storyFocus.until) { const a = show(el.querySelector("#gs-f" + storyFocus.i));
      if (a) setTimeout(() => { if (!a.isConnected) return; scrollStory(a, true); a.classList.remove("gs-flash"); void a.offsetWidth; a.classList.add("gs-flash"); }, 250); }
    // Przy odświeżeniu danych GUS elementy powstają ponownie asynchronicznie.
    if (keepTop && !(storyFocus?.k === g.k && Date.now() < storyFocus.until)) box.scrollTop = keepTop;
    // Aktywny temat wynika z położenia nagłówków względem rzeczywistej krawędzi treści.
    // Nie ma już sztucznego offsetu na pasek, bo ten zajmuje własny rząd.
    if (!navEl.hidden) {
      const sections = [...el.querySelectorAll(".gs-sec[id]")], buttons = [...navEl.querySelectorAll("[data-gs-go]")];
      let raf = 0;
      const update = () => {
        raf = 0;
        if (!el.isConnected || navEl.hidden) return;
        const top = box.getBoundingClientRect().top + 20;
        let active = sections[0];
        for (const section of sections) {
          if ((section.querySelector(".gs-h") || section).getBoundingClientRect().top <= top) active = section;
          else break;
        }
        if (box.scrollTop > 0 && box.scrollHeight - box.scrollTop - box.clientHeight <= 2) active = sections.at(-1);
        const button = active && buttons.find(b => b.dataset.gsGo === active.id.slice(3));
        if (!button || button.classList.contains("on")) return;
        for (const b of buttons) {
          b.classList.toggle("on", b === button);
          if (b === button) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        }
        navEl.scrollTo({ left: Math.max(0, button.offsetLeft - (navEl.clientWidth - button.offsetWidth) / 2), behavior: smooth() });
      };
      const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
      box.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", queue, { passive: true });
      cleanupStoryNavigation = () => { box.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); if (raf) cancelAnimationFrame(raf); };
      update();
    }
  }
  /* Lista działów przewija się bez drugiego paska; wygaszony brzeg pokazuje, że jest jej więcej. */
  function catFade(){const n=$("#dataCategories");n.classList.toggle("more-up",n.scrollTop>4);n.classList.toggle("more-down",n.scrollHeight-n.scrollTop-n.clientHeight>4);}
  function showActiveCat(){const nav=$("#dataCategories"),a=nav.querySelector("[aria-current=true]");if(a&&!app.isMobile()&&nav.clientHeight){const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();if(r.top<n.top+26||r.bottom>n.bottom-34)nav.scrollTop+=r.top-n.top-nav.clientHeight/2;}catFade();}
  $("#dataCategories").addEventListener("scroll",catFade,{passive:true});
  window.addEventListener("resize",()=>{if(dialog.open)catFade();},{passive:true});
  function renderDetails(opts = {}) {
    if (!selected) return;
    const box = $("#gminaDetails"), keepTop = opts.keep ? box.scrollTop : 0, wikiOpen = opts.keep && !!box.querySelector(".wiki-card.open");
    cleanupStoryNavigation?.(); cleanupStoryNavigation = null;
    const storyNav = storyNavElement(); storyNav.onclick = null;
    if (category !== "O gminie" || storyNav.dataset.gmina !== selected.k) {
      storyNav.hidden = true; storyNav.innerHTML = ""; delete storyNav.dataset.gmina;
    }
    selected._selectedYear = selectedYear;
    $("#dataCategories").innerHTML = categories.map((c) => `<button type="button" data-category="${esc(c)}" aria-current="${c === category}">${Icons.svg(categoryIcons[c])}<span>${esc(c)}</span></button>`).join("");
    $("#catAll small")?.remove();$("#catAll").insertAdjacentHTML("beforeend",`<small>${categories.indexOf(category)+1} z ${categories.length}</small>`);
    const m = model.metrics(selected);
    let body;
    if (category === "Przegląd") {
      const groups=[{label:'Ludność i demografia',icon:'users',keys:['ludnosc','przyrost_naturalny']},{label:'Finanse i przedsiębiorczość',icon:'trend-up',keys:['firmy_na_1000','pit_na_mieszk']},{label:'Mieszkanie i infrastruktura',icon:'house-line',keys:['mieszkanie_m2_os','kanalizacja_proc']},{label:'Energia i planowanie',icon:'lightning',keys:['gaz_proc','mpzp_proc']}];
      body=`${indicatorSearchHtml()}<section class="overview-hero"><div class="overview-facts">${keyTiles(selected)}<dl id="gminaQuick" class="quick-facts"></dl></div>${window.GminaWiki?GminaWiki.minimapHtml(selected.n):""}</section><div id="gminaDyk"></div><div id="gminaHighlights"></div><div id="gminaZmiany"></div><div id="gminaNeighbors"></div><div id="gminaPodobne"></div><div id="gminaWiki" class="wiki-slot"><p class="muted small">Wczytuję opis gminy z Wikipedii…</p></div><div id="gminaGallery"></div><div id="gminaPopChart"></div><div id="gminaHeritage"></div><div id="gminaNature"></div>`;
    } else if (category === "O gminie") {
      body = `<div id="gminaStory" class="gstory"><p class="muted small">Wczytuję zdjęcia i ciekawostki…</p></div>`;
    } else if (category === "Źródła") {
      body = `<h2>Dane i ich aktualność</h2><div class="source-description">Zestaw bazowy: ${esc(data.baseBuilt)}. Dane uzupełniające pobrano: ${esc(data.cardsFetched?.slice(0, 10))}. Daty pobrania nie są rokiem obserwacji.${window.GusClient.energyInfo()?` Wskaźniki energii, ciepła, planowania i środowiska: ${window.GusClient.energyInfo().count} zmiennych GUS BDL pobranych ${esc(String(window.GusClient.energyInfo().retrievedAt||"").slice(0,10))}. Wartości oznaczone „dane powiatu” dotyczą całego powiatu. Użytkowanie gruntów GUS publikował do 2014 r.`:""} Każdy wskaźnik pokazuje własny rok; brak roku w źródle jest oznaczony wprost.</div><div class="metric-list"><div class="metric-row"><div>Identyfikator jednostki</div><div>${esc(selected.k)}<small>${esc(selected.typ)}</small></div></div><div class="metric-row"><div>Zestaw źródłowy</div><div><a href="https://bdl.stat.gov.pl/" target="_blank" rel="noopener noreferrer">GUS BDL i dane referencyjne</a></div></div><div class="metric-row"><div>Oficjalne statystyki</div><div><a href="https://bdl.stat.gov.pl/" target="_blank" rel="noopener noreferrer">GUS BDL</a></div></div><div class="metric-row"><div>Usługi i otoczenie</div><div><a href="https://xoogklastry.github.io/jakdaleko/" target="_blank" rel="noopener noreferrer">Jakdaleko ${icon("arrow")}</a><small>Obiekty i ceny RCN w warstwach; dojścia piesze w karcie adresu</small></div></div></div><h2>Źródła wskaźników</h2>${rows(m)}<p class="source-description">Powierzchnia pochodzi w pierwszej kolejności z karty GUS z podanym rokiem. Starsza wartość z bazy jest używana tylko przy braku tej karty. Brak danych nie jest zerem. Zestaw zawiera również dane opisowe z Wikidata.</p>`;
    } else if (category === "Wybory") {
      body = `<div id="gminaRulers"></div><div id="gminaElections"><p class="muted small">Wczytuję wyniki wyborów…</p></div>`;
    } else if (category === "Porównanie") {
      body = `<div id="gminaCompare"><p class="muted small">Przygotowuję porównanie…</p></div>`;
    } else {
      const items=m.filter((x)=>x.category===category),grouped=window.IndicatorIcons?window.IndicatorIcons.group(items)[0]?.groups||[]:[{label:category,items}];
      // Subgroups (e.g. Gaz / Ciepło / Prąd) keep long categories readable; a single group needs no extra heading.
      const secs=grouped.length>1?grouped:[{label:category,items}];
      body=(EXTRA.includes(category)?'<div id="gminaProfileTop"></div>':'')+(category==="Turystyka"?'<div id="gminaTourPhotos"></div>':'')+secs.map((g,i)=>secHtml(g,i,secs.length>1)).join('');
    }
    $("#gminaDetails").innerHTML = `<header class="data-heading"><div><div class="eyebrow">${esc(selected.typ)} · ${esc(region(selected))}${window.DawneWoj?.dawne[selected.k]?` · kiedyś stolica województwa ${esc(window.DawneWoj.dawne[selected.k][0])}`:""}</div><div class="municipality-title">${window.MunicipalityCrests.render(selected)}<h1 id="gminaDialogTitle">${esc(selected.n)}${popTag(selected)}</h1></div><p>TERYT ${esc(selected.k)} · ${esc(category)}</p></div></header>${["Przegląd","O gminie","Wybory","Porównanie"].includes(category)?"":`<div class="data-tools"><label>Rok <select id="dataYear" aria-label="Rok danych"><option value="">Najnowsze dostępne</option>${(window.GusClient.allYears?.()||window.GusClient.years()).map(y=>`<option value="${y}" ${selectedYear===y?"selected":""}>${y}</option>`).join("")}</select></label><button type="button" data-refresh-gus>Odśwież z GUS</button></div><p class="gus-status" role="status">${esc(fullLoads.has(selected.k)&&!window.GusClient.energyInfo()?"Wczytuję pełny zestaw wskaźników…":selected._gusStatus || "Pobieranie wskaźników GUS…")}</p><details class="score-method"><summary>Jak czytać oceny i pozycje?</summary><p>Zielony: najlepsze 20%, szary: środkowe 60%, czerwony: najsłabsze 20%. Pozycja dotyczy gmin z dostępnym tym samym wskaźnikiem i rocznikiem. Remisy przekraczające próg pozostają szare. Dla bezrobocia, zgonów, obciążenia demograficznego i odpadów niższa wartość jest oceniana wyżej. Wielkości opisowe, np. ludność i powierzchnia, mają pozycję według wielkości, ale pozostają szare. Brak rocznika lub dostatecznego pokrycia oznacza brak oceny. Trend pokazuje zmianę względem poprzedniego roku, a nie zmianę pozycji.</p></details>`}${body}${category==="Przegląd"?'<aside data-atlas-slot="profile-bottom" hidden></aside>':""}${nextCard()}`;
    fillProfile(selected); if (category === "Porównanie") fillCompare(selected);
    if (category === "O gminie") fillStory(selected, keepTop);
    if (category === "Przegląd") fillDyk(selected);
    if (category === "Turystyka" && window.GminaWiki) { const g = selected; window.GminaWiki.loadPhotos(g.k).then(ph => { const el = $("#gminaTourPhotos"); if (!el || selected !== g) return; el.innerHTML = window.GminaWiki.galleryHtml(ph, g.n); el.onclick = e => { const b = e.target.closest("[data-photo]"); if (b) window.GminaWiki.openPhoto(ph, Number(b.dataset.photo), g.n); }; }).catch(() => {}); }
    if (category === "Przegląd") { fillCompendium(selected, wikiOpen, keepTop); if (indQuery) { $("#indSearch").value = indQuery; runIndicatorSearch(indQuery); } }
    $("#gminaDetails").scrollTop = keepTop;const active=$("#dataCategories [aria-current=true]");showActiveCat();if(active&&app.isMobile())$("#dataCategories").scrollTo({left:Math.max(0,active.offsetLeft-20),behavior:!(window.Motion?.on?.() ?? true)?"instant":"smooth"});
  }
  const EXTRA=["Ludność","Migracje","Dojazdy","Rodziny","Finanse i firmy","Warunki życia","Energia i ciepło"];
  function changeCategory(value,cicho){if(!categories.includes(value)||value===category)return;category=value;syncUrl(true);window.Track?.("dane_gminy",{gmina:selected?.n,teryt:selected?.k,kategoria:value});renderDetails();if(cicho)return;const content=$('#gminaDetails');content.classList.remove('category-arrive');void content.offsetWidth;content.classList.add('category-arrive');}
  /* Sąsiednie działy: na końcu działu karta następnego i przycisk poprzedniego. Na telefonie przechodzi się palcem jak w opowieściach:
     od dolnego brzegu w górę następny dział, od górnego w dół poprzedni, w bok też działa. Na komputerze działa kółko i przyciski. */
  const sasiad=d=>categories[categories.indexOf(category)+d];
  function nextCard(){const n=sasiad(1),p=sasiad(-1),b=(c,k,t)=>`<button type="button" class="${k}" data-dzial="${esc(c)}"><span class="nc-bar"></span><small>${t}</small><b>${Icons.svg(categoryIcons[c]||"arrow-right")}${esc(c)}</b></button>`;
    return `<nav class="dz-nav" aria-label="Sąsiednie działy">${p?b(p,"dz-prev","Poprzedni dział"):""}${n?b(n,"next-cat",'<span class="dz-tel">Przesuń palcem w górę</span><span class="dz-komp">Następny dział</span>'):b(categories[0],"next-cat dz-koniec","To już wszystko. Wróć na początek")}</nav>`;}
  const box=$("#gminaDetails"),zas=document.createElement("div"),PROG=56;let wDrodze=0;
  zas.className="dz-zas";zas.setAttribute("aria-hidden","true");zas.innerHTML=`<i>${Icons.svg("caret-down")}</i>`;box.after(zas);
  const bezRuchu=()=>!(window.Motion?.on?.()??true)||matchMedia("(prefers-reduced-motion:reduce)").matches;
  function przejdz(d,os="Y"){const n=sasiad(d);if(!n||wDrodze)return;
    if(bezRuchu()){box.style.transform=box.style.opacity="";changeCategory(n);return;}
    wDrodze=1;box.style.transition="transform .16s ease-in,opacity .16s";box.style.transform=`translate${os}(${-d*30}%)`;box.style.opacity="0";
    setTimeout(()=>{changeCategory(n,true);box.style.transition="none";box.style.transform=box.style.opacity="";wDrodze=0;
      box.animate?.([{transform:`translate${os}(${d*24}%)`,opacity:0},{transform:"none",opacity:1}],{duration:280,easing:"cubic-bezier(.2,.9,.3,1)"});},160);}
  const atBottom=el=>el.scrollHeight-el.scrollTop-el.clientHeight<3;
  box.addEventListener("click",e=>{const b=e.target.closest("[data-dzial]");if(!b)return;const d=categories.indexOf(b.dataset.dzial)-categories.indexOf(category);if(Math.abs(d)===1&&app.isMobile())przejdz(d);else changeCategory(b.dataset.dzial);});
  let pull=0,pullTimer=0,pullLock=0;
  function setPull(v){pull=Math.max(0,v);box.querySelector(".next-cat")?.style.setProperty("--pull",Math.min(1,pull/240).toFixed(3));}
  box.addEventListener("wheel",e=>{
    if(e.deltaY<=0||Date.now()<pullLock||!sasiad(1)||!atBottom(box)){if(pull)setPull(0);return;}
    setPull(pull+Math.min(80,e.deltaY));clearTimeout(pullTimer);pullTimer=setTimeout(()=>setPull(0),450);
    if(pull>=240){setPull(0);pullLock=Date.now()+700;przejdz(1);}
  },{passive:true});
  let gest=null;
  // w bok przewija się też część tabel i pasków w treści: tam gest w bok nie zmienia działu
  const wBok=el=>{for(;el&&el!==box;el=el.parentElement){if(el.matches("input,select,textarea,button,a,summary,.pb-track,.pop-area"))return false;if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return false;}return true;};
  const zaslona=(d,os)=>{const t=Math.min(1,Math.abs(d)/PROG),go=Math.abs(d)>PROG;zas.classList.remove("wraca");zas.classList.toggle("go",go);zas.style.opacity=d?(go?.82:t*.62).toFixed(2):"0";zas.style.setProperty("--s",(go?1:.7+t*.2).toFixed(2));zas.style.setProperty("--r",(os==="X"?(d<0?-90:90):d<0?0:180)+"deg");};
  const odslon=()=>{zas.classList.add("wraca");zas.style.opacity="0";};
  box.addEventListener("touchstart",e=>{gest=null;if(!app.isMobile()||e.touches.length!==1||wDrodze||e.target.closest("input,select,textarea,.pb-track,.pop-area"))return;
    const t=e.touches[0];gest={x:t.clientX,y:t.clientY,t:Date.now(),os:"",d:0,gora:box.scrollTop<=1,dol:atBottom(box),bok:t.clientX>24&&t.clientX<innerWidth-24&&wBok(e.target)};},{passive:true});
  box.addEventListener("touchmove",e=>{if(!gest)return;if(e.touches.length!==1){gest=null;odslon();box.style.transform="";return;}
    const t=e.touches[0],dx=t.clientX-gest.x,dy=t.clientY-gest.y;
    if(!gest.os){if(Math.hypot(dx,dy)<9)return;const X=Math.abs(dx)>Math.abs(dy)*1.3;
      if(X?!gest.bok:!(dy<0?gest.dol:gest.gora)){gest=null;return;}
      gest.os=X?"X":"Y";zas.style.top=box.offsetTop+"px";zas.style.height=box.offsetHeight+"px";}
    if(e.cancelable)e.preventDefault();
    gest.d=gest.os==="X"?dx:dy;const jest=sasiad(gest.d<0?1:-1);
    box.style.transition="none";box.style.transform=`translate${gest.os}(${gest.d*(jest?.6:.18)}px)`;zaslona(jest?gest.d:0,gest.os);},{passive:false});
  const koniecGestu=e=>{odslon();if(!gest?.os){gest=null;return;}const {d,t,os}=gest,kier=d<0?1:-1;gest=null;
    if(e.type==="touchend"&&sasiad(kier)&&(Math.abs(d)>PROG||(Math.abs(d)>24&&Date.now()-t<260)))przejdz(kier,os);
    else{box.style.transition="transform .22s cubic-bezier(.2,.9,.3,1)";box.style.transform="";}};
  box.addEventListener("touchend",koniecGestu,{passive:true});box.addEventListener("touchcancel",koniecGestu,{passive:true});
  $('#dataCategories').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=categories[categories.indexOf(category)+(e.key==='ArrowRight'?1:-1)];if(next){changeCategory(next);$('#dataCategories [aria-current=true]').focus();}});
  // Compendium: Wikipedia section and national highlights, filled after the overview renders.
  /* „Czym się wyróżnia”: porównanie z całym krajem liczone raz na gminę i po trochu, najlepiej zanim ktoś otworzy profil. */
  const hlCache=new Map(),hlKey=g=>g.k+":"+model.definitions.length;
  function liczHl(g){const W=window.GminaWiki,key=hlKey(g);if(!W)return null;
    if(!hlCache.has(key))hlCache.set(key,W.standouts(model,data.gminy,g).then(h=>{hlCache.set(key,h);return h;},e=>{hlCache.delete(key);throw e;}));
    return Promise.resolve(hlCache.get(key));}
  /* Overview: key numbers with national position, neighbours as buttons. */
  const rankCache=new Map();
  function nationalRank(def,value){
    if(!Number.isFinite(value))return null;
    if(!rankCache.has(def.key))rankCache.set(def.key,data.gminy.map(x=>model.metric(x,def).value).filter(Number.isFinite));
    const all=rankCache.get(def.key),low=def.lowerBetter||window.IndicatorModel?.lower.includes(def.key);
    return {rank:all.filter(v=>low?v<value:v>value).length+1,n:all.length,low};
  }
  // Light pictograms for the key tiles: mannequins (people, density, migration, unemployed with a bindle), area, coins.
  const MAN=`<circle cx="12" cy="4.6" r="2.4" fill="currentColor" stroke="none"/><path d="M12 8.8v6M8.4 13 12 9.8l3.6 3.2M12 14.8l-2.6 5.6M12 14.8l2.6 5.6"/>`;
  const PAWN=(x,y)=>`<circle cx="${x}" cy="${y}" r="1.5"/><path d="M${x-2.4} ${y+4.6}a2.4 2.4 0 0 1 4.8 0z"/>`;
  const KT_ICON={
    ludnosc:`<g opacity=".45" transform="translate(6.2 1.6) scale(.82)">${MAN}</g><g transform="translate(-3 0)">${MAN}</g>`,
    powierzchnia:`<rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke-dasharray="3.2 2.4"/><path d="M8.5 15.5l7-7M12 8.5h3.5V12M12 15.5H8.5V12"/>`,
    gestosc_ludnosci:`<rect x="3" y="3" width="18" height="18" rx="3.5"/><g fill="currentColor" stroke="none">${PAWN(8,6.6)}${PAWN(16,6.6)}${PAWN(12,9.4)}${PAWN(8,13.4)}${PAWN(16,13.4)}</g>`,
    dochod_na_mieszk:`<ellipse cx="10" cy="17" rx="6" ry="2.4"/><path d="M4 17v-3.2c0-1.3 2.7-2.4 6-2.4s6 1.1 6 2.4V17"/><ellipse cx="14" cy="7" rx="6" ry="2.4"/><path d="M8 7v3.4c0 .9 1.3 1.7 3.2 2.1M20 7v3.4c0 1.1-1.8 2-4.3 2.3"/>`,
    bezrobocie_proc:`<circle cx="9.2" cy="4.6" r="2.4" fill="currentColor" stroke="none"/><path d="M9.2 8.8 8.6 14.6M8.6 14.6l-2.8 5.8M8.6 14.6l3 2.2.8 3.6M9 10.4l3 -1.4M6.2 12.2 18.4 4.6"/><circle cx="19" cy="7.4" r="2.9" fill="currentColor" fill-opacity=".25"/>`,
    saldo_migracji:`<g transform="translate(-4 0)">${MAN}</g><path d="M14 8h7M18.6 5.6 21 8l-2.4 2.4M21 15.5h-7M16.4 13.1 14 15.5l2.4 2.4"/>`
  };
  const KEY_TILES=[["ludnosc","Mieszkańcy","#306078","#e7eff2"],["powierzchnia","Powierzchnia","#28a060","#e4f5ea"],["gestosc_ludnosci","Gęstość zaludnienia","#8e5bd6","#f1eafb"],["dochod_na_mieszk","Dochody budżetu na mieszkańca","#c08400","#fff3d4"],["bezrobocie_proc","Bezrobocie","#e1601a","#fdeee4"],["saldo_migracji","Saldo migracji","#0f97b0","#e1f4f7"]];
  /* Mały wykres z ostatnich lat (GUS BDL), gdy seria jest wczytana. */
  function spark(key,k){
    const s=window.GusClient?.series?.(key);if(!s)return"";const i=s.index.get(k);if(i===undefined)return"";
    const p=s.years.map((y,j)=>[y,s.values[j]?.[i]]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[0]-b[0]).slice(-11);if(p.length<3)return"";
    const vs=p.map(x=>x[1]),mn=Math.min(...vs),mx=Math.max(...vs),y=v=>(21-(mx===mn?.5:(v-mn)/(mx-mn))*18).toFixed(1);
    return `<span class="kt-spark"><svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p.map((x,j)=>`${(j/(p.length-1)*100).toFixed(1)},${y(x[1])}`).join(" ")}"/></svg><small>${p[0][0]}–${p.at(-1)[0]}</small></span>`;
  }
  function keyTiles(g){
    return `<div class="key-tiles">${KEY_TILES.map(([key,title,c,b])=>{
      const def=model.definitions.find(d=>d.key===key);if(!def)return"";
      const item=model.metric(g,def);if(!Number.isFinite(item.value))return"";
      const r=nationalRank(def,item.value),tr=window.IndicatorModel?.trend(item),desc=["ludnosc","powierzchnia","gestosc_ludnosci"].includes(key);
      const pos=r?`${r.rank.toLocaleString("pl-PL")}. z ${r.n.toLocaleString("pl-PL")}`:"",how=r?(desc?"pozycja według wielkości":r.low?"pozycja od najniższej wartości":"pozycja od najwyższej wartości"):"";
      const trend=key==="ludnosc"&&tr?.direction?`<span class="kt-trend kt-${tr.direction}">${esc(tr.text)}</span>`:"";
      const bar=r&&r.n>1?`<span class="kt-bar" aria-hidden="true"><i style="left:${((r.rank-1)/(r.n-1)*100).toFixed(1)}%"></i></span>`:"";
      return `<button type="button" class="key-tile" data-goto-ind="${key}" style="--kc:${c};--kb:${b}" aria-label="${esc(title)}: przejdź do karty wskaźnika"><span class="kt-head"><svg class="kt-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KT_ICON[key]||""}</svg><span class="kt-label">${esc(title)}</span></span><strong>${esc(model.formatValue(item,false))}<small>${esc(item.unit||"")}</small></strong><span class="kt-sub" title="${esc(how)}">${pos?`<b>${esc(pos)}</b> w kraju`:""}${item.year?" · "+esc(String(item.year)):""}</span>${bar}${trend}${spark(key,g.k)}</button>`;
    }).join("")}</div>`;
  }
  // Indicator finder on the overview: every indicator of the gmina, matched by name, unit or category (diacritics ignored).
  const norm=s=>String(s??"").toLocaleLowerCase("pl-PL").replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"");
  function indicatorSearchHtml(){return `<div class="ind-search">${Icons.svg("magnifying-glass")}<input id="indSearch" type="search" autocomplete="off" placeholder="Szukaj wskaźnika, np. bezrobocie, PIT" aria-label="Szukaj wskaźnika"/></div><div id="indResults" class="ind-results"></div>`;}
  function runIndicatorSearch(q){
    const box=$("#indResults");if(!box||!selected)return;
    const words=norm(q).split(/\s+/).filter(Boolean);if(!words.length){box.innerHTML="";return;}
    const found=model.metrics(selected).filter(x=>{const hay=norm(`${x.label} ${x.category} ${x.unit||""} ${x.key}`).split(/[^a-z0-9]+/);return words.every(w=>hay.some(t=>t.startsWith(w)));});
    const shown=found.filter(x=>Number.isFinite(x.value)).concat(found.filter(x=>!Number.isFinite(x.value))).slice(0,20);
    box.innerHTML=found.length?`<p class="muted small">${found.length===1?"1 wskaźnik":found.length+" wskaźników"}${found.length>shown.length?`, pokazuję ${shown.length}. Dopisz więcej słów, aby zawęzić`:""}. Dotknij, aby przejść do karty.</p><div class="ind-hits">${shown.map(x=>`<button type="button" class="ind-hit" data-goto-ind="${esc(x.key)}"><span class="ind-hit-ic">${Icons.svg(categoryIcons[x.category]||"buildings")}</span><span class="ind-hit-t"><b>${esc(x.label)}</b><small>${esc(x.category)}${x.year?" · "+esc(String(x.year)):""}</small></span><strong>${esc(model.formatValue(x,true))}</strong>${Icons.svg("caret-right")}</button>`).join("")}</div>`:`<p class="muted small">Brak wskaźnika pasującego do „${esc(q)}”.</p>`;
  }
  /* Profile sections (charts, heritage, nature, elections) filled after render from data/profil, dziedzictwo, wybory. */
  let electionPick=null;
  function fillProfile(g){
    const P=window.GminaProfile;if(!P)return;
    P.load(g.k).then(d=>{
      if(selected!==g)return;
      const put=(id,html)=>{const el=$("#"+id);if(el){el.innerHTML=html;P.bindPop(el);}};
      if(category==="Przegląd"){put("gminaPopChart",P.popChart(d.profil));put("gminaHeritage",P.heritage(d.dz));put("gminaNature",P.nature(d.dz));}
      else if(["Ludność","Migracje","Dojazdy","Rodziny"].includes(category)){put("gminaProfileTop",category==="Ludność"?P.popChart(d.profil)+P.pyramid(d.profil,d.ages,d.ref):"");const L=d.profil?.lud,lud=L?L[1][2021-L[0]]:null;window.GminaExtra?.fill(g,$("#gminaProfileTop"),category,lud);}
      else if(category==="Warunki życia"||category==="Energia i ciepło"){put("gminaProfileTop","");window.GminaExtra?.fill(g,$("#gminaProfileTop"),category);}
      else if(category==="Finanse i firmy")put("gminaProfileTop",P.budget(d.profil));
      else if(category==="Wybory"){window.Urzedy?.get(g.k).then(u=>{const r=$("#gminaRulers");if(r&&selected===g)r.innerHTML=window.Urzedy.rulers(u);});const el=$("#gminaElections");if(el){const draw=()=>{el.innerHTML=P.elections(d.wyb,electionPick)||'<p class="muted">Brak wyników wyborów dla tej gminy.</p>';};draw();el.onclick=e=>{const b=e.target.closest("[data-election]");if(b){electionPick=b.dataset.election;draw();}};}}
    }).catch(()=>{});
  }
  /* Comparison tab: the gmina, chosen gminas (default: the largest neighbours), powiat average and national median. */
  const COMPARE_KEYS=["ludnosc","gestosc_ludnosci","saldo_migracji","przyrost_naturalny","poprod_proc","dochod_na_mieszk","dochody_wlasne_udzial","pit_na_mieszk","bezrobocie_proc","firmy_na_1000","mieszkanie_m2_os","wodociag_proc","kanalizacja_proc","gaz_proc","mpzp_proc","turysci_1000"];
  let compareFor=null,comparePicks=[],compareKeys=null;
  const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):NaN;};
  async function compareDefaults(g){
    if(compareFor===g.k)return;compareFor=g.k;
    const ks=window.GminaWiki?await window.GminaWiki.neighbours(g.k).catch(()=>[]):[];
    if(compareFor!==g.k)return;
    const pop=x=>model.metric(x,model.definitions.find(d=>d.key==="ludnosc"),null).value||0;
    comparePicks=ks.map(k=>data.gminy.find(x=>x.k===k)).filter(Boolean).sort((a,b)=>pop(b)-pop(a)).slice(0,1).map(x=>x.k);
  }
  function compareKeyList(){if(!compareKeys){const saved=app.store.get("compareKeys",null);compareKeys=Array.isArray(saved)&&saved.length?saved:COMPARE_KEYS.slice();}return compareKeys.filter(k=>model.definitions.some(d=>d.key===k));}
  function compareCard(def,units){
    const m=units.map(u=>model.metric(u,def,null)),cmp=Pro.comparison(m),yr=cmp.year;
    const peers=yr?model.peers(data.gminy,def,yr):[];
    const all=[],powVals=[];peers.forEach((v,i)=>{if(v?.year!==yr||!Number.isFinite(v.value))return;all.push(v.value);if(data.gminy[i].k.slice(0,4)===selected.k.slice(0,4))powVals.push(v.value);});
    const refs=[{n:"Średnia powiatu",v:powVals.length?powVals.reduce((a,b)=>a+b,0)/powVals.length:null},{n:"Mediana kraju",v:all.length?median(all):null}];
    const rows=[...units.map((u,i)=>({n:u.n,v:cmp.values[i],me:i===0})),...refs.map(r=>({...r,ref:true}))];
    const mx=Math.max(...rows.filter(r=>Number.isFinite(r.v)).map(r=>Math.abs(r.v)),1e-9),signed=rows.some(r=>Number.isFinite(r.v)&&r.v<0),f=v=>Number.isFinite(v)?model.formatValue({...def,value:v},false):"Brak danych";
    const bar=v=>{if(!Number.isFinite(v))return '<span class="pro-cmp-bar no-data" aria-hidden="true"></span>';const width=(Math.abs(v)/mx*(signed?50:100)).toFixed(1),left=signed?(v<0?50-Number(width):50):0;return `<span class="pro-cmp-bar${signed?" signed":""}" aria-hidden="true"><i class="${v<0?"neg":""}" style="left:${left}%;width:${width}%"></i></span>`;};
    const yrLabel=yr?`${yr} · ${cmp.coverage}/${units.length} gmin`:"Brak wspólnej daty danych";
    return `<article class="cmp-card"><header><span>${window.IndicatorIcons?window.IndicatorIcons.html(def):Icons.svg("chart-bar")}${esc(def.label)}</span><small>${esc(def.unit||"")} · ${esc(yrLabel)}</small><button type="button" class="cmp-x" data-cmp-key-del="${esc(def.key)}" aria-label="Usuń wskaźnik ${esc(def.label)}">×</button></header>
      <ul>${rows.map(r=>`<li class="${r.me?"me":r.ref?"ref":""}${Number.isFinite(r.v)?"":" no-data"}"><span class="cmp-n">${esc(r.n)}</span>${bar(r.v)}<span class="cmp-v">${esc(f(r.v))}</span></li>`).join("")}</ul></article>`;
  }
  function compareUnits(){return [selected,...comparePicks.map(k=>data.gminy.find(x=>x.k===k)).filter(Boolean)];}
  function compareHtml(){
    const units=compareUnits();
    const defs=compareKeyList().map(k=>model.definitions.find(d=>d.key===k));
    return `<section class="cmp"><div class="cmp-picks">${units.map(u=>`<span class="cmp-chip${u===selected?" me":""}">${esc(u.n)}${u===selected?"":`<button type="button" data-cmp-del="${esc(u.k)}" aria-label="Usuń ${esc(u.n)}">×</button>`}</span>`).join("")}
      ${units.length<6?`<span class="cmp-add"><input id="cmpGmina" type="search" autocomplete="off" placeholder="Dodaj gminę" aria-label="Dodaj gminę do porównania"/><ul id="cmpGminaList" class="cmp-sugg"></ul></span>`:""}</div>${Pro.compareTiles(units,region)}
      <div class="cmp-grid">${defs.map(d=>compareCard(d,units)).join("")}</div>
      <div class="cmp-add cmp-add-ind"><input id="cmpInd" type="search" autocomplete="off" placeholder="Dodaj wskaźnik do porównania" aria-label="Dodaj wskaźnik"/><ul id="cmpIndList" class="cmp-sugg"></ul></div>
      <p class="profile-note">Dla każdego wskaźnika wybieramy najnowszy rocznik z największą liczbą dostępnych porównań. Średnia powiatu i mediana kraju korzystają tylko z dostępnych obserwacji z tego samego roku. Nie mieszamy roczników; nieznany rok oznacza brak podstaw do porównania.</p></section>`;
  }
  async function fillCompare(g){
    await compareDefaults(g);if(selected!==g||category!=="Porównanie")return;
    const el=$("#gminaCompare");if(el){el.innerHTML=compareHtml();Pro.drawContours(el,compareUnits());}
  }
  function compareEvents(e){
    const t=e.target;if(category!=="Porównanie")return;
    if(e.type==="input"&&t.id==="cmpGmina"){const list=$("#cmpGminaList");const found=t.value.trim()?model.search(data.gminy,t.value,6).filter(x=>x!==selected&&!comparePicks.includes(x.k)):[];list.innerHTML=found.map(x=>`<li><button type="button" data-cmp-add="${esc(x.k)}">${esc(x.n)}<small>${esc(region(x))}</small></button></li>`).join("");return;}
    if(e.type==="input"&&t.id==="cmpInd"){const list=$("#cmpIndList"),q=norm(t.value).split(/\s+/).filter(Boolean),have=compareKeyList();const found=q.length?model.definitions.filter(d=>!have.includes(d.key)&&q.every(w=>norm(`${d.label} ${d.category} ${d.unit||""}`).includes(w))).slice(0,8):[];list.innerHTML=found.map(d=>`<li><button type="button" data-cmp-key-add="${esc(d.key)}">${esc(d.label)}<small>${esc(d.category)}${d.unit?" · "+esc(d.unit):""}</small></button></li>`).join("");return;}
    if(e.type!=="click")return;
    const b=t.closest("[data-cmp-add],[data-cmp-del],[data-cmp-key-add],[data-cmp-key-del]");if(!b)return;
    if(b.dataset.cmpAdd&&!comparePicks.includes(b.dataset.cmpAdd)&&b.dataset.cmpAdd!==selected.k&&comparePicks.length<5)comparePicks.push(b.dataset.cmpAdd);
    if(b.dataset.cmpDel)comparePicks=comparePicks.filter(k=>k!==b.dataset.cmpDel);
    if(b.dataset.cmpKeyAdd){compareKeys=[...compareKeyList(),b.dataset.cmpKeyAdd];app.store.set("compareKeys",compareKeys);}
    if(b.dataset.cmpKeyDel){compareKeys=compareKeyList().filter(k=>k!==b.dataset.cmpKeyDel);app.store.set("compareKeys",compareKeys);}
    const top=$("#gminaDetails").scrollTop;const el=$("#gminaCompare");el.innerHTML=compareHtml();Pro.drawContours(el,compareUnits());$("#gminaDetails").scrollTop=top;
  }
  async function fillNeighbours(g){
    const el=$("#gminaNeighbors");if(!el||!window.GminaWiki)return;
    const ks=await window.GminaWiki.neighbours(g.k);if(selected!==g||!el.isConnected)return;
    const list=ks.map(k=>data.gminy.find(x=>x.k===k)).filter(Boolean).sort((a,b)=>a.n.localeCompare(b.n,"pl"));
    el.innerHTML=list.length?`<section class="metric-section"><h2>${Icons.svg("map-trifold")}Sąsiednie gminy <span class="muted small">${list.length}</span></h2><div class="neighbor-list">${list.map(x=>`<button type="button" class="neighbor" data-neighbor="${esc(x.k)}">${esc(x.n)}${popTag(x)}<small>${esc(x.typ||"gmina")}${x.k.slice(0,4)!==g.k.slice(0,4)?" · "+esc(region(x)):""}</small></button>`).join("")}</div></section>`:"";
    return Object.fromEntries(list.map(x=>[x.k,x.n]));
  }
  function fillCompendium(g, wikiOpen = false, keepTop = 0){
    const W=window.GminaWiki;if(!W)return;
    window.GminaZmiany?.fill(g,{current:()=>selected,gminy:data.gminy,region,wojName:x=>data.wojewodztwa.find(w=>w.k===x.k.slice(0,2))?.n||"",zm:()=>$("#gminaZmiany"),pod:()=>$("#gminaPodobne")}).catch(()=>{});
    fillNeighbours(g).then(names=>{if(selected===g)W.minimap($("#gminaMinimap"),g.k,{...names,[g.k]:g.n});}).catch(()=>{});
    W.loadPhotos(g.k).then(photos=>{const el=$("#gminaGallery");if(!el||selected!==g)return;el.innerHTML=W.galleryHtml(photos,g.n);el.onclick=e=>{const b=e.target.closest("[data-photo]");if(b)W.openPhoto(photos,Number(b.dataset.photo),g.n);};}).catch(()=>{});
    W.load(g.k).then(w=>{const el=$("#gminaWiki");if(!el||selected!==g)return;el.innerHTML=W.render(w,g.n);const q=$("#gminaQuick");if(q&&w)q.innerHTML=W.quick(w);if(wikiOpen){el.querySelector(".wiki-card")?.classList.add("open");const b=el.querySelector("[data-wiki-more]");if(b){b.setAttribute("aria-expanded","true");b.textContent="Zwiń";}}if(keepTop)$("#gminaDetails").scrollTop=keepTop;}).catch(()=>{const el=$("#gminaWiki");if(el)el.innerHTML="";});
    const drawHl=h=>{if(selected!==g||category!=="Przegląd")return;const el=$("#gminaHighlights");if(!el)return;
      // trzy grupy z jasną oceną: na plus, na minus i cechy bez oceny
      const place=x=>{const r=x.scopes[0],end=x.dir==="hi"?"najwyższy":"najniższy";return `${r.rank===1?"":r.rank+". "}${end} wynik w Polsce <small>na ${r.n.toLocaleString("pl-PL")} gmin</small>`;};
      const item=x=>`<li class="so-${x.tone}"><span class="so-ic">${window.IndicatorIcons.html(x.def)}</span><span class="so-body"><span class="so-verd">${x.judge.mark} ${x.judge.word}</span><strong>${esc(x.def.label)}</strong><span class="so-val"><b>${esc(model.formatValue({...x.def,value:x.v},false))} ${esc(x.def.unit||'')}</b></span><span class="so-place">${place(x)}</span>${x.tone==="neutral"?"":`<span class="so-why">Tu ${x.judge.why}.</span>`}</span><button type="button" class="stat-map-link" data-stat-map="${esc(x.def.key)}" aria-label="Pokaż ${esc(x.def.label)} na mapie Polski">${Icons.svg('poland')}</button></li>`;
      const groups=[["good","Na plus","thumbs-up"],["bad","Na minus","thumbs-down"],["neutral","Cechy gminy, bez oceny",""]].map(([t,l])=>[t,l,h.filter(x=>x.tone===t)]).filter(x=>x[2].length);
      el.innerHTML=h.length?`<section class="metric-section standouts"><h2>${Icons.svg('trend-up')}Czym się wyróżnia</h2>${groups.map(([t,l,L])=>`<h3 class="so-h so-h-${t}">${t==="good"?"✓":t==="bad"?"✕":"●"} ${l}<small>${L.length}</small></h3><ul class="so-list">${L.map(item).join('')}</ul>`).join('')}<p class="profile-note">Tylko wskaźniki, w których gmina jest w czołowym 1% gmin w Polsce. Ocena „dobrze” lub „źle” mówi, czy taka wartość jest korzystna dla mieszkańców. Cechy bez oceny to np. wyniki wyborów albo liczba zabytków.</p></section>`:'';if(keepTop)$("#gminaDetails").scrollTop=keepTop;};
    const h0=hlCache.get(hlKey(g));if(Array.isArray(h0))drawHl(h0);else if(!fullLoads.has(g.k)||window.GusClient.energyInfo())setTimeout(()=>liczHl(g)?.then(drawHl).catch(e=>console.warn(e)),350);
  }
  function failure(error) {
    console.warn("Municipality data:", error.message);
    $("#gminaCard").innerHTML = `<div class="inline-error">Dane gmin są chwilowo niedostępne.<br><button type="button" class="retry" data-gmina-retry>Spróbuj ponownie</button></div>`;
  }
  /* Population next to the gmina name: whole gmina (GUS), plus the town for urban-rural gminas (data/miasta.json). */
  let towns={};
  const townsReady=fetch("data/miasta.json").then(r=>r.ok?r.json():{miasta:{}}).then(d=>{towns=d.miasta||{};}).catch(()=>{});
  function popText(g){
    const pop=model.metric(g,model.definitions.find(d=>d.key==="ludnosc")).value;if(!Number.isFinite(pop))return "";
    const t=towns[g.k],fmt=v=>Math.round(v).toLocaleString("pl-PL");
    return t&&/miejsko-wiejska/.test(g.typ||"")?`${fmt(pop)}, ${fmt(t.v)} w mieście${t.n&&t.n!==g.n?" "+t.n:""}`:fmt(pop);
  }
  /* "Kiedyś stolica województwa koszalińskiego (1950–1998)" for the 31 former capitals; current capitals get their own note. */
  function capitalNote(g){const D=window.DawneWoj;if(!D)return"";const o=D.dawne[g.k];if(o)return`<div class="gmina-capital">${Icons.svg("bank")}Kiedyś stolica województwa ${esc(o[0])} (${o[1]}–1998)</div>`;return D.obecne.includes(g.k)?`<div class="gmina-capital">${Icons.svg("bank")}Miasto wojewódzkie</div>`:"";}
  function popTag(g){const t=popText(g);return t?` <span class="gmina-pop">(${esc(t)})</span>`:"";}
  async function initialize() {
    try {
      const rev = contextRevision; // select() z wyszukiwarki (np. ?q=TERYT z gry) mógł już wybrać gminę: nie nadpisuj jej zapamiętaną
      await Promise.all([load(),window.GusClient.ready().catch(()=>{}),townsReady]);
      if (rev !== contextRevision) return;
      const params = new URLSearchParams(location.search), qk = params.get("q"), initial = params.get("gmina") || (/^\d{7}$/.test(qk || "") ? qk : null) || app.store.get("gmina", null);
      if (pendingParcel) { const id = pendingParcel; pendingParcel = null; selected = data.gminy.find((g) => g.k === id) || null; drawCard(); }
      else if (initial && data.gminy.some((g) => g.k === initial)) { selected = data.gminy.find((g) => g.k === initial); drawCard(); if (params.has("gmina")) { app.showGmina(); /* link do gminy pokazuje ją na mapie, chyba że adres ma własny widok */ if (!["lon", "tryb", "opowiesc", "stat"].some(x => params.has(x))) Promise.resolve(window.MunicipalBoundaries?.select(initial, true)).then(ok => { if (!ok && rev === contextRevision && Number.isFinite(selected?.lon)) app.framePoint(selected.lon, selected.lat, 11); }).catch(() => {}); } }
      else chooser();
      if(selected){const g=selected;await window.GusClient.seed(g).catch(()=>{});if(rev!==contextRevision)return;drawCard();loadGus(g,false).catch(()=>{});}
    } catch (error) { failure(error); }
  }
  window.PLOTS_GMINY = {
    select,
    openDetails(replace=false,cat=null){if(!selected)return;if(cat&&categories.includes(cat))category=cat;window.Track?.("dane_gminy",{gmina:selected.n,teryt:selected.k,kategoria:category});fullProfile(selected);renderDetails();syncUrl(true);if(dialog.open)return;dialog.showModal();showActiveCat();window.UIHistory?.open("gmina-details",()=>dialog.close(),replace);},
    async setContext(id,message='') {
      const context=++contextRevision;await load();if(context!==contextRevision)return;const g=id?data.gminy.find(item=>item.k===id):null;
      const changed=selected?.k!==g?.k;selected=g||null;selectedYear=null;
      if(selected){app.store.set('gmina',selected.k);await window.GusClient.seed(selected).catch(()=>{});if(context!==contextRevision)return;drawCard();if(changed)loadGus(selected,false).catch(()=>{});}
      else{document.dispatchEvent(new CustomEvent('plots:gmina',{detail:{id:null}}));app.store.set('gmina',null);$('#gminaCard').innerHTML=`<div class="empty-context">${icon('town')}<h2>Gmina miejsca</h2><p class="muted small">${esc(message||'Wybierz punkt lub adres na mapie.')}</p><button type="button" class="gmina-back" data-choose-gmina>Wyszukaj gminę</button></div>`;}
      if(dialog.open&&selected)renderDetails();
    },
    current: () => selected?.k || null,
    /* For the PDF report: render one category into #gminaDetails and hand the element back. */
    report: { ready: () => selected ? fullProfile(selected) : Promise.resolve(), gmina: () => selected, region: g => region(g), categories: () => categories.filter(c => c !== "O gminie"), category: () => category, icon: c => categoryIcons[c],
      render(c) { category = c; reportAll = true; try { renderDetails(); } finally { reportAll = false; } return $("#gminaDetails"); }, restore(c) { category = c; if (selected) renderDetails(); } },
    async all() { await load(); return data.gminy; },
    // Porównanie miejsc (place-compare.js) otwiera „Porównanie” od razu z drugą gminą.
    compareWith(k) { if (selected && k !== selected.k && data?.gminy.some(g => g.k === k)) { compareFor = selected.k; comparePicks = [k]; } },
    // Statystyki i dashboard korzystają z tej samej kopii kraju (jedno pobranie i jedno JSON.parse).
    dataset: load,
    async search(query) { await load(); return model.search(data.gminy, query).map((g) => ({ kind: "gmina", data: g, title: g.n, sub: `${g.typ || "Gmina"} · ${region(g)} · TERYT ${g.k}` })); }
  };
  $("#gminaCard").addEventListener("click", (e) => {
    const button = e.target.closest("button"); if (!button) return;
    if (button.dataset.gmina) select(button.dataset.gmina, true);
    if (button.hasAttribute("data-choose-gmina")) chooser();
    if (button.hasAttribute("data-gmina-details")) { window.PLOTS_GMINY.openDetails(); }
    if (button.hasAttribute("data-gmina-report")) { window.PLOTS_GMINY.openDetails(); window.GminaReport?.open(); }
    if (button.hasAttribute("data-gmina-retry")) initialize();
  });
  $("#catAll").addEventListener("click", openCatGrid);
  $("#dataCategories").addEventListener("click", (e) => { const b = e.target.closest("[data-category]"); if (b) { changeCategory(b.dataset.category); } });
  $("#gminaDetails").addEventListener("toggle", e => { const d = e.target; if (!d.matches?.("details.msec")) return; const id = d.dataset.sec; if (d.open) { openSecs.add(id); closedSecs.delete(id); } else { closedSecs.add(id); openSecs.delete(id); } }, true);
  $("#gminaDetails").addEventListener("click", e => { const m = e.target.closest("[data-msec-more]"); if (m) { m.previousElementSibling.hidden = false; m.remove(); return; } const go = e.target.closest("[data-goto-ind]"); if (go) gotoInd(go.dataset.gotoInd); });
  dialog.addEventListener("close", () => { syncUrl(false); const g = $("#catGrid"); if (g) g.hidden = true; });
  dialog.addEventListener("close",()=>window.UIHistory?.dismiss("gmina-details"));
  $("#closeGmina").onclick = () => dialog.close();
  $("#gminaDetails").addEventListener("input", compareEvents); $("#gminaDetails").addEventListener("click", compareEvents);
  $("#gminaDetails").addEventListener("gmina-pick", (e) => { select(e.detail, false).then(()=>{$("#gminaDetails").scrollTop=0;}); });
  $("#gminaDetails").addEventListener("input", (e) => { if (e.target.id === "indSearch") { indQuery = e.target.value; runIndicatorSearch(indQuery); } });
  $("#gminaDetails").addEventListener("click", (e) => { const more=e.target.closest("[data-wiki-more]");if(more){const open=more.getAttribute("aria-expanded")!=="true";more.setAttribute("aria-expanded",open);more.textContent=open?"Zwiń":"Czytaj dalej";more.closest(".wiki-card").classList.toggle("open",open);} });
  $("#gminaDetails").addEventListener("click", (e) => { if (e.target.closest("[data-gmina-report]")) window.GminaReport?.open(); if (e.target.closest("[data-gmina-map]")) { dialog.close(); select(selected.k, true); } const n=e.target.closest("[data-neighbor]"); if (n) { select(n.dataset.neighbor, false).then(()=>{$("#gminaDetails").scrollTop=0;}); } });
  { const det=$("#gminaDetails");
    const scrub=(tr,cx)=>{const pb=tr.closest(".posbar"),d=pbData(+pb.dataset.pbid,pb.dataset.scope);if(!d)return;const r=tr.getBoundingClientRect(),f=Math.max(0,Math.min(1,(cx-r.left)/r.width)),p=d.pts[Math.round(f*(d.n-1))];
      const m=tr.querySelector(".pb-scrub");m.hidden=false;m.style.left=p.x+"%";
      const info=pb.querySelector(".pb-info");info.dataset.def="";info.innerHTML=`<span class="pb-cur"><b>${p.r}.</b> ${esc(p.n)} <span>${esc(p.v)}</span></span>${p.k!==selected.k?`<button type="button" class="pb-open" data-neighbor="${esc(p.k)}">Otwórz</button><button type="button" class="pb-open" data-pb-cmp="${esc(p.k)}" data-key="${esc(d.key||"")}">Porównaj</button>`:""}<button type="button" class="pb-x" data-pb-reset aria-label="Wróć do sąsiadów w rankingu">×</button>`;};
    let drag=null;
    det.addEventListener("pointerdown",e=>{const tr=e.target.closest(".pb-track");if(!tr)return;drag=tr;tr.setPointerCapture?.(e.pointerId);scrub(tr,e.clientX);});
    det.addEventListener("pointermove",e=>{const tr=drag||(e.pointerType==="mouse"&&e.target.closest(".pb-track"));if(tr)scrub(tr,e.clientX);});
    det.addEventListener("pointerup",()=>{drag=null;});det.addEventListener("pointercancel",()=>{drag=null;});
    det.addEventListener("keydown",e=>{const tr=e.target.closest?.(".pb-track");if(!tr||!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();const pb=tr.closest(".posbar"),d=pbData(+pb.dataset.pbid,pb.dataset.scope),m=tr.querySelector(".pb-scrub");
      const cur=m.hidden?d.pts.find(p=>p.k===selected.k).x:parseFloat(m.style.left),st=100/Math.max(1,d.n-1),nx=Math.max(0,Math.min(100,cur+(e.key==="ArrowRight"?st:-st))),r=tr.getBoundingClientRect();scrub(tr,r.left+nx/100*r.width);});
    det.addEventListener("click",e=>{const c=e.target.closest("[data-pb-cmp]");if(c){compareFor=selected.k;comparePicks=[c.dataset.pbCmp];const key=c.dataset.key;if(key){const l=compareKeyList();compareKeys=[key,...l.filter(k=>k!==key)];}changeCategory("Porównanie");$("#gminaDetails").scrollTop=0;return;}const x=e.target.closest("[data-pb-reset]");if(x){const pb=x.closest(".posbar");pb.innerHTML=pbInner(+pb.dataset.pbid,pb.dataset.scope);return;}const b=e.target.closest("[data-pb-scope]");if(!b)return;const pb=b.closest(".posbar");pb.dataset.scope=b.dataset.pbScope;pb.innerHTML=pbInner(+pb.dataset.pbid,b.dataset.pbScope);}); }
  $("#gminaDetails").addEventListener("click", async e=>{const b=e.target.closest("[data-refresh-gus]");if(b){b.disabled=true;b.textContent="Pobieram…";try{await loadGus(selected,true);}finally{if(b.isConnected){b.disabled=false;b.textContent="Odśwież z GUS";}}}});
  $("#gminaDetails").addEventListener("change",e=>{if(e.target.id==="dataYear"){selectedYear=e.target.value?Number(e.target.value):null;renderDetails();
    // Older years live in the per-indicator history files: load them for the indicators of this category, then redraw.
    const G=window.GusClient,keys=model.definitions.filter(d=>d.category===category&&G.needsHistory?.(d.key)).map(d=>d.key);
    if(selectedYear&&keys.length){const y=selectedYear;Promise.all(keys.map(k=>G.history(k))).then(()=>{if(selectedYear===y)renderDetails({keep:true});});}}});
  $("#gminaDetails").addEventListener("click",e=>{const b=e.target.closest("[data-ind-hist]");if(!b||!selected)return;const def=model.definitions.find(d=>d.key===b.dataset.indHist);if(def)window.IndHistory.toggle(b,def,selected.k,selected.n);});
  document.addEventListener("plots:parcel", e=>{const id=model.parcelTeryt(e.detail.id_dzialki);if(id)window.PLOTS_GMINY.setContext(id).catch(failure);});
  initialize();
})();
