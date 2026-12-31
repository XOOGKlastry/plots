const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const plik=n=>fs.readFileSync(path.join(__dirname,'..','docs',n),'utf8');
globalThis.window={};globalThis.location={search:''};require('../docs/adres.js');
const nowy=(q,s={})=>window.Adres.nowy(q,s);
test('adres po wyjściu z widoku nie pamięta zamkniętych paneli i poprzedniej gminy',()=>{
  assert.equal(nowy('?q=1465011&tab=rodziny&stat=gaz_proc',{gmina:'1212014'}),'?q=1212014');
  assert.equal(nowy('?q=1465011&tab=rodziny&stat=gaz_proc'),'');
  assert.equal(nowy('?opowiesc=tychy&krok=3&tryb=opowiesci'),'');
});
test('adres zostawia to, co widać',()=>{
  assert.equal(nowy('?q=1212014&tab=rodziny',{karta:true,gmina:'1212014'}),'?q=1212014&tab=rodziny');
  assert.equal(nowy('?stat=gaz_proc',{wsk:true}),'?stat=gaz_proc');
  assert.equal(nowy('?q=1212014&opowiesc=tychy&krok=3',{op:true,gmina:'1212014'}),'?opowiesc=tychy&krok=3');
  assert.equal(nowy('?odleglosci=1&q=Tychy'),'?odleglosci=1&q=Tychy');
});
test('parametry z otwartego odnośnika czekają na swój widok',()=>{
  assert.equal(nowy('?q=1465011&stat=gaz_proc',{czeka:new Set(['gmina','wsk'])}),'?q=1465011&stat=gaz_proc');
});
test('adres.js jest w aplikacji i w pamięci podręcznej, a logo zaczyna od nowa',()=>{
  const w=/"(adres\.js\?v=\d+)"/.exec(plik('index.html'))?.[1];assert.ok(w);assert.ok(plik('sw.js').includes('"'+w+'"'),'ta sama wersja w sw.js, inaczej plik nie działa bez sieci');assert.match(plik('atlas-shell.js'),/odNowa\(\)/);
});
