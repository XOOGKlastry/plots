const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "..", "docs"), read = n => fs.readFileSync(path.join(docs, n), "utf8");
const miny = ["neutral","curious","happy","wow","thinking","sad","blink","focus","delight","laugh","wink","skeptical","fear","angry","touched","embarrassed","impatient","sleepy","relieved","proud","look-left","look-right","look-up","look-down","ciekawy-ukos","badacz","zachwyt-spokojny","slucha","zaduma","nostalgia","eureka","zadowolony","rozbawiony","usmiech-dumny","determinacja","odleglosc","zmeczony","wiatr","spokoj","wspolczucie","czeka","patrzy-na-mape","look-up-left","look-up-right","look-down-left","look-down-right"];
const stroje = ["mitra","piuska","wojskowa","cylinder","kask","kask-bialy","kask-gorniczy","widly","biret","binokle","kapelusz","kolejarz","korona","helm","husarz","lotnik","astronauta","marynarz","strazak","rowerzysta","muzyk","astronom","kucharz","kibic","kompas","wedrowiec","malarz","lupa","naukowiec"];

function fixture() {
  let rokSystemu=2026, okoZapisy=0, kostiumZapisy=0;
  let oczyText="", kostiumText="";
  const window={}, boxes=[], styles=[];
  const eyes={get innerHTML(){return oczyText;},set innerHTML(x){oczyText=x;okoZapisy++;}};
  const kostium={get innerHTML(){return kostiumText;},set innerHTML(x){kostiumText=x;kostiumZapisy++;}};
  const year={setAttribute(k,v){this[k]=v;}}, svg={setAttribute(k,v){this[k]=v;}};
  const query={".year":year,".eyes":eyes,".akcesorium":kostium,"svg":svg};
  const node=tag=>({tag,hidden:false,dataset:{},setAttribute(k,v){this[k]=v;},querySelector:k=>query[k],remove(){this.removed=true;},getBoundingClientRect(){return {left:12,top:64,width:100,height:90};}});
  const document={createElement:node,getElementById:()=>styles[0],head:{append:s=>styles.push(s)},body:{append:b=>boxes.push(b)}};
  class DateTest {getFullYear(){return rokSystemu;}}
  vm.runInNewContext(read("opowiesci-czas.js"),{window,document,Date:DateTest});
  return {window,boxes,eyes,kostium,year,svg,liczOczy:()=>okoZapisy,liczKostium:()=>kostiumZapisy,ustawRok:r=>rokSystemu=r};
}

test("29 różnych akcesoriów jest dekoracyjną warstwą jednego SVG, bez wymiany oczu i licznika",()=>{
  const f=fixture(), z=f.window.OPOWIESCI_CZAS({});
  z.pokaz({rok:1957,mina:"curious"});
  const base=f.eyes.innerHTML, paths=new Set(), before=f.liczOczy(), b=f.boxes[0];
  assert.match(b.innerHTML,/<g class="akcesorium" aria-hidden="true"><\/g><g class="clock">/);
  assert.match(b.innerHTML,/circle cx="82" cy="52" r="44"/);
  for (const akcesorium of stroje) {
    z.pokaz({rok:1957,mina:"curious",akcesorium});
    assert.equal(b.dataset.akcesorium,akcesorium);
    assert.ok(f.kostium.innerHTML.length>100,akcesorium);
    assert.equal(f.eyes.innerHTML,base);
    assert.equal(f.year.textContent,"1957");
    assert.match(f.svg.viewBox,/^0 -?\d+ 170 \d+$/);
    assert.ok(+f.svg.height>=138);
    assert.equal(f.liczOczy(),before);
    const n=f.liczKostium();
    z.pokaz({rok:1958,mina:"curious",akcesorium});
    assert.equal(f.liczKostium(),n,"kolejna klatka nie przebudowuje stroju");
    paths.add(f.kostium.innerHTML);
  }
  assert.equal(paths.size,29); assert.equal(f.boxes.length,1);
  // Nieznany identyfikator nie staje się treścią SVG, nie przenosi się do kolejnego kroku.
  z.pokaz({rok:1957,mina:"curious",akcesorium:"<img onerror=alert(1)>"});
  assert.equal(f.kostium.innerHTML,"");assert.equal(b.dataset.akcesorium,"");assert.equal(f.svg.viewBox,"0 0 170 138");assert.equal(f.svg.height,"138");
  z.pokaz({rok:1957,mina:"curious",akcesorium:"constructor"});
  assert.equal(f.kostium.innerHTML,"");
  z.pokaz({rok:1957,mina:"curious",akcesorium:"mitra"});
  // Niedatowany kadr ukrywa całego strażnika; kolejny datowany kadr bez stroju ma czystą kulkę.
  z.pokaz({rok:null});assert.equal(b.hidden,true);
  z.pokaz({rok:1958});assert.equal(b.hidden,false);assert.equal(f.kostium.innerHTML,"");
  z.stop();assert.equal(b.removed,true);
});

test("żadna czapka nie zmienia miny na groźną: strach wyłącznie w jawnym konflikcie",()=>{
  const f=fixture(), z=f.window.OPOWIESCI_CZAS({});
  z.pokaz({rok:1921,akcesorium:"wojskowa",mina:"fear",konflikt:false});
  assert.equal(f.boxes[0].dataset.mina,"curious");
  z.pokaz({rok:1921,akcesorium:"wojskowa",mina:"wow"});
  assert.equal(f.boxes[0].dataset.mina,"curious");
  z.pokaz({rok:1921,akcesorium:"wojskowa",mina:"fear",konflikt:true});
  assert.equal(f.boxes[0].dataset.mina,"fear");
  const p=new Set();
  for(const mina of miny){z.pokaz({rok:1921,akcesorium:"wojskowa",mina,konflikt:true});p.add(f.eyes.innerHTML);}
  assert.equal(p.size,13);
});

test("teraźniejszość na liczniku ma dynamiczny rok kalendarzowy, data historyczna nie zależy od zegara",()=>{
  const f=fixture(), z=f.window.OPOWIESCI_CZAS({}), d={rok:"Dziś",mina:"neutral"};
  z.pokaz(d);assert.equal(f.year.textContent,"2026");
  assert.equal(f.boxes[0]["aria-label"],"Czas opowieści: dziś, 2026");
  f.ustawRok(2027);z.pokaz(d);assert.equal(f.year.textContent,"2027");assert.equal(d.rok,"Dziś");
  z.pokaz({rok:1944});assert.equal(f.year.textContent,"1944");assert.equal(f.boxes[0]["aria-label"],"Czas opowieści: 1944");
  z.pokaz({rok:"1805 / dziś"});assert.equal(f.year.textContent,"1805 / dziś");
});

test("41 dopasowań strojów to istniejące kroki i ich dosłowne fragmenty, nie rozpoznawanie słów kluczowych",()=>{
  const window={MIEJSCA:{K:{}}};
  vm.runInNewContext(read("opowiesci-czas.js"),{window});
  const H={seria:()=> (title,k)=>({title,k}),krok:(title,k)=>({title,k}),W:"wiki",dodatki:{}}, ctx={esc:String}, stories=[];
  for(const n of ["dziewiate","trzecie","pietnaste","slask","slask2","dwunaste","czwarte","piate","szoste","siodme","osme","jedenaste","trzynaste"]){
    vm.runInNewContext(read("opowiesci-"+n+".js"),{window});
    const f=Object.keys(window).find(k=>k.toLowerCase().endsWith("_"+n));
    stories.push(...window[f](ctx,H));
  }
  const seen=new Map(), types=new Set(), staticMatches=[];
  for(const st of stories) for(const step of st.steps){
    const a=window.OPOWIESCI_CZAS_AKCESORIUM(st,step);if(!a)continue;
    const k=st.id+"/"+step.title;assert.ok(!seen.has(k));seen.set(k,a);types.add(a);assert.ok(stroje.includes(a));
    const data=window.OPOWIESCI_CZAS_KROK(st,step);
    if(data){assert.equal(data.akcesorium,a);staticMatches.push(k);}
    assert.equal(window.OPOWIESCI_CZAS_AKCESORIUM({...st,id:"inna"},step),undefined,k);
    assert.equal(window.OPOWIESCI_CZAS_AKCESORIUM(st,{...step,title:"inna"}),undefined,k);
    assert.equal(window.OPOWIESCI_CZAS_AKCESORIUM(st,{...step,k:{t:"W opisie występuje słowo biskup, żołnierz, kino i kask."}}),undefined,k);
  }
  assert.equal(seen.size,41); assert.equal(types.size,27);assert.ok(staticMatches.length>=7,staticMatches.join(", "));
  assert.equal(seen.get("skradzione/Książę okradł papieża"),"piuska");
  assert.equal(seen.get("slgranice/Państwo biskupa"),"mitra");
  assert.equal(seen.get("slpowstania/Bitwa o świętą górę"),"wojskowa");
  assert.equal(seen.get("dubidze/Profesor od ziemi"),"biret");
  assert.equal(seen.get("dubidze/Wiatraki zamiast drzew"),"kask");
  assert.equal(seen.get("plan/Osiedla od A do Z"),"kask-bialy");
  assert.equal(seen.get("kopalnie/Miedź spod Lubina"),"kask-bialy");
  assert.equal(seen.get("kopalnie/Zjedź na dół"),"kask-gorniczy");
  assert.equal(seen.get("zfabryki/Miedziane miasta"),"kask-bialy");
  const kop=stories.find(x=>x.id==="kopalnie"), dol=kop.steps.find(x=>x.title==="Zjedź na dół");
  assert.equal(window.OPOWIESCI_CZAS_KROK(kop,dol).rok,"Dziś");
  // Bitwa z kapeluszem nie mogła przypadkiem zmienić statusu konfliktu.
  const st=stories.find(x=>x.id==="slpowstania"), step=st.steps.find(x=>x.title==="Bitwa o świętą górę");
  const d=window.OPOWIESCI_CZAS_KROK(st,step);
  assert.equal(d.konflikt,true);assert.equal(d.mina,"fear");
});


test("kaski zachowują geometrię osłony, lampę ma tylko wariant górniczy",()=>{
  const f=fixture(), z=f.window.OPOWIESCI_CZAS({});
  for(const a of ["kask","kask-bialy","kask-gorniczy"]){
    z.pokaz({rok:1957,mina:"focus",akcesorium:a});
    assert.equal(f.svg.viewBox,"0 -23 170 161");
    assert.match(f.kostium.innerHTML,/id="kaskSkorupa"/);
    assert.match(f.kostium.innerHTML,/id="kaskDaszek"/);
    assert.equal(f.kostium.innerHTML.includes('cx="87.5" cy="8" r="10.8"'),a==="kask-gorniczy");
    assert.equal(f.boxes[0].dataset.mina,"curious");
  }
});
