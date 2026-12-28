/* Social PNG: the same measured values as the page; no invented map or raster. */
(function(root){
  "use strict";
  const W=1080,H=1920;
  function wrap(ctx,text,width){
    const lines=[];let line="";
    for(const word of String(text).split(/\s+/)){
      if(line&&ctx.measureText(line+" "+word).width>width){lines.push(line);line="";}
      if(ctx.measureText(word).width>width){
        for(const c of word){if(line&&ctx.measureText(line+c).width>width){lines.push(line);line="";}line+=c;}
      }else line+=(line?" ":"")+word;
    }
    if(line)lines.push(line);return lines;
  }
  async function shareFile(nav,file,url,title){
    const payload={files:[file],url,title};
    if(!nav.share)return "unsupported";
    try{if(!nav.canShare?.({files:[file]}))return "unsupported";await nav.share(payload);return "shared";}
    catch(e){return e.name==="AbortError"?"cancelled":"unsupported";}
  }
  async function render(t,{url,en=false,date=new Date(),base=document.baseURI,format="9:16"}={}){
    const canvas=document.createElement("canvas");canvas.width=W;canvas.height=format==="1:1"?W:H;
    const c=canvas.getContext("2d");if(!c)throw Error("Canvas unavailable");
    const L=(pl,eng)=>en?eng:pl;
    const fmt=(n,d=0)=>new Intl.NumberFormat(en?"en-GB":"pl-PL",{maximumFractionDigits:d}).format(n);
    const unit=t.unit[en?1:0];
    const label=t.label[en?1:0];
    const font=(size,weight=500)=>{c.font=weight+" "+size+"px 'Plus Jakarta Sans', Arial, sans-serif";};
    try{await document.fonts?.load("700 54px 'Plus Jakarta Sans'");}catch{}
    const rect=(x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
    const draw=(text,x,y,size,weight,color,maxWidth=Infinity)=>{font(size,weight);c.fillStyle=color;c.fillText(String(text),x,y,maxWidth);};
    const block=(text,x,y,width,size,weight,color,lineHeight=size*1.25,maxLines=Infinity)=>{font(size,weight);const lines=wrap(c,text,width);if(lines.length>maxLines)throw Error("Social text overflow");c.fillStyle=color;for(let i=0;i<lines.length;i++)c.fillText(lines[i],x,y+i*lineHeight);return y+lines.length*lineHeight;};
    c.fillStyle="#f5f7f5";c.fillRect(0,0,W,canvas.height);
    c.textBaseline="alphabetic";
    const logo=new Image();logo.src=new URL("mapapolski/logo.svg?v=2",base).href;
    try{await logo.decode();c.drawImage(logo,64,55,375,56);}
    catch{draw("polskiatlas.pl",64,103,43,750,"#254b5d");}
    if(format==="1:1"){
      draw(L("POLSKA W PIGUŁCE","POLAND IN A NUTSHELL"),64,148,28,750,"#306078",952);
      const next=block(label,64,207,952,51,750,"#16242b",59,3);
      const dateText=new Intl.DateTimeFormat(en?"en-GB":"pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"}).format(date);
      draw(L("Dane z "+t.year+" r. · ","Data year "+t.year+" · ")+dateText,64,next-8,25,500,"#52656d",952);
      const start=Math.max(303,next+20);
      function tile(r,x,high){
        rect(x,start,464,348,24,high?"#e1eee7":"#e9edeb");const tx=x+24,tw=416;
        draw(high?L("NAJWIĘKSZA WARTOŚĆ","HIGHEST VALUE"):L("NAJMNIEJSZA WARTOŚĆ","LOWEST VALUE"),tx,start+45,23,700,"#306078",tw);
        let sz=46;font(sz,750);while(c.measureText(r.n).width>tw&&sz>28){sz-=2;font(sz,750);}draw(r.n,tx,start+105,sz,750,"#16242b",tw);
        draw(fmt(r.value,t.digits),tx,start+200,65,750,"#254b5d",tw);block(unit,tx,start+241,tw,24,600,"#52656d",30,3);
        const bw=t.hi.value>0?Math.max(0,Math.min(1,r.value/t.hi.value))*tw:0;rect(tx,start+304,tw,14,7,"#bfd0c5");if(bw>0)rect(tx,start+304,bw,14,Math.min(7,bw/2),"#39758a");
        if(r.ties>1)draw(L("Ex aequo: "+r.ties+" gmin","Tie: "+r.ties+" municipalities"),tx,start+336,20,600,"#52656d",tw);
      }
      tile(t.hi,64,true);tile(t.lo,552,false);
      const my=start+366;rect(64,my,952,95,20,"#fff");draw(L("MEDIANA GMIN Z DANYMI","MEDIAN AMONG MUNICIPALITIES"),86,my+32,22,700,"#306078",900);draw(fmt(t.median,t.digits)+" "+unit,86,my+73,35,750,"#16242b",900);
      let y=my+127;y=block(L("Źródło: GUS BDL, "+t.year+" r. · zmienne: ","Source: Statistics Poland, BDL, "+t.year+" · variables: ")+t.source.join(", "),64,y,952,24,650,"#294a59",31,2);
      y=block(fmt(t.count)+"/"+fmt(t.total)+L(" gmin z danymi w tym samym roku."," municipalities with same-year data."),64,y+5,952,22,500,"#52656d",28,2);
      y=block(url,64,y+9,952,22,650,"#306078",29,3);if(y>W-10)throw Error("Social card layout overflow");
      return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("PNG unavailable")),"image/png"));
    }
    draw(L("POLSKA W PIGUŁCE","POLAND IN A NUTSHELL"),64,182,30,750,"#306078",930);
    const next=block(label,64,267,952,69,750,"#16242b",84,3);
    const dateText=new Intl.DateTimeFormat(en?"en-GB":"pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"}).format(date);
    draw(L("Dane z "+t.year+" r. · ","Data year "+t.year+" · ")+dateText,64,next-14,32,500,"#52656d",952);
    const start=Math.max(358,next+25);
    function place(r,y,high){
      rect(64,y,952,400,34,high?"#e1eee7":"#e9edeb");
      draw(high?L("NAJWIĘKSZA WARTOŚĆ","HIGHEST VALUE"):L("NAJMNIEJSZA WARTOŚĆ","LOWEST VALUE"),102,y+58,30,700,"#306078",876);
      let nameSize=61;font(nameSize,750);
      while(c.measureText(r.n).width>876&&nameSize>34){nameSize-=2;font(nameSize,750);}
      draw(r.n,102,y+127,nameSize,750,"#16242b",876);
      const n=fmt(r.value,t.digits);
      draw(n,102,y+251,100,750,"#254b5d",876);
      block(unit,102,y+301,876,30,600,"#52656d",37,2);
      const bw=t.hi.value>0?Math.max(0,Math.min(1,r.value/t.hi.value))*876:0;
      rect(102,y+344,876,18,9,"#bfd0c5");if(bw>0)rect(102,y+344,bw,18,Math.min(9,bw/2),"#39758a");
      if(r.ties>1)draw(L("Wynik ex aequo: "+r.ties+" gmin","Tie: "+r.ties+" municipalities"),102,y+388,23,600,"#52656d",876);
    }
    place(t.hi,start,true);place(t.lo,start+420,false);
    const medY=start+854;
    rect(64,medY,952,128,22,"#fff");
    draw(L("MEDIANA GMIN Z DANYMI","MEDIAN AMONG MUNICIPALITIES"),98,medY+44,27,700,"#306078",884);
    draw(fmt(t.median,t.digits)+" "+unit,98,medY+96,44,750,"#16242b",884);
    let y=medY+183;
    y=block(L("Źródło: GUS BDL, "+t.year+" r. · zmienne: ","Source: Statistics Poland, BDL, "+t.year+" · variables: ")+t.source.join(", "),64,y,952,31,650,"#294a59",42,2);
    y=block(fmt(t.count)+"/"+fmt(t.total)+L(" gmin z danymi w tym samym roku."," municipalities with same-year data."),64,y+12,952,28,500,"#52656d",38,2);
    y=block(url,64,y+20,952,25,650,"#306078",34,3);
    if(y>H-25)throw Error("Social card layout overflow");
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("PNG unavailable")),"image/png"));
  }
  const api={W,H,wrap,shareFile,render};
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.PigulkaCard=api;
})(typeof globalThis!=="undefined"?globalThis:this);
