/* Wersja angielska: słownik, wzory z wstawkami, liczby; po polsku moduł nie zmienia niczego. */
const test = require("node:test"), A = require("node:assert"), fs = require("node:fs"), path = require("node:path"), D = path.join(__dirname, "../docs/"), J = require("../docs/jezyk.js"), c = s => { const w = J.t(s); return w === null ? null : w.replaceAll(J.ZN, ""); };
J.dodaj({ "{} miejsc do {} km od: {}.": "{1} places within {2} km of {3}.", "Zostaje {}": "{1} left", "# grudnia #": "{1} December {2}", "Mieszkańcy": "Residents", "pola": "fields", "# os./km²": "{1} people/km²", "<b>{}</b> mieszkańców": "<b>{1}</b> residents", "Źródło": "Source", "miasto ma 12 500 mieszkańców": "the city has 12,500 residents" });
test("angielski: gotowe napisy, wzory i liczby", () => {
  for (const [pl, en] of [["14 miejsc do 30 km od: Kielce.", "14 places within 30 km of Kielce."], ["Zostaje 62,7 ha", "62.7 ha left"], ["26 grudnia 2026", "26 December 2026"], ["1 604 os./km²", "1,604 people/km²"], ["<b>36 642</b> mieszkańców", "<b>36,642</b> residents"], ["· Mieszkańcy:", "· Residents:"], ["5,9 km²", "5.9 km²"], ["1945 r.", "1945"], ["Źródło: GUS", "Source: GUS"], ["36 642", "36,642"], ["1 234 567,89", "1,234,567.89"]]) A.equal(c(pl), en);
  for (const s of ["Kielce", "dz. 1,2,3", "41 367 60 00", "2026"]) A.equal(c(s), null, s);
});
test("angielski: nieprzetłumaczony akapit zostaje po polsku w całości", () => { J.dodaj({ "{} osób.": "{1} people." }); A.equal(J.t("Tu był Kraków. Zaśpiewała pierwsza ze stu dwóch osób."), null); A.equal(J.t("120 osób."), "120 people."); });
test("angielski: napis przetłumaczony drugi raz się nie zmienia", () => { for (const s of ["36 642", "1 604 os./km²", "5,9 km²", "miasto ma 12 500 mieszkańców", "1 234 567,89"]) { const w = J.t(s); A.ok([null, w].includes(J.t(w)), s + " → " + w + " → " + J.t(w)); } });
test("angielski: słowniki są pełne, wstawki i znaczniki się zgadzają", () => {
  const ui = JSON.parse(fs.readFileSync(D + "data/en/ui.json", "utf8")); A.ok(Object.keys(ui).length > 5000);
  const pliki = ["ui.json", "dane.json", ...fs.readdirSync(D + "data/en/o").map(f => "o/" + f)]; let zle = [];
  for (const f of pliki) { const o = JSON.parse(fs.readFileSync(D + "data/en/" + f, "utf8")); for (const k in o) { const n = (k.match(/\{\}/g) || []).length, m = (k.match(/#/g) || []).length; for (const [, i] of o[k].matchAll(/\{(\d+)\}/g)) if (+i > Math.max(n, m)) zle.push(k); if (/[<>]/.test(o[k]) && (o[k].match(/<b>/g) || []).length !== (o[k].match(/<\/b>/g) || []).length) zle.push(k); if (/—/.test(o[k]) && !/—/.test(k)) zle.push(k); } } A.deepEqual(zle.slice(0, 5), []);
});
test("angielski: strony mają przełącznik, a polska wersja nie wczytuje słownika", () => {
  const s = fs.readFileSync(D + "index.html", "utf8"), j = fs.readFileSync(D + "jezyk.js", "utf8"); A.ok((s.match(/data-jezyk/g) || []).length >= 2); A.match(j, /if \(!en\) \{[^\n]*return \{ en, t: s => s/); for (const f of ["index.html", "oze.html", "katalog.html", "dostepnosc.html"]) A.match(fs.readFileSync(D + f, "utf8"), /src="jezyk\.js\?v=\d+"/);
});
test("przełącznik języka: ma flagi, a pasek wyszukiwania nie chowa go przed końcem kliknięcia", () => {
  const css = fs.readFileSync(D + "atlas-shell.css", "utf8"), j = fs.readFileSync(D + "jezyk.js", "utf8"), w = fs.readFileSync(D + "mapapolski/wstep.js", "utf8");
  A.match(css, /\.jez::before\{[^}]*data:image\/svg\+xml/); A.match(css, /\.jez\[data-jezyk=pl\]::before/); A.doesNotMatch(css, /#search:focus-within \.jez/); A.match(css, /#search:has\(#q:focus\) \.jez\{display:none\}/);
  A.match(j, /zmien\(en \? "pl" : "en"\)/); A.match(w, /window\.Jezyk\?\.przyciski\?\.\(\)/);
});

test("wszystkie pliki strony mają nazwy, które GitHub Pages publikuje", () => {
  const zle = [], idz = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (/^[_.#]|~$/.test(e.name)) zle.push(d + "/" + e.name); else if (e.isDirectory()) idz(d + "/" + e.name); } };
  idz(path.join(__dirname, "../docs")); A.deepEqual(zle.filter(f => !/\.nojekyll$/.test(f)), []);
  const js = fs.readFileSync(D + "jezyk.js", "utf8"); for (const [, f] of js.matchAll(/plik\("([^"]+)"\)/g)) A.ok(fs.existsSync(D + "data/en/" + f), f);
});
