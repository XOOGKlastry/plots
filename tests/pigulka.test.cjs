"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const D=require("../docs/pigulka.js"),G=require("../scripts/pigulka.cjs");
const dataset=require("../docs/data/pigulka.json"),g=require("../docs/data/gminy.json"),p=require("../docs/data/gus-population.json");
test("Pigułka: all published records reproduce from exact same-year GUS data",()=>{
  assert.deepEqual(dataset,G.build(g,p));assert.equal(dataset.topics.length,6);
  assert.equal(new Set(dataset.topics.map(t=>t.id)).size,6);
  for(const t of dataset.topics){
    assert.equal(t.year,2025);assert.equal(t.total,g.gminy.length);assert.ok(t.count>=2000&&t.count<=t.total);
    assert.ok(t.lo.value<=t.median&&t.median<=t.hi.value);assert.ok(t.hi.ties>=1&&t.lo.ties>=1);
    for(const row of [t.lo,t.hi])assert.equal(g.gminy.find(g=>g.k===row.k).n,row.n);
    assert.ok(t.source.every(Number.isInteger));
    assert.equal(t.map,!["mieszkancy","powierzchnia"].includes(t.id),"absolute totals not choropleths");
  }
  assert.equal(dataset.topics[0].hi.n,"Warszawa");assert.equal(dataset.topics[0].hi.value,1866729);
});
test("Pigułka: Warsaw midnight changes daily pick; explicit shared topic stays fixed",()=>{
  const topics=dataset.topics,d1=new Date("2026-12-27T22:59:59Z"),d2=new Date("2026-12-27T23:00:00Z");
  assert.notEqual(D.choose(topics,null,d1),D.choose(topics,null,d2));
  assert.equal(D.choose(topics,"mieszkancy",d1),D.choose(topics,"mieszkancy",d2));
  assert.equal(D.choose(topics,"bad",d2),D.choose(topics,null,d2));
  assert.equal(D.topicUrl("https://xoogklastry.github.io/plots/","gestosc",true),"https://xoogklastry.github.io/plots/pigulka.html?temat=gestosc&lang=en");
  assert.equal(D.mapUrl(topics[2],false),"?stat=gestosc_ludnosci&rok=2025");
});
test("Pigułka: share native cancellation, clipboard and unavailable clipboard",async()=>{
  let copied;assert.equal(await D.share({share:async()=>{}},'u','t'),'shared');
  assert.equal(await D.share({share:async()=>{throw {name:"AbortError"}},clipboard:{writeText:()=>{throw Error("must not copy")}}},'u','t'),'cancelled');
  assert.equal(await D.share({clipboard:{writeText:async u=>{copied=u;}}},'u','t'),'copied');assert.equal(copied,'u');
  assert.equal(await D.share({},'u','t'),'fallback');
});
test("Pigułka: real portal entry points and cache",()=>{
  const read=f=>fs.readFileSync("docs/"+f,"utf8");
  assert.match(read("index.html"),/class="stats-pigulka-link" href="pigulka.html"/);
  assert.match(read("mapapolski/wstep.js"),/href="pigulka.html/);
  for(const asset of ["pigulka.html","pigulka.js?v=1","pigulka.css?v=1","data/pigulka.json?v=1"])assert.ok(read("sw.js").includes('"'+asset+'"'));
});
test("Pigułka: social PNG shares a file only when browser supports it",async()=>{
  const C=require("../docs/pigulka-card.js"),file={name:"polskiatlas-firmy.png"};let sent;
  assert.equal(C.W,1080);assert.equal(C.H,1920);
  assert.deepEqual(C.wrap({measureText:s=>({width:s.length})},"abcdef gh ij",4),["abcd","ef","gh","ij"]);
  assert.equal(await C.shareFile({share:async p=>{sent=p},canShare:()=>true},file,"https://polskiatlas.pl/pigulka.html?temat=firmy","Atlas"),"shared");
  assert.deepEqual(sent.files,[file]);assert.match(sent.url,/temat=firmy/);
  assert.equal(await C.shareFile({share:async()=>{throw {name:"AbortError"}},canShare:()=>true},file,"u","t"),"cancelled");
  assert.equal(await C.shareFile({share:async()=>{},canShare:()=>false},file,"u","t"),"unsupported");
  assert.match(fs.readFileSync("docs/sw.js","utf8"),/"pigulka-card.js\?v=1"/);
});
