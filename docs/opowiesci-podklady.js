/* Czas opowieści i czas podkładu są różnymi rzeczami. Wybieramy dostępny
   podkład najbliższy opisywanemu okresowi, ale nie podpisujemy go datą wydarzenia. */
(function () {
  "use strict";
  const valid = y => Number.isInteger(y) && y >= 1000 && y <= new Date().getFullYear();
  function period(value) {
    if (value === "Dziś" || value === "dzis" || value === "dziś") return { today: true };
    if (valid(+value) && /^\d{4}$/.test(String(value))) return { from: +value, to: +value };
    const approx = String(value || "").match(/^ok\. (\d{4})$/);
    if (approx && valid(+approx[1])) return { from: +approx[1], to: +approx[1], label: value };
    const r = String(value || "").match(/^(\d{4})\s*[–-]\s*(\d{4})$/);
    if (r && valid(+r[1]) && valid(+r[2]) && +r[1] <= +r[2]) return { from: +r[1], to: +r[2] };
    const c = String(value || "").match(/^([IVX]+)\s*w\.?$/i);
    if (c) {
      const n = [...c[1].toUpperCase()].reduce((s,x,i,a) => s+({I:1,V:5,X:10}[x])*((({I:1,V:5,X:10}[a[i+1]])||0)>({I:1,V:5,X:10}[x])?-1:1),0);
      if (n > 0 && n <= 21) return { from: (n-1)*100+1, to: n*100, label: c[1].toUpperCase()+" w." };
    }
    return null;
  }
  function timeFor(st, step, html) {
    // Redaktor może wskazać okres wprost, niezależnie od miny maskotki.
    const manual = period(step.k?.rokPodkladu ?? step.rokPodkladu);
    if (manual) return manual;
    const redakcja = window.OPOWIESCI_CZAS_KROK?.(st, step);
    const declared = period(redakcja?.rok);
    if (declared) return declared;
    const own = [].concat(step.k?.sym || []);
    // Animacje z własnymi historycznymi zdjęciami / planem / bryłami
    // mają jawnie wybrany podkład techniczny i nie zmieniamy go automatycznie.
    if (own.some(s => ["mapy","plan","miasto","rosnie"].includes(s.typ))) return null;
    const s = own.find(x => x.rok || x.datyKadrow || x.datyEtapow || x.datyPrzystankow);
    const first = s?.rok ?? s?.datyKadrow?.[0] ?? s?.datyEtapow?.[0]?.[1] ?? s?.datyPrzystankow?.[0];
    const timed = period(Array.isArray(first) ? first[0] : first);
    if (timed) return timed;
    if (redakcja?.bezDaty === true) return null;
    return narrationFor(step,html);
  }
  // Rok mapy nigdy nie jest rokiem opowieści. Nie korzystamy z opisów zdjęć,
  // nazw warstw, metadanych map ani liczb statystycznych.
  function narrationFor(step, html) {
    const manual = period(step.k?.rokOpowiesci);
    if (manual) return manual;
    // Tylko proza kroku, nigdy daty zdjęć, statystyki, legendy lub liczby w nazwie.
    const text = step.k?.t || (typeof html === "string" ? html.match(/<p class="op-t">([\s\S]*?)<\/p>/)?.[1]?.replace(/<[^>]*>/g, " ") : "") || "";
    const title = step.title || "";
    if (/(?:^|\s)(dziś|dzisiaj|obecnie|współcześnie|teraz)(?=$|[\s\p{P}])/iu.test(title) || /^(Dziś|Dzisiaj|Obecnie|Współcześnie|Teraz)(?=$|[\s\p{P}])/iu.test(text)) return { today: true };
    // W tytule jawnie wskazany i potwierdzony rok jest kontekstem sceny.
    const named = title.match(/\b(\d{4})\b/);
    if (named && valid(+named[1]) && new RegExp("(?:\\b(?:w|od|do|rok|latach)\\s+"+named[1]+"\\b|\\b"+named[1]+"\\s*(?:r\\.|roku|rokiem))","iu").test(text)) return period(named[1]);
    const eraTitle = title.match(/\b([IVX]{1,6})\s*(?:w\.|wieku\b)/);
    if(eraTitle && new RegExp("\\b"+eraTitle[1]+"\\s*(?:w\\.|wieku\\b)").test(text)) return period(eraTitle[1]+" w.");
    // Automatycznie rozpoznajemy tylko jednoznacznie datowane zdanie otwierające.
    // Daty drugoplanowych wątków, renowacji, zdjęć i porównań z dalszych zdań
    // pozostają bez zegara, dopóki redaktor nie wskaże rokOpowiesci.
    const boundary = [...text.matchAll(/[.!?]\s+(?=[\p{Lu}„"])/gu)].find(m =>
      !/(?:\b(?:r|w|ok|np|tj|im|ul|św|dr|prof|tys)|\b\d{2})$/iu.test(text.slice(0,m.index)));
    const main = text.slice(0,boundary?.index ?? text.length).trim();
    if (!main || /\b(?:według|wg|fotografia|zdjęcie|mapa|na mapie|na zdjęciu|legenda)\b/iu.test(main.slice(0,40))) return null;
    // Jeżeli tytuł zapowiada konkretną zmianę (np. odbudowę), zdanie o
    // wcześniejszym powstaniu obiektu NIE jest głównym wydarzeniem.
    // Nie szukamy wtedy kolejnej daty na ślepo; potrzebna decyzja autora.
    const tematy=[
      /odbud|odnow|renow|rewital|remont/iu,
      /rozeb|rozbiór|zburz|wyburz|zlikwid|likwidac|zamknię|zamkną/iu,
      /pożar|spłon|spal|płon|zapali/iu,
      /przeprowadz|przenies|przeniesion/iu,
      /otwar|otworz|uruchom|inaugur/iu,
      /powódź|zalew|zalał|zaton/iu,
      /przeję|przeją|przyłącz|odłącz/iu
    ];
    if(tematy.some(m=>m.test(title)&&!m.test(main))) return null;
    const openingCentury=main.match(/^(?:[Ww]|[Oo]d|[Ww] połowie|[Nn]a początku|[Pp]od koniec)\s+([IVX]{1,6})\s*(?:w\.|wieku\b)/);
    if(openingCentury) return period(openingCentury[1]+" w.");
    const patterns = [
      /\b(?:w latach|od|między)\s+(\d{4})\s*[–-]\s*(\d{4})(?!\d)/iu,
      /\b(\d{4})\s*[–-]\s*(\d{4})(?!\d)/u,
      /\b(?:w|od|do)?\s*(\d{4})\s*(?:r\.(?!\p{L})|roku\b|rokiem\b)/iu,
      /\b[Ww]\s+(\d{4})(?!\d|\s*(?:m\b|km\b|osób|mieszkańców|zł|tys\.|ha\b))/u,
    ];
    const decade = main.match(/\b(?:w |od )?latach (\d{2})\.\s*(XIX|XX|XXI)\s*(?:w\.|wieku\b)?/iu);
    if(decade){
      const base = {XIX:1800,XX:1900,XXI:2000}[decade[2].toUpperCase()]+Number(decade[1]);
      return base%10 === 0 ? period(base+"–"+(base+9)) : null;
    }
    // Dwa różne lata w jednym zdaniu bez jednoznacznego zakresu nie oznaczają,
    // że pierwsza wzmianka jest datą wydarzenia.
    const years=[...new Set((main.match(/\b\d{4}\b/g)||[]).filter(y=>valid(+y)))];
    for(const pattern of patterns){
      const m = main.match(pattern);
      if(!m || !valid(+m[1])) continue;
      if(m[2] && valid(+m[2]) && years.every(y=>y===m[1]||y===m[2])) return period(m[1]+"–"+m[2]);
      if(years.length!==1) return null;
      // Data umieszczona po głównym orzeczeniu musi dotyczyć opisywanego
      // powstania/zmiany; sam rok dokumentu, remontu w przydawce itp. nie wystarcza.
      if(m.index>35 && !/\b(?:powsta\p{L}*|zbudow\p{L}*|założ\p{L}*|otwart\p{L}*|uruchom\p{L}*|odby\p{L}*|przebudow\p{L}*|zmieni\p{L}*|przenies\p{L}*|wznies\p{L}*|zamknię\p{L}*|wybudow\p{L}*)\s*$/iu.test(main.slice(0,m.index))) return null;
      const approx = /(?:około|ok\.)\s*$/iu.test(main.slice(0,m.index));
      return period(approx ? "ok. "+m[1] : m[1]);
    }
    if(years.length) return null;
    const century = main.match(/\b([IVX]{1,6})\s*(?:w\.|wieku\b)/);
    return century ? period(century[1]+" w.") : null;
  }
  const distance = (y,p) => y < p.from ? p.from-y : y > p.to ? y-p.to : 0;
  const target = p => (p.from+p.to)/2;
  /* Mapa w skali 1:200 000 i mniejszej pokazuje z bliska niewiele, więc ustępuje dokładniejszej, nawet o kilkadziesiąt lat młodszej lub starszej. */
  const kara = q => q.skala >= 200 ? 40 : 0;
  function compare(a,b,p) {
    const d = distance(a.rok,p)+kara(a)-distance(b.rok,p)-kara(b);
    if(d) return d;
    const centre = Math.abs(a.rok-target(p))-Math.abs(b.rok-target(p));
    if(centre) return centre;
    // Jeśli oba podobne, preferuj obraz z epoki lub wcześniejszy.
    return a.rok-b.rok || Number(!!b.im)-Number(!!a.im);
  }
  function pick(list, p, opts={}) {
    const has = key => list.some(q => q.v === key);
    const current = opts.preferPhoto && has("orto") ? "orto" : has("mapa") ? "mapa" : list[0]?.v;
    if (opts.fields && has("pola")) return "pola";
    if (opts.ownAnimation) return has(opts.pk) ? opts.pk : current;
    // Jawny historyczny podkład pozostaje decyzją redakcyjną, zaś
    // domyślne "orto" lub "mapa" ustępują pasującemu rocznikowi.
    if (has(opts.pk) && list.find(q => q.v === opts.pk)?.stara) return opts.pk;
    if (!p || p.today) return has(opts.pk) ? opts.pk : current;
    const now = new Date().getFullYear();
    if (p.from >= now-1) return current;
    const dated = list.filter(q => q.stara && valid(q.rok) && q.pelny !== false); // arkusz ucięty w kadrze nie otwiera kroku
    const ordered = dated.sort((a,b)=>compare(a,b,p));
    // Nie udajemy średniowiecza za pomocą mapy z XX w. ani współczesnych
    // wydarzeń mapą sprzed stu lat. W tych sytuacjach mapy są tylko lokalizatorem.
    const max = p.from >= 2000 ? 12 : p.from >= 1980 ? 22 : p.from >= 1900 ? 45 : 85;
    const q = ordered.find(q => distance(q.rok,p) <= max);
    if (p.from >= 1990 && p.to >= now-12 && (!q || distance(q.rok,p) > now-p.to)) return current;
    return q?.v || current;
  }
  const exactCatalog = (idx, at, resolve) => Object.entries(idx || {}).filter(([k,row])=>{
    const b=row?.bbox;
    return b && at[0]>=b[0]&&at[0]<=b[2]&&at[1]>=b[1]&&at[1]<=b[3] && row.pliki?.length;
  }).flatMap(([v,row])=>{
    const d=resolve?.(v,{},at,{index:idx,series:{}});
    const rok=+d?.year;
    return valid(rok)?[{v,n:String(rok),rok,stara:1,z:Math.min(14,row.z?.[1]||14),bb:row.bbox}]:[];
  });
  // Curated lidar/visual comparison keeps its technical first view. A list of
  // dated photographs/maps otherwise opens on the closest actual edition.
  function pickSequence(list, p) {
    if (!list.length) return undefined;
    if (!p || /^(nmt|plan|pola)$/.test(list[0].v)) return list[0].v;
    const dated = list.map(q => {
      const rok = String(q.n).match(/^(?:ok\. )?(\d{4})$/);
      return rok && valid(+rok[1]) ? {...q,rok:+rok[1],stara:1} : q;
    });
    return pick(dated,p,{preferPhoto:true}) || list[0].v;
  }
  const api = {period,timeFor,narrationFor,pick,pickSequence,compare,distance,exactCatalog};
  window.OPOWIESCI_PODKLADY = api;
})();
