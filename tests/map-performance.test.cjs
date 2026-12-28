const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('docs/'+f,'utf8');
const model=require('../docs/municipality-model.js');
test('PRG index keeps exact lookup (all centroids, edges, holes and exterior) and examines far fewer candidates',()=>{
 const shapes=model.decode(JSON.parse(read('data/municipalities.topojson'))), index=model.spatialIndex(shapes);
 const points=JSON.parse(read('data/gminy.json')).gminy.map(x=>[x.lon,x.lat]).filter(p=>p.every(Number.isFinite));
 // Actual shared polygon vertices: ambiguity semantics remain exactly as before.
 for(const f of shapes.filter((_,i)=>i%20===0)){points.push(f.polygons[0][0][0]);assert.equal(index.shape(f.id),f);}
 points.push([0,0],[24.99,48.1],[NaN,1],[Infinity,52],[19.25,52.25]);
 let checked=0;for(const p of points){assert.equal(index.lookup(...p),model.lookup(shapes,...p),String(p));checked+=index.candidates(...p).length;}
 assert.ok(checked/points.length<20);assert.equal(index.shape('0000000'),null);
 const a={id:'a',bbox:[0,0,4,4],polygons:[[[[0,0],[4,0],[4,4],[0,4],[0,0]],[[1,1],[2,1],[2,2],[1,2],[1,1]]]]};
 const ambiguous=model.spatialIndex([a,{...a,id:'b'}]);assert.equal(ambiguous.lookup(3,3),null);assert.equal(ambiguous.lookup(1.5,1.5),null);
});
test('map context: one-municipality GUS data does not fetch whole-country additional data; profile does, once',async()=>{
 const files=[],storage=new Map(),fixture=require('./fixtures/gus-ustka.json'),k='2212011';
 const window={GminyModel:{addDefinitions(){},setExternal(){},touch(){}}};
 const fetch=async u=>{u=String(u);files.push(u);const docs={'data/gus-catalog.json':()=>JSON.parse(read('data/gus-catalog.json')),'data/bdl-units.json':()=>({units:{[k]:{id:fixture.unitId}}}),'data/gus-population.json':()=>({values:{[k]:{year:2025,value:13211}}}),'data/gus-energia.json':()=>({version:1,units:[k],variables:[]}),'data/wskazniki-inne.json':()=>({version:1,units:[k],variables:[]})};return {ok:true,json:async()=>docs[u]?docs[u]():fixture};};
 vm.runInNewContext(read('gus-client.js'),{window,fetch,URL,AbortSignal,console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 const g={k};await window.GusClient.enrich(g,false,{includeEnergy:false});assert.equal(g._gus.ludnosc.value,13211);
 assert.equal(files.some(f=>/gus-energia|wskazniki-inne/.test(f)),false);
 await Promise.all([window.GusClient.enrich(g,false),window.GusClient.enrich(g,false)]);
 assert.equal(files.filter(f=>f==='data/gus-energia.json').length,1);assert.equal(files.filter(f=>f==='data/wskazniki-inne.json').length,1);
 assert.equal(files.filter(f=>f.startsWith('https://bdl.stat.gov.pl')).length,1);
 assert.match(read('gminy.js'),/includeEnergy: full/);assert.match(read('gminy.js'),/fullProfile\(selected\);renderDetails/);assert.match(read('report.js'),/await R.ready\(\)/);
});
test('IndicatorStore shares one country dataset and preserves actual region names and medians',async()=>{
 let reads=0;const gminy=[{k:'2410012',v:3},{k:'2410022',v:9},{k:'2477011',v:12}],raw={gminy,powiaty:[{k:'2410',n:'pszczyński'}],wojewodztwa:[{k:'24',n:'śląskie'}]};
 const window={PLOTS_GMINY:{dataset:async()=>{reads++;return raw;}},GminyModel:{metric:g=>({value:g.v,year:2025})}};
 vm.runInNewContext(read('indicator-store.js'),{window,fetch:()=>assert.fail('duplicate fetch')});
 const I=window.IndicatorStore;await Promise.all([I.load(),I.load()]);assert.equal(reads,1);assert.equal(I.gminy(),gminy);
 const d={key:'v'};assert.equal(I.levels(d,'2410012').polska.value,9);assert.equal(I.levels(d,'2410012').powiat.value,6);assert.equal(I.powiat('2410012'),'pszczyński');
});
function loader(search=''){
 const window={PLOTS:{map:{loaded:()=>false,once(){}},isMobile:()=>false,toast(){}}}, jobs=[],scripts=[],listeners={};
 const src=read('side-modules.js');const globals=new Map([...src.matchAll(/\["((?:opowiesci|opinie|lista-obiektow)[^\"]+)"\s*,\s*"(\w+)"\]/g)].map(m=>[m[1],m[2]]));
 globals.set('opowiesci.js?v=117','Opowiesci');globals.set('dostepnosc.js?v=2','A11y');globals.set('struktura.js?v=20','Struktura');globals.set('prezentacja.js?v=29','Prezentacja');
 const document={body:{append(el){if(el.src)scripts.push(el)},dataset:{},className:'',classList:{contains:()=>false}},createElement(){const ev={};return {setAttribute(){},addEventListener(n,f){ev[n]=f},remove(){},ev}},querySelector(){return null},addEventListener(n,f){listeners[n]=f}};
 const finish=(s,ok=true)=>{if(ok){window[globals.get(s.src)]={};s.ev.load();}else s.ev.error()};
 vm.runInNewContext(src,{window,document,URLSearchParams,location:{search},setTimeout:f=>{jobs.push(f)},addEventListener(){},MutationObserver:class{observe(){}}});
 return {window,jobs,scripts,finish,globals};
}
test('ordinary map never executes story bundle until needed; deep links, concurrent callers, failed dependency retries',async()=>{
 const l=loader();l.jobs.forEach(f=>f());assert.deepEqual(l.scripts.map(s=>s.src),['dostepnosc.js?v=2','struktura.js?v=20','prezentacja.js?v=29']);
 l.scripts.forEach(s=>l.finish(s));const a=l.window.AtlasLoadStories(),b=l.window.AtlasLoadStories();assert.equal(a,b);
 const deps=l.scripts.slice(3);assert.equal(deps.length,58);assert.equal(l.scripts.some(s=>s.src==='opowiesci.js?v=117'),false);
 /* chwilowa odmowa jednego pliku: ponowna próba bez błędu dla czytelnika; trwała odmowa: trzy próby i dopiero błąd */
 deps.forEach((s,i)=>l.finish(s,i>1));const ponow=()=>{const n=l.scripts.length;l.jobs.splice(-2).forEach(f=>f());return l.scripts.slice(n)};
 let P=ponow();assert.deepEqual(P.map(s=>s.src),[deps[0].src,deps[1].src]);l.finish(P[0],false);l.finish(P[1]);l.jobs.pop()();assert.equal(l.scripts.at(-1).src,deps[0].src);const zadan=l.jobs.length;l.finish(l.scripts.at(-1),false);assert.equal(l.jobs.length,zadan,'najwyżej dwie ponowne próby');await assert.rejects(a);const before=l.scripts.length;
 const c=l.window.AtlasLoadStories();assert.equal(l.scripts.length,before+1);l.finish(l.scripts.at(-1));await new Promise(r=>setImmediate(r));assert.equal(l.scripts.at(-1).src,'opowiesci.js?v=117');l.finish(l.scripts.at(-1));assert.equal(await c,l.window.Opowiesci);
 const direct=loader('?opowiesc=tychy&krok=2');assert.equal(direct.scripts.filter(s=>s.src.startsWith('opowiesci-')).length,56);
 const sw=read('sw.js');for(const src of l.globals.keys())if(src.startsWith('opowiesci'))assert.ok(sw.includes('"'+src+'"'),src);
});
test('closed layer panel has no recurring work; opening uses one style snapshot per status pass',()=>{
 let observer,interval=0,style=0,cleared=0,queries=0;const watchers=new Map();
 const panel={hidden:true,addEventListener(){},querySelectorAll(){queries++;return []}};
 const document={hidden:false,getElementById:()=>panel,addEventListener(){},documentElement:{classList:{toggle(){},remove(){}}}};
 const window={PLOTS:{map:{on(){},getStyle(){style++;return {layers:[]}},getZoom(){return 10}}}};
 vm.runInNewContext(read('layer-status.js'),{window,document,MutationObserver:class{constructor(f){observer=f}observe(){}},setInterval:f=>{watchers.set(++interval,f);return interval},clearInterval:id=>{watchers.delete(id);cleared++},setTimeout(){}});
 assert.equal(interval,0);assert.equal(queries,0);panel.hidden=false;observer();assert.equal(style,1);assert.equal(watchers.size,1);
 [...watchers.values()][0]();assert.equal(style,2);panel.hidden=true;observer();assert.equal(cleared,1);assert.equal(watchers.size,0);
});
test('service worker limits install batches to six, validates HTTP cache and preserves all required assets',async()=>{
 const events={},batches=[];const cache={addAll:async req=>batches.push(req),put:async()=>{}};
 const self={location:{href:'https://example.test/plots/sw.js'},addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{}};
 vm.runInNewContext(read('sw.js'),{self,URL,Request,caches:{open:async()=>cache},fetch:async()=>({ok:true})});
 let job;events.install({waitUntil:p=>job=p});await job;assert.ok(batches.length>1);assert.ok(batches.every(b=>b.length<=6&&b.every(r=>r.cache==='no-cache')));
 const names=batches.flat().map(r=>new URL(r.url).pathname);assert.ok(names.includes('/plots/data/municipalities.topojson'));assert.ok(names.includes('/plots/data/gminy.json'));assert.ok(names.includes('/plots/index.html'));
});
