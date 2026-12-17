const test=require('node:test'),assert=require('node:assert/strict'),S=require('../docs/stats-model.js');
const values=Array.from({length:700},(_,i)=>i+1);
test('quantiles give seven classes with similar counts',()=>{const s=S.classify(values,{palette:'zachod'});assert.equal(s.colors.length,7);const l=S.legend(s,values,0);for(const c of l)assert.ok(Math.abs(c.count-100)<=1,String(c.count));});
test('equal intervals split the range evenly',()=>{const s=S.classify([0,10,20,70],{method:'equal'});assert.equal(s.breaks.length,6);assert.equal(s.breaks[0],10);});
test('repeated values collapse classes without empty colours',()=>{const s=S.classify([0,0,0,0,0,0,1,2],{});assert.ok(s.colors.length<7);assert.equal(S.legend(s,[0,0,0,0,0,0,1,2],0).reduce((n,c)=>n+c.count,0),8);});
test('signed data keep zero as a class boundary',()=>{const v=[-5,-3,-1,1,2,8,9];const s=S.classify(v,{diverging:true});assert.ok(s.diverging);assert.ok(s.breaks.includes(0));assert.notEqual(S.colorOf(-1,s),S.colorOf(1,s));});
test('missing values get the no-data colour and format as a dash',()=>{const s=S.classify(values,{});assert.equal(S.colorOf(null,s),S.NODATA);assert.equal(S.format(NaN),'—');});
test('large numbers are compact',()=>{assert.match(S.format(1234567),/mln/);assert.match(S.format(45678),/tys\./);});
test('zeros get a neutral class of their own in diverging mode',()=>{const v=[-4,-2,-1,0,0,0,0,1,3,5];const s=S.classify(v,{diverging:true});assert.equal(S.classOf(0,s.breaks),s.zeroClass);assert.notEqual(S.classOf(1,s.breaks),s.zeroClass);assert.equal(S.legend(s,v,0)[s.zeroClass].count,4);});
test('many zeros get their own class and the rest is split among positive values',()=>{const v=[...Array(50).fill(0),...Array.from({length:50},(_,i)=>i+1)];const s=S.classify(v,{});assert.equal(s.zeroOnly,0);assert.equal(S.classOf(0,s.breaks),0);assert.notEqual(S.classOf(1,s.breaks),0);const l=S.legend(s,v,0);assert.equal(l[0].label,'0');assert.equal(l[0].count,50);assert.ok(l.length>=5);assert.ok(l[1].label.startsWith('1'));});
test('jenks finds the natural gap',()=>{const v=[1,2,3,4,5,100,101,102,103];const s=S.classify(v,{method:'jenks',classes:2});assert.equal(s.breaks.length,1);assert.ok(s.breaks[0]>5&&s.breaks[0]<=100);});
test('manual breaks are sorted, deduplicated and kept inside the range',()=>{const s=S.classify([0,5,10,50,100],{method:'manual',breaks:[50,10,10,500,-1],zeroClass:false});assert.deepEqual(s.breaks,[10,50]);assert.equal(s.colors.length,3);});
test('number of classes is respected',()=>{const v=Array.from({length:300},(_,i)=>i+1);assert.equal(S.classify(v,{classes:4}).colors.length,4);assert.equal(S.classify(v,{classes:9}).colors.length,9);});
test('manual breaks keep a separate zero class when asked',()=>{const v=[0,0,0,5,10,50,100];const s=S.classify(v,{method:'manual',breaks:[10,50]});assert.equal(s.zeroOnly,0);assert.equal(S.legend(s,v,0)[0].label,'0');assert.equal(S.legend(s,v,0)[0].count,3);});

test('zmiana przypisuje obserwacji rok wybranej wartości, nie ostatni rok szeregu', () => {
  const { observation, measurementMode } = require('../docs/stats-model.js');
  const metric = {year:2023, value:120, history:[
    {year:2013,value:80}, {year:2022,value:110}, {year:2023,value:120}, {year:2025,value:160}
  ]};
  assert.deepEqual(observation(metric, 'value', 'os.'), {year:2023,value:120});
  assert.deepEqual(observation(metric, 'change', 'os.'), {year:2023,value:10});
  assert.deepEqual(observation(metric, 'change10', 'os.'), {year:2023,value:50});
  assert.deepEqual(observation({...metric,value:85}, 'change10', '%'), {year:2023,value:5});
  assert.equal(observation({...metric,history:[{year:2013,value:0}]}, 'change10', 'os.'), null);
  assert.equal(observation({...metric,year:2024,value:null}, 'change', 'os.'), null);
  assert.equal(measurementMode('change10'), 'change10');
  assert.equal(measurementMode('garbage'), 'value');
});
