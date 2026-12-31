"""python -X utf8 tests/test_dostep_dzialek.py (potrzebny flask)"""
import hashlib, json, os, sys, tempfile, time, unittest
from pathlib import Path
F = Path(tempfile.mkdtemp()); os.environ["PLOTS_KODY"] = str(F)
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
from flask import Flask
import dostep_dzialek as D

app = Flask(__name__); D.register(app, None)
@app.get("/api/dzialka")
def dzialka(): return "ok"
@app.get("/inne")
def inne(): return "ok"

def zapisz(*k):
    (F / "kody-dzialek.json").write_text(json.dumps([{"nr": n, "skrot": hashlib.sha256(s.encode()).hexdigest(), "od": int(od), "do": int(do)} for n, s, od, do in k]), encoding="utf-8"); D._czas = None

class T(unittest.TestCase):
    def setUp(self): D._proby.clear(); self.k = app.test_client(); self.t = time.time()
    def wejdz(self, kod): return self.k.post("/api/wejscie", data=kod.encode())
    def test_bez_kodu(self):
        self.assertEqual(self.k.get("/api/dzialka").status_code, 403); self.assertEqual(self.k.get("/inne").status_code, 200); self.assertEqual(self.k.get("/api/dzialka?t=ABCD.1999999999." + "a" * 24).status_code, 403)
    def test_kod_i_bilet(self):
        zapisz(("ABCD", "abcdefgh", self.t, self.t + 86400)); r = self.wejdz(" ABCD-efgh "); self.assertEqual(r.status_code, 200); t = r.json["t"]
        self.assertEqual(self.k.get("/api/dzialka?t=" + t).status_code, 200); self.assertEqual(self.k.get("/api/dzialka?t=" + t[:-1] + ("a" if t[-1] != "a" else "b")).status_code, 403)
        n, k, p = t.split("."); self.assertEqual(self.k.get(f"/api/dzialka?t={n}.{int(k) + 999}.{p}").status_code, 403)
        zapisz(); self.assertEqual(self.k.get("/api/dzialka?t=" + t).status_code, 403)  # kod usunięty z pliku
    def test_inwestycje(self):
        (F / "inwestycje").mkdir(exist_ok=True); (F / "inwestycje" / "ue.json").write_text('{"d":[1]}', encoding="utf-8")
        self.assertEqual(self.k.get("/api/inwestycje/ue").status_code, 403); zapisz(("ABCD", "abcdefgh", self.t, self.t + 86400)); t = self.wejdz("abcdefgh").json["t"]
        r = self.k.get("/api/inwestycje/ue?t=" + t); self.assertEqual((r.status_code, r.json, r.headers["Cache-Control"]), (200, {"d": [1]}, "private, no-store"))
        self.assertEqual(self.k.get("/api/inwestycje/kody-dzialek?t=" + t).status_code, 404); self.assertEqual(self.k.get("/api/inwestycje/..%2Fkody-dzialek?t=" + t).status_code, 404); self.assertEqual(self.k.get("/api/inwestycje/plany?t=" + t).status_code, 503)
        (F / "inwestycje" / "gunb").mkdir(exist_ok=True); (F / "inwestycje" / "gunb" / "2477011.json").write_text('{"d":[]}', encoding="utf-8")
        self.assertEqual([self.k.get(f"/api/inwestycje/{a}?t={t}").status_code for a in ("gunb/2477011", "gunb/9999999", "gunb/abc", "ue/2477011")], [200, 503, 404, 404]); self.assertEqual(self.k.get("/api/inwestycje/gunb/2477011").status_code, 403)
        import gzip
        (F / "potencjal").mkdir(exist_ok=True); (F / "potencjal" / "_gminy.json").write_text('{"2477011":{"n":"Tychy"}}', encoding="utf-8"); (F / "potencjal" / "2477011.json.gz").write_bytes(gzip.compress(b'{"k":"2477011"}'))
        self.assertEqual([self.k.get(f"/api/potencjal/{a}?t={t}").status_code for a in ("2477011", "9999999", "abc")], [200, 404, 404]); self.assertEqual(self.k.get("/api/potencjal/2477011").status_code, 403); self.assertEqual(self.k.get("/api/potencjal").status_code, 403)
        self.assertEqual(self.k.get("/api/potencjal/2477011?t=" + t).get_json()["dane"]["n"], "Tychy")
        (F / "mieszkania").mkdir(exist_ok=True); (F / "mieszkania" / "_lista.json").write_text('{"2477011":["Tychy",1,2,3]}', encoding="utf-8"); (F / "mieszkania" / "2477011.json.gz").write_bytes(gzip.compress(b'{"k":"2477011"}'))
        self.assertEqual([self.k.get(f"/api/mieszkania{a}?t={t}").status_code for a in ("", "/2477011", "/9999999", "/abc")], [200, 200, 404, 404]); self.assertEqual([self.k.get("/api/mieszkania" + a).status_code for a in ("", "/2477011")], [403, 403])
        zapisz(); self.assertEqual(self.k.get("/api/inwestycje/ue?t=" + t).status_code, 403)
    def test_nigdy_dluzej_niz_doba(self):
        zapisz(("ABCD", "abcdefgh", self.t - 86401, self.t + 9e6)); self.assertEqual(self.wejdz("abcdefgh").status_code, 403)
        zapisz(("ABCD", "abcdefgh", self.t - 3600, self.t + 9e6)); self.assertLessEqual(self.wejdz("abcdefgh").json["do"], self.t + 82801)
        zapisz(("ABCD", "abcdefgh", self.t + 5000, self.t + 9e6)); self.assertEqual(self.wejdz("abcdefgh").status_code, 403)
    def test_zgadywanie(self):
        zapisz(("ABCD", "abcdefgh", self.t, self.t + 86400)); self.assertEqual({self.wejdz("x%d" % i).status_code for i in range(10)}, {403}); self.assertEqual(self.wejdz("abcdefgh").status_code, 429)
    def test_zakresy(self): self.assertEqual(D.zakres("1465011")[0], "1465"); self.assertEqual(D.zakres("1205092")[0], "120509")
unittest.main()
