const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../docs/prezentacja.js'),'utf8');
const read=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const frameInsets=new Function(read('  const frameInsets =','  function pad()')+'\nreturn frameInsets;')();
const {contextRows,crestPoints}=new Function(read('  function contextRows(','  function localCard(')+'\nreturn {contextRows,crestPoints};')();
const {crestHtml,CREST_FOCUS,CREST_ZOOM,CREST_FLY}=new Function(read('  const CREST_FOCUS=','  function localCard(')+'\nreturn {crestHtml,CREST_FOCUS,CREST_ZOOM,CREST_FLY};')();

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
 const env={S,G,BLUE:'#2288aa',contextRows:()=>rows,bboxOf:()=>[18,49,21,51],bnds:x=>x,camFor:()=>({zoom:8}),document:{createElement:makeEl},window:{},crestHtml,maplibregl:{Marker},owned,addSrc(){},addLyr(){},fc:x=>x,map:{jumpTo(){},getLayer:()=>true,project:()=>({x:0,y:0})},calm:false,subAt:(at,fn)=>steps.push({at,fn}),at:(at,fn)=>steps.push({at,fn}),subDur(){},mask(){},paint:(...args)=>paints.push(args),card(){},esc:x=>x,fly(){},crestPoints:r=>r,stacked:()=>true,t:0,off:0,gBounds:()=>[],localCard:()=>({}),tween:(ms,fn)=>fn(1),lineFull(){},CREST_FOCUS,CREST_ZOOM,CREST_FLY};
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
