/* global GminyModel */
(function () {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const app = window.PLOTS, model = window.GminyModel, esc = app.esc;
  const icon = (name) => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const categories = ["Przegląd", "O gminie", "Ludność", "Migracje", "Dojazdy", "Rodziny", "Finanse i firmy", "Warunki życia", "Handel", "Paczki", "Transport", "Zdrowie i służby", "Szkoły i rekreacja", "Turystyka", "Energia i ciepło", "Infrastruktura", "Planowanie", "Edukacja i kultura", "Środowisko", "Wybory", "Porównanie", "Źródła"];
  const dialog = $("#gminaDialog");
  let contextRevision=0;
  let indQuery = "", data = null, loading = null, selected = null, category = "Przegląd", pendingParcel = null, selectedYear = null, trackedGmina = null;
  const categoryIcons={...Object.fromEntries(Object.entries(window.IndicatorIcons?.categories||{}).map(([k,v])=>[k,v.icon])),'Źródła':'file-text','O gminie':'sparkle','Wybory':'envelope','Porównanie':'chart-bar'};
  const categoryTone = name => ({"Ludność":"blue","Finanse i firmy":"purple","Warunki życia":"orange","Usługi":"pink","Migracje":"cyan","Dojazdy":"cyan","Rodziny":"purple","Handel":"pink","Paczki":"orange","Transport":"cyan","Zdrowie i służby":"orange","Szkoły i rekreacja":"pink","Turystyka":"green","Infrastruktura":"cyan","Energia i ciepło":"orange","Planowanie":"purple","Edukacja i kultura":"pink","Środowisko":"green"}[name] || "blue");
  async function loadGus(g, force) {
    await window.GusClient.enrich(g, force);
    if(selected?.k===g.k){drawCard();if(dialog.open)renderDetails({keep:true});}
  }
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) loading = fetch("data/gminy.json", { signal: AbortSignal.timeout(15000) }).then((r) => {
      if (!r.ok) throw new Error("Nie udało się pobrać danych gmin");
      return r.json();
    }).then((value) => {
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
    $("#gminaCard").innerHTML = `<div class="gmina-head"><div><h2>Poznaj gminę.</h2><div class="gmina-type">Ludność, finanse i warunki życia</div></div></div><input id="gminaSearch" class="gmina-find" type="search" placeholder="Nazwa gminy lub TERYT" aria-label="Znajdź gminę"/><ul id="gminaResults" class="gmina-results"></ul><p class="muted small" id="gminaSearchHint">${data.gminy.length.toLocaleString("pl-PL")} gmin · źródła i lata przy wskaźnikach</p>`;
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
    const m = model.metrics(selected), pop = m.find((x) => x.key === "ludnosc"), area = m.find((x) => x.key === "powierzchnia");
    $("#gminaCard").innerHTML = `<button type="button" class="gmina-back" data-choose-gmina>${icon("back")}Zmień gminę</button><div class="gmina-head"><div><h2>${esc(selected.n)}${popTag(selected)}</h2><div class="gmina-type">${esc(selected.typ || "Gmina")}</div>${capitalNote(selected)}</div>${window.MunicipalityCrests.render(selected)}</div><p class="muted small">${esc(region(selected))}</p><div class="gmina-stats"><div class="gmina-stat"><strong>${esc(model.formatValue(pop, false))}</strong><small>mieszkańców${pop.year ? " · " + pop.year : ""}</small></div><div class="gmina-stat"><strong>${esc(model.formatValue(area, false))}</strong><small>km²${area.year ? " · " + area.year : " · rok niepodany"}</small></div></div><button type="button" class="primary" data-gmina-details>Dane gminy ${icon("arrow")}</button><button type="button" class="gmina-report-link" data-open-struktura>${Icons.svg("leaf")}Struktura pokrycia terenu gminy</button><button type="button" class="gmina-report-link" data-gmina-report>${Icons.svg("file-text")}Raport PDF z wszystkimi danymi</button><div class="gmina-source"><span>TERYT ${esc(selected.k)}</span><span>GUS BDL</span></div><p class="boundary-key"><i></i>Granica gminy${selected.k.endsWith('3')?'<span><i></i>Obszar miasta</span>':''}</p>`;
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
      loadGus(g, false).catch(error=>console.warn(error.message));
    } catch (error) { failure(error); }
  }
  function assessment(item) {
    const definition=model.definitions.find(d=>d.key===item.key);
    const peers=data.gminy.map(g=>model.metric({...g,_selectedYear:item.year},definition));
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
    return st[scope]={n,dir,pts:list.map(([v,k,nm],r)=>({x:n>1?r/(n-1)*100:50,k,n:nm,v:fv(v),r:r+1}))};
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
    return `<article class="indicator-card score-${a.tone}"><header><span class="metric-caption">${window.IndicatorIcons?window.IndicatorIcons.html(item,'metric-symbol'):Icons.svg(categoryIcons[item.category]||'buildings','metric-symbol')}<span>${esc(item.label)}</span></span><span class="score-pill">${Icons.svg(a.tone==='good'?'check-circle':a.tone==='bad'?'warning-circle':'minus-circle')} ${esc(a.label)}</span></header><div class="indicator-value">${esc(model.formatValue(item,false))}<small>${esc(item.unit)}</small></div><div class="indicator-context"><span>${a.rank?`Pozycja <b>${a.rank.toLocaleString('pl-PL')}</b> / ${a.n.toLocaleString('pl-PL')}`:'Pozycja —'}</span><span>${a.trend.direction?Icons.svg(a.trend.direction==='up'?'trend-up':a.trend.direction==='down'?'trend-down':'minus'):""}${esc(a.trend.text)}</span></div>${posBar(item,a)}<footer><span>${item.year?item.year+' · ':''}${esc(item.source)}</span>${window.IndHistory?.available(item.key)?`<button type="button" class="stat-map-link ih-btn" data-ind-hist="${esc(item.key)}" aria-expanded="false">${Icons.svg('chart-line')}W latach</button>`:''}${window.StatsMap&&Number.isFinite(item.value)?`<button type="button" class="stat-map-link" data-stat-map="${esc(item.key)}">${Icons.svg('poland')}Polska</button>${window.Dashboard?`<button type="button" class="stat-map-link" data-stat-chart="${esc(item.key)}" data-k="${esc(selected?.k||'')}">${Icons.svg('chart-bar')}Wykresy</button>`:''}`:''}</footer></article>`;
  }
  function rows(items) {return `<div class="indicator-grid">${items.map(metricCard).join('')}</div>`;}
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
  async function fillStory(g) {
    const W = window.GminaWiki, J = u => fetch(u).then(r => r.ok ? r.json() : {}).catch(() => ({}));
    if (storyFacts === null) storyFacts = await J("data/gmina-fakty.json");
    if (gNames === null) gNames = await J("data/nazwy-gmin.json");
    if (oldNames === null) oldNames = await J("data/dawne-nazwy.json");
    if (cityRights === null) cityRights = await J("data/prawa-miejskie.json");
    const [photos, wiki] = W ? await Promise.all([W.loadPhotos(g.k).catch(() => []), W.load(g.k).catch(() => null)]) : [[], null];
    const el = $("#gminaStory"); if (!el || selected !== g || category !== "O gminie") return;
    const facts = storyFacts?.gminy?.[g.k] || [], cap = p => p.f.replace(/\.[^.]+$/, "").replace(/_/g, " ");
    const wikiTitle = u => { try { const a = new URL(u); return a.hostname.endsWith("wikipedia.org") ? decodeURIComponent(a.pathname.split("/").pop()).replace(/_/g, " ") : a.hostname.replace(/^www\./, ""); } catch { return "Wikipedia"; } };
    const fact = (f, n, h) => `<article class="gs-fact gs-rv" style="--h:${h};--d:${(n % 4) * 70}ms"><span class="gs-ic">${Icons.svg(f.ic || "sparkle")}</span><div><h3>${esc(f.t)}</h3><p>${esc(f.o || "")}</p>${f.src ? `<a class="gs-src" href="${esc(f.src)}" target="_blank" rel="noopener">${Icons.svg("book-open")}${esc(wikiTitle(f.src))}</a>` : ""}</div></article>`;
    const photo = i => `<button type="button" class="gs-photo gs-rv" data-photo="${i}" aria-label="Powiększ zdjęcie: ${esc(cap(photos[i]))}"><img src="${esc(photos[i].t)}" alt="${esc(cap(photos[i]))}" loading="lazy" referrerpolicy="no-referrer"><span>${esc(cap(photos[i]))}</span></button>`;
    const plural = (k, a, b, c) => k === 1 ? a : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? b : c;
    // okładka
    const hero = `<header class="gs-hero${photos.length ? "" : " gs-noimg"}"${photos.length ? ` data-photo="0"` : ""}>${photos.length ? `<img src="${esc(photos[0].t)}" alt="${esc(cap(photos[0]))}" referrerpolicy="no-referrer">` : ""}
      <div class="gs-hero-t"><small>${esc(selected.typ)}</small><h2>${esc(g.n)}</h2>${facts.length ? `<p>${facts.length} ${plural(facts.length, "ciekawostka", "ciekawostki", "ciekawostek")}${photos.length ? ` · ${photos.length} ${plural(photos.length, "zdjęcie", "zdjęcia", "zdjęć")}` : ""}</p>` : ""}</div></header>`;
    // prawa miejskie: [miasto, rok, opis z infoboksu, adres hasła]
    const rights = cityRights?.gminy?.[g.k] || [];
    const rightsHtml = rights.length ? `<section class="gs-rights gs-rv">${rights.map(([c, y, t, u]) => `<a class="gs-right" href="${esc(u || "https://pl.wikipedia.org/wiki/" + encodeURIComponent(c))}" target="_blank" rel="noopener"><span class="gs-ic">${Icons.svg("buildings")}</span><span><small>Prawa miejskie</small><b>${esc(c)}</b><em>${esc(y ? y + " r." : t)}</em>${y && t && t !== String(y) ? `<i>${esc(t)}</i>` : ""}</span></a>`).join("")}</section>` : "";
    // działy ciekawostek
    const groups = new Map(STORY_KAT.map(k => [k[0], []]));
    facts.forEach(f => { const k = groups.has(f.kat) ? f.kat : STORY_IC[f.ic] || "legenda"; groups.get(k).push(f); });
    // dział z jedną ciekawostką nie ma sensu: pojedyncze trafiają do Legend i ciekawostek
    for (const [k, L] of groups) if (k !== "legenda" && L.length === 1 && facts.length > 3) { groups.get("legenda").push(...L); groups.set(k, []); }
    let pi = photos.length ? 1 : 0, n = 0; const secs = [];
    for (const [k, label, icn, h] of STORY_KAT) { const L = groups.get(k); if (!L.length) continue;
      const items = []; L.forEach((f, j) => { items.push(fact(f, n++, h)); if (j % 2 === 1 && pi < photos.length) items.push(photo(pi++)); });
      if (L.length === 1 && pi < photos.length) items.push(photo(pi++));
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
    const rest = photos.slice(pi).map((_, j) => photo(pi + j));
    if (rest.length) secs.push(["zdjecia", "Zdjęcia", "image", `<section class="gs-sec" id="gs-zdjecia"><h3 class="gs-h" style="--h:200">${Icons.svg("image")}Więcej zdjęć<small>${rest.length}</small></h3><div class="gs-more">${rest.join("")}</div></section>`]);
    const nav = secs.length > 1 ? `<nav class="gs-nav" aria-label="Działy">${secs.map(([k, l, i]) => `<button type="button" data-gs-go="${k}">${Icons.svg(i)}${esc(l)}</button>`).join("")}</nav>` : "";
    el.innerHTML = `${hero}${rightsHtml}${nav}${facts.length ? "" : `<p class="muted small">Ciekawostek o tej gminie jeszcze nie zebraliśmy.</p>`}${secs.map(s => s[3]).join("")}
      ${photos.length ? `<p class="wiki-license">Zdjęcia: Wikimedia Commons, autorzy i licencje po powiększeniu.</p>` : ""}${facts.length ? `<p class="wiki-license">Ciekawostki na podstawie haseł Wikipedii, link przy każdej.</p>` : ""}`;
    el.onclick = e => { const go = e.target.closest("[data-gs-go]"); if (go) { el.querySelector("#gs-" + go.dataset.gsGo)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); return; }
      const b = e.target.closest("[data-photo]"); if (b && W) W.openPhoto(photos, Number(b.dataset.photo), g.n); };
    // karty wjeżdżają przy przewijaniu
    const rv = el.querySelectorAll(".gs-rv");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion:reduce)").matches) rv.forEach(x => x.classList.add("in"));
    else { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { root: $("#gminaDetails"), threshold: .08 }); rv.forEach(x => io.observe(x)); }
  }
  function renderDetails(opts = {}) {
    if (!selected) return;
    const box = $("#gminaDetails"), keepTop = opts.keep ? box.scrollTop : 0, wikiOpen = opts.keep && !!box.querySelector(".wiki-card.open");
    selected._selectedYear = selectedYear;
    $("#dataCategories").innerHTML = categories.map((c) => `<button type="button" data-category="${esc(c)}" aria-current="${c === category}">${Icons.svg(categoryIcons[c])}<span>${esc(c)}</span></button>`).join("");
    const m = model.metrics(selected);
    let body;
    if (category === "Przegląd") {
      const groups=[{label:'Ludność i demografia',icon:'users',keys:['ludnosc','przyrost_naturalny']},{label:'Finanse i przedsiębiorczość',icon:'trend-up',keys:['firmy_na_1000','pit_na_mieszk']},{label:'Mieszkanie i infrastruktura',icon:'house-line',keys:['mieszkanie_m2_os','kanalizacja_proc']},{label:'Energia i planowanie',icon:'lightning',keys:['gaz_proc','mpzp_proc']}];
      body=`${indicatorSearchHtml()}<section class="overview-hero"><div class="overview-facts">${keyTiles(selected)}<dl id="gminaQuick" class="quick-facts"></dl></div>${window.GminaWiki?GminaWiki.minimapHtml(selected.n):""}</section><div id="gminaHighlights"></div><div id="gminaZmiany"></div><div id="gminaNeighbors"></div><div id="gminaPodobne"></div><div id="gminaWiki" class="wiki-slot"><p class="muted small">Wczytuję opis gminy z Wikipedii…</p></div><div id="gminaPopChart"></div><div id="gminaHeritage"></div><div id="gminaNature"></div>`;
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
      body=(EXTRA.includes(category)?'<div id="gminaProfileTop"></div>':'')+(grouped.length>1?grouped.map(g=>`<section class="metric-section"><h2>${Icons.svg(window.IndicatorIcons.of(g.items[0]).gicon)}${esc(g.label)}</h2>${rows(g.items)}</section>`).join(''):`<h2>${esc(category)}</h2>`+rows(items));
    }
    $("#gminaDetails").innerHTML = `<header class="data-heading"><div><div class="eyebrow">${esc(selected.typ)} · ${esc(region(selected))}${window.DawneWoj?.dawne[selected.k]?` · kiedyś stolica województwa ${esc(window.DawneWoj.dawne[selected.k][0])}`:""}</div><div class="municipality-title">${window.MunicipalityCrests.render(selected)}<h1 id="gminaDialogTitle">${esc(selected.n)}${popTag(selected)}</h1></div><p>TERYT ${esc(selected.k)} · ${esc(category)}</p></div><div class="dh-acts"><button type="button" class="map-button report-button" data-gmina-report>${Icons.svg("file-text")}Raport PDF</button><button type="button" class="map-button" data-gmina-map>Pokaż na mapie ${icon("arrow")}</button></div></header>${["Przegląd","O gminie","Wybory","Porównanie"].includes(category)?"":`<div class="data-tools"><label>Rok <select id="dataYear" aria-label="Rok danych"><option value="">Najnowsze dostępne</option>${(window.GusClient.allYears?.()||window.GusClient.years()).map(y=>`<option value="${y}" ${selectedYear===y?"selected":""}>${y}</option>`).join("")}</select></label><button type="button" data-refresh-gus>Odśwież z GUS</button></div><p class="gus-status" role="status">${esc(selected._gusStatus || "Pobieranie wskaźników GUS…")}</p><details class="score-method"><summary>Jak czytać oceny i pozycje?</summary><p>Zielony: najlepsze 20%, szary: środkowe 60%, czerwony: najsłabsze 20%. Pozycja dotyczy gmin z dostępnym tym samym wskaźnikiem i rocznikiem. Remisy przekraczające próg pozostają szare. Dla bezrobocia, zgonów, obciążenia demograficznego i odpadów niższa wartość jest oceniana wyżej. Wielkości opisowe, np. ludność i powierzchnia, mają pozycję według wielkości, ale pozostają szare. Brak rocznika lub dostatecznego pokrycia oznacza brak oceny. Trend pokazuje zmianę względem poprzedniego roku, a nie zmianę pozycji.</p></details>`}${body}${nextCard()}`;
    fillProfile(selected); if (category === "Porównanie") fillCompare(selected);
    if (category === "O gminie") fillStory(selected);
    if (category === "Przegląd") { fillCompendium(selected, wikiOpen, keepTop); if (indQuery) { $("#indSearch").value = indQuery; runIndicatorSearch(indQuery); } }
    $("#gminaDetails").scrollTop = keepTop;const active=$("#dataCategories [aria-current=true]");if(active&&app.isMobile())$("#dataCategories").scrollTo({left:Math.max(0,active.offsetLeft-20),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
  }
  const EXTRA=["Ludność","Migracje","Dojazdy","Rodziny","Finanse i firmy","Warunki życia","Energia i ciepło"];
  function changeCategory(value){if(!categories.includes(value)||value===category)return;category=value;window.Track?.("dane_gminy",{gmina:selected?.n,teryt:selected?.k,kategoria:value});renderDetails();const content=$('#gminaDetails');content.classList.remove('category-arrive');void content.offsetWidth;content.classList.add('category-arrive');}
  /* End of a category: a card with the next one. Scrolling on past the bottom moves there, like turning a page. */
  function nextCard(){const n=categories[categories.indexOf(category)+1];return n?`<button type="button" class="next-cat" data-next-cat="${esc(n)}"><span class="nc-bar"></span><small>Przewiń dalej lub dotknij</small><b>${Icons.svg(categoryIcons[n]||"arrow-right")}${esc(n)}</b>${Icons.svg("arrow-right")}</button>`:"";}
  function goNext(){const n=categories[categories.indexOf(category)+1];if(n){changeCategory(n);$("#gminaDetails").scrollTop=0;}}
  let pull=0,pullTimer=0,pullLock=0;
  const atBottom=el=>el.scrollHeight-el.scrollTop-el.clientHeight<3;
  function setPull(v){pull=Math.max(0,v);const b=$("#gminaDetails .next-cat");if(b)b.style.setProperty("--pull",Math.min(1,pull/240).toFixed(3));}
  function addPull(d){
    if(Date.now()<pullLock)return;const el=$("#gminaDetails");if(!$(".next-cat")||!atBottom(el)){setPull(0);return;}
    setPull(pull+d);clearTimeout(pullTimer);pullTimer=setTimeout(()=>setPull(0),450);
    if(pull>=240){setPull(0);pullLock=Date.now()+700;goNext();}
  }
  $("#gminaDetails").addEventListener("wheel",e=>{if(e.deltaY>0)addPull(Math.min(80,e.deltaY));else setPull(0);},{passive:true});
  let pullTouch=null;
  $("#gminaDetails").addEventListener("touchstart",e=>{const el=$("#gminaDetails");pullTouch=e.touches.length===1?{y:e.touches[0].clientY,bottom:atBottom(el)}:null;},{passive:true});
  $("#gminaDetails").addEventListener("touchmove",e=>{if(!pullTouch)return;const el=$("#gminaDetails");if(!pullTouch.bottom){if(atBottom(el))pullTouch={y:e.touches[0].clientY,bottom:true};return;}const dy=pullTouch.y-e.touches[0].clientY;setPull(dy>0?dy*1.6:0);},{passive:true});
  $("#gminaDetails").addEventListener("touchend",()=>{if(pullTouch&&pull>=240){pullLock=Date.now()+700;goNext();}pullTouch=null;setPull(0);},{passive:true});
  $("#gminaDetails").addEventListener("click",e=>{if(e.target.closest("[data-next-cat]"))goNext();});
  let swipe=null;
  const content=$('#gminaDetails');
  content.addEventListener('touchstart',e=>{if(!app.isMobile()||e.touches.length!==1||e.target.closest('input,select,textarea,button,a,summary')){swipe=null;return;}const t=e.touches[0];swipe=t.clientX>24&&t.clientX<innerWidth-24?{x:t.clientX,y:t.clientY,at:Date.now(),horizontal:false}:null;},{passive:true});
  content.addEventListener('touchmove',e=>{if(!swipe)return;if(e.touches.length!==1){swipe=null;return;}const t=e.touches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;if(!swipe.horizontal&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){swipe=null;return;}if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.5){swipe.horizontal=true;if(e.cancelable)e.preventDefault();}},{passive:false});
  content.addEventListener('touchend',e=>{if(!swipe)return;const start=swipe;swipe=null;const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.5||Date.now()-start.at>1000)return;const next=categories[categories.indexOf(category)+(dx<0?1:-1)];if(next)changeCategory(next);},{passive:true});
  content.addEventListener('touchcancel',()=>swipe=null,{passive:true});
  $('#dataCategories').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=categories[categories.indexOf(category)+(e.key==='ArrowRight'?1:-1)];if(next){changeCategory(next);$('#dataCategories [aria-current=true]').focus();}});
  // Compendium: Wikipedia section and national highlights, filled after the overview renders.
  const hlCache=new Map();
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
  const KEY_TILES=[["ludnosc","Mieszkańcy","#0a84ff","#e6f1ff"],["powierzchnia","Powierzchnia","#28a060","#e4f5ea"],["gestosc_ludnosci","Gęstość zaludnienia","#8e5bd6","#f1eafb"],["dochod_na_mieszk","Dochody budżetu na mieszkańca","#c08400","#fff3d4"],["bezrobocie_proc","Bezrobocie","#e1601a","#fdeee4"],["saldo_migracji","Saldo migracji","#0f97b0","#e1f4f7"]];
  function keyTiles(g){
    return `<div class="key-tiles">${KEY_TILES.map(([key,title,c,b])=>{
      const def=model.definitions.find(d=>d.key===key);if(!def)return"";
      const item=model.metric(g,def);if(!Number.isFinite(item.value))return"";
      const r=nationalRank(def,item.value),tr=window.IndicatorModel?.trend(item),desc=["ludnosc","powierzchnia","gestosc_ludnosci"].includes(key);
      const pos=r?`${r.rank.toLocaleString("pl-PL")}. z ${r.n.toLocaleString("pl-PL")}`:"",how=r?(desc?"pozycja według wielkości":r.low?"pozycja od najniższej wartości":"pozycja od najwyższej wartości"):"";
      const trend=key==="ludnosc"&&tr?.direction?`<span class="kt-trend kt-${tr.direction}">${esc(tr.text)}</span>`:"";
      return `<div class="key-tile" style="--kc:${c};--kb:${b}"><span class="kt-head"><svg class="kt-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KT_ICON[key]||""}</svg><span class="kt-label">${esc(title)}</span></span><strong>${esc(model.formatValue(item,false))}<small>${esc(item.unit||"")}</small></strong><span class="kt-sub" title="${esc(how)}">${pos?`<b>${esc(pos)}</b> w kraju`:""}${item.year?" · "+esc(String(item.year)):""}</span>${trend}</div>`;
    }).join("")}</div>`;
  }
  // Indicator finder on the overview: every indicator of the gmina, matched by name, unit or category (diacritics ignored).
  const norm=s=>String(s??"").toLocaleLowerCase("pl-PL").replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"");
  function indicatorSearchHtml(){return `<div class="ind-search">${Icons.svg("magnifying-glass")}<input id="indSearch" type="search" autocomplete="off" placeholder="Szukaj wskaźnika, np. bezrobocie, PIT" aria-label="Szukaj wskaźnika"/></div><div id="indResults" class="ind-results"></div>`;}
  function runIndicatorSearch(q){
    const box=$("#indResults");if(!box||!selected)return;
    const words=norm(q).split(/\s+/).filter(Boolean);if(!words.length){box.innerHTML="";return;}
    const found=model.metrics(selected).filter(x=>{const hay=norm(`${x.label} ${x.category} ${x.unit||""} ${x.key}`);return words.every(w=>hay.includes(w));});
    const shown=found.filter(x=>Number.isFinite(x.value)).concat(found.filter(x=>!Number.isFinite(x.value))).slice(0,12);
    box.innerHTML=found.length?`<p class="muted small">${found.length===1?"1 wskaźnik":found.length+" wskaźników"}${found.length>shown.length?`, pokazuję ${shown.length}. Dopisz więcej słów, aby zawęzić`:""}</p>${rows(shown)}`:`<p class="muted small">Brak wskaźnika pasującego do „${esc(q)}”.</p>`;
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
    const pop=x=>model.metric(x,model.definitions.find(d=>d.key==="ludnosc")).value||0;
    comparePicks=ks.map(k=>data.gminy.find(x=>x.k===k)).filter(Boolean).sort((a,b)=>pop(b)-pop(a)).slice(0,3).map(x=>x.k);
  }
  function compareKeyList(){if(!compareKeys){const saved=app.store.get("compareKeys",null);compareKeys=Array.isArray(saved)&&saved.length?saved:COMPARE_KEYS.slice();}return compareKeys.filter(k=>model.definitions.some(d=>d.key===k));}
  function compareCard(def,units,pow,kraj){
    const vals=units.map(u=>({u,v:model.metric(u,def).value}));
    const all=data.gminy.map(x=>model.metric(x,def).value).filter(Number.isFinite);
    const powVals=data.gminy.filter(x=>x.k.slice(0,4)===selected.k.slice(0,4)).map(x=>model.metric(x,def).value).filter(Number.isFinite);
    const refs=[{n:"Średnia powiatu",v:powVals.length?powVals.reduce((a,b)=>a+b,0)/powVals.length:NaN},{n:"Mediana kraju",v:median(all)}];
    const rows=[...vals.map(x=>({n:x.u.n,v:x.v,me:x.u===selected,k:x.u.k})),...refs.map(r=>({...r,ref:true}))];
    const mx=Math.max(...rows.map(r=>Math.abs(r.v)).filter(Number.isFinite),1e-9);
    const item=model.metric(selected,def),f=v=>Number.isFinite(v)?model.formatValue({...item,value:v},false):"brak";
    return `<article class="cmp-card"><header><span>${window.IndicatorIcons?window.IndicatorIcons.html(def):Icons.svg("chart-bar")}${esc(def.label)}</span><small>${esc(def.unit||"")}${item.year?" · "+item.year:""}</small><button type="button" class="cmp-x" data-cmp-key-del="${esc(def.key)}" aria-label="Usuń wskaźnik ${esc(def.label)}">×</button></header>
      <ul>${rows.map(r=>`<li class="${r.me?"me":r.ref?"ref":""}"><span class="cmp-n">${esc(r.n)}</span><span class="cmp-bar"><i class="${r.v<0?"neg":""}" style="width:${Number.isFinite(r.v)?(Math.abs(r.v)/mx*100).toFixed(1):0}%"></i></span><span class="cmp-v">${esc(f(r.v))}</span></li>`).join("")}</ul></article>`;
  }
  function compareHtml(){
    const units=[selected,...comparePicks.map(k=>data.gminy.find(x=>x.k===k)).filter(Boolean)];
    const defs=compareKeyList().map(k=>model.definitions.find(d=>d.key===k));
    return `<section class="cmp"><div class="cmp-picks">${units.map(u=>`<span class="cmp-chip${u===selected?" me":""}">${esc(u.n)}${u===selected?"":`<button type="button" data-cmp-del="${esc(u.k)}" aria-label="Usuń ${esc(u.n)}">×</button>`}</span>`).join("")}
      ${units.length<6?`<span class="cmp-add"><input id="cmpGmina" type="search" autocomplete="off" placeholder="Dodaj gminę" aria-label="Dodaj gminę do porównania"/><ul id="cmpGminaList" class="cmp-sugg"></ul></span>`:""}</div>
      <div class="cmp-grid">${defs.map(d=>compareCard(d,units)).join("")}</div>
      <div class="cmp-add cmp-add-ind"><input id="cmpInd" type="search" autocomplete="off" placeholder="Dodaj wskaźnik do porównania" aria-label="Dodaj wskaźnik"/><ul id="cmpIndList" class="cmp-sugg"></ul></div>
      <p class="profile-note">Średnia powiatu to zwykła średnia gmin powiatu, mediana kraju to wartość środkowa z ${data.gminy.length.toLocaleString("pl-PL")} gmin. Rok jak przy wskaźniku gminy.</p></section>`;
  }
  async function fillCompare(g){
    await compareDefaults(g);if(selected!==g||category!=="Porównanie")return;
    const el=$("#gminaCompare");if(el)el.innerHTML=compareHtml();
  }
  function compareEvents(e){
    const t=e.target;if(category!=="Porównanie")return;
    if(e.type==="input"&&t.id==="cmpGmina"){const list=$("#cmpGminaList");const found=t.value.trim()?model.search(data.gminy,t.value,6).filter(x=>x!==selected&&!comparePicks.includes(x.k)):[];list.innerHTML=found.map(x=>`<li><button type="button" data-cmp-add="${esc(x.k)}">${esc(x.n)}<small>${esc(region(x))}</small></button></li>`).join("");return;}
    if(e.type==="input"&&t.id==="cmpInd"){const list=$("#cmpIndList"),q=norm(t.value).split(/\s+/).filter(Boolean),have=compareKeyList();const found=q.length?model.definitions.filter(d=>!have.includes(d.key)&&q.every(w=>norm(`${d.label} ${d.category} ${d.unit||""}`).includes(w))).slice(0,8):[];list.innerHTML=found.map(d=>`<li><button type="button" data-cmp-key-add="${esc(d.key)}">${esc(d.label)}<small>${esc(d.category)}${d.unit?" · "+esc(d.unit):""}</small></button></li>`).join("");return;}
    if(e.type!=="click")return;
    const b=t.closest("[data-cmp-add],[data-cmp-del],[data-cmp-key-add],[data-cmp-key-del]");if(!b)return;
    if(b.dataset.cmpAdd)comparePicks.push(b.dataset.cmpAdd);
    if(b.dataset.cmpDel)comparePicks=comparePicks.filter(k=>k!==b.dataset.cmpDel);
    if(b.dataset.cmpKeyAdd){compareKeys=[...compareKeyList(),b.dataset.cmpKeyAdd];app.store.set("compareKeys",compareKeys);}
    if(b.dataset.cmpKeyDel){compareKeys=compareKeyList().filter(k=>k!==b.dataset.cmpKeyDel);app.store.set("compareKeys",compareKeys);}
    const top=$("#gminaDetails").scrollTop;$("#gminaCompare").innerHTML=compareHtml();$("#gminaDetails").scrollTop=top;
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
    const drawHl=()=>{if(selected!==g||category!=="Przegląd")return;const el=$("#gminaHighlights");if(!el)return;const key=g.k+":"+model.definitions.length;if(!hlCache.has(key))hlCache.set(key,W.standouts(model,data.gminy,g));const h=hlCache.get(key);
      const pw=data.powiaty.find(p=>p.k===g.k.slice(0,4)),wj=data.wojewodztwa.find(w=>w.k===g.k.slice(0,2));
      const where=s=>s==="powiat"?`w powiecie`:s==="woj"?`w woj. ${wj?wj.n.replace(/ie$/,"im"):""}`:"w kraju";
      el.innerHTML=h.length?`<section class="metric-section standouts"><h2>${Icons.svg('trend-up')}Czym się wyróżnia</h2><ul class="so-list">${h.map(x=>`<li class="so-${x.tone||"neutral"}"><span class="so-ic">${window.IndicatorIcons.html(x.def)}</span><span class="so-body"><strong>${esc(x.def.label)}</strong><span class="so-val"><b>${esc(model.formatValue({...x.def,value:x.v},false))} ${esc(x.def.unit||'')}</b> · ${x.dir==="hi"?"▲ wysoko":"▼ nisko"}</span><span class="so-ranks">${x.scopes.map(sc=>`<span class="so-badge" title="${sc.rank}. miejsce ${x.dir==="hi"?"od najwyższej":"od najniższej"} wartości na ${sc.n.toLocaleString('pl-PL')} gmin"><b>${sc.rank}.</b> ${esc(where(sc.s))}${sc.s==="kraj"?` <small>z ${sc.n.toLocaleString('pl-PL')}</small>`:""}</span>`).join('')}</span></span><button type="button" class="stat-map-link" data-stat-map="${esc(x.def.key)}" aria-label="Pokaż ${esc(x.def.label)} na mapie Polski">${Icons.svg('poland')}</button></li>`).join('')}</ul><p class="profile-note">Tylko wskaźniki, w których gmina jest w czołowym 1% gmin w Polsce: ▲ licząc od najwyższej wartości, ▼ od najniższej. Zielone to wynik korzystny, pomarańczowe niekorzystny, szare to dane opisowe (np. wyniki wyborów).</p></section>`:'';if(keepTop)$("#gminaDetails").scrollTop=keepTop;};
    if(hlCache.has(g.k+":"+model.definitions.length))drawHl();else setTimeout(drawHl,30);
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
      await load();
      await Promise.all([window.GusClient.ready().catch(()=>{}),townsReady]);
      const params = new URLSearchParams(location.search), initial = params.get("gmina") || app.store.get("gmina", null);
      if (pendingParcel) { const id = pendingParcel; pendingParcel = null; selected = data.gminy.find((g) => g.k === id) || null; drawCard(); }
      else if (initial && data.gminy.some((g) => g.k === initial)) { selected = data.gminy.find((g) => g.k === initial); drawCard(); if (params.has("gmina")) app.showGmina(); }
      else chooser();
      if(selected){await window.GusClient.seed(selected).catch(()=>{});drawCard();loadGus(selected,false).catch(()=>{});}
    } catch (error) { failure(error); }
  }
  window.PLOTS_GMINY = {
    select,
    openDetails(replace=false,cat=null){if(!selected)return;if(cat&&categories.includes(cat))category=cat;window.Track?.("dane_gminy",{gmina:selected.n,teryt:selected.k,kategoria:category});renderDetails();if(dialog.open)return;dialog.showModal();window.UIHistory?.open("gmina-details",()=>dialog.close(),replace);},
    async setContext(id,message='') {
      const context=++contextRevision;await load();if(context!==contextRevision)return;const g=id?data.gminy.find(item=>item.k===id):null;
      const changed=selected?.k!==g?.k;selected=g||null;selectedYear=null;
      if(selected){app.store.set('gmina',selected.k);await window.GusClient.seed(selected).catch(()=>{});if(context!==contextRevision)return;drawCard();if(changed)loadGus(selected,false).catch(()=>{});}
      else{document.dispatchEvent(new CustomEvent('plots:gmina',{detail:{id:null}}));app.store.set('gmina',null);$('#gminaCard').innerHTML=`<div class="empty-context">${icon('town')}<h2>Gmina miejsca</h2><p class="muted small">${esc(message||'Wybierz punkt, adres lub działkę na mapie.')}</p><button type="button" class="gmina-back" data-choose-gmina>Wyszukaj gminę</button></div>`;}
      if(dialog.open&&selected)renderDetails();
    },
    current: () => selected?.k || null,
    /* For the PDF report: render one category into #gminaDetails and hand the element back. */
    report: { gmina: () => selected, region: g => region(g), categories: () => categories.filter(c => c !== "O gminie"), category: () => category, icon: c => categoryIcons[c],
      render(c) { category = c; renderDetails(); return $("#gminaDetails"); }, restore(c) { category = c; if (selected) renderDetails(); } },
    async all() { await load(); return data.gminy; },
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
  $("#dataCategories").addEventListener("click", (e) => { const b = e.target.closest("[data-category]"); if (b) { changeCategory(b.dataset.category); } });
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
      const info=pb.querySelector(".pb-info");info.dataset.def="";info.innerHTML=`<span class="pb-cur"><b>${p.r}.</b> ${esc(p.n)} <span>${esc(p.v)}</span></span>${p.k!==selected.k?`<button type="button" class="pb-open" data-neighbor="${esc(p.k)}">Otwórz</button>`:""}<button type="button" class="pb-x" data-pb-reset aria-label="Wróć do sąsiadów w rankingu">×</button>`;};
    let drag=null;
    det.addEventListener("pointerdown",e=>{const tr=e.target.closest(".pb-track");if(!tr)return;drag=tr;tr.setPointerCapture?.(e.pointerId);scrub(tr,e.clientX);});
    det.addEventListener("pointermove",e=>{const tr=drag||(e.pointerType==="mouse"&&e.target.closest(".pb-track"));if(tr)scrub(tr,e.clientX);});
    det.addEventListener("pointerup",()=>{drag=null;});det.addEventListener("pointercancel",()=>{drag=null;});
    det.addEventListener("keydown",e=>{const tr=e.target.closest?.(".pb-track");if(!tr||!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();const pb=tr.closest(".posbar"),d=pbData(+pb.dataset.pbid,pb.dataset.scope),m=tr.querySelector(".pb-scrub");
      const cur=m.hidden?d.pts.find(p=>p.k===selected.k).x:parseFloat(m.style.left),st=100/Math.max(1,d.n-1),nx=Math.max(0,Math.min(100,cur+(e.key==="ArrowRight"?st:-st))),r=tr.getBoundingClientRect();scrub(tr,r.left+nx/100*r.width);});
    det.addEventListener("click",e=>{const x=e.target.closest("[data-pb-reset]");if(x){const pb=x.closest(".posbar");pb.innerHTML=pbInner(+pb.dataset.pbid,pb.dataset.scope);return;}const b=e.target.closest("[data-pb-scope]");if(!b)return;const pb=b.closest(".posbar");pb.dataset.scope=b.dataset.pbScope;pb.innerHTML=pbInner(+pb.dataset.pbid,b.dataset.pbScope);}); }
  $("#gminaDetails").addEventListener("click", async e=>{const b=e.target.closest("[data-refresh-gus]");if(b){b.disabled=true;b.textContent="Pobieram…";try{await loadGus(selected,true);}finally{if(b.isConnected){b.disabled=false;b.textContent="Odśwież z GUS";}}}});
  $("#gminaDetails").addEventListener("change",e=>{if(e.target.id==="dataYear"){selectedYear=e.target.value?Number(e.target.value):null;renderDetails();
    // Older years live in the per-indicator history files: load them for the indicators of this category, then redraw.
    const G=window.GusClient,keys=model.definitions.filter(d=>d.category===category&&G.needsHistory?.(d.key)).map(d=>d.key);
    if(selectedYear&&keys.length){const y=selectedYear;Promise.all(keys.map(k=>G.history(k))).then(()=>{if(selectedYear===y)renderDetails({keep:true});});}}});
  $("#gminaDetails").addEventListener("click",e=>{const b=e.target.closest("[data-ind-hist]");if(!b||!selected)return;const def=model.definitions.find(d=>d.key===b.dataset.indHist);if(def)window.IndHistory.toggle(b,def,selected.k,selected.n);});
  document.addEventListener("plots:parcel", e=>{const id=model.parcelTeryt(e.detail.id_dzialki);if(id)window.PLOTS_GMINY.setContext(id).catch(failure);});
  initialize();
})();
