"""Download public Commons snapshots and contact sheets for manual heraldic review (requires Pillow)."""
import argparse
import datetime
import json,urllib.parse,urllib.request,urllib.error,concurrent.futures,hashlib,io,base64,re,time,html
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
def main() -> None:
    """Fetch exact Commons images for subsequent manual review; never assign motifs."""
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    ap.add_argument("--limit",type=int,default=70,metavar="1–150")
    ap.add_argument("--checked",default=datetime.date.today().isoformat())
    ap.add_argument("--teryt",action="append",default=[],help="Dokładny TERYT wskazanej gminy z nieobejrzanym plikiem Commons")
    args=ap.parse_args()
    if not 1<=args.limit<=150: ap.error("--limit musi być z zakresu 1–150")
    args.out.mkdir(parents=True,exist_ok=True)
    p=Path(__file__).resolve().parents[1]/'docs/data';m=json.load(open(p/'municipality-crests.json'))['entries'];d=json.load(open(p/'herby/motywy.json'))['entries'];g={r['k']:r for r in json.load(open(p/'gminy.json'))['gminy']}
    ids=sorted((k for k,r in d.items() if r['status']=='unclassified' and not r.get('visualReviewed') and not m[k].get('pack') and not m[k].get('plik')),key=lambda k:(-(g[k].get('ludnosc') or 0),k))[:args.limit]
    if args.teryt:
        ids=list(dict.fromkeys(args.teryt))
        if len(ids)>150 or any(k not in m or k not in d or d[k].get("visualReviewed") or m[k].get("pack") or m[k].get("plik") for k in ids):
            ap.error("TERYT musi wskazywać nieobejrzany, dokładny plik Commons (maksymalnie 150)")
    ua={'User-Agent':'PolskiAtlasHeraldry/1.0 (https://github.com/XOOGKlastry/plots; public coats-of-arms verification)'}
    normalize=lambda v:v.replace('_',' ').strip()
    def request(url):
     return urllib.request.urlopen(urllib.request.Request(url,headers=ua),timeout=30)
    infos={}
    for j in range(0,len(ids),26):
     names=[m[k]['file'] for k in ids[j:j+26]];params={'action':'query','format':'json','formatversion':'2','titles':'|'.join('File:'+f for f in names),'prop':'imageinfo','iilimit':'1','iiprop':'url|sha1|timestamp|extmetadata','iiextmetadatafilter':'LicenseShortName|LicenseUrl|Artist|Credit','iiurlwidth':'180','redirects':'1','maxlag':'5'}
     with request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)) as res: data=json.load(res)
     q=data['query']; aliases={normalize(v['from']):normalize(v['to']) for v in q.get('normalized',[])+q.get('redirects',[])};pages={normalize(v['title']):v for v in q['pages'] if v.get('imageinfo')}
     for k in ids[j:j+26]:
      title=normalize('File:'+m[k]['file']); seen=set()
      while title in aliases and title not in seen:seen.add(title);title=aliases[title]
      if title in pages:infos[k]=pages[title]
     time.sleep(.2)
    def clean(s):return html.unescape(re.sub('<[^>]*>',' ',s)).strip()
    def download(k):
     try:
      page=infos[k];info=page['imageinfo'][0]; meta=info.get('extmetadata',{});lic=meta.get('LicenseShortName',{}).get('value',''); licenseurl=meta.get('LicenseUrl',{}).get('value','');
      if not re.match(r'^(Public domain|PD|CC0|CC BY|CC-BY|GFDL)',lic,re.I):return k,'no redistribution metadata: '+lic,None,None
      url=info['thumburl'];parsed=urllib.parse.urlsplit(url)
      if parsed.scheme!='https' or parsed.hostname not in ['thumb.wikimedia.org','upload.wikimedia.org']:return k,'invalid thumbnail host',None,None
      with request(url) as res:
       data=res.read(2_000_001)
      if len(data)>2_000_000:return k,'oversized',None,None
      im=Image.open(io.BytesIO(data)).convert('RGBA');im.thumbnail((180,180));out=io.BytesIO();im.save(out,format='WEBP',lossless=True,method=4);b=out.getvalue();
      r={'file':m[k]['file'],'title':page['title'],'pageid':page['pageid'],'originalSha1':info['sha1'],'timestamp':info['timestamp'],'retrieved':args.checked,'source':info['descriptionurl'],'thumbUrl':url,'downloadSha256':hashlib.sha256(data).hexdigest(),'sha256':hashlib.sha256(b).hexdigest(),'license':lic,'licenseUrl':licenseurl,'artist':clean(meta.get('Artist',{}).get('value','')),'credit':clean(meta.get('Credit',{}).get('value','')),'src':base64.b64encode(b).decode('ascii')}
      return k,'ok',r,im
     except (KeyError,ValueError,OSError) as exc:return k,str(exc),None,None
    records={};pics={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
     for k,state,r,im in pool.map(download,ids):
      if r:records[k]=r;pics[k]=im
      else:print(k,state,flush=True)
      time.sleep(.15)
    keys=[k for k in ids if k in records];(args.out/'evidence.json').write_text(json.dumps({'version':1,'entries':records},ensure_ascii=False),encoding='utf-8');(args.out/'keys.json').write_text(json.dumps(keys),encoding='utf-8')
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14); font2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
    for j in range(0,len(keys),35):
     canvas=Image.new('RGB',(1260,850),'#e9e9e4');draw=ImageDraw.Draw(canvas)
     for i,k in enumerate(keys[j:j+35]):
      pic=pics[k].copy();pic.thumbnail((142,125));x=(i%7)*180;y=(i//7)*170;draw.rounded_rectangle((x+4,y+3,x+176,y+167),radius=8,fill='white');canvas.paste(pic,(x+(180-pic.width)//2,y+4),pic);draw.text((x+8,y+133),f'{j+i+1}. {g[k]["n"][:19]}',font=font,fill='black');draw.text((x+8,y+151),k,font=font2,fill='black')
     canvas.save(args.out/f'sheet-{j//35+1}.png')
    print('REMOTE',len(keys),'of',len(ids),'evidence',(args.out/'evidence.json').stat().st_size,flush=True)

if __name__ == "__main__":
    main()
