const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),crypto=require("crypto"),vm=require("vm");
const docs=path.join(__dirname,"..","docs"),read=p=>fs.readFileSync(path.join(docs,p),"utf8"),json=p=>JSON.parse(read(p));
const colors=json("data/herby/barwy.json"), ids=Object.values(colors).flat(), data=json("data/herby/motywy.json"), manifest=json("data/municipality-crests.json").entries;
const model=require("../docs/herby-model.js"), m=model.index(data,ids);
test("The motif inventory accounts for every real municipality without fabricating absence",()=>{
  assert.equal(ids.length,2479);assert.deepEqual(new Set(Object.keys(data.entries)),new Set(ids));
  assert.equal(m.total,2479);assert.equal(m.known.length+m.unknown.length,2479);assert.equal(m.missing.length,90);
  assert.equal(m.counts.official+m.counts.visual+m.counts.metadata,m.known.length);
  assert.ok(m.known.length>=767);assert.equal(m.unknown.length,m.total-m.known.length);assert.equal(m.counts.visualReviewed,150);
  assert.deepEqual(new Set(m.missing),new Set(colors.brak));
  for(const [k,e] of m.entries){
    if(manifest[k])assert.equal(e.file,manifest[k].file,k);
    else assert.equal(e.status,"no-image",k);
    assert.ok(e.motifs.every(t=>m.labels.has(t)),k);
    if(!e.motifs.length)assert.ok(m.unknown.includes(k),k);
  }
  for(const [t,list] of m.byMotif){assert.equal(new Set(list).size,list.length,t);assert(list.every(k=>m.entries.get(k).motifs.includes(t)),t);}
  assert.ok(m.byMotif.get("orly").length>=238);assert.ok(m.byMotif.get("korony").length>=153);
  assert.ok(m.byMotif.get("krzyze").length>=64);assert.ok(m.byMotif.get("gryfy").length>=76);
});
test("Explicit municipal examples: ordinary Gdańsk shield, Opole, Szczecin, Katowice and Tychy",()=>{
  assert.deepEqual(m.entries.get("2261011").motifs,["korony","krzyze"]);
  assert.deepEqual(m.entries.get("1661011").motifs,["krzyze","orly"]);
  assert.deepEqual(m.entries.get("3262011").motifs,["gryfy","korony"]);
  assert.deepEqual(m.entries.get("2469011").motifs,["mloty"]);
  assert.deepEqual(m.entries.get("2477011").motifs,["rogi"]);
  assert.deepEqual(m.entries.get("2417032").motifs,["drzewa","korony","krzyze"]);
  for(const k of ["2261011","1661011","3262011","2469011","2477011"])assert.match(model.source(m.entries.get(k)),/^https:\/\//);
  assert.ok(!m.entries.get("3019011")?.motifs.includes("krzyze")||m.entries.get("3019011")?.status!=="tagged"||m.entries.get("3019011")?.categories?.some(x=>x!=="Krzyż Wielkopolski"));
});
test("Visual review is tied to actual cached image bytes and provenance",()=>{
  const v=JSON.parse(fs.readFileSync(path.join(__dirname,"..","scripts","herby_motywy_wizualne.json"),"utf8"));
  assert.equal(Object.keys(v.reviewed).length,150);
  for(const [k,r] of Object.entries(v.reviewed)){
    const e=manifest[k];assert.equal(r.file,e.file,k);
    const b=fs.readFileSync(path.join(docs,"data",e.pack)).subarray(e.offset,e.offset+e.length);
    assert.equal(crypto.createHash("sha256").update(b).digest("hex"),r.sha256,k);
    assert.equal(m.entries.get(k).visualReviewed,true,k);
    assert((v.entries[k]?.motifs||[]).every(t=>m.entries.get(k).motifs.includes(t)),k);
  }
});
function evalExp(f,k){if(f[0]==="==")return k===f[2];if(f[0]==="match")return f[2].includes(k)?f[3]:f[4];throw Error("unexpected expression");}
test("Filters keep the authentic geometry and separately mask unknown and other annotated gminas",()=>{
  const selected=new Set(m.match("orly")),f=m.filters("orly");
  for(const k of ids){
    const mask1=evalExp(f.fade,k),mask2=evalExp(f.unknown,k);
    assert.equal(mask1,m.known.includes(k)&&!selected.has(k),k);
    assert.equal(mask2,m.unknown.includes(k)&&!selected.has(k),k);
    assert(!(mask1&&mask2),k);
  }
  for(const k of ids){assert(!evalExp(m.filters("").fade,k));assert(!evalExp(m.filters("").unknown,k));}
  assert.deepEqual(new Set(m.match("unknown")),new Set(m.unknown));
  assert.deepEqual(new Set(m.match("known")),new Set(m.known));
});
test("Mosaic entry point uses real lazy data and the existing PRG overlay; filters and fallback are accessible",()=>{
  const h=read("herby-mapa.js"), sw=read("sw.js"), index=read("index.html");
  assert.match(index,/herby-model\.js\?v=1.*herby-mapa\.js\?v=3/);
  assert.match(sw,/herby-model\.js\?v=1.*herby-mapa\.js\?v=3/);
  assert.match(h,/fetch\("data\/herby\/motywy\.json\?v=1"\)/);
  assert.match(h,/MunicipalityContext\.ready\(\)/);
  assert.match(h,/data-tryb="barwy"/);assert.match(h,/data-tryb="motywy"/);
  assert.match(h,/M\.filters\(motyw\)/);assert.match(h,/M\.match\(motyw\)/);
  assert.match(h,/M\.unknown\.length/);assert.match(h,/Brak wskazania ≠ brak motywu/);
  assert.match(h,/\["hm-t", "hm-f", "hm-u", "hm-l0", "hm-l"\]/);
  assert.match(h,/Spróbuj ponownie/);assert.match(h,/Wróć do filtrów/);
});
