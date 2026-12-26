const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const D = path.join(__dirname, "../docs"), czytaj = f => fs.readFileSync(path.join(D, f), "utf8"), O = require("../docs/opowiesci-okolica.js");

test("lista z okolicy: odległość, kolejność i kroki o całej Polsce poza listą", () => {
  const K = [{ id: "a", title: "A", steps: [{ title: "Blisko", x: [[20.63, 50.87, "Kielce"]] }, { title: "Daleko", x: [[14.5, 53.4, "Szczecin"]] }, { title: "Bez punktu", x: null }] }, { id: "b", title: "B", steps: [{ title: "Wszędzie", x: Array.from({ length: 30 }, (_, i) => [20.63 + i / 1000, 50.87, "x"]) }, { title: "Dalej", x: [[20.85, 50.93, "Święta Katarzyna"]] }] }];
  const L = O.blisko(K, { lon: 20.63, lat: 50.87 }, 30); assert.deepEqual(L.map(q => q.tytul), ["Blisko", "Dalej"]); assert.ok(Math.abs(L[1].d - 16.8) < .5, L[1].d);
  const T = O.wycieczka([...L, { ...L[1], id: "c", lon: 21.05, lat: 50.86, n: "Święty Krzyż", d: 29 }], { lon: 20.63, lat: 50.87 }); assert.deepEqual(T.T.map(q => q.n), ["Święta Katarzyna", "Święty Krzyż"]); assert.ok(T.km > 58 && T.km < 64, T.km);
});
test("dwa zdania: skróty i inicjały ich nie dzielą, a przy kilku miastach wygrywa zdanie o wybranym", () => {
  assert.equal(O.zdania("Dom przy ul. Długiej zbudował J. Kowalski w 1911 r. Potem spłonął. Dziś go nie ma."), "Dom przy ul. Długiej zbudował J. Kowalski w 1911 r. Potem spłonął.");
  assert.equal(O.zdaniaO("Są małe muzea. W Łowiczu jest muzeum guzików. W Kielcach jest muzeum zabawek.", ["Kielce"]), "Są małe muzea. W Kielcach jest muzeum zabawek.");
});
test("udostępnianie: krok ma przycisk, a każda opowieść stronę z podglądem", () => {
  const { catalogue } = require("../scripts/opowiesci-daty.cjs"), S = catalogue(czytaj, fs.readdirSync(D)), u = czytaj("opowiesci-udostepnij.js"); assert.match(czytaj("opowiesci.js"), /OpowiesciUdostepnij\?\.guzik\(\)/); assert.match(u, /"en\/" : ""\}o\/\$\{id\}\.html`/); assert.doesNotMatch(u + czytaj("opowiesci-okolica.js"), /—|pushState/);
  for (const s of S) { const f = path.join(D, "o", s.id + ".html"); assert.ok(fs.existsSync(f), s.id); const h = fs.readFileSync(f, "utf8"); assert.doesNotMatch(h, /og:url/); if (!fs.existsSync(path.join(D, "img/opowiesci", s.id + ".webp"))) { assert.match(h, /og:image" content="https/); continue; } assert.match(h, new RegExp(`og:image" content="https?://[^"]+/img/og/${s.id}\\.jpg"`)); assert.ok(fs.existsSync(path.join(D, "img/og", s.id + ".jpg")), s.id); }
});
