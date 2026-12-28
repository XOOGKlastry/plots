// Opowieści: każda ma okładkę, pliki danych z niej istnieją, a zakładka jest w aplikacji i w mapapolski.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=path.join(__dirname,'../docs'),czytaj=f=>fs.readFileSync(path.join(D,f),'utf8'),A=czytaj('opowiesci.js'),B=czytaj('opowiesci-nowe.js'),C=czytaj('opowiesci-kolejne.js')+czytaj('opowiesci-trzecie.js')+czytaj('opowiesci-czwarte.js')+czytaj('opowiesci-piate.js')+czytaj('opowiesci-szoste.js')+czytaj('opowiesci-siodme.js')+czytaj('opowiesci-osme.js')+czytaj('opowiesci-dziewiate.js');
test('okładka dla każdej opowieści',()=>{
  const ids=[...B.matchAll(/id: "(\w+)", kind: "wiz"/g),...C.matchAll(/S\("(\w+)", "(?:historia|miasta|kultura|sport|praca|droga|ludzie|przyroda)"/g),...A.matchAll(/id: "(\w+)", kind: "groups"/g)].map(m=>m[1]).concat('tychy');
  assert.ok(ids.length>=92,ids.join());for(const i of ids)assert.ok(fs.existsSync(path.join(D,'img/opowiesci',i+'.webp')),i);
});
test('granice mają poprawne wielokąty działek po obu stronach i linię granicy',()=>{
  for(const i of [...B.matchAll(/pola\("(\w+)"/g)].map(m=>m[1])){const f=JSON.parse(czytaj(`data/opowiesci/granica_${i}.json`)).features;
    for(const s of 'prg')assert.ok(f.some(x=>x.properties.s===s),i+s);
    for(const x of f)if(x.geometry.type==='Polygon')assert.equal(typeof x.geometry.coordinates[0][0][0],'number',i);}
});
test('miejsca na granicy mają obszary państw i linię granicy',()=>{
  const m=[...B.matchAll(/miejsce\("(\w+)"/g)].map(x=>x[1]);assert.equal(m.length,4);
  for(const i of m){const s=JSON.parse(czytaj(`data/opowiesci/miejsce_${i}.json`)).features.map(x=>x.properties.s);for(const k of i==='trojkat'?'prag':i==='michalowice'?'arg':'prg')assert.ok(s.includes(k),i+k);}
});
test('Słupca jest tylko w opowieści o granicy',()=>{assert.doesNotMatch(A,/slupca/i);});
test('zakładka Opowieści',()=>{assert.match(czytaj('dashboard.js'),/"opowiesci", "book-open"/);assert.match(czytaj('index.html'),/data-t="opowiesci"/);});
test('zdjęcia w opowieściach: każdy klucz jest w kolejne.json i ma autora oraz licencję',()=>{
  const F=JSON.parse(czytaj('data/opowiesci/kolejne.json')).foto,k=[...(B+C).matchAll(/(?:fo\(|[{ ]f: )"(\w+)"/g)].map(m=>m[1]);
  assert.ok(k.length>180,k.length);for(const i of k){assert.ok(F[i],i);assert.ok(F[i][0]&&F[i][2],i);}
});
test('pliki danych z nowych opowieści istnieją',()=>{
  for(const m of C.matchAll(/gj\("([\w/.-]+)"/g))assert.ok(fs.existsSync(path.join(D,'data',m[1])),m[1]);
  for(const m of C.matchAll(/D\("(\w+)"\)/g))assert.ok(fs.existsSync(path.join(D,'data/opowiesci',m[1]+'.json')),m[1]);
});
test('w opowieściach znikają pozostałe warstwy mapy',()=>{
  const s=czytaj('solo-mode.js');for(const k of ['op-open','op-menu-on'])assert.ok(s.includes(`"${k}"`),k);assert.match(A,/SoloMode\?\.refresh\(\)/);assert.match(A,/setBasemap\("map"/);
});

test('punkty opowieści: zdjęcia, przejście na mapę i powrót',()=>{
  const m=czytaj('side-modules.js'),p=czytaj('opowiesci-punkty.js');
  assert.ok(m.indexOf('opowiesci-punkty.js')>0&&m.indexOf('opowiesci-punkty.js')<m.indexOf('"opowiesci.js')||/opowiesci-punkty\.js[\s\S]*opowiesci\.js/.test(m));
  assert.match(p,/Zobacz na mapie/);assert.match(p,/Wróć do opowieści/);assert.match(czytaj('app.js'),/contains\("op-open"\)/);
});
test('wstęp portalu: raz, z pominięciem i bez przeszkadzania odnośnikom do gmin',()=>{
  const h=czytaj('index.html'),w=czytaj('mapapolski/wstep.js'),sw=czytaj('sw.js'),v=h.match(/wstep\.js\?v=\d+/)[0];
  assert.ok(sw.includes('mapapolski/'+v));assert.match(h,/\[\.\.\.u\.searchParams\.keys\(\)\]\.every\(k=>k==="lang"\) && !u\.hash && !localStorage/);assert.match(w,/Pomiń/);
  assert.equal(JSON.parse(czytaj('mapapolski/kropki.json')).length,2479);
});

test('przyciski miejsc są na końcu karty, pod tekstem opowieści',()=>{
  assert.ok(A.indexOf('class="op-sc"')<A.indexOf('class="op-mjs"')&&A.indexOf('class="op-mjs"')<A.indexOf('<nav class="op-nav"'));
});
test('nowy znak: logotyp, symbol i ikony istnieją, starego logo nikt nie woła',()=>{
  const h=czytaj('index.html'),m=JSON.parse(czytaj('manifest.webmanifest'));
  for(const f of ['logo.svg','ikona.svg'])assert.match(czytaj('mapapolski/'+f),/^<svg /);
  for(const t of [h,czytaj('mapapolski/wstep.js'),czytaj('sw.js')])assert.doesNotMatch(t,/logo\.png/);
  for(const f of ['mapapolski/logo.svg','mapapolski/ikona.svg','icons/icon.svg'])assert.match(czytaj(f),/fill="#254B5D"/,f+' z aktualnym logotypem Polskiego Atlasu');
  for(const i of m.icons)assert.ok(fs.existsSync(path.join(D,i.src)),i.src);
});
test('telefon: opowieść przewija się palcem, przyciski zostają',()=>{
  assert.match(A,/function gesty\(card\)/);assert.match(A,/passive: false/);assert.match(A,/scrollHeight - 2/);assert.match(A,/prefers-reduced-motion/);
  assert.match(A,/class="op-prev" aria-label="Wstecz"/);assert.match(A,/class="op-pas"/);
});
test('lodowiska: Tychy, Murcki i nowe rodzaje',()=>{
  const F=JSON.parse(czytaj('data/miejsca/hokej.geojson')).features,k=n=>F.find(f=>f.properties.n===n)?.properties.k;
  for(const n of ['Lodowisko pod Żyrafą','Lodowisko w Paprocanach','Lodowisko przy ul. Brzozowej'])assert.equal(k(n),'o',n);
  assert.equal(k('Lodowisko w Murckach'),'z');assert.match(F.find(f=>f.properties.n==='Lodowisko w Murckach').properties.o,/Pełnowymiarowe lodowisko zewnętrzne/);
  const w=czytaj('warstwy-miejsca.js').match(/hokej: \{[^\n]*/)[0];for(const r of new Set(F.map(f=>f.properties.k)))assert.ok(new RegExp(`[ {]${r}: \\[`).test(w),r);
});
test('podpowiedzi: palec, „Czytaj dalej”, wyjście do mapy, wstęp prezentacji, Działy w górnym rzędzie',()=>{
  assert.match(A,/class="op-palec"/);assert.match(A,/class="op-wie nie"/);assert.match(A,/wyj\.onclick = \(\) => punkty\.maDokad\(\) \? punkty\.naWidok\(\) : leave\(\)/);
  const P=czytaj('prezentacja.js');assert.match(P,/await wstep\(\); if \(ss !== sid \|\| !ui\) return;/);assert.match(P,/pzPuls/);
  assert.match(czytaj('index.html'),/<div class="ds-top">.*?id="closeGmina".*?id="catAll"/);
  assert.match(czytaj('gmina-wiki.js'),/async function standouts/);
});
test('telefon: „Dalej” na dole opowieści i karta gminy z widocznymi przyciskami',()=>{
  assert.match(A,/class="op-next"/);assert.match(A,/closest\("\.op-next"\)\) przewin\(1, "X"\)/);
  assert.match(czytaj('app.js'),/querySelector\("\.gmina-more"\)/);
});
test('etykiety: własny krój Barlow, pliki glifów na miejscu, podkład bez zmian',()=>{
  const {readdirSync,existsSync}=require('node:fs'),D=__dirname+'/../docs/';
  for(const f of readdirSync(D).filter(f=>f.endsWith('.js')))assert.doesNotMatch(czytaj(f),/text-font["']: ?\[["']Noto/,f);
  for(const k of ['Medium','SemiBold'])for(const z of ['0-255','256-511','8192-8447'])assert.ok(existsSync(`${D}czcionki/Barlow Semi Condensed ${k}/${z}.pbf`));
  assert.match(czytaj('styles/map-light.json'),/Noto Sans/);
});
test('przeciąganie: szara zasłona bez napisów, strzałka pokazuje kierunek',()=>{
  assert.match(A,/<div class="op-zas" aria-hidden="true"><i>\$\{ic\("caret-down"\)\}<\/i><\/div>/);assert.match(A,/zaslona\(g\.d > 0 && !idx \? 0 : g\.d, g\.os\)/);assert.match(A,/Math\.abs\(d\) > PROG \|\| szybko/);assert.match(A,/const koniec = e => \{ odslon\(\)/);
});
test('telefon: tekst na całą szerokość, karta dopasowana do treści, powrót do listy nad mapą',()=>{
  assert.match(A,/function dopasuj\(/);assert.match(A,/--op-h/);assert.match(A,/op-wyj op-lista/);assert.match(A,/dolem\(\) \? sc\.append\(ui\.mjs\)/);
});
test('klasy na <body> nie zderzają się z klasami części karty (znikała cała strona)',()=>{
  const P=czytaj('opowiesci-punkty.js'),body=[...(A+P).matchAll(/document\.body\.classList\.(?:add|toggle)\("([\w-]+)"/g)].map(m=>m[1]),czesci=new Set([...(A+P).matchAll(/class="([^"$]+)"/g)].flatMap(m=>m[1].split(' ')));
  assert.ok(body.includes('op-powrot-on'));for(const k of body)assert.ok(!czesci.has(k),k);
});
test('dymek z wartością gminy znika po zmianie kroku',()=>{assert.match(A,/punkty\.zamknij\(\); obiekty = null; krokD = null; window\.ListaObiektow\.zamknij\(true\); if \(tip\) tip\.hidden = true;/);});
test('przyciski map: wspólne dla działki i punktów, brak przy położeniu przybliżonym',()=>{
  const E=czytaj('extra-layers.js');assert.match(E,/c\.blisko \? "" : app\.navButtons/);for(const f of ['energy.js','service-places.js','distance-module.js'])assert.match(czytaj(f),/app\.navButtons\(/,f);
  const F=JSON.parse(czytaj('data/granice/klimat_stacje.geojson')).features,m=F.find(f=>f.properties.n==='Katowice-Muchowiec');
  assert.ok(Math.hypot(m.geometry.coordinates[0]-19.03,m.geometry.coordinates[1]-50.24)<.02&&!m.properties.pr);assert.ok(F.filter(f=>f.properties.s===1).every(f=>!f.properties.pr));
});
test('wycinki dawnych map: każdy ma obrazek, krok w opowieściach i znane źródło',()=>{
  const fs=require('node:fs'),path=require('node:path'),d=path.join(__dirname,'..','docs'),W=JSON.parse(czytaj('data/opowiesci/wycinki.json')),T=fs.readdirSync(d).filter(f=>/^opowiesci.*\.js$/.test(f)).map(czytaj).join('\n'),wydania=JSON.parse(czytaj('data/stare/p/index.json'));
  assert.ok(Object.keys(W).length>90);
  for(const [k,[plik,zrodlo,,at,km]] of Object.entries(W)){assert.ok(fs.existsSync(path.join(d,'img/wycinki',plik+'.webp')),plik);assert.ok(T.includes(JSON.stringify(k.split('|')[1])),k);assert.ok(zrodlo==='topo'||/^orto:\d{4}$/.test(zrodlo)||wydania[zrodlo]||/^z(mtb|wig)_\d{4}$/.test(zrodlo),zrodlo);assert.ok(at[0]>14&&at[0]<24.2&&at[1]>49&&at[1]<55&&km>0,k);}
  assert.match(A,/pasekPodkladow/);
});
test('krasnale na mapie: położenie z OpenStreetMap, bez zdjęć i odnośników, wiewiórki z Orzesza',()=>{
  const F=JSON.parse(czytaj('data/opowiesci/krasnale.json')).features;assert.ok(F.length>700);for(const f of F)assert.ok(Object.keys(f.properties).every(k=>['n','r','a'].includes(k)));
  const O=czytaj('opowiesci-osme.js');assert.match(O,/położenie krasnali: © OpenStreetMap/);assert.match(O,/Wiewiórki z Orzesza/);
});
