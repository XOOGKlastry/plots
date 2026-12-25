/* Polski Atlas: wspólne stany interfejsu. Nie imitujemy mapy, gdy WebGL nie działa. */
(function(root){
  'use strict';
  const d=root.document;
  const gpuError=e=>/Failed to initialize WebGL|Could not create a WebGL context|WebGL context creation failed/i.test(String(e?.message||'')+' '+String(e?.error?.message||''));
  function show(reason){
    const map=d.getElementById('map');
    if(!map || root.PLOTS?.map || d.getElementById('atlas-map-unavailable'))return false;
    const card=d.createElement('section');
    card.id='atlas-map-unavailable';card.className='atlas-map-unavailable';card.setAttribute('role','status');card.setAttribute('aria-live','polite');
    card.innerHTML='<img src="mapapolski/logo.svg" alt="Polski Atlas" width="224" height="34"><h2>Mapa nie może się wyświetlić</h2><p>Ta przeglądarka nie uruchomiła grafiki WebGL, potrzebnej do działania interaktywnej mapy. Odśwież stronę lub sprawdź akcelerację sprzętową przeglądarki.</p><div class="atlas-unavailable-actions"><button type="button" class="primary">Spróbuj ponownie</button><a href="https://xoogklastry.github.io/Miasta-pl/">Otwórz The Game</a></div>';
    card.dataset.reason=reason;card.querySelector('button').addEventListener('click',()=>root.location.reload());map.appendChild(card);return true;
  }
  root.addEventListener('error',e=>{if(gpuError(e))show('webgl');});
  // MapLibre może zwrócić błąd pochodzący z innej domeny bez treści komunikatu.
  // Po zakończeniu głównych skryptów sprawdź tylko sytuację, w której mapa rzeczywiście nie powstała.
  d.addEventListener('DOMContentLoaded',()=>{
    if(root.PLOTS?.map || !root.maplibregl || d.getElementById('atlas-map-unavailable'))return;
    let canvas,ctx;
    try{canvas=d.createElement('canvas');ctx=canvas.getContext('webgl2')||canvas.getContext('webgl');}catch(e){ctx=null;}
    if(!ctx)show('webgl');else try{ctx.getExtension('WEBGL_lose_context')?.loseContext();}catch(e){}
  });
  if(typeof module==='object'&&module.exports)module.exports={gpuError,show};
})(typeof window==='object'?window:globalThis);
