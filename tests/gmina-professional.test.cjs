const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const P=require('../docs/gmina-professional.js'),M=require('../docs/gminy-model.js'),Geo=require('../docs/municipality-model.js'),Media=require('../docs/fact-media.js');
const data=f=>JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../docs/data',f),'utf8'));
test('porównanie wybiera wspólny najnowszy rocznik, nie traktuje nieznanej daty ani null jako zera',()=>{
 const a={year:2025,value:17,history:[{year:2024,value:0},{year:2023,value:1}]};
 const b={year:2024,value:-2,history:[{year:2023,value:2}]};
 assert.deepEqual(P.comparison([a,b]),{year:2024,values:[0,-2],coverage:2});
 assert.deepEqual(P.comparison([a,{year:2022,value:2},{year:null,value:9}]),{year:2025,values:[17,null,null],coverage:1});
 assert.deepEqual(P.comparison([{year:null,value:0},{year:null,value:4}]),{year:null,values:[null,null],coverage:0});
 assert.equal(P.observations({year:2022,value:null,history:[{year:2022,value:8}]}).get(2022),8);
});
test('wspólna skala rzeczywistych granic PRG, zachowujemy wszystkie pierścienie i nie zastępujemy braku obrysu',()=>{
 const map=Geo.decode(data('municipalities.topojson')),ids=['2477011','2410012','1465011'],units=ids.map(id=>map.find(x=>x.id===id));const set=P.shapePaths([...units,null]);assert.equal(set.size,3);
 for(const shape of units){const d=set.get(shape.id);const rings=shape.polygons.flat().length;assert.equal((d.match(/M/g)||[]).length,rings);assert.equal((d.match(/Z/g)||[]).length,rings);assert.doesNotMatch(d,/NaN|Infinity/);}
 const synthetic=(id,w)=>({id,bbox:[19,52,19+w,53],polygons:[[[[19,52],[19+w,52],[19+w,53],[19,53],[19,52]]]]});
 const paths=P.shapePaths([synthetic('small',1),synthetic('big',2)]);const width=d=>{const xs=[...d.matchAll(/[ML]([\d.]+),/g)].map(x=>+x[1]);return Math.max(...xs)-Math.min(...xs);};assert.ok(Math.abs(width(paths.get('big'))/width(paths.get('small'))-2)<.01);
});
test('stabilny link otwiera tę ciekawostkę, nie losowy indeks, również po zmianie kolejności kart',()=>{
 const all=data('gmina-fakty.json').gminy;let count=0;
 for(const facts of Object.values(all)){const keys=facts.map(P.factKey);assert.equal(new Set(keys).size,facts.length);count+=facts.length;}assert.ok(count>11000);
 const facts=all['2477011'],f=facts.find(x=>x.t==='Tu powstał Dżem'),url=new URL(P.factUrl('https://xoogklastry.github.io/plots/?tryb=opowiesci&lon=123',{k:'2477011'},f));assert.equal(url.searchParams.get('tab'),'o-gminie');assert.equal(url.searchParams.get('q'),'2477011');assert.equal(url.searchParams.has('lon'),false);assert.equal([...facts].reverse().find(x=>P.factKey(x)===url.searchParams.get('odkrycie')),f);
 const image=Media.photo(f);assert.ok(P.galleryPhoto(image));assert.match(P.photoCredit(image),/AvantaR.*CC BY-SA 3\.0/);assert.match(P.photoCredit(image),/Łaziskach Górnych/);assert.equal(P.galleryPhoto({...image,t:'https://example.org/a.jpg'}),false);assert.equal(P.galleryPhoto({...image,l:''}),false);
});
test('profil, porównywarka i odkrycia korzystają z nowych funkcji; przycisk mapy wskazuje gminę, nie domniemane miejsce faktu',()=>{
 const src=fs.readFileSync(require('node:path').join(__dirname,'../docs/gminy.js'),'utf8');assert.match(src,/indicatorSearchHtml\(\)\}<section class="overview-hero"><div class="overview-facts">\$\{keyTiles\(selected\)\}<dl id="gminaQuick"/);assert.match(src,/GminaWiki\.minimapHtml\(selected.n\)/);assert.doesNotMatch(src,/Pro\.(?:hero|fillHero)|pro-extra-tiles|pro-hero/);assert.match(src,/Pro\.comparison\(m\)/);assert.match(src,/v\?\.year!==yr/);assert.match(src,/data-gmina-map>\$\{Icons.svg\("map-trifold"\)\}Granice gminy/);assert.match(src,/facts\.findIndex\(f=>Pro\.factKey\(f\)===initialFact.key\)/);
});
test('karta odkrycia zachowuje geograficzne położenie otoczenia PRG, skale i prawdziwe źródła',async()=>{
 const shapes=Geo.decode(data('municipalities.topojson')),g=data('gminy.json').gminy.find(g=>g.k==='2477011'),f=data('gmina-fakty.json').gminy[g.k].find(f=>f.t==='Tu powstał Dżem');const map=P.contextPaths(shapes,g.k);assert.ok(map.paths.some(p=>p.id===g.k));assert.ok(map.paths.length>2);assert.ok(map.kmPx>0&&map.km>0);assert.ok(map.paths.every(p=>!/(NaN|Infinity)/.test(p.d)));assert.ok(!map.paths.some(p=>p.id==='1465011'));
 assert.equal(P.contextPaths(shapes,'9999999'),null);
 const canvases=[],calls=[],ctx={fillRect(){},fillText(s){calls.push(s);},measureText(s){return {width:s.length*14};},save(){},restore(){},translate(){},beginPath(){},rect(){},clip(){},fill(p,rule){assert.equal(rule,'evenodd');},stroke(){}};
 const oldDoc=global.document,oldContext=global.MunicipalityContext,oldPath=global.Path2D;global.document={createElement(tag){assert.equal(tag,'canvas');const c={getContext:()=>ctx,toBlob(cb,kind){assert.equal(kind,'image/png');cb(new Blob(['test'],{type:kind}));}};canvases.push(c);return c;}};global.MunicipalityContext={ready:async()=>shapes};global.Path2D=class{constructor(path){assert.ok(path.startsWith('M'));}};
 try{const blob=await P.discoveryPng(g,f,'https://xoogklastry.github.io/plots/');assert.equal(blob.type,'image/png');await P.discoveryPng(g,f,'https://xoogklastry.github.io/plots/','1:1');assert.deepEqual(canvases.map(c=>[c.width,c.height]),[[1080,1920],[1080,1080]]);assert.ok(calls.some(s=>s.includes('GUGiK PRG')));assert.ok(calls.some(s=>s.includes(new URL(f.src).hostname)));assert.ok(calls.some(s=>s.includes('odkrycie='+P.factKey(f))));assert.ok(calls.some(s=>s.includes(f.t)));}finally{global.document=oldDoc;global.MunicipalityContext=oldContext;global.Path2D=oldPath;}
});
test('przywrócono sześć pełnych kafli przeglądu z rzeczywistych danych; bez dodatkowej okładki',()=>{
 const src=fs.readFileSync(require('node:path').join(__dirname,'../docs/gminy.js'),'utf8'),ids=['ludnosc','powierzchnia','gestosc_ludnosci','dochod_na_mieszk','bezrobocie_proc','saldo_migracji'];
 const keySource=src.match(/const KEY_TILES=(\[\[.*?\]\]);/)[1];
 assert.deepEqual(JSON.parse(keySource).map(k=>k[0]),ids);
 const gs=data('gminy.json').gminy;
 for(const id of ['2477011','2410012','1465011']){
   const g=gs.find(x=>x.k===id);
   assert.ok(ids.filter(k=>k!=="gestosc_ludnosci").every(k=>Number.isFinite(M.metric(g,M.definitions.find(d=>d.key===k),null).value)));
   assert.ok(Number.isFinite(g.ludnosc/g.powierzchnia)&&g.powierzchnia>0);
 }
 assert.ok(src.indexOf('id="gminaDyk"')>src.indexOf('class="overview-facts"'));
 const helper=fs.readFileSync(require('node:path').join(__dirname,'../docs/gmina-professional.js'),'utf8');
 assert.doesNotMatch(helper,/Gmina w pigułce|pro-cover|selectMetrics|fillHero/);
});
test('nagłówek gminy i etykiety kafli nie rozcinają słów; na małym ekranie herb może się przenieść',()=>{
 const css=fs.readFileSync(require('node:path').join(__dirname,'../docs/gmina-professional.css'),'utf8');
 const ruleFor=selector=>css.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\{([^}]*)\\}'))[1];
 for(const selector of ['#gminaDetails .municipality-title h1','#gminaDetails .kt-label','.pro-compare-town b']){
   const rule=ruleFor(selector);
   assert.match(rule,/word-break:normal/);assert.match(rule,/overflow-wrap:normal/);assert.match(rule,/hyphens:none/);assert.doesNotMatch(rule,/anywhere|break-all|break-word/);
 }
 assert.match(ruleFor('#gminaDetails .municipality-title'),/flex-wrap:wrap/);
 assert.match(ruleFor('#gminaDetails .municipality-title h1'),/min-width:min-content/);
 assert.match(ruleFor('#gminaDetails .key-tiles'),/repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(ruleFor('#gminaDetails .kt-head'),/flex-wrap:wrap/);
});
