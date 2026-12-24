/* Asystent Polskiego Atlasu: lokalny katalog funkcji, żadnych wysyłanych zapytań do LLM. */
(() => {
 "use strict";
 const M=window.KamerdynerModel, R=window.AsystentRuch, app=window.PLOTS, $=s=>document.querySelector(s);
 if(!M||!app||!$("#layersFab")||!$("#layerPanel"))return;
 const IMG="mapapolski/asystent.svg?v=4", EXAMPLES=["Tychy","Ludność","Tychy ludność","Włącz zagrożenie powodziowe","Ile mieszkańców ma Tychy?","Pokaż wykres ludności w Krakowie","Pokaż lesistość w całej Polsce","Opowiedz o zaborach","Skąd są dane o bezrobociu?","Pokaż stare mapy","Włącz herby gmin","Czy mogę tu wybudować dom?","Porównaj Tychy i Gliwice pod względem bezrobocia","Pokaż profil Krakowa","Aktywne warstwy","Zmień podkład","Ta gmina","Odległości","Komunikacja","Skopiuj link do mapy","Katalog danych"];
 const SHORTCUTS=[
   ["crosshair","Ta gmina","Dane miejsca z mapy","Ta gmina"],
   ["stack","Warstwy","Co jest włączone?","Aktywne warstwy"],
   ["map-trifold","Podkład","Mapa lub zdjęcie","Zmień podkład"],
   ["chart-bar","Statystyki","Liczby i rankingi","Pokaż lesistość w całej Polsce"],
   ["book-open","Opowieści","Odkrywaj Polskę","Wszystkie opowieści"],
   ["person-simple-walk","Odległości","Usługi w okolicy","Odległości"],
   ["bus","Komunikacja","Przystanki i dojazd","Komunikacja"],
   ["arrow-right","Udostępnij","Link do widoku","Skopiuj link do mapy"]
 ];
 const svg=n=>`<svg viewBox="0 0 256 256" aria-hidden="true"><use href="icons/phosphor.svg#${n}"/></svg>`;
 const read=()=>{try{return localStorage.getItem("mp.kamerdyner")==="dock";}catch{return false;}};
 let moodToken=0,docked=read(),open=false,seq=0,pending=null,lastMetric=null,contextG=null,contextReset=false,navigating=null,dockFlight=false,flightId=0;
 const el=document.createElement("section");el.id="mpKamerdyner";el.setAttribute("aria-label","Asystent mapy");
 // Ten sam rysunek co mapapolski/asystent.svg. Grupy oczu pozostają w DOM dla animacji.
 const art=`<svg class="mk-art" viewBox="0 0 100 100" aria-hidden="true">
<defs>
<clipPath id="asystent-kolo"><circle cx="56" cy="58" r="37.5"/></clipPath>
<linearGradient id="asystent-papier" x1="10%" y1="0%" x2="65%" y2="100%"><stop stop-color="#fffef8"/><stop offset="1" stop-color="#e8e7d9"/></linearGradient>
<linearGradient id="asystent-czerwien" x1="0%" y1="0%" x2="60%" y2="100%"><stop stop-color="#e86b60"/><stop offset="1" stop-color="#b83d43"/></linearGradient>
<linearGradient id="asystent-spinacz" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#8bbec4"/><stop offset=".5" stop-color="#478792"/><stop offset="1" stop-color="#29586c"/></linearGradient>
</defs>
<g clip-path="url(#asystent-kolo)">
<circle cx="56" cy="58" r="37.5" fill="url(#asystent-papier)"/>
<path d="M 5 64 Q 56 70 104 53 V100 H5Z" fill="url(#asystent-czerwien)"/>
<path d="M 23 84 Q 57 97 90 76 L 94 99 H 20Z" fill="#843942" opacity=".14"/>
</g>
<circle cx="56" cy="58" r="37.5" fill="none" stroke="#253e49" stroke-width="3.3"/>
<g class="mk-face">
<g class="mk-blink">
<g class="mk-eye-white" fill="#fffdf8" stroke="#253e49" stroke-width="2.4">
<ellipse cx="44.5" cy="54" rx="8.5" ry="11.5"/><ellipse cx="67" cy="51.5" rx="8.5" ry="11.5"/>
</g>
<g class="mk-pupils"><g class="mk-pupil-drift" fill="#1a3442"><ellipse cx="45" cy="55" rx="4.65" ry="6.6"/><ellipse cx="67.5" cy="52.5" rx="4.65" ry="6.6"/><g fill="#fff"><circle cx="43.6" cy="52.6" r="1.85"/><circle cx="66.1" cy="50.1" r="1.85"/></g></g></g>
</g>
<g class="mk-brows" stroke="#253e49" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M39 39.5q5-2 10-.5M62 37q5-2 10-.5"/></g>
</g>
<!-- A compact teal speech bubble is the guide's signature, not a game logo. -->
<g aria-hidden="true">
<path d="M17 7H32Q45 7 45 21V25Q45 39 31 39H26L17 46 18 38Q4 36 4 25V21Q4 7 17 7Z" fill="#326c79" opacity=".22" transform="translate(1 2)"/>
<path d="M17 5H30Q44 5 44 19V23Q44 37 30 37H25L15 44 17 36Q3 34 3 23V19Q3 5 17 5Z" fill="url(#asystent-spinacz)" stroke="#234653" stroke-width="2.8" stroke-linejoin="round"/>
<path d="M18 15Q19 11 24 11Q30 11 30 16Q30 20 25 22Q23 23 23 26" fill="none" stroke="#fffef8" stroke-width="3.7" stroke-linecap="round"/>
<circle cx="23" cy="31" r="2" fill="#fffef8"/>
</g>
<g class="mk-stars" fill="#F2B84A" stroke="#634811" stroke-width="1"><path d="M12 52l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM87 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
</svg>`;
 const headerArt=art.replace(/asystent-(kolo|papier|czerwien|spinacz)/g,"asystent-header-$1").replace("mk-art","mk-art mk-header-art");
 el.innerHTML=`<button type="button" class="mk-ball" aria-label="Otwórz Asystenta mapy" aria-expanded="false" aria-controls="mkPanel">${art}<span class="mk-launch-label"><b>Asystent</b><small>Zapytaj mapę</small></span><span class="mk-hint">Przeciągnij, by schować do Warstw.</span></button>
 <section id="mkPanel" class="mk-panel" aria-label="Jak mogę Ci pomóc?" hidden>
  <header>${headerArt}<div><strong>Asystent mapy</strong><small>Szukaj w Polskim Atlasie</small></div><button type="button" data-mk-close aria-label="Zamknij rozmowę">×</button></header>
  <div class="mk-context" hidden><span></span><button type="button" data-mk-reset>Od nowa</button></div>
  <form class="mk-form" role="search">${svg("magnifying-glass")}<input type="text" maxlength="300" aria-label="Zapytaj Asystenta" placeholder="Np. Tychy, kopalnie, ludność…" autocomplete="off" enterkeyhint="search"><button type="submit" aria-label="Szukaj odpowiedzi">${svg("arrow-right")}</button></form>
  <div class="mk-typeahead" aria-label="Podpowiedzi miejsc i tematów" hidden></div>
  <div class="mk-content"><div class="mk-question" hidden></div><div class="mk-greeting"><b>Co dziś odkrywamy?</b><p>Wpisz miejsce, temat albo pytanie. Pomogę znaleźć dane i od razu pokażę, gdzie ich szukać.</p></div>
  <div class="mk-samples"><h3>Szybki dostęp</h3><div class="mk-shortcuts"></div><h3>Zapytaj własnymi słowami</h3><div class="mk-examples"></div><details class="mk-more-examples"><summary>Więcej przykładowych pytań</summary><div class="mk-examples-more"></div></details></div>
  <div class="mk-result" role="status" aria-live="polite"></div></div>
  <footer><button type="button" data-mk-home>${svg("map-trifold")} Pytania i narzędzia</button><button type="button" data-mk-dock>${svg("stack")} Schowaj</button></footer>
 </section>`;
 document.body.append(el);
 const ball=el.querySelector(".mk-ball"),panel=el.querySelector(".mk-panel"),result=el.querySelector(".mk-result"),samples=el.querySelector(".mk-samples"),input=el.querySelector("input");
 const contextBar=el.querySelector(".mk-context"),question=el.querySelector(".mk-question"),typeahead=el.querySelector(".mk-typeahead"),content=el.querySelector(".mk-content");
 let suggestSeq=0;
 function clearSuggestions(){suggestSeq++;if(typeahead){typeahead.hidden=true;typeahead.replaceChildren();}}
 function setContext(g,{navigate=false}={}){
   if(g?.k!==contextG?.k)lastMetric=null;contextG=g;contextReset=!g;
   if(contextBar){contextBar.hidden=!g;contextBar.querySelector("span").textContent=g?"Rozmawiamy o: "+g.n:"";}
   input.placeholder=g?"Zapytaj o "+g.n+"…":"Np. Tychy, kopalnie, ludność…";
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
   // Nie przykrywamy przycisku Warstwy ani samej karty gminy.
   // Wąski pasek po rozwinięciu karty pozostawia więcej mapy.
   if(compact()){
     const r=$("#panel")?.getBoundingClientRect(),top=r&&r.width>0?Math.min(innerHeight,r.top):innerHeight;
     const c=$("#collapse")?.getBoundingClientRect(),below=c?.height?Math.max(126,c.bottom+9):136;
     el.style.setProperty("--mk-top",below+"px");
     el.classList.toggle?.("mk-tight",!!r?.width&&top<below+48);
   }else{
     const side=$(".side-mods")?.getBoundingClientRect();
     const offset=side?.width&&side?.height?Math.max(18,innerWidth-side.left+10):18;
     el.style.setProperty("--mk-right",offset+"px");
     el.classList.remove("mk-tight");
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
   flightId++;dockFlight=false;setDocked(false);el.classList.remove("mk-welcome");open=true;panel.hidden=false;ball.setAttribute("aria-expanded","true");ball.setAttribute("aria-label","Zamknij Asystenta mapy");keyboardLayout();
   if(query){input.value=query;submit(query);}else {mood("hello");if(!compact())input.focus({preventScroll:true});}
   return true;
 }
 function close(focus=false){clearSuggestions();open=false;panel.hidden=true;ball.setAttribute("aria-expanded","false");ball.setAttribute("aria-label","Otwórz Asystenta mapy");seq++;mood("idle");if(focus&&!el.hidden)ball.focus({preventScroll:true});}
 const ballRect=()=>ball.querySelector?.(".mk-art")?.getBoundingClientRect?.()||ball.getBoundingClientRect();
 const motion=()=>window.Motion?.on?.()!==false&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
 function mood(kind){
   const token=++moodToken;
   ball.dataset.mood=el.dataset.mood=kind;
   // Reakcja nie może na stałe zatrzymać animacji oczekiwania.
   if(["hello","happy","puzzled","typing"].includes(kind)){
     setTimeout(()=>{if(token===moodToken)mood("idle");},kind==="typing"?1300:1050);
   }
 }
 function flyGhost(at){const img=document.createElement("img");img.className="mk-fly";img.src=IMG;img.alt="";Object.assign(img.style,{left:(at.x-25)+"px",top:(at.y-25)+"px"});document.body.append(img);return img;}
 async function sleep(throwData=null){
   const a=ballRect(),b=$("#layersFab").getBoundingClientRect();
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
 ball.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&!open&&!drag&&(!ball.dataset.mood||ball.dataset.mood==="idle"))mood("hello");});
 ball.onclick=e=>{if(skipClick){skipClick=false;e?.preventDefault?.();return;}open?close(true):show();};
 ball.addEventListener("pointerdown",e=>{
   if(!R||e.button!==0||drag)return;const rect=ballRect(),p={x:e.clientX,y:e.clientY};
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
 // Kursor i dotknięcia kierują wzrokiem, ale nigdy nie przejmują gestu mapy.
 let gazeFrame=0,touchLook=0;
 function look(x,y){
   if(el.hidden||!motion()||drag?.moved)return;
   const r=ballRect(),dx=x-r.left-r.width/2,dy=y-r.top-r.height/2;
   const nearby=Math.hypot(dx,dy)<=300;
   ball.dataset.looking=nearby?"1":"0";
   const clamp=(n,max)=>Math.max(-max,Math.min(max,n));
   ball.style.setProperty("--mk-eye-x",(nearby?clamp(dx/55,1.8):0)+"px");
   ball.style.setProperty("--mk-eye-y",(nearby?clamp(dy/65,1.5):0)+"px");
 }
 document.addEventListener("pointermove",e=>{
   if(el.hidden||e.pointerType!=="mouse"||gazeFrame||!motion()||drag?.moved)return;
   const x=e.clientX,y=e.clientY;
   gazeFrame=requestAnimationFrame(()=>{gazeFrame=0;look(x,y);});
 },{passive:true});
 document.addEventListener("pointerout",e=>{
   if(e.pointerType==="mouse"&&!e.relatedTarget){ball.dataset.looking="0";ball.style.setProperty("--mk-eye-x","0px");ball.style.setProperty("--mk-eye-y","0px");}
 },{passive:true});
 document.addEventListener("pointerdown",e=>{
   if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;
   if(el.hidden||!motion())return;
   look(e.clientX,e.clientY);const token=++touchLook;
   setTimeout(()=>{if(token===touchLook){ball.dataset.looking="0";ball.style.setProperty("--mk-eye-x","0px");ball.style.setProperty("--mk-eye-y","0px");}},1600);
 },{passive:true});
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
 const quick=el.querySelector(".mk-shortcuts");
 if(quick)for(const [i,title,sub,query] of SHORTCUTS){
   const b=document.createElement("button");b.type="button";b.className="mk-quick";b.innerHTML=svg(i);
   const desc=document.createElement("span"),t=document.createElement("b"),small=document.createElement("small");
   t.textContent=title;small.textContent=sub;desc.append(t,small);b.append(desc);b.onclick=()=>submit(query,title);quick.append(b);
 }
 const firstExamples=["Ile mieszkańców ma Tychy?","Włącz zagrożenie powodziowe","Pokaż wykres ludności w Krakowie","Opowiedz o zaborach"];
 for(const ex of [...firstExamples,...EXAMPLES.filter(x=>!firstExamples.includes(x))]){
   const b=document.createElement("button");b.type="button";b.textContent=ex;b.onclick=()=>submit(ex);
   (firstExamples.includes(ex)?el.querySelector(".mk-examples"):el.querySelector(".mk-examples-more")||el.querySelector(".mk-examples")).append(b);
 }
 const reset=document.createElement("button");reset.type="button";reset.className="mk-reset";reset.textContent="Od nowa";reset.onclick=resetConversation;el.querySelector(".mk-content").append(reset);
 function resetConversation(){
   seq++;clearSuggestions();pending=null;lastMetric=null;setContext(null);clearSuggestions();input.value="";if(question)question.hidden=true;result.replaceChildren();samples.hidden=false;
   content.scrollTop=0;mood("hello");
 }
 const clearContext=el.querySelector("[data-mk-reset]");if(clearContext)clearContext.onclick=resetConversation;
 const home=el.querySelector("[data-mk-home]");if(home)home.onclick=()=>{seq++;pending=null;clearSuggestions();question&&(question.hidden=true);input.value="";result.replaceChildren();samples.hidden=false;content.scrollTop=0;mood("hello");};
 function section(title){const e=document.createElement("h3");e.className="mk-section-title";e.textContent=title;append(e);return e;}
 function message(text){mood(/^Szukam/.test(text)?"think":/Nie (znalaz|rozumiem|udało|ma wartości|rozpozna)/.test(text)?"puzzled":"happy");const p=document.createElement("p");p.textContent=text;result.replaceChildren(p);return p;}
 function append(...args){result.append(...args);}
 function link(label,url){try{const u=new URL(url);if(u.protocol!=="https:")return;const a=document.createElement("a");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label;append(a);}catch{}}
 function layers(){
   const extra=window.ExtraLayers?.LAYERS||[];
   const main=[...document.querySelectorAll("#layerPanel .layer-entry")].flatMap(row=>{
     const cb=row.querySelector('input[type="checkbox"][id]'),name=row.querySelector("label.sw div");if(!cb||!name||cb.disabled)return [];
     const label=[...name.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim()||name.textContent.trim();
     const entry=extra.find(x=>"x-"+x.id===cb.id);
     const group=row.closest?.(".layer-section")?.querySelector("summary span")?.textContent||"";
     const sub=name.querySelector("small")?.textContent||entry?.desc||"";
     const keywords=[row.dataset.keywords,entry?.kw].filter(Boolean).join(" ");
     return [{label,id:cb.id,search:keywords+" "+sub,keywords,sub,group,cb,row,entry}];
   });
   // Individual services are real switches too (e.g. Żabka, apteki), not
   // just the broad "Usługi i miejsca" master overlay. Exclude duplicate
   // transient search results and use the actual category row.
   const master=$("#poiAll"),poi=[];
   if(master)for(const cb of document.querySelectorAll("#poiCats input[data-net]")){
     const row=cb.closest(".ios-row"), label=row?.querySelector(".ios-tx")?.textContent?.trim();
     if(!label||cb.disabled)continue;
     const group=row.closest(".ios-group")?.querySelector(".ios-cat-n")?.textContent||"Usługi i miejsca";
     poi.push({id:"poi:"+cb.dataset.net,label,keywords:cb.dataset.net.replaceAll("_"," "),sub:"Punkty usługowe na mapie",group,cb,row,master});
   }
   return [...main,...poi];
 }
 function layerSource(l){const attr=l.entry?.attr;if(attr){const t=document.createElement("template");t.innerHTML=attr;return t.content.textContent.trim();}
   const s=l.row.closest(".layer-group")?.querySelector(".source-note")?.textContent;return s?.trim()||"Źródło i legenda są dostępne przy warstwie, jeśli zostały opisane.";}
 function layerDetails(l){close();app.openLayers();const f=$("#layerFilter");if(f?.value){f.value="";f.dispatchEvent(new Event("input",{bubbles:true}));}
   for(let p=l.row.parentElement;p&&p!==$("#layerPanel");p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;
   l.row.scrollIntoView({block:"center",behavior:motion()?"smooth":"auto"});l.row.classList.add("mk-layer-target");setTimeout(()=>l.row.classList.remove("mk-layer-target"),1800);l.cb.focus({preventScroll:true});}
 function layerActions(q){
   const f=M.fold(q.raw),catalog=layers(), ranked=M.layerMatches(q.raw,catalog,{limit:30});
   let hits=ranked.filter(x=>x.confident);if(!hits.length)hits=ranked;
   const exact=hits.filter(x=>x.exact), direct=hits.filter(x=>x.alias||x.titleHits>0);
   const main=exact.length?exact:direct.length?direct:hits.slice(0,5);
   const primary=main.map(x=>x.item),related=hits.filter(x=>!main.includes(x)).map(x=>x.item);hits=hits.map(x=>x.item);
   if(/z lotu ptaka|ortofoto|ortofotomapa/.test(f)){
     message(q.source?"Zdjęcia z lotu ptaka pochodzą z usług ortofotomapy GUGiK. Rok widocznego zdjęcia zależy od miejsca i nalotu.":"Zdjęcie z lotu ptaka to podkład mapy. Możesz także szukać archiwalnych zdjęć w Starych mapach.");
     if(q.source)link("Geoportal GUGiK ↗","https://www.geoportal.gov.pl/");
     append(button("Z lotu ptaka",async()=>{close();await app.setBasemap("gp-orto",true);app.openLayers();$("#basemaps")?.scrollIntoView({block:"center",behavior:"auto"});},"Rok i dostępność zależą od zdjęcia źródłowego."));
     const hist=catalog.find(l=>l.id==="x-stare-mapy");if(hist)append(button("Stare mapy i loty archiwalne",()=>layerDetails(hist)));return;
   }
   if(!hits.length){message("Nie znalazłem takiej warstwy. Otwórz katalog albo spróbuj nazwać temat inaczej.");append(button("Otwórz Warstwy",()=>{close();app.openLayers();}));return;}
   const plan=M.layerTargets(q.raw).some(id=>id.startsWith("plan-")),flood=M.layerTargets(q.raw).includes("terr-powodz");
   message(q.source?"Oto pasujące źródła warstw. Szczegóły sprawdzisz w ich legendach.":plan?"Sprawdź planowanie przestrzenne. Warstwa pomoże znaleźć dokumenty, ale sama nie rozstrzyga, czy możesz budować.":flood?"Sprawdź zagrożenie powodziowe na wybranym obszarze. Mapa nie prognozuje konkretnej powodzi.":"Znalazłem "+hits.length+" pasujących warstw. Wybierz, do której mam Cię przenieść.");
   section("Najlepsze dopasowania");
   const add=(rows)=>{
     for(const l of rows){
       const desc=q.source?layerSource(l):[l.group,l.sub,l.cb.checked&&(!l.master||l.master.checked)?"Włączona":null].filter(Boolean).join(" · ");
       const activate=button((q.source?"Źródło · ":q.on?l.cb.checked&&(!l.master||l.master.checked)?"Otwórz · ":"Włącz · ":"Wyłącz · ")+l.label,()=>{
         if(q.source)return layerDetails(l);
         if(q.on&&l.master&&!l.master.checked){l.master.checked=true;l.master.dispatchEvent(new Event("change",{bubbles:true}));}
         if(l.cb.checked!==q.on){l.cb.checked=q.on;l.cb.dispatchEvent(new Event("change",{bubbles:true}));}
         layerDetails(l);app.toast?.(q.on?"Wybrano warstwę: "+l.label+". Dane mogą wymagać przybliżenia.":"Wyłączono warstwę: "+l.label);
       },desc);
       append(activate);
     }
   };
   add(primary.slice(0,5));
   if(primary.length>5){const more=button("Więcej trafnych warstw ("+(primary.length-5)+")",()=>{more.hidden=true;add(primary.slice(5));});append(more);}
   if(related.length){const more=button("Inne powiązane warstwy ("+related.length+")",()=>{more.hidden=true;section("Powiązane tematy");add(related);});append(more);}
   if(!q.source&&hits[0]&&(!hits[0].master||hits[0].master.checked))append(button("Pokaż położenie przełącznika · "+hits[0].label,()=>layerDetails(hits[0]),"Bez zmieniania aktywnych warstw."));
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
 function placeOverview(g,token,navigate="force"){
   setContext(g,{navigate});message("Wybrano: "+g.n);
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
     const named=M.catalogueIntent({...M.parse(hit.rest),kind:"unknown",raw:hit.rest},layers());
     const explicitStat=M.parse(hit.rest).kind==="value";
     if(named.kind==="layer"&&!explicitStat){setContext(hit.matches[0],{navigate:true});layerActions(named);void placeStorySection(hit.matches[0],token);return;}
     const ds=M.metric(hit.rest,model().definitions);
     if(ds.length===1)return values({...q,kind:"value"},ds[0],hit.matches[0],token);
   }
   const thematic=M.catalogueIntent(q,layers());
   if(thematic.kind==="layer"){layerActions(thematic);if(contextG)void placeStorySection(contextG,token);return;}
   if(contextG){
     const ds=await catalogMetrics(q.raw);if(token!==seq)return;
     if(ds.length===1)return values({...q,kind:"value"},ds[0],contextG,token);
     if(ds.length>1){message("Wybierz wskaźnik dla "+contextG.n);for(const d of ds)append(button(d.label,()=>values({...q,kind:"value"},d,contextG,seq),d.unit));return;}
   }
   message("Nie rozpoznałem gminy ani wskaźnika. Mogę wyszukać to miejsce lub adres w głównej wyszukiwarce.");
   append(button("Znajdź · "+q.place,()=>{close();const s=$("#q");s.value=q.place;$("#search").requestSubmit();}));
 }
 const activeLayers=()=>layers().filter(l=>l.cb.checked&&(!l.master||l.master.checked));
 function openCatalogue(){close();app.openLayers();}
 async function toolActions(q,token){
   const openMode=mode=>{if(!window.Dashboard?.go){message("To narzędzie jeszcze się ładuje. Spróbuj ponownie.");return;}close();return window.Dashboard.go(mode);};
   switch(q.tool){
     case "here":{
       const list=G()?await data():[];if(token!==seq)return;
       const g=list.find(g=>g.k===G()?.current())||contextG;
       if(g){placeOverview(g,token,false);return;}
       message("Na mapie nie wybrano jeszcze gminy. Wpisz nazwę lub kod TERYT, albo kliknij miejsce na mapie.");
       append(button("Wybierz gminę na mapie",()=>{close();app.showGmina?.();$("#gminaSearch")?.focus({preventScroll:true});}));return;
     }
     case "active-layers":{
       const active=activeLayers(),base=app.basemap?.()==="gp-orto"?"Z lotu ptaka":"Mapa";
       message("Podkład: "+base+" · "+(active.length?"Aktywne warstwy: "+active.length:"Brak włączonych warstw tematycznych")+".");
       if(active.length)section("Włączone warstwy");
       const add=items=>{for(const l of items)append(button("Wyłącz · "+l.label,()=>{
         if(l.cb.checked){l.cb.checked=false;l.cb.dispatchEvent(new Event("change",{bubbles:true}));}
         return toolActions(q,seq);
       },[l.group,l.sub].filter(Boolean).join(" · ")));};
       add(active.slice(0,8));
       if(active.length>8){const more=button("Pokaż wszystkie ("+active.length+")",()=>{more.hidden=true;add(active.slice(8));});append(more);}
       append(button("Otwórz katalog warstw",openCatalogue,"Pełny katalog, legendy i ustawienia."));
       return;
     }
     case "layers":
       message("Katalog warstw pokazuje dostępne tematy, przełączniki i źródła.");
       append(button("Otwórz Warstwy",openCatalogue),button("Pokaż aktywne warstwy",()=>submit("Aktywne warstwy")));return;
     case "basemap":{
       if(!app.setBasemap){message("Podkłady mapy jeszcze się ładują.");return;}
       const current=app.basemap?.();message("Wybierz, jak oglądasz to miejsce. Zmieniasz podkład, nie wybór warstw tematycznych.");
       for(const [id,title,sub] of [["map","Mapa","Czytelne ulice i miejscowości."],["gp-orto","Z lotu ptaka","Ortofotomapa GUGiK. Rok nalotu zależy od miejsca."]]){
         if(current===id){const mark=document.createElement("p");mark.className="mk-current-base";mark.textContent=title+" · aktualny podkład";append(mark);continue;}
         append(button("Przełącz · "+title,async()=>{await app.setBasemap(id,true);if(open&&token===seq)toolActions(q,token);},sub));
       }return;
     }
     case "distance":case "transit":{
       const transit=q.tool==="transit";message(transit?"W module Komunikacja sprawdzisz przystanki i zasięg dojazdu z wybranego punktu, tam gdzie są dostępne dane.":"W module Odległości wybierzesz punkt na mapie oraz rodzaj usług w okolicy.");
       if(window.DistanceModule?.open)append(button(transit?"Otwórz Komunikację":"Otwórz Odległości",()=>{close();return window.DistanceModule.open(app.currentPlace?.(),null,{transit});},app.currentPlace?.()?"Skorzysta z wybranego miejsca.":"Możesz wskazać punkt na mapie."));
       else message("Narzędzie jeszcze się ładuje. Spróbuj ponownie.");
       return;
     }
     case "share-map":{
       const c=app.map?.getCenter(),z=app.map?.getZoom();
       if(!c||!Number.isFinite(c.lng)||!Number.isFinite(c.lat)||!Number.isFinite(z)){message("Nie udało się odczytać widoku mapy.");return;}
       let url;try{url=new URL(window.location.href);url.search="";url.hash="";url.searchParams.set("lon",c.lng.toFixed(5));url.searchParams.set("lat",c.lat.toFixed(5));url.searchParams.set("z",z.toFixed(2));}catch{message("Nie udało się zbudować linku.");return;}
       message("Oto link do aktualnego położenia i skali mapy. Nie zawiera aktywnych warstw ani dodatkowych informacji o użytkowniku.");
       const field=document.createElement("input");field.type="text";field.className="mk-share-url";field.readOnly=true;field.value=url.href;field.setAttribute("aria-label","Link do widoku mapy");append(field);
       append(button("Kopiuj link",async()=>{try{if(!window.navigator?.clipboard)throw Error();await window.navigator.clipboard.writeText(url.href);app.toast?.("Skopiowano link do widoku mapy");}catch{field.focus();field.select?.();app.toast?.("Zaznaczyłem link. Skopiuj go ręcznie.");}}));
       return;
     }
     case "catalog":{
       message("W katalogu danych znajdziesz informacje o źródłach, licencjach i sposobie aktualizacji warstw.");
       const a=document.createElement("a");a.href="katalog.html";a.className="mk-action mk-catalog-link";a.textContent="Otwórz katalog danych i licencje";append(a);return;
     }
     case "stories":
       message("Galeria opowieści pozwala wybierać wśród ilustrowanych tematów.");
       append(button("Otwórz wszystkie opowieści",()=>openMode("opowiesci")));return;
     case "charts":case "statistics": {
       const stats=q.tool==="statistics";message(stats?"Wybierz wskaźnik, rok i sposób prezentacji mapy Polski.":"Zobacz wykresy gmin, rankingi i porównania.");
       append(button(stats?"Otwórz mapę Polski":"Otwórz Wykresy",()=>openMode(stats?"statystyki":"dashboard")));return;
     }
   }
 }
 async function submit(raw,label=null){
   const original=M.parse(raw), q=M.catalogueIntent(original,layers());if(!q.raw&&q.kind!=="help")return;
   if(q.kind==="reset"){resetConversation();return;}
   clearSuggestions();input.value="";if(question){question.textContent=label||q.raw;question.hidden=false;}samples.hidden=true;content.scrollTop=0;const token=++seq;message("Szukam w funkcjach mapy…");
   try{
     if(pending&&["place","unknown"].includes(q.kind)){const item=pending;pending=null;await chooseMunicipality({...item.q,place:raw.trim(),matches:null},item.d,item.list,token);return;}
     pending=null;
     if(q.kind==="tool")return await toolActions(q,token);
     if(q.kind==="dock")return sleep();
     if(q.kind==="greeting"){message("Hej! Z mapą jestem za pan brat. Co dziś odkrywamy?");samples.hidden=false;return;}
     if(q.kind==="followup"){
       if(!lastMetric){if(q.place)return placeActions({...q,kind:"place"},token);message("Najpierw zapytaj mnie o konkretną gminę i wskaźnik.");samples.hidden=false;return;}
       const l=lastMetric,list=await G().all();if(token!==seq)return;
       return chooseMunicipality({kind:"value",raw:q.raw,place:q.place||contextG?.k||l.g.k,year:q.year||l.year},l.d,list,token);
     }
     if(q.kind==="compare")return await compareActions(q,token);
     if(q.kind==="profile")return await profileActions(q,token);
     if(q.kind==="help"){result.replaceChildren();question&&(question.hidden=true);samples.hidden=false;mood("hello");return;}
     if(q.kind==="layer"){
       // Explicit municipality before a thematic layer, e.g. "Tychy hokej".
       // Direct commands ("włącz powódź") retain immediate layer discovery.
       const best=M.layerMatches(q.raw,layers(),{limit:1})[0];
       const explicitlyLayer=/^(wlacz|wylacz|ukryj|czy|pokaz warstwe)/.test(M.fold(q.raw));
       // Full thematic match can answer immediately; derived ambiguous place
       // requests still check the municipality index before choosing a layer.
       if(G()&&!explicitlyLayer&&(!best?.complete||original.kind==="place"||original.kind==="unknown")){
         const list=await G().all();if(token!==seq)return;
         if(["place","unknown"].includes(original.kind)){
           const exact=M.municipalities(original.place||original.raw,list,window.Asystent?.lemmaName);
           if(exact.length===1){placeOverview(exact[0],token);return;}
           if(exact.length>1){return placeActions(original,token);}
         }
         const hit=M.locate(q.raw,list,window.Asystent?.lemmaName);
         if(hit.matches.length===1){setContext(hit.matches[0],{navigate:contextG?.k===hit.matches[0].k?true:"force"});if(M.layerMatches(hit.rest,layers(),{limit:1})[0]?.confident){layerActions({...q,raw:hit.rest});void placeStorySection(hit.matches[0],token);return;}}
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
   if(open)mood("typing");
   if(!typeahead)return;
   clearSuggestions();const raw=input.value.trim(),prefix=M.fold(raw),token=suggestSeq;
   if(prefix.length<2||prefix.length>45)return;
   await delay(120);
   if(token!==suggestSeq||!open)return;
   try{
     const suggestions=[],seen=new Set();
     const add=(label,query,sub)=>{if(!seen.has(query)){seen.add(query);suggestions.push({label,query,sub});}};
     for(const t of M.questionSuggestions(raw,[],contextG))add(t.label,t.query,t.sub);
     for(const [,,sub,query] of SHORTCUTS.filter(x=>M.fold(x[3]).startsWith(prefix)||M.fold(x[1]).startsWith(prefix)))add(query,query,sub);
     for(const m of M.layerMatches(raw,layers(),{prefix:true,limit:4}).filter(m=>m.confident)){
       const l=m.item;
       // Prefix corrections use actual switch labels. No layer is activated.
       add(l.label,"Włącz warstwę "+l.label,"Warstwa · "+(l.group||l.sub||"Mapa"));
     }
     const paint=items=>{typeahead.replaceChildren();for(const t of items.slice(0,7))typeahead.append(button(t.label,()=>submit(t.query,t.label),t.sub));typeahead.hidden=!typeahead.childElementCount;};
     paint(suggestions);
     if(!G())return;
     const list=await G().all();if(token!==suggestSeq||!open)return;
     const named=M.questionSuggestions(raw,list,contextG);
     const hits=list.filter(g=>M.fold(g.n).startsWith(prefix)||String(g.k).startsWith(prefix)).slice(0,4).map(g=>({label:g.n,query:g.k,sub:[g.typ,"TERYT "+g.k].filter(Boolean).join(" · ")}));
     // Prefer real place+topic and same-name alternatives over catalogue hits.
     const keys=new Set();paint([...named,...hits,...suggestions].filter(x=>{if(keys.has(x.query))return false;keys.add(x.query);return true;}));
   }catch{clearSuggestions();}
 });
 el.querySelector("form").onsubmit=e=>{e.preventDefault();if(input.value.trim())submit(input.value);};
 window.AsystentMapy=window.Kamerdyner={show,close,hide:sleep,examples:EXAMPLES,submit};
})();
