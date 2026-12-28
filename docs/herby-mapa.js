/* Mapa herbów: pełnoekranowy widok witraża z herbów gmin. Otwiera go przycisk w legendzie pierwszej warstwy grupy 4FUN.
   Dotknięcie gminy pokazuje jej herb, przyciski wybierają główną barwę lub udokumentowane motywy, a „Wylosuj” leci do przypadkowej gminy. Adres: ?herby=1.
   Dane: data/herby/herby.pmtiles (warstwa „Herby gmin jak witraż”), data/herby/barwy.json (gminy według głównej barwy herbu), data/herby/motywy.json (udokumentowane motywy). */
window.HerbyMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", PL = [[14.05, 48.98], [24.2, 54.9]], $ = q => box.querySelector(q);
  const BARWY = [["", "Wszystkie", "conic-gradient(#d3343f,#e9b92f,#2f9258,#2f74bd,#d3343f)"], ["c", "Czerwone", "#d3343f"], ["n", "Niebieskie", "#2f74bd"], ["z", "Zielone", "#2f9258"], ["y", "Żółte", "#e9b92f"], ["f", "Fioletowe", "#835996"], ["inne", "Inne", "#a9adae"]];
  const css = `
body.herby-on :is(#panel,.side-mods,#layerPanel,#layersFab,.fabs,#collapse,#search,.mode-switch,.maplibregl-ctrl-top-right,.urz-pin,.urz-panel,.ext-chip,.bm-toggle,.distance-fab,.maplibregl-marker,.maplibregl-popup,.plots-podklad-znak){display:none!important}
.hm[hidden]{display:none}
.hm{position:fixed;z-index:30;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:372px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:22px;background:#fff;color:#1b1e24;box-shadow:0 12px 40px rgba(20,30,60,.22);font:400 15px/1.45 inherit}
.hm button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hm-g{display:flex;align-items:flex-start;gap:10px}.hm-g>div{flex:1;min-width:0}.hm h2{margin:0;font-size:25px;line-height:1.12;letter-spacing:-.02em}.hm-g p{margin:4px 0 0;color:#565b66;font-size:14.5px}
.hm-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#EFEEE6;display:grid;place-items:center}.hm-x svg{width:18px;height:18px;fill:currentColor}
.hm-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:#edf0ef;border-radius:12px;margin-top:13px}
.hm-tabs button{min-height:43px;border:0;border-radius:9px;background:transparent;font-weight:700;font-size:14px;color:#4f6269}
.hm-tabs button[aria-pressed=true]{background:#fff;color:#254b5d;box-shadow:0 1px 4px #182f3920}
.hm-mode[hidden],.hm-list[hidden],.hm-retry[hidden],.hm-mlegend[hidden]{display:none!important}
.hm-b{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin-top:10px}
.hm-b button{grid-column:span 2;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 6px;border:1.5px solid #dcdfe5;border-radius:13px;background:#fff;font-size:14px;font-weight:600;white-space:nowrap}
.hm-b button:first-child{grid-column:span 2}.hm-b i{flex:none;width:15px;height:15px;border-radius:5px;background:var(--b)}
.hm-b button[aria-pressed=true]{border-color:#306078;background:#E3EDF1;color:#254B5D}
.hm-m{margin-top:12px}.hm-m label{display:block;color:#55616a;font-size:12px;font-weight:700;margin-bottom:4px}
.hm-m select{width:100%;min-height:45px;padding:8px 11px;border:1px solid #c7d4da;background:#fff;border-radius:12px;font:inherit;font-weight:650;font-size:15px;color:#264657}
.hm-status-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:9px 0 0}.hm-status-filters button{min-height:44px;background:#f0f3f5;border:1px solid #ccd7dc;border-radius:11px;padding:5px 8px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;line-height:1.15;font-size:12px;font-weight:700;color:#254b5d}.hm-status-filters button small{margin:2px 0 0;font-size:11px;color:#51636d}.hm-status-filters button[aria-pressed=true]{background:#e1eff0;border-color:#306078;box-shadow:inset 0 0 0 1px #306078}.hm-status-filters button[hidden]{display:none}.hm-status-filters button:focus-visible{outline:2px solid #265d72;outline-offset:1px}.hm-method{margin-top:5px;font-size:11px;color:#52636d}.hm-method summary{cursor:pointer;color:#28576c}.hm-method small{margin-top:4px}
.hm-groups{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}
.hm-groups button{min-height:36px;border:1px solid #d4dfdf;border-radius:999px;background:#f7faf9;padding:5px 10px;font-size:12px;font-weight:700;white-space:nowrap;line-height:1.15}
.hm-groups button[aria-pressed=true]{background:#e2eef0;border-color:#306078;color:#254b5d}
.hm-choice{display:flex;align-items:center;justify-content:space-between;margin:9px 0 5px;color:#35515a;font-size:12px;font-weight:700;gap:7px}
.hm-choice button{border:0;background:#eef3f1;border-radius:8px;min-height:32px;padding:4px 8px;color:#28576c;font-size:12px;font-weight:700}
.hm-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;max-height:300px;overflow:auto;overscroll-behavior:contain;padding:2px 3px 4px;margin:0 -3px;scrollbar-width:thin}
.hm-quick button{position:relative;display:grid;grid-template-columns:42px minmax(0,1fr);align-items:center;gap:8px;text-align:left;min-height:72px;padding:7px 8px;border:1px solid #d5dfdc;border-radius:13px;background:#fff;color:#203b3d;box-shadow:0 2px 3px #1e3e3a08;transition:background .16s,border-color .16s,box-shadow .16s}
.hm-quick button[aria-pressed=true]{border-color:#306078;background:#e1eff0;box-shadow:inset 0 0 0 1px #306078;color:#254b5d}
.hm-quick button:focus-visible,.hm-groups button:focus-visible,.hm-choice button:focus-visible{outline:2px solid #265d72;outline-offset:1px}
.hm-quick .hm-mini{position:relative;display:grid;place-items:center;width:42px;height:53px;border-radius:9px;background:#f5f1e7;border:1px solid #e6e1d5}
.hm-mini img{width:35px;height:45px;object-fit:contain;display:block}
.hm-mini .hm-emoji{font-size:25px;line-height:1;display:grid;place-items:center}
.hm-mini:has(img) .hm-emoji{position:absolute;bottom:-4px;right:-4px;font-size:16px;background:#fff;border:1px solid #e0e5df;border-radius:999px;width:24px;height:24px}
.hm-mtext{display:flex;flex-direction:column;min-width:0;gap:2px;line-height:1.13}
.hm-mtext strong{font-size:13px;overflow-wrap:normal;word-break:normal;hyphens:none}
.hm-mtext span{font-size:12px;font-weight:700;color:#315d67;font-variant-numeric:tabular-nums}
.hm-quick .hm-mtext small{margin:0;font-size:10px;color:#737b75;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-quick button[aria-pressed=true] .hm-mtext span::after{content:" ✓";font-weight:800}
.hm-quick button.hm-allanimals{grid-column:1/-1;min-height:58px;background:#f0f7ee;border-color:#cddfc7;grid-template-columns:42px 1fr}
.hm-quick button.hm-allanimals[aria-pressed=true]{background:#dcece0;border-color:#447451}
@media(max-width:767px){.hm-quick{max-height:180px}.hm-quick button{min-height:65px;padding:6px;gap:6px;grid-template-columns:37px minmax(0,1fr)}.hm-quick .hm-mini{width:37px;height:45px}.hm-mini img{width:30px;height:37px}.hm-mtext strong{font-size:12.5px}.hm-quick .hm-mtext small{font-size:9.5px}.hm-groups{gap:4px}.hm-groups button{padding:5px 8px}}
@media(max-width:330px){.hm-quick button{grid-template-columns:30px minmax(0,1fr);gap:5px}.hm-quick .hm-mini{width:30px;height:40px}.hm-mini img{width:26px;height:33px}.hm-mtext strong{font-size:12px}}
@media(prefers-reduced-motion:reduce){.hm-quick button{transition:none!important}}
.hm-meta{margin:8px 0 0;font-size:12px;color:#52636d;line-height:1.35}.hm-meta strong{color:#254b5d}
.hm-mlegend{display:grid;gap:3px;margin:8px 0 0;font-size:12px;color:#525d66}
.hm-mlegend span{display:flex;align-items:center;gap:7px}.hm-mlegend i{width:12px;height:12px;flex:none;border-radius:3px;border:1px solid #919c9d;background:var(--lg)}
.hm-list{margin-top:8px}.hm-list summary{cursor:pointer;color:#28576c;font-weight:650;font-size:13px;padding:5px 0}.hm-listitems{display:flex;flex-direction:column;max-height:150px;overflow:auto;gap:3px}
.hm-listitems button{background:#f1f5f6;border:0;border-radius:8px;text-align:left;padding:7px 10px;min-height:39px;font-size:13px}
.hm-listitems button:hover,.hm-listitems button:focus-visible{background:#dcebf0}
.hm-retry{min-height:44px;background:#f0f3f5;border:1px solid #cad7df;border-radius:10px;width:100%;font-weight:650;margin-top:8px}
.hm-tags{grid-column:1/3;display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 2px}
.hm-tag{background:#e8f0f3;color:#254b5d;border-radius:999px;padding:4px 8px;font-size:12px;font-weight:700}
.hm-ev{grid-column:1/3;font-size:12px;color:#54636b;line-height:1.35}.hm-ev a{color:#28576c;font-weight:650}
.hm-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
.hm-a button,.hm-k button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border:0;border-radius:13px;background:#EFEEE6;font-weight:650;font-size:15px}
.hm-a button svg,.hm-k button svg{width:19px;height:19px;fill:currentColor}.hm-a .hm-los,.hm-k .hm-ot{background:#306078;color:#fff}.hm-a .hm-los:hover,.hm-k .hm-ot:hover{background:#254B5D}
.hm-k{display:grid;grid-template-columns:104px 1fr;gap:4px 16px;align-items:center;margin-top:14px;padding-top:14px;border-top:1px solid #e6e8ec}.hm-k[hidden]{display:none}
.hm-k .hm-h{grid-row:1/3;display:grid;place-items:center;height:118px}.hm-k .municipality-crest,.hm-k .municipality-crest a{display:grid;place-items:center;width:104px;height:118px;margin:0;position:static}.hm-k .municipality-crest img{width:auto;height:auto;max-width:104px;max-height:118px;object-fit:contain}.hm-k .municipality-crest svg{width:64px;height:64px;fill:#b9bec8}
.hm-k h3{margin:0;align-self:end;font-size:21px;line-height:1.15;letter-spacing:-.01em}.hm-k p{margin:0;align-self:start;color:#565b66;font-size:14px}.hm-k button{grid-column:1/3;margin-top:8px}
.hm small{display:block;margin-top:12px;color:#6b7078;font-size:12px;line-height:1.4}
@media(max-width:767px){.hm{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:56dvh;padding:14px}.hm h2{font-size:21px}.hm-g p{font-size:13.5px}.hm-b{margin-top:10px;gap:6px}.hm-b button{min-height:42px;font-size:13.5px}
 .hm-k{margin-top:10px;padding-top:10px;grid-template-columns:76px 1fr}.hm-k .hm-h{height:84px}.hm-k .municipality-crest,.hm-k .municipality-crest a{width:76px;height:84px}.hm-k .municipality-crest img{max-width:76px;max-height:84px}.hm-k h3{font-size:19px}
 body.herby-on :is(.maplibregl-ctrl-bottom-right,.maplibregl-ctrl-bottom-left){bottom:calc(var(--hm,300px) + 72px)}
 .hm[data-karta="1"] :is(.hm-g p,.hm-tabs,.hm-mode,small){display:none}.hm small{margin-top:8px;font-size:11px}}
@media(max-height:480px){.hm{top:8px;bottom:8px;right:auto;width:330px;max-height:none}}
.hm h2:focus{outline:none}
html:not(.no-anim) .hm:not([hidden]){animation:hm .32s cubic-bezier(.2,1,.4,1)}@keyframes hm{from{opacity:0;transform:translateY(14px)}}`;
  const WOJ = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", 10: "łódzkie", 12: "małopolskie", 14: "mazowieckie", 16: "opolskie", 18: "podkarpackie", 20: "podlaskie", 22: "pomorskie", 24: "śląskie", 26: "świętokrzyskie", 28: "warmińsko-mazurskie", 30: "wielkopolskie", 32: "zachodniopomorskie" };
  let box = null, okno = null, on = false, kto = null, barwa = "", motyw = "", tryb = "barwy", bylo = null, F = null, KLUCZE = null, grupy = {}, GM = null, M = null, MP = null, DP = null, galeria="animals", MT=null, MTP=null;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);

  /* ---------- widok ---------- */
  const mobil = () => innerWidth < 768 && innerHeight > 480;
  const margines = () => mobil() ? { top: 14, left: 8, right: 8, bottom: Math.min(innerHeight * .6, (box?.offsetHeight || 260) + 78) } : { top: 24, right: 24, bottom: 24, left: Math.min(412, innerWidth * .45) };
  const wys = () => document.body.style.setProperty("--hm", (box?.offsetHeight || 300) + "px");
  const cala = t => map.fitBounds(PL, { padding: margines(), duration: t });
  function dane() {
    if(!DP)DP=(async()=>{
      if (!KLUCZE) { grupy = await fetch("data/herby/barwy.json").then(r => { if (!r.ok) throw Error(r.status); return r.json(); }); KLUCZE = new Map(); for (const b in grupy) for (const k of grupy[b]) KLUCZE.set(k, b); }
      if (!GM) GM = new Map((await window.PLOTS_GMINY.all()).map(g => [g.k, g]));
      if (!F) F = (await window.MunicipalityContext.ready()).map(f => ({ type: "Feature", properties: { k: f.id, b: KLUCZE.get(f.id) || "" }, bbox: f.bbox, geometry: { type: "MultiPolygon", coordinates: f.polygons } }));
    })().catch(e=>{DP=null;throw e;});
    return DP;
  }
  function loadThumbnails() {
    if(MT)return Promise.resolve(MT);
    if(!MTP)MTP=fetch("data/herby/miniatury.json?v=7").then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
      .then(v=>{MT=v;return MT;}).catch(()=>{MTP=null;return null;});
    return MTP;
  }
  function loadMotifs() {
    if(M)return Promise.resolve(M);
    if(!MP)MP=fetch("data/herby/motywy.json?v=11").then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
      .then(d=>M=window.HerbyModel.index(d,[...KLUCZE.keys()])).catch(e=>{MP=null;throw e;});
    return MP;
  }
  async function motywyDane() {
    if(!box)return;
    const retry=$(".hm-retry");
    retry.hidden=true;
    $(".hm-meta").textContent="Wczytuję indeks motywów…";
    try {
      await dane();
      await loadMotifs();
      if(on){ aktualizujMotywy(); if(kto)karta(kto); warstwy(); wys(); loadThumbnails().then(()=>{if(on&&tryb==="motywy")pokazGalerie();}); }
    } catch {
      if(on){$(".hm-meta").textContent="Nie udało się wczytać motywów. Barwy nadal działają.";retry.hidden=false;wys();}
    }
  }
  function warstwy() {
    if (!on || !F || !map.getLayer("x-herby")) return;
    /* jasne tło zamiast podkładu i jego napisów: w oddaleniu widać sam witraż */
    if (!map.getLayer("hm-t")) { map.addLayer({ id: "hm-t", type: "background", paint: { "background-color": "#FBFAF5", "background-opacity": ["interpolate", ["linear"], ["zoom"], 11, 1, 13, 0] } }); map.moveLayer("x-herby"); if (map.getLayer("x-herby-cz")) map.moveLayer("x-herby-cz"); }
    if (!map.getSource("hm-g")) map.addSource("hm-g", { type: "geojson", data: { type: "FeatureCollection", features: F } });
    if (!map.getLayer("hm-f")) map.addLayer({ id: "hm-f", type: "fill", source: "hm-g", paint: { "fill-color": "#FBFAF5", "fill-opacity": .86, "fill-antialias": false } });
    if (!map.getLayer("hm-u")) map.addLayer({ id: "hm-u", type: "fill", source: "hm-g", paint: { "fill-color": "#bdcbd3", "fill-opacity": .88, "fill-antialias": false }, filter: ["==", ["get", "k"], "-"] });
    if (!map.getLayer("hm-l0")) map.addLayer({ id: "hm-l0", type: "line", source: "hm-g", layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 4, 9, 8] } });
    if (!map.getLayer("hm-l")) map.addLayer({ id: "hm-l", type: "line", source: "hm-g", layout: { "line-join": "round" }, paint: { "line-color": "#1b1e24", "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.8, 9, 3.6] } });
    const none=["==",["get","k"],"-"], filters=tryb==="motywy"&&M?M.filters(motyw):null;
    const ustaw=(l,f)=>{if(JSON.stringify(map.getFilter(l))!==JSON.stringify(f))map.setFilter(l,f);};
    ustaw("hm-f", filters?filters.fade:tryb==="barwy"&&barwa?["!=", ["get", "b"], barwa]:none);
    ustaw("hm-u", filters?filters.unknown:none);
    for (const l of ["hm-l0", "hm-l"]) ustaw(l, ["==", ["get", "k"], kto || "-"]);
  }
  const sprzataj = () => { for (const l of ["hm-t", "hm-f", "hm-u", "hm-l0", "hm-l"]) if (map.getLayer(l)) map.removeLayer(l); if (map.getSource("hm-g")) map.removeSource("hm-g"); };
  /* po wyjściu warstwa włączona w Warstwach wraca pod napisy podkładu */
  const oddaj = () => { const s = map.getStyle()?.layers.find(l => l.type === "symbol" && l.id !== "x-herby-cz")?.id; for (const l of ["x-herby", "x-herby-cz"]) if (s && map.getLayer(l)) map.moveLayer(l, s); };
  const gmina = k => GM?.get(k) || null;
  function karta(k) {
    kto = k; box.dataset.karta = k ? "1" : ""; const e = $(".hm-k"), g = k && gmina(k); e.hidden = !g; warstwy(); wys(); if (!g) return;
    const r=M?.entries.get(k), tags=r?.motifs||[], href=window.HerbyModel?.source(r), src=href?` <a href="${esc(href)}" target="_blank" rel="noopener noreferrer">Źródło ↗</a>`:"";
    let inf="";
    const wikiHref=window.HerbyModel?.wikiSource(r), wiki=wikiHref?` <a href="${esc(wikiHref)}" target="_blank" rel="noopener noreferrer">Wikipedia${r.wikiArticle.match==="different"?" (inna grafika)":""} ↗</a>`:"";
    if(r){
      if(r.status==="official")inf="Opis urzędowy";
      else if(r.status==="tagged")inf=r.wikiMotifs?.length?"Zweryfikowany opis Wikipedii"+(r.metadataMotifs?.length?" i metadane Commons":""):"Wskazania automatyczne z Commons";
      else if(r.status==="visual")inf=r.wikiMotifs?.length?"Oględziny wizerunku i opis Wikipedii":r.visualMotifs?.length===tags.length?"Oględziny wizerunku z Atlasu":"Oględziny wizerunku i metadane Commons";
      else if(r.status==="no-image")inf=r.missingReview?.note||"Nie mamy potwierdzonego wizerunku herbu.";
      else if(r.status==="local-or-unverified")inf="Znak lokalny lub niezweryfikowany; brak klasyfikacji";
      else inf=r.visualReviewed?"Wizerunek obejrzany, bez przypisanego motywu. Nie oznacza to braku symbolu.":"Nie oznaczono motywów. Nie oznacza to braku symbolu.";
      inf=`<div class="hm-tags">${tags.map(t=>`<span class="hm-tag"><span aria-hidden="true">${esc(window.HerbyModel.emoji(t))}</span> ${esc(M.labels.get(t))}</span>`).join("")}</div><div class="hm-ev">${esc(inf)}${src}${wiki}</div>`;
    }
    e.innerHTML = `<div class="hm-h">${window.MunicipalityCrests?.render({ k, n: g.n }) || ""}</div><h3>${esc(g.n)}</h3><p>${esc([g.typ, WOJ[k.slice(0, 2)]].filter(Boolean).join(", "))}${KLUCZE?.get(k) === "brak" ? ". Nie mamy herbu tej gminy." : ""}</p>${inf}<button type="button" class="hm-ot">${ic("buildings")}Otwórz gminę</button><button type="button" class="hm-wroc">${ic("funnel")}Wróć do filtrów</button>`; wys();
  }
  function wybierz(b) { barwa = b; box.querySelectorAll(".hm-b button").forEach(x => x.setAttribute("aria-pressed", x.dataset.b === b)); warstwy(); }
  function ustawTryb(v) {
    tryb=v; if(v!=="motywy")$(".hm-los span").textContent="Wylosuj herb"; box.querySelectorAll(".hm-tabs button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.tryb===v));
    $(".hm-barwy").hidden=v!=="barwy"; $(".hm-m").hidden=v!=="motywy";
    if(v==="motywy"){ if(M){aktualizujMotywy();loadThumbnails().then(()=>{if(on&&tryb==="motywy")pokazGalerie();});} else motywyDane(); }
    warstwy();wys();
  }
  function wybierzMotyw(v) {
    if(!M)return;
    motyw=M.labels.has(v)||["known","unknown","unrecognized","missing","animals"].includes(v)?v:"";
    if(motyw==="animals")galeria="animals";
    else if(M.labels.has(motyw)&&galeria!=="all"){const group=window.HerbyModel.GROUPS.find(g=>g.keys.includes(motyw));if(group)galeria=group.id;}
    aktualizujMotywy();warstwy();wys();
  }
  function pokazGalerie() {
    if(!M||!box)return;
    const H=window.HerbyModel, num=n=>n.toLocaleString("pl-PL"), grid=$(".hm-quick"), groups=$(".hm-groups"), active=document.activeElement, focusKey=grid.contains(active)?active.dataset.m:null, scroll=grid.scrollTop;
    for(const btn of groups.querySelectorAll("button"))btn.setAttribute("aria-pressed",String(btn.dataset.group===galeria));
    const group=H.GROUPS.find(g=>g.id===galeria), keys=(group?group.keys:[...M.labels.keys()]).filter(k=>M.labels.has(k));
    $(".hm-choice span").textContent=group?group.label:"Wszystkie motywy";
    $(".hm-choice button").hidden=!motyw;
    const tile=(key,label,count,hero=false)=>{
      const sample=hero?null:H.preview(MT,key,M), emo=hero?"🐾":H.emoji(key), cls=hero?"hm-allanimals":"";
      return `<button type="button" class="${cls}" data-m="${esc(key)}" aria-pressed="${motyw===key}" aria-label="${esc(label)}, ${num(count)} gmin"><span class="hm-mini">${sample?`<img alt="" src="${sample.src}" loading="lazy" decoding="async" width="35" height="45">`:""}<span class="hm-emoji" aria-hidden="true">${esc(emo)}</span></span><span class="hm-mtext"><strong>${esc(label)}</strong><span>${num(count)} gmin</span>${sample?`<small>np. ${esc(sample.n)}</small>`:""}</span></button>`;
    };
    grid.innerHTML=(galeria==="animals"?tile("animals","Wszystkie zwierzęta i stworzenia",M.animals.length,true):"")+keys.map(k=>tile(k,M.labels.get(k),M.byMotif.get(k).length)).join("");
    grid.scrollTop=scroll;if(focusKey!=null){[...grid.querySelectorAll("button")].find(b=>b.dataset.m===focusKey)?.focus({preventScroll:true});}
  }
  function aktualizujMotywy() {
    if(!M)return;
    const select=$(".hm-select"), num=n=>n.toLocaleString("pl-PL"), n=M.match(motyw).length;
    const opts=[["","Wszystkie",M.total],["unrecognized","❔ Nierozpoznane (z herbem)",M.unrecognized.length],["missing","Brak wizerunku",M.missing.length],["animals","🐾 Wszystkie zwierzęta i stworzenia",M.animals.length],...Array.from(M.labels,([k,v])=>[k,window.HerbyModel.emoji(k)+" "+v,M.byMotif.get(k).length]),["known","Z oznaczonym motywem",M.known.length]];
    select.innerHTML=opts.map(([k,v,c])=>`<option value="${esc(k)}">${esc(v)} · ${num(c)}</option>`).join("");select.value=motyw;select.disabled=false;
    for(const b of box.querySelectorAll(".hm-status-filters button")){b.hidden=false;b.setAttribute("aria-pressed",String(motyw===b.dataset.m));b.querySelector("small").textContent=num(M.match(b.dataset.m).length)+" gmin";}
    pokazGalerie();
    $(".hm-meta").innerHTML=`<strong>${num(n)} / ${num(M.total)} gmin</strong>${motyw?" w tym widoku":""}. Rozpoznane: <strong>${num(M.known.length)}</strong> · obejrzane obrazy: ${num(M.counts.visualReviewed)}. <details class="hm-method"><summary>Jak rozpoznajemy herby?</summary><small>Oznaczenia: ${num(M.counts.official)} urzędowe, ${num(M.counts.visual)} wizualne, ${num(M.counts.metadata)} z opisów lub metadanych. Powiązane artykuły Wikipedii: ${num(M.counts.wikiArticles)}, motywy z opisów Wikipedii: ${num(M.counts.wiki)}. Bez oznaczenia: ${num(M.unknown.length)}. Indeks: ${esc(M.checked)}; Commons: ${esc(M.metadataChecked)}. Brak wskazania ≠ brak motywu. Jeden herb może mieć kilka motywów.</small></details>`;
    $(".hm-mlegend").hidden=!motyw;
    $(".hm-los span").textContent=motyw==="missing"?"Wylosuj gminę":"Wylosuj herb";
    const detail=$(".hm-list");detail.hidden=!motyw;detail.open=false;$(".hm-listitems").replaceChildren();
    $(".hm-list summary").textContent="Gminy w widoku ("+num(n)+")";
  }
  function pokazListe(){
    if(!M||!motyw)return;
    const el=$(".hm-listitems"); if(el.childElementCount)return;
    const frag=document.createDocumentFragment(), sorted=M.match(motyw).map(k=>[k,gmina(k)]).filter(x=>x[1]).sort((a,b)=>a[1].n.localeCompare(b[1].n,"pl")||a[0].localeCompare(b[0]));
    for(const [k,g] of sorted){const b=document.createElement("button");b.type="button";b.dataset.k=k;b.textContent=g.n+" · "+WOJ[k.slice(0,2)];frag.append(b);}
    el.append(frag);
  }
  function zbliz(k) {
    const f=F?.find(x=>x.properties.k===k);if(!f)return;
    karta(k);const [a,b,c,d]=f.bbox;map.fitBounds([[a,b],[c,d]],{padding:margines(),maxZoom:9.6,duration:1600});
  }
  function losuj() {
    if (!KLUCZE) return;
    if(tryb==="motywy"&&!M){app.toast("Poczekaj na wczytanie motywów");return;}
    const L=tryb==="motywy"&&M?M.match(motyw).filter(k=>k!==kto&&(motyw==="missing"||KLUCZE.get(k)!=="brak")):
      [...KLUCZE].filter(([k,b])=>k!==kto&&b!=="brak"&&(!barwa?b!=="inne":b===barwa)).map(x=>x[0]);
    if(!L.length){app.toast("Nie ma innych herbów w tym widoku");return;}zbliz(L[Math.floor(Math.random()*L.length)]);
  }
  const klik = e => { const k = window.MunicipalityContext?.local?.(e.lngLat.lng, e.lngLat.lat); karta(k && k !== kto ? k : null); };
  const klaw = e => { if (e.key === "Escape") { e.stopPropagation(); kto ? karta(null) : close(); } };
  /* obrót telefonu albo zmiana okna: cała Polska znowu mieści się obok karty */
  let rt = 0; addEventListener("resize", () => { if (!on || kto) return; clearTimeout(rt); rt = setTimeout(() => { wys(); cala(0); }, 200); });
  async function podziel() {
    const u = "https://xoogklastry.github.io/plots/mapapolski/?herby=1", d = { title: "Herby gmin", text: "Polska jak witraż: każda gmina wypełniona swoim herbem", url: u };
    try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(u); app.toast("Skopiowano odnośnik"); } } catch { /* rezygnacja z udostępniania */ }
  }
  function zbuduj() {
    box = document.createElement("section"); box.className = "hm"; box.hidden = true; box.setAttribute("aria-label", "Mapa herbów gmin");
    box.innerHTML = `<div class="hm-g"><div><h2>Herby gmin</h2><p>Polska jak witraż. Dotknij gminy, a zobaczysz jej herb.</p></div><button type="button" class="hm-x" aria-label="Zamknij mapę herbów">${ic("x")}</button></div>
      <div class="hm-tabs" role="group" aria-label="Sposób filtrowania herbów"><button type="button" data-tryb="barwy" aria-pressed="true">Barwy</button><button type="button" data-tryb="motywy" aria-pressed="false">Motywy</button></div>
      <div class="hm-mode hm-barwy"><div class="hm-b" role="group" aria-label="Główna barwa herbu">${BARWY.map(([b, n, c]) => `<button type="button" data-b="${b}" aria-pressed="${!b}" style="--b:${c}"><i></i>${n}</button>`).join("")}</div></div>
      <div class="hm-mode hm-m" hidden><label for="hm-select">Motyw heraldyczny</label><select class="hm-select" id="hm-select" disabled><option>Wczytuję…</option></select>
        <div class="hm-status-filters" role="group" aria-label="Stan rozpoznania"><button type="button" data-m="unrecognized" aria-pressed="false" hidden>❔ Nierozpoznane<small></small></button><button type="button" data-m="missing" aria-pressed="false" hidden>◇ Brak wizerunku<small></small></button></div>
        <div class="hm-groups" role="group" aria-label="Grupy motywów">${[...window.HerbyModel.GROUPS,{id:"all",label:"Wszystkie",icon:"🛡️"}].map(g=>`<button type="button" data-group="${g.id}" aria-pressed="${g.id==="animals"}"><span aria-hidden="true">${g.icon}</span> ${g.label}</button>`).join("")}</div>
        <div class="hm-choice"><span>Zwierzęta</span><button type="button" data-m="" hidden>Wyczyść wybór</button></div>
        <div class="hm-quick" role="group" aria-label="Ilustrowane motywy heraldyczne"></div>
        <div class="hm-meta" aria-live="polite"></div><button type="button" class="hm-retry" hidden>Spróbuj ponownie</button>
        <div class="hm-mlegend" hidden><span><i style="--lg:conic-gradient(#d3343f,#e9b92f,#2f9258,#2f74bd,#d3343f)"></i>Wybrana grupa (pełny kolor)</span><span><i style="--lg:#fbfaf5"></i>Pozostałe oznaczone</span><span><i style="--lg:#bdcbd3"></i>Inne nierozpoznane / bez obrazu</span></div>
        <details class="hm-list" hidden><summary>Gminy w widoku</summary><div class="hm-listitems"></div></details>
      </div>
      <div class="hm-k" hidden aria-live="polite"></div>
      <div class="hm-a"><button type="button" class="hm-los">${ic("sparkle")}<span>Wylosuj herb</span></button><button type="button" class="hm-sh">${ic("share-network")}Udostępnij</button></div>
      <small>Herby: Wikimedia Commons, część ze stron gmin. Źródło otworzysz, dotykając herbu w karcie. Pola w romby to gminy, których herbu nie mamy.</small>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".hm-x"), { karta: ".hm-k", po: v => { if (v) karta(null); wys(); } });
    $(".hm-select").addEventListener("change",e=>wybierzMotyw(e.target.value));
    $(".hm-list").addEventListener("toggle",e=>{if(e.target.open)pokazListe();wys();});
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tryb) ustawTryb(b.dataset.tryb);
      else if (b.dataset.group) {galeria=b.dataset.group;$(".hm-quick").scrollTop=0;pokazGalerie();wys();}
      else if (b.dataset.m !== undefined) wybierzMotyw(b.dataset.m);
      else if (b.dataset.k) zbliz(b.dataset.k);
      else if (b.matches(".hm-retry")) motywyDane();
      else if (b.matches(".hm-wroc")) karta(null);
      else if (b.dataset.b !== undefined) wybierz(b.dataset.b); else if (b.matches(".hm-x")) close(); else if (b.matches(".hm-los")) losuj(); else if (b.matches(".hm-sh")) podziel();
      else if (b.matches(".hm-ot")) { const k = kto; close(false); window.PLOTS_GMINY?.select(k, true).then?.(() => window.PLOTS_GMINY.openDetails()); } });
  }
  async function open() {
    if (on) return; on = true; if (!box) zbuduj();
    const cb = document.getElementById("x-herby"); bylo = { c: map.getCenter(), z: map.getZoom(), w: !!cb?.checked };
    document.body.classList.add("herby-on"); box.hidden = false; okno?.ustaw(false); kto = null; box.dataset.karta = ""; $(".hm-k").hidden = true; motyw=""; galeria="animals"; ustawTryb("barwy"); wybierz("");
    window.UIHistory?.open("herby", () => close(true)); map.on("click", klik); map.on("styledata", warstwy); addEventListener("keydown", klaw, true);
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change")); app.store.set("extra.herby", false); } // na czas widoku; po ponownym wejściu na stronę warstwa ma być taka jak przedtem
    wys(); cala(900); $("h2").tabIndex = -1; $("h2").focus({ preventScroll: true });
    try { await dane(); warstwy(); loadMotifs().then(()=>{if(on&&kto)karta(kto);}).catch(()=>{}); } catch { app.toast("Nie udało się wczytać barw herbów"); }
  }
  function close(cofnij = true) {
    if (!on) return; on = false; window.UIHistory?.dismiss("herby"); document.body.classList.remove("herby-on"); box.hidden = true;
    map.off("click", klik); map.off("styledata", warstwy); removeEventListener("keydown", klaw, true); sprzataj(); oddaj();
    const cb = document.getElementById("x-herby"); if (cb && !bylo.w) { cb.checked = false; cb.dispatchEvent(new Event("change")); }
    if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: 700 });
  }
  document.addEventListener("click", e => { if (e.target.closest?.("[data-herby-ekran]")) { app.closeLayers?.(); open(); } });
  /* wstęp portalu: panel warstw otwarty na grupie 4FUN z włączoną mapą herbów */
  function warstwa() {
    if (!document.body.classList.contains("layers-open")) document.getElementById("layersFab")?.click();
    const cb = document.getElementById("x-herby"), d = cb?.closest("details"); if (d) d.open = true;
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); }
    map.fitBounds(PL, { padding: 20, duration: 900 }); setTimeout(() => cb?.closest(".layer-entry")?.scrollIntoView({ block: "center" }), 350);
  }
  if (new URLSearchParams(location.search).has("herby")) { let n = 0; const idz = () => { if (map.style?._loaded && document.getElementById("x-herby") && window.PLOTS_GMINY) open(); else if (n++ < 600) setTimeout(idz, 100); }; idz(); }
  return { open, close, warstwa, isOpen: () => on, losuj };
})();
