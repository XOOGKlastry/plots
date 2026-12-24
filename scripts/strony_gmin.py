"""Statyczne strony gmin dla wyszukiwarek (docs/g/<TERYT>.html), spis gmin (docs/g/index.html), sitemap.xml i robots.txt.
Każda strona: tytuł i opis z danymi gminy, dane strukturalne schema.org, najważniejsze liczby (GUS), wstęp z Wikipedii (CC BY-SA),
ciekawostki ze zdjęciami (Wikimedia Commons), sąsiednie gminy i linki do mapy oraz prezentacji.
Uruchamianie: python scripts/strony_gmin.py  (po zmianie gminy.json, gmina-fakty.json, wiki/*.json)"""
import json, html, os, re, sys, glob
from urllib.parse import urlsplit
from collections import defaultdict
sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs")
URL = "https://xoogklastry.github.io/plots/"
D = lambda p: json.load(open(os.path.join(ROOT, "data", p), encoding="utf-8"))
e = lambda s: html.escape(str(s or ""), quote=True)


def nf(v, d=0):
    if v is None:
        return "–"
    s = f"{v:,.{d}f}".replace(",", " ").replace(".", ",")
    return s.replace(" ", " ") if abs(v) >= 10000 else s.replace(" ", "")


base = D("gminy.json")
woj = {x["k"]: x["n"] for x in base["wojewodztwa"]}
pow_ = {x["k"]: x["n"] for x in base["powiaty"]}
gminy = base["gminy"]
by_k = {g["k"]: g for g in gminy}
fakty = D("gmina-fakty.json")["gminy"]
centra = D("gminy-centra.json")
wiki = {}
for f in glob.glob(os.path.join(ROOT, "data", "wiki", "*.json")):
    wiki.update(json.load(open(f, encoding="utf-8")).get("gminy", {}))
foto = {}
for f in glob.glob(os.path.join(ROOT, "data", "foto", "*.json")):
    foto.update(json.load(open(f, encoding="utf-8")).get("gminy", {}))

# sąsiedzi z topologii: gminy, które mają wspólny łuk granicy
topo = D("municipalities.topojson")
own = defaultdict(set)


def walk(a, k):
    if isinstance(a, list):
        for x in a:
            walk(x, k)
    else:
        own[~a if a < 0 else a].add(k)


for o in topo["objects"].values():
    for g in o.get("geometries", []):
        if g.get("arcs"):
            walk(g["arcs"], str(g["properties"]["k"]))
nb = defaultdict(set)
for ks in own.values():
    for a in ks:
        for b in ks:
            if a != b:
                nb[a].add(b)

CSS = """body{margin:0;background:#f5f5f7;color:#1c1c1e;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:820px;margin:0 auto;padding:22px 16px 56px}
a{color:#1864ab;text-underline-offset:3px}nav.bc{font-size:14px;color:#636366}h1{font-size:34px;line-height:1.1;letter-spacing:-.02em;margin:8px 0 2px}.typ{color:#636366;margin:0 0 14px}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 18px}.cta a{display:inline-block;padding:11px 16px;border-radius:12px;background:#1c1c1e;color:#fff;text-decoration:none;font-weight:600}.cta a.alt{background:linear-gradient(135deg,#c92a2a,#e8590c 55%,#f59f00);}
section{background:#fff;border-radius:18px;padding:4px 20px 16px;margin:14px 0;box-shadow:0 2px 10px rgba(0,0,0,.05)}h2{font-size:21px;margin:16px 0 8px}
.kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin:0;padding:0}.kpi div{background:#f8f9fa;border-radius:12px;padding:10px 12px}.kpi dt{font-size:13px;color:#495057}.kpi dd{margin:0;font-size:20px;font-weight:700}.kpi small{font-size:12px;color:#636366;font-weight:400}
.f{display:grid;grid-template-columns:150px 1fr;gap:14px;margin:14px 0;align-items:start}.f:not(:has(.f-photo)){display:block}.f img{width:150px;height:110px;object-fit:cover;border-radius:12px;background:#e9ecef}.f h3{margin:0 0 4px;font-size:17px}.f p{margin:0}.f small{color:#636366;font-size:12px}
.nb{columns:2;padding-left:18px}.src{font-size:13px;color:#636366}footer{font-size:14px;color:#636366;margin-top:26px}
@media(max-width:560px){h1{font-size:28px}.f{grid-template-columns:96px 1fr}.f img{width:96px;height:80px}.nb{columns:1}}
:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}"""


def https_url(value):
    try:
        p = urlsplit(value or "")
        return p if p.scheme == "https" and p.hostname and not (p.username or p.password) else None
    except (ValueError, TypeError):
        return None


def approved_photo(fact):
    p = fact.get("img") or {}
    if p.get("ok") is not True or not all(isinstance(p.get(k), str) and p[k].strip() for k in ("t", "u", "a", "l", "c")):
        return None
    image, file = https_url(p["t"]), https_url(p["u"])
    if (image and image.hostname in ("upload.wikimedia.org", "thumb.wikimedia.org", "commons.wikimedia.org")
            and file and file.hostname == "commons.wikimedia.org" and file.path.startswith("/wiki/File:")):
        return p
    return None


def book_plate(f):
    """Rycina z książki, ta sama zasada co w docs/fact-media.js: tylko z podpisem i pełnym źródłem."""
    r = f.get("ryc") or {}
    ok = re.fullmatch(r"data/ksiazki/[\w-]+\.webp", r.get("p") or "") and len(r.get("c") or "") > 8 and len(r.get("zr") or "") > 8
    return r if ok else None


def fact_html(f):
    ph, source = approved_photo(f), f.get("src")
    picture = credit = ""
    if ph:
        picture = f'<a class="f-photo" href="{e(ph["u"])}"><img src="{e(ph["t"])}" alt="{e(ph["c"])}" loading="lazy" referrerpolicy="no-referrer" width="150" height="110" onerror="this.parentElement.remove()"></a>'
        credit = f'<small><a href="{e(ph["u"])}">Fot. {e(ph["a"])} · {e(ph["l"])}</a></small>'
    elif (r := book_plate(f)):
        picture = f'<a class="f-photo" href="../{e(r["p"])}"><img src="../{e(r["p"])}" alt="{e(r["c"])}" loading="lazy" width="150" height="110" style="object-fit:contain;background:#f3ecdd"></a>'
        credit = f'<small>{e(r["c"])}. Z książki: {e(r["zr"])}</small>'
    book = f.get("ks")  # źródło książkowe: tytuł zamiast słowa „Źródło”
    cite = f'<small><a href="{e(source)}">{e(book or "Źródło")}</a></small>' if https_url(source) else f"<small>{e(book)}</small>" if book else ""
    return f'<article class="f">{picture}<div><h3>{e(f["t"])}</h3><p>{e(f.get("o"))}</p>{cite} {credit}</div></article>'



def page(g):
    k, n = g["k"], g["n"]
    u = g.get("uzupelnienia") or {}
    w, p = woj.get(k[:2], ""), pow_.get(k[:4], "")
    mnpp = k[2:4] >= "61"  # miasta na prawach powiatu mają kody powiatu 61–99
    region = ("miasto na prawach powiatu" if mnpp else f"powiat {p}") + f", województwo {w}"
    pop, area = g.get("ludnosc"), u.get("powierzchnia")
    gest = pop / area if pop and area else None
    wk = wiki.get(k) or {}
    facts = fakty.get(k) or []
    ph = next((x for x in foto.get(k, []) if x.get("t") and not re.search(r"herb|coa|map|locat", x.get("f", ""), re.I)), None)
    desc = f"{n} ({g.get('typ', 'gmina')}, {region}): {nf(pop)} mieszkańców, {nf(area, 1)} km². Mapa działek, ludność, ceny mieszkań, OZE, zabytki i ciekawostki."
    title = f"{n}: {g.get('typ', 'gmina')}, {'miasto na prawach powiatu' if mnpp else 'powiat ' + p} | dane, mapa i ciekawostki"
    kpi = [("Mieszkańcy", nf(pop), g.get("ludnosc_rok")), ("Powierzchnia", nf(area, 1) + " km²", None), ("Gęstość zaludnienia", nf(gest) + " os./km²" if gest else None, None),
           ("Saldo migracji", (nf(g["saldo_migracji"], 1) + " na 1000 os.") if g.get("saldo_migracji") is not None else None, None),
           ("Kanalizacja", nf(g.get("kanalizacja_proc"), 1) + "% mieszkańców" if g.get("kanalizacja_proc") is not None else None, None),
           ("Wodociąg", nf(g.get("wodociag_proc"), 1) + "% mieszkańców" if g.get("wodociag_proc") is not None else None, None),
           ("Bezrobocie", nf(g.get("bezrobocie_proc"), 1) + "%" if g.get("bezrobocie_proc") is not None else None, None),
           ("Lesistość", nf(g.get("lesistosc_proc"), 1) + "%" if g.get("lesistosc_proc") is not None else None, None),
           ("Dochody gminy na mieszkańca", nf(g.get("dochod_na_mieszk")) + " zł" if g.get("dochod_na_mieszk") else None, None),
           ("Firmy na 1000 mieszkańców", nf(u.get("firmy_na_1000"), 1) if u.get("firmy_na_1000") else None, None)]
    kpi_html = "".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}{f' <small>{y}</small>' if y else ''}</dd></div>" for a, b, y in kpi if b)
    intro = (wk.get("intro") or "").split("\n")[0]
    fl = sorted(facts, key=lambda f: 0 if approved_photo(f) or book_plate(f) else 1)[:8]
    f_html = "".join(fact_html(f) for f in fl)
    sas = sorted((by_k[x] for x in nb.get(k, ()) if x in by_k), key=lambda x: (x["n"], x["k"]))
    nb_html = "".join(f'<li><a href="{x["k"]}.html">{e(x["n"])}</a> <small>({e(x.get("typ", ""))})</small></li>' for x in sas)
    c = centra.get(k)
    ld = {"@context": "https://schema.org", "@type": "AdministrativeArea", "name": n, "description": desc, "url": f"{URL}g/{k}.html",
          "identifier": {"@type": "PropertyValue", "propertyID": "TERYT", "value": k},
          "containedInPlace": {"@type": "AdministrativeArea", "name": ("miasto " + n) if mnpp else f"powiat {p}", "containedInPlace": {"@type": "AdministrativeArea", "name": f"województwo {w}"}}}
    if c:
        ld["geo"] = {"@type": "GeoCoordinates", "latitude": c[1], "longitude": c[0]}
    same = [x for x in [wk.get("url"), f"https://www.wikidata.org/wiki/{wk['wd']}" if wk.get("wd") else None] if x]
    if same:
        ld["sameAs"] = same
    if ph:
        ld["image"] = ph.get("t")
    return f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/>
<title>{e(title)}</title><meta name="description" content="{e(desc)}"/><link rel="canonical" href="{URL}g/{k}.html"/>
<meta property="og:type" content="website"/><meta property="og:locale" content="pl_PL"/><meta property="og:site_name" content="mapapolski.com"/><meta property="og:title" content="{e(n)}: dane, mapa i ciekawostki"/><meta property="og:description" content="{e(desc)}"/><meta property="og:url" content="{URL}g/{k}.html"/>
{f'<meta property="og:image" content="{e(ph["t"])}"/><meta name="twitter:card" content="summary_large_image"/>' if ph else '<meta name="twitter:card" content="summary"/>'}
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<link rel="icon" href="../icons/icon.svg" type="image/svg+xml"/><link rel="stylesheet" href="g.css"/></head><body><main>
<nav class="bc" aria-label="Okruszki"><a href="index.html">Gminy w Polsce</a> › <a href="index.html#w{k[:2]}">województwo {e(w)}</a>{'' if mnpp else f' › powiat {e(p)}'}</nav>
<h1>{e(n)}</h1><p class="typ">{e(g.get('typ', 'gmina'))} · {e(region)} · TERYT {k}</p>
<div class="cta"><a class="alt" href="../?gmina={k}&amp;pz=1">Obejrzyj prezentację gminy</a><a href="../?gmina={k}">Otwórz na mapie</a></div>
<section aria-labelledby="h-l"><h2 id="h-l">Najważniejsze liczby</h2><dl class="kpi">{kpi_html}</dl><p class="src">Źródło: GUS, Bank Danych Lokalnych.</p></section>
{f'<section aria-labelledby="h-o"><h2 id="h-o">O gminie</h2><p>{e(intro)}</p><p class="src">Źródło: <a href="{e(wk.get("url"))}">Wikipedia</a>, licencja CC BY-SA 4.0.</p></section>' if intro else ''}
{f'<section aria-labelledby="h-c"><h2 id="h-c">Ciekawostki</h2>{f_html}</section>' if f_html else ''}
{f'<section aria-labelledby="h-s"><h2 id="h-s">Sąsiednie gminy</h2><ul class="nb">{nb_html}</ul></section>' if nb_html else ''}
<footer><a href="../">mapapolski.com</a> · <a href="index.html">Wszystkie gminy</a> · <a href="../dostepnosc.html">Deklaracja dostępności</a></footer>
</main></body></html>
"""


os.makedirs(os.path.join(ROOT, "g"), exist_ok=True)
open(os.path.join(ROOT, "g", "g.css"), "w", encoding="utf-8", newline=chr(10)).write(CSS + chr(10))
for g in gminy:
    open(os.path.join(ROOT, "g", g["k"] + ".html"), "w", encoding="utf-8", newline="\n").write(page(g))
# spis gmin według województw i powiatów
grp = defaultdict(lambda: defaultdict(list))
for g in gminy:
    grp[g["k"][:2]][g["k"][:4]].append(g)
body = ""
for wk_ in sorted(grp, key=lambda x: woj.get(x, "")):
    body += f'<section id="w{wk_}"><h2>Województwo {e(woj.get(wk_, wk_))}</h2>'
    for pk in sorted(grp[wk_], key=lambda x: (x[2:4] >= "61", pow_.get(x, ""))):
        lst = sorted(grp[wk_][pk], key=lambda x: (x["n"], x["k"]))
        nm = "Miasto na prawach powiatu" if pk[2:4] >= "61" else f"Powiat {pow_.get(pk, pk)}"
        body += f'<h3>{e(nm)}</h3><p>' + " · ".join(f'<a href="{g["k"]}.html">{e(g["n"])}</a>' for g in lst) + "</p>"
    body += "</section>"
open(os.path.join(ROOT, "g", "index.html"), "w", encoding="utf-8", newline="\n").write(f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/>
<title>Gminy w Polsce: dane, mapy i ciekawostki wszystkich {len(gminy)} gmin</title><meta name="description" content="Spis wszystkich {len(gminy)} gmin w Polsce według województw i powiatów: liczba mieszkańców, mapa, prezentacja i ciekawostki."/>
<link rel="canonical" href="{URL}g/"/><link rel="icon" href="../icons/icon.svg" type="image/svg+xml"/><link rel="stylesheet" href="g.css"/><style>h3{{font-size:16px;margin:14px 0 2px}} section p{{margin:0 0 6px;font-size:15px}}</style></head><body><main>
<nav class="bc"><a href="../">mapapolski.com</a></nav><h1>Gminy w Polsce</h1><p class="typ">{len(gminy)} gmin według województw i powiatów</p>{body}
<footer><a href="../">mapapolski.com</a> · <a href="../dostepnosc.html">Deklaracja dostępności</a></footer></main></body></html>
""")
urls = [URL, URL + "g/", URL + "dostepnosc.html"] + [f"{URL}g/{g['k']}.html" for g in gminy]
open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n")
open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8", newline="\n").write(f"User-agent: *\nAllow: /\nSitemap: {URL}sitemap.xml\n")
print("stron", len(gminy), "rozmiar MB", round(sum(os.path.getsize(f) for f in glob.glob(os.path.join(ROOT, "g", "*.html"))) / 1e6, 1))
