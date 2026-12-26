# Materiały reklamowe Polskiego Atlasu

Folder leży poza `docs/`, więc nie trafia na stronę.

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

### Zmiany

Teksty, czasy i układ są w `zabory/film.html`. Ponowne nagranie (Playwright i ffmpeg):

    node reklama/zabory/nagraj.js film pion
