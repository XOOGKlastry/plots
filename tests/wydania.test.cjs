const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),{ktore}=require('../docs/wydanie.js'),{zamien,DODATKI,DUZE}=require('../scripts/buduj-atlas.cjs');
const DZIALKI=/dział(ka|ki|kę|kach|kami|ek|ce)(?![a-ząćęłńóśźż])/i;
const punkt=(w,extra={})=>{const c={window:{WYDANIE:w,PLOTS_CONFIG:{KAFLE_URL:'https://x.example/kafle/'}},maplibregl:{addProtocol(){}},URL,TextDecoder,DataView,Uint8Array,AbortSignal,setTimeout,clearTimeout,console,...extra};vm.runInNewContext(read('punkt.js'),c);return c.window.Punkt;};
test('bez parametru zawsze atlas; działki z linku, z sesji po odświeżeniu i po powrocie z arkusza; własna domena ma zawsze atlas',()=>{
 assert.equal(ktore(null,null,'navigate',false),'atlas');assert.equal(ktore('dzialki',null,'navigate',false),'dzialki');
 assert.equal(ktore(null,'dzialki','navigate',false),'atlas');assert.equal(ktore(null,'dzialki','navigate',true),'dzialki');assert.equal(ktore(null,'dzialki','reload',false),'dzialki');
 assert.equal(ktore('atlas','dzialki','navigate',true),'atlas');assert.equal(ktore('inne',null,'navigate',false),'atlas');
 assert.equal(ktore('dzialki','dzialki','reload',true,'atlas'),'atlas');
});
test('/dzialki/ otwiera pełną mapę i zachowuje parametry; oba nowe moduły są w pakiecie offline przed mapą',()=>{
 const p=read('dzialki/index.html');assert.match(p,/wydanie/);assert.match(p,/location\.(search|hash)/);assert.match(p,/noindex/);
 const h=read('index.html'),sw=read('sw.js');for(const f of ['wydanie.js','punkt.js']){const v=h.match(new RegExp(f.replace('.','\\.')+'\\?v=\\d+'))[0];assert.ok(sw.includes('"'+v+'"'),v);assert.ok(h.indexOf('src="'+f)<h.indexOf('src="app.js'),f);}
});
test('wprowadzenie, ekran startowy, opis strony i strony gmin nie mówią o działkach',()=>{
 for(const f of ['mapapolski/wstep.js','mapapolski/index.html','mapapolski/asystent.html','manifest.webmanifest','g/2477011.html','g/index.html'])assert.doesNotMatch(read(f),DZIALKI,f);
 const h=read('index.html'),i=h.indexOf('<div id="cadastralLayers"'),j=h.indexOf('id="legendDetails"');assert.ok(i>0&&j>i);assert.doesNotMatch(h.slice(0,i)+h.slice(j),DZIALKI);assert.match(read('layer-ui.js'),/if\(!dz\)\{cadastral\.remove\(\)/); // ten dział atlas usuwa, zanim pokaże panel
 assert.doesNotMatch(fs.readFileSync('scripts/strony_gmin.py','utf8'),/Mapa działek/);
});
test('atlas nie zna adresu serwera działek, a pytania tylko dla niego odrzuca; wydanie z działkami dalej pyta serwer',async()=>{
 const a=read('app.js');assert.match(a,/BASE = !DZ \? "" :/);assert.match(a,/if \(DZ\) \{ map\.addSource\("dzialki"/);
 await assert.rejects(async()=>punkt('atlas').api('/api/at?lon=1&lat=2'));assert.equal(await punkt('dzialki').api('/api/at?lon=1&lat=2'),null);
 assert.equal(punkt('atlas').zrodlo('spis','GUS').url,'pmtiles://https://x.example/kafle/spis.pmtiles');assert.equal(punkt('atlas').zrodlo('egms','').type,'raster');
});
test('adres wpisany różnie trafia do usługi GUGiK jako „miejscowość, ulica numer”',()=>{
 const W=q=>[...punkt('atlas').test.warianty(q)];
 for(const q of ['Nowogrodzka 10 Warszawa','Nowogrodzka 10, Warszawa','ul. Nowogrodzka 10, 00-511 Warszawa','Warszawa Nowogrodzka 10'])assert.ok(W(q).includes('Warszawa, Nowogrodzka 10'),q+' → '+W(q).join(' | '));
 assert.ok(W('Nowa Brzeźnica Kościuszki 1').includes('Nowa Brzeźnica, Kościuszki 1'));assert.ok(W('Dubidze 12').includes('Dubidze 12'));for(const q of ['a','Tychy al. Niepodległości 49','x y z 1 k l m'])assert.ok(W(q).length<=6);
});
test('czytnik kafla i geometria punktu: przycięcie, pole i odległość',()=>{
 const {mvt,przytnij,pole,odl}=punkt('atlas').test;
 // kafel z jedną warstwą „a”: kwadrat 10×10 z polem n=7
 const v=(f,b)=>[f<<3|2,b.length,...b],z=n=>n<<1^n>>31,geo=[9,z(0),z(0),26,z(10),z(0),z(0),z(10),z(-10),z(0),15],feat=[...v(2,[0,0]),24,3,...v(4,geo)];
 const L=[...v(1,[97]),...v(2,feat),...v(3,[110]),...v(4,[40,7]),40,128,32,120,2],w=mvt(new Uint8Array(v(3,L)));
 const f=w.a[0];assert.equal(f.p.n,7);assert.equal(f.t,3);assert.equal(Math.abs(pole(f.g[0].slice(0,4))),100);
 const K=[[5,-5],[20,-5],[20,20],[5,20]],P=przytnij([[0,0],[10,0],[10,10],[0,10],[0,0]],K);assert.equal(Math.abs(pole(P)),50);
 assert.equal(odl({t:2,g:[[[3,-5],[3,5]]]}),3);
});
test('paczka pod własną domenę: nowe adresy, brak serwera działek, duże pliki z magazynu, stare linki przekierowane',()=>{
 const A='https://polskiatlas.pl',c=zamien('config.js',read('config.js'),A);assert.match(c,/WYDANIE: "atlas"/);assert.match(c,/TILES_URL: ""/);assert.doesNotMatch(c,/trycloudflare|wydania z działkami/i);
 vm.runInNewContext(c,{window:{}});assert.match(c,/KAFLE_URL: "https/);
 const k=zamien('config.js',read('config.js'),A,{},'https://mapy.polskiatlas.pl');assert.match(k,/STARE_URL: "https:\/\/mapy\.polskiatlas\.pl\/stare"/);assert.match(k,/KAFLE_URL: "https:\/\/mapy\.polskiatlas\.pl\/kafle"/);assert.doesNotMatch(k,/https:\/\/pub-[0-9a-f]+\.r2/);
 for(const f of ['index.html','robots.txt','sitemap.xml','report.js','herby-mapa.js','dostepnosc.html','katalog.html','g/2477011.html']){const t=zamien(f,read(f),A);assert.doesNotMatch(t,/github\.io\/plots/,f);assert.match(t,/polskiatlas\.pl/,f);}
 assert.match(zamien('index.html',read('index.html'),A),/rel="canonical" href="https:\/\/polskiatlas\.pl\/"/);assert.equal(JSON.parse(zamien('manifest.webmanifest',read('manifest.webmanifest'),A)).id,'/');
 assert.match(zamien('index.html',read('mapapolski/wstep.js'),A),/xoogklastry\.github\.io\/Miasta-pl/);
 const e=zamien('x.js',read('extra-layers.js')+read('warstwy-miejsca.js'),A,Object.fromEntries(DUZE.map(f=>[f,'https://k/'+f.split('/').pop()])));for(const f of DUZE)assert.ok(!e.includes('"'+f),f);assert.match(e,/"https:\/\/k\/herby\.pmtiles\?v=/);
 assert.match(DODATKI(A)._redirects,/\/plots\/\* \/:splat 301/);
});
test("hosting preview bez indeksowania, przekierowanie gry do wskazanego hosta i kontrolowany URL",()=>{
 const {zamien,DODATKI,zrodlo}=require("../scripts/buduj-atlas.cjs"),O="https://polskiatlas.pl",G="https://gra.polskiatlas.pl";
 const t=zamien("index.html","<head><a href=\"https://xoogklastry.github.io/Miasta-pl/gry.html\">",O,{},"",G,true);
 assert.match(t,/noindex,nofollow/);assert.match(t,/gra\.polskiatlas\.pl\/gry\.html/);assert.match(DODATKI(O,true)._headers,/X-Robots-Tag: noindex/);assert.doesNotMatch(DODATKI(O)._headers,/X-Robots-Tag/);
 assert.equal(zrodlo(O+"/"),O);assert.throws(()=>zrodlo("https://x.example/path"));assert.throws(()=>zrodlo("http://x.example"));
});
test("magazyn PMTiles sprawdza realny bajtowy Range, nagłówek i CORS",async()=>{
 const {sprawdzKafle}=require("../scripts/buduj-atlas.cjs"),O="https://polskiatlas.pl",body=Buffer.concat([Buffer.from("PMTiles"),Buffer.alloc(9)]);
 const response=(cors,status=206,bytes=body)=>new Response(bytes,{status,headers:{"Content-Range":"bytes 0-15/200","Access-Control-Allow-Origin":cors}});
 const f=await sprawdzKafle("https://example.test/a.pmtiles",O,async(u,opts)=>{assert.equal(opts.headers.Origin,O);assert.equal(opts.headers.Range,"bytes=0-15");return response(O);});assert.deepEqual(f,{plik:true,cors:true});
 assert.deepEqual(await sprawdzKafle("https://example.test/a.pmtiles",O,async()=>response("https://xoogklastry.github.io")),{plik:true,cors:false});
 assert.deepEqual(await sprawdzKafle("https://example.test/a.pmtiles",O,async()=>response(O,200)),{plik:false,cors:false});
 assert.deepEqual(await sprawdzKafle("https://example.test/a.pmtiles",O,async()=>response(O,206,Buffer.alloc(16))),{plik:false,cors:true});
});
