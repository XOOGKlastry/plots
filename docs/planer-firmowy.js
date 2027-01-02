/* Optional protected controls in the ordinary Atlas, without storing a password,
   token, private data or private layer configuration in the public bundle/cache. */
(function(){
 'use strict';
 const ORIGIN='https://planer-inwestycji.ofek485388.chatgpt.site';
 const DIRECT=ORIGIN+'/?mapa=1';
 let session=null,dialog,attempt=0,timer=0,controller=null,loading=false,privateClick=null;
 const $=s=>document.querySelector(s);
 function clearEntry(){try{const u=new URL(location.href);if(u.searchParams.get('widok')==='inwestycje')u.searchParams.delete('widok');u.searchParams.delete('inwestycje');history.replaceState(history.state,'',u);}catch{}}
 function lock(){if(!session)return;session=null;privateClick=null;clearTimeout(timer);controller?.abort();delete window.__paPrivateBridge;clearEntry();location.reload();}
 function active(){return !!session&&session.expiresAt>Date.now();}
 function openLayers(){const a=$('#pa-analysis-layers');if(!a)return;window.PLOTS?.openLayers?.();if($('#layerPanel')?.hidden)$('#layersFab')?.click();a.open=true;requestAnimationFrame(()=>a.scrollIntoView({block:'nearest'}));}
 async function authorized(path){if(!active()){lock();throw Error('Sesja wygasła');}const {token,release}=session;const res=await fetch(ORIGIN+'/_pa-app/'+release+'/'+path,{headers:{Authorization:'Bearer '+token},mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller?.signal});if(res.status===401){lock();throw Error('Sesja wygasła');}if(!res.ok)throw Error('Warstwa chwilowo niedostępna');return res;}
 async function attachAdapter(){
   znane=new Set(document.querySelectorAll?.(OKNA)||[]);let ready;
   const mounted=new Promise(resolve=>{ready=resolve;});
   const script=await authorized('atlas-invest.js');
   const code=await script.text();if(!code.includes('__paPrivateBridge')||!code.includes('pa-analysis-layers'))throw Error('Brak zgodnej wersji kontrolera');
   const bridge=Object.freeze({mode:'public-app',read:async file=>{if(!/^[a-z0-9][a-z0-9.-]{0,100}\.(?:json|geojson)$/.test(file))throw Error('Niedozwolony plik');return (await authorized('data/'+file)).json();},lock,ready,registerClick:fn=>{if(typeof fn==='function')privateClick=fn;}});
   window.__paPrivateBridge=bridge;
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   try{await new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=url;el.onload=()=>{el.remove();resolve();};el.onerror=()=>{el.remove();reject(Error('Kontroler niedostępny'));};document.head.append(el);});let t;try{await Promise.race([mounted,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Kontroler mapy nie jest gotowy')),30000);})]);}finally{clearTimeout(t);}}
   finally{URL.revokeObjectURL(url);delete window.__paPrivateBridge;}
   if(!$('#pa-analysis-layers'))throw Error('Kontroler nie jest gotowy');
   const entry=$('#paf-entry');if(entry)entry.querySelector('span').textContent='Analizy firmowe';
   openLayers();pilnujOkien();document.dispatchEvent?.(new CustomEvent('plots:firmowe'));
 }
 /* Prywatny kontroler sam tworzy okienka z legendą i kładzie je na mapie. Tutaj dostają miejsce planera: jedno okienko naraz, niższe, z przyciskiem chowania.
    Żadnych prywatnych nazw tu nie ma, rozpoznajemy tylko przedrostek „pa-” i to, że okienko doszło po odblokowaniu. */
 let chowane=false,obs=null,klatka=0,uchwyt=null,znane=new Set();
 const OKNA='[id^="pa-"],[class^="pa-"],[class*=" pa-"]';
 function okna(){const W=new Set();for(const e of document.querySelectorAll(OKNA)){if(znane.has(e)||/\bpa-(discovery|ds-|panel-links|gra|control|top)/.test(e.id+' '+e.getAttribute('class'))||e.closest('#layerPanel,#atlasNav,.maplibregl-map,.iv,.mz,.pt,.paf-lock')||/^(SCRIPT|STYLE|LINK)$/.test(e.tagName))continue;let w=null;for(let p=e;p&&p!==document.body;p=p.parentElement){if(p.classList.contains('paf-okno')||getComputedStyle(p).position==='fixed'&&!znane.has(p))w=p;}if(w)W.add(w);}return [...W];}
 const widac=e=>{const r=e.getBoundingClientRect();return r.width>=200&&r.height>=100&&getComputedStyle(e).visibility!=='hidden';};
 function uklad(){klatka=0;if(!active()||!document.body)return;const L=okna(),b=document.body.classList;for(const e of L)if(!e.classList.contains('paf-okno')&&widac(e))e.classList.add('paf-okno');
  b.remove('paf-zw');const jest=L.some(e=>e.classList.contains('paf-okno')&&widac(e));if(!jest)chowane=false;b.toggle('paf-zw',jest&&chowane);b.toggle('paf-on',jest&&!chowane);
  if(!uchwyt){uchwyt=document.createElement('button');uchwyt.type='button';uchwyt.className='paf-uchwyt';uchwyt.addEventListener('click',()=>{chowane=!chowane;uklad();});document.body.append(uchwyt);}
  uchwyt.hidden=!jest;const n=chowane?'Pokaż legendę':'Schowaj legendę';if(uchwyt.textContent!==n)uchwyt.textContent=n;const o=!chowane&&L.find(e=>e.classList.contains('paf-okno')&&widac(e)),g=o&&innerWidth<768?Math.max(8,o.getBoundingClientRect().top-44)+'px':'';if(uchwyt.style.top!==g)uchwyt.style.top=g;
  obs?.takeRecords();}
 const pilnuj=()=>{if(!klatka)klatka=requestAnimationFrame(uklad);};
 function pilnujOkien(){if(obs||typeof MutationObserver!=='function')return;const s=document.createElement('style');s.textContent='.paf-okno.paf-okno{position:fixed!important;z-index:8!important;inset:78px auto auto calc(20px + env(safe-area-inset-left,0px))!important;width:410px!important;max-width:calc(100vw - 40px)!important;height:auto!important;max-height:calc(100dvh - 98px)!important;margin:0!important;transform:none!important;overflow:auto!important;overscroll-behavior:contain;box-sizing:border-box!important}body.paf-on :is(.iv,.mz,.pt){display:none!important}body.paf-zw .paf-okno{display:none!important}.paf-uchwyt{position:fixed;z-index:9;left:calc(442px + env(safe-area-inset-left,0px));top:78px;min-height:38px;padding:0 14px;border:0;border-radius:19px;background:#254b5d;color:#fff;box-shadow:0 2px 10px #18252b44;font:650 13.5px var(--ui,system-ui,sans-serif);cursor:pointer}.paf-uchwyt[hidden],body.layers-open .paf-uchwyt{display:none}.paf-uchwyt:focus-visible{outline:3px solid #8cc4d5;outline-offset:2px}@media(max-width:767px){.paf-okno.paf-okno{inset:auto 8px calc(70px + env(safe-area-inset-bottom,0px)) 8px!important;width:auto!important;max-width:none!important;max-height:42dvh!important}.paf-uchwyt,body.paf-zw:is(.inwest-on,.mieszkania-on,.potencjal-on) .paf-uchwyt{left:12px}body.paf-zw .paf-uchwyt{top:calc(66px + env(safe-area-inset-top,0px))}body.paf-zw:is(.inwest-on,.mieszkania-on,.potencjal-on) .paf-uchwyt{top:calc(12px + env(safe-area-inset-top,0px))}}';document.head.append(s);
  obs=new MutationObserver(pilnuj);obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','style','open']});addEventListener('resize',pilnuj);pilnuj();}
 /* te same włączniki, które są w kontrolerze warstw, do pokazania w planerze */
 const pola=()=>active()?[...document.querySelectorAll('#pa-analysis-layers input[type=checkbox]')]:[];
 const nazwaPola=i=>{const l=i.closest('label')||document.querySelector('label[for="'+i.id+'"]')||i.closest('.layer-entry');if(!l)return i.getAttribute('aria-label')||'';const k=l.cloneNode(true);k.querySelectorAll('small,svg,input,em').forEach(e=>e.remove());return k.textContent.replace(/\s+/g,' ').trim()||i.getAttribute('aria-label')||'';};
 const warstwy=()=>pola().map((i,n)=>({i:n,n:nazwaPola(i),on:i.checked})).filter(w=>w.n);
 const przelacz=n=>{pola()[n]?.click();};
 document.addEventListener('change',e=>{if(active()&&e.target.closest?.('#pa-analysis-layers'))document.dispatchEvent(new CustomEvent('plots:firmowe'));});
 /* przy kopiowaniu z telefonu wchodzą spacje i długie myślniki; w haśle ich nie ma */
 const czyste=s=>s.replace(/[\s\u200b-\u200d\u2060\ufeff]/g,'').replace(/[\u2010-\u2015\u2212]/g,'-');
 function makeDialog(){
  const style=document.createElement('style');style.textContent='.paf-lock{box-sizing:border-box;width:min(420px,calc(100vw - 28px));border:0;border-radius:22px;padding:24px;color:var(--text,#1d262a);background:var(--surface,#fff);box-shadow:0 12px 40px #18252b44;font:16px/1.5 var(--ui,system-ui,sans-serif)}.paf-lock::backdrop{background:#142c3877}.paf-lock h2{font-size:23px;margin:0 0 7px}.paf-lock p{margin:0 0 14px}.paf-lock label{display:block;font-weight:650;margin-bottom:6px}.paf-lock input{box-sizing:border-box;width:100%;min-height:48px;padding:10px 12px;font:inherit;border:1px solid #b0bec3;border-radius:12px;background:#fff;color:#15232b}.paf-lock .paf-pokaz{display:flex;align-items:center;gap:9px;min-height:44px;margin:4px 0 0;font-weight:500;cursor:pointer}.paf-lock .paf-pokaz input{width:20px;min-height:20px;height:20px;margin:0;padding:0}.paf-lock .paf-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.paf-lock button,.paf-lock a{min-height:44px;padding:10px 14px;font:inherit;box-sizing:border-box;border:0;border-radius:12px;color:#24596d;background:#edf2f2;text-decoration:none;cursor:pointer}.paf-lock button[type=submit]{background:#306078;color:#fff;font-weight:650;flex:1}.paf-lock .paf-status{color:#a53824;min-height:22px;margin-top:9px;font-size:14px}.paf-lock .paf-fallback{display:block;font-size:14px;margin-top:8px;text-align:center}.paf-lock :focus-visible{outline:3px solid #8cc4d5;outline-offset:2px}';document.head.append(style);
  dialog=document.createElement('dialog');dialog.className='paf-lock';dialog.setAttribute('aria-labelledby','paf-title');dialog.innerHTML='<h2 id="paf-title">Tryb firmowy</h2><p>Wpisz hasło, aby odblokować prywatne warstwy na tej mapie.</p><form><label for="paf-pass">Hasło dostępu</label><input id="paf-pass" name="password" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="128" required><label class="paf-pokaz"><input type="checkbox" data-paf-pokaz>Pokaż hasło</label><div class="paf-actions"><button type="submit">Odblokuj</button><button type="button" data-paf-cancel>Anuluj</button></div><div class="paf-status" role="status" aria-live="polite"></div></form><a class="paf-fallback" href="'+DIRECT+'">Otwórz chronioną mapę osobno</a>';
  document.body.append(dialog);const form=dialog.querySelector('form'),pass=form.elements.password,status=dialog.querySelector('.paf-status'),submit=form.querySelector('button[type=submit]');
  const oko=dialog.querySelector('[data-paf-pokaz]');if(oko)oko.onchange=()=>{pass.type=oko.checked?'text':'password';};
  dialog.querySelector('[data-paf-cancel]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{pass.value='';pass.type='password';if(oko)oko.checked=false;if(loading&&session&&!$('#pa-analysis-layers')){lock();return;}if(!session){attempt++;controller?.abort();loading=false;submit.disabled=false;}});
  form.addEventListener('submit',async e=>{e.preventDefault();if(loading||!pass.value)return;loading=true;submit.disabled=true;status.textContent='Sprawdzam dostęp…';const mine=++attempt;controller=new AbortController();let password=czyste(pass.value);pass.value='';
    try{const response=await fetch(ORIGIN+'/_pa-app/login',{method:'POST',body:new URLSearchParams({password}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});password='';if(mine!==attempt||!dialog.open)return;
      if(response.status===401){status.textContent='Nieprawidłowe hasło.';return;}if(response.status===429){status.textContent='Zbyt wiele prób. Odczekaj minutę.';return;}if(!response.ok)throw Error('Dostęp chwilowo niedostępny');
      const grant=await response.json();if(mine!==attempt||!dialog.open)return;if(typeof grant.token!=='string'||grant.token.length>2048||!/^[a-f0-9]{64}$/.test(grant.release)||!Number.isSafeInteger(grant.expiresAt)||grant.expiresAt<=Date.now()||grant.expiresAt>Date.now()+3700000)throw Error('Nieprawidłowa sesja');
      session={token:grant.token,release:grant.release,expiresAt:grant.expiresAt};timer=setTimeout(lock,Math.max(1,session.expiresAt-Date.now()));status.textContent='Wczytuję prywatny kontroler…';
      await attachAdapter();clearEntry();if(dialog.open)dialog.close();window.PLOTS?.toast?.('Tryb firmowy odblokowany.');
    }catch(error){password='';if(mine!==attempt||error?.name==='AbortError')return;if(session){lock();return;}status.textContent='Nie udało się odblokować. Spróbuj ponownie albo otwórz chronioną mapę osobno.';}finally{password='';if(mine===attempt){loading=false;submit.disabled=false;}}
  });
 }
 function open(){if(location.origin!=='https://xoogklastry.github.io'){location.href=DIRECT;return;}if(active()){if(!loading)openLayers();return;}if(session){lock();return;}if(!dialog)makeDialog();if(!dialog.open){dialog.querySelector('.paf-status').textContent='';dialog.showModal();dialog.querySelector('#paf-pass').focus();}}
 // One discreet lock entry in the existing layer controller. No extra module/tab
 // and no private layer labels are created until authentication succeeds.
 function mountEntry(){const panel=$('#layerPanel'),head=panel?.querySelector('.section-head');if(!panel||!head||$('#paf-entry'))return;const b=document.createElement('button');b.type='button';b.id='paf-entry';b.className='to-stats';b.setAttribute('aria-label','Dostęp firmowy');b.style.cssText='display:flex;align-items:center;gap:8px;min-height:44px;width:calc(100% - 24px);margin:8px 12px;border:0;border-radius:12px;background:#eef3f5;color:#254b5d;padding:8px 12px;font:650 14px var(--ui,system-ui,sans-serif);text-align:left;cursor:pointer';b.innerHTML=(window.Icons?.svg('lock-key')||'')+'<span>Dostęp firmowy</span>';b.addEventListener('click',open);head.after(b);}
 document.addEventListener('plots:layers-ready',mountEntry);if($('#layerPanel'))mountEntry();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session&&!active())lock();});
 window.PlanerFirmowy=Object.freeze({open,warstwy,przelacz,schowaj:()=>{if(!active())return;chowane=true;uklad();},handleClick:e=>active()&&privateClick?!!privateClick(e):false});
})();
