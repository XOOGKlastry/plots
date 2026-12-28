const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const F=f=>path.join(__dirname,"../docs",f),R=f=>fs.readFileSync(F(f),"utf8"),D=JSON.parse(R("data/energia-plan/gminy.json")),H=8760;
test("planer energii: każda gmina ma zużycie, słońce, wiatr i sąsiadów",()=>{
 assert.ok(D.g.length>2470);const kod=new Set;
 for(const [i,g] of D.g.entries()){assert.match(g[0],/^\d{7}$/);kod.add(g[0]);assert.ok([1,2,3].includes(g[2])&&g[3]>0&&g[4]>0&&g[5]>0&&g[6]>=0,g[1]);const os=(g[4]+g[5]+g[6])/g[3]*1000;assert.ok(os>900&&os<9000,g[1]+" "+os);
  assert.ok(g[7]>900&&g[7]<1300&&g[8]>3&&g[8]<12,g[1]);for(const s of g[11])assert.ok(D.g[s][11].includes(i),g[1]+" i "+D.g[s][1]);}
 assert.equal(kod.size,D.g.length);const kraj=D.g.reduce((s,g)=>s+g[4],0)/1e6;assert.ok(kraj>28&&kraj<34,"domy TWh "+kraj);
});
test("planer energii: godziny roku dla wszystkich województw",()=>{
 for(const w of Object.keys(D.v)){const a=fs.readFileSync(F(`data/energia-plan/${w}.bin`));assert.equal(a.length,3*H);let noc=0,dzien=0,z=1e9,wi=0;for(let h=0;h<H;h++){const g=h%24;z=Math.min(z,a[h]);wi+=a[2*H+h]/8;if(g===23||g===0)noc+=a[H+h];if(g===11)dzien+=a[H+h];}
  assert.equal(noc,0);assert.ok(dzien/365>60&&z>80);assert.ok(Math.abs(wi/H-D.v[w])<.15,w);}
 assert.equal(Object.keys(D.v).length,16);
});
test("planer energii jest podpięty, a progi zgadzają się z ustawą",()=>{
 const b=R("energia-plan.js"),s=R("side-modules.js");assert.match(b,/window\.EnergiaPlan = /);assert.equal(s.match(/energia-plan\.js\?v=(\d+)/)[1],R("sw.js").match(/energia-plan\.js\?v=(\d+)/)[1]);
 assert.match(s,/q\.has\("energia"\)/);assert.doesNotMatch(s,/map\?\.loaded\?\.\(\)\)start\(\)/,"loaded() bywa fałszywe po zdarzeniu load, wtedy link by nie zadziałał");for(const f of ["app.js","kamerdyner.js"])assert.match(R(f),/energia-on/);assert.match(R("atlas-shell.js"),/EnergiaPlan\?\.isOpen/);assert.match(R("widok.js"),/AtlasEnergia/);
 for(const f of ["opowiesci.js","gmina-extra.js","energy.js"])assert.match(R(f),/data-energia-plan/);assert.match(R("opowiesci-kolejne.js"),/k: \{ energia: 1 \}/);
 assert.match(b,/r \* \.7 \? "ok"/);assert.match(b,/moce <= 10\.0001/);assert.match(b,/w\.brak - \.6 \* w\.wpr/);assert.doesNotMatch(b,/—|Noto|gisss|bazamocy|laser/);
});
test("planer energii zaczyna od prostej odpowiedzi, trzech zestawów i miejsc na mapie",()=>{
 const b=R("energia-plan.js");for(const k of ["kiedy","gdzie","kto","reszta","spol"])assert.match(b,new RegExp(`sek\\("${k}"`));
 for(const n of ["Najlepszy zestaw","Bez wiatraków","Same panele"])assert.ok(b.includes(n),n);assert.match(b,/własnego prądu/);assert.match(b,/od = 500 \/ t\.m/);assert.match(b,/przykładowe miejsca, a nie plan budowy/);
 for(const k of ["2807043","1205092","2477011","3007102"])assert.ok(D.g.some(g=>g[0]===k),k);
});
