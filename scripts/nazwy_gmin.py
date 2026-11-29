"""Nazwy w gminie na tle Polski -> docs/data/nazwy-gmin.json (Państwowy Rejestr Nazw Geograficznych).
Dla każdej gminy:
  s: imienniczki siedziby: [nazwa, ile miejscowości w Polsce tak się nazywa, najbliższa imienniczka poza gminą [gmina, woj, km]]
  c: kategorie nazw (Wole, Ostrowy, Huty...): [[kod, ile w gminie, miejsce wśród gmin]] tylko wyróżniające się (miejsce <= 30)
  u: wsie o nazwie jedynej w Polsce (do 8)
Wymaga docs/data/granice/nazwy_opowiesci.geojson z polem gm (scripts/nazwy_opowiesci.sql)."""
import json, os, subprocess, collections, math
PSQL = r"C:\Program Files\QGIS 4.2.2\bin\psql.exe"
ROOT = os.path.join(os.path.dirname(__file__), "..", "docs", "data")
SQL = """select left("IDENTYFIKATORGMINY",7), "NAZWAGLOWNA", "RODZAJOBIEKTU", "WOJEWODZTWO", "GMINA",
 round(st_x(st_transform(geom,4326))::numeric,4), round(st_y(st_transform(geom,4326))::numeric,4)
 from prng.miejscowsci_urzed where "RODZAJOBIEKTU" in ('wieś','miasto','osada','kolonia','osada leśna');"""
r = subprocess.run([PSQL, "-h", "100.81.82.91", "-U", "postgres", "-d", "gisss", "-AtF", "\t", "-f", "-"], input=SQL.encode("utf-8"),
                   capture_output=True, env=dict(os.environ, PGCLIENTENCODING="UTF8"))
rows = [l.split("\t") for l in r.stdout.decode("utf-8").splitlines()]
rows = [(k, n, t, w, g.split("-gmina")[0], float(x), float(y)) for k, n, t, w, g, x, y in rows]
byname = collections.defaultdict(list)
for row in rows: byname[row[1].lower()].append(row)
def km(a, b): return math.hypot((a[5] - b[5]) * 111.3 * math.cos(math.radians(52)), (a[6] - b[6]) * 111.3)
gm = json.load(open(os.path.join(ROOT, "gminy.json"), encoding="utf-8"))["gminy"]
out = {}
# kategorie z mapy opowieści
op = json.load(open(os.path.join(ROOT, "granice", "nazwy_opowiesci.geojson"), encoding="utf-8"))["features"]
cnt = collections.Counter((f["properties"].get("gm"), f["properties"]["k"]) for f in op)
bycat = collections.defaultdict(list)
for (g, k), c in cnt.items(): bycat[k].append((c, g))
rank = {}
for k, L in bycat.items():
    L.sort(reverse=True)
    for c, g in L:
        if c >= 3: rank[(g, k)] = 1 + sum(1 for c2, _ in L if c2 > c)
own = collections.defaultdict(list)
for row in rows: own[row[0]].append(row)
for g in gm:
    k, name = g["k"], g["n"]; o = {}
    seat = next((r for r in own.get(k, []) if r[1] == name), None)
    if seat:
        same = byname[name.lower()]; others = [r for r in same if r[0] != k]
        if others:
            nb = min(others, key=lambda r: km(seat, r))
            o["s"] = [name, len(same), [nb[4], nb[3], round(km(seat, nb))]]
        else: o["s"] = [name, 1, None]
    cats = sorted([[kk, cnt[(k, kk)], rank[(k, kk)]] for (gg, kk) in cnt if gg == k and (k, kk) in rank and rank[(k, kk)] <= 30], key=lambda x: x[2])
    if cats: o["c"] = cats[:4]
    uniq = sorted({r[1] for r in own.get(k, []) if r[2] == "wieś" and len(byname[r[1].lower()]) == 1 and " " not in r[1] and "-" not in r[1]})
    if uniq: o["u"] = uniq[:8]; o["un"] = len(uniq)
    if o: out[k] = o
json.dump({"zrodlo": "Państwowy Rejestr Nazw Geograficznych, Główny Urząd Geodezji i Kartografii", "gminy": out},
          open(os.path.join(ROOT, "nazwy-gmin.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(rows), len(out), out.get("2477011"), out.get("1061011"))
