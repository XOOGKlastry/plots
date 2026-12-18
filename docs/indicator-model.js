(function(root){
  "use strict";
  // Descriptive sizes have an ordering, but no implied judgement of quality.
  const descriptive=new Set(['ludnosc','powierzchnia','gestosc_ludnosci','pit_suma','biblioteki_czytelnicy','zlobki_miejsca','przedszkola_dzieci','drogi_km','gaz_odbiorcy','gaz_ogrzewanie','mieszkanie_srednie_m2']);
  const lower=new Set(['bezrobocie_proc','zgony_1000','obciazenie_demograficzne','odpady_kg']);
  function rank(item,peers){
    // Reference values without a stated year come from one national edition, so they are ranked against each other.
    if(!Number.isFinite(item.value)||(!item.year&&!item.reference))return {tone:'missing',label:'Brak porównywalnego rocznika',rank:null,n:0};
    const values=peers.filter(p=>(item.year?p.year===item.year:!p.year&&p.reference)&&Number.isFinite(p.value)).map(p=>p.value);
    if(values.length<30)return {tone:'missing',label:'Za mało porównywalnych danych',rank:null,n:values.length};
    const isDescriptive=item.descriptive||descriptive.has(item.key),direction=item.lowerBetter||lower.has(item.key)?-1:1,better=values.filter(v=>(v-item.value)*direction>0).length,ties=Math.max(1,values.filter(v=>v===item.value).length),n=values.length;
    const tone=isDescriptive?'neutral':(better+ties)/n<=.2?'good':better/n>=.8?'bad':'neutral';
    return {tone,label:isDescriptive?'Wskaźnik opisowy':tone==='good'?'Najlepsze 20%':tone==='bad'?'Najsłabsze 20%':(better/n<.2||(better+ties)/n>.8)?'Remis na granicy':'Środkowe 60%',rank:better+1,n,direction};
  }
  function trend(item){
    const previous=item.history?.find(p=>p.year===item.year-1&&Number.isFinite(p.value));
    if(!Number.isFinite(item.value)||!previous)return {text:'Brak danych rok do roku',tone:'missing'};
    const delta=item.value-previous.value,sign=delta>0?'+':'';
    const unit=item.unit==='%'?'p.p.':item.unit;
    return {direction:delta>0?'up':delta<0?'down':'flat',text:`${sign}${delta.toLocaleString('pl-PL',{maximumFractionDigits:item.digits})} ${unit} r/r`,tone:'neutral',delta,year:previous.year};
  }
  /* Czy skrajna wartość jest dla mieszkańców dobra, czy zła. Najpierw lista wyjątków (wskaźniki opisowe w trybie „Polska”, ale z jasnym kierunkiem),
     potem znacznik lowerBetter, na końcu opisowe = ani dobrze, ani źle. Zwraca {tone, word, mark, why}. */
  const JUDGE_UP=/^(prognoza_2040|prognoza_zmiana|przedprod_proc|dojazdy_saldo_1000|dojazdy_przyj_proc|migr_zameld_wewn_1000|migr_saldo_zagr_1000|drogi_utw_proc|drogi_gmin_utw_proc|drogi_pow_utw_proc|drogi_asfalt_proc|ochrona_proc|natura2000_proc|parki_proc|lasy_100lat|ceeb_pompa_proc|ladowarki_10tys|nowe_bud_10k|mieszkania_oddane_indyw_1000|mieszkania_oddane_dewel_1000|turysci_1000|pvout|pvout_p90|ghi|dochod_na_mieszk|wyd_oswiata_os|wyd_kultura_os|wyd_sport_os|wyd_bezpieczenstwo_os|malzenstwa_1000|pkw_\w+_frek|bdl_1726370|bdl_60188|bdl_60189|bdl_60191|wydatki_kultura_1m|wydatki_sport_1m|wydatki_oswiata_1m|wydatki_transport_1m|wyd_transport_os|noclegi_1000|noclegi_miejsca_1000|park_narodowy_proc|park_krajobrazowy_proc|rezerwaty_proc|ochr_rez_proc|ochr_pk_proc)$/;
  const JUDGE_DOWN=/^(nsp_podst|drogi_gruntowe_proc|kolej_sr_km|kolej_max_km|przejazdy_nb|imgw_upal|odpady_kg|domy_500m_turbin|bud_zniszczone|bdl_73918|bdl_60190)$/;
  // Grup ludzi nie oceniamy, kwot zamówień też nie
  const JUDGE_NONE=/^(nsp_niepelnospr_proc|udzial_65|udzial_80|poprod_proc|mediana_wieku|zamowienia_zl_os)$/;
  function judge(def,dir){
    const key=def.key||'',down=JUDGE_DOWN.test(key)||def.lowerBetter||lower.has(key),up=JUDGE_UP.test(key);
    if(JUDGE_NONE.test(key)||!down&&!up&&(def.descriptive||descriptive.has(key)||def.category==='Wybory'))return {tone:'neutral',word:'Ani dobrze, ani źle',mark:'●',why:'cecha gminy, nie ocena'};
    const good=down?dir==='lo':dir==='hi';
    return {tone:good?'good':'bad',word:good?'Dobrze':'Źle',mark:good?'✓':'✕',why:down?'im mniej, tym lepiej':'im więcej, tym lepiej'};
  }
  const api={rank,trend,judge,descriptive:[...descriptive],lower:[...lower]};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.IndicatorModel=api;
})(typeof window!=='undefined'?window:globalThis);
