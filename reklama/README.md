# Materiały reklamowe Polskiego Atlasu

Folder leży poza `docs/`, więc nie trafia na stronę. Każdy film jest w trzech formatach w podfolderze `gotowe/`:

| Końcówka nazwy | Rozmiar | Gdzie |
|---|---|---|
| `-pion.mp4` | 1080×1920 | TikTok, YouTube Shorts, Facebook Reels |
| `-poziom.mp4` | 1920×1080 | YouTube |
| `-post.mp4` | 1080×1350 | post na Facebooku |

Filmy nie mają głosu ani muzyki.

## Film wprowadzający (`wstep/`, 46 s)

Logo, 2479 gmin, sześć warstw, dawne nazwy, wskaźniki, wykres, opowieści, logo.

**TikTok:** Cała Polska na jednej mapie. Warstwy, dawne nazwy i 190 opowieści. Co znajdziesz o swojej gminie? #polska #mapy #geografia #ciekawostki

**YouTube, tytuł:** Polski Atlas: cała Polska na jednej mapie
**YouTube, opis:** Dane gmin, mapy historyczne, dawne nazwy i opowieści. Bezpłatnie, bez konta: https://xoogklastry.github.io/plots/ Dane: GUS, GUGiK, NID, GDOŚ, GUNB, Wikidata, © OpenStreetMap, OpenHistoricalMap.

**Facebook:** Jak nazywała się kiedyś twoja miejscowość? Ile masz do pociągu? Sprawdź swoją gminę na mapie: https://xoogklastry.github.io/plots/

## „Tysiąc lat granic” (`tysiac-lat/`, 38 s)

Kto rządził każdą dzisiejszą gminą od 966 r. Dane z opowieści `?opowiesc=dzieje`. Granice są przybliżone.

**TikTok:** 1000 lat Polski na jednej mapie. Kto rządził twoją gminą? #historia #polska #mapy #historiapolski

**YouTube, tytuł:** 1000 lat granic Polski na jednej mapie
**YouTube, opis:** Kto rządził każdą dzisiejszą gminą od 966 r. do dziś. Cała opowieść: https://xoogklastry.github.io/plots/?opowiesc=dzieje Granice: OpenHistoricalMap i Cliopatria (Seshat Global History Databank), przybliżone.

**Facebook:** Ile lat łącznie należały do Polski? Gniezno około 937, Wrocław 408, Szczecin 175. A twoja gmina? https://xoogklastry.github.io/plots/?opowiesc=dzieje

## „Zabory wciąż widać” (20 s, bez głosu i muzyki)

| Plik w `zabory/gotowe/` | Rozmiar | Gdzie |
|---|---|---|
| `zabory-pion.mp4` | 1080×1920 | TikTok, YouTube Shorts, Facebook Reels |
| `zabory-poziom.mp4` | 1920×1080 | YouTube |
| `zabory-post.mp4` | 1080×1350 | post na Facebooku |

Liczby i mapy pochodzą z opowieści `?opowiesc=zabory`, kroki 1–4.

### Teksty do postów

**TikTok:** Zaborów nie ma od ponad stu lat, a na mapie gazu i gospodarstw wciąż je widać. Jak jest w twojej gminie? #polska #mapy #historia #ciekawostki

**YouTube, tytuł:** Zaborów nie ma od ponad 100 lat. Na mapie wciąż je widać
**YouTube, opis:** Gospodarstwa, gaz i wodociągi w gminach dawnych zaborów. Cała opowieść: https://xoogklastry.github.io/plots/?opowiesc=zabory Dane: GUS. Granice z 1914 r.: OpenHistoricalMap.

**Facebook:** Typowa gmina dawnego zaboru austriackiego: gaz z sieci ma 78% mieszkańców. Rosyjskiego: 4%. Granice zniknęły ponad sto lat temu, różnice zostały. Sprawdź swoją gminę: https://xoogklastry.github.io/plots/?opowiesc=zabory

## Zmiany

Teksty, czasy i sceny są w `<film>/film.html`. Wspólne części nowych filmów (układ formatów, mapa, logo, adres na końcu) są w `silnik.js`. Animacja logo to oryginał z `docs/mapapolski/przejscie.js`. Ponowne nagranie wymaga Playwright i ffmpeg:

    node reklama/nagraj.js film wstep pion
