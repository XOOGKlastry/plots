# Katalog i mapa witryny Polskiego Atlasu

Na bieżącym wydaniu (28.12.2026) w repo jest 2479 pełnych statycznych stron gmin oraz 276 opowieści po polsku i 276 po angielsku. To rzeczywista treść HTML, nie strony przekierowujące bez treści. Łącznie 3036 adresów w sitemapie (strony, indeksy i mapa).

Generator `scripts/seo_catalog.py` z danych `docs/data/gminy.json` i `docs/data/opowiesci-tytuly.json` pobiera istniejące identyfikatory, sprawdza kanoniczne adresy wygenerowanych stron i buduje jednocześnie:
- `docs/o/index.html`, `docs/en/o/index.html` — kompletne, czytelne katalogi, z treścią metadanych poszczególnych opowieści;
- `docs/sitemap.xml`, `docs/robots.txt`.

Do sitemap trafiają wyłącznie określone publiczne strony, bez paneli administracyjnych, powtórzonych adresów, atrap i adresów z parametrami. Strona z brakującym plikiem, błędnym canonicalem lub noindex zatrzymuje walidację, nie powoduje częściowej aktualizacji katalogu.

## Aktualizacja

Po zmianie danych gmin lub tekstów opowieści uruchamiaj dotychczasowe generatory (`scripts/strony_gmin.py`, `scripts/strony_opowiesci.py`) jak wcześniej. Oba uruchamiają na końcu wspólną aktualizację katalogu. Przy dodawaniu nowej opowieści przed regeneracją dopisz jej rzeczywisty identyfikator do `docs/data/opowiesci-tytuly.json`. Regeneracja podzbioru opowieści nie usuwa już innych opowieści z katalogów. Ręczne odświeżenie:

```sh
python scripts/seo_catalog.py
python scripts/seo_catalog.py --check
node --test tests/seo-catalog.test.cjs
python -m unittest discover -s tests -p seo_catalog_test.py
```

W trybie `--check` skrypt niczego nie zapisuje. Nie ustawia fikcyjnego `lastmod`: nie znamy wiarygodnej daty modyfikacji każdej statycznej strony.

## Własna domena

Kod źródłowy zachowuje działające dziś URL GitHub Pages. Istniejący generator wydania `scripts/buduj-atlas.cjs` zamienia kanoniczne URL, m.in. w gminach, opowieściach, robots i sitemap, na konkretny adres wdrożenia. Po przygotowaniu wydania produkcyjnego przetestuj wynik, zanim opublikujesz lub wyślesz sitemapę do Search Console:

```sh
python scripts/seo_catalog.py --docs dist/polskiatlas --base https://polskiatlas.pl/ --check
# równoważnie:
POLSKI_ATLAS_PUBLIC_BASE=https://polskiatlas.pl/ python scripts/seo_catalog.py --docs dist/polskiatlas --check
```

Powinna być dokładna domena faktycznej publikacji. Powyższy adres jest planowanym przykładem, a nie potwierdzeniem, że domena już działa. Nie aktualizuj kanonicznych adresów starego wydania przed przełączeniem. Testowy host publikacji powinien pozostać noindex lub używać adresów kanonicznych istniejącego publicznego wydania. Nie wysyłaj jego sitemap do wyszukiwarek. Po włączeniu domeny sprawdź statusy HTTP, docelowe adresy i dostępność `/robots.txt` w katalogu głównym hosta (na dotychczasowym GitHub Pages plik jest pod ścieżką projektu), a następnie zgłoś `/sitemap.xml` w Search Console. Wysyłka nie gwarantuje indeksacji.
