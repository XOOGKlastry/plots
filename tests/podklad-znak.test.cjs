const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const docs=path.join(__dirname,"..","docs"),read=n=>fs.readFileSync(path.join(docs,n),"utf8"),json=n=>JSON.parse(read(n));
const db={coverage:json("data/opowiesci/stare_zasieg.json"),index:json("data/stare/p/index.json"),series:json("data/stare/index.json")};
function fixture(ortofoto){
  let box,images=[],attrs={},style,nodes=0;
  const mak=()=>({dataset:{},hidden:true,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},classList:{add(){},remove(){}},querySelector(){return images.at(-1)},set innerHTML(x){this.html=x;let a={setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]}};images.push(a)}});
  let window=ortofoto?{PLOTS_ORTOFOTO_ROCZNIK:ortofoto}:{};
  vm.runInNewContext(read("podklad-znak.js"),{window,AbortController,document:{createElement:()=>mak(),head:{append:x=>style=x},body:{append:x=>{box=x;nodes++}}},fetch:async u=>({ok:true,json:async()=>json(u)})});
  return {api:window.PLOTS_PODKLAD_ZNAK,box:()=>box,attrs,nodes:()=>nodes};
}
test("źródło i data zależą od wydania, nie kraju na mapie; USA 1945 ma 48, 1965 ma 50 gwiazd",()=>{
 const a=fixture().api;
 for(const [key,year,flag,source] of [["ros84_1914","1914","ru","Rosja carska"],["ussr50_1942","1942","ussr","ZSRR"],["ams50_1965","1965","us50","USA · AMS"],["ams100_1945","1945","us48","USA · AMS"],["wig100_1933","1933","pl","Polska · WIG"],["kuk75_1914","1914","ah","Austro-Węgry"],["gr100_1944","1944","","III Rzesza"]]){
  const d=a.resolve(key,{},null,db);assert.equal(d.year,year,key);assert.equal(d.flag,flag,key);assert.equal(d.source,source,key);
 }
 assert.equal((a.svgFor(a.resolve("ams50_1965",{},null,db)).match(/<polygon/g)||[]).length,50);
 assert.equal((a.svgFor(a.resolve("ams100_1945",{},null,db)).match(/<polygon/g)||[]).length,48);
 assert.equal(a.resolve("wig100_1942",{},null,db).flag,"","nie przypisujemy automatycznie flagi PL przedrukowi");
 assert.equal(a.resolve("wiel_1736",{},null,db).flag,"","Austria-Węgry nie istniały w 1736");
 assert.equal(a.resolve("plan1805",{image:true,year:1805},null,db).flag,"pr");
});
test("mozaika bierze rzeczywistą datę z pokrycia środka, a nie nominalną; brak pokrycia nie kłamie",()=>{
 const a=fixture().api,center=(x,y)=>[(x+.5)/8192*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/8192)))*180/Math.PI];
 const [y,spans]=Object.entries(db.coverage.zmtb_1885)[0],[x,_,rok]=spans[0];
 assert.notEqual(rok,1885);const d=a.resolve("zmtb_1885",{},center(x,+y),db);assert.equal(d.year,String(rok));assert.equal(d.flag,"pr");
 assert.equal(a.resolve("zmtb_1885",{},[23,54],db),null);
 assert.equal(a.resolve("plwig100_1935",{},null,db).year,"1928–1939");
 assert.equal(a.resolve("wig_1933",{},null,db).year,"1930–1939");
 assert.equal(a.resolve("wig_1935",{},null,db).year,"");
 assert.equal(a.resolve("p:ams50_1965",{},[23,54],db),null);
});
test("kartusz 14: prawdziwy kafel z Geoportalu, archiwalna data WMS, współczesna bez wymyślonego roku",()=>{
 const a=fixture().api, pt=[19.185,51.08], d=a.resolve("gp-orto"); assert.equal(d.year,"");assert.equal(d.kind,"photo");
 const s=a.svgFor(d);assert.match(s,/Z LOTU<\/text>/);assert.match(s,/PTAKA<\/text>/);assert.match(s,/STAN SERWISU/);assert.match(s,new RegExp(String(new Date().getFullYear())));assert.doesNotMatch(s,/aktualne|ORTO<\/text>/);
 assert.match(s,/<image class="podklad-foto-img"/);assert.match(s,/clip-path="url\(#podklad-foto-clip\)"/);assert.match(s,/filter="url\(#podklad-foto-czern\)"/);
 const url=new URL(a.thumbnail(pt,16,""));assert.equal(url.hostname,"mapy.geoportal.gov.pl");assert.equal(url.searchParams.get("TILECOL"),"36260");assert.equal(url.searchParams.get("TILEROW"),"21916");
 const hist=a.resolve("orto:2018");assert.equal(hist.year,"2018");const t=new URL(a.thumbnail(pt,16,hist.year));assert.equal(t.searchParams.get("TIME"),"2018-01-01/2018-12-31");assert.ok(t.pathname.includes("StandardResolutionTime"));
 assert.equal(a.thumbnail([130,52],16,""),"");
});
test("jedna instancja: podkład główny, stare mapy, porównanie, opowieść i animacja bez pomieszania",async()=>{
 const f=fixture(),a=f.api;a.camera({lng:19.185,lat:51.08},16);a.base("gp-orto");assert.equal(f.box().dataset.kind,"photo");assert.ok(!f.box().hidden);assert.equal(f.box().dataset.mode,"toolbar");assert.doesNotMatch(f.box().html,/<image/);assert.match(f.box().html,/Z lotu ptaka/);
 a.history("p:ros84_1914",{year:1914});await new Promise(r=>setImmediate(r));assert.equal(f.box().dataset.kind,"map");assert.match(f.box()["aria-label"],/1914/);
 a.history("__compare");assert.equal(f.box().hidden,true);a.history(null);assert.equal(f.box().dataset.kind,"photo");
 a.enter();assert.equal(f.box().hidden,true);a.story("orto:2018");assert.match(f.box()["aria-label"],/2018/);assert.ok(f.attrs.href.includes("TIME=2018"));
 a.simulation("plan1805",{image:true,year:1805});assert.equal(f.box().dataset.kind,"map");assert.match(f.box()["aria-label"],/1805/);
 a.simulation(null);assert.equal(f.box().dataset.kind,"photo");assert.match(f.box()["aria-label"],/2018/);
 a.story(null);assert.ok(f.box().hidden);a.leave();assert.equal(f.box().dataset.kind,"photo");assert.match(f.box()["aria-label"],/rok nalotu nieustalony/);
 a.base("map");assert.ok(f.box().hidden);assert.equal(f.nodes(),1);
});
test("moduł ładowany przed mapą, obie ścieżki podkładów i wejście/wyjście opowieści podłączone",()=>{
 const html=read("index.html");assert.ok(html.indexOf("podklad-znak.js?v=13")<html.indexOf("app.js"));assert.match(read("sw.js"),/podklad-znak.js\?v=\d+/);
 assert.match(read("app.js"),/PLOTS_PODKLAD_ZNAK\?\.base/);assert.match(read("extra-layers.js"),/PLOTS_PODKLAD_ZNAK\?\.history/);
 const o=read("opowiesci.js");for(const v of ["story","enter","leave"])assert.ok(o.includes("PLOTS_PODKLAD_ZNAK?."+v+"("),v);
});

test("rocznik aktualnego zdjęcia nie zmienia źródła na archiwalny WMS; stare odpowiedzi ignorowane",async()=>{
 const pending=[];
 const api={tile(p){return {z:p.z,col:Math.floor(p.lng*100),row:1,i:1,j:1}},getCurrent(p,{signal}){return new Promise(resolve=>pending.push({resolve,signal,p}))},
 getArchive(){return Promise.resolve({status:"coverage",year:null,years:[2012,2018]})}};
 const f=fixture(api),a=f.api;a.base("gp-orto");a.camera({lng:19.1,lat:51.08},16);assert.equal(pending.length,1);
 a.camera({lng:19.2,lat:51.08},16);assert.equal(pending.length,2);assert.equal(pending[0].signal.aborted,true);
 pending[0].resolve({status:"confirmed",year:2013,years:[2013]});await new Promise(r=>setImmediate(r));assert.doesNotMatch(f.box().html,/2013/);
 pending[1].resolve({status:"probable",year:2025,years:[2018,2025]});await new Promise(r=>setImmediate(r));assert.match(f.box().html,/≈2025/);assert.match(f.box().html,/Szac. nalot/);assert.doesNotMatch(f.box().html,/<image/);
 a.enter();a.story("orto:2018",{point:[19.1,51.08]});await new Promise(r=>setImmediate(r));assert.match(f.box().html,/2018/);assert.match(f.box().html,/WYBRANY ROK/);assert.match(f.attrs.href,/TIME=2018/);
 a.leave();
});

test("gdy nie da się ustalić daty piksela, pokazujemy udokumentowany najnowszy arkusz, a nie fałszywy rok nalotu",()=>{
 const a=fixture().api, d={...a.resolve("orto"),status:"ambiguous",years:[1996,2018,2025]};
 assert.match(a.svgFor(d),/2025/);assert.match(a.svgFor(d),/ARKUSZE DO/);assert.doesNotMatch(a.svgFor(d),/STAN SERWISU/);
});


test("tryb opowieści: aktywny selektor nie znika na zwykłej mapie, działa klawiaturą i myszą, stan źródła się nie miesza",()=>{
  const f=fixture(),a=f.api,clicked=[];
  a.base("gp-orto");assert.equal(f.box().dataset.mode,"toolbar");
  a.enter();a.picker({label:"Dziś",controls:"op-podklady",open:false,toggle:()=>clicked.push(1)});
  const b=f.box();assert.equal(b.dataset.mode,"story");assert.equal(b.dataset.kind,"selector");assert.equal(b.role,"button");assert.equal(b["aria-expanded"],"false");assert.equal(b["aria-controls"],"op-podklady");assert.match(b.html,/Dziś/);
  const event={preventDefault(){},stopPropagation(){}};
  b.onclick(event);b.onkeydown({...event,key:" "});b.onkeydown({...event,key:"Escape"});assert.equal(clicked.length,2);
  a.story("orto:2018",{point:[19.1,51.08]});assert.equal(b.dataset.kind,"photo");assert.match(b.html,/Z LOTU/);assert.equal(b.role,"button");assert.match(f.attrs.href,/TIME=2018/);
  a.picker({label:"Lot 2018",controls:"op-podklady",open:true,toggle:()=>clicked.push(1)});assert.equal(b["aria-expanded"],"true");
  a.simulation("plan1805",{image:true,year:1805});assert.equal(b.dataset.kind,"map");assert.match(b.html,/1805/);assert.equal(b.role,"button");
  a.picker(null);assert.equal(b.role,"img");assert.equal(b["aria-expanded"],undefined);
  a.leave();assert.equal(b.dataset.mode,"toolbar");assert.equal(b.role,"img");assert.equal(b.dataset.picker,"0");b.onclick(event);assert.equal(clicked.length,2);
});
test("belka przylega do lewej krawędzi Mapa, nie zajmuje miejsca przełącznika ani przycisku panelu",()=>{
 const a=fixture().api,box=(left,top,width,height)=>({left,right:left+width,top,bottom:top+height,width,height});
 const pos=a.toolbarLayout(box(200,80,44,44),[box(14,80,44,44),box(14,14,332,51)],360);
 assert.equal(pos.top,80);assert.equal(pos.height,44);assert.equal(pos.right,166);assert.equal(360-pos.right-pos.width,58+6);assert.ok(pos.width>=82);
 const narrow=a.toolbarLayout(box(133,80,44,44),[box(14,80,44,44)],280);assert.equal(narrow.top,80);assert.ok(narrow.width>=52&&narrow.width<=280);
 const photo=a.toolbarFor(a.resolve("gp-orto"));assert.match(photo,/Z lotu ptaka/);assert.match(photo,/Stan serwisu/);assert.doesNotMatch(photo,/<image|Z LOTU/);
 const m=a.toolbarFor(a.resolve("wig100_1933",{},null,db));assert.match(m,/1933/);assert.match(m,/Polska · WIG/);assert.doesNotMatch(m,/podklad-wax/);
});

test("znak archiwalny III Rzeszy tylko dla rozpoznanego wydania niemieckiego; nie jest flagą",()=>{
 const a=fixture().api;
 for(const key of ["gr100_1936","gr100_1944","gr100_1945","kdr100_1943","bsk25_1943","rmtb_1940"]){
  const d=a.resolve(key,{},null,db);assert.equal(d.source,"III Rzesza",key);assert.equal(d.flag,"",key);assert.equal(d.mark,"reich-archive",key);
  assert.match(a.svgFor(d),/class="reich-archive"/);assert.match(a.toolbarFor(d),/III Rzesza/);assert.match(a.toolbarFor(d),/class="reich-archive"/);
 }
 for(const key of ["gr100_1921","mtb_1883","mtb_1914","wig100_1942","ams100_1945","zmtb_1940","gm200_1939"]){
  const d=a.resolve(key,{},null,db);assert.notEqual(d?.mark,"reich-archive",key);if(d)assert.doesNotMatch(a.svgFor(d),/reich-archive/);
 }
 const [y,spans]=Object.entries(db.coverage.zmtb_1940)[0],[x,_,rok]=spans[0];
 const pt=[(x+.5)/8192*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(+y+.5)/8192)))*180/Math.PI];
 const mosaic=a.resolve("zmtb_1940",{},pt,db);assert.equal(mosaic.year,String(rok));assert.equal(mosaic.mark,"reich-archive");
});
