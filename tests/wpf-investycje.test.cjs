const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname,"..");
const read = f=>JSON.parse(fs.readFileSync(path.join(root,f),"utf8"));
const data=read("docs/data/wpf/plany.json");
const gminy=read("docs/data/gminy.json").gminy;
const pilot=read("docs/data/wpf/projekty.geojson");
const m=require("../docs/warstwy-wpf.js");
test("WPF: dokładny TERYT 2479 JST x 4 roczniki, miasta na prawach powiatu bez duplikatów",()=>{
  assert.equal(Object.keys(data.g).length,2479);
  assert.deepEqual(Object.keys(data.g).sort(),gminy.map(x=>x.k).sort());
  assert.equal(Object.values(data.g).filter(g=>g.mnp).length,66);
  for(const [k,g] of Object.entries(data.g)) for(const y of m.YEARS){
    const [t,i,l]=g.y[y];
    assert.ok(t>0,k+" "+y);
    assert.ok(i>=0&&i<=t);
    assert.ok(l>=0&&l<=t);
  }
  assert.equal(data.source.date,"2026-09-30");
  assert.deepEqual(data.g["2477011"].y["2026"],[1589232354.53,344563050.94,323655935.3]);
});
test("Kartogram normalizowany, 0 i brak danych osobno, klasy stałe między latami",()=>{
  assert.equal(m.share(100,30),30);
  assert.equal(m.share(100,0),0);
  assert.equal(m.share(0,0),null);
  assert.equal(m.share(100,null),null);
  assert.equal(m.share(100,101),null);
  assert.deepEqual([0,.01,9.999,10,19.999,20,29.999,30,100,null].map(m.classIndex),[0,1,1,2,2,3,3,4,4,5]);
  assert.equal(m.paint(2027)[1][1],"c2027");
  const fc=m.makeGeo([{id:"2477011",polygons:[[[[1,2],[3,4],[1,2]]]]},{id:"bad",polygons:[]}],data);
  assert.equal(fc.features[0].properties.t2026,1589232354.53);
  assert.equal(fc.features[1].properties.c2027,5);
});
test("Pilotaż Tychy: prawdziwy punkt oficjalny wewnątrz działki ULDK; nie przypisuje zakresu robót",()=>{
  const [pt,poly]=pilot.features;
  const [x,y]=pt.geometry.coordinates, ring=poly.geometry.coordinates[0];
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i], [xj,yj]=ring[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  assert.ok(inside);
  assert.deepEqual(ring[0],ring.at(-1));
  assert.equal(pt.properties.parcel,"247701_1.0001.AR_2.5109/70");
  assert.equal(pt.properties.y2027,28925000);
  assert.match(pt.properties.parcelNote,/Nie jest to potwierdzony pełny zakres/);
  assert.match(pt.properties.sourcePoint,/umtychy.pl/);
  assert.match(pt.properties.sourceWpf,/bip.umtychy.pl/);
  assert.match(pt.properties.sourceParcel,/uldk.gugik.gov.pl/);
});
test("Kontrakt ExtraLayers: pilot przed choropletem, grupowanie, poprawna legenda i karta źródłowa",()=>{
  const [a,b]=m.warstwy({legendRow:JSON.stringify,note:String,link:(a,b)=>a+b,esc:String,map:{}});
  assert.equal(a.id,"inv-wpf-projekty");
  assert.equal(b.id,"inv-wpf");
  assert.equal(a.box,"investmentLayers");
  assert.equal(b.box,"investmentLayers");
  assert.equal(a.layers("s")[0].minzoom,13);
  assert.equal(b.layers("s")[0].maxzoom,13);
  assert.match(a.legend(),/Pilotaż/);
  assert.match(b.legend(),/nie lokalizację inwestycji lub działek/);
  assert.match(a.card(pilot.features[0].properties).body,/Nie jest to potwierdzony pełny zakres/);
  assert.match(b.card(m.flat("2477011",data.g["2477011"])).body,/nie wskazują konkretnej działki/);
});
