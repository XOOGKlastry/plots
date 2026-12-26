/* Polski Atlas: selected-place discoveries. No data until the reader asks. */
(function(root){
  "use strict";
  const RADIUS = 10, LIMIT = 9, ZOOM = 16, SIZE = 256;
  const RAD = Math.PI / 180;
  const SOURCES = Object.freeze([
    {id:"pomniki", label:"Pomniki historii i UNESCO", source:"NID", category:"heritage", icon:"bank"},
    {id:"zamki", label:"Zamki, pałace i dwory", source:"NID, Wikidata, Wikipedia, OpenStreetMap", category:"heritage", icon:"castle-turret"},
    {id:"grodziska", label:"Grodziska i kurhany", source:"OpenStreetMap (ODbL)", category:"heritage", icon:"mountains"},
    {id:"bud-rekordy", label:"Rekordy budynków", source:"GUGiK BDOT10k · obliczenia Atlasu", category:"record", icon:"buildings"}
  ]);
  function valid(p){return Number.isFinite(p?.lon)&&Number.isFinite(p?.lat)&&Math.abs(p.lat)<=85&&Math.abs(p.lon)<180;}
  function distance(a,b){
    const dLat=(b.lat-a.lat)*RAD, dLon=(b.lon-a.lon)*RAD;
    const q=Math.sin(dLat/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(dLon/2)**2;
    return 12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,q))));
  }
  const plain=s=>String(s||"").toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  const fmt=(n,d=0)=>Number(n).toLocaleString("pl-PL",{maximumFractionDigits:d});
  const fmtDist=n=>n<1?`${Math.round(n*1000/10)*10} m`:`${fmt(n,1)} km`;
  const recordLabel={A:"Powierzchnia zabudowy",N:"Liczba kondygnacji",L:"Długość",B:"Długość bloku",G:"Największy budynek gminy"};
  function item(s,f){
    if(f?.geometry?.type!=="Point")return null;
    const [lon,lat]=f.geometry.coordinates||[], p=f.properties||{};
    if(!valid({lon,lat}))return null;
    let title=p.n, sub="";
    if(s.id==="pomniki")sub=p.k==="un"?"UNESCO":"Pomnik historii";
    else if(s.id==="zamki"){
      if(p.s==="n")return null; // nie sugeruj, że nieistniejący zabytek można odwiedzić
      sub=({p:"Pałac",d:"Dwór"}[p.t]||"Zamek"); // typ z bazy; nie powtarzaj niezweryfikowanego stanu zachowania
    }else if(s.id==="grodziska")sub=({g:"Grodzisko",k:"Kurhan, megalit lub cmentarzysko"}[p.k]||"Stanowisko archeologiczne");
    else if(s.id==="bud-rekordy"){
      if(!recordLabel[p.k]||!Number.isFinite(p.v)||p.v<=0)return null;
      title=p.nz||p.f; sub=`${recordLabel[p.k]} · ${fmt(p.v,p.k==="N"?0:1)} ${{N:"kond.",L:"m",B:"m"}[p.k]||"m²"}`;
    }
    if(typeof title!=="string"||!title.trim())return null;
    return {title:title.trim(),sub,lon,lat,id:s.id,icon:s.icon,source:s.source,category:s.category,city:p.m||null,designation:p.k};
  }
  function nearby(place,datasets,radius=RADIUS){
    if(!valid(place)||!Number.isFinite(radius)||radius<=0||radius>20)return [];
    const all=[];
    for(const s of SOURCES){
      for(const f of datasets[s.id]?.features||[]){
        const q=item(s,f); if(!q)continue;
        q.d=distance(place,q); if(q.d<=radius)all.push(q);
      }
    }
    // Prefer official NID point over other datasets representing the same object.
    const order=id=>SOURCES.findIndex(s=>s.id===id);
    all.sort((a,b)=>order(a.id)-order(b.id)||(a.id==="pomniki"?Number(b.designation==="un")-Number(a.designation==="un"):0)||(a.id==="bud-rekordy"?Number(a.designation==="G")-Number(b.designation==="G"):0)||a.d-b.d||a.title.localeCompare(b.title,"pl"));
    const distinct=[];
    for(const q of all){
      const same=distinct.some(a=>{
        const d=distance(a,q); if(d<.015)return true;
        if(d<=.5&&a.id==="pomniki"&&q.id==="pomniki"&&a.city&&a.city===q.city&&a.designation!==q.designation&&plain(a.title).includes("historycz")&&plain(q.title).includes("historycz"))return true;
        if(d>.15)return false;
        const n=plain(a.title),m=plain(q.title);
        return n===m||(n.length>=8&&m.length>=8&&(n.includes(m)||m.includes(n)));
      });
      if(!same)distinct.push(q);
    }
    distinct.sort((a,b)=>a.d-b.d||order(a.id)-order(b.id)||a.title.localeCompare(b.title,"pl"));
    // Reserve room for both heritage and records, rather than burying one category.
    const chosen=distinct.slice(0,LIMIT);
    for(const cat of ["heritage","record"]){const q=distinct.find(a=>a.category===cat); if(q&&!chosen.some(a=>a.category===cat))chosen[chosen.length-1]=q;}
    return chosen.sort((a,b)=>a.d-b.d||order(a.id)-order(b.id));
  }
  // Two images refer to precisely the same Web Mercator tile. A blank image, a significant
  // transparent area, an empty area around the selected pixel, or identical images cannot form a pair.
  function imageStats(data,t){
    if(!data||data.length!==SIZE*SIZE*4||!t||!Number.isInteger(t.i)||!Number.isInteger(t.j)||t.i<0||t.i>=SIZE||t.j<0||t.j>=SIZE)return null;
    let opaque=0,n=0,lo=255,hi=0,sum=0,ss=0;
    for(let y=0;y<SIZE;y+=3)for(let x=0;x<SIZE;x+=3){
      const k=(y*SIZE+x)*4; n++;if(data[k+3]<250)continue;
      opaque++;const v=(3*data[k]+6*data[k+1]+data[k+2])/10;lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;ss+=v*v;
    }
    let central=true;for(let y=Math.max(0,t.j-10);y<=Math.min(SIZE-1,t.j+10);y++)for(let x=Math.max(0,t.i-10);x<=Math.min(SIZE-1,t.i+10);x++)if(data[(y*SIZE+x)*4+3]<250)central=false;
    const sd=opaque?Math.sqrt(Math.max(0,ss/opaque-(sum/opaque)**2)):0;
    return {coverage:opaque/n,central,sd,valid:central&&opaque/n>=.98&&hi-lo>=18&&sd>=4};
  }
  function distinctImages(a,b){
    if(a?.length!==SIZE*SIZE*4||b?.length!==a.length)return false;
    let sum=0,n=0;for(let k=0;k<a.length;k+=4*7){if(a[k+3]<250||b[k+3]<250)continue;sum+=Math.abs((a[k]*3+a[k+1]*6+a[k+2])-(b[k]*3+b[k+1]*6+b[k+2]))/10;n++;}
    return n>0&&sum/n>=5;
  }
  // Earliest confirmed frame metadata first. Limit archive retrieval to three candidates.
  function archiveCandidates(years){return [...new Set((years||[]).filter(y=>Number.isInteger(y)&&y>=1900&&y<=new Date().getUTCFullYear()))].sort((a,b)=>a-b).slice(0,3);}
  const api={nearby,imageStats,distinctImages,archiveCandidates,distance,valid,SOURCES};
  if(typeof module==="object"&&module.exports){module.exports=api;return;}
  if(!root?.PLOTS||!root.PLOTS_PLANNING?.loadInto)return;
  const app=root.PLOTS, esc=app.esc, ic=n=>root.Icons?.svg(n)||"";
  let revision=0, controller=null;
  async function picture(url,t,signal){
    const timeout=AbortSignal.timeout(9000),combined=AbortSignal.any([signal,timeout]);
    const r=await fetch(url,{signal:combined});
    if(!r.ok||!/^image\//i.test(r.headers.get("content-type")||""))throw Error("Brak obrazu GUGiK");
    const bm=await createImageBitmap(await r.blob());
    try{
      if(bm.width!==SIZE||bm.height!==SIZE)throw Error("Nieprawidłowy wymiar kafla");
      const c=document.createElement("canvas");c.width=c.height=SIZE;
      const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(bm,0,0);
      const data=ctx.getImageData(0,0,SIZE,SIZE).data;
      if(!imageStats(data,t)?.valid)throw Error("Niepełny lub pusty obraz");
      return {data,url:c.toDataURL("image/png")};
    }finally{bm.close();}
  }
  function safePicture(img){return /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img);}
  async function history(place,box,signal,alive){
    const O=root.PLOTS_ORTOFOTO_ROCZNIK;
    if(!O?.years||!O.tile||!O.wmts||!O.archive){box.textContent="Brak usługi zdjęć lotniczych.";return;}
    const point={lng:place.lon,lat:place.lat,z:ZOOM},t=O.tile(point);
    if(!t){box.textContent="Brak danych zdjęciowych dla tego punktu.";return;}
    try{
      const years=archiveCandidates(await O.years(point,ZOOM,{signal}));
      if(!alive())return;
      if(!years.length)throw Error("Nie udało się potwierdzić arkuszy archiwalnych w tym miejscu.");
      const now=await picture(O.wmts(t,false),t,signal); let before=null,year=null;
      for(const y of years){
        if(!alive())return;
        // Metadata confirms a frame for this year; archive images can alias another year.
        try{const img=await picture(O.archive(t,y),t,signal);if(distinctImages(img.data,now.data)){before=img;year=y;break;}}catch(e){if(signal.aborted)return;}
      }
      if(!alive())return;
      if(!before||!safePicture(before.url)||!safePicture(now.url))throw Error("Brak dwóch różnych, czytelnych obrazów z pełnym pokryciem tej samej ramki.");
      box.innerHTML=`<div class="pd-compare"><div class="pd-caption"><span>Archiwum · zapytanie ${year}</span><span>Aktualna warstwa</span></div><div class="pd-frame"><img src="${now.url}" width="256" height="256" alt="Aktualna warstwa zdjęć lotniczych"><img class="pd-before" src="${before.url}" width="256" height="256" alt="Archiwalna warstwa zdjęć lotniczych"><span class="pd-divider" aria-hidden="true"></span><span class="pd-pin" style="left:${(t.i+.5)/SIZE*100}%;top:${(t.j+.5)/SIZE*100}%" aria-label="Wybrany punkt"></span></div><label class="pd-slide">Porównaj ten sam kadr <input type="range" min="0" max="100" value="50" step="1" aria-label="Udział zdjęcia archiwalnego"></label><p class="pd-note">Źródło: GUGiK, Geoportal. Metadane potwierdzają arkusz z ${year} r. i pokrycie punktu. Są to obrazy z usługi archiwalnej i aktualnej; rocznika pikseli nie można jednoznacznie ustalić. Różnice barw i sezonu nie dowodzą zmiany terenu.</p></div>`;
      const frame=box.querySelector(".pd-frame"),input=box.querySelector("input");input.addEventListener("input",()=>frame.style.setProperty("--pd-swipe",`${+input.value}%`));
    }catch(e){if(alive())box.innerHTML=`<p class="pd-note" role="status">${esc(e.message||"Nie udało się wczytać zdjęć.")}</p><p class="pd-note">Nie pokazujemy zastępczych ani niepotwierdzonych roczników.</p>`;}
  }
  function within(promise,ms=12000){
    let timer;return Promise.race([promise,new Promise((_,no)=>{timer=setTimeout(()=>no(Error("Czas oczekiwania na dane minął")),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function discover(place,box,alive){
    const E=root.ExtraLayers, OM=root.OpowiesciMiejsca;
    const tasks=SOURCES.map(s=>within(Promise.resolve().then(()=>E?.data(s.id))));
    const storiesPromise=within(Promise.resolve().then(()=>OM?.punkt(place.lon,place.lat,RADIUS)));
    const [results,story]=await Promise.all([Promise.allSettled(tasks),storiesPromise.then(value=>({value}),()=>({failed:true}))]);
    if(!alive())return;
    const data={},missing=[];results.forEach((v,i)=>{if(v.status==="fulfilled"&&Array.isArray(v.value?.features))data[SOURCES[i].id]=v.value;else missing.push(SOURCES[i].label);});
    const list=nearby(place,data);
    box.innerHTML=`<p class="pd-note">W promieniu ${RADIUS} km od wybranego punktu, odległości w linii prostej.</p>${list.length?`<div class="pd-list">${list.map((q,i)=>`<button type="button" class="pd-item" data-pd-map="${i}"><span class="pd-icon" aria-hidden="true">${ic(q.icon)}</span><span class="pd-body"><strong>${esc(q.title)}</strong><small>${esc(q.sub)}</small><small class="pd-credit">${esc(q.source)}</small></span><span class="pd-distance">${fmtDist(q.d)}<small>Mapa ${ic("caret-right")}</small></span></button>`).join("")}</div>`:`<p class="pd-note">Nie znaleziono obiektów w dostępnych zbiorach w tym promieniu.</p>`}<section class="pd-stories"></section>${missing.length?`<p class="pd-note" role="status">Niedostępne zbiory: ${esc(missing.join(", "))}.</p>`:""}<p class="pd-note">Położenia i wybór obiektów zgodne z istniejącymi warstwami Atlasu, nie jest to pełny rejestr ani informacja o dostępności do zwiedzania.</p>`;
    box.querySelectorAll("[data-pd-map]").forEach(b=>b.onclick=()=>{
      const q=list[+b.dataset.pdMap];if(!q||!alive())return;
      app.clearPlace?.();E?.show(q.id);app.markPoint([q.lon,q.lat]);app.framePoint(q.lon,q.lat,16);app.toast?.(q.title);
    });
    const slot=box.querySelector(".pd-stories");
    if(Array.isArray(story.value)&&story.value.length&&OM?.wstaw)OM.wstaw(slot,story.value.slice(0,6),"W tej okolicy w opowieściach",3);
    else if(story.failed||!OM)slot.textContent="Opowieści są chwilowo niedostępne.";
  }
  function makeSection(sec,title,icon,button,descr,onLoad){
    const d=document.createElement("details");d.className="place-section pd-section";
    d.innerHTML=`<summary>${ic(icon)}${esc(title)}</summary><div class="pd-content"><p class="pd-note">${esc(descr)}</p><button class="pd-action" type="button">${ic(icon)}${esc(button)}</button><div class="pd-result" aria-live="polite"></div></div>`;
    sec.insertAdjacentElement("afterend",d);const btn=d.querySelector(".pd-action"),box=d.querySelector(".pd-result");
    btn.addEventListener("click",async()=>{if(btn.disabled)return;btn.disabled=true;box.innerHTML='<p class="pd-note" role="status">Sprawdzam dostępne dane…</p>';try{await onLoad(box,d);}catch(e){if(d.isConnected)box.textContent="Nie udało się wczytać danych. Spróbuj ponownie.";}finally{btn.disabled=false;btn.textContent="Sprawdź ponownie";}});
    return d;
  }
  function mount(place,plan){
    controller?.abort();controller=new AbortController();const signal=controller.signal,n=++revision;
    const sec=plan?.closest?.("details");if(!sec?.isConnected||!valid(place))return;
    const area=sec.parentElement;area.querySelectorAll(":scope > .pd-section").forEach(x=>x.remove());
    const anchor=[...area.querySelectorAll(":scope > details.place-section")].at(-1)||sec;
    const alive=d=>()=>!signal.aborted&&n===revision&&d.isConnected;
    const d=makeSection(anchor,"Odkryj okolicę","compass","Pokaż ciekawe miejsca","Zabytki, rekordy i opowieści znajdujące się w pobliżu.",(box,d)=>discover(place,box,alive(d)));
    makeSection(d,"Miejsce dawniej i dziś","image","Sprawdź zdjęcia lotnicze","Przesuń suwak pomiędzy obrazami dokładnie tej samej ramki, jeśli dane są dostępne.",(box,d)=>history(place,box,signal,alive(d)));
  }
  const orig=root.PLOTS_PLANNING.loadInto;
  root.PLOTS_PLANNING.loadInto=function(place,el){const r=orig.apply(this,arguments);try{mount({lon:+place?.lon,lat:+place?.lat},el);}catch(e){console.warn("Miejsce: odkrywanie okolicy",e);}return r;};
  document.addEventListener("plots:selection",()=>{controller?.abort();revision++;});
  root.PlaceDiscovery=api;
})(typeof window==="object"?window:globalThis);
