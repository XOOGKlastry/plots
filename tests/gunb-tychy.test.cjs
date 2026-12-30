const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const M=require('../docs/municipality-model.js');
const meta=JSON.parse(fs.readFileSync('docs/data/gunb/tychy.json'));
const parcels=meta.files.flatMap(n=>JSON.parse(fs.readFileSync('docs/data/gunb/'+n)));
const dataset={meta,parcels};
function punkt(fetch){
 const c={window:{PLOTS_CONFIG:{KAFLE_URL:'https://test.example'},WYDANIE:'atlas'},URL,TextDecoder,DataView,Uint8Array,AbortSignal,setTimeout,clearTimeout,console,fetch};
 vm.runInNewContext(fs.readFileSync('docs/punkt.js','utf8'),c);return c.window.Punkt;
}
test('Tychy: publiczne EGiB i RWDZ, dokładny bilans oraz brak pól prywatnych',()=>{
 assert.equal(meta.teryt,'2477011'); assert.equal(meta.snapshot,'2026-12-29');
 assert.equal(meta.egib_count,34783);assert.equal(meta.valid_egib_count,34781);
 assert.equal(parcels.length,3189);assert.equal(new Set(parcels.map(r=>r[0])).size,3189);
 assert.equal(meta.counts.wiersze_okres,4829);assert.equal(meta.counts.zlokalizowane_sprawa_dzialka,4005);
 assert.equal(meta.counts.wiersze_okres-meta.counts.zlokalizowane_sprawa_dzialka,824);
 assert.equal(meta.counts.pelny_id+meta.counts.jednoznaczny_bez_arkusza-meta.counts.odrzucona_geometria,4005);
 const cases=new Set();let links=0,W=0,Z=0;
 for(const r of parcels){
  assert.equal(r.length,4);const [id,xy,geometry,records]=r;
  assert.match(id,/^247701_1\.\d{4}\.AR_\d+\.\d+(?:\/\d+)?$/);
  assert.equal(xy.length,2);assert.ok(xy[0]>18.90&&xy[0]<19.12&&xy[1]>50.06&&xy[1]<50.19);
  assert.ok(['Polygon','MultiPolygon'].includes(geometry.type));
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  assert.ok(M.contains(xy,{polygons:polys}),id+' punkt musi leżeć wewnątrz działki źródłowej');
  for(const p of polys)for(const ring of p){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));}
  const keys=new Set();
  for(const rec of records){assert.equal(rec.length,5);const [hash,kind,kat,date,dateKind]=rec;
   assert.match(hash,/^[a-f0-9]{20}$/);assert.ok(!keys.has(hash));keys.add(hash);cases.add(hash);
   assert.ok(kind==='W'||kind==='Z');assert.ok(/^([IVXLCDM]{1,6})?$/.test(kat));assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
   assert.ok(date>=meta.od&&date<=meta.snapshot);assert.ok(kind==='Z'?dateKind==='Z':['D','W'].includes(dateKind));links++;if(kind==='W')W++;else Z++;
  }
 }
 assert.equal(links,4005);assert.equal(cases.size,1857);assert.equal(W,2876);assert.equal(Z,1129);
});
test('Tychy: faktyczny środek miasta i okolicy nie jest pusty, 500m i 3 lata',()=>{
 const P=punkt(),f=P.test.gunbDokumenty;
 const m={lon:18.990236,lat:50.099903};
 const docs=f({},dataset,m,'2023-12-30');
 assert.ok(docs.length>0, 'brak dokumentów w 500m od Tychy Tołstoja');
 assert.ok(docs.every(p=>p.source==='tychy'&&p.d<=500&&p.data>='2023-12-30'));
 assert.ok(new Set(docs.map(p=>p.id+'|'+p.pid)).size===docs.length);
 assert.equal(f({},dataset,{lon:21.0122,lat:52.2297},'2023-12-30').length,0);
 const map=P.gunbTychyFeatures(dataset);assert.equal(map.features.length,6378);
 assert.equal(map.features.filter(p=>p.geometry.type==='Point').length,3189);
 assert.ok(P.gunbTychyNear(m.lon,m.lat));assert.equal(P.gunbTychyNear(21.0122,52.2297),false);
 console.log('Tychy Tołstoja, 500m, od 30.12.2023:', docs.length, 'powiązań');
});
test('R2: deduplikacja powtórek z bufora, daty ISO i rok bez udawania dnia',()=>{
 const f=punkt().test.gunbDokumenty;
 const x=(p,d=100)=>({p,t:1,g:[[[d,0]]]});
 const local={parcels:[]},m={lon:18.99,lat:50.1};
 const historic=x({typ:'pozwolenie',kat:'I',rok:2025});
 const src={gunb:[historic,historic,x({rok:2023}),x({data:'2024-01-03T00:00:00'}),x({data:'2024-01-01',rok:2024},501)]};
 const out=f(src,local,m,'2023-12-30');
 assert.equal(out.length,2);assert.equal(out[0].rok,2025);assert.equal(out[0].data,null);assert.equal(out[1].data,'2024-01-03');
});
test('Tychy: ładowanie leniwe, pamięć jednego żądania, odrzucenie niekompletnego zbioru',async()=>{
 const reads=[];
 const P=punkt(async u=>{reads.push(u);const file=u.split('?')[0];return {ok:true,json:async()=>JSON.parse(fs.readFileSync('docs/'+file))};});
 assert.equal(reads.length,0);const [a,b]=await Promise.all([P.gunbTychy(),P.gunbTychy()]);
 assert.strictEqual(a,b);assert.equal(a.parcels.length,3189);assert.equal(reads.length,9);assert.ok(reads.every(u=>u.includes('?v=20261229')));
 const broken=punkt(async u=>({ok:true,json:async()=>u.includes('tychy.json')?meta:[]}));
 await assert.rejects(broken.gunbTychy(),/Niepełne/);
});
test('Warstwa GUNB: obrys działki i punkt tylko po przybliżeniu; jawne ograniczenia',()=>{
 const terrain=fs.readFileSync('docs/terrain.js','utf8');
 assert.match(terrain,/terr-gunb-tychy-area.*type:"fill".*minzoom:15/);
 assert.match(terrain,/type:"symbol".*source:GUNB_TYCHY_SOURCE.*minzoom:12/);
 assert.match(terrain,/Brak symbolu nie oznacza braku dokumentów/);
 assert.match(terrain,/Nie oznacza braku dokumentów w RWDZ/);
 assert.match(terrain,/map\.on\("moveend", refreshGunbTychy\)/);
});
