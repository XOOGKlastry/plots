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
 const qs=[...intro.matchAll(/data-pytanie="([^"]+)"/g)].map(m=>m[1]);assert.ok(qs.length>=5);assert.ok(qs.every(q=>!["unknown","place"].includes(M.parse(q).kind)));
 for(const src of ["kamerdyner-model.js?v=2","kamerdyner.js?v=2","kamerdyner.css?v=2","mapapolski/asystent-parser.js"]){assert.ok(html.includes(src));assert.ok(sw.includes(src));}
 assert.ok(read("mapapolski/index.html").includes("wstep.js?v=5"));assert.ok(sw.includes("mapapolski/wstep.js?v=5"));
 assert.ok(read("opowiesci.js").includes("catalog: () => STORIES.map"));assert.ok(read("side-modules.js").includes("opowiesci.js?v=56"));
});
test("kamerdyner: realny handler wyboru warstwy, schowanie i ponowne otwarcie bez zmiany warstw",async()=>{
 const fs=require("node:fs"),vm=require("node:vm");
 class E {
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.nodes=[];this.attrs={};this.dataset={};this.listeners={};this.style={setProperty(){}};this.classList={contains:()=>false,add(){},remove(){}};this.hidden=false;this.checked=false;this.textContent="";}
  append(...x){this.nodes.push(...x)} before(x){this.beforeEl=x} replaceChildren(...x){this.nodes=x} setAttribute(k,v){this.attrs[k]=v} addEventListener(k,f){this.listeners[k]=f;} scrollIntoView(){} focus(){} remove(){} animate(){return {finished:Promise.resolve()};} querySelector(){return null} getBoundingClientRect(){return {width:50,height:50,left:0,top:0}} contains(){return false}
  set innerHTML(t){this.html=t;}
  get innerHTML(){return this.html||"";}
 }
 const selectors=[".mk-ball",".mk-panel",".mk-result",".mk-samples","input","[data-mk-close]","[data-mk-dock]",".mk-examples",".mk-content","form"];
 const parts=Object.fromEntries(selectors.map(x=>[x,new E()])),root=new E("section");root.querySelector=s=>parts[s];
 const fab=new E("button"),lp=new E(),basemaps=new E(),body=new E();body.className="";
 let changes=0,stored=null,opened=0,closed=0,toasts=[];
 const cb=new E("input");cb.id="terr-powodz";cb.dispatchEvent=e=>{changes++;assert.equal(e.type,"change")};
 const name=new E();name.childNodes=[{nodeType:3,textContent:"Zagrożenie powodziowe"}];
 const row=new E();row.dataset={keywords:"powódź zagrożenie powodziowe"};row.querySelector=s=>s.includes("checkbox")?cb:name;
 const app={closeLayers:()=>closed++,openLayers:()=>opened++,toast:x=>toasts.push(x)};
 const doc={body,querySelector:s=>({"#layersFab":fab,"#layerPanel":lp,"#basemaps":basemaps}[s]||null),querySelectorAll:s=>s.includes("layer-entry")?[row]:[],createElement:t=>t==="section"?root:new E(t),addEventListener(){}};
 const w={KamerdynerModel:M,AsystentRuch:require("../docs/asystent-ruch.js"),PLOTS:app,Motion:{on:()=>false}};
 vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../docs/kamerdyner.js"),"utf8"),{window:w,document:doc,localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},sessionStorage:{getItem:()=>true},MutationObserver:class{observe(){}},addEventListener(){},matchMedia:()=>({matches:false}),Event,innerHeight:800,innerWidth:1000,URL,performance:{now:()=>1000},setTimeout:(fn)=>{fn();return 1;}});
 assert.equal(w.Kamerdyner.show("Włącz zagrożenie powodziowe"),true);
 assert.equal(cb.checked,false,"nie zmienia mapy, zanim użytkownik wybierze wynik");
 const action=parts[".mk-result"].nodes.find(n=>n.tagName==="BUTTON");assert.ok(action);await action.onclick();assert.equal(cb.checked,true);assert.equal(changes,1);assert.match(toasts[0],/Zagrożenie powodziowe/);
 w.Kamerdyner.show();parts["[data-mk-dock]"].onclick();assert.equal(root.hidden,true);assert.equal(stored,"dock");assert.equal(cb.checked,true);
 basemaps.beforeEl.onclick();assert.equal(root.hidden,false);assert.equal(parts[".mk-panel"].hidden,false);assert.equal(stored,"show");assert.equal(changes,1);
 // Test rzeczywistych handlerów pointer, także telefonicznego przeciągnięcia i stanu po animacji.
 w.Motion.on=()=>true;
 const b=parts[".mk-ball"],ev=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,pointerType:"touch",preventDefault(){}});
 b.listeners.pointerdown(ev(15,15));b.listeners.pointermove(ev(130,100));b.listeners.pointerup(ev(130,100));
 assert.equal(stored,"dock");assert.equal(root.hidden,true);assert.equal(changes,1);
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));
 assert.equal(fab.nodes.at(-1).hidden,false,"znak pojawia się po skończeniu doku");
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
