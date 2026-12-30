"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {catalogue}=require("../scripts/opowiesci-daty.cjs");
const docs=path.join(__dirname,"../docs"),read=n=>fs.readFileSync(path.join(docs,n),"utf8");
const {readdirSync}=fs, stories=catalogue(read,readdirSync(docs));
test("każda scena katalogu pokazuje prawdziwego Strażnika, bez zegara przy braku daty",()=>{
 const window={}, styles=[]; let current;
 const el=()=>({dataset:{},hidden:false,textContent:"",setAttribute(k,v){this[k]=v;}});
 const document={head:{append:x=>styles.push(x)},body:{append:x=>current=x},getElementById:id=>styles.find(x=>x.id===id),createElement(){
  const o=el(), parts={".year":el(),".eyes":el(),".akcesorium":el(),svg:el()};
  return Object.assign(o,{parts,querySelector:q=>parts[q],remove(){current=null;}});
 }};
 for(const f of ["opowiesci-czas.js","opowiesci-podklady.js","opowiesci-symulacje.js"])vm.runInNewContext(read(f),{window,document,cancelAnimationFrame(){},clearTimeout(){},matchMedia:()=>({matches:false})});
 const map={getLayer:()=>null,getSource:()=>null,addLayer(){},addSource(){},getStyle:()=>({layers:[]}),setTerrain(){}};
 const sym=window.OPOWIESCI_SYM({map,ic:()=>"",esc:String,json:async()=>null,bezRuchu:()=>false});
 let dated=0,neutral=0,explicit=0,auto=0;
 for(const st of stories)for(const step of st.steps){
  // Bez hosta animacji: test widoku gotowej sceny zanim timeline się uruchomi.
  sym.start(st,step,[]);
  assert.ok(current&&!current.hidden,st.id+" / "+step.title);
  const title=current.parts[".year"].textContent, data=window.OPOWIESCI_CZAS_KROK(st,step);
  if(current.dataset.bezDaty==="1"){
   neutral++; assert.equal(title,"");assert.match(current["aria-label"],/bez przypisanej daty/);
   assert.match(current.parts.svg.viewBox,/ 170 \d+$/);
  } else {
   dated++; assert.doesNotMatch(title,/Schemat|Opowieść|undefined/);
   assert.ok(window.OPOWIESCI_CZAS_ROK(title),title);
   if(data)explicit++;else auto++;
  }
  assert.ok(["curious","happy","sad","fear","wow"].includes(current.dataset.mina)||current.dataset.mina.startsWith("look-"));
  if(["fear","wow"].includes(current.dataset.mina)) assert.equal(data?.konflikt,true);
 }
 sym.stop();assert.equal(current,null);
 assert.ok(stories.length>=309);assert.equal(dated+neutral,stories.reduce((n,s)=>n+s.steps.length,0));
 assert.ok(dated>800&&neutral>1500);assert.ok(explicit>400&&auto>400);
 console.log(JSON.stringify({stories:stories.length,scenes:dated+neutral,dated,explicit,auto,neutral}));
 assert.match(styles.find(x=>x.id==="op-czas-styl").textContent,/data-bez-daty="1"\] \.clock/);
});
test("rok w kontekście głównej sceny, nie w pobocznym zdaniu lub przypadku zdjęcia",()=>{
 const window={};vm.runInNewContext(read("opowiesci-podklady.js"),{window});const {narrationFor}=window.OPOWIESCI_PODKLADY;
 const s=(title,t)=>({title,k:{t}});
 assert.equal(narrationFor(s("Wieża", "W XIV wieku zbudowano wieżę, a w 2003 r. ją odnawiano.")).label,"XIV w.");
 assert.equal(narrationFor(s("Wieża", "W XIV w. powstała wieża. Później ją remontowano.")).label,"XIV w.");
 assert.equal(narrationFor(s("W XIV wieku", "Właściwą wieżę wzniesiono w XIV w. Do dziś stoi.")).label,"XIV w.");
 assert.equal(narrationFor(s("Wieża", "Wieża stoi nad rzeką. W 2003 roku odnowiono sąsiedni most.")),null);
 assert.equal(narrationFor(s("Wieża", "Na zdjęciu z 2003 roku stoi samochód obok wieży.")),null);
 assert.equal(narrationFor(s("Wieża", "W 1900 roku stał tam dom, a w 2004 roku zamek.")),null);
 assert.equal(narrationFor(s("Odbudowa", "W 1929 roku zbudowano dworzec. W 2024 roku go odnowiono.")),null);
 assert.equal(narrationFor(s("Spalony ratusz", "W 1888 roku zbudowano ratusz. W czasie wojny spłonął.")),null);
 assert.equal(narrationFor({title:"Odbudowa",k:{t:"W 1929 roku zbudowano dworzec. W 2024 roku go odnowiono.",rokOpowiesci:2024}}).from,2024);
});
