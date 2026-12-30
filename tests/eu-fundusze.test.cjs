const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname,'..','docs');
const data = file => JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8'));
const eu = data('fundusze-eu.json');
const catalog = data('gminy.json');
test('MFiPR FE aggregates have only stable municipal TERYT, values and provenance', () => {
  assert.deepEqual(eu.units,catalog.gminy.map(g=>g.k).sort());
  assert.equal(eu.units.length,2479);
  assert.equal(eu.variables.length,8);
  assert.equal(eu.accounting.amount_rows_unresolved,0);
  assert.equal(eu.accounting.amount_municipalities,2478);
  assert.equal(eu.accounting.project_unique_contracts,36496);
  for(const d of eu.variables) {
    assert.equal(d.values.length,1);
    assert.deepEqual(d.years,[2026]);
    assert.equal(d.values[0].length,eu.units.length);
    assert.equal(d.descriptive,true);
    assert.ok(d.sourceUrl.startsWith('https://'));
    assert.equal(d.values[0][eu.units.indexOf('1207132')],null); // no Szczawa data, not a fictional zero
    assert.ok(d.values[0].some(Number.isFinite));
    assert.ok(d.values[0].every(v=>v===null||Number.isFinite(v)));
    if(d.mapVariant) {
      const rate=eu.variables.find(v=>v.key===d.mapVariant);
      assert.ok(rate&&rate.unit.includes('/'));
      assert.ok(!rate.mapVariant);
    }
  }
});
test('FE totals and normalized values follow official amount and population semantics',()=>{
  const vals=key=>eu.variables.find(v=>v.key===key).values[0];
  const count=vals('fe_projekty_gmina');
  assert.equal(count.reduce((a,b)=>a+(b||0),0),eu.accounting.project_municipality_occurrences);
  const pop=new Map(catalog.gminy.map(g=>[g.k,g.ludnosc]));
  for(let i=0;i<eu.units.length;i++) {
    const v=vals('fe_wklad_ue')[i],n=vals('fe_wklad_ue_os')[i];
    if(n===null)continue;
    assert.ok(Math.abs(v/pop.get(eu.units[i])-n)<=0.0051);
  }
  assert.ok(eu.variables.find(v=>v.key==='fe_wklad_ue').source.includes('szacunkowe'));
  assert.ok(eu.variables.find(v=>v.key==='fe_projekty_gmina').source.includes('nie sumować'));
});
test('real shared indicator loader serves FE data, missing source and 2026 year',async()=>{
  const ctx=vm.createContext({window:{},AbortSignal,console,fetch:async url=>{
    const f=String(url).split('/').pop();
    return {ok:true,json:async()=>data(f)};
  }});
  for(const f of ['gminy-model.js','gus-client.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
  await ctx.window.GusClient.energy();
  const model=ctx.window.GminyModel;
  const def=model.definitions.find(d=>d.key==='fe_wklad_ue');
  assert.equal(def.mapVariant,'fe_wklad_ue_os');
  const g=catalog.gminy.find(g=>g.k==='2477011');
  assert.ok(g);
  assert.equal(model.metric(g,def).value,eu.variables[0].values[0][eu.units.indexOf(g.k)]);
  assert.equal(model.metric(g,def).year,2026);
  assert.equal(model.metric(g,def,2025).value,null);
  assert.equal(model.metric({k:'1207132'},def).value,null);
  assert.match(model.metric({k:'1207132'},def).source,/MFiPR/);
  assert.ok(ctx.window.GusClient.allYears().includes(2026));
  const map=fs.readFileSync(path.join(root,'stats-map.js'),'utf8');
  assert.match(map,/requested\?\.mapVariant/);
  assert.match(map,/mapDefs = defs\.filter\(d => !d\.mapVariant\)/);
});
