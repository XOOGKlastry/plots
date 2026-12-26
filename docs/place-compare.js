/* Polski Atlas — comparison of two explicitly selected places, with existing point data.
   Nothing is stored or shared: the reference point lives in this page's memory. */
(function(root){
  "use strict";
  const nf = (v, d=0) => v.toLocaleString("pl-PL",{minimumFractionDigits:d,maximumFractionDigits:d});
  const number = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const validPoint = p => !!p && Number.isFinite(p.lon) && Number.isFinite(p.lat) && p.lon>=-180 && p.lon<=180 && p.lat>=-90 && p.lat<=90;
  const samePoint = (a,b) => validPoint(a)&&validPoint(b)&&Math.abs(a.lon-b.lon)<1e-5&&Math.abs(a.lat-b.lat)<1e-5;
  // Same resolution for both locations. A missing/privacy-suppressed cell is not a zero.
  function priceCell(cells,point){
    if (!validPoint(point)) return null;
    return cells.find(c => point.lon>=c.x && point.lon<c.x+c.dx && point.lat>=c.y && point.lat<c.y+c.dy) || null;
  }
  function floodText(f){
    if (!f?.ok) return null;
    if ([10,100,500].includes(f.rp)) return `Scenariusz ${nf(100/f.rp, f.rp===500?1:0)}% rocznie`;
    if (f.rp) return "W zasięgu map zagrożenia";
    if (f.wal) return "Możliwe zalanie po awarii wału";
    return "Brak wskazania na dostępnych mapach MZP";
  }
  const metrics = [
    {g:"powietrze", title:"Powietrze", source:"GIOŚ · model tła, ocena 2025", rows:[
      {id:"pm25",label:"PM2,5",unit:"µg/m³",d:1}, {id:"pm10",label:"PM10",unit:"µg/m³",d:1},
      {id:"no2",label:"NO₂",unit:"µg/m³",d:1}, {id:"bap",label:"Benzo(a)piren",unit:"ng/m³",d:2}]},
    {g:"ludnosc",title:"Ludność w okolicy",source:"GUS · NSP 2021, szacunek z powierzchni obwodów",rows:[
      {id:"l500",label:"Mieszkańcy do 500 m",unit:"os."},{id:"l1000",label:"Mieszkańcy do 1 km",unit:"os."}]},
    {g:"rcn",title:"Ceny mieszkań",source:"GUGiK · RCN, mediana w tej samej siatce ok. 1 km",rows:[
      {id:"price",label:"Mediana ceny m²",unit:"zł/m²"},{id:"count",label:"Liczba transakcji",unit:"",compare:false}]},
    {g:"cover",title:"Pokrycie okolicy",source:"Ten sam promień 1 km; szacunkowe pokrycie z mapy",rows:[
      {id:"green",label:"Zieleń",unit:"%",d:0,deltaUnit:"p.p."},{id:"built",label:"Tereny zabudowy",unit:"%",d:0,deltaUnit:"p.p."},
      {id:"water",label:"Wody",unit:"%",d:0,deltaUnit:"p.p."},{id:"other",label:"Pozostałe / nieoznaczone",unit:"%",d:0,deltaUnit:"p.p."}]},
    {g:"teren",title:"Teren i zagrożenia",source:"Wody Polskie · MZP; Copernicus EGMS 2016–2020",rows:[
      {id:"flood",label:"Mapy powodziowe",text:true},{id:"egms",label:"Ruch pionowy terenu",unit:"mm/rok",d:1}]},
    {g:"energia",title:"Wiatr i słońce",source:"Global Wind Atlas 3 · Global Solar Atlas 2; średnie wieloletnie",rows:[
      {id:"w100",label:"Wiatr na 100 m",unit:"m/s",d:1},{id:"pvout",label:"Fotowoltaika",unit:"kWh/kWp/rok"}]}
  ];
  const delta = (a,b,d=0) => {
    if (number(a)==null || number(b)==null) return null;
    const f=10**d, x=Math.round((b-a)*f)/f;
    return x===0?"0":(x>0?"+":"−")+nf(Math.abs(x),d);
  };
  if (typeof module!=="undefined"&&module.exports) {
    module.exports={priceCell,validPoint,samePoint,floodText,delta,metrics,number};
    return;
  }
  const app=root.PLOTS, planning=root.PLOTS_PLANNING;
  if (!app || !planning || !root.document) return;
  // Edition with a separate cadastral server keeps its own workflow.
  if(root.WYDANIE==="dzialki")return;
  const card=document.getElementById("card");
  if(!card)return;
  const esc=app.esc, svg=n=>root.Icons.svg(n);
  let reference=null,current=null,dialog=null,returnFocus=null,serial=0,pricePromise=null;
  const pointLabel= p => p.label || "Wskazany punkt";
  const coords=p=>nf(p.lat,5)+"°, "+nf(p.lon,5)+"°";
  function capture(p) {
    const h=card.querySelector(".phead h2,.idrow code");
    return {...p,label:(h?.textContent?.trim()||p.label||"Wskazany punkt").slice(0,120)};
  }
  function toolbar(){
    const box=card.querySelector("[data-pcmp-toolbar]");
    if(!box||!current)return;
    const same=samePoint(reference,current);
    box.innerHTML=reference
      ? `<div class="pcmp-saved"><span class="pcmp-dot pcmp-a">A</span><div><b>Punkt A zapisany</b><small>${esc(pointLabel(reference))} · ${esc(coords(reference))}</small></div><button type="button" class="pcmp-clear" data-pcmp="clear" aria-label="Usuń punkt A">${svg("x")}</button></div><button class="pcmp-main" type="button" data-pcmp="${same?"choose":"compare"}">${svg(same?"map-pin":"arrows-left-right")}${same?"Wybierz drugie miejsce":"Porównaj A z tym miejscem"}${svg("caret-right")}</button>`
      : `<button class="pcmp-main" type="button" data-pcmp="pin">${svg("arrows-left-right")}Porównaj dwa miejsca${svg("caret-right")}</button><small>Wybierz punkt A, a następnie punkt B na mapie.</small>`;
  }
  function attach(place,el){
    if(!validPoint(place)||!el?.isConnected||!card.contains(el))return;
    current=capture(place);
    const sec=card.querySelector(".place-section");
    let row=card.querySelector("[data-pcmp-toolbar]");
    if(!row&&sec){row=document.createElement("section");row.className="pcmp-toolbar";row.dataset.pcmpToolbar="";row.setAttribute("aria-label","Porównanie miejsc");sec.before(row);}
    toolbar();
  }
  const previous=planning.loadInto;
  planning.loadInto=function(place,el){const res=previous.apply(this,arguments);attach(place,el);return res;};
  document.addEventListener("plots:selection",()=>{current=null;});
  function choose(){
    app.snap?.("peek");app.toast?.("Wskaż inne miejsce na mapie lub wyszukaj adres.");
  }
  card.addEventListener("click",e=>{
    const b=e.target.closest("[data-pcmp]");if(!b||!current)return;
    switch(b.dataset.pcmp){
      case "pin": reference=capture(current);toolbar();choose();break;
      case "choose":choose();break;
      case "clear":reference=null;toolbar();break;
      case "compare":if(reference&&!samePoint(reference,current))open(reference,capture(current),b);break;
    }
  });
  async function getPrices(){
    if(!pricePromise)pricePromise=(async()=>{
      const config=await root.PLOTS_SURROUNDINGS.ready(),p=config.price;
      const cells=root.SurroundingsModel.parsePrices(await root.SurroundingsModel.plik("price/g1.bin"),p.grids.g1,p.origin,p.min_n);
      return {cells,period:p.period.map(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split("-").reverse().join("."):d).join(" – "),min:p.min_n};
    })().catch(e=>{pricePromise=null;throw e;});
    return pricePromise;
  }
  async function protectedFetch(point,callback){
    await root.MunicipalityContext.ready();
    // Boundary/no coverage is unknown; do not issue national model/census queries outside Poland.
    if(!root.MunicipalityContext.local(point.lon,point.lat))return null;
    return callback();
  }
  function presentValue(row,v) {
    if(v===null||v===undefined)return `<span class="pcmp-missing">Brak danych</span>`;
    if(row.text)return `<span class="pcmp-text">${esc(v)}</span>`;
    if(number(v)==null)return `<span class="pcmp-missing">Brak danych</span>`;
    return `<strong>${nf(v,row.d||0)}</strong><small>${esc(row.unit||"")}</small>`;
  }
  function groupHtml(group,a,b){
    const row=(v,o)=>o.pending?`<span class="pcmp-pending">Wczytuję…</span>`:presentValue(v,o.values?.[v.id]);
    return `<section class="pcmp-group"><h3>${esc(group.title)}</h3><p class="pcmp-source">${esc(group.source)}${a.note&&a.note===b.note?" · "+esc(a.note):""}</p><table><thead><tr><th scope="col">Wskaźnik</th><th scope="col"><span class="pcmp-dot pcmp-a">A</span></th><th scope="col"><span class="pcmp-dot pcmp-b">B</span></th></tr></thead><tbody>${group.rows.map(r=>{
      const d=!r.text&&r.compare!==false&&!a.pending&&!b.pending?delta(a.values?.[r.id],b.values?.[r.id],r.d||0):null;
      return `<tr><th scope="row">${esc(r.label)}</th><td>${row(r,a)}</td><td>${row(r,b)}${d!==null?`<span class="pcmp-delta">${esc(d)} ${esc(r.deltaUnit||r.unit||"")} vs A</span>`:""}</td></tr>`;
    }).join("")}</tbody></table>${a.note&&a.note!==b.note?`<p class="pcmp-source">A: ${esc(a.note)}</p>`:""}${b.note&&b.note!==a.note?`<p class="pcmp-source">B: ${esc(b.note)}</p>`:""}</section>`;
  }
  let activePoints=null;
  function ensureDialog(){
    if(dialog)return;
    dialog=document.createElement("dialog");dialog.className="pcmp-dialog";dialog.setAttribute("aria-labelledby","pcmp-title");
    dialog.innerHTML=`<header class="pcmp-header"><div><small>POLSKI ATLAS · MIEJSCE</small><h2 id="pcmp-title">Porównanie miejsc</h2></div><button type="button" class="pcmp-x" data-pcmp-close aria-label="Zamknij">${svg("x")}</button></header><div class="pcmp-scroll"><div class="pcmp-points"></div><p class="pcmp-note">Różnica oznacza B minus A. Nie oceniamy, które miejsce jest lepsze. Dane pochodzą z różnych okresów; w obrębie wskaźnika porównujemy to samo źródło i okres.</p><div class="pcmp-groups" aria-live="polite"></div></div><footer><button type="button" class="pcmp-main" data-pcmp-close>Zamknij porównanie</button></footer>`;
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    dialog.addEventListener("click",e=>{
      if(e.target.closest("[data-pcmp-close]"))close();
      const p=e.target.closest("[data-pcmp-map]");if(!p||!activePoints)return;
      const at=activePoints[Number(p.dataset.pcmpMap)];if(!at)return;
      close();app.framePoint?.(at.lon,at.lat,16);app.markPoint?.([at.lon,at.lat]);
      // Keep the place card and the selected point in sync.
      Promise.resolve(app.parcelAt?.(at.lon,at.lat)).catch(()=>app.toast?.("Nie udało się otworzyć miejsca."));
    });
    document.body.append(dialog);
  }
  function close(history=true){
    serial++;if(dialog?.open)dialog.close();activePoints=null;
    if(history)root.UIHistory?.dismiss("place-compare");
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  }
  function open(a,b,focus){
    ensureDialog();returnFocus=focus;activePoints=[a,b];const rev=++serial;
    const groups=metrics.filter(g=>g.g!=="cover"||typeof root.PlaceEnvironment?.cover==="function");
    const states=groups.map(()=>[{pending:true},{pending:true}]);
    dialog.querySelector(".pcmp-points").innerHTML=[a,b].map((p,i)=>`<article><span class="pcmp-dot pcmp-${i?"b":"a"}">${i?"B":"A"}</span><b>${esc(pointLabel(p))}</b><small>${esc(coords(p))}</small><button type="button" data-pcmp-map="${i}">${svg("map-trifold")}Na mapie</button></article>`).join("");
    const list=dialog.querySelector(".pcmp-groups");
    list.innerHTML=groups.map((g,i)=>`<div data-pcmp-group="${i}">${groupHtml(g,...states[i])}</div>`).join("");
    if(!dialog.open){dialog.showModal();root.UIHistory?.open("place-compare",()=>close(false));}
    const update=(key,i,values,note="")=>{
      const j=groups.findIndex(g=>g.g===key);if(j<0||rev!==serial||!dialog.open)return;
      states[j][i]={pending:false,values:values||{},note};
      list.querySelector('[data-pcmp-group="'+j+'"]').innerHTML=groupHtml(groups[j],...states[j]);
    };
    [a,b].forEach((p,i)=>{
      const load=(key,fn)=>protectedFetch(p,fn).then(v=>update(key,i,v?.values??v,v?.note||"")).catch(()=>update(key,i,null));
      const resources=()=>root.PlotsResources.values(p.lon,p.lat);
      // One shared resource request serves air and energy.
      const res=protectedFetch(p,resources);
      res.then(v=>{update("powietrze",i,v);update("energia",i,v);}).catch(()=>{update("powietrze",i,null);update("energia",i,null);});
      load("ludnosc",async()=>{const v=await app.api(`/api/ludnosc?lon=${p.lon}&lat=${p.lat}`);return {l500:number(v?.r?.["500"]?.lud),l1000:number(v?.r?.["1000"]?.lud)};});
      load("rcn",async()=>{const prices=await getPrices(),c=priceCell(prices.cells,p);return {values:{price:c?.median,count:c?.count},note:prices.period+" · min. "+prices.min+" transakcji; nie cena konkretnego lokalu"};});
      load("teren",async()=>{const [f,m]=await Promise.allSettled([root.PLOTS_TERRAIN?.floodAt?.(p),root.Punkt?.egms?.(p)]);return {values:{flood:f.status==="fulfilled"?floodText(f.value):null,egms:m.status==="fulfilled"?number(m.value):null},note:"Brak wskazania na mapach MZP nie oznacza braku zagrożenia; mapy nie obejmują podtopień po ulewach."};});
      if(typeof root.PlaceEnvironment?.cover==="function")load("cover",async()=>{const c=await root.PlaceEnvironment.cover(p,1000);return {values:c,note:[c?.source,c?.method].filter(Boolean).join(" · ")};});
    });
  }
  root.PlaceCompare={close,clear:()=>{reference=null;toolbar();}};
})(typeof window!=="undefined"?window:globalThis);
