/* Kamerdyner mapapolski: lokalny katalog funkcji, żadnych wysyłanych zapytań do LLM. */
(() => {
 "use strict";
 const M=window.KamerdynerModel, app=window.PLOTS, $=s=>document.querySelector(s);
 if(!M||!app||!$("#layersFab")||!$("#layerPanel"))return;
 const IMG="mapapolski/kulka.svg", EXAMPLES=["Włącz zagrożenie powodziowe","Ile mieszkańców ma Tychy?","Pokaż wykres ludności w Krakowie","Pokaż lesistość w całej Polsce","Opowiedz o zaborach","Skąd są dane o bezrobociu?","Pokaż stare mapy","Włącz herby gmin"];
 const svg=n=>`<svg viewBox="0 0 256 256" aria-hidden="true"><use href="icons/phosphor.svg#${n}"/></svg>`;
 const read=()=>{try{return localStorage.getItem("mp.kamerdyner")==="dock";}catch{return false;}};
 let docked=read(),open=false,seq=0,pending=null;
 const el=document.createElement("section");el.id="mpKamerdyner";el.setAttribute("aria-label","Kamerdyner mapy");
 el.innerHTML=`<button type="button" class="mk-ball" aria-label="Otwórz kamerdynera mapy" aria-expanded="false" aria-controls="mkPanel"><img src="${IMG}" alt=""><span class="mk-hint">Jak mogę Ci pomóc?</span></button>
 <section id="mkPanel" class="mk-panel" aria-label="Jak mogę Ci pomóc?" hidden>
  <header><img src="${IMG}" alt=""><div><strong>Kamerdyner mapy</strong><small>Twój przewodnik po mapapolski.com</small></div><button type="button" data-mk-close aria-label="Zamknij rozmowę">×</button></header>
  <div class="mk-content"><div class="mk-greeting"><b>Jak mogę Ci pomóc?</b><p>Znajdę narzędzie, warstwę lub opowieść. Mogę też sprawdzić liczbę i jej źródło.</p></div>
  <div class="mk-samples"><small>SPRÓBUJ ZAPYTAĆ</small><div class="mk-examples"></div></div>
  <div class="mk-result" role="status" aria-live="polite"></div></div>
  <form class="mk-form"><input type="text" maxlength="300" aria-label="Zapytaj kamerdynera" placeholder="Np. pokaż zabytki…" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Szukaj odpowiedzi">${svg("arrow-right")}</button></form>
  <footer><span>Przewodnik po danych, nie czat AI.</span><button type="button" data-mk-dock>${svg("stack")} Schowaj do Warstw</button></footer>
 </section>`;
 document.body.append(el);
 const ball=el.querySelector(".mk-ball"),panel=el.querySelector(".mk-panel"),result=el.querySelector(".mk-result"),samples=el.querySelector(".mk-samples"),input=el.querySelector("input");
 const dock=document.createElement("button");dock.type="button";dock.className="mk-dock";dock.innerHTML=`<img src="${IMG}" alt=""><span><b>Kamerdyner mapy</b><small>Zapytaj o warstwy, dane i opowieści</small></span>${svg("caret-right")}`;
 $("#basemaps")?.before(dock);
 const badge=document.createElement("img");badge.className="mk-dock-badge";badge.src=IMG;badge.alt="";badge.hidden=true;$("#layersFab").append(badge);
 function setDocked(v){docked=v;try{localStorage.setItem("mp.kamerdyner",v?"dock":"show");}catch{}sync();}
 const compact=()=>matchMedia("(max-width:767px)").matches;
 const excluded=()=>/\b(op-open|op-menu-on|dash-open|stats-open|distance-mode|pz-open|struct-open|herby-on|urz-open|transit-module)\b/.test(document.body.className);
 function sync(){
   const hidden=docked||excluded()||document.body.classList.contains("layers-open")||!!$("dialog[open]");
   el.hidden=hidden;badge.hidden=!docked;
   if(hidden&&open){close();}
   // Telefon: kamerdyner pozostaje ponad kartą gminy, nie w rzędzie przełączników.
   if(compact()){
     const r=$("#panel")?.getBoundingClientRect(),top=r&&r.width>0?Math.min(innerHeight,r.top):innerHeight;
     el.style.setProperty("--mk-top",Math.max(136,Math.min(190,top-66))+"px");
   }
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class","data-snap"]});
 const gdialog=$("#gminaDialog");if(gdialog)new MutationObserver(sync).observe(gdialog,{attributes:true,attributeFilter:["open"]});
 addEventListener("resize",sync);sync();
 if(!docked){
   try{if(!sessionStorage.getItem("mp.kamerdyner.hint")){sessionStorage.setItem("mp.kamerdyner.hint","1");setTimeout(()=>{if(!el.hidden&&!open){el.classList.add("mk-welcome");setTimeout(()=>el.classList.remove("mk-welcome"),4500);}},2200);}}catch{}
 }
 function show(query=null){
   if(excluded())return false;
   if(document.body.classList.contains("layers-open"))app.closeLayers();
   setDocked(false);el.classList.remove("mk-welcome");open=true;panel.hidden=false;ball.setAttribute("aria-expanded","true");
   if(query){input.value=query;submit(query);}else if(!compact())input.focus({preventScroll:true});
   return true;
 }
 function close(focus=false){open=false;panel.hidden=true;ball.setAttribute("aria-expanded","false");seq++;if(focus&&!el.hidden)ball.focus({preventScroll:true});}
 function sleep(){
   const a=ball.getBoundingClientRect(),b=$("#layersFab").getBoundingClientRect();close();setDocked(true);
   if(window.Motion?.on?.()!==false&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&a.width&&b.width){
     const x=a.left+a.width/2,y=a.top+a.height/2,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y;
     const ghost=document.createElement("img");ghost.className="mk-fly";ghost.src=IMG;ghost.alt="";Object.assign(ghost.style,{left:(x-25)+"px",top:(y-25)+"px"});document.body.append(ghost);
     if(typeof ghost.animate!=="function"){ghost.remove();return;}
     ghost.animate([{transform:"scale(1)",opacity:1},{transform:`translate(${dx*.5}px,${dy*.5-24}px) scale(.8) rotate(45deg)`,opacity:1,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.15) rotate(100deg)`,opacity:0}],{duration:640,easing:"cubic-bezier(.27,.65,.3,1)"}).finished.catch(()=>{}).finally(()=>ghost.remove());
   }
 }
 ball.onclick=()=>open?close(true):show();
 dock.onclick=()=>{app.closeLayers();show();};
 el.querySelector("[data-mk-close]").onclick=()=>close(true);
 el.querySelector("[data-mk-dock]").onclick=sleep;
 el.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close(true);}});
 document.addEventListener("pointerdown",e=>{if(open&&!el.contains(e.target)&&!dock.contains(e.target))close();});
 function button(label,fn,sub=""){
   const b=document.createElement("button");b.type="button";b.className="mk-action";
   const title=document.createElement("b");title.textContent=label;b.append(title);
   if(sub){const s=document.createElement("small");s.textContent=sub;b.append(s);}
   b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch{if(open)message("Nie udało się wykonać tej czynności. Spróbuj ponownie.");}finally{b.disabled=false;}};return b;
 }
 for(const ex of EXAMPLES){const b=document.createElement("button");b.type="button";b.textContent=ex;b.onclick=()=>submit(ex);el.querySelector(".mk-examples").append(b);}
 const reset=document.createElement("button");reset.type="button";reset.className="mk-reset";reset.textContent="Pokaż przykłady";reset.onclick=()=>{seq++;pending=null;input.placeholder="Np. pokaż zabytki…";result.replaceChildren();samples.hidden=false;};el.querySelector(".mk-content").append(reset);
 function message(text){const p=document.createElement("p");p.textContent=text;result.replaceChildren(p);return p;}
 function append(...args){result.append(...args);}
 function link(label,url){try{const u=new URL(url);if(u.protocol!=="https:")return;const a=document.createElement("a");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;append(a);}catch{}}
 function layers(){
   const extra=window.ExtraLayers?.LAYERS||[];
   return [...document.querySelectorAll("#layerPanel .layer-entry")].flatMap(row=>{
     const cb=row.querySelector('input[type="checkbox"][id]'),name=row.querySelector("label.sw div");if(!cb||!name||cb.disabled)return [];
     const label=[...name.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim()||name.textContent.trim();
     const entry=extra.find(x=>"x-"+x.id===cb.id);
     return [{label,id:cb.id,search:row.dataset.keywords+" "+name.textContent,sub:name.querySelector("small")?.textContent||"",cb,row,entry}];
   });
 }
 function layerSource(l){const attr=l.entry?.attr;if(attr){const t=document.createElement("template");t.innerHTML=attr;return t.content.textContent.trim();}
   const s=l.row.closest(".layer-group")?.querySelector(".source-note")?.textContent;return s?.trim()||"Źródło i legenda są dostępne przy warstwie, jeśli zostały opisane.";}
 function layerDetails(l){close();app.openLayers();const f=$("#layerFilter");if(f?.value){f.value="";f.dispatchEvent(new Event("input",{bubbles:true}));}
   for(let p=l.row.parentElement;p&&p!==$("#layerPanel");p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;
   l.row.scrollIntoView({block:"center",behavior:"auto"});l.cb.focus({preventScroll:true});}
 function layerActions(q){
   const f=M.fold(q.raw);let hits=M.rank(q.raw,layers());
   if(/z lotu ptaka|ortofoto|ortofotomapa/.test(f)){
     message(q.source?"Zdjęcia z lotu ptaka pochodzą z usług ortofotomapy GUGiK. Rok widocznego zdjęcia zależy od miejsca i nalotu.":"Zdjęcie z lotu ptaka to podkład mapy. Możesz także szukać archiwalnych zdjęć w Starych mapach.");
     if(q.source)link("Geoportal GUGiK ↗","https://www.geoportal.gov.pl/");
     append(button("Z lotu ptaka",()=>{close();return app.setBasemap("gp-orto",true);},"Rok i dostępność zależą od zdjęcia źródłowego."));
     const hist=layers().find(l=>l.id==="x-stare-mapy");if(hist)append(button("Stare mapy i loty archiwalne",()=>layerDetails(hist)));return;
   }
   if(!hits.length){message("Nie znalazłem takiej warstwy. Otwórz katalog albo spróbuj nazwać temat inaczej.");append(button("Otwórz Warstwy",()=>{close();app.openLayers();}));return;}
   message(q.source?"Oto pasujące źródła warstw. Szczegóły sprawdzisz w ich legendach.":"Znalazłem pasujące warstwy. Wybierz, którą mam "+(q.on?"włączyć.":"wyłączyć."));
   for(const l of hits){
     const desc=q.source?layerSource(l):l.sub;
     append(button((q.source?"Źródło · ":q.on?"Włącz · ":"Wyłącz · ")+l.label,()=>{
       if(q.source)return layerDetails(l);
       if(l.cb.checked!==q.on){l.cb.checked=q.on;l.cb.dispatchEvent(new Event("change",{bubbles:true}));}
       close();app.toast?.(q.on?"Wybrano warstwę: "+l.label+". Dane mogą wymagać przybliżenia.":"Wyłączono warstwę: "+l.label);
     },desc));
     if(!q.source)append(button("Legenda i źródło · "+l.label,()=>layerDetails(l)));
   }
 }
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function storyActions(q,token){
   for(let i=0;i<60&&!window.Opowiesci?.catalog;i++)await delay(100);
   if(token!==seq)return;
   const cat=window.Opowiesci?.catalog?.()||[];
   const hits=M.rank(q.raw,cat.map(x=>({ ...x,label:x.title,search:x.sub+" "+x.id})),4);
   message(hits.length?(q.source?"W opowieściach znajdziesz tekst, kontekst oraz podane źródła.":"Mam kilka opowieści na ten temat."):"Otwórz galerię opowieści, w której możesz wybrać temat.");
   for(const s of hits)append(button(s.label,async()=>{close();await window.Opowiesci.open(s.id);},s.sub));
   append(button("Wszystkie opowieści",()=>{close();document.querySelector('[data-mode-go="opowiesci"]')?.click();}));
 }
 const G=()=>window.PLOTS_GMINY, model=()=>window.GminyModel;
 async function data(){
   await Promise.allSettled([window.GusClient?.ready(),window.GusClient?.energy()]);
   return G().all();
 }
 async function chart(g,d,year,kind){
   // Nie otwieramy przypadkowego zastępczego wskaźnika, gdy katalog nie udostępnia wybranego.
   const token=seq;
   await window.StatsMap.ready();
   if(token!==seq||!open)return;
   if(!window.StatsMap.defs().some(x=>x.key===d.key)){message("Ten wskaźnik nie jest dostępny na ogólnopolskiej mapie i wykresach. Sprawdź jego źródło lub profil gminy.");if(g)append(button("Profil gminy "+g.n,async()=>{close();await G().select(g.k,true);G().openDetails();}));return;}
   close();
   if(kind==="stats"){window.PlotsState?.set({wskaznik:d.key,rok:year||null,miara:"value"},"kamerdyner");return window.StatsMap.open(d.key,{year:year||null,mode:"value"});}
   window.PlotsState?.set({gmina:g.k,wskaznik:d.key,rok:year||null},"kamerdyner");return window.Dashboard.go("dashboard");
 }
 async function values(q,d,g,token){
   if(q.kind==="chart"){message("Wykres dla "+g.n+" — "+d.label);append(button("Pokaż wykres i porównania",()=>chart(g,d,q.year,"chart")));return;}
   if(q.year)await window.GusClient?.history?.(d.key).catch(()=>{});
   await window.GusClient?.seed?.(g).catch(()=>{});
   let o=M.observation(g,d,q.year,model());
   if(!o&&q.year&&window.GusClient?.enrich){await window.GusClient.enrich(g).catch(()=>{});o=M.observation(g,d,q.year,model());}
   if(token!==seq)return;
   message(o?g.n+" · "+d.label+": "+o.value+" ("+(o.year||"rok niepodany")+")":"Nie ma wartości dla "+g.n+" · "+d.label+(q.year?" za "+q.year+" r.":"")+".");
   if(o){const p=document.createElement("small");p.className="mk-source";p.textContent="Źródło: "+o.source+(o.level===5?" · dane powiatu przypisane gminie":"");append(p);if(o.url)link("Otwórz źródło danych ↗",o.url);}
   append(button("Wykres i porównanie",()=>chart(g,d,q.year,"chart")),button("Mapa wskaźnika dla Polski",()=>chart(g,d,q.year,"stats")),button("Profil gminy "+g.n,async()=>{close();await G().select(g.k,true);G().openDetails();}));
 }
 async function chooseMunicipality(q,d,list,token){
   if(q.kind==="stats"){
     message("Wskaźnik: "+d.label+" · "+d.unit);
     append(button("Pokaż mapę wszystkich gmin",()=>chart(null,d,q.year,"stats"),"Klasy, legenda, ranking i źródło."));return;
   }
   const matches=q.place?M.municipalities(q.place,list,window.Asystent?.lemmaName):list.filter(g=>g.k===G().current());
   if(matches.length===1)return values(q,d,matches[0],token);
   if(matches.length>1){message("Którą gminę masz na myśli? Wybierz właściwy TERYT.");for(const g of matches.slice(0,12))append(button(g.n,()=>values(q,d,g,seq),[g.typ,"TERYT "+g.k].filter(Boolean).join(" · ")));return;}
   if(q.kind==="source"&&!q.place){
     message(d.label+" — źródło wskaźnika: "+(d.source||"GUS BDL (sprawdź rocznik w profilu gminy)."));
     if((d.source||"GUS BDL").startsWith("GUS"))link("Bank Danych Lokalnych ↗","https://bdl.stat.gov.pl/bdl/start");
     append(button("Pokaż dane na mapie",()=>chart(null,d,q.year,"stats")));return;
   }
   pending={q,d,list};message(q.place?"Nie rozpoznałem jednoznacznie gminy „"+q.place+"”. Wpisz nazwę w mianowniku lub TERYT.":"Dla której gminy? Wpisz jej nazwę lub TERYT.");
   input.placeholder="Nazwa gminy lub TERYT";input.focus();
 }
 async function statActions(q,token){
   const list=await data();if(token!==seq)return;
   const ds=M.metric(q.raw,model().definitions);
   if(!ds.length){message("Nie udało mi się dopasować wskaźnika. Spróbuj np. „ludność”, „bezrobocie”, „lesistość” albo otwórz wykresy.");append(button("Otwórz Wykresy",()=>{close();return window.Dashboard.go("dashboard");}));return;}
   if(ds.length===1)return chooseMunicipality(q,ds[0],list,token);
   message("O który wskaźnik chodzi?");
   for(const d of ds)append(button(d.label,()=>chooseMunicipality(q,d,list,seq),[d.category,d.unit].filter(Boolean).join(" · ")));
 }
 function placeActions(q){
   if(!q.place){message("Wpisz nazwę miejsca, adres lub identyfikator działki.");return;}
   message("Mogę wyszukać to miejsce na mapie. Skorzystam z normalnej wyszukiwarki miejsc i adresów.");
   append(button("Znajdź · "+q.place,()=>{close();const s=$("#q");s.value=q.place;$("#search").requestSubmit();}));
 }
 async function submit(raw){
   const q=M.parse(raw);if(!q.raw&&q.kind!=="help")return;
   input.value="";samples.hidden=true;const token=++seq;message("Szukam w funkcjach mapy…");
   try{
     if(pending&&["place","unknown"].includes(q.kind)){const item=pending;pending=null;input.placeholder="Np. pokaż zabytki…";await chooseMunicipality({...item.q,place:raw.trim()},item.d,item.list,token);return;}
     pending=null;input.placeholder="Np. pokaż zabytki…";
     if(q.kind==="dock")return sleep();
     if(q.kind==="help"){result.replaceChildren();samples.hidden=false;return;}
     if(q.kind==="layer")return layerActions(q);
     if(q.kind==="story")return await storyActions(q,token);
     if(["chart","stats","source","value"].includes(q.kind))return await statActions(q,token);
     if(q.kind==="place")return placeActions(q);
     message("Nie rozumiem jeszcze takiego pytania. Potrafię znaleźć warstwy, opowieści, liczby i wykresy oraz uruchomić wyszukiwanie miejsca.");samples.hidden=false;
   }catch{if(token===seq)message("Nie udało się wczytać danych. Spróbuj ponownie albo wybierz narzędzie z przykładów.");}

 }
 el.querySelector("form").onsubmit=e=>{e.preventDefault();if(input.value.trim())submit(input.value);};
 window.Kamerdyner={show,close,hide:sleep,examples:EXAMPLES};
})();
