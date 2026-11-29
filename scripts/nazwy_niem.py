"""Dawne nazwy niemieckie (Wikidata, CC0; scripts/dane/dawne_niem.json) do map i kafli.
1. Dopisuje punkty do docs/data/granice/nazwy_opowiesci.geojson: k=dp (nazwa podobna do niemieckiej, spolszczona) albo k=dn (zupełnie nowa nazwa), t = nazwa niemiecka.
2. Dopisuje pary do docs/data/dawne-nazwy.json (kafel Kiedyś nazywały się inaczej), pole "de" osobno od zmian z PRNG.
Kolejność budowy: nazwy_opowiesci.sql -> nazwy_niem.py -> nazwy_opowiesci.py -> nazwy_gmin.py."""
import json, os, difflib, unicodedata, collections
H = os.path.dirname(__file__); D = os.path.join(H, "..", "docs", "data")
src = json.load(open(os.path.join(H, "dane", "dawne_niem.json"), encoding="utf-8"))
def fold(s):
    s = s.lower().replace("ł", "l").replace("ß", "ss").replace("ä", "a").replace("ö", "o").replace("ü", "u")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
gp = os.path.join(D, "granice", "nazwy_opowiesci.geojson"); g = json.load(open(gp, encoding="utf-8"))
g["features"] = [f for f in g["features"] if f["properties"]["k"] not in ("dp", "dn")]
dn = json.load(open(os.path.join(D, "dawne-nazwy.json"), encoding="utf-8")); dn["de"] = {}
per = collections.defaultdict(list)
for r in src:
    de = [x.strip() for x in r["de"].split(",") if x.strip() and not x.strip().startswith(("Burg ", "Schloss ", "Gut ", "Kreis ", "Bahnhof "))]
    if not de or r.get("lon") is None: continue
    if (r.get("teryt_gm") or "")[:2] in ("06", "10", "12", "14", "18", "20", "26"): continue  # tam to aliasy lub nazwy okupacyjne, nie dawne nazwy urzędowe
    r["n"] = r["n"].split(" (")[0]
    main = min(de, key=len)  # najkrótszy wariant: zwykle podstawowa nazwa (Friedeberg zamiast Friedeberg am Queis)
    sim = difflib.SequenceMatcher(None, fold(r["n"]), fold(main)).ratio()
    k = "dp" if sim >= 0.5 else "dn"
    g["features"].append({"type": "Feature", "properties": {"k": k, "n": r["n"], "t": main, "gm": r.get("teryt_gm") or "", "w": ""},
                          "geometry": {"type": "Point", "coordinates": [round(r["lon"], 4), round(r["lat"], 4)]}})
    if r.get("teryt_gm"): per[r["teryt_gm"]].append((len(r["n"]) < 4, r["n"], main))
for k, v in per.items(): dn["de"][k] = [[n, o] for _, n, o in sorted(v)[:16]]
dn["zrodlo_de"] = "Wikidata (CC0), nazwy niemieckie sprzed 1945 r."
json.dump(g, open(gp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(dn, open(os.path.join(D, "dawne-nazwy.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
c = collections.Counter(f["properties"]["k"] for f in g["features"] if f["properties"]["k"] in ("dp", "dn"))
print(c, len(dn["de"]))
