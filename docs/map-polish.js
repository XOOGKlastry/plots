/* Polski Atlas – włączone warstwy w panelu warstw: lista z legendami, wyłącznikiem i licznikiem na przycisku „Warstwy”.
   Nic nie wisi osobno nad mapą. Moduł nie pobiera nowych danych: stan i źródła pochodzą z przełączników i stylu MapLibre. */
(function(){
  "use strict";
  const EXCLUDE = new Set(["lyrAdr","lyrAnim","lyrOrthoLabels"]); // ustawienia i domyślne adresy nie są zdejmowalnymi warstwami
  const blocks = ".terr-legend,.terr-unit,.zas-classes,.zas-ramp,.zas-ticks,.zas-norms,.zas-read,.source-note,.st-status";
  function activeBoxes(panel,z) {
    return [...panel.querySelectorAll(".layer-entry label.sw input[type=checkbox]:checked")]
      .filter(cb=>cb.id && !EXCLUDE.has(cb.id) && (z >= 13 || !["lyrDz","lyrParcelColors"].includes(cb.id)));
  }
  function layerIds(id, style, stores = {}) {
    const layers = style?.layers || [];
    if (id.startsWith("plan-")) return ["plan-source-"+id.slice(5)];
    if (id==="lyrDz" || id==="lyrParcelColors") return ["dz-fill","dz-line"];
    if (id==="surPrices") return ["near-price-g1","near-price-g5"];
    if (id==="poiAll") return layers.filter(l=>l.source==="poi-all"||l.id.startsWith("poi-all")).map(l=>l.id);
    if (id==="x-stare-mapy") return ["x-stare"];
    const t=stores.TerrainTiles?.layerIds?.[id.slice(5)], e=stores.PLOTS_ENERGY?.layerIds?.[id.slice(3)];
    if (id.startsWith("terr-")&&t) return t;
    if (id.startsWith("en-")&&e) return e;
    if(id.startsWith("x-")) {
      const ext=stores.ExtraLayers?.LAYERS.find(l=>l.id===id.slice(2));
      if(ext) {try{return ext.layers(id).map(l=>l.id);}catch{/* Brak gotowej definicji – bez deklarowania widoczności. */}}
    }
    return layers.filter(l=>l.id===id||l.id.startsWith(id+"-")).map(l=>l.id);
  }
  /* state: ok = widać, blisko = trzeba przybliżyć, czeka = dane w drodze, ukryta = chwilowo schowana */
  function layerMeta(id, style, zoom, stores = {}) {
    const ids=new Set(layerIds(id,style,stores)), matching=(style?.layers||[]).filter(l=>ids.has(l.id));
    const visible=matching.filter(l=>l.layout?.visibility!=="none");
    const inScale=visible.some(l=>zoom>=(l.minzoom||0)&&zoom<(l.maxzoom??24)&&zoom>=(style.sources?.[l.source]?.minzoom||0));
    const sources=[...new Set(matching.map(l=>style.sources?.[l.source]?.attribution).filter(Boolean))];
    return {state:!matching.length?"czeka":!visible.length?"ukryta":!inScale?"blisko":"ok",sources};
  }
  const STAN={ok:"",blisko:"Przybliż mapę, aby ją zobaczyć",czeka:"Wczytuję dane…",ukryta:"Chwilowo schowana"};
  const api={activeBoxes,layerIds,layerMeta,STAN}; if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
  const app=window.PLOTS, panel=document.getElementById("layerPanel"), fab=document.getElementById("layersFab"), box=document.getElementById("bmBox");
  if(!app?.map||!panel||!fab||!box)return; const map=app.map;
  const icon=n=>window.Icons?.svg(n)||"", $=s=>document.querySelector(s);
  function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el;}

  /* ---------- podkład: rzeźba terenu i porównanie w tym samym okienku ---------- */
  const tools=node("div","ap-map-tools");
  tools.innerHTML=`<button type="button" class="ap-terrain" aria-pressed="false"><img src="img/podklady/m/nmt-00dffad.webp" alt="" loading="lazy" decoding="async"><b>Rzeźba terenu</b></button><button type="button" class="ap-compare"><span class="ap-split" aria-hidden="true"></span><b>Dwie mapy obok siebie</b></button>`;
  box.querySelector(".bm-in").append(tools);
  const terrain=tools.querySelector(".ap-terrain"), compare=tools.querySelector(".ap-compare");
  terrain.title="Cieniowanie z lidaru, GUGiK";compare.title="Dawna mapa, zdjęcie albo rzeźba terenu, z linią do przesuwania";
  terrain.onclick=async()=>{const cb=document.getElementById("x-cieniowanie");if(!cb){app.toast("Warstwy terenu jeszcze się wczytują.");return;}const on=!cb.checked;if(on && app.basemap()!=="map")await app.setBasemap("map");if(cb.checked!==on){cb.checked=on;cb.dispatchEvent(new Event("change",{bubbles:true}));}};
  compare.onclick=()=>window.AtlasDwieMapy?window.AtlasDwieMapy():app.toast("Porównanie jeszcze się wczytuje.");

  /* ---------- lista włączonych warstw ---------- */
  const sekcja=node("section","ap-active");sekcja.id="mapActive";sekcja.hidden=true;sekcja.setAttribute("aria-label","Włączone na mapie");
  const head=node("div","ap-active-head"), list=node("div","ap-active-list");head.append(node("h3","","Włączone na mapie"));sekcja.append(head,list);box.after(sekcja);
  const naMiejsce=()=>{const b=document.getElementById("layersOff");if(b&&b.parentNode!==head)head.append(b);if(box.nextElementSibling!==sekcja)box.after(sekcja);}; // layer-ui.js układa panel później niż ten moduł
  const nameOf=cb=>[...(cb.closest("label")?.querySelector("div")?.childNodes||[])].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean).join(" ")||cb.id;
  const selectLegend = cb => cb.id==="surPrices" ? $("#priceLegend") : cb.id==="lyrParcelColors" ? $("#legend") : cb.closest(".layer-entry")?.querySelector(".terr-legend-box,.zas-leg");
  // Kopiuj TYLKO pasywne elementy legendy z już istniejącego DOM; nie duplikuj identyfikatorów, kontrolek lub zdarzeń.
  function copyBlock(el) {
    const copy=el.cloneNode(true);
    copy.querySelectorAll("button,input,select,textarea,form,script,iframe,[hidden]").forEach(n=>n.remove());
    for(const n of [copy,...copy.querySelectorAll("*")])for(const a of [...n.attributes])if(a.name==="id"||a.name==="for"||a.name.startsWith("on")||(a.name.startsWith("data-")&&a.name!=="data-lo-kolor")||a.name.startsWith("aria-controls"))n.removeAttribute(a.name);
    copy.removeAttribute("hidden");return copy;
  }
  function openSettings(cb){const filter=$("#layerFilter");if(filter?.value){filter.value="";filter.dispatchEvent(new Event("input",{bubbles:true}));}const row=cb.closest(".layer-entry"), group=row?.closest(".layer-section");if(group)group.open=true;requestAnimationFrame(()=>{row?.scrollIntoView({block:"center"});cb.focus({preventScroll:true});row?.classList.add("ap-tu");setTimeout(()=>row?.classList.remove("ap-tu"),1600);});}
  function legendOf(cb,m){
    const legend=selectLegend(cb), bd=node("div","ap-legend");
    if(legend&&!legend.hidden){
      let candidates=[...legend.querySelectorAll(blocks)];
      if(cb.id==="lyrParcelColors"||cb.id==="surPrices")candidates=[legend];
      const wybor=[...legend.querySelectorAll("select,button[aria-pressed=true],button[aria-selected=true]")].map(s=>(s.matches("select")?s.selectedOptions?.[0]?.textContent:s.textContent)?.trim()).filter(Boolean);
      if(wybor.length)bd.append(node("p","ap-legend-choice",wybor.join(", ")));
      for(const item of candidates.filter(n=>!candidates.some(p=>p!==n&&p.contains(n))))bd.append(copyBlock(item));
      // Lista obiektów (lista-obiektow.js): przycisk i wiersze legendy tylko przekazują kliknięcie do oryginału w panelu.
      const lista=legend.querySelector("[data-lo-warstwa]");
      if(lista){
        const b=node("button","lo-lw");b.type="button";b.innerHTML=lista.innerHTML;b.onclick=()=>lista.click();const ost=[...bd.querySelectorAll(".terr-legend")].pop();ost?ost.after(b):bd.append(b);
        const przekaz=e=>{const s=e.target.closest("[data-lo-kolor]");if(!s||(e.type==="keydown"&&e.key!=="Enter"&&e.key!==" "))return;e.preventDefault();legend.querySelector(`[data-lo-kolor="${CSS.escape(s.dataset.loKolor)}"]`)?.click();};
        bd.addEventListener("click",przekaz);bd.addEventListener("keydown",przekaz);
      }
    }
    if(!bd.childNodes.length){const desc=cb.closest("label")?.querySelector("small");if(desc?.textContent)bd.append(node("p","",desc.textContent));}
    // MapLibre może zwracać HTML z atrybucją; wyświetl tekst źródła, nigdy zewnętrzny HTML.
    const sources=m.sources.map(x=>new DOMParser().parseFromString(x,"text/html").body.textContent.trim()).filter(Boolean);
    if(sources.length&&!bd.querySelector(".source-note"))bd.append(node("p","ap-layer-source","Źródło: "+sources.join(", ")));
    return bd;
  }
  const otwarte=new Map(); let current=[], signature="";
  function renderList(){
    let style;try{style=map.getStyle();}catch{return;}
    const fragment=document.createDocumentFragment(), sig=[];
    for(const cb of current){
      const label=nameOf(cb), m=layerMeta(cb.id,style,map.getZoom(),window), lst=cb.closest("label")?.querySelector(".lst"), s=lst?.dataset.s, zle=/^(fail|own)$/.test(s||"");
      const uwaga=lst&&s!=="ok"?lst.textContent:lst?"":STAN[m.state], open=otwarte.get(cb.id)??(current.length===1), nr="ap-"+cb.id;
      const row=node("section","ap-active-row"), name=node("button","ap-name"), txt=node("span","",label), off=node("button","ap-layer-off");
      row.classList.toggle("ap-czeka",!!uwaga&&!zle);row.classList.toggle("ap-zle",zle);
      name.type="button";name.dataset.apRow=cb.id;name.setAttribute("aria-expanded",String(open));name.setAttribute("aria-controls",nr);if(uwaga)txt.append(node("small","",uwaga));
      name.append(node("i","ap-lampka"),txt);name.insertAdjacentHTML("beforeend",icon("caret-down"));
      off.type="button";off.innerHTML=icon("x");off.setAttribute("aria-label","Wyłącz: "+label);off.title="Wyłącz";off.dataset.apLayer=cb.id;
      const bd=legendOf(cb,m), edit=node("button","ap-layer-edit","Ustawienia tej warstwy");edit.type="button";edit.dataset.apEdit=cb.id;bd.append(edit);bd.id=nr;bd.hidden=!open;
      row.append(name,off,bd);fragment.append(row);sig.push(row.outerHTML);
    }
    const key=sig.join("");if(key===signature)return;signature=key;
    const a=document.activeElement, focus=list.contains(a)?[a.dataset.apLayer&&"apLayer",a.dataset.apRow&&"apRow",a.dataset.apEdit&&"apEdit"].filter(Boolean).map(k=>[k,a.dataset[k]])[0]:null;
    list.replaceChildren(fragment);if(focus)[...list.querySelectorAll("button")].find(b=>b.dataset[focus[0]]===focus[1])?.focus({preventScroll:true});
  }
  list.addEventListener("click",e=>{
    const b=e.target.closest("button"), cb=b&&document.getElementById(b.dataset.apLayer||b.dataset.apRow||b.dataset.apEdit||"");if(!cb)return;
    if(b.dataset.apLayer){if(cb.checked){cb.checked=false;cb.dispatchEvent(new Event("change",{bubbles:true}));}}
    else if(b.dataset.apEdit)openSettings(cb);
    else{otwarte.set(cb.id,b.getAttribute("aria-expanded")!=="true");refresh();}
  });

  /* Lista rośnie nad przełącznikami, więc wiersz, którego właśnie dotknięto, ma zostać pod palcem. */
  let timer=0, dotyk=null;
  panel.addEventListener("change",e=>{const el=e.target.closest?.(".layer-entry");if(el&&e.isTrusted)dotyk={el,y:el.getBoundingClientRect().top,t:performance.now()};},true);
  for(const z of ["wheel","touchmove","pointerdown","keydown"])panel.addEventListener(z,()=>{dotyk=null;},{passive:true,capture:true});
  function refresh(){
    timer=0;if(document.hidden)return;
    const t=$("#x-cieniowanie"), n=(current=activeBoxes(panel,map.getZoom())).length, licz=$("#layerCount");
    if(licz){licz.hidden=!n;if(licz.textContent!==String(n))licz.textContent=n;}
    fab.classList.toggle("ap-swieci",!!n);const opis=n?`Warstwy mapy, włączone: ${n}`:"Warstwy mapy";if(fab.getAttribute("aria-label")!==opis)fab.setAttribute("aria-label",opis);
    if(panel.hidden)return;
    naMiejsce();if(terrain.getAttribute("aria-pressed")!==String(!!t?.checked))terrain.setAttribute("aria-pressed",String(!!t?.checked));
    if(sekcja.hidden!==!n)sekcja.hidden=!n;renderList();
    if(dotyk&&(performance.now()-dotyk.t>900||!dotyk.el.isConnected))dotyk=null;
    if(dotyk){const o=dotyk.el.getBoundingClientRect().top-dotyk.y;if(Math.abs(o)>1)panel.scrollTop+=o;}
  }
  function schedule(){if(!timer)timer=setTimeout(refresh,60);}
  panel.addEventListener("change",schedule);document.addEventListener("plots:layers-ready",schedule);document.addEventListener("plots:basemap",schedule);document.addEventListener("plots:parcel-colors",schedule);document.addEventListener("visibilitychange",schedule);
  new MutationObserver(schedule).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","aria-pressed","aria-selected"]});
  map.on("idle",schedule);map.on("moveend",schedule);map.on("load",schedule);schedule();
  window.AtlasMapPolish=api;
})();
