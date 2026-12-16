(function(){
 'use strict';
 const model=window.MunicipalityModel;let shapes=null,raw=null,pending=null,revision=0;
 // jedno pobranie granic dla całej aplikacji (statystyki, sąsiedzi, prezentacja); przy chwilowym błędzie sieci druga próba po 1,5 s
 const get=()=>fetch('data/municipalities.topojson').then(r=>{if(!r.ok)throw Error('Granice gmin niedostępne');return r.json();});
 function ready(){if(!pending)pending=get().catch(()=>new Promise(r=>setTimeout(r,1500)).then(get)).then(t=>{raw=t;shapes=model.decode(t);document.dispatchEvent(new Event('plots:gminy-granice'));return shapes;}).catch(e=>{pending=null;throw e;});return pending;}
 async function update(detail){
  const current=++revision;
  const id=model.teryt(detail.TERYT_GMI||detail.teryt_gmi||detail.teryt||detail.gmina_teryt);
  if(id){await window.PLOTS_GMINY.setContext(id);return;}
  // Clear the former municipality immediately; a distant old profile must not linger.
  await window.PLOTS_GMINY.setContext(null,'Ustalam gminę dla wskazanego miejsca…');
  try{
   try{const value=await window.PLOTS.api('/api/gmina-punkt?lon='+encodeURIComponent(detail.lon)+'&lat='+encodeURIComponent(detail.lat));if(current!==revision)return;await window.PLOTS_GMINY.setContext(value.id,value.id?'':'Nie ustalono gminy dla tego punktu.');return;}catch{/* Offline fallback uses the saved country topology. */}
   const features=shapes||await ready();if(current!==revision)return;const found=model.lookup(features,Number(detail.lon),Number(detail.lat));await window.PLOTS_GMINY.setContext(found,found?'':'Nie ustalono gminy dla tego punktu. Punkt może leżeć poza granicami Polski lub na granicy jednostek.');}
  catch(error){if(current===revision)await window.PLOTS_GMINY.setContext(null,'Granice gmin są chwilowo niedostępne. Spróbuj ponownie.');}
 }
 document.addEventListener('plots:address',e=>update(e.detail).catch(()=>window.PLOTS.toast('Dane gmin są chwilowo niedostępne')));
 document.addEventListener('plots:point',e=>update(e.detail).catch(()=>window.PLOTS.toast('Dane gmin są chwilowo niedostępne')));
 document.addEventListener('plots:parcel',()=>revision++);
 document.addEventListener('plots:manual-gmina',()=>revision++);
 // Instant local lookup (no network) once the country topology is loaded.
 function local(lon,lat){return shapes?model.lookup(shapes,Number(lon),Number(lat)):null;}
 function shape(id){return shapes?.find(f=>f.id===id)||null;}
 window.MunicipalityContext={ready,update,local,shape,topology:()=>raw};
 // Preload so clicks below the parcel zoom resolve instantly. The file is 1.4 MB: with a gmina or view in the address it is needed
 // at once; otherwise it waits until the first touch or a few seconds after the page has loaded, so the first view paints sooner.
 const pre=()=>{if(!pending)ready().catch(()=>{});};
 if(/[?&](gmina|stat|tryb|pz|opowiesc|lat|lon|q)=/.test(location.search))pre();
 else{addEventListener('pointerdown',pre,{once:true,capture:true});addEventListener('keydown',pre,{once:true,capture:true});
  const later=()=>setTimeout(()=>(window.requestIdleCallback||setTimeout)(pre,{timeout:3000}),4000);
  document.readyState==='complete'?later():addEventListener('load',later,{once:true});}
})();
