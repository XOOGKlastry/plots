// node tests/opowiesci-loty-browser.cjs : krok opowieści przy powolnym Geoportalu, na komputerze i telefonie 360×657. Odpowiedzi GUGiK są sztuczne, pliki strony z docs/.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const D=path.join(__dirname,'../docs/'),W=t=>new Promise(r=>setTimeout(r,t)),cors={'access-control-allow-origin':'*'};
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),q=Buffer.alloc(4);l.writeUInt32BE(d.length);q.writeUInt32BE(crc(b));return Buffer.concat([l,b,q])};
const png=(n,szary)=>{const h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;const px=Buffer.alloc((n+1)*n,szary);for(let y=0;y<n;y++)px[y*(n+1)]=0;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(px)),ch('IEND',Buffer.alloc(0))])};
const BIALY=png(512,255),KAFEL=png(256,150),DUZY=png(512,110),RAMKI=[2003,2009,2012,2015,2018,2021].map(y=>`<h3>warstwa: <b>Ramki</b></h3><table><tr><th>Godło</th><td>M-34</td></tr><tr><th>Czy wypełniony</th><td>TAK</td></tr><tr><th>Rok</th><td>${y}</td></tr><tr><th>Aktualność</th><td>${y}-05-05</td></tr></table>`).join('');
async function strona(b,telefon,opoznienie){
  const c=await b.newContext({serviceWorkers:'block',viewport:telefon?{width:360,height:657}:{width:1440,height:860},isMobile:telefon,hasTouch:telefon}),p=await c.newPage(),bledy=[],biale=[],zerwane=new Map();p.on('pageerror',e=>bledy.push(String(e)));
  await c.route('**/*',async r=>{const u=new URL(r.request().url()),q=u.searchParams;
    if(u.host==='mapy.geoportal.gov.pl'){const B=(q.get('BBOX')||'').split(',').map(Number),pusty=!!q.get('TIME')&&(B[2]-B[0])/q.get('WIDTH')>15;if(pusty)biale.push(u.search);await W(opoznienie);if(q.get('TIME')&&q.get('WIDTH')==='512'){const n=zerwane.get(u.search)||0;zerwane.set(u.search,n+1);if(!n&&zerwane.size%3===1)return r.abort('connectionclosed').catch(()=>{})} // co trzeci kafel lotu pada za pierwszym razem
      return r.fulfill(q.get('REQUEST')==='GetFeatureInfo'?{body:RAMKI,contentType:'text/html',headers:cors}:{body:pusty?BIALY:q.get('WIDTH')==='512'?DUZY:KAFEL,contentType:'image/png',headers:cors}).catch(()=>{})}
    if(u.host!=='xoogklastry.github.io')return /unpkg|jsdelivr|cdnjs|openfreemap|r2\.dev/.test(u.host)?r.continue():r.abort();
    let f=decodeURIComponent(u.pathname.slice(7))||'index.html';if(f.endsWith('/'))f+='index.html';return fs.existsSync(D+f)?r.fulfill({path:D+f}):r.fulfill({status:404,body:''})});
  await p.addInitScript(()=>{window.__C={};const f=()=>{const k=document.querySelector('.op-card .op-sc');if(k){if(k.querySelector('.op-loading')){__C.od??=performance.now();__C.do=0}else if(k.querySelector('.op-t'))__C.do||=performance.now()}requestAnimationFrame(f)};f()});
  const krok=async(id,n)=>{if(!p.url().includes('opowiesc='))await p.goto(`https://xoogklastry.github.io/plots/?opowiesc=${id}&krok=${n}`);else await p.evaluate(([id,n])=>{__C={};return Opowiesci.open(id,n-1)},[id,n]);await p.waitForFunction(()=>__C.do,null,{timeout:40000});return p.evaluate(()=>__C.do-__C.od)};
  const pasek=()=>p.evaluate(()=>({v:[...document.querySelectorAll('.op-pk [data-op-v]')].map(b=>b.dataset.opV),on:document.querySelector('.op-pk [aria-pressed=true]')?.dataset.opV}));
  const karta=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('.op-card,.op-card .op-sc>*,.op-card .op-mjs,.op-card .op-nav,.op-card button')].map(e=>{const r=e.getBoundingClientRect();return [e.className||e.tagName,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})));
  const loty=()=>p.waitForFunction(()=>document.querySelector('.op-pk [data-op-v^="orto:"]'),null,{timeout:20000});
  return {p,bledy,biale,zerwane,krok,pasek,karta,loty,koniec:()=>c.close()};
}
const probuj=(b,telefon)=>{
  const co=telefon?'telefon':'komputer',powoli=async()=>{ // odpowiedź po 6 s: tekst od razu, podkład startowy zostaje, loty dochodzą do listy
    const s=await strona(b,telefon,3000);for(const [id,n] of [['widoki',5],['czarne',2]]){const t=await s.krok(id,n);assert.ok(t<1000,`${co} ${id} ${n}: tekst po ${Math.round(t)} ms`);const a=await s.pasek();assert.ok(!a.v.some(v=>v.startsWith('orto:')));await W(1800);const k=await s.karta();await s.loty();await W(300);const z=await s.pasek();
      assert.equal(z.on,a.on,'spóźnione loty nie zmieniają podkładu');assert.equal(z.v.filter(v=>v.startsWith('orto:')).length,3);assert.deepEqual(z.v.filter(v=>!v.startsWith('orto:')),a.v);assert.equal(await s.karta(),k,'karta stoi')}
    assert.deepEqual(s.bledy,[]);await s.koniec()};
  const wCzasie=async()=>{ // odpowiedź po 3 s: lot zostaje podkładem startowym, chyba że czytelnik już coś wybrał
    const s=await strona(b,telefon,1500);await s.krok('czarne',2);await W(2000);const k=await s.karta();await s.loty();await W(400);assert.equal((await s.pasek()).on,'orto:2012',co);assert.equal(await s.karta(),k,'karta stoi przy zmianie podkładu');assert.match(await s.p.locator('.op-sc>.op-src').innerText(),/GUGiK\.$/);
    await s.krok('neony',2);if(telefon){await s.p.locator('.plots-podklad-znak').click();await s.loty();await W(300);assert.equal(await s.p.locator('.op-pk').getAttribute('data-open'),'1','lista zostaje otwarta');assert.equal((await s.pasek()).on,'orto');await s.p.locator('.op-pk [data-op-v="mapa"]').click()}
    else{await s.p.locator('.op-pk [data-op-v="mapa"]').click();await s.p.mouse.move(900,300);await s.loty();await W(400)}
    await s.p.waitForFunction(()=>__C.do);await W(500);const z=await s.pasek();assert.equal(z.on,'mapa','wybór czytelnika zostaje');assert.equal(z.v.filter(v=>v.startsWith('orto:')).length,3);
    await s.krok('gieldy',10);await W(300);if(telefon)await s.p.touchscreen.tap(180,200);else{await s.p.mouse.move(900,300);await s.p.mouse.wheel(0,-300)}await s.loty();await W(400);assert.equal((await s.pasek()).on,'orto',co+': po ruszeniu mapy podkład zostaje');
    assert.deepEqual(s.bledy,[]);await s.koniec()};
  const skala=async()=>{ // usługa przy 19 m na piksel oddaje biały obraz: o takie kafle nie pytamy, a szeroki kadr zostaje przy swojej mapie
    const s=await strona(b,telefon,300);await s.krok('widoki',5);await s.loty();await W(2500);assert.equal((await s.pasek()).on,'mapa',co+': szeroki kadr');if(telefon)await s.p.locator('.plots-podklad-znak').click();await s.p.locator('.op-pk [data-op-v^="orto:"]').last().click();await s.p.waitForFunction(()=>__C.do);await W(3500);
    const z=await s.p.evaluate(()=>[PLOTS.map.getZoom(),PLOTS.map.getLayoutProperty('op-stara','visibility'),PLOTS.map.getSource('op-stara').minzoom]);assert.ok(z[0]>=12.5&&z[1]==='visible',co+': '+z);assert.match((await s.pasek()).on,/^orto:/);
    if(!telefon)await s.p.mouse.move(900,300); // kursor nad paskiem znaczy, że czytelnik właśnie wybiera
    for(const [id,n] of [['czarne',2],['dubidze',56]]){await s.krok(id,n);await s.loty();await W(3500);assert.match((await s.pasek()).on,/^orto:/,co+' '+id);const y=await s.p.evaluate(()=>PLOTS.map.getZoom());assert.ok(y>=12.5,`${co} ${id} ${n}: zoom ${y}`);await s.p.waitForFunction(()=>{const T=Object.values(PLOTS.map.style.sourceCaches['op-stara']._tiles);return T.length&&T.every(t=>t.state==='loaded')},null,{timeout:8000}).catch(()=>assert.fail(co+' '+id+': dziura w locie'))}
    assert.ok([...s.zerwane.values()].some(n=>n===2));assert.ok([...s.zerwane.values()].every(n=>n<=2));
    assert.deepEqual(s.biale,[],co+': pytanie o biały kafel');assert.deepEqual(s.bledy,[]);await s.koniec()};
  return {powoli,reszta:()=>Promise.all([wCzasie(),skala()]).then(()=>console.log(co,'w porządku'))};
};
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']});try{const P=[probuj(b,false),probuj(b,true)];await Promise.all(P.map(x=>x.powoli()));await Promise.all(P.map(x=>x.reszta()))}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
