/* Rebuild curated, same-year map stories from the Atlas's stored BDL and heraldry records.
   node scripts/mapa-dnia.cjs; no network or modification of source datasets. */
const fs = require('node:fs'), path = require('node:path');
const base = path.join(__dirname, '../docs/data');
const read = f => JSON.parse(fs.readFileSync(path.join(base,f),'utf8'));
const bdl=read('gus-energia.json'), herby=read('herby/motywy.json'), catalog=read('gminy.json'), gminy=catalog.gminy;
const byKey=new Map(bdl.variables.map(v=>[v.key,v])), names=new Map(gminy.map(g=>[g.k,g.n]));
const year=2025, previous=2024, units=bdl.units;
const num=(key,i,y=year)=>{const v=byKey.get(key); const x=v?.values[v.years.indexOf(y)]?.[i];return Number.isFinite(x)?x:null;};
const fmt=(x,d=1)=>Number(x).toLocaleString('pl-PL',{maximumFractionDigits:d});
const sign=x=>(x>0?'+':'')+fmt(x);
const legend=(...items)=>items.map(([label,color])=>({label,color}));
const colors=['#a64822','#296a9a','#4e908b','#c4b8aa','#eeeae2'];
const seq=['#f0e5cf','#e4c487','#c99048','#a75b27','#763611'];
function topic({id,title,sub,period,keys,classes,measure,insight,source='',note,exampleClass=0,rank,links=[]}){
  const values={}, regionCounts=new Map(), counts=Array(classes.length).fill(0), candidates=[];
  units.forEach((k,i)=>{const result=measure(i,k);if(!result)return;const [c,info,score=0]=result;
    if(!Number.isInteger(c)||c<0||c>=classes.length)throw Error('Invalid class '+id);
    values[k]=[c,info];counts[c]++;const woj=k.slice(0,2), r=regionCounts.get(woj)||[0,0];r[1]++;if(c===exampleClass)r[0]++;regionCounts.set(woj,r);if(c===exampleClass)candidates.push({k,n:names.get(k)||k,info,score});});
  const count=counts.reduce((a,b)=>a+b,0);
  candidates.sort((a,b)=>b.score-a.score||a.k.localeCompare(b.k));
  const region=[...regionCounts].map(([k,[n,total]])=>({name:catalog.wojewodztwa.find(w=>w.k===k)?.n||k,n,total})).filter(r=>r.total>0).sort((a,b)=>b.n/b.total-a.n/a.total||b.n-a.n)[0];
  const sources=[...new Set(keys.map(key=>byKey.get(key)?.id).filter(Boolean))];
  return {id,title,sub,period,classes,counts,values,count,total:units.length,
    insight:insight(counts,count),region,focus:exampleClass,note,sources,source:source||'GUS BDL',examples:candidates.slice(0,3).map(({score,...x})=>x),links};
}
const topics=[
  topic({id:'mieszkania-ludnosc',title:'Mieszkań przybywa, ludzi ubywa?',sub:'Dwie zmiany w jednej gminie: liczba mieszkań i liczba mieszkańców.',period:'2024–2025',keys:['mieszkania','ludnosc'],classes:legend(['Mieszkań więcej, ludzi mniej',colors[0]],['Mieszkań więcej, ludzi więcej',colors[1]],['Ludzi więcej, mieszkań nie więcej',colors[2]],['Pozostałe kombinacje',colors[3]]),measure:(i)=>{const a=num('mieszkania',i,previous),b=num('mieszkania',i),c=num('ludnosc',i,previous),d=num('ludnosc',i);if([a,b,c,d].some(x=>x===null)||!a||!c)return null;const m=(b-a)/a*100,p=(d-c)/c*100;return [m>0&&p<0?0:m>0&&p>0?1:m<=0&&p>0?2:3,'Mieszkania '+sign(m)+'%, ludność '+sign(p)+'%',m-p];},insight:n=>fmt(n[0],0)+' gmin odnotowało wzrost zasobu mieszkań przy spadku liczby mieszkańców.',note:'Porównanie rocznych stanów według TERYT 2025, bez korekty zmian granic. Więcej mieszkań nie oznacza wyłącznie nowych budynków. Wartości klasyfikowane przed zaokrągleniem.',links:[['Ludność','ludnosc'],['Mieszkania na 1000 osób','mieszkania_1000']]}),
  topic({id:'migracje',title:'Gdzie mimo ubytku naturalnego ludzie się wprowadzają?',sub:'Saldo migracji stałych i przyrost naturalny na 1000 mieszkańców.',period:'2025',keys:['przyrost_naturalny','bdl_1365234','ludnosc'],classes:legend(['Ubytek naturalny, dodatnie saldo migracji',colors[0]],['Oba wskaźniki dodatnie',colors[1]],['Oba wskaźniki ujemne','#70618e'],['Pozostałe kombinacje',colors[3]]),measure:i=>{const a=num('przyrost_naturalny',i),b=num('saldo_migracji',i);if(a===null||b===null)return null;return[a<0&&b>0?0:a>0&&b>0?1:a<0&&b<0?2:3,'Przyrost '+sign(a)+'‰, migracje '+sign(b)+'‰',b];},insight:n=>fmt(n[0],0)+' gmin z ubytkiem naturalnym miało jednocześnie dodatnie saldo migracji stałych.',note:'Dodatnie saldo migracji nie zawsze w pełni wyrównuje ubytek naturalny. Dane rejestrowe nie obejmują wszystkich faktycznych przeprowadzek.',links:[['Saldo migracji','saldo_migracji'],['Przyrost naturalny','przyrost_naturalny']]}),
  topic({id:'woda-kanalizacja',title:'Wodociąg jest, a kanalizacja?',sub:'Różnica odsetków mieszkańców korzystających z obu sieci (pkt proc.).',period:'2025',keys:['wodociag_proc','kanalizacja_proc'],classes:legend(['Poniżej 0','#7296ae'],['0–<10',seq[0]],['10–<30',seq[1]],['30–<50',seq[3]],['50 i więcej',seq[4]]),measure:i=>{const a=num('wodociag_proc',i),b=num('kanalizacja_proc',i);if(a===null||b===null)return null;const d=Math.round((a-b)*10)/10;return[d<0?0:d<10?1:d<30?2:d<50?3:4,'Wodociąg '+fmt(a)+'%, kanalizacja '+fmt(b)+'% · różnica '+fmt(d)+' p.p.',d];},insight:n=>fmt(n[3]+n[4],0)+' gmin ma różnicę co najmniej 30 punktów procentowych między zasięgiem wodociągu a kanalizacji.',note:'Różnica zasięgów w populacji, nie liczba konkretnych gospodarstw bez kanalizacji. Nie obejmuje indywidualnych studni ani przydomowych oczyszczalni.',exampleClass:4,links:[['Kanalizacja','kanalizacja_proc'],['Wodociąg','wodociag_proc']]}),
  topic({id:'pokolenia',title:'Gdzie dzieci jest mniej niż osób w wieku poprodukcyjnym?',sub:'Liczba osób w wieku poprodukcyjnym na 100 dzieci w wieku 0–14 lat.',period:'2025',keys:['bdl_72291','bdl_72293'],classes:legend(['Poniżej 100','#317c9b'],['100–<150','#ede4d3'],['150–<200','#e0b56d'],['200–<300','#bf7934'],['300 i więcej','#763611']),measure:i=>{const a=num('bdl_72291',i),b=num('bdl_72293',i);if(a===null||b===null||a<=0)return null;const r=b/a*100;return[r<100?0:r<150?1:r<200?2:r<300?3:4,fmt(r)+' osób w wieku poprodukcyjnym na 100 dzieci',r];},insight:n=>fmt(n[3]+n[4],0)+' gmin ma co najmniej dwie osoby w wieku poprodukcyjnym na jedno dziecko w wieku 0–14 lat.',note:'Kategorie wieku według GUS; wiek poprodukcyjny nie jest tym samym co grupa 65+. Nie jest to prognoza demograficzna.',exampleClass:4,links:[['Obciążenie demograficzne','obciazenie_demograficzne']]}),
  topic({id:'ogrzewanie-gazem',title:'Gaz w domu nie zawsze znaczy ogrzewanie gazem',sub:'Odsetek gospodarstw ogrzewających mieszkania gazem wśród odbiorców gazu.',period:'2025',keys:['gaz_odb_gd','gaz_odbiorcy_ogrz'],classes:legend(['Brak odbiorców gazu','#c6d0d5'],['0–<25%',seq[0]],['25–<50%',seq[1]],['50–<75%',seq[3]],['75–100%',seq[4]]),measure:i=>{const a=num('gaz_odb_gd',i),b=num('gaz_odbiorcy_ogrz',i);if(a===null||b===null||a<0||b<0||b>a)return null;if(a===0)return[0,'Brak zarejestrowanych odbiorców gazu'];const r=b/a*100;return[r<25?1:r<50?2:r<75?3:4,fmt(r)+'% · '+fmt(b,0)+' z '+fmt(a,0)+' gospodarstw',b];},insight:n=>fmt(n[4],0)+' gmin ma co najmniej 75% odbiorców gazu, którzy ogrzewają nim mieszkania. W '+fmt(n[0],0)+' gmin nie wykazano odbiorców.',note:'Udział wśród odbiorców gazu, nie wszystkich gospodarstw. Nie informuje o wszystkich źródłach ciepła ani o zużyciu gazu.',exampleClass:4,links:[['Ogrzewanie gazem','gaz_ogrz_udzial']]}),
  topic({id:'gryfy',title:'Gdzie w herbach gmin spotkamy gryfa?',sub:'Mapa potwierdzonych wskazań motywu gryfa w indeksie heraldycznym Atlasu.',period:herby.checked,keys:[],classes:legend(['Rozpoznany gryf','#a64822'],['Brak potwierdzonego wskazania','#e7e3db']),measure:(i,k)=>{const a=herby.entries[k];if(a?.motifs?.includes('gryfy'))return[0,'W indeksie rozpoznano motyw gryfa',1];return[1,'Gryf niepotwierdzony w indeksie'];},insight:n=>fmt(n[0],0)+' gmin ma dotąd rozpoznany motyw gryfa. Mapa pokazuje jego udokumentowane wystąpienia, a nie pełny wykaz.',source:'Indeks herbów Polskiego Atlasu · Wikimedia Commons, źródła urzędowe i oględziny',note:'Brak wskazania nie oznacza braku motywu. Indeks jest nadal uzupełniany; data dotyczy zapisanej wersji indeksu.',links:[['Mozaika herbów','herby']]})
];
if(topics.some(t=>t.count<units.length*0.5||t.examples.length===0))throw Error('Incomplete topic');
const result={version:1,units,topics};
if(require.main===module){
  const dir=path.join(base,'mapa-dnia');fs.mkdirSync(dir,{recursive:true});
  const centres=read('gminy-centra.json');
  const cityIds=['3262011','2261011','3064011','1465011','0264011','1061011','1261011','0663011','2061011'];
  const cities=cityIds.map(k=>({k,n:names.get(k),point:centres[k]}));if(cities.some(c=>!c.n||!c.point))throw Error('Missing reference city');
  const manifest={version:1,topics:topics.map(({values,...t})=>t),names:Object.fromEntries(names),cities};
  fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify(manifest)+'\n');
  for(const t of topics)fs.writeFileSync(path.join(dir,t.id+'.json'),JSON.stringify({id:t.id,values:t.values})+'\n');
}
module.exports=result;
