/* Jeden widok opowieści, wzorowany na prezentacji gminy: strzałki, gesty, kółko, klawiatura, odtwarzanie i kadr ze zdjęciami. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const docs=path.join(__dirname,'..','docs'),read=f=>fs.readFileSync(path.join(docs,f),'utf8').replace(/\r\n/g,'\n'),O=read('opowiesci.js');
const part=(a,b)=>{const i=O.indexOf(a),j=O.indexOf(b,i);assert.ok(i>=0&&j>i,a);return O.slice(i,j);};
function karta({tresc=300,okno=300,idx=1,kroki=5}={}){
 const ev={},kroczki=[],zdj=[],zegary=[];let teraz=1000;
 const klasy=()=>{const s=new Set();return{add:k=>s.add(k),remove:k=>s.delete(k),toggle(k,on){on?s.add(k):s.delete(k)},contains:k=>s.has(k)}};
 const sc={scrollTop:0,clientHeight:okno,scrollHeight:tresc,style:{},scrollBy({top}){this.scrollTop=Math.max(0,Math.min(tresc-okno,this.scrollTop+top))}},zas={classList:klasy(),style:{setProperty(){}}},gra={attrs:{},setAttribute(k,v){this.attrs[k]=v}};
 const kreska={animate:()=>({cancel(){}})};
 const card={dataset:{w:'pol'},classList:klasy(),addEventListener:(n,f)=>(ev[n]??=[]).push(f),getAttribute:()=>null,querySelector:q=>q==='.op-sc'?sc:q==='.op-zas'?zas:gra,querySelectorAll:()=>[{textContent:'x'.repeat(200)}]};
 const document={hidden:false,querySelector:()=>null,body:{classList:klasy()}},window={OPOWIESCI_KADR:{ile:()=>3,przesun:d=>zdj.push(d)}};
 const c=vm.createContext({window,document,localStorage:{getItem:()=>'1',setItem(){}},matchMedia:()=>({matches:true}),performance:{now:()=>teraz},Date:{now:()=>teraz},ic:n=>`<i ${n}>`,WASKO:{addEventListener(){}},ui:{card,pas:{children:[{firstChild:kreska}]}},story:{steps:Array(kroki).fill({})},idx,go:n=>{kroczki.push(n);c.idx=n;},render(){},dolTresci:()=>0,kreski:()=>[[0,kroki]],wKresce:()=>'0%',setTimeout:(f,ms)=>zegary.push([f,ms]),clearTimeout:id=>{if(id)zegary[id-1]=null}});
 vm.runInContext(part('  let gra = false, graT','  /* Karty miejsc, „Zobacz')+part('  let wjazd = 0;','  /* Telefon: karta ze zdjęciem')+part('  const PROG = 56;','  function shell()')+'\nwindow.t={gesty,kolko,klawisze,graj,stan:()=>gra};',c);
 const cel=(...pasuje)=>({closest:q=>pasuje.some(p=>q.split(',').includes(p))?{}:null});
 return{...window.t,card,sc,zas,kroczki,zdj,ctx:c,document,
  wyslij:(n,e)=>{const z={cancelable:true,target:cel(),preventDefault(){z.stop=true},stopPropagation(){},type:n,...e};for(const f of ev[n]||[])f(z);return z},cel,czekaj:ms=>{teraz+=ms},
  nastepny:()=>{const i=zegary.findLastIndex(Boolean);assert.ok(i>=0,'brak odliczania');const [f,ms]=zegary[i];zegary[i]=null;f();return ms},ile:()=>zegary.filter(Boolean).length};
}
const palec=(k,x1,y1,x2,y2,target)=>{const t=(clientX,clientY)=>({touches:[{clientX,clientY}],...(target?{target}:{})});k.wyslij('touchstart',t(x1,y1));k.czekaj(400);k.wyslij('touchmove',t((x1+x2)/2,(y1+y2)/2));const e=k.wyslij('touchmove',t(x2,y2));k.wyslij('touchend',{});return e};
test('jest jeden widok: bez trybu kinowego, a dawne odnośniki z kino=1 otwierają tę samą opowieść',()=>{
 assert.doesNotMatch(O,/op-film|setFilm|KINO_ZDJECIA/);assert.doesNotMatch(read('atlas-shell.css'),/op-film/);assert.ok(!fs.existsSync(path.join(docs,'kino-zdjecia.js')));
 assert.match(O,/searchParams\.delete\("kino"\)/);assert.match(O,/searchParams\.delete\("graj"\)/);assert.match(O,/get\("graj"\) === "1"/);
 for(const k of ['op-prev','op-gra','op-tam','op-mapa','op-next','op-wyj op-lista','op-wyj op-pelny'])assert.ok(O.includes(k),k);
 const side=read('side-modules.js'),v=side.match(/opowiesci-kadr\.js\?v=\d+/)[0];assert.ok(read('sw.js').includes('"'+v+'"'));assert.ok(side.indexOf(v)<side.indexOf('load("opowiesci.js?v='));
});
test('palec: w bok zmienia krok, krótkie dotknięcie nie, a przed pierwszym krokiem nic się nie dzieje',()=>{
 let k=karta();k.gesty(k.card);assert.ok(palec(k,300,600,100,610).stop);assert.deepEqual(k.kroczki,[2]);
 k=karta();k.gesty(k.card);palec(k,100,600,300,600);assert.deepEqual(k.kroczki,[0]);
 k=karta();k.gesty(k.card);palec(k,300,600,270,600);assert.deepEqual(k.kroczki,[]);
 k=karta({idx:0});k.gesty(k.card);palec(k,100,600,300,600);assert.deepEqual(k.kroczki,[]);
});
test('palec: w górę najpierw przewija długi tekst, krok zmienia dopiero od jego końca; przesunięcie zdjęcia zmienia zdjęcie',()=>{
 const k=karta({tresc:900});k.gesty(k.card);assert.ok(!palec(k,200,600,200,400).stop);assert.deepEqual(k.kroczki,[]);
 k.sc.scrollTop=600;palec(k,200,600,200,400);assert.deepEqual(k.kroczki,[2]);
 const z=karta();z.gesty(z.card);palec(z,300,300,100,300,z.cel('.ok-kadr'));assert.deepEqual(z.zdj,[1]);assert.deepEqual(z.kroczki,[]);
 palec(z,300,300,100,300,z.cel('.ok-min'));assert.deepEqual(z.kroczki,[]);
});
test('kółko i gładzik: najpierw tekst, od brzegu jeden ruch to jeden krok, ostatni krok nie wychodzi z opowieści',()=>{
 const k=karta({tresc:900});k.kolko(k.card);assert.ok(!k.wyslij('wheel',{deltaX:0,deltaY:100}).stop);assert.deepEqual(k.kroczki,[]);
 k.sc.scrollTop=600;k.czekaj(400);for(let i=0;i<12;i++){k.wyslij('wheel',{deltaX:0,deltaY:60});k.czekaj(16);}assert.deepEqual(k.kroczki,[2]);
 k.czekaj(400);k.wyslij('wheel',{deltaX:-120,deltaY:0});assert.deepEqual(k.kroczki,[2,1]);
 k.czekaj(400);assert.ok(!k.wyslij('wheel',{deltaX:0,deltaY:100,ctrlKey:true}).stop);
 const o=karta({idx:4});o.kolko(o.card);o.wyslij('wheel',{deltaX:0,deltaY:200});assert.deepEqual(o.kroczki,[]);
});
test('klawiatura: strzałki na boki zmieniają krok, w dół przewija tekst, spacja odtwarza, a pola i okna są nietknięte',()=>{
 const k=karta({tresc:360}),e=(key,o={})=>{const z={key,target:k.cel(),preventDefault(){z.stop=true},stopPropagation(){},...o};k.klawisze(z);return z};
 e('ArrowRight');assert.deepEqual(k.kroczki,[2]);e('ArrowLeft');assert.deepEqual(k.kroczki,[2,1]);
 assert.ok(e('ArrowDown').stop);assert.equal(k.sc.scrollTop,60);assert.equal(k.kroczki.length,2);e('ArrowDown');assert.deepEqual(k.kroczki,[2,1,2]);
 e(' ');assert.equal(k.stan(),true);e(' ');assert.equal(k.stan(),false);assert.ok(!e(' ',{target:k.cel('button')}).stop);
 assert.ok(!e('ArrowRight',{target:k.cel('input')}).stop);assert.ok(!e('ArrowRight',{altKey:true}).stop);k.document.querySelector=()=>({});assert.ok(!e('ArrowRight').stop);assert.equal(k.kroczki.length,3);
 k.document.querySelector=()=>null;k.ctx.idx=4;e('ArrowRight');assert.equal(k.kroczki.length,3);
});
test('strzałki po wyborze mapy, szybkie naciśnięcia, otwarty wybór i edytory',()=>{
 const k=karta(),e=(key,o={})=>{const z={key,target:k.cel(),preventDefault(){z.stop=true},stopPropagation(){},...o};k.klawisze(z);return z};
 k.ctx.ui.pk={dataset:{open:"0"}};
 e('ArrowRight',{target:k.cel('.plots-podklad-znak')});e('ArrowRight',{target:k.cel('.op-pk')});assert.deepEqual(k.kroczki,[2,3]);
 e('ArrowRight',{repeat:true});assert.deepEqual(k.kroczki,[2,3]);
 k.ctx.ui.pk.dataset.open="1";assert.ok(!e('ArrowLeft',{target:k.cel('.op-pk')}).stop);
 assert.ok(!e('ArrowLeft',{target:k.cel('[contenteditable=true]')}).stop);assert.ok(!e('ArrowLeft',{defaultPrevented:true}).stop);
 e('ArrowLeft',{target:k.cel('.maplibregl-canvas')});assert.deepEqual(k.kroczki,[2,3,2]);
 k.graj(true);e('ArrowRight');assert.equal(k.stan(),false);
});
test('odtwarzanie: czas zależy od tekstu, czeka na lektora i ukrytą kartę, kończy się na ostatnim kroku',()=>{
 const k=karta({idx:3});k.graj(true);assert.equal(k.stan(),true);assert.equal(k.nastepny(),(4500+48*200)/2);
 k.document.hidden=true;k.nastepny();assert.deepEqual(k.kroczki,[]);k.document.hidden=false;k.ctx.window.AsystentLektor={speaking:()=>true};assert.equal(k.nastepny(),700);assert.deepEqual(k.kroczki,[]);
 k.ctx.window.AsystentLektor.speaking=()=>false;k.nastepny();assert.deepEqual(k.kroczki,[4]);assert.equal(k.stan(),true);
 k.graj(false);assert.equal(k.ile(),0);const o=karta({idx:4});o.graj(true);assert.deepEqual(o.kroczki,[0]);
 assert.match(O,/map\.on\("dragstart", przerwij\)/);assert.match(O,/if \(punkty\.wKarcie\(e\)\) \{ przerwij\(\); return; \}/);assert.match(O,/if \(failed\) graj\(false\)/);
});
test('kadr: zdjęcia z autorem u góry karty, czytnik ekranu ich nie odczytuje co chwilę, bez ruchu nic się nie zmienia samo',()=>{
 const src=read('opowiesci-kadr.js'),window={},document={hidden:false,createElement:()=>({}),head:{append(){}},documentElement:{classList:{contains:()=>false}}};
 for(const [duzo,w] of [[true,960],[false,640]]){vm.runInNewContext(src,{window,document,matchMedia:()=>({matches:duzo})});assert.equal(window.OPOWIESCI_KADR.adres('https://x/a.jpg?width=500'),'https://x/a.jpg?width='+w);assert.equal(window.OPOWIESCI_KADR.adres('img/a.webp'),'img/a.webp');assert.equal(window.OPOWIESCI_KADR.ile(),0);assert.equal(window.OPOWIESCI_KADR.przesun(1),false);}
 assert.match(src,/figcaption"\)\.innerHTML = z\.pod/);assert.match(src,/im\.onclick = \(\) => \{ zatrzymaj\(\)/);assert.match(src,/L\.length < 2 \|\| spokoj\(\)/);assert.match(src,/"aria-live", "off"/);assert.doesNotMatch(src,/type="range"/);
 assert.match(O,/OPOWIESCI_KADR\.stop\(\)/);
});
