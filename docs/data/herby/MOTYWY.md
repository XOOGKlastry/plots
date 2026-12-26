# Motywy heraldyczne: indeks dodatnich wskazań

Widok istniejącego witraża PRG: [Herby gmin](https://xoogklastry.github.io/plots/?herby=1),
zakładka **Motywy**. Barwy pozostają oddzielnym sposobem filtrowania.
Polska jest wyświetlana na dotychczasowych granicach gmin i kaflach herbów;
tematy nie zmieniają geometrii ani obrazów. Galeria 40 motywów ma cztery grupy, emoji pomocnicze oraz autentyczne miniatury przykładowych herbów. „Wszystkie zwierzęta i stworzenia” to suma unikalnych gmin z co najmniej jednym udokumentowanym zwierzęcym motywem (w tym stworzeniami mitycznymi). Miniatury pochodzą bez zmian z istniejących pakietów WebP, są pobierane dopiero po wejściu w Motywy i pozostają przykładem, nie pełnym katalogiem. W razie braku zgodnych danych pokazuje się sama ikonka. Po zmianie reprezentatywnego herbu odtwórz je poleceniem `python scripts/herby_miniatury.py`.

**Stan 26.12.2026:** 2479 gmin, 2389 przypisanych wizerunków; 2367 odrębnych
tytułów plików sprawdzonych w otwartym API Wikimedia Commons oraz 606
kategorii lokalnych. 14 opisów urzędowych, 570 oględzin dokładnych plików
wizerunków (447 z dodatnim oznaczeniem), 639 innych gmin oznaczonych z
metadanych. Łącznie 1100 gmin ma co najmniej jedno wskazanie; 1379 nie ma
wskazania (w tym 90 bez wizerunku, 41 lokalnych lub niezweryfikowanych
znaków, 12 bez dostępnych metadanych). Liczby motywów nakładają się. Dwa jawne filtry rozróżniają 1289 gmin z przypisanym, lecz dotąd nierozpoznanym wizerunkiem oraz 90 bez przypisanego wizerunku. Brak pliku nie dowodzi, że gmina nie posiada formalnego herbu.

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
