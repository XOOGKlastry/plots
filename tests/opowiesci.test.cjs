// Opowieści: każda ma okładkę, pliki danych z niej istnieją, a zakładka jest w aplikacji i w mapapolski.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=path.join(__dirname,'../docs'),czytaj=f=>fs.readFileSync(path.join(D,f),'utf8'),A=czytaj('opowiesci.js'),B=czytaj('opowiesci-nowe.js');
test('okładka dla każdej opowieści',()=>{
  const ids=[...B.matchAll(/id: "(\w+)", kind: "wiz"/g),...A.matchAll(/id: "(\w+)", kind: "groups"/g)].map(m=>m[1]);
  assert.ok(ids.length>=11,ids.join());for(const i of ids)assert.ok(fs.existsSync(path.join(D,'img/opowiesci',i+'.webp')),i);
});
test('granice mają poprawne wielokąty działek po obu stronach i linię granicy',()=>{
  for(const i of [...B.matchAll(/pola\("(\w+)"/g)].map(m=>m[1])){const f=JSON.parse(czytaj(`data/opowiesci/granica_${i}.json`)).features;
    for(const s of 'prg')assert.ok(f.some(x=>x.properties.s===s),i+s);
    for(const x of f)if(x.geometry.type==='Polygon')assert.equal(typeof x.geometry.coordinates[0][0][0],'number',i);}
});
test('miejsca na granicy mają obszary państw i linię granicy',()=>{
  const m=[...B.matchAll(/miejsce\("(\w+)"/g)].map(x=>x[1]);assert.equal(m.length,3);
  for(const i of m){const s=JSON.parse(czytaj(`data/opowiesci/miejsce_${i}.json`)).features.map(x=>x.properties.s);for(const k of i==='trojkat'?'prag':'prg')assert.ok(s.includes(k),i+k);}
});
test('Słupca jest tylko w opowieści o granicy',()=>{assert.doesNotMatch(A,/slupca/i);});
test('zakładka Opowieści',()=>{assert.match(czytaj('dashboard.js'),/"opowiesci", "book-open"/);assert.match(czytaj('mapapolski/index.html'),/data-t="opowiesci"/);});
