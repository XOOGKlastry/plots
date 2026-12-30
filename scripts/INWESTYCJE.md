# Polski Atlas – planowanie inwestycji

## Działki i plany
- Publiczny Atlas pokazuje na żywo granice i numery działek z usługi GUGiK KIEG (WMS, EPSG:3857, warstwy `dzialki,numery_dzialek`): https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaEwidencjiGruntow
- 30.12.2026 GetCapabilities z origin GitHub Pages: 200, CORS *, obie warstwy w wykazie, EPSG:3857. GetMap w okolicy Tychów (18.99,50.10), bbox 700×700 m w Web Mercator, PNG 512×512: 200, CORS *, 34 286 bajtów, 21 597 pikseli z alfa >0. Dane na żywo mogą być niekompletne zależnie od powiatu; nie traktować pustej odpowiedzi jako braku działek.
- Źródło i warunki usługi: https://www.geoportal.gov.pl/pl/dane/ewidencja-gruntow-i-budynkow-egib/. Nie pobieramy masowo danych właścicieli, nie dublujemy krajowej ewidencji, nie obchodzimy kodów dostępu w wydaniu z własnym serwerem.
- Wybranie modułu inwestycji włącza oficjalne granice działek, które są rysowane po przybliżeniu. Wydanie z działkami nadal wykorzystuje istniejący mechanizm dostępu.

## Zasady warstw
- WPF: plan finansowy samorządu (krajowy), nie lokalizacja działek; dodatkowy pilotaż Tychy oznacza konkretny obiekt i działkę zawierającą punkt, nie pełny teren robót.
- PSI: granice właściwości obszarowych zarządzających, nie automatyczna ulga podatkowa, nie oferta gruntu. Rok obowiązywania i źródło prawne przy legendzie.
- GUNB: wnioski, decyzje i zgłoszenia RWDZ, nie gotowe inwestycje; pokrycie geokodowania nie zawsze pełne. Dopasowanie działki jest informacją o lokalizacji, nie zatwierdzonej geometrii inwestycji.
- KRZ: oddzielna karta statusu i oficjalne odnośniki; nie prezentujemy składników masy upadłości jako dostępnych ofert, nie publikujemy danych osób fizycznych. Projekt wniosku o ponowne wykorzystanie w KRZ-INWESTYCJE.md, nie wysłano.
- Każde źródło ma własną skalę przestrzenną i czasową. Warstwy pełnoobszarowe nie zasłaniają siebie wzajemnie, można łączyć je z granicami działek i warstwami punktowymi.

## Zintegrowany stan publikacji 30.12.2026
- WPF: 2479 gmin × 2026–2029, stan MF 30.09.2026, gospodarka finansowa wyrażona udziałem inwestycji w wydatkach. Odrębny pilotaż lokalizacji pływalni w Tychach na podstawie uchwały XXVIII/499/26, oficjalnej mapy miasta i działki ULDK. Metoda: `scripts/wpf_plan.py`.
- PSI: 14 obszarów obsługi, 380/380 powiatów, przełączenie nazewnictwa zarządzających od 1.01.2027 według czasu polskiego, stan prawny w legendzie. Wybrane ogłoszenia SSE: 7 rzeczywistych poligonów ULDK w 3 pakietach (Skarbimierz i dwa w Szczecinie), 9,8981 ha razem; punkty orientacyjne przy oddaleniu, granice od 13. Niepełne pokrycie. Zob. `docs/data/inwestycje/psi-README.md`.
- GUNB: lokalne uzupełnienie Tychów, 4005 wiarygodnych powiązań dokument–działka, 1857 spraw, 3189 aktualnych działek EGiB, 824 wiersze bez wiarygodnego przypisania. Dane 2021–29.12.2026, EGiB 30.12.2026. Przybliżenie pokazuje obrysy (nie obrys robót) i punkty; kliknięcie działki wyświetla wszystkie przypisane dokumenty i odnośniki do RWDZ. Przykład okolica ul. Tołstoja: 36 powiązań w promieniu 500 m od 30.12.2023. Krajowe kafle pozostają niepełne (audyt wykazał także brak Katowic). Zob. `docs/data/gunb/README.md`.
