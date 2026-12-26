"""Strony opowieści dla podglądu linków i wyszukiwarek: docs/o/<id>.html, spis docs/o/index.html, obrazy docs/img/og/<id>.jpg.
Facebook i komunikatory nie uruchamiają JavaScriptu, więc tytuł i obraz muszą leżeć w zwykłym HTML. Link z numerem kroku (?krok=5) od razu otwiera ten krok na mapie.
Teksty: folder z plikami teksty_*.json (mapgen/nowe/trzydziestepierwsze/angielski/zbierz_opowiesci.js zbiera je z działającej aplikacji).
Użycie: python -X utf8 scripts/strony_opowiesci.py <folder z tekstami>"""
import glob, html, json, os, re, sys
from PIL import Image

KAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(KAT, "docs"); URL = "https://xoogklastry.github.io/plots/"
T = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "teksty_*.json"))): T.update(json.load(open(f, encoding="utf8")))
e = lambda s: html.escape(s, quote=True)
def tekst(h):
    m = re.search(r'<p class="op-t">(.*?)</p>', h, re.S); s = re.sub(r"<br\s*/?>", " ", m[1]) if m else ""; return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()
def pisz(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf8", newline="\n").write(s)
def okladka(i):
    a, b = os.path.join(D, "img/opowiesci", i + ".webp"), os.path.join(D, "img/og", i + ".jpg")
    if not os.path.exists(a) or "--obrazy" not in sys.argv and os.path.exists(b) and os.path.getmtime(b) >= os.path.getmtime(a): return
    im = Image.open(a).convert("RGB"); w, h = im.size; c = round(w * 630 / 1200); y = (h - c) // 2; os.makedirs(os.path.dirname(b), exist_ok=True); im.crop((0, y, w, y + c)).resize((960, 504), Image.LANCZOS).save(b, quality=70, optimize=True, progressive=True)
GL = '<link rel="icon" href="../icons/icon.svg" type="image/svg+xml"/><link rel="stylesheet" href="../g/g.css"/>'
def strona(i, s):
    okladka(i); o = os.path.exists(os.path.join(D, "img/og", i + ".jpg")); K = [(q["t"], tekst(q.get("h", ""))) for q in s["k"]]
    opis = s["sub"] if s["sub"].endswith((".", "!", "?")) else s["sub"] + "."
    return f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"/><script>(function(){{var k=new URLSearchParams(location.search).get("krok");if(k)location.replace("../?opowiesc={i}&krok="+(+k||1));}})();</script><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/>
<title>{e(s["t"])} | opowieść na mapie | Polski Atlas</title><meta name="description" content="{e(opis)}"/><link rel="canonical" href="{URL}o/{i}.html"/>
<meta property="og:type" content="article"/><meta property="og:locale" content="pl_PL"/><meta property="og:site_name" content="Polski Atlas"/><meta property="og:title" content="{e(s["t"])}"/><meta property="og:description" content="{e(opis)}"/>{f'<meta property="og:image" content="{URL}img/og/{i}.jpg"/><meta property="og:image:width" content="960"/><meta property="og:image:height" content="504"/>' if o else f'<meta property="og:image" content="{URL}icons/icon-512.png"/>'}<meta name="twitter:card" content="summary_large_image"/>
{GL}</head><body><main>
<nav class="bc" aria-label="Okruszki"><a href="../">Polski Atlas</a> › <a href="index.html">Opowieści</a></nav>
<h1>{e(s["t"])}</h1><p class="typ">{e(opis)}</p><div class="cta"><a href="../?opowiesc={i}&amp;krok=1">Otwórz na mapie</a></div>
<section>{"".join(f'<h2><a href="../?opowiesc={i}&amp;krok={n}">{e(t)}</a></h2>' + (f"<p>{e(x)}</p>" if x else "") for n, (t, x) in enumerate(K, 1))}</section>
<footer><a href="../">polskiatlas.pl</a> · <a href="index.html">Wszystkie opowieści</a> · <a href="../g/index.html">Gminy</a></footer>
</main></body></html>
"""
for i, s in T.items(): pisz(os.path.join(D, "o", i + ".html"), strona(i, s))
L = sorted(T.items(), key=lambda q: q[1]["t"])
pisz(os.path.join(D, "o", "index.html"), f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/><title>Opowieści o Polsce na mapie | Polski Atlas</title><meta name="description" content="{len(L)} opowieści o Polsce opowiedzianych mapami."/><link rel="canonical" href="{URL}o/"/>
{GL}</head><body><main><nav class="bc" aria-label="Okruszki"><a href="../">Polski Atlas</a> › Opowieści</nav><h1>Opowieści</h1><p class="typ">{len(L)} opowieści o Polsce opowiedzianych mapami.</p><section><ul>{"".join(f'<li><a href="{i}.html">{e(s["t"])}</a>: {e(s["sub"])}</li>' for i, s in L)}</ul></section></main></body></html>
""")
# mapa strony: adresy gmin zostają, opowieści dochodzą
p = os.path.join(D, "sitemap.xml"); s = open(p, encoding="utf8").read(); s = re.sub(rf"<url><loc>{re.escape(URL)}o/[^<]*</loc></url>\n", "", s)
pisz(p, s.replace("</urlset>", "".join(f"<url><loc>{URL}o/{x}</loc></url>\n" for x in ["", *[i + ".html" for i in sorted(T)]]) + "</urlset>"))
print(len(T), "opowieści")
