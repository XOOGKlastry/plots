const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("docs/opowiesci.js","utf8");
test("etykieta na zdjęciu ma jasny tekst i lekki ciemny kontur, a na mapie odwrotnie",()=>{
 const a=src.indexOf("  const aerialLabelBase"),b=src.indexOf("  let podklad",a);
 const calls=[],ctx={map:{getLayer:()=>true,setPaintProperty:(...x)=>calls.push(x)}};
 vm.runInNewContext(src.slice(a,b)+"\nthis.etykiety={aerialLabelBase,storyLabelPaint,storyLabelTone}",ctx);
 const E=ctx.etykiety;
 for(const v of ["orto","orto:1945","waw:1935"])assert.equal(E.aerialLabelBase(v),true,v);
 for(const v of [null,"mapa","topo","nmt","mtb1886","wig1933","pola"])assert.equal(E.aerialLabelBase(v),false,v);
 const photo=E.storyLabelPaint(true),normal=E.storyLabelPaint(false);
 assert.equal(photo["text-color"],"#fffdf7");assert.equal(photo["text-halo-color"],"#17242a");
 assert.ok(photo["text-halo-width"]<1.5);assert.ok(normal["text-halo-width"]<1.5);
 assert.equal(normal["text-halo-color"],"#fffdf7");assert.equal(normal["text-color"][2],"#25343a");
 E.storyLabelTone(true);E.storyLabelTone(false);assert.equal(calls.length,8);
 assert.deepEqual(calls[0],["op-v-t","text-color","#fffdf7"]);
 assert.deepEqual(calls.at(-1),["op-v-t","text-halo-blur",.22]);
 assert.match(src,/storyLabelTone\(aerialLabelBase\(v\)\)/);
 assert.match(src,/storyLabelTone\(!!d.orto \|\| \(jestStara && aerialLabelBase\(d.stara\)\)\)/);
});
test("wszystkie etykiety, także kościół w Tychach, mają średnią grubość Barlow i mniejszy kontur",()=>{
 const layer=src.slice(src.indexOf('id: "op-v-t", type:'),src.indexOf('paint: storyLabelPaint(false)'));
 assert.match(layer,/"text-font": \["Barlow Semi Condensed Medium"\]/);
 assert.match(layer,/"text-size": \["case", \["has", "big"\], 16, 13\]/);
 assert.match(layer,/"text-max-width": 11/);
 assert.match(layer,/"text-line-height": 1.15/);
 assert.match(fs.readFileSync("docs/opowiesci-tychy.js","utf8"),/kościół św\. Marii Magdaleny/);
 const css=fs.readFileSync("docs/design.css","utf8");assert.match(css,/@font-face\{font-family:"Barlow Semi Condensed";font-weight:400 500/);
});
