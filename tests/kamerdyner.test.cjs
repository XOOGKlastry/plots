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
 for(const src of ["kamerdyner-model.js?v=1","kamerdyner.js?v=1","kamerdyner.css?v=1","mapapolski/asystent-parser.js"]){assert.ok(html.includes(src));assert.ok(sw.includes(src));}
 assert.ok(read("mapapolski/index.html").includes("wstep.js?v=4"));assert.ok(sw.includes("mapapolski/wstep.js?v=4"));
 assert.ok(read("opowiesci.js").includes("catalog: () => STORIES.map"));assert.ok(read("side-modules.js").includes("opowiesci.js?v=55"));
});
test("kamerdyner: realny handler wyboru warstwy, schowanie i ponowne otwarcie bez zmiany warstw",async()=>{
 const fs=require("node:fs"),vm=require("node:vm");
 class E {
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.nodes=[];this.attrs={};this.style={setProperty(){}};this.classList={contains:()=>false,add(){},remove(){}};this.hidden=false;this.checked=false;this.textContent="";}
  append(...x){this.nodes.push(...x)} before(x){this.beforeEl=x} replaceChildren(...x){this.nodes=x} setAttribute(k,v){this.attrs[k]=v} addEventListener(){} focus(){} querySelector(){return null} getBoundingClientRect(){return {width:50,height:50,left:0,top:0}} contains(){return false}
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
 const w={KamerdynerModel:M,PLOTS:app,Motion:{on:()=>false}};
 vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../docs/kamerdyner.js"),"utf8"),{window:w,document:doc,localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v},sessionStorage:{getItem:()=>true},MutationObserver:class{observe(){}},addEventListener(){},matchMedia:()=>({matches:false}),Event,innerHeight:800,innerWidth:1000,URL});
 assert.equal(w.Kamerdyner.show("Włącz zagrożenie powodziowe"),true);
 assert.equal(cb.checked,false,"nie zmienia mapy, zanim użytkownik wybierze wynik");
 const action=parts[".mk-result"].nodes.find(n=>n.tagName==="BUTTON");assert.ok(action);await action.onclick();assert.equal(cb.checked,true);assert.equal(changes,1);assert.match(toasts[0],/Zagrożenie powodziowe/);
 w.Kamerdyner.show();parts["[data-mk-dock]"].onclick();assert.equal(root.hidden,true);assert.equal(stored,"dock");assert.equal(cb.checked,true);
 basemaps.beforeEl.onclick();assert.equal(root.hidden,false);assert.equal(parts[".mk-panel"].hidden,false);assert.equal(stored,"show");assert.equal(changes,1);
});
