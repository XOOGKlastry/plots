const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../docs/prezentacja.js'),'utf8');
const read=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const frameInsets=new Function(read('  const frameInsets =','  function pad()')+'\nreturn frameInsets;')();
const {contextRows,crestPoints}=new Function(read('  function contextRows(','  function localCard(')+'\nreturn {contextRows,crestPoints};')();
const {archiveTile,archivalCandidates}=new Function(read('  const archiveTile=','  S.archiwum=')+'\nreturn {archiveTile,archivalCandidates};')();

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
 assert.match(src,/tileSize:256,maxzoom:13,attribution:"Archiwum Map Zachodniej Polski"/);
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
 assert.match(src,/subAt\(3400,/);
 assert.match(src,/paint\("pz-place","text-opacity",1\)/);
});

test('selected archival year based on exact indexed tile in Goczałkowice-Zdrój not series key or arbitrary date',()=>{
 const cov=require('../docs/data/opowiesci/stare_zasieg.json');
 const g=require('../docs/data/gminy.json').gminy.find(g=>g.k==='2410012'), c=[g.lon,g.lat];
 assert.deepEqual(archiveTile(c),[4527,2780]);
 const rows=archivalCandidates(cov,c,{STARE_URL:'https://test.invalid/'});
 assert.ok(rows.some(x=>x.key==='zmtb_1885'&&x.year===1883));
 assert.ok(rows.some(x=>x.year===1939));
 assert.ok(rows.every(x=>x.base==='https://test.invalid'));
 assert.deepEqual(archivalCandidates(cov,[1,1],{STARE_URL:'https://test.invalid'}),[]);
 assert.deepEqual(archivalCandidates(cov,c,{}),[]);
});

test('archive slide omits missing tiles and recovers alternate same-year edition',async()=>{
 const cov=require('../docs/data/opowiesci/stare_zasieg.json'), G={center:[18.9825,49.9372]};
 const only=read('  S.archiwum=','  const ORDER =');
 const S={}, sleep=()=>new Promise(()=>{});
 class PMTiles {constructor(url){this.url=url;}async getZxy(z,x,y){assert.deepEqual([z,x,y],[13,4527,2780]);return this.url.includes('zmtb_1940')?{data:new Uint8Array([1])}:undefined;}}
 const W={pmtiles:{PMTiles},PLOTS_CONFIG:{STARE_URL:'https://test.invalid'}};
 new Function('S','G','window','cached','sleep','archivalCandidates',only)(S,G,W,async()=>cov,sleep,archivalCandidates);
 const result=await S.archiwum.prep();
 assert.equal(result.frames.length,1);assert.equal(result.frames[0].year,1939);assert.equal(result.frames[0].key,'zmtb_1940');
 W.pmtiles.PMTiles=class {async getZxy(){return undefined;}};
 assert.equal(await S.archiwum.prep(),false);
});
test('archival raster uses verified tile level and neutral background not contemporary fallback',()=>{
 const scene=read('  S.archiwum=','  const ORDER =');
 assert.match(scene,/maxzoom:13/);
 assert.match(scene,/pz-archive-paper.*type:"background"/);
 assert.ok(scene.indexOf('pz-archive-paper')<scene.indexOf('type:"raster"'));
 assert.match(scene,/Jasne puste obszary oznaczają brak obrazu/);
});
