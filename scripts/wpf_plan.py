#!/usr/bin/env python3
"""Wyciąg inwestycyjny z krajowego zestawienia WPF MF (2026, prognoza).

Użycie: python scripts/wpf_plan.py WPF_20260930.xlsx
Zależność: openpyxl. Plik pobierz z oficjalnej strony podanej w SOURCE.
Kwoty zachowujemy w PLN z dokładnością arkusza, bez geokodowania przedsięwzięć.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from decimal import Decimal
from collections import Counter

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SOURCE = {
    "name": "Ministerstwo Finansów – WPF jednostek samorządu terytorialnego",
    "landing": "https://www.gov.pl/web/finanse/wieloletnia-prognoza-finansowa9",
    "download": "https://www.gov.pl/attachment/e60096a0-b694-47a0-8c8c-e21a34d4435c",
    "legend": "https://www.gov.pl/attachment/3bbbfdd0-27c3-4c84-85d5-4ff457a88032",
    "date": "2026-09-30",
    "generated": "2026-12-01",
    "retrieved": "2026-12-30",
    "sha256": "630b2b24ed677c9dfb9133bb6d12d2998960ccd1d7681d69934b0bff734f48a9",
}
YEARS = (2026, 2027, 2028, 2029)
FIELDS = ("2", "2.2.1", "10.1.2")
UNIT_NAMES = {"G", "M"}


def amount(value: int | float | None) -> int | float | None:
    """Zachowaj brak danych; nigdy nie imputuj zera."""
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
        raise ValueError(f"Niedozwolona kwota: {value!r}")
    # Excel przechowuje kwoty PLN; pozostałe cyfry float nie są dodatkowymi groszami.
    q = Decimal(str(value)).quantize(Decimal("0.01"))
    return int(q) if q == q.to_integral_value() else float(q)


def code(row: tuple, kind: str) -> str:
    """Kod WK-PK-GK-GT; MNP w MF 2477000, w TERC 2477011."""
    k = "".join(str(v) for v in row[:4])
    if not (len(k) == 7 and k.isdigit()):
        raise ValueError(f"Błędny kod JST: {k}")
    if kind == "M":
        if k[4:] != "000":
            raise ValueError(f"Nieoczekiwany kod miasta na prawach powiatu: {k}")
        k = k[:4] + "011"
    return k


def extract(path: Path, gminy: Path) -> dict:
    """Wybierz tylko gminy i miasta na prawach powiatu, po dokładnym TERYT."""
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != SOURCE["sha256"]:
        raise ValueError("Arkusz nie odpowiada opublikowanej, zweryfikowanej wersji WPF 30.09.2026.")
    names = {x["k"]: x["n"] for x in json.loads(gminy.read_text(encoding="utf-8"))["gminy"]}
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        table = workbook["WPF_JST"]
        header = next(table.iter_rows(min_row=5, max_row=5, values_only=True))
        idx = {str(v): i for i, v in enumerate(header)}
        if not {"WK","PK","GK","GT","Rok","TypJST",*FIELDS}.issubset(idx):
            raise ValueError("Zmienił się schemat WPF.")
        out: dict = {}
        counts: Counter = Counter()
        for row in table.iter_rows(min_row=6, values_only=True):
            yr, kind = row[idx["Rok"]], row[idx["TypJST"]]
            if yr not in YEARS or kind not in UNIT_NAMES:
                continue
            k = code(row, kind)
            if k not in names:
                raise ValueError(f"Kod WPF bez odpowiadającej gminy: {k}")
            entry = out.setdefault(k, {"n": names[k], "mnp": kind == "M", "y": {}})
            if str(yr) in entry["y"]:
                raise ValueError(f"Podwójny wiersz {k} {yr}")
            values = [amount(row[idx[f]]) for f in FIELDS]
            total, investment, limit = values
            if (total is not None and investment is not None and investment > total + 0.01) or (
                total is not None and limit is not None and limit > total + 0.01
            ):
                raise ValueError(f"Nieprawidłowy stosunek wydatków: {k} {yr}")
            entry["y"][str(yr)] = values
            counts[f"{kind}:{yr}"] += 1
        missing = {str(y): len(names)-sum(str(y) in e["y"] for e in out.values()) for y in YEARS}
        print(f"WPF_TERYT: {len(out)}/{len(names)} JST, wiersze {dict(sorted(counts.items()))}, brak rocznika {missing}")
        if len(out) != len(names) or missing[str(YEARS[0])]:
            raise ValueError("Wydanie nie obejmuje wszystkich gmin rocznika bazowego.")
        return {"schemaVersion": 1, "source": SOURCE, "years": YEARS,
                "columns": ["wydatki_ogolem", "inwestycje_zakupy", "limity_majatkowe_przedsiewziec"],
                "unit": "PLN", "coverage": {"gminy": len(out), "brak_rocznika": missing}, "g": out}
    finally:
        workbook.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xlsx", type=Path)
    parser.add_argument("--gminy", default=ROOT / "docs/data/gminy.json", type=Path)
    parser.add_argument("--out", default=ROOT / "docs/data/wpf/plany.json", type=Path)
    args = parser.parse_args()
    out = extract(args.xlsx, args.gminy)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
