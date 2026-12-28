(function(root){
  "use strict";
  const dateParts = date => Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date).map(p=>[p.type,+p.value]));
  const dayIndex = (date,count) => {const {year,month,day}=dateParts(date);const n=Date.UTC(year,month-1,day)/86400000;return ((n%count)+count)%count;};
  const choose=(topics,id,date=new Date())=>topics.find(t=>t.id===id)||topics[dayIndex(date,topics.length)];
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function topicUrl(base,id,en){const u=new URL("pigulka.html",base);u.searchParams.set("temat",id);if(en)u.searchParams.set("lang","en");return u.href;}
  function mapUrl(t,en){return "?stat="+encodeURIComponent(t.key)+"&rok="+t.year+(en?"&lang=en":"");}
  async function share(nav,url,title){if(nav.share){try{await nav.share({title,url});return "shared";}catch(e){if(e.name==="AbortError")return "cancelled";}}try{await nav.clipboard.writeText(url);return "copied";}catch{return "fallback";}}
  const api={dayIndex,choose,topicUrl,mapUrl,share,escape};
  if(typeof module==="object"&&module.exports){module.exports=api;return;}
  const $=s=>document.querySelector(s),params=new URLSearchParams(location.search);
  let lang=params.get("lang");if(!lang){try{lang=localStorage.getItem("mp.jezyk");}catch{}}
  const en=lang==="en";const L=(pl,eng)=>en?eng:pl;
  const format=(n,d=0)=>new Intl.NumberFormat(en?"en-GB":"pl-PL",{maximumFractionDigits:d}).format(n);
  const label=t=>t.label[en?1:0], unit=t=>t.unit[en?1:0], enc=escape;
  const link=(x)=>"./?q="+encodeURIComponent(x.k)+"&tab=przeglad"+(en?"&lang=en":"");
  const setText=(id,text)=>{$(id).textContent=text;};
  function render(t,today,topics){
    const isToday=t===today,date=new Intl.DateTimeFormat(en?"en-GB":"pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"}).format(new Date());
    const place=(r,high)=>{const title=high?L("Największa wartość","Highest value"):L("Najmniejsza wartość","Lowest value"); const bar=t.hi.value>0?100*r.value/t.hi.value:0;
      const tie=r.ties>1?L(" · razem "+r.ties+" gmin z tą wartością"," · "+r.ties+" municipalities tied"):"";
      return '<div class="place'+(high?'':' low')+'"><small>'+enc(title+tie)+'</small><h3>'+enc(r.n)+'</h3><span class="number">'+enc(format(r.value,t.digits))+'</span><span class="unit">'+enc(unit(t))+'</span><div class="track" aria-hidden="true"><i style="--value:'+bar+'%"></i></div><a href="'+enc(link(r))+'">'+L("Profil gminy","Municipality profile")+' →</a></div>';};
    const todayText=isToday?L("Temat dnia · "+date,"Topic of the day · "+date):L("Z katalogu porównań","From the comparisons catalogue");
    const coverage=L("GUS BDL · stan danych: ","Statistics Poland · data year: ")+t.year+" · "+format(t.count)+"/"+format(t.total)+L(" gmin z danymi"," municipalities with data");
    $("#daily").innerHTML='<div class="tag">'+enc(todayText)+'</div><h2>'+enc(label(t))+'</h2><p class="meta">'+enc(coverage)+'</p><div class="comparison">'+place(t.hi,true)+place(t.lo,false)+'</div><p class="median">'+L("Mediana gmin z danymi: ","Median among municipalities with data: ")+'<b>'+enc(format(t.median,t.digits))+' '+enc(unit(t))+'</b></p><div class="actions">'+(t.map?'<a class="btn primary" href="./'+enc(mapUrl(t,en))+'">'+L("Zobacz mapę Polski","Explore the map of Poland")+' →</a>':'')+'<button class="btn" type="button" id="share">'+L("Udostępnij link","Share link")+'</button><button class="btn" type="button" id="card-open">'+L("Karta do udostępnienia","Shareable card")+'</button></div><div class="card-panel" id="card-panel" hidden><h3>'+L("Podgląd karty","Card preview")+'</h3><div class="actions" role="group" aria-label="Format"><button type="button" class="btn" data-format="9:16" aria-pressed="true">9:16</button><button type="button" class="btn" data-format="1:1" aria-pressed="false">1:1</button></div><p id="card-status" role="status"></p><img id="card-preview" width="1080" height="1920" alt="'+L("Graficzne porównanie dwóch gmin","Graphical comparison of two municipalities")+'" hidden><div class="actions"><a id="card-download" class="btn primary" download hidden>'+L("Pobierz PNG","Download PNG")+'</a><button type="button" class="btn" id="card-share" hidden>'+L("Udostępnij PNG","Share PNG")+'</button><button type="button" class="btn" id="card-close">'+L("Zamknij podgląd","Close preview")+'</button></div></div><p id="status" class="status" role="status"></p><input class="url" id="share-url" readonly hidden aria-label="'+L("Link do porównania","Comparison link")+'"><p class="source">'+L("Porównanie jednostek z dostępną wartością w tym samym roku; nie jest to ocena jakości życia. Źródło: GUS BDL, zmienne ","Comparison of units with an available value for the same year; not a quality-of-life score. Source: Statistics Poland, BDL variables ")+t.source.map(id=>'<a href="https://bdl.stat.gov.pl/api/v1/variables/'+id+'">'+id+'</a>').join("")+'</p>';
    $("#topics").innerHTML=topics.map(s=>'<a href="'+enc(topicUrl(document.baseURI,s.id,en))+'"'+(s===t?' aria-current="page"':'')+'>'+enc(label(s))+'</a>').join("");
    $("#share").addEventListener("click",async()=>{const url=topicUrl(document.baseURI,t.id,en);const result=await share(navigator,url,label(t)+" | Polski Atlas");if(result==="copied"){$("#share-url").hidden=true;setText("#status",L("Skopiowano link","Link copied"));}else if(result==="fallback"){$("#share-url").hidden=false;$("#share-url").value=url;$("#share-url").select();$("#share-url").focus();setText("#status",L("Skopiuj zaznaczony link","Copy the selected link"));}});
    let file=null,blobUrl=null,busy=false,cardFormat="9:16";
    const panel=$("#card-panel"),open=$("#card-open"),preview=$("#card-preview"),download=$("#card-download"),fileShare=$("#card-share");
    function closeCard(){panel.hidden=true;open.focus();}
    $("#card-close").addEventListener("click",closeCard);
    const choices=[...panel.querySelectorAll("[data-format]")];
    const renderCard=async(next=cardFormat)=>{
      if(busy)return;if(file&&next===cardFormat)return;cardFormat=next;file=null;preview.hidden=true;download.hidden=true;fileShare.hidden=true;
      choices.forEach(b=>{b.disabled=true;b.setAttribute("aria-pressed",String(b.dataset.format===cardFormat));});
      busy=true;open.disabled=true;setText("#card-status",L("Przygotowuję kartę…","Preparing card…"));
      try{
        const blob=await root.PigulkaCard.render(t,{url:topicUrl(document.baseURI,t.id,en),en,format:cardFormat});
        file=new File([blob],"polskiatlas-"+t.id+"-"+cardFormat.replace(":","x")+".png",{type:"image/png"});
        if(blobUrl)URL.revokeObjectURL(blobUrl);
        blobUrl=URL.createObjectURL(blob);preview.src=blobUrl;preview.width=1080;preview.height=cardFormat==="1:1"?1080:1920;preview.hidden=false;download.href=blobUrl;download.download=file.name;download.hidden=false;
        try{fileShare.hidden=!navigator.share||!navigator.canShare?.({files:[file]});}catch{fileShare.hidden=true;}
        setText("#card-status", (cardFormat==="1:1"?"1080 × 1080":"1080 × 1920")+L(" px · gotowe do zapisania"," px · ready to save"));
      }catch{setText("#card-status",L("Nie udało się przygotować PNG. Spróbuj ponownie lub udostępnij link.","Could not prepare PNG. Retry or share the link."));}
      finally{busy=false;open.disabled=false;choices.forEach(b=>b.disabled=false);}
    };
    open.addEventListener("click",()=>{panel.hidden=false;panel.scrollIntoView({block:"start"});renderCard();});choices.forEach(b=>b.onclick=()=>renderCard(b.dataset.format));
    fileShare.addEventListener("click",async()=>{if(!file)return;const outcome=await root.PigulkaCard.shareFile(navigator,file,topicUrl(document.baseURI,t.id,en),label(t)+" | Polski Atlas");if(outcome==="unsupported")setText("#card-status",L("Ta przeglądarka nie udostępnia pliku. Pobierz PNG.","This browser cannot share the file. Download the PNG."));});
    window.addEventListener("pagehide",e=>{if(!e.persisted&&blobUrl)URL.revokeObjectURL(blobUrl);},{once:true});
  }
  if(en){document.documentElement.lang="en";document.title="Poland in a nutshell | Polski Atlas";$("#back").href="./?lang=en";setText("#back","← Back to Atlas");setText("#eyebrow","Polski Atlas · municipality comparisons");setText("#page-title","Poland in a nutshell");setText("#lead","A different theme every day. Two municipalities, one measure and its data source.");setText("#topics-heading","Explore other topics");setText("#loading","Loading data…");$("header>a:first-child").href="./?lang=en";const footer=document.querySelectorAll("footer>a");footer[0].href="./?lang=en";footer[1].textContent="Municipalities (PL)";footer[2].href="en/o/";footer[2].textContent="Stories";}
  fetch("data/pigulka.json?v=1").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{const topics=data.topics,today=choose(topics,null);render(choose(topics,params.get("temat")),today,topics);}).catch(()=>{setText("#loading",L("Dane chwilowo niedostępne. Wróć do atlasu lub odśwież stronę.","Data temporarily unavailable. Return to the Atlas or reload."));});
})(typeof globalThis!=="undefined"?globalThis:this);
