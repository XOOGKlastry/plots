const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const M=require("../docs/map-polish.js");
const docs=path.join(__dirname,"../docs"),read=f=>fs.readFileSync(path.join(docs,f),"utf8");
test("selected layer bar includes genuine active overlays and excludes internal controls",()=>{
 const boxes=["lyrDz","lyrAdr","lyrParcelColors","lyrAnim","lyrOrthoLabels","x-stare-mapy","plan-pog"].map(id=>({id}));
 const panel={querySelectorAll:s=>{assert.match(s,/:checked/);return boxes;}};
 assert.deepEqual(M.activeBoxes(panel,8).map(x=>x.id),["x-stare-mapy","plan-pog"]);
 assert.deepEqual(M.activeBoxes(panel,16).map(x=>x.id),["lyrDz","lyrParcelColors","x-stare-mapy","plan-pog"]);
});
test("legend statuses distinguish selected, waiting, outside zoom and visible-scale layer; actual attribution only",()=>{
 const style={sources:{"terr-las":{minzoom:11,attribution:"Bank Danych o Lasach"},stare:{attribution:"GUGiK"}},layers:[{id:"terr-lasy",source:"terr-las",minzoom:9},{id:"x-stare",source:"stare",layout:{visibility:"none"}}]};
 assert.deepEqual(M.layerMeta("terr-lasy",style,12),{state:"ok",sources:["Bank Danych o Lasach"]});
 assert.equal(M.layerMeta("terr-lasy",style,10).state,"blisko");
 assert.equal(M.layerMeta("x-stare-mapy",style,12).state,"ukryta");
 assert.deepEqual(M.layerMeta("x-nieistnieje",style,15),{state:"czeka",sources:[]});
 assert.deepEqual(M.layerIds("terr-real",style,{TerrainTiles:{layerIds:{real:["a","b"]}}}),["a","b"]);
 assert.deepEqual(M.layerIds("en-moce",style,{PLOTS_ENERGY:{layerIds:{moce:["a"]}}}),["a"]);
});
test("every curated layer thumbnail is an existing Atlas image, vector basemaps show a real render",()=>{
 const s=read("layer-ui.js"),match=s.match(/const PREVIEWS=\{([^}]+)\}/);
 assert.ok(match);
 const files=[...match[1].matchAll(/"(img\/[^"]+?\.webp)"/g)].map(x=>x[1]);
 assert.equal(files.length,13);
 for(const file of files)assert.ok(fs.statSync(path.join(docs,file)).size>500,file);
 assert.match(s,/loading="lazy"/);
 for(const f of ["bm-jasna.webp","bm-ciemna.webp"]){assert.ok(fs.statSync(path.join(docs,"img/widok",f)).size>500,f);assert.ok(read("app.js").includes("img/widok/"+f),f);}
 const src=read("app.js");for(const f of ["map-light.json","map-dark.json"]){assert.ok(src.includes(f));const style=JSON.parse(read("styles/"+f));assert.equal(style.version,8);assert.ok(style.sources.openmaptiles);}
 assert.match(src,/id: "classic".*World_Street_Map/);assert.match(src,/if \(b.photo\)/);
});
test("swipe is real existing historical/ortho sources and allocates its second map only on demand; keyboard/cleanup",()=>{
 const s=read("extra-layers.js");
 assert.match(s,/function cmpOpen\(\)[\s\S]*?new maplibregl.Map/);
 assert.match(s,/function cmpQuick\(\)[\s\S]*?stA = "topo:bdot".*cmpB = "now"/);
 assert.match(s,/clipPath = `inset\(0 0 0 \$\{p\}\)`/);
 assert.match(s,/role="slider" aria-label="Położenie suwaka porównania map"/);
 assert.match(s,/"ArrowLeft","ArrowRight","Home","End"/);
 assert.match(s,/m2\.addSource\("b", \{ type: "raster", tiles: \[vUrl\(cmpB\)\]/);
 const close=s.match(/function cmpClose\(\) \{([^\n]+)\}/)?.[1];assert.ok(close.includes('map.off("move"')&&close.includes('map.off("resize"')&&close.includes('cmp.m2.remove()')&&close.includes('cmp.wrap.remove()'));
 assert.match(s,/label\.title = `Wybrane wydanie/);
});

test("podkład to jedno okienko w panelu, a włączone warstwy świecą się w panelu, nie nad mapą",()=>{
 const html=read("index.html"),css=read("map-polish.css"),js=read("map-polish.js"),ui=read("layer-ui.js");
 assert.match(html,/<details id="bmBox" class="bm-box"><summary>[\s\S]*?<div id="basemaps"/);assert.doesNotMatch(html,/<details id="bmBox"[^>]* open/);
 assert.match(css,/#basemaps\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.doesNotMatch(css+js,/position:fixed|mapActiveStrip/);assert.match(js,/box\.after\(sekcja\)/);assert.match(js,/#layerCount/);assert.doesNotMatch(read("app.js"),/countLayers/);
 assert.match(ui,/#bmBox'\)\.after\(cadastral\)/);assert.doesNotMatch(ui,/Nakładki/);
 assert.deepEqual(Object.keys(M.STAN),["ok","blisko","czeka","ukryta"]);assert.equal(M.STAN.ok,"");
});
test("okienka trybów mapy można zwinąć bez wyłączania trybu",()=>{
 const html=read("index.html"),o=read("okienko.js");
 assert.ok(html.indexOf("okienko.js")>0&&html.indexOf("okienko.js")<html.indexOf("nazwy-mapa.js")&&html.indexOf("okienko.js")<html.indexOf("herby-mapa.js"));assert.match(read("sw.js"),/okienko\.js\?v=\d+/);
 for(const f of ["nazwy-mapa.js","herby-mapa.js","biogaz.js","energia-plan.js","analiza.js"]){const s=read(f);assert.match(s,/Okienko\?\.dodaj\(box, \$\("\.\w\w-x"\)/,f);assert.match(s,/okno\?\.ustaw\(false\)/,f);}
 assert.match(o,/"Rozwiń okienko" : "Zwiń okienko"/);assert.doesNotMatch(o,/close\(/);
 // okno herbów nie chowa się pod górnym paskiem ani pod dolnym menu
 const h=read("herby-mapa.js");assert.match(h,/\.hm\{position:fixed;[^}]*top:78px/);assert.match(h,/bottom:calc\(70px \+ env/);
});

test("dawne nazwy: wybrane miejsce nie przewija okienka, a tytuł i przyciski zostają na wierzchu",()=>{
 const m=read("nazwy-mapa.js"),o=read("okienko.js");
 assert.match(m,/if \(mobil\(\)\) box\.scrollTop = 0; else if \(q\) e\.scrollIntoView/);
 assert.match(m,/\.nm-g\{position:sticky;top:-12px/);assert.match(m,/\.nm\.ma \.nm-a\{position:sticky;bottom:-12px/);
 assert.match(o,/body:is\(\.nazwy-on,\.biogaz-on,\.energia-on,\.analiza-on,\.por-on\):not\(\.layers-open\) #layersFab\{top:calc\(12px/);
});
