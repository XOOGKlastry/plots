const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),js=read('widok.js'),css=read('widok.css'),html=read('index.html'),sw=read('sw.js');
const ID=['energia','inwestycje','mieszkania'];
test('moduły są te same w pickerze i wprowadzeniu; dawne adresy prowadzą do dwóch nowych widoków lub całości',()=>{
 const w=read('mapapolski/wstep.js');
 for(const id of ID){assert.match(js,new RegExp('\\n    '+id+': \\{ n: "'));assert.ok(w.includes('["'+id+'",'),id);}
 assert.match(js,/const KAFLE = \["energia", "inwestycje", "mieszkania", "gra", "caly"\]/);
 assert.match(w,/const WIDOKI = \[\["energia","Energia"\],\["inwestycje","Planer inwestycji"\],\["mieszkania","Mieszkania i hale"\],\["gra","Polski Atlas: The Game"\],\["caly","Cały serwis"\]\]/);
 assert.match(html,/caly\|energia\|inwestycje\|mieszkania/);assert.match(html,/\["dom","dzialka"\]\.includes\(v\)\?"inwestycje"/);
 assert.match(js,/DAWNE = \{ wskazniki: "caly", samorzad: "caly", odkrywca: "caly", gmina: "caly", dzialka: "inwestycje", dom: "inwestycje" \}/);
 assert.match(html,/wi\.test\(wb\)\?wb:"caly"/);assert.match(js,/caly: \{ n: "Cały serwis"/);
 assert.match(js,/if \(nowy === "gra"\) \{ location.href = GRA.href/);
 for(const id of ['odkrywca','gmina','dom','samorzad'])assert.doesNotMatch(js,new RegExp('\\n    '+id+': \\{ n: "'));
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
test('każdy moduł korzysta z istniejącego lekkiego obrazu, w tym rzeczywistego kadru inwestycji',()=>{
 for(const id of ['energia','dom','mieszkania','caly','gra'])assert.ok(fs.statSync('docs/img/widok/'+id+'.webp').size<90000,id);
 for(const id of ['energia','dom'])assert.ok((read('img/widok/k-'+id+'.svg').match(/<ellipse/g)||[]).length>=4,'oczy '+id);
 assert.match(js,/k === "inwestycje" \? "dom"/);
 assert.match(js,/k === "gra" \? GRA/);
 assert.match(read('mapapolski/wstep.css'),/w-widoki-grid\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
});
test('publiczny Atlas ma tylko kafel prywatnego modułu, bez danych lub rejestracji warstw',()=>{
 assert.match(js,/Przetargi, tereny, dotacje i plany gmin/);
 assert.match(js,/start: async \(\) => \{ await idz\("mapa"\); otworzInwestycje\(\); \}/); assert.match(js,/AtlasInwestycje\?\.\(/); assert.doesNotMatch(js,/chatgpt\.site|<iframe|api\/inwestycje/);
 assert.doesNotMatch(html,/id="investmentLayers"|warstwy-wpf\.js|warstwy-inwest-psi\.js|syndyk-investment-source\.js|krz-investment-source\.js/);
 assert.doesNotMatch(sw,/warstwy-wpf\.js|warstwy-inwest-psi\.js|syndyk-investment-source\.js|krz-investment-source\.js/);
 assert.ok(!fs.existsSync('docs/data/gunb')&&!fs.existsSync('docs/data/wpf')&&!fs.existsSync('docs/data/inwestycje'));
 assert.doesNotMatch(read('extra-layers.js'),/KRZInvestmentSource|WARSTWY_WPF|WARSTWY_INWEST_PSI|investmentLayers/);
 assert.doesNotMatch(read('punkt.js')+read('terrain.js'),/data\/gunb\/|gunbLocalCities|terr-gunb-katowice|terr-gunb-tychy/);
 assert.match(sw,/mapa-shell-20270102-analizy-firmowe/);assert.match(sw,/caches\.delete\(key\)/);
 // Atlas zachowuje wcześniejszy GUNB i publiczną warstwę MPZP/KIEG; nie zastępuje dostępu do działek.
 assert.match(read('terrain.js'),/terr-gunb/);assert.match(read('planning.js'),/layers: "dzialki,numery_dzialek"/);
});
test('warstwy włączone przez widok są pamiętane i znikają przy zmianie widoku, także z linku',()=>{
 assert.match(js,/mp\.widok\.w/);assert.match(js,/if \(zmiana\) posprzataj\(\)/);assert.match(js,/if \(poprzedni !== id\) posprzataj\(\)/);
});
function rejestr({adres='https://x.pl/',pamiec={},klucz=null}={}){
 const vm=require('node:vm'),wolania=[],el=()=>({classList:{add(){}},addEventListener(){},append(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return this.f||={hidden:true,elements:{kod:{focus(){}}},querySelector:()=>this.p||={}}},set innerHTML(v){this.h=v},get innerHTML(){return this.h}});let okno=null;
 const window={Track:(n,p)=>wolania.push([n,p.id])},document={getElementById:()=>null,createElement:t=>{const e=el();if(t==='dialog')okno=e;return e},head:{append(){}},body:{append(){}},dispatchEvent(){}};
 vm.runInNewContext(read('dostep.js'),{window,document,location:{href:adres},history:{replaceState(a,b,u){window.adres=String(u)}},localStorage:{getItem:k=>pamiec[k]??null,setItem:(k,v)=>{pamiec[k]=v}},fetch:async()=>({ok:!!klucz,json:async()=>klucz}),crypto:require('node:crypto').webcrypto,atob,TextEncoder,Uint8Array,TextDecoder,URL,URLSearchParams,CustomEvent:class{},Set,Object,Date,JSON});
 return {D:window.Dostep,wolania,window,okno:()=>okno};
}
async function kasa(){ // klucze tylko na czas testu
 const c=require('node:crypto').webcrypto.subtle,A={name:'ECDSA',namedCurve:'P-256'},k=await c.generateKey(A,true,['sign','verify']),j=await c.exportKey('jwk',k.publicKey);
 return {klucz:{x:j.x,y:j.y},kod:async d=>d+'.'+Buffer.from(await c.sign({name:'ECDSA',hash:'SHA-256'},k.privateKey,Buffer.from(d))).toString('base64url')};
}
test('bezpłatne narzędzia otwierają się od razu, a płatne pokazują ofertę',()=>{
 const {D,wolania,okno}=rejestr(),plat=D.lista().filter(q=>q.p==='platne').map(q=>q.id),zam=D.lista().filter(q=>q.p==='zamkniete').map(q=>q.id);assert.deepEqual([...zam].sort(),['planer-biogazu','planer-energii','ranking-oze','strefy-oze']);assert.deepEqual([...plat].sort(),['analiza-buforow','analiza-cieni','analiza-terenu','raport-analizy','raport-dzialki','raport-gminy']);
 for(const q of D.lista()){let b=0;D.wejdz(q.id,()=>b++);const stop=plat.includes(q.id)||zam.includes(q.id);assert.equal(b,stop?0:1,q.id);assert.equal(!!D.znak(q.id),stop);if(zam.includes(q.id)){assert.match(okno().innerHTML,/na razie zamknięta/);assert.doesNotMatch(okno().innerHTML,/płatne|Zakupu/);D.wejdz(q.id,()=>b++,{wolno:true});assert.equal(b,1,'przykład otwiera się bez kodu');assert.match(D.pas(q.id,'x'),/data-do-kod/);}assert.ok(q.n&&q.o);}
 assert.equal(D.moze('czegos-nie-ma'),true);assert.equal(wolania.length,D.lista().length+zam.length);assert.match(okno().innerHTML,/miarka i profil terenu są bezpłatne/);assert.match(okno().innerHTML,/Zakupu przez stronę jeszcze nie ma/);assert.doesNotMatch(okno().innerHTML,/Kup dostęp/);assert.doesNotMatch(read('dostep.js'),/\bzł\b|PLN|—/);
});
test('kod dostępu: podpis, ważność, zakres, link i limit miejsc',async()=>{
 const {klucz,kod}=await kasa(),pamiec={},{D}=rejestr({klucz,pamiec}),dobry=await kod('PA1.w.20991231.0.TEST22');
 assert.ok((await D.dodaj('byle co')).blad);assert.match((await D.dodaj(dobry.replace('20991231','20981231'))).blad,/nieprawidłowy/);assert.match((await D.dodaj(await kod('PA1.w.20200101.0.STARY2'))).blad,/wygasł/);assert.equal(D.moze('analiza-terenu'),false);
 assert.ok((await D.dodaj(' '+dobry.slice(0,30)+'\n'+dobry.slice(30))).k);assert.ok(D.moze('analiza-terenu')&&D.moze('raport-gminy')&&D.moze('planer-energii')&&D.moze('strefy-oze'));assert.equal(D.pas('strefy-oze','x'),'');assert.equal(D.znak('raport-gminy'),'');
 const drugi=rejestr({klucz,pamiec});await new Promise(r=>setTimeout(r,60));assert.ok(drugi.D.moze('analiza-cieni'),'kod zostaje po odświeżeniu');
 const l=rejestr({klucz,adres:'https://x.pl/?kod='+await kod('PA1.a.20991231.1.JEDNA2')+'&q=1'});let b=0;l.D.wejdz('analiza-terenu',()=>b++,{klucz:'punkt:19,52'});await new Promise(r=>setTimeout(r,60));
 assert.equal(b,1,'wejście czeka na sprawdzenie kodu z linku');assert.doesNotMatch(l.window.adres,/kod=/);assert.match(l.window.adres,/q=1/);assert.equal(l.D.moze('analiza-terenu','punkt:20,52'),false);assert.ok(l.D.moze('analiza-terenu','punkt:19,52'),'do opłaconego miejsca można wracać');assert.equal(l.D.moze('raport-gminy'),false);assert.equal(l.D.moze('planer-energii'),false,'kod na analizy nie otwiera planerów');
 const zly=rejestr({klucz,pamiec:{'mp.kody':JSON.stringify([{kod:dobry.replace('TEST22','TEST33')}])}});await new Promise(r=>setTimeout(r,60));assert.equal(zly.D.moze('analiza-terenu'),false,'podrobiony wpis w pamięci nie działa');
});
test('krótki kod: słowo odszyfrowuje pełny kod, inne słowo nie działa',async()=>{
 const c=require('node:crypto'),{klucz,kod}=await kasa(),pelny=await kod('PA1.w.20991231.0.SLOWO2'),s=c.randomBytes(16),iv=c.randomBytes(12),n=1000,a=c.createCipheriv('aes-256-gcm',c.pbkdf2Sync('probne',s,n,32,'sha256'),iv),t=Buffer.concat([a.update(pelny),a.final(),a.getAuthTag()]),b=x=>x.toString('base64url'),plik={...klucz,krotkie:[{s:b(s),iv:b(iv),n,t:b(t)}]};
 const {D}=rejestr({klucz:plik});assert.match((await D.dodaj('innesłowo')).blad,/nieprawidłowy/);assert.equal(D.moze('planer-energii'),false);assert.ok((await D.dodaj(' Probne ')).k);for(const q of D.lista())assert.ok(D.moze(q.id),q.id);
 const l=rejestr({klucz:plik,adres:'https://x.pl/?kod=probne'});await new Promise(r=>setTimeout(r,80));assert.ok(l.D.moze('strefy-oze'));assert.doesNotMatch(l.window.adres,/kod=/);
 const j=JSON.parse(read('data/dostep-klucz.json'));assert.deepEqual(Object.keys(j).sort(),['krotkie','x','y'],'bez części prywatnej');for(const q of j.krotkie)assert.ok(q.n>=600000);
});
test('bez kodu działają odległość i profil, a płatne tryby mają przykład',()=>{
 const a=read('analiza.js');assert.match(a,/tryb = "odleglosc"/);assert.match(a,/PLATNE = \{ punkt: "analiza-terenu", obszar: "analiza-terenu", bufory: "analiza-buforow", cien: "analiza-cieni" \}/);for(const t of ['punkt','obszar','bufory','cien'])assert.match(a,new RegExp('PRZYKLAD = .*\\b'+t+': "'),t);
});
test('planery i strefy OZE: tylko w widoku Energia, a bez kodu tylko przykłady',()=>{
 const {D}=rejestr(),E=D.PRZYKLADY,g=JSON.parse(read('data/oze-przyklad.json')).features,l=new Set(g.map(f=>f.properties.l)),[[a,b],[c,d]]=E.strefy.ramka;
 assert.deepEqual([...l].sort(),['gmina','miejsca','pog','wiatr']);assert.ok(E.gminy.some(q=>q[0]===E.strefy.k));
 const w=(x,f)=>typeof x[0]==='number'?f(x):x.forEach(y=>w(y,f));for(const f of g)w(f.geometry.coordinates,([x,y])=>assert.ok(x>a-.01&&x<c+.01&&y>b-.01&&y<d+.01));
 const en=read('energy.js'),re=read('layer-regroup.js');assert.match(en,/STREFY = new Set\(\["miejsca", "wdost", "pog"\]\)/);assert.match(re,/\["Planowanie OZE", "target", "", \["en-miejsca", "en-wdost", "en-pog"\]\]/);assert.match(re,/dataset\.tylko = "energia"/);assert.match(read('widok.css'),/\.wi-schowana:not\(\.wi-ma\)/);
 assert.equal(js.split('N.planer,').length,3,'planer jest tylko w widoku energii');assert.match(read('oze.js'),/moze\("ranking-oze"\)/);
 for(const f of ['biogaz.js','energia-plan.js'])assert.match(read(f),/Dostep\?\.PRZYKLADY/,f);
});
test('każde narzędzie ma jedno wejście przez rejestr, a opowieści i mapa go nie potrzebują',()=>{
 const wejscia={'planer-energii':'side-modules.js','planer-biogazu':'side-modules.js','analiza-terenu':'analiza.js','analiza-buforow':'analiza.js','analiza-cieni':'analiza.js','ranking-oze':'widok.js','strefy-oze':'energy.js','raport-dzialki':'report.js','raport-gminy':'report.js','dane-csv':'ind-history.js'};
 for(const [id,f] of Object.entries(wejscia))assert.ok(read(f).includes('"'+id+'"'),id);assert.ok(read('oze.js').includes('wejdz("dane-csv"'));assert.ok(read('oze.html').includes('dostep.js?v='));
 for(const f of ['opowiesci.js','app.js','gminy.js','extra-layers.js','opowiesci-kadr.js'])assert.doesNotMatch(read(f),/Dostep/,f);
 const v=html.match(/dostep\.js\?v=\d+/)[0];assert.ok(sw.includes('"'+v+'"'));assert.ok(html.indexOf('src="dostep.js')<html.indexOf('src="widok.js'));
});
function widokiPubliczne({adres='https://test.local/',storage={}}={}){
 const vm=require('node:vm'),mapCalls=[],layerCalls=[],elements=[],wejscia=[];
 const el=()=>{const e={attrs:{},dataset:{},hidden:false,checked:false,listeners:{},classList:{toggle(){},add(){},remove(){},contains(){return false;}},style:{},
  setAttribute(k,v){this.attrs[k]=String(v);},addEventListener(k,f){this.listeners[k]=f;},querySelector(){return null;},querySelectorAll(){return [];},insertBefore(){},append(){},after(){},before(){},dispatchEvent(){layerCalls.push(this.checked);}};elements.push(e);return e;};
 const nav=el(),panel=el(),card=el(),parcels=el(),gunb=el(),htmlEl=el();
 const doc={documentElement:htmlEl,getElementById(id){return {atlasNav:nav,layerPanel:panel,'plan-granice':parcels,'terr-gunb':gunb}[id]||null;},querySelector(s){return s==='#gminaCard'?card:null;},createElement:el,addEventListener(){},dispatchEvent(){}};
 const w={PLOTS:{esc:s=>s,closeLayers(){},isMobile:()=>false,toast(){},map:{getZoom:()=>9,_loaded:true}},Dashboard:{go:async t=>mapCalls.push(t)},PLOTS_GMINY:{current:()=>null},WYDANIE:'atlas',AtlasInwestycje:o=>wejscia.push(o)};
 const loc={_href:adres,search:new URL(adres).search,get href(){return this._href},set href(u){this._href=u;wejscia.push(u)}};
 const ctx={window:w,document:doc,location:loc,history:{replaceState(){}},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},URL,URLSearchParams,Set,CustomEvent:class{},Event:class{},MutationObserver:class{observe(){}},setTimeout:f=>f()};
 vm.runInNewContext(js,ctx);return {w,mapCalls,layerCalls,wejscia,storage,elements,htmlEl,parcels,gunb};
}
test('klik w kafel inwestycji włącza moduł i otwiera planer',async()=>{
 const p=widokiPubliczne();assert.equal(p.w.Widok.get(),'caly');const start=p.elements.find(e=>e.className==='wi-start');
 assert.match(start.innerHTML,/data-wi=.*Planer inwestycji/);assert.equal((start.innerHTML.match(/class="wi-kafel"/g)||[]).length,5);
 const inv=[...start.innerHTML.matchAll(/<button[^>]*data-wi="(\d+)"[^>]*>(.*?)<\/button>/g)].find(m=>m[2].includes('<b>Planer inwestycji</b>'));
 assert.ok(inv);start.listeners.click({target:{closest:()=>({dataset:{wi:inv[1]}})}});await new Promise(r=>setImmediate(r));assert.equal(p.wejscia.length,1);assert.equal(p.w.Widok.get(),'inwestycje');assert.equal(p.storage['mp.widok'],'inwestycje');
 await p.w.Widok.ustaw('dom');assert.equal(p.wejscia.length,2);assert.equal(p.w.Widok.get(),'inwestycje');assert.equal(p.parcels.checked,false);assert.equal(p.gunb.checked,false);
 await p.w.Widok.ustaw('energia');assert.equal(p.w.Widok.get(),'energia');assert.equal(p.storage['mp.widok'],'energia');
});
test('klik w kafel mieszkań włącza moduł i otwiera go raz',async()=>{
 const p=widokiPubliczne(),W=[];p.w.AtlasMieszkania=o=>W.push(o);const start=p.elements.find(e=>e.className==='wi-start');
 const k=[...start.innerHTML.matchAll(/<button[^>]*data-wi="(\d+)"[^>]*>(.*?)<\/button>/g)].find(m=>m[2].includes('<b>Mieszkania i hale</b>'));
 assert.ok(k);start.listeners.click({target:{closest:()=>({dataset:{wi:k[1]}})}});await new Promise(r=>setImmediate(r));assert.equal(W.length,1);assert.equal(p.wejscia.length,0);assert.equal(p.w.Widok.get(),'mieszkania');
});
test('stary adres modułu otwiera planer raz, a zapamiętany moduł nie otwiera go sam',async()=>{
 for(const val of ['inwestycje','dom','dzialka']){const p=widokiPubliczne({adres:'https://test.local/?widok='+val,storage:{'mp.widok':'energia','mp.widok.w':'["plan-granice","terr-gunb"]'}});await new Promise(r=>setImmediate(r));
  assert.equal(p.wejscia.length,1);assert.equal(p.w.Widok.get(),'inwestycje');assert.equal(p.htmlEl.dataset.widok,'inwestycje');assert.equal(p.storage['mp.widok'],'inwestycje');assert.equal(p.storage['mp.widok.w'],'[]');assert.equal(p.parcels.checked,false);}
 const p=widokiPubliczne({storage:{'mp.widok':'inwestycje'}});assert.deepEqual(p.wejscia,[]);assert.equal(p.w.Widok.get(),'inwestycje');
});
test('moduł inwestycji ma przycisk w prawym dolnym rogu: na telefonie zamiast gry, na komputerze nad Asystentem',()=>{
 assert.match(js,/\[nav, "wi-rog"\], \[document\.body, "wi-rog wi-rog-k"\]/);assert.match(js,/Inwestycje\.poczatek\(\)/);assert.match(css,/data-widok=inwestycje\] #atlasNav \.gra\{display:none\}/);assert.match(css,/data-widok=inwestycje\] #atlasNav \.wi-rog\{flex:1;order:9;display:flex/);assert.match(read('inwestycje.js'),/poczatek/);
});
