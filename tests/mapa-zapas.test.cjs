/* Zapasowa mapa Polski: krok opowieści nigdy nie stoi na pustym tle, nawet gdy podkład z sieci milczy. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const D=path.join(__dirname,"..","docs"),C=f=>fs.readFileSync(path.join(D,f),"utf8");
function strona(){
  const zegar=[],zdarzenia=[],warstwy={},on={},kafle={},naprawiane=[];let adres=0;
  const zr={url:"https://x/planet",tiles:null,setUrl(){adres++}};
  const map={on:(n,f)=>{on[n]=f},getSource:id=>id==="openmaptiles"?zr:null,getLayer:id=>warstwy[id],setLayoutProperty:(id,k,v)=>{warstwy[id].layout[k]=v},setPaintProperty(){},getStyle:()=>({layers:Object.values(warstwy)}),style:{_loaded:true,sourceCaches:{openmaptiles:{_tiles:kafle,_reloadTile:id=>naprawiane.push(id)}}}};
  const w={pmtiles:{Protocol:class{tile(){}}}},c=vm.createContext({window:w,pmtiles:w.pmtiles,maplibregl:{addProtocol(){}},URL,CustomEvent:class{constructor(n,o){this.type=n;this.detail=o.detail}},document:{baseURI:"https://strona/plots/",dispatchEvent:e=>zdarzenia.push(e.detail)},addEventListener(){},setTimeout:(f,ms)=>zegar.push([f,ms]),clearTimeout:n=>{if(n)zegar[n-1]=null}});
  vm.runInContext(C("mapa-zapas.js"),c);const Z=w.MAPA_ZAPAS,styl=Z.styl({version:8,sources:{openmaptiles:{}},layers:[{id:"t",type:"background"},{id:"woda",type:"fill"}]});for(const l of styl.layers)warstwy[l.id]=l;Z.pilnuj(map);
  return {Z,styl,warstwy,on,zr,kafle,naprawiane,zdarzenia,adres:()=>adres,minelo:()=>{const z=zegar.splice(0);z.forEach(q=>q&&q[0]())}};
}
const widac=(s,id)=>s.warstwy[id].layout.visibility==="visible";
test("własne pliki leżą w stronie, mają podpis autora i komplet nazw",()=>{
  const n=JSON.parse(C("data/zapas/nazwy.geojson")),p=n.features.filter(f=>f.geometry.type==="Point");assert.ok(p.length>60);for(const m of ["Warszawa","Kraków","Gdańsk","Olsztyn"])assert.ok(p.some(f=>f.properties.n===m),m);
  const o=p.find(f=>f.properties.n==="Olsztyn").geometry.coordinates;assert.ok(Math.abs(o[0]-20.48)<.2&&Math.abs(o[1]-53.78)<.2,"Olsztyn warmiński, nie śląski");
  const f=path.join(D,"data/zapas/polska.pmtiles");assert.equal(fs.readFileSync(f).subarray(0,7).toString(),"PMTiles");assert.ok(fs.statSync(f).size<6e6);assert.match(C("mapa-zapas.js"),/Sentinel-2 cloudless 2016 © <a href="https:\/\/cloudless\.eox\.at"/);
});
test("zdjęcie leży zaraz nad tłem, a napisy na wierzchu; poza opowieściami nic się nie zmienia",()=>{
  const s=strona(),id=s.styl.layers.map(l=>l.id);assert.equal(id.slice(0,3).join(),"t,zapas-d,zapas");assert.ok(id.indexOf("woda")>id.indexOf("zapas-l-lasy"));assert.equal(id.slice(-2).join(),"zapas-g,zapas-t");
  assert.ok(id.filter(i=>/^zapas/.test(i)).every(i=>!widac(s,i)));assert.equal(s.Z.styl(s.styl),s.styl,"drugi raz nic nie dokłada");assert.equal(JSON.stringify(s.styl.layers.find(l=>l.id==="zapas-t").layout["text-font"]),'["Barlow Semi Condensed Medium"]');
});
test("w opowieści zdjęcie i pokrycie terenu widać zawsze, nazwy dopiero gdy podkład milczy",()=>{
  const s=strona();s.Z.opowiesc(true);assert.ok(widac(s,"zapas")&&widac(s,"zapas-d")&&widac(s,"zapas-l-lasy"));assert.ok(!widac(s,"zapas-t"));
  s.Z.start();s.minelo();assert.ok(widac(s,"zapas-t")&&widac(s,"zapas-g"));assert.equal(s.Z.brak(),true);assert.deepEqual(s.zdarzenia,[true]);
  s.on.sourcedata({sourceId:"openmaptiles",tile:{state:"loaded"}});assert.equal(s.Z.brak(),false);assert.ok(!widac(s,"zapas-t")&&widac(s,"zapas"));assert.deepEqual(s.zdarzenia,[true,false]);
  s.Z.opowiesc(false);assert.ok(!widac(s,"zapas")&&!widac(s,"zapas-l-lasy"));
});
test("zerwany spis kafli wczytuje się od nowa, a z kafli tylko te zerwane",()=>{
  const s=strona(),blad={sourceId:"openmaptiles",error:Error("Failed to fetch")};s.on.error(blad);assert.equal(s.Z.brak(),true);s.minelo();assert.equal(s.adres(),1);
  s.zr.tiles=["x"];s.on.sourcedata({sourceId:"openmaptiles",tile:{state:"loaded"}});s.kafle.a={state:"errored"};s.kafle.b={state:"loaded"};s.on.error(blad);assert.equal(s.Z.brak(),false,"jeden kafel to jeszcze nie awaria");s.minelo();assert.deepEqual(s.naprawiane,["a"]);
  s.on.error({sourceId:"openmaptiles",error:{status:404}});s.minelo();assert.equal(s.naprawiane.length,1,"brakującego kafla nie pytamy drugi raz");
});
test("strona wczytuje zapas przed mapą, a tryby i opowieści go nie gaszą",()=>{
  const h=C("index.html"),v=/mapa-zapas\.js\?v=\d+/.exec(h)[0];assert.ok(h.indexOf(v)<h.search(/src="app\.js/));assert.ok(C("sw.js").includes(`"${v}"`));
  const a=C("app.js");assert.match(a,/MAPA_ZAPAS\?\.pilnuj\(map\)/);assert.match(a,/MAPA_ZAPAS\?\.styl\(baseStyle\)/);assert.match(C("solo-mode.js"),/zapas/);assert.match(C("opowiesci.js"),/MAPA_ZAPAS\?\.opowiesc\(true\)/);
});
test("spis arkuszy zgadza się z wydaniami w magazynie",()=>{
  const z=JSON.parse(C("data/opowiesci/zasieg_arkuszy.json")),k=Object.keys(z);assert.ok(k.length>10);for(const [v,w] of Object.entries(z))for(const [y,o] of Object.entries(w)){assert.match(v,/_\d{4}$/);assert.ok(+y>2500&&+y<2900,y);for(const [a,b] of o)assert.ok(a<=b&&a>4300&&b<4700,v)}
});
test("czarne pola zdjęć lotniczych robią się przezroczyste, a ciemne dachy zostają",()=>{
  const {Z}=strona(),W=64,p=new Uint8ClampedArray(W*W*4).fill(120);for(let i=0;i<W*W;i++)p[i*4+3]=255;
  const maluj=(x,y,w,h,v)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)p.fill(v,(j*W+i)*4,(j*W+i)*4+3)},a=(x,y)=>p[(y*W+x)*4+3];
  assert.equal(Z.dziury(p,W,W),0,"jasne zdjęcie zostaje w całości");maluj(40,0,24,64,0);maluj(5,5,10,10,22);
  assert.ok(Z.dziury(p,W,W)>=24*64);assert.equal(a(50,30),0);assert.equal(a(63,63),0);assert.equal(a(10,10),255,"ciemny dach");assert.equal(a(20,30),255);
});
test("pod zdjęciem z lotu ptaka leży satelita, a jasna mapa zostaje bez zmian",()=>{
  const {Z}=strona(),s=Z.pod({version:8,sources:{base:{type:"raster",tiles:["https://x/{z}/{x}/{y}"]}},layers:[{id:"base",type:"raster",source:"base"}]});
  assert.equal(s.layers.map(l=>l.id).join(),"zapas-pd,zapas-p,base");assert.equal(s.sources.base.tiles[0],"zdj://https://x/{z}/{x}/{y}");assert.equal(Z.pod(s),s);const j={sources:{openmaptiles:{}},layers:[]};assert.equal(Z.pod(j),j);
  assert.match(C("app.js"),/MAPA_ZAPAS\?\.pod\(baseStyle\)/);assert.match(C("opowiesci.js"),/podZdjecie\(map,\s*"op-orto"\)/);
});
