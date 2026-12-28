# Polski Atlas – plan nowego hostingu

**To przygotowanie, nie przełączenie domeny.** Wciąż działają dotychczasowe adresy GitHub Pages. Docelowo: `https://polskiatlas.pl/` (Atlas), `https://gra.polskiatlas.pl/` (The Game), `https://mapy.polskiatlas.pl/` (publiczne kafle z obecnego R2). Dnia 28.12.2026 publiczny DNS nie zwracał domeny, a [NASK RDAP](https://rdap.dns.pl/domain/polskiatlas.pl) zwracał 404. Potwierdź zakup lub rejestrację u wybranego rejestratora, nie zakładaj, że domena jest już podłączona. Nie zmieniaj nazw serwerów DNS przed potwierdzeniem właściciela i istniejących rekordów (w tym poczty).

## Najpierw oddzielne wydania testowe

W panelu Cloudflare: Workers & Pages → Create application → Pages → Import an existing Git repository. Połącz konto GitHub z Cloudflare (zakres aplikacji ogranicz do dwóch repozytoriów) i wybierz branch `main`. Proponowane nazwy projektów nie są rezerwacją adresów; w poleceniach podstaw **rzeczywisty, stały host .pages.dev** przydzielony przez Cloudflare.

| Projekt | Repozytorium | Root directory | Framework | Build output |
| --- | --- | --- | --- | --- |
| polski-atlas-portal | XOOGKlastry/plots | repo root | None | dist/polskiatlas |
| polski-atlas-gra | XOOGKlastry/Miasta-pl | repo root | None | dist/gra |

Ustaw `NODE_VERSION=22` oraz `PA_PUBLIC_ORIGIN` na stały adres danego projektu (np. `https://polski-atlas-portal.pages.dev`, jeśli faktycznie przypisany). Nie używaj zmiennej `CF_PAGES_URL` jako trwałego originu logowania/postępów – to adres konkretnego deploymentu.

**Polecenia budowania preview:**

- Atlas: `node scripts/buduj-atlas.cjs --adres "$PA_PUBLIC_ORIGIN" --preview`
- Gra: `node narzedzia/buduj-gre.cjs --adres "$PA_PUBLIC_ORIGIN" --preview`

Oba buildy nie wymagają sekretów API i pozostawiają istniejące wzajemne linki GitHub; po potwierdzeniu stabilnych hostów dodaj w Atlasie `--gra <rzeczywisty-adres-gry>` oraz w grze `--atlas <rzeczywisty-adres-atlasu>`. Preview ma nagłówki i metadane noindex, nie należy go promować. Nie wprowadzaj realnych danych graczy w testowym originie przed uzgodnieniem konfiguracji Auth. Powrót do starego hosta pozostaje możliwy.

Zmierzone 28.12.2026: Atlas 15 234 pliki, 556 MB sumy rozmiarów plików (po wydzieleniu dwóch PMTiles); gra 3 986 plików przed dodatkami migracyjnymi, ok. 117 MB na dysku. [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) dopuszcza 20 000 plików na projekt i 25 MiB na plik. Każdy build sprawdza te limity. [Żądania plików statycznych](https://developers.cloudflare.com/pages/functions/pricing/) nie są płatne; R2, DNS/rejestracja domeny, Supabase i ewentualne Functions mają własne taryfy/limity. Nie włączamy płatnego planu automatycznie.

## Bloker map: CORS i Range na R2 (sprawdzenie rzeczywiste)

Dwa faktycznie istniejące większe zasoby: `kafle/zabytki-59406e69b8.pmtiles` (28 445 588 B) i `kafle/herby-5c67e79136.pmtiles` (13 685 180 B). Oba serwują fragment pliku z HTTP 206. Przykładowy sprawdzony zakres dla herby działał dla `Origin: https://xoogklastry.github.io`, ale nie zwracał nagłówka Access-Control-Allow-Origin dla `https://polskiatlas.pl` ani proponowanego hosta `https://polski-atlas-portal.pages.dev`. To oznacza, że nowy host nie może jeszcze pobierać kafli JavaScriptem.

W istniejącym bucket R2 (sprawdź nazwę w panelu, nie stwórz nowego na ślepo) dodaj do istniejącej polityki CORS regułę **tylko dla zweryfikowanych originów**. Zachowaj wszystkie obecne reguły i origin GitHub; poniższy plik jest przykładowym dodatkiem, a nie gotową polityką zastępującą konfigurację:

```json
[
  {
    "AllowedOrigins": [
      "https://xoogklastry.github.io",
      "https://polskiatlas.pl",
      "https://www.polskiatlas.pl",
      "https://polski-atlas-portal.pages.dev"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range", "If-Match", "If-None-Match"],
    "ExposeHeaders": ["ETag", "Content-Length", "Content-Range", "Accept-Ranges"],
    "MaxAgeSeconds": 3600
  }
]
```

Podstaw rzeczywisty preview, usuń nieużywane `www` jeżeli nie będzie aliasu, zachowaj ewentualne inne dotychczasowe reguły. R2: [instrukcja CORS](https://developers.cloudflare.com/r2/buckets/cors/). Produkcyjnie skonfiguruj publiczny custom domain `mapy.polskiatlas.pl` na tym samym bucket, zachowując ścieżki `/stare/`, `/kafle/` i pozostałe faktycznie używane. Nie kasuj obecnego r2.dev w okresie testów.

Sprawdź po zmianie:
```sh
curl -I -H 'Origin: https://polskiatlas.pl' 'https://mapy.polskiatlas.pl/kafle/herby-5c67e79136.pmtiles'
curl -i -H 'Origin: https://polskiatlas.pl' -H 'Range: bytes=0-15' 'https://mapy.polskiatlas.pl/kafle/herby-5c67e79136.pmtiles'
```
Oczekujemy 206 w żądaniu Range z poprawnym Content-Range, Access-Control-Allow-Origin i początkiem PMTiles. Sprawdź również archiwalne mapy i reprezentatywne warstwy (inne źródła mogą mieć osobne polityki CORS). Przy zmianie plików `node scripts/buduj-atlas.cjs --magazyn <folder>` generuje pliki z hashem do istniejącego bucket.

## Dopiero docelowa domena

1. Po zaakceptowaniu darmowych preview dodaj domenę jako Cloudflare zone i skonfiguruj nameservery u rejestratora po zweryfikowaniu wszystkich istniejących rekordów. Dodaj custom domain w ustawieniach każdego projektu Pages (nie tylko CNAME ręcznie); [instrukcja Cloudflare](https://developers.cloudflare.com/pages/configuration/custom-domains/).
2. Ustaw dokładne adresy callback Supabase i potwierdzanie / odzyskiwanie kont. Instrukcja po stronie gry: `docs/przenosiny-gry.md` w Miasta-pl. Nie usuwaj starego hosta, ponieważ guest localStorage oraz istniejąca PWA pozostają na starym originie. Nie ma automatycznego przesyłania haseł lub sekretów.
3. Atlas build produkcyjny (po potwierdzeniu rzeczywistej domeny kafli): `node scripts/buduj-atlas.cjs --adres https://polskiatlas.pl --gra https://gra.polskiatlas.pl --mapy https://mapy.polskiatlas.pl --wymagaj-magazyn`. Flaga zatrzymuje produkcję, gdy dwie duże warstwy nie mają potwierdzonego Range, magicznego nagłówka i CORS. Gra: `node narzedzia/buduj-gre.cjs --adres https://gra.polskiatlas.pl --atlas https://polskiatlas.pl`. Nie uruchamiaj produkcji, jeśli nie przeszły testy Auth, gier i map.
4. Sprawdź kanoniczne i rzeczywiste adresy sitemap: `python3 scripts/seo_catalog.py --docs dist/polskiatlas --base https://polskiatlas.pl/ --check`. Dodaj prawdziwą domenę do Search Console i wyślij sitemapę po uruchomieniu, nie wcześniej.
5. Przetestuj nowe i stare linki do gmin/opowieści, warstwy, karty gry, ranking/Podbój i powrót na stary origin. Na Cloudflare przypnij stabilnie SSL, cache wersjonowanych zasobów, ustawienia kosztów, backup. Dopiero po potwierdzeniu ogłoś oficjalną premierę; nie przekierowuj całej starej gry na nowy host dopóki goście nie mogli potwierdzić zapisów.

GitHub Pages pozostaje tymczasowo źródłem kodu i starym publicznym prototypem, a nie hostingiem komercyjnym. [Warunki GitHub Pages](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features) ograniczają wykorzystanie do prowadzenia biznesu online. Nie aktywuj reklam, płatności ani płatnych funkcji przed przeglądem licencji, prywatności, bezpieczeństwa i regulaminów.
