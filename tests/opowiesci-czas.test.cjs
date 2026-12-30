const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "..", "docs"), read = n => fs.readFileSync(path.join(docs, n), "utf8");
const miny = ["neutral","curious","happy","wow","thinking","sad","blink","focus","delight","laugh","wink","skeptical","fear","angry","touched","embarrassed","impatient","sleepy","relieved","proud","look-left","look-right","look-up","look-down","ciekawy-ukos","badacz","zachwyt-spokojny","slucha","zaduma","nostalgia","eureka","zadowolony","rozbawiony","usmiech-dumny","determinacja","odleglosc","zmeczony","wiatr","spokoj","wspolczucie","czeka","patrzy-na-mape","look-up-left","look-up-right","look-down-left","look-down-right"];
test("Strażnik czasu: jeden SVG, pogodny repertuar, daty i zakresy bez HTML, czyszczenie", () => {
  const boxy = [], styles = [], label = { setAttribute(k,v) { this[k] = v; } }, eyes = {setAttribute(k,v){this[k]=v;}}, window = {};
  const mk = tag => ({ tag, hidden: false, dataset: {}, setAttribute(k,v) { this[k] = v; }, querySelector(q) { return q === ".year" ? label : eyes; }, remove() { this.removed = true; }, getBoundingClientRect() { return { left:12, top:64, width:132, height:107 }; } });
  const doc = { createElement: mk, getElementById: () => styles[0], body:{append: b => boxy.push(b)}, head:{append: b => styles.push(b)} };
  vm.runInNewContext(read("opowiesci-czas.js"), { document:doc, window });
  const z = window.OPOWIESCI_CZAS({ project: p => ({ x: p[0], y: p[1] }) });
  z.pokaz({rok:1944,mina:"sad"}); assert.equal(boxy.length,1); assert.equal(styles.length,1); assert.equal(label.textContent,"1944"); assert.equal(boxy[0].dataset.mina,"sad");
  const paths = new Set(), permitted = new Set(["curious","happy","sad","wow","fear",...miny.filter(m=>m.startsWith("look-"))]);
  for (const mina of miny) {
    z.pokaz({rok:1944,mina,konflikt:["wow","fear"].includes(mina)});
    const actual=boxy[0].dataset.mina;
    assert.ok(permitted.has(actual),mina+" -> "+actual);
    if (!["sad","wow","fear"].includes(actual)) {
      // Stała geometria: otwarte oczy, bez brwi i bez sztucznego wytrzeszczu.
      assert.equal((eyes.innerHTML.match(/rx="9.3" ry="12.1"/g)||[]).length,2,mina);
      assert.equal((eyes.innerHTML.match(/<path/g)||[]).length,0,mina);
    } else {
      assert.equal((eyes.innerHTML.match(/<path/g)||[]).length,2,mina);
    }
    paths.add(eyes.innerHTML);
  }
  assert.equal(paths.size,13); assert.equal(boxy.length,1);
  for (const mina of ["sleepy","zmeczony","focus","odleglosc","angry","impatient","czeka","zaduma","__proto__","blink"]) {
    z.pokaz({rok:1840,mina}); assert.equal(boxy[0].dataset.mina,"curious",mina);
  }
  for(const mina of ["proud","happy","eureka","delight","spokoj","relieved"]) {
    z.pokaz({rok:1840,mina});assert.equal(boxy[0].dataset.mina,"happy",mina);
    assert.equal(boxy[0].dataset.mrug,"1");
  }
  z.pokaz({rok:1840,mina:"sad"});assert.equal(boxy[0].dataset.mina,"sad");assert.equal(boxy[0].dataset.mrug,"0");
  z.pokaz({rok:1440,punkt:[400,110]}); assert.equal(boxy[0].dataset.mina,"look-right");
  for (const [punkt,mina] of [[[22,40],"look-up-left"],[[138,40],"look-up-right"],[[22,158],"look-down-left"],[[138,158],"look-down-right"],[[78,20],"look-up"],[[78,180],"look-down"]]) {
    z.pokaz({rok:1440,punkt}); assert.equal(boxy[0].dataset.mina,mina);
  }
  z.ruch(true); assert.equal(boxy[0].dataset.ruch,"1"); z.ruch(false); assert.equal(boxy[0].dataset.ruch,"0");
  z.pokaz({rok:"1265–1287",mina:"proud"}); assert.equal(label.textContent,"1265–1287"); assert.equal(label["font-size"],"17");
  z.pokaz({rok:"<img>",mina:"__proto__"}); assert.equal(boxy[0].hidden,true);
  z.pokaz({rok:"Dziś",mina:"__proto__"}); assert.equal(boxy[0].hidden,false); assert.equal(boxy[0].dataset.mina,"curious");
  z.pokaz({rok:1840,mina:"wow"});assert.equal(boxy[0].dataset.mina,"curious","przyroda nie wywołuje szerokich oczu");
  z.pokaz({rok:1840,mina:"fear",konflikt:false});assert.equal(boxy[0].dataset.mina,"curious");
  z.pokaz({rok:1939,mina:"fear",konflikt:true});assert.equal(boxy[0].dataset.mina,"fear");
  z.pokaz({rok:"Schemat",mina:"focus"});assert.equal(label.textContent,"");
  assert.equal(boxy[0].hidden,false);assert.equal(boxy[0].dataset.bezDaty,"1");
  assert.equal(eyes.viewBox,"0 0 170 100");assert.match(boxy[0]["aria-label"],/bez przypisanej daty/);
  z.pokaz({rok:"XIV w.",mina:"curious"});assert.equal(label.textContent,"XIV w.");assert.equal(boxy[0].dataset.bezDaty,"0");assert.equal(eyes.viewBox,"0 0 170 138");
  z.stop(); assert.equal(boxy[0].removed,true); z.pokaz({rok:1944}); assert.equal(boxy.length,2); assert.equal(styles.length,1);
  assert.match(styles[0].textContent,/pointer-events:none/);assert.match(styles[0].textContent,/width:112px/);assert.match(styles[0].textContent,/width:100px/);assert.match(styles[0].textContent,/width:82px/); assert.match(styles[0].textContent,/prefers-reduced-motion/); assert.match(styles[0].textContent,/no-anim/);
});
const w = {}, seria = () => (title,k)=>({title,k});
vm.runInNewContext(read("opowiesci-dwunaste.js"), {window:w});
const D = w.OPOWIESCI_DWUNASTE({esc:String},{seria,W:"wiki"}).find(x=>x.id==="dubidze");
const step = title => D.steps.find(k=>k.title===title);
function fixture(reduced=false, badge=false, realDating=false) {
  let now=0, motion=reduced, fns=new Map(), seq=0, after=0, stopped=0, active=null, playing=false;
  const ticks=[], seals=[], zr=new Map(), wr=new Map(), W={}, setPaint=[], models=new Map();
  if(badge)W.PLOTS_PODKLAD_ZNAK={simulation:(key,o)=>seals.push({key,year:o?.year})};
  const clock={pokaz(d){active=d; const data=zr.get("op-s")?.d?.features||[], values=[...models.values()]; ticks.push({ d, caption:out.innerHTML, playing, effects:{flash:data.filter(x=>x.properties.blysk).length, fire:data.filter(x=>x.properties.plomien).length, smoke:data.filter(x=>x.properties.dym).length}, char:values.filter(x=>x.f===4&&x.k>0).length, colored:values.filter(x=>x.f>0).length, buildingSum:values.reduce((a,x)=>a+x.k,0) });},ruch(x){playing=x;},stop(){active=null;playing=false;stopped++;}};
  const out={innerHTML:""}, cls=new Set(), button={ querySelector:()=>out,setAttribute(){},addEventListener(){} };
  const host={isConnected:true,insertAdjacentHTML(){},querySelector:k=>k===".op-sy"?button:null,querySelectorAll:()=>[],classList:{add(){},remove(){},toggle(k,b){b?cls.add(k):cls.delete(k)}}};
  const map={once(){},jumpTo(){},setPadding(){},getSource:id=>zr.get(id),addSource:(id,s)=>zr.set(id,{...s,setData(d){this.d=d;}}),removeSource:id=>zr.delete(id),getLayer:id=>wr.get(id),addLayer:l=>wr.set(l.id,l),removeLayer:id=>wr.delete(id),hasImage:()=>true,setPaintProperty:(...args)=>setPaint.push(args),setFeatureState(q,v){for(const x of Object.values(v))assert.ok(Number.isFinite(x)); models.set(q.id,v)},getZoom:()=>13};
  if(realDating) { for(const f of ["opowiesci-czas.js","opowiesci-podklady.js"]) vm.runInNewContext(read(f),{window:W}); }
  W.OPOWIESCI_CZAS=()=>clock;
  vm.runInNewContext(read("opowiesci-symulacje.js"),{window:W,document:{createElement:()=>({}),head:{append(){}}},requestAnimationFrame:f=>(fns.set(++seq,f),seq),cancelAnimationFrame:n=>fns.delete(n),setTimeout:f=>{f();return 1},clearTimeout(){},matchMedia: () => ({ matches: false }), innerWidth: 1000,innerHeight:800});
  const sym=W.OPOWIESCI_SYM({map,ic:()=>"",esc:String,json:async u=>JSON.parse(read(u)),bezRuchu:()=>motion,po:()=>after++});
  const advance=ms=>{for(let end=now+ms;now<end;) { now+=40;const jobs=[...fns.values()];fns.clear();jobs.forEach(f=>f(now)); }};
  return {sym,host,ticks,seals,advance,setReduced:x=>motion=x,clock:()=>({active,playing,stopped,after}),setPaint,out,cls, layers:()=>wr.size, sources:()=>zr.size};
}
test("historyczne mapy: dokładne lata źródeł, podpis, pauza, pętla i sprzątanie",()=>{
  const k=D.steps.find(x=>x.k.sym?.typ==="mapy"&&x.k.sym.datyMap[0][0]===1914&&x.k.sym.datyMap[1]===1942);
  assert.ok(k); const f=fixture();f.sym.start(D,k,[f.host]);assert.equal(f.clock().active.rok,1914);
  f.advance(1000);f.sym.klik();const n=f.ticks.length;assert.equal(f.clock().playing,false);f.advance(9000);assert.equal(f.ticks.length,n);
  f.sym.klik();f.advance(23500);
  const dates=f.ticks.filter(x=>!x.d.bezDaty), years=new Set(dates.map(x=>x.d.rok)); assert.deepEqual([...years],[1914,1942,1944,1965,"Dziś"]);
  for(const x of dates)assert.ok(x.caption.includes(String(x.d.rok)),x.caption);
  f.advance(1600);assert.equal(f.clock().active.rok,1914);
  f.sym.stop();assert.equal(f.clock().active,null);
  f.sym.start({...D,szczeg:0},k,[f.host]);assert.equal(f.clock().active.rok,1914,"także w zwykłych opowieściach");
});
test("rozwój miasta: ten sam rok co podpis, smutek przy pożarze; wyłączenie ruchu zatrzymuje na końcu",async()=>{
  const k=step("Miasto, które płonęło"), f=fixture();f.sym.start(D,k,[f.host]);await new Promise(r=>setImmediate(r));assert.equal(f.clock().active.rok,1286);
  f.advance(16000);assert.ok(f.ticks.some(x=>x.d.mina==="sad"&&x.d.rok===1508));
  for (const x of f.ticks.filter(x=>!x.d.bezDaty)) assert.ok(x.caption.startsWith("<span><b>"+x.d.rok+"</b>"),x.caption);
  f.setReduced(true);f.advance(40);assert.equal(f.clock().active.rok,2026);assert.equal(f.clock().playing,false);const n=f.ticks.length;f.advance(10000);assert.equal(f.ticks.length,n);
  f.sym.stop();assert.equal(f.clock().active,null);
});
test("bez ruchu oraz zmiana kroku: daty są statyczne, brak daty nie zostawia starej",()=>{
  const f=fixture(true), k=step("Dwie Brzeźnice");f.sym.start(D,k,[f.host]);
  assert.equal(f.clock().active.rok,"Dziś");assert.equal(f.clock().playing,false);
  const bez=D.steps.find(x=>x.k.sym?.typ==="szlak"&&!x.k.sym.datyPrzystankow&&!x.k.sym.datyEtapow);
  f.sym.start(D,bez,[f.host]);assert.equal(f.clock().active.bezDaty,true);assert.equal(f.clock().active.rok,undefined);
  const k2=step("Długosz pakuje się w drogę");f.sym.start(D,k2,[f.host]);assert.equal(f.clock().active.rok,1480);
  f.sym.stop();assert.equal(f.clock().active,null);
});
test("jawne daty odpowiadają datowanym zdjęciom, mapom i przystankom",()=>{
  let n=0;for (const k of D.steps) for (const q of [].concat(k.k.sym||[])) {
    if(q.datyMap){assert.equal(q.datyMap.length,q.mapy.length+1);n++;}
    if(q.datyKadrow){assert.equal(q.datyKadrow.length,q.kadry.length);for(let i=0;i<q.kadry.length;i++)assert.ok(q.kadry[i][1].includes(String(Array.isArray(q.datyKadrow[i])?q.datyKadrow[i][0]:q.datyKadrow[i])));n++;}
    if(q.datyPrzystankow){assert.equal(q.datyPrzystankow.length,q.trasy[0].pkt.filter(p=>p[2]).length);n++;}
  }assert.equal(n,6);
  const loader=read("side-modules.js");assert.ok(loader.indexOf("opowiesci-czas.js?v=")<loader.indexOf("opowiesci-symulacje.js?v="));
});

test("Pożary to osobne sceny: 4,8 s, efekty, strach tylko w roku konfliktu",async()=>{
  const k=step("Miasto, które płonęło"), f=fixture();f.sym.start(D,k,[f.host]);await new Promise(r=>setImmediate(r));
  f.advance(65000);
  for (const rok of k.k.sym.pozary) {
    const scena=f.ticks.filter(x=>x.d.rok===rok);
    // Odstęp fixture 40 ms, minimum 4,6 s; rok nie przesuwa się w trakcie efektu.
    assert.ok(scena.length>=115,`Za krótki pożar ${rok}: ${scena.length}`);
    if (rok === 1939) { assert.ok(scena.filter(x=>x.d.mina==="fear"&&x.d.konflikt===true).length>=25,rok); }
    else { assert.ok(scena.filter(x=>x.d.mina==="focus").length>=25,rok);assert.ok(scena.every(x=>x.d.mina!=="fear"&&x.d.mina!=="wow"&&!x.d.konflikt),rok); }
    assert.ok(scena.filter(x=>x.d.mina==="sad").length>=80,rok);
    assert.ok(scena.some(x=>x.effects.flash===1),rok);
    assert.ok(scena.some(x=>x.effects.fire>0 && x.colored>0),rok);
    assert.ok(scena.some(x=>x.effects.smoke>0),rok);
    assert.ok(scena.some(x=>x.caption.includes("Płomienie i dym")),rok);
    assert.ok(scena.some(x=>x.caption.includes("Zgliszcza")),rok);
    for(const x of scena){assert.ok(x.effects.fire<=22&&x.effects.smoke<=22);assert.ok(Number.isFinite(x.buildingSum));}
    assert.ok(scena.at(-1).buildingSum < scena[0].buildingSum || rok===1881,rok);
  }
  assert.ok(f.ticks.filter(x=>x.d.rok===1827).length>=25,"zwykły ważny rok ma co najmniej sekundę na przeczytanie");
  assert.ok(f.ticks.some(x=>x.d.rok===2026&&x.effects.fire===0&&x.effects.smoke===0&&x.colored===0));
  f.sym.stop();assert.equal(f.layers(),0);assert.equal(f.sources(),0);assert.equal(f.clock().active,null);
  assert.match(k.k.sym.u,/symbolizują pożary/);
});
test("Pauza działa podczas pożaru; po ponownym uruchomieniu scena nie przeskakuje",async()=>{
  const k=step("Miasto, które płonęło"), f=fixture();f.sym.start(D,k,[f.host]);await new Promise(r=>setImmediate(r));
  for(let n=0;n<1000&&!(f.clock().active?.rok===1508 && f.ticks.at(-1).effects.fire>0);n++)f.advance(40);
  const a=f.ticks.at(-1);assert.equal(a.d.rok,1508);assert.ok(a.effects.fire>0);
  f.sym.klik();const n=f.ticks.length;f.advance(5000);assert.equal(f.ticks.length,n);assert.equal(f.clock().active.rok,1508);
  f.sym.klik();f.advance(250);assert.equal(f.clock().active.rok,1508);
  f.sym.stop();
});

test("Jawne daty obejmują ponad 150 kroków, a groźna mina tylko jawne walki",()=>{
  const window={};vm.runInNewContext(read("opowiesci-czas.js"),{window});
  const lookup=window.OPOWIESCI_CZAS_KROK, seen=new Set(), conflicts=new Set(), pogodny=new Set(), smutny=new Set();
  for(const name of fs.readdirSync(docs).filter(f=>/^opowiesci-.*\.js$/.test(f)&&f!=="opowiesci-czas.js")){
    for(const l of read(name).split("\n")){
      const m=l.match(/\b[A-Z][A-Za-z0-9]*\("([^"]+)",\s*\{/), t=l.match(/\bt: "([^"]+)"/);
      if(!m||!t)continue;
      const d=lookup({}, {title:m[1],k:{t:t[1]}});
      if(!d)continue;
      seen.add(m[1]);if(d.rok!=="Dziś"&&!/^[IVX]+ w\.$/.test(d.rok))assert.ok(String(d.rok).split("–").every(rok=>t[1].match(new RegExp("(^|\\D)"+rok+"(?!\\d)"))),m[1]);
      if(d.mina==="fear"||d.mina==="wow"){assert.equal(d.konflikt,true,m[1]);assert.match(t[1],/obleg|bitw|walcz|powstań|rozgrom|pobili/i,m[1]);conflicts.add(m[1]);}
      else {
        assert.equal(d.konflikt,false,m[1]);
        if (d.mina === "sad") smutny.add(m[1]);
        else { assert.ok(["curious","happy"].includes(d.mina),m[1]+": "+d.mina); pogodny.add(m[1]);}
      }
      assert.equal(lookup({}, {title:m[1],k:{t:"Opis bez daty"}}),undefined,m[1]);
    }
  }
  assert.ok(seen.size>=165,seen.size);assert.equal(conflicts.size,6);assert.ok(pogodny.size/seen.size>.85, pogodny.size);assert.ok(smutny.size > 0 && smutny.size <= 15, smutny.size);
  assert.equal(lookup({}, {title:"Rzeka, która wybrała sobie wyjście",k:{t:"Zimą 1840 r. powstała Wisła Śmiała."}}).mina,"curious");
});

test("pieczęć przejmuje chronologię mapy, rok strażnika nie duplikuje daty arkusza",()=>{
 const k=D.steps.find(x=>x.k.sym?.typ==="mapy"&&x.k.sym.datyMap[0][0]===1914&&x.k.sym.datyMap[1]===1942);
 const f=fixture(false,true);f.sym.start(D,k,[f.host]);assert.equal(f.clock().active.bezDaty,true);assert.equal(f.clock().active.rok,undefined);assert.equal(f.seals.at(-1).key,"ros84_1914");
 f.advance(19500);assert.deepEqual([...new Set(f.seals.filter(x=>x.key).map(x=>x.year))],[1914,1942,1944,1965]);assert.equal(f.clock().active.bezDaty,true);
 f.advance(4000);assert.equal(f.seals.at(-1).key,null);f.sym.stop();assert.equal(f.seals.at(-1).key,null);
 const pl=step("Ładna wdowa i złoto"),g=fixture(false,true);g.sym.start(D,pl,[g.host]);assert.equal(g.seals.at(-1).key,null);g.advance(4000);assert.equal(g.seals.at(-1).key,"plan1805");g.sym.stop();assert.equal(g.seals.at(-1).key,null);
});

test("spójna typografia opowieści: krój Barlow Semi Condensed na etykietach i schematach, UI zgodne z Atlasem",()=>{
 const main=read("opowiesci.js"),sym=read("opowiesci-symulacje.js"),pts=read("opowiesci-punkty.js"),clock=read("opowiesci-czas.js");
 for(const [src,id] of [[main,"op-ct"],[main,"op-rec-t"],[main,"op-v-t"],[sym,"op-s-t"]]){
  const fragment=src.slice(src.indexOf('id: "'+id+'"'),src.indexOf('id: "'+id+'"')+420);
  assert.match(fragment,/"text-font": \["Barlow Semi Condensed Medium"\]/,id);
 }
 assert.match(main,/\.op-tip\{[^}]*"Barlow Semi Condensed"/);
 assert.match(main,/\.op-card \.op-foto svg text\{font-family:"Barlow Semi Condensed"/);
 assert.match(sym,/\.op-sg text\{font-family:"Barlow Semi Condensed"/);
 assert.match(clock,/\.op-czas \.year\{font-family:"Barlow Semi Condensed"/);
 assert.match(main,/\.op-card\{[^}]*var\(--ui,/);
 assert.match(pts,/\.op-place-dialog\{[^}]*var\(--ui,/);
 for(const x of ["Medium","SemiBold"]){
   for(const r of ["0-255","256-511","8192-8447"])
     assert.ok(fs.statSync(path.join(docs,"czcionki","Barlow Semi Condensed "+x,r+".pbf")).size>100);
 }
 for(const x of ["medium","semibold"])assert.ok(fs.statSync(path.join(docs,"czcionki","barlow-"+x+".woff")).size>100);
 assert.match(read("app.js"),/transformRequest: url => krojEtykiet\(url\) \|\|/);
});

test("Kolejne daty Strażnika są związane z konkretnymi opowieściami i ich tekstem, nie ze zdjęciami",()=>{
  const window={MIEJSCA:{K:{}}};
  vm.runInNewContext(read("opowiesci-czas.js"),{window});
  vm.runInNewContext(read("opowiesci-podklady.js"),{window});
  const H={seria:()=> (title,k)=>({title,k}),krok:(title,k)=>({title,k}),W:"wiki",dodatki:{}}, ctx={esc:String}, stories=[];
  for(const name of ["tychy","dziewietnaste","dziesiate","dziewiate","szoste"]){
    vm.runInNewContext(read("opowiesci-"+name+".js"),{window});
    stories.push(...window["OPOWIESCI_"+name.toUpperCase()](ctx,H));
  }
  const lookup=window.OPOWIESCI_CZAS_KROK, seen=[];
  for(const st of stories) for(const step of st.steps){
    if(lookup({},step))continue; // wyłącznie nowe, przypisane do id wpisy
    const d=lookup(st,step);if(!d)continue;
    const p=window.OPOWIESCI_PODKLADY.timeFor(st,step);
    seen.push([st.id,step.title,d]);
    if(d.rok==="Dziś"){assert.ok(p?.today,step.title);assert.match(step.k.t,/dziś|dzisiejsz|stoi|stoją/i);}
    else if(d.rok==="XIII w."){assert.equal(p.from,1201);assert.equal(p.to,1300);}
    else if(d.rok==="1951–1955"){assert.equal(p.from,1951);assert.equal(p.to,1955);}
    else {assert.equal(p.from,d.rok,step.title);assert.equal(p.to,d.rok);assert.ok(step.k.t.includes(String(d.rok)),step.title);}
    assert.equal(lookup({id:"nie-ta-opowiesc"},step),undefined,step.title);
    assert.equal(lookup(st,{...step,k:{t:"Niepowiązany opis "+d.rok}}),undefined,step.title);
    assert.ok(["curious","happy","sad","fear"].includes(d.mina));
    assert.equal(d.konflikt,d.mina==="fear");
  }
  assert.equal(seen.length,77);
  assert.equal(seen.filter(x=>x[0]==="tychy").length,42);
  assert.deepEqual(seen.filter(x=>x[2].mina==="fear").map(x=>x[1]),["Noc w Paprocanach","Bomba, która się odbiła"]);
  assert.equal(seen.find(x=>x[1]==="Chór z jednym fletem")[2].akcesorium,"muzyk");
  assert.equal(seen.find(x=>x[1]==="Oddech kopalni")[2].akcesorium,"kask-gorniczy");
  assert.equal(seen.find(x=>x[1]==="Ziemia, która się zapadła")[2].mina,"happy");
});
test("miny kulki: każdy wpis trafia w istniejący rozdział, a rok zgadza się z podkładem",()=>{
  const window={MIEJSCA:{K:{}}},ctx={esc:String,json:async()=>null,Z:{}},H={seria:()=> (title,k)=>({title,k}),krok:(title,k)=>({title,k}),W:"wiki",dodatki:{}},S=[];
  for(const f of ["opowiesci-czas.js","opowiesci-podklady.js"])vm.runInNewContext(read(f),{window});
  for(const f of fs.readdirSync(docs).filter(f=>/^opowiesci-(?!czas|podklady|symulacje|punkty|model|miejsca|kadr|okolica|udostepnij)/.test(f)&&f.endsWith(".js"))){
    const byly=new Set(Object.keys(window));vm.runInNewContext(read(f),{window,encodeURIComponent,Promise});
    const n=Object.keys(window).find(q=>!byly.has(q)&&typeof window[q]==="function");if(!n)continue;
    const l=window[n](ctx,H);S.push(...(Array.isArray(l)?l:l?.nowe||[]));
  }
  const src=read("opowiesci-czas.js"),blok=src.slice(src.indexOf("// seria 21"),src.indexOf("const rozdzial =")),wpisy=[...blok.matchAll(/\["([^\\]+)\\n([^"]+)",\[(\d+),"([^"]+)","(\w+)","([^"]*)"\]\]/g)];
  assert.ok(wpisy.length>=130);assert.equal(wpisy.length,blok.split("\n").filter(l=>/^\s+\["/.test(l)).length);
  for(const [,id,title,rok,,mina,a] of wpisy){
    const st=S.find(s=>s.id===id),step=st?.steps.find(k=>k.title===title);assert.ok(step,id+": "+title);
    const d=window.OPOWIESCI_CZAS_KROK(st,step);assert.ok(d,title);assert.equal(d.rok,+rok,title);assert.equal(d.mina,mina,title);assert.ok(["curious","happy","sad"].includes(mina));
    assert.equal(window.OPOWIESCI_PODKLADY.timeFor(st,step).from,+rok,title);if(a)assert.ok(src.includes('"'+a+'": '),a);
  }
});
test("Strażnik w statycznym rozdziale mruga dyskretnie, a bezruch i zmiana kroku działają",()=>{
  const w={};vm.runInNewContext(read("opowiesci-czas.js"),{window:w});
  vm.runInNewContext(read("opowiesci-tychy.js"),{window:w});
  const st=w.OPOWIESCI_TYCHY({esc:String},{seria:()=> (title,k)=>({title,k}),W:"wiki"})[0];
  const k=st.steps.find(q=>q.title==="Pięć groszy za gonty"), data=w.OPOWIESCI_CZAS_KROK(st,k);
  const fakeWindow={OPOWIESCI_CZAS_KROK:w.OPOWIESCI_CZAS_KROK};
  let active=null, redukcja=false, stops=0;
  fakeWindow.OPOWIESCI_CZAS=()=>({pokaz:d=>active=d,stop:()=>{active=null;stops++;}});
  vm.runInNewContext(read("opowiesci-symulacje.js"),{window:fakeWindow,document:{createElement:()=>({}),head:{append(){}}},requestAnimationFrame:()=>1,cancelAnimationFrame(){},clearTimeout(){},matchMedia: () => ({ matches: false }), innerWidth: 1000,innerHeight:800});
  const map={getLayer:()=>null,getSource:()=>null};
  const sym=fakeWindow.OPOWIESCI_SYM({map,ic:()=>"",esc:String,json:async()=>null,bezRuchu:()=>redukcja});
  sym.start(st,k,[]);assert.equal(active.rok,data.rok);assert.equal(active.spokojnie,true);
  redukcja=true;sym.start(st,k,[]);assert.equal(active.spokojnie,false);
  sym.start(st,{title:"Bez daty",k:{}},[]);assert.equal(active.bezDaty,true);assert.equal(active.rok,undefined);assert.ok(stops>=3);
  assert.match(read("opowiesci-czas.js"),/data-spokojnie="1"/);
  assert.match(read("opowiesci-czas.js"),/prefers-reduced-motion:reduce/);
});

test("niedatowany domyślny podkład nie wyłącza Strażnika: rzeczywisty start sceny",()=>{
 const f=fixture(false,false,true), st={id:"nowa"};
 f.sym.start(st,{title:"Historia",k:{t:"W 1929 roku zbudowano halę.",rokPodkladu:"dziś"}},[]);
 assert.equal(f.clock().active.rok,1929); assert.equal(f.clock().active.mina,"curious");
 f.sym.start(st,{title:"Legenda",k:{t:"Legenda o skale.",rokPodkladu:"dziś"}},[]);
 assert.equal(f.clock().active.bezDaty,true);assert.equal(f.clock().active.rok,undefined);
 f.sym.start(st,{title:"Gród",k:{t:"Około 1170 roku ufundowano kościół."}},[]);
 assert.equal(f.clock().active.rok,"ok. 1170");
 f.sym.start(st,{title:"Widok",k:{t:"Na zdjęciu widać zabytek.",rokOpowiesci:"Dziś"}},[]);
 assert.equal(f.clock().active.rok,"Dziś");
 f.sym.stop();assert.equal(f.clock().active,null);
});
