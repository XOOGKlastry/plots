/* Nawigacja Polskiego Atlasu: ten sam DOM, te same API mapy i historii. */
(function(){
 "use strict";
 const chrome=document.getElementById("atlasChrome"),nav=document.getElementById("atlasNav"),profile=document.getElementById("gminaDialog");
 if(!chrome||!nav)return;
 const tabs=[...nav.querySelectorAll("button[data-t]")];
 if(window.Icons?.control)for(const [selector,key] of [[".jak","help"],[".o-projekcie","info"]]){
  const button=nav.querySelector(selector);if(button)button.innerHTML=window.Icons.control(key);
 }
 const motion=()=>{try{return localStorage.getItem("plots.anim")!=="0"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;}catch{return true;}};
 if(window.Przejscie)window.Przejscie.ruch=motion;
 function odNowa(){
  try{window.PLOTS?.store.set("gmina",null);window.PLOTS?.store.set("view",{center:[19.2,52.1],zoom:6});localStorage.setItem("mp.wstep","1");}catch{}
  location.replace(new URL("./",document.baseURI).href);
 }
 for(const b of [chrome.querySelector(".logo"),document.getElementById("mpLogo")])b?.addEventListener("click",e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();navigator.vibrate?.(8);odNowa();});
 function sync(){
  const mode=profile?.open?"profil":window.PlotsState?.get("tryb")||"mapa";
  const active=mode==="ciekawostki"?"opowiesci":mode;
  tabs.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===active)));
  document.documentElement.classList.toggle("bez-ruchu",!motion());
 }
 async function closeProfile(){
  if(!profile?.open)return;
  const closed=new Promise(resolve=>profile.addEventListener("close",resolve,{once:true}));
  profile.close();await closed;
  if(window.UIHistory?.settled)await Promise.race([window.UIHistory.settled(),new Promise(resolve=>setTimeout(resolve,700))]);
 }
 async function go(t,e){
  window.Micro?.from?.(e.clientX,e.clientY);
  if(t==="profil"){
   if(profile?.open)return;
   if(window.HerbyMapa?.isOpen())window.HerbyMapa.close(false);window.NazwyMapa?.close(false);window.Biogaz?.close(false);window.EnergiaPlan?.close(false);window.Inwestycje?.close(false); window.Potencjal?.close(false);window.Mieszkania?.close?.(false);window.PlanerFirmowy?.schowaj?.();window.Analiza?.close();
   if(window.PLOTS_GMINY?.current())return window.PLOTS_GMINY.openDetails();
   await window.Dashboard?.go?.("mapa");
   window.PLOTS?.showGmina?.();document.querySelector("#gminaCard input")?.focus();return;
  }
  navigator.vibrate?.(8);
  await closeProfile();
  if(window.HerbyMapa?.isOpen()){window.HerbyMapa.close(false);if(t==="mapa")return;}
  if(window.NazwyMapa?.isOpen()){window.NazwyMapa.close(false);if(t==="mapa")return;}
  if(window.Biogaz?.isOpen()){window.Biogaz.close(false);if(t==="mapa")return;}
  if(window.EnergiaPlan?.isOpen()){window.EnergiaPlan.close(false);if(t==="mapa")return;}
  if(window.Inwestycje?.isOpen()){window.Inwestycje.close(false);if(t==="mapa")return;}
  if(window.Analiza?.isOpen()){window.Analiza.close();if(t==="mapa")return;}
  if(window.Dashboard?.go)await window.Dashboard.go(t);
  else if(t==="mapa")window.PLOTS?.showGmina?.();
  sync();
 }
 nav.addEventListener("click",e=>{const t=e.target.closest("button[data-t]")?.dataset.t;if(t)void go(t,e);});
 async function help(){await closeProfile();window.PLOTS?.closeLayers?.();window.MPWstep?.pokaz();}
 nav.querySelector(".jak")?.addEventListener("click",help);
 document.addEventListener("click",e=>{
  if(e.target.closest("[data-atlas-help]"))help();
  const a=e.target.closest("a[data-gra]");if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||!window.Przejscie)return;
  e.preventDefault();const r=a.getBoundingClientRect();const keyboard=!e.clientX&&!e.clientY;
  window.Przejscie.do(a.href,{x:keyboard?r.left+r.width/2:e.clientX,y:keyboard?r.top+r.height/2:e.clientY,kolor:"#7DB36B",ruch:motion()});
 });
 window.PlotsState?.on(sync);
 // Profil jest natywnym dialogiem top layer. Przenieś ten sam (nie klonowany)
 // nagłówek do dialogu, żeby zakładki nadal były dostępne i nie duplikować ID.
 if(profile){
  const home=chrome.parentNode,after=chrome.nextSibling;
  const place=()=>{if(profile.open){if(chrome.parentNode!==profile)profile.append(chrome);}else if(chrome.parentNode!==home)home.insertBefore(chrome,after);sync();};
  new MutationObserver(place).observe(profile,{attributes:true,attributeFilter:["open"]});
  profile.addEventListener("close",place);place();
 }
 // Wstęp jest oddzielnym dialogiem; tylko logo i rzeczywiste API znajdują się pod nim.
 sync();
})();
