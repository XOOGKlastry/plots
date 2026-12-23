/* Cieniowany model terenu GUGiK z usługi WMTS (kafle w układzie PL-1992, EPSG:2180) jako zwykłe źródło mapy: adres „nmt://{z}/{x}/{y}”.
   Każdy kafel 512 px w układzie mapy składamy z kilku kafli GUGiK, dopasowując go po kawałku do siatki mapy. */
(function () {
  "use strict";
  const U = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WMTS/ShadedRelief?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ISOK_Cien&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=EPSG:2180";
  /* wielkość piksela w metrach na kolejnych poziomach usługi */
  const RES = [7559538.928571429, 3779769.4642857146, 1889884.7321428573, 944942.3660714286, 472471.1830357143, 236235.59151785716, 94494.23660714286, 47247.11830357143, 23623.559151785714, 9449.423660714287, 4724.711830357143, 1889.8847321428573, 944.9423660714286].map(d => d * .00028);
  const E0 = 100000, N0 = 850000, S = 512;
  /* stopnie → PL-1992 (metry: na wschód, na północ) */
  function pl1992(lon, lat) {
    const a = 6378137, f = 1 / 298.257222101, e = f * (2 - f), ep = e / (1 - e), p = lat * Math.PI / 180, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), n = a / Math.sqrt(1 - e * s * s), T = t * t, C = ep * c * c, A = (lon - 19) * Math.PI / 180 * c;
    const M = a * ((1 - e / 4 - 3 * e * e / 64 - 5 * e ** 3 / 256) * p - (3 * e / 8 + 3 * e * e / 32 + 45 * e ** 3 / 1024) * Math.sin(2 * p) + (15 * e * e / 256 + 45 * e ** 3 / 1024) * Math.sin(4 * p) - 35 * e ** 3 / 3072 * Math.sin(6 * p));
    return [500000 + .9993 * n * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120),
      -5300000 + .9993 * (M + n * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720))];
  }
  const pamiec = new Map();
  function kafel(z, w, k) {
    const id = `${z}/${w}/${k}`; if (pamiec.has(id)) { const q = pamiec.get(id); pamiec.delete(id); pamiec.set(id, q); return q; }
    const q = fetch(`${U}&TILEMATRIX=EPSG:2180:${z}&TILEROW=${w}&TILECOL=${k}`).then(r => { if (r.status === 404 || r.status === 400) return null; if (!r.ok) throw Error("GUGiK " + r.status); return /^image/.test(r.headers.get("content-type") || "") ? r.blob().then(b => createImageBitmap(b)) : null; }).catch(e => { pamiec.delete(id); throw e; });
    pamiec.set(id, q); while (pamiec.size > 90) pamiec.delete(pamiec.keys().next().value); return q;
  }
  const poziom = (z, lat) => { const m = 40075016.7 * Math.cos(lat * Math.PI / 180) / 2 ** z / S; let i = RES.findIndex(r => r <= m * 1.3); return i < 0 ? RES.length - 1 : i; };
  async function zloz(z, x, y) {
    const n = 2 ** z, lon = u => (x + u) / n * 360 - 180, lat = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI, i = poziom(z, lat(.5)), r = RES[i], K = z < 10 ? 8 : z < 13 ? 4 : 2;
    /* węzły siatki kafla mapy w pikselach poziomu usługi */
    const W = []; for (let b = 0; b <= K; b++) for (let a = 0; a <= K; a++) { const [e, q] = pl1992(lon(a / K), lat(b / K)); W.push([(e - E0) / r, (N0 - q) / r]); }
    const X = W.map(q => q[0]), Y = W.map(q => q[1]), x0 = Math.floor(Math.min(...X) / S), x1 = Math.floor(Math.max(...X) / S), y0 = Math.floor(Math.min(...Y) / S), y1 = Math.floor(Math.max(...Y) / S), T = [];
    for (let w = Math.max(0, y0); w <= y1; w++) for (let k = Math.max(0, x0); k <= x1; k++) T.push(kafel(i, w, k).then(im => ({ im, w, k })));
    const L = (await Promise.all(T)).filter(q => q.im), c = document.createElement("canvas"); c.width = c.height = S; if (!L.length) return c;
    const g = c.getContext("2d"), d = S / K; g.imageSmoothingQuality = "high";
    for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) {
      const o = W[b * (K + 1) + a], p = W[b * (K + 1) + a + 1], q = W[(b + 1) * (K + 1) + a], ax = p[0] - o[0], ay = p[1] - o[1], bx = q[0] - o[0], by = q[1] - o[1], D = ax * by - bx * ay;
      const m = [d * by / D, -d * ay / D, -d * bx / D, d * ax / D]; /* piksele usługi → piksele kafla mapy */
      g.save(); g.beginPath(); g.rect(a * d, b * d, d + (a < K - 1 ? .6 : 0), d + (b < K - 1 ? .6 : 0)); g.clip();
      for (const t of L) { const u = t.k * S - o[0], v = t.w * S - o[1]; g.setTransform(m[0], m[1], m[2], m[3], a * d + m[0] * u + m[2] * v, b * d + m[1] * u + m[3] * v); g.drawImage(t.im, 0, 0, S + .5, S + .5); }
      g.restore();
    }
    return c;
  }
  let jest = false;
  function wlacz() {
    if (jest || !window.maplibregl) return jest; jest = true;
    maplibregl.addProtocol("nmt", async p => { const [z, x, y] = p.url.split("//")[1].split("/").map(Number); return { data: await createImageBitmap(await zloz(z, x, y)) }; });
    return true;
  }
  wlacz();
  window.CIENIOWANIE = { wlacz, pl1992, poziom, zrodlo: () => (wlacz(), { type: "raster", tiles: ["nmt://{z}/{x}/{y}"], tileSize: S, minzoom: 5, maxzoom: 17, bounds: [14, 48.9, 24.3, 55], attribution: "© GUGiK, numeryczny model terenu" }), obraz: (z, x, y) => zloz(z, x, y).then(c => c.toDataURL("image/jpeg", .8)) };
})();
