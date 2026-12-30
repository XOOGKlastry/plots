#!/usr/bin/env python3
"""Geolocate public RWDZ records using current official Tychy EGiB WFS.
Run with system Python containing GDAL (osgeo). No names, addresses or descriptions exported.
Inputs are immutable downloaded RWDZ zip archives and WFS pages (see README).
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
import hashlib
import io
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import zipfile

from osgeo import ogr, osr

GML = '{http://www.opengis.net/gml/3.2}'
MS = '{http://mapserver.gis.umn.edu/mapserver}'
WFS = '{http://www.opengis.net/wfs/2.0}'
UNIT = '247701_1'
TERC = '2477011'
MIN_DATE = '2021-01-01'
PID = re.compile(r'^247701_1\.\d{4}\.AR_\d+\.\d+(?:/\d+)?$')
NUMBER = re.compile(r'^\d+(?:/\d+)?$')
BBOX = (18.9, 50.06, 19.12, 50.19)

def source_sha(p: Path) -> str:
    with p.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def position_ring(node: ET.Element) -> ogr.Geometry:
    nums = [float(x) for x in (node.findtext('.//' + GML + 'posList') or '').split()]
    if len(nums) < 8 or len(nums) % 2:
        raise ValueError('Invalid GML position list')
    line = ogr.Geometry(ogr.wkbLinearRing)
    # EPSG:4326 URI in the WFS output is latitude, longitude (native axis).
    for lat, lon in zip(nums[::2], nums[1::2]):
        if not (BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]):
            raise ValueError('Coordinate out of Tychy WFS bounds')
        line.AddPoint_2D(lon, lat)
    line.CloseRings()
    return line

def shapes_from_wfs(paths: list[Path], expected: int) -> tuple[dict[str, tuple[list[float], dict]], set[str]]:
    out = {}
    seen = set()
    rows = 0
    src = osr.SpatialReference()
    src.ImportFromEPSG(4326)
    src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    dst = osr.SpatialReference()
    dst.ImportFromEPSG(2180)
    dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    forward = osr.CoordinateTransformation(src, dst)
    back = osr.CoordinateTransformation(dst, src)
    for p in paths:
        root = ET.parse(p).getroot()
        members = root.findall(WFS + 'member')
        if not members or int(root.attrib['numberReturned']) != len(members):
            raise ValueError(f'Bad WFS pagination: {p}')
        rows += len(members)
        for member in members:
            feature = member.find(MS + 'dzialki')
            ident = feature.findtext(MS + 'ID_DZIALKI')
            if not ident or not PID.fullmatch(ident) or ident in seen:
                raise ValueError(f'Unexpected or duplicated parcel identifier: {ident}')
            seen.add(ident)
            multi = ogr.Geometry(ogr.wkbMultiPolygon)
            for polygon in feature.iter(GML + 'Polygon'):
                if polygon.attrib.get('srsName') not in ('urn:ogc:def:crs:EPSG::4326', 'EPSG:4326'):
                    raise ValueError('Unexpected CRS')
                poly = ogr.Geometry(ogr.wkbPolygon)
                ext = polygon.find(GML + 'exterior')
                poly.AddGeometry(position_ring(ext))
                for hole in polygon.findall(GML + 'interior'):
                    poly.AddGeometry(position_ring(hole))
                multi.AddGeometry(poly)
            if multi.GetGeometryCount() < 1:
                continue
            if not multi.IsValid():
                # Do not silently substitute a repaired polygon into cadastral data.
                continue
            geom = multi.Clone()
            geom.Transform(forward)
            point = geom.PointOnSurface()
            if point is None or point.IsEmpty():
                continue
            point.Transform(back)
            lon, lat = point.GetX(), point.GetY()
            if not multi.Intersects(point):
                continue
            xy = [round(lon, 7), round(lat, 7)]
            # Keep source geometry in WGS84; WFS itself provides six decimals.
            geometry = json.loads(multi.ExportToJson())
            # JSON floats already source precision. Use Polygon rather than one-member MultiPolygon.
            if len(geometry['coordinates']) == 1:
                geometry = {'type':'Polygon', 'coordinates': geometry['coordinates'][0]}
            out[ident] = (xy, geometry)
    if rows != expected or len(seen) != expected:
        raise ValueError(f'Incomplete WFS: {rows} rows / {len(seen)} IDs vs {expected}')
    return out, seen

def normalize_sheet(s: str) -> str:
    m = re.fullmatch(r'(?:AR[ _-]*)?(\d+)', s.strip(), re.IGNORECASE)
    return 'AR_' + str(int(m.group(1))) if m and int(m.group(1)) > 0 else ''

def day(s: str) -> str:
    try:
        return date.fromisoformat(s.strip()[:10]).isoformat()
    except ValueError:
        return ''

def match_parcel(x: dict[str, str], seen: set[str], aliases: dict[tuple[str,str], list[str]], unit: str = UNIT) -> tuple[str | None,str]:
    area = x.get('obreb_numer','').strip()
    number = x.get('numer_dzialki','').strip()
    sheet_raw = x.get('numer_arkusza_dzialki','').strip()
    if not re.fullmatch(r'\d{4}', area) or not NUMBER.fullmatch(number):
        return None,'nieprawidlowy_id'
    if sheet_raw:
        sheet = normalize_sheet(sheet_raw)
        if not sheet:
            return None,'nieprawidlowy_arkusz'
        ident = f'{unit}.{area}.{sheet}.{number}'
        # Explicit sheet is authoritative. Never fall back to another sheet if it doesn't match.
        return (ident,'pelny_id') if ident in seen else (None,'brak_pelnego_id')
    a = aliases.get((area,number),[])
    if len(a) == 1:
        return a[0], 'jednoznaczny_bez_arkusza'
    return None, 'wieloznaczny_bez_arkusza' if a else 'brak_dzialki'

def records(paths: list[Path], shapes: dict, seen: set[str], snapshot: str, expected_unit: str = UNIT, expected_terc: str = TERC):
    aliases = defaultdict(list)
    for ident in seen:
        _, area, sheet, number = ident.split('.')
        aliases[(area, number)].append(ident)
    out = defaultdict(dict)
    counts = Counter()
    unique = set()
    types = defaultdict(Counter)
    for path in paths:
        notice = 'zgloszenia' in path.name
        kind = 'Z' if notice else 'W'
        with zipfile.ZipFile(path) as z:
            csvname = next(x for x in z.namelist() if x.endswith('.csv'))
            r = csv.DictReader(io.TextIOWrapper(z.open(csvname), encoding='utf-8-sig',errors='strict'), delimiter=';')
            for x in r:
                unit = x.get('jednostki_numer' if notice else 'jednosta_numer_ew','').strip()
                terc = x.get('terc','').strip()
                if unit != expected_unit and terc != expected_terc:
                    continue
                submitted = day(x.get('data_wplywu_wniosku_do_urzedu' if notice else 'data_wplywu_wniosku',''))
                decision = '' if notice else day(x.get('data_wydania_decyzji',''))
                d = decision or submitted
                if not d or not MIN_DATE <= d <= snapshot:
                    continue
                counts['wiersze_okres'] += 1
                types[kind]['wiersze_okres'] += 1
                if unit != expected_unit:
                    counts['odrzucone_sprzeczny_brak_jednostki'] += 1
                    continue
                if terc and terc != expected_terc:
                    counts['odrzucone_sprzeczny_terc'] += 1
                    continue
                case = x.get('numer_ewidencyjny_system' if notice else 'numer_gunb','').strip()
                if not case:
                    counts['brak_numeru_sprawy'] += 1
                    continue
                ident, reason = match_parcel(x,seen,aliases,expected_unit)
                counts[reason] += 1
                if not ident:
                    continue
                if ident not in shapes:
                    counts['odrzucona_geometria'] += 1
                    continue
                # Case key is only a pseudonymous deterministic join key, not the public case number.
                key = hashlib.sha256((kind + ':' + case).encode()).hexdigest()[:20]
                category = x.get('kategoria','').strip().upper()
                category = category if re.fullmatch(r'[IVXLCDM]{1,6}', category) else ''
                rec = (key, kind, category, d, 'D' if decision else 'Z' if notice else 'W')
                # A document can refer to multiple parcels. Group exact document+parcel only.
                existing = out[ident].get(key)
                if existing:
                    counts['duplikat_sprawa_dzialka'] += 1
                    if existing[3] < d or (existing[3] == d and not existing[2] and category):
                        out[ident][key] = rec
                else:
                    out[ident][key] = rec
                    unique.add(key)
                    types[kind]['sprawa_dzialka'] += 1
    counts['zlokalizowane_sprawy'] = len(unique)
    counts['zlokalizowane_dzialki'] = len(out)
    counts['zlokalizowane_sprawa_dzialka'] = sum(map(len,out.values()))
    return out,counts,types

def dump(o) -> str:
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n'

def run(args) -> None:
    paths = sorted(args.wfs.glob('*.gml'), key=lambda p: int(p.stem))
    shapes,seen = shapes_from_wfs(paths,args.expected)
    data,counts,types = records(args.rwdz,shapes,seen,args.snapshot)
    args.output.mkdir(parents=True,exist_ok=True)
    # Partition by approximate UTF-8 bytes, not feature count; stay in small static files.
    blocks=[]; block=[]; n=0
    for ident, recs in sorted(data.items()):
        xy, geometry = shapes[ident]
        row=[ident, xy, geometry, sorted(recs.values(),key=lambda x:(x[3],x[0]),reverse=True)]
        size=len(dump(row).encode())
        if size > 200000:
            raise ValueError('Single parcel exceeds shard size')
        if block and n+size>180000:
            blocks.append(block);block=[];n=0
        block.append(row);n+=size
    if block:
        blocks.append(block)
    manifest={
        'version':1, 'teryt':TERC, 'snapshot':args.snapshot, 'od':MIN_DATE,
        'sources':{
          'rwdz':'https://wyszukiwarka.gunb.gov.pl/pobranie.html',
          'egib':'https://geowms.umtychy.pl/iip/ows?service=WFS&request=GetCapabilities',
          'rwdz_archives':[{'name':p.name,'sha256':source_sha(p)} for p in args.rwdz],
          'wfs_page_sha256':[{'startIndex':int(p.stem),'sha256':source_sha(p)} for p in paths],
        },
        'egib_count':len(seen),'valid_egib_count':len(shapes),'counts':dict(counts),'types':{k:dict(v) for k,v in types.items()},
        'files':[f'tychy-{i+1:02d}.json' for i in range(len(blocks))],
        'bbox':list(BBOX),
        'geometry':'EPSG:4326; polygon from Tychy EGiB WFS; PointOnSurface in EPSG:2180; current parcel not historical outline',
        'record_fields':['case_hash','type','category','date','date_kind'],
        'parcel_fields':['full_egib_id','point_lon_lat','geometry','records']
    }
    for i, block in enumerate(blocks):
        (args.output/manifest['files'][i]).write_text(dump(block),encoding='utf-8')
    (args.output/'tychy.json').write_text(dump(manifest),encoding='utf-8')
    print(json.dumps(manifest,ensure_ascii=False,indent=2))

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--rwdz',type=Path,nargs='+',required=True)
    p.add_argument('--wfs',type=Path,required=True)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--expected',type=int,required=True,help='WFS numberMatched from resultType=hits')
    p.add_argument('--snapshot',required=True,help='YYYY-MM-DD date of published RWDZ archive')
    run(p.parse_args())
