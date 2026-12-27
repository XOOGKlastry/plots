// Zasoby filmów o grze: plansza z przykładowym postępem i prawdziwe karty gmin.
// node reklama/gra-zasoby/zdejmij.js <adres gry lokalnie, np. http://127.0.0.1:8766/>
const {chromium}=require("playwright"),fs=require("fs"),{execFileSync}=require("child_process"),D=__dirname+"/";
const KARTY=["Zakopane","Hel","Kołobrzeg","Sopot","Krynica Morska","Wieliczka","Kazimierz Dolny","Karpacz"];
const webp=(p,q=86)=>{execFileSync("ffmpeg",["-v","error","-y","-i",p,"-quality",""+q,p.replace(".png",".webp")]);fs.unlinkSync(p)};
(async()=>{const b=await chromium.launch(),adres=process.argv[2];
 const otworz=async(u,st)=>{const p=await b.newPage({viewport:{width:390,height:760},deviceScaleFactor:2.5});await p.route(/supabase\.co/,r=>r.abort());await p.addInitScript(s=>{for(const k in s)localStorage.setItem(k,s[k])},st||{});await p.goto(adres+u,{waitUntil:"domcontentloaded"});await p.waitForTimeout(5000);return p};
 const plansza=async()=>{const gw={},wynik={};for(let i=0;i<16;i++){gw[i]=i%5===3?2:3;wynik[i]=90}const p=await otworz("index.html",{"saga-v1":JSON.stringify({gw,wynik}),"tm-od":"?"});
  await p.evaluate(()=>{document.querySelectorAll("#wstep,.ws-tlo,dialog").forEach(e=>e.remove());const m=document.querySelector(".mapa");m.scrollTop=m.scrollHeight});await p.waitForTimeout(500);
  const h=await p.evaluate(()=>{const m=document.querySelector(".mapa"),b=m.getBoundingClientRect();return{t:b.top,h:b.height,s:m.scrollHeight}});console.log(h);
  for(let i=0;i<5;i++){await p.evaluate(y=>{document.querySelector(".mapa").scrollTop=y},h.s-(i+1)*h.h);await p.waitForTimeout(1500);await p.screenshot({path:D+`plansza-${i}.png`,clip:{x:0,y:h.t,width:390,height:h.h}})}
  await p.close()};
 const karty=async()=>{const p=await otworz("karty.html");const l=await p.evaluate(async N=>{await Karty.zaladuj();try{await Karty.geometrie()}catch{}Karty.styl();const w=document.createElement("div");w.id="zz";w.style.cssText="position:fixed;inset:0;z-index:99999;background:#7DB36B;padding:20px";document.body.append(w);return N.map(n=>{const g=Karty.gminaPoNazwie(n);return g&&[n,g.n,g.k,g.ovr]})},KARTY);console.log(JSON.stringify(l));
  for(let i=0;i<l.length;i++){if(!l[i])continue;await p.evaluate(k=>{const w=document.getElementById("zz");w.innerHTML=Karty.karta(Karty.dane().PO_K[k],{tryb:"pelna"});Karty.podepnijMapy(w)},l[i][2]);await p.waitForTimeout(2500);const e=p.locator("#zz>*").first();await e.screenshot({path:D+`karty/${i}.png`,omitBackground:true});webp(D+`karty/${i}.png`)}await p.close()};
 await Promise.all([plansza().catch(e=>console.log("P",e.message)),karty().catch(e=>console.log("K",e.message))]);await b.close()})();
