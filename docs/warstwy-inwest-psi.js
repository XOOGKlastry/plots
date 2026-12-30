/* Polska Strefa Inwestycji: obszary właściwości zarządzających, NIE działki ofertowe.
   Dane: GUGiK PRG / GranicaPowiatu, Dz.U. 2018 poz. 1698 i Dz.U. 2026 poz. 1641. */
window.WARSTWY_INWEST_PSI = (() => {
  'use strict';
  const OLD = 'https://eli.gov.pl/eli/DU/2018/1698', NEW = 'https://eli.gov.pl/eli/DU/2026/1641';
  const PAIH = 'https://baza.paih.gov.pl/';
  const ZONES = [
    ['SSE EURO-PARK MIELEC','ARP S.A. – obszar 1','#316c7a'],
    ['Tarnobrzeska SSE EURO-PARK WISŁOSAN','ARP S.A. – obszar 2','#85963c'],
    ['Katowicka SSE','Katowicka SSE','#b04b55'],
    ['Kostrzyńsko-Słubicka SSE','Kostrzyńsko-Słubicka SSE','#7c559d'],
    ['Krakowski Park Technologiczny','Krakowski Park Technologiczny','#c07029'],
    ['Legnicka SSE','Legnicka SSE','#4a8272'],
    ['Łódzka SSE','Łódzka SSE','#477ab3'],
    ['Słupska SSE','Pomorska Agencja Rozwoju Regionalnego','#ca8b48'],
    ['Pomorska SSE','Pomorska SSE','#548788'],
    ['Kamiennogórska SSE Małej Przedsiębiorczości','Kamiennogórska SSE Małej Przedsiębiorczości','#718b50'],
    ['SSE Starachowice','SSE Starachowice','#9b6bb3'],
    ['Suwalska SSE','Suwalska SSE','#ca796d'],
    ['Wałbrzyska SSE INVEST-PARK','Wałbrzyska SSE INVEST-PARK','#427693'],
    ['Warmińsko-Mazurska SSE','Warmińsko-Mazurska SSE','#a08f4e']
  ];
  function localDay(date = new Date()) {
    const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const part = t => parts.find(p => p.type === t).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }
  function regime(date = new Date()) {
    return localDay(date) >= '2027-01-01' ? { index: 1, law: NEW, time: 'od 1.01.2027', cite: 'Dz.U. 2026 poz. 1641' } : { index: 0, law: OLD, time: 'do 31.12.2026', cite: 'Dz.U. 2018 poz. 1698' };
  }
  function offerStatus(auction, date = new Date()) {
    const today = localDay(date);
    return today < auction ? 'Termin przed nami – potwierdź w ogłoszeniu' : today === auction ? 'Termin dzisiaj – sprawdź ogłoszenie' : 'Termin minął – sprawdź wynik u organizatora';
  }
  const color = ['match',['get','zone'], ...ZONES.flatMap((z,i) => [i+1,z[2]]),'#667781'];
  function warstwy({ legendRow, note, link, esc }) {
    return [{
      id: 'inv-psi', box: 'investmentLayers', label: 'Polska Strefa Inwestycji – obszary obsługi',
      desc: '14 obszarów obsługi inwestora, 380 powiatów. To nie granice działek ani wykaz ofert.',
      icon: ['factory','#477ab3'], kw: 'strefa strefy ekonomiczne ekonomiczna sse psi inwestycja inwestycje inwestor wsparcie przedsiębiorca arb arp paih ulga',
      url: 'data/inwestycje/psi.geojson?v=1', fillClick: true, attr: 'GUGiK PRG; Dz.U. 2018 poz. 1698; Dz.U. 2026 poz. 1641',
      layers: s => [
        {id:'x-inv-psi',type:'fill',source:s,maxzoom:12,paint:{'fill-color':color,'fill-opacity':['interpolate',['linear'],['zoom'],5,.55,10,.26,12,.12]}},
        {id:'x-inv-psi-o',type:'line',source:s,maxzoom:12,noClick:true,paint:{'line-color':color,'line-opacity':.95,'line-width':1.4}}
      ],
      legend: () => { const r = regime(); return note('Obszary obsługi inwestora (' + r.time + '). Przy dużym zbliżeniu warstwa znika, bo jej granice są poglądowe.') + legendRow(ZONES.map(z => [z[2],z[r.index],'box'])) + note('To nie granice specjalnych stref ekonomicznych, działki na sprzedaż ani obietnica ulgi podatkowej. Granice GUGiK PRG z 30.12.2026 r., uproszczone do mapy przeglądowej.') + `<p class="small">${link(r.law,r.cite)} · ${link(PAIH,'Oficjalna baza terenów inwestycyjnych PAIH')}</p>`; },
      card: p => { const z=ZONES[Number(p.zone)-1]; if(!z) return null; const r=regime(); return {title:z[r.index],src:`GUGiK PRG; ${r.cite}`,body:`<p><b>Obszar obsługi: ${esc(r.time)}</b></p><p>${esc(String(p.countyCount))} powiatów i miast na prawach powiatu.</p><p>Skontaktuj się z zarządzającym strefą, aby sprawdzić warunki wsparcia konkretnej inwestycji. Mapa nie potwierdza dostępności działek ani ulg.</p><p>${link(r.law,'Podstawa prawna')} · ${link(PAIH,'Wyszukaj tereny inwestycyjne (PAIH)')}</p>`}; }
    }, {
      id: 'inv-tereny', box: 'investmentLayers', label: 'Działki SSE – wybrane ogłoszenia',
      desc: '7 działek w 3 zweryfikowanych ogłoszeniach. Zasięg niepełny, stan weryfikacji 30.12.2026.',
      icon: ['map-pin','#cc6b27'], kw: 'działki działka teren tereny sprzedaż przetarg aukcja strefa ekonomiczna sse inwestycyjne nieruchomości',
      url: 'data/inwestycje/psi-oferty.geojson?v=1', fillClick:true, attr:'GUGiK ULDK; Wałbrzyska SSE INVEST-PARK; UM Szczecin',
      layers:s=>{
        const c=['case',['<',['get','auction'],localDay()],'#868e96','#ae5a24'];
        return [
          {id:'x-inv-tereny-p',type:'circle',source:s,maxzoom:13,filter:['==',['get','kind'],'offer'],paint:{'circle-color':c,'circle-radius':['interpolate',['linear'],['zoom'],5,5,11,8],'circle-stroke-width':2,'circle-stroke-color':'#fff'}},
          {id:'x-inv-tereny',type:'fill',source:s,minzoom:13,filter:['==',['get','kind'],'parcel'],paint:{'fill-color':c,'fill-opacity':.4}},
          {id:'x-inv-tereny-o',type:'line',source:s,minzoom:13,filter:['==',['get','kind'],'parcel'],noClick:true,paint:{'line-color':c,'line-width':2}}
        ];
      },
      legend:()=>legendRow([['#ae5a24','termin ogłoszony (potwierdź aktualność)','box'],['#868e96','termin minął, wynik niezweryfikowany','box']])+note('Wybrane ogłoszenia: 7 działek, 3 oferty. Sprawdzono 30.12.2026 r. W oddaleniu kropka oznacza ogłoszenie, po przybliżeniu – granice konkretnych działek GUGiK ULDK. Dawna przynależność do SSE nie gwarantuje ulgi po 31.12.2026. Nie jest to pełny wykaz działek dostępnych na sprzedaż.')+`<p>${link(PAIH,'Więcej ofert w bazie PAIH')}</p>`,
      card:p=>{
        // Only a known official source URL can produce an external link.
        const href=String(p.source || ''); if(!/^https:\/\/(invest-park\.com\.pl|miastooferuje\.szczecin\.eu)\//.test(href)) return null;
        return {title:String(p.title),src:'Oficjalne ogłoszenie; GUGiK ULDK',body:`<p><b>${esc(offerStatus(p.auction))}</b></p><p>Ogłoszenie: ${esc(p.published)} · Aukcja / przetarg: ${esc(p.auction)}</p><p>Strefa wg ogłoszenia: ${esc(p.zone)}</p>${p.parcel ? `<p>Działka: <b>${esc(p.parcel)}</b></p>` : ''}<p>Powierzchnia całej oferty (${esc(String(p.parcelCount))} działki): <b>${esc(Number(p.packageHa).toLocaleString('pl-PL',{maximumFractionDigits:4}))} ha</b></p><p>Zweryfikowano: ${esc(p.verified)}. Dostępność i warunki wymagają sprawdzenia u organizatora.</p><p>${link(href,'Pełne ogłoszenie u źródła')}</p>`};
      }
    }];
  }
  return {warstwy,regime,offerStatus,ZONES};
})();
