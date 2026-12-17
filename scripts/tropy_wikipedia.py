"""Kolejka redakcyjna Atlasu: wersje językowe powiązane jednym QID.

Nie zmienia danych Atlasu, nie pobiera treści haseł i niczego nie publikuje.
Przykład: python scripts/tropy_wikipedia.py 2478011 0208031 3215043 > tropy.json
"""
import argparse
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen

DATA = Path(__file__).resolve().parents[1] / "docs" / "data"
LANGUAGES = ("pl", "de", "cs", "sk", "uk", "lt", "en", "yi", "he")
API = "https://www.wikidata.org/w/api.php"


def subjects(codes, data=DATA):
    """Użyj istniejącego mapowania gminy; nie kojarz po zbieżności nazw."""
    index = {x["k"]: x["n"] for x in json.loads((data / "gminy.json").read_text(encoding="utf-8"))["gminy"]}
    shards = {}
    out = []
    for code in codes:
        if code not in index:
            raise ValueError(f"Nieznany kod gminy: {code}")
        prefix = code[:2]
        if prefix not in shards:
            path = data / "wiki" / f"{prefix}.json"
            shards[prefix] = json.loads(path.read_text(encoding="utf-8"))["gminy"] if path.is_file() else {}
        entry = shards[prefix].get(code, {})
        qid = entry.get("wd", "")
        out.append({"teryt": code, "gmina": index[code], "haslo_pl_w_atlasie": entry.get("title"),
                    "qid": qid if re.fullmatch(r"Q[1-9][0-9]*", qid or "") else None})
    return out


def wiki_links(qids):
    if not qids:
        return {}
    params = {"action": "wbgetentities", "ids": "|".join(qids), "props": "sitelinks/urls",
              "sitefilter": "|".join(f"{lang}wiki" for lang in LANGUAGES), "format": "json", "maxlag": 5}
    req = Request(f"{API}?{urlencode(params)}",
                  headers={"User-Agent": "AtlasGminEditorial/1.0 (https://github.com/XOOGKlastry/plots)"})
    with urlopen(req, timeout=20) as response:
        payload = json.load(response)
    if "error" in payload:
        raise ValueError(payload["error"].get("info", "Błąd Wikidata"))
    return payload["entities"]


def queue(codes, fetch=wiki_links, data=DATA):
    rows = subjects(codes, data)
    entities = fetch(list(dict.fromkeys(r["qid"] for r in rows if r["qid"])))
    for row in rows:
        sites = entities.get(row["qid"], {}).get("sitelinks", {})
        row["wersje"] = [{"jezyk": lang, "tytul": sites[f"{lang}wiki"]["title"], "url": sites[f"{lang}wiki"]["url"]}
                         for lang in LANGUAGES if sites.get(f"{lang}wiki", {}).get("url")]
        row["status"] = "do_weryfikacji" if row["wersje"] else "brak_powiazanych_hasel"
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("teryt", nargs="+", help="Siedmiocyfrowe kody TERYT, z zerem na początku")
    args = parser.parse_args()
    codes = list(dict.fromkeys(args.teryt))
    if len(codes) > 20 or not all(re.fullmatch(r"[0-9]{7}", c) for c in codes):
        parser.error("Podaj maksymalnie 20 siedmiocyfrowych kodów TERYT.")
    try:
        rows = queue(codes)
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f"Nie utworzono kolejki: {error}\n")
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps({"uwaga": "Tropy, nie dane do publikacji. Sprawdź obiekt, lokalizację, źródło pierwotne i nowość.", "gminy": rows},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
