const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const model=require("../docs/place-compare.js");
const surroundings=require("../docs/surroundings-model.js");
const read=f=>fs.readFileSync(path.join(__dirname,"../docs",f),"utf8");
test("comparison uses actual published RCN g1 cells and same resolution",()=>{
 const config=JSON.parse(read("data/surroundings.json")).price;
 const bin=fs.readFileSync(path.join(__dirname,"../docs/data/otoczenie/price/g1.bin"));
 const cells=surroundings.parsePrices(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),config.grids.g1,config.origin,config.min_n);
 assert.equal(cells.length,config.grids.g1.cells_shown);
 const a=cells[0], b=cells.find(c=>c.median!==a.median);
 for(const c of [a,b])assert.deepEqual(model.priceCell(cells,{lon:c.x+c.dx/2,lat:c.y+c.dy/2}),c);
 assert.equal(model.priceCell(cells,{lon:-10,lat:10}),null);
 assert.ok(a.count>=5 && b.count>=5);
 assert.equal(model.priceCell([{x:1,y:1,dx:1,dy:1}],{lon:2,lat:1.5}),null);
});
const W=Object.fromEntries(model.metrics.flatMap(g=>g.rows).map(r=>[r.id,r]));
test("missing never becomes zero and never wins",()=>{
 assert.equal(model.number(null),null);assert.equal(model.number(NaN),null);assert.equal(model.number(0),0);
 assert.equal(model.lepsze(W.price,null,9000),"");assert.equal(model.lepsze(W.price,12000,9000),"b");assert.equal(model.lepsze(W.green,40,20),"a");
 assert.equal(model.lepsze(W.l1000,10,20),"","liczba mieszkańców nie jest ani lepsza, ani gorsza");
 assert.equal(model.lepsze(W.sklep,{m:100},{daleko:1}),"a");assert.equal(model.lepsze(W.sklep,{m:600},{m:680}),"","minuta różnicy to nie przewaga");
 assert.equal(model.samePoint({lat:50.1,lon:19},{lat:50.100001,lon:19}),true);assert.equal(model.samePoint({lat:50.1,lon:19},{lat:50.2,lon:19}),false);
});
test("flood result distinguishes unavailable from outside the mapped scenarios",()=>{
 assert.equal(model.floodText({ok:false}),null);
 assert.equal(model.floodText({ok:true,rp:0,wal:false}),"Poza mapami zagrożenia");
 assert.equal(model.floodText({ok:true,rp:0,wal:true}),"Tylko po przerwaniu wału");
 assert.equal(model.floodText({ok:true,rp:500}),"Woda może tu sięgnąć raz na 500 lat");
});
test("one-sentence summary names only clear differences, each at the right place",()=>{
 const z=model.wnioski({sklep:{m:200},szkola:{m:300},price:12000,green:20,pm25:15},{sklep:{m:2400},szkola:{m:320},price:9000,green:45,pm25:15.2});
 assert.equal(z.a,"Bliżej do sklepu.");assert.equal(z.b,"Więcej zieleni, tańsze mieszkania.");
 assert.deepEqual(model.wnioski({sklep:{m:200}},{sklep:{m:260}}),{a:"",b:""});assert.deepEqual(model.wnioski({},{}),{a:"",b:""});
});
test("strange indicators are gone and every row is in plain words",()=>{
 const ids=Object.keys(W);for(const k of ["bap","egms","other","count"])assert.ok(!ids.includes(k),k);assert.ok(ids.length>=28);
 for(const r of Object.values(W)){assert.ok(!/[—]|MZP|RCN|benzo/i.test(r.label),r.label);if(r.sieci)assert.ok(r.do);}
 const siec=JSON.parse(read("data/surroundings.json")).networks.map(n=>n.id);for(const r of Object.values(W))for(const k of r.sieci||[])assert.ok(siec.includes(k),k);
 assert.equal(model.nazwa("SZKOŁA PODSTAWOWA NR 1 IM. KOMISJI EDUKACJI NARODOWEJ W KRAKOWIE"),"Szkoła Podstawowa nr 1");assert.equal(model.nazwa("Plac zabaw",{label:"Plac zabaw"}),"");assert.equal(model.nazwa("YMCA"),"YMCA");
});
test("shared address accepts only two points in Poland",()=>{
 assert.deepEqual(model.parsujAdres("19.9378,50.0612;20.051,49.989").length,2);assert.equal(model.parsujAdres("19.9;x").length,0);assert.equal(model.parsujAdres("2.35,48.85;20,50").length,0);assert.equal(model.parsujAdres(null).length,0);
});
test("entry sits with other actions at the bottom of the place card; window beside the map; nothing is stored",()=>{
 const src=read("place-compare.js"),ex=read("place-extras.js");
 assert.match(ex,/data-porownaj="[\s\S]*Porównaj z innym miejscem/);assert.ok(ex.indexOf("data-analiza=")<ex.indexOf("data-porownaj="));
 assert.doesNotMatch(src,/showModal|localStorage|sessionStorage|loadInto/);assert.doesNotMatch(src,/Bezpieczn[ey]|wszystkie normy/i);
 for(const f of ["app.js","kamerdyner.js","okienko.js"])assert.match(read(f),/por-on/,f);
 assert.match(src,/PLOTS_TERRAIN\.floodAt/);assert.match(src,/price\/g1\.bin/);assert.match(src,/MunicipalityContext\.local/);
});
test("all three modules load after ExtraLayers and are cached in matching versions",()=>{
 const html=read("index.html"),sw=read("sw.js");
 for(const n of ["place-environment","place-discovery","place-compare"]){
   for(const ext of ["js","css"]){const asset=(html.match(new RegExp(n+"\\."+ext+"\\?v=\\d+"))||[])[0];assert.ok(asset,n+"."+ext);assert.ok(sw.includes('"'+asset+'"'),asset);}
   assert.ok(html.indexOf('src="extra-layers.js?v=9"')<html.indexOf('src="'+n+'.js?v='));
 }
 assert.ok(html.indexOf('src="place-environment.js?v=')<html.indexOf('src="place-compare.js?v='));
 assert.match(read("terrain.js"),/PLOTS_TERRAIN = \{ loadInto, handleClick, floodAt \}/);
});

test("actual WMS parser does not turn a service exception, malformed features or missing scenarios into an empty map result",async()=>{
 const src=read("terrain.js");
 const excerpt=src.slice(src.indexOf("  const ISOK"),src.indexOf("  /* Internet stacjonarny")).replace(/  window.TerrainTiles = .*;/,"");
 const run=async responses=>{
   let calls=0;
   const ctx={URLSearchParams,AbortSignal,setTimeout:fn=>fn(),fetch:async()=>responses[Math.min(calls++,responses.length-1)]};
   vm.runInNewContext(excerpt+";this.query=floodAt;this.view=floodView;",ctx);
   const p={lon:21.0122,lat:52.2297},f=await ctx.query(p);
   return {f,view:ctx.view(f),query:()=>ctx.query(p),calls:()=>calls};
 };
 const ok=json=>({ok:true,json:async()=>json});
 for(const j of [{exceptions:[{code:"NoApplicableCode"}]},{features:null},{features:[{}]},{features:[{properties:{}}]},{type:"FeatureCollection",features:[],error:"service unavailable"}]){
   const r=await run([ok(j)]);
   assert.equal(r.f.ok,false);assert.equal(model.floodText(r.f),null);assert.match(r.view.chip,/nie udało/);
   await r.query();assert.equal(r.calls(),2,"invalid responses must not be cached");
 }
 const unavailable=await run([{ok:false,status:503}]);assert.equal(unavailable.f.ok,false);assert.equal(unavailable.calls(),3);
 const empty=await run([ok({type:"FeatureCollection",features:[]})]);
 assert.equal(empty.f.ok,true);assert.equal(empty.f.rp,0);assert.equal(empty.view.tone,"none");assert.match(empty.view.html,/nie oznacza braku zagrożenia/);
 await empty.query();assert.equal(empty.calls(),1);
 const flooded=await run([ok({type:"FeatureCollection",features:[{properties:{loo_ql_returnperiod:"500"}},{properties:{loo_ql_returnperiod:"100"}}]})]);
 assert.equal(flooded.f.rp,100);assert.equal(model.floodText(flooded.f),"Woda może tu sięgnąć raz na 100 lat");
 const levee=await run([ok({type:"FeatureCollection",features:[{properties:{loo_qualitativelikelihood:"w przypadku zniszczenia wału"}}]})]);
 assert.equal(levee.f.wal,true);assert.match(model.floodText(levee.f),/przerwaniu wału/);
});

test("existing analysis uses the same conservative MZP wording and preserved versioned dependencies",()=>{
 const a=read("analiza-dane.js"), sw=read("sw.js"), side=read("side-modules.js"), html=read("index.html");
 assert.doesNotMatch(a,/"Powódź".*?"nie grozi"/);
 assert.match(a,/Brak wskazania nie oznacza braku zagrożenia/);
 assert.ok(side.includes("analiza-dane.js?v=10")&&sw.includes("analiza-dane.js?v=10"));
 assert.ok(html.includes("side-modules.js?v=149")&&sw.includes("side-modules.js?v=149"));
});
