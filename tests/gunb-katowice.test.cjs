const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../docs/municipality-model.js');
const load=slug=>{const meta=JSON.parse(fs.readFileSync(`docs/data/gunb/${slug}.json`));return {meta,parcels:meta.files.flatMap(n=>JSON.parse(fs.readFileSync('docs/data/gunb/'+n)))}};
const ktw=load('katowice'),tychy=load('tychy');
function punkt(fetch){const c={window:{PLOTS_CONFIG:{KAFLE_URL:'https://test.example'},WYDANIE:'atlas'},URL,TextDecoder,DataView,Uint8Array,AbortSignal,setTimeout,clearTimeout,console,fetch};vm.runInNewContext(fs.readFileSync('docs/punkt.js','utf8'),c);return c.window.Punkt;}
test('Katowice: komplet stron EGiB, bilans wiarygodnych przypisań i wykluczeń RWDZ',()=>{
 const {meta:m,parcels:p}=ktw,c=m.counts;
 assert.equal(m.teryt,'2469011');assert.equal(m.egib_count,83357);assert.equal(m.valid_egib_count,83330);assert.equal(m.sources.wfs_page_sha256.length,9);
 assert.equal(c.wiersze_okres,14607);assert.equal(c.zlokalizowane_sprawa_dzialka,7363);assert.equal(c.duplikat_sprawa_dzialka,136);
 assert.equal(c.wiersze_okres-c.zlokalizowane_sprawa_dzialka-c.duplikat_sprawa_dzialka,7108);assert.equal(c.wieloznaczny_bez_arkusza,5641);
 assert.equal(c.pelny_id+c.jednoznaczny_bez_arkusza-c.odrzucona_geometria-c.duplikat_sprawa_dzialka,7363);
 assert.equal(p.length,5490);assert.equal(new Set(p.map(x=>x[0])).size,5490);
 const cases=new Set();let W=0,Z=0;
 for(const row of p){assert.equal(row.length,4);const [id,xy,geometry,records]=row;
  assert.match(id,/^246901_1\.\d{4}\.AR_\d+\.\d+(?:\/\d+)?$/);assert.ok(xy[0]>=m.bbox[0]&&xy[0]<=m.bbox[2]&&xy[1]>=m.bbox[1]&&xy[1]<=m.bbox[3]);
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;assert.ok(M.contains(xy,{polygons:polys}),id);for(const pp of polys)for(const ring of pp)assert.deepEqual(ring[0],ring.at(-1));
  const ids=new Set();for(const [hash,kind,kat,date,dateKind,...extra] of records){assert.equal(extra.length,0);assert.match(hash,/^[a-f0-9]{20}$/);assert.ok(!ids.has(hash));ids.add(hash);cases.add(hash);assert.ok(date>=m.od&&date<=m.snapshot);assert.ok(/^([IVXLCDM]{1,6})?$/.test(kat));if(kind==='W'){assert.ok(['D','W'].includes(dateKind));W++;}else{assert.equal(kind,'Z');assert.equal(dateKind,'Z');Z++;}}
 }
 assert.equal(W,5301);assert.equal(Z,2062);assert.equal(cases.size,3147);
});
test('Dwa miasta: czterokrotne żądania wsadowe, oddzielne cache i właściwe źródło dokumentów',async()=>{
 const reads=[];let active=0,peak=0;const P=punkt(async u=>{reads.push(u);active++;peak=Math.max(active,peak);await new Promise(r=>setImmediate(r));active--;return {ok:true,json:async()=>JSON.parse(fs.readFileSync('docs/'+u.split('?')[0]))};});
 const near=(lon,lat)=>Array.from(P.gunbLocalNear(lon,lat),x=>x.key);
 assert.deepEqual(near(21.0122,52.2297),[]);assert.deepEqual(near(19.021585,50.259896),['katowice']);assert.deepEqual(near(18.990236,50.099903),['tychy']);assert.deepEqual(near(19,50.16),['tychy','katowice']);assert.equal(reads.length,0);
 const [a,b]=await Promise.all([P.gunbLocal('katowice'),P.gunbLocal('katowice')]);assert.equal(a,b);assert.equal(a.parcels.length,5490);assert.equal(reads.length,15);assert.ok(reads.every(u=>u.includes('katowice')));assert.ok(peak<=4);
 const t=await P.gunbLocal('tychy');assert.equal(t.parcels.length,3189);assert.equal(reads.length,24);await assert.rejects(P.gunbLocal('../foo'),/Nieznane/);
 const docs=P.test.gunbDokumenty({},[a,t],{lon:19.021585,lat:50.259896},'2023-12-30');assert.equal(docs.length,42);assert.ok(docs.every(d=>d.source==='katowice'&&d.d<=500&&d.pid.startsWith('246901_1.')));
 const tt=P.test.gunbDokumenty({},[a,t],{lon:18.990236,lat:50.099903},'2023-12-30');assert.equal(tt.length,36);assert.ok(tt.every(d=>d.source==='tychy'));
 assert.equal(P.gunbLocalFeatures(a).features.length,10980);
});
test('Kliknięcie dokumentu Katowice na warstwie punktowej i działkowej pokazuje prawidłowe miasto',async()=>{
 const src=fs.readFileSync('docs/terrain.js','utf8'),start=src.indexOf('  let gunbCardSeq = 0;'),end=src.indexOf('  // Below the parcel zoom',start),p=ktw.parcels[0];
 const el={isConnected:true,innerHTML:''}; const feature={layer:{id:'terr-gunb-katowice'},properties:{pid:p[0]},geometry:{type:'Point',coordinates:p[1]}};
 const ctx={map:{getZoom:()=>16,getLayer:()=>true,getLayoutProperty:()=>undefined,queryRenderedFeatures:()=>[feature],project:()=>({x:1,y:1})},window:{matchMedia:()=>({matches:false}),Punkt:{gunbLocal:async key=>{assert.equal(key,'katowice');return ktw;}}},document:{getElementById:id=>id==='terr-gunb'?{checked:true}:el},app:{showInfo:()=>{}},GUNB_LOCAL_CITIES:punkt().gunbLocalCities,gunbSource:c=>'terr-gunb-'+c.key,gunbArea:c=>'terr-gunb-'+c.key+'-area',fmt:String,katName:k=>'Kategoria '+k,esc:String};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);assert.equal(vm.runInContext('gunbClick({point:{x:1,y:1}})',ctx),true);await new Promise(r=>setImmediate(r));assert.match(el.innerHTML,/EGiB Katowice/);assert.doesNotMatch(el.innerHTML,/Tychy/);assert.ok(el.innerHTML.includes(p[0]));
 feature.layer.id='terr-gunb-katowice-area';feature.geometry=p[2];assert.equal(vm.runInContext('gunbClick({point:{x:1,y:1}})',ctx),true);await new Promise(r=>setImmediate(r));assert.match(el.innerHTML,/EGiB Katowice/);
});
