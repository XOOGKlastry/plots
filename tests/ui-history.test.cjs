// Historia paneli: zamknięcie panelu pod innym panelem nie zostawia pustego kroku „wstecz”.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function srodowisko(){
  const stos=[null];let i=0,pop;const kolejka=[];
  const history={get state(){return stos[i];},pushState(s){stos.splice(++i);stos.push(s);},replaceState(s){stos[i]=s;},back(){kolejka.push(()=>{if(i>0){i--;pop();}});}};
  const window={addEventListener:(t,f)=>{if(t==='popstate')pop=f;}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../docs/ui-history.js'),'utf8'),{window,history,console});
  return {H:window.UIHistory,history,poz:()=>i,dalej(){while(kolejka.length)kolejka.shift()();}};
}
test('wstecz zamyka panele po kolei',()=>{
  const e=srodowisko(),z=[];e.H.open('menu',()=>z.push('menu'));e.H.open('opowiesc',()=>z.push('opowiesc'));
  e.history.back();e.dalej();assert.deepEqual(z,['opowiesc']);e.history.back();e.dalej();assert.deepEqual(z,['opowiesc','menu']);assert.equal(e.poz(),0);
});
test('zamknięcie dwóch paneli naraz cofa oba wpisy',()=>{
  const e=srodowisko(),z=[];e.H.open('menu',()=>z.push('menu'));e.H.open('opowiesc',()=>z.push('opowiesc'));
  e.H.dismiss('opowiesc');e.H.dismiss('menu');e.dalej();assert.equal(e.H.current(),null);assert.equal(e.poz(),0);assert.deepEqual(z,[]);
});
test('panel zamknięty pod innym jest pomijany przy cofaniu',()=>{
  const e=srodowisko(),z=[];e.H.open('menu',()=>z.push('menu'));e.H.open('dash',()=>z.push('dash'));
  e.H.dismiss('menu');e.history.back();e.dalej();assert.deepEqual(z,['dash']);assert.equal(e.H.current(),null);assert.equal(e.poz(),0);
});
test('przełączenie zakładki może zaczekać na zamknięcie wpisu historii',async()=>{
 const e=srodowisko();e.H.open('gmina-details',()=>{});e.H.dismiss('gmina-details');let settled=false;const p=e.H.settled().then(()=>{settled=true});await Promise.resolve();assert.equal(settled,false);e.dalej();await p;assert.equal(e.H.current(),null);assert.equal(settled,true);
});
