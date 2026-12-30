(function(){
 'use strict';
 const panel=document.getElementById('layerPanel'),icon=window.Icons.svg;
 function group(element,label,name){
  const details=document.createElement('details');details.className='layer-section';
  details.innerHTML=`<summary>${icon(name)}<span>${label}</span><small class="group-count"></small>${icon('caret-down','section-chevron')}</summary><div class="layer-section-body"></div>`;
  element.before(details);details.lastElementChild.append(element);details.addEventListener('toggle',()=>{if(details.open&&!document.getElementById('layerFilter').value.trim())panel.querySelectorAll('.layer-section').forEach(d=>{if(d!==details)d.open=false;});});return details;
 }
 const LOOK={lyrDz:['squares-four','#30b0c7'],lyrParcelColors:['palette','#ff9f0a'],lyrAdr:['map-pin','#ff3b30'],lyrOrthoLabels:['list-bullets','#64748b'],'plan-mpzp':['map-trifold','#0a84ff'],'plan-pog':['file-text','#5e5ce6'],'plan-pog-draft':['file-text','#bf5af2'],'plan-granice':['squares-four','#306078'],surPrices:['coins','#30d158'],poiAll:['storefront','#d6336c'],lyrAnim:['play','#8e8e93']};
 // Istniejące, rzeczywiste kadry warstw z Atlasu; bez sztucznych miniatur i bez pobierania nowych serwisów na starcie.
 const PREVIEWS={lyrDz:"img/widok/t-adres.webp",lyrAdr:"img/widok/t-adres.webp","plan-mpzp":"img/widok/t-plan.webp",surPrices:"img/widok/t-ceny.webp","terr-powodz":"img/widok/t-powodz.webp","terr-osuwiska":"img/widok/t-osuwiska.webp","x-stare-mapy":"img/widok/t-stare.webp","x-herby":"img/widok/t-herby.webp","x-urbex":"img/widok/t-urbex.webp","en-moce":"img/widok/t-moce.webp","en-miejsca":"img/widok/t-miejsca.webp","en-pog":"img/widok/t-pog.webp","x-cieniowanie":"img/podklady/m/nmt-00dffad.webp"};
 function decorate(){panel.querySelectorAll('.layer-entry label.sw').forEach(l=>{
  const input=l.querySelector('input'),look=input&&((window.LayerLook||{})[input.id]||LOOK[input.id]);
  if(!look||l.querySelector('.lk-ic'))return;
  const ic=document.createElement('span');ic.className='lk-ic';ic.style.setProperty('--c',look[1]);ic.innerHTML=icon(look[0]);
  const preview=PREVIEWS[input.id],img=preview||(window.LayerImg||{})[input.id];if(img){const el=document.createElement('img');el.src=img;el.alt="";el.loading="lazy";el.decoding="async";el.className="lk-img";el.onerror=()=>el.remove();ic.append(el);if(preview){ic.classList.add("lk-preview");ic.title="Przykładowy kadr tej warstwy (inne miejsce może wyglądać inaczej)";}}
  l.insertBefore(ic,l.querySelector('div'));
 });}

 function counts(){panel.querySelectorAll('.layer-section').forEach(d=>{const n=d.querySelectorAll('.layer-entry input[type=checkbox]:checked:not(#lyrAnim,#lyrAdr,#lyrOrthoLabels)').length;d.classList.toggle('ma-wl',n>0);d.querySelector('.group-count').textContent=n?n+(n===1?' włączona':n%10>1&&n%10<5&&(n%100<12||n%100>14)?' włączone':' włączonych'):'';});}
 function setup(){
  if(panel.dataset.grouped||!document.getElementById('surPrices')||!document.getElementById('plan-mpzp'))return;
  panel.dataset.grouped='true';

  group(document.getElementById('planningLayers'),'Planowanie przestrzenne','map-trifold');
  if(document.getElementById('investmentLayers'))group(document.getElementById('investmentLayers'),'Planowanie inwestycji','crane');
  if(document.getElementById('terrainLayers'))group(document.getElementById('terrainLayers'),'Dane o terenie','mountains');
  if(document.getElementById('energyLayers'))group(document.getElementById('energyLayers'),'Energetyka','lightning');
  if(document.getElementById('resourceLayers'))group(document.getElementById('resourceLayers'),'Wiatr i słońce','wind');
  if(document.getElementById('airLayers'))group(document.getElementById('airLayers'),'Jakość powietrza','cloud');
  for(const [id,t,ic] of [['transportLayers','Drogi i kolej','road-horizon'],['limitLayers','Lotnictwo, wojsko, przesył','airplane-tilt'],['heritageLayers','Zabytki','castle-turret'],['sportLayers','Sport, imprezy i noclegi','soccer-ball'],['workLayers','Fabryki, kopalnie, rolnictwo','factory'],['urbexLayers','Opuszczone miejsca','warning']]){const el=document.getElementById(id);if(el)group(el,t,ic);}
  {const yt=document.getElementById('youtubeLayers'),cu=document.getElementById('curioLayers');if(yt&&cu){const fun=document.createElement('div');fun.id='funLayers';fun.className='layer-group fun-group';cu.before(fun);fun.append(yt,cu);group(fun,'4FUN','sparkle').classList.add('fun-section');const h=yt.querySelector(':scope > h3');if(h&&!h.querySelector('.yt-logo'))h.insertAdjacentHTML('afterbegin','<svg class="yt-logo" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#ff0000"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>');}}
  if(document.getElementById('poiLayers'))group(document.getElementById('poiLayers'),'Usługi i miejsca','storefront');
  const services=document.getElementById('surroundingsLayers'),priceEntry=document.getElementById('surPrices').closest('.layer-entry'),legend=document.getElementById('priceLegend');
  const prices=document.createElement('div');prices.id='priceLayers';prices.className='layer-group';services.after(prices);prices.append(priceEntry,legend);
  group(prices,'Ceny nieruchomości','buildings');
  const settings=document.createElement('div');settings.className='layer-settings';panel.querySelector('#noLayers').after(settings);
  const cadastral=document.getElementById('cadastralLayers'),dz=window.WYDANIE==='dzialki';if(!dz){cadastral.remove();document.getElementById('legendDetails')?.remove();}else{cadastral.querySelector('h3').textContent='Działki';document.querySelector('#bmBox').after(cadastral);
  // Ownership colours: always visible (a phone tap near its edge can snap to the parcel switch, which used to hide this row); switching colours on also turns parcels on.
  const dzToggle=document.getElementById('lyrDz'),colors=document.createElement('div');colors.className='layer-entry layer-sub';colors.dataset.keywords='własności własność kolory działek grupy rejestrowe';colors.innerHTML='<label class="sw"><input type="checkbox" id="lyrParcelColors"><span></span><div>Własności<small>Koloruje działki według grup rejestrowych</small></div></label>';dzToggle.closest('.layer-entry').after(colors);
  const legendBox=document.getElementById('legendDetails');if(legendBox){legendBox.open=false;colors.append(legendBox);}
  const colorToggle=colors.querySelector('input');function syncColors(){colors.hidden=false;if(legendBox)legendBox.hidden=!colorToggle.checked;}
  colorToggle.checked=PLOTS.store.get('parcelColors','outline')==='groups';colorToggle.onchange=()=>{if(colorToggle.checked&&!dzToggle.checked){dzToggle.checked=true;dzToggle.dispatchEvent(new Event('change',{bubbles:true}));}PLOTS.setParcelColors(colorToggle.checked?'groups':'outline');syncColors();};dzToggle.addEventListener('change',syncColors);document.addEventListener('plots:parcel-colors',e=>{colorToggle.checked=e.detail==='groups';syncColors();});syncColors();}
  // One tap turns every overlay off (parcels, addresses, plans, terrain, services); names on imagery stay.
  const off=document.createElement('button');off.type='button';off.id='layersOff';off.className='layers-off';
  document.querySelector('#bmBox').after(off); // map-polish.js przenosi go do nagłówka listy włączonych warstw
  const onBoxes=()=>[...panel.querySelectorAll('.layer-entry input[type=checkbox]:checked')].filter(i=>i.id!=='lyrParcelColors'&&i.id!=='lyrAdr'&&i.id!=='lyrAnim');
  function syncOff(){const n=onBoxes().length;off.disabled=!n;off.textContent='Wyłącz wszystkie';}
  // Ręczne wyłączanie z daleka zostawia działki: nie ma ich wtedy na liście włączonych. Prezentacja i struktura gminy klikają z kodu i gaszą wszystko.
  off.onclick=e=>{const bezDzialek=e?.isTrusted&&PLOTS.map.getZoom()<13,c=document.getElementById('lyrParcelColors');if(c?.checked&&!bezDzialek){c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));}onBoxes().filter(i=>!bezDzialek||i.id!=='lyrDz').forEach(i=>{i.checked=false;i.dispatchEvent(new Event('change',{bubbles:true}));});syncOff();};
  panel.addEventListener('change',()=>setTimeout(syncOff));syncOff();
  const range=document.querySelector('#cadastralLayers .range');if(range)settings.append(range);
  for(const el of [...panel.children])if(el.id==='legendDetails'||el.id==='installApp'||el.id==='jakToDziala'||el.matches('p.source-note'))settings.append(el);
  group(settings,'Wygląd i informacje','sliders-horizontal');
  panel.querySelectorAll('.layer-section .layer-group>h3').forEach(h=>h.hidden=true);
  const source=document.getElementById('networkSource');if(source){const details=document.createElement('details');details.className='layer-source';details.innerHTML='<summary>Źródło danych</summary>';source.before(details);details.append(source);}
  const general=document.createElement('div');general.id='layerMapSettings';const header=panel.querySelector('.section-head');for(const el of [...panel.children])if(el!==header&&el!==services)general.append(el);panel.append(general);services.hidden=true;
  window.LayerControls={show(mode){if(mode==='access'){window.DistanceModule?.open();}else panel.scrollTop=0;}};
  document.dispatchEvent(new Event('plots:layers-ready'));
  panel.addEventListener('change',counts);counts();observer.disconnect();decorate();setTimeout(decorate,1500);

 }
 const observer=new MutationObserver(setup);observer.observe(panel,{childList:true,subtree:true});setup();
 document.getElementById('layerFilter').addEventListener('input',e=>{
  const q=e.target.value.trim();if(!q)return;
  panel.querySelectorAll('.layer-section').forEach(d=>{const rows=[...d.querySelectorAll('.layer-entry')];if(rows.length){d.hidden=!rows.some(el=>!el.hidden);if(!d.hidden)d.open=true;}});
 });
 document.getElementById('layerFilter').addEventListener('input',e=>{if(!e.target.value.trim())panel.querySelectorAll('.layer-section').forEach(d=>d.hidden=false);});
})();
