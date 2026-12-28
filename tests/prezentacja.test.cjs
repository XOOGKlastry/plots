const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../docs/prezentacja.js'),'utf8');
const read=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const frameInsets=new Function(read('  const frameInsets =','  function pad()')+'\nreturn frameInsets;')();
const {contextRows,crestPoints}=new Function(read('  function contextRows(','  function localCard(')+'\nreturn {contextRows,crestPoints};')();
const {crestHtml,CREST_FOCUS,CREST_ZOOM,CREST_FLY}=new Function(read('  const CREST_FOCUS=','  function localCard(')+'\nreturn {crestHtml,CREST_FOCUS,CREST_ZOOM,CREST_FLY,startTiles:()=>{}};')();

test('presentation controls and map fit short and tall mobile without negative map area',()=>{
 for(const h of [300,480,640,900]){
  const p=frameInsets(h,65,Math.floor(h*.46),true);
  assert.ok(p.top+p.bottom<h);
  assert.ok(h-p.top-p.bottom>=Math.min(110,h*.25));
  assert.ok(p.bottom>=Math.min(Math.floor(h*.46),h-p.top-Math.min(110,h*.25)));
 }
 assert.ok(frameInsets(800,65,300,false).left>=390);
 assert.match(src,/body\.pz-open #atlasChrome/);
 assert.match(src,/body\.pz-open #map\{inset:0!important/);
 assert.match(src,/class="pz-content">[\s\S]+class="pz-chips"><\/div><\/div>\s+<div class="pz-foot">/);
 assert.match(src,/map\.resize\(\);/);
});

test('PRG geometry for actual Goczałkowice-Zdrój and neighbours, with selected crest preserved',()=>{
 const topo=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/data/municipalities.topojson'),'utf8'));
 const shapes=require('../docs/municipality-model.js').decode(topo);
 const gminy=require('../docs/data/gminy.json').gminy, g=gminy.find(g=>g.k==='2410012');
 const selected=shapes.find(s=>s.id===g.k);
 const neighbours=new Function('window',read('  let nbIndex =','  /* ---------- rozdziały:')+'\nreturn neighbours;')({MunicipalityContext:{topology:()=>topo}});
 const ids=neighbours(g.k);assert.ok(ids.length>1);
 const nb=gminy.filter(x=>ids.includes(x.k)).map(x=>({id:x.k,n:x.n,c:[x.lon,x.lat],polys:shapes.find(s=>s.id===x.k)?.polygons}));
 const rows=contextRows({k:g.k,n:g.n,center:[g.lon,g.lat],polys:selected.polygons,nb});
 assert.equal(rows[0].id,'2410012');
 assert.equal(rows[0].me,1);assert.ok(rows[0].polys.length>0);
 assert.equal(rows.slice(1).every(r=>r.me===0),true);assert.equal(rows.length,ids.length+1);
 const out=crestPoints(rows,()=>({x:10,y:10}),30);
 assert.equal(out.length,1);assert.equal(out[0].id,g.k);
 assert.match(src,/G\.nb = neighbours\(k\)/);
 assert.match(src,/subAt\(CREST_FOCUS,/);
 assert.match(src,/paint\("pz-place","text-opacity",1\)/);
});


test('missing crest uses original Polandball, and real crest hydration retains its metadata',()=>{
 const row={id:'2410012',n:'Goczałkowice-Zdrój'};
 const html=crestHtml(row,g=>`<span class="municipality-crest" data-crest="${g.k}" data-name="${g.n}"><svg><use href="shield"/></svg></span>`);
 assert.match(html,/data-crest="2410012"/);
 assert.match(html,/mapapolski\/kulka\.svg/);assert.doesNotMatch(html,/shield/);
 assert.equal((html.match(/<svg\b/g)||[]).length,1);
 assert.match(crestHtml(row),/mapapolski\/kulka\.svg/);
 const crests=fs.readFileSync(path.join(__dirname,'../docs/municipality-crests.js'),'utf8');
 assert.match(crests,/img.onload=\(\)=>\{el.querySelector\('svg'\)\?\.remove\(\)/);
 assert.match(crests,/img.onerror=\(\)=>\{a.remove\(\)/);
});
test('intro shows all crests in color, then grays neighbours, then removes all after zoom',async()=>{
 const S={},markers=[],owned={scene:{markers:[]}},steps=[],paints=[];
 const G={n:'Gmina',region:'region',g:{},center:[19,50]};
 const polys=[[[[19,50],[20,50],[19,51],[19,50]]]];const rows=[{id:'a',n:'A',me:1,c:[19,50],polys},{id:'b',n:'B',me:0,c:[20,50],polys}];
 const makeEl=()=>({className:'',innerHTML:'',get classList(){const el=this;return {add(c){el.className+=' '+c},contains(c){return el.className.split(/ +/).includes(c)}}}});
 class Marker{constructor({element}){this.el=element;markers.push(this)}setLngLat(){return this}addTo(){return this}getElement(){return this.el}remove(){this.removed=true}}
 const env={S,G,BLUE:'#2288aa',contextRows:()=>rows,bboxOf:()=>[18,49,21,51],bnds:x=>x,camFor:()=>({zoom:8}),document:{createElement:makeEl},window:{},crestHtml,maplibregl:{Marker},owned,addSrc(){},addLyr(){},fc:x=>x,map:{jumpTo(){},getLayer:()=>true,project:()=>({x:0,y:0})},calm:false,subAt:(at,fn)=>steps.push({at,fn}),at:(at,fn)=>steps.push({at,fn}),subDur(){},mask(){},paint:(...args)=>paints.push(args),card(){},esc:x=>x,fly(){},crestPoints:r=>r,stacked:()=>true,t:0,off:0,gBounds:()=>[],localCard:()=>({}),tween:(ms,fn)=>fn(1),lineFull(){},CREST_FOCUS,CREST_ZOOM,CREST_FLY,startTiles:()=>{}};
 new Function(...Object.keys(env),read('  S.gmina =','  /* Zmiany 2015'))(...Object.values(env));
 await S.gmina.play();
 const run=when=>{const step=steps.find(s=>s.at===when);assert.ok(step,'Missing step '+when);step.fn()};
 run(0);run(1200);
 assert.equal(markers.length,2);assert.ok(markers.every(m=>!m.el.classList.contains('muted')));
 run(CREST_FOCUS);assert.ok(markers[0].el.classList.contains('focused'));assert.ok(markers[1].el.classList.contains('muted'));
 run(CREST_ZOOM);assert.ok(markers[1].el.classList.contains('fade'));assert.ok(!markers[0].removed&&!markers[0].el.classList.contains('fade'));
 run(CREST_ZOOM+CREST_FLY);assert.ok(markers.every(m=>m.removed));assert.equal(owned.scene.markers.length,0);
 assert.ok(paints.some(x=>x[0]==='pz-place'&&x[1]==='text-opacity'&&x[2]===1));
});
test('presentation has no archival slide and does not request archival coverage',()=>{
 assert.doesNotMatch(src,/S\.archiwum|archivalCandidates|stare_zasieg\.json|pz-archive-paper/);
 assert.match(src,/\.pz-crest\{[^}]*filter:none;opacity:1/);
 assert.match(src,/\.pz-crest\.muted\{filter:grayscale\(1\)/);
});

test('energy chapter only available with actual line or substation, no generic hazard slide', async()=>{
 const S={};
 const execute=new Function('S','tileFeatures','tilePts','linesOf','inside','km','G',read('  S.energia =','  S.oze ='));
 execute(S,()=>[],()=>[],g=>[g.coordinates],()=>true,()=>1,{big:false});
 assert.equal(await S.energia.prep(),false);
 const T={};execute(T,()=>[{geometry:{coordinates:[[1,2],[3,4]]},properties:{kv:110}}],()=>[],g=>[g.coordinates],()=>true,()=>1,{big:false});
 assert.equal((await T.energia.prep()).lenKm,1);
 const O={};execute(O,()=>[],()=>[{c:[1,2]}],g=>[g.coordinates],()=>true,()=>1,{big:false});
 assert.equal((await O.energia.prep()).gpz,1);
 assert.doesNotMatch(read('  const ORDER =','  /* ---------- otwieranie:'),/zagrozenia/);
 assert.doesNotMatch(src,/addSrc\("pz-z-/);
});

test('skip unavailable scene before its title, independently of slow tiles, while keeping pause',async()=>{
 const S={gmina:{key:'gmina',d:true},final:{key:'final',d:true}}, bad={key:'bad'}, good={key:'good',d:{value:1},play:async()=>{}};
 let calls=[],ui={top:{setAttribute(){},removeAttribute(){}},q:()=>({innerHTML:''})};
 const runner=new Function('S','bad','good','ui','calls',`
 let scenes=[S.gmina,bad,good,S.final],cur=0,t=0,dur=1,token=0,pending=null,loading=false,off=0,steps=[],subs=[],ended=false,paused=true,calm=false,endTimer=0;
 const G={n:'Gmina'},INTRO=800, TILE_NEEDS={},tilesP=new Promise(()=>{}), tileSnapshot=null,startTiles=()=>{throw Error('wrong dependency')},cancelTiles=()=>calls.push('cancel');
 const prepOf=async s=>{s.d=false};
 const map={stop(){}},clear=()=>{},bars=()=>{},barFill=()=>{},strzalki=()=>{},lineFull=()=>{},mask=()=>{},paint=()=>{},setDur=()=>{},card=({kicker})=>calls.push(kicker),ctlHtml=()=>'',plate=()=>{throw Error('paused intro')},hideIntro=()=>{},seek=()=>calls.push('seek');
 ${read('  async function go(','  function restart()')}
 return async()=>{await go(1);return {keys:scenes.map(s=>s.key),cur,loading,paused}};
 `);
 good.label='good';
 const result=await runner(S,bad,good,ui,calls)();
 assert.deepEqual(result,{keys:['gmina','good','final'],cur:1,loading:false,paused:true});
 assert.equal(calls.includes('bad'),false);assert.ok(calls.includes('good'));assert.ok(calls.includes('seek'));
});

test('distinction skips ordinary and missing values but preserves a single truly extreme indicator',async()=>{
 const rows=Array.from({length:1600},(_,i)=>({k:String(i),n:'Gmina '+i}));
 const d={key:'test',label:'Wskaźnik zaludnienia',unit:'%',category:'Ludność'};
 const render=key=>{
   const S={},window={StatsMap:{ready:async()=>{},gminy:()=>rows,defs:()=>[d]},
     GminyModel:{breather:()=>()=>null,peers:()=>rows.map((g,i)=>({value:key==='missing'?null:i+1}))}};
   const G={k:key==='missing'?'800':key,nb:[],all:rows};
   new Function('S','window','G','sid',read('  const WY_ABS =','  /* Tylko zatwierdzone zdjęcia'))(S,window,G,1);
   return S.wyroznia.prep();
 };
 assert.equal(await render('800'),false);
 assert.equal(await render('missing'),false);
 const out=await render('1599');assert.equal(out.pick.length,1);assert.equal(out.pick[0].rank,1);assert.equal(out.pick[0].v,1600);
});
