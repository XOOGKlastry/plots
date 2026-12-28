/* Rebuild: node scripts/pigulka.cjs. Only observed, same-year GUS BDL data. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'docs', 'data');
const read = f => JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const year = 2025;
function build(g,p) {
  const sources = g.sources;
  const entries = g.gminy;
  const pop = row => p.values[row.k]?.year===year ? p.values[row.k].value : undefined;
  const extra = (row,key) => row.uzupelnienia?.lata?.[key]===year ? row.uzupelnienia[key] : undefined;
  const v = (id) => sources[id]?.id;
  const topics = [
    {id:'mieszkancy',key:'ludnosc',label:['Liczba mieszkańców','Population'],unit:['os.','people'],digits:0,source:[p.variable.id],value:pop,map:false},
    {id:'powierzchnia',key:'powierzchnia',label:['Powierzchnia gmin','Municipal area'],unit:['km²','km²'],digits:2,source:[v('powierzchnia_ha')],value:r=>extra(r,'powierzchnia'),map:false},
    {id:'gestosc',key:'gestosc_ludnosci',label:['Gęstość zaludnienia','Population density'],unit:['os./km²','people/km²'],digits:1,source:[p.variable.id,v('powierzchnia_ha')],value:r=>pop(r)/extra(r,'powierzchnia'),map:true},
    {id:'mieszkania',key:'mieszkanie_m2_os',label:['Powierzchnia mieszkań na osobę','Dwelling area per person'],unit:['m²/os.','m²/person'],digits:1,source:[v('mieszkanie_m2_os')],value:r=>extra(r,'mieszkanie_m2_os'),map:true},
    {id:'firmy',key:'firmy_na_1000',label:['Podmioty REGON na 1000 mieszkańców','REGON entities per 1,000 people'],unit:['na 1000 os.','per 1,000 people'],digits:1,source:[v('firmy_na_1000')],value:r=>extra(r,'firmy_na_1000'),map:true},
    {id:'demografia',key:'obciazenie_demograficzne',label:['Osoby w wieku nieprodukcyjnym','People outside working age'],unit:['na 100 os. w wieku produkcyjnym','per 100 of working age'],digits:1,source:[v('obciazenie_demograficzne')],value:r=>extra(r,'obciazenie_demograficzne'),map:true}
  ].map(({value,...topic})=>{
    if(topic.source.some(id=>!Number.isInteger(id))) throw new Error('Missing source: '+topic.id);
    const values=entries.map(r=>({k:r.k,n:r.n,typ:r.typ,value:value(r)})).filter(r=>typeof r.value==='number'&&Number.isFinite(r.value)&&r.value>=0).sort((a,b)=>a.value-b.value || a.k.localeCompare(b.k));
    if(values.length < 2000) throw new Error('Insufficient coverage: '+topic.id);
    const median=(values[Math.floor((values.length-1)/2)].value+values[Math.floor(values.length/2)].value)/2;
    const edge=(x)=>({...x,ties:values.filter(r=>r.value===x.value).length});
    return {...topic,year,count:values.length,total:entries.length,hi:edge(values.at(-1)),lo:edge(values[0]),median};
  });
  return {version:1,year,topics};
}
if(require.main===module) fs.writeFileSync(path.join(root,'pigulka.json'),JSON.stringify(build(read('gminy.json'),read('gus-population.json')),null,2)+'\n');
module.exports={build};
