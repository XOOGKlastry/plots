const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('docs/'+f,'utf8');
test('stary adres jest przekierowaniem do jednego dokumentu, parametry i hash bez zmian',()=>{
 const html=read('mapapolski/index.html');const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 let result;const location={href:'https://xoogklastry.github.io/plots/mapapolski/?opowiesc=plan&krok=5&q=2477011#abc',search:'?opowiesc=plan&krok=5&q=2477011',hash:'#abc',replace:x=>result=x};
 vm.runInNewContext(script,{URL,location});assert.equal(result,'https://xoogklastry.github.io/plots/?opowiesc=plan&krok=5&q=2477011#abc');
 const app=read('index.html');assert.doesNotMatch(html+app,/<iframe\b/i);assert.match(app,/data-atlas-portal="1"/);assert.match(app,/id="atlasNav"/);assert.match(app,/id="mpLogo"/);
 assert.match(read('mapapolski/wstep.js'),/const aplikacja = \(\) => window/);assert.doesNotMatch(read('mapapolski/wstep.js'),/contentWindow/);
});
test('nawigacja pozostaje dostępna w natywnym dialogu profilu, bez nowych okien i klonów',async()=>{
 const calls=[],tabs=['mapa','profil','statystyki','dashboard','opowiesci'].map(t=>({dataset:{t},setAttribute(n,v){this[n]=v}}));
 const evt={},nav={querySelectorAll:()=>tabs,querySelector:()=>null,addEventListener:(n,f)=>evt[n]=f};
 let changed;const home={insertBefore(a){a.parentNode=home}},profile={open:false,append(a){a.parentNode=profile},addEventListener(){},close(){this.open=false;changed()}};
 const chrome={querySelector:()=>null,parentNode:home,nextSibling:null};
 const document={getElementById:id=>({atlasChrome:chrome,atlasNav:nav,gminaDialog:profile}[id]||null),documentElement:{classList:{toggle(){}}},addEventListener(){},querySelector(){return null}};
 let mode='mapa';const window={PlotsState:{get:()=>mode,on:fn=>{}},PLOTS_GMINY:{current:()=>true,openDetails(){profile.open=true;changed();}},Dashboard:{go:async m=>{mode=m;calls.push(m)}},Przejscie:{}};
 class MutationObserver{constructor(f){changed=f}observe(){}}
 vm.runInNewContext(read('atlas-shell.js'),{window,document,MutationObserver,localStorage:{getItem:()=>null},matchMedia:()=>({matches:false}),navigator:{},setTimeout,location:{}});
 evt.click({target:{closest:()=>tabs[1]},clientX:0,clientY:0});assert.equal(chrome.parentNode,profile);assert.equal(tabs[1]['aria-pressed'],'true');
 profile.open=false;changed();assert.equal(chrome.parentNode,home);assert.equal(tabs[0]['aria-pressed'],'true');
 evt.click({target:{closest:()=>tabs[3]},clientX:0,clientY:0});await new Promise(r=>setImmediate(r));assert.deepEqual(calls,['dashboard']);assert.equal(tabs[3]['aria-pressed'],'true');
});
test('dyskretne miejsca reklam i typografia działają offline, stare zdjęcie asystenta nie jest widoczne',()=>{
 const s=read('atlas-shell.css'),w=read('mapapolski/wstep.js'),sw=read('sw.js');
 assert.match(s,/@font-face\{font-family:"Plus Jakarta Sans"/);assert.match(s,/--atlas-bottom/);
 assert.match(s,/#map\{inset:var\(--atlas-top\) 0 var\(--atlas-bottom\)/);
 assert.ok(fs.statSync('docs/czcionki/plus-jakarta-sans.woff').size>10000);
 for(const p of ['atlas-shell.css?v=5','atlas-shell.js?v=10','atlas-project.css?v=2','atlas-project.js?v=2','czcionki/plus-jakarta-sans.woff','mapapolski/wstep.js?v=31'])assert.ok(sw.includes('"'+p+'"'),p);
 assert.match(w,/data-atlas-slot="wstep" hidden/);assert.match(read('gminy.js'),/data-atlas-slot="profile-bottom" hidden/);assert.match(read('opowiesci.js'),/data-atlas-slot="story-gallery" hidden/);
 assert.match(w,/k.id==="asystent"/);assert.match(w,/mapapolski\/asystent.svg\?v=4/);
});
