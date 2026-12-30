const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ctx = {window:{}}; vm.runInNewContext(fs.readFileSync('docs/warstwy-inwest-psi.js','utf8'),ctx);
const api=ctx.window.WARSTWY_INWEST_PSI;
const g=JSON.parse(fs.readFileSync('docs/data/inwestycje/psi.geojson'));
const x=JSON.parse(fs.readFileSync('docs/data/inwestycje/psi-powiaty.json'));
const sanitize=s=>String(s).replace(/[&<>"']/g,'');
const layer=api.warstwy({legendRow:items=>JSON.stringify(items),note:s=>s,link:(a,b)=>a+' '+b,esc:sanitize})[0];
test('Odrębne 14 obszarów obsługi i pełne 380 powiatów bez duplikatów',()=>{
 assert.equal(g.features.length,14); assert.equal(Object.keys(x.powiaty).length,380);
 const codes=x.zones.flatMap(z=>z.codes); assert.equal(codes.length,380); assert.equal(new Set(codes).size,380);
 for(const f of g.features){const z=x.zones.find(z=>z.id===f.properties.zone);assert.equal(z.codes.length,f.properties.countyCount);for(const code of z.codes) assert.equal(x.powiaty[code].zone,z.id);}
 assert.equal(x.powiaty['2477'].zone,3); assert.equal(x.powiaty['1465'].zone,7);
});
test('CRS84, prawdziwe zamknięte poligony w Polsce',()=>{
 const seen=new Set(); for(const f of g.features){assert.ok(!seen.has(f.properties.zone));seen.add(f.properties.zone);assert.ok(['Polygon','MultiPolygon'].includes(f.geometry.type));const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;assert.ok(polys.length);
 for(const poly of polys)for(const ring of poly){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));for(const [lon,lat] of ring){assert.ok(lon>=14&&lon<=25&&lat>=49-0.1&&lat<=55.1,[lon,lat]);}} }
});
test('Nowy akt prawa i nazwy dopiero od 01.01.2027 czasu polskiego',()=>{
 assert.equal(api.regime(new Date('2026-12-31T22:59:59Z')).index,0); assert.equal(api.regime(new Date('2026-12-31T23:00:00Z')).index,1);
 assert.equal(api.ZONES[0][1],'ARP S.A. – obszar 1'); assert.equal(api.ZONES[7][0],'Słupska SSE');
});
test('Warstwa klikalna w odpowiednim dziale z legendą i ograniczeniem skali, nie deklaruje dostępności działek',()=>{
 assert.equal(layer.id,'inv-psi'); assert.equal(layer.box,'investmentLayers'); assert.match(layer.legend(),/nie granice specjalnych stref ekonomicznych/); assert.match(layer.legend(),/baza.paih.gov.pl/);assert.ok(layer.layers('src').every(q=>q.maxzoom===12)); assert.match(layer.card({zone:3,countyCount:42}).title,/Katowicka/);assert.match(layer.card({zone:3,countyCount:42}).body,/nie potwierdza dostępności działek/);assert.equal(layer.card({zone:15}),null);
});
test('Trzy sprawdzone ogłoszenia i siedem działek ULDK; punkt orientacyjny tylko dla pakietu',()=>{
 const o=JSON.parse(fs.readFileSync('docs/data/inwestycje/psi-oferty.geojson')); const polygons=o.features.filter(q=>q.properties.kind==='parcel');const points=o.features.filter(q=>q.properties.kind==='offer');
 assert.equal(polygons.length,7);assert.equal(new Set(polygons.map(q=>q.properties.parcel)).size,7);assert.equal(points.length,3);
 for(const q of points){assert.equal(q.geometry.type,'Point');const a=polygons.filter(p=>p.properties.offer===q.properties.offer);assert.equal(a.length,q.properties.parcelCount);assert.ok(a.every(p=>p.properties.packageHa===q.properties.packageHa&&p.properties.source===q.properties.source));}
 for(const q of polygons){assert.ok(['Polygon','MultiPolygon'].includes(q.geometry.type));assert.match(q.properties.parcel,/^\d{6}_\d\.\d{4}\.\d+\/\d+$/);assert.match(q.properties.source,/^https:\/\//);}
 const l=api.warstwy({legendRow:items=>JSON.stringify(items),note:s=>s,link:(a,b)=>a+' '+b,esc:sanitize})[1];assert.equal(l.id,'inv-tereny');assert.equal(l.layers('source')[0].maxzoom,13);assert.ok(l.layers('source').slice(1).every(q=>q.minzoom===13));assert.match(l.card(polygons[0].properties).body,/5,5196 ha/);assert.match(l.card(polygons[0].properties).body,/160102_2\.0160\.83\/9/);assert.equal(l.card({...polygons[0].properties,source:'https://example.com/'}),null);
});
test('Przekroczony termin nie sugeruje sprzedaży ani dostępności',()=>{
 assert.match(api.offerStatus('2027-01-08',new Date('2027-01-07T22:59Z')),/przed nami/);assert.match(api.offerStatus('2027-01-08',new Date('2027-01-07T23:00Z')),/dzisiaj/);assert.match(api.offerStatus('2027-01-08',new Date('2027-01-08T23:00Z')),/minął/);
});
