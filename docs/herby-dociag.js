/* Witraż herbów: gminy, których obrazka nie ma jeszcze w kaflach, dostają herb prosto z Wikimedia Commons (tak jak profil gminy).
   Wczytujemy tylko herby widoczne na ekranie, po dwa naraz. Dane: data/herby/czeka.json, [teryt, lon, lat, połowa wysokości tarczy przy z9, plik]. */
window.HERBY_DOCIAG = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, C = "https://upload.wikimedia.org/wikipedia/commons/", H = 120, ID = "x-herby-cz";
  let F = null, on = false, robi = 0; const stan = new Map(), obrazy = new Map(), kolejka = [];
  const adresy = f => { const n = f.split("/").pop(); return [`${C}thumb/${f}/120px-${n}${/\.svg$/i.test(n) ? ".png" : /\.tiff?$/i.test(n) ? ".jpg" : ""}`, C + f]; };
  function obraz(u) { return new Promise((ok, zle) => { const im = new Image(); im.crossOrigin = "anonymous"; im.decoding = "async"; im.onload = () => ok(im); im.onerror = zle; im.src = u; }); }
  /* Białe tło od brzegów znika, tarcza dostaje ciemną obwódkę jak reszta witraża. */
  function tarcza(im) {
    const w = Math.max(8, Math.round(H * im.naturalWidth / im.naturalHeight)), c = document.createElement("canvas"); c.width = w; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, w, H);
    const d = g.getImageData(0, 0, w, H), p = d.data, rog = [0, w - 1, (H - 1) * w, H * w - 1];
    if (rog.some(i => p[i * 4 + 3] > 200 && Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 235)) { const byl = new Uint8Array(w * H), S = []; for (let x = 0; x < w; x++) S.push(x, (H - 1) * w + x); for (let y = 0; y < H; y++) S.push(y * w, y * w + w - 1);
      while (S.length) { const i = S.pop(); if (byl[i]) continue; byl[i] = 1; if (p[i * 4 + 3] > 200 && Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) <= 235) continue; p[i * 4 + 3] = 0; const x = i % w; if (x) S.push(i - 1); if (x < w - 1) S.push(i + 1); if (i >= w) S.push(i - w); if (i < (H - 1) * w) S.push(i + w); } g.putImageData(d, 0, 0); }
    const o = document.createElement("canvas"); o.width = w + 8; o.height = H + 8; const q = o.getContext("2d", { willReadFrequently: true }); q.shadowColor = "rgba(30,24,18,.85)"; q.shadowBlur = 4; q.drawImage(c, 4, 4); q.shadowBlur = 0; q.drawImage(c, 4, 4); return q.getImageData(0, 0, o.width, o.height);
  }
  const dane = () => ({ type: "FeatureCollection", features: F.filter(f => obrazy.has(f[0])).map(f => ({ type: "Feature", properties: { k: f[0], s: 2 * f[3] / H }, geometry: { type: "Point", coordinates: [f[1], f[2]] } })) });
  function rysuj() {
    if (!on || !F || !map.getLayer("x-herby")) return;
    for (const [k, d] of obrazy) if (!map.hasImage(ID + k)) map.addImage(ID + k, d);
    if (map.getSource(ID)) map.getSource(ID).setData(dane()); else map.addSource(ID, { type: "geojson", data: dane() });
    if (!map.getLayer(ID)) { const L = map.getStyle().layers, i = L.findIndex(l => l.id === "x-herby");
      map.addLayer({ id: ID, type: "symbol", source: ID, layout: { "icon-image": ["concat", ID, ["get", "k"]], "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-size": ["interpolate", ["exponential", 2], ["zoom"], 4, ["*", ["get", "s"], 1 / 32], 15, ["*", ["get", "s"], 64]] }, paint: { "icon-opacity": ["interpolate", ["linear"], ["zoom"], 11, 1, 13.5, .35] } }, L[i + 1]?.id); }
  }
  let t = 0; const pozniej = () => { clearTimeout(t); t = setTimeout(rysuj, 250); };
  async function dalej() {
    if (!on || robi >= 2 || !kolejka.length) return; const f = kolejka.shift(); robi++;
    try { const [a, b] = adresy(f[4]); obrazy.set(f[0], tarcza(await obraz(a).catch(() => obraz(b)))); stan.set(f[0], 1); pozniej(); } catch { stan.set(f[0], (stan.get(f[0]) || 0) - 1); }
    robi--; dalej();
  }
  function widoczne() {
    if (!on || !F) return; const b = map.getBounds(), c = map.getCenter();
    kolejka.length = 0; kolejka.push(...F.filter(f => !obrazy.has(f[0]) && (stan.get(f[0]) || 0) > -2 && b.contains([f[1], f[2]])).sort((p, q) => Math.hypot(p[1] - c.lng, p[2] - c.lat) - Math.hypot(q[1] - c.lng, q[2] - c.lat)));
    dalej(); dalej();
  }
  async function toggle(v) {
    on = v; if (map.getLayer(ID)) map.setLayoutProperty(ID, "visibility", v ? "visible" : "none"); if (!v) { map.off("moveend", widoczne); return; }
    if (!F) try { F = await fetch("data/herby/czeka.json").then(r => r.ok ? r.json() : []); } catch { return; }
    if (!on || !F.length) return; map.off("moveend", widoczne); map.on("moveend", widoczne); rysuj(); widoczne();
  }
  return { toggle, stan: () => ({ on, jest: obrazy.size, zostalo: kolejka.length, wszystkie: F?.length }) };
})();
