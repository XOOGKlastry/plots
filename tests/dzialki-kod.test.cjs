const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const R=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),zegar=()=>new Promise(r=>setTimeout(r,20));
function modul({odp,wydanie="atlas",pamiec={},adres="https://x.pl/plots/"}={}){
 const m=new Map(Object.entries(pamiec)),zd=[],pyt=[],posty=[],komunikaty=[],okno={open:false,setAttribute(){},addEventListener(){},querySelector:()=>({elements:{kod:{focus(){}}}}),showModal(){this.open=true},close(){this.open=false}};
 const c={URL,URLSearchParams,AbortSignal,Date,Promise,Error,JSON,Object,String,setTimeout:()=>0,clearTimeout(){},CustomEvent:class{constructor(t,o){this.type=t;this.detail=o.detail}},history:{state:null,replaceState(a,b,u){c.location.href=String(u)}},location:{href:adres,search:new URL(adres).search},localStorage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},
  document:{head:{append(){}},body:{append(){}},createElement:tag=>tag==='dialog'||tag==='style'?okno:tag==='form'?{cells:[],append(t){this.cells.push(t)},submit(){posty.push({action:this.action,method:this.method,t:this.cells[0].value})},remove(){}}:{},dispatchEvent:e=>zd.push(e.detail.jest)},fetch:async(u,o)=>{pyt.push(u);return odp(u,o)}};
 c.window={WYDANIE:wydanie,PLOTS_CONFIG:{TILES_URL:"https://serwer.example/"},PLOTS:{toast:t=>komunikaty.push(t)}};vm.runInNewContext(R("docs/dzialki-kod.js"),c);return {K:c.window.DzialkiKod,m,zd,pyt,posty,komunikaty,okno,c};
}
const J=(d,s=200)=>({ok:s<300,status:s,json:async()=>d,text:async()=>""}),za=s=>Math.floor(Date.now()/1000)+s;
test("kod wymienia się na bilet, a bilet idzie tylko z zapytaniem o działki",async()=>{
 const {K,m,zd,pyt}=modul({odp:u=>u.endsWith("/api/wejscie")?J({t:"AB.1.x",do:za(500)}):J({ok:1})});assert.equal(K.jest(),false);await assert.rejects(K.api("/api/gminne?gminy=1"),e=>e.status===403);assert.equal(pyt.length,0);
 assert.ok((await K.wejdz("kod")).do);assert.ok(K.jest());assert.deepEqual(zd,[true]);await K.api("/api/gminne?gminy=1");assert.equal(pyt.at(-1),"https://serwer.example/api/gminne?gminy=1&t=AB.1.x");assert.doesNotMatch(m.get("mp.dzialki"),/"kod"/);
});
test("zły kod nie otwiera, a bilet po terminie nie działa",async()=>{
 const {K}=modul({odp:()=>J({error:"Ten kod jest nieprawidłowy albo już wygasł."},403)});assert.match((await K.wejdz("x")).blad,/nieprawidłowy/);assert.equal(K.jest(),false);
 assert.equal(modul({pamiec:{"mp.dzialki":JSON.stringify({t:"AB",do:za(-5)})}}).K.jest(),false);
});
test("spóźniona odmowa dla zapytania bez biletu nie kasuje nowego kodu, odmowa dla biletu kasuje",()=>{
 const {K,okno}=modul({wydanie:"dzialki",pamiec:{"mp.dzialki":JSON.stringify({t:"AB.1.x",do:za(500)})}});K.wygasl("https://serwer.example/tiles/15/1/1.pbf");assert.ok(K.jest());assert.equal(okno.open,false);
 K.wygasl("https://serwer.example/tiles/15/1/1.pbf?t=AB.1.x");assert.equal(K.jest(),false);assert.equal(okno.open,true);
});
test("adres serwera z linku działa tylko dla tego komputera",async()=>{
 for(const [a,b] of [["https://obcy.example","https://serwer.example"],["http://127.0.0.1:5077","http://127.0.0.1:5077"]]){const {K,pyt}=modul({adres:"https://x.pl/?tiles="+a,odp:()=>J({t:"A",do:za(9)})});await K.wejdz("k");assert.ok(pyt[0].startsWith(b),pyt[0]);}
 assert.match(R("docs/app.js"),/const NASZ = DZ && \(BASE === /);
});
test("mapa działek pyta o kod, a planery wczytują działki gminne dopiero na żądanie",()=>{
 const s=R("docs/side-modules.js"),w=R("docs/sw.js"),h=R("docs/index.html");for(const f of ["dzialki-kod.js","gminne.js"]){const v=s.match(new RegExp(f.replace(".","\\.")+"\\?v=\\d+"))[0];assert.ok(w.includes(`"${v}"`),v);assert.ok(!h.includes(f),f);}
 assert.match(s,/WYDANIE==="dzialki"\|\|q\.has\("dzien"\)/);for(const f of ["energia-plan.js","biogaz.js"]){const b=R("docs/"+f);assert.match(b,/if \(zam\(\)/);assert.match(b,/AtlasGminne/);assert.match(b,/plots:dzialki/);assert.match(b,/data-gmkod/);}
 assert.match(R("docs/energia-plan.js"),/"Na działkach gminnych"/);for(const f of ["dzialki-kod.js","gminne.js"])assert.doesNotMatch(R("docs/"+f),/—|gisss|bazamocy|laser/);
});
test("serwer: działki tylko z biletem, kod nie dłuższy niż doba, sekrety poza repozytorium",()=>{
 const d=R("server/dostep_dzialek.py"),a=R("server/public_api.py");assert.match(a,/_dostep\.register\(app, POOL\)/);assert.match(d,/DOBA = 24 \* 3600/);assert.match(d,/int\(q\["od"\]\) \+ DOBA/);assert.match(d,/CHRONIONE = \{"tile", "dzialka", "at_point", "gminne"\}/);
 for(const m of a.matchAll(/egib\.dzialki/g)){const p=a.slice(0,m.index);if(p.length>200&&!/^TILE_SQL/m.test(p.slice(-700))&&p.includes("app = Flask"))assert.match([...p.matchAll(/^def (\w+)/gm)].at(-1)[1],/^(dzialka|at_point)$/);}
 for(const f of fs.readdirSync(path.join(__dirname,"../docs")))assert.doesNotMatch(f,/kody-dzialek/);
});
test("punkty próbne leżą w środku działki, także z dziurą",()=>{
 const c={window:{PLOTS:{map:{}}}};vm.runInNewContext(R("docs/gminne.js"),c);const {punkty,srodek}=c.window.Gminne,k=(a,b)=>[[a,a],[b,a],[b,b],[a,b],[a,a]];
 const P=punkty({type:"Polygon",coordinates:[k(0,10),k(4,6)]},q=>q,1);assert.equal(P.length,96);assert.ok(P.every(([x,y])=>!(x>4&&x<6&&y>4&&y<6)));assert.equal(punkty({type:"MultiPolygon",coordinates:[[k(0,2)],[k(8,10)]]},q=>q,1).length,8);
 assert.equal(punkty({type:"Polygon",coordinates:[k(0,.01)]},q=>q,1).length,1);assert.equal(srodek([]),null);assert.deepEqual([...srodek([[0,0],[5,5],[10,10]])],[5,5]);
});

test('inwestycje: brak biletu nie wysyła żądania ani nie otwiera prywatnej strony',async()=>{
 const p=modul({odp:()=>J({})});await p.K.inwestycje();assert.equal(p.pyt.length,0);assert.equal(p.posty.length,0);assert.equal(p.okno.open,true);assert.match(p.okno.innerHTML,/Planowanie inwestycji/);
});
test('inwestycje: przeterminowany lub podrobiony zapis nie jest autoryzacją, brak backendu zamknięty',async()=>{
 const expired=modul({pamiec:{'mp.dzialki':JSON.stringify({t:'A',do:za(-5)})}});await expired.K.inwestycje();assert.equal(expired.pyt.length,0);assert.equal(expired.okno.open,true);
 for(const [status,answer] of [[403,{error:'nieważny'}],[404,{}],[503,{}],[200,{ok:true}],[200,{kind:'polski-atlas-inwestycje-v1',ready:false}]]){
  const p=modul({pamiec:{'mp.dzialki':JSON.stringify({t:'podrobiony',do:za(100)})},odp:()=>J(answer,status)});await p.K.inwestycje();assert.equal(p.posty.length,0);assert.equal(p.pyt[0],'https://serwer.example/api/inwestycje');if(status===403){assert.equal(p.K.jest(),false);assert.equal(p.okno.open,true);}
 }
});
test('inwestycje: dopiero serwer potwierdza wersję i gotowość, bilet w treści POST a nie w URL',async()=>{
 const p=modul({pamiec:{'mp.dzialki':JSON.stringify({t:'testowy.bilet',do:za(50)})},odp:(u,o)=>{
  assert.equal(u,'https://serwer.example/api/inwestycje');assert.equal(o.method,'POST');assert.equal(o.body,'testowy.bilet');assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');return J({kind:'polski-atlas-inwestycje-v1',ready:true});}});
 await p.K.inwestycje();assert.deepEqual(p.posty,[{action:'https://serwer.example/inwestycje/',method:'POST',t:'testowy.bilet'}]);assert.doesNotMatch(p.posty[0].action,/t=|testowy/);
});
