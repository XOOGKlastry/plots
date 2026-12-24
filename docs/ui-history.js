(function(){
  'use strict';
  // Keep transient panels in the same-document history, including Android Back.
  const entries=[];let serial=0,popping=false,pending=false,queued=[];
  const token=()=>history.state?.plotsSurfaceToken;
  function open(key,close,replace=false){
    if(pending){queued.push(()=>open(key,close,replace));return;}
    const top=entries.at(-1);if(top?.key===key&&!top.closed)return;
    const entry={key,close,id:'plots-'+Date.now()+'-'+(++serial),closed:false};
    const state={...history.state,plotsSurfaceToken:entry.id};
    try{if(replace&&top&&token()===top.id){entries.pop();history.replaceState(state,'');}else history.pushState(state,'');entries.push(entry);}catch(error){console.warn('Historia widoku:',error.message);}
  }
  function dismiss(key){
    if(popping)return;
    if(pending){queued.push(()=>dismiss(key));return;}
    const entry=entries.findLast(e=>e.key===key&&!e.closed);if(!entry)return;
    entry.closed=true;
    // Wpis pod innym panelem zostaje zamknięty i jest pomijany przy najbliższym cofnięciu.
    if(entry===entries.at(-1)&&token()===entry.id){pending=true;history.back();}
  }
  window.addEventListener('popstate',()=>{
    popping=true;const target=token();
    while(entries.length&&entries.at(-1).id!==target){const entry=entries.pop();if(!entry.closed)entry.close();}
    popping=false;
    if(entries.at(-1)?.closed&&entries.at(-1).id===target){pending=true;history.back();return;}
    pending=false;const tasks=queued;queued=[];tasks.forEach(task=>task());
  });
  window.UIHistory={open,dismiss,settled:()=>pending?new Promise(resolve=>queued.push(resolve)):Promise.resolve(),current:()=>entries.at(-1)?.key||null};
})();
