/* GUGiK StandardResolution WMTS: source frames are candidates, not pixel provenance. */
(function (root) {
  "use strict";
  const O = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO";
  const HALF = 20037508.342789244, SIZE = 256, CACHE_MS = 15 * 60 * 1000;
  const cache = new Map();
  function tile(point, zoom = point?.z) {
    const {lng, lat} = point || {};
    const z = Math.floor(zoom);
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng >= 180 || Math.abs(lat) >= 85 || !Number.isFinite(z) || z < 12 || z > 22) return null;
    const n = 2 ** z, x = (lng + 180) / 360 * n;
    const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n;
    return {z, col: Math.floor(x), row: Math.floor(y), i: Math.floor((x % 1) * SIZE), j: Math.floor((y % 1) * SIZE)};
  }
  function wmts(t, info) {
    const q = new URLSearchParams({SERVICE:"WMTS", REQUEST:info ? "GetFeatureInfo" : "GetTile", VERSION:"1.0.0", LAYER:"ORTOFOTOMAPA", STYLE:"default", FORMAT:"image/jpeg", TILEMATRIXSET:"EPSG:3857", TILEMATRIX:`EPSG:3857:${t.z}`, TILEROW:t.row, TILECOL:t.col});
    if (info) for (const [k,v] of Object.entries({I:t.i,J:t.j,INFOFORMAT:"text/html"})) q.set(k,v);
    return `${O}/WMTS/StandardResolution?${q}`;
  }
  function archive(t, year) {
    const span = HALF * 2 / (2 ** t.z);
    const left = -HALF + t.col * span, top = HALF - t.row * span;
    const q = new URLSearchParams({SERVICE:"WMS", REQUEST:"GetMap", VERSION:"1.1.1", LAYERS:"Raster", STYLES:"", SRS:"EPSG:3857", BBOX:[left, top-span, left+span, top].join(","), WIDTH:SIZE, HEIGHT:SIZE, FORMAT:"image/png", TRANSPARENT:"TRUE", TIME:`${year}-01-01/${year}-12-31`});
    return `${O}/WMS/StandardResolutionTime?${q}`;
  }
  const parseDates = html => {
    const found = new Set(), now = new Date().getUTCFullYear();
    for (const block of html.matchAll(/<h3\b[^>]*>\s*warstwa:\s*<b>\s*Ramki\s*<\/b>\s*<\/h3>\s*<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
      const row = Object.fromEntries([...block[1].matchAll(/<th>\s*([^<>]+?)\s*<\/th>\s*<td>\s*([^<>]*?)\s*<\/td>/gi)].map(m=>[m[1],m[2]]));
      const y = Number(row.Rok), s = row["Aktualność"], date = /^\d{4}-\d{2}-\d{2}$/.test(s||"") ? new Date(s) : null;
      if (row["Godło"] && /^(TAK|1)$/i.test(row["Czy wypełniony"]||"") && Number.isInteger(y) && y>=1900 && y<=now &&
          date && !Number.isNaN(+date) && date.toISOString().slice(0,10) === s && date.getUTCFullYear() === y) found.add(s);
    }
    return [...found].sort();
  };
  const uniqueYears = dates => [...new Set(dates.map(d=>Number(d.slice(0,4))))];
  const parseYears = html => uniqueYears(parseDates(html));
  async function response(url, signal) {
    const timeout = AbortSignal.timeout(6000);
    const r = await fetch(url,{signal:signal ? AbortSignal.any([signal,timeout]) : timeout});
    if (!r.ok) throw new Error(`GUGiK HTTP ${r.status}`);
    return r;
  }
  async function sourceDates(t, signal) {
    const url = wmts(t,true), old = cache.get(url);
    if (old && old.until > Date.now()) return old.dates.slice();
    const result = parseDates(await (await response(url,signal)).text());
    if(cache.size >= 96) cache.delete(cache.keys().next().value);
    cache.set(url,{dates:result, until:Date.now()+CACHE_MS});
    return result.slice();
  }
  const sourceYears = async (t,signal) => uniqueYears(await sourceDates(t,signal));
  async function dates(point, zoom, {signal} = {}) {
    const t=tile(point, zoom);
    if (!t) return [];
    try { return await sourceDates(t,signal); } catch { return []; }
  }
  async function years(point, zoom, {signal} = {}) {
    const t = tile(point, zoom);
    if (!t) return [];
    try { return await sourceYears(t,signal); } catch { return []; }
  }
  async function pixels(url, signal) {
    const r = await response(url,signal);
    if (!/^image\//i.test(r.headers.get("content-type")||"")) throw new Error("GUGiK did not return an image");
    const bitmap = await createImageBitmap(await r.blob()), canvas = document.createElement("canvas");
    try {
      if (bitmap.width !== SIZE || bitmap.height !== SIZE) throw new Error("Unexpected tile size");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d",{willReadFrequently:true});
      ctx.drawImage(bitmap,0,0);
      const data = ctx.getImageData(0,0,SIZE,SIZE).data;
      // Przy awarii usługa oddaje HTTP 200 i czysto biały obraz: to brak zdjęcia, nie zdjęcie.
      let white = true; for (let k=0; k<data.length && white; k+=68) white = data[k+3]>=250 && data[k]>=253 && data[k+1]>=253 && data[k+2]>=253;
      if (white) throw new Error("GUGiK returned a blank image");
      return data;
    } finally { bitmap.close(); }
  }
  function patch(data,t) {
    const values=[]; let opaque=0;
    for(let y=Math.max(0,t.j-15);y<=Math.min(255,t.j+15);y++){
      for(let x=Math.max(0,t.i-15);x<=Math.min(255,t.i+15);x++){
        const k=(y*SIZE+x)*4;
        if(data[k+3]>=250) opaque++;
        values.push((data[k]*3+data[k+1]*6+data[k+2])/10);
      }
    }
    const avg=values.reduce((a,b)=>a+b,0)/values.length;
    return {values, covered:opaque===values.length && data[(t.j*SIZE+t.i)*4+3]>=250, sd:Math.sqrt(values.reduce((a,b)=>a+(b-avg)**2,0)/values.length)};
  }
  function difference(a,b) {
    return a.values.reduce((total,x,i)=>total+Math.abs(x-b.values[i]),0)/a.values.length;
  }
  const result = (status, year=null, years=[])=>({status,year,years});
  async function getArchive(point, year, {signal}={}) {
    const t=tile(point);
    if(!t || !Number.isInteger(year) || year<1900 || year>new Date().getUTCFullYear()) return result("unavailable");
    try {
      const candidates = await sourceYears(t,signal);
      if(!candidates.includes(year)) return result("unavailable",null,candidates);
      const data = await pixels(archive(t,year),signal);
      if(data[(t.j*SIZE+t.i)*4+3]<250) return result("no-coverage",null,candidates);
      // A dated request can alias another year, so coverage is not pixel provenance.
      return result("coverage",null,candidates);
    } catch { return result("unavailable"); }
  }
  function matchStatus(scores) {
    const ranked = [...scores].sort((a,b)=>a.error-b.error);
    if (!ranked.length) return "ambiguous";
    if(ranked[0].error<=2.25 && (!ranked[1] || ranked[1].error>Math.max(4.5,ranked[0].error*2.5))) return "confirmed";
    if(ranked.length>=2 && ranked[0].error<=3.5 && ranked[1].error>=10 && ranked.every(x=>Number.isFinite(x.error))) return "probable";
    return "ambiguous";
  }
  // Przy gęstej historii porównujemy pięć najnowszych i najstarszy arkusz
  // jako kontrolę. To może dać tylko prawdopodobny rocznik, nie dowód.
  const budgetYears = years => years.length<=6 ? years : [years[0],...years.slice(-5)];
  async function getCurrent(point,{signal}={}) {
    const t=tile(point);
    if(!t) return result("unavailable");
    let candidates=[];
    try {
      candidates=await sourceYears(t,signal);
      // Do not infer the rendered year merely from sheet overlap; cap WMS work.
      if(!candidates.length) return result("unavailable",null,candidates);
      const sample=budgetYears(candidates);
      const current=patch(await pixels(wmts(t,false),signal),t);
      if(!current.covered || current.sd<12) return result("ambiguous",null,candidates);
      const scores=[];
      for(let i=0;i<sample.length;i+=2){
        scores.push(...await Promise.all(sample.slice(i,i+2).map(async year=>{
          const p=patch(await pixels(archive(t,year),signal),t);
          return {year,error:p.covered && p.sd>=12 ? difference(current,p) : Infinity};
        })));
      }
      scores.sort((a,b)=>a.error-b.error);
      // Compare all budgeted dated candidates. Similar or indeterminate imagery is ambiguous.
      let status = matchStatus(scores);
      if(sample.length<candidates.length || sample.length===1){
        // Niepełna próba nie wystarcza do potwierdzenia. Wymagamy wyraźnie
        // odróżnialnego najlepszego obrazu od drugiego w gęstych archiwach.
        status = scores.length>=2 && scores[0].error<=3.5 && scores[1].error>=10 && scores.every(x=>Number.isFinite(x.error)) ? "probable" :
          scores.length===1 && scores[0].error<=2.25 ? "probable" : "ambiguous";
      }
      return result(status,status === "ambiguous" ? null : scores[0].year,candidates);
    } catch { return result("unavailable",null,candidates); }
  }
  const api=Object.freeze({years,dates,getCurrent,getArchive,parseYears,parseDates,matchStatus,budgetYears,tile,wmts,archive});
  if(typeof module==="object" && module.exports) module.exports=api;
  else root.PLOTS_ORTOFOTO_ROCZNIK=api;
})(typeof window==="object" ? window : globalThis);
