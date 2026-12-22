const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=path.join(__dirname,'../docs');
/* Mapa i panel na niby: sprawdzamy, że na mapie zostają tylko warstwy z włączonym przełącznikiem. */
function scena(){
  const kl=new Set(),war={a:'visible',b:'visible'},src={a:'x-a',b:'x-b'},box={'x-a':{checked:true},'x-b':{checked:true}},raf=[],czas=[];let obs,st;
  const m={style:{_loaded:true},isStyleLoaded:()=>true,getStyle:()=>({layers:Object.keys(war).map(id=>({id,source:src[id],layout:{visibility:war[id]}}))}),getLayer:id=>id in war,getLayoutProperty:id=>war[id],setLayoutProperty(id,k,v){war[id]=v;return this;},on:(e,f)=>{st=f;}};
  const window={PLOTS:{map:m},ExtraLayers:{LAYERS:['a','b'].map(id=>({id,layers:()=>[{id}]}))},TerrainTiles:{layerIds:{}},PLOTS_ENERGY:{layerIds:{}}};
  vm.runInNewContext(fs.readFileSync(path.join(D,'solo-mode.js'),'utf8'),{window,document:{body:{classList:{contains:k=>kl.has(k)}},getElementById:i=>box[i],querySelectorAll:()=>[]},requestAnimationFrame:f=>raf.push(f),MutationObserver:class{constructor(f){obs=f;}observe(){}},setTimeout:f=>czas.push(f),clearTimeout(){},Map,Set,Object});
  const krok=()=>{obs();while(raf.length)raf.shift()();while(czas.length)czas.shift()();};
  return {war,m,box,tryb(k,on){on?kl.add(k):kl.delete(k);krok();},przel(id,on){box['x-'+id].checked=on;m.setLayoutProperty(id,'visibility',on?'visible':'none');st();krok();},krok,window};
}
test('warstwa wyłączona w trakcie opowieści nie wraca po wyjściu, pozostałe wracają',()=>{
  const s=scena();s.tryb('op-open',true);assert.deepEqual(s.war,{a:'none',b:'none'});s.przel('a',false);s.tryb('op-open',false);assert.deepEqual(s.war,{a:'none',b:'visible'});
});
test('warstwa włączona ponownie w trakcie trybu jest ukryta i pojawia się po wyjściu',()=>{
  const s=scena();s.tryb('stats-open',true);s.przel('a',false);s.przel('a',true);assert.equal(s.war.a,'none');s.tryb('stats-open',false);assert.equal(s.war.a,'visible');
});
test('strażnik gasi warstwę bez włączonego przełącznika',()=>{
  const s=scena();s.box['x-b'].checked=false;s.window.SoloMode.straznik();assert.deepEqual(s.war,{a:'visible',b:'none'});
});
test('strażnik zna warstwy terenu, energetyki i dodatkowe',()=>{
  assert.match(fs.readFileSync(path.join(D,'terrain.js'),'utf8'),/layerIds: Object\.fromEntries/);assert.match(fs.readFileSync(path.join(D,'energy.js'),'utf8'),/layerIds: Object\.fromEntries/);
});
test('usługi przenoszone do nowej grupy razem z elementem, na którym wiszą zdarzenia',()=>{
  const r=fs.readFileSync(path.join(D,'layer-regroup.js'),'utf8');assert.match(r,/box\.append\(pl\)/);assert.doesNotMatch(r,/\.\.\.pl\.children/);
});
