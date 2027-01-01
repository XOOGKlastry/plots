const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const {worktree,catalogue,revision}=require('../scripts/opowiesci-daty.cjs');
const cam=require('../docs/opowiesci-kamera.js');
const read=f=>fs.readFileSync('docs/'+f,'utf8'),win={};
vm.runInNewContext(read('opowiesci-daty.js'),{window:win});
const meta=win.OPOWIESCI_DATY;
test('every real story has a valid independent editorial timestamp and up-to-date fingerprint',()=>{
 const stories=worktree();
 assert.equal(Object.keys(meta).length,stories.size);
 for(const [id,fp] of stories){assert.ok(Number.isFinite(Date.parse(meta[id]?.updated)),id);assert.equal(meta[id].fingerprint,fp,id+' – uruchom npm run stories:dates');}
 assert.equal(meta.domy.updated.slice(0,10),'2026-12-25');
 assert.notEqual(meta.domy.updated,meta.tychy.updated); // własna data każdej opowieści; która nowsza, zależy od ostatniej zmiany
});
test("the New Year changes the live comparison frames, not the editorial fingerprint",()=>{
 const story=catalogue(read,fs.readdirSync("docs")).find(s=>s.id==="dzieje");
 const base=revision(story,read,()=>""), years=[];
 for(const step of story.steps)for(const frame of step.k?.sym?.k||[]){
  if(["Granica dzisiejsza","I dla porównania Polska dzisiejsza","A dziś Wrocław, Szczecin i Olsztyn"].includes(frame[1])){
   years.push(frame[0]);frame[0]+=1;
  }
 }
 assert.equal(years.length,3); assert.ok(years.every(y=>y===new Date().getFullYear()));
 assert.equal(revision(story,read,()=>""),base);
 story.steps.find(s=>s.title==="Granica na Odrze sprzed tysiąca lat").k.sym.k[0][0]=989;
 assert.notEqual(revision(story,read,()=>""),base);
});
test('date sorting is global, handles equal dates and missing values, without modifying original editorial order',()=>{
 const src=read('opowiesci.js'),a=src.indexOf('  const storyDate ='),b=src.indexOf('  /* ---------- dane ---------- */');
 const context={window:win,esc:String};vm.runInNewContext(src.slice(a,b)+'\nwindow.sortByDate=sortByDate;window.dateHtml=dateHtml',context);
 const nowsze=['domy','tychy'].sort((a,b)=>Date.parse(meta[b].updated)-Date.parse(meta[a].updated));
 const input=[{id:'tychy',title:'Tychy'},{id:'missing',title:'Brak'},{id:'domy',title:'Domy'}];
 assert.deepEqual(Array.from(win.sortByDate(input),s=>s.id),[...nowsze,'missing']);
 assert.deepEqual(Array.from(win.sortByDate(input,'old'),s=>s.id),[...nowsze.slice().reverse(),'missing']);
 assert.equal(input[0].id,'tychy');assert.match(win.dateHtml(input[2]),/Aktualizacja: 25 grudnia 2026/);
 assert.equal(win.dateHtml(input[1]),'');
 assert.match(src,/\$\{dateHtml\(s\)\}/);assert.match(src,/\$\{dateHtml\(st\)\}/);
 assert.match(src,/sorted\.map\(s=>kafel/);assert.match(src,/plots\.op\.sort/);
});
test('local building camera includes whole true relocation, roof allowance, both screen orientations',()=>{
 const stories=catalogue(read,fs.readdirSync('docs')),domy=stories.find(s=>s.id==='domy');
 for(const step of domy.steps.slice(0,3)){
  const s=step.k.sym,b=cam.movingBuilding(s);assert.ok(b);
  for(const [x,y] of s.obrys){assert.ok(x>=b[0][0]&&x<=b[1][0]);assert.ok(y>=b[0][1]&&y<=b[1][1]);}
  for(const [width,height,pad] of [[393,690,{top:58,bottom:385,left:10,right:10}],[1280,800,{top:30,bottom:95,left:600,right:30}]]){
   const f=cam.pose(b,19.5,50,pad,width,height),old=cam.pose([[step.k.na[0]-.008,step.k.na[1]-.008],[step.k.na[0]+.008,step.k.na[1]+.008]],18.4,50,pad,width,height),close=cam.pose(b,19.5,50,pad,width,height,true);
   assert.ok(f.zoom>old.zoom+1,step.title);assert.ok(close.zoom>=f.zoom);assert.ok(f.zoom<=20);assert.equal(f.pitch,50);
  }
 }
 assert.equal(cam.movingBuilding({typ:'szlak'}),null);
});
test('3D close control does not modify story data or restart simulation and can restore normal framing',()=>{
 const src=read('opowiesci.js');
 assert.match(src,/if\(zoom && widok\)\{bliskiModel=!bliskiModel/);
 assert.match(src,/modelZwiniety=false;rozmiar\("pol"\)/);
 assert.match(src,/not\(\.op-zoom3d\)/);assert.match(src,/if \(!p\) \{ map\.fitBounds/);
 const flat=cam.pose([[19.17,51.078],[19.19,51.085]],16,56,{top:58,bottom:350,left:10,right:10},393,690);
 const close=cam.pose([[19.17,51.078],[19.19,51.085]],16,56,{top:58,bottom:350,left:10,right:10},393,690,true);
 assert.ok(close.zoom>flat.zoom+.5);
 const small=cam.pose([[19.17,51.078],[19.19,51.085]],16,56,{top:70,bottom:620,left:10,right:10},393,690);
 assert.ok(Number.isFinite(small.zoom));
});
test('the real gallery markup presents every story exactly once in chronological and thematic modes',()=>{
 const stories=catalogue(read,fs.readdirSync('docs')), src=read('opowiesci.js');
 const datePart=src.slice(src.indexOf('  const storyDate ='),src.indexOf('  /* ---------- dane ---------- */'));
 const cards=src.slice(src.indexOf('  const podpisOkladki ='),src.indexOf('  function usunPrzejscie()'))+src.slice(src.indexOf('  const kafel ='),src.indexOf('  function renderMenu()'));
 const groupStart=src.indexOf('  const GRUPY ='),groupEnd=src.indexOf('  const KOLEJ ='),groupFn=src.match(/  const grupa = s =>[^\n]+/)[0];
 const ctx={window:win,STORIES:stories,esc:String,pl:(n,a,b,c)=>n===1?a:c,ic:()=>'',SZCZ:'',commons:()=>'',postepy:()=>({}),dalej:()=>''};
 vm.runInNewContext(groupStart<0?'':src.slice(groupStart,groupEnd)+'\n'+groupFn+'\n'+datePart+'\nlet sortowanie="new";\n'+cards+'\nwindow.gallery=order=>{sortowanie=order;return menuHtml()};',ctx);
 for(const order of ['new','old','groups']){
  const html=win.gallery(order), ids=[...html.matchAll(/data-open-opowiesci="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,stories.length,order);assert.equal(new Set(ids).size,stories.length,order);
  assert.equal((html.match(/<time class="op-data"/g)||[]).length,stories.length,order);
  if(order!=='groups'){
   const actual=ids.slice(0,stories.filter(s=>!s.rec).length).map(id=>Date.parse(meta[id].updated));
   assert.ok(actual.every((t,i)=>!i||(order==='new'?t<=actual[i-1]:t>=actual[i-1])));
  }else assert.match(html,/Najlepsza opowieść/);
 }
});
