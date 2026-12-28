/* Składa wydanie Polskiego Atlasu pod własną domenę: node scripts/buduj-atlas.cjs [--adres https://polskiatlas.pl] [--mapy https://mapy.polskiatlas.pl] [--do dist/polskiatlas]
   --mapy to własna domena magazynu kafli; bez niej zostaje adres z config.js.
   Bierze docs/, zostawia tylko wydanie „atlas” (bez działek i bez naszego serwera), podmienia adres serwisu w stronach, mapie witryny i linkach.
   Bez żadnych pakietów, żeby ten sam plik działał u nas i w Cloudflare Pages (polecenie: node scripts/buduj-atlas.cjs, folder: dist/polskiatlas).
   Dwa duże pliki PMTiles czytane kawałkami idą z magazynu kafli. Nazwa ma skrót treści, więc po zmianie pliku trzeba go wysłać od nowa:
   node scripts/buduj-atlas.cjs --magazyn <folder> odkłada tam gotowe kopie. Dopóki ich nie ma w magazynie, mapa bierze je ze strony na GitHubie. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const DOCS = path.join(__dirname, "..", "docs"), STARY = "https://xoogklastry.github.io/plots", STARA_GRA = "https://xoogklastry.github.io/Miasta-pl";
const DUZE = ["data/zabytki/zabytki.pmtiles", "data/herby/herby.pmtiles"];
const POMIN = [/^dzialki(\/|$)/, ...DUZE.map(f => new RegExp("^" + f.replace(/[.]/g, "\\.") + "$"))];
const TEKST = /\.(html|js|css|xml|txt|webmanifest|svg)$/;
const LIMIT_PLIKOW = 20000, LIMIT_MB = 25;

/* podmiana w jednym pliku; duze: { "data/x.pmtiles": pełny adres } */
function zamien(plik, t, adres, duze = {}, mapy = "", gra = STARA_GRA, preview = false) {
  const bez = adres.replace(/^https?:\/\//, "");
  t = t.split(STARY).join(adres).split("xoogklastry.github.io/plots").join(bez);
  for (const [f, u] of Object.entries(duze)) t = t.split('"' + f).join('"' + u);
  if (mapy) t = t.replace(/https:\/\/pub-[0-9a-f]+\.r2\.dev/g, mapy);
  if (gra !== STARA_GRA) t = t.split(STARA_GRA + "/").join(gra + "/").split(STARA_GRA).join(gra);
  if (preview && plik.endsWith(".html")) t = t.replace(/<head(?:\s[^>]*)?>/i, m => m + '<meta name="robots" content="noindex,nofollow">');
  if (plik === "manifest.webmanifest") t = t.replace(/"id"\s*:\s*"[^"]*"/, '"id":"/"');
  if (plik === "config.js") t = t.replace(/TILES_URL:\s*"[^"]*"/, 'WYDANIE: "atlas",\n  TILES_URL: ""').replace(/^\s*\/\/ (Serwer wydania|Lokalnie bez tunelu)[^\n]*\n/gm, "");
  return t;
}
const DODATKI = (adres, preview = false) => ({
  "_redirects": "/plots/* /:splat 301\n/plots / 301\n",
  "_headers": ["/*", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin", ...(preview ? ["  X-Robots-Tag: noindex, nofollow"] : []), "/sw.js", "  Cache-Control: no-cache", "/data/*", "  Access-Control-Allow-Origin: *", "  Cache-Control: public, max-age=3600", "/img/*", "  Cache-Control: public, max-age=86400", "/czcionki/*", "  Cache-Control: public, max-age=2592000", ""].join("\n"),
  "404.html": `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nie ma takiej strony – Polski Atlas</title></head><body style="font:17px/1.6 system-ui;color:#254b5d;max-width:34rem;margin:12vh auto;padding:0 24px"><h1 style="font-size:1.7rem">Nie ma takiej strony</h1><p>Adres mógł się zmienić. Zacznij od <a href="${adres}/">mapy Polski</a> albo od <a href="${adres}/g/">spisu gmin</a>.</p></body></html>\n`
});
const skrot = f => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 10);
const nazwaDuzego = f => path.basename(f, ".pmtiles") + "-" + skrot(path.join(DOCS, f)) + ".pmtiles";
const spis = (d, p = "") => fs.readdirSync(path.join(d, p), { withFileTypes: true }).flatMap(e => { const f = p ? p + "/" + e.name : e.name; return e.isDirectory() ? spis(d, f) : [f]; });

function zrodlo(v) {
  const u = new URL(v);
  if (u.protocol !== "https:" || u.username || u.password || u.search || u.hash || u.pathname !== "/")
    throw new Error("Podaj samą domenę HTTPS bez ścieżki, loginu czy parametrów.");
  return u.origin;
}
async function sprawdzKafle(url, origin, pobierz = fetch) {
  try {
    const r = await pobierz(url, {headers:{Origin:origin, Range:"bytes=0-15"}, signal:AbortSignal.timeout(10000)});
    const cors = r.headers.get("access-control-allow-origin");
    if (r.status !== 206 || !/^bytes 0-15\/\d+$/.test(r.headers.get("content-range") || "")) {
      if (r.body) await r.body.cancel().catch(()=>{});
      return {plik:false,cors:false};
    }
    const b = Buffer.from(await r.arrayBuffer());
    return {plik:b.length===16 && b.subarray(0,7).toString()==="PMTiles",cors:cors==="*"||cors===origin};
  } catch { return {plik:false,cors:false}; }
}
async function buduj({ adres, mapy, cel, gra = STARA_GRA, preview = false, sprawdzMagazyn = false }) {
  adres = zrodlo(adres); if(mapy)mapy=zrodlo(mapy); if(gra!==STARA_GRA)gra=zrodlo(gra);
  cel = path.resolve(cel);
  if(cel===DOCS || DOCS.startsWith(cel+path.sep) || cel.startsWith(DOCS+path.sep))
    throw new Error("Folder wydania nie może być repozytorium lub częścią katalogu źródłowego docs.");
  const kafle = /KAFLE_URL:\s*"([^"]+)"/.exec(zamien("", fs.readFileSync(path.join(DOCS, "config.js"), "utf8"), adres, {}, mapy))[1], duze = {}, uwagi = [];
  for (const f of DUZE) {
    const u = kafle + "/" + nazwaDuzego(f), wynik = await sprawdzKafle(u, adres);
    if (sprawdzMagazyn && (!wynik.plik || !wynik.cors)) throw new Error(`${f}: magazyn kafli wymaga działającego Range i CORS dla ${adres}. Wydanie produkcyjne zatrzymane.`);
    duze[f] = wynik.plik ? u : STARY + "/" + f;
    if (!wynik.plik) uwagi.push(`${f}: brak potwierdzenia w magazynie kafli (${path.basename(u)}), wydanie użyje dotychczasowego adresu GitHub`);
    if (!wynik.cors) uwagi.push(`${f}: CORS dla ${adres} niepotwierdzony. Nie przełączaj publicznej domeny bez testu map.`);
  }
  const pliki = spis(DOCS).filter(f => !POMIN.some(r => r.test(f))), maja = new Set(pliki), dod = DODATKI(adres, preview); let zm = 0, mb = 0;
  if (fs.existsSync(cel)) for (const f of spis(cel)) if (!maja.has(f) && !(f in dod)) fs.unlinkSync(path.join(cel, f));
  const foldery = new Set(pliki.map(f => path.dirname(f))); for (const d of foldery) fs.mkdirSync(path.join(cel, d), { recursive: true });
  for (const f of pliki) {
    const z = path.join(DOCS, f), c = path.join(cel, f), s = fs.statSync(z); mb += s.size / 1e6;
    if (s.size > LIMIT_MB * 1048576) throw new Error(`${f} ma ponad ${LIMIT_MB} MB, Cloudflare Pages go nie przyjmie`);
    if (TEKST.test(f)) { const a = fs.readFileSync(z, "utf8"), b = zamien(f, a, adres, duze, mapy, gra, preview); if (a !== b) zm++; fs.writeFileSync(c, b); continue; }
    const t = fs.existsSync(c) ? fs.statSync(c) : null; if (t && t.size === s.size && t.mtimeMs >= s.mtimeMs) continue; // już skopiowany
    fs.copyFileSync(z, c);
  }
  for (const [f, t] of Object.entries(dod)) fs.writeFileSync(path.join(cel, f), t);
  if (preview) fs.writeFileSync(path.join(cel, "robots.txt"), "User-agent: *\nDisallow: /\n");
  const n = pliki.length + Object.keys(dod).length; if (n > LIMIT_PLIKOW) throw new Error(`${n} plików, limit Cloudflare Pages to ${LIMIT_PLIKOW}`);
  return { pliki: n, mb: Math.round(mb), zmienione: zm, uwagi };
}
module.exports = { zamien, DODATKI, DUZE, STARY, sprawdzKafle, zrodlo };
if (require.main === module) {
  const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; }, mag = arg("magazyn");
  if (mag) { fs.mkdirSync(mag, { recursive: true }); for (const f of DUZE) { const n = nazwaDuzego(f); fs.copyFileSync(path.join(DOCS, f), path.join(mag, n)); console.log(n); } }
  else buduj({ adres: arg("adres", "https://polskiatlas.pl").replace(/\/+$/, ""), mapy: arg("mapy", "").replace(/\/+$/, ""), gra: arg("gra", STARA_GRA), preview: process.argv.includes("--preview"), sprawdzMagazyn: process.argv.includes("--wymagaj-magazyn"), cel: path.resolve(arg("do", path.join(__dirname, "..", "dist", "polskiatlas"))) })
    .then(r => { console.log(`Gotowe: ${r.pliki} plików, ${r.mb} MB, zmienione adresy w ${r.zmienione} plikach.`); r.uwagi.forEach(u => console.log("Uwaga: " + u)); }, e => { console.error(String(e.message || e)); process.exit(1); });
}
