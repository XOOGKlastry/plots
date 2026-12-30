# KRZ – źródło ofert sprzedaży nieruchomości (stan 30.12.2026)

## Stan integracji

**Oczekuje na ustalenie warunków ponownego wykorzystania – nie publikujemy warstwy z danymi dłużników ani nie pokazujemy liczby 0.** Pokrycie ofert jest nieznane, nie oznacza braku ofert w okolicy.

Sprawdzono publiczny interfejs KRZ (wersja 1.23.004 z 29.12.2026). Dostęp bez logowania:
- [Portal Publiczny przez PRS](https://prs.ms.gov.pl/krz).
- [Wyszukiwanie składników masy upadłości](https://krz.ms.gov.pl/#!/application/KRZPortalPUB/1.9/KrzRejPubGui.WyszukiwanieSkladnikowMasy?params=JTdCJTdE&itemId=item-4&seq=0): Parametry składnika → Rodzaj „2. Nieruchomość” → Typ „Grunty” → miejscowość. Statusy „Aktualny/Usunięty” opisują składnik masy, **nie jego dostępność do kupienia**.
- [Tablica obwieszczeń](https://krz.ms.gov.pl/#!/application/KRZPortalPUB/1.9/KrzRejPubGui.TablicaObwieszczen?params=JTdCJTdE&itemId=item-1&seq=0): zakres dat i kategoria upadłościowa „Masa upadłości”; trzeba indywidualnie potwierdzić, czy ogłoszenie rzeczywiście jest ofertą sprzedaży konkretnej nieruchomości.
- [Podręcznik KRZ, rozdział 9](https://krz-info-prod.apps.ocp.prod.ms.gov.pl/krz-help/KRZ_PP_Podr%C4%99cznik_u%C5%BCytkownika_v1.05_20241121.pdf#page=48).
- [FAQ Ministerstwa – API nadal planowane](https://www.gov.pl/web/sprawiedliwosc/8-czy-planuja-panstwo-realizacje-api-w-systemie-krz). Nie znaleziono udokumentowanego publicznego API do eksportu tych ofert; interfejs użytkownika nie jest równoważny warunkom masowego pobierania i ponownej publikacji.
- [FAQ Ministerstwa – przeznaczenie danych i anonimizacja](https://www.gov.pl/web/sprawiedliwosc/13-czy-informacje-uzyskane-mozna-z-krz-wykorzystac-do-celow-statystycznych-i-badan-naukowych).
- [Warunki Ministerstwa dotyczące ponownego wykorzystywania](https://www.gov.pl/web/sprawiedliwosc/ponowne-wykorzystywanie), wersja 4.0 z 27.11.2026: opisuje sytuacje wymagające wniosku, wskazanie celu, formatu, okresu dostępu i zasad przetwarzania. Na podstawie dostępnych materiałów nie potwierdzono zasad automatycznego pobierania/publicznej mapy ofert KRZ. Nie obchodzimy zabezpieczeń ani nie używamy nieudokumentowanych endpointów.

## Kontrakt przyszłej warstwy

Publikować wyłącznie aktualne, wyraźnie oferowane na sprzedaż działki inwestycyjne, najlepiej dotyczące podmiotów prawnych; bez nazwisk, PESEL, informacji o zadłużeniu, prywatnych adresów, udziałów związanych z mieszkaniami osób fizycznych, numerów ksiąg wieczystych, numerów kont bankowych i danych kontaktowych.
Jeżeli wyniki pozwalają zidentyfikować osoby fizyczne po położeniu, nie publikować ich w mapie. Nie tworzyć mapy wszystkich składników masy upadłości.

Do importu kwalifikować dane tylko ze źródła, którego zasady ponownego wykorzystania pozwalają na to. Każda oferta ma identyfikator niebędący numerem sprawy osoby fizycznej, typ i zakres prawa (własność/użytkowanie wieczyste/udział), wprost podaną ofertę sprzedaży, datę publikacji, termin składania ofert, status oraz URL źródła, datę sprawdzenia; cenę minimalną i powierzchnię przypisywać do **całego przedmiotu sprzedaży** (pakiet działek), nie duplikować ceny na każdej działce. Wycena nie oznacza ceny wywoławczej. Trzymać datę i stan źródła, uwzględniać odwołanie/zmianę terminu i po upływie terminu oznaczyć ofertę jako zakończoną bez przesądzania, czy doszło do sprzedaży.

Geometrię dołączać dopiero po weryfikacji pełnego identyfikatora EGiB: [specyfikacja ULDK GUGiK](https://uldk.gugik.gov.pl/opis.html), `GetParcelById`, `result=teryt,commune,region,parcel,geom_wkt`, jawny `srid=4326` do mapy, EPSG:2180 do obliczania pola. W przypadku dopasowania tylko po nazwie obrębu/numerze użyć `GetParcelByIdOrNr` jedynie do wyszukania kandydatów; zweryfikować gminę, obręb i powierzchnię oraz ponownie pobrać po dokładnym ID. Powiatowe usługi mogą nie mieć kompletnego pokrycia. Brak lub niejednoznaczność geometrii => odłożyć do weryfikacji, nie używać środka gminy lub szacowanego punktu.

GeoJSON: Polygon/MultiPolygon, skończone współrzędne w odpowiednim zasięgu, poprawna topologia, jawne źródło geometrii i data, stabilne identyfikatory, raport odrzuconych rekordów. Klasy mapy: wyłącznie aktywna oferta po weryfikacji, zakończona/wycofana osobno; źródłowa data i ograniczone pokrycie. Nie składać ofert i nie prezentować kalkulacji zwrotu inwestycji.

## Alternatywa: publiczne ogłoszenia kancelarii syndyka (nie KRZ)

Sprawdzony przykład techniczny z [ogłoszenia kancelarii PMR z 8.12.2026](https://pmrsa.pl/oferta-sprzedazy-nieruchomosci-w-postepowaniu-bm-kobylin-sp-z-o-o-w-upadlosci/) dla spółki – oferta dotycząca trzech pakietów nieruchomości komercyjnych, łącznie sześciu działek, z terminem składania ofert wskazanym na 25.01.2027. Nie zweryfikowano późniejszego odwołania. Nie jest to otwarty zbiór KRZ; dane nie zostały opublikowane na mapie. Wykonane 30.12.2026 testy ULDK po pełnych ID zwróciły sześć zamkniętych pierścieni Polygon w EPSG:2180 oraz zgodną gminę/obręb; kontrola pola metodą shoelace (nie pełna walidacja topologiczna) dała:
- Góra, obręb Góra: pakiet 020401_4.0001.111/1, 020401_4.0001.111/2, 020401_4.0001.216/6 – 63 934 m² wg geometrii wobec 64 026 m² z ogłoszenia.
- Bruczków, Borek Wielkopolski: 300401_5.0002.9/2 – 21 934 m² wobec 21 864 m² z ogłoszenia.
- Radzie, Wydminy: 280610_2.0011.14/21, 280610_2.0011.14/23 – 37 035 m² wobec 37 050 m² z ogłoszenia.

Wnioski: ULDK działa dla właściwego ID, ale „Góra 111/1” zwróciło 3 kandydatów w różnych gminach, a „Góra 111/2” – 4. Dobór po samym numerze lub nazwie jest niedopuszczalny. Rozbieżności powierzchni nie należy nadpisywać. Przed osobną publikacją pilotowej mapy z ofert kancelarii trzeba uzgodnić źródło/warunki oraz zweryfikować aktualność, prawo, pełną topologię i zakres oferty.

## Wniosek o ponowne wykorzystywanie – projekt, nie wysłano

Adresat: Ministerstwo Sprawiedliwości, [informacja publiczna](https://www.gov.pl/web/sprawiedliwosc/ponowne-wykorzystywanie) (informacja.publiczna@ms.gov.pl).

Temat: Warunki ponownego wykorzystywania zanonimizowanych ofert sprzedaży gruntów w KRZ

> Zwracam się z wnioskiem o określenie zasad dostępu i ponownego wykorzystywania informacji o jawnie oferowanych do sprzedaży nieruchomościach gruntowych podmiotów niebędących osobami fizycznymi, z wyłączeniem dłużników indywidualnych, na potrzeby publicznego serwisu mapowego Polski Atlas – moduł planowania inwestycji. 
>
> Proszę o informację, czy istnieje udokumentowane API, plik maszynowo czytelny lub inny dopuszczalny sposób regularnego uzyskiwania wyłącznie danych ofert handlowych, a nie informacji o wszystkich składnikach masy upadłości; w szczególności identyfikator oferty, rodzaj i zakres prawa, jawny identyfikator działki EGiB, gmina, data publikacji, termin składania ofert, cena wywoławcza i zakres ceny, status i link do obwieszczenia. Nie wnioskuję o nazwiska, PESEL, dane kontaktowe, adresy domowe, numery ksiąg wieczystych, dane o zadłużeniu ani informacje o licytacjach osób fizycznych.
>
> Dane byłyby używane do prezentowania na mapie wyłącznie ofert z aktualnym terminem i jednoznacznie zweryfikowaną geometrią GUGiK, z podaniem źródła i daty aktualizacji; oferty zakończone lub wycofane nie byłyby prezentowane jako dostępne. Zakładam publiczne udostępnienie danych, potencjalnie także w serwisie finansowanym komercyjnie. Preferowany format JSON/CSV i aktualizacja dobową przez 12 miesięcy, z możliwością przedłużenia.
>
> Proszę o wskazanie warunków, ograniczeń, zasad odświeżania/usuwania, formatu i ewentualnych opłat, a także czy opisany zakres pozwala na publiczną prezentację z zachowaniem prywatności.

Przed złożeniem wniosku należy uzupełnić dane wnioskodawcy i adres odpowiedzi; nie wysłano korespondencji.

## Integracja UI

`docs/krz-investment-source.js` eksportuje `window.KRZInvestmentSource.cardHtml()` lub `mount(target)`, bez pobierania danych, bez tworzenia warstwy, bez niezweryfikowanej liczby wyników. Linki prowadzą do rzeczywistych publicznych formularzy i PRS. Dodanie karty do modułu inwestycji pozostaje decyzją głównego integratora; jeżeli używana, objąć skrypt aktualizacją page/SW.
