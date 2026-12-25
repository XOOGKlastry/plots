const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const R=f=>fs.readFileSync(path.join(__dirname,"../docs",f),"utf8"),J=f=>JSON.parse(R("data/biogaz/"+f+".json")),PL=(x,y)=>x>14&&x<24.3&&y>48.9&&y<55;
test("planer biogazowni: dane są kompletne i leżą w Polsce",()=>{
 const i=J("instalacje"),z=J("zrodla"),p=J("poglowie"),g=J("gpz");
 assert.ok(i.p.length>150&&z.length>9000&&g.length>1900&&Object.keys(p).length>2400);
 for(const q of [...i.p,...z,...g])assert.ok(PL(q[0],q[1]),JSON.stringify(q));
 for(const q of z)assert.match(q[2],/^[sdumgcwth]$/);
 for(const q of i.p)assert.ok(q[2]&&q[3]>=0&&q[3]<20&&q[5]>0);
 for(const [k,v] of Object.entries(p))assert.ok(/^\d{7}$/.test(k)&&v[0]>=0&&v[1]>=0);
 assert.ok(fs.readdirSync(path.join(__dirname,"../docs/data/biogaz/kafle")).length>=600);
});
test("planer: bez imion i nazwisk osób w nazwach zakładów",()=>{
 for(const q of J("zrodla"))if(q[3])assert.doesNotMatch(q[3],/\b(Stanisław|Henryk|Janusz|Józef|Andrzej|Krzysztof|Zbigniew|Mirosław|Czesław|Danuta)\b/);
});
test("planer jest podpięty: wczytywanie na żądanie, warstwa, widok energii, opowieść, zamykanie",()=>{
 const b=R("biogaz.js"),s=R("side-modules.js");assert.match(b,/window\.Biogaz = /);assert.match(s,/load\("biogaz\.js\?v=\d+","Biogaz"\)/);assert.match(s,/q\.has\("biogaz"\)/);
 assert.match(R("sw.js"),/biogaz\.js\?v=\d+/);assert.equal(s.match(/biogaz\.js\?v=(\d+)/)[1],R("sw.js").match(/"[^"]*biogaz\.js\?v=(\d+)/)[1]);
 assert.match(R("app.js"),/contains\("biogaz-on"\)/);assert.match(R("kamerdyner.js"),/biogaz-on/);assert.match(R("atlas-shell.js"),/Biogaz\?\.isOpen/);
 assert.match(R("warstwy-miejsca.js"),/W\("biogazownie"/);assert.match(R("layer-regroup.js"),/"x-biogazownie"/);assert.match(R("opowiesci-miejsca.js"),/"x-biogazownie": \["biogaz"\]/);
 assert.match(R("widok.js"),/AtlasBiogaz/);assert.match(R("opowiesci.js"),/data-biogaz=/);assert.doesNotMatch(b,/—|Noto|gisss|bazamocy/);
});
test("planer biogazowni zaczyna od prostej odpowiedzi, a szczegóły rozwija",()=>{
 const b=R("biogaz.js");for(const k of ["miejsce","skad","wiecej","kto","siec"])assert.match(b,new RegExp(`sek\\("${k}"`));
 assert.match(b,/Prąd dla \$\{fmt\(okragla\(w\.osob\)\)\} osób/);assert.match(b,/L\.auto \/ 365/);assert.match(b,/AtlasEnergia/);assert.doesNotMatch(b,/data-przyklad>/);
});
