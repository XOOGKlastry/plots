(function(){
  "use strict";
  const app=window.PLOTS,button=document.getElementById("installApp");let prompt=null;
  // w portalu mapapolski aplikacja jest w ramce, a instalację obsługuje okno nadrzędne
  let host=null;try{host=window.parent!==window?window.parent.MPInstaluj:null;}catch{/* inna domena */}
  const ua=navigator.userAgent,android=/android/i.test(ua),inApp=/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//i.test(ua)||(android&&/; wv\)/.test(ua));
  // „Jak to działa” obok instalacji: na telefonie to jedyna droga, żeby zobaczyć wstęp portalu jeszcze raz
  let wstep=null;try{wstep=window.parent!==window?window.parent.document.querySelector("nav .jak"):null;}catch{/* inna domena */}
  if(wstep){const b=document.createElement("button");b.type="button";b.id="jakToDziala";b.className=button.className;b.textContent="Jak to działa";b.onclick=()=>{app.closeLayers();wstep.click();};button.after(b);}
  const standalone=()=>matchMedia("(display-mode:standalone)").matches||navigator.standalone===true;
  if(standalone()||host?.jest)button.hidden=true;
  window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();prompt=event;button.hidden=false;});
  window.addEventListener("appinstalled",()=>{button.hidden=true;prompt=null;app.toast("Aplikacja jest zainstalowana");});
  button.onclick=async()=>{
    if(host&&await host.zainstaluj())return;
    if(prompt){const event=prompt;prompt=null;await event.prompt();await event.userChoice;return;}
    let dialog=document.getElementById("installDialog");
    if(!dialog){dialog=document.createElement("dialog");dialog.id="installDialog";dialog.className="install-dialog";dialog.setAttribute("aria-labelledby","installTitle");dialog.innerHTML='<h2 id="installTitle">Mapa na Twoim telefonie</h2>'+(inApp?'<p><b>Ta strona jest otwarta wewnątrz innej aplikacji, a ona nie pozwala instalować.</b> '+(android?'<a href="intent://'+location.host+'/plots/mapapolski/#Intent;scheme=https;package=com.android.chrome;end" target="_top">Otwórz w Chrome</a>':'Stuknij ⋯ i wybierz „Otwórz w Safari”.')+'</p>':'')+'<p>Własna ikona, pełny ekran i zapisane profile gmin.</p><h3>iPhone i iPad</h3><p>Otwórz stronę w Safari. Wybierz <b>Udostępnij</b>, a następnie <b>Dodaj do ekranu początkowego</b>.</p><h3>Android</h3><p>Otwórz stronę w Chrome. W menu przeglądarki wybierz <b>Zainstaluj aplikację</b> lub <b>Dodaj do ekranu głównego</b>.</p><p class="muted small">Mapy i nowe dane wymagają internetu. Zapisane profile i dane referencyjne są dostępne również bez połączenia.</p><form method="dialog"><button class="primary">Gotowe</button></form>';document.body.append(dialog);}
    dialog.showModal();
  };
  window.addEventListener("offline",()=>app.toast("Tryb offline: dostępne są zapisane profile gmin. Mapa wymaga internetu.",6000));
  if(!navigator.onLine)app.toast("Tryb offline: dostępne są zapisane profile gmin. Mapa wymaga internetu.",6000);
  if("serviceWorker"in navigator){
    // Wydajność: przy pierwszej wizycie instalacja pobiera wszystkie pliki aplikacji (w tym 1,4 MB granic gmin),
    // więc rejestracja czeka, aż strona się wczyta i przeglądarka będzie bezczynna; wtedy nie zabiera łącza mapie.
    const swReg=()=>navigator.serviceWorker.register("sw.js").then(registration=>{
      const offerUpdate=()=>{if(!registration.waiting)return;let b=document.getElementById("updateApp");if(b)return;b=document.createElement("button");b.id="updateApp";b.textContent="Nowa wersja · odśwież aplikację";b.onclick=()=>registration.waiting.postMessage({type:"ACTIVATE_UPDATE"});document.body.append(b);};
      if(registration.waiting)offerUpdate();
      registration.addEventListener("updatefound",()=>{const worker=registration.installing;if(worker)worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)offerUpdate();});});
    }).catch(error=>console.warn("Instalacja offline:",error.message));
    const swLater=()=>navigator.serviceWorker.controller?swReg():setTimeout(()=>(window.requestIdleCallback||setTimeout)(swReg,{timeout:5000}),6000);
    document.readyState==="complete"?swLater():addEventListener("load",swLater,{once:true});
    let changed=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(changed)return;changed=true;if(document.getElementById("updateApp"))location.reload();});
  }
  if(new URLSearchParams(location.search).get("view")==="gminy")app.showGmina();
})();
/* MapLibre opens the compact attribution expanded; on a phone it then covers the map, so start it collapsed. */
(function(){const app=window.PLOTS;if(!app?.map)return;const fold=()=>{if(app.isMobile())document.querySelectorAll('.maplibregl-ctrl-attrib.maplibregl-compact-show').forEach(el=>{el.classList.remove('maplibregl-compact-show');el.removeAttribute('open');});document.body.classList.add('attr-folded');};if(app.map._loaded||app.map.loaded())setTimeout(fold,50);else app.map.once('load',()=>setTimeout(fold,50));})();
