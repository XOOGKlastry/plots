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
 assert.deepEqual(M.layerMeta("terr-lasy",style,12),{state:"Włączona · w zasięgu skali",sources:["Bank Danych o Lasach"]});
 assert.equal(M.layerMeta("terr-lasy",style,10).state,"Włączona · przybliż mapę");
 assert.equal(M.layerMeta("x-stare-mapy",style,12).state,"Włączona · chwilowo ukryta");
 assert.deepEqual(M.layerMeta("x-nieistnieje",style,15),{state:"Włączona · oczekuje na dane",sources:[]});
 assert.deepEqual(M.layerIds("terr-real",style,{TerrainTiles:{layerIds:{real:["a","b"]}}}),["a","b"]);
 assert.deepEqual(M.layerIds("en-moce",style,{PLOTS_ENERGY:{layerIds:{moce:["a"]}}}),["a"]);
});
test("every curated layer thumbnail is an existing Atlas image, vector previews are explicitly palettes",()=>{
 const s=read("layer-ui.js"),match=s.match(/const PREVIEWS=\{([^}]+)\}/);
 assert.ok(match);
 const files=[...match[1].matchAll(/"(img\/[^"]+?\.webp)"/g)].map(x=>x[1]);
 assert.equal(files.length,13);
 for(const file of files)assert.ok(fs.statSync(path.join(docs,file)).size>500,file);
 assert.match(s,/loading="lazy"/);
 assert.match(read("map-polish.css"),/Paleta stylu/);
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

test("four base cards render as a two-column grid instead of inherited flex row",()=>{const css=require("fs").readFileSync("docs/map-polish.css","utf8");require("node:assert/strict").match(css,/#basemaps\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)});
