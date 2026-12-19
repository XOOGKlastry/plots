"""Małe zbiory dla opowieści (docs/opowiesci.js): liczone raz z danych, które aplikacja już ma.

  miasta.json    miasta z rokiem praw miejskich, utratą praw w latach 1869–1870 i rokiem powrotu (z prawa-miejskie.json)
  prognoza.json  ludność powiatów 2023, 2030, 2040, 2050, 2060 i udział osób 65+ (GUS)
  dojazdy.json   najczęstszy kierunek wyjazdów do pracy z każdej gminy, wyjeżdżający i przyjeżdżający (NSP 2021)
  nazwiska.json  najczęstsze nazwisko powiatu, łącznie formy męska i żeńska, nazwiska charakterystyczne (z nazwiska-pow.json)
  kolej.json     kilometry dawnej kolei na 100 km² według granic z 1914 r. i w gminach

Działki przy dawnej granicy (granica_*.json) pochodzą z mapgen/nowe/opowiesci/okna.py i granica.py.
Uruchomienie: py -3 scripts/opowiesci_dane.py
"""
import json
import re
from collections import Counter
from pathlib import Path

D = Path(__file__).resolve().parent.parent / "docs" / "data"
OUT = D / "opowiesci"
rd = lambda f: json.loads((D / f).read_text(encoding="utf-8"))
POPRAWKI = {"Lipsk": 1580}  # rok z infoboksu odczytany błędnie
RZ = {"X": 10, "XI": 11, "XII": 12, "XIII": 13, "XIV": 14, "XV": 15, "XVI": 16}


def zapisz(nazwa, o):
    OUT.mkdir(exist_ok=True)
    (OUT / nazwa).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(nazwa, (OUT / nazwa).stat().st_size)


def miasta():
    """[nazwa, gmina, wiek nadania, rok albo null, 1 = prawa odebrane w latach 1869–1870, rok powrotu]"""
    w = []
    for k, l in rd("prawa-miejskie.json")["gminy"].items():
        for n, rok, opis, *_ in l:
            opis = opis or ""
            if n in POPRAWKI:
                rok = POPRAWKI[n]
            m = re.search(r"\b(X[VI]*)\b", opis)
            wiek = (rok - 1) // 100 + 1 if rok else RZ.get(m[1]) if m else None
            od = re.search(r"18(?:69|70)", opis)
            utr = bool(od and rok and rok < 1869)
            po = [int(y) for y in re.findall(r"\b(1[89]\d\d|20[0-2]\d)\b", opis[od.end():])] if utr else []
            lata = [int(y) for y in re.findall(r"\b(1\d\d\d|20[0-2]\d)\b", opis)]
            w.append([n, k, wiek, rok, int(utr), min(po) if po else None, max(lata) if lata else rok])
    w.sort(key=lambda x: (x[3] or 9999, x[0]))
    print("miast", len(w), "bez wieku", sum(x[2] is None for x in w), "utraciły", sum(x[4] for x in w), "powrót znany", sum(bool(x[5]) for x in w))
    zapisz("miasta.json", {"zrodlo": "Wikipedia (prawa miejskie w artykułach o miastach), opracowanie własne", "m": w})


def prognoza():
    lata, pow_, suma = ["2023", "2030", "2040", "2050", "2060"], {}, Counter()
    for f in sorted((D / "prognoza").glob("*.json")):
        j = json.loads(f.read_text(encoding="utf-8"))
        i = [j["lata"].index(int(y)) for y in lata]
        for k, p in j["pow"].items():
            st = lambda y: round(sum(sum(p["p"][y][s][13:]) for s in "mk") / sum(sum(p["p"][y][s]) for s in "mk") * 100, 1)
            pow_[k] = [p["n"], [p["t"][x] for x in i], st("2023"), st("2060")]
            for y, x in zip(lata, i):
                suma[y] += p["t"][x]
    print("powiatów", len(pow_), dict(suma), "rosnących", sum(p[1][-1] > p[1][0] for p in pow_.values()))
    zapisz("prognoza.json", {"zrodlo": "GUS, Prognoza ludności rezydującej na lata 2023–2060 (powiaty)", "lata": [int(y) for y in lata], "pl": [suma[y] for y in lata], "pow": pow_})


def dojazdy():
    g, n = {}, Counter()
    for f in sorted((D / "dojazdy").glob("*.json")):
        for k, x in json.loads(f.read_text(encoding="utf-8"))["gminy"].items():
            t = x.get("do") or []
            g[k] = [x.get("o") or 0, x.get("i") or 0, *([t[0][0], t[0][1]] if t else [None, 0])]
            if t:
                n[t[0][0]] += 1
    # wszystkie strumienie do Warszawy (linie na mapie)
    waw = {}
    for f in sorted((D / "dojazdy").glob("*.json")):
        for k, x in json.loads(f.read_text(encoding="utf-8"))["gminy"].items():
            for c, v in x.get("do") or []:
                if c == "1465011" and v >= 20:
                    waw[k] = v
    print("gmin", len(g), "do Warszawy z", len(waw), n.most_common(22))
    zapisz("dojazdy.json", {"zrodlo": "GUS, Narodowy Spis Powszechny 2021: przepływy ludności związane z zatrudnieniem", "gminy": g, "waw": waw})


def nazwiska():
    baza = lambda n: n[:-1] + "i" if re.search(r"[sc]ka$|dzka$", n) else n
    w, para = {}, Counter()
    for k, p in rd("nazwiska-pow.json")["pow"].items():
        t, r, rod = p["top"], {}, Counter()
        for n, v in t:
            r[baza(n)] = r.get(baza(n), 0) + v
            rod[baza(n)] += 1
        c = max(r.items(), key=lambda x: x[1])
        # pewny wynik: druga forma spoza pierwszej dziesiątki ma najwyżej tyle, co dziesiąte nazwisko
        mx = max((v + (t[-1][1] if re.search(r"ki$", n) and rod[n] == 1 else 0) for n, v in r.items() if n != c[0]), default=0)
        w[k] = [p["n"], t[0][0], t[0][1], c[0], c[1], int(c[1] >= mx), sum(bool(re.search(r"[sc]k[ia]$|dzk[ia]$", n)) for n, _ in t), p["ch"][0][0] if p.get("ch") else None]
        para[c[0]] += 1
    print("osobno", Counter(x[1] for x in w.values()).most_common(8), "razem", para.most_common(12), "pewne", sum(x[5] for x in w.values()))
    zapisz("nazwiska.json", {"zrodlo": "Rejestr PESEL 2002 (liczba osób), serwis nazwisk Zygmunta Bronka", "pow": w})


def kolej():
    j, zb = rd("granice/kolej_dawna.geojson"), rd("zabory.json")["gminy"]
    pw = {}
    import math
    t = rd("municipalities.topojson")
    sc, tr = t["transform"]["scale"], t["transform"]["translate"]
    arcs = []
    for a in t["arcs"]:
        x = y = 0
        l = []
        for dx, dy in a:
            x, y = x + dx, y + dy
            l.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
        arcs.append(l)
    for o in t["objects"].values():
        for g in o["geometries"]:
            if not g["type"]:
                continue
            s = 0
            for poly in g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]:
                for i, ring in enumerate(poly):
                    c = []
                    for a in ring:
                        c += arcs[a] if a >= 0 else arcs[~a][::-1]
                    la = math.cos(math.radians(c[0][1]))
                    s += (1 if i == 0 else -1) * abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(c, c[1:] + c[:1]))) / 2 * 111.32 * la * 110.57
            pw[g["properties"]["k"]] = s
    km, ar = Counter(), Counter()
    for k, v in zb.items():
        if v[1] >= 80 and k in pw:
            z = ("pru" if v[2] else "zach") if v[0] == "pru" else v[0]
            ar[z] += pw[k]
    for g in j["gminy"]:
        v = zb.get(g["t"])
        if v and v[1] >= 80:
            km[("pru" if v[2] else "zach") if v[0] == "pru" else v[0]] += g["d"]
    d = sum(f["properties"]["l"] for f in j["features"] if f["properties"]["k"] == "d")
    ww = sum(f["properties"]["l"] for f in j["features"] if f["properties"]["k"] == "w")
    r = {z: round(km[z] / ar[z] * 100, 2) for z in ar}
    print("km dawnej", round(d), "wąskotorowej", round(ww), r, {z: round(km[z]) for z in km})
    zapisz("kolej.json", {"zrodlo": "© OpenStreetMap, stan 2026", "km": round(d), "waskie": round(ww), "na100": r, "kmz": {z: round(v) for z, v in km.items()},
                          "top": sorted([[g["t"], g["n"], g["d"]] for g in j["gminy"]], key=lambda x: -x[2])[:8]})


miasta(); prognoza(); dojazdy(); nazwiska(); kolej()
