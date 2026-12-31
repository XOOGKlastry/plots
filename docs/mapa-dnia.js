/* Polski Atlas · editorial map stories. All thematic classes are generated from saved source data. */
(function(root){
  'use strict';
  const W=960,H=900,R=6371008.8,NODATA='#b3bdc4',BG='#f5f4ef';
  function dayIndex(date,n){
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(x=>[x.type,+x.value]));
    const i=(Date.UTC(p.year,p.month-1,p.day)-Date.UTC(2026,11,29))/86400000;
    return ((i%n)+n)%n;
  }
  function choose(topics,id,date=new Date()){return topics.find(t=>t.id===id)||topics[dayIndex(date,topics.length)];}
  function topicUrl(base,id){const u=new URL('./',base);u.searchParams.set('mapadnia',id);return u.href;}
  // Spherical Lambert azimuthal equal-area, centred on Poland (19°E, 52°N).
  function project(lon,lat){
    const rad=Math.PI/180,p=lat*rad,l=(lon-19)*rad,p0=52*rad;
    const k=R*Math.sqrt(2/(1+Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(l)));
    return [k*Math.cos(p)*Math.sin(l),k*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(l))];
  }
  function layout(shapes){
    const bounds=[Infinity,Infinity,-Infinity,-Infinity];
    const fs=shapes.map(f=>({id:f.id,polygons:f.polygons.map(p=>p.map(r=>r.map(([x,y])=>{
      const v=project(x,y);bounds[0]=Math.min(bounds[0],v[0]);bounds[1]=Math.min(bounds[1],v[1]);bounds[2]=Math.max(bounds[2],v[0]);bounds[3]=Math.max(bounds[3],v[1]);return v;
    })))}));
    const s=Math.min((W-60)/(bounds[2]-bounds[0]),(H-92)/(bounds[3]-bounds[1]));
    return {fs,s,point:([x,y])=>[W/2+(x-(bounds[0]+bounds[2])/2)*s,(H-24)/2-(y-(bounds[1]+bounds[3])/2)*s]};
  }
  const api={dayIndex,choose,topicUrl,project,layout,W,H,NODATA};if(typeof module==='object'&&module.exports){module.exports=api;return;}
  const $=s=>document.querySelector(s),fmt=n=>n.toLocaleString('pl-PL'),el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;if(cls)a.className=cls;return a;};
  const button=$('#mapaDniaOpen'),dialog=$('#mapaDniaDialog');if(!button||!dialog)return;
  const canvas=$('#mdMap'),ctx=canvas.getContext('2d'),params=new URLSearchParams(location.search);
  let manifest,manifestPromise,geometry,geometryPromise,paths,groups,baseMap,current,values,selected=null,filter=null,revision=0,blobUrl=null,file=null,deepOpen=params.has('mapadnia');
  const json=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Brak danych');return r.json();};
  function loadManifest(){
    return manifestPromise||=(json('data/mapa-dnia/index.json?v=1').then(m=>{
      if(m.version!==1||!m.topics?.length)throw Error('Nieprawidłowy katalog');
      manifest=m;const t=choose(m.topics,null);
      $('#mdTeaser').textContent=t.title;return m;
    }).catch(e=>{manifestPromise=null;throw e;}));
  }
  function loadGeometry(){
    return geometryPromise||=(Promise.resolve().then(()=>root.MunicipalityContext?.ready()||json('data/municipalities.topojson').then(root.MunicipalityModel.decode)).then(shapes=>{
      geometry=layout(shapes);
      paths=geometry.fs.map(f=>{
        const path=new Path2D(),b=[Infinity,Infinity,-Infinity,-Infinity];
        for(const p of f.polygons)for(const r of p){r.forEach((v,i)=>{const [x,y]=geometry.point(v);i?path.lineTo(x,y):path.moveTo(x,y);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);});path.closePath();}
        return {id:f.id,path,b};
      });return geometry;
    }).catch(e=>{geometryPromise=null;throw e;}));
  }
  function paint(c,focus=null){
    c.fillStyle=BG;c.fillRect(0,0,W,H);c.lineJoin='round';c.lineWidth=.4;c.strokeStyle='#ffffff80';
    groups.forEach((path,i)=>{c.globalAlpha=focus===null||i===focus?1:.18;c.fillStyle=current.classes[i]?.color||NODATA;c.fill(path,'evenodd');c.stroke(path);});
    c.globalAlpha=1;
    // Reference labels are real saved municipal centres, not synthetic coordinates.
    c.font='600 25px system-ui';c.textBaseline='middle';
    for(const city of manifest.cities||[]){const [x,y]=geometry.point(project(...city.point)),right=city.k!=='2061011'&&city.k!=='0663011';
      c.beginPath();c.arc(x,y,3.8,0,Math.PI*2);c.fillStyle='#213a44';c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke();
      c.textAlign=right?'left':'right';const tx=x+(right?9:-9);c.strokeStyle='#fcfcf8';c.lineWidth=4;c.strokeText(city.n,tx,y);c.fillStyle='#20333a';c.fillText(city.n,tx,y);}
    c.textAlign='left';c.textBaseline='alphabetic';
    const length=100000*geometry.s,x=35,y=H-24;
    c.strokeStyle='#3d515a';c.lineWidth=2;c.beginPath();c.moveTo(x,y-6);c.lineTo(x,y);c.lineTo(x+length,y);c.lineTo(x+length,y-6);c.stroke();
    c.font='18px system-ui';c.fillStyle='#3d515a';c.fillText('≈ 100 km',x,y-12);
  }
  function prepareMap(){
    groups=Array.from({length:current.classes.length+1},()=>new Path2D());
    for(const f of paths){const v=values[f.id];groups[v?.[0]??current.classes.length].addPath(f.path);}
    baseMap=document.createElement('canvas');baseMap.width=W;baseMap.height=H;paint(baseMap.getContext('2d'));
  }
  function redraw(){
    if(!baseMap||!values)return;
    if(filter===null)ctx.drawImage(baseMap,0,0);else paint(ctx,filter);
    if(selected){const f=paths.find(f=>f.id===selected);if(f){ctx.strokeStyle='#172e3b';ctx.lineWidth=3.5;ctx.stroke(f.path);}}
  }
  function setSelected(k){
    selected=k;redraw();const p=$('#mdSelected');p.replaceChildren();
    if(!k){p.textContent='Dotknij gminy na mapie lub wyszukaj jej nazwę.';return;}
    const v=values[k];p.append(el('strong',manifest.names[k]||k),el('span',v?v[1]:'Brak porównywalnych danych'));
    const a=el('a','Profil gminy →');a.href='./?q='+encodeURIComponent(k)+'&tab=przeglad';p.append(a);
  }
  function source(t){return t.source+' · granice GUGiK PRG · '+t.period;}
  function legend(t){
    const l=$('#mdLegend');l.replaceChildren();
    const rows=t.classes.map((c,i)=>({...c,count:t.counts[i],i}));if(t.count<t.total)rows.push({label:'Brak danych',color:NODATA,count:t.total-t.count,i:null});
    for(const row of rows){const a=el('button',null,'md-legend-row');a.type='button';const chip=el('i');chip.style.background=row.color;chip.setAttribute('aria-hidden','true');a.append(chip,el('span',row.label),el('b',fmt(row.count)));a.setAttribute('aria-pressed','false');
      if(row.i===null){a.disabled=true;}else a.onclick=()=>{filter=filter===row.i?null:row.i;l.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));a.setAttribute('aria-pressed',String(filter===row.i));redraw();};l.append(a);}
  }
  function renderMetadata(t){
    $('#mdTitle').textContent=t.title;$('#mdSubtitle').textContent=t.sub;$('#mdPeriod').textContent=t.period;
    $('#mdInsight').textContent=t.insight;$('#mdRegion').textContent='Największy odsetek gmin z kategorii „'+t.classes[t.focus].label+'”: woj. '+t.region.name+' — '+t.region.n+' z '+t.region.total+' gmin.';
    $('#mdSource').textContent=source(t)+' · '+fmt(t.count)+'/'+fmt(t.total)+' gmin.';$('#mdNote').textContent=t.note+' Odwzorowanie równopowierzchniowe LAEA (52°N, 19°E).';
    const links=$('#mdSources');links.replaceChildren();for(const id of t.sources){const a=el('a','BDL '+id);a.href='https://bdl.stat.gov.pl/api/v1/variables/'+id;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
    if(t.id==='gryfy'){const a=el('a','Otwórz mozaikę herbów →');a.href='./?herby=1';links.append(a);}
    const e=$('#mdExamples');e.replaceChildren();for(const x of t.examples){const b=el('button',null);b.type='button';b.append(el('strong',x.n),el('small',x.info));b.onclick=()=>{setSelected(x.k);canvas.scrollIntoView({block:'nearest'});};e.append(b);}
    legend(t);const po=s=>root.Jezyk?.czysty?.(s)??s;canvas.setAttribute('aria-label',po(t.title)+(/[?!]$/.test(t.title)?' ':'. ')+po(t.insight));
  }
  async function show(id){
    const rev=++revision;selected=null;filter=null;values=null;file=null;
    if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null;}
    $('#mdBody').hidden=true;$('#mdStatus').textContent='Wczytuję granice i dane…';$('#mdStatus').hidden=false;$('#mdExport').hidden=true;$('#mdExportStatus').textContent='';$('#mdShareStatus').textContent='';$('#mdShareUrl').hidden=true;
    try{
      const m=await loadManifest();if(rev!==revision)return;
      const t=choose(m.topics,id),today=choose(m.topics,null);current=t;
      const select=$('#mdTopic');select.replaceChildren(...m.topics.map(x=>{const o=el('option',x.title);o.value=x.id;return o;}));select.value=t.id;
      $('#mdTag').textContent=t.id===today.id?'Mapa dnia · '+new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'numeric',month:'long'}).format(new Date()):'Z archiwum map';
      const [data]=await Promise.all([json('data/mapa-dnia/'+t.id+'.json?v=1'),loadGeometry()]);
      if(rev!==revision)return;if(data.id!==t.id||Object.keys(data.values).length!==t.count)throw Error('Niezgodne dane');
      values=data.values;prepareMap();renderMetadata(t);$('#mdSearch').value='';$('#mdResults').replaceChildren();setSelected(null);
      $('#mdBody').hidden=false;$('#mdStatus').hidden=true;
    }catch(e){if(rev===revision){$('#mdStatus').textContent='Nie udało się wczytać mapy. Zamknij i spróbuj ponownie.';console.warn('Mapa dnia:',e.message);}}
  }
  function open(id){
    if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}show(id);
  }
  button.addEventListener('click',()=>open());$('#mdClose').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{revision++;if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=null;}if(deepOpen){deepOpen=false;const u=new URL(location.href);u.searchParams.delete('mapadnia');history.replaceState(history.state,'',u);root.Dashboard?.go('statystyki').catch(()=>{});}});
  $('#mdTopic').onchange=e=>show(e.target.value);
  document.addEventListener('stats:render',()=>loadManifest().catch(()=>{}),{once:true});
  canvas.onclick=e=>{if(!values)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    const f=paths.find(f=>x>=f.b[0]&&x<=f.b[2]&&y>=f.b[1]&&y<=f.b[3]&&ctx.isPointInPath(f.path,x,y,'evenodd'));setSelected(f?.id||null);};
  $('#mdSearch').oninput=e=>{const list=$('#mdResults');list.replaceChildren();const q=e.target.value.trim().toLocaleLowerCase('pl-PL');if(q.length<2||!values)return;
    for(const [k,n] of Object.entries(manifest.names).filter(([k,n])=>n.toLocaleLowerCase('pl-PL').includes(q)||k.startsWith(q)).slice(0,8)){const b=el('button',n+' · '+k);b.type='button';b.onclick=()=>{setSelected(k);list.replaceChildren();};list.append(b);}
  };
  function wrap(c,text,max){const lines=[];let line='';for(const word of String(text).split(/\s+/)){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>max){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
  function lines(c,text,x,y,size,weight,color,max,leading){c.font=weight+' '+size+'px system-ui, sans-serif';c.fillStyle=color;for(const line of wrap(c,root.Jezyk?.czysty?.(text)??text,max)){c.fillText(line,x,y);y+=leading;}return y;}
  async function renderExport(format){
    const t=current,rev=revision;if(!values)return;$('#mdExport').hidden=false;$('#mdExportStatus').textContent='Tworzę grafikę…';
    $('#mdDownload').hidden=true;$('#mdFileShare').hidden=true;$('#mdPreview').hidden=true;
    try{
      const out=document.createElement('canvas'),square=format==='1:1';out.width=1080;out.height=square?1080:1920;const c=out.getContext('2d');
      c.fillStyle=BG;c.fillRect(0,0,out.width,out.height);
      const ink='#192e36',accent='#305b6d',pad=50;
      const logo=dialog.querySelector('.md-head img');
      if(logo.complete&&logo.naturalWidth){c.drawImage(logo,pad,square?26:22,square?265:320,square?40:48);lines(c,'/  MAPA DNIA',pad+(square?280:340),64,square?25:32,750,accent,620,42);}else lines(c,'POLSKI ATLAS  /  MAPA DNIA',pad,64,square?26:34,750,accent,980,42);
      let y=lines(c,t.title,pad,square?120:152,square?42:66,750,ink,980,square?48:73);
      y=lines(c,t.period+' · '+t.sub,pad,y+8,square?23:34,500,accent,980,square?28:41);
      // Render a fresh map without any temporary selection/filter, never a basemap screenshot.
      const m=baseMap;
      const mapH=square?Math.min(540,715-y):870,mapW=mapH*W/H;
      c.drawImage(m,(1080-mapW)/2,y,mapW,mapH);y+=mapH+12;
      const rows=t.classes.map((a,i)=>({...a,count:t.counts[i]}));if(t.count<t.total)rows.push({label:'Brak danych',color:NODATA,count:t.total-t.count});
      const small=square?20:30, step=square?29:44;
      for(const row of rows){c.fillStyle=row.color;c.fillRect(pad,y-17,square?20:28,square?20:28);y=lines(c,row.label+' · '+fmt(row.count),pad+(square?30:42),y,small,600,ink,980-45,step);}
      y=lines(c,t.insight,pad,y+(square?10:24),square?24:40,700,ink,980,square?29:48);
      if(!square)y=lines(c,t.note,pad,y+10,25,400,accent,980,33);
      else{const notes={'mieszkania-ludnosc':'Bez korekty zmian granic jednostek.','migracje':'Migracje stałe rejestrowe; napływ nie zawsze wyrównuje ubytek.','woda-kanalizacja':'Różnica odsetków, nie liczba konkretnych gospodarstw.','pokolenia':'Kategorie wieku według GUS; nie jest to grupa 65+.','ogrzewanie-gazem':'Udział wśród odbiorców gazu, nie wszystkich gospodarstw.','gryfy':'Brak wskazania nie oznacza braku motywu.'};y=lines(c,notes[t.id]||'',pad,y+3,17,400,accent,980,21);}
      const fy=out.height-(square?56:90);
      if(y>fy)throw Error('Grafika nie mieści całej legendy');
      lines(c,t.source+' · GUGiK PRG · LAEA',pad,fy,square?16:24,500,accent,980,square?19:29);
      lines(c,topicUrl(document.baseURI,t.id),pad,out.height-(square?15:24),square?15:22,600,ink,980,25);
      const blob=await new Promise((ok,no)=>out.toBlob(b=>b?ok(b):no(Error('PNG')),'image/png'));if(rev!==revision||!dialog.open)return;
      if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(blob);file=new File([blob],'polskiatlas-'+t.id+'-'+format.replace(':','x')+'.png',{type:'image/png'});
      const preview=$('#mdPreview');preview.src=blobUrl;preview.hidden=false;$('#mdDownload').href=blobUrl;$('#mdDownload').download=file.name;$('#mdDownload').hidden=false;
      try{$('#mdFileShare').hidden=!navigator.canShare?.({files:[file]});}catch{}
      $('#mdExportStatus').textContent=out.width+' × '+out.height+' px';
    }catch(e){if(rev===revision)$('#mdExportStatus').textContent='Nie udało się wygenerować grafiki. '+e.message;}
  }
  document.querySelectorAll('[data-md-format]').forEach(b=>b.onclick=async()=>{document.querySelectorAll('[data-md-format]').forEach(i=>i.disabled=true);try{await renderExport(b.dataset.mdFormat);}finally{document.querySelectorAll('[data-md-format]').forEach(i=>i.disabled=false);}});
  $('#mdFileShare').onclick=async()=>{if(!file)return;try{await navigator.share({files:[file],title:current.title});}catch(e){if(e.name!=='AbortError')$('#mdExportStatus').textContent='Pobierz plik PNG i udostępnij go ręcznie.';}};
  $('#mdShareLink').onclick=async()=>{const url=topicUrl(document.baseURI,current.id);try{if(navigator.share){await navigator.share({title:current.title,url});return;}await navigator.clipboard.writeText(url);$('#mdShareStatus').textContent='Skopiowano link.';}catch(e){if(e.name!=='AbortError'){$('#mdShareUrl').hidden=false;$('#mdShareUrl').value=url;$('#mdShareUrl').select();}}};
  if(params.has('mapadnia')){const start=()=>{open(params.get('mapadnia'));};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();}
  root.MapaDnia={open};
})(typeof globalThis!=='undefined'?globalThis:this);
