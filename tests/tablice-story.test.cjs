const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const docs = path.join(__dirname, '../docs');
const read = f => fs.readFileSync(path.join(docs, f), 'utf8');
const ctr = JSON.parse(read('data/gminy-centra.json'));
const catalog = JSON.parse(read('data/gminy.json')).gminy;
const names = new Map(catalog.map(g => [g.k, g.n]));
const sandbox = { window: {} };
vm.runInNewContext(read('opowiesci-czwarte.js'), sandbox);
const stories = sandbox.window.OPOWIESCI_CZWARTE(
  { Z: { ctr }, esc: String, gmName: k => names.get(k), json: async f => JSON.parse(read(f)) },
  { krok: (title, o) => ({ title, o }), pt: (c, p) => ({ coordinates: c, ...p }), p: t => t, fo: async () => '', list: () => '' }
);
const steps = stories.find(s => s.id === 'tablice').steps;
// kroki po tytule, bo między nimi dochodzą nowe
const krok = t => steps.find(s => s.title === t);

test('all seven official additional regional letters appear on the map and in tooltips', async () => {
  const d = await steps[0].draw();
  const pairs = { '02': 'D/V', '12': 'K/J', '14': 'W/A', '18': 'R/Y', '22': 'G/X', '24': 'S/I', '30': 'P/M' };
  assert.equal(d.feats.length, 16);
  for (const [region, letters] of Object.entries(pairs)) {
    assert.ok(d.tip(catalog.find(g => g.k.startsWith(region)).k).includes(letters));
    assert.ok(d.feats.some(f => f.l === letters));
  }
  assert.ok(d.tip('2862011').includes('N'));
});

test('exception map identifies Będzin and Czeladź, not Tychy; labels stay short', async () => {
  const d = await krok('Wyjątki od reguły').draw();
  for (const k of ['2401011','2401021']) {
    assert.equal(d.fill(k), '#f08c00');
    assert.match(d.tip(k), /SE \/ SBE \/ SBN/);
  }
  assert.equal(d.fill('2477011'), '#f1f3f5');
  assert.match(d.tip('1434011'), /WV \/ WWL/);
  assert.ok(d.feats.some(f => f.l === 'SE'));
  assert.ok(d.feats.every(f => f.l.length <= 3));
});

test('series examples distinguish Poznań planned PX and Płock official WP/AP', async () => {
  const d = await krok('Jedno miasto, kilka serii').draw();
  assert.match(d.html, /zapowiedziało PX po wyczerpaniu PY/);
  assert.match(d.html, /Płocka przewidziano WP oraz AP/);
  assert.ok(d.feats.some(f => f.l.includes('Poznań')));
});

test('story keeps historical 49-voivodeship data, with re-registration caveat', async () => {
  const d = await krok('Czarne blachy').draw();
  assert.ok(d.feats.length >= 49);
  assert.match(d.html, /przerejestrowaniu pojazdu trzeba je wymienić/);
});
