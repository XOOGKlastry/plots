"""Strony opowieści dla podglądu linków i wyszukiwarek: docs/o/<id>.html, spis docs/o/index.html, obrazy docs/img/og/<id>.jpg. Po angielsku to samo w docs/en/o (słowniki docs/data/en).
Facebook i komunikatory nie uruchamiają JavaScriptu, więc tytuł i obraz muszą leżeć w zwykłym HTML. Link z numerem kroku (?krok=5) od razu otwiera ten krok na mapie.
Teksty: folder z plikami teksty_*.json (mapgen/nowe/trzydziestepierwsze/angielski/zbierz_opowiesci.js zbiera je z działającej aplikacji).
Użycie: python -X utf8 scripts/strony_opowiesci.py <folder z tekstami>"""
import glob, html, json, os, re, sys
from PIL import Image

KAT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(KAT, "docs"); URL = "https://xoogklastry.github.io/plots/"
T = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "teksty_*.json"))): T.update(json.load(open(f, encoding="utf8")))
e = lambda s: html.escape(s, quote=True)
SL = json.load(open(os.path.join(D, "data/en/ui.json"), encoding="utf8")); norm = lambda s: re.sub(r"[\s\u00a0\u202f]+", " ", s.replace("\u00ad", "")).strip()
def slownik(i):
    f = os.path.join(D, "data/en/o", i + ".json"); return {**SL, **(json.load(open(f, encoding="utf8")) if os.path.exists(f) else {})}
def tekst(h, S=None):
    m = re.search(r'<p class="op-t">(.*?)</p>', h, re.S); s = m[1] if m else ""
    if S is not None: k = norm(s.replace("&nbsp;", " ").replace("&amp;", "&")); s = S.get(k, s)
    s = re.sub(r"<br\s*/?>", " ", s); return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()
def pisz(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w", encoding="utf8", newline="\n").write(s)
def okladka(i):
    a, b = os.path.join(D, "img/opowiesci", i + ".webp"), os.path.join(D, "img/og", i + ".jpg")
    if not os.path.exists(a) or "--obrazy" not in sys.argv and os.path.exists(b) and os.path.getmtime(b) >= os.path.getmtime(a): return
    im = Image.open(a).convert("RGB"); w, h = im.size; c = round(w * 630 / 1200); y = (h - c) // 2; os.makedirs(os.path.dirname(b), exist_ok=True); im.crop((0, y, w, y + c)).resize((960, 504), Image.LANCZOS).save(b, quality=70, optimize=True, progressive=True)
GL = '<link rel="icon" href="{0}icons/icon.svg" type="image/svg+xml"/><link rel="stylesheet" href="{0}g/g.css"/>'
PL = {"j": "pl", "loc": "pl_PL", "d": "", "g": "../", "l": "", "og": "opowieść na mapie", "ok": "Okruszki", "op": "Opowieści", "otw": "Otwórz na mapie", "wsz": "Wszystkie opowieści", "gm": '<a href="../g/index.html">Gminy</a>', "dr": "English", "tyt": "Opowieści o Polsce na mapie", "ile": "{} opowieści o Polsce opowiedzianych mapami."}
EN = {"j": "en", "loc": "en_GB", "d": "en/", "g": "../../", "l": "lang=en&amp;", "og": "story on the map", "ok": "Breadcrumbs", "op": "Stories", "otw": "Open on the map", "wsz": "All stories", "gm": "", "dr": "Polski", "tyt": "Stories about Poland on the map", "ile": "{} stories about Poland told with maps."}
alt = lambda x: f'<link rel="alternate" hreflang="pl" href="{URL}o/{x}"/><link rel="alternate" hreflang="en" href="{URL}en/o/{x}"/>'
def strona(i, s, J=PL):
    okladka(i); o = os.path.exists(os.path.join(D, "img/og", i + ".jpg")); S = slownik(i) if J is EN else None; t = lambda x: S.get(norm(x), x) if S is not None else x
    K = [(t(q["t"]), tekst(q.get("h", ""), S)) for q in s["k"]]; tyt, sub = t(s["t"]), t(s["sub"]); g, l, inny = J["g"], J["l"], ("../../o/" if J is EN else "../en/o/") + i + ".html"
    opis = sub if sub.endswith((".", "!", "?")) else sub + "."
    return f"""<!DOCTYPE html>
<html lang="{J["j"]}"><head><meta charset="utf-8"/><script>(function(){{var k=new URLSearchParams(location.search).get("krok");if(k)location.replace("{g}?{l.replace("&amp;", "&")}opowiesc={i}&krok="+(+k||1));}})();</script><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/>
<title>{e(tyt)} | {J["og"]} | Polski Atlas</title><meta name="description" content="{e(opis)}"/><link rel="canonical" href="{URL}{J["d"]}o/{i}.html"/>{alt(i + ".html")}
<meta property="og:type" content="article"/><meta property="og:locale" content="{J["loc"]}"/><meta property="og:site_name" content="Polski Atlas"/><meta property="og:title" content="{e(tyt)}"/><meta property="og:description" content="{e(opis)}"/>{f'<meta property="og:image" content="{URL}img/og/{i}.jpg"/><meta property="og:image:width" content="960"/><meta property="og:image:height" content="504"/>' if o else f'<meta property="og:image" content="{URL}icons/icon-512.png"/>'}<meta name="twitter:card" content="summary_large_image"/>
{GL.format(g)}</head><body><main>
<nav class="bc" aria-label="{J["ok"]}"><a href="{g}{"?lang=en" if J is EN else ""}">Polski Atlas</a> › <a href="index.html">{J["op"]}</a></nav>
<h1>{e(tyt)}</h1><p class="typ">{e(opis)}</p><div class="cta"><a href="{g}?{l}opowiesc={i}&amp;krok=1">{J["otw"]}</a></div>
<section>{"".join(f'<h2><a href="{g}?{l}opowiesc={i}&amp;krok={n}">{e(a)}</a></h2>' + (f"<p>{e(x)}</p>" if x else "") for n, (a, x) in enumerate(K, 1))}</section>
<footer><a href="{g}{"?lang=en" if J is EN else ""}">polskiatlas.pl</a> · <a href="index.html">{J["wsz"]}</a>{" · " + J["gm"] if J["gm"] else ""} · <a href="{inny}" lang="{"pl" if J is EN else "en"}">{J["dr"]}</a></footer>
</main></body></html>
"""
def spis(J):
    L = sorted(((i, *(slownik(i).get(norm(s[k]), s[k]) if J is EN else s[k] for k in ("t", "sub"))) for i, s in T.items()), key=lambda q: q[1]); ile = J["ile"].format(len(L)); g = J["g"]
    pisz(os.path.join(D, J["d"], "o", "index.html"), f"""<!DOCTYPE html>
<html lang="{J["j"]}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/><title>{J["tyt"]} | Polski Atlas</title><meta name="description" content="{ile}"/><link rel="canonical" href="{URL}{J["d"]}o/"/>{alt("")}
{GL.format(g)}</head><body><main><nav class="bc" aria-label="{J["ok"]}"><a href="{g}{"?lang=en" if J is EN else ""}">Polski Atlas</a> › {J["op"]}</nav><h1>{J["op"]}</h1><p class="typ">{ile}</p><section><ul>{"".join(f'<li><a href="{i}.html">{e(t)}</a>: {e(b)}</li>' for i, t, b in L)}</ul></section><footer><a href="{"../../o/index.html" if J is EN else "../en/o/index.html"}" lang="{"pl" if J is EN else "en"}">{J["dr"]}</a></footer></main></body></html>
""")
for i, s in T.items():
    for J in (PL, EN): pisz(os.path.join(D, J["d"], "o", i + ".html"), strona(i, s, J))
spis(PL); spis(EN)
# mapa strony: adresy gmin zostają, opowieści dochodzą
p = os.path.join(D, "sitemap.xml"); s = open(p, encoding="utf8").read(); s = re.sub(rf"<url><loc>{re.escape(URL)}(?:en/)?o/[^<]*</loc></url>\n", "", s)
pisz(p, s.replace("</urlset>", "".join(f"<url><loc>{URL}{d}o/{x}</loc></url>\n" for d in ("", "en/") for x in ["", *[i + ".html" for i in sorted(T)]]) + "</urlset>"))
print(len(T), "opowieści")
