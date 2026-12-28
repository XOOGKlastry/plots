"""Synchronizuj indeksy opowieści, sitemap.xml i robots.txt z istniejącymi stronami.

Domyślnie pracuje na docs/ i aktualnym publicznym adresie GitHub Pages.
Po przygotowaniu wydania pod własną domenę wskaż jego katalog (--docs) i
adres (--base lub POLSKI_ATLAS_PUBLIC_BASE). Kanoniczne URL muszą już
odpowiadać temu adresowi — ten skrypt nie zgaduje domeny ani nie przenosi
publikacji. --check nie zapisuje plików i zgłasza nieaktualny katalog.
"""
import argparse
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.sax.saxutils import escape

DEFAULT_ROOT = Path(__file__).resolve().parents[1] / "docs"
DEFAULT_BASE = "https://xoogklastry.github.io/plots/"
STORY_ID = re.compile(r"[a-z0-9_-]+\Z")
TERYT = re.compile(r"[0-9]{7}\Z")
LANGS = {
    "pl": {"path": "o/", "up": "../", "home": "../", "name": "Opowieści", "aria": "Okruszki",
           "heading": "Opowieści o Polsce na mapie", "summary": "{} opowieści o Polsce opowiedzianych mapami.",
           "other": "../en/o/index.html", "otherlang": "en", "othername": "English"},
    "en": {"path": "en/o/", "up": "../../", "home": "../../?lang=en", "name": "Stories", "aria": "Breadcrumbs",
           "heading": "Stories about Poland on the map", "summary": "{} stories about Poland told with maps.",
           "other": "../../o/index.html", "otherlang": "pl", "othername": "Polski"},
}
e = lambda s: html.escape(str(s), quote=True)


def public_base(value=None):
    raw = value or os.environ.get("POLSKI_ATLAS_PUBLIC_BASE") or DEFAULT_BASE
    parsed = urlsplit(raw)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
            or parsed.query or parsed.fragment or re.search(r"[^a-zA-Z0-9._:/-]", raw)
            or any(t in (".", "..") for t in parsed.path.split("/")) or "//" in parsed.path):
        raise ValueError("Adres publiczny musi być bezpiecznym https://host/ lub https://host/sciezka/")
    return raw.rstrip("/") + "/"


class Head(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.canon = []
        self.meta = {}
        self.lang = ""
        self.in_head = True

    def handle_starttag(self, name, attrs):
        if not self.in_head:
            return
        a = dict(attrs)
        if name == "html":
            self.lang = (a.get("lang") or "").lower()
        elif name == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canon.append(a.get("href"))
        elif name == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            self.meta[key] = a.get("content") or ""

    def handle_endtag(self, name):
        if name == "head":
            self.in_head = False


def path_for(url_path):
    return url_path + "index.html" if not url_path or url_path.endswith("/") else url_path


def read_head(root, base, rel, lang=None):
    path = root / path_for(rel)
    if not path.is_file():
        raise ValueError(f"{path_for(rel)}: brak istniejącej strony")
    # Nie indeksuj przekierowań, uszkodzonych lub oznaczonych noindex plików.
    raw = path.read_text(encoding="utf-8")
    head = Head()
    head.feed(raw.split("</head>", 1)[0] + "</head>")
    head.close()
    if head.canon != [base + rel]:
        raise ValueError(f"{path_for(rel)}: canonical {head.canon!r} nie odpowiada {base + rel}")
    excluded = {"noindex", "none"}
    for m in ("robots", "googlebot", "bingbot"):
        if excluded.intersection(re.split(r"[,\s]+", head.meta.get(m, "").lower())):
            raise ValueError(f"{path_for(rel)}: oznaczona noindex")
    if lang and head.lang != lang:
        raise ValueError(f"{path_for(rel)}: oczekiwano języka {lang!r}, znaleziono {head.lang!r}")
    return head, raw


def registered(root):
    gminy = json.loads((root / "data/gminy.json").read_text(encoding="utf-8"))["gminy"]
    raw = json.loads((root / "data/opowiesci-tytuly.json").read_text(encoding="utf-8"))
    gminy = [g["k"] for g in gminy]
    stories = sorted(raw)
    if len(set(gminy)) != len(gminy) or any(not TERYT.fullmatch(k) for k in gminy):
        raise ValueError("Nieprawidłowe lub powtórzone TERYT w danych gmin")
    if any(not STORY_ID.fullmatch(s) for s in stories):
        raise ValueError("Nieprawidłowy identyfikator opowieści")
    return gminy, stories


def story_index(base, lang, entries):
    J = LANGS[lang]
    count = J["summary"].format(len(entries))
    alt = f'<link rel="alternate" hreflang="pl" href="{base}o/"/><link rel="alternate" hreflang="en" href="{base}en/o/"/>'
    rows = "".join(f'<li><a href="{e(i)}.html">{e(title)}</a>: {e(summary)}</li>'
                   for i, title, summary in sorted(entries, key=lambda x: (x[1], x[0])))
    gm = ' · <a href="../g/">Gminy</a>' if lang == "pl" else ""
    return f"""<!DOCTYPE html>
<html lang="{lang}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="color-scheme" content="light"/><title>{J["heading"]} | Polski Atlas</title><meta name="description" content="{e(count)}"/><link rel="canonical" href="{base}{J["path"]}"/>{alt}
<link rel="icon" href="{J["up"]}icons/icon.svg" type="image/svg+xml"/><link rel="stylesheet" href="{J["up"]}g/g.css"/></head><body><main><nav class="bc" aria-label="{J["aria"]}"><a href="{J["home"]}">Polski Atlas</a> › {J["name"]}</nav><h1>{J["name"]}</h1><p class="typ">{e(count)}</p><section><ul>{rows}</ul></section><footer><a href="{J["home"]}">Polski Atlas</a>{gm} · <a href="{J["other"]}" lang="{J["otherlang"]}">{J["othername"]}</a></footer></main></body></html>
"""


def output(root=DEFAULT_ROOT, base=None):
    root, base = Path(root), public_base(base)
    gminy, stories = registered(root)
    paths = ["", "g/", "dostepnosc.html"]
    for p in paths:
        read_head(root, base, p, "pl")
    for k in gminy:
        rel = f"g/{k}.html"
        _, raw = read_head(root, base, rel, "pl")
        if f"?gmina={k}" not in raw or "<h1>" not in raw:
            raise ValueError(f"{rel}: nieprawidłowa strona gminy lub link do mapy")
        paths.append(rel)
    result = {}
    for lang, J in LANGS.items():
        paths.append(J["path"])
        entries = []
        for i in stories:
            rel = f'{J["path"]}{i}.html'
            head, raw = read_head(root, base, rel, lang)
            title, desc = head.meta.get("og:title", ""), head.meta.get("description", "")
            # Strona ma rzeczywistą treść i wejście do właściwej opowieści;
            # nie generujemy pustych stron z samym tytułem katalogowym.
            if not title.strip() or not desc.strip() or f"opowiesc={i}" not in raw or "<h2>" not in raw:
                raise ValueError(f"{rel}: brak treści lub wejścia do opowieści")
            entries.append((i, title, desc))
            paths.append(rel)
        result[J["path"] + "index.html"] = story_index(base, lang, entries)
    if len(paths) != len(set(paths)):
        raise ValueError("Powtórzone adresy kanoniczne")
    result["sitemap.xml"] = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                             + "".join(f"<url><loc>{escape(base + p)}</loc></url>\n" for p in paths)
                             + "</urlset>\n")
    result["robots.txt"] = f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n"
    return result, len(paths)


def rebuild(root=DEFAULT_ROOT, base=None, check=False):
    root = Path(root)
    # Najpierw pełna walidacja; nie zostawiaj częściowo zaktualizowanego katalogu.
    result, count = output(root, base)
    stale = []
    for rel, text in result.items():
        dest = root / rel
        if not dest.is_file() or dest.read_bytes() != text.encode("utf-8"):
            stale.append(rel)
    if check and stale:
        raise ValueError("Niezgodne pliki SEO: " + ", ".join(stale))
    if not check:
        for rel in stale:
            dest = root / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(result[rel], encoding="utf-8", newline="\n")
    return count, stale


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--docs", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--base", help="Adres publiczny, domyślnie bieżący GitHub Pages")
    parser.add_argument("--check", action="store_true", help="Tylko sprawdź, nic nie zapisuj")
    args = parser.parse_args()
    try:
        count, stale = rebuild(args.docs, args.base, args.check)
    except (ValueError, OSError) as exc:
        parser.exit(1, f"SEO: {exc}\n")
    print(f"SEO: {count} adresów, zmienione pliki: {', '.join(stale) or 'brak'}")
