const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const docs = path.join(__dirname, "..", "docs"), read = n => fs.readFileSync(path.join(docs, n), "utf8");
const miny = ["neutral","curious","happy","wow","thinking","sad","blink","focus","delight","laugh","wink","skeptical","fear","angry","touched","embarrassed","impatient","sleepy","relieved","proud","look-left","look-right","look-up","look-down"];
test("Strażnik czasu: jeden SVG, 24 miny, daty i zakresy bez HTML, czyszczenie", () => {
  const boxy = [], styles = [], label = { setAttribute(k,v) { this[k] = v; } }, eyes = {}, window = {};
  const mk = tag => ({ tag, hidden: false, dataset: {}, setAttribute(k,v) { this[k] = v; }, querySelector(q) { return q === ".year" ? label : eyes; }, remove() { this.removed = true; }, getBoundingClientRect() { return { left:12, top:64, width:132, height:107 }; } });
  const doc = { createElement: mk, getElementById: () => styles[0], body:{append: b => boxy.push(b)}, head:{append: b => styles.push(b)} };
  vm.runInNewContext(read("opowiesci-czas.js"), { document:doc, window });
  const z = window.OPOWIESCI_CZAS({ project: p => ({ x: p[0], y: p[1] }) });
  z.pokaz({rok:1944,mina:"sad"}); assert.equal(boxy.length,1); assert.equal(styles.length,1); assert.equal(label.textContent,"1944"); assert.equal(boxy[0].dataset.mina,"sad");
  const paths = new Set();
  for (const mina of miny) { z.pokaz({rok:1944,mina}); assert.equal(boxy[0].dataset.mina,mina); paths.add(eyes.innerHTML); }
  assert.equal(paths.size,24); assert.equal(boxy.length,1);
  z.pokaz({rok:1440,punkt:[400,110]}); assert.equal(boxy[0].dataset.mina,"look-right");
  z.ruch(true); assert.equal(boxy[0].dataset.ruch,"1"); z.ruch(false); assert.equal(boxy[0].dataset.ruch,"0");
  z.pokaz({rok:"1265–1287",mina:"proud"}); assert.equal(label.textContent,"1265–1287"); assert.equal(label["font-size"],"15");
  z.pokaz({rok:"<img>",mina:"__proto__"}); assert.equal(boxy[0].hidden,true);
  z.pokaz({rok:"Dziś",mina:"__proto__"}); assert.equal(boxy[0].hidden,false); assert.equal(boxy[0].dataset.mina,"neutral");
  z.stop(); assert.equal(boxy[0].removed,true); z.pokaz({rok:1944}); assert.equal(boxy.length,2); assert.equal(styles.length,1);
  assert.match(styles[0].textContent,/pointer-events:none/); assert.match(styles[0].textContent,/prefers-reduced-motion/); assert.match(styles[0].textContent,/no-anim/);
});
const w = {}, seria = () => (title,k)=>({title,k});
vm.runInNewContext(read("opowiesci-dwunaste.js"), {window:w});
const D = w.OPOWIESCI_DWUNASTE({esc:String},{seria,W:"wiki"}).find(x=>x.id==="dubidze");
const step = title => D.steps.find(k=>k.title===title);
function fixture(reduced=false) {
  let now=0, motion=reduced, fns=new Map(), seq=0, after=0, stopped=0, active=null, playing=false;
  const ticks=[], zr=new Map(), wr=new Map(), W={}, setPaint=[];
  const clock={pokaz(d){active=d; ticks.push({ d, caption:out.innerHTML, playing });},ruch(x){playing=x;},stop(){active=null;playing=false;stopped++;}};
  const out={innerHTML:""}, cls=new Set(), button={ querySelector:()=>out,setAttribute(){},addEventListener(){} };
  const host={isConnected:true,insertAdjacentHTML(){},querySelector:k=>k===".op-sy"?button:null,querySelectorAll:()=>[],classList:{add(){},remove(){},toggle(k,b){b?cls.add(k):cls.delete(k)}}};
  const map={once(){},jumpTo(){},setPadding(){},getSource:id=>zr.get(id),addSource:(id,s)=>zr.set(id,{...s,setData(d){this.d=d;}}),removeSource:id=>zr.delete(id),getLayer:id=>wr.get(id),addLayer:l=>wr.set(l.id,l),removeLayer:id=>wr.delete(id),hasImage:()=>true,setPaintProperty:(...args)=>setPaint.push(args),setFeatureState(){},getZoom:()=>13};
  W.OPOWIESCI_CZAS=()=>clock;
  vm.runInNewContext(read("opowiesci-symulacje.js"),{window:W,document:{createElement:()=>({}),head:{append(){}}},requestAnimationFrame:f=>(fns.set(++seq,f),seq),cancelAnimationFrame:n=>fns.delete(n),setTimeout:f=>{f();return 1},clearTimeout(){},innerWidth:1000,innerHeight:800});
  const sym=W.OPOWIESCI_SYM({map,ic:()=>"",esc:String,json:async u=>JSON.parse(read(u)),bezRuchu:()=>motion,po:()=>after++});
  const advance=ms=>{for(let end=now+ms;now<end;) { now+=40;const jobs=[...fns.values()];fns.clear();jobs.forEach(f=>f(now)); }};
  return {sym,host,ticks,advance,setReduced:x=>motion=x,clock:()=>({active,playing,stopped,after}),setPaint,out,cls};
}
test("historyczne mapy: dokładne lata źródeł, podpis, pauza, pętla i sprzątanie",()=>{
  const k=D.steps.find(x=>x.k.sym?.typ==="mapy"&&x.k.sym.datyMap[0][0]===1914&&x.k.sym.datyMap[1]===1942);
  assert.ok(k); const f=fixture();f.sym.start(D,k,[f.host]);assert.equal(f.clock().active.rok,1914);
  f.advance(1000);f.sym.klik();const n=f.ticks.length;assert.equal(f.clock().playing,false);f.advance(9000);assert.equal(f.ticks.length,n);
  f.sym.klik();f.advance(23500);
  const years=new Set(f.ticks.map(x=>x.d.rok)); assert.deepEqual([...years],[1914,1942,1944,1965,"Dziś"]);
  for(const x of f.ticks)assert.ok(x.caption.includes(String(x.d.rok)),x.caption);
  f.advance(1600);assert.equal(f.clock().active.rok,1914);
  f.sym.stop();assert.equal(f.clock().active,null);
  f.sym.start({...D,szczeg:0},k,[f.host]);assert.equal(f.clock().active,null,"tylko szczegółowe");
});
test("rozwój miasta: ten sam rok co podpis, smutek przy pożarze; wyłączenie ruchu zatrzymuje na końcu",async()=>{
  const k=step("Miasto, które płonęło"), f=fixture();f.sym.start(D,k,[f.host]);await new Promise(r=>setImmediate(r));assert.equal(f.clock().active.rok,1286);
  f.advance(10000);assert.ok(f.ticks.some(x=>x.d.mina==="sad"&&x.d.rok>=1508&&x.d.rok<1517));
  for (const x of f.ticks) assert.ok(x.caption.startsWith("<span><b>"+x.d.rok+"</b>"),x.caption);
  f.setReduced(true);f.advance(40);assert.equal(f.clock().active.rok,2026);assert.equal(f.clock().playing,false);const n=f.ticks.length;f.advance(10000);assert.equal(f.ticks.length,n);
  f.sym.stop();assert.equal(f.clock().active,null);
});
test("bez ruchu oraz zmiana kroku: daty są statyczne, brak daty nie zostawia starej",()=>{
  const f=fixture(true), k=step("Dwie Brzeźnice");f.sym.start(D,k,[f.host]);
  assert.equal(f.clock().active.rok,"Dziś");assert.equal(f.clock().playing,false);
  const bez=D.steps.find(x=>x.k.sym?.typ==="szlak"&&!x.k.sym.datyPrzystankow&&!x.k.sym.datyEtapow);
  f.sym.start(D,bez,[f.host]);assert.equal(f.clock().active,null);
  const k2=step("Długosz pakuje się w drogę");f.sym.start(D,k2,[f.host]);assert.equal(f.clock().active.rok,1480);
  f.sym.stop();assert.equal(f.clock().active,null);
});
test("jawne daty odpowiadają datowanym zdjęciom, mapom i przystankom",()=>{
  let n=0;for (const k of D.steps) for (const q of [].concat(k.k.sym||[])) {
    if(q.datyMap){assert.equal(q.datyMap.length,q.mapy.length+1);n++;}
    if(q.datyKadrow){assert.equal(q.datyKadrow.length,q.kadry.length);for(let i=0;i<q.kadry.length;i++)assert.ok(q.kadry[i][1].includes(String(Array.isArray(q.datyKadrow[i])?q.datyKadrow[i][0]:q.datyKadrow[i])));n++;}
    if(q.datyPrzystankow){assert.equal(q.datyPrzystankow.length,q.trasy[0].pkt.filter(p=>p[2]).length);n++;}
  }assert.equal(n,6);
  const loader=read("side-modules.js");assert.ok(loader.indexOf("opowiesci-czas.js?v=1")<loader.indexOf("opowiesci-symulacje.js?v=7"));
});
