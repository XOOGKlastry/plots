/* Polski Atlas – szybkie style, aktywne nakładki i ich istniejące legendy.
   Nie pobiera nowych danych: stan i źródła pochodzą z rzeczywistych przełączników i stylu MapLibre. */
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
  function layerMeta(id, style, zoom, stores = {}) {
    const ids=new Set(layerIds(id,style,stores)), matching=(style?.layers||[]).filter(l=>ids.has(l.id));
    const visible=matching.filter(l=>l.layout?.visibility!=="none");
    const inScale=visible.some(l=>zoom>=(l.minzoom||0)&&zoom<(l.maxzoom??24)&&zoom>=(style.sources?.[l.source]?.minzoom||0));
    const sources=[...new Set(matching.map(l=>style.sources?.[l.source]?.attribution).filter(Boolean))];
    return {state:!matching.length?"Włączona · oczekuje na dane":!visible.length?"Włączona · chwilowo ukryta":!inScale?"Włączona · przybliż mapę":"Włączona · w zasięgu skali",sources};
  }
  const api={activeBoxes,layerIds,layerMeta}; if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
  const app=window.PLOTS, panel=document.getElementById("layerPanel"), fab=document.getElementById("layersFab");
  if(!app?.map||!panel||!fab)return; const map=app.map;
  const icon=n=>window.Icons?.svg(n)||"", $=s=>document.querySelector(s);
  function node(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!=null)el.textContent=txt;return el;}
  const tools=node("div","ap-map-tools");
  tools.innerHTML=`<button type="button" class="ap-terrain" aria-pressed="false"><img src="img/podklady/m/nmt-00dffad.webp" alt="" loading="lazy" decoding="async"><span><b>Rzeźba terenu</b><small>Mapa i cieniowanie NMT · GUGiK</small></span></button><button type="button" class="ap-compare"><span class="ap-split" aria-hidden="true"></span><span><b>Porównaj suwakiem</b><small>Mapa topograficzna / z lotu ptaka</small></span></button><small class="ap-samples">Miniatury warstw to przykładowe kadry Atlasu, nie aktualny zasięg danych.</small>`;
  $("#basemaps")?.after(tools);
  const terrain=tools.querySelector(".ap-terrain"), compare=tools.querySelector(".ap-compare");
  terrain.onclick=async()=>{const cb=document.getElementById("x-cieniowanie");if(!cb){app.toast("Warstwy terenu jeszcze się wczytują.");return;}const on=!cb.checked;if(on && app.basemap()!=="map")await app.setBasemap("map");if(cb.checked!==on){cb.checked=on;cb.dispatchEvent(new Event("change",{bubbles:true}));}};
  compare.onclick=()=>typeof window.ExtraLayers?.compare==="function"?window.ExtraLayers.compare():app.toast("Porównanie jeszcze się wczytuje.");
  const strip=node("aside","ap-active");strip.id="mapActiveStrip";strip.hidden=true;strip.setAttribute("aria-label","Aktywne nakładki");
  const trigger=node("button","ap-active-toggle");trigger.type="button";trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls","mapActiveDetails");
  trigger.innerHTML=icon("stack")+'<span></span>'+icon("caret-down");
  const details=node("section","ap-active-details");details.id="mapActiveDetails";details.hidden=true;
  const title=node("div","ap-active-head","Aktywne nakładki · legenda"), close=node("button","ap-close","Zamknij");close.type="button";title.append(close);
  const list=node("div","ap-active-list");details.append(title,list);strip.append(trigger,details);document.body.append(strip);
  function toggle(on){details.hidden=!on;trigger.setAttribute("aria-expanded",String(on));if(on)renderDetails();}
  trigger.onclick=()=>toggle(details.hidden);close.onclick=()=>{toggle(false);trigger.focus();};
  strip.addEventListener("keydown",e=>{if(e.key==="Escape"&&!details.hidden){e.stopPropagation();toggle(false);trigger.focus();}});
  document.addEventListener("pointerdown",e=>{if(!details.hidden&&!strip.contains(e.target))toggle(false);},true);
  function place(){const r=fab.getBoundingClientRect();if(!r.width)return;strip.style.top=Math.round(r.bottom+8)+"px";strip.style.right=Math.round(Math.max(8,innerWidth-r.right+(app.isMobile()?54:0)))+"px";}
  addEventListener("resize",place);if(window.ResizeObserver)new ResizeObserver(place).observe(fab);
  function modeHidden(){return !panel.hidden||document.body.matches(".op-open,.op-menu-on,.stats-open,.dash-open,.struct-open,.pz-open,.herby-on,.nazwy-on,.urz-open,.distance-mode,.st-compare-open,.map-tight,.biogaz-on,.energia-on")||!!$("dialog[open]")||!!$("#search:focus-within")||!!$("#sugg:not([hidden])");}
  const nameOf=cb=>[...(cb.closest("label")?.querySelector("div")?.childNodes||[])].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean).join(" ")||cb.id;
  const selectLegend = cb => cb.id==="surPrices" ? $("#priceLegend") : cb.id==="lyrParcelColors" ? $("#legend") : cb.closest(".layer-entry")?.querySelector(".terr-legend-box,.zas-leg");
  // Kopiuj TYLKO pasywne elementy legendy z już istniejącego DOM; nie duplikuj identyfikatorów, kontrolek lub zdarzeń.
  function copyBlock(el) {
    const copy=el.cloneNode(true);
    copy.querySelectorAll("button,input,select,textarea,form,script,iframe,[hidden]").forEach(n=>n.remove());
    for(const n of [copy,...copy.querySelectorAll("*")])for(const a of [...n.attributes])if(a.name==="id"||a.name==="for"||a.name.startsWith("on")||a.name.startsWith("data-")||a.name.startsWith("aria-controls"))n.removeAttribute(a.name);
    copy.removeAttribute("hidden");return copy;
  }
  function openSettings(cb){toggle(false);app.openLayers();const filter=$("#layerFilter");if(filter?.value){filter.value="";filter.dispatchEvent(new Event("input",{bubbles:true}));}const row=cb.closest(".layer-entry"), group=row?.closest(".layer-section");if(group)group.open=true;row?.scrollIntoView({block:"start"});cb.focus({preventScroll:true});}
  let current=[], signature="";
  function renderDetails(){
    if(details.hidden)return;let style;try{style=map.getStyle();}catch{return;}
    const fragment=document.createDocumentFragment(), sig=[];
    for(const cb of current){
      const label=nameOf(cb), row=node("section","ap-active-row"), head=node("div","ap-active-row-head"), name=node("b","",label);
      const off=node("button","ap-layer-off","Wyłącz");off.type="button";off.setAttribute("aria-label","Wyłącz: "+label);off.dataset.apLayer=cb.id;off.onclick=()=>{if(cb.checked){cb.checked=false;cb.dispatchEvent(new Event("change",{bubbles:true}));}};
      const edit=node("button","ap-layer-edit","Ustawienia");edit.type="button";edit.setAttribute("aria-label","Ustawienia: "+label);edit.onclick=()=>openSettings(cb);
      head.append(name,off);row.append(head);
      const m=layerMeta(cb.id,style,map.getZoom(),window), loaded=cb.closest("label")?.querySelector(".lst"), status=node("p","ap-layer-status",loaded?.textContent||m.state);
      row.append(status);
      const legend=selectLegend(cb), bd=node("div","ap-legend");
      if(legend&&!legend.hidden){
        let candidates=[...legend.querySelectorAll(blocks)];
        if(cb.id==="lyrParcelColors"||cb.id==="surPrices")candidates=[legend];
        for(const selected of legend.querySelectorAll("select,button[aria-pressed=true],button[aria-selected=true]")){const value=selected.matches("select")?selected.selectedOptions?.[0]?.textContent:selected.textContent;if(value)bd.append(node("small","ap-legend-choice",value.trim()));}
        for(const item of candidates.filter(n=>!candidates.some(p=>p!==n&&p.contains(n))))bd.append(copyBlock(item));
      }
      if(!bd.childNodes.length){const desc=cb.closest("label")?.querySelector("small");if(desc?.textContent)bd.append(node("p","",desc.textContent));}
      // MapLibre może zwracać HTML z atrybucją; wyświetl tekst źródła, nigdy zewnętrzny HTML.
      if(m.sources.length){const sources=m.sources.map(x=>new DOMParser().parseFromString(x,"text/html").body.textContent.trim()).filter(Boolean);if(sources.length)bd.append(node("p","ap-layer-source","Źródło: "+sources.join(" · ")));}
      if(bd.childNodes.length)row.append(bd);row.append(edit);fragment.append(row);sig.push(row.outerHTML);
    }
    const key=sig.join("");if(key===signature)return;signature=key;
    const focus=list.contains(document.activeElement)?document.activeElement?.dataset.apLayer:null;
    list.replaceChildren(fragment);if(focus)[...list.querySelectorAll("[data-ap-layer]")].find(b=>b.dataset.apLayer===focus)?.focus({preventScroll:true});
  }
  let timer=0;
  function refresh(){timer=0;if(document.hidden)return;const t=$("#x-cieniowanie");terrain.setAttribute("aria-pressed",String(!!t?.checked));compare.querySelector("b").textContent=window.ExtraLayers?.comparisonActive?.()?"Zakończ porównanie":"Porównaj suwakiem";current=activeBoxes(panel,map.getZoom());strip.hidden=!current.length||modeHidden();if(strip.hidden)toggle(false);else{trigger.querySelector("span").textContent=`Nakładki · ${current.length}`;place();renderDetails();}}
  function schedule(){if(!timer)timer=setTimeout(refresh,100);}
  panel.addEventListener("change",schedule);document.addEventListener("plots:layers-ready",schedule);document.addEventListener("plots:basemap",schedule);document.addEventListener("plots:parcel-colors",schedule);
  document.addEventListener("visibilitychange",schedule);document.addEventListener("focusin",schedule);document.addEventListener("focusout",schedule);
  new MutationObserver(schedule).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","aria-pressed","aria-selected"]});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:["class"]});
  map.on("idle",schedule);map.on("moveend",schedule);map.on("load",schedule);schedule();
  window.AtlasMapPolish=api;
})();
