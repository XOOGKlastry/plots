const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const M=require('../docs/mapa-dnia.js'),source=require('../scripts/mapa-dnia.cjs'),published=require('../docs/data/mapa-dnia/index.json'),model=require('../docs/municipality-model.js');
const read=f=>fs.readFileSync('docs/'+f,'utf8');
test('Map of the day: same six maps from source records, matching coverage and class counts',()=>{
  assert.equal(published.topics.length,6);assert.deepEqual(published.topics,source.topics.map(({values,...t})=>t));
  const shapes=model.decode(JSON.parse(read('data/municipalities.topojson')));
  assert.equal(shapes.length,2479);assert.deepEqual(shapes.map(x=>x.id).sort(),[...source.units].sort());
  for(const t of source.topics){
    const map=JSON.parse(read('data/mapa-dnia/'+t.id+'.json'));
    assert.deepEqual(map,{id:t.id,values:t.values});assert.equal(Object.keys(map.values).length,t.count);
    assert.ok(Object.keys(map.values).every(k=>source.units.includes(k)));
    const counts=t.classes.map((_,i)=>Object.values(map.values).filter(v=>v[0]===i).length);
    assert.deepEqual(counts,t.counts);assert.equal(counts.reduce((x,y)=>x+y),t.count);
    assert.ok(t.note&&t.source&&t.period&&t.examples.length);
    for(const a of t.examples)assert.equal(a.info,map.values[a.k][1]);
  }
});
test('Map of the day: explicit Warsaw calendar and stable archive link',()=>{
  const dates=['2026-12-28T22:59:59Z','2026-12-28T23:00:00Z'].map(x=>new Date(x));
  assert.equal(M.choose(published.topics,null,dates[1]).id,'mieszkania-ludnosc');
  assert.notEqual(M.choose(published.topics,null,dates[0]).id,M.choose(published.topics,null,dates[1]).id);
  assert.equal(M.choose(published.topics,'gryfy',dates[0]).id,'gryfy');
  assert.equal(M.topicUrl('https://xoogklastry.github.io/plots/?stat=abc','gryfy'),'https://xoogklastry.github.io/plots/?mapadnia=gryfy');
});
test('Map of the day: LAEA centre, orientation and fitted shape bounds',()=>{
  assert.deepEqual(M.project(19,52),[0,0]);assert.ok(M.project(20,52)[0]>0);assert.ok(M.project(19,53)[1]>0);
  const a=model.decode(JSON.parse(read('data/municipalities.topojson'))),l=M.layout(a);
  for(const f of l.fs)for(const p of f.polygons)for(const r of p)for(const v of r){const [x,y]=l.point(v);assert.ok(x>=0&&x<=M.W&&y>=0&&y<=M.H);}
});
test('Map of the day: integrated in Polska panel, old pages redirect, cache versions agree',()=>{
  assert.match(read('index.html'),/id="mapaDniaOpen"/);assert.match(read('index.html'),/id="mapaDniaDialog"/);
  assert.match(read('mapapolski/wstep.js'),/href="\?mapadnia=1/);assert.match(read('pigulka.html'),/location.replace/);
  for(const asset of ['mapa-dnia.js?v=2','mapa-dnia.css?v=1','data/mapa-dnia/index.json?v=1',...published.topics.map(t=>'data/mapa-dnia/'+t.id+'.json?v=1')])assert.ok(read('sw.js').includes('"'+asset+'"'));
});
