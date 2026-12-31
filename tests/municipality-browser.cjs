// node tests/municipality-browser.cjs : gmina i herb dla adresu, punktu i działki.
const assert=require('node:assert/strict');
require('./przegladarka.cjs')(async({base,strona,zrzut})=>{
 const {page:p,errors}=await strona({viewport:{width:390,height:844}});
 await p.route('**/api/at?*',r=>r.fulfill({status:404,body:'Not found'}));
 await p.route('https://bdl.stat.gov.pl/api/v1/data/by-unit/**',r=>r.fulfill({json:require('./fixtures/gus-ustka.json')}));
 await require('./browser-admin-fixture.cjs')(p);
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.PLOTS_GMINY&&!!document.getElementById('networkSelect')&&!!document.querySelector('.layer-section'));
 await p.evaluate(()=>PLOTS.showAddress({lon:16.8545485,lat:54.5879904,TERYT_GMI:'2212011',adres:'Adres bez działki'}));
 await p.waitForFunction(()=>PLOTS_GMINY.current()==='2212011'&&document.getElementById('gminaCard').textContent.includes('gmina miejska'));
 await p.locator('#tab-gmina').click();assert.match(await p.locator('#gminaCard').innerText(),/Ustka/);await p.locator('[data-crest] img').waitFor();await p.waitForFunction(()=>document.querySelector('[data-crest] img').naturalWidth>0);
 await p.screenshot({path:zrzut('municipality-crest-mobile.png')});
 await p.evaluate(()=>document.dispatchEvent(new CustomEvent('plots:point',{detail:{lon:16.90,lat:54.55}})));
 await p.waitForFunction(()=>PLOTS_GMINY.current()==='2212102'&&document.getElementById('gminaCard').textContent.includes('wiejska'));assert.match(await p.locator('#gminaCard').innerText(),/wiejska/);
 await p.evaluate(()=>document.dispatchEvent(new CustomEvent('plots:point',{detail:{lon:0,lat:0}})));
 await p.waitForFunction(()=>document.getElementById('gminaCard').textContent.includes('Nie ustalono'));assert.doesNotMatch(await p.locator('#gminaCard').innerText(),/2212102/);
 await p.evaluate(async()=>{document.dispatchEvent(new CustomEvent('plots:point',{detail:{lon:16.90,lat:54.55}}));await PLOTS_GMINY.select('1465011',false);});await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>PLOTS_GMINY.current()),'1465011');
 await p.evaluate(()=>document.dispatchEvent(new CustomEvent('plots:parcel',{detail:{id_dzialki:'221201_1.0001.538/6'}})));
 await p.waitForFunction(()=>PLOTS_GMINY.current()==='2212011'&&document.getElementById('gminaCard').textContent.includes('gmina miejska'));
 await p.locator('#layersFab').click();assert.ok(await p.locator('.layer-section:visible').count()>=15);assert.equal(await p.locator('.layer-section[open]').count(),0);await p.screenshot({path:zrzut('layers-grouped-mobile.png')});await p.keyboard.press('Escape');
 await p.evaluate(()=>PLOTS_SURROUNDINGS.openPoint({lon:16.86769,lat:54.580098,network:'szkola',index:0,tile:'',name:'Szkoła podstawowa w Ustce'}));
 assert.match(await p.locator('.nav-app').first().getAttribute('href'),/google.com\/maps\/search/);assert.equal(new URL(await p.locator('.nav-app').first().getAttribute('href')).searchParams.get('query'),'54.580098,16.867690');
 assert.deepEqual(errors,[]);console.log('Municipality context and crests for address, point and parcel, city/rural separation, grouped layers and Google links: passed');
});
