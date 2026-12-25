const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const docs=path.join(__dirname,"..","docs"),read=n=>fs.readFileSync(path.join(docs,n),"utf8"),src=read("opowiesci.js");
function fixture(){
  let mobile=true,picker=null,focused=0,scrolled=0,htmlCount=0,thumb=0,scrolls=0;
  const btn=v=>({dataset:{opV:v},attrs:{},setAttribute(k,x){this.attrs[k]=String(x)},focus(){focused++},scrollIntoView(){scrolled++}});
  const e={id:"op-podklady",dataset:{},hidden:true,buttons:[],style:{setProperty(){}},querySelector(){return this.buttons.find(b=>b.attrs["aria-pressed"]==="true")},querySelectorAll(){return this.buttons},scrollTo(){scrolls++},set innerHTML(x){htmlCount++;this.buttons=x.p.lista.map(q=>btn(q.v));for(const b of this.buttons)b.setAttribute("aria-pressed",b.dataset.opV===x.on)}};
  const window={PLOTS_PODKLAD_ZNAK:{picker(p){picker=p},pickerFocus(){focused++}}},ctx=vm.createContext({window,film:false,ui:{pk:e},app:{isMobile:()=>mobile},podkladHtml:(p,on)=>({p,on}),wstawMiniatury:()=>thumb++});
  vm.runInContext(src.slice(src.indexOf("  function zwinPodklady("),src.indexOf("  function wstawMiniatury("))+"\nwindow.test={pasekPodkladow,syncPodklady,zwinPodklady,wyborPodkladow,klikPozaPodkladami};",ctx);
  return {e,api:window.test,picker:()=>picker,setMobile:x=>mobile=x,setFilm:x=>{ctx.film=x},counts:()=>({focused,scrolled,htmlCount,thumb,scrolls}),window};
}
const p={at:[17.06,51.10],lista:[{v:"mapa",n:"Dziś"},{v:"orto",n:"Z lotu ptaka"},{v:"zmtb_1885",n:"1886"},{v:"topo",n:"Topograficzna"}]},st={id:"wiezewody",color:"#1c7ed6"};
test("mobilne: Forteca nad Odrą zachowuje wszystkie cztery opcje, zwinięty pasek rozwija pieczęć",()=>{
 const f=fixture(),{e,api}=f;api.pasekPodkladow(p,"zmtb_1885",st);
 assert.equal(e.hidden,false);assert.equal(e.dataset.compact,"1");assert.equal(e.dataset.open,"0");assert.equal(f.picker().label,"1886");assert.equal(f.picker().controls,"op-podklady");assert.equal(e.buttons.length,4);assert.equal(f.counts().thumb,1);
 f.picker().toggle();assert.equal(e.dataset.open,"1");assert.equal(f.picker().open,true);assert.equal(f.counts().focused,1);assert.equal(f.counts().scrolled,1);
 api.klikPozaPodkladami({target:{closest:()=>true}});assert.equal(e.dataset.open,"1");
 api.klikPozaPodkladami({target:{closest:()=>null}});assert.equal(e.dataset.open,"0");
 api.pasekPodkladow(p,"orto",st);assert.equal(f.picker().label,"Z lotu ptaka");assert.equal(f.counts().htmlCount,1);assert.equal(e.buttons[1].attrs["aria-pressed"],"true");
 f.picker().toggle();assert.equal(api.zwinPodklady(true),true);assert.equal(e.dataset.open,"0");
 api.pasekPodkladow(null);assert.equal(e.hidden,true);assert.equal(e.dataset.compact,"0");assert.equal(f.picker(),null);
});
test("desktop zachowuje pasek, zmiana szerokości odtwarza wybór; Z bliska pozostaje osobnym chooserem",()=>{
 const f=fixture(),{e,api}=f;f.setMobile(false);api.pasekPodkladow(p,"mapa",st);assert.equal(e.dataset.compact,"0");assert.equal(f.picker(),null);assert.equal(f.counts().scrolls,1);
 f.setMobile(true);api.syncPodklady();assert.equal(e.dataset.compact,"1");f.picker().toggle();f.setMobile(false);api.syncPodklady();assert.equal(e.dataset.compact,"0");assert.equal(e.dataset.open,"0");assert.equal(f.picker(),null);
 f.setMobile(true);api.pasekPodkladow({at:p.at,lista:[],wybor:[{l:"Wrocław"}]},null,st);assert.equal(e.hidden,false);assert.equal(e.dataset.compact,"0");assert.equal(f.picker(),null);
 // Starszy cache bez nowego modułu: pasek nie znika.
 delete f.window.PLOTS_PODKLAD_ZNAK.picker;api.pasekPodkladow(p,"topo",st);assert.equal(e.dataset.compact,"0");assert.equal(e.hidden,false);
});
test("CSS: desktop zachowany, mobilna lista otwiera się w górze ekranu i nie zabiera zapasu kamery",()=>{
 assert.match(src,/@media\(max-width:767px\)\{\s*\.op-pk\[data-compact="1"\]:not\(\[data-open="1"\]\)\{display:none!important\}/);
 assert.match(src,/ui\.pk\.dataset\.compact !== "1" \? 66 : 26/);
 assert.match(src,/pk\.id="op-podklady"/);assert.match(src,/document\.removeEventListener\("pointerdown",klikPozaPodkladami,true\)/);
 assert.match(src,/e\.key==="Escape"&&zwinPodklady\(true\)/);
 const z=read("podklad-znak.js");assert.match(z,/data-mode="toolbar"/);assert.match(z,/body\.op-open \.plots-podklad-znak\[data-picker="1"\]:not\(\[hidden\]\)/);
 assert.match(read("app.js"),/PLOTS_PODKLAD_ZNAK\?\.placeToolbar\?\.\(/);
});

test("kino wyłącza przełącznik pieczęci bez zmiany faktycznego podkładu ani listy wyboru",()=>{
 const f=fixture(),{e,api}=f;api.pasekPodkladow(p,"zmtb_1885",st);
 const selected=e.buttons.find(b=>b.attrs["aria-pressed"]==="true");f.picker().toggle();api.zwinPodklady();f.setFilm(true);api.syncPodklady();
 assert.equal(f.picker(),null);assert.equal(e.dataset.open,"0");assert.equal(e.buttons.length,4);assert.equal(selected.attrs["aria-pressed"],"true");
 api.wyborPodkladow();assert.equal(e.dataset.open,"0");f.setFilm(false);api.syncPodklady();assert.equal(f.picker().label,"1886");
});
