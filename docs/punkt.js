/* Dane o miejscu i kafle warstw prosto od źródeł, bez własnego serwera.
   Kafle: pliki PMTiles w magazynie (PLOTS_CONFIG.KAFLE_URL), robi je mapgen/nowe/kafle (te same zapytania co dawniej server/public_api.py).
   Punkt: adresy GUGiK (UUG), granice gmin GUGiK (ULDK), geologia PIG-PIB; mieszkańcy, lasy, pozwolenia i sieć liczone w przeglądarce z kafli.
   Punkt.api("/api/…") zwraca dane w tym samym kształcie co serwer albo null, gdy pytanie jest tylko dla serwera działek. */
window.Punkt = (function () {
  "use strict";
  const CFG = window.PLOTS_CONFIG || {}, DZ = window.WYDANIE === "dzialki", KAFLE = (CFG.KAFLE_URL || "").replace(/\/$/, ""), E = 4096, OBWOD = 40075016.686;
  const js = (u, ms = 12000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");

  /* ---------- kafle ---------- */
  let prot = false;
  const zrodlo = (n, attribution) => { if (!prot && window.pmtiles) { try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch { /* już dodany */ } prot = true; }
    return { type: n === "egms" ? "raster" : "vector", ...(n === "egms" ? { tileSize: 256 } : {}), url: `pmtiles://${KAFLE}/${n}.pmtiles`, attribution }; };
  const LOKALNE = { zabytki: "data/zabytki/zabytki.pmtiles" }, arch = new Map(), plik = n => { if (!arch.has(n)) arch.set(n, new pmtiles.PMTiles(LOKALNE[n] ? new URL(LOKALNE[n], document.baseURI).href : `${KAFLE}/${n}.pmtiles`)); return arch.get(n); };
  /* czytnik kafla wektorowego (MVT): { warstwa: [{ p, t, g }] }, g to lista linii w jednostkach kafla */
  function mvt(b) {
    let p = 0; const td = new TextDecoder(), dv = new DataView(b.buffer, b.byteOffset, b.byteLength), W = {};
    const vi = () => { let r = 0, s = 1, c; do { c = b[p++]; r += (c & 127) * s; s *= 128; } while (c & 128); return r; }, zz = n => n % 2 ? -(n + 1) / 2 : n / 2;
    const pola = (end, fn) => { while (p < end) { const t = vi(), f = t >> 3, w = t & 7; if (w === 2) { const n = vi(), e = p + n; fn(f, e); p = e; } else if (w === 0) fn(f, vi()); else { const s = p; p += w === 1 ? 8 : 4; fn(f, s); } } };
    pola(b.length, (f, end) => {
      if (f !== 3) return; let name = ""; const F = [], K = [], V = [];
      pola(end, (g, e) => {
        if (g === 1) name = td.decode(b.subarray(p, e)); else if (g === 2) F.push([p, e]); else if (g === 3) K.push(td.decode(b.subarray(p, e)));
        else if (g === 4) { let v = null; pola(e, (h, x) => { v = h === 1 ? td.decode(b.subarray(p, x)) : h === 2 ? dv.getFloat32(x, true) : h === 3 ? dv.getFloat64(x, true) : h === 6 ? zz(x) : h === 7 ? !!x : x; }); V.push(v); }
      });
      W[name] = F.map(([s, e]) => { const o = { p: {}, t: 0, g: [] }; p = s; pola(e, (h, x) => {
        if (h === 3) o.t = x; else if (h === 2) while (p < x) { const k = K[vi()]; o.p[k] = V[vi()]; }
        else if (h === 4) { let cx = 0, cy = 0, L = null; while (p < x) { const c = vi(), op = c & 7, n = c >> 3; if (op === 7) { if (L?.length) L.push([...L[0]]); continue; } for (let i = 0; i < n; i++) { cx += zz(vi()); cy += zz(vi()); if (op === 1) o.g.push(L = []); L.push([cx, cy]); } } }
      }); return o; });
    });
    return W;
  }
  /* "osm": kafle podkładu OpenFreeMap (budynki z wysokością, drogi, pokrycie terenu); adres wydania podaje ich spis */
  let spisOsm = null; const osm = (z, x, y) => (spisOsm ||= js("https://tiles.openfreemap.org/planet").then(j => j.tiles[0]).catch(e => { spisOsm = null; throw e; })).then(u => fetch(u.replace("{z}", z).replace("{x}", x).replace("{y}", y), { signal: AbortSignal.timeout(20000) })).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(data => ({ data }));
  const kaf = new Map();
  function kafel(n, z, x, y) { const k = `${n}/${z}/${x}/${y}`; if (!kaf.has(k)) { if (kaf.size > 160) kaf.delete(kaf.keys().next().value); kaf.set(k, (n === "osm" ? osm(z, x, y) : plik(n).getZxy(z, x, y)).then(r => r?.data ? mvt(new Uint8Array(r.data)) : {}).catch(e => { kaf.delete(k); throw e; })); } return kaf.get(k); }
  /* Obiekty z kafli w promieniu r metrów od miejsca, ze współrzędnymi w metrach od niego. */
  async function okolica(n, z, m, r) {
    const N = 2 ** z, la = m.lat * Math.PI / 180, wx = (m.lon + 180) / 360 * N, wy = (1 - Math.asinh(Math.tan(la)) / Math.PI) / 2 * N, s = OBWOD * Math.cos(la) / N, d = r / s, T = [];
    for (let x = Math.floor(wx - d); x <= Math.floor(wx + d); x++) for (let y = Math.floor(wy - d); y <= Math.floor(wy + d); y++) T.push([x, y]);
    const O = {};
    (await Promise.all(T.map(([x, y]) => kafel(n, z, x, y)))).forEach((W, i) => { const [x, y] = T[i], X = q => (x + q / E - wx) * s, Y = q => (wy - y - q / E) * s;
      for (const l in W) for (const f of W[l]) (O[l] ||= []).push({ p: f.p, t: f.t, g: f.g.map(L => L.map(q => [X(q[0]), Y(q[1])])), k: [X(0), Y(E), X(E), Y(0)] }); });
    return O;
  }
  const naOdc = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx, a[1] + t * dy); };
  const wSrodku = f => { let c = false; for (const L of f.g) for (let i = 1; i < L.length; i++) { const [x1, y1] = L[i - 1], [x2, y2] = L[i]; if (y1 > 0 !== y2 > 0 && 0 < (x2 - x1) * -y1 / (y2 - y1) + x1) c = !c; } return c; };
  const odl = f => { if (f.t === 1) return Math.min(...f.g.flat().map(q => Math.hypot(q[0], q[1]))); if (f.t === 3 && wSrodku(f)) return 0; let d = Infinity; for (const L of f.g) for (let i = 1; i < L.length; i++) d = Math.min(d, naOdc(L[i - 1], L[i])); return d; };
  const najbl = (F, r) => { let o = null; for (const f of F || []) { const d = odl(f); if (d <= r && (!o || d < o.d)) o = { f, d }; } return o; };
  /* pole wielokąta przyciętego do wypukłego obszaru (Sutherland–Hodgman); dziury mają odwrotny kierunek, więc odejmują się same */
  const przytnij = (L, K) => { let P = L.slice(0, -1); for (let i = 0; i < K.length && P.length; i++) { const a = K[i], b = K[(i + 1) % K.length], w = q => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), O = []; P.forEach((q, j) => { const u = P[(j + P.length - 1) % P.length], wu = w(u), wq = w(q); if (wu >= 0 !== wq >= 0) { const t = wu / (wu - wq); O.push([u[0] + t * (q[0] - u[0]), u[1] + t * (q[1] - u[1])]); } if (wq >= 0) O.push(q); }); P = O; } return P; };
  const pole = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

  /* ---------- mieszkańcy: Narodowy Spis Powszechny 2021 ---------- */
  const PL = { lud: 38034012, m: 18387902, k: 19646110, wiek: [3871284, 3828141, 4281744, 6000650, 5782405, 4557596, 5112455, 2947589, 1652148] }, WIEK = [0, 10, 20, 30, 40, 50, 60, 70, 80], NSP = "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe)";
  async function ludnosc(m) {
    const F = (await okolica("spis", 12, m, 3000)).spis || [], r = {};
    for (const R of [500, 1000, 3000]) { const K = Array.from({ length: 64 }, (_, i) => [R * Math.cos(i * Math.PI / 32), R * Math.sin(i * Math.PI / 32)]), S = Array(10).fill(0);
      for (const f of F) { if (!f.p.lud || !f.p.km2) continue; const [a, b, c, d] = f.k, kw = [[a, b], [c, b], [c, d], [a, d]]; let s = 0; for (const L of f.g) { const P = przytnij([...L], kw); if (P.length > 2) s += pole(przytnij([...P, P[0]], K)); } const u = Math.abs(s) / (f.p.km2 * 1e6); if (u > 0) { S[0] += f.p.lud * u; WIEK.forEach((w, i) => S[i + 1] += (f.p["w" + w] || 0) * u); } }
      r[R] = { lud: Math.round(S[0]), wiek: S.slice(1).map(Math.round) }; }
    return { r, polska: PL.wiek, source: NSP };
  }
  async function obwod(m) {
    const f = ((await okolica("spis", 13, m, 1)).spis || []).find(wSrodku); if (!f) return { obwod: null };
    const p = f.p, g = (await js("data/spis-gminy.json").catch(() => ({})))[p.t] || [0, 0, 0];
    return { obwod: { id: p.id, teryt: p.t, nr: p.nr, lud: p.lud, m: p.m, k: p.k, km2: p.km2, gestosc: p.gest, p_poprod: +p.p_senior, p_przedprod: +p.p_dzieci, gr: p.gr, gn: p.gn, pg: p.pg, ps: p.ps, pd: p.pd, wiek: WIEK.map(w => p["w" + w]) }, gmina: { lud: g[0], m: g[1], k: g[2], n: p.gn }, polska: PL, source: NSP };
  }

  /* ---------- wiatrak w punkcie: warstwa obszarów i siatka powodów z planera energii ---------- */
  async function siatka(m) {
    const n = 1024 * 256, X = Math.floor((m.lon + 180) / 360 * n), Y = Math.floor((1 - Math.asinh(Math.tan(m.lat * Math.PI / 180)) / Math.PI) / 2 * n);
    const r = await fetch(`data/biogaz/kafle/${X >> 8}-${Y >> 8}.webp?v=3`); if (!r.ok) return null; const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(b, -(X & 255), -(Y & 255)); return x.getImageData(0, 0, 1, 1).data;
  }
  async function wiatrak(m, oze) {
    const c = (oze.wiatr || []).find(wSrodku)?.p.c, s = await siatka(m).catch(() => null); if (!s && !c) return null;
    const ochk = !!(s && s[2] & 64); if (c === 1) return { ustawa: [], wytyczne: [], ochk }; if (c === 2) return { ustawa: [], wytyczne: ["blisko"], ochk };
    const u = [], w = []; if ((s[0] & 7) < 5) u.push("bud700"); if (s[0] & 8) u.push("chron"); if (s[2] & 1) u.push("nn"); if (s[2] & 2) w.push("las"); else if (s[2] & 4) w.push("pgl100"); if (s[2] & 8) w.push("rzeka"); if (s[2] & 16) w.push("potok"); if (s[2] & 32) w.push("woda");
    if (!u.length && !w.length) w.push("skraj"); return { ustawa: u, wytyczne: w, ochk };
  }
  async function energia(m) {
    const e = {}, [a, b, oze] = await Promise.all([okolica("energia", 12, m, 5000), okolica("energia", 9, m, 40000), okolica("oze", 13, m, 1).catch(() => ({}))]), M = o => ({ m: Math.round(o.d) });
    const gpz = najbl(a.gpz, 5000) || najbl(b.gpz, 40000); if (gpz) e.gpz = { n: (gpz.f.p.n || "").replace(/^[ ,]+|[ ,]+$/g, ""), ...M(gpz) };
    for (const [k, t] of [["kv110", v => v >= 100 && v <= 150], ["kv220", v => v >= 220]]) { const F = L => (L || []).filter(f => t(f.p.kv)), o = najbl(F(a.wn), 5000) || najbl(F(b.wn), 40000); if (o) e[k] = { kv: o.f.p.kv, ...M(o) }; }
    const sn = najbl(a.sn, 5000), lad = najbl(a.ladowanie, 5000) || najbl(b.ladowanie, 40000); if (sn) e.sn = M(sn); if (lad) e.lad = M(lad);
    const z = (oze.pog || []).find(wSrodku)?.p; if (z) e.pog_oze = { ozn: z.o, strefa: z.n, status: z.u ? "uchwalony" : "projekt", gmina: z.gm, pv: z.pv, biogaz: z.bio, wiatr: z.wi };
    const w = await wiatrak(m, oze); if (w) e.wiatr = w; return e;
  }

  /* ---------- teren i otoczenie ---------- */
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services";
  const pig = (usl, m, warstwy, tol = 0) => js(`${PIG}/${usl}/MapServer/identify?` + new URLSearchParams({ geometry: `${m.lon},${m.lat}`, geometryType: "esriGeometryPoint", sr: 4326, layers: "all:" + warstwy, tolerance: tol, mapExtent: `${m.lon - .01},${m.lat - .01},${m.lon + .01},${m.lat + .01}`, imageDisplay: "400,400,96", returnGeometry: "false", f: "json" }), 7000).then(j => j.results || []).catch(() => []);
  const egms = m => { const x = m.lon * 20037508.34 / 180, y = Math.log(Math.tan((90 + m.lat) * Math.PI / 360)) * 6378137; return js(`${PIG}/geozagrozenia/egms_2016_2020_pion_interpol/ImageServer/identify?` + new URLSearchParams({ geometry: JSON.stringify({ x, y, spatialReference: { wkid: 3857 } }), geometryType: "esriGeometryPoint", sr: 3857, returnGeometry: "false", f: "json" }), 7000).then(j => { const v = parseFloat(j.value); return Number.isFinite(v) ? v : null; }).catch(() => null); };
  async function ruch(m) {
    const k = Math.cos(m.lat * Math.PI / 180) * 111320, G = await js("data/gpr2025.geojson"); let o = null;
    for (const f of G.features) for (const L of f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (Math.min(a[1], b[1]) > m.lat + .02 || Math.max(a[1], b[1]) < m.lat - .02) continue; const q = c => [(c[0] - m.lon) * k, (c[1] - m.lat) * 111200], d = naOdc(q(a), q(b)); if (d <= 1500 && (!o || d < o.m)) o = { m: d, p: f.properties }; }
    return o && { droga: o.p.d, odcinek: o.p.n, sdrr: o.p.s, m: Math.round(o.m), rok: 2025 };
  }
  /* Lokalne uzupełnienia RWDZ + EGiB są ładowane dopiero w okolicy miasta. */
  const GUNB_LOCAL = Object.freeze([
    {key:"tychy",label:"Tychy",teryt:"2477011",bbox:[18.9,50.06,19.12,50.19]},
    {key:"katowice",label:"Katowice",teryt:"2469011",bbox:[18.88,50.13,19.13,50.31]}
  ].map(c=>Object.freeze({...c,bbox:Object.freeze(c.bbox)}))), GUNB_LOCAL_VERSION = "20261229";
  const gunbPending = new Map();
  function gunbLocalNear(lon,lat,margin=.015) { return GUNB_LOCAL.filter(c=>Number.isFinite(lon)&&Number.isFinite(lat)&&
    lon>=c.bbox[0]-margin&&lon<=c.bbox[2]+margin&&lat>=c.bbox[1]-margin&&lat<=c.bbox[3]+margin); }
  const gunbTychyNear=(lon,lat,margin=.015)=>gunbLocalNear(lon,lat,margin).some(c=>c.key==="tychy");
  function gunbLocal(key) {
    const c=GUNB_LOCAL.find(x=>x.key===key); if(!c) return Promise.reject(Error("Nieznane uzupełnienie GUNB"));
    if(!gunbPending.has(key)) gunbPending.set(key,js("data/gunb/"+key+".json?v="+GUNB_LOCAL_VERSION).then(async meta=>{
      if(meta.teryt!==c.teryt||meta.version!==1||!Array.isArray(meta.files)||!meta.files.length||
        !meta.files.every(n=>new RegExp("^"+key+"-[0-9]{2}\\.json$").test(n))) throw Error("Nieprawidłowy indeks GUNB "+c.label);
      // Small batches limit parallel requests on phones.
      const parcels=[]; for(let i=0;i<meta.files.length;i+=4) parcels.push(...(await Promise.all(meta.files.slice(i,i+4).map(n=>js("data/gunb/"+n+"?v="+GUNB_LOCAL_VERSION)))).flat());
      if(parcels.length!==meta.counts.zlokalizowane_dzialki) throw Error("Niepełne uzupełnienie GUNB "+c.label);
      return {meta,parcels};
    }).catch(e=>{gunbPending.delete(key);throw e;}));
    return gunbPending.get(key);
  }
  const gunbTychy=()=>gunbLocal("tychy");
  function gunbLocalFeatures(dataset) {
    return { type: "FeatureCollection", features: dataset.parcels.flatMap(([pid, xy, geometry, records]) => {
      const latest=records[0], properties={pid,kat:latest[2],typ:latest[1]==="Z"?"zgłoszenie":"wniosek / decyzja",data:latest[3],n:records.length};
      return [{type:"Feature",geometry,properties},{type:"Feature",geometry:{type:"Point",coordinates:xy},properties}];
    }) };
  }
  const gunbTychyFeatures=gunbLocalFeatures;
  function gunbDokumenty(national, local, m, prog) {
    const byl = new Set(), R = +prog.slice(0,4);
    // Stare kafle mogą mieć tylko rok. Przy granicznym roku bez dnia nie zaliczamy
    // wpisu do rolling 3-letniego okna; nie udajemy daty dziennej.
    const raw = (national?.gunb || []).map(f => ({ typ: f.p.typ, kat: f.p.kat, zam: f.p.zam, opis: f.p.opis,
      data: String(f.p.data || "").match(/^\d{4}-\d{2}-\d{2}(?=$|T| )/)?.[0] || null,
      rok: Number(f.p.rok) || null, d: odl(f), xy: f.g?.[0]?.[0] }));
    for (const dataset of (Array.isArray(local)?local:[local]).filter(Boolean)) {
      const source=GUNB_LOCAL.find(c=>c.teryt===dataset.meta?.teryt)?.key || "tychy";
      const kx = Math.cos(m.lat * Math.PI / 180) * 111320;
      for (const [pid,[x,y],, records] of dataset.parcels) {
        const d = Math.hypot((x-m.lon)*kx,(y-m.lat)*111200);
        if (d > 500) continue;
        for (const [id,kind,kat,data,dateKind] of records) raw.push({ id, pid, typ: kind === "Z" ? "zgłoszenie" : "wniosek / decyzja", kat,
          data, rok: +data.slice(0,4), dateKind, source, d });
      }
    }
    return raw.filter(p => {
      if (!Number.isFinite(p.d) || p.d > 500 || (p.data ? p.data < prog : !(p.rok > R && p.rok <= new Date().getFullYear()))) return false;
      if (p.source) { const k = [p.id,p.pid].join("|"); return !byl.has(k) && byl.add(k); }
      if (!p.xy || p.xy.length !== 2) return true;
      const k = JSON.stringify([p.typ,p.kat,p.zam,p.opis,p.data,p.rok,...p.xy.map(Math.round)]); return !byl.has(k) && byl.add(k);
    }).sort((a,b) => (b.data || String(b.rok)).localeCompare(a.data || String(a.rok)) || a.d-b.d);
  }
  async function teren(m) {
    const localCities=gunbLocalNear(m.lon,m.lat);
    const cicho = p => p.catch(() => null), [las, gunbNational, gunbLocalData, en, ro, midas, osu, geo, ruchTerenu] = await Promise.all([cicho(okolica("lasy", 13, m, 3000)), cicho(okolica("gunb", 13, m, 500)), Promise.all(localCities.map(c=>cicho(gunbLocal(c.key)))), cicho(energia(m)), cicho(ruch(m)), pig("midas", m, "0,2"), pig("geozagrozenia/sopo_obszary", m, "14,12", 2), pig("geotermia/mpgn", m, "7"), egms(m)]), t = { egms: ruchTerenu };
    const L = najbl(las?.lasy, 3000); if (L) { const p = L.f.p; if (!L.d) t.las = { gatunek: p.gat, wiek: p.wiek == null ? null : String(p.wiek), funkcja: p.fun, nadlesnictwo: p.nadl }; t.las_najblizszy = { gatunek: p.gat, wiek: p.wiek, m: Math.round(L.d) }; }
    const od = new Date(); od.setFullYear(od.getFullYear() - 3); const prog = od.toISOString().slice(0, 10);
    const gunb = gunbNational != null || gunbLocalData.some(Boolean) ? {} : null;
    const docs = gunbDokumenty(gunbNational, gunbLocalData, m, prog);
    t.pozwolenia = gunb == null ? null : docs.slice(0,60).map(({xy,d,...p}) => ({...p,m:Math.round(d)}));
    t.pozwolenia_ogolem = gunb == null ? null : docs.length;
    t.gunb_kraj_dostepny = gunbNational != null;
    t.gunb_uzupelnienia=localCities.map((c,i)=> {
      const d=gunbLocalData[i]?.meta, counts=d?.counts;
      return {key:c.key,label:c.label,dostepne:!!d,...(d?{snapshot:d.snapshot,dzialki:counts.zlokalizowane_dzialki,
        rekordy:counts.zlokalizowane_sprawa_dzialka,bezLokalizacji:counts.wiersze_okres-counts.zlokalizowane_sprawa_dzialka-(counts.duplikat_sprawa_dzialka||0)}:{})};
    });
    const A = r => r.attributes || {}, z = (o, re) => { const k = Object.keys(o).find(q => re.test(q)); return k && o[k] !== "Null" ? o[k] : ""; };
    t.zloza = midas.filter(r => r.layerId === 0).slice(0, 3).map(r => ({ nazwa: z(A(r), /^Nazwa złoża/i), kopalina: z(A(r), /^Kopalina/i) }));
    t.tereny_gornicze = midas.filter(r => r.layerId === 2).slice(0, 3).map(r => ({ nazwa: z(A(r), /^Nazwa.*(teren|TG)/i) || z(A(r), /^Nazwa/i), kopalina: z(A(r), /kopalin/i) }));
    t.osuwiska = osu.slice(0, 3).map(r => ({ warstwa: r.layerName, aktywnosc: A(r)["Stopień aktywności"] }));
    t.geotermia = geo.slice(0, 1).map(r => Object.fromEntries(Object.entries(A(r)).filter(([k]) => !/^(OBJECTID|SHAPE)/i.test(k))));
    if (ro) t.ruch = ro; if (en) t.energia = en; return t;
  }

  /* ---------- adresy: usługa GUGiK, która rozumie „miejscowość, ulica numer” ---------- */
  const UUG = "https://services.gugik.gov.pl/uug/?srid=4326&request=", NR = /^\d+[a-z]?(?:\/\d+[a-z]?)?$/i;
  const uug = a => js(UUG + "GetAddress&address=" + encodeURIComponent(a), 9000).then(j => Object.values(j.results || {}).map(v => ({ ...v, typ: j.type }))).catch(() => []);
  const zUug = v => { const j = String(v.jednostka || "").replace(/^\{|\}$/g, "").split(",").map(s => s.replace(/^"|"$/g, "")); return { ulica: (v.street || "").replace(/^ulica /i, "").replace(/^aleja /i, "al. "), numer: v.number || "", miejscowosc: v.city || "", kod: v.code || "", ...(j[0] === "Polska" ? { wojewodztwo: j[1], powiat: j[2], gmina: j[3] } : {}), lon: +v.x, lat: +v.y, typ: v.typ, acc: +v.accuracy || 0 }; };
  function warianty(q) {
    const s = q.replace(/\b\d{2}-\d{3}\b/g, " ").replace(/(^|[\s,])(ul|al|pl|os)\.?\s+/gi, "$1").replace(/\s+/g, " ").trim(), C = s.split(",").map(x => x.trim()).filter(Boolean), W = [];
    if (C.length > 1) { const [a, b] = [C[0], C[C.length - 1]]; W.push(`${b}, ${a}`, `${a}, ${b}`); if (!/\d/.test(b)) W.push(`${b} ${a.split(" ").pop()}`); }
    else { const t = s.split(" "), i = t.findLastIndex(x => NR.test(x)), n = t.length;
      if (i > 0 && i < n - 1) W.push(`${t.slice(i + 1).join(" ")}, ${t.slice(0, i + 1).join(" ")}`);
      if (i === n - 1 && n > 1) { W.push(s); for (let k = 1; k < Math.min(4, n - 1); k++) W.push(`${t.slice(0, k).join(" ")}, ${t.slice(k).join(" ")}`); if (n > 2) W.push(`${t[n - 2]}, ${t.slice(0, n - 2).join(" ")} ${t[i]}`); }
      else { W.push(s); if (n > 1) W.push(`${t[0]}, ${t.slice(1).join(" ")}`, `${t[n - 1]}, ${t.slice(0, -1).join(" ")}`); if (n > 2) W.push(`${t.slice(0, 2).join(" ")}, ${t.slice(2).join(" ")}`); } }
    return [...new Set(W)].slice(0, 6);
  }
  async function adres(q) {
    const slowa = fold(q).replace(/\b\d{2}-\d{3}\b/g, " ").split(/[\s,.-]+/).filter(x => x && !/^(ul|al|pl|os|ulica|aleja|plac|osiedle|gm|gmina)$/.test(x)), nr = slowa.filter(x => NR.test(x)).pop(), S = slowa.filter(x => x !== nr);
    const R = (await Promise.all(warianty(q).map(uug))).flat().map(zUug).filter(r => Number.isFinite(r.lon)), byl = new Set();
    const ocena = r => { const w = fold([r.miejscowosc, r.ulica, r.gmina, r.powiat].join(" ")).split(/[^a-z0-9]+/), t = S.filter(x => w.some(y => y.startsWith(x) || (x.length > 5 && y.startsWith(x.slice(0, -2))))).length; return t === S.length ? 10 + (nr && fold(r.numer) === nr ? 5 : 0) + (fold(r.miejscowosc) === S.join(" ") ? 2 : 0) + r.acc : -1; };
    const W = R.map(r => [ocena(r), r]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]).filter(r => { const k = [r.miejscowosc, r.ulica, r.numer, r.lon.toFixed(3)].join(); return !byl.has(k) && byl.add(k); }).slice(0, 12);
    if (!W.length && nr && S.length) { const b = await adres(S.join(" ")); if (b.wyniki.length) return b; } // nie ma takiego numeru: sama ulica albo miejscowość
    return { wyniki: W.length ? W : (await photon(q).catch(() => [])).filter(r => ocena(r) > 0) };
  }
  /* zapas: Photon (OpenStreetMap), gdy GUGiK nie zna takiego zapisu */
  const photon = q => js("https://photon.komoot.io/api/?limit=5&bbox=14.07,49,24.15,54.84&q=" + encodeURIComponent(q), 6000).then(j => (j.features || []).filter(f => f.properties.countrycode === "PL").map(f => { const p = f.properties; return { ulica: p.street || (p.osm_key === "highway" ? p.name : "") || "", numer: p.housenumber || "", miejscowosc: p.city || p.village || (p.osm_key === "place" ? p.name : "") || p.name || "", kod: p.postcode || "", gmina: "", powiat: "", lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], acc: 0 }; }));
  async function adresPunkt(m) {
    const v = Object.values((await js(`${UUG}GetAddressReverse&location=POINT(${m.lon.toFixed(7)}%20${m.lat.toFixed(7)})`, 8000)).results || {})[0]; if (!v) return { address: null };
    const r = zUug(v); return { ...r, m: Math.round(+v.distance || 0), address: `${r.ulica || r.miejscowosc} ${r.numer}, ${r.miejscowosc}` };
  }
  const miejsce = async nazwy => { const R = (await Promise.all(nazwy.slice(0, 5).map(n => uug(n)))).flat().filter(v => v.typ === "city"), byl = new Set(); return { wyniki: R.map(zUug).filter(r => { const k = r.miejscowosc + r.lon.toFixed(2); return Number.isFinite(r.lon) && !byl.has(k) && byl.add(k); }).map(r => ({ nazwa: r.miejscowosc, rodzaj: "", gmina: r.gmina, powiat: r.powiat, wojewodztwo: r.wojewodztwo, lon: r.lon, lat: r.lat })) }; };

  /* ---------- gmina ---------- */
  async function granice(id) {
    const t = (await fetch(`https://uldk.gugik.gov.pl/?request=GetCommuneById&id=${id.slice(0, 6)}_${id[6]}&result=geom_wkt&srid=4326`, { signal: AbortSignal.timeout(15000) }).then(r => r.text())).trim(), w = t.split("\n")[1] || ""; if (t[0] !== "0" || !/POLYGON/.test(w)) throw Error("Brak granic");
    const P = (/MULTI/.test(w) ? w.slice(w.indexOf("(((") + 1, w.lastIndexOf(")")) : w.slice(w.indexOf("(("))).split(")),((").map(p => p.replace(/^\(+|\)+$/g, "").split("),(").map(r => r.split(",").map(c => c.trim().split(" ").map(Number)))), A = P.flat(2), x = A.map(c => c[0]), y = A.map(c => c[1]), mm = (a, f) => a.reduce((p, q) => f(p, q));
    return { type: "FeatureCollection", municipality: id, simplified: false, bbox: [mm(x, Math.min), mm(y, Math.min), mm(x, Math.max), mm(y, Math.max)], features: [{ type: "Feature", properties: { id, kind: "gmina" }, geometry: { type: "MultiPolygon", coordinates: P } }] };
  }
  let spisStr = null;
  async function struktura(t) { const a = plik("struktura"); spisStr ||= a.getMetadata().then(m => new Map(m.gminy.map((k, i) => [k, i]))).catch(e => { spisStr = null; throw e; }); const i = (await spisStr).get(t); if (i == null) throw Error("Brak gminy " + t); const r = await a.getZxy(6, i % 64, Math.floor(i / 64)); return JSON.parse(new TextDecoder().decode(r.data)); }

  function api(path) {
    const u = new URL(path, "https://x"), q = u.searchParams, m = { lon: +q.get("lon"), lat: +q.get("lat") }, k = u.pathname.replace("/api/", "");
    if (k === "teren") return teren(m); if (k === "ludnosc") return ludnosc(m); if (k === "obwod") return obwod(m); if (k.startsWith("struktura/")) return struktura(k.slice(10));
    if (k === "gmina-punkt") return window.MunicipalityContext.ready().then(() => ({ id: window.MunicipalityContext.local(m.lon, m.lat) || null }));
    if (DZ) return null;
    if (k === "adres") return adres(q.get("q") || ""); if (k === "adres-punkt") return adresPunkt(m); if (k === "miejsce") return miejsce(q.getAll("q")); if (k === "gmina-granice") return granice(q.get("id"));
    return Promise.reject(Error("Tych danych nie ma w tym wydaniu atlasu."));
  }
  return { api, granice, zrodlo, struktura, okolica, ludnosc, energia, egms, ruch, adres, adresPunkt, gunbTychy, gunbTychyNear, gunbTychyFeatures, gunbLocal, gunbLocalNear, gunbLocalFeatures, gunbLocalCities:GUNB_LOCAL, dzialki: DZ, test: { mvt, warianty, przytnij, pole, odl, gunbDokumenty } };
})();
