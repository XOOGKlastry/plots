const { test } = require("node:test"), A = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const D = path.join(__dirname, "../docs/"), P = require("../docs/opinie-panel.js"), T = JSON.parse(fs.readFileSync(D + "data/opowiesci-tytuly.json", "utf8"));
const Z = (o) => ({ id: 1, kiedy: "2026-12-27T09:00:00Z", gra: "polskiatlas", typ: "kontakt", pytanie: "Wiadomość ze strony", uwagi: "Dzień dobry", kontekst: {}, status: "nowe", ...o });

test("sumy odejmują cofnięte głosy i liczą średnią ocen", () => {
  const [o] = P.podsumuj([{ z: "pa.tak:tychy:1.a", n: 5 }, { z: "pa.tak-:tychy:1.a", n: 2 }, { z: "pa.nie:tychy:2.b", n: 1 }, { z: "pa.ocena5:tychy", n: 3 }, { z: "pa.ocena5-:tychy", n: 1 }, { z: "pa.ocena2:tychy", n: 1 }, { z: "wizyta", n: 9 }]);
  A.deepEqual([o.tak, o.nie, o.n, o.s], [3, 1, 3, 12]); A.equal(P.podsumuj([{ z: "pa.tak:x:1", n: 1 }, { z: "pa.tak-:x:1", n: 1 }]).length, 0);
});
test("obca treść nie staje się kodem ani odnośnikiem", () => {
  const h = P.widok({ zgloszenia: [Z({ uwagi: "<img src=x onerror=alert(1)>", kontekst: { adres: "javascript:alert(1)", email: "a@b.pl\"onclick=1" } })], ruch: [], tytuly: T });
  A.doesNotMatch(h, /<img|javascript:|onclick=1"|mailto/); A.match(h, /&#60;img/);
  A.equal(P.odnosnik({ kontekst: { adres: "https://zly.example/plots/" } }), ""); A.equal(P.odnosnik({ kontekst: { opowiesc: "tychy", krok: "3" } }), "./?opowiesc=tychy&krok=3");
});
test("widać tylko sprawy atlasu, a długa wiadomość jest w całości", () => {
  const h = P.widok({ zgloszenia: [Z({ kontekst: { tresc: "początek i koniec długiej wiadomości", email: "ktos@example.com" }, uwagi: "początek" }), Z({ id: 2, gra: "dzien", uwagi: "sprawa z gry" })], ruch: [{ z: "pa.tak:tychy:1.a", n: 1 }], tytuly: T });
  A.match(h, /koniec długiej wiadomości/); A.match(h, /mailto:ktos@example\.com/); A.doesNotMatch(h, /sprawa z gry/); A.match(h, new RegExp(T.tychy));
});
test("strona jest ukryta przed wyszukiwarkami, a kontakt wpięty w kilku miejscach", () => {
  const r = f => fs.readFileSync(D + f, "utf8"); A.match(r("opinie.html"), /noindex/); A.doesNotMatch(r("sitemap.xml"), /opinie\.html/);
  for (const f of ["index.html", "mapapolski/wstep.js", "opowiesci.js"]) A.match(r(f), /data-kontakt/, f); A.match(r("side-modules.js"), /\[data-kontakt\]/); A.match(r("atlas-project.js"), /dataset\.kontakt/);
});
