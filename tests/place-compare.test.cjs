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
test("missing never becomes zero; numerical differences are B minus A",()=>{
 assert.equal(model.number(null),null);
 assert.equal(model.number(NaN),null);
 assert.equal(model.number(0),0);
 assert.equal(model.delta(null,25),null);
 assert.equal(model.delta(17.2,21.4,1),"+4,2");
 assert.equal(model.delta(17.2,13.4,1),"−3,8");
 assert.equal(model.delta(0,0), "0");
 assert.equal(model.samePoint({lat:50.1,lon:19},{lat:50.100001,lon:19}),true);
 assert.equal(model.samePoint({lat:50.1,lon:19},{lat:50.2,lon:19}),false);
});
test("flood result distinguishes unavailable from outside the mapped scenarios",()=>{
 assert.equal(model.floodText({ok:false}),null);
 assert.equal(model.floodText({ok:true,rp:0,wal:false}),"Brak wskazania na dostępnych mapach MZP");
 assert.equal(model.floodText({ok:true,rp:0,wal:true}),"Możliwe zalanie po awarii wału");
 assert.equal(model.floodText({ok:true,rp:500}),"Scenariusz 0,2% rocznie");
});
test("first place is explicitly pinned; data loading occurs only on compare", async()=>{
 // Execute the real production selection hook with a narrow DOM and API harness.
 let toolbar, listener, calls=0, snaps=0, old=0; const title={textContent:"Punkt testowy"};
 const el={isConnected:true}, sec={before(n){toolbar=n;}};
 const card={contains:n=>n===el,querySelector(q){return q==="[data-pcmp-toolbar]"?toolbar:q===".place-section"?sec:q===".phead h2,.idrow code"?title:null;},addEventListener(_e,cb){listener=cb;}};
 const document={getElementById:()=>card,createElement:()=>({dataset:{},setAttribute(){},innerHTML:""}),addEventListener(){}};
 const window={document,Icons:{svg:n=>"<svg>"+n+"</svg>"},PLOTS:{esc:String,snap(){snaps++;},toast(){},api(){calls++;}},PLOTS_PLANNING:{loadInto(){old++;}}};
 vm.runInNewContext(read("place-compare.js"),{window,document});
 window.PLOTS_PLANNING.loadInto({lat:50.1,lon:19},el);
 assert.match(toolbar.innerHTML,/Porównaj dwa miejsca/);
 listener({target:{closest:()=>({dataset:{pcmp:"pin"}})}});
 assert.equal(snaps,1);assert.equal(calls,0);
 assert.match(toolbar.innerHTML,/Punkt A zapisany/);
 assert.match(toolbar.innerHTML,/Wybierz drugie miejsce/);
 title.textContent="Drugi punkt";toolbar=undefined;
 window.PLOTS_PLANNING.loadInto({lat:50.2,lon:19.1},el);
 assert.match(toolbar.innerHTML,/Porównaj A z tym miejscem/);assert.match(toolbar.innerHTML,/Punkt testowy/);
 assert.equal(old,2);assert.equal(calls,0);
 listener({target:{closest:()=>({dataset:{pcmp:"clear"}})}});
 assert.match(toolbar.innerHTML,/Porównaj dwa miejsca/);
});
test("comparison integrates existing point providers; no false all-clear and no storage",()=>{
 const src=read("place-compare.js");
 assert.match(src,/PlotsResources\.values\(p\.lon,p\.lat\)/);
 assert.match(src,/PLOTS_TERRAIN\?\.floodAt/);
 assert.match(src,/price\/g1\.bin/);
 assert.match(src,/MunicipalityContext\.local/);
 assert.doesNotMatch(src,/localStorage|sessionStorage/);
 assert.doesNotMatch(src,/Bezpieczn[ey]|wszystkie normy/i);
});
test("open A/B produces both columns and queries each point only on demand; missing is explicit",async()=>{
 const events={}, children=new Map();let toolbar,dialog,listener,loads=0,old=0;
 const el={isConnected:true}, sec={before(n){toolbar=n;}};
 const title={textContent:"Punkt A"};
 const stub=()=>({dataset:{},setAttribute(){},innerHTML:"",listeners:{},addEventListener(e,cb){this.listeners[e]=cb;},querySelector(q){if(!children.has(q))children.set(q,stub());return children.get(q);},showModal(){this.open=true;},close(){this.open=false;}});
 const card={contains:n=>n===el,querySelector(q){return q==="[data-pcmp-toolbar]"?toolbar:q===".place-section"?sec:q===".phead h2,.idrow code"?title:null;},addEventListener(_e,cb){listener=cb;}};
 const document={getElementById:()=>card,createElement:n=>n==="dialog"?(dialog=stub()):stub(),addEventListener(e,cb){events[e]=cb;},body:{append(){}}};
 const config=JSON.parse(read("data/surroundings.json"));
 const bin=fs.readFileSync(path.join(__dirname,"../docs/data/otoczenie/price/g1.bin"));
 const arr=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
 const c=surroundings.parsePrices(arr,config.price.grids.g1,config.price.origin,config.price.min_n);
 const a={lat:c[0].y+c[0].dy/2,lon:c[0].x+c[0].dx/2}, b={lat:c[1].y+c[1].dy/2,lon:c[1].x+c[1].dx/2};
 const window={document,Icons:{svg:n=>"<svg>"+n+"</svg>"},PLOTS:{esc:String,snap(){},toast(){},api:async()=>{loads++;return {r:{"500":{lud:11},"1000":{lud:52}}};}},
 PLOTS_PLANNING:{loadInto(){old++;}},MunicipalityContext:{ready:async()=>{},local:()=>"0000000"},PlotsResources:{values:async(lon)=>{loads++;return {pm25:lon===a.lon?12:15,pm10:21,w100:5.2};}},PLOTS_SURROUNDINGS:{ready:async()=>config},SurroundingsModel:{parsePrices:surroundings.parsePrices,plik:async()=>arr},PLOTS_TERRAIN:{floodAt:async()=>({ok:false})},Punkt:{egms:async()=>null},PlaceEnvironment:{cover:async()=>({green:40,built:30,water:10,other:20,source:"Test source"})},UIHistory:{open(){},dismiss(){}}};
 vm.runInNewContext(read("place-compare.js"),{window,document});
 const action=x=>listener({target:{closest:()=>({dataset:{pcmp:x}})}});
 window.PLOTS_PLANNING.loadInto(a,el);action("pin");title.textContent="Punkt B";toolbar=undefined;window.PLOTS_PLANNING.loadInto(b,el);
 assert.equal(loads,0);action("compare");assert.ok(dialog.open);assert.equal(old,2);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(loads,4);
 assert.match(children.get(".pcmp-points").innerHTML,/Punkt A/);
 assert.match(children.get(".pcmp-points").innerHTML,/Punkt B/);
 assert.match(children.get('[data-pcmp-group="0"]').innerHTML,/\+3,0 µg\/m³ vs A/);
 assert.match(children.get('[data-pcmp-group="0"]').innerHTML,/Brak danych/);
 assert.match(children.get('[data-pcmp-group="2"]').innerHTML,/Mediana ceny m²/);
 assert.match(children.get('[data-pcmp-group="3"]').innerHTML,/Pozostałe \/ nieoznaczone/);
 assert.match(children.get('[data-pcmp-group="4"]').innerHTML,/Brak danych/);
 window.PlaceCompare.close();assert.equal(dialog.open,false);
});
test("all three modules load after ExtraLayers and are cached in matching versions",()=>{
 const html=read("index.html"),sw=read("sw.js");
 for(const n of ["place-environment","place-discovery","place-compare"]){
   for(const ext of ["js","css"]){const asset=n+"."+ext+"?v=1";assert.ok(html.includes(asset),asset);assert.ok(sw.includes('"'+asset+'"'),asset);}
   assert.ok(html.indexOf('src="extra-layers.js"')<html.indexOf('src="'+n+'.js?v=1"'));
 }
 assert.ok(html.indexOf('src="place-environment.js?v=1"')<html.indexOf('src="place-compare.js?v=1"'));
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
 assert.equal(flooded.f.rp,100);assert.equal(model.floodText(flooded.f),"Scenariusz 1% rocznie");
 const levee=await run([ok({type:"FeatureCollection",features:[{properties:{loo_qualitativelikelihood:"w przypadku zniszczenia wału"}}]})]);
 assert.equal(levee.f.wal,true);assert.match(model.floodText(levee.f),/awarii wału/);
});

test("existing analysis uses the same conservative MZP wording and preserved versioned dependencies",()=>{
 const a=read("analiza-dane.js"), sw=read("sw.js"), side=read("side-modules.js"), html=read("index.html");
 assert.doesNotMatch(a,/"Powódź".*?"nie grozi"/);
 assert.match(a,/Brak wskazania nie oznacza braku zagrożenia/);
 assert.ok(side.includes("analiza-dane.js?v=6")&&sw.includes("analiza-dane.js?v=6"));
 assert.ok(html.includes("side-modules.js?v=58")&&sw.includes("side-modules.js?v=58"));
});
