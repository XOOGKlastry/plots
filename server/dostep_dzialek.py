# -*- coding: utf-8 -*-
"""Dostęp do działek na kod ważny jeden dzień, działki gminne dla planerów, dane planera inwestycji potencjał gmin i miejsca pod mieszkania (foldery inwestycje, potencjal i mieszkania obok pliku z kodami, poza repozytorium).
Kody leżą poza repozytorium, w pliku kody-dzialek.json (tylko skróty SHA-256 z czasem wydania). Serwer nie przyjmie kodu starszego niż 24 godziny,
nawet gdyby w pliku stał późniejszy termin. Kod wymienia się na bilet podpisany kluczem serwera, ważny nie dłużej niż sam kod."""
import base64, collections, gzip, hashlib, hmac, json, os, re, secrets, threading, time
from pathlib import Path
from flask import Response, request

DOBA = 24 * 3600
FOLDER = Path(os.environ.get("PLOTS_KODY", str(Path.home() / "dzialki")))
KODY, SEKRET = FOLDER / "kody-dzialek.json", FOLDER / "kody-dzialek.sekret"
CHRONIONE = {"tile", "dzialka", "at_point", "gminne", "inwestycje", "potencjal", "mieszkania", "dzialki_nr"}  # nazwy funkcji w public_api.py i poniżej
INWEST = {"gminy", "polozenie", "przetargi", "wyniki", "tereny", "poprzem", "plany", "ue", "dotacje", "mieszkania", "gunb"}
PROB, OKNO, PROB_RAZEM = 10, 600, 200  # nieudane próby na jeden adres i razem, w ciągu 10 minut
MIASTA = {"146501": "1465", "106101": "1061", "126101": "1261", "306401": "3064", "026401": "0264"}  # działki tych miast mają kody dzielnic
_zamek, _proby, _kody, _czas = threading.Lock(), collections.defaultdict(collections.deque), {}, None


def skrot(kod):
    return hashlib.sha256(re.sub(r"[\s-]+", "", str(kod)).lower().encode("utf-8")).hexdigest()


def kody():
    """numer kodu → (skrót, koniec); czytane od nowa, gdy plik się zmieni"""
    global _kody, _czas
    try:
        m = KODY.stat().st_mtime_ns
        if m != _czas:
            _kody = {q["nr"]: (q["skrot"], min(int(q["do"]), int(q["od"]) + DOBA)) for q in json.loads(KODY.read_text(encoding="utf-8")) if int(q["od"]) <= time.time() + 60}
            _czas = m
    except (OSError, ValueError, KeyError, TypeError):
        _kody, _czas = {}, None
    return _kody


def _sekret():
    if not SEKRET.exists():
        FOLDER.mkdir(parents=True, exist_ok=True)
        SEKRET.write_bytes(secrets.token_bytes(32))
    return SEKRET.read_bytes()


def _podpis(t):
    return base64.urlsafe_b64encode(hmac.new(_sekret(), t.encode(), hashlib.sha256).digest()[:18]).decode()


def bilet(nr, koniec):
    t = f"{nr}.{koniec}"
    return f"{t}.{_podpis(t)}"


def wazny(b):
    m = re.fullmatch(r"([A-Z0-9]{4,12})\.(\d{10})\.([\w-]{24})", b or "")
    if not m or not hmac.compare_digest(_podpis(f"{m[1]}.{m[2]}"), m[3]):
        return False
    k = kody().get(m[1])
    return bool(k) and time.time() < min(int(m[2]), k[1])


def _json(d, status=200, pack=False):
    b = json.dumps(d, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    h = {"Cache-Control": "private, no-store"}
    if pack and "gzip" in (request.headers.get("Accept-Encoding") or ""):
        b = gzip.compress(b, 5)
        h |= {"Content-Encoding": "gzip", "Vary": "Accept-Encoding"}
    return Response(b, status=status, mimetype="application/json; charset=utf-8", headers=h)


# „a” to pole szerokiej części działki: drogi i wąskie paski odpadają. Grupa 4: gmina bez użytkowników wieczystych.
SQL = """WITH d AS MATERIALIZED (SELECT id_dzialki, numer_dzialki, nazwa_obrebu, geom FROM egib.dzialki{skad}
   WHERE {gdzie} AND grupa_rej ~ '^4(\\D|$)' AND ST_Area(geom) >= %(min)s),
 s AS (SELECT *, ST_Area(ST_Buffer(ST_Buffer(geom, -%(pas)s, 2), %(pas)s, 2)) a FROM d)
SELECT id_dzialki, numer_dzialki, nazwa_obrebu, round(a::numeric / 1e4, 2)::float8, ST_AsGeoJSON(ST_Transform(ST_SimplifyPreserveTopology(geom, 2), 4326), 6)
FROM s WHERE a >= %(min)s ORDER BY a DESC LIMIT 3000"""


_kartki = {}


def _karty(p):
    """dane i kontakty gmin, czytane ponownie dopiero po zmianie pliku"""
    m = p.stat().st_mtime_ns
    if _kartki.get("m") != m:
        _kartki.update(d=json.loads(p.read_text(encoding="utf-8")), m=m)
    return _kartki["d"]


def zakres(k):
    p = MIASTA.get(k[:6], k[:6])
    return p, p + "~"


def register(app, pool):
    @app.before_request
    def zamek_dzialek():
        if request.endpoint in CHRONIONE and request.method != "OPTIONS" and not wazny(request.args.get("t")):
            return _json({"error": "Działki otwiera kod ważny jeden dzień."}, 403)

    @app.post("/api/wejscie")
    def wejscie():
        kto, teraz = request.headers.get("CF-Connecting-IP") or request.remote_addr or "?", time.time()
        with _zamek:
            for k in (kto, ""):
                while _proby[k] and _proby[k][0] < teraz - OKNO:
                    _proby[k].popleft()
            if len(_proby[kto]) >= PROB or len(_proby[""]) >= PROB_RAZEM:
                return _json({"error": "Za dużo prób. Spróbuj za 10 minut."}, 429)
            s = skrot(request.get_data(cache=False, as_text=True)[:80])
            nr = next((n for n, (q, _) in kody().items() if hmac.compare_digest(q, s)), None)
            if nr is None or kody()[nr][1] <= teraz:
                _proby[kto].append(teraz)
                _proby[""].append(teraz)
                return _json({"error": "Ten kod już wygasł." if nr else "Ten kod jest nieprawidłowy albo już wygasł."}, 403)
        k = kody()[nr][1]
        return _json({"t": bilet(nr, k), "do": k})

    @app.get("/api/inwestycje/<nazwa>")
    @app.get("/api/inwestycje/<nazwa>/<gmina>")
    def inwestycje(nazwa, gmina=None):
        if nazwa not in INWEST or gmina is not None and (nazwa != "gunb" or not re.fullmatch(r"[0-9]{7}", gmina)):
            return _json({"error": "Nie ma takiego zbioru"}, 404)
        try:
            return _json(json.loads((FOLDER / "inwestycje" / (f"{nazwa}/{gmina}.json" if gmina else f"{nazwa}.json")).read_text(encoding="utf-8")), pack=True)
        except (OSError, ValueError):
            return _json({"error": "Zbiór jest teraz niedostępny"}, 503)

    @app.get("/api/potencjal")
    @app.get("/api/potencjal/<gmina>")
    def potencjal(gmina=None):
        """bez kodu gminy: lista policzonych gmin; z kodem: ograniczenia i miejsca w gminie razem z jej danymi i kontaktem"""
        if gmina is not None and not re.fullmatch(r"[0-9]{7}", gmina):
            return _json({"error": "Nie ma takiej gminy"}, 404)
        p = FOLDER / "potencjal"
        try:
            if gmina is None:
                return _json(json.loads((p / "_lista.json").read_text(encoding="utf-8")), pack=True)
            d = json.loads(gzip.decompress((p / f"{gmina}.json.gz").read_bytes()))
            d["dane"] = _karty(p / "_gminy.json").get(gmina)
            return _json(d, pack=True)
        except FileNotFoundError:
            return _json({"error": "Tej gminy jeszcze nie policzyliśmy"}, 404)
        except (OSError, ValueError):
            return _json({"error": "Dane są teraz niedostępne"}, 503)

    @app.get("/api/mieszkania")
    @app.get("/api/mieszkania/<gmina>")
    def mieszkania(gmina=None):
        """bez kodu gminy: lista policzonych gmin; z kodem: wolna ziemia i miejsca pod bloki i domy"""
        if gmina is not None and not re.fullmatch(r"[0-9]{7}", gmina):
            return _json({"error": "Nie ma takiej gminy"}, 404)
        p = FOLDER / "mieszkania"
        try:
            if gmina is None:
                return _json(json.loads((p / "_lista.json").read_text(encoding="utf-8")), pack=True)
            return _json(json.loads(gzip.decompress((p / f"{gmina}.json.gz").read_bytes())), pack=True)
        except FileNotFoundError:
            return _json({"error": "Tej gminy jeszcze nie policzyliśmy"}, 404)
        except (OSError, ValueError):
            return _json({"error": "Dane są teraz niedostępne"}, 503)

    @app.get("/api/dzialki-nr")
    def dzialki_nr():
        """?gmina=kod&nr=734/113,12 (najwyżej pięć numerów): działki o tym numerze w gminie, z obrębem, powierzchnią i granicą"""
        g, N = request.args.get("gmina", ""), [n for n in request.args.get("nr", "").split(",") if n]
        if not re.fullmatch(r"\d{7}", g) or not 1 <= len(N) <= 5 or any(not re.fullmatch(r"\d{1,6}(/\d{1,5})?", n) for n in N):
            return _json({"error": "Złe zapytanie"}, 400)
        od, do = zakres(g)
        with pool.connection() as c:
            r = c.execute("""SELECT id_dzialki, numer_dzialki, nazwa_obrebu, round(ST_Area(geom))::int, ST_X(p), ST_Y(p), ST_AsGeoJSON(ST_Transform(geom, 4326), 6)
                FROM egib.dzialki, LATERAL (SELECT ST_Transform(ST_PointOnSurface(geom), 4326) p) q
                WHERE teryt_powiatu = %s AND id_dzialki >= %s AND id_dzialki < %s AND numer_dzialki = ANY(%s) ORDER BY id_dzialki LIMIT 60""", (od[:4], od, do, N)).fetchall()
        return _json({"d": [[i, n, o, m, [round(x, 6), round(y, 6)], json.loads(s)] for i, n, o, m, x, y, s in r]}, pack=True)

    @app.get("/api/gminne")
    def gminne():
        """?gminy=kod,kod (najwyżej trzy) albo ?lon=&lat=&r=km (najwyżej 30): działki gminne, na których coś się zmieści"""
        a, out, stan = request.args, [], []
        try:
            G = [g for g in a.get("gminy", "").split(",") if g]
            if len(G) > 3 or any(not re.fullmatch(r"\d{7}", g) for g in G):
                raise ValueError
            lon, lat, r = (0, 0, 0) if G else (float(a["lon"]), float(a["lat"]), float(a["r"]))
            if not G and not (14 <= lon <= 24.3 and 48.9 <= lat <= 55 and 0 < r <= 30):
                raise ValueError
        except (KeyError, ValueError):
            return _json({"error": "Złe zapytanie"}, 400)
        with pool.connection() as c:
            if G:
                for g in G:
                    p = zakres(g)
                    n, z = c.execute("SELECT count(*), count(*) FILTER (WHERE grupa_rej ~ '^[0-9]') FROM egib.dzialki WHERE id_dzialki >= %s AND id_dzialki < %s", p).fetchone()
                    stan.append([g, n, z])
                    if z:
                        out += c.execute(SQL.format(skad="", gdzie="id_dzialki >= %(od)s AND id_dzialki < %(do)s"), {"od": p[0], "do": p[1], "min": 5000, "pas": 15}).fetchall()
            else:
                p = {"x": lon, "y": lat, "r": r * 1000, "min": 10000, "pas": 20}
                skad = ", (SELECT ST_Transform(ST_SetSRID(ST_MakePoint(%(x)s, %(y)s), 4326), 2180) p) o"
                out = c.execute(SQL.format(skad=skad, gdzie="geom && ST_Expand(p, %(r)s) AND ST_DWithin(geom, p, %(r)s)"), p).fetchall()
                # w których powiatach w kole znamy właścicieli: próbka z okolicy
                stan = [list(q) for q in c.execute("SELECT left(id_dzialki, 4) k, count(*), count(*) FILTER (WHERE grupa_rej ~ '^[0-9]') FROM (SELECT ST_Transform(ST_SetSRID(ST_MakePoint(%(x)s + dx * %(r)s / 72000, %(y)s + dy * %(r)s / 111200), 4326), 2180) q FROM generate_series(-0.8, 0.8, 0.2) dx, generate_series(-0.8, 0.8, 0.2) dy WHERE dx * dx + dy * dy <= 0.9) s, LATERAL (SELECT id_dzialki, grupa_rej FROM egib.dzialki WHERE geom && q LIMIT 3) d GROUP BY 1", p).fetchall()]
        return _json({"stan": stan, "d": [[i, n, o, h, json.loads(g)] for i, n, o, h, g in out]}, pack=True)
