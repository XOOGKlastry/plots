const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm");const R=f=>fs.readFileSync("docs/"+f,"utf8");
const D=JSON.parse(R("data/drogi/numery.json")),K=JSON.parse(R("data/kolej/linie.json"));
test("drogi z numerami: komplet rodzajów, trasy w Polsce, miasta w kolejności kilometrów",()=>{
 for(const r of ["A1","A2","A4","S7","S8","7","94","E 75","E 40","719"])assert.ok(D.some(o=>o.r===r),r);
 assert.ok(D.filter(o=>o.k==="W").length>600);
 for(const o of D){assert.ok("ASDWE".includes(o.k));assert.ok(o.a&&o.b&&o.dl>0,o.r);assert.equal(o.q.length%2,0);
  let p=-1;for(const t of o.t){assert.ok(t[1]>=p&&t[1]<=o.km+.2,o.r);p=t[1];}
  for(const g of o.g){let x=0,y=0;for(let i=0;i<g.length;i+=2){x+=g[i];y+=g[i+1];assert.ok(x>14e5&&x<24.3e5&&y>48.9e5&&y<55e5,o.r);}}}
 const a1=D.find(o=>o.r==="A1");assert.equal(a1.a,"Gdańsk");assert.ok(a1.w.length>40);
});
test("linie kolejowe: numery, stacje i odnośniki się zgadzają",()=>{
 for(const r of ["1","4","8","65","131","99","M1"])assert.ok(K.l.some(o=>o.r===r),r);assert.ok(K.s.length>3000);
 for(const o of K.l)for(const [j,k] of o.s){assert.ok(K.s[j],o.r);assert.ok(k>=0&&k<=o.km+.2);}
 const z=K.l.find(o=>o.r==="99").s.map(([j])=>K.s[j][0]);assert.equal(z[0],"Chabówka");assert.equal(z.at(-1),"Zakopane");
});
test("warstwy: kolejność plików, łączenie, krój Drogowskaz, wyszukiwanie w panelu",()=>{
 const h=R("index.html");assert.ok(h.indexOf("drogi-numery.js")>0&&h.indexOf("drogi-numery.js")<h.indexOf('src="extra-layers.js"'));assert.match(R("sw.js"),/drogi-numery\.js\?v=\d+/);
 const g=R("layer-regroup.js");assert.match(g,/COMBINE = new Set\([^)]*"x-numery", "x-linie"/);assert.match(R("app.js"),/Drogowskaz\)\(\?:%20/);
 for(const z of ["0-255","256-511","8192-8447"])assert.ok(fs.statSync(`docs/czcionki/Drogowskaz Medium/${z}.pbf`).size>100);assert.match(R("design.css"),/font-family:"Drogowskaz";/);
 const w={};vm.runInNewContext(R("drogi-numery.js"),{window:w});const G=w.DROGI_NUMERY,o=D.find(q=>q.r==="A1");assert.ok(G.lin(o.g[0]).length>50);assert.equal(typeof G.pokazDroge,"function");
});

function harness(){
 const w={},frames=new Map(),markers=[],nodes=[],listeners={},centers=[];
 let seq=0; const element=()=>({style:{},setAttribute(){},remove(){this.removed=true;},querySelector(sel){return this[sel] ||= element();},querySelectorAll(){return [];}});
 const map={on(){},getLayer(){return false;},getZoom(){return 10;},flyTo({center}){centers.push(center);},jumpTo({center}){centers.push(center);}};
 w.PLOTS={map,showInfo(){},snap(){},frame(){}};
 class Marker{constructor({element}){this.el=element;markers.push(this);}setLngLat(p){this.p=p;this.history||=[];this.history.push(p);return this;}addTo(){return this;}remove(){this.removed=true;}}
 const ctx={window:w,maplibregl:{Marker},document:{body:{classList:{contains:()=>false,add(){},remove(){}},append(el){nodes.push(el);}},createElement:element,addEventListener(k,f){listeners[k]=f;}},matchMedia:()=>({matches:false}),fetch:async u=>({ok:true,json:async()=>JSON.parse(JSON.stringify(u.includes("drogi")?D:K))}),requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},cancelAnimationFrame:i=>frames.delete(i),setTimeout:(f,ms)=>{if(ms===1500)f();return 0;},clearTimeout(){}};
 vm.runInNewContext(R("drogi-numery.js"),ctx);const G=w.DROGI_NUMERY;
 G.warstwy({map,esc:s=>s});
 return {G,markers,nodes,centers,listeners,frame(ms){const values=[...frames.values()];frames.clear();values.forEach(f=>f(ms));}};
}
function track(G,o,rail){return G.trasa({...o,G:o.g.map(g=>G.lin(rail?g[1]:g))});}
test("Segmentowany kilometraż: A2, S7 i LK1 nie łączą końców na skróty, A1 bez zmian",()=>{
 const {G}=harness();
 for(const [o,rail,k] of [[D.find(o=>o.r==="A2"),false,467.65],[D.find(o=>o.r==="S7"),false,689.85],[K.l.find(o=>o.r==="1"),true,311.5]]){
  const T=track(G,o,rail),gap=T.gaps.find(([a,b])=>a<k&&k<b);
  assert.ok(gap,o.r);assert.equal(G.wKm(T,k),null);assert.equal(G.przerwa(T,gap[0],gap[1]),true);
  const a=G.wKm(T,gap[0]),b=G.wKm(T,gap[1]);assert.ok(a&&b);assert.equal(a[2],gap[0]);assert.equal(b[2],gap[1]);
  assert.ok(G.najblizej(T,...a)[0]<1e-6);assert.ok(G.najblizej(T,...b)[0]<1e-6);
  assert.ok(G.najblizej(T,(a[0]+b[0])/2,(a[1]+b[1])/2)[0]>.01);
  const near=G.bliskiKm(T,k);assert.ok(near===a||near===b||[a,b].some(p=>p.every((v,i)=>v===near[i])));
  assert.ok(G.wKm(T,gap[0]-.01));assert.ok(G.wKm(T,gap[1]+.01));
 }
 const a1=D.find(o=>o.r==="A1"),T=track(G,a1,false);
 assert.equal(T.gaps.length,0);assert.equal(G.przerwa(T,0,a1.km),false);assert.ok(G.wKm(T,a1.km/2));
});
test("Tabliczki opowieści znikają na przerwie i wracają dopiero na rzeczywistym odcinku",async()=>{
 const h=harness();await h.G.ruch(["d|A2"]);const m=h.markers[0];assert.ok(m);
 // 20 sekund w jedną stronę. 467.65 km wypada w okolicy 15.14 s.
 for(let t=1;t<=15181;t+=60)h.frame(t);
 const count=m.history.length;assert.equal(m.el.style.visibility,"hidden");
 h.frame(15241);assert.equal(m.history.length,count);
 for(let t=15301;t<=16501;t+=60)h.frame(t);
 assert.equal(m.el.style.visibility,"");assert.ok(m.history.length>count);
 await h.G.ruch([]);assert.equal(m.removed,true);
});
test("Przejazd kamerą A2 zatrzymuje się przed brakującą geometrią i wznawia za nią",async()=>{
 const h=harness(),D2=await h.G.drogi(),o=D2.find(o=>o.r==="A2");h.listeners.click({target:{closest:()=>({dataset:{dnJedz:"d|"+o.i}})}});
 await new Promise(resolve=>setImmediate(resolve));
 const m=h.markers[0],hud=h.nodes[0];assert.ok(m&&hud);
 const timeAt=k=>Math.round(k/o.km*60000);
 for(let t=1;t<=timeAt(467.65);t+=100)h.frame(t);
 const count=h.centers.length;assert.equal(m.el.style.visibility,"hidden");assert.match(hud[".dn-nast"].innerHTML,/S2/);
 h.frame(timeAt(467.65)+90);assert.equal(h.centers.length,count);
 for(let t=timeAt(467.65)+190;t<timeAt(490);t+=100)h.frame(t);
 assert.equal(m.el.style.visibility,"");assert.ok(h.centers.length>count);assert.match(hud.small.textContent,/% osi trasy/);
});
test("Punkty automatycznej etykiety są na linii, a nie w luce",async()=>{
 const {G}=harness(),features=await G.naTrasy(["d|A2","k|1"]),roads=await G.drogi(),rails=await G.linie();
 for(const [i,o] of [roads.find(o=>o.r==="A2"),rails.l.find(o=>o.r==="1")].entries()){
  for(const f of features.filter(f=>f.properties.nr===o.r))assert.ok(G.najblizej(G.trasa(o),...f.geometry.coordinates)[0]<1e-6);
 }
});
test("Słup z 1151 ma źródło miejskie i pogodnego Strażnika, reguła 91/92/94 nie jest uniwersalna",()=>{
 const w={};vm.runInNewContext(R("opowiesci-czas.js"),{window:w});
 const s=R("opowiesci-dwudziesteszoste.js");assert.match(s,/konin\.pl\/index\.php\/slup-koninski/);assert.match(s,/Nie jest to jednak reguła każdej nowej autostrady/);
 const cue=w.OPOWIESCI_CZAS_KROK({id:"numery"},{title:"Kamień w połowie drogi",k:{t:"Słup w Koninie pochodzi z 1151 r."}});
 assert.ok(cue);assert.match(JSON.stringify(cue),/1151/);assert.match(JSON.stringify(cue),/curious/);
});
