const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=f=>fs.readFileSync(require("node:path").join(__dirname,"../docs",f),"utf8");
test("wyszukiwarka mieści wyniki nad klawiaturą i ignoruje odpowiedź z poprzedniego zapytania",async()=>{
 const source=read("app.js").split("/* ---------- Search ---------- */")[1].split("/* ---------- Geolocation ---------- */")[0];
 const mk=()=>({value:"",hidden:true,handlers:{},style:{setProperty(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},addEventListener(k,f){this.handlers[k]=f}});
 const q=mk(),sugg=mk(),clear=mk(),form=mk(),events={},calls=[];
 form.getBoundingClientRect=()=>({bottom:65});const document={activeElement:q,addEventListener(){}};
 q.focus=()=>{document.activeElement=q;q.handlers.focus?.()};q.blur=()=>{document.activeElement=null;q.handlers.blur?.()};
 const viewport={offsetTop:0,height:316,addEventListener(k,f){events[k]=f}};
 let pending={};const w={visualViewport:viewport,addEventListener(k,f){events[k]=f},PLOTS_GMINY:{search(s){return new Promise(resolve=>pending[s]=resolve)},select(k){calls.push(k)}}};
 const context={DZ:false,window:w,document,innerHeight:740,addEventListener(){},$:s=>({"#q":q,"#sugg":sugg,"#qClear":clear,"#search":form}[s]),esc:s=>s,api:async()=>({wyniki:[]}),setTimeout,clearTimeout,Promise};
 vm.runInNewContext(source+"\nwindow._suggest=suggest;",context);
 const first=w._suggest("Tychy"),second=w._suggest("Goczałkowice");
 pending["Goczałkowice"]([{title:"Goczałkowice-Zdrój",kind:"gmina",data:{k:"2410012"}}]);await second;
 pending.Tychy([{title:"Tychy",kind:"gmina",data:{k:"2477011"}}]);await first;
 assert.match(sugg.innerHTML,/Goczałkowice-Zdrój/);assert.doesNotMatch(sugg.innerHTML,/Tychy/);
 assert.equal(sugg.hidden,false);assert.equal(form.style["--atlas-search-space"],"239px");viewport.height=270;events.resize();assert.equal(form.style["--atlas-search-space"],"193px");
 const late=w._suggest("Tychy");document.activeElement=null;pending.Tychy([{title:"Tychy"}]);await late;assert.doesNotMatch(sugg.innerHTML,/Tychy/);
 const css=read("atlas-shell.css");assert.match(css,/#search:has\(#sugg:not\(\[hidden\]\)\)\{z-index:79;overflow:visible/);assert.match(css,/max-height:min\(50vh,var\(--atlas-search-space,50vh\)\)/);
});
test("nagłówek profilu bez przycisków; funkcje odległości nie wracają przez parametry URL",()=>{
 const heading=read("gminy.js").match(/<header class="data-heading">.*?<\/header>/)[0];
 assert.doesNotMatch(heading,/data-gmina-report|data-gmina-map/);
 assert.doesNotMatch(read("side-modules.js"),/has\("(odleglosci|komunikacja)"\)/);
 assert.doesNotMatch(read("index.html"),/src="(?:distance-module|transit|address-access)\.js"/);
 assert.doesNotMatch(read("atlas-shell.css"),/body:not\(\.op-open\) \.plots-podklad-znak\{top:/);
});
