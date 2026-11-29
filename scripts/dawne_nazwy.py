"""Dawne nazwy miejscowości w gminie (Państwowy Rejestr Nazw Geograficznych, pole NAZWYHISTORYCZNE) -> docs/data/dawne-nazwy.json.
Pomija drobne zmiany pisowni (Zaziębły -> Zaziąbły) i dopiski (Sławoszew -> Stary Sławoszew); zostawia prawdziwe zmiany nazw."""
import json, os, subprocess, difflib, collections
PSQL = r"C:\Program Files\QGIS 4.2.2\bin\psql.exe"
SQL = """select "IDENTYFIKATORGMINY", "NAZWAGLOWNA", "RODZAJOBIEKTU", "NAZWYHISTORYCZNE" from prng.miejscowsci_urzed
where coalesce("NAZWYHISTORYCZNE",'') <> '' and "RODZAJOBIEKTU" in ('wieś','miasto','osada','kolonia','przysiółek','osada leśna','część miasta','część wsi','osiedle')"""
env = dict(os.environ, PGCLIENTENCODING="UTF8")
out = subprocess.run([PSQL, "-h", "100.81.82.91", "-U", "postgres", "-d", "gisss", "-AtF", "\t", "-f", "-"], input=(SQL + ";").encode("utf-8"), capture_output=True, env=env); print(out.stderr.decode("utf-8","replace")[:300]); out = out.stdout.decode("utf-8")
low = lambda s: s.lower().replace("-", " ")
res = collections.defaultdict(list)
for line in out.splitlines():
    k, n, r, h = line.split("\t")
    for old in [x.strip() for x in h.split(",") if x.strip()]:
        a, b = low(n), low(old)
        if a == b or a in b or b in a or sorted(a.split()) == sorted(b.split()): continue
        if len(set(a.split()) & set(b.split())) and difflib.SequenceMatcher(None, a, b).ratio() > .55: continue
        sim = difflib.SequenceMatcher(None, a, b).ratio()
        if sim >= 0.72: continue
        res[k[:7]].append((sim, n, old, r))
data = {k: [[n, o, r] for _, n, o, r in sorted(v)[:12]] for k, v in res.items()}
D = os.path.join(os.path.dirname(__file__), "..", "docs", "data", "dawne-nazwy.json")
json.dump({"zrodlo": "Państwowy Rejestr Nazw Geograficznych, Główny Urząd Geodezji i Kartografii", "gminy": data}, open(D, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(data), sum(map(len, data.values())))
