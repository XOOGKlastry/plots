"""Generate municipality aggregates from two published MFiPR workbooks.

Python 3.11+, openpyxl. Run from repository:
python scripts/eu-fundusze.py --projects file.xlsx --amounts report.xlsx
Only municipal totals are emitted, never project/beneficiary records.
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from decimal import Decimal
import json
import hashlib
from pathlib import Path
import re
from typing import Any

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = '2026-11-30'
PROJECT_DATE = '2026-11-01'
AMOUNTS_URL = 'https://funduszeeuropejskie.gov.pl/raporty-i-analizy-stan-wdrazania-funduszy-europejskich-w-polsce-w-latach-2021-2027-umowy-wedlug-miejsc-realizacji-1/'
PROJECT_URL = 'https://funduszeeuropejskie.gov.pl/aktualnosci-lista-projektow-realizowanych-z-funduszy-europejskich-2021-2027-1-listopada-2026-roku/'
PROJECT_DOWNLOAD = 'https://api.dane.gov.pl/media/resources/20261102/Lista_projektow_FE_2021_2027_01112026.xlsx'
AMOUNTS_DOWNLOAD = 'https://funduszeeuropejskie.gov.pl/wp-content/uploads/2026/12/524_Umowy_wg_miejsc_realizacji_2026_11_30.xlsx'
GROUP = 'Fundusze Europejskie'
CAT = 'Finanse i firmy'
PARSE_LOC = re.compile(r'^WOJ\.:\s*(.+?),\s*POW\.:\s*(.+?),\s*GM\.:\s*(.+?)\s*$')


def norm(x: str) -> str:
    """Case-insensitive exact administrative names, no fuzzy geocoding."""
    return ' '.join(x.casefold().strip().split())


def lookup(data: dict[str, Any]) -> dict[tuple[str, str, str], list[str]]:
    """Build province/county/municipality crosswalk from Atlas TERYT 2026."""
    woj = {x['k']: norm(x['n']) for x in data['wojewodztwa']}
    powiat = {x['k']: norm(x['n']) for x in data['powiaty']}
    out: dict[tuple[str, str, str], list[str]] = defaultdict(list)
    for g in data['gminy']:
        k = g['k']
        out[(woj[k[:2]], powiat[k[:4]], norm(g['n']))].append(k)
    # This legacy display name belongs to one exact Jędrzejowski municipality.
    assert out[('świętokrzyskie', 'jędrzejowski', 'słupia (jędrzejowska)')] == ['2602072']
    out[('świętokrzyskie', 'jędrzejowski', 'słupia')] = ['2602072']
    return out


def resolve(index: dict[tuple[str, str, str], list[str]], woj: str, powiat: str, gm: str) -> str | None:
    """Respect explicit rural suffix and disambiguate by province/county."""
    name = norm(gm)
    rural = name.endswith(' - gmina wiejska')
    candidates = index.get((norm(woj), norm(powiat), name.removesuffix(' - gmina wiejska')), [])
    if rural:
        candidates = [k for k in candidates if k.endswith('2')]
    elif len(candidates) > 1:
        candidates = [k for k in candidates if not k.endswith('2')]
    return candidates[0] if len(candidates) == 1 else None


def build(projects: Path, amounts: Path) -> dict[str, Any]:
    """Join both government sheets, retaining only reported municipality records."""
    raw = json.loads((ROOT / 'docs/data/gminy.json').read_text(encoding='utf-8'))
    index = lookup(raw)
    pop = {g['k']: g['ludnosc'] for g in raw['gminy'] if g.get('ludnosc_rok') == 2025 and g.get('ludnosc', 0) > 0}
    units = sorted(g['k'] for g in raw['gminy'])
    money: dict[str, list[Decimal]] = defaultdict(lambda: [Decimal(0)]*4)
    seen: set[tuple[str, str]] = set()
    accounting: Counter[str] = Counter()
    a = openpyxl.load_workbook(amounts, read_only=True, data_only=True)
    s = a.active
    assert '30 listopada 2026' in s.cell(1,1).value and 'Miejsce realizacji – gmina' == s.cell(2,4).value
    for program, woj, powiat, gm, *values in s.iter_rows(min_row=3, values_only=True):
        if not gm:
            accounting['amount_rows_without_municipality'] += 1
            continue
        key = resolve(index, woj, powiat, gm)
        if key is None:
            accounting['amount_rows_unresolved'] += 1
            continue
        assert (program,key) not in seen, f'Duplicate aggregated municipality/program: {key}'
        seen.add((program,key))
        assert len(values)==4 and all(isinstance(v,(float,int)) for v in values)
        for i,v in enumerate(values):
            money[key][i] += Decimal(str(v))
        accounting['amount_rows_joined'] += 1
    a.close()
    accounting.setdefault('amount_rows_unresolved',0)
    assert accounting['amount_rows_unresolved'] == 0
    touches: Counter[str] = Counter()
    contracts: set[str] = set()
    p = openpyxl.load_workbook(projects, read_only=True, data_only=True)
    s = p.active
    assert '1 listopada 2026' in s.cell(1,1).value
    assert 'Miejsce' in s.cell(2,16).value
    for r in s.iter_rows(min_row=3,values_only=True):
        contract = r[2]
        if not contract:
            continue
        assert contract not in contracts, 'Repeated project contract'
        contracts.add(contract)
        locations: set[str] = set()
        for segment in str(r[15] or '').split(' | '):
            m = PARSE_LOC.fullmatch(segment.strip())
            if not m:
                accounting['project_segments_no_municipality'] += 1
                continue
            key = resolve(index, *m.groups())
            if key is None:
                accounting['project_segments_unresolved'] += 1
                continue
            locations.add(key)
            accounting['project_segments_joined'] += 1
        if locations:
            accounting['projects_with_matched_municipality'] += 1
            touches.update(locations)
    p.close()

    source_amount = ('MFiPR / CST2021 · stan 30.11.2026 · kwoty szacunkowe wg miejsc realizacji; '
                     'projekty wieloterytorialne podzielone przez MFiPR. Nie są to wypłaty ani dochody gminy.')
    source_count = ('MFiPR / SL2021 · lista projektów, stan 1.11.2026 · projekty wymieniające gminę; '
                    'projekt w wielu gminach liczony w każdej, nie sumować między gminami. Bez umów bez wskazanej gminy.')
    def variable(key: str,label: str,unit: str,values: list[float|None],source: str,url: str,digits: int=0) -> dict[str,Any]:
        return dict(key=key,label=label,unit=unit,category=CAT,group=GROUP,icon='coins',descriptive=True,digits=digits,
                    years=[2026],values=[values],source=source,sourceUrl=url)
    def val(k: str,j: int) -> float | None:
        return float(round(money[k][j],2)) if k in money else None
    variables = [
        variable('fe_wklad_ue','FE 2021–2027: wkład UE (szac.)','zł',[val(k,3) for k in units],source_amount,AMOUNTS_URL),
        variable('fe_wklad_ue_os','FE 2021–2027: wkład UE na mieszkańca (szac.)','zł/os.',
                 [round(float(money[k][3])/pop[k],2) if k in money and k in pop else None for k in units],
                 source_amount+' Ludność GUS, 2025.',AMOUNTS_URL,2),
        variable('fe_wartosc','FE 2021–2027: wartość projektów (szac.)','zł',[val(k,0) for k in units],source_amount,AMOUNTS_URL),
        variable('fe_dofinans','FE 2021–2027: dofinansowanie ogółem (szac.)','zł',[val(k,2) for k in units],source_amount,AMOUNTS_URL),
        variable('fe_projekty_gmina','FE 2021–2027: projekty ze wskazaniem gminy','projektów',
                 [touches.get(k) for k in units],source_count,PROJECT_URL),
        variable('fe_projekty_10k','FE 2021–2027: projekty ze wskazaniem gminy na 10 tys. osób','projektów/10 tys. os.',
                 [round(touches[k]/pop[k]*10000,2) if k in touches and k in pop else None for k in units],
                 source_count+' Ludność GUS, 2025.',PROJECT_URL,2),
    ]
    # Maps use rates; existing geographic dashboard may still show raw totals.
    for j,key,label in [(0,'fe_wartosc_os','wartość projektów'),(2,'fe_dofinans_os','dofinansowanie ogółem')]:
        variables.append(variable(key,f'FE 2021–2027: {label} na mieszkańca (szac.)','zł/os.',
                         [round(float(money[k][j])/pop[k],2) if k in money and k in pop else None for k in units],
                         source_amount+' Ludność GUS, 2025.',AMOUNTS_URL,2))
    map_variants={'fe_wklad_ue':'fe_wklad_ue_os','fe_wartosc':'fe_wartosc_os',
                  'fe_dofinans':'fe_dofinans_os','fe_projekty_gmina':'fe_projekty_10k'}
    for v in variables:
        if v['key'] in map_variants:
            v['mapVariant']=map_variants[v['key']]
    accounting.update({'project_unique_contracts':len(contracts),'amount_municipalities':len(money),
                       'count_municipalities':len(touches),'project_municipality_occurrences':sum(touches.values())})
    return dict(version=1,built='2026-12-30',snapshot=SNAPSHOT,projectSnapshot=PROJECT_DATE,
                units=units,variables=variables,accounting=dict(accounting),
                sources=[AMOUNTS_URL,PROJECT_URL],
                downloads=[{'url':AMOUNTS_DOWNLOAD,'sha256':hashlib.sha256(amounts.read_bytes()).hexdigest()},
                           {'url':PROJECT_DOWNLOAD,'sha256':hashlib.sha256(projects.read_bytes()).hexdigest()}],
                note='Brak rekordu = null; nie domniemujemy 0. Dane 2021–2027 narastająco, nie tylko rok 2026. Wkład UE jest częścią dofinansowania ogółem.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--projects', type=Path, required=True)
    parser.add_argument('--amounts', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=ROOT/'docs/data/fundusze-eu.json')
    args=parser.parse_args()
    output=build(args.projects,args.amounts)
    args.output.write_text(json.dumps(output,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(json.dumps(output['accounting'],ensure_ascii=False,indent=2))
