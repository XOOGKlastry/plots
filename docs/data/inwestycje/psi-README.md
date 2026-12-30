# Polska Strefa Inwestycji – obszary obsługi inwestora

Źródła:
- [GUGiK – PRG, GranicaPowiatu (OGC API Features)](https://ogcapi.geoportal.gov.pl/res/ims/maps/PRG/apiFeatures/collections/GranicaPowiatu/items?f=json). Pobrano 30.12.2026 przez 19 stron 20 obiektów. 380 unikalnych kodów powiatów, geometrie w CRS84. PRG to bezpłatne dane PZGiK, źródło: GUGiK.
- [Dz.U. 2018 poz. 1698](https://eli.gov.pl/eli/DU/2018/1698) – obszary właściwości zarządzających do 31.12.2026.
- [Dz.U. 2026 poz. 1641](https://eli.gov.pl/eli/DU/2026/1641) – obszary właściwości zarządzających od 01.01.2027. Przydział 380 powiatów zgodny w obu aktach (z uwzględnieniem zmiany nazwy powiatu jeleniogórskiego na karkonoski). Zmieniają się nazwy zarządzających pozycje 1, 2 i 8; zachowano 14 odrębnych obszarów z wykazu nawet gdy dwa mają tego samego operatora.

`psi-powiaty.json`: kontrolowane powiązanie kodu TERYT powiatu z obszarem, bez luk i duplikatów. `psi.geojson`: złączone geometrie 14 obszarów, transformacja do EPSG:2180, `UnionCascaded`, `SimplifyPreserveTopology(200 m)`, transformacja z powrotem do EPSG:4326 z zapisem GeoJSON w kolejności długość–szerokość. Granice służą wyłącznie do mapy przeglądowej; uproszczenie poszczególnych stref może powodować niewielkie szczeliny lub nałożenia na ich styku. Warstwa jest ukryta przy zoom ≥12. Nie stosować do ustalania statusu działki; mapę wykonano na podstawie stanu PRG z 30.12.2026.

To nie jest zbiór granic SSE wyznaczonych na działkach, nie jest wykazem terenów oferowanych do kupna i nie oznacza prawa do uzyskania wsparcia. Aktualne oferty należy sprawdzić w [oficjalnym generatorze/bazie PAIH](https://baza.paih.gov.pl/). Nie potwierdzono otwartego krajowego rejestru geometrii działek ofertowych do dalszej publikacji, więc nie dodano sztucznych obiektów. 

## Wybrane rzeczywiste oferty (30.12.2026)

`psi-oferty.geojson`: dokładne geometrie siedmiu działek ULDK (CRS84) i trzy punkty orientacyjne (`PointOnSurface` z geometrii pakietu). Trzy pakiety według ogłoszeń:
- [Skarbimierz-Osiedle](https://invest-park.com.pl/aukcja-na-nieruchomosc-skarbimierz-55196-ha/) – 2 działki, 5,5196 ha; aukcja 08.01.2027, ogłoszenie 16.12.2026.
- [Szczecin, Cynkowa](https://miastooferuje.szczecin.eu/2026/10/19/na-sprzedaz-tereny-komercyjne-polozone-w-specjalnej-strefie-ekonomicznej-euro-park-mielec/) – 2 działki, 2,4405 ha; przetarg 18.01.2027, ogłoszenie 19.10.2026.
- [Szczecin, Uranowa](https://miastooferuje.szczecin.eu/2026/12/03/nieruchomosc-pod-uslugi-polozona-w-sse-euro-park-mielec-w-szczecinie-w-rejonie-ulicy-uranowej/) – 3 działki, 1,938 ha; przetarg 04.02.2027, ogłoszenie 03.12.2026.

Metoda: `scripts/psi-oferty.py` – identyfikatory z ogłoszeń, pełne poligony uzyskane przez oficjalne `https://uldk.gugik.gov.pl/?request=GetParcelById&result=teryt,geom_wkt&srid=4326&id=...`. Wszystkie odpowiedzi status 0, zwrócony identyfikator zgodny z zapytaniem; geometrie poprawne, suma pól liczona w EPSG:2180 różni się od powierzchni pakietu w ogłoszeniu o mniej niż 0,1%. Nie publikowano numerów KW, nazwisk ani danych kontaktowych. Status „termin minął” nie oznacza sprzedaży. Stan prawny SSE zmienia się 1.01.2027; przynależność ze źródła opisana jako według ogłoszenia, nie jako aktualna strefa podatkowa. Brak innych ofert nie oznacza ich nieistnienia.
