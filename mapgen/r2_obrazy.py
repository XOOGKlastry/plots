"""Wysyła obrazki (np. wycinki podkładów opowieści) do Cloudflare R2 i sprawdza sumy kontrolne wszystkich plików.
   Użycie: R2_KLUCZ=<plik z kluczami, poza repozytorium> python mapgen/r2_obrazy.py <folder z .webp> <prefiks, np. kafle/podklady>
   SUCHO=1: samo liczenie. Pliki o tej samej treści są pomijane. LIMIT_MB jak w r2_wyslij.sh (domyślnie 9800).
   Adres obrazka na stronie ma na końcu skrót treści, więc przeglądarka może trzymać plik długo."""
import datetime,glob,hashlib,hmac,os,re,sys,time,urllib.error,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
K=dict(l.strip().split('=',1) for l in open(os.environ.get('R2_KLUCZ','C:/Users/kompu/Documents/mapgen/r2_klucz.txt'),encoding='utf8') if '=' in l)
K={k:v.strip().strip('"\'') for k,v in K.items()};HOST=K['R2_ACCOUNT']+'.r2.cloudflarestorage.com'
def zapytaj(metoda,klucz='',parametry=None,dane=b'',naglowki=None):
    t=datetime.datetime.now(datetime.timezone.utc);d,czas=t.strftime('%Y%m%d'),t.strftime('%Y%m%dT%H%M%SZ');q=lambda s:urllib.parse.quote(s,safe='-_.~')
    sciezka='/'+K['R2_BUCKET']+('/'+urllib.parse.quote(klucz,safe='/-_.~') if klucz else '');zap='&'.join(f'{q(a)}={q(str(b))}' for a,b in sorted((parametry or {}).items()));suma=hashlib.sha256(dane).hexdigest()
    N={'host':HOST,'x-amz-content-sha256':suma,'x-amz-date':czas};lista=';'.join(sorted(N))
    kan='\n'.join([metoda,sciezka,zap,''.join(f'{a}:{N[a]}\n' for a in sorted(N)),lista,suma]);zakres=f'{d}/auto/s3/aws4_request';s=('AWS4'+K['R2_SECRET']).encode()
    for x in(d,'auto','s3','aws4_request'):s=hmac.new(s,x.encode(),hashlib.sha256).digest()
    pod=hmac.new(s,'\n'.join(['AWS4-HMAC-SHA256',czas,zakres,hashlib.sha256(kan.encode()).hexdigest()]).encode(),hashlib.sha256).hexdigest()
    H={**{a:b for a,b in N.items() if a!='host'},'Authorization':f"AWS4-HMAC-SHA256 Credential={K['R2_KEY']}/{zakres}, SignedHeaders={lista}, Signature={pod}",**(naglowki or {})}
    return urllib.request.urlopen(urllib.request.Request(f'https://{HOST}{sciezka}'+('?'+zap if zap else ''),data=dane if metoda=='PUT' else None,headers=H,method=metoda),timeout=60)
def spis():
    o,tok={},None
    while 1:
        x=zapytaj('GET',parametry={'list-type':2,'max-keys':1000,**({'continuation-token':tok} if tok else {})}).read().decode()
        for c in re.findall(r'<Contents>(.*?)</Contents>',x,re.S):o[re.search('<Key>(.*?)</Key>',c)[1]]=(int(re.search(r'<Size>(\d+)',c)[1]),re.search('<ETag>(?:&quot;|")?([0-9a-f-]+)',c)[1])
        if '<IsTruncated>true' not in x:return o
        tok=re.search('<NextContinuationToken>(.*?)</NextContinuationToken>',x)[1].replace('&amp;','&')
def wyslij(p):
    f,k=p;b=open(f,'rb').read()
    for i in range(4):
        try:
            with zapytaj('PUT',k,dane=b,naglowki={'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable'}):return 1
        except (urllib.error.URLError,TimeoutError,ConnectionError) as e:
            if isinstance(e,urllib.error.HTTPError) and e.code in(400,401,403):raise SystemExit(f'BŁĄD {e.code} przy {k}')
            time.sleep(1.5*(i+1))
    raise SystemExit('nie udało się wysłać '+k)
if __name__=='__main__':
    kat,pre=sys.argv[1],sys.argv[2].strip('/');L={pre+'/'+os.path.basename(f):f for f in glob.glob(kat+'/*.webp')};R=spis();md=lambda f:hashlib.md5(open(f,'rb').read()).hexdigest()
    D={k:f for k,f in L.items() if k not in R or R[k][1]!=md(f)};teraz=sum(s for s,_ in R.values());po=teraz+sum(os.path.getsize(f)-R.get(k,(0,))[0] for k,f in D.items());lim=int(os.environ.get('LIMIT_MB','9800'))
    print(f'w magazynie {len(R)} plików, {teraz/1e6:.0f} MB; do wysłania {len(D)} z {len(L)}; po wysyłce {po/1e6:.0f} MB, limit {lim} MB')
    if po/1e6>lim:sys.exit('STOP: przekroczony limit, nic nie wysłano')
    if os.environ.get('SUCHO'):sys.exit()
    t0=time.time();maks=float(os.environ.get('CZAS_S','0'));n=0
    with ThreadPoolExecutor(8) as t:
        P=[(f,k) for k,f in D.items()]
        for i in range(0,len(P),80):
            if maks and time.time()-t0>maks:print('przerwa, zostało',len(P)-i);sys.exit(3)
            n+=sum(t.map(wyslij,P[i:i+80]))
    R=spis();zle=[k for k,f in L.items() if k not in R or R[k][1]!=md(f)];print(f'wysłano {n} w {time.time()-t0:.0f} s; zgodnych {len(L)-len(zle)} z {len(L)}');sys.exit(1 if zle else 0)
