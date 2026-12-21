// Warstwy z miejscami: dane pasują do kolorów, a opowieści z serii piątej wołają miejsca, które są w warstwach.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=path.join(__dirname,'../docs'),czytaj=f=>fs.readFileSync(path.join(D,f),'utf8');
const w={};vm.runInNewContext(czytaj('warstwy-miejsca.js'),{window:w});const K=w.MIEJSCA.K,ids=Object.keys(K).filter(i=>i!=='rolnictwo');
const dane=Object.fromEntries(ids.map(i=>[i,JSON.parse(czytaj(`data/miejsca/${i}.geojson`)).features]));
test('każdy punkt leży w Polsce albo tuż przy granicy, ma nazwę i znany rodzaj',()=>{
  for(const i of ids){assert.ok(dane[i].length>20,i);for(const f of dane[i]){const p=f.properties,[x,y]=f.geometry.coordinates;assert.ok(p.n,i);assert.ok(K[i][p.k],`${i} ${p.n} ${p.k}`);assert.ok(x>14&&x<24.4&&y>48.9&&y<55,`${i} ${p.n} ${x} ${y}`);if(p.it)assert.ok(p.il,`${i} ${p.n} bez licencji`);}}
});
test('miejsca z opowieści są w warstwach',()=>{
  const brak=[];let n=0;
  for(const s of [czytaj('opowiesci-piate.js'),czytaj('opowiesci-szoste.js')]){
  const cz=s.split(/const (\w) = seria\("(\w+)"/);
  for(let i=1;i<cz.length;i+=3){const id=cz[i+1],naz=new Set(dane[id].map(f=>f.properties.n));
    for(const m of cz[i+2].matchAll(/\bz: \[([^\]]*)\]/g))for(const q of m[1].matchAll(/"([^"]+)"/g)){n++;if(!naz.has(q[1].split('|')[0]))brak.push(id+': '+q[1]);}
    for(const m of cz[i+2].matchAll(/\bna: "([^"]+)"/g))if(!naz.has(m[1]))brak.push(id+': '+m[1]);}
  }
  assert.ok(n>200,n);assert.deepEqual(brak,[]);
});
test('warstwy są w panelu i w pamięci podręcznej',()=>{
  const r=czytaj('layer-regroup.js');for(const i of Object.keys(K))assert.ok(r.includes(`"x-${i}"`),i);
  const h=czytaj('index.html');assert.ok(h.indexOf('warstwy-miejsca.js')<h.indexOf('src="extra-layers.js"'));assert.match(czytaj('sw.js'),/warstwy-miejsca\.js/);
  const g=JSON.parse(czytaj('data/miejsca/rolnictwo.json'));assert.ok(Object.keys(g.g).length>2400);for(const z of g.z)assert.ok(K.rolnictwo[z[3]],z[2]);
});
