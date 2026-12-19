"""Pałace, dwory i rezydencje oraz zdjęcia do warstwy „Zamki, pałace i rezydencje” (docs/data/zamki.geojson).

Zamki buduje zamki_buduj.py; ten skrypt dokłada im zdjęcia i dopisuje pałace oraz dwory, ale tylko te, które mają zdjęcie.
Wejście (Documents/mapgen/nowe/rezydencje):
  wd.json       Wikidata: pałace i dwory w Polsce (wd_pobierz.py)
  nid.csv       rejestr i ewidencja zabytków NID: pałace, dwory, zespoły (nid.sql)
  foto.json     zdjęcie obiektu: Wikidata P18 albo artykuł pl.wikipedia (zdjecia.py)
  pliki.json    wszystkie zdjęcia Commons z „pałac, dwór, zamek, ruiny” w tytule, ze współrzędnymi (obszary.py)
  autorzy.json  autor i licencja (zdjecia.py, autorzy_dopisz.py)
Pola: t = p pałac, d dwór; brak t = zamek. it/ia/il = plik, autor, licencja.
Uruchomienie: python scripts/rezydencje_buduj.py   (--lista: tylko wypisz pliki bez autora do autorzy_brak.json)
"""
import csv
import json
import math
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import unquote

NOWE = Path.home() / "Documents" / "mapgen" / "nowe"
KAT = NOWE / "rezydencje"
DATA = Path(__file__).resolve().parent.parent / "docs" / "data"
PSQL = r"C:\Program Files\PostgreSQL\18\bin\psql.exe"
ROM = {"I": 1, "V": 5, "X": 10, "L": 50}
TYTUL = "Zamki, pałace i rezydencje"

PLIK = re.compile(r"\.(jpe?g|png|webp)$", re.I)
# zdjęcie ma pokazywać budowlę, a nie herb, plan, wnętrze ani sąsiada
ZLE = re.compile(r"\b(herb|coat of arms|mapa|map|plan|rzut|tablica|plaque|wn[ęe]trz\w*|interior|ko[śs]ci[óo][łl]\w*|church|kirche|pomnik\w*|monument|"
                 r"cmentarz\w*|studnia|nagrob\w*|kaplic\w*|chapel|portret\w*|portrait|dworzec|dworc\w*|station|bahnhof|logo|szkic|schemat|"
                 r"park\b(?! i pa)|aleja|drzew\w*|d[ąa]b|lipa|staw|stajni\w*|spichlerz\w*|oficyn\w*|brama|gate|folwark\w*|gorzelni\w*|"
                 r"stodo[łl]\w*|rz[ąa]dc[óo]wk\w*|czworak\w*|obora|detal\w*|detail|rze[źz]b\w*|sculpture|fontann\w*|fountain|most|bridge|hotel room|"
                 r"klatk\w*|schod\w*|portal\w*|sala|komnat\w*|ballsaal|salon|balkon\w*|gospodarcz\w*|annex|clerk|fragment|park island|g[óo]ra zamkowa|sufit|strop|kominek|pa[łl]ac(?:yk)? kultury|pa[łl]ac [śs]lub[óo]w|lodow\w*|event|koncert\w*|rekonstrukc\w*|map of)\b", re.I)
WZ = {"z": re.compile(r"\bzam(ek|ku|czysk\w*)\b|castle|\bruin|burg\b|schlo[sß]|wie[żz]a|baszt|warowni", re.I),
      "p": re.compile(r"pa[łl]ac|palace|schlo[sß]|rezyden|residenc|\bzam(ek|ku)\b|\bdw[óo]r\b", re.I),
      "d": re.compile(r"\bdw[óo]r\b|\bdworu\b|\bdwork\w*|dworek|manor|herrenhaus|gutshaus|pa[łl]ac", re.I)}


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.3 * math.cos(math.radians((a[1] + b[1]) / 2)), (a[1] - b[1]) * 110.6)


class Siatka:
    """Szybkie szukanie sąsiadów w promieniu do ok. 1 km."""

    def __init__(self):
        self.k = defaultdict(list)

    def dodaj(self, xy, v):
        self.k[(int(xy[0] * 60), int(xy[1] * 90))].append((xy, v))

    def blisko(self, xy, r):
        cx, cy = int(xy[0] * 60), int(xy[1] * 90)
        w = [(km(xy, p), v) for dx in (-1, 0, 1) for dy in (-1, 0, 1) for p, v in self.k[(cx + dx, cy + dy)]]
        return sorted((x for x in w if x[0] <= r), key=lambda x: x[0])


def rom(s):
    v = 0
    for i, c in enumerate(s):
        x = ROM[c]
        v += -x if i + 1 < len(s) and ROM[s[i + 1]] > x else x
    return v


def wiek(t):
    c = [rom(m) for m in re.findall(r"\b([XVI]{1,5})\b", t or "") if 10 <= rom(m) <= 20]
    c += [(int(m) - 1) // 100 + 1 for m in re.findall(r"\b(1[0-9]{3})\b", t or "") if int(m) <= 1950]
    return min(c) if c else None


def czytaj(n, d=None):
    p = KAT / n
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else d


def gminy(pkt):
    """Gmina dla punktu: granice PRG w lokalnej bazie."""
    tmp = KAT / "pkt.csv"
    with open(tmp, "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows((i, *p) for i, p in enumerate(pkt))
    sql = ("create temp table p(i int, lon float8, lat float8); "
           f"\\copy p from '{tmp.as_posix()}' csv\n"
           "\\copy (select p.i, g.jpt_kod_je from p join administracja.gminypolskie g on st_intersects(g.geom, st_transform(st_setsrid(st_point(p.lon, p.lat), 4326), 2180))) to stdout csv\n")
    r = subprocess.run([PSQL, "-U", "postgres", "-d", "gisss", "-q"], input=sql.encode(), capture_output=True, check=True)
    return {int(a): b for a, b in (l.split(",") for l in r.stdout.decode().split() if "," in l)}


def main():
    wd, foto, aut = czytaj("wd.json"), czytaj("foto.json"), czytaj("autorzy.json", {})
    pliki = czytaj("pliki.json", {"pliki": {}})["pliki"]
    miejsca = czytaj("miejsca.json", {})
    doc = json.loads((DATA / "zamki.geojson").read_text(encoding="utf-8"))
    zamki = [f for f in doc["features"] if not f["properties"].get("t")]

    odrzucone = set(czytaj("odrzucone.json", []))  # obejrzane i odrzucone ręcznie: wnętrza, tablice, mapy, inne budynki
    odrzucone |= {t for t, a in aut.items() if a and a["it"] in odrzucone}  # pliki, które w Commons zmieniły nazwę
    foto = {k: v for k, v in foto.items() if v.get("it") not in odrzucone}
    po_nazwie = {k: t for k, t in czytaj("po_nazwie.json", {}).items() if t.replace("_", " ") not in odrzucone}
    for f in zamki:
        p = f["properties"]
        if (p.get("it") or "").replace("_", " ") in odrzucone:
            for x in ("it", "ia", "il"):
                p.pop(x, None)
        if "#" in p["n"]:  # nazwa z odnośnika do części artykułu
            p["n"], p["wp"] = f'Pałac w miejscowości {p["m"]}', p["wp"].split("#")[0]
    fs = Siatka()
    for t, (x, y, w) in pliki.items():
        if t not in odrzucone and x is not None and w >= 640 and PLIK.search(t) and not ZLE.search(t):
            fs.dodaj((x, y), (t, w))
    uzyte = {f["properties"]["it"].replace("_", " ") for f in zamki if f["properties"].get("it")} | {v["it"] for v in foto.values() if v.get("it")}

    def z_miejsca(xy, typ, r):
        """Zdjęcie zrobione najbliżej obiektu, z nazwą budowli w tytule; jedno zdjęcie tylko dla jednego obiektu."""
        # z serii ujęć jednego autora pierwsze (najniższy numer) zwykle pokazuje cały budynek
        nr = lambda t: int((re.findall(r"(\d{1,3})(?=\W*\.\w+$)", t) or ["0"])[-1])
        c = [(round(d / .05), 0 if re.search(r"front|elewacja|widok|fasad", t, re.I) else 1, min(nr(t), 50), -min(w, 4000), t)
             for d, (t, w) in fs.blisko(xy, r) if WZ[typ].search(t) and t not in uzyte]
        if not c:
            return None
        t = min(c)[4]
        uzyte.add(t)
        return t

    def opis(p, t):
        a = aut.get(t)
        if a is None and t in aut:
            return False  # plik skasowany z Commons
        p["it"] = a["it"] if a else t
        if a and a["il"]:
            p["ia"], p["il"] = a["ia"], a["il"]
        return True

    # 1) zamki: brakujące zdjęcia, autorzy
    nowe = 0
    for f in zamki:
        p = f["properties"]
        k = p.get("q") or p.get("o") or p["n"] + "|" + p["m"]
        t = p.get("it") or (foto.get(k) or {}).get("it")
        if not t:
            xy = f["geometry"]["coordinates"]
            # w tym samym miejscu zdjęcie bywa podpisane „pałac” albo „dwór”; na końcu zdjęcia znalezione po nazwie i przejrzane ręcznie
            t = z_miejsca(xy, "z", .3 if p["s"] != "n" else .15) or z_miejsca(xy, "p", .06) or z_miejsca(xy, "d", .06) or po_nazwie.get(k)
            nowe += bool(t)
        if t and not (p.get("ia") and p.get("il")):
            opis(p, t.replace("_", " "))

    # 2) pałace i dwory
    zs = Siatka()
    for f in zamki:
        zs.dodaj(f["geometry"]["coordinates"], f)
    qz = {q for f in zamki for q in [f["properties"].get("q"), *f["properties"].get("qa", [])] if q}
    nid = Siatka()
    nr = [r for r in csv.DictReader(open(KAT / "nid.csv", encoding="utf-8")) if re.match(r"(zespół/ )?(pałac|dwór|dwór obronny|rezydencja)$", r["funkcja"])]
    for r in nr:
        nid.dodaj((float(r["lon"]), float(r["lat"])), r)

    kand = []
    for q, x in wd.items():
        m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", x.get("coord", ""))
        xy = (float(m[1]), float(m[2])) if m else miejsca.get(q)
        if not xy or q in qz:
            continue
        n = re.sub(r"\s*\([^)]*\)$", "", x["wp"].replace("_", " ")) if x.get("wp") else x.get("label", "")
        kand.append({"xy": tuple(xy), "q": q, "wp": (x.get("wp") or "").replace(" ", "_"), "n": n, "it": (foto.get(q) or {}).get("it"),
                     "st": x.get("state", "").rsplit("/", 1)[-1], "kl": x["kl"], "rok": x.get("inception", "")})
    for r in nr:
        if not re.search(r"dworzec|dworc", r["nazwa"], re.I):
            kand.append({"xy": (float(r["lon"]), float(r["lat"])), "q": "", "wp": "", "n": "", "it": None, "st": "", "kl": ["dwór" if "dwór" in r["funkcja"] else "pałac"], "rok": "", "nid": r})
    zesp = lambda o: bool(re.match(r"zespół", o["n"] or (o.get("nid") or {}).get("nazwa", ""), re.I))
    # najpierw obiekty z artykułem, potem ze zdjęciem, na końcu całe zespoły: pałac ma pierwszeństwo przed wpisem o zespole
    kand.sort(key=lambda o: (not o["wp"], not o["it"], zesp(o), not o["q"], o["q"], o["xy"]))
    zly = re.compile(r"\b(kamienic|oficyn|brama|spichlerz|stajni|park\b|folwark|oranżeri|kordegard|dworzec|ogrodzeni|budynek gospod|obora|stodoł|ratusz|kościół|klasztor|fabryk|hotel|szkoł|willa)", re.I)
    out, ps = [], Siatka()
    for o in kand:
        if zly.search(o["n"]) and not re.search(r"pałac|dw[óo]r\b|dworek", o["n"], re.I):
            continue
        if zs.blisko(o["xy"], .12):
            continue
        sasiad = next((s for d, s in ps.blisko(o["xy"], .35) if not (o["wp"] and s["wp"]) and (d <= .13 or zesp(o) or zesp(s) or not o["q"])), None)
        w = next((r for _, r in nid.blisko(o["xy"], .15)), None)
        if sasiad:
            sasiad["nr"] = sasiad["nr"] or o.get("nid") or w
            continue
        typ = "d" if re.search(r"^(zespół )?(dw[óo]r|dworek|dworsk)", o["n"], re.I) or (not o["n"] and o["kl"] == ["dwór"]) else "p"
        if not o["n"] and o.get("nid") and re.search(r"dw[óo]r", o["nid"]["nazwa"], re.I):
            typ = "d"
        if not o["it"]:
            o["it"] = z_miejsca(o["xy"], typ, .2)
        if not o["it"]:
            continue
        o.update(t=typ, nr=o.get("nid") or w)
        out.append(o)
        ps.dodaj(o["xy"], o)

    if "--lista" in sys.argv:
        b = sorted({o["it"] for o in out if o["it"] not in aut} | {f["properties"]["it"] for f in zamki if f["properties"].get("it") and not f["properties"].get("il") and f["properties"]["it"] not in aut})
        (KAT / "autorzy_brak.json").write_text(json.dumps(b, ensure_ascii=False), encoding="utf-8")
        print("bez autora:", len(b))
        return

    tg = gminy([o["xy"] for o in out])
    prng = Siatka()
    for r in csv.reader(open(NOWE / "granice" / "prng.csv", encoding="utf-8")):
        if len(r) > 7 and r[1] in ("miasto", "wieś", "osada", "kolonia", "część miasta"):
            prng.dodaj((float(r[6]), float(r[7])), (r[0], r[1]))
    gm = {g["k"]: g["n"] for g in json.loads((DATA / "gminy.json").read_text(encoding="utf-8"))["gminy"]}

    def miejscowosc(xy):
        c = [(d * (.6 if t in ("miasto", "wieś") else 1), n) for r in (1.2, 4) for d, (n, t) in prng.blisko(xy, r)]
        return min(c)[1] if c else ""

    # stan „ruina” z Wikidata albo z nazwy w rejestrze
    feats = []
    for i, o in enumerate(out):
        if i not in tg:
            continue  # poza Polską albo na wodzie
        n, r, msc = o["n"], o["nr"], miejscowosc(o["xy"])
        if not n or re.fullmatch(r"(zespół )?(pałac(owy)?|dw[óo]r(ski)?|dworek)([ -]?parkowy)?", n, re.I) or re.match(r"Q\d+$", n) or re.search(r";|,\s*(ok\.|\d|[XVI]+\b|k\.|pocz|pol|po[łl]\.)|\(dec\.|\(d\.", n):
            m = re.match(r"(.+?)\s+\(dec\.[^)]*\)\s+(w\s.+)$", n or "")
            n = f"{m[1]} {m[2]}" if m else f'{"Dwór" if o["t"] == "d" else "Pałac"} w miejscowości {gm.get(tg[i], msc) if tg[i].endswith("1") else msc}'
        if "<s>" in n:
            continue  # określenie skreślone w ewidencji, czyli obiekt nie jest pałacem ani dworem
        n = re.sub(r"^Zespół pałacow\w*([ -]+(parkow|folwarczn|ogrodow)\w*)*(?=[ ,]|$)", "Pałac", n)
        n = re.sub(r"^Zespół dworsk\w*([ -]+(parkow|folwarczn|ogrodow)\w*)*(?=[ ,]|$)", "Dwór", n)
        n = (n[:1].upper() + n[1:]).strip(" ,")
        n = re.sub(r"^(Pałac|Dwór|Ruina pałacu|Ruina dworu), (.+?) (we?) ([A-ZŁŚŻŹĆ].+)$", r"\1 \3 \4 (\2)", n)
        ruina = o["st"] == "Q56557159" or re.search(r"ruin", (r or {}).get("nazwa", "") + " " + n, re.I)
        p = {"n": n, "m": msc, "t": o["t"], "s": "n" if o["st"] in ("Q56556915", "Q19860854") else "r" if ruina else "z", "g": tg[i], "gn": gm.get(tg[i], "")}
        # datowanie z rejestru tylko z tego samego miejsca (w miastach obok stoją inne zabytki); pałaców sprzed XV w. nie było, to starsze mury
        dok = r if r and km(o["xy"], (float(r["lon"]), float(r["lat"]))) <= .06 else None
        w = wiek(o["rok"][:4]) or wiek((dok or {}).get("datowanie"))
        if w and w >= 15:
            p["w"] = w
        if not opis(p, o["it"]) or not p.get("il"):  # bez autora i licencji nie pokazujemy
            continue
        if o["wp"]:
            p["wp"] = o["wp"]
        if o["q"]:
            p["q"] = o["q"]
        p["z"] = (["Wikidata"] if o["q"] else []) + ([f'NID {r["r"]}'] if r else [])
        feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(c, 5) for c in o["xy"]]}, "properties": p})
    # to samo zdjęcie blisko siebie = ten sam pałac wpisany dwa razy; zostaje wpis z artykułem albo z zabytku istniejącego
    ost, widz = [], {}
    for f in sorted(feats, key=lambda f: ("wp" not in f["properties"], f["properties"]["s"] != "z", f["properties"]["n"])):
        if widz.setdefault(f["properties"]["it"], f) is f:
            ost.append(f)
    zdj_z = {f["properties"].get("it") for f in zamki}
    feats = [f for f in ost if f["properties"]["it"] not in zdj_z]
    feats.sort(key=lambda f: f["properties"]["n"])
    # pałace najpierw, żeby zamki rysowały się na wierzchu
    (DATA / "zamki.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": feats + zamki}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    zz = [f["properties"] for f in zamki]
    print("zamki", len(zz), "ze zdjęciem", sum("it" in p for p in zz), "(nowe z miejsca:", nowe, ")")
    print("pałace", sum(f["properties"]["t"] == "p" for f in feats), "dwory", sum(f["properties"]["t"] == "d" for f in feats), "| stan", Counter(f["properties"]["s"] for f in feats),
          "| bez autora", sum("il" not in f["properties"] for f in feats), "| gmin", len({f["properties"]["g"] for f in feats}))
    rekordy(feats, gm)


def rekordy(feats, gm):
    p = DATA / "rekordy-polski.json"
    rek = json.loads(p.read_text(encoding="utf-8"))
    centra = json.loads((DATA / "gminy-centra.json").read_text(encoding="utf-8"))
    sec = next(s for s in rek["sections"] if s["id"] == "zamki")
    sec["title"] = TYTUL
    gus = json.loads((DATA / "gus-energia.json").read_text(encoding="utf-8"))
    v = next(x for x in gus["variables"] if x["key"] == "nid_rezydencje")
    w = sorted(((a, k) for k, a in zip(gus["units"], v["values"][-1]) if a and k in gm), key=lambda x: (-x[0], gm[x[1]]))[:10]
    T = "Gminy z największą liczbą pałaców, dworów i zamków"
    ile = lambda n: f'{n} {"zabytki" if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else "zabytków"}'
    sec["lists"] = [l for l in sec["lists"] if l["title"] != T] + [
        {"title": T, "rows": [[gm[k], ile(int(a)), "wpisane do rejestru i ewidencji zabytków NID", centra.get(k)] for a, k in w]}]
    p.write_text(json.dumps(rek, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for l in sec["lists"][-1:]:
        print("-", l["title"], "|", "; ".join(f"{x[0]} {x[1]}" for x in l["rows"]))


if __name__ == "__main__":
    main()
