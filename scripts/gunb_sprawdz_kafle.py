#!/usr/bin/env python3
"""Read-only coverage audit of the existing gzip-compressed PMTiles v3 RWDZ point archive by PRG TERYT.
Uses the atlas municipality TopoJSON and counts geometry points inside exact stored boundary, not unique cases.
Requires GDAL Python for polygon predicate. Does not read names or descriptions from vector tiles.
"""
from __future__ import annotations
import argparse
from bisect import bisect_right
from collections import Counter
import gzip
import io
import json
import math
import mmap
from pathlib import Path
import struct
from osgeo import ogr

def varint(f: io.BytesIO) -> int:
    n=s=0
    while True:
        b=f.read(1)
        if not b or s>63:
            raise ValueError('Malformed varint')
        x=b[0]; n+=(x&127)<<s; s+=7
        if x<128:
            return n

def directory(bs: bytes) -> list:
    f=io.BytesIO(gzip.decompress(bs)); n=varint(f); ids=[]; k=0
    for _ in range(n):
        k+=varint(f); ids.append(k)
    runs=[varint(f) for _ in ids]; lengths=[varint(f) for _ in ids]; offsets=[]
    for i in range(n):
        o=varint(f)
        offsets.append(offsets[i-1]+lengths[i-1] if o==0 and i>0 else o-1)
    return list(zip(ids,runs,lengths,offsets))

def tile_id(z: int,x: int,y: int) -> int:
    d=0; s=1<<(z-1)
    while s:
        rx=int(bool(x&s)); ry=int(bool(y&s)); d+=s*s*((3*rx)^ry)
        if ry==0:
            if rx: x,y=s-1-x,s-1-y
            x,y=y,x
        s//=2
    return (4**z-1)//3+d

class Archive:
    def __init__(self, data: mmap.mmap):
        if data[:8]!=b'PMTiles\x03' or tuple(data[97:100])!=(2,2,1):
            raise ValueError('Expected PMTiles v3, gzip directories + MVT gzip')
        self.b=data
        r0,rl,_,_,self.l0,_,self.t0,*_=struct.unpack('<11Q',data[8:96])
        self.root=directory(data[r0:r0+rl]);self.zooms=(data[100],data[101])
        self.cache={}
    def tile(self,z:int,x:int,y:int)->bytes | None:
        q=tile_id(z,x,y); D=self.root
        for _ in range(4):
            i=bisect_right([v[0] for v in D],q)-1
            if i<0:return None
            a,run,ln,off=D[i]
            if run:return gzip.decompress(self.b[self.t0+off:self.t0+off+ln]) if q<a+run else None
            if off not in self.cache:self.cache[off]=directory(self.b[self.l0+off:self.l0+off+ln])
            D=self.cache[off]
        raise ValueError('PMTiles directory nesting too deep')

def fields(data:bytes):
    f=io.BytesIO(data)
    while f.tell()<len(data):
        t=varint(f); k,w=t>>3,t&7
        if w==2:v=f.read(varint(f))
        elif w==0:v=varint(f)
        elif w==1:v=f.read(8)
        elif w==5:v=f.read(4)
        else:raise ValueError('Unsupported protobuf wire type')
        yield k,v

def xy(lon:float,lat:float,z:int)->tuple[float,float]:
    return (lon+180)/360*2**z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z

def lonlat(x:float,y:float,z:int)->tuple[float,float]:
    return x/2**z*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/2**z))))

def unzz(n:int)->int:
    return (n>>1)^-(n&1)

def prg(t:dict,teryt:str)->ogr.Geometry:
    tr=t['transform']; geom=next(g for o in t['objects'].values() for g in o['geometries'] if g['properties']['k']==teryt)
    def ring(ids:list[int])->list[list[float]]:
        out=[]
        for i in ids:
            a=t['arcs'][i if i>=0 else ~i]; x=y=0; pts=[]
            for dx,dy in a:
                x+=dx; y+=dy; pts.append([x*tr['scale'][0]+tr['translate'][0],y*tr['scale'][1]+tr['translate'][1]])
            if i<0:pts.reverse()
            out.extend(pts[1:] if out else pts)
        return out
    p=[[ring(r) for r in polygon] for polygon in ([geom['arcs']] if geom['type']=='Polygon' else geom['arcs'])]
    return ogr.CreateGeometryFromJson(json.dumps({'type':'MultiPolygon','coordinates':p}))

def count(archive:Archive,poly:ogr.Geometry,z:int)->dict:
    minx,maxx,miny,maxy=poly.GetEnvelope(); x0,y0=xy(minx,maxy,z); x1,y1=xy(maxx,miny,z)
    c=Counter({'tiles':0,'absent_tiles':0,'surrounding_points':0,'inside_boundary_points':0})
    for i in range(int(x0),int(x1)+1):
        for j in range(int(y0),int(y1)+1):
            t=archive.tile(z,i,j);c['tiles']+=1
            if not t:c['absent_tiles']+=1;continue
            for number,L in fields(t):
                if number!=3:continue
                F=list(fields(L))
                if next(v for k,v in F if k==1)!=b'gunb':continue
                ext=next((v for k,v in F if k==5),4096)
                for k,f in F:
                    if k!=2:continue
                    G=dict(fields(f))
                    if G.get(3)!=1:continue # MVT Point only
                    g=io.BytesIO(G[4]);cmd=varint(g)
                    if cmd&7!=1:raise ValueError('Unexpected point geometry')
                    u=v=0
                    for _ in range(cmd>>3):
                        u+=unzz(varint(g));v+=unzz(varint(g))
                        lon,lat=lonlat(i+u/ext,j+v/ext,z)
                        p=ogr.Geometry(ogr.wkbPoint);p.AddPoint_2D(lon,lat)
                        c['surrounding_points']+=1
                        if poly.Contains(p):c['inside_boundary_points']+=1
    return dict(c)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--pmtiles',type=Path,required=True)
    p.add_argument('--topology',type=Path,required=True)
    p.add_argument('--teryt',required=True)
    args=p.parse_args()
    with args.topology.open(encoding='utf-8') as f:poly=prg(json.load(f),args.teryt)
    with args.pmtiles.open('rb') as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as data:
        a=Archive(data);print(json.dumps({'teryt':args.teryt,'bbox':poly.GetEnvelope(),'zoom':{z:count(a,poly,z) for z in range(a.zooms[0],a.zooms[1]+1)}},ensure_ascii=False))
