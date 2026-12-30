/* Rozumienie zapytań przewodnika bez modelu generatywnego. Nie wykonuje poleceń. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.KamerdynerModel=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const fold=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
 const words=s=>fold(s).match(/[a-z0-9]+/g)||[];
 const stop=new Set("a i albo oraz w we na do dla z ze od po o czy jak co jaki jaka jakie jest sa pokaz mi prosze chcialbym chce wlacz wylacz ukryj warstwa warstwe warstwy mapie mapa mapy dane podaj sprawdz znajdz ile liczba gdzie tego ten tej tu tutaj tych tym tego taka taki takie tam opowiedz opowiesc opowiesci opowiesciach historie historia ciekawostki szukaj wyszukaj znajdz przeczytaj czytaj posluchaj opowiadanie poczytaj temat dotyczace dotyczacy zwiazane chcialabym poprosze mozna moge powinien gdzie znajde przenies przejdz otworz pokazac wyswietl ustaw jaki jaka jakie mamy rozdzial krok warstwach warstwie".split(" "));
 const terms=s=>words(s).filter(w=>w.length>2&&!stop.has(w)&&!/^\d+$/.test(w));
 const related=(a,b)=>a===b||Math.min(a.length,b.length)>=4&&(a.startsWith(b)||b.startsWith(a)||a.slice(0,4)===b.slice(0,4)&&Math.min(a.length,b.length)>=5);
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
  ["mieszk_lazienka_proc",/lazienk(?!i krolewsk|ach krolewsk)|\btoalet|ubikacj|slawojk|wychod(ek|ki)/],["drzewa_drogi_m_km2",/\balej(a|e|i|ach|ami)?\b|drzew\w* przy (drodz|drog)/],
  ["gestosc_ludnosci",/gestosc zalud|gestosc ludnosci|osob na km/],
  ["dochod_na_mieszk",/dochod\w* (?:budzet\w* )?na mieszk/],
  ["pit_na_mieszk",/pit na mieszk/],
  ["mieszkanie_m2_os",/powierzchni\w* mieszkan|metrow kwadratowych na osobe/],
  ["firmy_na_1000",/regon|firm\w* na 1000|przedsiebiorstw na 1000/],
  ["ludnosc",/mieszkanc|ludnosc|populac|ile osob/],["lesistosc_proc",/lesist|odsetek las|procent las/],
  ["bezrobocie_proc",/bezroboc/],["powierzchnia",/powierzchni(?!.*mieszkan)|obszar gmin/],
  ["kanalizacja_proc",/kanalizac/],["wodociag_proc",/wodociag/],["gaz_proc",/gaz(y|u|em|ow|\b)/],
  ["saldo_migracji",/saldo migrac/],["przyrost_naturalny",/przyrost natural/],["dochod_na_mieszk",/dochod\w* budzet\w* na mieszk/]
 ];
 function metric(q,defs){
   const f=fold(q);const alias=statsAliases.find(x=>x[1].test(f));const d=alias&&defs.find(d=>d.key===alias[0]);if(d)return [d];
   return rank(q,defs.map(d=>({...d,search:[d.key.replaceAll("_"," "),d.category,d.group].join(" ")})));
 }
 const layerAliases=[
  ["terr-powodz",/powodz|zalew|podtop|zaleje|wyleje|teren zalewowy/],
  ["terr-lasy",/\blasy\b|\blasy panstwowe|drzewostan/],["terr-osuwiska",/osuwisk|osuwa sie/],["x-susza",/susza|suszy/],
  ["plan-mpzp",/mpzp|plan miejscow|plan zagospodarowania|czy moge (?:tu |tutaj )?(?:budowac|wybudowac|postawic)|co moge wybudowac/],
  ["plan-pog",/plan ogolny/],["lyrDz",/granice dzialek|ewidencj\w* grunt|dzialk\w* ewidencyjn|numery dzialek/],["plan-granice",/granice dzialek|ewidencj\w* grunt|dzialk\w* ewidencyjn|numery dzialek/],
  ["lyrAdr",/punkty adres|numery adres|adresy na mapie/],
  ["x-stare-mapy",/stare mapy|stara mape|mapy historycz|mapa historycz|przedwojenn\w* map|archiwaln\w* map|wig\b/],
  ["x-zabory",/granice zabor|mapa zabor|zabor\w* na mapie/],
  ["x-herby",/herb(y|ow|ami|\b)|witra[zz]/],["x-figurki",/krasnal|figurk/],["x-smieszne",/smiesz\w* nazw|dziwn\w* nazw/],
  ["x-gios",/jakosc powietrza|smog|zanieczyszczen\w* powietrza|gios/],
  ["en-moce",/wolne moce|moc przylacz|przylaczyc|przylaczeniow/],["en-wn",/\bgpz\b|wysoki\w* napiec|stacj\w* elektroenergetyczn/],
  ["en-pv",/fotowolta|farmy solar|elektrown\w* slonecz/],["en-wiatr",/farmy wiatrow|turbin\w* wiatrow/],["x-mlyny",/wiatrak|mlyn/],["x-widoki",/wiez\w* widokow|punkt\w* widokow|dostrzegaln/],["x-jaskinie",/jaskini|\bjaskin\b|wodospad|\bgrot[ay]?\b/],["x-kapliczki-gdzie",/(najwiecej|gdzie|gesto|ile)\b.*kaplicz/],["x-kapliczki",/kaplicz|krzyz\w* (przydrozn|pokutn)/],["x-latarnie",/latarni\w* morsk|latarnie/],["x-kanaly",/\bkanaly?\b.*(wodn|zeglown|sluz)|\bsluz[ay]?\b|pochylni/],
  ["x-zamki",/zamk[io]|zamkow/],["x-zabytki",/zabytk|rejestr zabytk/],["x-pomniki",/pomnik\w* histori/],
  ["x-kolej",/linia kolej|linie kolej|tor\w* kolej|kolejowa|tras\w* kolej/],["x-kolej-dawna",/dawna kolej|nieczynna kolej|kolej historycz/],
  ["x-bary",/\bbar(y|ow)? mleczn/],["x-kina",/\bkin(o|a|ach)?\b/],["x-ratownicy",/\bgopr\b|\btopr\b|\bwopr\b|ratowni(k|cy|kow)/],["x-cegielnie",/cegieln/],["x-cukrownie",/cukrown/],["x-papiernie",/papierni|fabryk\w* papieru/],["x-pgr",/\bpgr/],["x-zalana",/podwodnic|zalan\w* kopaln|zapadlisk|pojezierze olkuskie/],["x-wczasy",/dom\w* wczasow|osrod\w* wczasow/],["x-uzdrowiska",/uzdrowisk|sanatori/],["x-dawne-miasta",/dawn\w* miast|stracil\w* prawa miejskie/],["x-bitwy",/\bbitw/],["x-parki",/park\w* narodow/],["x-puszcze",/\bpuszcz/],["x-jeziora",/najwieksz\w* jezior|gdzie sa jeziora/],["x-ladolod",/lodowiec|ladolod|moren/],["x-gatunki",/gdzie (zyje|zyja|mieszka|mieszkaja)\b.*(los|wilk|niedzwied|jez|zwierz)/],["x-nazwy-od",/nazw\w* od (wilka|grzyb|diabla|szkla|cegly)/],
  ["x-sady",/\bsad(y|ow|ach|ami)?\b|\bjab(lka|lek|lko|loni|lonie)\b/],["x-winnice",/\bwinnic|\bwino(brani|rosl)?|\bwina\b|winogron/],["x-szkoly",/(naj(mniejsz|wieksz)|podstawow)\w* szkol|szkol\w* podstawow|podstawowk|patron\w* szkol/],["x-apteki",/\baptek|\baptecz/],["x-handel",/dom\w* towarow|hal\w* targow|supersam|\bpdt\b/],["x-dziwne",/krzyw\w* (wiez|dom)|dziwn\w* (dom|budyn)|do gory nogami/],["x-ikony",/modernizm|architektur\w* prl|beton\w* (budyn|blok|ikon)|brutalizm/],["x-organy",/\borgan(y|ow|ach)\b|piszczal/],["x-filmy",/\bfilm|krecon|serial|plener\w* film|scen\w* z film/],["x-zaglebia",/zaglebi\w* (rzemies|mebl|stolar|choin)|rzemiosl|rzemiesln|kusnierz|krasnal|sitarz|garbarz|kowal|stolarz/],["x-osiedla",/osiedl\w* (robotnicz|patronack|kolejow)|\bfamilok|dom\w* tkacz|koloni\w* robotnicz/],["x-lampy",/latarn\w* (uliczn|sodow|led)|lamp\w* (uliczn|sodow)|fabryk\w* (lamp|latarn|zarow)|producen\w* (lamp|oswietl|latarn)/],["x-porodowki",/porodowk|\bporod|oddzial\w* poloznicz|\bpolozn/],["x-imiona",/\bimi(e|on|ona|enia)\b/],["x-nadajniki",/nadajnik|radiostacj|\bradi(o|a|owe|owy|owych)\b/],["x-uczelnie",/uczelni|uniwersytet|politechnik|\bstud(ia|iow|ent)/],["x-wiezienia",/wiezien|zaklad\w* karn|areszt|\bcela\b/],["x-zwyczaje",/zwyczaj|\bobrzed|dziedzictw\w* niematerial|niematerial|rekodzie|\bhaft|koronk/],["x-produkty",/produkt\w* (tradyc|regional)|kuchni\w* regional|potraw\w* regional/],["x-zoo",/\bzoo\b|ogrod\w* zoologi/],["x-bacowki",/bacow|\bbac[ay]\b|oscyp|\bredyk|\bjuhas/],["x-widma",/lotnisk\w* (widm|opuszcz|dawn|poradziec)|(opuszczon|dawn|poradziec)\w* lotnisk|odcin\w* lotniskow|\bdol\b/],["x-domki-pradu",/transformator|\btrafo|domk\w* dla pradu/],["x-straze",/straz\w* pozarn|\bremiz|\bosp\b|strazack/],["x-aed",/defibrylator|\baed\b/],["x-stawy",/\bstaw(y|ow|ach|ami)?\b|\bkarp/],["x-zbiorniki",/(zalan|zatop|pod woda)\w*.*(wies|wsi)|(wies|wsi)\w* (pod woda|na dnie|zalan|zatop)|sztuczn\w* jezior|zbiornik\w* zaporow/],["x-rowy",/\brow(y|ow)?\b|melior|\bdren(y|ow|az)|odwodni|\bzastaw(ka|ki|ek)\b|\bjaz(y|ow)?\b/],["x-waly",/\bwal(y|ow)?\b.*(powodz|rzek)|przeciwpowodziow/],["x-ekrany",/ekran\w* (akustyczn|dzwiek|przy drodz)|halas\w* (przy|od|z) dro/],["x-mola",/\bmol[oa]\b/],["x-biogazownie",/biogaz/],["x-numery",/numer\w* drog|drog\w* z numer|\bdrogowskaz|tras\w* europejsk|drog\w* (krajow|wojewodzk|ekspresow)|autostrad/],["x-linie",/lini\w* kolejow|numer\w* lini|stacj\w* kolejow|mapa kolej|schemat\w* lini/],["x-przejazdy",/przejazd\w* kolej|ostry\w* kat/],["x-czarne",/czarn\w* punkt|niebezpieczn\w* (skrzyzowan|drog|miejsc)/],["x-kominy",/\bkomin(y|ow|ach|em|\b)|chlodni\w* komin|\bmaszt(y|ow|\b)/],["x-szyby",/\bszyb(y|ow|\b)|sztolni|\bhald[ay]?\b/],["x-zaklady",/zaklad\w* przemysl|duz\w* zaklad|teren\w* przemysl/],["x-brody",/\bprom(y|ow|em|\b)|\bbrod(y|ow|\b)|przepraw\w* promow/],["x-cokoly",/czolg|parowoz|samolot\w* na cokol/],["x-murale",/mural/],["x-gieldy",/gield|bazar|pchli\w* targ|staroci/],["x-hokej",/hokej|lodowisk/],["x-szlaki-piesze",/szlak\w* (turyst|pies|gorsk|czerwon|niebiesk|zielon|zolt|czarn)|\bszlaki\b|orla perc|wedrowk/],["x-trasy-rowerowe",/(tras|szlak)\w* rowerow|eurovelo|green velo|singletrack/],["x-narty",/\bnart|narciarsk|biegowk|\bstok(i|ow|\b)|snowboard/],["x-schroniska",/schronisk/],["x-noclegi",/\bhotel|pensjonat|\bmotel|\bnocleg|przenocowa/],["x-szlaki-konne",/kajak|szlak\w* konn|jazd\w* konn/],["x-lesne",/zanocuj|nocowa\w* w lesie|spac w lesie|wiat[ay]\b/],["x-kempingi",/kemping|camping|namiot|biwak|kamper/],["x-konie",/stadnin|wyscig\w* konn|\bkoni[ek]?\b|hucul/],["x-porcelana",/porcelan|ceramik|fajans/],["x-grodziska",/grodzisk|\bgrod(y|ow)\b/],["x-wspinaczka",/wspinacz|scianki wspin/],["x-skocznie",/skoczni/],["x-goraca-woda",/\bterm(y|ow|ach)\b|geoterm\w* wod|goraca woda/],["x-dinozaury",/dinozaur|skamienialo/],["x-numery-domow",/numer\w* dom/],["x-ogrody-dzialkowe",/ogrod\w* dzialk/],["x-biblioteczki",/biblioteczk|bookcross/],["x-zuzel",/zuzel|zuzlow/],["x-lotniska",/lotnisk/],["x-kopalnie",/kopaln|gornictw|hutnictw/],["x-yt-legendy",/\byou\s*tube\b|\byt\b|kultow\w* mem/],["x-yt-drogi",/autostrady polska|ciekawostki drogowe/]
 ];
 function layerTargets(q){const f=fold(q);return layerAliases.filter(x=>x[1].test(f)).map(x=>x[0]);}
 // Search the live catalogue, rather than maintaining an intent whitelist.
 // A name hit always outranks a keyword or group hit. One typo is tolerated
 // only in longer words; no result is inferred from arbitrary partial matches.
 const layerText=s=>fold(s).replace(/\byou\s+tube\b/g,"youtube").replace(/\byt\b/g,"youtube").replace(/[^a-z0-9]+/g," ").trim();
 const layerPhrase=s=>layerText(s).replace(/^(?:(?:prosze|pokaz(?:ac)?|wlacz|wylacz|ukryj|odkryj|otworz|wyswietl|ustaw|znajdz|szukaj|wyszukaj|wskaz|przejdz do|warstw(?:a|e|y|ie|ach)|mi|na mapie|na mapach)\s+)+/,"").replace(/\s+(?:na mapie|prosze)$/,"").trim();
 const layerWords=s=>words(layerText(s)).filter(w=>w.length>=2&&!stop.has(w)&&!["legende","legendzie","zrodlo","zrodla","aktywne","aktywnych","sa","r"].includes(w));
 function oneEdit(a,b){
   if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
   if(a.length===b.length){const miss=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])miss.push(i);return miss.length===1||(miss.length===2&&miss[1]===miss[0]+1&&a[miss[0]]===b[miss[1]]&&a[miss[1]]===b[miss[0]]);}
   if(a.length>b.length)[a,b]=[b,a];let i=0,j=0,skip=0;
   while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else if(++skip>1)return false;else j++;}return true;
 }
 function wordScore(a,b,prefix=false){
   if(a===b)return 5;
   if(prefix&&a.length>=3&&b.startsWith(a))return 4;
   // Tighter than the generic story matcher: nieruchome != nierealny.
   let common=0;while(common<Math.min(a.length,b.length)&&a[common]===b[common])common++;
   const short=Math.min(a.length,b.length),long=Math.max(a.length,b.length);
   if(short>=4&&common>=Math.max(4,Math.ceil(short*.75))&&long-short<=4)return 3;
   return oneEdit(a,b)?2:0;
 }
 function layerMatches(q,items,{limit=8,prefix=false}={}){
   const f=layerPhrase(q),tokens=layerWords(f),ids=layerTargets(q);
   if(!f&&!ids.length)return [];
   return items.flatMap(x=>{
     const title=layerText(x.label),tw=words(title),kw=words(layerText(x.keywords||x.search||"")),dw=words(layerText(x.sub||x.desc||"")),gw=words(layerText(x.group||""));
     const exact=title===f, alias=ids.includes(x.id);
     const matches=tokens.map(t=>{
       const best=a=>Math.max(0,...a.map(v=>wordScore(t,v,prefix)));
       return {title:best(tw),keyword:best(kw),desc:best(dw),group:best(gw)};
     });
     const n=tokens.length,covered=matches.filter(m=>m.title||m.keyword||m.desc||m.group).length,
       titleHits=matches.filter(m=>m.title).length, realHits=matches.filter(m=>m.title||m.keyword||m.desc).length;
     const complete=!!n&&covered===n, titleAll=!!n&&titleHits===n;
     const contentAll=!!n&&realHits===n;
     if(!exact&&!alias&&(!covered||(!complete&&titleHits===0)))return [];
     const quality=matches.reduce((sum,m)=>sum+(m.title?m.title*16:m.keyword?m.keyword*5:m.desc?m.desc*3:m.group||0),0);
     const score=(exact?1200:0)+(titleAll?340:0)+(contentAll?90:0)+(alias?220:0)+quality-(n-covered)*90;
     const confident=exact||alias||contentAll||complete&&titleHits>0;
     if(score<=0)return [];
     return [{item:x,score,exact,alias,complete:exact||contentAll,confident,titleHits,covered}];
   }).sort((a,b)=>b.score-a.score||a.item.label.localeCompare(b.item.label,"pl")).slice(0,limit);
 }
 function rankLayers(q,items,limit=8){return layerMatches(q,items,{limit}).map(x=>x.item);}
 function catalogueIntent(q,items){
   if(!["place","unknown","story","source","value"].includes(q.kind))return q;
   const f=fold(q.raw), explicitStory=/^(?:prosze\s+)?(?:opowiedz|opowiesc|opowiesci|przeczytaj|czytaj|posluchaj|poczytaj)\b/.test(f);
   if(explicitStory||/^(ile|jaki jest|jaka jest|podaj wartosc|podaj liczbe)\b/.test(f))return q;
   const best=layerMatches(q.raw,items,{limit:1})[0];
   if(!best?.confident)return q;
   // A bare statistical indicator (e.g. "ludność") keeps its conversation
   // meaning. "Pokaż [exact layer name]" can select a named thematic layer.
   if(q.kind==="value"&&!(best.exact&&/^(pokaz|otworz|wyswietl|wlacz)\b/.test(f)))return q;
   if(q.kind==="story"&&!best.exact&&!best.alias&&!best.titleHits)return q;
   return {...q,kind:"layer",source:q.kind==="source"||q.source||false,on:!/^(wylacz|ukryj)/.test(f)};
 }
 function storyHits(q,catalog){
   const t=terms(q);if(!t.length)return [];
   const best=(text)=>{const a=words(text);return t.filter(w=>a.some(v=>related(w,v))).length;};
   return catalog.flatMap(s=>{
     const title=best(s.title),sub=best(s.sub),steps=s.steps||[];
     let h=null;
     for(let i=0;i<steps.length;i++){const st=steps[i],a=best(st.title),b=best(st.search);const total=best(st.title+" "+st.search);if(!total)continue;
       // Konkretne trafienie w tytule kroku ma pierwszeństwo przed przypadkową wzmianką.
       const score=a*7+total*3+b-(t.length-total)*3;
       if(score>0&&(!h||score>h.score))h={step:i,stepTitle:st.title,score};
     }
     const combined=best(s.title+" "+s.sub),overall=title*10+sub*4-(t.length-combined)*3;
     if(overall<=0&&!h)return [];
     return [{...s,score:Math.max(overall,h?.score||0),...(h&&h.score>overall?{step:h.step,stepTitle:h.stepTitle}:{step:0})}];
   }).sort((a,b)=>b.score-a.score).slice(0,5);
 }
 // Explicit, short tool commands. Narrow matches preserve all existing
 // municipality/indicator/layer/lecture queries and never trigger a side effect.
 const toolPatterns=[
   ["active-layers",/^(?:(?:pokaz|sprawdz|wymien|lista)\s+)?(?:aktywne|wlaczone|widoczne) warstwy$|^(?:co|jakie warstwy) (?:jest|sa) wlaczone$/],
   ["layers",/^(?:(?:otworz|pokaz)\s+)?(?:wszystkie warstwy|katalog warstw|warstwy mapy|warstwy)$/],
   ["basemap",/^(?:(?:zmien|wybierz|pokaz|przelacz)\s+)?(?:podklad|podklad mapy|podklady mapy|rodzaj mapy|widok mapy)$/],
   ["here",/^(?:(?:pokaz|sprawdz|poznaj)\s+)?(?:ta gmina|te gmine|gmina tutaj|aktualna gmina|wybrana gmina|biezaca gmina|co to za gmina)$/],
   ["share-map",/^(?:(?:skopiuj|kopiuj|pokaz|udostepnij)\s+)?(?:link do mapy|link do widoku|widok mapy link|udostepnij mape)$/],
   ["catalog",/^(?:(?:otworz|pokaz|sprawdz)\s+)?(?:katalog danych|katalog zrodel|zrodla danych|licencje|zrodla i licencje)$/],
   ["stories",/^(?:(?:otworz|pokaz)\s+)?(?:wszystkie opowiesci|katalog opowiesci|galeria opowiesci)$/],
   ["charts",/^(?:(?:otworz|pokaz)\s+)?(?:wykresy|tabela gmin|ranking gmin)$/],
   ["statistics",/^(?:(?:otworz|pokaz)\s+)?(?:statystyki|mapa wskaznikow|mapa statystyczna)$/]
 ];
 function toolIntent(raw){const f=fold(raw).trim().replace(/[.!?]+$/,"").trim();return toolPatterns.find(([,re])=>re.test(f))?.[0]||null;}
 // Every suggestion has an actual target in the tool/metric/story parser.
 const commonTopics=[
   {label:"Ludność",query:"ludność",keys:["ludnosc","mieszkancy","populacja"]},
   {label:"Bezrobocie",query:"bezrobocie",keys:["bezrobocie","bezrobotni"]},
   {label:"Lesistość",query:"lesistość",keys:["lesistosc","lasy"]},
   {label:"Powierzchnia",query:"powierzchnia",keys:["powierzchnia","obszar"]},
   {label:"Ciekawostki",query:"ciekawostki",keys:["ciekawostki","fakty"]},
   {label:"Opowieści",query:"opowieści",keys:["opowiesci","historia"]}
 ];
 function questionSuggestions(raw,list=[],context=null){
   const f=fold(raw).trim().replace(/\s+/g," ");if(f.length<2||f.length>80)return [];
   // Prefer exact names or TERYT codes, then the topic typed after them.
   // Duplicate names remain separate selectable questions.
   const named=list.filter(g=>{const n=fold(g.n);return f.startsWith(n+" ")||f.startsWith(String(g.k)+" ");});
   if(named.length){
      const size=Math.max(...named.map(g=>f.startsWith(String(g.k)+" ")?String(g.k).length:fold(g.n).length));
      const result=[];
      for(const g of named.filter(g=>(f.startsWith(String(g.k)+" ")?String(g.k).length:fold(g.n).length)===size)){
        const suffix=f.slice(size).trim();if(!suffix)continue;
        for(const t of commonTopics.filter(t=>t.keys.some(k=>k.startsWith(suffix)))){
          result.push({label:g.n+" · "+t.label,query:String(g.k)+" "+t.query,sub:[g.typ,"TERYT "+g.k].filter(Boolean).join(" · ")});
          if(result.length>=5)return result;
        }
      }
      if(result.length)return result;
   }
   return commonTopics.filter(t=>t.keys.some(k=>k.startsWith(f))).map(t=>({label:t.label,query:t.query,sub:context?"Gmina: "+context.n:"Zapytaj o gminę"})).slice(0,5);
 }
 function parse(input){
   const raw=String(input??"").trim().slice(0,300),f=fold(raw);
   const y=f.match(/\b(19\d{2}|20\d{2})\b/);const year=y?Number(y[1]):null;
   const source=/\bzrodl|skad (?:sa |pochodza |macie )?(?:dane|informac)|kto (?:zebral|publikuje|wydal)/.test(f);
   const chart=/wykres|trend|jak .*zmien|na przestrzeni|w czasie/.test(f);
   const value=/^(?:ile|jaki jest|jaka jest|jakie jest|podaj wartosc|podaj liczbe)/.test(f);
   const national=/\b(?:w calej polsce|w polsce|na mapie polski|porownaj gminy|kartogram|mapa statystyczna)\b/.test(f);
   const layer=layerTargets(f).length>0||/warstw|wlacz|wylacz|ukryj|powodz|zalewow|zabytk|grodzisk|dzialk|gpz|ortofoto|z lotu ptaka|stare mapy|herby|krasnal|mpzp|zamk[io]|wiatrak|linie kolejow|linia kolejowa|szlaki|parking|pomnik\w* przyrody/.test(f);
   const story=/opowies|opowiedz|opowiad|histori[aei]|ciekawost|ciekaw[ey]g|dawniej|legenda|poczytaj|przeczytaj|czytaj|posluchaj/.test(f)&&!/stare mapy|map[ay] historyczn|pomnik\w* historii/.test(f);
   const place=raw.replace(/[?!]+$/,"").replace(/\b(?:w|za|z)\s+(?:19|20)\d{2}\s*(?:r\.?|roku)?\s*$/i,"").match(/(?:^|\s)(?:w|we|dla|ma|mają|maja|mieszka|mieszkają|mieszkaja)\s+(.+)$/i)?.[1]?.trim().replace(/^(?:w|we|dla)\s+/i,"")||"";
   const clean=raw.replace(/^(pokaż|pokaz|znajdź|znajdz|wskaż|wskaz|przejdź do|przejdz do|wyszukaj)\s+/i,"").replace(/[?!]+$/,"").trim();
   if(/^(?:[-–—]\s*)?(?:od nowa|zacznij od nowa|reset|nowa rozmowa|wyczysc kontekst)[.!? ]*$/.test(f))return {kind:"reset",raw};
   const tool=toolIntent(raw);if(tool)return {kind:"tool",tool,raw,year};
   if(!raw||/^(pomoc|co umiesz|jak to dziala|przyklady)$/.test(f))return {kind:"help",raw,year};
   if(/^(czesc|hej|siema|dzien dobry|dziekuje|dzieki|super)[!.? ]*$/.test(f))return {kind:"greeting",raw};
   if(/^a (?:w|we|dla|za)\s+/.test(f)&&!layer&&!story)return {kind:"followup",raw,place:year?null:place,year};
   const cmpRaw=raw.replace(/\s+(?:w|za|z)\s+(?:19|20)\d{2}\s*(?:r\.?|roku)?[?!]?$/i,"");
   const cmp=cmpRaw.match(/^porównaj\s+(.+?)\s+(?:i|z|oraz)\s+(.+?)\s+(?:pod względem|według|w kategorii)\s+(.+)$/i)||cmpRaw.match(/^porownaj\s+(.+?)\s+(?:i|z|oraz)\s+(.+?)\s+(?:pod wzgledem|wedlug|w kategorii)\s+(.+)$/i);
   if(cmp)return {kind:"compare",raw,places:[cmp[1],cmp[2]],indicator:cmp[3],year};
   if(/^porownaj\s+/.test(f)){const c=cmpRaw.match(/^por[oó]wnaj\s+(.+?)\s+(?:w|we|dla)\s+(.+?)\s+(?:i|oraz|z)\s+(.+?)[?!]?$/i);if(c)return {kind:"compare",raw,indicator:c[1],places:[c[2],c[3]],year};}
   const prof=raw.match(/^(?:pokaż|pokaz|otwórz|otworz|przejdź do|przejdz do)?\s*(?:profil|dane|informacje)\s+(?:gminy\s+|miasta\s+|o\s+)?(.+)$/i);
   if(prof&&!source&&!chart&&!layer&&!statsAliases.some(x=>x[1].test(f)))return {kind:"profile",raw,place:prof[1].replace(/[?!]+$/,""),year};
   if(/^(schowaj sie|ukryj sie|do warstw|zniknij)$/.test(f))return {kind:"dock",raw};
   if(source&&!layer&&!story)return {kind:"source",raw,place,year};
   if(story&&/opowies|opowiedz|opowiad|poczytaj|przeczytaj|czytaj|posluchaj|ciekawost/.test(f))return {kind:"story",raw,source,year};
   if(layer&&!chart&&!national&&(!value||/\bczy\b|powodz|budowac/.test(f)))return {kind:"layer",raw,on:!/^(wylacz|ukryj)/.test(f),source,year,place};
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
 // Resolve a municipality independently of word order. Exact full names/codes
 // outrank inflected fragments; never silently choose one of duplicate TERYTs.
 function locate(raw,list,lemma){
   const q=fold(raw).trim(), direct=municipalities(q,list,lemma);
   if(direct.length)return {matches:direct,rest:"",explicit:true};
   const tok=words(raw), names=new Map();
   for(const g of list){const n=words(g.n).join(" ");if(!names.has(n))names.set(n,[]);names.get(n).push(g);names.set(String(g.k),[g]);}
   const spans=[];
   for(let len=Math.min(5,tok.length);len>=1;len--)for(let i=0;i+len<=tok.length;i++){
     const phrase=tok.slice(i,i+len).join(" ");
     if(len===1&&(stop.has(phrase)||phrase.length<3||/^\d{4}$/.test(phrase)))continue;
     const exact=names.get(phrase);
     if(exact)spans.push({i,len,matches:exact,exact:true});
   }
   if(!spans.length&&lemma){
     const nmap=new Map([...names].filter(([k])=>!/^\d+$/.test(k)).map(([k,v])=>[k,v[0].n]));
     // Only consider plausible noun phrases, not isolated command or metric words.
     for(let len=Math.min(4,tok.length);len>=1;len--)for(let i=0;i+len<=tok.length;i++){
       const t=tok.slice(i,i+len),phrase=t.join(" ");
       if(t.some(x=>stop.has(x)||/^\d+$/.test(x))||phrase.length<4||statsAliases.some(x=>x[1].test(phrase)))continue;
       const n=lemma(phrase,nmap), matches=n&&names.get(words(n).join(" "));
       if(matches?.length)spans.push({i,len,matches,exact:false});
     }
   }
   if(!spans.length)return {matches:[],rest:raw,explicit:false};
   spans.sort((a,b)=>b.len-a.len||Number(b.exact)-Number(a.exact)||a.i-b.i);
   const a=spans[0], others=spans.filter(b=>b.i>=a.i+a.len||b.i+b.len<=a.i);
   // Multiple independent named municipalities require a comparison or clarification.
   if(others.some(b=>!b.matches.some(g=>a.matches.some(x=>x.k===g.k))))return {matches:[],rest:raw,explicit:true,multiple:true};
   return {matches:a.matches,rest:tok.slice(0,a.i).concat(tok.slice(a.i+a.len)).join(" "),explicit:true};
 }
 function placeStories(g,catalog,lemma){
   const n=words(g.n),name=n.join(" "),names=new Map([[fold(g.n),g.n],[name,g.n]]);
   const seen=new Map();
   const has=text=>{
     const t=words(text);
     for(let i=0;i+n.length<=t.length;i++){
       const phrase=t.slice(i,i+n.length).join(" ");
       if(phrase===name)return true;
       if(lemma&&phrase.length>=name.length&&phrase.slice(0,3)===name.slice(0,3)&&fold(lemma(phrase,names)||"")===fold(g.n))return true;
     }return false;
   };
   for(const s of catalog){
     const title=has(s.title),sub=has(s.sub);let best=null,count=0;
     (s.steps||[]).forEach((st,i)=>{const a=has(st.title),b=has(st.search);if(!a&&!b)return;count++;
       const score=a?12:5;if(!best||score>best.score)best={step:i,stepTitle:st.title,score};
     });
     if(title||sub||best)seen.set(s.id,{...s,step:best?.step||0,stepTitle:best?.stepTitle,count,score:(title?30:0)+(sub?10:0)+(best?.score||0)+Math.min(count,5)});
   }
   return [...seen.values()].sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title,"pl"));
 }
 function observation(g,d,year,model){
   const m=model.metric(g,d,year||null);
   if(!Number.isFinite(m.value))return null;
   return {value:model.formatValue(m),year:m.year||null,source:m.source||d.source||"Źródło niepodane w danych",url:m.sourceUrl||((m.variableId&&/^\d+$/.test(m.variableId))?"https://bdl.stat.gov.pl/api/v1/variables/"+m.variableId:(/GUS BDL/.test(m.source||d.source||"")?"https://bdl.stat.gov.pl/bdl/start":"")),level:d.level};
 }
 return {fold,terms,rank,rankLayers,layerMatches,catalogueIntent,layerTargets,storyHits,metric,parse,toolIntent,questionSuggestions,municipalities,locate,placeStories,observation};
});
