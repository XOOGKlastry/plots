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
