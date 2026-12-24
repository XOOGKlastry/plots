const test=require("node:test");
const assert=require("node:assert/strict");
const art=require("../docs/fact-art.js"), media=require("../docs/fact-media.js");
const facts=require("../docs/data/gmina-fakty.json");
test("uses topic from text instead of generic or misleading icons",()=>{
  for (const [t,o,ic,expected] of [
    ["Hokejowe miasto","Mistrzostwo w hokeju na lodzie","soccer-ball","hockey"],
    ["Stolica unihokeja","Klub zdobywa medale","soccer-ball","floorball"],
    ["Europejska stolica baseballu","","soccer-ball","baseball"],
    ["Miasto ma trolejbusy","","train","trolley"],
    ["Kościół Świętego Ducha (1404)","","magic-wand","church"],
    ["Dwa wiatraki koźlaki","","house","windmill"],
    ["Kapelan spod Arnhem","","music-notes","neutral"],
    ["Pałac w Bedlnie","","castle-turret","palace"],
    ["21 pomników przyrody","","map-pin","tree"],
    ["Kwatera Koniewa","","horse","neutral"],
    ["Kirkut przy ul. Łaskarza","","synagogue","grave"],
    ["Skarpetkowo","","fish","neutral"],
    ["Biała ryba w herbie","","fish","shield"]
  ])assert.equal(art.scene({t,o,ic},ic),expected,t);
});
test("actual corpus fallback classification and SVG render for each unverified photo",()=>{
  let n=0;
  for(const fs of Object.values(facts.gminy)) for(const f of fs){
    if(media.photo(f))continue;
    n++;
    const s=art.scene(f,f.ic), html=art.html(f,f.ic);
    assert.ok(art.scenes.includes(s),f.t);
    assert.ok(html.includes('data-art="'+s+'"'),f.t);
    assert.ok(html.includes('aria-hidden="true"'));
    assert.equal((html.match(/<svg\b/g)||[]).length,1);
    assert.ok(!html.includes("undefined"),f.t);
    assert.ok(!/<image\b|<script\b|<foreignObject\b/.test(html));
    if(/hokej/i.test(f.t)) assert.ok(["hockey","floorball"].includes(s),f.t);
  }
  assert.ok(n>10000,n);
});
test("verified photos are untouched and renderer is deterministic",()=>{
  const f={t:"Hokejowe miasto",o:"Hokej",ic:"soccer-ball",img:{ok:true,t:"https://upload.wikimedia.org/p.jpg",u:"https://commons.wikimedia.org/wiki/File:P.jpg",a:"A",l:"CC BY",c:"Zespół hokejowy"}};
  assert.equal(media.photo(f),f.img);
  assert.equal(art.html(f,f.ic),art.html(f,f.ic));
  assert.ok(!art.html(f,f.ic,'"><script>').includes("<script>"));
});
test("Tychy — prawdziwe zdjęcie finału hokeja 2019 z autorem i precyzyjnym podpisem",()=>{
 const f=facts.gminy["2477011"].find(x=>x.t==="Hokejowe miasto"),ph=media.photo(f);
 assert.ok(ph);assert.equal(ph.a,"Tomasz Gonsior");assert.equal(ph.l,"CC BY-SA 4.0");assert.match(ph.c,/13 kwietnia 2019/);
 assert.match(decodeURIComponent(ph.u),/Finałowy_Cracovia_-_GKS_Tychy/);
 assert.doesNotMatch(ph.t,/Gkstychy.png|Jam.jpg/);
 assert.equal(art.scene(f,f.ic),"hockey");
});
