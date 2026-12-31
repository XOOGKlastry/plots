// Warstwy z miejscami: dane pasują do kolorów, a opowieści z serii piątej wołają miejsca, które są w warstwach.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=path.join(__dirname,'../docs'),czytaj=f=>fs.readFileSync(path.join(D,f),'utf8');
const w={};vm.runInNewContext(czytaj('warstwy-miejsca.js'),{window:w});const K=w.MIEJSCA.K,ids=Object.keys(K).filter(i=>i!=='rolnictwo'&&i!=='kapliczki'&&!['przejazdy','kominy','zaklady','brody','szkoly','apteki'].includes(i));
const dane=Object.fromEntries(ids.map(i=>[i,JSON.parse(czytaj(`data/miejsca/${i}.geojson`)).features]));
test('każdy punkt leży w Polsce albo tuż przy granicy, ma nazwę i znany rodzaj',()=>{
  for(const i of ids){assert.ok(dane[i].length>20,i);for(const f of dane[i]){const p=f.properties,c=f.geometry.coordinates;assert.ok(p.n,i);if(p.k==="z")continue;assert.ok(K[i][p.k],`${i} ${p.n} ${p.k}`);for(const [x,y] of f.geometry.type==="Point"?[c]:c.flat())assert.ok(x>14&&x<24.4&&y>48.9&&y<55,`${i} ${p.n} ${x} ${y}`);if(p.it)assert.ok(p.il,`${i} ${p.n} bez licencji`);}}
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
test('kapliczki: zwarta tablica, punkty w Polsce, znany rodzaj i bez telefonów',()=>{
  const L=JSON.parse(czytaj('data/miejsca/kapliczki.json'));assert.ok(L.length>50000);
  for(const [x,y,k,l,n,t,o] of L){assert.ok(x>14&&x<24.4&&y>48.9&&y<55,`${x} ${y}`);assert.ok(K.kapliczki[k]);assert.ok(!l||l>=1400&&l<=2026,l);assert.doesNotMatch([n,t,o].join(' '),/\+48|@/);}
});
test('przejazdy: zwarta tablica, kąt poniżej 60 stopni, znany rodzaj torów',()=>{
  const d=JSON.parse(czytaj('data/miejsca/przejazdy.json'));assert.ok(d.p.length>3500&&d.linie<d.razem);
  for(const [x,y,kat,t] of d.p){assert.ok(x>14&&x<24.4&&y>48.9&&y<55,`${x} ${y}`);assert.ok(kat>=0&&kat<=60,kat);assert.ok("gwb".includes(t),t);}
  assert.equal(d.p.filter(q=>q[3]==='g').length,2312); // tę liczbę podaje opowieść „Pod ostrym kątem”
});
test('kominy, zakłady, promy i brody: zwarte tablice w granicach Polski',()=>{
  const wPl=(x,y)=>assert.ok(x>14&&x<24.4&&y>48.9&&y<55,`${x} ${y}`);
  const {n,p}=JSON.parse(czytaj('data/miejsca/kominy.json'));assert.ok(p.length>16000);
  for(const [x,y,r,h,i] of p){wPl(x,y);assert.ok([0,1,2,3].includes(r));assert.ok(h>=0&&h<=360,h);assert.ok(i===-1||n[i],i);}
  assert.equal(Math.max(...p.filter(q=>q[2]===0).map(q=>q[3])),306); // Jaworzno
  const z=JSON.parse(czytaj('data/miejsca/zaklady.json'));assert.ok(z.length>4000);
  for(const [x,y,k,a,nz,,,O] of z){wPl(x,y);assert.ok(K.zaklady[k],k);assert.ok(a>=5&&nz);for(const r of O){assert.ok(r.length>=6&&r.length%2===0);wPl(r[0]/1e5,r[1]/1e5);}}
  const b=JSON.parse(czytaj('data/miejsca/brody.json'));for(const q of b){wPl(q[0],q[1]);assert.ok(q[2]>=0&&q[2]<=2);}
  assert.equal(b.filter(q=>q[2]===0).length,2801); // liczba z opisu warstwy
  for(const t of [n.join(' '),z.map(q=>q[4]).join(' ')])assert.doesNotMatch(t,/@|\+48/);
});
test('warstwy są w panelu i w pamięci podręcznej',()=>{
  const r=czytaj('layer-regroup.js');for(const i of Object.keys(K))assert.ok(r.includes(`"x-${i}"`),i);
  const h=czytaj('index.html');assert.ok(h.indexOf('warstwy-miejsca.js')<h.indexOf('src="extra-layers.js?v=7"'));assert.match(czytaj('sw.js'),/warstwy-miejsca\.js/);
  const g=JSON.parse(czytaj('data/miejsca/rolnictwo.json'));assert.ok(Object.keys(g.g).length>2400);for(const z of g.z)assert.ok(K.rolnictwo[z[3]],z[2]);
});
test('2026/27: dziewięć aktywnych klubów, Arena Sanok pozostaje lodowiskiem',()=>{
  const F=dane.hokej, active=F.filter(f=>f.properties.k==='1');
  assert.equal(active.length,9);
  const arena=F.find(f=>f.properties.n==='Arena Sanok');
  assert.equal(arena.properties.k,'s');
  assert.match(arena.properties.o,/utracił licencję/);
  const jkh=active.find(f=>f.properties.n==='JKH GKS Jastrzębie');
  assert.match(jkh.properties.s,/nieczynny/);
  assert.match(jkh.properties.o,/Karwinie/);
  assert.deepEqual(jkh.geometry.coordinates,[18.57714,49.94636]);
  assert.equal(jkh.properties.it,'Lodowisko jastor.JPG');
  const H={krok:(title,o)=>({title,async draw(){return {feats:[],html:o.t}}}),pt:(coordinates,properties)=>({geometry:{coordinates},properties})};
  vm.runInNewContext(czytaj('opowiesci-piate.js'),{window:w,console});
  const story=w.OPOWIESCI_PIATE({json:async f=>JSON.parse(czytaj(f)),esc:String},H).find(s=>s.id==='hokej');
  return story.steps[0].draw().then(r=>{
    assert.equal(r.feats.length,9);
    assert.ok(r.feats.every(f=>!f.properties.t.includes('Sanok')));
    assert.ok(r.feats.some(f=>f.properties.t.includes('Karwinie')));
    assert.match(r.html,/zostało dziewięć/);
  });
});
test('Toropol ma jeden punkt przy Barlickiego, Toyota Park i trzy tyskie tafle pozostają osobne',()=>{
  const F=dane.hokej, tor=F.filter(f=>/Toropol/.test(f.properties.n));
  assert.equal(tor.length,1);
  assert.deepEqual(tor[0].geometry.coordinates,[17.91716,50.66583]);
  assert.equal(tor[0].properties.it,'Toropol Opole.jpg');
  assert.equal(tor[0].properties.ia,'Adaś17');
  assert.equal(tor[0].properties.il,'CC BY-SA 3.0');
  assert.ok(F.some(f=>f.properties.n==='Lodowisko w Toyota Park'));
  assert.equal(F.filter(f=>f.properties.k==='o' && /Tychy/.test(f.properties.o)).length,3);
  const layers=w.MIEJSCA.warstwy({legendRow:()=>'',note:String,link:(url,label)=>url+' '+label,esc:String});
  const card=layers.find(l=>l.id==='hokej').card;
  assert.match(card(tor[0].properties).body,/mosir\.opole\.pl/);
  assert.match(card(F.find(f=>f.properties.n==='JKH GKS Jastrzębie').properties).body,/jkh\.pl\/\/terminarz/);
  assert.match(card(F.find(f=>f.properties.n==='Lodowisko pod Żyrafą').properties).body,/mosir\.tychy\.pl\/193/);
});
// Funkcja pomocnicza o tej samej nazwie potrafi zasłonić wczytywanie: każda warstwa z własnym fetch musi się wczytać z pliku.
test('warstwy z tabel w JSON-ie wczytują się i dają obiekty',async()=>{
  const okno={},f=async u=>({ok:true,json:async()=>JSON.parse(czytaj(u.split('?')[0]))}),piaskownica={window:okno,fetch:f,document:{body:{classList:{contains:()=>false}}},matchMedia:()=>({matches:true}),setTimeout,clearTimeout,AbortSignal,console};
  vm.runInNewContext(czytaj('warstwy-miejsca.js'),piaskownica);const zebrane=okno.MIEJSCA.warstwy({legendRow:()=>'',note:String,link:(url,label)=>url+' '+label,esc:String}),ile=[];
  for(const id of ['kominy','zaklady','brody']){const L=zebrane.find(l=>l.id===id);assert.ok(L?.fetch,id);const g=await L.fetch();ile.push(g.features.length);assert.ok(g.features.length>500,id+' '+g.features.length);}
  assert.equal(ile.length,3);
});
