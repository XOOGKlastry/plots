/* Archiwalne loty dochodzą w tle: krok nie czeka na Geoportal, a wybór czytelnika zostaje. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const docs=path.join(__dirname,"..","docs"),read=n=>fs.readFileSync(path.join(docs,n),"utf8"),src=read("opowiesci.js");
const kawalek=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)};
const chwila=(ms=0)=>new Promise(r=>setTimeout(r,ms)),st={id:"proba",color:"#000"},krok={title:"Krok",k:{at:[19,50.1],km:1,orto:1,t:"W 2011 r. sprawdzono drogę."}};
function dobor(lata,wycinek){
  let pytan=0;const window={PLOTS_ORTOFOTO_ROCZNIK:{years:()=>{pytan++;return lata()},getArchive:async(p,rok)=>({status:rok===2013?"no-coverage":"coverage"})}};
  vm.runInNewContext(read("opowiesci-podklady.js"),{window});
  const ctx=vm.createContext({window,performance,setTimeout,clearTimeout,Date,Math,Number,geojson:async()=>({}),wyciety:()=>wycinek||null,dawna:()=>true,kafelIstnieje:async()=>false});
  vm.runInContext("let blisko=null,wyciete={};const ARK_1_25=['zmtb_1885'],tylkoWycinek=v=>ARK_1_25.includes(v);const WYCIETE='a',WYCINKI='c',INDEX_MAP='d';"+kawalek("  const LOT_KAFEL = ","  /* Własne wycinki podkładów")+kawalek("  const wezel = ","  /* Miejsca kroku, do których")+kawalek("  const ARKUSZE = ","  // Czekamy tylko chwilę")+kawalek("  const zLimitem = ","  const opisPodkladu")+"window.t={podklady,lotyMiejsc};",ctx);
  return {...window.t,pytan:()=>pytan};
}
test("milczący Geoportal nie wstrzymuje podkładów kroku",async()=>{
  const {podklady}=dobor(()=>new Promise(()=>{})),t=performance.now(),p=await podklady(st,krok);
  assert.ok(performance.now()-t<300);assert.equal(p.start,"orto");assert.ok(p.czeka);assert.deepEqual(p.lista.map(q=>q.v).join(),"mapa,orto,topo");
});
test("loty trafiają do listy według dotychczasowych zasad, a pytanie idzie raz na krok",async()=>{
  const d=dobor(async()=>[1997,2009,2012,2013,2021]),p=await d.podklady(st,krok);await p.czeka.task;
  const q=await d.podklady(st,krok);assert.equal(q.czeka,null);assert.equal(q.lista.map(x=>x.v).join(),"mapa,orto,orto:2009,orto:2012,topo");assert.equal(q.start,"orto","lot bez naszego wycinka nie otwiera kroku");assert.equal(d.pytan(),1);
});
test("po awarii Geoportalu następne wejście pyta znowu; krok sprzed lotów nie pyta wcale",async()=>{
  const d=dobor(async()=>{throw Error("503")}),p=await d.podklady(st,krok);await p.czeka.task;assert.equal(d.lotyMiejsc.size,0);await d.podklady(st,krok);await chwila();assert.equal(d.pytan(),2);
  const dawny=await d.podklady(st,{title:"Dawno",k:{...krok.k,t:"W 1890 r. zbudowano most."}});assert.equal(dawny.czeka,null);assert.equal(d.pytan(),2);
});
test("lot z cudzej usługi czeka w pasku, krok otwiera się na nim dopiero z naszym wycinkiem",async()=>{
  const start=async(km,wycinek)=>{const d=dobor(async()=>[2009,2012],wycinek),k={...krok,k:{...krok.k,km}};await (await d.podklady(st,k)).czeka.task;const p=await d.podklady(st,k);return [p.start,p.lista.filter(q=>/^orto:/.test(q.v)).length].join()};
  assert.equal(await start(4),"orto,2");assert.equal(await start(12),"orto,2");assert.equal(await start(12,true),"orto:2012,2");
});
test("krok o jednym miejscu nie stoi na gładkiej mapie: otwiera się na naszym zdjęciu, chyba że autor chciał mapy albo kadr jest szeroki",async()=>{
  const lot={c:[[18.9,50.2],[19.1,50.2],[19.1,50],[18.9,50]]},start=async(k,w=lot)=>{const d=dobor(async()=>[],w);return (await d.podklady(st,{title:"Las",k:{at:[19,50.1],km:1,t:"Stary las.",...k}})).start};
  assert.equal(await start({}),"orto");assert.equal(await start({},null),"mapa");assert.equal(await start({pk:"mapa"}),"mapa");assert.equal(await start({km:12}),"mapa");assert.equal(await start({sym:{typ:"szlak"}}),"mapa");
  assert.equal(await start({},{c:[[18.9999,50.2],[19.0001,50.2],[19.0001,50],[18.9999,50]]}),"mapa","wycinek mniejszy od kadru");
});
test("arkusz ucięty w środku kadru zostaje w pasku, ale nie otwiera kroku",()=>{
  const c=vm.createContext({});vm.runInContext(kawalek("  const wezel = ","  /* Miejsca kroku, do których")+kawalek("  const ARKUSZE = ","  // Czekamy tylko chwilę")+"this.t={wezel,arkuszMa,pelnyKadr,skalaArk,kmArk};",c);const {wezel,pelnyKadr,skalaArk,kmArk}=c.t,[x,y]=wezel([19,50.1],13),r=(a,b)=>Object.fromEntries([-3,-2,-1,0,1,2,3].map(d=>[y+d,[[x+a,x+b]]]));
  assert.equal(pelnyKadr(r(-4,4),[19,50.1],10),true);assert.equal(pelnyKadr(r(-4,0),[19,50.1],10),false);assert.equal(pelnyKadr(null,[19,50.1],10),true,"wydanie spoza spisu");
  assert.equal(skalaArk("wig300_1937"),300);assert.equal(kmArk("wig300_1937"),10);assert.equal(kmArk("wig25_1933"),0);
});
test("kadr lotu schodzi do skali, w której usługa oddaje zdjęcie, a nie biały obraz",()=>{
  const c=vm.createContext({wyciety:()=>null});vm.runInContext(kawalek("  const LOT_KAFEL = ","  /* Własne wycinki podkładów")+kawalek("  const zawez = ","  const flyTo = ")+"this.t={zawez,LOT_KAFEL,LOT_ZOOM};",c);const {zawez,LOT_KAFEL,LOT_ZOOM}=c.t,b=[[19,50],[19.4,50.2]];
  assert.ok(Math.round(LOT_ZOOM-.05)>=LOT_KAFEL,"kafle rastra dobiera zaokrąglony zoom");assert.ok(40075016.7/2**LOT_KAFEL/512<10,"piksel poniżej 10 m");
  assert.equal(zawez(b,14,12.6),b);assert.equal(zawez(b,undefined,12.6),b);const w=zawez(b,10.6,12.6);assert.ok(Math.abs(w[1][0]-w[0][0]-.1)<1e-9&&Math.abs((w[0][1]+w[1][1])/2-50.1)<1e-9);
  assert.match(src,/minzoom: key === "topo" \? 11 : LOT_KAFEL/);
});
function dolacz(o={}){
  const zapis=[],zrodlo={isConnected:true,innerHTML:"Źródło: stare."},pk={dataset:{open:o.lista?"1":"0"},matches:()=>false,contains:()=>false};
  const ctx=vm.createContext({LOTY_CZAS:+src.match(/LOTY_CZAS = (\d+)/)[1],performance:{now:()=>o.po||900},setTimeout:()=>1,clearTimeout(){},document:{querySelector:()=>null,activeElement:null},ui:{pk,card:{querySelector:()=>zrodlo}},rtok:1,story:st,wariant:o.wariant??null,
    map:{getLayer:()=>0,on(){},off(){}},vis(){},wyciety:()=>null,podklady:async()=>({krok:"k",at:[19,50],lista:[{v:"orto"},{v:"orto:2012"}],start:"orto:2012"}),
    dolozPodklady:p=>zapis.push("dołożone "+p.lista.length),pasekPodkladow:(p,on)=>zapis.push("pasek "+on),wizStep:async(a,b,c,doszly)=>{zapis.push("mapa "+doszly);return {src:"Źródło: nowe.",on:"orto:2012",p:{at:[19,50]}}}});
  ctx.odnow=()=>{}; vm.runInContext(kawalek("  const RUCH = ","  /* Dodatkowe zdjęcia kroków")+(o.ruszona?"ruszyl({type:'movestart',originalEvent:{}});":"ruszyl({type:'movestart'});")+"this.dolaczLoty=dolaczLoty;",ctx);
  ctx.dolaczLoty(st,krok,o.my||1,{on:o.wariant||"orto",p:{czeka:{od:0,task:Promise.resolve(o.loty||[{v:"orto:2012"}])}}});
  return chwila(5).then(()=>({zapis,src:zrodlo.innerHTML}));
}
test("lot zostaje podkładem startowym, gdy czytelnik nic nie ruszał; w karcie zmienia się tylko źródło",async()=>assert.deepEqual(await dolacz(),{zapis:["mapa true"],src:"Źródło: nowe."}));
test("wybrany podkład, ruszona mapa, otwarta lista i spóźniona odpowiedź: przybywa tylko przycisków",async()=>{
  for(const o of [{wariant:"mapa"},{ruszona:1},{lista:1},{po:4600}])assert.deepEqual(await dolacz(o),{zapis:["dołożone 2","pasek "+(o.wariant||"orto")],src:"Źródło: stare."},JSON.stringify(o));
  assert.deepEqual((await dolacz({my:7})).zapis,[],"krok już zmieniony");assert.deepEqual((await dolacz({loty:[]})).zapis,[],"brak lotów");
});
test("nowe przyciski wchodzą między stare, a stare zostają na miejscu",()=>{
  const B=[],guzik=(v,stary)=>({dataset:{opV:v},stary,insertAdjacentHTML(gdzie,h){B.splice(B.indexOf(this)+(gdzie==="afterend"),0,guzik(h))}});for(const v of ["mapa","orto","nmt","topo"])B.push(guzik(v,1));
  let min=0;const e={dataset:{},warianty:{krok:"k",at:[19,50]},querySelectorAll:()=>[...B],querySelector:s=>B.find(b=>s.includes(`"${b.dataset.opV}"`))},ctx=vm.createContext({ui:{pk:e},podkladGuzik:q=>q.v,wstawMiniatury:()=>min++});
  vm.runInContext(kawalek("  function dolozPodklady(","  function pasekPodkladow(")+"this.f=dolozPodklady;",ctx);
  const p={krok:"k",at:[19,50],lista:["mapa","orto","nmt","orto:2009","orto:2012","topo"].map(v=>({v}))};ctx.f(p,"orto",st);
  assert.equal(B.map(b=>b.dataset.opV).join(),"mapa,orto,nmt,orto:2009,orto:2012,topo");assert.equal(B.filter(b=>b.stary).length,4);assert.equal(min,1);
  ctx.f({...p,krok:"inny",lista:[...p.lista,{v:"x"}]},"orto",st);assert.equal(B.length,6,"pasek innego kroku nie jest doklejany");
});
test("spisy podkładów i galeria ruszają razem z danymi kroku",()=>{
  const r=kawalek("  async function render() {","  /* Sąsiednia opowieść z tej samej półki");const i=r.indexOf("[WYCIETE, WYCINKI, INDEX_MAP, ARKUSZE]");assert.ok(i>0&&i<r.indexOf("await wizStep("));assert.ok(r.indexOf("galeria(st.id)")<r.indexOf("await wizStep("));
});
test("zerwany kafel lotu ma jedną powtórkę, a porzucony żadnej",async()=>{
  const proba=async(bledy,porzuc,o={byteLength:9000,toString:()=>"obraz"})=>{const Z=[],stop=new AbortController();let f;const c=vm.createContext({maplibregl:{addProtocol:(n,x)=>{f=x}},Error,setTimeout:x=>{if(porzuc)stop.abort();x()},fetch:async u=>{Z.push(u);if(Z.length<=bledy)throw TypeError("Failed to fetch");return {ok:true,arrayBuffer:async()=>o}}});
    vm.runInContext(kawalek("  const zPowtorka = ","  /* Własne wycinki podkładów")+"this.u=zPowtorka('https://x/?a=1');",c);assert.equal(c.u,"lot://https://x/?a=1");const w=await f({url:c.u},stop).then(r=>r.data,()=>"błąd");assert.ok(Z.every(u=>u==="https://x/?a=1"));return w+Z.length};
  assert.equal(await proba(0),"obraz1");assert.equal(await proba(1),"obraz2");assert.equal(await proba(9),"błąd2");assert.equal(await proba(1,true),"błąd1");assert.equal(await proba(0,false,{byteLength:4723}),"błąd2","czysto biały kafel to też brak zdjęcia");
});
