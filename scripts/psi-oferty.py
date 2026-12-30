"""Wybrane potwierdzone ogłoszenia SSE. Nie jest to krajowy rejestr ofert.
Python GDAL; dane źródłowe z oficjalnych ofert oraz ULDK GUGiK.
"""
import argparse,json,urllib.parse,urllib.request
from pathlib import Path
from osgeo import ogr,osr
p=argparse.ArgumentParser(description=__doc__); p.add_argument('--cached',type=Path,help='katalog z odpowiedziami ULDK psi-<ID z / jako _>.txt'); args=p.parse_args()
OFFERS = [
 ('skarbimierz-20261216','Skarbimierz-Osiedle','Wałbrzyska SSE INVEST-PARK','2026-12-16','2027-01-08',5.5196,'https://invest-park.com.pl/aukcja-na-nieruchomosc-skarbimierz-55196-ha/',['160102_2.0160.83/9','160102_2.0160.83/13']),
 ('szczecin-cynkowa-20261019','Szczecin, ul. Cynkowa','EURO-PARK MIELEC','2026-10-19','2027-01-18',2.4405,'https://miastooferuje.szczecin.eu/2026/10/19/na-sprzedaz-tereny-komercyjne-polozone-w-specjalnej-strefie-ekonomicznej-euro-park-mielec/',['326201_1.4086.16/3','326201_1.4086.16/11']),
 ('szczecin-uranowa-20261203','Szczecin, ul. Uranowa','EURO-PARK MIELEC','2026-12-03','2027-02-04',1.938,'https://miastooferuje.szczecin.eu/2026/12/03/nieruchomosc-pod-uslugi-polozona-w-sse-euro-park-mielec-w-szczecinie-w-rejonie-ulicy-uranowej/',['326201_1.4806.28/1','326201_1.4806.28/2','326201_1.4806.28/3'])
]
def srs(code):
 s=osr.SpatialReference(); s.ImportFromEPSG(code); s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER); return s
trans=osr.CoordinateTransformation(srs(4326),srs(2180)); inv=osr.CoordinateTransformation(srs(2180),srs(4326))
features=[]
for offer,title,zone,published,auction,area,source,parcels in OFFERS:
 props={'offer':offer,'title':title,'zone':zone,'published':published,'auction':auction,'packageHa':area,'source':source,'parcelCount':len(parcels),'verified':'2026-12-30'}
 group=ogr.Geometry(ogr.wkbMultiPolygon); total=0
 for id in parcels:
  if args.cached:
   data=(args.cached / ('psi-'+id.replace('/','_')+'.txt')).read_text()
  else:
   url='https://uldk.gugik.gov.pl/?'+urllib.parse.urlencode({'request':'GetParcelById','id':id,'result':'teryt,geom_wkt','srid':'4326'})
   with urllib.request.urlopen(url,timeout=60) as response:data=response.read().decode()
  status,record=data.strip().split('\n',1); assert status=='0'; key,wkt=record.split('|SRID=4326;',1); assert key==id
  g=ogr.CreateGeometryFromWkt(wkt); assert g.IsValid() and g.GetGeometryName() in ('POLYGON','MULTIPOLYGON')
  features.append({'type':'Feature','properties':dict(props,kind='parcel',parcel=id),'geometry':json.loads(g.ExportToJson())})
  g.Transform(trans); total+=g.GetArea()
  for sub in (g if g.GetGeometryName()=='MULTIPOLYGON' else [g]):group.AddGeometry(sub)
 # Published cadastral area and geodetic geometry can differ slightly; flag large mismatch.
 assert abs(total/10000-area)/area<.03,(offer,total/10000,area)
 centre=group.UnionCascaded().PointOnSurface(); centre.Transform(inv)
 features.append({'type':'Feature','properties':dict(props,kind='offer'),'geometry':json.loads(centre.ExportToJson())})
 print(offer,len(parcels),round(total/10000,4),area)
path=Path(__file__).resolve().parents[1]/'docs/data/inwestycje/psi-oferty.geojson'
path.write_text(json.dumps({'type':'FeatureCollection','features':features},ensure_ascii=False,separators=(',',':'))+'\n')
