/* Rozumienie zapytań przewodnika bez modelu generatywnego. Nie wykonuje poleceń. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.KamerdynerModel=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const fold=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
 const words=s=>fold(s).match(/[a-z0-9]+/g)||[];
 const stop=new Set("a i albo oraz w we na do dla z ze od po o czy jak co jaki jaka jakie jest sa pokaz mi prosze chcialbym chce wlacz wylacz ukryj warstwa warstwe warstwy mapie mapa mapy dane podaj sprawdz znajdz ile liczba gdzie tego ten tej tu tutaj".split(" "));
 const terms=s=>words(s).filter(w=>w.length>2&&!stop.has(w)&&!/^\d+$/.test(w));
 const related=(a,b)=>a===b||Math.min(a.length,b.length)>=4&&(a.startsWith(b)||b.startsWith(a)||a.slice(0,4)===b.slice(0,4)&&Math.min(a.length,b.length)>=6);
 function rank(q,items,limit=4){
   const t=terms(q);if(!t.length)return [];
   return items.map(x=>{
     const title=words(x.label),hay=words(x.search||"");
     const hits=t.map(w=>title.some(v=>related(w,v))?4:hay.some(v=>related(w,v))?1:0);
     if(!hits.some(Boolean))return null;
     const full=fold(x.label)===fold(q).trim()?15:0;
     return {x,score:full+hits.reduce((a,b)=>a+b,0)-hits.filter(v=>!v).length*2};
   }).filter(x=>x&&x.score>0).sort((a,b)=>b.score-a.score).slice(0,limit).map(o=>o.x);
 }
 const statsAliases=[
  ["ludnosc",/mieszkanc|ludnosc|populac|ile osob/],["lesistosc_proc",/lesist|odsetek las|procent las/],
  ["bezrobocie_proc",/bezroboc/],["powierzchnia",/powierzchni(?!.*mieszkan)|obszar gmin/],
  ["kanalizacja_proc",/kanalizac/],["wodociag_proc",/wodociag/],["gaz_proc",/gaz(y|u|em|ow|\b)/],
  ["saldo_migracji",/saldo migrac/],["przyrost_naturalny",/przyrost natural/],["dochod_na_mieszk",/dochod\w* budzet\w* na mieszk/]
 ];
 function metric(q,defs){
   const f=fold(q);const alias=statsAliases.find(x=>x[1].test(f));const d=alias&&defs.find(d=>d.key===alias[0]);if(d)return [d];
   return rank(q,defs.map(d=>({...d,search:[d.key.replaceAll("_"," "),d.category,d.group].join(" ")})));
 }
 function parse(input){
   const raw=String(input??"").trim().slice(0,300),f=fold(raw);
   const y=f.match(/\b(19\d{2}|20\d{2})\b/);const year=y?Number(y[1]):null;
   const source=/\bzrodl|skad (?:sa |pochodza |macie )?(?:dane|informac)|kto (?:zebral|publikuje|wydal)/.test(f);
   const chart=/wykres|trend|jak .*zmien|na przestrzeni|w czasie/.test(f);
   const value=/^(?:ile|jaki jest|jaka jest|jakie jest|podaj wartosc|podaj liczbe)/.test(f);
   const national=/\b(?:w calej polsce|w polsce|na mapie polski|porownaj gminy|kartogram|mapa statystyczna)\b/.test(f);
   const layer=/warstw|wlacz|wylacz|ukryj|powodz|zalewow|zabytk|grodzisk|dzialk|gpz|ortofoto|z lotu ptaka|stare mapy|herby|krasnal|mpzp|zamk[io]|wiatrak|linie kolejow|linia kolejowa|szlaki|parking|pomnik\w* przyrody/.test(f);
   const story=/opowies|opowiedz|opowiad|histori[aei]|ciekawost|dawniej|legenda/.test(f)&&!/stare mapy|map[ay] historyczn|pomnik\w* historii/.test(f);
   const place=raw.replace(/[?!]+$/,"").replace(/\b(?:w|za|z)\s+(?:19|20)\d{2}\s*(?:r\.?|roku)?\s*$/i,"").match(/(?:^|\s)(?:w|we|dla|ma|mają|maja|mieszka|mieszkają|mieszkaja)\s+(.+)$/i)?.[1]?.trim().replace(/^(?:w|we|dla)\s+/i,"")||"";
   const clean=raw.replace(/^(pokaż|pokaz|znajdź|znajdz|wskaż|wskaz|przejdź do|przejdz do|wyszukaj)\s+/i,"").replace(/[?!]+$/,"").trim();
   if(!raw||/^(pomoc|co umiesz|jak to dziala|przyklady)$/.test(f))return {kind:"help",raw,year};
   if(/^(schowaj sie|ukryj sie|do warstw|zniknij)$/.test(f))return {kind:"dock",raw};
   if(source&&!layer&&!story)return {kind:"source",raw,place,year};
   if(chart||national||value)return {kind:chart?"chart":national?"stats":"value",raw,place,year};
   if(story)return {kind:"story",raw,source,year};
   if(layer||source)return {kind:"layer",raw,on:!/^(wylacz|ukryj)/.test(f),source,year};
   if(statsAliases.some(x=>x[1].test(f)))return {kind:"value",raw,place,year};
   if(/^(pokaz|znajdz|wskaz|przejdz do|wyszukaj|gdzie (?:jest|lezy))\s/.test(f)||words(f).length<=3)return {kind:"place",raw,place:clean.replace(/^gdzie (jest|leży|lezy)\s+/i,""),year};
   return {kind:"unknown",raw,year};
 }
 function municipalities(place,list,lemma){
   if(!place)return [];
   const q=fold(place).trim(),exact=list.filter(g=>fold(g.n)===q||g.k===q);
   if(exact.length)return exact;
   const names=new Map(list.map(g=>[fold(g.n),g.n]));
   const resolved=lemma?.(place,names);
   if(resolved)return list.filter(g=>fold(g.n)===fold(resolved));
   return [];
 }
 function observation(g,d,year,model){
   const m=model.metric(g,d,year||null);
   if(!Number.isFinite(m.value))return null;
   return {value:model.formatValue(m),year:m.year||null,source:m.source||d.source||"Źródło niepodane w danych",url:m.sourceUrl||((m.variableId&&/^\d+$/.test(m.variableId))?"https://bdl.stat.gov.pl/api/v1/variables/"+m.variableId:""),level:d.level};
 }
 return {fold,terms,rank,metric,parse,municipalities,observation};
});
