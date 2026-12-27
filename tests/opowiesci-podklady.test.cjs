const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const docs=path.join(__dirname,"..","docs"),read=n=>fs.readFileSync(path.join(docs,n),"utf8"), w={};
vm.runInNewContext(read("opowiesci-czas.js"),{window:w});
vm.runInNewContext(read("opowiesci-podklady.js"),{window:w});
const a=w.OPOWIESCI_PODKLADY, list=[{v:"mapa"},{v:"orto"},...[[1883,"mtb_1883"],[1914,"ros84_1914"],[1933,"wig100_1933"],[1944,"gr100_1944"],[1965,"ams50_1965"],[2004,"orto:2004"],[2012,"orto:2012"],[2021,"orto:2021"]].map(([rok,v])=>({rok,v,stara:1})),{v:"topo"}];
test("domyślny rocznik wędruje z opowieścią; nie wybiera ciągle najstarszej",()=>{
 for(const [year,v] of [[1880,"mtb_1883"],[1918,"ros84_1914"],[1930,"wig100_1933"],[1940,"gr100_1944"],[1966,"ams50_1965"],[2005,"orto:2004"],[2014,"orto:2012"],[2020,"orto:2021"]])
 assert.equal(a.pick(list,a.period(year),{pk:"orto",preferPhoto:true}),v,year);
 assert.equal(a.pick(list,a.period("Dziś"),{preferPhoto:true}),"orto");
 assert.equal(a.pick(list,null,{}),"mapa");
 assert.equal(a.pick(list,a.period(1265),{}),"mapa","mapa XX w. nie przedstawia średniowiecza");
 assert.equal(a.pick(list,a.period("Dziś"),{pk:"mapa"}),"mapa");
 assert.equal(a.pick(list,a.period(1914),{pk:"orto",ownAnimation:true}),"orto","podkład techniczny animacji map");
 assert.equal(a.pick(list,a.period(1914),{pk:"gr100_1944"}),"gr100_1944","jawne wydanie wybrane przez redaktora");
});
test("daty opisu: jawne wydarzenia, zakresy, stulecia, stan współczesny; nie liczebności",()=>{
 const st={},s=(title,t)=>({title,k:{t}});
 assert.equal(a.timeFor(st,s("Rzeka, która wybrała sobie wyjście","Zimą 1840 r. powstała Wisła Śmiała.")).from,1840);
 assert.equal(a.timeFor(st,s("Fabryka","W 1973 roku rozpoczęto budowę. Później było inaczej.")).from,1973);
 assert.equal(a.timeFor(st,s("Jezioro dziś","Dawniej kopalnia z 1955 r., teraz jest jezioro.")).today,true);
 assert.equal(a.timeFor(st,s("Gmina","Mieszka tu 2005 mieszkańców, a budżet to 1980 zł.")),null);
 assert.equal(a.timeFor(st,s("Rynek","W XIX w. wzniesiono nowe domy.")).from,1801);
 assert.equal(a.timeFor(st,s("Cmentarz","W latach 1939–1945 wiele się zmieniło.")).to,1945);
 assert.equal(a.timeFor(st,s("Inny okres","W 1939 r. powstał obiekt. Potem w latach 1965–1968 go przebudowano.")).from,1939);
});
test("rzeczywisty katalog lokalnych map ma nowsze wydania dla Tychów, tylko w granicach udokumentowanego katalogu",()=>{
 vm.runInNewContext(read("podklad-znak.js"),{window:w});
 const idx=JSON.parse(read("data/stare/p/index.json")), c=JSON.parse(read("data/opowiesci/stare_zasieg.json"));
 const candidates=a.exactCatalog(idx,[18.99,50.124],c,w.PLOTS_PODKLAD_ZNAK.resolve);
 for(const rok of [1914,1933,1953,1965])assert.ok(candidates.some(x=>x.rok===rok),rok);
 assert.ok(candidates.every(x=>Number.isInteger(x.rok)&&x.bb.length===4));
 assert.equal(a.exactCatalog(idx,[23,54],c,w.PLOTS_PODKLAD_ZNAK.resolve).length,0);
 assert.doesNotMatch(read("opowiesci.js"),/pm\[0\]/);
 const src=read("opowiesci.js"),loader=read("side-modules.js");
 assert.match(src,/kafelIstnieje\(q,m.at\)/);
 assert.match(src,/model\?\.pick\(widac,era/);assert.match(src,/widac = lista\.filter\(q => !\(m\.km > LOT_KM && lotZUslugi/);
 const lp=loader.search(/opowiesci-podklady\.js\?v=\d+/),lo=loader.search(/"opowiesci\.js\?v=\d+/);assert.ok(lp>=0&&lp<lo);
});
