"""Zamki w Polsce: jedna lista z czterech źródeł.

Wejście (Documents/mapgen/nowe/zamki):
  nid.csv       rejestr i ewidencja zabytków NID (gisss zabytki.*, nid.sql): r, inspire_id, nazwa, funkcja, datowanie, status, lon, lat, teryt
  wd.json       Wikidata SPARQL (wd.rq): elementy klasy „zamek” (Q23413 i podklasy) w Polsce
  osm.json      OpenStreetMap (osm.ql, Overpass): historic=castle i ruiny zamków
  wiki_kat.json pl.wikipedia: artykuły z Kategoria:Zamki w Polsce i podkategorii (wiki_kat.py)
  orle.json     zamki z artykułu „Szlak Orlich Gniazd” (linki, pl.wikipedia)
  ../granice/prng.csv  nazwy miejscowości (najbliższa miejscowość dla wpisów bez nazwy)

Łączenie: najpierw po identyfikatorze Wikidata (OSM wikidata=, artykuł Wikipedii), potem po odległości (≤ 350 m).
Obiekt zostaje, gdy ma „rdzeń”: zamek w rejestrze/ewidencji NID, element Wikidata, artykuł z kategorii zamków
albo zamek obronny / ruinę w OSM. Same części zespołów (łącznik, galeria, brama) i pałace z OSM tylko uzupełniają.

Wyjście: docs/data/zamki.geojson, wskaźnik zamki_liczba w wskazniki-inne.json, sekcja „Zamki” w rekordy-polski.json.
Uruchomienie: py -3 scripts/zamki_buduj.py [katalog]
Tryb offline (przegląd istniejącego snapshotu): python scripts/zamki_buduj.py --from-snapshot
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

KAT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Documents" / "mapgen" / "nowe" / "zamki"
DATA = Path(__file__).resolve().parent.parent / "docs" / "data"
R_KM = 0.35
ROM = {"I": 1, "V": 5, "X": 10, "L": 50}
nie_zamek = re.compile(r"^\s*(ruiny\s+|pozostałości\s+)?(pałac|dw[óo]r|dworu|pałacu|fort|gród|grodu|zespół pałac|zespół dworsk|twierdz|bunkier|schron|willa|kasztel|dom )", re.I)


LUBSKO_PRIMARY = "Q30143243"
LUBSKO_ALIAS = "Q19401685"
FOREIGN = {"Q2652794"}  # Medininkai, Litwa; nie część zestawu „Zamki w Polsce”.
DATING = {"Q9386688": (13, "budowa prawdopodobnie na przełomie XIII i XIV w.",
                       "https://zabytek.pl/pl/obiekty/g-252937")}
CREDITS = {
    "Plock_Castle.JPG": ("Ruben Castelnuovo", "CC BY-SA 2.5"),
    "Zamek_Olsztyn_(2).jpg": ("Monika Towiańska", "CC BY-SA 4.0"),
    "Lubsko_zamek_02.jpg": ("Skarabeusz", "CC BY-SA 3.0"),
}


def reviewed_features(features, *, legacy=False):
    """Jawne korekty redakcyjne; nie rozszerzaj progu scalania innych zamków."""
    primary = next((f for f in features if f["properties"].get("q") == LUBSKO_PRIMARY), None)
    if primary:
        rows = [f for f in features if f["properties"].get("q") in (LUBSKO_PRIMARY, LUBSKO_ALIAS)]
        p = primary["properties"]
        p.update(qa=[LUBSKO_ALIAS], nid="https://zabytek.pl/pl/obiekty/lubsko-zamek",
                 z=sorted({z for f in rows for z in f["properties"]["z"]}))
    out = []
    for f in features:
        p = f["properties"]
        q = p.get("q")
        if q in FOREIGN or (primary and q == LUBSKO_ALIAS):
            continue
        if legacy and "i" in p:
            # Pole i pochodzi ze starego formatu; nowe it jest tytułem, nie fragmentem URL.
            p.setdefault("it", unquote(p.pop("i")))
        if p.get("it"):
            credit = CREDITS.get(p["it"].replace(" ", "_"))
            if credit:
                p["ia"], p["il"] = credit
        if q in DATING:
            p["w"], p["date"], p["nid"] = DATING[q]
        out.append(f)
    return out


def write_outputs(features):
    """Pałace i dwory (pole t) dopisuje rezydencje_buduj.py: tu zostają takie, jakie były, a zamki idą na wierzch."""
    features = [f for f in features if not f["properties"].get("t")]
    try:
        inne = [f for f in json.loads((DATA / "zamki.geojson").read_text(encoding="utf-8"))["features"] if f["properties"].get("t")]
    except FileNotFoundError:
        inne = []
    features.sort(key=lambda f: f["properties"]["n"])
    (DATA / "zamki.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": inne + features},
                                      ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("zamki.geojson:", len(features), "| bez dopasowanej gminy:",
          sum(1 for f in features if not f["properties"]["g"]))
    wskaznik_i_rekordy(features)



def km(a, b):
    r = math.pi / 180
    return 6371 * math.hypot((b[0] - a[0]) * r * math.cos((a[1] + b[1]) / 2 * r), (b[1] - a[1]) * r)


def rom(s):
    v = 0
    for i, c in enumerate(s):
        x = ROM[c]
        v += -x if i + 1 < len(s) and ROM[s[i + 1]] > x else x
    return v


def wiek(txt):
    """Najwcześniejszy wiek z opisu datowania („XIV w.”, „1291 - 1297”, „przełom XIII/XIV w.”)."""
    if not txt:
        return None
    t = str(txt)
    c = [rom(m) for m in re.findall(r"\b([XVI]{1,5})\b", t) if 8 <= rom(m) <= 20]
    y = [int(m) for m in re.findall(r"\b(1[0-9]{3}|[89][0-9]{2})\b", t)]
    c += [(v - 1) // 100 + 1 for v in y if 800 <= v <= 1950]
    return min(c) if c else None


class Obj:
    __slots__ = ("pts", "names", "src", "qid", "wp", "img", "state", "wiek", "kat", "nid", "core", "osm", "teryt", "rok")

    def __init__(self):
        self.pts, self.names, self.src, self.kat = [], {}, set(), set()
        self.qid = self.wp = self.img = self.state = self.wiek = self.nid = self.osm = self.teryt = self.rok = None
        self.core = False

    def pt(self):
        # punkt: rejestr NID > OSM > Wikidata > Wikipedia (kolejność dopisywania z priorytetem)
        return min(self.pts, key=lambda p: p[2])[:2]

    def add_wiek(self, w):
        if w and (self.wiek is None or w < self.wiek):
            self.wiek = w


def main():
    objs = []
    by_q = {}

    def get_q(q):
        if q and q in by_q:
            return by_q[q]
        o = Obj()
        objs.append(o)
        if q:
            o.qid = q
            by_q[q] = o
        return o

    # 1) Wikidata
    wd = json.loads((KAT / "wd.json").read_text(encoding="utf-8"))["results"]["bindings"]
    for b in wd:
        q = b["item"]["value"].rsplit("/", 1)[1]
        o = get_q(q)
        m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", b["coord"]["value"])
        if m:
            o.pts.append((float(m[1]), float(m[2]), 2))
        o.names["wd"] = b["itemLabel"]["value"]
        o.src.add("Wikidata")
        o.core = True
        if "plwiki" in b:
            o.wp = o.wp or unquote(b["plwiki"]["value"].rsplit("/wiki/", 1)[1])
        if "image" in b:
            o.img = o.img or unquote(b["image"]["value"].rsplit("/", 1)[1])
        st = b.get("stateLabel", {}).get("value", "")
        if "ruina" in st:
            o.state = "r"
        elif "zburzony" in st or "fundament" in st:
            o.state = o.state or "p"
        cl = b.get("clsLabel", {}).get("value", "")
        if "ruiny" in cl:
            o.state = o.state or "r"
        if "krzy" in cl:
            o.kat.add("k")
        if "inception" in b:
            m = re.match(r"(-?\d+)", b["inception"]["value"])
            if m:
                y = int(m[1])
                o.add_wiek((y - 1) // 100 + 1)
                o.rok = y if o.rok is None else min(o.rok, y)
        if "nid" in b:
            o.nid = b["nid"]["value"]

    # 2) Wikipedia: artykuły z kategorii zamków
    wk = json.loads((KAT / "wiki_kat.json").read_text(encoding="utf-8"))["artykuly"]
    for title, a in wk.items():
        if not a.get("lat"):
            continue
        kats = [k for k in a.get("kat", []) if re.match(r"(Zamki|Ruiny zamków|Nieistniejące zamki|Śląskie zamki)", k)]
        if not kats:
            continue
        castle_title = re.search(r"zam(ek|ku|czysko)|wieża|ruiny|castrum|warownia", title, re.I)
        if not castle_title and a.get("qid") not in by_q:
            continue
        o = get_q(a.get("qid"))
        o.pts.append((a["lon"], a["lat"], 3))
        o.wp = o.wp or title.replace(" ", "_")
        o.names["wp"] = title
        o.src.add("Wikipedia")
        o.core = True
        if a.get("img") and not o.img:
            o.img = a["img"]
        ks = " ".join(kats)
        if "krzyżack" in ks:
            o.kat.add("k")
        if "Orlich Gniazd" in ks:
            o.kat.add("o")
        if "Nieistniejące" in ks:
            o.state = "n"
        elif "Ruiny" in ks or title.startswith("Ruiny"):
            o.state = o.state or "r"

    # 3) OpenStreetMap
    osm = json.loads((KAT / "osm.json").read_text(encoding="utf-8"))["elements"]
    keep_ct = {"defensive", "towerhouse", "castle", "tower", "fortification"}
    # w OSM historic=castle to w Polsce także pałace, dwory i forty: bez potwierdzenia z innego źródła tylko zamki z nazwy lub typu
    nie_zamek_ = re.compile(r"^\s*(ruiny\s+|pozostałości\s+)?(pałac|dw[óo]r|dworu|pałacu|fort|gród|grodu|zespół pałac|zespół dworsk|twierdz|bunkier|schron|willa|kasztel)", re.I)
    for e in osm:
        t = e.get("tags", {})
        c = e.get("center") or {"lon": e.get("lon"), "lat": e.get("lat")}
        if c.get("lon") is None:
            continue
        ct, nm = t.get("castle_type"), t.get("name", "")
        ruin = t.get("historic") == "ruins" or t.get("ruins") in ("yes", "castle") or "ruin" in nm.lower()
        zamek_nm = bool(re.search(r"\bzam(ek|ku|czysko)\b", nm, re.I))
        core = zamek_nm or (not nie_zamek.search(nm) and (ct in keep_ct or t.get("ruins") == "castle" or (ruin and ct in (None, "defensive"))))
        q = t.get("wikidata")
        if not core and q not in by_q:
            continue
        o = get_q(q) if q else get_q(None)
        o.pts.append((c["lon"], c["lat"], 1))
        if nm:
            o.names["osm"] = nm
        o.src.add("OpenStreetMap")
        o.osm = o.osm or f'{e["type"]}/{e["id"]}'
        o.core = o.core or core
        if ruin:
            o.state = o.state or "r"
        if t.get("wikipedia", "").startswith("pl:") and not o.wp:
            o.wp = t["wikipedia"][3:].replace(" ", "_")
        if t.get("image", "").startswith("File:") and not o.img:
            o.img = t["image"][5:]

    # 4) NID: rejestr i ewidencja (najdokładniejsze położenie i datowanie)
    CORE_F = {"zamek", "zespół/ zamek", "wieża zamkowa"}
    nid_rows = list(csv.DictReader(open(KAT / "nid.csv", encoding="utf-8")))
    nid_objs = []
    for r in nid_rows:
        o = Obj()
        o.pts.append((float(r["lon"]), float(r["lat"]), 0))
        o.names["nid"] = r["nazwa"]
        o.src.add("NID " + r["r"])
        o.core = r["funkcja"] in CORE_F or bool(re.match(r"\s*(ruin[ay]\s+)?zam(ek|ku)", r["nazwa"], re.I))
        o.add_wiek(wiek(r["datowanie"]))
        if re.search(r"ruin", r["nazwa"], re.I):
            o.state = "r"
        elif re.search(r"relikt|fundament|pozosta", r["nazwa"], re.I):
            o.state = "p"
        o.teryt = r["teryt"] or None
        nid_objs.append(o)

    # łączenie po odległości: najpierw obiekty z identyfikatorem, potem bez, na końcu NID
    merged = []
    grid = defaultdict(list)
    cell = lambda p: (int(p[0] * 50), int(p[1] * 80))

    def near(p):
        cx, cy = cell(p)
        best, bd = None, R_KM
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for m in grid[(cx + dx, cy + dy)]:
                    d = km(p, m.pt())
                    if d <= bd:
                        best, bd = m, d
        return best

    def absorb(m, o):
        m.pts += o.pts
        m.src |= o.src
        m.kat |= o.kat
        m.core = m.core or o.core
        for k, v in o.names.items():
            m.names.setdefault(k, v)
        for f in ("qid", "wp", "img", "nid", "osm", "teryt"):
            if getattr(m, f) is None and getattr(o, f) is not None:
                setattr(m, f, getattr(o, f))
        if o.state == "r" or (o.state and not m.state):
            m.state = o.state
        m.add_wiek(o.wiek)
        if o.rok is not None:
            m.rok = o.rok if m.rok is None else min(m.rok, o.rok)

    ordered = sorted([o for o in objs if o.pts], key=lambda o: (not o.wp, not o.qid)) + nid_objs
    for o in ordered:
        p = o.pt()
        m = near(p)
        # dwa różne zamki z artykułami w Wikipedii nie łączą się; elementy Wikidata bez artykułu (np. import z rejestru) tak
        if m and not (m.wp and o.wp and m.qid != o.qid):
            absorb(m, o)
        else:
            merged.append(o)
            grid[cell(o.pt())].append(o)
    out = [o for o in merged if o.core]
    print("obiektów po złączeniu:", len(merged), "| zamków (z rdzeniem):", len(out))

    # gmina dla punktu (PRG w gisss) i najbliższa miejscowość (PRNG)
    pts = [(i, *o.pt()) for i, o in enumerate(out)]
    tmp = KAT / "pkt.csv"
    with open(tmp, "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows(pts)
    sql = ("create temp table p(i int, lon float8, lat float8); "
           f"\\copy p from '{tmp.as_posix()}' csv\n"
           "\\copy (select p.i, g.jpt_kod_je from p join administracja.gminypolskie g on st_intersects(g.geom, st_transform(st_setsrid(st_point(p.lon, p.lat), 4326), 2180))) to stdout csv\n")
    psql = r"C:\Program Files\PostgreSQL\18\bin\psql.exe"
    res = subprocess.run([psql, "-U", "postgres", "-d", "gisss", "-q"], input=sql.encode("utf-8"), capture_output=True, check=True)
    tg = {int(a): b for a, b in (l.split(",") for l in res.stdout.decode().split() if "," in l)}
    for i, o in enumerate(out):
        o.teryt = tg.get(i) or o.teryt
    prng = [(r[0], r[1], float(r[6]), float(r[7])) for r in csv.reader(open(KAT.parent / "granice" / "prng.csv", encoding="utf-8"))
            if len(r) > 7 and r[1] in ("miasto", "wieś", "osada", "kolonia", "część wsi", "część miasta", "przysiółek", "przysiółek wsi")]
    pg = defaultdict(list)
    for r in prng:
        pg[(int(r[2] * 20), int(r[3] * 30))].append(r)

    def miejscowosc(p):
        cx, cy = int(p[0] * 20), int(p[1] * 30)
        c = [r for dx in (-1, 0, 1) for dy in (-1, 0, 1) for r in pg[(cx + dx, cy + dy)]]
        c.sort(key=lambda r: km(p, (r[2], r[3])) * (0.6 if r[1] in ("miasto", "wieś") else 1))
        return c[0][0] if c else ""

    # zamki z artykułu „Szlak Orlich Gniazd” (orle.json: linki artykułu, bez haseł ogólnych)
    ORLE = {t for t in json.loads((KAT / "orle.json").read_text(encoding="utf-8")) if t.startswith(("Zamek ", "Zamek biskupi")) and "Wawel" not in t} if (KAT / "orle.json").exists() else set()
    GN = {g["k"]: g["n"] for g in json.loads((DATA / "gminy.json").read_text(encoding="utf-8"))["gminy"]}
    feats = []
    for o in out:
        p = o.pt()
        msc = miejscowosc(p)
        wdn = o.names.get("wd", "")
        dziwna = lambda x: not x or re.match(r"Q\d+$", x) or ";" in x or re.search(r",\s*(ok\.|\d)", x)
        osmn = o.names.get("osm", "")
        nidn = o.names.get("nid", "zamek")
        if o.wp:
            n = unquote(o.wp).replace("_", " ")
        elif osmn and re.search(r"zam", osmn, re.I):
            n = osmn
        elif not dziwna(wdn):
            n = wdn
        elif osmn:
            n = osmn
        else:
            n = f"{nidn[:1].upper()}{nidn[1:]} w miejscowości {msc}"
        n = re.sub(r"\s*\((zabytek|budowla|zamek)\)$", "", n)
        if re.search(r"sztuczn", n + " " + nidn, re.I):
            continue  # sztuczne ruiny w parkach to nie zamki
        if not o.wp and "NID rejestr" not in o.src and nie_zamek.search(n):
            continue
        if re.search(r"miejsce (po |dawnego )|nieistniej|dawn(y|ego) zam", n + " " + nidn, re.I) and o.state != "r":
            o.state = "n"
        props = {"n": n, "m": msc, "s": o.state or "z", "g": o.teryt, "gn": GN.get(o.teryt, "")}
        if o.wiek:
            props["w"] = o.wiek
        if o.img:
            props["it"] = o.img
        if o.wp:
            props["wp"] = o.wp
        if o.qid:
            props["q"] = o.qid
        if o.osm:
            props["o"] = o.osm
        if o.wp and unquote(o.wp).replace("_", " ") in ORLE:
            o.kat.add("o")
        if o.kat:
            props["k"] = "".join(sorted(o.kat))
        props["z"] = sorted(o.src)
        feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(p[0], 5), round(p[1], 5)]}, "properties": props})
    feats = reviewed_features(feats)
    write_outputs(feats)
    return feats


ZR = "NID (rejestr i ewidencja zabytków), Wikidata, Wikipedia, OpenStreetMap; obliczenia własne"
ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"]


def odm(x, one, few, many):
    if x == 1:
        return one
    return few if x % 10 in (2, 3, 4) and x % 100 not in (12, 13, 14) else many


def wskaznik_i_rekordy(feats):
    gm = json.loads((DATA / "gminy.json").read_text(encoding="utf-8"))["gminy"]
    kody = [g["k"] for g in gm]
    ist = [f for f in feats if f["properties"]["s"] != "n"]
    n = Counter(f["properties"]["g"] for f in ist)
    r = Counter(f["properties"]["g"] for f in ist if f["properties"]["s"] == "r")

    p = DATA / "wskazniki-inne.json"
    doc = json.loads(p.read_text(encoding="utf-8"))
    idx = {k: i for i, k in enumerate(doc["units"])}
    new = []
    for key, label, vals in (("zamki_liczba", "Zamki i ruiny zamków w gminie", n), ("zamki_ruiny", "Ruiny zamków w gminie", r)):
        col = [None] * len(doc["units"])
        for k in kody:
            if k in idx:
                col[idx[k]] = vals.get(k, 0)
        new.append({"key": key, "label": label, "unit": "", "category": "Edukacja i kultura", "digits": 0, "years": [2026], "values": [col],
                    "source": ZR, "sourceUrl": "https://zabytek.pl", "level": 6, "group": "Zamki", "descriptive": True})
    keys = {v["key"] for v in new}
    doc["variables"] = [v for v in doc["variables"] if v["key"] not in keys] + new
    p.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(p.name, "wskaźników:", len(doc["variables"]), "| gmin z zamkiem:", sum(1 for k in kody if n.get(k)))

    typ = {"gmina miejska": "miasto", "gmina wiejska": "gm. wiejska", "gmina miejsko-wiejska": "gm. miejsko-wiejska"}
    name = {g["k"]: f'{g["n"]} ({typ.get(g.get("typ"), "gmina")})' for g in gm}
    centra = json.loads((DATA / "gminy-centra.json").read_text(encoding="utf-8"))
    pt = lambda f: f["geometry"]["coordinates"]
    stan = {"z": "zachowany", "r": "ruina", "p": "relikty", "n": "nie istnieje"}
    opis = lambda f: f'{f["properties"]["m"]}{", gmina " + f["properties"]["gn"] if f["properties"].get("gn") and f["properties"]["gn"] != f["properties"]["m"] else ""} · {stan[f["properties"]["s"]]}'
    # najstarsze: tylko obiekty z artykułem albo z rejestru (datowanie pewniejsze), wiek od XI
    stare = sorted([f for f in ist if f["properties"].get("w") and f["properties"]["w"] >= 11 and (f["properties"].get("wp") or "NID rejestr" in f["properties"]["z"])],
                   key=lambda f: (f["properties"]["w"], -len(f["properties"]["z"]), f["properties"]["n"]))
    top_g = sorted([k for k in kody if n.get(k)], key=lambda k: (-n[k], name[k]))
    krzyz = [f for f in ist if "k" in f["properties"].get("k", "")]
    orle = [f for f in ist if "o" in f["properties"].get("k", "")]
    pewne = sorted([f for f in ist if len(f["properties"]["z"]) >= 5], key=lambda f: f["properties"]["n"])
    lists = [
        {"title": "Najstarsze zamki", "rows": [[f["properties"]["n"], f["properties"].get("date") or f'{ROMAN[f["properties"]["w"]]} w.', opis(f), pt(f)] for f in stare[:10]]},
        {"title": "Gminy z największą liczbą zamków", "rows": [[name[k], f'{n[k]} {odm(n[k], "zamek", "zamki", "zamków")}',
            f'w tym {r.get(k, 0)} {odm(r.get(k, 0), "ruina", "ruiny", "ruin")}', centra.get(k)] for k in top_g[:10]]},
        {"title": f"Zamki krzyżackie ({len(krzyz)})", "rows": [[f["properties"]["n"], stan[f["properties"]["s"]], opis(f), pt(f)]
            for f in sorted(krzyz, key=lambda f: (f["properties"]["s"] != "z", f["properties"].get("w") or 99, f["properties"]["n"]))[:10]]},
        {"title": f"Szlak Orlich Gniazd ({len(orle)})", "rows": [[f["properties"]["n"], stan[f["properties"]["s"]], opis(f), pt(f)]
            for f in sorted(orle, key=lambda f: -pt(f)[1])[:10]]},
    ]
    sec = {"id": "zamki", "title": "Zamki, pałace i rezydencje", "icon": "castle-turret", "color": ["#7b2d26", "#7b2d26"], "lists": lists}
    p = DATA / "rekordy-polski.json"
    rek = json.loads(p.read_text(encoding="utf-8"))
    secs = [s for s in rek["sections"] if s["id"] != "zamki"]
    at = next((i + 1 for i, s in enumerate(secs) if s["id"] == "pola"), len(secs))
    secs.insert(at, sec)
    rek["sections"] = secs
    p.write_text(json.dumps(rek, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for l in lists:
        print("-", l["title"], "|", "; ".join(f"{x[0]} {x[1]}" for x in l["rows"][:5]))
    print("zachowanych z 5 źródłami:", len(pewne))


if __name__ == "__main__":
    if sys.argv[1:] == ["--from-snapshot"]:
        snapshot = json.loads((DATA / "zamki.geojson").read_text(encoding="utf-8"))
        write_outputs(reviewed_features(snapshot["features"], legacy=True))
    else:
        main()
