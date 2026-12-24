const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const media = require('../docs/fact-media.js');
const root = path.join(__dirname, '../docs');
const data = name => JSON.parse(fs.readFileSync(path.join(root, 'data', name), 'utf8'));
const facts = data('gmina-fakty.json').gminy;

test('tylko zatwierdzone zdjęcie konkretnej ciekawostki, nigdy zdjęcie z hasła lub galerii', () => {
  const tychy = facts['2477011'];
  const dzem = tychy.find(x => x.t === 'Tu powstał Dżem');
  assert.match(media.photo(dzem).t, /Dzem_koncert\.jpg/);
  assert.match(media.photo(dzem).c, /Łaziskach Górnych/);
  assert.equal(media.photo(tychy.find(x => x.t === 'Z Tychów na szczyty')), null);
  assert.equal(media.photo(facts['1017053'].find(x => x.t.includes('Pożar'))), null);
  const dwor = facts['0606102'].find(x => x.t === 'Dwór Sztuki');
  assert.equal(media.photo(dwor), null);
  assert.equal(media.photo({img:{...dzem.img,ok:false}}), null);
  assert.equal(media.photo({img:{...dzem.img,t:'https://example.org/obraz.jpg'}}), null);
  assert.equal(media.photo({img:{...dzem.img,u:'https://commons.wikimedia.org/wiki/Category:Poland'}}), null);
});

test('statyczne strony: zdjęcie Dżemu z autorem i źródłem, zdjęcie kościoła nie ilustruje Dworu Sztuki', () => {
  const page = k => fs.readFileSync(path.join(root, 'g', k + '.html'), 'utf8');
  assert.match(page('2477011'), /Dzem_koncert\.jpg[\s\S]*AvantaR · CC BY-SA 3\.0/);
  assert.doesNotMatch(page('2477011'), /\/Jam\.jpg/);
  const siennica = page('0606102');
  const articles = [...siennica.matchAll(/<article class="f">.*?<\/article>/g)].map(x => x[0]);
  assert.doesNotMatch(articles.find(x => x.includes('<h3>Dwór Sztuki</h3>')), /<img/);
  assert.match(articles.find(x => x.includes('Kościół ufundowany')), /Siennica_Rozana_kosciol/);
  assert.doesNotMatch(siennica.match(/<meta property="og:image"[^>]*>/)?.[0] || '', /Dzem|Jam\.jpg/);
});

test('750 krajowych punktów, Lubsko ma 1 zamek, Mirów i Bobolice osobno, tytuły Commons nie są ścieżkami URL', () => {
  const all = data('zamki.geojson').features, features = all.filter(f=>!f.properties.t);
  assert.equal(features.length, 750);
  const lubsko=features.filter(f=>f.properties.g==='0811063');
  assert.equal(lubsko.length, 1);
  assert.equal(lubsko[0].properties.q, 'Q30143243');
  assert.deepEqual(lubsko[0].properties.qa, ['Q19401685']);
  assert.ok(features.every(f => f.properties.g && f.properties.q !== 'Q2652794'));
  for (const n of ['Zamek w Mirowie','Zamek w Bobolicach']) assert.ok(features.some(f=>f.properties.n===n));
  assert.equal(encodeURIComponent(features.find(f=>f.properties.it==='Plock Castle.JPG').properties.it), 'Plock%20Castle.JPG');
  assert.equal(encodeURIComponent(features.find(f=>f.properties.it==='Zamek Olsztyn (2).jpg').properties.it), 'Zamek%20Olsztyn%20(2).jpg');
  const ind = data('wskazniki-inne.json');
  assert.equal(ind.variables.find(v=>v.key==='zamki_liczba').values[0][ind.units.indexOf('0811063')],1);
});

test('Pałace i dwory są na mapie tylko ze zdjęciem, autorem i licencją, bez powtórzeń', () => {
  const p = data('zamki.geojson').features.filter(f=>f.properties.t).map(f=>f.properties);
  assert.ok(p.length>2000);
  for (const x of p) { assert.match(x.t,/^[pd]$/); assert.ok(x.it&&x.ia&&x.il&&x.g&&x.gn&&x.n,x.n); assert.doesNotMatch(x.n,/^Q\d+$|dec\./); }
  assert.equal(new Set(p.map(x=>x.it)).size,p.length);
  assert.ok(data('zamki.geojson').features.findIndex(f=>!f.properties.t)>=p.length,'zamki rysują się na wierzchu');
});

test('pilotaż nie importuje zdjęć ani danych liczbowych i zachowuje trop obok źródła', () => {
  for (const [k,lang] of [['2478011','de'],['0208031','cs'],['3215043','en']]) {
    const row = facts[k].find(f=>f.trop?.lang===lang);
    assert.ok(row);
    assert.equal(new URL(row.trop.url).hostname, lang+'.wikipedia.org');
    assert.doesNotMatch(new URL(row.src).hostname, /wikipedia/);
    assert.equal(media.photo(row),null);
  }
  assert.ok(!facts['2613022'].some(f=>f.t==='Włoszczówka'));
  assert.ok(facts['2613063'].some(f=>f.t==='Krzyż na Włoszczówce'));
});

test('wszystkie jednostki z katalogu mają ciekawostki, w tym pięć uzupełnionych profili', () => {
  const catalogue = data('gminy.json').gminy;
  assert.ok(catalogue.every(g => facts[g.k]?.length > 0));
  for (const k of ['1818022','3007012','3008052','0609152','2003082']) {
    assert.equal(facts[k].length,2);
    for (const f of facts[k]) assert.ok(media.https(f.src));
    assert.match(fs.readFileSync(path.join(root,'g',k+'.html'),'utf8'), /Ciekawostki/);
  }
});

test('ciekawostki z książek: tytuł książki jako źródło, własny krótki tekst, na stronie statycznej tytuł zamiast słowa „Źródło”', () => {
  const zks = Object.entries(facts).flatMap(([k, l]) => l.filter(f => f.ks).map(f => [k, f]));
  assert.ok(zks.length >= 25);
  for (const [, f] of zks) {
    assert.ok(f.ks.length > 10 && f.o.length < 300 && !/—/.test(f.o + f.t + f.ks), f.t);
    assert.ok(!f.src || media.https(f.src), f.t);
  }
  assert.match(fs.readFileSync(path.join(root, 'g', '1601011.html'), 'utf8'), /Z Brzegu do Szwecji[\s\S]*?<a href="https:\/\/zabytek\.pl[^>]*>L\. Szaraniec, Zabytkowe ośrodki/);
});

test('mapy i ryciny z książek: plik istnieje, podpis, autor, tytuł i rok, oznaczenie w aplikacji i na stronie statycznej', () => {
  const ryc = Object.values(facts).flat().filter(f => f.ryc);
  assert.ok(ryc.length >= 17);
  const pliki = fs.readdirSync(path.join(root, 'data/ksiazki')).sort();
  assert.deepEqual([...new Set(ryc.map(f => path.basename(f.ryc.p)))].sort(), pliki, 'bez plików, których nikt nie podpisuje');
  for (const f of ryc) {
    const b = media.book(f);
    assert.ok(b, f.t); assert.match(b.ks, /^[^,]+.*„.+”.*\b(19|20)\d\d\b/, f.t); assert.ok(!/—/.test(b.c + b.ks));
    assert.ok(fs.statSync(path.join(root, f.ryc.p)).size < 340000, f.t);
  }
  assert.equal(media.book({ ryc: { ...ryc[0].ryc, zr: '' } }), null, 'bez źródła nie ma ryciny');
  assert.equal(media.photo({ ryc: { ...ryc[0].ryc, p: 'https://example.org/x.webp' } }), null);
  assert.match(fs.readFileSync(path.join(root, 'g', '1601011.html'), 'utf8'), /data\/ksiazki\/3_057_1\.webp[\s\S]*?Z książki: L\. Szaraniec/);
});
