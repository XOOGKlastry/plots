/* Czas opowieści i czas podkładu są różnymi rzeczami. Wybieramy dostępny
   podkład najbliższy opisywanemu okresowi, ale nie podpisujemy go datą wydarzenia. */
(function () {
  "use strict";
  const valid = y => Number.isInteger(y) && y >= 1000 && y <= new Date().getFullYear();
  function period(value) {
    if (value === "Dziś" || value === "dzis" || value === "dziś") return { today: true };
    if (valid(+value) && /^\d{4}$/.test(String(value))) return { from: +value, to: +value };
    const r = String(value || "").match(/^(\d{4})\s*[–-]\s*(\d{4})$/);
    if (r && valid(+r[1]) && valid(+r[2]) && +r[1] <= +r[2]) return { from: +r[1], to: +r[2] };
    const c = String(value || "").match(/^([IVX]+)\s*w\.?$/i);
    if (c) {
      const n = [...c[1].toUpperCase()].reduce((s,x,i,a) => s+({I:1,V:5,X:10}[x])*((({I:1,V:5,X:10}[a[i+1]])||0)>({I:1,V:5,X:10}[x])?-1:1),0);
      if (n > 0 && n <= 21) return { from: (n-1)*100+1, to: n*100 };
    }
    return null;
  }
  function timeFor(st, step, html) {
    // Redaktor może wskazać okres wprost, niezależnie od miny maskotki.
    const manual = period(step.k?.rokPodkladu ?? step.rokPodkladu);
    if (manual) return manual;
    const declared = period(window.OPOWIESCI_CZAS_KROK?.(st, step)?.rok);
    if (declared) return declared;
    const own = [].concat(step.k?.sym || []);
    // Animacje z własnymi historycznymi zdjęciami / planem / bryłami
    // mają jawnie wybrany podkład techniczny i nie zmieniamy go automatycznie.
    if (own.some(s => ["mapy","plan","miasto","rosnie"].includes(s.typ))) return null;
    const s = own.find(x => x.rok || x.datyKadrow || x.datyEtapow || x.datyPrzystankow);
    const first = s?.rok ?? s?.datyKadrow?.[0] ?? s?.datyEtapow?.[0]?.[1] ?? s?.datyPrzystankow?.[0];
    const timed = period(Array.isArray(first) ? first[0] : first);
    if (timed) return timed;
    // Tylko proza kroku, nigdy daty zdjęć, statystyki, legendy lub liczby w nazwie.
    const text = step.k?.t || (typeof html === "string" ? html.match(/<p class="op-t">([\s\S]*?)<\/p>/)?.[1]?.replace(/<[^>]*>/g, " ") : "") || "";
    const title = step.title || "";
    if (/(?:^|\s)(dziś|dzisiaj|obecnie|współcześnie|teraz)(?=$|[\s\p{P}])/iu.test(title) || /^(Dziś|Dzisiaj|Obecnie|Współcześnie|Teraz)(?=$|[\s\p{P}])/iu.test(text)) return { today: true };
    // Tytuł może określać rok, gdy treść też o nim mówi. W pozostałych
    // przypadkach pierwsze jawne datowanie narracji, nie nazwy/pliki.
    const named = title.match(/\b(\d{4})\b/);
    if (named && text.includes(named[1]) && valid(+named[1])) return period(named[1]);
    const r = text.match(/\b(\d{4})\s*[–-]\s*(\d{4})(?!\d)/);
    const y = text.match(/\b(\d{4})\s*(?:r\.(?!\p{L})|roku\b|\brok\b)/u);
    const lead = text.match(/(?:^|[.!?]\s+|\b[Ww]|\b[Oo]d|\b[Dd]o)\s+(\d{4})(?!\d|\s*(?:m\b|km\b|osób|mieszkańców|zł|tys\.|ha\b))/u);
    const options = [r,y,lead].filter(Boolean).filter(a => valid(+a[1])).sort((a,b) => a.index-b.index);
    const found = options[0];
    if (found) return period(found === r ? found[1]+"–"+found[2] : found[1]);
    const century = text.match(/\b([IVX]{1,6})\s*(?:w\.|wieku\b)/);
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
  const exactCatalog = (idx, at, coverage, resolve) => Object.entries(idx || {}).filter(([k,row])=>{
    const b=row?.bbox;
    return !coverage?.[k] && b && at[0]>=b[0]&&at[0]<=b[2]&&at[1]>=b[1]&&at[1]<=b[3] && row.pliki?.length;
  }).flatMap(([v,row])=>{
    const d=resolve?.(v,{},at,{index:idx,coverage,series:{}});
    const rok=+d?.year;
    return valid(rok)?[{v,n:String(rok),rok,stara:1,z:Math.min(14,row.z?.[1]||14),bb:row.bbox}]:[];
  });
  const api = {period,timeFor,pick,compare,distance,exactCatalog};
  window.OPOWIESCI_PODKLADY = api;
})();
