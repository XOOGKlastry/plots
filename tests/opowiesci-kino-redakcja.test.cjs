const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const {catalogue}=require('../scripts/opowiesci-daty.cjs');
const camera=require('../docs/opowiesci-kamera.js');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),src=read('opowiesci.js'),stories=catalogue(read,fs.readdirSync('docs'));
const part=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start);assert.ok(start>=0&&end>start);return src.slice(start,end);};
function editorial(){const w={};vm.runInNewContext(read('opowiesci-daty.js'),{window:w});
 const c=vm.createContext({window:w,esc:String,ic:()=>'',commons:(f,n)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${n}`});
 vm.runInContext(part('  const storyDate =','  /* ---------- dane ---------- */')+part('  const WYBRANE =','  function menuHtml()')+'\nwindow.ed={editorialPicks,editorialHtml};',c);return w.ed;}
test('Odkrywaj Polskę: codzienny wybór miejsca prowadzi do realnego punktu właściwego rozdziału',()=>{
 const {editorialPicks}=editorial(),visited=new Set();for(let i=0;i<366;i++){
  const p=editorialPicks(stories,new Date(Date.UTC(2026,0,i+1,12)));assert.ok(p.featured);assert.ok(p.map);assert.notEqual(p.featured.id,p.map.id);
  assert.ok(p.place?.name);assert.ok(p.place.s.steps[p.place.i].k.x.some(x=>x[2]===p.place.name&&x[0]>14&&x[0]<24.2&&x[1]>49&&x[1]<55));
  visited.add(p.place.name);assert.ok(!p.place.name.startsWith('#'));
 }
 assert.ok(visited.size>=20);assert.equal(editorialPicks([],new Date('2026-12-25')).place,null);
});
test('rotacja uwzględnia dzień polski i całe tygodnie od poniedziałku; nie tworzy zmyślonych rocznic',()=>{
 const {editorialPicks:p}=editorial();const monday=p(stories,new Date('2026-12-21T11:00:00Z')),sunday=p(stories,new Date('2026-12-27T11:00:00Z'));
 assert.equal(monday.map.id,sunday.map.id);assert.equal(monday.featured.id,sunday.featured.id);assert.notEqual(monday.day,sunday.day);
 assert.equal(p(stories,new Date('2026-12-23T22:59:59Z')).seasonal,null);assert.equal(p(stories,new Date('2026-12-23T23:00:00Z')).seasonal.id,'swieta');
 assert.equal(p(stories,new Date('2026-12-26T22:59:59Z')).seasonal.id,'swieta');assert.equal(p(stories,new Date('2026-12-26T23:00:00Z')).seasonal,null);
});
test('redakcyjne odsyłacze mają rzeczywiste istniejące okładki i daty, nie zmieniają katalogu',()=>{
 const {editorialHtml}=editorial(),html=editorialHtml(stories), ids=[...html.matchAll(/data-op-polec="([^"]+)"(?: data-krok="(\d+)")?/g)];assert.ok(ids.length>=3);
 for(const [,id,i] of ids){const s=stories.find(r=>r.id===id);assert.ok(s);assert.ok(s.steps[Number(i)||0]);assert.ok(fs.existsSync(`docs/img/opowiesci/${id}.webp`));}
 assert.equal((html.match(/<time class="op-ed-date"/g)||[]).length,ids.length);assert.doesNotMatch(html,/data-open-opowiesci=/);assert.match(html,/Miejsce dnia/);assert.match(html,/Mapa tygodnia/);assert.match(src,/\[data-open-opowiesci\],\[data-op-polec\]/);assert.equal(editorialHtml([]),'');
});
function cinemaFixture({native=false}={}){
 const calls=[], classes=new Set(), url={href:'https://example.test/plots/?opowiesc=domy&krok=2'}, event=new Map(), frame=new Map();let nf=0;
 const cls={toggle(){},remove(){},add(){},contains:()=>false},btn={setAttribute(k,v){calls.push([k,v]);},focus(){calls.push('focus-enter');},classList:cls,querySelector:()=>btn,scrollHeight:300,clientHeight:120}, exit={hidden:true,focus(){calls.push('focus-exit');}},ui={card:{querySelector(){return btn},classList:cls,offsetHeight:380},filmExit:exit};
 const css={},doc={body:{style:{setProperty:(k,v)=>css[k]=v,removeProperty:k=>delete css[k]},classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k)}},fullscreenElement:null,documentElement:{},addEventListener:(k,fn)=>event.set(k,fn),removeEventListener:(k,fn)=>{if(event.get(k)===fn)event.delete(k);}};
 if(native){doc.documentElement.requestFullscreen=()=>{doc.fullscreenElement=doc.documentElement;calls.push('native-enter');return Promise.resolve()};doc.exitFullscreen=()=>{doc.fullscreenElement=null;calls.push('native-exit');return Promise.resolve()};}
 const story=stories.find(s=>s.id==='domy'),ctx=vm.createContext({innerHeight:860,app:{isMobile:()=>false},window:{},document:doc,location:url,URL,history:{state:{},replaceState(_s,_t,u){url.href=u.toString()}},ui,story,widok:[[[20,52],[21,53]],18.4],idx:1,tip:{hidden:false},zwinPodklady:()=>calls.push('close-picker'),syncPodklady:()=>calls.push('sync-picker'),punkty:{zamknij:()=>calls.push('close-points')},dopasuj:()=>calls.push('normal-card'),map:{resize:()=>calls.push('same-map-resize')},flyTo:(bounds,z)=>calls.push(['fit',bounds,z]),requestAnimationFrame:fn=>{frame.set(++nf,fn);return nf},cancelAnimationFrame:id=>frame.delete(id),addEventListener:(name,fn)=>event.set(name,fn),removeEventListener:(name,fn)=>{if(event.get(name)===fn)event.delete(name)}});
 vm.runInContext(part('  let film = false,','  /* Karty miejsc,')+'\nwindow.api={setFilm,filmChange,filmResize,filmCzytaj,active:()=>film,czytam:()=>filmCzytam};',ctx);
 return{...ctx.window.api,css,exit,classes,url,event,calls,doc,story,run:()=>{for(const [id,fn] of frame){frame.delete(id);fn()}}};
}
test('tryb kinowy pozostawia ten sam obiekt mapy, zachowuje krok i przywraca adres oraz fokus',()=>{
 const f=cinemaFixture();f.setFilm(true);f.run();assert.ok(f.classes.has('op-film'));assert.equal(f.exit.hidden,false);assert.equal(new URL(f.url.href).searchParams.get('kino'),'1');assert.equal(new URL(f.url.href).searchParams.get('krok'),'2');assert.equal(f.story.id,'domy');assert.ok(f.calls.includes('same-map-resize'));assert.ok(f.calls.includes('focus-exit'));
 assert.ok(f.event.has('resize'));assert.ok(f.event.has('fullscreenchange'));f.setFilm(false);f.run();assert.ok(!f.classes.has('op-film'));assert.equal(f.exit.hidden,true);assert.ok(f.calls.includes('focus-enter'));assert.equal(new URL(f.url.href).searchParams.get('kino'),null);assert.equal(f.event.size,0);
 const lifecycle=part('  function setFilm(','  function filmTytul(');assert.doesNotMatch(lifecycle,/sym\?\.start|sym\?\.stop|render\(\)|new maplibregl/);assert.match(src,/if \(e.key === "Escape" && film\)/);assert.match(src,/if\(film\)setFilm\(false,false,false\)/);assert.match(src,/shell\(\); if\(new URLSearchParams\(location.search\).get\("kino"\)==="1"\)setFilm\(true,false,false\)/);
});
test('opcjonalny natywny fullscreen jest wywoływany tylko na żądanie, wyjście z niego przywraca tryb czytania',async()=>{
 const f=cinemaFixture({native:true});f.setFilm(true,false);await Promise.resolve();assert.ok(!f.calls.includes('native-enter'));f.setFilm(false);f.setFilm(true,true);await new Promise(setImmediate);assert.ok(f.calls.includes('native-enter'));f.filmChange();f.doc.fullscreenElement=null;f.filmChange();assert.ok(!f.active());
});
test('kadr kinowy ma rzeczywiste rezerwy nad Strażnikiem i kartą, pełne przesunięcie kościoła pozostaje w zakresie kamery',()=>{
 const c={};vm.runInNewContext(part('  const filmPadding =','  const padding =')+'\nthis.pad=filmPadding;',c);const s=stories.find(s=>s.id==='domy').steps[1].k.sym??stories.find(s=>s.id==='domy').steps[1].k;
 const sym=[].concat(s).find(q=>q.typ==='przesuw')||s, bounds=camera.movingBuilding(sym);assert.ok(bounds);
 for(const [w,h,top] of [[393,690,447],[1080,1920,1664],[1280,800,540],[760,400,220]]){const p=c.pad(h,{top});assert.ok(p.top+p.bottom<h);assert.ok(p.top>50&&p.bottom>100);const pose=camera.pose(bounds,19.5,50,p,w,h,false);assert.ok(Number.isFinite(pose.zoom));assert.equal(pose.pitch,50);}
 assert.match(src,/body\.op-film #map\{inset:0!important\}/);assert.match(src,/\.op-film \.op-card \.op-sy output/);assert.match(src,/maplibregl-ctrl-bottom-left,\.maplibregl-ctrl-bottom-right\)\{bottom:calc\(var\(--op-film-h\)/);
});
test('kino: „Czytaj dalej” rozwija kartę do treści, nowy krok i wyjście wracają do małej, a „Zobacz na mapie” jest zawsze pod ręką',()=>{
 const f=cinemaFixture();f.filmCzytaj(true);assert.ok(!f.czytam());f.setFilm(true);f.filmCzytaj(true);assert.ok(f.czytam());assert.ok(f.classes.has('op-czytaj'));assert.equal(f.css['--op-film-b'],'380px');assert.equal(f.css['--op-film-h'],'562px');
 f.filmCzytaj(false);assert.ok(!f.classes.has('op-czytaj'));assert.deepEqual(Object.keys(f.css),[]);f.filmCzytaj(true);f.setFilm(false);assert.ok(!f.classes.has('op-czytaj'));assert.deepEqual(Object.keys(f.css),[]);
 assert.match(src,/async function render\(\) \{\s*filmCzytaj\(false\);/);assert.match(src,/class="op-film-czytaj" aria-expanded="false"/);assert.match(src,/class="op-film-mapa" aria-label="Zobacz na mapie"/);assert.match(src,/closest\("\.op-film-mapa"\)\)\{punkty\.naWidok\(\)/);
 assert.match(src,/body:not\(\.op-film\) :is\(\.op-film-kicker,\.op-film-czytaj,\.op-film-mapa\)\{display:none!important\}/);assert.match(src,/if \(kino\) filmUrl\(true\); open\(id, i\)/);
 assert.match(src,/if \(!failed\) \{ postep\(st.id, idx \+ 1\)/);assert.match(src,/data-op-retry/);
});
test('kino pokazuje zdjęcia kroku: jeden duży kadr, podpis z autorem, stuknięcie zatrzymuje, wyjście sprząta',()=>{
 const k=read('kino-zdjecia.js'),side=read('side-modules.js'),sw=read('sw.js');new vm.Script(k);
 const v=side.match(/kino-zdjecia\.js\?v=\d+/)[0];assert.ok(sw.includes('"'+v+'"'));assert.ok(side.indexOf(v)<side.indexOf('load("opowiesci.js?v='));
 assert.match(src,/if \(film\) window\.KINO_ZDJECIA\?\.start\(ui\.card\); else window\.KINO_ZDJECIA\?\.stop\(\)/);assert.match(src,/if \(film && window\.KINO_ZDJECIA\?\.start\(ui\.card\)\) filmKadr\(\)/);
 assert.match(k,/figcaption"\)\.innerHTML = z\.pod/);assert.match(k,/im\.onclick = \(\) => \{ zatrzymaj\(\)/);assert.match(k,/L\.length < 2 \|\| spokoj\(\)/);assert.match(k,/prefers-reduced-motion/);assert.doesNotMatch(k,/progress|type="range"/);
});
