const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),window={};
vm.runInNewContext(read('opowiesci-dwudziestepierwsze.js'),{window});
const [s]=window.OPOWIESCI_DWUDZIESTEPIERWSZE({}, {seria:()=> (title,k)=>({title,k})});
test('Gliwice: stop at the cross marking the former church (MZUK item 3, OSM 8355714395), 1926 use; present church unchanged',()=>{
 const step=s.steps[5],k=step.k,route=k.sym.trasy[0].pkt,stops=route.filter(p=>p[2]);
 assert.equal(step.title,'Dwie przeprowadzki');assert.equal(stops.length,3);assert.equal(stops[1][0],18.63488);assert.equal(stops[1][1],50.30707);
 assert.equal(k.sym.datyPrzystankow[0][0],'XV w.');assert.equal(k.sym.datyPrzystankow[1][0],1926);assert.equal(k.sym.datyPrzystankow[2][0],2000);
 assert.match(stops[1][3],/1926.*krzyż/);assert.match(stops[2][3],/poświęcenie/);assert.ok(k.x.some(p=>p[0]===18.63488&&p[1]===50.30707));assert.ok(k.x.some(p=>p[0]===18.649306&&p[1]===50.300208));
 assert.match(k.t,/30 października 1926/);assert.match(k.t,/latach 90\./);assert.match(k.s,/MZUK.*8355714395/);assert.match(k.sym.u,/umowne/);
});
test('Maurzyce: source-qualified period of relocation instead of unverified exact year',()=>{
 const k=s.steps[7].k;assert.match(k.t,/1928/);assert.match(k.t,/drugiej połowie lat 70\./);assert.doesNotMatch(k.t,/1977/);assert.match(k.s,/GDDKiA/);
});
test('new story revision present in dynamic loader and service worker without eager script inclusion',()=>{
 assert.match(read('side-modules.js'),/opowiesci-dwudziestepierwsze\.js\?v=2/);assert.match(read('sw.js'),/opowiesci-dwudziestepierwsze\.js\?v=2/);assert.doesNotMatch(read('index.html'),/src="opowiesci-dwudziestepierwsze/);
});
