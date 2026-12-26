const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),js=read('widok.js'),css=read('widok.css'),html=read('index.html'),sw=read('sw.js');
const ID=['odkrywca','gmina','dom','energia','samorzad'];
test('widoki są te same w module, na ekranie startowym i w nagłówku strony; domyślnie cały serwis',()=>{
 const w=read('mapapolski/wstep.js');
 for(const id of ID){assert.match(js,new RegExp('\\n    '+id+': \\{ n: "'));assert.ok(w.includes('["'+id+'",'),id);}
 assert.match(html,/caly\|odkrywca\|gmina\|dom\|energia\|samorzad/);assert.match(html,/v===\"wskazniki\"\?\"samorzad\"/);assert.match(js,/DAWNE = \{ wskazniki: \"samorzad\", dzialka: \"dom\" \}/);assert.match(html,/wi\.test\(wb\)\?wb:"caly"/);assert.match(js,/caly: \{ n: "Cały serwis"/);
});
test('działy warstw i działy gminy z widoków istnieją',()=>{
 const grupy=read('layer-regroup.js')+read('index.html')+read('planning.js')+read('extra-layers.js')+read('layer-ui.js'),dzialy=read('gminy.js').match(/const categories = \[([\s\S]*?)\]/)[1];
 for(const m of js.matchAll(/grupy: \[([^\]]+)\]/g))for(const q of m[1].matchAll(/"([^"]+)"/g))assert.ok(grupy.includes(q[1]),'dział warstw '+q[1]);
 for(const m of js.matchAll(/dzialy: \[([^\]]+)\]/g))for(const q of m[1].matchAll(/"([^"]+)"/g))assert.ok(dzialy.includes('"'+q[1]+'"'),'dział gminy '+q[1]);
 for(const m of js.matchAll(/dzial\("([^"]+)"\)/g))assert.ok(dzialy.includes('"'+m[1]+'"'),m[1]);
});
test('ukryta zakładka wraca, gdy jest otwarta z linku, a szukanie warstw obejmuje także schowane działy',()=>{
 for(const l of css.split('\n').filter(l=>/data-widok=\w+\] #atlasNav .*data-t=/.test(l)))assert.match(l,/:not\(\[aria-pressed=true\]\)/);
 assert.match(css,/:not\(\.wi-szuka\) \.wi-poza:not\(\.wi-ma\)\{display:none\}/);assert.doesNotMatch(js,/s\.hidden = /);
});
test('widok jest w pakiecie offline i wczytuje się po module warstw',()=>{
 for(const f of ['widok.js','widok.css']){const v=html.match(new RegExp(f.replace('.','\\.')+'\\?v=\\d+'))[0];assert.ok(sw.includes('"'+v+'"'),v);}
 assert.ok(html.indexOf('src="widok.js')>html.indexOf('src="gminy.js'));
});
test('każdy widok ma obraz i kulkę z oczami, a każdy skrót i narzędzie miniaturę; całość lekka',()=>{
 for(const id of [...ID,'caly','gra'])assert.ok(fs.statSync('docs/img/widok/'+id+'.webp').size<90000,id);
 for(const id of ID)assert.ok((read('img/widok/k-'+id+'.svg').match(/<ellipse/g)||[]).length>=4,'oczy '+id);
 const skroty=js.split('\n').filter(l=>l.trim().startsWith('skroty:'));assert.equal(skroty.length,5);let n=0;
 for(const l of [...skroty,...js.split('\n').filter(l=>/^  const N = |^    ranking: |^    prez: /.test(l))])for(const m of l.matchAll(/, "([a-z]+)"(?:, "[a-z-]+")?\]/g)){n++;assert.ok(fs.statSync('docs/img/widok/t-'+m[1]+'.webp').size<16000,m[1]);}
 assert.ok(n>=30,n);
});
test('warstwy włączone przez widok są pamiętane i znikają przy zmianie widoku, także z linku',()=>{
 assert.match(js,/mp\.widok\.w/);assert.match(js,/if \(zmiana\) posprzataj\(\)/);assert.match(js,/if \(poprzedni !== id\) posprzataj\(\)/);
});
function rejestr(adres='',pamiec={}){
 const vm=require('node:vm'),wolania=[],el=()=>({addEventListener(){},append(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false},set innerHTML(v){this.h=v},get innerHTML(){return this.h}});let okno=null;
 const window={Track:(n,p)=>wolania.push([n,p.id])},document={getElementById:()=>null,createElement:t=>{const e=el();if(t==='dialog')okno=e;return e},head:{append(){}},body:{append(){}},dispatchEvent(){}};
 vm.runInNewContext(read('dostep.js'),{window,document,location:{search:adres},sessionStorage:{getItem:k=>pamiec[k]??null,setItem:(k,v)=>{pamiec[k]=v}},URLSearchParams,CustomEvent:class{},Set,Object});
 return {D:window.Dostep,wolania,okno:()=>okno};
}
test('rejestr narzędzi: dziś wszystko otwarte, bez żadnych oznaczeń',()=>{
 const {D,wolania}=rejestr();for(const q of D.lista()){assert.ok(D.moze(q.id),q.id);assert.equal(D.znak(q.id),'');let b=0;D.wejdz(q.id,()=>b++);assert.equal(b,1);assert.ok(q.n&&q.o);}
 assert.equal(D.moze('czegos-nie-ma'),true);assert.equal(wolania.length,D.lista().length);assert.match(read('dostep.js'),/DZIALA = false/);assert.doesNotMatch(read('dostep.js'),/\bzł\b|PLN|—/);
});
test('podgląd ?dostep=podglad pokazuje okno, wpuszcza po potwierdzeniu i kończy się na życzenie',()=>{
 const pam={},{D,okno}=rejestr('?dostep=podglad',pam);let b=0;assert.equal(D.moze('planer-energii'),false);assert.match(D.znak('planer-energii'),/do-znak/);D.wejdz('planer-energii',()=>b++);assert.equal(b,0);assert.match(okno().innerHTML,/Dziś wszystkie narzędzia są otwarte/);
 okno().onclick({target:{closest:()=>({dataset:{do:'wejdz'}})}});assert.equal(b,1);assert.ok(D.moze('planer-energii'));D.poziom('plan');assert.ok(D.moze('planer-biogazu'));assert.ok(rejestr('?dostep=koniec',pam).D.moze('ranking-oze'));
});
test('każde narzędzie ma jedno wejście przez rejestr, a opowieści i mapa go nie potrzebują',()=>{
 const wejscia={'planer-energii':'side-modules.js','planer-biogazu':'side-modules.js','analiza-terenu':'analiza.js','ranking-oze':'widok.js','raport-dzialki':'report.js','raport-gminy':'report.js','dane-csv':'ind-history.js'};
 for(const [id,f] of Object.entries(wejscia))assert.ok(read(f).includes('"'+id+'"'),id);assert.ok(read('oze.js').includes('wejdz("dane-csv"'));assert.ok(read('oze.html').includes('dostep.js?v='));
 for(const f of ['opowiesci.js','app.js','gminy.js','extra-layers.js','opowiesci-kadr.js'])assert.doesNotMatch(read(f),/Dostep/,f);
 const v=html.match(/dostep\.js\?v=\d+/)[0];assert.ok(sw.includes('"'+v+'"'));assert.ok(html.indexOf('src="dostep.js')<html.indexOf('src="widok.js'));
});
