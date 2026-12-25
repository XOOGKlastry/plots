const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'docs', f), 'utf8');
test('Polski Atlas: publiczna nazwa, adresy i tożsamość zainstalowanej aplikacji', () => {
  const app = read('index.html'), portal = read('mapapolski/index.html'), intro = read('mapapolski/wstep.js'), sw = read('sw.js'), trans = read('mapapolski/przejscie.js');
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.match(app, /<title>Polski Atlas – mapa Polski/);
  assert.match(app, /content="Polski Atlas"/);
  assert.match(app, /rel="canonical" href="https:\/\/xoogklastry.github.io\/plots\/"/);
  assert.equal(manifest.id, '/plots/mapapolski/');
  assert.equal(manifest.start_url, './mapapolski/?app=1');
  assert.equal(manifest.short_name, 'Polski Atlas');
  assert.match(portal, /Polski Atlas/); assert.match(app, /polskiatlas\.pl/); assert.doesNotMatch(portal, /<iframe/i);
  assert.match(intro, /polskiatlas\.pl/); assert.match(read('kamerdyner.js'), /Polskim Atlasie/);
  for (const [file, version] of [['logo.svg','2'],['przejscie.js','5'],['wstep.js','16']]) {
    assert.ok(app.includes(file+'?v='+version));
    assert.ok(sw.includes('mapapolski/'+file+'?v='+version));
  }
  assert.match(intro,/logo\.svg\?v=2/); assert.match(trans,/logo\.svg\?v=2/);
  const cuts=JSON.parse(trans.match(/const LITERY=(\[[^\]]+\]);/)[1]);
  assert.equal(cuts.length,'polskiatlas.pl'.length+1); assert.equal(cuts[0],60); assert.equal(cuts.at(-1),320);
  assert.ok(cuts.every((x,i)=>!i||x>cuts[i-1]));
});
