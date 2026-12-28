"""Uruchom samodzielnie: python -m unittest discover -s tests -p seo_catalog_test.py"""
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from seo_catalog import DEFAULT_BASE, output, public_base, rebuild


class SeoCatalogTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.base = "https://www.example.org/atlas/"
        (self.root / "data").mkdir()
        (self.root / "data/gminy.json").write_text(json.dumps({"gminy": [{"k": "2477011"}]}))
        (self.root / "data/opowiesci-tytuly.json").write_text(json.dumps({"old": "Stara", "new": "Nowa"}))
        for p in ("", "g/", "dostepnosc.html"):
            self.page(p)
        self.page("g/2477011.html", body='<h1>Tychy</h1><a href="../?gmina=2477011">Mapa</a>')
        for lang, d in (("pl", "o/"), ("en", "en/o/")):
            for i in ("old", "new"):
                self.page(d + i + ".html", lang,
                          body=f'<h2>Treść</h2><a href="../?opowiesc={i}&amp;krok=1">Mapa</a>',
                          meta='<meta property="og:title" content="A &amp; B"><meta name="description" content="Opis &lt;a&gt;">')
        # Niepublikowane lub osierocone strony nie mogą zostać przypadkowo dodane.
        self.page("o/hidden.html", meta='<meta name="robots" content="noindex">')
        self.page("opinie.html")

    def tearDown(self):
        self.temp.cleanup()

    def page(self, rel, lang="pl", body="", meta="", canonical=None):
        p = self.root / (rel + "index.html" if not rel or rel.endswith("/") else rel)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(f'<html lang="{lang}"><head><link rel="canonical" href="{canonical or self.base + rel}">{meta}</head><body>{body}</body></html>', encoding="utf-8")

    def test_partial_regeneration_preserves_entire_catalog_and_is_idempotent(self):
        count, stale = rebuild(self.root, self.base)
        self.assertEqual(count, 10)
        self.assertEqual(len(stale), 4)
        self.assertEqual(rebuild(self.root, self.base, check=True), (10, []))
        # Symuluj starego generatora, który po regeneracji gmin pozostawił samą gminę.
        (self.root / "sitemap.xml").write_text("stary")
        (self.root / "o/index.html").write_text('<li><a href="new.html">Nowa</a></li>')
        with self.assertRaisesRegex(ValueError, "Niezgodne"):
            rebuild(self.root, self.base, check=True)
        rebuild(self.root, self.base)
        result = (self.root / "sitemap.xml").read_text()
        self.assertIn(self.base + "o/old.html", result)
        self.assertIn(self.base + "en/o/old.html", result)
        self.assertNotIn("hidden.html", result)
        self.assertNotIn("opinie.html", result)
        self.assertIn("A &amp; B", (self.root / "o/index.html").read_text())
        self.assertIn("Opis &lt;a&gt;", (self.root / "en/o/index.html").read_text())

    def test_base_canonical_inconsistency_prevents_writes(self):
        for bad in ("http://example.org", "https://a@b", "https://a?x", "https://a/../x", "https://a//x"):
            with self.assertRaises(ValueError):
                public_base(bad)
        self.assertEqual(public_base("https://atlas.example"), "https://atlas.example/")
        self.assertEqual(public_base(DEFAULT_BASE), DEFAULT_BASE)
        rebuild(self.root, self.base)
        before = (self.root / "sitemap.xml").read_bytes()
        self.page("o/new.html", canonical=DEFAULT_BASE + "o/new.html")
        with self.assertRaisesRegex(ValueError, "canonical"):
            rebuild(self.root, self.base)
        self.assertEqual((self.root / "sitemap.xml").read_bytes(), before)

    def test_missing_or_unpublished_story_fails_audit(self):
        (self.root / "en/o/new.html").unlink()
        with self.assertRaisesRegex(ValueError, "brak istniejącej"):
            output(self.root, self.base)
        self.page("en/o/new.html", "en", meta='<meta name="robots" content="noindex">')
        with self.assertRaisesRegex(ValueError, "noindex"):
            output(self.root, self.base)


if __name__ == "__main__":
    unittest.main()
