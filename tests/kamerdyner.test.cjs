const test=require("node:test"),assert=require("node:assert/strict"),M=require("../docs/kamerdyner-model.js"),G=require("../docs/gminy-model.js"),A=require("../docs/mapapolski/asystent-parser.js");
test("rozróżnia warstwę, wykres, wartość, źródło, opowieść i ukrycie",()=>{
 for(const [q,type] of [["Włącz zagrożenie powodziowe","layer"],["Pokaż wykres ludności w Tychach","chart"],["Ile mieszkańców ma Tychy?","value"],["Skąd są dane o bezrobociu?","source"],["Opowiedz historię o zaborach","story"],["Pokaż lesistość w całej Polsce","stats"],["Schowaj się","dock"]])assert.equal(M.parse(q).kind,type,q);
 assert.equal(M.parse("wyłącz warstwę zabytków").on,false);
 const y=M.parse("Ile mieszkańców ma Tychy w 2024 r.?");assert.equal(y.year,2024);assert.equal(y.place,"Tychy");
});
test("gminy nie są wybierane arbitralnie przy powtarzających się nazwach",()=>{
 const list=[{n:"Tychy",k:"2477011"},{n:"Kraków",k:"1261011"},{n:"Bolesławiec",k:"1"},{n:"Bolesławiec",k:"2"}];
 assert.equal(M.municipalities("Tychach",list,A.lemmaName)[0].n,"Tychy");
 assert.equal(M.municipalities("Krakowa",list,A.lemmaName)[0].n,"Kraków");
 assert.equal(M.municipalities("Bolesławiec",list,A.lemmaName).length,2);
 assert.equal(M.municipalities("Londyn",list,A.lemmaName).length,0);
});
test("dane: rok i jednostka pochodzą z rekordu, brak wartości nie jest zerem",()=>{
 const g={ludnosc:1234,ludnosc_rok:2025},d=G.definitions.find(d=>d.key==="ludnosc");
 assert.equal(M.metric("ile mieszkańców ma Tychy",G.definitions)[0].key,"ludnosc");
 const o=M.observation(g,d,null,G);assert.equal(o.year,2025);assert.match(o.value,/os\./);
 assert.equal(M.observation(g,d,2024,G),null);
 assert.equal(M.observation({ludnosc:0},d,null,G).year,null);
});
test("wyszukiwanie katalogu warstw, bez dopasowania dowolnego słowa",()=>{
 const x=[{label:"Zagrożenie powodziowe",search:"powódź ISOK"},{label:"Rejestr zabytków",search:"dwór"}];
 assert.equal(M.rank("Włącz zagrożenie powodziowe",x)[0].label,x[0].label);
 assert.equal(M.rank("nieznany temat",x).length,0);
});
test("przykłady z wprowadzenia są obsługiwane, a wersje i pliki offline spójne",()=>{
 const fs=require("node:fs"),path=require("node:path"),read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8");
 const intro=read("mapapolski/wstep.js"),html=read("index.html"),sw=read("sw.js");
 const qs=[...intro.matchAll(/pyt:"([^"]+)"/g)].map(m=>m[1]);assert.ok(qs.length>=1);assert.ok(qs.every(q=>!["unknown","place"].includes(M.parse(q).kind)));
 for(const src of ["kamerdyner-model.js?v=5","kamerdyner.js?v=8","kamerdyner.css?v=7","mapapolski/asystent-parser.js"]){assert.ok(html.includes(src));assert.ok(sw.includes(src));}
 assert.ok(read("index.html").includes("wstep.js?v=14"));assert.ok(sw.includes("mapapolski/wstep.js?v=14"));
 assert.ok(read("opowiesci.js").includes("catalog: () => STORIES.map"));assert.ok(read("side-modules.js").includes("opowiesci.js?v=62"));
});
test("kamerdyner: realny handler wyboru warstwy, schowanie i ponowne otwarcie bez zmiany warstw",async()=>{
 const fs=require("node:fs"),vm=require("node:vm");
 class E {
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.nodes=[];this.attrs={};this.dataset={};this.listeners={};this.style={setProperty:(k,v)=>this.style[k]=v};this.classList={contains:()=>false,add(){},remove(){}};this.hidden=false;this.checked=false;this.textContent="";}
  append(...x){this.nodes.push(...x)} before(x){this.beforeEl=x} replaceChildren(...x){this.nodes=x} setAttribute(k,v){this.attrs[k]=v} addEventListener(k,f){this.listeners[k]=f;} scrollIntoView(){} focus(){} remove(){} animate(){return {finished:Promise.resolve()};} querySelector(){return null} getBoundingClientRect(){return {width:50,height:50,left:0,top:0}} contains(){return false}
  set innerHTML(t){this.html=t;}
  get innerHTML(){return this.html||"";}
 }
 const selectors=[".mk-ball",".mk-panel",".mk-result",".mk-samples","input","[data-mk-close]","[data-mk-dock]",".mk-examples",".mk-content","form"];
 const parts=Object.fromEntries(selectors.map(x=>[x,new E()])),root=new E("section");root.querySelector=s=>parts[s];
 const fab=new E("button"),lp=new E(),basemaps=new E(),body=new E();body.className="";
 let changes=0,stored=null,opened=0,closed=0,toasts=[],base='map',baseCalls=[],dist=[],copied=[],modes=[];const timers=[],events={};
 const cb=new E("input");cb.id="terr-powodz";cb.dispatchEvent=e=>{changes++;assert.equal(e.type,"change")};
 const name=new E();name.childNodes=[{nodeType:3,textContent:"Zagrożenie powodziowe"}];
 const row=new E();row.dataset={keywords:"powódź zagrożenie powodziowe"};row.querySelector=s=>s.includes("checkbox")?cb:name;
 const app={closeLayers:()=>closed++,openLayers:()=>opened++,toast:x=>toasts.push(x),basemap:()=>base,setBasemap:async(id,save)=>{baseCalls.push([id,save]);base=id;},currentPlace:()=>({lon:19,lat:50}),map:{getCenter:()=>({lng:19.2,lat:50.1}),getZoom:()=>11.4321}};
 const doc={body,querySelector:s=>({"#layersFab":fab,"#layerPanel":lp,"#basemaps":basemaps}[s]||null),querySelectorAll:s=>s.includes("layer-entry")?[row]:[],createElement:t=>t==="section"?root:new E(t),addEventListener(k,f){(events[k]??=[]).push(f)}};
 const w={KamerdynerModel:M,AsystentRuch:require("../docs/asystent-ruch.js"),PLOTS:app,Motion:{on:()=>false},location:{href:"https://example.test/plots/?q=secret&lon=0#old"},navigator:{clipboard:{writeText:async v=>copied.push(v)}},DistanceModule:{open:(...args)=>dist.push(args)},Dashboard:{go:m=>modes.push(m)}};
 vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../docs/kamerdyner.js"),"utf8"),{window:w,document:doc,localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},sessionStorage:{getItem:()=>true},MutationObserver:class{observe(){}},addEventListener(){},matchMedia:()=>({matches:false}),Event,innerHeight:800,innerWidth:1000,URL,performance:{now:()=>1000},setTimeout:(fn,ms)=>{if([1050,1300,1600].includes(ms))timers.push(fn);else fn();return 1;}});
 assert.equal(w.Kamerdyner.show("Włącz zagrożenie powodziowe"),true);
 assert.equal(cb.checked,false,"nie zmienia mapy, zanim użytkownik wybierze wynik");
 const ball=parts[".mk-ball"];
 assert.equal(ball.dataset.mood,"happy");assert.equal(root.dataset.mood,"happy");
 timers.shift()();assert.equal(ball.dataset.mood,"idle","reakcja kończy się powrotem do spokojnego ruchu");
 assert.match(root.html,/<header><svg class="mk-art mk-header-art"/);
 assert.match(root.html,/asystent-header-kolo/);
 const action=parts[".mk-result"].nodes.find(n=>n.tagName==="BUTTON");assert.ok(action);await action.onclick();assert.equal(cb.checked,true);assert.equal(changes,1);assert.match(toasts[0],/Zagrożenie powodziowe/);
 w.Kamerdyner.show();parts["[data-mk-dock]"].onclick();assert.equal(root.hidden,true);assert.equal(stored,"dock");assert.equal(cb.checked,true);
 basemaps.beforeEl.onclick();assert.equal(root.hidden,false);assert.equal(parts[".mk-panel"].hidden,false);assert.equal(stored,"show");assert.equal(changes,1);
 // Test rzeczywistych handlerów pointer, także telefonicznego przeciągnięcia i stanu po animacji.
 w.Motion.on=()=>true;
 assert.equal(ball.dataset.mood,"hello");
 events.pointerdown[0]({pointerType:"touch",clientX:40,clientY:55,target:ball});
 assert.equal(ball.dataset.looking,"1");assert.ok(Number.parseFloat(ball.style["--mk-eye-y"])>0);
 while(timers.length)timers.shift()();
 assert.equal(ball.dataset.looking,"0");assert.equal(ball.style["--mk-eye-x"],"0px");
 assert.equal(ball.dataset.mood,"idle");
 const b=parts[".mk-ball"],ev=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,pointerType:"touch",preventDefault(){}});
 b.listeners.pointerdown(ev(15,15));b.listeners.pointermove(ev(130,100));b.listeners.pointerup(ev(130,100));
 assert.equal(stored,"dock");assert.equal(root.hidden,true);assert.equal(changes,1);
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));
 assert.equal(fab.nodes.at(-1).hidden,false,"znak pojawia się po skończeniu doku");
 // Nowe narzędzia korzystają z właściwych przełączników i modułów.
 // Samo pytanie nigdy nie zapisuje podkładu ani linku do schowka.
 w.Motion.on=()=>false;
 const rr=parts[".mk-result"],flat=e=>[e.textContent,...e.nodes.flatMap(flat)].join(" ");
 function find(label){return rr.nodes.find(e=>e.tagName==="BUTTON"&&flat(e).includes(label));}
 w.Kamerdyner.show();await w.Kamerdyner.submit("aktywne warstwy");
 assert.match(flat(rr),/Aktywne warstwy: 1/);assert.equal(changes,1);
 await find("Wyłącz · Zagrożenie powodziowe").onclick();assert.equal(changes,2);assert.equal(cb.checked,false);
 assert.match(flat(rr),/Brak włączonych warstw/);
 await w.Kamerdyner.submit("Zmień podkład");assert.deepEqual(baseCalls,[]);
 await find("Przełącz · Z lotu ptaka").onclick();assert.deepEqual(baseCalls,[["gp-orto",true]]);
 assert.match(flat(rr),/Z lotu ptaka · aktualny podkład/);
 await w.Kamerdyner.submit("skopiuj link do mapy");assert.equal(copied.length,0);
 const share=rr.nodes.find(e=>e.tagName==="INPUT");
 assert.equal(share.value,"https://example.test/plots/?lon=19.20000&lat=50.10000&z=11.43");assert.equal(share.readOnly,true);
 await find("Kopiuj link").onclick();assert.deepEqual(copied,[share.value]);
 await w.Kamerdyner.submit("Odległości");await find("Otwórz Odległości").onclick();assert.equal(dist.length,1);assert.equal(dist[0][2].transit,false);
 w.Kamerdyner.show();await w.Kamerdyner.submit("Komunikacja");await find("Otwórz Komunikację").onclick();assert.equal(dist[1][2].transit,true);
 w.Kamerdyner.show();await w.Kamerdyner.submit("Wszystkie opowieści");await find("Otwórz wszystkie opowieści").onclick();assert.deepEqual(modes,["opowiesci"]);
 w.Kamerdyner.show();await w.Kamerdyner.submit("Źródła i licencje");assert.equal(rr.nodes.find(e=>e.tagName==="A").href,"katalog.html");
 assert.match(root.html,/mk-launch-label.*Zapytaj mapę/);assert.match(root.html,/mk-shortcuts/);
 assert.ok(root.html.indexOf("class=\"mk-form\"")<root.html.indexOf("class=\"mk-content\""));
});
test("intencje z potocznych pytań, właściwa warstwa zamiast arbitralnego wyniku i follow-up",()=>{
 assert.equal(M.parse("Czy mogę tu wybudować dom?").kind,"layer");
 assert.deepEqual(M.layerTargets("Czy mogę tu wybudować dom?"),["plan-mpzp"]);
 assert.equal(M.rankLayers("Czy mnie zaleje?",[{id:"terr-powodz",label:"Zagrożenie powodziowe"},{id:"x-susza",label:"Susza"}])[0].id,"terr-powodz");
 assert.equal(M.parse("Opowiedz o zamkach").kind,"story");
 assert.equal(M.parse("A w 2024?").kind,"followup");
 const compare=M.parse("Porównaj bezrobocie w Tychach i Gliwicach w 2024 roku");assert.equal(compare.kind,"compare");assert.deepEqual(compare.places,["Tychach","Gliwicach"]);assert.equal(compare.year,2024);
 assert.equal(M.parse("Pokaż profil Krakowa").kind,"profile");
 assert.equal(M.parse("Dane o bezrobociu w Tychach").kind,"value");
 const defs=[{key:"ludnosc",label:"Ludność"},{key:"dochod_na_mieszk",label:"Dochody na mieszkańca"},{key:"gestosc_ludnosci",label:"Gęstość zaludnienia"}];
 assert.equal(M.metric("dochód na mieszkańca",defs)[0].key,"dochod_na_mieszk");
 assert.equal(M.metric("gęstość zaludnienia",defs)[0].key,"gestosc_ludnosci");
});
test("wyszukiwanie faktycznej treści rozdziałów, precyzyjny krok historii",()=>{
 const c=[{id:"woda",title:"Wieże pełne wody",sub:"Woda w miastach",steps:[{title:"Forteca nad Odrą",search:"Wrocław wieża wodna na Grobli"},{title:"Stacja w Tychach",search:"Tychy dawna wieża"}]},{id:"zabory",title:"Zabory wciąż widać",sub:"Granice",steps:[{title:"Dawna granica",search:"Prusy Rosja"}]}];
 assert.equal(M.storyHits("Przeczytaj w opowieściach o Tychach",c)[0].step,1);
 assert.equal(M.storyHits("Opowiedz o zaborach",c)[0].id,"zabory");
 assert.equal(M.storyHits("poczytaj o nieistniejacym",c).length,0);
});
test("wyrzucenie kulki odróżnia przypadkowy dotyk, wylicza róg i cel",()=>{
 const R=require("../docs/asystent-ruch.js");
 assert.equal(R.drop({x:10,y:20},{x:13,y:22},{x:200,y:40},100),false);
 assert.equal(R.drop({x:10,y:20},{x:40,y:20},{x:220,y:40},500),false);
 assert.equal(R.drop({x:10,y:20},{x:110,y:30},{x:220,y:40},300),true);
 assert.equal(R.drop({x:180,y:40},{x:200,y:40},{x:220,y:40},500),true);
 const r=R.route({x:230,y:130},{x:330,y:80},{x:400,y:30},{w:360,h:700});
 assert.ok(r.exit.x>360);assert.ok(r.corner.x<=334&&r.corner.y>=26);assert.deepEqual(r.target,{x:330,y:80});
 const left=R.route({x:100,y:100},{x:330,y:80},{x:-400,y:0},{w:360,h:700});assert.ok(left.exit.x<0);
});
test("lektor czyta tylko treść kroku, zatrzymuje poprzednią i kończy po wyjściu",()=>{
 const L=require("../docs/asystent-lektor.js");
 const spoken=[];let cancels=0;let btn;
 const win={speechSynthesis:{getVoices:()=>[{lang:"pl-PL",localService:true}],speak:u=>spoken.push(u),cancel:()=>cancels++},SpeechSynthesisUtterance:class{constructor(t){this.text=t;}},document:{createElement:()=>({dataset:{},setAttribute(){},querySelector:()=>null})}};
 const card=(title,body)=>({querySelector:s=>s===".op-sc h2"?{textContent:title}:s===".op-k"?{append:x=>btn=x}:null,querySelectorAll:()=>[{textContent:body}]});
 const n=L.create(win);n.prepare("woda:0");n.render(card("Forteca","W 1866 roku zbudowano wieżę."),"woda:0");
 assert.equal(spoken.length,0,"bez autoplay przed zgodą użytkownika");
 btn.onclick({stopPropagation(){}});assert.equal(spoken.length,1);assert.match(spoken[0].text,/Forteca.*1866/);assert.equal(spoken[0].lang,"pl-PL");
 const old=spoken[0];n.prepare("woda:1");assert.equal(cancels,1);n.render(card("Kolejny krok","Tekst innego rozdziału."),"woda:1");assert.equal(spoken.length,2);
 old.onend();assert.equal(spoken.length,2,"stare zdarzenie nie wznawia czytania");
 n.stop();assert.equal(cancels,2);spoken[1].onend();assert.equal(spoken.length,2);
 assert.ok(L.chunks("raz ".repeat(200)).every(s=>s.length<=220));
});

test("pełny słownik gmin: nazwa przed i po wskaźniku, odmiana, powtórzenie nazw i reset",()=>{
 const list=require("../docs/data/gminy.json").gminy;
 for(const q of ["Tychy","Tychy ludność","ludność Tychy","ludność w Tychach","Ile mieszkańców ma Tychy?","Tychów bezrobocie"]){
   const h=M.locate(q,list,A.lemmaName);assert.equal(h.matches.length,1,q);assert.equal(h.matches[0].k,"2477011",q);
 }
 assert.equal(M.locate("ludność",list,A.lemmaName).matches.length,0);
 assert.ok(M.locate("Bolesławiec",list,A.lemmaName).matches.length>1);
 assert.equal(M.locate("Tychy i Gliwice ludność",list,A.lemmaName).multiple,true);
 assert.equal(M.parse("- od nowa").kind,"reset");
});
test("opowieści o miejscowości: wszystkie trafienia, także wzmianki w rozdziałach, bez fałszywych tematów",()=>{
 const vm=require("node:vm"),fs=require("node:fs"),w={};for(const f of ["opowiesci-szoste.js","opowiesci-tychy.js"])vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../docs",f),"utf8"),{window:w});
 const H={seria:()=>((title,k)=>({title,k}))},stories=[...w.OPOWIESCI_SZOSTE({esc:String,gmName:String},H),...w.OPOWIESCI_TYCHY({esc:String,gmName:String},H)];
 const catalog=stories.map(s=>({id:s.id,title:s.title,sub:s.sub,steps:s.steps.map(q=>({title:q.title,search:[q.k?.n,...(q.k?.x||[]).map(p=>p[2]),...(q.k?.z||[]),q.k?.t].join(" ")}))}));
 const hits=M.placeStories({n:"Tychy"},catalog,A.lemmaName);
 assert.equal(hits[0].id,"tychy");assert.ok(hits.some(s=>s.id==="gzm"));assert.ok(hits.some(s=>s.id==="lod"));assert.ok(!hits.some(s=>s.id==="hanza"));
 assert.ok(hits.every(s=>Number.isInteger(s.step)&&s.step>=0));
});
test("Asystent: rzeczywisty formularz Tychy → ludność → Tychy ludność → od nowa, z danymi portalu",async()=>{
 const fs=require("node:fs"),vm=require("node:vm"),list=require("../docs/data/gminy.json").gminy;
 const pop=require("../docs/data/gus-population.json").values["2477011"];
 class E{
   constructor(tag="div"){this.tagName=tag.toUpperCase();this.nodes=[];this.dataset={};this.style={setProperty(){}};this.classList={contains:()=>false,add(){},remove(){}};this.hidden=false;this.checked=false;this.textContent="";this.listeners={};this.value="";}
   get childElementCount(){return this.nodes.length;} append(...x){this.nodes.push(...x)} before(x){this.beforeEl=x} replaceChildren(...x){this.nodes=x} setAttribute(){} addEventListener(k,f){this.listeners[k]=f;} focus(){} querySelector(s){return this.parts?.[s]||null} getBoundingClientRect(){return {width:50,height:50,left:0,top:0}} contains(){return false}
 }
 const parts=Object.fromEntries([".mk-ball",".mk-panel",".mk-result",".mk-samples","input","[data-mk-close]","[data-mk-dock]",".mk-examples",".mk-content","form",".mk-context",".mk-question","[data-mk-reset]",".mk-typeahead"].map(x=>[x,new E()]));
 parts[".mk-context"].parts={span:new E("span")};parts[".mk-context"].append(parts[".mk-context"].parts.span);
 const root=new E("section");root.parts=parts;const fab=new E("button"),lp=new E(),basemaps=new E(),body=new E();body.className="";
 const doc={body,querySelector:s=>({"#layersFab":fab,"#layerPanel":lp,"#basemaps":basemaps}[s]||null),querySelectorAll:()=>[],createElement:t=>t==="section"?root:new E(t),addEventListener(){}};
 let current=null,nav=[],opened=[];
 const stories=[{id:"tychy",title:"Tychy, miasto z alfabetu",sub:"Miasto",steps:[{title:"Miasto na lodzie",search:"GKS Tychy"}]},{id:"gzm",title:"Metropolia",sub:"Śląsk",steps:[{title:"Miasto z 41 kawałków",search:"Gliwice Tychach Katowice"}]},{id:"inny",title:"Warszawa",steps:[{title:"Warszawa",search:"Wisła"}]}];
 const w={KamerdynerModel:M,Asystent:A,AsystentRuch:require("../docs/asystent-ruch.js"),PLOTS:{closeLayers(){},openLayers(){}},Motion:{on:()=>false},GminyModel:G,
 PLOTS_GMINY:{all:async()=>list,current:()=>current,select:async(k,fly)=>{current=k;nav.push([k,fly]);},openDetails(){}},GusClient:{seed:async()=>{},ready:async()=>{},energy:async()=>{}},Opowiesci:{catalog:()=>stories,open:async(...a)=>opened.push(a)}};
 vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../docs/kamerdyner.js"),"utf8"),{window:w,document:doc,localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>true},MutationObserver:class{observe(){}},addEventListener(){},matchMedia:()=>({matches:false}),Event,innerHeight:800,innerWidth:1000,URL,performance:{now:()=>1000},setTimeout:(fn)=>{fn();return 1;}});
 const input=parts.input,result=parts[".mk-result"],flat=e=>[e.textContent,...e.nodes.flatMap(flat)].join(" ");
 const query=async q=>{input.value=q;parts.form.onsubmit({preventDefault(){}});for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));};
 w.AsystentMapy.show();input.value="Tych";await input.listeners.input();assert.match(flat(parts[".mk-typeahead"]),/Tychy/);await query("Tychy");assert.equal(parts[".mk-typeahead"].hidden,true);assert.deepEqual(nav,[["2477011",true]]);assert.match(flat(result),/Tychy, miasto z alfabetu/);assert.match(flat(result),/Metropolia/);assert.doesNotMatch(flat(result),/Warszawa/);assert.match(flat(parts[".mk-context"]),/Tychy/);
 input.value="Tychy lud";await input.listeners.input();assert.match(flat(parts[".mk-typeahead"]),/Tychy · Ludność/);
 await query("Ta gmina");assert.match(flat(result),/Tychy/);assert.equal(nav.length,1,"pytanie o aktualną gminę nie rusza mapą");
 await query("ludność");assert.match(flat(result),new RegExp(String(pop.value).replace(/(\d{3})$/,"[\\s\\u00a0\\u202f]*$1")));assert.match(flat(result),/Rok 2025/);assert.match(flat(result),/Źródło/);assert.match(flat(result),/Tychy, miasto z alfabetu/);
 await query("Tychy ludność");assert.match(flat(result),/Mieszkańcy/);assert.match(flat(result),/Metropolia/);assert.equal(nav.length,1,"nie przeskakuje ponownie na tę samą gminę");
 await query("- od nowa");assert.equal(parts[".mk-context"].hidden,true);await query("ludność");assert.match(flat(result),/Dla której gminy/);assert.doesNotMatch(flat(result),/Rok 2025/);
 await query("Tychy");assert.match(flat(result),/Mieszkańcy/);assert.match(flat(result),/Metropolia/);
 await query("Bolesławiec");assert.match(flat(result),/kilka gmin/);assert.equal(nav.length,1,"nie zgaduje spośród duplikatów");
});

test("maskotka: ta sama naturalna twarz w SVG i dwóch animowanych widokach, ruch bez końca",()=>{
 const fs=require("node:fs"),path=require("node:path"),read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8");
 const js=read("kamerdyner.js"),icon=read("mapapolski/asystent.svg"),css=read("kamerdyner.css");
 const face=s=>s.match(/<g class="mk-face">[\s\S]*?<!-- A compact teal/)[0].replace(/\r\n/g,"\n");
 assert.equal(face(js),face(icon));
 assert.match(icon,/rx="8.5" ry="11.5"/);
 assert.match(css,/\.mk-blink\{[^}]*animation:mk-blink [^}]*infinite/);
 assert.match(css,/\.mk-pupil-drift\{[^}]*animation:mk-look-around [^}]*infinite/);
 assert.match(css,/\.mk-art\{[^}]*animation:mk-idle [^}]*infinite/);
 assert.match(css,/transform:scaleY\(\.09\)/);
 assert.match(css,/prefers-reduced-motion:reduce[^\n]*mk-blink[^\n]*transform:none!important/);
 assert.match(read("sw.js"),/mapapolski\/asystent.svg\?v=4/);
});

test("Skróty i podpowiedzi tematów rozpoznają istniejące narzędzia, nie psując złożonych pytań",()=>{
 const pairs=[["Aktywne warstwy","active-layers"],["Co jest włączone?","active-layers"],["Wszystkie warstwy","layers"],["Zmień podkład mapy","basemap"],["Co to za gmina?","here"],["Odległości","distance"],["Najbliższe przystanki","transit"],["Skopiuj link do widoku","share-map"],["Źródła i licencje","catalog"],["Wszystkie opowieści","stories"],["Wykresy","charts"]];
 for(const [q,tool] of pairs){assert.equal(M.parse(q).kind,"tool",q);assert.equal(M.parse(q).tool,tool,q);}
 assert.equal(M.parse("Pokaż wykres ludności w Krakowie").kind,"chart");
 assert.equal(M.parse("Pokaż lesistość w całej Polsce").kind,"stats");
 assert.equal(M.parse("Włącz zagrożenie powodziowe").kind,"layer");
 assert.equal(M.parse("Skąd są dane o bezrobociu?").kind,"source");
 const list=require("../docs/data/gminy.json").gminy,tychy=list.find(g=>g.k==="2477011");
 const t=M.questionSuggestions("TYCHY lud",list);
 assert.ok(t.some(x=>x.query==="2477011 ludność"));
 const b=M.questionSuggestions("Bolesławiec bezr",list);
 assert.ok(b.length>1&&new Set(b.map(x=>x.query)).size===b.length,"nazwy powtarzające się mają różne kody TERYT");
 assert.equal(M.questionSuggestions("lud",[],tychy)[0].sub,"Gmina: Tychy");
 assert.deepEqual(M.questionSuggestions("xyznieistniejące",list),[]);
});
