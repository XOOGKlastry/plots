/* Polski Atlas: inwestycje wg WPF, kwoty planowane. Dane pobierane na żądanie.
 * WPF ogólnopolskie jest zestawieniem JST, NIE rejestrem działek ani robót.
 */
(function (root) {
  "use strict";
  const YEARS = [2026, 2027, 2028, 2029];
  const CLASSES = [
    ["#f5f1fb", "0%"],
    ["#ded6f5", ">0–<10%"],
    ["#b6a4e7", "10–<20%"],
    ["#8064ba", "20–<30%"],
    ["#4f318e", "30% i więcej"],
    ["#aeb4b9", "brak danych"]
  ];
  const MF = "https://www.gov.pl/web/finanse/wieloletnia-prognoza-finansowa9";
  const DATE = "30.09.2026";
  const actual = v => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const share = (total, investment) => actual(total) && total > 0 && actual(investment) && investment <= total ? 100 * investment / total : null;
  const classIndex = p => p === null || !actual(p) ? 5 : p === 0 ? 0 : p < 10 ? 1 : p < 20 ? 2 : p < 30 ? 3 : 4;
  const paint = year => ["match", ["get", "c" + year], ...CLASSES.flatMap(([c], i) => [i, c]), CLASSES[5][0]];
  const pln = n => actual(n) ? n.toLocaleString("pl-PL", {style:"currency",currency:"PLN", maximumFractionDigits:2}) : "Brak danych";
  const pct = n => actual(n) ? n.toLocaleString("pl-PL", {maximumFractionDigits:1}) + "%" : "Brak danych";
  const flat = (id, entry) => {
    const p = {id, n: entry?.n || id, mnp: !!entry?.mnp};
    for (const y of YEARS) {
      const [total, inv, lim] = entry?.y?.[y] || [];
      if (actual(total)) p["t"+y] = total;
      if (actual(inv)) p["i"+y] = inv;
      if (actual(lim)) p["l"+y] = lim;
      const percent = share(total, inv);
      if (percent !== null) p["s"+y] = percent;
      p["c"+y] = classIndex(percent);
    }
    return p;
  };
  const makeGeo = (shapes, data) => ({type:"FeatureCollection", features: shapes.map(s => ({
    type:"Feature", properties:flat(s.id, data.g[s.id]),
    geometry:{type:"MultiPolygon",coordinates:s.polygons}
  }))});
  const warstwy = ({legendRow, note, link, esc, map}) => {
    let year = 2027;
    const line = (k,v) => '<p><span class="muted">'+esc(k)+':</span> <b>'+esc(v)+'</b></p>';
    const budgetLegend = () => '<label>Rok prognozy <select class="bud-metric" aria-label="Rok prognozy WPF">'+YEARS.map(y=>'<option value="'+y+'"'+(y===year?' selected':'')+'>'+y+'</option>').join("")+'</select></label>'+
      legendRow(CLASSES.map(([c,l])=>[c,l,"box"]))+
      note("Udział planowanych inwestycji i zakupów inwestycyjnych w wydatkach ogółem. 2479 gmin, stan WPF MF na "+DATE+". Prognoza, nie wykonanie. Kolor całej gminy oznacza dane finansowe JST, nie lokalizację inwestycji lub działek.");
    const source = "Ministerstwo Finansów, WPF JST, stan "+DATE+"; granice: GUGiK PRG";
    const pilotColor = "#b86b16";
    return [
      {id:"inv-wpf-projekty",box:"investmentLayers",label:"WPF · lokalizacje przedsięwzięć (pilotaż Tychy)",
       desc:"Zweryfikowana lokalizacja jednego miejskiego przedsięwzięcia; osobno działka zawierająca punkt obiektu",
       kw:"wpf przedsięwzięcia inwestycje tychy pływalnia edukacji działka zakres lokalizacja budżet planowanie inwestycji",
       icon:["buildings",pilotColor], url:"data/wpf/projekty.geojson", fillClick:true, bezListy:true,
       attr:"BIP UM Tychy · UM Tychy · GUGiK ULDK",
       layers:s=>[
        {id:"x-inv-wpf-projekty-f",type:"fill",source:s,minzoom:13,filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":pilotColor,"fill-opacity":.18}},
        {id:"x-inv-wpf-projekty-l",type:"line",source:s,minzoom:13,filter:["==",["geometry-type"],"Polygon"],paint:{"line-color":pilotColor,"line-width":2,"line-dasharray":[2,1.3]},noClick:true},
        {id:"x-inv-wpf-projekty",type:"circle",source:s,minzoom:5,filter:["==",["geometry-type"],"Point"],paint:{"circle-color":pilotColor,"circle-radius":["interpolate",["linear"],["zoom"],5,5,14,9],"circle-stroke-color":"#fff","circle-stroke-width":2}} ],
       legend:()=>legendRow([[pilotColor,"1 publiczne przedsięwzięcie (Tychy)"],[pilotColor,"działka z punktem obiektu, od powiększenia 13","dash"]])+note("Pilotaż, nie ogólnokrajowy rejestr. WPF uchwalona 26.11.2026; lokalizacja z oficjalnej mapy miasta; działka z ULDK. Obrys działki nie jest potwierdzonym zakresem inwestycji."),
       card:p=>({title:p.n,blisko:true,src:"BIP Tychy · uchwała XXVIII/499/26, zał. 2, pozycja 1.2.2.1 · UM Tychy · GUGiK ULDK",
          body:line("Adres",p.address)+line("Lata realizacji wg WPF",p.years)+line("Łączne nakłady wg WPF",pln(p.total))+line("Limit 2026",pln(p.y2026))+line("Limit 2027",pln(p.y2027))+line("Działka z punktem obiektu",p.parcel)+
          '<p class="small muted">'+esc(p.parcelNote)+' Kwoty planowane, według uchwały z 26.11.2026; nie stan realizacji.</p><p>'+link(p.sourceWpf,"WPF – wykaz przedsięwzięć")+' · '+link(p.sourceAddress,"Potwierdzenie adresu")+' · '+link(p.sourcePoint,"Oficjalna lokalizacja")+' · '+link(p.sourceParcel,"Sprawdź działkę w ULDK")+'</p>'})},
      {id:"inv-wpf",box:"investmentLayers",label:"WPF · plany inwestycyjne gmin",
       desc:"Plan finansowy 2479 gmin i miast na prawach powiatu: udział inwestycji w wydatkach, lata 2026–2029",
       kw:"wpf wieloletnia prognoza finansowa planowane wydatki majątkowe inwestycje zakupy limity przedsięwzięć budżet gminy finanse samorząd",
       icon:["bank","#8064ba"],url:"data/wpf/plany.json",fillClick:true,bezListy:true,
       attr:"Ministerstwo Finansów WPF · © GUGiK PRG",
       fetch:async()=> {
         const [data,shapes] = await Promise.all([fetch("data/wpf/plany.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}),root.MunicipalityContext.ready()]);
         return makeGeo(shapes,data);
       },
       layers:s=>[{id:"x-inv-wpf",type:"fill",source:s,maxzoom:13,paint:{"fill-color":paint(year),"fill-opacity":.60}},
        {id:"x-inv-wpf-l",type:"line",source:s,maxzoom:13,paint:{"line-color":"#645b80","line-width":["interpolate",["linear"],["zoom"],5,.15,9,.5],"line-opacity":.55},noClick:true}],
       legend:budgetLegend,
       legendInit:box=>{const sel=box.querySelector("select"); if(sel)sel.onchange=()=>{ const v=Number(sel.value);if(!YEARS.includes(v))return;year=v;if(map.getLayer("x-inv-wpf"))map.setPaintProperty("x-inv-wpf","fill-color",paint(year)); };},
       card:p=>({title:p.n+" · WPF "+year,blisko:true,src:source,
         body:line("Udział inwestycji i zakupów",pct(p["s"+year]))+line("Inwestycje i zakupy inwestycyjne",pln(p["i"+year]))+line("Wydatki ogółem",pln(p["t"+year]))+line("Limity wydatków majątkowych na przedsięwzięcia wieloletnie",pln(p["l"+year]))+
         '<p class="small muted">Kwoty planowane w PLN, nie wykonanie. Wydatki na przedsięwzięcia wieloletnie mogą różnić się od łącznych inwestycji; nie sumować tych pozycji. Dane obejmują całą jednostkę, nie wskazują konkretnej działki. '+(p.mnp?'Miasto na prawach powiatu: łącznie zadania gminne i powiatowe.':'')+'</p><p>'+link(MF,"Oryginalny arkusz i objaśnienia MF")+'</p>'})}
    ];
  };
  const api = {warstwy,makeGeo,share,classIndex,paint,flat,YEARS,CLASSES};
  if(typeof module==="object" && module.exports)module.exports=api;
  if(root)root.WARSTWY_WPF=api;
})(typeof window==="undefined"?null:window);
