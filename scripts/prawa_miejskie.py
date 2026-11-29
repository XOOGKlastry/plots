"""Rok nadania praw miejskich -> docs/data/prawa-miejskie.json (kafel w rozdziale O gminie).
Wejście: scripts/dane/prawa_raw.json {"TERYT gminy|miasto": [tekst pola "prawa miejskie" z infoboksu polskiej Wikipedii, tytuł hasła]}.
Miasta z Państwowego Rejestru Nazw Geograficznych (rodzaj obiektu: miasto).
Wynik: {"gminy": {teryt: [[miasto, rok, opis, adres hasła]]}}, siedziba gminy pierwsza, dalej od najstarszych praw."""
import json, os, re, urllib.parse
H = os.path.dirname(__file__); D = os.path.join(H, "..", "docs", "data")
raw = json.load(open(os.path.join(H, "dane", "prawa_raw.json"), encoding="utf-8"))
gm = {g["k"]: g["n"] for g in json.load(open(os.path.join(D, "gminy.json"), encoding="utf-8"))["gminy"]}
out = {}
for key, (t, title) in raw.items():
    k, city = key.split("|", 1)
    if k not in gm: continue
    t = re.sub(r",(?=\S)", ", ", re.sub(r"\s*[-–]\s*", "–", t))
    m = re.search(r"\b(1[0-9]{3}|20[0-2][0-9]|[89][0-9]{2})\b", t)
    url = "https://pl.wikipedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))
    out.setdefault(k, []).append([city, int(m.group(1)) if m else None, t[:120], url])
for k, L in out.items():
    L.sort(key=lambda r: (r[0] != gm[k], r[1] or 9999))
json.dump({"zrodlo": "Wikipedia, pole prawa miejskie w infoboksach miast", "gminy": out},
          open(os.path.join(D, "prawa-miejskie.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), sum(len(v) for v in out.values()), out.get("1012053"), out.get("2477011"))
