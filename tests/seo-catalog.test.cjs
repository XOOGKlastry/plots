const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'docs');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const readData = f => JSON.parse(read('data/' + f));
const base = read('index.html').match(/<link rel="canonical" href="([^"]+)"/)[1];
const codes = readData('gminy.json').gminy.map(g => g.k);
const stories = Object.keys(readData('opowiesci-tytuly.json')).sort();
const links = s => [...s.matchAll(/<url><loc>([^<]+)<\/loc><\/url>/g)].map(m => m[1]);

test('SEO: mapa witryny obejmuje wszystkie istniejące gminy i obie wersje wszystkich opowieści, bez paneli i duplikatów', () => {
  const wants = ['', 'g/', 'dostepnosc.html', ...codes.map(k => 'g/' + k + '.html')];
  for (const dir of ['o/', 'en/o/']) wants.push(dir, ...stories.map(i => dir + i + '.html'));
  const actual = links(read('sitemap.xml'));
  assert.equal(new Set(actual).size, actual.length);
  assert.deepEqual(actual, wants.map(p => base + p));
  for (const p of wants) {
    const xml = read(p.endsWith('/') || p === '' ? p + 'index.html' : p);
    assert.ok(xml.includes('<link rel="canonical" href="' + base + p + '"'), p);
    assert.doesNotMatch(xml.slice(0, xml.indexOf('</head>')), /name="robots" content="[^"]*noindex/i, p);
  }
  assert.ok(read('robots.txt').includes('Sitemap: ' + base + 'sitemap.xml'));
});

test('SEO: oba katalogi opowieści zawierają każdą opowieść i działający odsyłacz do jej mapy; katalog gmin zawiera wszystkie TERYT', () => {
  for (const dir of ['o/', 'en/o/']) {
    const index = read(dir + 'index.html');
    const ids = [...index.matchAll(/<li><a href="([a-z0-9_-]+)\.html"/g)].map(m => m[1]);
    assert.deepEqual(ids.sort(), stories);
    assert.match(index, new RegExp('content="' + stories.length + ' '));
    for (const i of ids) {
      const html = read(dir + i + '.html');
      assert.ok(html.includes('opowiesc=' + i + '&amp;krok=1'), i);
      assert.match(html, /<h2><a href=/);
    }
  }
  const index = read('g/index.html');
  assert.match(index, /href="\.\.\/o\/"/);
  assert.match(read('o/index.html'), /href="\.\.\/g\/"/);
  assert.deepEqual([...index.matchAll(/<a href="([0-9]{7})\.html"/g)].map(m => m[1]).sort(), [...codes].sort());
  for (const k of codes) assert.ok(read('g/' + k + '.html').includes('?gmina=' + k), k);
});
