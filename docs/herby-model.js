/* Motifs are positive evidence from the exact crest files, not a census of
   every heraldic detail. A missing tag must never become a negative claim. */
(function(root,factory){
  const api=factory();
  if (typeof module==="object" && module.exports) module.exports=api;
  else root.HerbyModel=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const evidenceStatuses=new Set(["tagged","official","visual"]);
  const NOTHING=["==",["get","k"],"-"];
  // The grouping and emoji are UI cues; the data index and real preview determine membership.
  const GROUPS=[
    {id:"animals",label:"Zwierzęta",icon:"🐾",keys:["orly","gryfy","lwy","jelenie","konie","niedzwiedzie","kozy","barany","ryby","smoki","byki","zubry","zbiki","koguty","pelikany","labedzie","mewy","kruki","dziki","bobry","jednorozce","wrony","wilki","lisy","psy","ptaki","raki","pszczoly","weze","poroze","losie","nietoperze","wiewiorki","zolwie","delfiny","osly","lamparty","runo","rogi_bydlece","zajace"]},
    {id:"symbols",label:"Symbole",icon:"👑",keys:["korony","krzyze","miecze","klucze","rogi","anioly","podkowy","postacie","litery","strzaly","serca","glowy","oko","mitry","pastoraly","dlonie","szable","kopie","pasy","chusty","helmy","lekawice","ruszty","wagi","ksiegi","strzemiona","skrzydla","pierscienie","kielichy"]},
    {id:"nature",label:"Przyroda",icon:"🌿",keys:["drzewa","kwiaty","klosy","gwiazdy","ksiezyc","slonce","liscie","fale","gory","muszle","winogrona","chmiel","jablka","ostrzewie","konopie","plomienie"]},
    {id:"objects",label:"Budowle i praca",icon:"🏰",keys:["wieze","mloty","statki","topory","kola","dzwony","kotwice","mlyny","mury","narzedzia_rolnicze","kominy","mosty","koscioly","lampy","cegly","fontanny"]}
  ];
  const EMOJI={kielichy:"🏆",fontanny:"⛲",skrzydla:"🪽",pierscienie:"💍",cegly:"🧱",strzemiona:"♘",lampy:"🏮",zajace:"🐇",plomienie:"🔥",wagi:"⚖️",ksiegi:"📖",jablka:"🍎",lekawice:"〽",ruszty:"▥",osly:"🫏",ostrzewie:"🌿",konopie:"🌿",runo:"🐑",lamparty:"🐆",kominy:"🏭",rogi_bydlece:"🐂",mosty:"🌉",koscioly:"⛪",mury:"🏰",dlonie:"✋",szable:"⚔️",kopie:"🛡️",helmy:"🪖",narzedzia_rolnicze:"🌾",losie:"🫎",nietoperze:"🦇",pasy:"▤",chusty:"🎀",chmiel:"🌿",wiewiorki:"🐿️",zolwie:"🐢",delfiny:"🐬",glowy:"👤",oko:"👁️",mitry:"⛪",pastoraly:"🪄",winogrona:"🍇",wilki:"🐺",lisy:"🦊",psy:"🐕",ptaki:"🐦",raki:"🦞",pszczoly:"🐝",weze:"🐍",postacie:"🧑",litery:"🔤",strzaly:"🏹",liscie:"🍃",fale:"🌊",gory:"⛰️",serca:"❤️",dzwony:"🔔",kotwice:"⚓",mlyny:"🌬️",poroze:"🦌",muszle:"🐚",orly:"🦅",gryfy:"🛡️",lwy:"🦁",jelenie:"🦌",konie:"🐎",niedzwiedzie:"🐻",kozy:"🐐",barany:"🐏",ryby:"🐟",smoki:"🐉",byki:"🐂",zubry:"🦬",zbiki:"🐈",koguty:"🐓",pelikany:"🐦",labedzie:"🦢",mewy:"🐦",kruki:"🐦‍⬛",dziki:"🐗",bobry:"🦫",jednorozce:"🦄",wrony:"🐦‍⬛",anioly:"👼",podkowy:"🧲",topory:"🪓",kola:"🛞",korony:"👑",krzyze:"✝️",miecze:"⚔️",klucze:"🗝️",rogi:"📯",drzewa:"🌳",kwiaty:"🌸",klosy:"🌾",gwiazdy:"⭐",ksiezyc:"🌙",slonce:"☀️",wieze:"🏰",mloty:"⚒️",statki:"⛵"};
  const animalKeys=new Set(GROUPS[0].keys);
  const emoji=k=>EMOJI[k]||"🛡️";
  function preview(doc,k,m){
    const row=doc?.version===1&&doc.entries?.[k];
    return row && m.entries.get(row.k)?.file===row.file && m.entries.get(row.k)?.motifs.includes(k) &&
      typeof row.src==="string" && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(row.src) ? row : null;
  }
  const inKeys=keys=>keys.length?["match",["get","k"],keys,true,false]:NOTHING;
  function index(doc, ids) {
    if (doc?.version!==1 || !doc.motifs || !doc.entries) throw Error("Nieobsługiwane dane motywów");
    const keys=[...new Set(ids)], entries=new Map(), byMotif=new Map(Object.keys(doc.motifs).map(k=>[k,[]])), known=[], unknown=[], missing=[];
    for (const id of keys) {
      const row=doc.entries[id] || {status:"unclassified"};
      if (!row || typeof row.status!=="string") throw Error("Brak rekordu "+id);
      const tags=Array.isArray(row.motifs)?[...new Set(row.motifs)]:[];
      if (tags.some(t=>!byMotif.has(t)) || (tags.length&&!evidenceStatuses.has(row.status))) throw Error("Niepoprawne motywy "+id);
      entries.set(id,{...row,motifs:tags});
      if(row.status==="no-image") missing.push(id);
      if(tags.length){known.push(id); for(const t of tags)byMotif.get(t).push(id);}
      else unknown.push(id);
    }
    const labels=new Map(Object.entries(doc.motifs));
    const unrecognized=unknown.filter(k=>entries.get(k).status!=="no-image");
    const animals=keys.filter(k=>entries.get(k).motifs.some(t=>animalKeys.has(t)));
    return {checked:doc.checked,metadataChecked:doc.metadataChecked||doc.checked,method:doc.method,entries,labels,byMotif,known,unknown,unrecognized,missing,animals,total:keys.length,
      counts:{official:keys.filter(id=>entries.get(id).status==="official").length,metadata:keys.filter(id=>entries.get(id).status==="tagged").length,visual:keys.filter(id=>entries.get(id).status==="visual").length,wiki:keys.filter(id=>entries.get(id).wikiMotifs?.length).length,wikiArticles:keys.filter(id=>entries.get(id).wikiArticle).length,visualReviewed:keys.filter(id=>entries.get(id).visualReviewed).length,available:keys.length-missing.length},
      match(v){return v==="unknown"?unknown.slice():v==="unrecognized"?unrecognized.slice():v==="missing"?missing.slice():v==="known"?known.slice():v==="animals"?animals.slice():v?byMotif.get(v)?.slice()||[]:keys.slice();},
      filters(v){
        if(!v)return {fade:NOTHING,unknown:NOTHING};
        const selected=new Set(this.match(v));
        return {fade:inKeys(known.filter(k=>!selected.has(k))),unknown:inKeys(unknown.filter(k=>!selected.has(k)))};
      }
    };
  }
  function source(row) {
    if(typeof row?.source==="string") {
      try {const u=new URL(row.source);if(u.protocol==="https:")return u.href;} catch(_){}
    }
    if(typeof row?.file==="string"&&row.file!=="ze strony gminy"&&["tagged","unclassified","visual","official"].includes(row.status))
      return "https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(row.file.replaceAll(" ","_"));
    return "";
  }
  function wikiSource(row){const href=row?.wikiArticle?.url;return typeof href==="string"&&/^https:\/\/pl\.wikipedia\.org\/w\/index\.php\?oldid=[1-9]\d*$/.test(href)?href:"";}
  return {index,source,wikiSource,inKeys,NOTHING,GROUPS,emoji,preview};
});
