// node tests/place-distance-browser.cjs : karta miejsca i osobny moduł odległości pieszo.
const assert=require('node:assert/strict');
require('./przegladarka.cjs')(async({base,strona,zrzut})=>{
 const {page:p,errors}=await strona({viewport:{width:390,height:844}},{kod:true,odleglosci:true});
 const parcel={id_dzialki:'221201_1.0001.538/6',numer_dzialki:'538/6',obreb:'0001',powierzchnia_geom_m2:5232.28,grupa_rej:'4',bbox:[[16.8544,54.5878],[16.8547,54.5881]]};
await require('./browser-admin-fixture.cjs')(p);
 await p.route('**/api/gmina-punkt?*',r=>r.fulfill({json:{id:'2212011'}}));
 await p.route('**/api/at?*',r=>r.fulfill({json:parcel}));await p.route('**/api/dzialka?*',r=>r.fulfill({json:parcel}));
 await p.route('https://bdl.stat.gov.pl/api/v1/data/by-unit/**',r=>r.fulfill({json:require('./fixtures/gus-ustka.json')}));
 await p.route('https://mapy.geoportal.gov.pl/wss/ext/**',r=>new URL(r.request().url()).searchParams.get('REQUEST')==='GetFeatureInfo'?r.fulfill({contentType:'text/html',body:'<table><tr><th>Symbol</th><td>MN</td></tr><tr><th>Maksymalna wysokość</th><td>12 m</td></tr><tr><th>Powierzchnia biologicznie czynna</th><td>40%</td></tr></table><script>window.bad=true</script>'}):r.continue());
 await p.route('https://valhalla1.openstreetmap.de/sources_to_targets?*',r=>{const v=JSON.parse(new URL(r.request().url()).searchParams.get('json'));assert.equal(v.costing,'pedestrian');r.fulfill({json:{units:'kilometers',sources_to_targets:[v.targets.map((_,i)=>({to_index:i,distance:i===0?8:1+i/10,time:600+i*50}))]}});});
 await p.goto(base+'/?wydanie=dzialki&lon=16.85455&lat=54.58799&z=10',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>!!window.DistanceModule&&!!window.PLOTS_GMINY&&PLOTS.map.loaded()&&!!document.getElementById('networkSelect'));
 assert.equal(await p.locator('#tab-info').isVisible(),false);
 await p.evaluate(()=>{const m=PLOTS.map,ll=new maplibregl.LngLat(16.85455,54.58799);m.fire('click',{point:m.project(ll),lngLat:ll,originalEvent:{target:m.getCanvas()}});});
 await p.waitForFunction(()=>PLOTS_GMINY.current()==='2212011'&&PLOTS.currentTab()==='gmina');assert.equal(await p.locator('#placePlans').count(),0);await p.waitForFunction(()=>!PLOTS.map.isMoving());
 await p.evaluate(()=>PLOTS.map.jumpTo({center:[16.85455,54.58799],zoom:17}));
 await p.evaluate(()=>{const m=PLOTS.map,ll=new maplibregl.LngLat(16.85455,54.58799);m.fire('click',{point:m.project(ll),lngLat:ll,originalEvent:{target:m.getCanvas()}});});
 await p.locator('#card h2').filter({hasText:'538/6'}).waitFor();{const s=(await p.locator('#card>.place-section>summary').allInnerTexts()).join('|');for(const n of ['Dane działki','MPZP i plany ogólne','Teren i otoczenie'])assert.ok(s.includes(n),n+': '+s);}
 await p.locator('#placePlans').evaluate(e=>e.parentElement.open=true);await p.waitForFunction(()=>document.getElementById('placePlans').textContent.includes('12 m'));
 assert.equal(await p.evaluate(()=>window.bad),undefined);assert.equal(await p.locator('#placePlans script').count(),0);assert.equal(await p.locator('#placePlans .plan-result').count(),3);
 await p.evaluate(()=>{PLOTS.tab('info');PLOTS.snap('full');});await p.waitForTimeout(350);assert.equal(await p.locator('[data-open-distance]').first().isVisible(),false,'przycisk wyłączonego modułu jest ukryty');await p.screenshot({path:zrzut('dzialka-planowanie.png')});
 await p.evaluate(()=>DistanceModule.open(PLOTS.currentPlace()));await p.waitForFunction(()=>DistanceModule.isOpen());assert.equal(await p.locator('#panel').isVisible(),false);
 // Bez kategorii moduł zaczyna od jej wyboru.
 await p.locator('#distancePanel [data-net="szkola"]').first().click();assert.equal(await p.locator('#networkSelect').inputValue(),'szkola');
 // Trzy najbliższe obiekty liczą się same i mapa dopasowuje się do nich; dopiero potem przybliżamy widok do budynków.
 await p.waitForFunction(()=>document.querySelectorAll('[data-facility]').length===3,null,{timeout:60000});await p.waitForTimeout(600);await p.waitForFunction(()=>!PLOTS.map.isMoving());await p.evaluate(()=>PLOTS.map.jumpTo({center:[16.8619,54.5803],zoom:15}));
 await p.waitForFunction(()=>PLOTS.map.getSource('distance-buildings')._data.features.length>30,{timeout:30000});
 const all=await p.evaluate(()=>PLOTS.map.getSource('distance-buildings')._data.features);assert.ok(all.every(f=>Number.isInteger(f.properties.index)));
 assert.equal(await p.locator('#walkingMinutes').getAttribute('max'),'60');await p.locator('[data-distance-mode="within"]').click();await p.locator('#walkingMinutes').fill('15');await p.waitForFunction(()=>document.getElementById('buildingStatus').textContent.includes('do 15 min'));
 assert.ok((await p.evaluate(()=>PLOTS.map.getSource('distance-buildings')._data.features)).every(f=>f.properties.minutes>=0&&f.properties.minutes<=15));
 await p.locator('[data-distance-mode="outside"]').click();await p.locator('#walkingMinutes').fill('60');await p.waitForFunction(()=>document.getElementById('buildingStatus').textContent.includes('ponad 60 min'));
 assert.ok((await p.evaluate(()=>PLOTS.map.getSource('distance-buildings')._data.features)).every(f=>f.properties.code!==255&&f.properties.minutes>60));
 await p.locator('[data-distance-mode="all"]').click();await p.waitForFunction(()=>PLOTS.map.getSource('distance-buildings')._data.features.length>30);
 await p.waitForFunction(()=>!PLOTS.map.isMoving());await p.screenshot({path:zrzut('odleglosci-budynki.png')});
 await p.locator('[data-facility]').first().waitFor({timeout:60000});assert.equal(await p.locator('[data-facility]').count(),3);
 await p.locator('[data-facility]').first().click();assert.match(await p.locator('#distanceSelection a').first().getAttribute('href'),/google.com\/maps/);assert.equal(await p.evaluate(()=>DistanceModule.isOpen()),true);
 await p.locator('[data-distance-back]').click();assert.equal(await p.evaluate(()=>PLOTS.currentPlace()),null);assert.equal(await p.locator('#card h2').count(),0);assert.equal(await p.evaluate(()=>PLOTS.map.getSource('distance-buildings')._data.features.length),0);
 await p.evaluate(()=>PLOTS.snap('half'));await p.waitForTimeout(400);await p.locator('#layersFab').click();for(const stan of ['groups','outline']){await p.locator('label.sw').filter({has:p.locator('#lyrParcelColors')}).click();assert.equal(await p.evaluate(()=>PLOTS.store.get('parcelColors')),stan);}
 assert.ok(await p.locator('.layer-section:visible').count()>=15);assert.equal(await p.locator('#networkSelect').isVisible(),false);await p.screenshot({path:zrzut('warstwy-uproszczone.png')});await p.keyboard.press('Escape');
 await p.locator('#tab-gmina').click();await p.locator('[data-gmina-details]').click();assert.ok(await p.locator('.metric-section').count()>=6);const kategorii=await p.locator('#dataCategories button').count();assert.ok(kategorii>=20);assert.equal(await p.locator('#dataCategories button>.ic').count(),kategorii);
 await p.locator('[data-category="Ludność"]').click();assert.ok(await p.locator('.indicator-card').count()>=6);
 await p.screenshot({path:zrzut('gmina-wskazniki.png')});assert.deepEqual(errors,[]);console.log('Scale-aware place cards, point planning, independent walking module, sample building times and continuous walking slider, nearest 3, Google, palette and grouped indicators: passed');
});
