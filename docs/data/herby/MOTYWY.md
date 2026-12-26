# Motywy heraldyczne: indeks dodatnich wskazań

Widok istniejącego witraża PRG: [Herby gmin](https://xoogklastry.github.io/plots/?herby=1),
zakładka **Motywy**. Barwy pozostają oddzielnym sposobem filtrowania.
Polska jest wyświetlana na dotychczasowych granicach gmin i kaflach herbów;
tematy nie zmieniają geometrii ani obrazów. Galeria 64 motywów ma cztery grupy, emoji pomocnicze oraz autentyczne miniatury przykładowych herbów. „Wszystkie zwierzęta i stworzenia” to suma unikalnych gmin z co najmniej jednym udokumentowanym zwierzęcym motywem (w tym stworzeniami mitycznymi). Miniatury pochodzą bez zmian z istniejących pakietów WebP, są pobierane dopiero po wejściu w Motywy i pozostają przykładem, nie pełnym katalogiem. W razie braku zgodnych danych pokazuje się sama ikonka. Po zmianie reprezentatywnego herbu odtwórz je poleceniem `python scripts/herby_miniatury.py`.

**Stan 26.12.2026:** 2479 gmin, 2389 przypisanych wizerunków; 2367 odrębnych
tytułów plików sprawdzonych w otwartym API Wikimedia Commons oraz 606
kategorii lokalnych. 14 opisów urzędowych, 1021 oględzin dokładnych plików
wizerunków (967 z dodatnim oznaczeniem), 639 innych gmin oznaczonych z
metadanych. Łącznie 1620 gmin ma co najmniej jedno wskazanie; 859 nie ma
wskazania (w tym 90 bez wizerunku, 41 lokalnych lub niezweryfikowanych
znaków, 12 bez dostępnych metadanych). Liczby motywów nakładają się. Dwa jawne filtry rozróżniają 769 gmin z przypisanym, lecz dotąd nierozpoznanym wizerunkiem oraz 90 bez przypisanego wizerunku. Brak pliku nie dowodzi, że gmina nie posiada formalnego herbu.

To **nie jest pełny spis wszystkich godeł ani ręczna klasyfikacja
wszystkich obrazów**. Brak wskazania nie oznacza braku symbolu.
W przypadku danych automatycznych dopasowywane są kategorie konkretnych
plików przypisanych w `municipality-crests.json`, jednoznaczne kategorie
nadrzędne z jednym plikiem i bez podkategorii, oraz krótkie opisy o
charakterze blazonu. Nie klasyfikujemy nazw miejscowości (np. Orły, Krzyż
Wielkopolski), historii dawnego herbu, ani nie domyślamy się motywów z
barw. Korona na głowie orła może dać dwa wskazania; krzyż na zwieńczeniu
korony nie był sam w sobie podstawą do wizualnego oznaczenia krzyża.
Po kliknięciu gminy widoczne są typ wskazania, etykiety oraz link źródłowy.

### Odtworzenie i aktualizacja

Z katalogu repozytorium (Python 3.11+, bez dodatkowych zależności):

```sh
python scripts/herby_motywy.py --cache-dir ./herby-cache --checked YYYY-MM-DD
```

Skrypt korzysta z publicznego [API Commons](https://commons.wikimedia.org/w/api.php),
odczytuje dokładne tytuły z manifestu herbów i zapisuje lokalne checkpointy
`files.json` oraz `parents.json` w katalogu cache. Nie nadpisuje działającego
indeksu po nieudanych zapytaniach (chyba że świadomie podano
`--allow-partial`). Można odtworzyć klasyfikację z zachowanego checkpointa
bez zapytań sieciowych: dopisać `--no-fetch`. Nie należy publikować
pobranych pełnych opisów plików. Indeks runtime zawiera tylko klasyfikację,
krótkie nazwy kategorii i odsyłacze do źródeł.

Oględziny są zapisywane w `scripts/herby_motywy_wizualne.json` na podstawie
dokładnego TERYT, nazwy pliku i SHA-256 istniejącego wizerunku WebP.
`reviewed` zapisuje wszystkie obejrzane obrazy, nawet gdy nie przypisano
żadnego z obecnie wspieranych motywów; `entries` to wyłącznie pewne dodatnie
wskazania. Zmiana danych obrazu unieważnia stary wynik oględzin. Wskazania
z opisów urzędowych są jawnie wpisane w generatorze jako odrębne źródła.
Kolejna seria oględzin powinna rozpocząć się od jednostek spoza `reviewed`
lub od obrazów, których suma kontrolna się zmieniła.

Po kolejnej serii oględzin nie trzeba ponownie pobierać metadanych. Po
uzupełnieniu pliku `herby_motywy_wizualne.json` można wykonać:

```sh
python scripts/herby_motywy.py --visual-only --checked YYYY-MM-DD
```

Scalenie korzysta z istniejącego opublikowanego indeksu, zachowuje
oddzielne dodatnie wskazania oraz kategorie Commons i odtwarza wskazania
wizualne tylko dla zgodnego pliku i SHA-256. Data `metadataChecked` nie
zmienia się podczas takiego scalenia. Zmienione nazwy plików lub nowe
kody TERYT wymagają ponownego zbadania i nie dziedziczą starych oznaczeń.

Testy: `node --test tests/herby-motywy.test.cjs tests/herby-witraz.test.cjs`
i pełne `npm test`. Dane heraldyczne nie używają nowej projekcji ani
nowych granic; istniejące geometrie PRG i obrazy zachowują własne źródła.


### Brakujące wizerunki

26.12.2026 przejrzano katalog adresów urzędowych wszystkich 90 gmin
bez przypisanego herbu oraz nazwy 3009 plików Commons zaczynających się
od `POL gmina`. Oddzielono gminy wiejskie od miast o tej samej nazwie.
W `braki.json` zapisano 10 datowanych ustaleń (projekty, procedury,
znaki promocyjne i niepotwierdzone wzory), także linki do źródeł.
Nie ustalono nowego wizerunku spełniającego jednocześnie wymogi
aktualności, właściwej gminy i formalnego ustanowienia. Pozostałe braki
nie są dowodem braku herbu. Ustalenie pokazuje się na karcie gminy
bez wizerunku; generator nie przypisuje mu motywów.


### Kolejna seria 26.12.2026

Obejrzano ostatnie 281 dotąd nierozpoznanych, nieobejrzanych wizerunków
z istniejących pakietów WebP (267 nowych dodatnich wskazań). Ponownie
przejrzano 137 obrazów bez tagów po rozszerzeniu słownika (92 nowe
wskazania). 851 różnych obrazów ma teraz udokumentowane oględziny,
a 1459 gmin co najmniej jeden motyw. Nowe kategorie obejmują m.in. wilki,
lisy, psy, raki, pszczoły, węże, poroża, postacie, głowy, liście, litery,
fale, góry, serca, kotwice, dzwony, wiatraki, mitry i pastorały.
Przykłady zweryfikowane dodatkowo w opisach urzędowych: [Międzylesie](https://miedzylesie.pl/download/attachment/43136/uchwala-nr-xii-63-19-w-spr-statutu-gminy-miedzylesie.pdf#page=2), [Radowo Małe](https://radowomale.pl/aktualnosci/herb-gminy-radowo-male.html),
[Bielice](https://bip.bielice.com.pl/artykul/herb-i-flaga),
[Iłowa](https://www.ilowa.pl/swieto/miedzynarodowy-dzien-psa/),
[Łaziska Górne](https://bip.laziska.pl/herb-flaga-hejnal) (liście lipy,
nie serca). Pozostało 832 nierozpoznanych wizerunków bez lokalnego
pakietu, 45 już obejrzanych bez wspieranego motywu oraz 53 lokalne,
niezweryfikowane lub z brakującymi metadanymi. Nie zgadujemy gatunków
z nazwy miejscowości; „Pozostałe ptaki” jest osobnym motywem wizualnym,
nie pełną sumą wszystkich ptaków.


### Oględziny wizerunków dociąganych z Wikimedia Commons

Po wyczerpaniu nieobejrzanych nierozpoznanych wizerunków lokalnych
pobrano pierwsze 70 dokładnych plików z Commons, wskazanych przez
manifest Atlasu i API `imageinfo`; 68 nowych dodatnich oznaczeń.
Łącznie 1527 gmin oznaczono, 921 różnych obrazów obejrzano. 762
nieoznaczone pliki bez lokalnego packa jeszcze czekają na oględziny.
W `scripts/herby_motywy_zdalne/` znajdują się niewysyłane do przeglądarki
archiwa źródłowe (aktualny tytuł, TERYT, numer strony Commons, sygnatura
SHA-1 i data oryginału, adres źródła i miniatury, dane licencji i autora,
SHA-256 pobranego pliku i bezstratnego WebP przygotowanego do oględzin).
Generator weryfikuje tożsamość bieżącego pliku manifestu i hash dokładnego
wizerunku oglądanego, a test sprawdza te bajty. Zmiana pliku w manifeście
unieważnia obserwację; rewizje Commons wymagają okresowej ponownej kontroli.
Wizerunki z oficjalnych lub niepotwierdzonych źródeł nie są automatycznie
pobierane z przypadkowo dopasowanych wyników wyszukiwania.

Kolejny zbiór do rzeczywistych oględzin (Python z Pillow):

```sh
python scripts/herby_pobierz_do_ogledzin.py --out ./herby-oględziny --limit 70
```

Skrypt nie przypisuje motywów i nie modyfikuje manifestu. Po przejrzeniu
arkuszy kontaktowych należy zachować `evidence.json` w podzielonych
archiwach pod `scripts/herby_motywy_zdalne/` (unikalny TERYT, exact file,
SHA-256 oraz `kind: commons` w `reviewed`). Udokumentowane oznaczenia
trafiają do `entries`; potem używa się tego samego generatora visual-only.


### Kolejna partia zdalna, 26.12.2026 (14:00)

Pobrano i obejrzano następnych 100 dokładnych plików wskazanych przez
manifest; dodano 93 nowe dodatnie wskazania. W 7 przypadkach nie
przypisano motywów ze wspieranego słownika. 1620 gmin ma rozpoznany
motyw, 1021 różnych wizerunków obejrzano, a 662 nierozpoznane wizerunki
bez lokalnego pakietu nadal czekają na oględziny. Przykładowo [statut
gminy Grudziądz](https://edzienniki.bydgoszcz.uw.gov.pl/WDU_C/2019/2127/akt.pdf#page=2)
potwierdza lisa, sosnę i sadzonkę tytoniową ponad falą. W Kowali i
Nowej Wsi Wielkiej są szable, nie miecze, a Stryszawa ma zakrzywione
noże, więc nie przypisano im motywu miecza na podstawie podobieństwa.
Uzupełniono także datowaną informację o postępowaniu nr 460 dotyczącym
projektu herbu gminy Gzy ([BIP](https://uggzy.bip.org.pl/przetargi/index/id/4/type/2));
nie stanowi ona dowodu uchwalenia wzoru.
