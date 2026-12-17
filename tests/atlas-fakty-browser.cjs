/* Local preview: BASE_URL and CHROMIUM may point to your test server/browser. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8091';
const executablePath = process.env.CHROMIUM || undefined;
const fixture = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="navy"/></svg>';

(async () => {
  const b = await chromium.launch({executablePath, headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    for (const width of [1440,390]) {
      const p = await b.newPage({viewport:{width,height:900},ignoreHTTPSErrors:true,serviceWorkers:'block'});
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      if (process.env.MAPLIBRE_JS) await p.route('https://unpkg.com/maplibre-gl@*/dist/maplibre-gl.js', r =>
        r.fulfill({ contentType: 'text/javascript', body: readFileSync(process.env.MAPLIBRE_JS) }));
      if (process.env.MAPLIBRE_CSS) await p.route('https://unpkg.com/maplibre-gl@*/dist/maplibre-gl.css', r =>
        r.fulfill({ contentType: 'text/css', body: readFileSync(process.env.MAPLIBRE_CSS) }));
      if (process.env.PMTILES_JS) await p.route('https://unpkg.com/pmtiles@*/dist/pmtiles.js', r =>
        r.fulfill({ contentType: 'text/javascript', body: readFileSync(process.env.PMTILES_JS) }));
      await p.route('**/tiles/**/*.pbf',r=>r.fulfill({status:200,body:Buffer.alloc(0)}));
      await p.route('**/api/**',r=>r.fulfill({status:404,json:{error:'fixture: no API'}}));
      await p.route('https://**/*.wikimedia.org/**',r=>r.fulfill({contentType:'image/svg+xml',body:fixture}));
      await p.goto(base+'/?gmina=2477011&tab=o-gminie',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.PLOTS_GMINY).catch(e=>{ throw Error(errors.join(' | ')||e.message); });
      await p.evaluate(async()=>{
        if (PLOTS_GMINY.current()!=='2477011') await PLOTS_GMINY.select('2477011',false);
        if (!document.querySelector('#gminaDialog')?.open) PLOTS_GMINY.openDetails(false,'O gminie');
      });
      await p.locator('.gs-fact h3').filter({hasText:'Tu powstał Dżem'}).waitFor({state:'attached'});
      const dzem = p.locator('.gs-fact').filter({has:p.getByRole('heading',{name:'Tu powstał Dżem',exact:true})});
      assert.match(await dzem.locator('img').getAttribute('src'),/Dzem_koncert\.jpg/);
      assert.match(await dzem.locator('.gs-src').getAttribute('href'),/dzem\.com\.pl/);
      const him = p.locator('.gs-fact').filter({has:p.getByRole('heading',{name:'Z Tychów na szczyty',exact:true})});
      assert.equal(await him.locator('img').count(),0);
      assert.equal(await p.locator('.gs-hero img').count(),1);
      const castles = await p.evaluate(async () => {
        const layer = ExtraLayers.LAYERS.find(x=>x.id==='zamki');
        const geo = await fetch('data/zamki.geojson').then(r=>r.json());
        const found = geo.features.filter(x=>['Plock Castle.JPG','Zamek Olsztyn (2).jpg'].includes(x.properties.it));
        return [...found.map(x=>layer.card(x.properties).body),layer.card({n:'Test',it:'Dosłownie%20.jpg'}).body];
      });
      assert.equal(castles.length,3);
      const titles = castles.slice(0,2).map(html => decodeURIComponent(html.match(/Special:FilePath\/([^?]+)/)[1]));
      assert.deepEqual(titles.sort(), ['Plock_Castle.JPG','Zamek_Olsztyn_(2).jpg']);
      assert.ok(castles.slice(0,2).every(html=>!/%2520/.test(html)));
      assert.match(castles[2], /Dos%C5%82ownie%2520\.jpg/);
      // A broken approved photo must leave the story and its citation, and never swap in another image.
      await dzem.locator('img').dispatchEvent('error');
      assert.equal(await dzem.locator('img').count(),0);
      assert.equal(await dzem.locator('.gs-src').count(),1);
      if (width === 1440 && process.env.TEST_PRESENTATION === '1') {
        await p.waitForFunction(()=>window.Prezentacja);
        await p.evaluate(async()=>{ document.querySelector('#gminaDialog')?.close(); await Prezentacja.open(); });
        await p.waitForFunction(()=>Prezentacja.state().scenes.includes('fakty'));
        await p.evaluate(()=>Prezentacja.goKey('fakty'));
        await p.locator('.pz-tx a[href*="dzem.com.pl"]').waitFor({state:'attached',timeout:25000});
        assert.ok(await p.locator('.pz-ph img[src*="Dzem_koncert"]').count());
        await p.evaluate(()=>Prezentacja.close());
      }
      await p.goto(base+'/g/2477011.html',{waitUntil:'domcontentloaded'});
      assert.match(await p.locator('.f').filter({has:p.getByRole('heading',{name:'Tu powstał Dżem',exact:true})}).innerText(),/AvantaR/);
      assert.deepEqual(errors,[]);
      console.log(width+': profil, osobna galeria, awaria zdjęcia, karty zamków, statyczna strona zaliczone');
      await p.close();
    }
  } finally { await b.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
