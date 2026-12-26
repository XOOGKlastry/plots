const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8"),src=read("opowiesci-punkty.js");
const esc=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;").replaceAll(">","&gt;");
const point=(c,l,q={})=>({geometry:{type:"Point",coordinates:c},properties:{l,t:"<b>"+l+"</b><br>Opis miejsca",...q}});
function fixture({mobile=true}={}){
 class E{
  constructor(tag){this.tagName=tag;this.children=[];this.parts={};this.events={};this.style={setProperty(){}};this.classList={add(){},remove(){}};this.open=false;this.attrs={};this.hidden=false;}
  set innerHTML(t){this.html=t;this.textContent=t.replace(/<[^>]*>/g,"");this.parts={}} get innerHTML(){return this.html||""}
  querySelector(k){if(k===".op-place-photo img"&&!this.html?.includes('class="op-place-photo"'))return null;return this.parts[k]??=new E("button")}
  setAttribute(k,v){this.attrs[k]=v} addEventListener(k,f){this.events[k]=f} append(...e){this.children.push(...e)}
  showModal(){this.open=true} close(){this.open=false;this.events.close?.()} remove(){this.removed=true}
 }
 const body=new E("body"),head=new E("head"),calls=[],history={};let f=[],queried=[];
 const story={id:"wiezewody",title:"Wieże pełne wody",color:"#257bad",steps:[{title:"Forteca nad Odrą"},{title:"Inne miejsce"}]}, state={story,idx:0};
 const app={isMobile:()=>mobile,clearPlace:()=>calls.push(["clear"]),markPoint:c=>calls.push(["mark",Array.from(c)]),framePoint:(...x)=>calls.push(["frame",...x]),frame:(b,z)=>calls.push(["box",Array.from(b),z]),showGmina:()=>{throw new Error("nie otwieraj profilu gminy");}};
 const map={getLayer:x=>x==="op-v-k",queryRenderedFeatures:(bbox,opts)=>{queried=opts.layers;return f},project:c=>({x:c[0],y:c[1]}),stop:()=>calls.push(["stop"]),jumpTo:x=>calls.push(["flat",x.pitch,x.bearing]),style:{_loaded:true},src:{},on:(k,f)=>calls.push(["on",k]),off:(k,f)=>calls.push(["off",k]),getSource:k=>map.src[k],addSource:(k,v)=>map.src[k]=v,removeSource:k=>delete map.src[k],addLayer(){},removeLayer(){}};
 const document={body,head,createElement:t=>new E(t)},window={MunicipalityContext:{ready:async()=>{},local:()=> "0264011"},PLOTS_GMINY:{setContext:async k=>calls.push(["context",k])},GminaWiki:{loadPhotos(){throw Error("zabroniona galeria gminy")}},UIHistory:{open:(k,f)=>history[k]=f,dismiss:k=>delete history[k]}};
 vm.runInNewContext(src,{window,document,setTimeout:f=>f(),cancelAnimationFrame(){},requestAnimationFrame:()=>1});
 const ctl=window.OPOWIESCI_PUNKTY({app,map,esc,ic:x=>"<svg class=\"ic\" aria-label=\""+x+"\"></svg>",calm:()=>true,wszystkie:()=>[story],stan:()=>state,idz:i=>calls.push(["step",i]),otworz:(id,i,kino)=>calls.push(kino?["return",id,i,"kino"]:["return",id,i]),wyjdz:()=>{calls.push(["leave"]);state.story=null;ctl.zamknij()},blisko:()=>null});
 return {map,ctl,body,calls,history,state,story,features:v=>f=v,layers:()=>Array.from(queried),last:()=>body.children.at(-1),button:(selector,i)=>({target:{closest:s=>s===selector?{dataset:{opM:String(i)}}:null}})};
}
test("okrąg op-v-k na mapie otwiera kartę nad opowieścią; przycisk prowadzi w dokładny punkt i wraca do kroku",async()=>{
 const x=fixture(),c=[17.05783,51.10466];assert.match(read("opowiesci-czternaste.js"),/\[17\.05783, 51\.10466, "Na Grobli"\]/);
 x.story.steps.push({title:"To samo miejsce",k:{x:[[...c,"Na Grobli"]]}});x.story.steps.push({title:"Inny obiekt obok",k:{x:[[...c,"Inny obiekt"]]}});x.features([point(c,"Na Grobli")]);
 assert.equal(x.ctl.klik({point:{x:c[0],y:c[1]}}),true);assert.deepEqual(x.layers(),["op-v-k"]);
 const d=x.last();assert.equal(d.tagName,"dialog");assert.equal(d.open,true);assert.match(d.html,/Na Grobli/);assert.match(d.html,/Zobacz na mapie/);assert.doesNotMatch(d.html,/<img|zdjęcie z gminy/i);assert.equal(d.querySelector(".op-place-related").children.length,1);assert.match(d.querySelector(".op-place-related").children[0].html,/To samo miejsce/);
 await d.querySelector("[data-op-tam]").onclick();
 assert.equal(d.removed,true);assert.equal(x.ctl.otwarty(),false);
 assert.deepEqual(x.calls.slice(0,6),[["leave"],["clear"],["stop"],["flat",0,0],["mark",c],["frame",...c,16]]);
 assert.deepEqual(x.calls.at(-1),["context","0264011"]);
 const p=x.last();assert.match(p.html,/Wróć do opowieści/);assert.match(p.html,/Na Grobli/);
 p.querySelector(".op-wr").onclick();assert.deepEqual(x.calls.at(-1),["return","wiezewody",0]);assert.equal(p.removed,true);
});
test("dolny pasek wybiera właściwy obiekt, bez dublowania po samej nazwie i zdjęć miasta",async()=>{
 const x=fixture({mobile:false}),a=point([19,50],"Wieża"),b=point([19.1,50.1],"Wieża");
 const html=x.ctl.akcje([a,b,a]);assert.equal((html.match(/data-op-m="/g)||[]).length,2);assert.match(html,/map-pin/);assert.doesNotMatch(html,/image/);
 assert.equal(x.ctl.wKarcie(x.button("[data-op-m]",1)),true);const d=x.last();assert.match(d.html,/Wieża/);assert.doesNotMatch(d.html,/<img/);
 await d.querySelector("[data-op-tam]").onclick();assert.deepEqual(x.calls.find(c=>c[0]==="mark"),["mark",[19.1,50.1]]);
});
test("zdjęcie wyłącznie z przypisania obiektu, dane bez licencji i bz nie wyświetlają zdjęć",()=>{
 const x=fixture();const show=q=>{x.features([point([19,50],"Zamek",q)]);x.ctl.klik({point:{x:19,y:50}});return x.last()};
 assert.doesNotMatch(show({it:"miasto.jpg"}).html,/<img/);
 assert.doesNotMatch(show({it:"zamek.jpg",ia:"Autor",il:"CC BY-SA 4.0",bz:true}).html,/<img/);
 const d=show({it:"zamek.jpg",ia:"Autor",il:"CC BY-SA 4.0"});assert.match(d.html,/zamek.jpg/);assert.match(d.html,/CC BY-SA 4.0/);
 d.events.cancel({preventDefault(){}});assert.equal(d.removed,true);assert.equal(x.ctl.otwarty(),false);
});
test("krok z jednym miejscem ma bezpośrednią nawigację, tło nie zastępuje obiektu; przy zmianie kroku stare dane znikają",async()=>{
 const x=fixture(),f=point([18.99,50.12],"Tychy"),background=point([19,50],"",{n:"Tło"});
 const html=x.ctl.akcje([f,background]);assert.match(html,/data-op-mapa/);assert.doesNotMatch(html,/Tło/);
 x.ctl.akcje([]);assert.equal(x.ctl.wKarcie(x.button("[data-op-m]",0)),true);assert.equal(x.ctl.otwarty(),false);
 x.ctl.akcje([f]);assert.equal(x.ctl.wKarcie(x.button("[data-op-mapa]")),true);await new Promise(r=>setImmediate(r));assert.deepEqual(x.calls.find(y=>y[0]==="mark"),["mark",[18.99,50.12]]);
 const s=read("opowiesci.js");assert.match(s,/punktyGotowe = false;[\s\S]*?punkty\.akcje\(\[\]\)/);assert.match(s,/if \(!story \|\| !punktyGotowe\) return;/);assert.doesNotMatch(src,/GminaWiki\.loadPhotos|maplibregl\.Popup/);
});
test("z kina na mapę: jedno miejsce prowadzi w punkt, wiele idzie na mapę razem z czytelnikiem, powrót otwiera kino",async()=>{
 const x=fixture();x.state.kino=true;x.ctl.akcje([point([19,50],"A"),point([20,51],"B"),{geometry:{type:"LineString",coordinates:[[18.5,50.2],[19.5,50.4]]},properties:{}}]);
 await x.ctl.naWidok();assert.equal(x.map.src["op-tam"].data.features.length,3);assert.deepEqual(x.calls.find(c=>c[0]==="box"),["box",[18.5,50,20,51],16]);assert.ok(!x.calls.some(c=>c[0]==="mark"));
 const p=x.last();assert.match(p.html,/Forteca nad Odrą/);p.querySelector(".op-wr").onclick();assert.equal(x.map.src["op-tam"],undefined);assert.ok(x.calls.some(c=>c[0]==="off"));assert.deepEqual(x.calls.at(-1),["return","wiezewody",0,"kino"]);
 const y=fixture();y.ctl.akcje([point([19,50],"A")]);await y.ctl.naWidok();assert.deepEqual(y.calls.find(c=>c[0]==="mark"),["mark",[19,50]]);assert.equal(y.map.src["op-tam"],undefined);
 const z=fixture();z.ctl.akcje([]);await z.ctl.naWidok();assert.match(z.last().html,/Wróć do opowieści/);assert.ok(!z.calls.some(c=>c[0]==="box"));
});
