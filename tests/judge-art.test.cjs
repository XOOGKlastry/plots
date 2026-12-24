const test=require('node:test'),assert=require('node:assert/strict');
const {judge}=require('../docs/indicator-model.js'),Art=require('../docs/fact-art.js');
test('ocena wyróżnień: dobrze, źle albo bez oceny',()=>{
  assert.equal(judge({key:'bezrobocie_proc'},'hi').tone,'bad');
  assert.equal(judge({key:'bezrobocie_proc'},'lo').tone,'good');
  assert.equal(judge({key:'firmy_na_1000'},'hi').tone,'good');
  assert.equal(judge({key:'pow_pm10',lowerBetter:true},'hi').tone,'bad');
  assert.equal(judge({key:'pkw_s23_0',descriptive:true,category:'Wybory'},'hi').tone,'neutral');
  assert.equal(judge({key:'pkw_s23_frek',descriptive:true,category:'Wybory'},'hi').tone,'good');
  assert.equal(judge({key:'nsp_niepelnospr_proc',lowerBetter:true},'hi').tone,'neutral');
});
test('treść ciekawostki ma pierwszeństwo przed mylącą ikoną; nieznany temat neutralny',()=>{
  for(const [ic,s] of Object.entries(Art.icons)){assert.ok(Art.scenes.includes(s),ic);assert.match(Art.html({t:'Test'},ic),/<svg viewBox/);}
  assert.equal(Art.scene({t:'Najstarszy dokument'},'church'),'scroll');
  assert.equal(Art.scene({t:'Legenda o diable'},'sparkle'),'magic');
  assert.equal(Art.scene({t:'Kopalnia Guido'},'castle-turret'),'mine');
  assert.equal(Art.scene({t:'Bez ikony'},undefined),'neutral');
});
