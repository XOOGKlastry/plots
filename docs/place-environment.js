/* Lokalny krajobraz z kafli OpenStreetMap/OpenFreeMap i rejestr E-PRTR. Wczytywane na żądanie. */
(function(root, factory) {
  "use strict";
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  if (!root || !root.PLOTS) return;
  const app = root.PLOTS, esc = app.esc, svg = n => root.Icons.svg(n);
  const coverage = new Map(), source = "OpenFreeMap © OpenMapTiles, dane © OpenStreetMap";
  // Ten sam odczyt lokalnych kafli co analiza budynków. Jeden odczyt 1 km na punkt służy obydwu promieniom.
  async function cover(point, radius) {
    if (!model.validPoint(point) || ![500, 1000].includes(radius) || !root.Punkt?.okolica) return null;
    const p = { lon: +point.lon, lat: +point.lat }, key = `${p.lon},${p.lat}`;
    if (!coverage.has(key)) {
      if (coverage.size >= 12) coverage.delete(coverage.keys().next().value);
      coverage.set(key, root.Punkt.okolica("osm", 14, p, 1000).then(tiles => {
        const results = Object.fromEntries([500, 1000].map(r => [r, model.composition(tiles, r)]));
        if (!results[500] && !results[1000]) coverage.delete(key);
        return results;
      }).catch(() => { coverage.delete(key); return {}; }));
    }
    const v = (await coverage.get(key))[radius];
    return v ? { ...v, source, year: null, method: "Próbkowanie siatką 20 m w kole na podstawie lokalnych poligonów OpenMapTiles z14; przybliżony udział powierzchni, nie pomiar terenowy." } : null;
  }
  root.PlaceEnvironment = { cover, model };
  const num = n => n.toLocaleString("pl-PL", {maximumFractionDigits: 1});
  const pct = n => `${Math.round(n)}%`;
  const distance = m => m < 1000 ? `${Math.round(m)} m` : `${num(m / 1000)} km`;
  const labels = [["green", "Zieleń", "#397b66"], ["built", "Tereny zabudowy", "#b88764"], ["water", "Wody", "#4284ab"], ["other", "Inne / nieoznaczone", "#c5cdd1"]];
  const segments = (name, selected, values) => `<div class="pe-segments" role="group" aria-label="Promień analizy">${values.map(([v,label])=>`<button type="button" data-pe-${name}="${v}" aria-pressed="${v === selected}">${label}</button>`).join("")}</div>`;
  function displayCover(box, v) {
    if (!v) { box.innerHTML = `<p class="pe-muted">Nie udało się obliczyć pokrycia terenu. Brak danych lub niedostępne kafle.</p><button class="pe-retry" type="button" data-pe-retry="cover">Spróbuj ponownie</button>`; return; }
    box.innerHTML = `<div class="pe-stacked" aria-hidden="true">${labels.map(([k,l,c])=>`<span style="width:${v[k]}%;background:${c}"></span>`).join("")}</div><div class="pe-metrics">${labels.map(([k,l,c])=>`<div><i style="background:${c}"></i><span>${l}</span><b>${pct(v[k])}</b></div>`).join("")}</div><p class="pe-muted">Szacunek w promieniu ${distance(v.radius)}. Tereny zabudowy obejmują budynki i oznaczone obszary użytkowania miejskiego; zieleń to m.in. lasy, trawy, ogrody i mokradła. Inne / nieoznaczone obejmują m.in. pola oraz brak klasy w mapie.</p>
    <details class="pe-source"><summary>Metoda i źródło</summary><p>${esc(v.method)} Woda, budynki, zieleń i obszary zabudowy mają kolejność pierwszeństwa; nakładające się poligony nie są liczone podwójnie. Dane kartograficzne mogą być niekompletne. Rok danych nieznany. ${esc(v.source)}. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">Licencja danych</a>.</p></details>`;
  }
  const mass = n => n >= 1000 ? `${num(n / 1000)} t` : `${num(n)} kg`;
  const pollutants = [["pm10","PM10"],["nox","NOₓ"],["sox","SOₓ"],["co2","CO₂"]];
  function displayEmissions(box, data, point, radius) {
    const hits = model.nearby(data?.features, point, radius);
    if (hits == null) { box.innerHTML = `<p class="pe-muted">Nie udało się odczytać rejestru.</p><button class="pe-retry" type="button" data-pe-retry="emissions">Spróbuj ponownie</button>`; return; }
    const list = rows => rows.map(({feature:f,d}) => {
      const p = f.properties, emissions = pollutants.filter(([k])=>Number.isFinite(p.e?.[k]) && p.e[k] >= 0).map(([k,l])=>`<span>${l} <b>${mass(p.e[k])}</b></span>`).join("");
      return `<li><div class="pe-facility-head"><strong>${esc(p.n || "Zakład")}</strong><b>${distance(d)}</b></div><small>${esc(p.m || "")} · rok sprawozdania ${esc(p.y ?? "nieznany")}</small>${emissions ? `<div class="pe-pollutants">${emissions}</div>` : `<small>Brak wymienionych emisji w tej pozycji rejestru.</small>`}<button type="button" class="pe-map" data-pe-facility="${esc(p.id)}">${svg("map-trifold")} Pokaż zakład na mapie</button></li>`;
    }).join("");
    box.innerHTML = `<div class="pe-result-head"><b>${hits.length}</b><span>zakładów z rejestru w promieniu ${distance(radius)}</span></div>${hits.length ? `<ul class="pe-facilities">${list(hits.slice(0, 3))}</ul>${hits.length > 3 ? `<details class="pe-more"><summary>Pokaż kolejne (${hits.length - 3})</summary><ul class="pe-facilities">${list(hits.slice(3))}</ul></details>` : ""}` : `<p class="pe-muted">Nie znaleziono zakładów w tym promieniu w obecnym zbiorze. To nie oznacza braku innych emisji.</p>`}<p class="pe-muted">Raportowane roczne masy emisji do powietrza, a nie stężenia przy ulicy. Samo sąsiedztwo zakładu nie wskazuje jego wpływu na jakość powietrza w wybranym punkcie.</p><details class="pe-source"><summary>Źródło i ograniczenia</summary><p>${esc(data.zrodlo || "EEA – E-PRTR")}. Zgłoszenia historyczne według roku każdej pozycji. Rejestr obejmuje emisje raportowane powyżej progów, nie wszystkie źródła, np. ruch drogowy i piece domowe. <a href="https://industry.eea.europa.eu/" target="_blank" rel="noopener noreferrer">Europejski portal emisji przemysłowych</a>.</p></details>`;
  }
  let revision = 0;
  function attach(point, anchor) {
    if (!model.validPoint(point) || !anchor || root.WYDANIE === "dzialki") return;
    const card = document.getElementById("card"); if (!card || !card.contains(anchor)) return;
    const id = ++revision, p = {lon:+point.lon,lat:+point.lat};
    let outer = document.getElementById("placeEnvironment");
    if (!outer) {
      outer = document.createElement("details"); outer.id = "placeEnvironment"; outer.className = "pe-section";
      (document.getElementById("placeTerrain")?.closest("details") || anchor).after(outer);
    }
    outer.open = false;
    outer.innerHTML = `<summary>${svg("tree")}Co mnie otacza</summary><div class="pe-panel"><h3>Pokrycie terenu</h3>${segments("cover",1000,[[500,"500 m"],[1000,"1 km"]])}<div class="pe-coverage" aria-live="polite"></div></div><details class="pe-panel pe-emissions"><summary>${svg("factory")}Pobliskie źródła emisji</summary>${segments("emissions",5000,[[5000,"5 km"],[10000,"10 km"]])}<div class="pe-emissions-body" aria-live="polite"></div></details>`;
    let coverRadius=1000, emissionRadius=5000, coverRev=0, emissionRev=0, loaded=false, data=null;
    const live=()=>id===revision && outer.isConnected && outer.open;
    const runCover=async()=>{ const r=++coverRev, el=outer.querySelector(".pe-coverage"); el.innerHTML='<p class="pe-muted">Obliczam udziały powierzchni…</p>'; const result=await cover(p,coverRadius); if(live() && r===coverRev) displayCover(el,result); };
    const runEmissions=async()=>{const r=++emissionRev, el=outer.querySelector(".pe-emissions-body"); el.innerHTML='<p class="pe-muted">Szukam zakładów w rejestrze…</p>'; try{data= data || await root.ExtraLayers?.data("eprtr");}catch{data=null;} if(live() && r===emissionRev && outer.querySelector(".pe-emissions").open) displayEmissions(el,data,p,emissionRadius);};
    outer.ontoggle=()=>{if(live()) {if(!loaded){loaded=true;runCover();} else if(!outer.querySelector(".pe-metrics")) runCover(); if(outer.querySelector(".pe-emissions").open) runEmissions();}};
    outer.querySelector(".pe-emissions").ontoggle=e=>{ if(e.currentTarget.open && live()) runEmissions(); };
    outer.onclick=e=>{ if(!live())return; const b=e.target.closest("button"); if(!b)return;
      if(b.dataset.peCover){coverRadius=+b.dataset.peCover; b.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));runCover();}
      if(b.dataset.peEmissions){emissionRadius=+b.dataset.peEmissions;b.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));runEmissions();}
      if(b.dataset.peRetry==="cover")runCover(); if(b.dataset.peRetry==="emissions")runEmissions();
      if(b.dataset.peFacility){const f=data?.features?.find(x=>x.properties?.id===b.dataset.peFacility); if(f){root.ExtraLayers.show("eprtr");app.framePoint(...f.geometry.coordinates,14);}}
    };
  }
  const planning=root.PLOTS_PLANNING;
  if(planning?.loadInto){const original=planning.loadInto;planning.loadInto=function(point,el){const v=original.apply(this,arguments);attach(point,el?.closest("details"));return v;};}
})(typeof window !== "undefined" ? window : null, function() {
  "use strict";
  const STEP=20, RAD=Math.PI/180, URBAN=new Set(["residential","commercial","industrial","garages","retail","school","university","kindergarten","bus_station"]);
  function validPoint(p){return !!p && p.lon!=null && p.lat!=null && p.lon!=="" && p.lat!=="" && Number.isFinite(+p.lon) && Number.isFinite(+p.lat) && +p.lon>=-180 && +p.lon<=180 && Math.abs(+p.lat)<85;}
  // Priorytet zabezpiecza przed podwójnym liczeniem: woda > budynek > pokrycie zielenią > tereny użytkowania miejskiego.
  function category(layer,f){if(f?.t!==3)return 0;const c=f.p?.class;if(layer==="water")return 4;if(layer==="building")return 3;if(layer==="landcover" && ["wood","grass","wetland"].includes(c))return 2;if(layer==="landuse" && URBAN.has(c))return 1;return 0;}
  function composition(tiles,radius){
    if(!tiles || ![500,1000].includes(radius) || !Object.keys(tiles).length)return null;
    const n=2*radius/STEP, grid=new Uint8Array(n*n), start=-radius+STEP/2;
    // Każdy poligon w MVT może mieć wiele pierścieni z dziurami. Rasteryzacja scanline even-odd.
    // Próbki ograniczamy do rdzenia kafla (bez bufora), więc granice kafli i powtórzone obiekty nie zwiększają powierzchni.
    for(const layer of ["landuse","landcover","building","water"]){
      for(const f of tiles[layer] || []){
        const v=category(layer,f); if(!v || !Array.isArray(f.g))continue;
        const [left,bottom,right,top]=Array.isArray(f.k)?f.k:[-radius,-radius,radius,radius];
        if(![left,bottom,right,top].every(Number.isFinite))continue;
        const rings=f.g.filter(r=>Array.isArray(r) && r.length>=3);if(!rings.length)continue;
        let minY=Infinity,maxY=-Infinity;for(const ring of rings)for(const p of ring){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}
        const first=Math.max(0,Math.ceil((Math.max(minY,bottom)-start)/STEP)), last=Math.min(n-1,Math.ceil((Math.min(maxY,top)-start)/STEP)-1);
        for(let yi=first;yi<=last;yi++){
          const y=start+yi*STEP,xs=[];
          for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
            const a=ring[j],b=ring[i];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
          }
          xs.sort((a,b)=>a-b);
          for(let i=0;i+1<xs.length;i+=2){
            const lo=Math.max(0,Math.ceil((Math.max(left,xs[i])-start)/STEP)),hi=Math.min(n-1,Math.ceil((Math.min(right,xs[i+1])-start)/STEP)-1);
            for(let xi=lo;xi<=hi;xi++){const k=yi*n+xi;if(v>grid[k])grid[k]=v;}
          }
        }
      }
    }
    const counts=[0,0,0,0,0];let samples=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if((start+x*STEP)**2+(start+y*STEP)**2<=radius**2){samples++;counts[grid[y*n+x]]++;}
    if(!samples)return null;
    return {green:counts[2]/samples*100,built:(counts[1]+counts[3])/samples*100,water:counts[4]/samples*100,other:counts[0]/samples*100,radius,samples,step:STEP};
  }
  function distance(a,b){const p=a.lat*RAD,q=b.lat*RAD,t=(+b.lon-a.lon)*RAD;const h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(t/2)**2;return 6371008.8*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));}
  function nearby(features,point,radius){
    if(!Array.isArray(features)||!validPoint(point)||![5000,10000].includes(radius))return null;
    const seen=new Set(),hits=[];for(const feature of features){const xy=feature.geometry?.coordinates,id=feature.properties?.id;if(feature.geometry?.type!=="Point"||!Array.isArray(xy)||!id||seen.has(id)||!validPoint({lon:xy[0],lat:xy[1]}))continue;seen.add(id);const d=distance(point,{lon:xy[0],lat:xy[1]});if(d<=radius)hits.push({feature,d});}
    return hits.sort((a,b)=>a.d-b.d || String(a.feature.properties.id).localeCompare(String(b.feature.properties.id)));
  }
  return {validPoint,composition,category,distance,nearby};
});
