"""Sołectwa i rozdrobnienie działek ewidencyjnych w gminach.

Wejście (katalog roboczy, domyślnie Documents/mapgen/nowe/dzialki_gmin):
  dzialki_jedn.csv  liczby z egib.dzialki na jednostkę ewidencyjną (licz.sql): j, n, pow [m²], ...
  pola_jedn.csv     działki od 0,2 ha (pola.sql): j, n, pow, med_a [m²], med_w (szerokość) [m], med_r (długość/szerokość);
                    szerokość i długość prostokąta o tym samym polu i obwodzie: (P/2 ∓ √(P²/4 − 4A)) / 2
  solectwa.json     GUS BDL, zmienna 3 „Sołectwa ogółem” (P1411), {TERYT7: {rok: liczba}} (solectwa.py)

Uruchomienie: py -3 scripts/dzialki_solectwa_gmin.py [katalog]
  dopisuje do docs/data/wskazniki-inne.json wskaźniki sol_liczba, dz_gestosc, dz_szerokosc, dz_pole_ha, dz_wydluzenie
  i sekcję „Pola i sołectwa” do docs/data/rekordy-polski.json (po „Miejscowości w gminach”).
Te same wskaźniki dopisuje mapgen/pkw/wskazniki_inne.py przy pełnej przebudowie (var_dzialki_solectwa).
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

ROK_EGIB = 2026  # działki pobrane z usługi zbiorczej EGiB w 2026 r.
ZR_EGIB = "GUGiK, ewidencja gruntów i budynków (usługa zbiorcza EGiB), obliczenia własne"
URL_EGIB = "https://www.geoportal.gov.pl/pl/dane/ewidencja-gruntow-i-budynkow-egib/"
ZR_SOL = "GUS, Bank Danych Lokalnych (sołectwa, P1411)"
URL_SOL = "https://bdl.stat.gov.pl/bdl/metadane/cechy/3"
MIN_POKRYCIE = 0.85  # gminy z niepełną ewidencją w usłudze (działki < 85% powierzchni) pomijamy
DOMYSLNY = Path.home() / "Documents" / "mapgen" / "nowe" / "dzialki_gmin"


def teryt(j):
    """Jednostka ewidencyjna (np. 302302_2, 302308_4, 146502_8) -> kod gminy w aplikacji."""
    j = j.replace("_", "")
    if len(j) != 7:
        return None
    t = j[6]
    if t in "45":
        return j[:6] + "3"
    if t in "89":  # dzielnice Warszawy, delegatury dużych miast
        return j[:4] + "011"
    return j


def wmediana(pary):
    """Mediana ważona [(wartość, waga)]: gmina złożona z kilku jednostek ewidencyjnych (miasto + obszar wiejski, dzielnice)."""
    pary = sorted(p for p in pary if p[1])
    half, acc = sum(w for _, w in pary) / 2, 0
    for v, w in pary:
        acc += w
        if acc >= half:
            return v
    return None


def policz(katalog, gminy):
    """gminy: {k: powierzchnia km²}. Zwraca wskaźniki {klucz: {k: wartość}} i sołectwa {k: {rok: n}}."""
    s = defaultdict(lambda: [0, 0.0])
    for r in csv.DictReader(open(katalog / "dzialki_jedn.csv", encoding="utf-8")):
        k = teryt(r["j"])
        if k:
            s[k][0] += int(r["n"])
            s[k][1] += float(r["pow"])
    pola = defaultdict(lambda: {"a": [], "w": [], "r": []})
    for r in csv.DictReader(open(katalog / "pola_jedn.csv", encoding="utf-8")):
        k = teryt(r["j"])
        if k and r["med_w"]:
            n = int(r["n"])
            pola[k]["a"].append((float(r["med_a"]), n))
            pola[k]["w"].append((float(r["med_w"]), n))
            pola[k]["r"].append((float(r["med_r"]), n))
    out = {"gestosc": {}, "pole": {}, "szer": {}, "wydl": {}, "pokrycie": {}}
    for k, (n, pow_) in s.items():
        if k not in gminy or not n or not gminy[k]:
            continue
        pok = pow_ / 1e6 / gminy[k]
        out["pokrycie"][k] = pok
        if pok < MIN_POKRYCIE:
            continue
        out["gestosc"][k] = round(n / gminy[k], 1)
        if k in pola:
            out["pole"][k] = round(wmediana(pola[k]["a"]) / 1e4, 2)
            out["szer"][k] = round(wmediana(pola[k]["w"]), 1)
            out["wydl"][k] = round(wmediana(pola[k]["r"]), 1)
    sol = json.loads((katalog / "solectwa.json").read_text(encoding="utf-8"))
    return out, sol


STARE = {"dz_srednia", "dz_mediana", "dz_male_proc"}


def var_dzialki_solectwa(var, d, sol, gminy):
    lata = sorted({int(y) for v in sol.values() for y in v}, reverse=True)
    vals = [{k: sol[k].get(str(y)) for k in gminy if k in sol and sol[k].get(str(y)) is not None} for y in lata]
    var("sol_liczba", "Sołectwa w gminie", "", "Ludność", 0, lata, vals, ZR_SOL, URL_SOL, "Miejscowości", descriptive=True)
    var("dz_gestosc", "Działki ewidencyjne na 1 km²", "działek/km²", "Środowisko", 0, ROK_EGIB,
        d["gestosc"], ZR_EGIB, URL_EGIB, "Działki i pola", descriptive=True)
    var("dz_szerokosc", "Typowa szerokość pola (mediana, działki od 0,2 ha)", "m", "Środowisko", 0, ROK_EGIB,
        d["szer"], ZR_EGIB, URL_EGIB, "Działki i pola", descriptive=True)
    var("dz_pole_ha", "Typowa powierzchnia pola (mediana, działki od 0,2 ha)", "ha", "Środowisko", 2, ROK_EGIB,
        d["pole"], ZR_EGIB, URL_EGIB, "Działki i pola", descriptive=True)
    var("dz_wydluzenie", "Wydłużenie pól: długość do szerokości (mediana, działki od 0,2 ha)", "", "Środowisko", 1, ROK_EGIB,
        d["wydl"], ZR_EGIB, URL_EGIB, "Działki i pola", descriptive=True)


def sasiedzi(topo_path):
    """Pary gmin ze wspólną granicą (wspólne łuki w municipalities.topojson)."""
    t = json.loads(Path(topo_path).read_text(encoding="utf-8"))
    by_arc = defaultdict(set)
    for obj in t["objects"].values():
        for g in obj["geometries"]:
            k = g.get("properties", {}).get("k") or g.get("properties", {}).get("id") or g.get("id")
            def walk(a):
                for x in a:
                    if isinstance(x, list):
                        walk(x)
                    else:
                        by_arc[x if x >= 0 else ~x].add(k)
            walk(g.get("arcs") or [])
    pary = set()
    for ks in by_arc.values():
        ks = sorted(k for k in ks if k)
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)):
                pary.add((ks[i], ks[j]))
    return pary


def odmiana(x, one, few, many):
    if x == 1:
        return one
    return few if x % 10 in (2, 3, 4) and x % 100 not in (12, 13, 14) else many


def nf(v, dig=0):
    s = f"{v:,.{dig}f}".replace(",", " ").replace(".", ",")
    return s


def main():
    kat = Path(sys.argv[1]) if len(sys.argv) > 1 else DOMYSLNY
    data = Path(__file__).resolve().parent.parent / "docs" / "data"
    gm = json.loads((data / "gminy.json").read_text(encoding="utf-8"))["gminy"]
    kody = [g["k"] for g in gm]
    area = {g["k"]: (g.get("uzupelnienia") or {}).get("powierzchnia") for g in gm}
    d, sol = policz(kat, area)
    brak = sorted((k for k in kody if k not in d["gestosc"]), key=lambda k: d["pokrycie"].get(k, 0))
    print("gmin z działkami:", len(d["gestosc"]), "z", len(kody), "| pominięte (pokrycie):",
          ", ".join(f'{k} {d["pokrycie"].get(k, 0):.0%}' for k in brak[:15]))
    print("gmin z sołectwami:", sum(1 for k in kody if k in sol))

    p = data / "wskazniki-inne.json"
    doc = json.loads(p.read_text(encoding="utf-8"))
    idx = {k: i for i, k in enumerate(doc["units"])}
    new = []

    def var(key, label, unit, cat, digits, year, values, source, url=None, group=None, lower=False, descriptive=False):
        years = year if isinstance(year, list) else [year]
        vals = values if isinstance(values, list) else [values]
        cols = []
        for vv in vals:
            col = [None] * len(doc["units"])
            for k, v in vv.items():
                if k in idx:
                    col[idx[k]] = v
            cols.append(col)
        item = {"key": key, "label": label, "unit": unit, "category": cat, "digits": digits, "years": years, "values": cols,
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

    var_dzialki_solectwa(var, d, sol, kody)
    keys = {v["key"] for v in new}
    doc["variables"] = [v for v in doc["variables"] if v["key"] not in keys | STARE] + new
    # długie serie jak w mapgen/gus_bdl/hist_split.py: w pliku głównym 3 ostatnie lata, pełna seria w data/hist/i/<klucz>.json
    for v in new:
        if len(v["years"]) > 3:
            h = {"version": 1, "key": v["key"], "units": len(doc["units"]), "years": v["years"], "values": v["values"]}
            (data / "hist" / "i" / f'{v["key"]}.json').write_text(json.dumps(h, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            v["years"], v["values"] = v["years"][:3], v["values"][:3]
            v["hist"], v["histYears"] = "i", [min(h["years"]), max(h["years"]), len(h["years"])]
    p.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(p.name, "wskaźników:", len(doc["variables"]))

    # zabory: mediany grup i sąsiednie gminy po dwóch stronach granicy z 1914 r.
    zab = json.loads((data / "zabory.json").read_text(encoding="utf-8"))["gminy"]

    def grp(k):
        z = zab.get(k)
        if not z or z[1] < 80:
            return None
        return ("pru" if z[2] else "zach") if z[0] == "pru" else z[0]

    G, W = d["gestosc"], d["szer"]
    wiejska = lambda k: not k.endswith("1")
    med = lambda a: sorted(a)[len(a) // 2] if a else None
    for nazwa, vals in (("działek/km²", G), ("szerokość pola m", W), ("wydłużenie", d["wydl"]), ("pole ha", d["pole"])):
        by = defaultdict(list)
        for k, v in vals.items():
            if grp(k) and wiejska(k):
                by[grp(k)].append(v)
        print("mediana", nazwa, "(gminy wiejskie i m-w):", {g: med(a) for g, a in sorted(by.items())})

    # sąsiednie gminy po dwóch stronach granicy rosyjsko-pruskiej: o ile szersze pola po stronie pruskiej
    pary = sasiedzi(data / "municipalities.topojson")
    gran = []
    for a, b in pary:
        ga, gb = grp(a), grp(b)
        if {ga, gb} != {"ros", "pru"} or not (wiejska(a) and wiejska(b)) or a not in W or b not in W:
            continue
        r, pr = (a, b) if ga == "ros" else (b, a)
        gran.append((W[pr] / W[r], r, pr))
    gran.sort(reverse=True)
    print("par na granicy:", len(gran), "| szersze po stronie pruskiej:", sum(1 for x in gran if x[0] > 1))

    centra = json.loads((data / "gminy-centra.json").read_text(encoding="utf-8"))
    typ = {"gmina miejska": "miasto", "gmina wiejska": "gm. wiejska", "gmina miejsko-wiejska": "gm. miejsko-wiejska"}
    name = {g["k"]: f'{g["n"]} ({typ.get(g.get("typ"), "gmina")})' for g in gm}
    short = {g["k"]: g["n"] for g in gm}

    def row(k, val, desc, pt=None):
        return [name[k], val, desc, pt or centra.get(k)]

    def top(vals, rev=True, filt=lambda k: True, cnt=10):
        ks = [k for k in vals if filt(k)]
        return sorted(ks, key=lambda k: (-vals[k] if rev else vals[k], name[k]))[:cnt]

    S = {k: sol[k][max(sol[k])] for k in kody if k in sol and sol[k]}
    P = d["pole"]
    dz = lambda v: f'{nf(v)} {odmiana(int(round(v)), "działka", "działki", "działek")} na km²'
    mid = lambda a, b: [round((centra[a][0] + centra[b][0]) / 2, 4), round((centra[a][1] + centra[b][1]) / 2, 4)] if a in centra and b in centra else centra.get(a)
    lists = [
        {"title": "Najwęższe pola", "rows": [row(k, f'{nf(W[k])} m szerokości',
            f'typowe pole {nf(P[k], 2)} ha, {dz(G[k])}') for k in top(W, rev=False, filt=wiejska)]},
        {"title": "Najszersze pola", "rows": [row(k, f'{nf(W[k])} m szerokości',
            f'typowe pole {nf(P[k], 1)} ha') for k in top(W, filt=wiejska)]},
        {"title": "Najwięcej działek na km²", "rows": [row(k, dz(G[k]),
            f'typowe pole {nf(P.get(k, 0), 2)} ha') for k in top(G, filt=wiejska)]},
        {"title": "Granica zaborów na polach: sąsiednie gminy", "rows": [
            [f'{short[r]} | {short[pr]}', f'pola {nf(x, 1)} razy szersze w Prusach',
             f'{name[r]} (zabór rosyjski): {nf(W[r])} m, {name[pr]} (pruski): {nf(W[pr])} m', mid(r, pr)]
            for x, r, pr in gran[:10]]},
        {"title": "Najwięcej sołectw", "rows": [row(k, f'{S[k]} {odmiana(S[k], "sołectwo", "sołectwa", "sołectw")}',
            f'typowe pole {nf(W[k])} m szerokości' if k in W else "") for k in top(S)]},
    ]
    sec = {"id": "pola", "title": "Pola i sołectwa", "icon": "squares-four", "color": ["#7a8f2a", "#7a8f2a"], "lists": lists}
    p = data / "rekordy-polski.json"
    rek = json.loads(p.read_text(encoding="utf-8"))
    secs = [s for s in rek["sections"] if s["id"] != "pola"]
    at = next((i + 1 for i, s in enumerate(secs) if s["id"] == "miejscowosci"), len(secs))
    secs.insert(at, sec)
    rek["sections"] = secs
    p.write_text(json.dumps(rek, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for l in lists:
        print("-", l["title"], "|", "; ".join(r[0] + " " + r[1] for r in l["rows"][:4]))
    for k in ("3023062", "3023072"):
        print(name[k], G.get(k), W.get(k), d["wydl"].get(k), P.get(k), S.get(k))


if __name__ == "__main__":
    main()
