/* Odczyt tekstu opowieści przez dostępny głos urządzenia użytkownika.
   Treść pochodzi wyłącznie z wyrenderowanego kroku; lektor nie generuje faktów ani nie zapisuje audio. */
(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AsystentLektor=api.create(root);
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 function chunks(text,max=220){
   const words=String(text||"").replace(/\s+/g," ").trim().split(" "),out=[];let acc="";
   for(const word of words){if(!word)continue;if(acc&&acc.length+word.length+1>max){out.push(acc);acc="";}acc+=(acc?" ":"")+word;}
   if(acc)out.push(acc);return out;
 }
 function textOf(card){
   const title=card.querySelector(".op-sc h2")?.textContent?.trim()||"";
   const paras=[...card.querySelectorAll(".op-sc .op-t,.op-sc .op-top li")].map(e=>e.textContent.trim()).filter(x=>x&&!/^Wczytuję|^Nie udało się wczytać|^Loading|^Could not load/.test(x));
   return title&&paras.length?[title+".",...paras].join(" "):"";
 }
 function create(win){
   const synth=win.speechSynthesis;
   const supported=!!synth&&typeof win.SpeechSynthesisUtterance==="function";
   const en=!!win.Jezyk?.en,JEZ=en?"en":"pl";let karta=null;
   let key="",text="",enabled=false,playing=false,token=0,button=null,status="";
   function update(){
     if(!button)return;
     button.dataset.speaking=playing?"1":"0";button.setAttribute("aria-pressed",String(enabled));
     button.setAttribute("aria-label",enabled?"Wyłącz czytanie Asystenta":"Posłuchaj Asystenta — przeczytaj opowieść");
     button.title=status||(enabled?(playing?"Czytam… kliknij, aby zatrzymać":"Lektor włączony. Czytam kolejny krok po przejściu."):"Posłuchaj opowieści");
     const label=button.querySelector(".as-lektor-label");if(label)label.textContent=enabled?(playing?"Stop":"Lektor wł."):"Czytaj";
   }
   function cancel(){token++;if(playing&&synth)synth.cancel();playing=false;update();}
   function stop(){enabled=false;cancel();key="";text="";status="";button=null;}
   function prepare(next){if(key!==next){cancel();key=next;text="";status="";}}
   function speak(){
     if(!supported||!enabled||!text)return;
     const voices=synth.getVoices?.()||[],pl=voices.filter(v=>(v.lang||"").toLowerCase().split(/[-_]/)[0]===JEZ),voice=pl.find(v=>v.localService)||pl[0];
     if(voices.length&&!voice){enabled=false;status=en?"There is no English voice on this device. Add one in the speech settings.":"Brak polskiego głosu w urządzeniu. Dodaj głos polski w ustawieniach czytania.";win.PLOTS?.toast?.(status,5000);update();return;}
     cancel();if(en&&karta?.isConnected)text=textOf(karta)||text;const run=++token,segments=chunks(text);let i=0;playing=true;status="";update();
     const next=()=>{if(run!==token||!enabled)return;if(i>=segments.length){playing=false;update();return;}
       const u=new win.SpeechSynthesisUtterance(segments[i++]);u.lang=en?"en-GB":"pl-PL";if(voice)u.voice=voice;u.rate=1;u.pitch=1;
       u.onend=()=>{if(run===token)next();};
       u.onerror=()=>{if(run!==token)return;playing=false;enabled=false;status="Nie udało się uruchomić głosu. Spróbuj ponownie lub sprawdź ustawienia urządzenia.";update();win.PLOTS?.toast?.(status);};
       try{synth.speak(u);}catch{u.onerror();}
     };
     next();
   }
   function render(card,nextKey){
     const current=key,was=playing;prepare(nextKey);
     const v=textOf(card);if(!v)return;karta=card;const changed=v!==text;text=v;
     const head=card.querySelector(".op-k");if(!head)return;
     button=win.document.createElement("button");button.type="button";button.className="as-lektor";
     button.innerHTML='<img src="mapapolski/asystent.svg?v=4" alt=""><span class="as-lektor-label">Czytaj</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l4 4V6l-4 4H4m10-1a4 4 0 0 1 0 6m2-9a7 7 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
     head.append(button);
     if(!supported){button.disabled=true;button.setAttribute("aria-label","Czytanie niedostępne w tej przeglądarce");button.title="Czytanie niedostępne w tej przeglądarce";return;}
     button.onclick=e=>{e.stopPropagation();status="";if(enabled){enabled=false;cancel();}else{enabled=true;speak();}update();};
     update();
     const rusz=()=>en?win.setTimeout(speak,80):speak();
     if(enabled&&(current!==nextKey||changed)&&!was&&!playing)rusz();
     // W następnym kroku prepare() wcześniej zatrzymało poprzednie nagranie; audio wznawia się dopiero po renderze.
     else if(enabled&&changed&&current!==nextKey)rusz();
   }
   return {prepare,render,stop,speaking:()=>playing,supported:()=>supported};
 }
 return {chunks,textOf,create};
});
