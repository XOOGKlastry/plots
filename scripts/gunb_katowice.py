#!/usr/bin/env python3
"""Join official RWDZ Katowice records to the current municipal EGiB WFS.
Use GDAL Python. WFS ArcGIS pages use EPSG:2177 native N,E,Z axis order.
"""
from __future__ import annotations
import argparse, json, re, sys
from collections import Counter
from pathlib import Path
import xml.etree.ElementTree as ET
from osgeo import ogr, osr
import gunb_tychy as common
UNIT='246901_1'
TERC='2469011'
BBOX=(18.88,50.13,19.13,50.31)
NS='{https://emapa.katowice.eu/arcgis/services/wms_egib_gugik/MapServer/WFSServer}'
GML=common.GML
WFS=common.WFS
PID=re.compile(r'^246901_1\.\d{4}\.AR_\d+\.\d+(?:/\d+)?$')
EGIB_URL='https://emapa.katowice.eu/arcgis/services/wms_egib_gugik/MapServer/WFSServer'

def coords(node):
    n=[float(v) for v in node.findtext('.//'+GML+'posList','').split()]
    if len(n)<12 or len(n)%3: raise ValueError('Bad GML posList')
    ring=ogr.Geometry(ogr.wkbLinearRing)
    for north,east,z in zip(n[::3],n[1::3],n[2::3]):
        if not (5500000<north<5600000 and 6500000<east<6600000): raise ValueError('Unexpected EPSG:2177 coordinates')
        ring.AddPoint_2D(east,north)
    ring.CloseRings()
    return ring

def shapes_from_wfs(paths, expected):
    seen=set(); shapes={}; rows=0; invalid=0
    src=osr.SpatialReference(); src.ImportFromEPSG(2177); src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    dst=osr.SpatialReference(); dst.ImportFromEPSG(4326); dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    tr=osr.CoordinateTransformation(src,dst)
    for p in paths:
        root=ET.parse(p).getroot(); members=root.findall(WFS+'member')
        # ArcGIS numberReturned is the TOTAL (not page count); verify actual page cardinality.
        start=int(p.stem); n=min(10000,expected-start)
        if len(members)!=n or int(root.attrib['numberReturned'])!=expected: raise ValueError(f'Bad page {p}: {len(members)} vs {n}')
        rows+=len(members)
        for member in members:
            feature=member.find(NS+'dzialki'); ident=feature.findtext(NS+'ID_DZIALKI')
            if not ident or not PID.fullmatch(ident) or ident in seen: raise ValueError(f'Duplicate/invalid parcel: {ident}')
            seen.add(ident)
            multi=ogr.Geometry(ogr.wkbMultiPolygon)
            surf=feature.find('.//'+GML+'MultiSurface')
            if surf is None or surf.attrib.get('srsName')!='urn:ogc:def:crs:EPSG::2177' or surf.attrib.get('srsDimension')!='3': raise ValueError('Unexpected WFS CRS or dimension')
            for polygon in surf.iter(GML+'Polygon'):
                poly=ogr.Geometry(ogr.wkbPolygon); poly.AddGeometry(coords(polygon.find(GML+'exterior')))
                for hole in polygon.findall(GML+'interior'): poly.AddGeometry(coords(hole))
                multi.AddGeometry(poly)
            if not multi.GetGeometryCount() or not multi.IsValid(): invalid+=1; continue
            point=multi.PointOnSurface()
            if point.IsEmpty(): invalid+=1; continue
            point.Transform(tr); multi.Transform(tr)
            lon,lat=point.GetX(),point.GetY()
            if not (BBOX[0]<=lon<=BBOX[2] and BBOX[1]<=lat<=BBOX[3]): raise ValueError(f'Coordinate outside Katowice: {lon},{lat}')
            if not multi.Intersects(point): invalid+=1; continue
            xy=[round(lon,7),round(lat,7)]
            geom=json.loads(multi.ExportToJson())
            # Round projected source coordinates to 7 decimals (~1 cm) for GeoJSON transport.
            geom['coordinates']=[[[[round(x,7),round(y,7)] for x,y in ring] for ring in poly] for poly in geom['coordinates']]
            if len(geom['coordinates'])==1: geom={'type':'Polygon','coordinates':geom['coordinates'][0]}
            shapes[ident]=(xy,geom)
        print(f'{start}: {len(members)}; total={rows}; invalid={invalid}',file=sys.stderr)
    if rows!=expected or len(seen)!=expected: raise ValueError('Incomplete WFS')
    return shapes,seen

def run(args):
    paths=sorted(args.wfs.glob('*.gml'),key=lambda p:int(p.stem))
    shapes,seen=shapes_from_wfs(paths,args.expected)
    data,counts,types=common.records(args.rwdz,shapes,seen,args.snapshot,expected_unit=UNIT,expected_terc=TERC)
    args.output.mkdir(parents=True,exist_ok=True)
    blocks=[]; block=[]; n=0
    for ident,recs in sorted(data.items()):
        xy,geom=shapes[ident]; row=[ident,xy,geom,sorted(recs.values(),key=lambda x:(x[3],x[0]),reverse=True)]
        size=len(common.dump(row).encode())
        if size>200000: raise ValueError('Single parcel exceeds shard size')
        if block and n+size>180000: blocks.append(block);block=[];n=0
        block.append(row); n+=size
    if block: blocks.append(block)
    manifest={'version':1,'teryt':TERC,'snapshot':args.snapshot,'od':common.MIN_DATE,'sources':{'rwdz':'https://wyszukiwarka.gunb.gov.pl/pobranie.html','egib':EGIB_URL+'?service=WFS&request=GetCapabilities','rwdz_archives':[{'name':p.name,'sha256':common.source_sha(p)} for p in args.rwdz],'wfs_page_sha256':[{'startIndex':int(p.stem),'sha256':common.source_sha(p)} for p in paths]},'egib_count':len(seen),'valid_egib_count':len(shapes),'counts':dict(counts),'types':{k:dict(v) for k,v in types.items()},'files':[f'katowice-{i+1:02d}.json' for i in range(len(blocks))],'bbox':list(BBOX),'geometry':'EPSG:4326; polygon from Katowice EGiB WFS transformed from EPSG:2177; PointOnSurface in EPSG:2177; current parcel not historical outline','record_fields':['case_hash','type','category','date','date_kind'],'parcel_fields':['full_egib_id','point_lon_lat','geometry','records']}
    for i,block in enumerate(blocks): (args.output/manifest['files'][i]).write_text(common.dump(block),encoding='utf-8')
    (args.output/'katowice.json').write_text(common.dump(manifest),encoding='utf-8')
    print(json.dumps(manifest,ensure_ascii=False,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--rwdz',type=Path,nargs='+',required=True);p.add_argument('--wfs',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--expected',type=int,required=True);p.add_argument('--snapshot',required=True);run(p.parse_args())
