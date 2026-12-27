# Motywy heraldyczne: indeks dodatnich wskazań

Widok istniejącego witraża PRG: [Herby gmin](https://xoogklastry.github.io/plots/?herby=1),
zakładka **Motywy**. Barwy pozostają oddzielnym sposobem filtrowania.
Polska jest wyświetlana na dotychczasowych granicach gmin i kaflach herbów;
tematy nie zmieniają geometrii ani obrazów. Galeria 92 motywów ma cztery grupy, emoji pomocnicze oraz autentyczne miniatury przykładowych herbów. „Wszystkie zwierzęta i stworzenia” to suma unikalnych gmin z co najmniej jednym udokumentowanym zwierzęcym motywem (w tym stworzeniami mitycznymi). Miniatury pochodzą z istniejących pakietów WebP lub z dokładnych zapisanych i zweryfikowanych obrazów Commons, są pobierane dopiero po wejściu w Motywy i pozostają przykładem, nie pełnym katalogiem. W razie braku zgodnych danych pokazuje się sama ikonka. Po zmianie reprezentatywnego herbu odtwórz je poleceniem `python scripts/herby_miniatury.py`.

**Stan 27.12.2026 (po przeglądzie Wikipedii):** 2479 gmin, 2389 przypisanych wizerunków; 2367 odrębnych tytułów plików sprawdzonych w otwartym API Wikimedia Commons oraz 606 kategorii lokalnych. 14 opisów urzędowych, 1334 oględziny dokładnych wizerunków; 1673 osobne artykuły Wikipedii przypisane do konkretnych TERYT. 347 gmin ma dodatnie wskazania z tych opisów. Łącznie 2272 gminy z co najmniej jednym wskazaniem, 207 bez wskazania: 117 z przypisanym wizerunkiem (64 nieoznaczonych, 41 lokalnych lub niezweryfikowanych znaków, 12 bez dostępnych metadanych) oraz 90 bez wizerunku. Wśród nieoznaczonych obrazów 47 zdalnych Commons nie obejrzano, 17 obejrzano. Brak pliku nie dowodzi, że gmina nie posiada formalnego herbu.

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
- Łagiewniki (0202062): [wzór z 2021 r.](https://www.lagiewniki.pl/sites/default/files/2021-03/Gazeta%20%C5%81agiewnicka%202021.01%20%2805%29.pdf#page=1) z łagwią i kłosami. Radwanice (0216062): [uchwała z 2021 r.](https://edzienniki.duw.pl/WDU_D/2021/1493/akt.pdf#page=4) z bukiem i pastorałem. Zachowano dawne dowody do czasu podmiany.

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
