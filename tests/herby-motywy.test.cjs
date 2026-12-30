const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),crypto=require("crypto"),vm=require("vm");
const docs=path.join(__dirname,"..","docs"),read=p=>fs.readFileSync(path.join(docs,p),"utf8"),json=p=>JSON.parse(read(p));
const colors=json("data/herby/barwy.json"), ids=Object.values(colors).flat(), data=json("data/herby/motywy.json"), manifest=json("data/municipality-crests.json").entries;
const model=require("../docs/herby-model.js"), m=model.index(data,ids);
test("The motif inventory accounts for every real municipality without fabricating absence",()=>{
  assert.equal(ids.length,2479);assert.deepEqual(new Set(Object.keys(data.entries)),new Set(ids));
  assert.equal(m.total,2479);assert.equal(m.known.length+m.unknown.length,2479);assert.equal(m.missing.length,90);
  assert.equal(m.counts.official+m.counts.visual+m.counts.metadata,m.known.length);
  assert.ok(m.known.length>=767);assert.equal(m.unknown.length,m.total-m.known.length);assert.ok(m.counts.visualReviewed>=150);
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
  assert.ok(Object.keys(v.reviewed).length>=150);assert.equal(m.counts.visualReviewed,Object.keys(v.reviewed).length);
  const remoteDir=path.join(__dirname,"..","scripts","herby_motywy_zdalne"), remote=new Map();
  for(const name of fs.readdirSync(remoteDir).filter(x=>x.endsWith(".json"))){const doc=JSON.parse(fs.readFileSync(path.join(remoteDir,name),"utf8"));assert.equal(doc.version,1);for(const [k,r] of Object.entries(doc.entries)){assert(!remote.has(k),k);remote.set(k,r);}}
  assert(remote.size>=70);
  for(const [k,r] of Object.entries(v.reviewed)){
    const e=manifest[k];assert.equal(r.file,e.file,k);
    let b;
    if(r.kind==="commons"){
      assert(!e.pack,k);const proof=remote.get(k);assert(proof,k);
      assert.equal(proof.file,e.file,k);assert.equal(proof.sha256,r.sha256,k);assert.match(proof.originalSha1,/^[a-f0-9]{40}$/);assert.match(proof.source,/^https:\/\/commons\.wikimedia\.org\//);assert.match(proof.license,/^(Public domain|PD|CC0|CC BY|CC-BY|GFDL)/i);b=Buffer.from(proof.src,"base64");assert.equal(b.toString("ascii",8,12),"WEBP");
    }else if(r.kind==="local"){
      assert.equal(e.plik,`herby/gminne/${k}.webp`,k);
      b=fs.readFileSync(path.join(docs,"data",e.plik));assert.equal(b.toString("ascii",8,12),"WEBP");
    }else b=fs.readFileSync(path.join(docs,"data",e.pack)).subarray(e.offset,e.offset+e.length);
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
  assert.match(index,/herby-model\.js\?v=8.*herby-mapa\.js\?v=19/);
  assert.match(sw,/herby-model\.js\?v=8.*herby-mapa\.js\?v=19/);
  assert.match(h,/fetch\("data\/herby\/motywy\.json\?v=17"\)/);
  assert.match(h,/MunicipalityContext\.ready\(\)/);
  assert.match(h,/data-tryb="barwy"/);assert.match(h,/data-tryb="motywy"/);
  assert.match(h,/M\.filters\(motyw\)/);assert.match(h,/M\.match\(motyw\)/);
  assert.match(h,/M\.unknown\.length/);assert.match(h,/Brak wskazania ≠ brak motywu/);
  assert.match(h,/\["hm-t", "hm-f", "hm-u", "hm-l0", "hm-l"\]/);
  assert.match(h,/Spróbuj ponownie/);assert.match(h,/Wróć do filtrów/);
});

test("Illustrated categories: actual crest bytes, every published sample is correctly tagged",()=>{
  const mini=json("data/herby/miniatury.json");
  assert.equal(mini.version,1);
  assert.deepEqual(new Set(Object.keys(mini.entries)),new Set(m.labels.keys()));
  for(const [t,row] of Object.entries(mini.entries)){
    assert.equal(model.preview(mini,t,m),row,t);
    const e=manifest[row.k];assert.equal(row.file,e.file,t);
    let b;
    if(e.pack) b=fs.readFileSync(path.join(docs,"data",e.pack)).subarray(e.offset,e.offset+e.length);
    else {
      const dir=path.join(__dirname,"..","scripts","herby_motywy_zdalne");
      const proofs=fs.readdirSync(dir).filter(x=>x.endsWith(".json")).map(x=>JSON.parse(fs.readFileSync(path.join(dir,x),"utf8")).entries[row.k]).filter(Boolean);
      assert.equal(proofs.length,1,t);const proof=proofs[0];
      assert.equal(proof.file,e.file,t);assert.equal(proof.sha256,row.sha256,t);
      assert.equal(m.entries.get(row.k).visualReviewed,true,t);
      b=Buffer.from(proof.src,"base64");
    }
    assert.equal(crypto.createHash("sha256").update(b).digest("hex"),row.sha256,t);
    assert.deepEqual(Buffer.from(row.src.split(",")[1],"base64"),b,t);
    assert.ok(model.emoji(t),t);
  }
  assert.equal(model.preview({version:1,entries:{orly:{...mini.entries.orly,src:"javascript:alert(1)"}}},"orly",m),null);
  const groups=model.GROUPS.flatMap(g=>g.keys);
  assert.equal(groups.length,new Set(groups).size);assert.deepEqual(new Set(groups),new Set(m.labels.keys()));
  const h=read("herby-mapa.js");assert.match(h,/data\/herby\/miniatury\.json\?v=7/);
  assert.match(h,/loading="lazy" decoding="async"/);assert.match(h,/aria-pressed="\$\{motyw===key\}"/);
  assert.match(h,/Wyczyść wybór/);assert.match(h,/Wszystkie zwierzęta i stworzenia/);
});
test("Animal filter is the deduplicated union of documented animal motifs, not unknowns",()=>{
  const animalKeys=new Set(model.GROUPS.find(g=>g.id==="animals").keys);
  const animalIds=ids.filter(k=>m.entries.get(k).motifs.some(t=>animalKeys.has(t)));
  assert.deepEqual(new Set(m.match("animals")),new Set(animalIds));
  assert.equal(m.match("animals").length,new Set(animalIds).size);
  for(const [t,k] of [["barany","1418043"],["zubry","3063011"],["zbiki","1421021"],["koguty","0215011"],["pelikany","1005011"],["labedzie","3208011"],["mewy","2264011"],["kruki","0203011"],["byki","2202011"]]){
    assert(m.byMotif.get(t).includes(k));assert(m.animals.includes(k));
  }
  const f=m.filters("animals");
  for(const k of ids){assert.equal(evalExp(f.fade,k),m.known.includes(k)&&!m.animals.includes(k));assert.equal(evalExp(f.unknown,k),m.unknown.includes(k));}
});

test("Separate visible unrecognized and missing-image options partition unknowns",()=>{
  const available=new Set(m.match("unrecognized")), missing=new Set(m.match("missing"));
  assert.equal(available.size+missing.size,m.unknown.length);
  assert.equal(missing.size,m.missing.length);
  for(const k of available){assert(!missing.has(k));assert(m.unknown.includes(k));assert(manifest[k]);}
  for(const k of missing){assert(!manifest[k]);assert(m.unknown.includes(k));}
  for(const v of ["unrecognized","missing"]){const sel=new Set(m.match(v)),f=m.filters(v);for(const k of ids)assert.equal(evalExp(f.fade,k)||evalExp(f.unknown,k),!sel.has(k),k);}
  const h=read("herby-mapa.js");assert.match(h,/data-m="unrecognized"[^>]*>❔ Nierozpoznane/);assert.match(h,/data-m="missing"[^>]*>◇ Brak wizerunku/);
});


test("Dated missing-image research is recorded on the right municipality, without a fabricated crest or motifs",()=>{
  const missing=json("data/herby/braki.json");
  for(const [k,r] of Object.entries(missing.entries)){
    assert(m.missing.includes(k));assert(!manifest[k]);assert.deepEqual(m.entries.get(k).missingReview,r);assert.equal(m.entries.get(k).motifs.length,0);assert.equal(model.source(m.entries.get(k)),new URL(r.source).href);assert.match(r.date,/^\d{4}/);
  }
});


test("New visual motifs link to exact assets and distinguish actual leaves from heart shapes",()=>{
  const examples={wilki:"0208103",lisy:"3212012",psy:"0810043",raki:"0612012",pszczoly:"0402062",weze:"0618022",liscie:"2408011",mlyny:"0601042",dzwony:"2201012",oko:"1434093",glowy:"2470011"};
  for(const [motif,k] of Object.entries(examples))assert(m.entries.get(k).motifs.includes(motif),motif+":"+k);
  assert(!m.entries.get("2408011").motifs.includes("serca"));
  assert(m.counts.visualReviewed>=851);assert(m.known.length>=1459);assert(m.labels.size>=64);
});

 test("Direct review: Nowa Brzeźnica and distinct new heraldic motifs",()=>{
 const examples={mury:"1009032",dlonie:"0402011",szable:"0610012",kopie:"0620072",helmy:"2408021",narzedzia_rolnicze:"2415031",losie:"2002133",nietoperze:"2007052",pasy:"1435053",chusty:"1423043",chmiel:"2604043",wiewiorki:"0416042",zolwie:"1436032",delfiny:"1430042"};
 for(const [motif,k] of Object.entries(examples))assert(m.byMotif.get(motif).includes(k),motif+":"+k);
 assert(m.byMotif.get("wieze").includes("1009032"));assert(!m.byMotif.get("miecze").includes("0610012"));
 for(const k of ["2002133","2007052","0416042","1436032","1430042"])assert(m.animals.includes(k));
 assert.equal(m.labels.size,101);
 });

test("Wikipedia: source revision, exact file, distinct source type and ambiguous names",()=>{
  const wiki=JSON.parse(fs.readFileSync(path.join(__dirname,"..","scripts","herby_motywy_wikipedia.json"),"utf8"));
  assert.equal(wiki.version,1);assert.equal(wiki.counts.prefixPages,3610);
  assert.equal(m.counts.wikiArticles,Object.keys(wiki.entries).length);
  assert.ok(m.counts.wikiArticles>=1673);
  // Oficjalne opisy zastępują tagi wiki, lecz zachowują dokładne odnośniki i rewizje.
  const officialSuperseded=Object.entries(wiki.entries).filter(([k,r])=>r.match==="exact"&&r.descriptionReviewed&&r.motifs?.length&&m.entries.get(k).status==="official");
  assert.ok(m.counts.wiki+officialSuperseded.length>=347);
  for(const [k] of officialSuperseded){const row=m.entries.get(k);assert(row.source&&row.motifs.length,k);assert(!row.wikiMotifs?.length,k);}
  assert.ok(m.known.length>=2272);
  for(const [k,r] of Object.entries(wiki.entries)){
    const row=m.entries.get(k);assert(row,k);assert.equal(r.atlasFile,manifest[k]?.file??null,k);
    assert.equal(model.wikiSource(row),"https://pl.wikipedia.org/w/index.php?oldid="+r.revid,k);
    assert.equal(row.wikiArticle.match,r.match,k);
    if(row.wikiMotifs?.length){
      assert.equal(r.match,"exact",k);assert.equal(r.descriptionReviewed,true,k);
      assert.equal(r.wikiFile.replaceAll("_"," ").toLowerCase(),r.atlasFile.replaceAll("_"," ").toLowerCase(),k);
      assert(row.wikiMotifs.every(t=>row.motifs.includes(t)&&r.motifs.includes(t)),k);
      assert(row.evidence.includes("opis Wikipedii"),k);
    }
    if(r.match==="different")assert(!row.wikiMotifs?.length,k);
  }
  assert(m.entries.get("0216022").motifs.includes("wagi"));
  assert(m.entries.get("0203042").wikiMotifs.includes("miecze"));
  assert(!m.entries.get("0203042").wikiMotifs.includes("lwy")); // greater arms only
  assert(m.entries.get("1412112").wikiArticle.title.includes("gminy"));
  assert(m.entries.get("1412011").wikiArticle.title.includes("Mińska"));
  assert.equal(m.entries.get("0202062").wikiArticle.match,"different");
  assert(!m.entries.get("0202062").wikiMotifs?.length);
  assert.equal(model.wikiSource({wikiArticle:{url:"https://evil.example/?oldid=123"}}),"");
});

test("Reviewed remaining Commons queue, true local coat, and precise new motifs",()=>{
  assert.equal(m.labels.size,101);
  assert.equal(m.entries.get("0210062").status,"official");
  assert(m.entries.get("0210062").motifs.includes("drzewa"));
  assert(m.entries.get("0206082").motifs.includes("barany"));
  assert(m.entries.get("0209073").motifs.includes("zajace"));
  assert(m.entries.get("1204073").motifs.includes("strzemiona"));
  assert(m.entries.get("1807012").motifs.includes("lampy"));
  assert(m.entries.get("1609123").motifs.includes("cegly"));
  assert(m.entries.get("0207042").motifs.includes("pastoraly"));
  assert(m.entries.get("0206092").motifs.includes("mury"));
  for (const k of ["0216062","1407032","1817062","2003082"]){
    assert(m.entries.get(k).visualReviewed);
    assert(!m.entries.get(k).motifs.length);
  }
  assert.equal([...m.entries].filter(([k,r])=>r.status==="unclassified"&&!r.visualReviewed&&manifest[k]&&!manifest[k].pack&&!manifest[k].plik).length,0);
});

test("Aktualne herby spoza kafli: manifest, ścieżka Commons, źródło, barwa i dawne dowody",()=>{
  const changes={"0603082":["topory","kielichy"],"0609122":["lekawice","fale"],"0801062":["orly","mury","klucze","fale"],"2417072":["koscioly","slonce","fale"],"2601052":["podkowy","krzyze","fontanny"],"3013062":["skrzydla","pastoraly","chusty"],"3027092":["lwy","podkowy","krzyze","strzaly"]};
  const old=JSON.parse(fs.readFileSync(path.join(__dirname,"..","scripts","herby_motywy_historia","20261227-podmiany.json"),"utf8"));
  const czeka=new Map(json("data/herby/czeka.json").map(r=>[r[0],r]));
  assert.deepEqual(new Set(Object.keys(old.entries)),new Set(Object.keys(changes)));
  for(const [k,tags] of Object.entries(changes)){
    const row=m.entries.get(k),e=manifest[k],f=czeka.get(k),past=old.entries[k];
    assert.equal(row.status,"official",k);assert(row.visualReviewed,k);assert(tags.every(t=>row.motifs.includes(t)),k);
    assert.equal(row.file,e.file,k);assert.equal(row.source,e.source,k);assert(!e.pack,k);assert(!e.plik,k);assert.notEqual(e.file,past.oldManifest.file,k);
    assert.deepEqual(f.slice(0,4),past.oldCzeka.slice(0,4),k);
    const n=e.file.replaceAll(" ","_"),hash=crypto.createHash("md5").update(n,"utf8").digest("hex");
    assert.equal(decodeURIComponent(f[4]),hash[0]+"/"+hash.slice(0,2)+"/"+n,k);
    const oldBytes=Buffer.from(past.oldEvidence.src,"base64");
    assert.equal(crypto.createHash("sha256").update(oldBytes).digest("hex"),past.oldReview.sha256,k);
  }
  assert(colors.n.includes("2601052")&&colors.n.includes("3027092"));assert(colors.c.includes("0801062")&&colors.c.includes("0609122"));
  assert.equal(m.entries.get("0202062").status,"unclassified"); // still baked old graphic
  assert(!m.entries.get("1007062").motifs.length); // wrong same-name municipality
  assert(!m.entries.get("1015032").motifs.length); // heraldic logo, not formal crest
  assert(m.entries.get("2604192").motifs.includes("drzewa")); // actual tree shield, despite filename
});
test("Urzędowe źródła i dokładne bajty pakietów działają bez metadanych Commons",()=>{
  const cases=["0804032","1004022","1201022","1202012","1210022","1420032","1806062","2206052","2208032","2801032"];
  for(const k of cases){
    const row=m.entries.get(k);assert.equal(row.status,"official",k);assert(row.visualReviewed,k);assert(manifest[k].pack,k);assert(row.motifs.length,k);assert.match(row.source,/^https:\/\//);
  }
  assert(m.entries.get("0804032").motifs.includes("pierscienie"));
  assert(m.entries.get("2208032").motifs.includes("gryfy"));
  assert(!m.entries.get("1410062").motifs.length); // Stara Kornica, sign used without confirmed legal coat
});

test("28.12: oficjalny opis i dokładne oględziny rozróżniają orła, gryfa i zająca",()=>{
  assert.equal(m.entries.get("0214011").status,"official");
  assert.deepEqual(m.entries.get("0214011").motifs,["orly"]);
  assert(m.entries.get("3203033").motifs.includes("zajace"));
  assert(m.entries.get("3205072").motifs.includes("gryfy"));
  assert(!m.entries.get("3205072").motifs.includes("orly"));
  assert(m.counts.visualReviewed>=1827);
});

test("28.12 wieczorem: aktualne obrazy i urzędowe opisy Dobrcza, Świedziebni, Ostrówka",()=>{
  assert.deepEqual(m.entries.get("0403032").motifs,["liscie","miecze","pastoraly"]);
  assert.deepEqual(m.entries.get("0402092").motifs,["korony","kwiaty","narzedzia_rolnicze"]);
  assert(m.entries.get("0608112").motifs.includes("lamparty"));
  assert(m.counts.visualReviewed>=1897);
});

test("29.12: wizerunki rozróżniają kosy, ognisko i kamienie Sulimy",()=>{
  assert.equal(m.entries.get("1015092").status,"official");
  assert.deepEqual(m.entries.get("1015092").motifs,["fale","plomienie","podkowy"]);
  assert(m.entries.get("1003032").motifs.includes("narzedzia_rolnicze"));
  assert(m.entries.get("1003032").motifs.includes("weze"));
  assert(!m.entries.get("1003032").motifs.includes("szable"));
  assert(!m.entries.get("0806032").motifs.includes("miecze"));
  assert(!m.entries.get("1002092").motifs.includes("krzyze"));
  assert(m.entries.get("0804052").motifs.includes("mlyny"));
  assert(m.entries.get("1018062").motifs.includes("oko"));
  assert(m.counts.visualReviewed>=1967);
  for(const k of ["1015082","3213032"]){assert.equal(m.entries.get(k).status,"no-image");assert.equal(m.entries.get(k).motifs.length,0);}
});

test("Exact late December reviews distinguish branch, leopard and the shield from exterior ornaments",()=>{
  for(const [k,t] of [
    ["1425042",["liscie","ptaki"]],
    ["1425082",["drzewa","jelenie","strzaly"]],
    ["1425132",["klosy","lamparty"]],
    ["1426022",["krzyze"]]
  ]){
    const row=m.entries.get(k);
    assert.deepEqual(row.motifs,t,k);
    assert.equal(row.status,"official",k);
    assert.equal(row.visualReviewed,true,k);
    assert.match(model.source(row),/^https:\/\//);
  }
  assert.ok(m.entries.get("1216122").motifs.includes("fale"));
});

test("29.12 evening: exact Sokoły crest has falcon bells and crown; Janów wolf and Nowy Dwór ring",()=>{
  const s=m.entries.get("2013082");
  assert.deepEqual(s.motifs,["dzwony","korony","ptaki"]);
  assert.equal(s.status,"official");assert.equal(s.visualReviewed,true);
  assert.match(model.source(s),/sokoly\.pl/);
  assert.ok(m.entries.get("2011022").motifs.includes("wilki"));
  assert.ok(m.entries.get("2011062").motifs.includes("pierscienie"));
});


test("30.12: exact final review of all positively tagged crests; local and official evidence",()=>{
  assert.ok(m.counts.visualReviewed>=2348);
  assert.equal([...m.entries].filter(([k,r])=>r.motifs.length&&!r.visualReviewed).length,0);
  for(const [k,motifs] of [["2214052",["gryfy","klosy","kola"]],["2215072",["gryfy","postacie","ruszty"]],["2215092",["gryfy","klosy","korony","liscie"]],["2807052",["mitry"]]]) {
    const r=m.entries.get(k);assert.equal(r.status,"official",k);assert.deepEqual(r.motifs,motifs,k);assert(!r.motifs.includes("orly"),k);
  }
  for(const k of ["0210062","1661011","2261011","2405021","2415011","2469011","2477011","3262011","2005022","2405032","2405042","2408042","2411022","2415052","2417032"]) {
    const r=m.entries.get(k);assert.equal(r.status,"official",k);assert(r.visualReviewed,k);
  }
  assert(m.entries.get("2604112").motifs.includes("niedzwiedzie"));
  assert(!m.entries.get("2609082").motifs.includes("wagi"));
  assert(m.entries.get("3003072").motifs.includes("statki"));
  assert(m.entries.get("2401062").motifs.includes("psy"));
  for(const k of ["2010092","2013042","1429062","2818022","2802022","2606012","2810032"])assert(m.entries.get(k).missingReview);
});
