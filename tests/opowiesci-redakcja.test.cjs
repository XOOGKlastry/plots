const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const {catalogue}=require('../scripts/opowiesci-daty.cjs');
const camera=require('../docs/opowiesci-kamera.js');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),src=read('opowiesci.js'),stories=catalogue(read,fs.readdirSync('docs'));
const part=(a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start);assert.ok(start>=0&&end>start);return src.slice(start,end);};
function editorial(){const w={};vm.runInNewContext(read('opowiesci-daty.js'),{window:w});
 const c=vm.createContext({window:w,esc:String,ic:()=>'',commons:(f,n)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${n}`});
 vm.runInContext(part('  const storyDate =','  /* ---------- dane ---------- */')+part('  const podpisOkladki =','  function usunPrzejscie()')+part('  const WYBRANE =','  function menuHtml()')+'\nwindow.ed={editorialPicks,editorialHtml};',c);return w.ed;}
test('Odkrywaj Polskę: codzienny wybór miejsca prowadzi do realnego punktu właściwego rozdziału',()=>{
 const {editorialPicks}=editorial(),visited=new Set();for(let i=0;i<366;i++){
  const p=editorialPicks(stories,new Date(Date.UTC(2026,0,i+1,12)));assert.ok(p.featured);assert.ok(p.map);assert.notEqual(p.featured.id,p.map.id);
  assert.ok(p.place?.name);assert.ok(p.place.s.steps[p.place.i].k.x.some(x=>x[2]===p.place.name&&x[0]>14&&x[0]<24.2&&x[1]>49&&x[1]<55));
  visited.add(p.place.name);assert.ok(!p.place.name.startsWith('#'));
 }
 assert.ok(visited.size>=20);assert.equal(editorialPicks([],new Date('2026-12-25')).place,null);
});
test('rotacja uwzględnia dzień polski i całe tygodnie od poniedziałku; nie tworzy zmyślonych rocznic',()=>{
 const {editorialPicks:p}=editorial();const monday=p(stories,new Date('2026-12-21T11:00:00Z')),sunday=p(stories,new Date('2026-12-27T11:00:00Z'));
 assert.equal(monday.map.id,sunday.map.id);assert.equal(monday.featured.id,sunday.featured.id);assert.notEqual(monday.day,sunday.day);
 assert.equal(p(stories,new Date('2026-12-23T22:59:59Z')).seasonal,null);assert.equal(p(stories,new Date('2026-12-23T23:00:00Z')).seasonal.id,'swieta');
 assert.equal(p(stories,new Date('2026-12-26T22:59:59Z')).seasonal.id,'swieta');assert.equal(p(stories,new Date('2026-12-26T23:00:00Z')).seasonal,null);
});
test('redakcyjne odsyłacze mają rzeczywiste istniejące okładki i daty, nie zmieniają katalogu',()=>{
 const {editorialHtml}=editorial(),html=editorialHtml(stories), ids=[...html.matchAll(/data-op-polec="([^"]+)"(?: data-krok="(\d+)")?/g)];assert.ok(ids.length>=3);
 for(const [,id,i] of ids){const s=stories.find(r=>r.id===id);assert.ok(s);assert.ok(s.steps[Number(i)||0]);assert.ok(fs.existsSync(`docs/img/opowiesci/${id}.webp`));}
 assert.equal((html.match(/<time class="op-ed-date"/g)||[]).length,ids.length);assert.doesNotMatch(html,/data-open-opowiesci=/);assert.match(html,/Miejsce dnia/);assert.match(html,/Mapa tygodnia/);assert.match(src,/\[data-open-opowiesci\],\[data-op-polec\]/);assert.equal(editorialHtml([]),'');
});
