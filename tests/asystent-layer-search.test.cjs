const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),M=require("../docs/kamerdyner-model.js"),A=require("../docs/mapapolski/asystent-parser.js"),G=require("../docs/gminy-model.js");
const read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8");
// Read the actual catalogue initializers, stopping before any map mounting or
// network I/O. A new named layer automatically enters this regression test.
function catalogue(){
 const w={PLOTS:{map:{on(){}},esc:String,store:{get:(k,d)=>d}},Icons:{svg:()=>""}},ctx=vm.createContext({window:w,document:{},URL,location:{href:"https://example.test/"},fetch:()=>new Promise(()=>{})});
 vm.runInContext(read("warstwy-miejsca.js"),ctx);
 const extra=read("extra-layers.js");vm.runInContext(extra.slice(0,extra.indexOf("/* ---------- engine ---------- */"))+"})();",ctx);
 const rows=(entries,prefix,group)=>Array.from(entries,x=>({id:prefix+x.id,label:x.label,keywords:x.kw||x.label,sub:x.desc||x.description,group:x.box||group}));
 let list=rows(w.ExtraLayers.LAYERS,"x-","Warstwy");
 for(const [file,cut,name,prefix,group] of [["terrain.js",'const panel = document.getElementById("terrainLayers")',"LAYERS","terr-","Teren"],["energy.js",'const panel = document.getElementById("energyLayers")',"LAYERS","en-","Energetyka"],["planning.js",'const panel = document.getElementById("planningLayers")',"services","plan-","Planowanie"],["zasoby.js","/* Indicator of the","GROUPS","zas-","Zasoby"]]){
   const src=read(file);assert.ok(src.includes(cut),file);vm.runInContext(src.slice(0,src.indexOf(cut))+"window._layers="+name+";})();",ctx);list.push(...rows(w._layers,prefix,group));
 }
 const config=JSON.parse(read("data/surroundings.json"));
 list.push(...config.networks.map(n=>({id:"poi:"+n.id,label:n.label,keywords:n.id.replaceAll("_"," "),sub:"Punkty usługowe na mapie",group:config.categories.find(c=>c.id===n.cat)?.label||"Usługi i miejsca"})));
 // Static rows are defined in the actual portal HTML / JS templates.
 for(const file of ["index.html","layer-ui.js","surroundings.js"]){
   for(const hit of read(file).matchAll(/class="layer-entry(?: layer-sub)?" data-keywords="([^"]*)"[^>]*><label class="sw"><input ([^>]+)\/><span><\/span><div>([^<]+)<small>([^<]*)<\/small>/g)){
     const id=hit[2].match(/id="([^"]+)"/)?.[1];if(id&&!id.includes("$")&&!list.some(x=>x.id===id))list.push({id,label:hit[3],keywords:hit[1],sub:hit[4]});
   }
 }
 return list;
}
const catalog=catalogue();
test("każda nazwana warstwa i sieć usług odnajduje się po pełnej, własnej nazwie",()=>{
 assert.ok(catalog.length>=180);
 for(const l of catalog){
   const q="Pokaż "+l.label,ranked=M.rankLayers(q,catalog);
   assert.equal(ranked[0]?.label,l.label,l.id+" "+l.label);
   const routed=M.catalogueIntent(M.parse("Włącz warstwę "+l.label),catalog);
   assert.equal(routed.kind,"layer",l.id+" "+l.label);
 }
 console.log("Sprawdzono rzeczywistych pozycji katalogu:",catalog.length);
});
test("potoczne hasła, odmiany, literówki, źródła i rozróżnienie opowieści/statystyki",()=>{
 const cases=[
 ["pokaż kopalnie","x-kopalnie"],["kopalnia","x-kopalnie"],["koplanie","x-kopalnie"],["huty","x-kopalnie"],
 ["YouTube","x-yt-legendy"],["YT","x-yt-legendy"],["you tube","x-yt-legendy"],["legendy youtube","x-yt-legendy"],["ciekawostki drogowe","x-yt-drogi"],
 ["muzeum","poi:muzeum"],["muzea","x-muzea"],["wieże ciśnień","x-wieze"],["Pokaż trasy kolejowe","x-kolej"],["lodowiska","x-hokej"],["MPZP","plan-mpzp"],["GPZ","en-wn"],["Biedronka","poi:biedronka"],["żabka","poi:zabka"]
 ];
 for(const [q,id] of cases){
   const result=M.layerMatches(q,catalog);assert.equal(result[0]?.item.id,id,q);assert.equal(M.catalogueIntent(M.parse(q),catalog).kind,"layer",q);
 }
 assert.equal(M.catalogueIntent(M.parse("opowiedz o kopalniach"),catalog).kind,"story");
 assert.equal(M.catalogueIntent(M.parse("Tychy ludność"),catalog).kind,"value");
 assert.equal(M.catalogueIntent(M.parse("ludność"),catalog).kind,"value");
 assert.equal(M.catalogueIntent(M.parse("Pokaż wykres ludności"),catalog).kind,"chart");
 assert.equal(M.layerMatches("pokaż nierealny temat",catalog).length,0);
 assert.equal(M.layerMatches("kopal",catalog,{prefix:true})[0].item.id,"x-kopalnie");
});
test("rzeczywisty formularz: kopalnie, YouTube, wybór właściwego przełącznika, miasto i kontekst",async()=>{
 class E{constructor(tag="div"){this.tagName=tag.toUpperCase();this.nodes=[];this.dataset={};this.style={setProperty(){}};this.classList={contains:()=>false,add(){},remove(){}};this.hidden=false;this.checked=false;this.textContent="";this.listeners={};this.value="";}get childElementCount(){return this.nodes.length;}append(...x){this.nodes.push(...x)}before(x){this.beforeEl=x;}replaceChildren(...x){this.nodes=x;}setAttribute(){}addEventListener(k,f){this.listeners[k]=f;}focus(){}scrollIntoView(){}querySelector(s){return this.parts?.[s]||null;}getBoundingClientRect(){return {width:50,height:50,left:0,top:0};}contains(){return false;}}
 const parts=Object.fromEntries([".mk-ball",".mk-panel",".mk-result",".mk-samples","input","[data-mk-close]","[data-mk-dock]",".mk-examples",".mk-content","form",".mk-context",".mk-question","[data-mk-reset]",".mk-typeahead"].map(x=>[x,new E()]));parts[".mk-context"].parts={span:new E("span")};
 const root=new E("section");root.parts=parts;const fab=new E("button"),lp=new E(),basemaps=new E(),body=new E();body.className="";
 let changes=[],nav=[],opened=0,sel=null,master=new E("input");master.id="poiAll";master.dispatchEvent=()=>changes.push("poiAll");
 const real=catalog.filter(x=>!x.id.startsWith("poi:")),rows=real.map(l=>{const row=new E(),cb=new E("input"),name=new E();cb.id=l.id;cb.dispatchEvent=e=>{assert.equal(e.type,"change");changes.push(cb.id);};name.childNodes=[{nodeType:3,textContent:l.label}];name.textContent=l.label;name.parts={small:{textContent:l.sub||""}};row.dataset.keywords=l.keywords;row.querySelector=s=>s.includes("checkbox")?cb:name;row.closest=()=>null;return row;});
 const poi=catalog.filter(x=>x.id.startsWith("poi:")).map(l=>{const cb=new E("input"),row=new E();cb.dataset.net=l.id.slice(4);cb.dispatchEvent=e=>{assert.equal(e.type,"change");changes.push(l.id);};cb.closest=()=>row;row.parts={".ios-tx":{textContent:l.label}};row.closest=()=>null;return cb;});
 const w={KamerdynerModel:M,Asystent:A,AsystentRuch:require("../docs/asystent-ruch.js"),PLOTS:{closeLayers(){},openLayers(){opened++;}},Motion:{on:()=>false},GminyModel:G,PLOTS_GMINY:{all:async()=>require("../docs/data/gminy.json").gminy,current:()=>sel,select:async(k,fly)=>{sel=k;nav.push(k);}},GusClient:{seed:async()=>{},ready:async()=>{},energy:async()=>{}},Opowiesci:{catalog:()=>[]}};
 const doc={body,querySelector:s=>({"#layersFab":fab,"#layerPanel":lp,"#basemaps":basemaps,"#poiAll":master}[s]||null),querySelectorAll:s=>s.includes("layer-entry")?rows:s.includes("poiCats")?poi:[],createElement:t=>t==="section"?root:new E(t),addEventListener(){}};
 vm.runInNewContext(read("kamerdyner.js"),{window:w,document:doc,localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>true},MutationObserver:class{observe(){}},addEventListener(){},matchMedia:()=>({matches:false}),Event,innerHeight:800,innerWidth:1000,URL,performance:{now:()=>1000},setTimeout:f=>{f();return 1;}});
 const result=parts[".mk-result"],flat=e=>[e.textContent,...e.nodes.flatMap(flat)].join(" ");
 const query=async(q)=>{w.AsystentMapy.show();parts.input.value=q;parts.form.onsubmit({preventDefault(){}});for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
 await query("pokaż kopalnie");assert.match(flat(result),/Kopalnie i huty/);assert.match(flat(result.nodes.find(n=>n.tagName==="BUTTON")),/Kopalnie i huty/);await result.nodes.find(n=>n.tagName==="BUTTON").onclick();assert.deepEqual(changes,["x-kopalnie"]);
 await query("YouTube");assert.match(flat(result.nodes.find(n=>n.tagName==="BUTTON")),/Legendy polskiego YouTube/);await result.nodes.find(n=>n.tagName==="BUTTON").onclick();assert.deepEqual(changes,["x-kopalnie","x-yt-legendy"]);
 await query("Biedronka");assert.match(flat(result.nodes.find(n=>n.tagName==="BUTTON")),/Biedronka/);await result.nodes.find(n=>n.tagName==="BUTTON").onclick();assert.deepEqual(changes,["x-kopalnie","x-yt-legendy","poiAll","poi:biedronka"]);assert.equal(opened,3);
 await query("Kraków");assert.deepEqual(nav,["1261011"]);await query("ludność");assert.match(flat(result),/Mieszkańcy/);
 await query("kopalnie");assert.match(flat(result),/Kopalnie i huty/);assert.equal(nav.length,1);
});
