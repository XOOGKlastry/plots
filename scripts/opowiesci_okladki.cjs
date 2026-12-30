// Okładki opowieści do galerii: docs/img/opowiesci/<id>.webp (640x400), zrzut samej mapy z wybranego kroku.
// Uruchomienie: node scripts/opowiesci_okladki.cjs [id ...]   (potrzebny Chrome; kafle mapy z sieci)
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), { spawn } = require("child_process");
const DOCS = path.join(__dirname, "..", "docs"), OUT = path.join(DOCS, "img", "opowiesci");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const KADR = { domytowarowe: [[21.01417, 52.23029], [21.01977, 52.23249]], krzywe: [[16.80696, 50.58776], [16.81256, 50.58996]], dziwnedomy: [[18.56382, 54.44325], [18.56942, 54.44545]], beton: [[19.02253, 50.26501], [19.02813, 50.26721]], organy: [[22.40550, 50.26930], [22.41110, 50.27150]], bytom: [[18.9095, 50.3425], [18.9315, 50.3515]], trzcianka: [[16.4465, 53.0365], [16.4715, 53.0465]], jura: [[19.0, 50.02], [20.0, 50.84]], kultowe: [[21.0525, 52.1475], [21.0605, 52.1520]], kwinto: [[19.6895, 51.4060], [19.6985, 51.4110]], przebranie: [[17.0290, 51.0950], [17.0460, 51.1035]], zaglebia: [[15.7185, 51.7980], [15.7290, 51.8040]], kopyto: [[22.7140, 50.5365], [22.7240, 50.5422]] };
const KROK = { domytowarowe: 7, krzywe: 1, dziwnedomy: 1, beton: 1, organy: 1, kultowe: 4, kwinto: 1, przebranie: 2, zaglebia: 1, kopyto: 1, bytom: 4, trzcianka: 3, jura: 1, osiedla: 1, lampy: 1, porodowki: 1, radio: 1, imiona: 1, uczelnie: 1, slawojka: 1, szkoly: 1, apteki: 1, wiezienia: 1, ogniem: 1, przepis: 1, namiot: 1, konie: 1, porcelana: 1, grody: 1, nocleg: 1, jaskinie: 1, herbata: 1, szwedzki: 1, granica: 2, zabory: 1, lokacje: 1, nazwy: 2, kolej: 1, nazwiska: 2, praca: 2, przyszlosc: 1, miasta: 4, suburbia: 1, morze: 4, zamki: 1, palace: 1, bunkry: 1, ulice: 3, pogoda: 5, deszcz: 1, drzewa: 1, dzika: 2, parki: 1, latarnie: 1, bitwy: 1, zanikle: 6, kopce: 4, unesco: 1, sasiedzi: 3, stolice: 1, tramwaje: 3, slawni: 1, swiat: 1, budynki: 1, zakupy: 1, krance: 5, ruch: 1, prad: 1, legendy: 1, skarby: 4, panstwa: 1, kino: 1, jedzenie: 1, zwierzeta: 1, podziemia: 1, technika: 8, kosmos: 2, gory: 1, jeziora: 1, miedzywojnie: 3, wiara: 8, zywioly: 1, uzdrowiska: 1, wsie: 4, ruiny: 1 };
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".geojson": "application/json", ".topojson": "application/json" };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/plots\//, ""), f = path.join(DOCS, p || "index.html"); if (!f.startsWith(DOCS)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b || ""); }); });
srv.listen(0, "127.0.0.1", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "okl-")), c = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const port = await new Promise(r => { let b = ""; c.stderr.on("data", d => { b += d; const m = b.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) r(m[1]); }); });
  fs.mkdirSync(OUT, { recursive: true });
  const jedna = async id => {
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(), s = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => s.onopen = r);
    let k = 0; const o = {}; s.onmessage = e => { const m = JSON.parse(e.data); if (m.id) o[m.id](m.result || m.error); };
    const z = (m, p = {}) => new Promise(r => { o[++k] = r; s.send(JSON.stringify({ id: k, method: m, params: p })); }), js = async q => { const r = await z("Runtime.evaluate", { expression: q, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? "BŁĄD " + r.exceptionDetails.exception?.description : r.result?.value; };
    await z("Page.enable"); await z("Page.bringToFront"); await z("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
    await z("Page.navigate", { url: `http://localhost:${srv.address().port}/plots/?opowiesc=${id}&krok=${KROK[id]}` });
    const wy = await js(`(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), cicho = async () => { for (let i = 0; i < 120 && !(PLOTS.map.loaded() && !PLOTS.map.isMoving()); i++) await w(150); };
      for (let i = 0; i < 160 && !document.querySelector(".op-card .op-t"); i++) await w(200);
      if (!document.querySelector(".op-card .op-t")) return "BRAK KARTY";
      await w(1500); await cicho(); const m = PLOTS.map, st = document.createElement("style"); st.textContent = "body>*:not(:has(.maplibregl-map)):not(.maplibregl-map),.maplibregl-control-container{visibility:hidden!important}"; document.head.append(st);
      const el = m.getContainer(); el.style.cssText += ";position:fixed!important;inset:0!important;visibility:visible!important"; m.resize();
      for (const l of m.getStyle().layers) if (l.type === "symbol") m.setLayoutProperty(l.id, "visibility", "none");
      ${id === "granica" ? 'm.jumpTo({ center: [17.8465, 52.2862], zoom: 14.1 });' : id === "szwedzki" ? 'm.fitBounds([[18.9, 50.21], [19.24, 50.37]], { padding: 0, duration: 0 });m.getStyle().layers.filter(l => l.type === "circle" && /^op-/.test(l.id)).forEach(l => m.setPaintProperty(l.id, "circle-radius", 13));' : KADR[id] ? `m.fitBounds(${JSON.stringify(KADR[id])}, { padding: 0, duration: 0 });` : id === "morze" || id === "latarnie" ? 'm.fitBounds([[14.1, 53.2], [19.9, 54.95]], { padding: 10, duration: 0 });' : 'm.fitBounds([[14.1, 49], [24.15, 54.85]], { padding: 14, duration: 0 });'}
      await w(900); await cicho(); await w(400); return "ok"; })()`);
    const q = await z("Page.captureScreenshot", { format: "webp", quality: 74, clip: { x: 0, y: 0, width: 960, height: 600, scale: 2 / 3 } });
    fs.writeFileSync(path.join(OUT, id + ".webp"), Buffer.from(q.data, "base64")); console.log(id, wy, Math.round(q.data.length * .75 / 1024) + " kB"); s.close();
  };
  try { const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(KROK), bez = p => Promise.race([p, new Promise((_, e) => setTimeout(() => e(new Error("przekroczony czas")), 90000))]); for (const id of ids) await bez(jedna(id)).catch(e => { console.log(id, "BŁĄD", e.message); process.exitCode = 1; }); }
  finally { c.kill(); srv.close(); process.exit(); }
});
