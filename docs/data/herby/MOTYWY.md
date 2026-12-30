# Motywy heraldyczne: indeks dodatnich wskazań

Widok istniejącego witraża PRG: [Herby gmin](https://xoogklastry.github.io/plots/?herby=1),
zakładka **Motywy**. Barwy pozostają oddzielnym sposobem filtrowania.
Polska jest wyświetlana na dotychczasowych granicach gmin i kaflach herbów;
tematy nie zmieniają geometrii ani obrazów. Galeria 101 motywów ma cztery grupy, emoji pomocnicze oraz autentyczne miniatury przykładowych herbów. „Wszystkie zwierzęta i stworzenia” to suma unikalnych gmin z co najmniej jednym udokumentowanym zwierzęcym motywem (w tym stworzeniami mitycznymi). Miniatury pochodzą z istniejących pakietów WebP lub z dokładnych zapisanych i zweryfikowanych obrazów Commons, są pobierane dopiero po wejściu w Motywy i pozostają przykładem, nie pełnym katalogiem. W razie braku zgodnych danych pokazuje się sama ikonka. Po zmianie reprezentatywnego herbu odtwórz je poleceniem `python scripts/herby_miniatury.py`.

**Stan 30.12.2026 po partii końcowej:** 2479 gmin, 2389 przypisanych wizerunków; 2367 odrębnych tytułów plików sprawdzonych wcześniej w otwartym API Wikimedia Commons oraz 606 kategorii lokalnych. 56 przypadków z urzędowym źródłem (wszystkie również obejrzane i zweryfikowane sumą kontrolną), 2348 oględzin dokładnych plików, 1673 osobne artykuły Wikipedii dopasowane do TERYT; 343 gminy z dodatnimi wskazaniami z opisów Wikipedii; 5 dalszych opisów zastąpiono dokładnymi źródłami urzędowymi z zachowaniem odnośników. Łącznie 2334 gminy z co najmniej jednym udokumentowanym motywem (94,2%); wszystkie 2334 mają już zapis rzeczywistych oględzin. 145 bez wskazania: 55 z przypisanym wizerunkiem (14 obejrzanych bez oznaczenia, 39 lokalnych lub niezweryfikowanych znaków, 2 bez dostępnych metadanych) oraz 90 bez wizerunku. 39 datowanych ustaleń o brakujących wizerunkach. Brak pliku nie dowodzi, że gmina nie posiada formalnego herbu.

To **nie jest pełny spis wszystkich godeł ani ręczna klasyfikacja
wszystkich obrazów**. Brak wskazania nie oznacza braku symbolu.
W przypadku danych automatycznych dopasowywane są kategorie konkretnych
plików przypisanych w `municipality-crests.json`, jednoznaczne kategorie
nadrzędne z jednym plikiem i bez podkategorii, oraz krótkie opisy o
charakterze blazonu. Nie klasyfikujemy nazw miejscowości (np. Orły, Krzyż
Wielkopolski), historii dawnego herbu, ani nie domyślamy się motywów z
barw. Korona na głowie orła może dać dwa wskazania; krzyż na zwieńczeniu
korony nie był sam w sobie podstawą do wizualnego oznaczenia krzyża.
Po kliknięciu gminy widoczne są typ wskazania, etykiety, link źródłowy i bezpośredni odnośnik do osobnego artykułu o herbie, jeśli znaleziony. Artykuł pokazujący inną grafikę jest oznaczony jako kandydat i nie przenosi motywów na bieżący obraz.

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

### Trzecia partia zdalna, 26.12.2026 (18:00)

Pobrano dokładnie 100 wskazanych w manifeście wizerunków z Commons i obejrzano trzy arkusze kontaktowe. Dodano 94 gminy z dodatnim wskazaniem, a 6 pozostawiono bez tagu. Łącznie 1714 gmin oznaczonych, 1121 obejrzanych wizerunków; 562 dotąd nieobejrzanych i nieoznaczonych wizerunków zdalnych bez pakietu, 60 obejrzanych bez dodatniego tagu, 53 pliki lokalne/niezweryfikowane lub brak metadanych, 90 bez przypisanego pliku. Zasięg: 64 motywy; brak wskazania nie oznacza braku symbolu.

Zweryfikowano m.in. [jabłoń i krzyże gminy Jabłonna](https://www.jablonna.lubelskie.pl/gmina/informacje-o-gminie/herb-gminy.html), [trąby myśliwskie (nie wąż) Sieprawa](https://samorzad.gov.pl/web/gmina-siepraw/informacje-o-gminie), [żubra i podkowę gminy Zambrów](https://fs.siteor.com/ugzambrow/article_attachments/attachments/260297/original/Uchwa%C5%82a.268.XXV.21.pdf?1638181897=#page=1), [pelikana gminy Łowicz](https://gminalowicz.pl/herb-i-znaki-gminy/) i [lwa Gardei](https://www.gardeja.pl/asp/pl_start.asp?menu=8&strona=1&sub=3&typ=14). Trawniki mają szable, nie miecze, zgodnie z [opisem gminy](https://trawniki.pl/gmina/).

**Pliki do oddzielnej aktualizacji manifestu i mapy:** Santok (0801062) – plik starego herbu, [nowe symbole](https://santok.pl/asp/nowe-symbole-gminy-santok%2C1%2Cartykul%2C1%2C4557) z 2023 r.; Pomiechówek (1414052) – przypisane logo zamiast [herbu ustanowionego w 2013 r.](https://biparch.pomiechowek.pl/index.php?cmd=zawartosc&id=5212&opt=pokaz); Władysławów (3027092) – dawny herb z 2001 r. zamiast [wzoru ustanowionego w 2022 r.](https://edziennik.poznan.uw.gov.pl/legalact/2022/9201/). Nie nadano im motywów ze starych lub promocyjnych grafik. Podgórzyn (0206082): okrągły znak z muflonem pozostawiono bez klasyfikacji do rozstrzygnięcia relacji z [identyfikacją promocyjną](https://podgorzyn.pl/gmina-podgorzyn/logo-gminy-podgorzyn.html). Strzyżewice przedstawiają krokwie, a nie odrębną literę; w Zgorzelcu jest gród łużycki z bramą, nie wieża. To nie są braki pliku. Nie zmieniano manifestu, barw ani kafli w tej partii.

Dopisano trzy datowane ustalenia w `braki.json` (Dywity, Gietrzwałd, Kotuń): źródła urzędowe opisują istniejące znaki jako logo. Wizerunki pozostają nieprzypisane do czasu potwierdzenia formalnego herbu.

### Kolejka aktualności wizerunków, 27.12.2026

Indeks dotyczy **plików przypisanych w manifeście**, nie urzędowego
potwierdzenia aktualności wszystkich herbów. Część plików historycznych
ma dodatnie wskazania zgodne ze starym obrazem; nie można ich traktować
jako potwierdzenia motywów obecnego godła. Następujące przypadki
wymagają oddzielnej podmiany źródła, sprawdzenia obrazu i ponownej
klasyfikacji. Nie zmieniano samych obrazów, barw, offsetów ani kafli.

- Gdów (1219022): przypisany stary herb; [gmina opisuje i pokazuje wersję przyjętą w 2014 r.](https://www.gdow.pl/turysta/historia-tradycja-i-polozenie/herb-gminy) z półgryfem, mieczem i falą. Kandydat: [Commons](https://commons.wikimedia.org/wiki/File:POL_gmina_Gd%C3%B3w_COA.svg).
- Jastków (0609072): plik do 2017 r. ma tag orła; [obecna identyfikacja gminy](https://www.jastkow.pl/f/23110/1409/System_Identyfikacji_Wizualnej_Gminy_Jastk%C3%B3w.pdf#page=3) przedstawia ukoronowane głowy lampartów oraz peltę. Kandydat: [Commons](https://commons.wikimedia.org/wiki/File:POL_gmina_Jastk%C3%B3w_COA.svg).
- Juchnowiec Kościelny (2002052): stary wizerunek ze strzałami nie odpowiada [uchwale z 2013 r.](https://edziennik.bialystok.uw.gov.pl/WDU_B/2013/2070/oryginal/akt.pdf), gdzie widać Madonnę z Dzieciątkiem i róże.
- Tyrawa Wołoska (1817062): plik do 2020 r.; [wzór z uchwały z 2020 r.](https://edziennik.rzeszow.uw.gov.pl/WDU_R/2020/3434/akt.pdf) ma koło, krzyż i gwiazdy. Siedem dzwon koła to segmenty obręczy ([WSJP](https://wsjp.pl/haslo/podglad/109462/dzwono/5260929/kola)), nie dzwony.
- Wielowieś (2405082): dawny wzór, [uchwała z 2013 r.](https://dzienniki.slask.eu/WDU_S/2013/6779/akt.pdf) opisuje kosę; nie utożsamiać jej z toporem.
- Jedlicze (1807043), Bełżyce (0609013), Płock (1462011): stare lub niepoprawne grafiki z offsetami w pakietach; porównać z [uchwałą Jedlicza](https://g.infor.pl/p/_dane/akty_pdf/U78/2014/165/2332.pdf#page=1), [symbolami Bełżyc](https://belzyce.pl/gmina/symbole-gminy-belzyce.html) i [statutem Płocka, zał. 3](https://dane.plock.eu/bip/dane/uchwaly/l/820.pdf). Nowy plik nie może dziedziczyć starych offsetów.
- Łagiewniki (0202062): [wzór z 2021 r., załącznik nr 1](https://edzienniki.duw.pl/WDU_D/2021/1121/akt.pdf#page=2) zawiera samą złotą łagiew; kłosy należą wyłącznie do dawnego wzoru. Radwanice (0216062): [uchwała z 2021 r.](https://edzienniki.duw.pl/WDU_D/2021/1493/akt.pdf#page=4) z bukiem i pastorałem. Zachowano dawne dowody do czasu podmiany.

W przypadku Santoka porównanie [urzędowego wizerunku z raportu 2023](https://santok.biuletyn.net/fls/bip_pliki/2024_06/BIPF61B2B3048BC99Z/RAPORT_O_STANIE_GMINY_2023.pdf#page=179)
ma pierwszeństwo przed niejednoznacznymi metadanymi Commons. Nie przypisujemy
nowych motywów aktualnego herbu do starej grafiki.


### Czwarta partia zdalna, 27.12.2026 (10:00)

Pobrano i obejrzano 100 dokładnych plików z manifestu za pośrednictwem
Commons imageinfo. Dodano 93 nowe dodatnie wskazania; 7 obrazów
pozostawiono bez tagu. Łącznie 1807 gmin z motywami, 1221 obejrzanych
obrazów (1154 pozytywnie klasyfikowanych), 462 nieobejrzanych
nierozpoznanych wizerunków zdalnych bez pakietu, 67 obejrzanych bez
motywu, 53 pliki lokalne/niezweryfikowane lub brak metadanych i 90
gmin bez przypisanego wizerunku. Nadal 64 motywy.

Sokół w [Kamieniu](https://www.gminakamien.pl/asp/herb-gminy%2C134%2C%2C1)
i jastrząb w [Laszkach](https://bip.laszki.pl/storage/bip/Statut%20Gminy%20Laszki%20.pdf#page=2)
należą do pozostałych ptaków, nie orłów. [Opis Pawłowiczek](https://pawlowiczki.pl/95/herb.html)
potwierdza konie jako trzymacze, biskupa i strugę; [statut Kętrzyna wiejskiego](https://edzienniki.olsztyn.uw.gov.pl/WDU_N/2010/61/Dz._U._Nr_61pop.pdf#page=3)
rozróżnia głowę jelenia i głowę byka. W Krośniewicach godło Abdank ma
kształt litery W, ale jest łękawicą, nie odrębnym monogramem;
w Poświętnem nie zaklasyfikowano szabli jako miecza. Nie nadano
motywów starej grafice Łagiewnik. Dodano trzy datowane ustalenia
o brakujących wizerunkach w Zbójnie, Grabówce i Szczawie (łącznie 16).
Pozytywna opinia Komisji Heraldycznej dla projektu Zbójna z grudnia 2026
nie jest jeszcze ustanowieniem herbu.


### Piąta partia zdalna i rozszerzenie słownika, 27.12.2026 (11:30)

Na prośbę użytkownika sprawdzono konkretny [plik Nowej Brzeźnicy](https://commons.wikimedia.org/wiki/File:POL_gmina_Nowa_Brze%C5%BAnica_COA.svg):
trzy baszty oraz obronny mur z bramą, co potwierdza także używany
w dokumentacji [wizerunek](https://ekspress-bus.pl/wp-content/uploads/2024/03/DWORSZOWICE-KOSCIELNE.pdf#page=1).
Dodano ją do „Wież i zamków” oraz osobnego motywu „Mury, bramy i fortyfikacje”.
Obejrzano 101 nowych dokładnych wizerunków (w tym ten jeden celowany)
i ponownie 67 wcześniej nieoznaczonych obrazów. 128 nowych gmin ma
co najmniej jedno wskazanie; łącznie 1935 oznaczonych, 1322 odrębne
obrazy obejrzane (1282 z dodatnim motywem), 40 obejrzanych bez motywu,
361 nieobejrzanych nieoznaczonych zdalnych bez pakietu, 53 pliki
lokalne/niezweryfikowane lub brak metadanych i 90 bez wizerunku.

Dodano 14 odrębnych kategorii z rzeczywistymi miniaturami: mury/bramy,
dłonie, szable, włócznie i kopie, hełmy/kapelusze, narzędzia rolnicze,
łosie, nietoperze, pasy/belki/szachownice, wiązane chusty, chmiel,
wiewiórki, żółwie i delfiny. Przykłady z urzędowych opisów:
[Piątnica – nietoperz i fort](https://bip.gminapiatnica.pl/herb-gminy),
[Wasilków – głowa łosia](https://edziennik.bialystok.uw.gov.pl/WDU_B/2017/3688/oryginal/akt.pdf#page=1),
[Przyłęk – żółw i koło młyńskie](https://edziennik.mazowieckie.pl/WDU_W/2013/2015/oryginal/akt.pdf#page=1),
[Orońsko – jednorożec i delfin](https://bip.oronsko.pl/?bip=1&bsc=N&cid=36),
[Łask – korab z lwimi głowami](https://bip.lask.pl/6353/uchwala-nr-xix2182025-rady-miejskiej-w-lasku-z-dnia-28-08-2025-w-sprawie-ustanowienia-herbu-flagi-flagi-pionowej-flagi-stolikowejpieczeci-gminy-lask-oraz-zasad-ich-uzywania.html),
[Rydułtowy – skrzyżowane grabie](https://rydultowy.pl/strona-4264-insygnia_miejskie.html)
i [Nielisz – włócznie](https://edziennik.lublin.uw.gov.pl/WDU_L/2016/956/oryginal/akt.pdf#page=1).
Szabli nie utożsamiano z mieczem. „Pasy” oznaczają celowy motyw
geometryczny, nie zwykłe podzielenie pola tarczy na kolory.
Miniatury z Commons przechowywane są jako zweryfikowane WebP z tych
samych archiwów dowodowych; nie wygenerowano nowej grafiki.

## 27.12 – osobne artykuły Wikipedii

Przejrzano pełny aktualny wykaz allpages polskiej Wikipedii dla prefiksu
„Herb ”: 3610 haseł (bez przekierowań), w tym 1366 z prefiksem „Herb gminy ”;
osobno wyszukano 746 przekierowań spod tego prefiksu. Pobrano wersje
artykułów i nazwy ich głównych ilustracji. Łączenie nie opiera się wyłącznie
na nazwie: porównano nazwę pliku z manifestem Atlasu, rodzaj jednostki,
powiat/województwo i TERYT. Zrobiono wyjątki dla jawnie rozróżnionych
Brzezin wiejskich, Słupi Jędrzejowskiej, Dobrej Szczecińskiej i osobnych
haseł o Mińsku Mazowieckim (miasto i gmina wiejska).
1673 powiązania, w tym 75 z inną grafiką wymagającą osobnej kontroli.
Przeczytano 339 opisów dla nieoznaczonych gmin z dokładnie odpowiadającym
plikiem; oceniano opis aktualnego pola tarczy, nie historię, trzymacze
wielkiego herbu ani nazwę miejscowości. Dodatkowo obejrzano 12 konkretnych
plików z Commons, ponownie sprawdzono miniatury dla nowych kategorii i
wprowadzono dokładnie 14 nowych kategorii (wagi, księgi, jabłka, łękawice,
ruszty, osły, ostrzewie, konopie, runo, lamparty heraldyczne, piece i kominy,
rogi bydła, mosty, kościoły). Indeks źródeł: scripts/herby_motywy_wikipedia.json.
Każdy rekord przechowuje TERYT, numer strony, numer odczytanej rewizji,
nazwę ilustracji i status zgodności; nie zawiera kopii tekstu Wikipedii.
Przypisania z opisów są odrębne od oględzin i danych Commons. Przykład:
[Gaworzyce](https://pl.wikipedia.org/wiki/Herb_gminy_Gaworzyce) – waga.
W przypadku różnych plików nie zakładamy automatycznie zgodności ani nie
podmieniamy atlasowych pakietów lub kafli; lista różnic to kolejka do weryfikacji.

Dodatkowa korekta: Jednorożec (1422042), ponowne oględziny tego samego pliku potwierdzają dwie pszczoły, nie dzwony; zgodne z opisem [herbu](https://jednorozec.pl/symbole-gminy.html).

## 27.12, partia 14:00 – zakończono kolejkę nieobejrzanych nierozpoznanych Commons

Pobrano i obejrzano 57 dokładnych obrazów z manifestu (47 wcześniej
nieobejrzanych nierozpoznanych oraz 10 wcześniej opisanych tekstowo).
44 mają jednoznaczne motywy; 13 pozostawiono bez tagów ze względu na
źródłowe rozbieżności, mapę zamiast herbu albo niepotwierdzony znak.
Powtórne oględziny pozwoliły rozpoznać osiem wcześniej nieoznaczonych
obrazów oraz formalnie potwierdzić herb Platerówki na podstawie municipalnego
opisu z 23.12.2026. Przybyły kategorie: strzemiona, lampy, zające/króliki,
płomienie, cegły, każda z rzeczywistym zweryfikowanym wizerunkiem.

Źródła uzupełniające (pola tarcz, nie historyczne godła ani ozdobniki):
- Podgórzyn: [statut 2018](https://edzienniki.duw.pl/eli/POL_WOJ_DS/2018/5241/ogl/pol/pdf#page=3), [wzór i opis 2025](https://edzienniki.duw.pl/WDU_D/2025/170/akt.pdf#page=2) – muflon, góry i gwiazdy; odrębne późniejsze logo promocyjne nie zastąpiło herbu w indeksie.
- Marciszów: [statut 2020, zał. 2](https://bip.marciszow.pl/fls/bip_pliki/2020_02/BIPF59DE62CA32962Z/zal_1-3_uchwala_14_92_20.pdf#page=2) – skos szachowany, pastorał, linie faliste.
- Stara Kamienica: [statut 2018](https://edzienniki.duw.pl/eli/POL_WOJ_DS/2018/5475/ogl/pol/pdf#page=2), [wydawnictwo gminne 2025](https://strona.starakamienica.pl/wp-content/uploads/2025/10/Izerska-Wies-nr-96.pdf#page=1), równoważne motywy w GIF i SVG.
- Platerówka: [oficjalny opis z 23.12.2026](https://www.gminaplaterowka.pl/a,1354,symbole-gminy-platerowka) – złota lipa i srebrna pelta, zgodne z istniejącym plikiem z urzędu.
- Szczucin: [uchwała XL/369/21](https://edziennik.malopolska.uw.gov.pl/eli/POL_WOJ_MP/2022/332/ogl/pol/pdf#page=29) – strzemię.
- Garwolin: [strona miasta](https://garwolin.pl/herb/) – jabłka, sosna i rogi, nie kwiaty.
- Ożarów Mazowiecki: [biblioteka publiczna](https://biblioteka.ozarow-mazowiecki.pl/o-herbie-ozarowa/) – płomienie, koniczyna, pasy.
- Ujazd: [statut](https://bip.ujazd.pl/894/statut-gminy-ujazd.html) – mitra, pastorały, korona.
- Chorkówka: [uchwała XLI/329/2021](https://edziennik.rzeszow.uw.gov.pl/eli/POL_WOJ_PK/2021/3369/ogl/pol/pdf#page=5) – lampa naftowa.
- Pińczów: [strona UM](https://portal.pinczow.com.pl/240-herb.html) – rozdwojona strzała.
- Wisła: [BIP](https://bip.wisla.pl/zalacznik/2516#page=2) – litera V, faliste linie, zielone wzgórze.
- Parysów: [urząd](https://parysow.pl/herb/) – pół lwa nad murem.
- Pszczew: [urząd](https://pszczew.pl/herb-i-logo.html) – łódź, mitra, pastorał.
- Lubrza lubuskie: [urząd](https://lubrza.pl/strona-55-herb_gminy.html) – mury, wieża, pastorał, gwiazdy; żółty element jest pustą tarczą, nie kielichem.
- Lubrza opolskie: [raport gminy 2023–2024](https://bip.lubrza.opole.pl/download/attachment/19796/raport-z-realizacji-zadan-pos-za-lata-2023-2024.pdf#page=1), [opracowanie Uniwersytetu Opolskiego](https://czasopisma.uni.opole.pl/index.php/sth/article/download/939/730/1874#page=7).
- Tułowice: [uchwała X/55/19](https://bip.tulowice.pl/download/attachment/21840/uchwala-nr-55.pdf#page=3) – trzy cegły.
- Łubnice: [uchwała 2026](https://www.biplubnice.pl/dokumenty/Uchwala.XXX.175.26.2026-08-20.pdf#page=2) – monogram Ł.
- Budry: [plan ogólny](https://bipbudry.warmia.mazury.pl/upload/files/II_Uzasadnienie_Gmina_Budry.pdf#page=1) – kościół, krzyż, kłosy.
- Rymań: [uchwała XII/86/25](https://bip.ryman.pl/fileadmin/bip_files/ugryman/Uchwa%C5%82a_Nr_XII.86.25.pdf#page=2) – monogram R.

Porównano 27 alternatywnych plików z Wikipedii z dokładnymi bieżącymi
plikami Atlasu. 18 ma równoważne godła (Stara Kamienica, Marciszów,
Dziadowa Kłoda, Topólka, Skrwilno, Pszczew, Rusiec, Klonowa, Parysów,
Sypniewo, Brochów, Sterdyń, Kuczbork-Osada, Borowa, Wizna, Kaliska,
Kiszkowo, Mycielin); oznaczenia wynikają z oględzin bieżącego obrazu,
nie z przeniesienia opisu innej grafiki. 9 istotnie odmiennych:
Radwanice, Płużnica, Gniewoszów, Krzywcza, Tyrawa Wołoska, Wyszki,
Łękawica, Solec-Zdrój, Wijewo. Pozostawiono bez nowych motywów do
weryfikacji podmiany plików, barw i kafli.
W partii 14:00 stwierdzono, że wiejska gmina Rejowiec Fabryczny (0603082) miała w manifeście
**mapę lokalizacyjną zamiast herbu**. [Statut urzędu](https://gminarejowiecfabr.pl/statut.html)
i [raport 2024](https://gminarejowiecfabr.pl/images/2025/12062025/RAPORT_O_STANIE_GMINY_2024-2.pdf#page=1)
potwierdzają złoty kielich i srebrną okszę. Nie oznaczono mapy jako herbu;
bezpośrednie pobranie obrazu/raportu z urzędu zwróciło 503. Ten plik należy
podmienić także w czeka.json, zgodnie z pełną integracją rzeczywistego
wizerunku. Kuźnica (2011052) ma stary, niepotwierdzony wizerunek
z żubrem i kowalem, który nie odpowiada symbolice [uchwały 2018](https://edziennik.bialystok.uw.gov.pl/WDU_B/2018/757/akt.pdf).
Krempna i Koszarawa wymagają potwierdzenia aktualnego formalnego znaku.
W partii 14:00 Łagiewniki, Santok, Pomiechówek, Wielowieś, Władysławów i Oleśnica wymagały sprawdzenia aktualnego wizerunku zamiast liczenia starej grafiki; Santok i Władysławów podmieniono o 18:00.


### Partia 27.12, 18:00 – korekta siedmiu błędnych lub dawnych wizerunków

Zweryfikowano rzeczywiste pliki Commons i wzory w dokumentach urzędowych. Siedem
jednostek znajduje się w `czeka.json` (nie w wypalonych kaflach); w każdej
zaktualizowano właściwy wpis TERYT w manifeście, ścieżkę dociągania mapy oraz
właściwą barwę dominującą. Położenie i rozmiar geograficzny pozostawiono.
Poprzednie pliki oraz dowody zachowano w `scripts/herby_motywy_historia/20261227-podmiany.json`;
nie są już używane przez generator bieżących motywów. Wszystkie siedem
bieżących plików ma dokładne dane Commons (public domain); testy sieciowe
potwierdziły HTTP 200 oraz CORS dla obu adresów używanych przez dociąganie
(120px i oryginał). Nie przebudowywano PMTiles.

| TERYT | Gmina | Potwierdzony aktualny wzór |
|---|---|---|
| 0603082 | Rejowiec Fabryczny, wiejska | [statut](https://gminarejowiecfabr.pl/statut.html) – oksza i kielich zamiast mapki lokalizacyjnej |
| 0609122 | Strzyżewice | [uchwała 2022 poz. 4449](https://edziennik.lublin.uw.gov.pl/WDU_L/2022/4449/akt.pdf) – Abdank nad falą, nie dawny Abdank bez fali |
| 0801062 | Santok | [urzędowe uzasadnienie](https://www.santok.pl/asp/pliki/11_agnieszkaw/uzasadnienie_heraldyczno-historyczne_projektow_symboli_gminy_santok_wersja_ostateczna.pdf#page=10) – srebrny gród, koronowany orzeł, klucz, fale na czerwonym polu |
| 2417072 | Łękawica | [urzędowe insygnia i odrębne logo](https://lekawica.com.pl/uploaded/IMG_0001.jpg) – tarcza z kościołem, słońcem, rzeką i polami zamiast okrągłego logo |
| 2601052 | Solec-Zdrój | [uchwała 2018 poz. 1432](https://edziennik.kielce.uw.gov.pl/WDU_T/2018/1432/akt.pdf) – Jastrzębiec i fontanna na błękitnym polu |
| 3013062 | Wijewo | [uchwała 29.09.2026 poz. 7347](https://edziennik.poznan.uw.gov.pl/WDU_P/2026/7347/akt.pdf#page=3) – dwa skrzydła orłów, błękitna krzywaśń pastorału z welonem; nie wcześniejsza szachownica z barankiem |
| 3027092 | Władysławów | [uchwała 2022 poz. 9201](https://edziennik.poznan.uw.gov.pl/WDU_P/2022/9201/akt.pdf) – złoty lew, podkowa, krzyż i strzała zamiast dawnej szachownicy |

Dodatkowo obejrzano 105 kolejnych dokładnych plików WebP z istniejących
pakietów, wcześniej sklasyfikowanych tylko tekstowo, oraz potwierdzono
10 brakujących metadanych poprzez rzeczywiste zapisane obrazy i ich
urzędowe źródła: Kolsko (konie, fale, kolczyk), Daszyna (krzyż i kotwica),
Bochnia wiejska, Borzęcin, Chełmiec, Baboszewo, Dzikowiec, Liniewo, Cewice,
Bartoszyce wiejskie. Zagnańsk: dokładny Commons plik „Gmina zagnansk
flaga.png” faktycznie przedstawia tarczę z dębem, a nie flagę; potwierdzony
w [BIP gminy](https://zagnansk.biuletyn.net/?bip=1&bsc=N&cid=1070).
Nowe kategorie: kielichy, fontanny, skrzydła, pierścienie i kolczyki; ich
przykłady to Rejowiec Fabryczny, Solec-Zdrój, Wijewo i Kolsko. Janikowo:
dwa kominy, a nie wieże (por. [publikacja urzędu](https://janikowo.com.pl/wiadomosci/11573/publikacje-dotyczace-historii-gminy-janikowo.pdf#page=1)).
Zapis `verifiedOfficial` wiąże ręcznie porównaną grafikę, jej SHA-256
oraz jawne urzędowe źródło; nie dziedziczy wskazań starego pliku.

Przejrzano również 25 problematycznych obrazów lokalnych lub pakietowych.
Nie uznano logo za herb. [Powiat bydgoski](https://powiat.bydgoski.pl/promocja.html)
wprost wskazuje niezatwierdzony herb Sicienka. Godzianów ma znak ustanowiony
jako logo heraldyczne uchwałą XXV/169/13, co potwierdza [opracowanie naukowe](https://repozytorium.uni.lodz.pl/bitstream/handle/11089/26210/Marek_Adamczewski_179_210.pdf?isAllowed=y&sequence=1#page=2),
nie nadano mu tagów mimo opisu na stronie gminy. Obraz Poświętnego
(1007062, opoczyński) pochodzi z gminy o tej samej nazwie w powiecie
wołomińskim; [opracowanie dla powiatu opoczyńskiego](https://konskie.org.pl/2026/02/16/o-heraldyce-samorzadowej-powiatu-opoczynskiego-w-iii-rp/)
w lutym 2026 wskazywało brak herbu. Stara Kornica – znak promocyjny,
brak potwierdzenia ustanowienia herbu w [przewodniku województwa](https://www.mazowieckieobserwatorium.pl/przewodniki/pdf/przewodnik-losicki.pdf#page=69).
Nadal nie wolno przypisywać współczesnych motywów dawnej grafice
Łagiewnik: [załącznik do uchwały 2021 poz. 1121](https://edzienniki.duw.pl/WDU_D/2021/1121/akt.pdf#page=2)
potwierdza złotą łagiew bez kłosów. Obraz tej gminy nie znajduje się w
`czeka.json`, więc potrzebna jest spójna wymiana wypalonych kafli;
podmiana wyłącznie w profilu byłaby niespójna.


### Partia 28.12, 10:00 – dalsze oględziny i rozbieżności

Obejrzano 155 wcześniej tekstowo sklasyfikowanych dokładnych wizerunków:
120 WebP z pakietów (offset, długość, SHA-256), 35 miniatur Commons
(oryginalny SHA-1, licencja, SHA-256 pobrania i zapisanego obrazu).
W 109 gminach rozpoznano 171 dodatkowych motywów, np. strzemię
w Czarnożyłach (1017022), płomienie i cegły w Gromadce (0201032) oraz
fontannę w Starych Bogaczowicach (0221072). Pełne dowody zdalne
zapisano w `scripts/herby_motywy_zdalne/20261228-05-*.json`.
Nie wyciągano nowych wskazań z samej nazwy ani elementów dekoracji
poza tarczą. Łączna liczba gmin z dodatnim wskazaniem się nie zmieniła.

Płużnica (0417042): [statut z 2025 r., § 5 i załącznik nr 1](https://edzienniki.bydgoszcz.uw.gov.pl/WDU_C/2025/2686/akt.pdf#page=15)
potwierdza formalny herb z korpusem pługa i wystającą częścią grządzieli.
Obejrzany załącznik różni się od starego SVG w Atlasie: ma inną sylwetkę
korpusu i grządziel. [Urząd oddziela logo od herbu](https://pluznica.pl/artykul/79/4405/nowe-logo-gminy-pluznica).
Plik nie jest w `czeka.json`; podobnie Pomiechówek, Gniewoszów oraz
Wyszki mają odmienny obecnie przypisany wizerunek. Nie podmieniono
tylko manifestu ani nie przypisano nowych motywów do starego pliku.
W repo nie znaleziono generatora wypalonych kafli witraża; przed
wymianą potrzebna jest spójna regeneracja lub weryfikowalna metoda
zastąpienia odpowiednich kafli bez zmiany granic.
W indeksie braków udokumentowano znaki promocyjne gmin Księżpol i Purda
na podstawie dokumentów z 2024 r.; nie potwierdzono formalnych herbów.


### Partia 28.12, 14:00

Obejrzano 165 kolejnych wcześniej tekstowo oznaczonych dokładnych obrazów:
ostatnie 130 z istniejących pakietów WebP oraz 35 miniatur Commons.
Łącznie 196 nowych wskazań w 119 gminach. Zakończono oględziny obrazów
oznaczonych źródłowo w pakietach; dalsza kolejka to 506 nieobejrzanych
obrazów Commons, a niezależnie od niej pozostają znaki problematyczne.

* **Oleśnica (0214011, miejska):** [obowiązujący statut, § 7](https://edzienniki.duw.pl/WDU_D/2016/4037/akt.pdf#page=3)
  potwierdza białego orła św. Jana Ewangelisty. Dokładny zachowany
  obraz herbu wielkiego zawiera go w tarczy. Oznaczono orła, nie elementy
  zewnętrzne kartusza; nie używano herbu odrębnej gminy wiejskiej.
* **Kalisz Pomorski:** [opis urzędu](https://kaliszpom.pl/herb-i-flaga-gminy.html)
  potwierdza orła i zająca. **Rewal:** [opis urzędu](https://rewal.pl/gmina-rewal/herb-i-logo/)
  potwierdza gryfa przy murze kościoła w Trzęsaczu z falami; usunięto
  błędne wskazanie osobnego orła z metadanych.
* W brakach dopisano Chmielnik (rzeszowski) i Lubenię: ich znaki w
  dokumentacji metropolitalnej z 2025 r. to logotypy, nie potwierdzono
  uchwał ustanawiających herby. Nie dodano logotypów do mapy.


### Partia 28.12, 18:00

Obejrzano 70 kolejnych dokładnych miniatur Commons, dotychczas tylko
tekstowo oznaczonych. 42 dodatkowe wskazania w 29 gminach, zapisano
dowody i sumy kontrolne w serii 20261228-07. Skorygowano opis urzędowy
Dobrcza (0403032): pastorał z welonem, miecz i liść dębu, a nie drzewo
([BIP](https://dobrcz.bip.net.pl/?a=2208)); Świedziebni (0402092):
odwrócona korona, róża i trzy kroje, zgodne z oglądanym
[załącznikiem z 2026 r.](https://edzienniki.bydgoszcz.uw.gov.pl/WDU_C/2026/5245/akt.pdf#page=3);
Ostrówka lubelskiego (0608112): lampart, korona, rzeka i gałązka
([urząd](https://ostrowek.pl/dla-mieszkanca/flaga-i-herb-gminy)).
Nowy herb wiejskiej gminy Grajewo uchwalono 18.12.2026, ale jeszcze
nie potwierdzono jego wejścia w życie: [komunikat gminy](https://samorzad.gov.pl/web/gmina-grajewo/gmina-grajewo-ma-nowy-herb-i-flage).
Nie zastąpiono dotychczasowego herbu przed obowiązywaniem uchwały.
W brakach udokumentowano dwa kolejne niepotwierdzone znaki/etapy
procedury (Winnica i Siemyśl). Nie stwierdzono, że gminy nie mogą mieć
formalnych symboli w przyszłości.

### Partia 29.12, 10:00

Obejrzano 70 dokładnych miniatur Commons, dotąd oznaczonych tekstowo.
Zapisano 70 powiązań pliku i sum kontrolnych (seria 20261229-08),
uzupełniono 38 motywów w 26 gminach. Jeden dawny tag skorygowano:
w **Słupi skierniewickiej (1015092)** porównanie obrazu z
[obwieszczeniem wójta z 30.01.2026](https://www.slupia.com.pl/plik%2C1895%2Cobwieszczenie.pdf#page=1)
potwierdza podkowę, falisty pas i płonące ognisko, a nie pastorał.
**Sędziejowice (1003032)**: [program opieki nad zabytkami, uchwała
XXXIV/273/14](https://g.infor.pl/p/_dane/akty_pdf/U72/2014/85/2046.pdf#page=17)
potwierdza kosy na sztorc oraz węża; nie mylić kos z szablami.
**Stare Kurowo (0806032)**: [opracowanie naukowe](https://bibliotekanauki.pl/articles/519445.pdf#page=7)
wskazuje karabin, nie miecz. W **Oporowie** dolne godła herbu Sulima
to kamienie, nie krzyże. Obejrzano też znak Kodrębia (1012072);
[raport gminy z 2025 r.](https://www.bip.gminakodrab.pl/upload/plik%2C20250603090439%2Craport_o_stanie_gminy_kodrab_za_2024_rok.pdf#page=1)
potwierdza jego użycie, ale bez potwierdzenia formalnego ustanowienia
nie dodano nowych tagów wizualnych.

W indeksie braków udokumentowano dwa kolejne przypadki logo gmin
wiejskich: [Skierniewice, protokół sesji 25.06.2025](https://www.bip.gminaskierniewice.pl/dokumenty/Sesja_XII_z_dnia_25_czerwca_2025_r.pdf#page=11)
oraz [Darłowo, strategia z 6.05.2026](https://bip-v1-files.idcom-jst.pl/sites/47448/wiadomosci/881942/files/xxviii-220-2026.pdf#page=87).
Nie podstawiono herbów odpowiednich miast ani promocyjnych znaków.


### Partia 29.12, 14:00

Obejrzano 100 kolejnych dokładnych miniatur Commons już oznaczonych tekstowo.
Zapisano pliki i sumy kontrolne w serii 20261229-09; dodano 74 wskazania
w 46 gminach, usunięto pięć mylnych wskazań. Liczba gmin z rozpoznanym
motywem pozostaje 2334. W **Pionkach (1425082)** [opis urzędu](https://www.gmina-pionki.pl/strona-2941-gmina_pionki_ma_juz_swoj_herb_i_symbole.html)
potwierdza jodłę, łanię i strzałę. **Jastrzębia (1425042)** oraz
**Zakrzew (1425132)**: [przewodnik Mazowieckiego Instytutu Kultury](https://www.mazowieckieobserwatorium.pl/przewodniki/pdf/przewodnik-radomski.pdf#page=48)
rozróżnia gałąź dębu i jastrzębia oraz lamparta heraldycznego z kłosem.
**Korczew (1426022)**: [raport gminy](https://samorzad.gov.pl/attachment/f3a76eb1-3e28-428d-8228-9d2d93804d5b#page=1)
i [przewodnik siedlecki](https://www.mazowieckieobserwatorium.pl/przewodniki/pdf/przewodnik-siedlecki.pdf#page=45)
– krzyż w tarczy, a orzeł i korona poza nią. Nie traktujemy ozdób
zewnętrznych jako godła w tarczy. Udokumentowano również cztery
przypadki znaków promocyjnych (Płośnica, Iwierzyce, Kuryłówka, Zbójna),
bez potwierdzenia formalnego herbu; nie podstawiono logotypów zamiast herbów.


### Partia 29.12, 18:00

Obejrzano 100 kolejnych dokładnych miniatur Commons już oznaczonych tekstowo.
Zapisano pliki i sumy kontrolne w serii 20261229-10; uzupełniono 71 wskazań
w 47 gminach. Liczba gmin z rozpoznanym motywem pozostaje 2334.
**Sokoły (2013082)**: [opis urzędu i uchwała VI/30/03](https://www.sokoly.pl/index.php/gmina/insygnia)
potwierdzają sokoła (ptak), małe dzwonki na łapach oraz koronę; nie orzeł.
**Janów (2011022)**: na dokładnym obrazie widoczny wilk pod drzewem;
**Nowy Dwór (2011062)**: lew z pierścieniem nad ceglaną ścianą, nie pastorał.
W braku wizerunków zapisano kolejne cztery przypadki: Chrzanów
w powiecie janowskim ([uchwała XXXVII/158/2026](https://edziennik.lublin.uw.gov.pl/WDU_L/2026/4090/akt.pdf#page=1)
wyraźnie ustanawia logo, nie tarczę), Biłgoraj wiejski
([porządek obrad 28.08.2025](https://gminabilgoraj.pl/zaproszenie-na-xxi-sesje-rady-gminy)),
Stoszowice ([strategia ZIT z 2023](https://efficon.pl/szitpof.pdf#page=1))
i Borzechów ([raport za 2024](https://borzechow.e-biuletyn.pl/upload/pliki/RAPORT_za_2024_rok.pdf#page=1)).
Nie podstawiono znaków promocyjnych ani herbów miast o tej samej nazwie.


### Partia końcowa 30.12, 10:00

Obejrzano 173/173 dokładne miniatury Commons (166 wcześniej oznaczonych
tekstowo i 7 opatrzonych opisem urzędowym) oraz 8/8 dokładnych wizerunków
urzędowych z lokalnych plików i pakietów. Zapisano 181 nowych potwierdzeń
oględzin; archiwum Commons 20261230-11, w tym 154 dodatkowe wskazania
w 101 gminach i usunięto 4 mylne wskazania orła. Po tej partii nie ma
źródłowo oznaczonej gminy bez zapisu oględzin dokładnego bieżącego obrazu.

- **Subkowy (2214052)**: [opis gminy](https://www.subkowy.pl/herb.html)
  potwierdza gryfa, kłosy i koło wozu, nie orła.
- **Luzino (2215072)**: [program opieki nad zabytkami 2026–2029](https://edziennik.gdansk.uw.gov.pl/GetActPdf.ashx?book=0&position=3902&year=2026#page=76)
  potwierdza gryfa i św. Wawrzyńca z rusztem, nie odrębnego orła.
- **Szemud (2215092)**: [statut, załącznik 2](https://szemud.pl/151-statut-gminy-szemud.html)
  określa gryfa z koroną, kłosy i liść dębu — nie orła.
- **Lubawa wiejska (2807052)**: [uchwała VII/30/24](https://edzienniki.olsztyn.uw.gov.pl/eli/POL_WOJ_WM/2024/5598/ogl/pol/pdf#page=2)
  potwierdza zgodny wizerunek infuły i skrzyżowanych orlich łap,
  nie całego orła. Łapy nie są osobną kategorią indeksu.
- **Psary (2401062)**: [uchwała III/12/98](https://jbc.bj.uj.edu.pl/Content/800209/NDIGCZAS046576_1998_037.pdf#page=29)
  rozróżnia orła, psa, kłos i narzędzia górnicze; nie mylimy psa z lwem.
- **Mniów (2604112)**: [opis urzędowy](https://www.mniow.pl/asp/core/drukuj.asp?akcja=&artykul=0&menu=214)
  potwierdza pannę na niedźwiedziu i orły; **Wilczyce (2609082)**:
  [uchwała XXX/164/2005](https://bip.kielce.uw.gov.pl/download/2/3365/dziennik-57-2006.pdf#page=21)
  ukazuje wilczyce, miecz, dwa topory i koło zębate, nie wagę.

Uzupełniono siedem ustaleń o brakujących wizerunkach (Siemiatycze wiejskie,
Klukowo, Repki, Dubeninki, Braniewo wiejskie, Baćkowice, Mrągowo wiejskie).
W [Dubeninkach](https://edzienniki.olsztyn.uw.gov.pl/WDU_N/2025/4674/akt.pdf#page=1)
uchwała XVIII/117/25 dotyczy logo; dla [Baćkowic](https://edziennik.kielce.uw.gov.pl/eli/POL_WOJ_SK/2022/349/ogl/pol/pdf#page=1)
rozstrzygnięcie nadzorcze z 19.01.2022 unieważniło uchwałę o logo. Nie
zastąpiono brakujących herbów logotypami ani herbami miast. Gmina Grajewo
18.12.2026 uchwaliła nowe wzory, ale [komunikat urzędu z 21.12](https://samorzad.gov.pl/web/gmina-grajewo/gmina-grajewo-ma-nowy-herb-i-flage)
przewiduje wejście w życie 14 dni po ogłoszeniu; przed 30.12 nie mogły
jeszcze obowiązywać. Nie zmieniono bieżącego obrazu ani kafli.

**Pozostały zakres:** 14 już obejrzanych niejednoznacznych lub
nieobsługiwanych motywów i 41 wizerunków lokalnych lub bez wiarygodnych
metadanych, których nie zaklasyfikowano, oraz 90 jednostek bez przypisanego
wizerunku. Dalsza praca wymaga weryfikacji formalnych wzorów, aktualności
oraz zgodnej regeneracji kafli w przypadkach rzeczywiście zmienionych
herbów. Liczba ta nie oznacza 145 gmin pozbawionych herbu.
