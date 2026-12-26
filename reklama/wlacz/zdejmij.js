// Ekrany do scen „włącz to u siebie”: prawdziwy atlas przed dotknięciem i po nim.
// node reklama/wlacz/zdejmij.js <adres atlasu> [film…]   → <film>-1.webp, <film>-2.webp i miejsca.json (gdzie dotknąć)
// Serwer musi obsługiwać Range (kafle pmtiles). ATLAS_TRASY=<moduł z route(page)> podstawia biblioteki, gdy sieć nie ma dostępu do unpkg
const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),{execFileSync}=require("child_process");
const [adres,...tylko]=process.argv.slice(2),T=process.env.ATLAS_TRASY&&require(process.env.ATLAS_TRASY),PL=[[14,48.9],[24.3,54.95]];
const W={// film: rodzaj, co kliknąć
 herby:["warstwa","x-herby"],nazwy:["warstwa","x-dawne-nazwy"],dzien:["warstwa","x-slonce"],drogi:["warstwa","x-numery"],przejazdy:["warstwa","x-przejazdy"],
 lidar:["opowiesc","lidar"],"tysiac-lat":["opowiesc","dzieje"],zabory:["opowiesc","zabory"],hexy:["prezentacja"],asystent:["asystent"],analiza:["zmierz"],wstep:["warstwy"]};
const pl=path.join(__dirname,"miejsca.json");
(async()=>{const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),M={};
 const film=async n=>{const [r,id]=W[n],p=await b.newPage({viewport:{width:390,height:760},deviceScaleFactor:3});if(T)await T.route(p);await p.addInitScript(()=>localStorage.setItem("mp.wstep","1"));
  const zd=async k=>{const f=path.join(__dirname,`${n}-${k}.png`);await p.screenshot({path:f});execFileSync("ffmpeg",["-v","error","-y","-i",f,"-quality","86",f.replace(".png",".webp")]);fs.unlinkSync(f)};
  const wez=async l=>{const q=await l.boundingBox();M[n]=[q.x,q.y,q.width,q.height].map(Math.round)},cz=t=>p.waitForTimeout(t);
  await p.goto(adres+(r==="prezentacja"?"?gmina=1465011":""),{waitUntil:"domcontentloaded"});await cz(r==="prezentacja"?14000:9000);
  const kraj=()=>p.evaluate(B=>window.PLOTS.map.fitBounds(B,{padding:{top:140,bottom:210,left:6,right:6},duration:0}),PL);
  if(r==="warstwa"){await p.getByRole("button",{name:/Warstwy/}).first().click();await cz(1200);await p.evaluate(id=>{const i=document.getElementById(id);for(let e=i;e;e=e.parentElement)if(e.tagName==="DETAILS")e.open=true;i.closest("label").scrollIntoView({block:"center"})},id);await cz(1500);
   const l=p.locator(`label:has(#${id})`);await wez(l);await zd(1);await p.evaluate(id=>document.getElementById(id).click(),id);await cz(1500);const wl={herby:"?herby=1",nazwy:"?nazwy=1"}[n];if(wl){/* te dwie mają własny tryb na cały ekran */await p.goto("about:blank");await p.goto(adres+wl,{waitUntil:"domcontentloaded"});await cz(14000);if(n==="herby"){await p.evaluate(()=>window.PLOTS.map.fitBounds([[14,48.9],[24.3,54.95]],{padding:{top:4,bottom:425,left:20,right:20},duration:0}));await cz(5000)}}else{await p.keyboard.press("Escape");await cz(300);await kraj();await cz(10000)}await zd(2)}
  if(r==="opowiesc"){await p.locator('nav button[data-t="opowiesci"]').click();await cz(3500);const l=p.locator(`[data-open-opowiesci="${id}"]:visible`).first();await l.evaluate(e=>e.scrollIntoView({block:"center"}));await cz(2500);await wez(l);await zd(1);await l.evaluate(e=>e.click());await cz(11000);if(n==="lidar"){for(let i=0;i<5;i++){await p.keyboard.press("ArrowRight");await cz(1500)}await cz(9000);if(process.env.PODGLAD)for(let i=0;i<4;i++){await p.screenshot({path:process.env.PODGLAD+i+".png"});await cz(3000)}}await zd(2)}
  if(r==="prezentacja"){const l=p.locator("[data-open-prezentacja]:visible").first();await l.evaluate(e=>e.scrollIntoView({block:"center"}));await cz(1200);await wez(l);await zd(1);await l.evaluate(e=>e.click());await cz(6000);await p.getByRole("button",{name:"Zaczynamy"}).click();await cz(9000);if(await p.evaluate(()=>window.Prezentacja.goKey("ludzie"))<0)throw Error("brak sceny Ludzie: "+await p.evaluate(()=>window.Prezentacja.state().scenes.join()));await cz(5000);await zd(2)}
  if(r==="asystent"){const l=p.locator("#mpKamerdyner .mk-ball");await wez(l);await zd(1);await l.evaluate(e=>e.click());await cz(1200);await zd(2)}
  if(r==="zmierz"||r==="warstwy"){const l=p.getByRole("button",{name:r==="zmierz"?/Zmierz/:/Warstwy/}).first();await wez(l);await zd(1);await l.click();await cz(1800);await zd(2)}
  await p.close()};
 const L=tylko.length?tylko:Object.keys(W);await Promise.all(L.map(n=>film(n).catch(e=>console.log("BŁĄD",n,e.message.slice(0,200)))));
 fs.writeFileSync(pl,JSON.stringify({...(fs.existsSync(pl)?JSON.parse(fs.readFileSync(pl)):{}),...M}));console.log(M);await b.close()})();
