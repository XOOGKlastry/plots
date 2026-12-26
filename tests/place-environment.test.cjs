const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const M=require('../docs/place-environment.js'), src=fs.readFileSync(require.resolve('../docs/place-environment.js'),'utf8');
const ring=(x1,y1,x2,y2)=>[[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]];
const f=(g,k,p={})=>({t:3,g,k,p});
const sum=v=>v.green+v.built+v.other+v.water;
test('Kompozycja przybliżona lokalnych poligonów wyklucza podwójne liczenie i respektuje priorytet wody/budynków/zieleni',()=>{
 const O={landuse:[f([ring(-1200,-1200,1200,1200)],null,{class:'residential'})],landcover:[f([ring(-1200,-1200,0,1200)],null,{class:'wood'})],building:[f([ring(-1200,0,0,1200)])],water:[f([ring(0,-1200,1200,0)])]};
 for(const r of [500,1000]){const v=M.composition(O,r);assert.equal(v.water,25);assert.equal(v.green,25);assert.equal(v.built,50);assert.equal(v.other,0);assert.equal(sum(v),100);assert.equal(v.step,20);}
});
test('Dziura, rdzeń kafla i bufor nie nadliczają powierzchni; rolnictwo i brak oznaczeń nie udają zieleni',()=>{
 const P=ring(-2000,-2000,2000,2000), T={landcover:[f([P,ring(-1000,-1000,0,1000)],[-1000,-1000,1000,1000],{class:'wood'}),f([P],[0,-1000,1000,1000],{class:'wood'}),f([P],[-1000,-1000,0,1000],{class:'farmland'})]};
 const v=M.composition(T,1000);assert.equal(v.green,50);assert.equal(v.other,50);assert.equal(v.built,0);assert.equal(sum(v),100);assert.equal(M.composition({},500),null);assert.equal(M.composition(T,250),null);
});
test('Przekrojone kafle, nawet z identycznym buforowanym poligonem, zachowują 100% a nie 200%',()=>{
 const P=ring(-2000,-2000,2000,2000), T={water:[f([P],[-1000,-1000,0,1000]),f([P],[0,-1000,1000,1000]),f([P],[0,-1000,1000,1000])]};assert.equal(M.composition(T,1000).water,100);
});
test('E-PRTR — rzeczywiste 685 obiektów: Tychy trzy w promieniu 5 km, pięć w 10 km, lata zachowane z rekordu',()=>{
 const d=JSON.parse(fs.readFileSync('docs/data/emisje/eprtr.geojson','utf8')),p={lon:18.99,lat:50.1};assert.equal(d.features.length,685);const a=M.nearby(d.features,p,5000),b=M.nearby(d.features,p,10000);
 assert.equal(a.length,3);assert.equal(b.length,5);assert.equal(a[0].feature.properties.n,'Zakład Wytwarzania Tychy');assert.ok(a[0].d>2200&&a[0].d<2220);assert.deepEqual(a.map(s=>s.feature.properties.y),[2024,2024,2023]);assert.equal(M.nearby(d.features,{lon:21.0122,lat:52.2297},5000).length,0);assert.equal(M.nearby(null,p,5000),null);assert.equal(M.nearby(d.features,{lon:null,lat:50},5000),null);
});
test('Publiczny kontrakt cover współdzieli pobranie lokalnych kafli i zwraca brak danych przy awarii, bez fałszywego 0%',async()=>{
 let calls=0;const window={PLOTS:{},Punkt:{okolica:async(n,z,p,r)=>{calls++;assert.equal(n,'osm');assert.equal(z,14);assert.equal(r,1000);if(p.lon===19)throw Error('offline');return {water:[f([ring(-2000,-2000,2000,2000)])]};}}};
 vm.runInNewContext(src,{window});const cover=window.PlaceEnvironment.cover,p={lon:18,lat:50},[a,b]=await Promise.all([cover(p,500),cover(p,1000)]);assert.equal(calls,1);assert.equal(a.water,100);assert.equal(b.water,100);assert.equal(a.year,null);assert.match(a.source,/OpenStreetMap/);assert.equal(await cover({lon:19,lat:50},500),null);assert.equal(await cover({lon:null,lat:50},500),null);assert.equal(calls,2);
});
test('Karta ma nazwane źródła, ograniczenia i nie podszywa się pod pomiar stężenia ani stan budowy',()=>{assert.match(src,/Samo sąsiedztwo zakładu nie wskazuje jego wpływu/);assert.match(src,/outer.open = false/);assert.match(src,/root\.ExtraLayers\?\.data\("eprtr"\)/);const terrain=fs.readFileSync('docs/terrain.js','utf8'),punkt=fs.readFileSync('docs/punkt.js','utf8');assert.match(terrain,/Nie jest to liczba unikatowych inwestycji ani potwierdzenie wydania pozwolenia czy rozpoczęcia budowy/);assert.match(punkt,/t\.pozwolenia = gunb == null \? null/);assert.match(terrain,/Dane GUNB chwilowo niedostępne/);});

test('Raport nie rozwija dodatku na żądanie ani nie drukuje kontrolek',()=>{assert.match(src,/outer.className = "pe-section"/);assert.match(fs.readFileSync('docs/place-environment.css','utf8'),/\.report \.pe-section\{display:none!important\}/);});
