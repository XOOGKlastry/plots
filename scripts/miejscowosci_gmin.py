"""Miejscowości w gminach z Państwowego Rejestru Nazw Geograficznych (GUGiK, PRNG).

policz(prng_csv) zwraca liczby na gminę (TERYT 7 znaków, jak w aplikacji):
  msc   samodzielne miejscowości: miasta, wsie, osady, kolonie, osady leśne, przysiółki, osiedla, schroniska
  wsie  wsie (rodzaj „wieś”)
  czesci nazwane części miejscowości: części wsi i miast, przysiółki wsi, kolonie wsi, osady wsi itd.

Uruchomienie: py -3 scripts/miejscowosci_gmin.py <prng.csv>
  dopisuje wskaźniki msc_liczba, msc_wsie, msc_czesci do docs/data/wskazniki-inne.json
  i sekcję „Miejscowości w gminach” do docs/data/rekordy-polski.json.
Te same wskaźniki dopisuje mapgen/pkw/wskazniki_inne.py przy pełnej przebudowie (funkcja var_miejscowosci).
Kolumny prng.csv: nazwa, rodzaj, gmina, powiat, województwo, TERYT gminy, lon, lat.
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

ROK = 2026  # stan PRNG pobranego w listopadzie 2026
ZRODLO = "GUGiK, Państwowy Rejestr Nazw Geograficznych (urzędowe nazwy miejscowości)"
URL = "https://www.geoportal.gov.pl/pl/dane/panstwowy-rejestr-nazw-geograficznych-prng/"
GRUPA = "Miejscowości"
# rodzaje samodzielnych miejscowości; pozostałe („część wsi”, „przysiółek wsi”, „kolonia wsi”…) są częściami innych miejscowości
SAMODZIELNE = {"miasto", "wieś", "osada", "kolonia", "osada leśna", "przysiółek", "osiedle", "schronisko turystyczne"}


def policz(prng_csv):
    n = {"msc": defaultdict(int), "wsie": defaultdict(int), "czesci": defaultdict(int)}
    for row in csv.reader(open(prng_csv, encoding="utf-8")):
        if len(row) < 6 or len(row[5]) != 7:
            continue
        rodzaj, k = row[1], row[5]
        if rodzaj in SAMODZIELNE:
            n["msc"][k] += 1
            if rodzaj == "wieś":
                n["wsie"][k] += 1
        else:
            n["czesci"][k] += 1
    return {a: dict(b) for a, b in n.items()}


def var_miejscowosci(var, n, gminy):
    """Wskaźniki dla wskazniki_inne.py (var jak tam); gminy: lista kodów TERYT, brak wsi w gminie = 0."""
    var("msc_liczba", "Miejscowości w gminie (miasta, wsie, osady, kolonie)", "", "Ludność", 0, ROK,
        {k: n["msc"].get(k, 0) for k in gminy}, ZRODLO, URL, GRUPA, descriptive=True)
    var("msc_wsie", "Wsie w gminie", "", "Ludność", 0, ROK,
        {k: n["wsie"].get(k, 0) for k in gminy}, ZRODLO, URL, GRUPA, descriptive=True)
    var("msc_czesci", "Nazwane części miejscowości (części wsi i miast, przysiółki)", "", "Ludność", 0, ROK,
        {k: n["czesci"].get(k, 0) for k in gminy}, ZRODLO, URL, GRUPA, descriptive=True)


def odmiana(x, one, few, many):
    if x == 1:
        return one
    return few if x % 10 in (2, 3, 4) and x % 100 not in (12, 13, 14) else many


def main():
    prng = Path(sys.argv[1])
    data = Path(__file__).resolve().parent.parent / "docs" / "data"
    n = policz(prng)
    gm = json.loads((data / "gminy.json").read_text(encoding="utf-8"))["gminy"]
    kody = [g["k"] for g in gm]
    print("gmin z miejscowościami:", sum(1 for k in kody if n["msc"].get(k)), "z", len(kody),
          "| razem miejscowości:", sum(n["msc"].values()), "wsi:", sum(n["wsie"].values()), "części:", sum(n["czesci"].values()))

    # 1) wskaźniki w wskazniki-inne.json (ten sam format co var() w wskazniki_inne.py)
    p = data / "wskazniki-inne.json"
    doc = json.loads(p.read_text(encoding="utf-8"))
    idx = {k: i for i, k in enumerate(doc["units"])}
    new = []

    def var(key, label, unit, cat, digits, year, values, source, url=None, group=None, lower=False, descriptive=False):
        col = [None] * len(doc["units"])
        for k, v in values.items():
            if k in idx:
                col[idx[k]] = v
        item = {"key": key, "label": label, "unit": unit, "category": cat, "digits": digits, "years": [year], "values": [col],
                "source": source, "level": 6}
        if url:
            item["sourceUrl"] = url
        if group:
            item["group"] = group
        if lower:
            item["lowerBetter"] = True
        if descriptive:
            item["descriptive"] = True
        new.append(item)

    var_miejscowosci(var, n, kody)
    keys = {v["key"] for v in new}
    doc["variables"] = [v for v in doc["variables"] if v["key"] not in keys] + new
    p.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(p.name, "wskaźników:", len(doc["variables"]))

    # 2) rekordy: sekcja „Miejscowości w gminach”
    centra = json.loads((data / "gminy-centra.json").read_text(encoding="utf-8"))
    typ = {"gmina miejska": "miasto", "gmina wiejska": "gm. wiejska", "gmina miejsko-wiejska": "gm. miejsko-wiejska"}
    name = {g["k"]: f'{g["n"]} ({typ.get(g.get("typ"), "gmina")})' for g in gm}
    pt = lambda k: centra.get(k)

    def top(key, rev=True, filt=lambda k: True, cnt=10):
        ks = [k for k in kody if filt(k)]
        return sorted(ks, key=lambda k: (-n[key].get(k, 0) if rev else n[key].get(k, 0), name[k]))[:cnt]

    def row(k, val, desc):
        return [name[k], val, desc, pt(k)]

    m, w, c = n["msc"], n["wsie"], n["czesci"]
    wiejskie = lambda k: k.endswith("2")
    lists = [
        {"title": "Najwięcej miejscowości", "rows": [row(k, f'{m.get(k, 0)} {odmiana(m.get(k, 0), "miejscowość", "miejscowości", "miejscowości")}',
                                                          f'w tym {w.get(k, 0)} {odmiana(w.get(k, 0), "wieś", "wsie", "wsi")}') for k in top("msc")]},
        {"title": "Najwięcej wsi", "rows": [row(k, f'{w.get(k, 0)} {odmiana(w.get(k, 0), "wieś", "wsie", "wsi")}',
                                                 f'na {m.get(k, 0)} miejscowości w gminie') for k in top("wsie")]},
        {"title": "Najwięcej nazwanych części wsi i przysiółków", "rows": [row(k, f'{c.get(k, 0)} {odmiana(c.get(k, 0), "część", "części", "części")}',
                                                                                  f'w {m.get(k, 0)} miejscowościach') for k in top("czesci")]},
        {"title": "Gminy wiejskie z najmniejszą liczbą wsi", "rows": [row(k, f'{w.get(k, 0)} {odmiana(w.get(k, 0), "wieś", "wsie", "wsi")}',
                                                                           f'{m.get(k, 0)} {odmiana(m.get(k, 0), "miejscowość", "miejscowości", "miejscowości")} razem')
                                                                       for k in top("wsie", rev=False, filt=wiejskie)]},
    ]
    sec = {"id": "miejscowosci", "title": "Miejscowości w gminach", "icon": "map-pin", "color": ["#c2703d", "#c2703d"], "lists": lists}
    p = data / "rekordy-polski.json"
    rek = json.loads(p.read_text(encoding="utf-8"))
    secs = [s for s in rek["sections"] if s["id"] != "miejscowosci"]
    at = next((i + 1 for i, s in enumerate(secs) if s["id"] == "geografia"), len(secs))
    secs.insert(at, sec)
    rek["sections"] = secs
    p.write_text(json.dumps(rek, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for l in lists:
        print("-", l["title"], "|", "; ".join(r[0] + " " + r[1] for r in l["rows"][:3]))


if __name__ == "__main__":
    main()
