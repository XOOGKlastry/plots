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

test("ręcznie przeczytana partia 31 grudnia: data głównego zdarzenia i świadomie niedatowane sceny",()=>{
 const window={};for(const f of ["opowiesci-czas.js","opowiesci-podklady.js"])vm.runInNewContext(read(f),{window});
 const choices={
  kultowe:[1999,null,null,1981,null,null,null,null,null,1983,null],
  kwinto:[1981,1981,1981,1981,1981,1981,1981,1981,null,null],
  przebranie:[1967,2014,null,"2015–2016",null,1997,null,1974,null,null,1983],
  zaglebia:[null,null,null,1995,null,null,null,"1990–1999","XIX w.",null,2006],
  kopyto:[null,"XIX w.","XVIII w.","XIX w.",1937,null,"1615–1619",1661,"XIX w.",1889,null],
  porodowki:[2025,"2010–2025","2010–2026",2025,1912,1943,1971,2006,"2010–2025",2025,2026,2025]
 };
 let n=0,dated=0,neutral=0;
 for(const [id,expected] of Object.entries(choices)){
  const st=stories.find(x=>x.id===id);assert.equal(st.steps.length,expected.length);
  for(const [i,step] of st.steps.entries()){
   n++;const d=window.OPOWIESCI_CZAS_KROK(st,step),p=window.OPOWIESCI_PODKLADY.timeFor(st,step);
   assert.ok(d,id+" / "+step.title);
   if(expected[i]===null){neutral++;assert.equal(d.bezDaty,true,step.title);assert.equal(p,null,step.title);assert.equal(d.rok,undefined);}
   else{dated++;assert.equal(d.rok,expected[i],step.title);assert.equal(JSON.stringify(p),JSON.stringify(window.OPOWIESCI_PODKLADY.period(expected[i])),step.title);}
   assert.ok(["curious","happy","sad"].includes(d.mina));
   assert.equal(window.OPOWIESCI_CZAS_KROK(st,{...step,k:{...step.k,t:"Zmieniono tekst opowieści."}}),undefined,step.title);
  }
 }
 assert.deepEqual([n,dated,neutral],[66,41,25]);
});

test("redakcja 1 stycznia: daty wydarzeń, dane roczników i świadome braki w paleontologii",()=>{
 const window={};for(const f of ["opowiesci-czas.js","opowiesci-podklady.js"])vm.runInNewContext(read(f),{window});
 const choices={"slawojka":[2003,2025,2025,2025,null,null,null,null,1635,null,1454,1886,"XVII w."],"radio":[2026,"1925–1926",1928,1956,1960,null,1982,"1952–1994",2004,2012,2026,2026,2026],"imiona":[2025,2025,2025,2025,2025,2025,1823,1998,2025,2025,null,null],"uczelnie":[2026,1364,"XV w.","ok. 1620",1594,1702,1952,1927,"1981–1983",1965,1956,2001,2026],"smok":[null,null,null,null,null,null,null,1999,2021,2004,null]};
 let n=0,dated=0,neutral=0;
 for(const [id,expected] of Object.entries(choices)){
  const st=stories.find(x=>x.id===id);assert.equal(st.steps.length,expected.length);
  for(const [i,step] of st.steps.entries()){
   n++;const d=window.OPOWIESCI_CZAS_KROK(st,step),p=window.OPOWIESCI_PODKLADY.timeFor(st,step);
   assert.ok(d,id+" / "+step.title);
   const manual=window.OPOWIESCI_PODKLADY.period(step.k?.rokPodkladu ?? step.rokPodkladu);
   if(expected[i]===null){neutral++;assert.equal(d.bezDaty,true,step.title);assert.equal(JSON.stringify(p),JSON.stringify(manual),step.title);assert.equal(d.rok,undefined);}
   else{dated++;assert.equal(d.rok,expected[i],step.title);assert.equal(JSON.stringify(p),JSON.stringify(manual||window.OPOWIESCI_PODKLADY.period(expected[i])),step.title);}
   assert.ok(["curious","happy","sad"].includes(d.mina));
   assert.equal(window.OPOWIESCI_CZAS_KROK(st,{...step,k:{...step.k,t:"Zmieniono tekst opowieści."}}),undefined,step.title);
  }
 }
 assert.deepEqual([n,dated,neutral],[62,46,16]);
 assert.match(stories.find(x=>x.id==="uczelnie").steps[2].k.t,/Według legendy/);
 assert.match(stories.find(x=>x.id==="smok").steps[7].k.t,/1997 r\., a w 1999 r\./);
});
