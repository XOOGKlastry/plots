# Polska Strefa Inwestycji – obszary obsługi inwestora

Źródła:
- [GUGiK – PRG, GranicaPowiatu (OGC API Features)](https://ogcapi.geoportal.gov.pl/res/ims/maps/PRG/apiFeatures/collections/GranicaPowiatu/items?f=json). Pobrano 30.12.2026 przez 19 stron 20 obiektów. 380 unikalnych kodów powiatów, geometrie w CRS84. PRG to bezpłatne dane PZGiK, źródło: GUGiK.
- [Dz.U. 2018 poz. 1698](https://eli.gov.pl/eli/DU/2018/1698) – obszary właściwości zarządzających do 31.12.2026.
- [Dz.U. 2026 poz. 1641](https://eli.gov.pl/eli/DU/2026/1641) – obszary właściwości zarządzających od 01.01.2027. Przydział 380 powiatów zgodny w obu aktach (z uwzględnieniem zmiany nazwy powiatu jeleniogórskiego na karkonoski). Zmieniają się nazwy zarządzających pozycje 1, 2 i 8; zachowano 14 odrębnych obszarów z wykazu nawet gdy dwa mają tego samego operatora.

`psi-powiaty.json`: kontrolowane powiązanie kodu TERYT powiatu z obszarem, bez luk i duplikatów. `psi.geojson`: złączone geometrie 14 obszarów, transformacja do EPSG:2180, `UnionCascaded`, `SimplifyPreserveTopology(200 m)`, transformacja z powrotem do EPSG:4326 z zapisem GeoJSON w kolejności długość–szerokość. Granice służą wyłącznie do mapy przeglądowej; uproszczenie poszczególnych stref może powodować niewielkie szczeliny lub nałożenia na ich styku. Warstwa jest ukryta przy zoom ≥12. Nie stosować do ustalania statusu działki; mapę wykonano na podstawie stanu PRG z 30.12.2026.

To nie jest zbiór granic SSE wyznaczonych na działkach, nie jest wykazem terenów oferowanych do kupna i nie oznacza prawa do uzyskania wsparcia. Aktualne oferty należy sprawdzić w [oficjalnym generatorze/bazie PAIH](https://baza.paih.gov.pl/). Nie potwierdzono otwartego krajowego rejestru geometrii działek ofertowych do dalszej publikacji, więc nie dodano sztucznych obiektów. 
