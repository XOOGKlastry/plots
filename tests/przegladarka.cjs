/* Wspólny start testów przeglądarkowych: własny serwer plików z docs/ na wolnym porcie i przeglądarka. Nic nie trzeba włączać ręcznie.
   Zmienne: TEST_URL (gotowy serwer), BROWSER_CHANNEL (domyślnie msedge), PLAYWRIGHT_MODULE_PATH, TEST_OUTPUT (folder zrzutów; bez niej katalog tymczasowy). */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const DOCS=path.join(__dirname,'../docs'),T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',json:'application/json',geojson:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2'};
const OUT=process.env.TEST_OUTPUT||path.join(os.tmpdir(),'plots-testy');
function serwer(){return new Promise(ok=>{const s=http.createServer((q,r)=>{
  let f;try{f=path.join(DOCS,decodeURIComponent(new URL(q.url,'http://x').pathname));}catch{r.writeHead(400);return r.end();}
  if(f!==DOCS&&!f.startsWith(DOCS+path.sep)){r.writeHead(403);return r.end();}
  try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');}catch{/* brak pliku: 404 niżej */}
  fs.stat(f,(e,st)=>{if(e){r.writeHead(404);return r.end();}const h={'content-type':T[f.split('.').pop()]||'application/octet-stream','accept-ranges':'bytes'},m=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');
    const a=m?+m[1]:0,z=m&&m[2]?Math.min(+m[2],st.size-1):st.size-1;if(m)h['content-range']=`bytes ${a}-${z}/${st.size}`;h['content-length']=st.size?z-a+1:0;r.writeHead(m?206:200,h);if(!st.size)return r.end();
    fs.createReadStream(f,{start:a,end:z}).on('error',()=>r.destroy()).pipe(r);});
 }).listen(0,'127.0.0.1',()=>ok(s));});}
/* Bilet kodu dziennego jest atrapą: istnieje tylko w tej przeglądarce, a odpowiedzi serwera działek podstawia sam test. */
const bilet=()=>localStorage.setItem('mp.dzialki',JSON.stringify({t:'TEST-ATRAPA',do:Math.floor(Date.now()/1000)+3600}));
/* Moduł Odległości jest wyłączony na stronie od 24.12.2026, ale jego pliki zostały w docs/. Testy dołączają go same, żeby dało się go kiedyś przywrócić.
   Czasów dojścia do budynków (data/otoczenie/d) już nie publikujemy, więc są sztuczne: kolejne kody 0–255. */
const zOdleglosciami=async context=>{const ile=require('../docs/data/surroundings.json').tiles;
 await context.route(u=>/\/data\/otoczenie\/d\/[^/]+\/\d+_\d+\.bin$/.test(u.pathname),r=>{const n=ile[/(\d+_\d+)\.bin/.exec(r.request().url())[1]]||0;return r.fulfill({contentType:'application/octet-stream',body:Buffer.from(Uint8Array.from({length:n},(_,i)=>i%256))});});
 await context.route(u=>u.hostname==='127.0.0.1'&&u.pathname==='/',async r=>{const x=await r.fetch(),t=await x.text();await r.fulfill({response:x,body:t.replace('</body>','<script defer src="address-access.js"></script><script defer src="distance-module.js"></script></body>')});});};
/* test(async ({base,browser,strona,zrzut}) => …): strona(opcje kontekstu, {kod, odleglosci}) daje {page,context,errors} z pominiętym ekranem powitalnym */
module.exports=async function(test){
 fs.mkdirSync(OUT,{recursive:true});const s=process.env.TEST_URL?null:await serwer(),base=process.env.TEST_URL||'http://127.0.0.1:'+s.address().port;let browser,wynik=0;
 try{browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:process.platform==='win32'?['--use-angle=d3d11']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const strona=async(o={},{kod=false,odleglosci=false}={})=>{const context=await browser.newContext(o);await context.route(u=>u.pathname.startsWith('/api/')&&!/(^|\.)stat\.gov\.pl$/.test(u.hostname),r=>r.fulfill({status:404,json:{}})); // nasz serwer: tylko odpowiedzi podstawione w teście
   await context.route(u=>/^\/tiles\/.*\.pbf$/.test(u.pathname),r=>r.fulfill({status:200,contentType:'application/x-protobuf',body:Buffer.alloc(0)})); // granice działek: puste kafle, żeby atrapa biletu nie szła do serwera
   await context.addInitScript(()=>localStorage.setItem('mp.wstep','1'));if(kod)await context.addInitScript(bilet);if(odleglosci)await zOdleglosciami(context);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));return {context,page,errors};};
  await test({base,browser,strona,zrzut:n=>path.join(OUT,n)});
 }catch(e){console.error(e);wynik=1;}finally{await browser?.close();s?.closeAllConnections?.();s?.close();}
 process.exit(wynik);
};
