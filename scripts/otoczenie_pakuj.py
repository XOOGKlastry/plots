"""Usługi, budynki i ceny z projektu „jakdaleko” w paczkach dla atlasu: python scripts/otoczenie_pakuj.py <folder z poi/, p/ i price/>

Źródło ma ponad 12 tysięcy małych plików (kafel 0,5 stopnia dla każdej sieci), a Cloudflare Pages przyjmuje 20 tysięcy na całą stronę.
Dlatego sąsiednie kafle idą razem: punkty po 2 x 2, nazwy po 4 x 4. Czyta je SurroundingsModel.plik() w docs/surroundings-model.js.
Paczka punktów: liczba kafli (u32), potem dla każdego x, y (u16) i długość (u32), potem same dane po kolei. Paczka nazw: {"x_y": [nazwy]}.
"""
import json, os, shutil, struct, sys

SRC, ROOT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "data")
OUT, T, N = os.path.join(ROOT, "otoczenie"), 2, 4
cfg = json.load(open(os.path.join(ROOT, "surroundings.json"), encoding="utf-8"))
czyt = lambda p: open(os.path.join(SRC, p), "rb").read()
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
ile = waga = 0


def zapisz(p, b):
    global ile, waga
    f = os.path.join(OUT, p); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "wb").write(b); ile += 1; waga += len(b)


jsn = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
for n in cfg["networks"]:
    i, K = n["id"], n.get("ptiles")
    if not K:
        zapisz(f"poi/{i}/all.bin", czyt(f"poi/{i}/all.bin")); zapisz(f"poi/{i}/names.json", jsn(json.loads(czyt(f"poi/{i}/names.json")))); continue
    t, naz = {}, {}
    for k in sorted(K, key=lambda k: tuple(map(int, k.split("_")))):
        x, y = map(int, k.split("_")); b = czyt(f"poi/{i}/t/{k}.bin")
        assert len(b) == 9 * K[k][1], (i, k)
        t.setdefault((x // T, y // T), []).append((x, y, b)); naz.setdefault((x // N, y // N), {})[k] = json.loads(czyt(f"poi/{i}/n/{k}.json"))
    for (x, y), L in t.items():
        zapisz(f"poi/{i}/t{x}_{y}.bin", struct.pack("<I", len(L)) + b"".join(struct.pack("<HHI", a, c, len(b)) for a, c, b in L) + b"".join(b for *_, b in L))
    for (x, y), d in naz.items():
        zapisz(f"poi/{i}/n{x}_{y}.json", jsn(d))
for k in cfg["tiles"]:
    if os.path.exists(os.path.join(SRC, "p", k + ".bin")):
        zapisz(f"p/{k}.bin", czyt(f"p/{k}.bin"))
for k in cfg["price"]["grids"]:
    zapisz(f"price/{k}.bin", czyt(f"price/{k}.bin"))
print(ile, "plików", round(waga / 1e6, 1), "MB")
