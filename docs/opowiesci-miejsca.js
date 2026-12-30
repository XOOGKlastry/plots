/* Odnośniki do opowieści tam, gdzie ktoś akurat ogląda miejsce albo warstwę: karta gminy, karta obiektu na mapie, panel warstw, mapa dawnych nazw.
   Nic nie jest wpisane na sztywno poza spisem warstw: miejsca biorą się z punktów i tytułów kroków w samych opowieściach. */
window.OpowiesciMiejsca = (() => {
  "use strict";
  const app = window.PLOTS; if (!app) return null;
  const esc = app.esc, km = (a, b, c, d) => Math.hypot((c - a) * 111.2 * Math.cos((b + d) / 2 * Math.PI / 180), (d - b) * 111.2);
  const goly = s => String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  /* warstwa -> opowieść i, gdy trzeba, początek tytułu kroku */
  const WARSTWY = { "x-dawne-nazwy": ["zachod", "Jak nazwać"], "x-nazwy-msc": ["nazwy", "bartnicy"], "x-nazwy-tem": ["nazwy", "diabel"], "x-nazwy-suf": ["nazwy"], "x-nazwy-op": ["nazwy"], "x-smieszne": ["swiat"], "x-figurki": ["figurki"], "x-ulice-tem": ["ulice"], "x-ulice-woj": ["ulice"], "x-ulice-dl": ["ulice"],
    "x-ulice-granica": ["miedza"], "x-granice-bud": ["miedza"], "x-rekordy-granic": ["granice"], "x-enklawy": ["dziury", "kawalki"], "x-stolice": ["blizej"], "x-projekty98": ["wojewodztwa"], "x-pory-roku": ["wiosna"], "x-bruk": ["bruk"], "x-stacje-obok": ["stacje"], "x-litery": ["litery"], "x-przepasc": ["przepasc"], "x-urodzeni": ["urodzeni"], "x-patronki": ["ulicekobiet"], "x-kody": ["kody"], "x-swieta": ["bialeswieta"], "x-slonce": ["slonce"], "x-metro-rzek": ["metro"], "x-geodezja": ["miernicy", "okragle"], "x-meteoryty": ["spadlo"], "x-wstrzasy": ["drzy"], "x-tunele": ["tunele"], "x-wyciagi": ["wyciagi"], "x-ronda": ["ronda"], "x-dalekie-szlaki": ["dalekie"], "x-browary": ["piwo"], "x-mosty-zwierzat": ["losie", "wilki"], "x-zrodla": ["zrodla", "uzdrowiska"], "x-wodospady": ["gory"], "x-krzyze-kamienne": ["pokutne"], "x-pregierze": ["pregierz"], "x-slupy": ["mile", "szosy"], "x-wieze-widokowe": ["widoki", "gory"], "x-okragle": ["okragle"], "x-zegary-sloneczne": ["zegary"], "x-teznie": ["uzdrowiska", "sol"], "x-szlaki-piesze": ["pedzle", "slschron", "dalekie", "gory"], "x-trasy-rowerowe": ["dalekie", "rowery"], "x-narty": ["wyciagi", "skocznie"], "x-szlaki-konne": ["konie", "dalekie"], "x-schroniska": ["herbata", "slschron", "gory"], "x-kempingi": ["namiot", "hotele", "wczasy"], "x-lesne": ["namiot", "puszcze"], "x-konie": ["konie", "gieldy"], "x-porcelana": ["porcelana", "reczne"], "x-wspinaczka": ["gory", "swietokrzyskie"], "x-skocznie": ["skocznie", "wyciagi"], "x-goraca-woda": ["goraca", "uzdrowiska", "zrodla"], "x-dinozaury": ["smok", "dzika"], "x-numery-domow": ["numerdomu", "zabory"], "x-ogrody-dzialkowe": ["ogrodki", "lasy"], "x-biblioteczki": ["figurki"], "x-urzad-poza": ["dziury"], "x-starorzecza": ["bug", "Jama za"], "x-wezly": ["granice"], "x-srodki": ["srodek", "krance"], "x-geografia": ["krance"], "x-ksztalty": ["ksztaltygmin"], "x-bud-rekordy": ["budynki"], "x-bud-wysokie": ["budynki"], "x-ostrowy": ["wyspy"], "x-odludzia": ["odludzia"], "x-bud-las-wyspy": ["odludzia"],
    "x-przyr-ob": ["dzika"], "x-ochrona": ["dzika", "wilki"], "x-zielen": ["lasy", "grzyby"], "x-nadlesnictwa": ["puszcze", "lasy", "grzyby", "wilki"], "x-geologia": ["gleby", "swietokrzyskie", "cegielnie"], "x-geostanowiska": ["dzika", "swietokrzyskie"], "x-gzwp": ["deszcz"], "x-studnie": ["wiezewody"], "x-podtopienia": ["zywioly"], "x-rzeki-teraz": ["zywioly"], "x-ostrzezenia": ["pogoda", "traby"], "x-pogoda-teraz": ["pogoda", "traby"], "x-koncesje": ["kopalnie", "bursztyn"], "x-odwierty": ["kopalnie"], "x-uzbrojenie": ["prad"], "x-uzytki": ["gleby"], "x-kowr": ["rolnictwo"], "x-osnowa": ["miernicy"], "x-pomniki-przyr": ["drzewa", "diabel"], "x-lasy-stare": ["puszcze", "bartnicy"], "terr-lasy": ["lasy"], "x-gleby": ["gleby"], "x-cieniowanie": ["lidar"], "x-wysokosci": ["gory"], "x-klimat-st": ["pogoda"], "zas-temp": ["pogoda"], "x-wp-zlewnie": ["deszcz"], "x-wp-rzeki": ["kanaly"], "terr-powodz": ["zywioly"], "terr-gornicze": ["szkody"], "terr-egms": ["szkody"],
    "en-wn": ["prad"], "en-wiatr": ["prad"], "en-pv": ["prad"], "en-inne": ["prad"], "x-proste": ["szosy", "drogi"], "x-drogi": ["szosy", "drogi"], "terr-ruch": ["ruch"], "x-kolej-dawna": ["kolej", "poczta"], "x-tramwaje": ["tramwaje"], "x-rowery": ["rowery"], "x-przejscia": ["przejscia"], "x-lotnictwo": ["lotnictwo", "cichociemni"],
    "x-handel": ["domytowarowe", "beton"], "x-dziwne": ["dziwnedomy", "krzywe"], "x-ikony": ["beton", "osiedla"], "x-organy": ["organy"], "x-filmy": ["kultowe", "kwinto", "przebranie", "kino"], "x-zaglebia": ["zaglebia", "kopyto", "reczne"], "x-osiedla": ["osiedla", "len", "zfabryki", "hanysy"], "x-lampy": ["lampy", "gazowe"], "x-porodowki": ["porodowki"], "x-imiona": ["imiona"], "x-nadajniki": ["radio", "halo"], "x-uczelnie": ["uczelnie"], "x-szkoly": ["szkoly", "tysiaclatki"], "x-apteki": ["apteki"], "x-wiezienia": ["wiezienia"], "x-zwyczaje": ["ogniem", "zwyczaje", "slzwyczaje"], "x-produkty": ["przepis", "jedzenie", "smaki"], "x-zoo": ["zoo"], "x-pilka": ["pilka"], "x-zuzel": ["zuzel"], "x-hokej": ["hokej"], "x-imprezy": ["imprezy", "cyrk"], "x-hotele": ["hotele", "nocleg", "wczasy"], "x-noclegi": ["nocleg", "herbata", "hotele"], "x-sceny": ["sceny", "starekina", "cyrk"], "x-muzea": ["muzea"], "x-biogazownie": ["biogaz"], "x-zaklady": ["fabryki", "cop", "cukier", "szklo", "len", "papier"], "x-kominy": ["kominy", "cegielnie"], "x-szyby": ["szkody", "ratownicy"], "x-brody": ["przeprawa"], "x-cokoly": ["cokoly", "ciuchcie"], "x-murale": ["szwedzki", "neony"], "x-fabryki": ["fabryki", "porcelana", "cop", "cukier", "szklo", "len", "papier"], "x-kopalnie": ["kopalnie", "bursztyn"], "x-rolnictwo": ["rolnictwo", "cukier"], "x-rodowod": ["lokacje", "eksmiasta"], "x-rynki": ["rynki"], "x-gieldy": ["gieldy"], "x-numery": ["numery", "szosy", "linie"], "x-linie": ["linie", "szerokitor", "przejazdy", "ciuchcie", "numery"], "x-przejazdy": ["przejazdy"], "x-czarne": ["czarne"], "x-jezyki": ["jezyki"],
    "x-zabory": ["zabory"], "x-stare-mapy": ["dzieje", "warszawa35"], "x-zamki": ["zamki"], "x-wieze": ["wiezewody"], "x-kanaly": ["kanaly"], "x-mlyny": ["mlyny", "papier"], "x-latarnie": ["latarnie", "ratownicy"], "x-widoki": ["gory"], "x-jaskinie": ["jaskinie", "dzika"], "x-kapliczki": ["kapliczki", "wiara"], "x-szlaki": ["gorlice", "Czterysta"], "x-archeo": ["kopce", "swietokrzyskie"], "x-grodziska": ["grody", "kopce"], "x-pomniki": ["unesco"], "x-urbex": ["ruiny"], "x-bunkry": ["bunkry", "blizna"], "x-zanikle": ["zanikle", "akcjawisla"], "x-woj49": ["stolice"],
    "x-domki-pradu": ["domkipradu", "prad"], "x-straze": ["remizy", "ratownicy"], "x-aed": ["remizy", "Trzy minuty"], "x-waly": ["waly", "zywioly"], "x-ekrany": ["ekrany"], "x-mola": ["mola"], "x-rowy": ["rowy", "ameryka"], "x-zbiorniki": ["zalane", "zapory"], "x-stawy": ["karp", "jedzenie"], "x-kapliczki-gdzie": ["kapliczki", "wiara"], "x-sady": ["jablko", "rolnictwo"], "x-winnice": ["wino", "jablko"], "x-bacowki": ["redyk", "jedzenie"], "x-widma": ["widma", "szosy"],
    "x-bary": ["bary"], "x-kina": ["starekina", "slkino"], "x-ratownicy": ["ratownicy"], "x-cegielnie": ["cegielnie"], "x-cukrownie": ["cukier"], "x-papiernie": ["papier"], "x-pgr": ["pgr", "autobusy"], "x-zalana": ["podwodnica", "szkody"], "x-wczasy": ["wczasy"], "x-uzdrowiska": ["uzdrowiska"], "x-dawne-miasta": ["eksmiasta", "lokacje"], "x-bitwy": ["bitwy"], "x-parki": ["parki"], "x-puszcze": ["puszcze"], "x-jeziora": ["pojezierza", "jeziora"], "x-ladolod": ["lodowiec", "pojezierza"], "x-nazwy-od": ["szklo", "diabel", "wilki", "grzyby"], "x-gatunki": ["gatunki", "wilki"] };
  const css = `.om{display:grid;gap:6px;margin-top:14px}.om h3{margin:0 0 2px;font-size:15px;line-height:1.3}.om-o{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:5px 12px 5px 5px;border:0;border-radius:14px;background:#eef1f3;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
.om-o:hover{background:#e3e9ec}.om-o:focus-visible{outline:3px solid #306078;outline-offset:2px}.om-o img{flex:none;width:68px;height:46px;border-radius:10px;object-fit:cover;background:#d5dde1}.om-o span{flex:1;min-width:0}.om-o b{display:block;font-size:14.5px;font-weight:650;line-height:1.25;overflow-wrap:anywhere}.om-o small{display:block;margin:2px 0 0;color:#565b66;font-size:12.5px;line-height:1.3}.om-o svg{flex:none;width:16px;height:16px;fill:#565b66}
.om-w{min-height:44px;padding:0 12px;border:0;border-radius:12px;background:none;color:#254B5D;font:inherit;font-size:14px;font-weight:650;cursor:pointer;text-align:left}.layer-entry>.om{margin:4px 0 10px}.layer-entry>.om h3{font-size:13.5px;font-weight:650;letter-spacing:0;text-transform:none;color:#1c2b36}.layer-entry>.om .om-o{gap:9px;padding:5px 9px 5px 5px}.layer-entry>.om .om-o img{width:54px;height:42px}.layer-entry>.om .om-o b{font-size:14px;overflow-wrap:break-word;hyphens:none}`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
  /* Opowieści wczytują się po starcie mapy. Starsze kroki nie trzymają punktów w opisie, więc ich miejsca są w punkty.json (mapgen: punkty_opowiesci.js). */
  let gotowe = null;
  const loaderReady = () => window.Opowiesci || window.AtlasLoadStories?.() || new Promise((resolve,reject)=>{
    // Przy szybkim cache gmin dane mogą dojść przed wykonaniem odroczonego side-modules.js.
    const t=setTimeout(()=>reject(Error("brak modułu opowieści")),5000);
    document.addEventListener("DOMContentLoaded",()=>{clearTimeout(t);resolve(window.Opowiesci||window.AtlasLoadStories?.());},{once:true});
  });
  const katalog = () => gotowe ||= Promise.resolve().then(loaderReady).then(async module=>{
    if(!module?.catalog)throw Error("brak opowieści");
    const P=await fetch("data/opowiesci/punkty.json?v=1").then(r=>r.ok?r.json():{}).catch(()=>({}));
    return module.catalog().map(s=>({...s,steps:s.steps.map(q=>({...q,x:q.x||P[s.id]?.[q.title]||null}))}));
  }).catch(e=>{gotowe=null;throw e;});
  const jedenNaOpowiesc = L => { const m = new Map(); for (const q of L.sort((a, b) => b.w - a.w)) if (!m.has(q.id)) m.set(q.id, q); return [...m.values()]; };
  const wpis = (s, i, w) => ({ id: s.id, krok: i, tytul: s.steps[i]?.title || s.title, opowiesc: s.title, w });
  /* Krok pasuje do gminy, gdy ma w niej punkt albo jej nazwę w tytule. Sama wzmianka w tekście to za mało: Góra, Biała czy Dobra są wszędzie. */
  function gminaZ(K, g, wGminie) {
    const n = goly(g.n), w = " " + n + " ", ma = t => n.length > 4 && (" " + goly(t) + " ").includes(w), L = [];
    for (const s of K) { if (n.length > 4 && ma(s.title)) L.push(wpis(s, 0, 60));
      s.steps.forEach((q, i) => { const P = (q.x || []).filter(p => wGminie(p[0], p[1])); if (P.length) L.push(wpis(s, i, 20 + (ma(q.title) ? 20 : 0) + (P.some(p => ma(p[2])) ? 6 : 0) + 8 / (q.x.length || 1))); }); }
    return jedenNaOpowiesc(L);
  }
  async function gmina(g) {
    const K = await katalog(), M = window.MunicipalityContext; await M?.ready?.(); if (!Number.isFinite(+g.lon)) return [];
    return gminaZ(K, g, (x, y) => km(x, y, +g.lon, +g.lat) < 45 && M.local(x, y) === g.k);
  }
  /* Miejsce na mapie: najbliższy punkt opowieści w zasięgu r kilometrów. */
  async function punkt(lon, lat, r = 1.2) {
    const L = []; for (const s of await katalog()) s.steps.forEach((q, i) => { let d = 1e9; for (const p of q.x || []) d = Math.min(d, km(p[0], p[1], lon, lat)); if (d <= r) L.push(wpis(s, i, 10 - d / r * 5 + 4 / q.x.length)); });
    return jedenNaOpowiesc(L);
  }
  /* Wpis warstwy: identyfikatory opowieści, a po nich, gdy trzeba, początek tytułu kroku. */
  async function warstwy(id) {
    const K = await katalog(), L = [];
    for (const q of WARSTWY[id] || []) { const s = K.find(x => x.id === q); if (s) { L.push([s, 0]); continue; } const o = L.at(-1), i = o ? o[0].steps.findIndex(k => k.title.startsWith(q)) : -1; if (i > 0) o[1] = i; }
    return L.map(([s, i]) => ({ ...wpis(s, i, 0), ...(i > 0 ? {} : { tytul: s.title, opowiesc: s.sub }) }));
  }
  const warstwa = async id => (await warstwy(id))[0] || null;
  async function krok(id, tytul) { const s = (await katalog()).find(x => x.id === id), i = s ? s.steps.findIndex(k => k.title.startsWith(tytul)) : -1; return i < 0 ? null : wpis(s, i, 99); }
  const guzik = q => `<button type="button" class="om-o" data-open-opowiesci="${esc(q.id)}" data-krok="${q.krok}"><img src="img/opowiesci/${esc(q.id)}.webp?v=1" alt="" width="136" height="92" loading="lazy" decoding="async"><span><b>${esc(q.tytul)}</b><small>${esc(q.opowiesc === q.tytul ? "Opowieść" : q.opowiesc)}</small></span>${window.Icons?.svg("caret-right") || ""}</button>`;
  function wstaw(el, L, tyt, ile = 3) {
    if (!el?.isConnected) return; if (!L.length) { el.innerHTML = ""; el.hidden = true; return; } el.hidden = false; el.classList.add("om");
    el.innerHTML = `<h3>${esc(tyt)}</h3>${L.slice(0, ile).map(guzik).join("")}${L.length > ile ? `<button type="button" class="om-w">Pokaż wszystkie (${L.length})</button>` : ""}`;
    el.querySelectorAll("img").forEach(i => i.addEventListener("error", () => i.remove(), { once: true }));
    el.querySelector(".om-w")?.addEventListener("click", () => wstaw(el, L, tyt, 99));
  }
  /* karta gminy w panelu mapy */
  let nr = 0;
  document.addEventListener("plots:gmina", async e => {
    const id = e.detail?.id, moj = ++nr, karta = document.getElementById("gminaCard"); if (!id || !karta) return;
    try { const g = (await window.PLOTS_GMINY.all()).find(x => x.k === id), L = await gmina(g); if (moj !== nr) return; karta.querySelector(".om")?.remove(); if (!L.length) return; const d = document.createElement("section"); karta.append(d); wstaw(d, L, "W opowieściach", 2); if (Number.isFinite(+g.lon) && window.OpowiesciOkolica) { const b = document.createElement("button"); b.type = "button"; b.className = "om-w"; b.textContent = "Opowieści z okolicy"; b.onclick = () => { window.Opowiesci.menu(); window.OpowiesciOkolica.pokaz(document.querySelector(".op-menu"), { lon: +g.lon, lat: +g.lat, n: g.n }); }; d.append(b); } } catch { /* bez opowieści karta działa dalej */ }
  });
  /* panel warstw: pod włączoną warstwą opowieść na ten sam temat */
  async function przyWarstwie(i) {
    const w = i.closest(".layer-entry"); if (!w || !WARSTWY[i.id]) return; w.querySelector(":scope>.om")?.remove(); if (!i.checked) return;
    try { const L = (await warstwy(i.id)).slice(0, 2); if (!L.length || !i.checked || w.querySelector(":scope>.om")) return; const d = document.createElement("section"); w.append(d); wstaw(d, L, L.length > 1 ? "Opowieści na ten temat" : "Opowieść na ten temat", 2); } catch { /* jw. */ }
  }
  document.getElementById("layerPanel")?.addEventListener("change", e => { if (e.target.matches?.("input[type=checkbox][id]")) przyWarstwie(e.target); });
  /* zakładka Polska: pod wskaźnikiem opowieść na ten sam temat */
  const WSK = { mieszk_lazienka_proc: "slawojka", nsp_lazienka: "slawojka", drzewa_drogi_m_km2: "aleje", drzewa_drogi_km: "aleje", ulice_kobiet_proc: "ulicekobiet", bruk_km: "bruk", bruk_proc: "bruk", kody_n: "kody", apteka_ludnosc: "apteki", usl_apteka: "apteki", usl_apteka_10k: "apteki", bdot_sady_proc: "jablko", slonce_zachod: "slonce", slonce_wschod: "slonce", slonce_dzien: "slonce" };
  document.addEventListener("stats:render", async e => {
    const zr = document.getElementById("statsSource"), klucz = e.detail?.def?.key; if (!zr) return; let d = document.getElementById("statsOpowiesc"); if (!WSK[klucz]) { d?.remove(); return; } if (d?.dataset.k === klucz) return;
    d?.remove(); d = document.createElement("section"); d.id = "statsOpowiesc"; d.dataset.k = klucz; d.hidden = true; zr.before(d);
    try { const s = (await katalog()).find(x => x.id === WSK[klucz]); if (s && d.isConnected) wstaw(d, [{ ...wpis(s, 0, 0), tytul: s.title, opowiesc: s.sub }], "Opowieść na ten temat", 1); } catch { d.remove(); }
  });
  /* karta obiektu: opowieść o tym miejscu, a gdy jej nie ma, o całej warstwie */
  async function obiekt(el, lon, lat, id) { try { const L = await punkt(lon, lat), q = await warstwa("x-" + id), W = q ? [L.find(x => x.id === q.id) || q, ...L.filter(x => x.id !== q.id)] : L; /* najpierw opowieść o tej warstwie, potem o miejscu */ wstaw(el, W, L.length ? "O tym w opowieściach" : "Opowieść na ten temat", 2); } catch { /* jw. */ } }
  return { katalog, gmina, punkt, krok, warstwa, wstaw, obiekt, gminaZ, WARSTWY };
})();
