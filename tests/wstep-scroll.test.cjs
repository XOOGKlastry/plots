const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8"),src=read("mapapolski/wstep.js");
test("ciągły wstęp: wszystkie sekcje, scroll bez karuzeli, odrębna identyfikacja i wersje offline",()=>{
 const css=read("mapapolski/wstep.css"),html=read("index.html"),sw=read("sw.js");
 assert.match(css,/#wstep\{[^}]*overflow-y:auto/);assert.match(css,/position:sticky/);assert.match(css,/prefers-reduced-motion/);
 assert.doesNotMatch(src,/touchstart|touchend|krok\(nr/);assert.match(src,/KROKI\.map\(chapter\)/);assert.match(src,/data-scroll="w-mapa"/);
 for(const f of ["wstep.js?v=29","wstep.css?v=10"]){assert.ok(html.includes(f));assert.ok(sw.includes("mapapolski/"+f));}
 assert.ok(sw.includes("mapapolski/asystent.svg"));
 const ids=[...src.matchAll(/\{ id:"([a-z]+)"/g)].map(m=>m[1]);assert.equal(ids.length,7);
 for(const id of ids)for(const f of [id,"tel-"+id])assert.ok(read("mapapolski/wstep/"+f+".webp").length>5000,f);
 for(const id of ["gdzie","herb","tablice","wiecej"])assert.ok(read("mapapolski/wstep/gra-"+id+".webp").length>5000);
 // bez ozdobników: hasła nad nagłówkiem, pigułki, numerowane kroki, sztuczne okna
 assert.doesNotMatch(src+css,/w-kicker|w-chip|w-progress|w-window|linear-gradient|text-transform:uppercase/);
 for(const [,a] of src.matchAll(/action:"([a-z]+)"/g))assert.match(src,new RegExp("\\b"+a+":(async ?)?(\\(|e=>)"));
 assert.match(src,/data-przejscie="#7DB36B"/);
 assert.match(read("kamerdyner.js"),/IMG="mapapolski\/asystent.svg\?v=4"/);assert.match(read("asystent-lektor.js"),/mapapolski\/asystent.svg/);
});
test("wprowadzenie: rzeczywisty handler wyboru gminy przechodzi do właściwego TERYT, resetuje inert i pamięta pominięcie",async()=>{
 const dots=JSON.parse(read("mapapolski/kropki.json")),events={},stored={},calls=[];
 function el(){return {hidden:false,inert:false,attrs:{},style:{},listeners:{},classList:{add(){},remove(){},toggle(){},contains(){return false;}},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k]||null;},addEventListener(k,f){this.listeners[k]=f;},focus(){},remove(){this.removed=true;},getBoundingClientRect(){return {top:0};}};}
 const nav=el(),frame=el(),pre=el();pre.inert=true;
 const points=el(),chip=el(),selected=el(),open=el(),count=el(),pom=el(),progress=el(),span=el(),title=el(),section=el();section.scrollIntoView=x=>calls.push(["scroll",x]);chip.dataset={teryt:"2477011"};open.hidden=true;count.parentElement={lastChild:{textContent:" gmina"}};
 const miasto=el(),wies=el(),demo=el(),liczba=el(),plus=el(),premia=el(),wagi=el(); miasto.dataset={ovrGrupa:"miasto"};wies.dataset={ovrGrupa:"wies"};premia.setAttribute("aria-pressed","false");
 const root=el();root.clientHeight=740;root.scrollHeight=3800;root.scrollTop=0;root.querySelector=s=>({"canvas":points,".w-selected":selected,".w-open-place":open,"[data-count]":count,".pom":pom,".w-progress":progress,".w-progress span":span,".w-current":title,"#w-mapa":section,".w-ovr-demo":demo,".w-ovr-list":wagi,"[data-ovr-liczba]":liczba,"[data-ovr-plus]":plus}[s]||null);root.querySelectorAll=s=>s==="[data-teryt]"?[chip]:s==="[data-ovr-grupa]"?[miasto,wies]:[];
 const w={PlotsState:{},PLOTS_GMINY:{select:async(k,fly)=>calls.push(["select",k,fly]),openDetails:()=>calls.push(["details"])},Dashboard:{go:async m=>calls.push(["mode",m])},document:{querySelector:()=>null}};
 frame.contentWindow=w;
 const doc={documentElement:el(),activeElement:nav,body:{append:()=>{}},createElement:()=>root,querySelector:s=>s==="iframe"?frame:null,querySelectorAll:s=>s.startsWith("body>")?[nav,frame,pre]:[]};
 const context={window:w,document:doc,localStorage:{setItem:(k,v)=>stored[k]=v},matchMedia:()=>({matches:true}),fetch:async()=>({ok:true,json:async()=>dots}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>{f();return 1;},addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],dispatchEvent:e=>calls.push(["event",e.type]),Event,devicePixelRatio:1};
 vm.runInNewContext(src,context);await context.window.MPWstep.pokaz();
 assert.equal(nav.inert,true);assert.equal(frame.inert,true);assert.match(root.innerHTML,/w-wykresy/);assert.match(root.innerHTML,/w-asystent/);
 const click=(selector,obj)=>root.listeners.click({target:{closest:s=>s===selector?obj:null}});
 assert.match(root.innerHTML,/Zbieraj karty gmin/);assert.match(root.innerHTML,/25 żetonów/);assert.match(root.innerHTML,/PIT na mieszkańca/);assert.match(root.innerHTML,/zadłużenie jest wstrzymane/);
 click("[data-ovr-grupa]",wies);assert.equal(wies.attrs["aria-pressed"],"true");assert.equal(miasto.attrs["aria-pressed"],"false");assert.match(wagi.innerHTML,/Lesistość/);assert.match(wagi.innerHTML,/Szkoły podstawowe/);assert.doesNotMatch(wagi.innerHTML,/PIT na mieszkańca/);
 click("[data-ovr-grupa]",miasto);assert.match(wagi.innerHTML,/PIT na mieszkańca/);assert.doesNotMatch(wagi.innerHTML,/Lesistość|zadłużenie/);
 click("[data-ovr-premia]",premia);assert.equal(liczba.textContent,"75");assert.equal(plus.hidden,false);click("[data-ovr-premia]",premia);assert.equal(liczba.textContent,"70");assert.equal(plus.hidden,true);assert.equal(Object.keys(stored).length,0,"demo nie zapisuje postępu");
 click("[data-scroll]",{dataset:{scroll:"w-mapa"}});assert.equal(calls[0][0],"scroll");assert.equal(calls[0][1].behavior,"auto");
 click("[data-teryt]",chip);assert.equal(open.hidden,false);assert.equal(open.textContent,"Otwórz Tychy");
 click("[data-idz]",{dataset:{idz:"kropka"}});for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls.filter(x=>["mode","select","details"].includes(x[0])),[["mode","mapa"],["select","2477011",true],["details"]]);
 assert.equal(stored["mp.wstep"],"1");assert.equal(nav.inert,false);assert.equal(frame.inert,false);assert.equal(pre.inert,true);assert.equal(context.window.MPWstep.otwarty(),false);
});
test("przewijanie: jeden aktywny zrzut, kierunek w obie strony i ujawnienie telefonu bez karuzeli",async()=>{
 const events={},frames=[],calls=[];let mobile=false,reduce=false,scrolled=0;
 function el(y=0,h=0){const classes=new Set();return {classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k,v){if(v)classes.add(k);else classes.delete(k)}},dataset:{},attrs:{},listeners:{},style:{},hidden:false,inert:false,classes,setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.listeners[k]=f},focus(){},remove(){},getBoundingClientRect(){return {top:y-scrolled,bottom:y+h-scrolled}}};}
 const scene=el(),caption=el(),points=el(),chapters=Array.from({length:7},(_,i)=>Object.assign(el(800+i*580,580),{dataset:{i:String(i)}})),shots=chapters.map(()=>el()),photos=chapters.map((_,i)=>el(1000+i*580,350));
 const root=el();root.clientHeight=740;root.scrollHeight=6000;root.scrollTop=0;root.getBoundingClientRect=()=>({top:0});root.querySelector=s=>({"canvas":points,".w-scena":scene,".w-zrodlo":caption,".w-selected":el(),".w-top":el()}[s]||null);root.querySelectorAll=s=>({".w-chapter":chapters,".w-scena img":shots,".w-foto:not(.w-widoczne)":photos.filter(p=>!p.classes.has("w-widoczne"))}[s]||[]);
 const doc={documentElement:el(),activeElement:el(),body:{append(){}},createElement:()=>root,querySelector:()=>null,querySelectorAll:()=>[]};
 const context={window:{},document:doc,localStorage:{setItem(){}},matchMedia:q=>({matches:q.includes("reduced-motion")?reduce:q.includes("max-width")?mobile:!mobile}),fetch:async()=>({ok:true,json:async()=>[[19,50,"Tychy","2477011"]]}),requestAnimationFrame:f=>{frames.push(f);return frames.length},cancelAnimationFrame(){},setTimeout:f=>{f();return 1},addEventListener:(k,f)=>events[k]=f,removeEventListener(){},dispatchEvent(){},Event,devicePixelRatio:1};
 vm.runInNewContext(src,context);await context.window.MPWstep.pokaz();
 assert.equal(root.classes.has("w-ruch"),true);assert.equal(shots[0].classes.has("teraz"),true);
 function scroll(y){scrolled=y;root.scrollTop=y;root.listeners.scroll();frames.at(-1)();}
 scroll(1250);assert.equal(scene.dataset.kierunek,"dol");assert.equal(shots[1].classes.has("teraz"),true);assert.equal(shots[0].classes.has("odchodzi"),true);assert.equal(shots.filter(s=>s.classes.has("teraz")).length,1);assert.match(caption.textContent,/Wikimedia Commons/);
 scroll(450);assert.equal(scene.dataset.kierunek,"gora");assert.equal(shots[0].classes.has("teraz"),true);assert.equal(shots[1].classes.has("odchodzi"),true);
 mobile=true;scroll(500);assert.equal(photos[0].classes.has("w-widoczne"),true);assert.equal(photos[1].classes.has("w-widoczne"),false);
 scroll(900);assert.equal(photos[0].classes.has("w-widoczne"),true);assert.equal(photos[1].classes.has("w-widoczne"),false);
 reduce=true;scroll(1650);assert.equal(photos[2].classes.has("w-widoczne"),false);
 assert.equal(root.scrollTop,1650,"kod nie przejmuje przewijania");assert.equal(calls.length,0);
 const css=read("mapapolski/wstep.css");assert.match(css,/w-scena img\.odchodzi/);assert.match(css,/w-foto\.w-widoczne/);assert.doesNotMatch(css,/scroll-snap-type/);
 events.keydown({key:"Escape",preventDefault(){}});assert.equal(context.window.MPWstep.otwarty(),false);
});
test("premiera: dwie ścieżki na górze i codzienna propozycja istniejącej opowieści, bez pobierania danych",()=>{
 const section=src.split('const DZIEN =')[1].split('async function udostepnij')[0];
 const context={window:{Jezyk:{en:false}},ic:()=>'',Intl,Date};
 vm.runInNewContext('const DZIEN ='+section+'; globalThis.daily=opowiescDnia;globalThis.entries=DZIEN;globalThis.markup=dzisHtml;',context);
 const d=context.daily,entries=context.entries;
 assert.equal(entries.length,6);assert.equal(new Set(entries.map(s=>s[0])).size,6);
 for(const [id,title,sub,entitle,ensub] of entries){
  assert.match(id,/^[a-z]+$/);
  for(const [dir,tyt,p] of [['',title,sub],['en/',entitle,ensub]]){
   const landing=read(dir+'o/'+id+'.html');assert.ok(landing.includes(tyt));assert.ok(landing.includes(p.replace(/\.$/,"")),id+" "+dir+": "+p);assert.ok(landing.includes('opowiesc='+id+'&amp;krok=1'));
  }
  assert.ok(fs.statSync(path.join(__dirname,'../docs/img/opowiesci',id+'.webp')).size>5000);
 }
 // Ta sama polska data, także przy przekroczeniu północy UTC; następna data zmienia temat.
 assert.equal(d(new Date("2026-12-28T23:10:00Z"))[0],d(new Date("2026-12-29T20:00:00Z"))[0]);
 assert.notEqual(d(new Date("2026-12-28T22:59:59Z"))[0],d(new Date("2026-12-28T23:00:00Z"))[0]);
 assert.equal(new Set(Array.from({length:6},(_,i)=>d(new Date(Date.UTC(2027,0,i+1,12)))[0])).size,6);
 assert.match(context.markup(),/href="\?opowiesc=[a-z]+&amp;krok=1"/);assert.match(context.markup(),/data-w-share="o\/[a-z]+\.html\?krok=1"/);
 context.window.Jezyk.en=true;assert.match(context.markup(),/href="\?opowiesc=[a-z]+&amp;krok=1&amp;lang=en"/);assert.match(context.markup(),/data-w-share="en\/o\/[a-z]+\.html\?krok=1"/);
 const hero=src.split('<section class="w-hero">')[1].split('</section>')[0];
 assert.match(hero,/data-koniec>\$\{dwujezycznie\("Odkrywaj Polskę"/);assert.match(hero,/class="w-btn w-btn-gra" href="\$\{GAME\}"/);
 assert.ok(src.includes('https://xoogklastry.github.io/Miasta-pl/'));
 for(const f of ['g/index.html','o/index.html','en/o/index.html'])assert.ok(fs.existsSync(path.join(__dirname,'../docs',f)));
});
test("udostępnienie używa adresu tej samej witryny; anulowanie nie kopiuje, brak uprawnień daje ręczny adres",async()=>{
 const code=src.split('async function udostepnij')[1].split('const WIDOKI =')[0];
 const status={},field={hidden:true,focus(){this.focused=true},select(){this.selected=true}},calls=[];
 const context={box:{},document:{baseURI:'https://polskiatlas.pl/'},URL,$:q=>q==='.w-share-status'?status:field,dwujezycznie:x=>x,navigator:{clipboard:{writeText:async url=>calls.push(url)}}};
 vm.runInNewContext('async function udostepnij'+code+';globalThis.share=udostepnij;',context);
 const b={dataset:{wShare:'o/tychy.html?krok=1',wShareTitle:'Tychy od A do Z'}};
 await context.share(b);assert.deepEqual(calls,['https://polskiatlas.pl/o/tychy.html?krok=1']);assert.equal(status.textContent,'Skopiowano link');assert.equal(field.hidden,true);
 context.navigator.share=async()=>{throw Object.assign(Error('cancelled'),{name:'AbortError'})};
 await context.share(b);assert.equal(calls.length,1);
 delete context.navigator.share;context.navigator.clipboard.writeText=async()=>{throw Error('denied')};
 await context.share(b);assert.equal(field.hidden,false);assert.equal(field.value,'https://polskiatlas.pl/o/tychy.html?krok=1');assert.equal(field.focused,true);assert.equal(field.selected,true);
});
