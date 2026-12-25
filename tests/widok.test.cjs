const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),js=read('widok.js'),css=read('widok.css'),html=read('index.html'),sw=read('sw.js');
const ID=['odkrywca','energia','wskazniki','dzialka'];
test('widoki są te same w module, na ekranie startowym i w nagłówku strony; domyślnie cały serwis',()=>{
 const w=read('mapapolski/wstep.js');
 for(const id of ID){assert.match(js,new RegExp('\\n    '+id+': \\{ n: "'));assert.ok(w.includes('["'+id+'",'),id);}
 assert.match(html,/caly\|odkrywca\|energia\|wskazniki\|dzialka/);assert.match(html,/wi\.test\(wb\)\?wb:"caly"/);assert.match(js,/caly: \{ n: "Cały serwis"/);
});
test('działy warstw i działy gminy z widoków istnieją',()=>{
 const grupy=read('layer-regroup.js')+read('index.html')+read('planning.js')+read('extra-layers.js')+read('layer-ui.js'),dzialy=read('gminy.js').match(/const categories = \[([\s\S]*?)\]/)[1];
 for(const m of js.matchAll(/grupy: \[([^\]]+)\]/g))for(const q of m[1].matchAll(/"([^"]+)"/g))assert.ok(grupy.includes(q[1]),'dział warstw '+q[1]);
 for(const m of js.matchAll(/dzialy: \[([^\]]+)\]/g))for(const q of m[1].matchAll(/"([^"]+)"/g))assert.ok(dzialy.includes('"'+q[1]+'"'),'dział gminy '+q[1]);
 for(const m of js.matchAll(/dzial\("([^"]+)"\)/g))assert.ok(dzialy.includes('"'+m[1]+'"'),m[1]);
});
test('ukryta zakładka wraca, gdy jest otwarta z linku, a szukanie warstw obejmuje także schowane działy',()=>{
 for(const l of css.split('\n').filter(l=>/data-widok=\w+\] #atlasNav .*data-t=/.test(l)))assert.match(l,/:not\(\[aria-pressed=true\]\)/);
 assert.match(css,/:not\(\.wi-szuka\) \.wi-poza:not\(\.wi-ma\)\{display:none\}/);assert.doesNotMatch(js,/s\.hidden = /);
});
test('widok jest w pakiecie offline i wczytuje się po module warstw',()=>{
 for(const f of ['widok.js','widok.css']){const v=html.match(new RegExp(f.replace('.','\\.')+'\\?v=\\d+'))[0];assert.ok(sw.includes('"'+v+'"'),v);}
 assert.ok(html.indexOf('src="widok.js')>html.indexOf('src="gminy.js'));
});
test('każdy widok ma obraz i kulkę z oczami, a każdy skrót na start miniaturę; całość lekka',()=>{
 for(const id of ID){assert.ok(fs.statSync('docs/img/widok/'+id+'.webp').size<90000,id);assert.ok((read('img/widok/k-'+id+'.svg').match(/<ellipse/g)||[]).length>=4,'oczy '+id);}
 const skroty=js.split('\n').filter(l=>l.trim().startsWith('skroty:'));assert.equal(skroty.length,4);let n=0;
 for(const l of skroty)for(const m of l.matchAll(/, "([a-z]+)"\]/g)){n++;assert.ok(fs.statSync('docs/img/widok/t-'+m[1]+'.webp').size<16000,m[1]);}
 assert.equal(n,23);
});
