/* Asystent mapapolski: lokalny katalog funkcji, żadnych wysyłanych zapytań do LLM. */
(() => {
 "use strict";
 const M=window.KamerdynerModel, R=window.AsystentRuch, app=window.PLOTS, $=s=>document.querySelector(s);
 if(!M||!app||!$("#layersFab")||!$("#layerPanel"))return;
 const IMG="mapapolski/asystent.svg", EXAMPLES=["Tychy","Ludność","Tychy ludność","Włącz zagrożenie powodziowe","Ile mieszkańców ma Tychy?","Pokaż wykres ludności w Krakowie","Pokaż lesistość w całej Polsce","Opowiedz o zaborach","Skąd są dane o bezrobociu?","Pokaż stare mapy","Włącz herby gmin","Czy mogę tu wybudować dom?","Porównaj Tychy i Gliwice pod względem bezrobocia","Pokaż profil Krakowa"];
 const svg=n=>`<svg viewBox="0 0 256 256" aria-hidden="true"><use href="icons/phosphor.svg#${n}"/></svg>`;
 const read=()=>{try{return localStorage.getItem("mp.kamerdyner")==="dock";}catch{return false;}};
 let docked=read(),open=false,seq=0,pending=null,lastMetric=null,contextG=null,contextReset=false,navigating=null,dockFlight=false,flightId=0;
 const el=document.createElement("section");el.id="mpKamerdyner";el.setAttribute("aria-label","Asystent mapy");
 // Ten sam rysunek co mapapolski/asystent.svg. Grupy oczu pozostają w DOM dla animacji.
 const art=`<svg class="mk-art" viewBox="0 0 100 100" aria-hidden="true">
<defs>
<clipPath id="asystent-kolo"><circle cx="50" cy="50" r="46"/></clipPath>
<linearGradient id="asystent-papier" x1="0%" y1="0%" x2="28%" y2="100%"><stop stop-color="#fffef8"/><stop offset="1" stop-color="#e8e7d9"/></linearGradient>
<linearGradient id="asystent-czerwien" x1="0%" y1="0%" x2="30%" y2="100%"><stop stop-color="#df625b"/><stop offset="1" stop-color="#b84c49"/></linearGradient>
<linearGradient id="asystent-morski" x1="0%" x2="65%" y1="0%" y2="100%"><stop stop-color="#508f98"/><stop offset=".48" stop-color="#306b78"/><stop offset="1" stop-color="#234b61"/></linearGradient>
</defs>
<g clip-path="url(#asystent-kolo)">
<circle cx="50" cy="50" r="46" fill="url(#asystent-papier)"/>
<path d="M-5 56Q48 62 105 44V105H-5Z" fill="url(#asystent-czerwien)"/>
<!-- The guide's scarf; a broad sea-blue fold, clasped by a small compass. -->
<path d="M-3 62Q20 78 46 72Q64 68 88 51L104 49V104H-3Z" fill="url(#asystent-morski)" stroke="#234b61" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M-5 69Q18 89 47 80L64 74 47 72Q20 78-3 62Z" fill="#70a3a9" opacity=".8"/>
<path d="M0 81Q20 93 47 80L64 74 60 88Q32 101 4 89Z" fill="#1c4458" opacity=".55"/>
</g>
<circle cx="50" cy="50" r="46" fill="none" stroke="#253e49" stroke-width="3.4"/>
<g class="mk-eye-white" fill="#fff" stroke="#253e49" stroke-width="2.7">
<ellipse cx="34.5" cy="42.7" rx="9.4" ry="12.7"/><ellipse cx="65.5" cy="38.5" rx="9.4" ry="12.7"/>
</g>
<g class="mk-pupils" fill="#1a3442"><ellipse cx="36.1" cy="45" rx="5.4" ry="7.3"/><ellipse cx="67.1" cy="40.8" rx="5.4" ry="7.3"/><g fill="#fff"><circle cx="34.5" cy="42.2" r="2"/><circle cx="65.5" cy="38" r="2"/></g></g>
<g class="mk-brows" stroke="#253e49" fill="none" stroke-width="2.8" stroke-linecap="round"><path d="M27 24q7-4 14 0M59 20q7-4 14 0"/></g>
<g aria-hidden="true" transform="translate(67 73) rotate(20)">
<circle cy="2" r="11.5" fill="#193b4c" opacity=".6"/><circle r="11.5" fill="#e1c39a" stroke="#244854" stroke-width="2.3"/><circle r="8.6" fill="#fffaf0"/>
<path d="M0-7.5 3.2 1.3 0 0-3.2 1.3Z" fill="#bf514b"/><path d="M0 7.5-3.2-1.3 0 0 3.2-1.3Z" fill="#306b78"/><circle r="1.25" fill="#284a57"/>
</g>
<g class="mk-stars" fill="#F2B84A" stroke="#634811" stroke-width="1"><path d="M16 19l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM84 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
</svg>`;
 el.innerHTML=`<button type="button" class="mk-ball" aria-label="Otwórz Asystenta mapy" aria-expanded="false" aria-controls="mkPanel">${art}<span class="mk-hint">Jak mogę Ci pomóc? Przeciągnij, aby mnie schować.</span></button>
 <section id="mkPanel" class="mk-panel" aria-label="Jak mogę Ci pomóc?" hidden>
  <header><img src="${IMG}" alt=""><div><strong>Asystent mapy</strong><small>Twój przewodnik po mapapolski.com</small></div><button type="button" data-mk-close aria-label="Zamknij rozmowę">×</button></header>
  <div class="mk-context" hidden><span></span><button type="button" data-mk-reset>Od nowa</button></div><div class="mk-content"><div class="mk-question" hidden></div><div class="mk-greeting"><b>Jak mogę Ci pomóc?</b><p>Znajdę warstwę, rozdział opowieści, porównam gminy lub sprawdzę liczbę i jej źródło. Pytaj po swojemu!</p></div>
  <div class="mk-samples"><small>SPRÓBUJ ZAPYTAĆ</small><div class="mk-examples"></div></div>
  <div class="mk-result" role="status" aria-live="polite"></div></div>
  <div class="mk-typeahead" aria-label="Podpowiedzi miejsc i tematów" hidden></div><form class="mk-form"><input type="text" maxlength="300" aria-label="Zapytaj Asystenta" placeholder="Np. pokaż zabytki…" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Szukaj odpowiedzi">${svg("arrow-right")}</button></form>
  <footer><span>Dane i opowieści z portalu.</span><button type="button" data-mk-dock>${svg("stack")} Schowaj do Warstw</button></footer>
 </section>`;
 document.body.append(el);
 const ball=el.querySelector(".mk-ball"),panel=el.querySelector(".mk-panel"),result=el.querySelector(".mk-result"),samples=el.querySelector(".mk-samples"),input=el.querySelector("input");
 const contextBar=el.querySelector(".mk-context"),question=el.querySelector(".mk-question"),typeahead=el.querySelector(".mk-typeahead");
 let suggestSeq=0;
 function clearSuggestions(){suggestSeq++;if(typeahead){typeahead.hidden=true;typeahead.replaceChildren();}}
 function setContext(g,{navigate=false}={}){
   if(g?.k!==contextG?.k)lastMetric=null;contextG=g;contextReset=!g;
   if(contextBar){contextBar.hidden=!g;contextBar.querySelector("span").textContent=g?"Rozmawiamy o: "+g.n:"";}
   input.placeholder=g?"Zapytaj o "+g.n+"…":"Np. Tychy, ludność, zabytki…";
   if(navigate&&g&&(navigate==="force"||G()?.current()!==g.k)&&navigating!==g.k){
     navigating=g.k;Promise.resolve(G().select(g.k,true)).catch(()=>{}).finally(()=>{if(navigating===g.k)navigating=null;});
   }
 }
 const dock=document.createElement("button");dock.type="button";dock.className="mk-dock";dock.innerHTML=`<img src="${IMG}" alt=""><span><b>Asystent mapy</b><small>Zapytaj o warstwy, dane i opowieści</small></span>${svg("caret-right")}`;
 $("#basemaps")?.before(dock);
 const badge=document.createElement("img");badge.className="mk-dock-badge";badge.src=IMG;badge.alt="";badge.hidden=true;$("#layersFab").append(badge);
 function setDocked(v){docked=v;try{localStorage.setItem("mp.kamerdyner",v?"dock":"show");}catch{}sync();}
 const compact=()=>matchMedia("(max-width:767px)").matches;
 const excluded=()=>/\b(op-open|op-menu-on|dash-open|stats-open|distance-mode|pz-open|struct-open|herby-on|urz-open|transit-module)\b/.test(document.body.className);
 function sync(){
   const hidden=docked||excluded()||document.body.classList.contains("layers-open")||!!$("dialog[open]");
   el.hidden=hidden;badge.hidden=!docked||dockFlight;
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
 function keyboardLayout(){
   const v=window.visualViewport;if(!v)return;
   panel.style.setProperty("--mk-vh",Math.floor(v.height)+"px");panel.style.setProperty("--mk-vtop",Math.floor(v.offsetTop)+"px");
   if(compact()&&innerHeight-v.height>100)panel.classList.add("mk-keyboard");else panel.classList.remove("mk-keyboard");
 }
 window.visualViewport?.addEventListener("resize",keyboardLayout);
 window.visualViewport?.addEventListener("scroll",keyboardLayout);
 if(!docked){
   try{if(!sessionStorage.getItem("mp.kamerdyner.hint")){sessionStorage.setItem("mp.kamerdyner.hint","1");setTimeout(()=>{if(!el.hidden&&!open){el.classList.add("mk-welcome");setTimeout(()=>el.classList.remove("mk-welcome"),4500);}},2200);}}catch{}
 }
 function show(query=null){
   if(excluded())return false;
   if(document.body.classList.contains("layers-open"))app.closeLayers();
   flightId++;dockFlight=false;setDocked(false);el.classList.remove("mk-welcome");open=true;panel.hidden=false;ball.setAttribute("aria-expanded","true");
   if(query){input.value=query;submit(query);}else if(!compact())input.focus({preventScroll:true});
   return true;
 }
 function close(focus=false){clearSuggestions();open=false;panel.hidden=true;ball.setAttribute("aria-expanded","false");seq++;if(focus&&!el.hidden)ball.focus({preventScroll:true});}
 const motion=()=>window.Motion?.on?.()!==false&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
 function mood(kind){ball.dataset.mood=kind;}
 function flyGhost(at){const img=document.createElement("img");img.className="mk-fly";img.src=IMG;img.alt="";Object.assign(img.style,{left:(at.x-25)+"px",top:(at.y-25)+"px"});document.body.append(img);return img;}
 async function sleep(throwData=null){
   const a=ball.getBoundingClientRect(),b=$("#layersFab").getBoundingClientRect();
   const token=++flightId,run=motion()&&R&&a.width&&b.width;
   dockFlight=!!run;close();setDocked(true);mood("idle");
   if(!run)return;
   const from=throwData?.point||R.center(a),target=R.center(b),r=R.route(from,target,throwData?.v,{w:innerWidth,h:innerHeight});
   const first=flyGhost(from);
   try{
     if(typeof first.animate!=="function")return;
     await first.animate([{transform:"scale(1)",opacity:1},{transform:`translate(${r.exit.x-from.x}px,${r.exit.y-from.y}px) rotate(${(throwData?.v?.x||1)<0?-270:270}deg) scale(.75)`,opacity:0}],{duration:380,easing:"cubic-bezier(.45,.1,.9,.55)"}).finished.catch(()=>{});
     first.remove();await delay(260);if(token!==flightId||!docked||excluded())return;
     const two=flyGhost(r.corner);
     try{await two.animate([{transform:"scale(.15) rotate(-35deg)",opacity:0},{transform:"translateY(-13px) scale(1.05) rotate(12deg)",opacity:1,offset:.34},{transform:`translate(${target.x-r.corner.x}px,${target.y-r.corner.y-8}px) scale(.6) rotate(-20deg)`,opacity:1,offset:.78},{transform:`translate(${target.x-r.corner.x}px,${target.y-r.corner.y}px) scale(.22)`,opacity:0}],{duration:670,easing:"cubic-bezier(.25,.65,.25,1)"}).finished.catch(()=>{});
     }finally{two.remove();}
   }finally{first.remove();if(token===flightId){dockFlight=false;sync();badge.classList.remove("mk-dock-land");badge.classList.add("mk-dock-land");}}
 }
 let drag=null,skipClick=false;
 ball.onclick=e=>{if(skipClick){skipClick=false;e?.preventDefault?.();return;}mood("hello");open?close(true):show();};
 ball.addEventListener("pointerdown",e=>{
   if(!R||e.button!==0||drag)return;const rect=ball.getBoundingClientRect(),p={x:e.clientX,y:e.clientY};
   drag={id:e.pointerId,start:p,last:p,t:performance.now(),center:R.center(rect),moved:false};
   ball.setPointerCapture?.(e.pointerId);
 });
 ball.addEventListener("pointermove",e=>{
   if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.start.x,dy=e.clientY-drag.start.y;
   if(!drag.moved&&Math.hypot(dx,dy)<8)return;
   if(!drag.moved){drag.moved=true;if(open)close();ball.classList.add("mk-drag");$("#layersFab").classList.add("mk-target");mood("drag");}
   ball.style.setProperty("--mk-dx",dx+"px");ball.style.setProperty("--mk-dy",dy+"px");ball.style.setProperty("--mk-tilt",R.clamp(dx/5,-32,32)+"deg");
   drag.last={x:e.clientX,y:e.clientY};e.preventDefault();
 });
 const endDrag=(e,canceled=false)=>{
   if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;ball.releasePointerCapture?.(e.pointerId);
   if(!d.moved)return;
   skipClick=true;setTimeout(()=>{skipClick=false;},200);const end={x:e.clientX,y:e.clientY},delta={x:end.x-d.start.x,y:end.y-d.start.y};
   const target=R.center($("#layersFab").getBoundingClientRect()),elapsed=Math.max(1,performance.now()-d.t);
   const p={x:d.center.x+delta.x,y:d.center.y+delta.y};
   ball.classList.remove("mk-drag");$("#layersFab").classList.remove("mk-target");ball.style.setProperty("--mk-dx","0px");ball.style.setProperty("--mk-dy","0px");ball.style.setProperty("--mk-tilt","0deg");
   if(!canceled&&R.drop(d.start,end,target,elapsed)){sleep({point:p,v:{x:delta.x/elapsed*1000,y:delta.y/elapsed*1000}});return;}
   mood("idle");
 };
 ball.addEventListener("pointerup",e=>endDrag(e));ball.addEventListener("pointercancel",e=>endDrag(e,true));ball.addEventListener("lostpointercapture",e=>endDrag(e,true));
 // Wzrok podąża za kursorem tylko w pobliżu maskotki. Animacja nie wpływa na mapę.
 let gazeFrame=0;
 document.addEventListener("pointermove",e=>{if(el.hidden||e.pointerType!=="mouse"||gazeFrame||!motion())return;const x=e.clientX,y=e.clientY;gazeFrame=requestAnimationFrame(()=>{gazeFrame=0;const r=ball.getBoundingClientRect();const d=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2);const scale=d>300?0:1;ball.style.setProperty("--mk-eye-x",R?.clamp((x-r.left-r.width/2)/40,-3,3)*scale+"px");ball.style.setProperty("--mk-eye-y",R?.clamp((y-r.top-r.height/2)/45,-2,2)*scale+"px");});},{passive:true});
 dock.onclick=()=>{app.closeLayers();show();};
 el.querySelector("[data-mk-close]").onclick=()=>close(true);
 el.querySelector("[data-mk-dock]").onclick=()=>sleep();
 el.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close(true);}});
 document.addEventListener("pointerdown",e=>{if(open&&!el.contains(e.target)&&!dock.contains(e.target))close();});
 function button(label,fn,sub=""){
   const b=document.createElement("button");b.type="button";b.className="mk-action";
   const title=document.createElement("b");title.textContent=label;b.append(title);
   if(sub){const s=document.createElement("small");s.textContent=sub;b.append(s);}
   b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch{if(open)message("Nie udało się wykonać tej czynności. Spróbuj ponownie.");}finally{b.disabled=false;}};return b;
 }
 for(const ex of EXAMPLES){const b=document.createElement("button");b.type="button";b.textContent=ex;b.onclick=()=>submit(ex);el.querySelector(".mk-examples").append(b);}
 const reset=document.createElement("button");reset.type="button";reset.className="mk-reset";reset.textContent="Od nowa";reset.onclick=resetConversation;el.querySelector(".mk-content").append(reset);
 function resetConversation(){
   seq++;clearSuggestions();pending=null;lastMetric=null;setContext(null);clearSuggestions();input.value="";if(question)question.hidden=true;result.replaceChildren();samples.hidden=false;
   message("Zaczynamy od nowa. Wpisz nazwę miejscowości albo temat.");
 }
 const clearContext=el.querySelector("[data-mk-reset]");if(clearContext)clearContext.onclick=resetConversation;
 function section(title){const e=document.createElement("h3");e.className="mk-section-title";e.textContent=title;append(e);return e;}
 function message(text){mood(/^Szukam/.test(text)?"think":/Nie (znalaz|rozumiem|udało|ma wartości|rozpozna)/.test(text)?"puzzled":"happy");const p=document.createElement("p");p.textContent=text;result.replaceChildren(p);return p;}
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
   l.row.scrollIntoView({block:"center",behavior:motion()?"smooth":"auto"});l.row.classList.add("mk-layer-target");setTimeout(()=>l.row.classList.remove("mk-layer-target"),1800);l.cb.focus({preventScroll:true});}
 function layerActions(q){
   const f=M.fold(q.raw);let hits=M.rankLayers(q.raw,layers());
   if(/z lotu ptaka|ortofoto|ortofotomapa/.test(f)){
     message(q.source?"Zdjęcia z lotu ptaka pochodzą z usług ortofotomapy GUGiK. Rok widocznego zdjęcia zależy od miejsca i nalotu.":"Zdjęcie z lotu ptaka to podkład mapy. Możesz także szukać archiwalnych zdjęć w Starych mapach.");
     if(q.source)link("Geoportal GUGiK ↗","https://www.geoportal.gov.pl/");
     append(button("Z lotu ptaka",async()=>{close();await app.setBasemap("gp-orto",true);app.openLayers();$("#basemaps")?.scrollIntoView({block:"center",behavior:"auto"});},"Rok i dostępność zależą od zdjęcia źródłowego."));
     const hist=layers().find(l=>l.id==="x-stare-mapy");if(hist)append(button("Stare mapy i loty archiwalne",()=>layerDetails(hist)));return;
   }
   if(!hits.length){message("Nie znalazłem takiej warstwy. Otwórz katalog albo spróbuj nazwać temat inaczej.");append(button("Otwórz Warstwy",()=>{close();app.openLayers();}));return;}
   const plan=M.layerTargets(q.raw).some(id=>id.startsWith("plan-")),flood=M.layerTargets(q.raw).includes("terr-powodz");
   message(q.source?"Oto pasujące źródła warstw. Szczegóły sprawdzisz w ich legendach.":plan?"Sprawdź planowanie przestrzenne. Warstwa pomoże znaleźć dokumenty, ale sama nie rozstrzyga, czy możesz budować.":flood?"Sprawdź zagrożenie powodziowe na wybranym obszarze. Mapa nie prognozuje konkretnej powodzi.":"Znalazłem pasujące warstwy. Wybierz, do której mam Cię przenieść.");
   for(const l of hits){
     const desc=q.source?layerSource(l):l.sub;
     append(button((q.source?"Źródło · ":q.on?"Włącz · ":"Wyłącz · ")+l.label,()=>{
       if(q.source)return layerDetails(l);
       if(l.cb.checked!==q.on){l.cb.checked=q.on;l.cb.dispatchEvent(new Event("change",{bubbles:true}));}
       layerDetails(l);app.toast?.(q.on?"Wybrano warstwę: "+l.label+". Dane mogą wymagać przybliżenia.":"Wyłączono warstwę: "+l.label);
     },desc));
     if(!q.source)append(button("Przejdź do warstwy · "+l.label,()=>layerDetails(l),"Otworzę właściwą grupę i wskażę przełącznik."));
   }
 }
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function storyActions(q,token){
   for(let i=0;i<60&&!window.Opowiesci?.catalog;i++)await delay(100);
   if(token!==seq)return;
   const cat=window.Opowiesci?.catalog?.()||[];
   const hits=M.storyHits(q.raw,cat);
   message(hits.length?(q.source?"W opowieściach znajdziesz tekst, kontekst oraz podane źródła.":"Mam kilka opowieści na ten temat."):"Otwórz galerię opowieści, w której możesz wybrać temat.");
   for(const s of hits)append(button(s.title,async()=>{close();await window.Opowiesci.open(s.id,s.step||0);},s.stepTitle?"Rozdział: "+s.stepTitle:s.sub));
   append(button("Wszystkie opowieści",()=>{close();document.querySelector('[data-mode-go="opowiesci"]')?.click();}));
 }
 const G=()=>window.PLOTS_GMINY, model=()=>window.GminyModel;
 async function data(){
   const list=await G().all();
   // Municipality names and bundled values are ready without downloading 8 MB
   // of extra statistics. Load the complete catalogue only when needed.
   return list;
 }
 async function catalogMetrics(q){
   const basic=M.metric(q,model().definitions);
   if(basic.length&&basic[0].base)return basic;
   await Promise.race([Promise.allSettled([window.GusClient?.ready(),window.GusClient?.energy()]),delay(6000)]);
   return M.metric(q,model().definitions);
 }
 function profileButton(g,category=null){
   return button(category?"Profil · "+category:"Profil · "+g.n,async()=>{close();await G().select(g.k,false);G().openDetails(false,category);},category?"Pełne dane gminy i wykresy":"Wszystkie działy profilu");
 }
 function searchMore(g){
   section("Odkrywaj "+g.n);
   append(button("Ludność",()=>submit("ludność"),"Liczba mieszkańców i źródło"),button("Ciekawostki",async()=>{close();await G().select(g.k,false);G().openDetails(false,"O gminie");},"Ciekawe miejsca i fakty"),profileButton(g));
 }
 async function placeStorySection(g,token){
   // Put this section in the result immediately; slower story bundle must not
   // hold up the municipality or statistic. A new search invalidates it.
   if(token!==seq)return;
   section("Opowieści związane z "+g.n);
   const area=document.createElement("div");area.className="mk-story-list";append(area);
   const status=document.createElement("small");status.className="mk-source";status.textContent="Szukam w treści opowieści…";area.append(status);
   for(let i=0;i<100&&!window.Opowiesci?.catalog;i++)await delay(100);
   if(token!==seq)return;
   if(!window.Opowiesci?.catalog){status.textContent="Katalog opowieści jeszcze się ładuje.";area.append(button("Spróbuj ponownie",()=>submit(g.n)));return;}
   const hits=M.placeStories(g,window.Opowiesci.catalog(),window.Asystent?.lemmaName);
   status.textContent=hits.length?hits.length+" "+(hits.length===1?"pasująca opowieść":"pasujących opowieści")+" · także wzmianki w rozdziałach":"Brak opowieści z rozpoznaną nazwą tej gminy.";
   const add=(start,end)=>{for(const t of hits.slice(start,end))area.append(button(t.title,async()=>{close();await window.Opowiesci.open(t.id,t.step||0);},t.stepTitle?"Rozdział: "+t.stepTitle:t.sub));};
   add(0,5);
   if(hits.length>5){const more=button("Pokaż wszystkie ("+hits.length+")",()=>{more.hidden=true;add(5,hits.length);});area.append(more);}
 }
 function placeOverview(g,token){
   setContext(g,{navigate:"force"});message("Wybrano: "+g.n);
   const pop=model().definitions.find(d=>d.key==="ludnosc"),o=pop&&M.observation(g,pop,null,model());
   if(o){const p=document.createElement("small");p.className="mk-source";p.textContent=(g.typ||"Gmina")+" · "+o.value+" ("+(o.year||"rok niepodany")+") · "+o.source;append(p);}
   searchMore(g);void placeStorySection(g,token);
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
   setContext(g,{navigate:true});lastMetric={d,g,year:q.year||null};
   const display=()=>{
     const o=M.observation(g,d,q.year,model());
     if(token!==seq)return;
     message(g.n+" · "+d.label);
     const card=document.createElement("div");card.className="mk-value-card";const label=document.createElement("small");label.textContent=q.year?"Rok "+q.year:o?.year?"Rok "+o.year:"Rok niepodany";const num=document.createElement("strong");num.textContent=o?.value||"Brak wartości";card.append(label,num);append(card);
     if(o){const p=document.createElement("small");p.className="mk-source";p.textContent="Źródło: "+o.source+(o.level===5?" · dane powiatu przypisane gminie":"");append(p);if(o.url)link("Otwórz źródło danych ↗",o.url);}
     section("Dane i wykresy");
     append(button("Wykres · "+d.label,()=>chart(g,d,q.year,"chart")),button("Mapa wskaźnika dla Polski",()=>chart(g,d,q.year,"stats")),profileButton(g,d.category));
     section("Inne informacje o "+g.n);
     append(button("Ciekawostki",async()=>{close();await G().select(g.k,false);G().openDetails(false,"O gminie");}),button("Bezrobocie",()=>submit("bezrobocie")),button("Lesistość",()=>submit("lesistość")));
     void placeStorySection(g,token);
   };
   if(q.kind==="chart"){message("Wykres dla "+g.n+" · "+d.label);append(button("Pokaż wykres i porównania",()=>chart(g,d,q.year,"chart")));void placeStorySection(g,token);return;}
   // Show an available bundled number right away. Await external GUS only if
   // the exact requested year/metric is missing, never replace it with another year.
   if(!q.year&&M.observation(g,d,null,model())){
     if(d.key==="ludnosc")await Promise.race([Promise.resolve(window.GusClient?.seed?.(g)).catch(()=>{}),delay(1200)]);
     if(token!==seq)return;display();
     if(d.key!=="ludnosc"&&!M.observation(g,d,null,model())?.year&&window.GusClient?.energy){
       // An undated reference value is explicitly labelled as such; refresh it
       // asynchronously if the complete GUS dataset has an actual observation.
       window.GusClient.energy().then(()=>{if(token===seq&&M.observation(g,d,null,model())?.year)display();}).catch(()=>{});
     }
     return;
   }
   message("Szukam danych · "+g.n+" · "+d.label+"…");
   await Promise.allSettled([window.GusClient?.seed?.(g),window.GusClient?.energy?.()]);
   if(q.year)await window.GusClient?.history?.(d.key).catch(()=>{});
   if(token!==seq)return;
   if(!M.observation(g,d,q.year,model())&&window.GusClient?.enrich)await window.GusClient.enrich(g).catch(()=>{});
   if(token!==seq)return;display();
 }
 async function chooseMunicipality(q,d,list,token){
   if(q.kind==="stats"){
     message("Wskaźnik: "+d.label+" · "+d.unit);
     append(button("Pokaż mapę wszystkich gmin",()=>chart(null,d,q.year,"stats"),"Klasy, legenda, ranking i źródło."));return;
   }
   const matches=q.matches|| (q.place?M.municipalities(q.place,list,window.Asystent?.lemmaName):contextG?[contextG]:contextReset?[]:list.filter(g=>g.k===G().current()));
   if(matches.length===1)return values(q,d,matches[0],token);
   if(matches.length>1){setContext(null);message("Którą gminę masz na myśli? Wybierz właściwą.");for(const g of matches.slice(0,12))append(button(g.n,()=>values(q,d,g,seq),[g.typ,"TERYT "+g.k].filter(Boolean).join(" · ")));return;}
   if(q.kind==="source"&&!q.place){
     message(d.label+" — źródło wskaźnika: "+(d.source||"GUS BDL (sprawdź rocznik w profilu gminy)."));
     if((d.source||"GUS BDL").startsWith("GUS"))link("Bank Danych Lokalnych ↗","https://bdl.stat.gov.pl/bdl/start");
     append(button("Pokaż dane na mapie",()=>chart(null,d,q.year,"stats")));return;
   }
   pending={q,d,list};message(q.place?"Nie rozpoznałem jednoznacznie gminy „"+q.place+"”. Wpisz nazwę lub TERYT.":"Dla której gminy? Wpisz jej nazwę lub TERYT.");
   input.placeholder="Nazwa gminy lub TERYT";input.focus();
 }
 async function statActions(q,token){
   const list=await data();if(token!==seq)return;
   const hit=M.locate(q.raw,list,window.Asystent?.lemmaName);
   if(hit.multiple){message("Wskazano kilka gmin. Napisz np. „porównaj Tychy i Gliwice pod względem ludności”.");return;}
   if(hit.matches.length){q={...q,matches:hit.matches,place:null};if(hit.matches.length===1)setContext(hit.matches[0],{navigate:contextG?.k===hit.matches[0].k?true:"force"});}
   const ds=await catalogMetrics(hit.matches.length&&M.terms(hit.rest).length?hit.rest:q.raw);if(token!==seq)return;
   if(!ds.length){message("Nie udało mi się dopasować wskaźnika. Spróbuj np. „ludność”, „bezrobocie”, „lesistość” albo otwórz wykresy.");append(button("Otwórz Wykresy",()=>{close();return window.Dashboard.go("dashboard");}));if(contextG)void placeStorySection(contextG,token);return;}
   if(ds.length===1)return chooseMunicipality(q,ds[0],list,token);
   message("O który wskaźnik chodzi?");
   for(const d of ds)append(button(d.label,()=>chooseMunicipality(q,d,list,seq),[d.category,d.unit].filter(Boolean).join(" · ")));
 }
 async function profileActions(q,token){
   const list=await G().all();if(token!==seq)return;
   const hits=/^(?:tu|tutaj|tej gminy|gminie|mojej gminy)$/i.test(q.place)?list.filter(g=>g.k===G().current()):M.municipalities(q.place,list,window.Asystent?.lemmaName);
   if(hits.length===1){const g=hits[0];setContext(g,{navigate:true});message("Profil · "+g.n);searchMore(g);void placeStorySection(g,token);return;}
   message(hits.length?"Który profil mam otworzyć?":"Nie rozpoznałem gminy. Skorzystaj z wyszukiwarki miejsc.");
   for(const g of hits.slice(0,10))append(button("Profil · "+g.n,()=>placeOverview(g,seq),(g.typ||"")+" · TERYT "+g.k));
   if(!hits.length)append(button("Wyszukaj miejsce",()=>{close();$("#q").value=q.place;$("#search").requestSubmit();}));
 }
 async function compareActions(q,token){
   const list=await data();if(token!==seq)return;
   const ds=await catalogMetrics(q.indicator);if(token!==seq)return;
   if(!ds.length){message("Nie rozpoznałem porównywanego wskaźnika. Dopisz jego nazwę.");return;}
   const a=M.municipalities(q.places[0],list,window.Asystent?.lemmaName),b=M.municipalities(q.places[1].replace(/[?!]+$/,""),list,window.Asystent?.lemmaName);
   if(a.length!==1||b.length!==1){message("Nie potrafię jednoznacznie ustalić obu gmin. Podaj pełne nazwy lub kody TERYT.");return;}
   const go=async d=>{const current=seq;if(q.year)await window.GusClient?.history?.(d.key).catch(()=>{});
     await Promise.allSettled([window.GusClient?.seed(a[0]),window.GusClient?.seed(b[0])]);if(current!==seq)return;
     // Porównanie tylko wspólnego roku, bez udawania że różne roczniki są porównywalne.
     const aa=M.observation(a[0],d,q.year,model()),bb=M.observation(b[0],d,q.year,model());
     message(d.label+" — "+(q.year||((aa?.year&&aa.year===bb?.year)?aa.year:"najnowsze dostępne dane")));
     for(const [g,o] of [[a[0],aa],[b[0],bb]]){const p=document.createElement("p");p.textContent=g.n+": "+(o?o.value+" ("+(o.year||"rok niepodany")+")":"brak danych");append(p);if(o?.url)link("Źródło · "+g.n,o.url);}
     if(!aa?.year||aa.year!==bb?.year){const p=document.createElement("small");p.textContent="Roczniki są różne lub nieustalone — nie wyliczam różnicy.";append(p);}
     else {const p=document.createElement("small");p.textContent="Źródło: "+aa.source+(aa.source!==bb.source?" / "+bb.source:"");append(p);}
     append(button("Wykres · "+a[0].n,()=>chart(a[0],d,q.year,"chart")),button("Wykres · "+b[0].n,()=>chart(b[0],d,q.year,"chart")));
   };
   if(ds.length===1)return go(ds[0]);
   message("Wybierz wskaźnik do porównania.");for(const d of ds)append(button(d.label,()=>go(d),d.unit));
 }
 async function placeActions(q,token){
   if(!q.place){message("Wpisz nazwę miejsca, adres lub identyfikator działki.");return;}
   const list=await G().all();if(token!==seq)return;
   const hit=M.locate(q.place,list,window.Asystent?.lemmaName);
   if(hit.multiple){message("Podaj jedną gminę albo poproś o porównanie.");return;}
   if(hit.matches.length===1&&!M.terms(hit.rest).length){placeOverview(hit.matches[0],token);return;}
   if(hit.matches.length>1){
     setContext(null);message("Znalazłem kilka gmin. Którą masz na myśli?");
     for(const g of hit.matches.slice(0,12))append(button(g.n,()=>placeOverview(g,seq),[g.typ,"TERYT "+g.k].filter(Boolean).join(" · ")));return;
   }
   // A concise query with a recognized place plus metric can be phrased
   // without verbs. For arbitrary addresses leave the regular search intact.
   if(hit.matches.length===1){
     const ds=M.metric(hit.rest,model().definitions);
     if(ds.length===1)return values({...q,kind:"value"},ds[0],hit.matches[0],token);
   }
   if(contextG){
     const ds=await catalogMetrics(q.raw);if(token!==seq)return;
     if(ds.length===1)return values({...q,kind:"value"},ds[0],contextG,token);
     if(ds.length>1){message("Wybierz wskaźnik dla "+contextG.n);for(const d of ds)append(button(d.label,()=>values({...q,kind:"value"},d,contextG,seq),d.unit));return;}
   }
   message("Nie rozpoznałem gminy ani wskaźnika. Mogę wyszukać to miejsce lub adres w głównej wyszukiwarce.");
   append(button("Znajdź · "+q.place,()=>{close();const s=$("#q");s.value=q.place;$("#search").requestSubmit();}));
 }
 async function submit(raw,label=null){
   const q=M.parse(raw);if(!q.raw&&q.kind!=="help")return;
   if(q.kind==="reset"){resetConversation();return;}
   clearSuggestions();input.value="";if(question){question.textContent=label||q.raw;question.hidden=false;}samples.hidden=true;const token=++seq;message("Szukam w funkcjach mapy…");
   try{
     if(pending&&["place","unknown"].includes(q.kind)){const item=pending;pending=null;await chooseMunicipality({...item.q,place:raw.trim(),matches:null},item.d,item.list,token);return;}
     pending=null;
     if(q.kind==="dock")return sleep();
     if(q.kind==="greeting"){message("Hej! Z mapą jestem za pan brat. Co dziś odkrywamy?");samples.hidden=false;return;}
     if(q.kind==="followup"){
       if(!lastMetric){if(q.place)return placeActions({...q,kind:"place"},token);message("Najpierw zapytaj mnie o konkretną gminę i wskaźnik.");samples.hidden=false;return;}
       const l=lastMetric,list=await G().all();if(token!==seq)return;
       return chooseMunicipality({kind:"value",raw:q.raw,place:q.place||contextG?.k||l.g.k,year:q.year||l.year},l.d,list,token);
     }
     if(q.kind==="compare")return await compareActions(q,token);
     if(q.kind==="profile")return await profileActions(q,token);
     if(q.kind==="help"){result.replaceChildren();samples.hidden=false;return;}
     if(q.kind==="layer"){
       // Explicit municipality before a thematic layer, e.g. "Tychy hokej".
       // Direct commands ("włącz powódź") retain immediate layer discovery.
       if(G()&&!/^(wlacz|wylacz|ukryj|czy|pokaz warstwe)/.test(M.fold(q.raw))){
         const list=await G().all();if(token!==seq)return;
         const hit=M.locate(q.raw,list,window.Asystent?.lemmaName);
         if(hit.matches.length===1)setContext(hit.matches[0],{navigate:contextG?.k===hit.matches[0].k?true:"force"});
         else if(hit.matches.length>1){message("Którą gminę masz na myśli?");for(const g of hit.matches.slice(0,12))append(button(g.n,()=>{setContext(g,{navigate:true});layerActions({...q,raw:hit.rest});void placeStorySection(g,seq);},[g.typ,"TERYT "+g.k].join(" · ")));return;}
       }
       layerActions(q);if(contextG)void placeStorySection(contextG,token);return;
     }
     if(q.kind==="story"){
       const list=await G().all();if(token!==seq)return;
       const hit=M.locate(q.raw,list,window.Asystent?.lemmaName);
       if(hit.matches.length===1){const g=hit.matches[0];setContext(g,{navigate:true});message("Opowieści o "+g.n);if(/ciekawost/.test(M.fold(q.raw)))append(profileButton(g,"O gminie"));void placeStorySection(g,token);return;}
       if(contextG&&!M.terms(q.raw).length){message("Odkrywaj "+contextG.n);if(/ciekawost/.test(M.fold(q.raw)))append(profileButton(contextG,"O gminie"));void placeStorySection(contextG,token);return;}
       return await storyActions(q,token);
     }
     if(["chart","stats","source","value"].includes(q.kind))return await statActions(q,token);
     if(q.kind==="place"||q.kind==="unknown")return await placeActions({...q,place:q.place||q.raw},token);
     message("Nie rozumiem jeszcze takiego pytania. Potrafię znaleźć warstwy, opowieści, liczby i wykresy oraz uruchomić wyszukiwanie miejsca.");samples.hidden=false;
   }catch{if(token===seq)message("Nie udało się wczytać danych. Spróbuj ponownie albo wybierz narzędzie z przykładów.");}
 }
 input.addEventListener("input",async()=>{
   if(!typeahead)return;
   clearSuggestions();const raw=input.value.trim(),prefix=M.fold(raw),token=suggestSeq;
   if(prefix.length<2||prefix.length>45||!G())return;
   await delay(120);
   if(token!==suggestSeq||!open)return;
   try{
     const list=await G().all();if(token!==suggestSeq||!open)return;
     // Exact prefix suggestions, no fuzzy guesses or arbitrary automatic navigation.
     const hits=list.filter(g=>M.fold(g.n).startsWith(prefix)).slice(0,4);
     for(const g of hits){const b=button(g.n,()=>submit(g.k,g.n),[g.typ,"TERYT "+g.k].filter(Boolean).join(" · "));typeahead.append(b);}
     if(contextG){
       const topics=["Ludność","Bezrobocie","Lesistość","Ciekawostki","Opowieści","Powierzchnia"];
       for(const t of topics.filter(t=>M.fold(t).startsWith(prefix)).slice(0,3))typeahead.append(button(t,()=>submit(t),"Dla "+contextG.n));
     }
     typeahead.hidden=!typeahead.childElementCount;
   }catch{clearSuggestions();}
 });
 el.querySelector("form").onsubmit=e=>{e.preventDefault();if(input.value.trim())submit(input.value);};
 window.AsystentMapy=window.Kamerdyner={show,close,hide:sleep,examples:EXAMPLES,submit};
})();
