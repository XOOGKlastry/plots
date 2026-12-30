const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname,"..","docs",f),"utf8"), w = {};
for (const n of ["trzynaste","czternaste","czwarte"]) vm.runInNewContext(read("opowiesci-"+n+".js"),{window:w});
const H={seria:()=> (title,k)=>({title,k}),krok:(title,k)=>({title,k}),W:"wiki"};
const stories=[...w.OPOWIESCI_TRZYNASTE({esc:String},H),...w.OPOWIESCI_CZTERNASTE({esc:String},H),...w.OPOWIESCI_CZWARTE({esc:String},H)];
const story=id=>stories.find(s=>s.id===id), step=(id,title)=>story(id).steps.find(s=>s.title===title);
function fixture(reduced=false) {
  let now=0,id=0,frames=new Map(),layers=new Map(),sources=new Map(),history=[],markup=[],groups=[],attrs={},odnogi=[],wyspa={textContent:""},label="",playing=false;
  const output={innerHTML:""}, icon={innerHTML:""}, b={querySelector:q=>q==="output"?output:icon,addEventListener(){},setAttribute(k,v){label=v}};
  const css=()=>({add(){},remove(){},toggle(){}});
  const host={isConnected:true,classList:css(),insertAdjacentHTML(_,s){markup.push(s);if(s.includes("data-odnoga"))odnogi=[0,1].map(i=>({setAttribute(k,v){attrs["odnoga"+i]=v}}));if(s.includes("data-etap"))groups=[...s.matchAll(/data-etap="(\d+)"/g)].map(m=>({dataset:{etap:m[1]},classList:{toggle(_,v){this.active=v}}}));},
    querySelector:q=>q===".op-sy"?b:q==="[data-wyspa]"&&odnogi.length?wyspa:q==="[data-prad]"&&markup.some(x=>x.includes("data-prad"))?{setAttribute(k,v){attrs[k]=v}}:null,querySelectorAll:q=>q==="[data-odnoga]"?odnogi:groups};
  const meta={};vm.runInNewContext(read("opowiesci-czas.js"),{window:meta});
  const W={OPOWIESCI_CZAS_KROK:meta.OPOWIESCI_CZAS_KROK,OPOWIESCI_CZAS:()=>({pokaz(d){history.push({d,text:output.innerHTML,features:sources.get("op-s")?.data?.features||[],groups:groups.map(g=>g.classList.active)})},ruch(x){playing=x},stop(){playing=false}})};
  const map={getSource:k=>sources.get(k),getLayer:k=>layers.get(k),addLayer:l=>layers.set(l.id,l),addSource:(k,o)=>sources.set(k,{...o,setData(d){this.data=d}}),removeLayer:k=>layers.delete(k),removeSource:k=>sources.delete(k),hasImage:()=>true};
  vm.runInNewContext(read("opowiesci-symulacje.js"),{window:W,document:{createElement:()=>({}),head:{append(){}}},requestAnimationFrame:f=>(frames.set(++id,f),id),cancelAnimationFrame:i=>frames.delete(i),setTimeout:f=>{f();return 1},clearTimeout(){}});
  const sym=W.OPOWIESCI_SYM({map,ic:()=>"<svg/>",esc:String,bezRuchu:()=>reduced});
  const advance=ms=>{for(let end=now+ms;now<end;){now+=40;const f=[...frames.values()];frames.clear();f.forEach(x=>x(now));}};
  return {sym,host,history,markup,advance,attrs,output,icon,wyspa,groups:()=>groups,playing:()=>playing,label:()=>label,sources, layers, pending:()=>frames.size};
}
test("Dwa kierunki wymiany 1865: postoje, czytelne dwie strzałki, bez udawania historycznej trasy",()=>{
  const k=step("zubrysl","Jelenie za żubry"),f=fixture();f.sym.start(story("zubrysl"),k,[f.host]);
  const q=k.k.sym;assert.match(q.u,/nie przebieg historycznych tras/);assert.equal(q.rok,1865);
  f.advance(3400);assert.match(f.output.innerHTML,/20 jeleni/);
  const a=f.history.at(-1), n=a.features.length;assert.equal(n,4,"pierwsza linia i strzałka z obrysem");
  f.sym.klik();assert.equal(f.label(),"Puść animację");const len=f.history.length;f.advance(6000);assert.equal(f.history.length,len);
  f.sym.klik();f.advance(7500);const b=f.history.at(-1);assert.match(b.text,/20 jeleni na wschód, 4 żubry/);assert.equal(b.features.length,8);
  assert.ok(f.history.filter(x=>!x.d.bezDaty).every(x=>x.d.rok===1865));
  for (const fr of f.history) for (const item of fr.features) {const pts=item.geometry.type==="Point"?[item.geometry.coordinates]:item.geometry.coordinates;assert.ok(pts.every(p=>p.every(Number.isFinite)));}
  assert.deepEqual(Array.from(b.features[1].geometry.coordinates.at(-1)),[23.8683,52.7006]);assert.deepEqual(Array.from(b.features[5].geometry.coordinates.at(-1)),[18.9407,49.9786]);
  f.sym.stop();assert.equal(f.sources.size,0);assert.equal(f.layers.size,0);assert.equal(f.pending(),0);
});
test("Liczebność żubrów to dwa stany: 74 i 3, z osobnymi latami i minimum 3 sekundami na odczyt",()=>{
  const k=step("zubrysl","Zostały trzy"),f=fixture();f.sym.start(story("zubrysl"),k,[f.host]);f.advance(3500);
  assert.ok(f.history.filter(x=>!x.d.bezDaty).every(x=>x.d.rok===1918));assert.match(f.markup[0],/Liczba żubrów \(osobniki\)/);
  assert.match(f.markup[0],/width="226" height="32"/);assert.match(f.markup[0],/>74<\/text>/);assert.match(f.markup[0],/>3<\/text>/);
  f.advance(4500);assert.ok(f.history.filter(x=>x.d.rok===1922&&x.d.mina==="sad").length>=100);
  assert.deepEqual(f.groups().map(x=>x.classList.active),[true,true]);
  f.sym.stop();
});
test("Zegar Warszawy: 12:00 i 12:24 jako przykład, rok 1915 i oddzielny postój przy decyzji",()=>{
  const k=step("zegary","Warszawa miała swój czas"),f=fixture();f.sym.start(story("zegary"),k,[f.host]);f.advance(10500);
  assert.match(f.markup[0],/>12:00<\/text>/);assert.match(f.markup[0],/>12:24<\/text>/);assert.match(f.markup[0],/rotate\(144 273 56\)/);
  assert.ok(f.history.filter(x=>x.d.mina==="focus"&&x.d.rok===1915).length>=90);
  assert.match(f.output.innerHTML,/5 sierpnia 1915/);assert.match(k.k.sym.u,/Przykładowe godziny/);
  f.sym.stop();
});
test("Wieża ciśnień: powolny przepływ, bez fikcyjnej daty, bez ruchu pełen czytelny schemat",()=>{
  const k=step("wiezewody","Woda, która chce w dół"),f=fixture(true);f.sym.start(story("wiezewody"),k,[f.host]);
  assert.match(f.markup[0],/zbiornik/);assert.match(f.markup[0],/kran/);
  assert.match(f.markup[0],/Schemat zasady działania/);assert.equal(f.attrs["stroke-dashoffset"],"0");
  assert.deepEqual(f.groups().map(x=>x.classList.active),[true,true,true]);assert.equal(f.history.at(-1).d.rok,undefined);assert.equal(f.history.at(-1).d.bezDaty,true);assert.equal(f.pending(),0);assert.equal(f.sources.size,0,"schemat w karcie nie dodaje warstw MapLibre");assert.match(f.output.innerHTML,/kranu położonego niżej/);
  f.sym.stop();
});
test("Zmniejszony ruch: kierunki i podpis końcowy są dostępne od razu; wersje loadera aktualne",()=>{
  const f=fixture(true),k=step("zubrysl","Jelenie za żubry");f.sym.start(story("zubrysl"),k,[f.host]);assert.equal(f.history.at(-1).features.length,8);assert.match(f.output.innerHTML,/20 jeleni na wschód, 4 żubry/);assert.equal(f.pending(),0);
  f.sym.stop(); const l=read("side-modules.js");for(const [v,n] of [["trzynaste",5],["czternaste",2],["symulacje",9],["opowiesci",43]])assert.ok(+(l.match(new RegExp(v+"\\.js\\?v=(\\d+)"))||[])[1]>=n,v);
  assert.match(read("opowiesci.js"),/step\.k\?\.sym && !body\.includes\('class="op-sym"'\)/);
});

test("Sobieszewo: najpierw jedno nowe ujście, dopiero 1895 druga odnoga i wyspa",()=>{
  const k=step("wyspy","Jak półwysep stał się wyspą"),f=fixture();f.sym.start(story("wyspy"),k,[f.host]);f.advance(4300);
  assert.equal(f.wyspa.textContent,"Półwysep");assert.equal(f.attrs.odnoga0,"0");assert.equal(f.attrs.odnoga1,"1");assert.ok(f.history.filter(x=>!x.d.bezDaty).every(x=>x.d.rok===1840&&x.d.mina==="curious"&&!x.d.konflikt));
  f.advance(5300);assert.equal(f.wyspa.textContent,"Wyspa Sobieszewska");assert.equal(f.attrs.odnoga1,"0");assert.match(f.output.innerHTML,/31 marca 1895/);assert.match(k.k.sym.u,/nie dokładny przebieg/);
  f.sym.stop();
});

test("Strażnik w zwykłym kroku: konkretna data, nie udaje ruchu i nie dodaje warstw",()=>{
  const k=step("wiezewody","Kielich bez wody"),f=fixture();f.sym.start(story("wiezewody"),k,[]);
  assert.equal(f.history.at(-1).d.rok,1996);assert.equal(f.history.at(-1).d.mina,"happy");assert.equal(f.pending(),0);assert.equal(f.sources.size,0);
  const n=f.history.length;f.sym.start(story("wiezewody"),{title:"Nieznany krok",k:{t:"Wieża stoi od dawna."}},[]);assert.equal(f.history.length,n+1);assert.equal(f.history.at(-1).d.bezDaty,true);assert.equal(f.history.at(-1).d.rok,undefined);
  f.sym.stop();
});
