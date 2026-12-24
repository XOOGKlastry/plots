const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"../docs",n),"utf8"),src=read("mapapolski/wstep.js");
test("ciągły wstęp: wszystkie sekcje, scroll bez karuzeli, odrębna identyfikacja i wersje offline",()=>{
 const css=read("mapapolski/wstep.css"),html=read("mapapolski/index.html"),sw=read("sw.js");
 assert.match(css,/#wstep\{[^}]*overflow-y:auto/);assert.match(css,/position:sticky/);assert.match(css,/prefers-reduced-motion/);
 assert.doesNotMatch(src,/touchstart|touchend|krok\(nr/);assert.match(src,/KROKI\.map\(chapter\)/);assert.match(src,/data-scroll="w-mapa"/);
 for(const f of ["wstep.js?v=9","wstep.css?v=2"]){assert.ok(html.includes(f));assert.ok(sw.includes("mapapolski/"+f));}
 assert.ok(sw.includes("mapapolski/asystent.svg"));
 const ids=[...src.matchAll(/\{ id:"([a-z]+)"/g)].map(m=>m[1]);assert.equal(ids.length,7);
 for(const id of ids)for(const f of [id,"tel-"+id])assert.ok(read("mapapolski/wstep/"+f+".webp").length>5000,f);
 for(const id of ["gdzie","herb","tablice","wiecej"])assert.ok(read("mapapolski/wstep/gra-"+id+".webp").length>5000);
 // bez ozdobników: hasła nad nagłówkiem, pigułki, numerowane kroki, sztuczne okna
 assert.doesNotMatch(src+css,/w-kicker|w-chip|w-progress|w-window|linear-gradient|text-transform:uppercase/);
 for(const [,a] of src.matchAll(/action:"([a-z]+)"/g))assert.match(src,new RegExp("\\b"+a+":(async ?)?(\\(|e=>)"));
 assert.match(src,/data-przejscie="#7DB36B"/);
 assert.match(read("kamerdyner.js"),/IMG="mapapolski\/asystent.svg\?v=3"/);assert.match(read("asystent-lektor.js"),/mapapolski\/asystent.svg/);
});
test("wprowadzenie: rzeczywisty handler wyboru gminy przechodzi do właściwego TERYT, resetuje inert i pamięta pominięcie",async()=>{
 const dots=JSON.parse(read("mapapolski/kropki.json")),events={},stored={},calls=[];
 function el(){return {hidden:false,inert:false,attrs:{},style:{},listeners:{},classList:{add(){},remove(){},contains(){return false;}},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,f){this.listeners[k]=f;},focus(){},remove(){this.removed=true;},getBoundingClientRect(){return {top:0};}};}
 const nav=el(),frame=el(),pre=el();pre.inert=true;
 const points=el(),chip=el(),selected=el(),open=el(),count=el(),pom=el(),progress=el(),span=el(),title=el(),section=el();section.scrollIntoView=x=>calls.push(["scroll",x]);chip.dataset={teryt:"2477011"};open.hidden=true;count.parentElement={lastChild:{textContent:" gmina"}};
 const root=el();root.clientHeight=740;root.scrollHeight=3800;root.scrollTop=0;root.querySelector=s=>({"canvas":points,".w-selected":selected,".w-open-place":open,"[data-count]":count,".pom":pom,".w-progress":progress,".w-progress span":span,".w-current":title,"#w-mapa":section}[s]||null);root.querySelectorAll=s=>s==="[data-teryt]"?[chip]:[];
 const w={PlotsState:{},PLOTS_GMINY:{select:async(k,fly)=>calls.push(["select",k,fly]),openDetails:()=>calls.push(["details"])},Dashboard:{go:async m=>calls.push(["mode",m])},document:{querySelector:()=>null}};
 frame.contentWindow=w;
 const doc={documentElement:el(),activeElement:nav,body:{append:()=>{}},createElement:()=>root,querySelector:s=>s==="iframe"?frame:null,querySelectorAll:s=>s.startsWith("body>")?[nav,frame,pre]:[]};
 const context={window:{},document:doc,localStorage:{setItem:(k,v)=>stored[k]=v},matchMedia:()=>({matches:true}),fetch:async()=>({ok:true,json:async()=>dots}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>{f();return 1;},addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k],dispatchEvent:e=>calls.push(["event",e.type]),Event,devicePixelRatio:1};
 vm.runInNewContext(src,context);await context.window.MPWstep.pokaz();
 assert.equal(nav.inert,true);assert.equal(frame.inert,true);assert.match(root.innerHTML,/w-wykresy/);assert.match(root.innerHTML,/w-asystent/);
 const click=(selector,obj)=>root.listeners.click({target:{closest:s=>s===selector?obj:null}});
 click("[data-scroll]",{dataset:{scroll:"w-mapa"}});assert.equal(calls[0][0],"scroll");assert.equal(calls[0][1].behavior,"auto");
 click("[data-teryt]",chip);assert.equal(open.hidden,false);assert.equal(open.textContent,"Otwórz Tychy");
 click("[data-idz]",{dataset:{idz:"kropka"}});for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls.filter(x=>["mode","select","details"].includes(x[0])),[["mode","mapa"],["select","2477011",true],["details"]]);
 assert.equal(stored["mp.wstep"],"1");assert.equal(nav.inert,false);assert.equal(frame.inert,false);assert.equal(pre.inert,true);assert.equal(context.window.MPWstep.otwarty(),false);
});
