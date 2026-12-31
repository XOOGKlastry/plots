# -*- coding: utf-8 -*-
"""Publiczny serwer MVT/API + frontend docs/. Dane: gisss.egib.dzialki.
Start: start.bat
Mapa: http://127.0.0.1:5001/
"""
import atexit
import logging
import json, os, threading, contextlib, re
from pathlib import Path
from dotenv import load_dotenv
import psycopg
import concurrent.futures as _TP
from flask import Flask, Response, request, abort
from posthog import Posthog
from posthog.integrations.flask import PosthogFlaskIntegration

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

DSN = os.environ.get("PLOTS_DSN", "postgresql://postgres@localhost/gisss")
MINZ = int(os.environ.get("PLOTS_MINZ", "13"))
PORT = int(os.environ.get("PLOTS_PORT", "5001"))
_SEM = threading.BoundedSemaphore(int(os.environ.get("PLOTS_CONCURRENCY", "10")))
GRUPY = json.loads("""{
    "1": "Skarb Pa\u0144stwa (bez u\u017cytkownik\u00f3w wieczystych)",
    "2": "Skarb Pa\u0144stwa (ze zbiegiem u\u017cytkownik\u00f3w wieczystych)",
    "3": "Jednoosobowe sp\u00f3\u0142ki Skarbu Pa\u0144stwa, przedsi\u0119biorstwa pa\u0144stwowe i pa\u0144stwowe osoby prawne",
    "4": "Gminy i zwi\u0105zki mi\u0119dzygminne lub metropolitalne (bez u\u017cytkownik\u00f3w wieczystych)",
    "5": "Gminy i zwi\u0105zki mi\u0119dzygminne lub metropolitalne (ze zbiegiem u\u017cytkownik\u00f3w wieczystych)",
    "6": "Jednoosobowe sp\u00f3\u0142ki jednostek samorz\u0105du terytorialnego oraz inne osoby prawne samorz\u0105du",
    "7": "Osoby fizyczne",
    "8": "Sp\u00f3\u0142dzielnie",
    "9": "Ko\u015bcio\u0142y i zwi\u0105zki wyznaniowe",
    "10": "Wsp\u00f3lnoty gruntowe",
    "11": "Powiaty i zwi\u0105zki powiat\u00f3w (bez u\u017cytkownik\u00f3w wieczystych)",
    "12": "Powiaty i zwi\u0105zki powiat\u00f3w (ze zbiegiem u\u017cytkownik\u00f3w wieczystych)",
    "13": "Wojew\u00f3dztwa (bez u\u017cytkownik\u00f3w wieczystych)",
    "14": "Wojew\u00f3dztwa (ze zbiegiem u\u017cytkownik\u00f3w wieczystych)",
    "15": "Sp\u00f3\u0142ki prawa handlowego",
    "16": "Inne podmioty niewymienione w grupach 1\u201315"
}""")

TILE_SQL = """
WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e)
SELECT ST_AsMVT(q, 'dzialki', 4096, 'g') FROM (
  SELECT d.id_dzialki, d.numer_dzialki, d.obreb, d.nazwa_obrebu, d.pole_ewid,
         d.grupa_rej, d.klasouzytki, d.data_zrodla,
         ST_Area(d.geom)::float8 AS powierzchnia_geom_m2,
         CASE WHEN d.grupa_rej ~ '^[0-9]{1,2}' THEN (regexp_match(d.grupa_rej, '^[0-9]{1,2}'))[1] ELSE 'brak' END AS g1,
         ST_AsMVTGeom(ST_Transform(d.geom,3857), b.e, 4096, 64, true) g
  FROM egib.dzialki d, b
  WHERE d.geom && ST_Transform(b.e, 2180)
) q WHERE g IS NOT NULL
"""

app = Flask(__name__)
_DOCS = Path(__file__).resolve().parent.parent / "docs"

posthog_client = None
posthog_log_logger = logging.getLogger("plots.posthog")
posthog_log_logger.propagate = False
posthog_project_token = os.environ.get("POSTHOG_PROJECT_TOKEN")
posthog_host = os.environ.get("POSTHOG_HOST")
if posthog_project_token and posthog_host:
    posthog_client = Posthog(
        project_api_key=posthog_project_token,
        host=posthog_host,
        enable_exception_autocapture=True,
    )
    PosthogFlaskIntegration(app, client=posthog_client, capture_exceptions=True)
    atexit.register(posthog_client.shutdown)
    try:
        from opentelemetry.exporter.otlp.proto.http._log_exporter import OTLPLogExporter
        from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
        from opentelemetry.sdk._logs.export import BatchLogRecordProcessor

        posthog_log_provider = LoggerProvider()
        posthog_log_exporter = OTLPLogExporter(
            endpoint=f"{posthog_host.rstrip('/')}/i/v1/logs",
            headers={"Authorization": f"Bearer {posthog_project_token}"},
        )
        posthog_log_provider.add_log_record_processor(
            BatchLogRecordProcessor(posthog_log_exporter)
        )
        posthog_log_logger.addHandler(LoggingHandler(logger_provider=posthog_log_provider))
        posthog_log_logger.setLevel(logging.INFO)
        atexit.register(posthog_log_provider.shutdown)
        posthog_log_logger.info("PostHog log capture configured", extra={"component": "log_export"})
    except ImportError:
        app.logger.warning("PostHog log capture is unavailable until OpenTelemetry packages are installed")
    except Exception:
        app.logger.warning("PostHog log capture could not be configured; the API will continue serving")
elif os.environ.get("FLASK_ENV") != "production":
    if not posthog_project_token:
        app.logger.warning(
            "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, "
            "this causes events to be silently missed. This error stops appearing once "
            "POSTHOG_PROJECT_TOKEN is configured"
        )
    if not posthog_host:
        app.logger.warning(
            "POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes "
            "events to be silently missed. This error stops appearing once POSTHOG_HOST is configured"
        )


def _capture_event(event: str) -> None:
    """Queue a personless public-API event without affecting the response."""
    if posthog_client is None:
        return
    try:
        posthog_client.capture(event)
    except Exception:
        pass


class Pool:
    @contextlib.contextmanager
    def connection(self):
        with _SEM, psycopg.connect(DSN, autocommit=True, options="-c statement_timeout=20000") as c:
            yield c
POOL = Pool()

import sys as _sys
_sys.path.insert(0, str(Path(__file__).resolve().parent))
import wms as _wms  # OGC WMS 1.3.0 at /wms (layers with open licences only)
_wms.register(app, POOL)
import dostep_dzialek as _dostep  # działki tylko na kod ważny jeden dzień
_dostep.register(app, POOL)

@app.after_request
def after(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return resp

@app.route("/tiles/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile(z, x, y):
    if request.method == "OPTIONS":
        return Response(status=204)
    if z < MINZ or z > 22:
        return Response(b"", mimetype="application/x-protobuf")
    with POOL.connection() as c:
        b = c.execute(TILE_SQL, {"z": z, "x": x, "y": y}).fetchone()[0]
    return Response(bytes(b or b""), mimetype="application/x-protobuf",
                    headers={"Cache-Control": "private, max-age=300"})

def enrich(d):
    area = d.get("powierzchnia_geom_m2")
    if area is not None:
        d["powierzchnia_geom_ha"] = area / 10000
        d["powierzchnia_zrodlo"] = "Geometria EGiB, EPSG:2180"
    g = d.get("grupa_rej") or ""
    nums = re.findall(r"[0-9]{1,2}", g)
    labels = ["Grupa %s: %s" % (n, GRUPY[n]) for n in nums if n in GRUPY]
    d["grupa_opis"] = "; ".join(labels) if labels else (None if not g else "Grupa %s" % g)
    d["grupy"] = [{"nr": n, "opis": GRUPY[n]} for n in nums if n in GRUPY]
    return d

@app.get("/api/grupy")
def grupy():
    return Response(json.dumps({"zrodlo": "rozporzadzenie EGiB §14", "grupy": GRUPY}, ensure_ascii=False),
                    mimetype="application/json; charset=utf-8")

@app.get("/api/dzialka")
def dzialka():
    i = request.args.get("id", "").strip()
    if not i:
        abort(400)
    with POOL.connection() as c:
        r = c.execute("""SELECT id_dzialki, numer_dzialki, obreb, nazwa_obrebu, pole_ewid, grupa_rej, klasouzytki, data_zrodla,
            ST_XMin(e), ST_YMin(e), ST_XMax(e), ST_YMax(e),
            ST_Area(geom)::float8
            FROM egib.dzialki, LATERAL (SELECT ST_Transform(geom,4326)::box2d e) x
            WHERE id_dzialki=%s""", (i,)).fetchone()
    if not r:
        abort(404)
    k = ["id_dzialki","numer_dzialki","obreb","nazwa_obrebu","pole_ewid","grupa_rej","klasouzytki","data_zrodla"]
    d = dict(zip(k, r[:8])); d["bbox"] = [[r[8], r[9]], [r[10], r[11]]]
    d["powierzchnia_geom_m2"] = r[12]
    _capture_event("parcel_lookup_completed")
    posthog_log_logger.info("Parcel lookup completed", extra={"operation": "parcel_lookup"})
    return Response(json.dumps(enrich(d), default=str, ensure_ascii=False), mimetype="application/json; charset=utf-8")

@app.get("/api/at")
def at_point():
    try:
        lon = float(request.args["lon"]); lat = float(request.args["lat"])
    except (KeyError, ValueError):
        abort(400)
    with POOL.connection() as c:
        r = c.execute("""SELECT id_dzialki, numer_dzialki, obreb, nazwa_obrebu, pole_ewid, grupa_rej, klasouzytki, data_zrodla,
            ST_XMin(e), ST_YMin(e), ST_XMax(e), ST_YMax(e),
            ST_Area(geom)::float8
            FROM egib.dzialki, LATERAL (SELECT ST_Transform(geom,4326)::box2d e) x
            WHERE ST_Intersects(geom, ST_Transform(ST_SetSRID(ST_MakePoint(%s,%s),4326),2180))
            ORDER BY ST_Area(geom) ASC LIMIT 1""", (lon, lat)).fetchone()
    if not r:
        abort(404)
    k = ["id_dzialki","numer_dzialki","obreb","nazwa_obrebu","pole_ewid","grupa_rej","klasouzytki","data_zrodla"]
    d = dict(zip(k, r[:8])); d["bbox"] = [[r[8], r[9]], [r[10], r[11]]]
    d["powierzchnia_geom_m2"] = r[12]
    _capture_event("parcel_at_point_resolved")
    return Response(json.dumps(enrich(d), default=str, ensure_ascii=False), mimetype="application/json; charset=utf-8")


# ---------------- Punkty adresowe (administracja."punktyAdresowe") ----------------
# Introspekcja przy pierwszym uzyciu (DB moze nie byc gotowa przy starcie).
from psycopg import sql as _sql
ADR_SCHEMA = os.environ.get("PLOTS_ADR_SCHEMA", "administracja")
ADR_TABLE = os.environ.get("PLOTS_ADR_TABLE", "punktyAdresowe")
ADR_MINZ = int(os.environ.get("PLOTS_ADR_MINZ", "16"))
_ADR = {"meta": None, "err": None}
_ADR_LOCK = threading.Lock()
_ADR_CANDS = {
    "numer": ["numerporz", "numer", "numerporzadkowy", "numer_porzadkowy", "nr", "numer_adr", "pa_numer", "numerdomu", "numer_domu"],
    "ulica": ["nazwaulc", "ulica", "nazwaulicy", "nazwa_ulicy", "ul_nazwa", "ulica_nazwa", "nazwaglownaczesc", "ul"],
    "miejscowosc": ["nazwamsc", "miejscowosc", "nazwamiejscowosci", "nazwa_miejscowosci", "msc", "miejscowosc_nazwa", "simc_nazwa"],
    "kod": ["kodpoczt", "kodpocztowy", "kod_pocztowy", "kod", "pna"],
    "gmina": ["nazwagmi", "gmina", "nazwagminy", "gmina_nazwa"],
}

def _norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())

def _adr_meta():
    if _ADR["meta"] is not None:
        return _ADR["meta"]
    with _ADR_LOCK:
        if _ADR["meta"] is not None:
            return _ADR["meta"]
        with POOL.connection() as c:
            cols = c.execute("""SELECT column_name, udt_name FROM information_schema.columns
                WHERE table_schema=%s AND table_name=%s ORDER BY ordinal_position""",
                (ADR_SCHEMA, ADR_TABLE)).fetchall()
            if not cols:
                raise RuntimeError("Brak tabeli %s.%s" % (ADR_SCHEMA, ADR_TABLE))
            g = c.execute("""SELECT f_geometry_column, srid FROM geometry_columns
                WHERE f_table_schema=%s AND f_table_name=%s LIMIT 1""", (ADR_SCHEMA, ADR_TABLE)).fetchone()
            if g:
                gcol, srid = g[0], int(g[1] or 0)
            else:
                gc = [n for n, u in cols if u == "geometry"]
                if not gc:
                    raise RuntimeError("Brak kolumny geometry w %s.%s" % (ADR_SCHEMA, ADR_TABLE))
                gcol, srid = gc[0], 0
            if not srid:
                try:
                    srid = int(c.execute("SELECT Find_SRID(%s,%s,%s)", (ADR_SCHEMA, ADR_TABLE, gcol)).fetchone()[0] or 0)
                except Exception:
                    srid = 0
            if not srid:
                r = c.execute(_sql.SQL("SELECT ST_SRID({g}) FROM {t} WHERE {g} IS NOT NULL LIMIT 1").format(
                    g=_sql.Identifier(gcol), t=_sql.Identifier(ADR_SCHEMA, ADR_TABLE))).fetchone()
                srid = int(r[0]) if r and r[0] else 2180
        names = [n for n, u in cols if n != gcol and u not in ("geometry", "geography", "bytea")]
        by_norm = {_norm(n): n for n in names}
        mapped = {}
        for key, cands in _ADR_CANDS.items():
            for cnd in cands:
                if cnd in by_norm:
                    mapped[key] = by_norm[cnd]; break
        meta = {"geom": gcol, "srid": srid, "cols": names, "map": mapped}
        _ADR["meta"] = meta
        print("punktyAdresowe:", meta)
        return meta

def _adr_select_list(meta):
    parts = []
    used = set()
    for key, col in meta["map"].items():
        parts.append(_sql.SQL("{c}::text AS {a}").format(c=_sql.Identifier(col), a=_sql.Identifier(key)))
        used.add(key)
    for col in meta["cols"]:
        alias = col if col not in used else col + "_src"
        parts.append(_sql.SQL("{c}::text AS {a}").format(c=_sql.Identifier(col), a=_sql.Identifier(alias)))
        used.add(alias)
    return _sql.SQL(", ").join(parts) if parts else _sql.SQL("NULL::text AS numer")

def _adr_geom(meta, to):
    g = _sql.Identifier(meta["geom"])
    if meta["srid"] == to:
        return g
    return _sql.SQL("ST_Transform({g}, {s})").format(g=g, s=_sql.Literal(to))

@app.route("/tiles/adresy/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_adresy(z, x, y):
    if request.method == "OPTIONS":
        return Response(status=204)
    if z < ADR_MINZ or z > 22:
        return Response(b"", mimetype="application/x-protobuf")
    try:
        meta = _adr_meta()
    except Exception as e:
        _ADR["err"] = str(e)
        return Response(b"", mimetype="application/x-protobuf", headers={"X-Adresy-Error": str(e)[:200]})
    q = _sql.SQL("""WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e)
        SELECT ST_AsMVT(q, 'adresy', 4096, 'g') FROM (
          SELECT {sel}, ST_AsMVTGeom({g3857}, b.e, 4096, 16, true) g
          FROM {t}, b
          WHERE {g} && ST_Transform(b.e, {srid})
        ) q WHERE g IS NOT NULL""").format(
        sel=_adr_select_list(meta), g3857=_adr_geom(meta, 3857),
        t=_sql.Identifier(ADR_SCHEMA, ADR_TABLE), g=_sql.Identifier(meta["geom"]),
        srid=_sql.Literal(meta["srid"]))
    with POOL.connection() as c:
        b = c.execute(q, {"z": z, "x": x, "y": y}).fetchone()[0]
    return Response(bytes(b or b""), mimetype="application/x-protobuf",
                    headers={"Cache-Control": "public, max-age=600"})

@app.get("/api/adres")
def api_adres():
    q = request.args.get("q", "").strip()
    if len(q) < 2:
        abort(400)
    try:
        meta = _adr_meta()
    except Exception as e:
        return Response(json.dumps({"wyniki": [], "error": str(e)}, ensure_ascii=False),
                        mimetype="application/json; charset=utf-8")
    m = meta["map"]
    fields = [m[k] for k in ("ulica", "numer", "kod", "miejscowosc") if k in m]
    if not fields:
        return Response(json.dumps({"wyniki": [], "error": "brak kolumn adresowych"}, ensure_ascii=False),
                        mimetype="application/json; charset=utf-8")
    hay = _sql.SQL("concat_ws(' ', {})").format(_sql.SQL(", ").join(_sql.Identifier(f) for f in fields))
    toks = [t for t in re.split(r"[\s,]+", q) if t][:6]
    conds = _sql.SQL(" AND ").join(
        _sql.SQL("(") + _sql.SQL(" OR ").join(_sql.SQL("lower({f}) LIKE {p}").format(f=_sql.Identifier(f), p=_sql.Literal("%" + t.lower() + "%")) for f in fields) + _sql.SQL(")")
        for t in toks)
    numcol = m.get("numer")
    order = _sql.SQL("length({h})").format(h=hay)
    g4326 = _adr_geom(meta, 4326)
    stmt = _sql.SQL("""SELECT {sel}, ST_X({g}) lon, ST_Y({g}) lat FROM {t}
        WHERE {conds} ORDER BY {order} LIMIT 10""").format(
        sel=_adr_select_list(meta), g=g4326, t=_sql.Identifier(ADR_SCHEMA, ADR_TABLE),
        conds=conds, order=order)
    with POOL.connection() as c:
        cur = c.execute(stmt)
        names = [d.name for d in cur.description]
        rows = [dict(zip(names, r)) for r in cur.fetchall()]
    for r in rows:
        r["adres"] = " ".join(x for x in [r.get("ulica"), r.get("numer")] if x) + \
            ((", " + " ".join(x for x in [r.get("kod"), r.get("miejscowosc")] if x)) if (r.get("kod") or r.get("miejscowosc")) else "")
    if rows:
        _capture_event("address_search_completed")
    return Response(json.dumps({"wyniki": rows}, default=str, ensure_ascii=False),
                    mimetype="application/json; charset=utf-8")

@app.get("/api/miejsce")
def api_miejsce():
    """Miejscowości z PRNG po nazwie lub dopełniaczu. Parametr q można powtórzyć (warianty odmienionej nazwy)."""
    names = list({t.strip().lower() for t in request.args.getlist("q") if 1 < len(t.strip()) <= 60})[:150]
    if not names:
        abort(400)
    with POOL.connection() as c:
        cur = c.execute("""SELECT "NAZWAGLOWNA" nazwa, "RODZAJOBIEKTU" rodzaj, "GMINA" gmina, "POWIAT" powiat,
              "WOJEWODZTWO" wojewodztwo, "IDENTYFIKATORGMINY" teryt, lower("DOPELNIACZ") = ANY(%(n)s) po_dopelniaczu,
              ST_X(ST_Transform(geom,4326)) lon, ST_Y(ST_Transform(geom,4326)) lat
            FROM prng.miejscowsci_urzed
            WHERE lower("NAZWAGLOWNA") = ANY(%(n)s) OR lower("DOPELNIACZ") = ANY(%(n)s)
            ORDER BY CASE "RODZAJOBIEKTU" WHEN 'miasto' THEN 0 WHEN 'wieś' THEN 1 ELSE 2 END, "WOJEWODZTWO", "POWIAT"
            LIMIT 60""", {"n": names})
        cols = [d.name for d in cur.description]
        rows = [dict(zip(cols, r)) for r in cur.fetchall()]
    return Response(json.dumps({"wyniki": rows}, default=str, ensure_ascii=False), mimetype="application/json; charset=utf-8")

@app.get("/api/adres-punkt")
def api_adres_punkt():
    try:
        lon, lat = float(request.args["lon"]), float(request.args["lat"])
        if not (-180 <= lon <= 180 and -85 <= lat <= 85):
            abort(400)
    except (KeyError, ValueError):
        abort(400)
    meta = _adr_meta()
    geom = _sql.Identifier(meta["geom"])
    g2180 = _adr_geom(meta, 2180)
    stmt = _sql.SQL("""WITH p AS (SELECT ST_Transform(ST_SetSRID(ST_MakePoint(%s,%s),4326),2180) g)
        SELECT {sel}, ST_X({out}) lon, ST_Y({out}) lat
        FROM {table},p WHERE {geom} && ST_Transform(ST_Expand(p.g,3),{srid})
        AND ST_DWithin({g2180},p.g,3) ORDER BY ST_Distance({g2180},p.g) LIMIT 1""").format(
        sel=_adr_select_list(meta),out=_adr_geom(meta,4326),table=_sql.Identifier(ADR_SCHEMA,ADR_TABLE),
        geom=geom,srid=_sql.Literal(meta["srid"]),g2180=g2180)
    with POOL.connection() as c:
        cursor=c.execute(stmt,(lon,lat));row=cursor.fetchone()
        value=dict(zip([col.name for col in cursor.description],row)) if row else None
    address=", ".join(filter(None,[" ".join(str(value.get(k) or "") for k in ("ulica","numer")).strip(),str(value.get("miejscowosc") or "")])) if value else None
    if value:
        _capture_event("address_point_resolved")
    return Response(json.dumps({"address":address,"point":value},default=str,ensure_ascii=False),mimetype="application/json")

@app.get("/api/adresy/meta")
def api_adresy_meta():
    try:
        return _adr_meta()
    except Exception as e:
        return {"error": str(e)}, 503

# ---------- Spis 2021: obwody spisowe (gisss spis.obwody_2021) ----------
SPIS_TILE_SQL = """
WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b)
SELECT ST_AsMVT(q, 'spis', 4096, 'g') FROM (
  SELECT o.id, o.lud, round(o.gestosc)::int AS gest, o.p_senior, o.p_dzieci, o.p_70,
         ST_AsMVTGeom(ST_Transform(ST_SimplifyPreserveTopology(o.geom, %(tol)s),3857), b.e, 4096, 16, true) g
  FROM spis.obwody_2021 o, b, b2
  WHERE o.geom && b2.e2 AND o.lud IS NOT NULL
) q WHERE g IS NOT NULL
"""
# One label point per district (point on surface), so a district split by tile edges is labelled once.
SPIS_PKT_SQL = """
WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b)
SELECT ST_AsMVT(q, 'spis_pkt', 4096, 'g') FROM (
  SELECT o.lud, ST_AsMVTGeom(ST_Transform(ST_PointOnSurface(o.geom),3857), b.e, 4096, 0, true) g
  FROM spis.obwody_2021 o, b, b2
  WHERE o.geom && b2.e2 AND o.lud > 0 AND ST_Intersects(ST_PointOnSurface(o.geom), b2.e2)
) q WHERE g IS NOT NULL
"""

@app.route("/tiles/spis/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_spis(z, x, y):
    if request.method == "OPTIONS":
        return Response(status=204)
    if z < 8 or z > 22:
        return Response(b"", mimetype="application/x-protobuf")
    tol = max(0.0, 40075016 / (4096 * 2 ** z) * 0.5)
    with POOL.connection() as c:
        b = bytes(c.execute(SPIS_TILE_SQL, {"z": z, "x": x, "y": y, "tol": tol}).fetchone()[0] or b"")
        if z >= 13:
            b += bytes(c.execute(SPIS_PKT_SQL, {"z": z, "x": x, "y": y}).fetchone()[0] or b"")
    return Response(b, mimetype="application/x-protobuf",
                    headers={"Cache-Control": "public, max-age=86400"})

@app.get("/api/ludnosc")
def api_ludnosc():
    """Residents around a point: census districts weighted by the share of their area inside each circle."""
    try:
        lon, lat = float(request.args["lon"]), float(request.args["lat"])
    except (KeyError, ValueError):
        return {"error": "lon, lat"}, 400
    out = {}
    with POOL.connection() as c:
        for r in (500, 1000, 3000):
            row = c.execute("""
              WITH p AS (SELECT ST_Buffer(ST_Transform(ST_SetSRID(ST_MakePoint(%(lon)s,%(lat)s),4326),2180), %(r)s, 32) g)
              SELECT sum(o.lud * f), sum(o.w0*f), sum(o.w10*f), sum(o.w20*f), sum(o.w30*f), sum(o.w40*f), sum(o.w50*f), sum(o.w60*f), sum(o.w70*f), sum(o.w80*f)
              FROM (SELECT o.*, ST_Area(ST_Intersection(o.geom, p.g)) / NULLIF(ST_Area(o.geom),0) f FROM spis.obwody_2021 o, p WHERE o.geom && p.g AND ST_Intersects(o.geom, p.g) AND o.lud IS NOT NULL) o
            """, {"lon": lon, "lat": lat, "r": r}).fetchone()
            out[str(r)] = {"lud": round(float(row[0] or 0)), "wiek": [round(float(v or 0)) for v in row[1:]]}
        pl = _spis_pl(c)
    return {"r": out, "polska": pl["wiek"], "source": "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe)"}

_SPIS_PL = None

def _spis_pl(c):
    """National totals of the census districts (cached): residents, sex and 10-year age groups."""
    global _SPIS_PL
    if _SPIS_PL is None:
        r = c.execute("SELECT sum(lud), sum(m), sum(k), sum(w0), sum(w10), sum(w20), sum(w30), sum(w40), sum(w50), sum(w60), sum(w70), sum(w80) FROM spis.obwody_2021 WHERE lud > 0").fetchone()
        _SPIS_PL = {"lud": int(r[0]), "m": int(r[1]), "k": int(r[2]), "wiek": [int(v) for v in r[3:]]}
    return _SPIS_PL

@app.get("/api/obwod")
def api_obwod():
    """One census district (NSP 2021) at a point or by id: residents, sex, age, its rank in the gmina and national percentiles."""
    global _SPIS_PL
    try:
        oid = int(request.args["id"]) if "id" in request.args else None
        lon, lat = (None, None) if oid is not None else (float(request.args["lon"]), float(request.args["lat"]))
    except (KeyError, ValueError):
        return {"error": "lon, lat albo id"}, 400
    cols = "id, teryt, gmina_nazwa, obwod, lud, m, k, km2, gestosc, p_senior, p_dzieci, gr, gn, pg, ps, pd, w0, w10, w20, w30, w40, w50, w60, w70, w80"
    with POOL.connection() as c:
        _spis_pl(c)
        if oid is not None:
            row = c.execute(f"SELECT {cols}, ST_AsGeoJSON(ST_Transform(geom,4326),6) FROM spis.obwody_2021 WHERE id=%s", (oid,)).fetchone()
        else:
            row = c.execute(f"""SELECT {cols}, ST_AsGeoJSON(ST_Transform(geom,4326),6) FROM spis.obwody_2021
                WHERE geom && ST_Transform(ST_SetSRID(ST_MakePoint(%(lon)s,%(lat)s),4326),2180)
                  AND ST_Intersects(geom, ST_Transform(ST_SetSRID(ST_MakePoint(%(lon)s,%(lat)s),4326),2180)) LIMIT 1""", {"lon": lon, "lat": lat}).fetchone()
        if not row:
            return {"obwod": None}
        names = cols.replace(" ", "").split(",")
        d = dict(zip(names, row[:-1]))
        g = c.execute("SELECT sum(lud), sum(m), sum(k), count(*) FROM spis.obwody_2021 WHERE teryt=%s AND lud > 0", (d["teryt"],)).fetchone()
    num = lambda v: float(v) if v is not None else None
    _capture_event("census_profile_viewed")
    return {"obwod": {
        "id": d["id"], "teryt": d["teryt"], "gmina": d["gmina_nazwa"], "nr": d["obwod"], "lud": d["lud"], "m": d["m"], "k": d["k"],
        "km2": num(d["km2"]), "gestosc": num(d["gestosc"]), "p_poprod": num(d["p_senior"]), "p_przedprod": num(d["p_dzieci"]),
        "gr": d["gr"], "gn": d["gn"], "pg": d["pg"], "ps": d["ps"], "pd": d["pd"],
        "wiek": [d[f"w{i}"] for i in range(0, 90, 10)], "geom": json.loads(row[-1])},
        "gmina": {"lud": int(g[0] or 0), "m": int(g[1] or 0), "k": int(g[2] or 0), "n": g[3]},
        "polska": _SPIS_PL, "source": "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe)"}

# ---------- Lasy (Bank Danych o Lasach), pozwolenia (GUNB RWDZ), teren w punkcie ----------
LASY_TILE_SQL = """
WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b)
SELECT ST_AsMVT(q, 'lasy', 4096, 'g') FROM (
  SELECT split_part(coalesce(w.species_cd,''),'.',1) AS gat, w.spec_age AS wiek, w.forest_fun AS fun,
         ST_AsMVTGeom(ST_Transform(ST_SimplifyPreserveTopology(w.geom, %(tol)s),3857), b.e, 4096, 16, true) g
  FROM lasy.wydzielenia w, b, b2
  WHERE w.geom && b2.e2 AND w.area_type = 'D-STAN'
) q WHERE g IS NOT NULL
"""
GUNB_TILE_SQL = """
WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b)
SELECT ST_AsMVT(q, 'gunb', 4096, 'g') FROM (
  SELECT w.typ, w.kategoria AS kat, extract(year from w.data_wplywu)::int AS rok, w.zamierzenie AS zam,
         left(w.opis, 140) AS opis,
         ST_AsMVTGeom(ST_Transform(w.geom,3857), b.e, 4096, 16, true) g
  FROM gunb.wnioski w, b, b2
  WHERE w.geom && b2.e2 AND w.data_wplywu >= %(od)s
    AND (w.zamierzenie ILIKE 'budowa%%' OR w.zamierzenie ILIKE 'rozbudowa%%' OR w.zamierzenie ILIKE 'nadbudowa%%')
    AND w.kategoria NOT IN ('XXVI','XXV','VIII')
) q WHERE g IS NOT NULL
"""

_TILE_CACHE, _TILE_CACHE_MAX = {}, 2500
def _mvt(sql, params, name_cache=3600, memo=False):
    """Vector tile from PostGIS. memo=True keeps the tile in memory: for static layers (energy, renewables) a pan back
    or a second visitor gets it at once instead of waiting for the database."""
    key = (id(sql), tuple(sorted(params.items()))) if memo else None
    b = _TILE_CACHE.get(key) if memo else None
    if b is None:
        with POOL.connection() as c:
            b = bytes(c.execute(sql, params).fetchone()[0] or b"")
        if memo:
            if len(_TILE_CACHE) >= _TILE_CACHE_MAX: _TILE_CACHE.pop(next(iter(_TILE_CACHE)))
            _TILE_CACHE[key] = b
    return Response(b, mimetype="application/x-protobuf", headers={"Cache-Control": f"public, max-age={name_cache}"})

@app.route("/tiles/lasy/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_lasy(z, x, y):
    if request.method == "OPTIONS": return Response(status=204)
    if z < 11 or z > 22: return Response(b"", mimetype="application/x-protobuf")
    return _mvt(LASY_TILE_SQL, {"z": z, "x": x, "y": y, "tol": 40075016 / (4096 * 2 ** z) * 0.5}, 86400)

@app.route("/tiles/gunb/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_gunb(z, x, y):
    if request.method == "OPTIONS": return Response(status=204)
    if z < 12 or z > 22: return Response(b"", mimetype="application/x-protobuf")
    od = request.args.get("od", "2021-01-01")
    if not re.match(r"^\d{4}-\d\d-\d\d$", od): od = "2021-01-01"
    return _mvt(GUNB_TILE_SQL, {"z": z, "x": x, "y": y, "od": od}, 3600)

# ---------- Energetyka: sieci, stacje i źródła (jedna warstwa wektorowa, kilka podwarstw) ----------
_EN_PTS = """coalesce((SELECT ST_AsMVT(q, '{name}', 4096, 'g') FROM (SELECT {cols} ST_AsMVTGeom(ST_Transform(t.geom,3857), b.e, 4096, 16, true) g
  FROM {table} t, b, b2 WHERE t.geom && b2.e2 {where}) q WHERE g IS NOT NULL), ''::bytea)"""
ENERGIA_TILE_SQL = "WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b) SELECT " + " || ".join([
    """coalesce((SELECT ST_AsMVT(q, 'wn', 4096, 'g') FROM (SELECT l.kv, l.name AS n,
         ST_AsMVTGeom(ST_Transform(ST_Simplify(l.geom, %(tol)s),3857), b.e, 4096, 16, true) g
       FROM (SELECT geom, name, (SELECT max(v::int) FROM unnest(string_to_array(voltage, ';')) v WHERE v ~ '^[0-9]+$') / 1000 AS kv
             FROM elektro.siec_wysoka_najwyzsza_2023) l, b, b2 WHERE l.geom && b2.e2 AND l.kv >= 110) q WHERE g IS NOT NULL), ''::bytea)""",
    """coalesce((SELECT ST_AsMVT(q, 'sn', 4096, 'g') FROM (SELECT ST_AsMVTGeom(ST_Transform(l.geom,3857), b.e, 4096, 16, true) g
       FROM elektro.siec_srednia l, b, b2 WHERE %(z)s >= 12 AND l.geom && b2.e2) q WHERE g IS NOT NULL), ''::bytea)""",
    _EN_PTS.format(name="gpz", cols="replace(coalesce(t.name,''),'Stacja elektroenergetyczna','') AS n,", table="elektro.gpz_2023", where=""),
    _EN_PTS.format(name="turbiny", cols="", table="bazamocy.turbiny_wiatrowe", where=""),
    _EN_PTS.format(name="turbiny_plan", cols="t.nazwa_przedsiewziecia AS n, t.maks_moc_farmy_wiatrowej AS mw, t.liczba_elektrowni_w_farmie::int AS t, nullif(t.organ,'brak danych') AS org, round(t.wysokosc_calkowita_elektrowni) AS h,",
                   table="bazamocy.planowane_turbiny_gdos", where=""),
    _EN_PTS.format(name="pv", cols="", table="bazamocy.elektrownie_sloneczne", where=""),
    _EN_PTS.format(name="woda", cols="", table="bazamocy.elektrownie_wodne", where=""),
    _EN_PTS.format(name="biogaz", cols="t.nazwa AS n, replace(t.moc_instalacji, ',', '.') AS mw,", table="bazamocy.biogazownie", where=""),
    _EN_PTS.format(name="cieplownie", cols="t.rodzaj AS r,", table="bazamocy.elektrownie_cieplownie", where=""),
    _EN_PTS.format(name="ladowanie", cols="", table="bazamocy.stacje_ladowania", where=""),
])

@app.route("/tiles/energia/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_energia(z, x, y):
    if request.method == "OPTIONS": return Response(status=204)
    if z < 5 or z > 22: return Response(b"", mimetype="application/x-protobuf")
    return _mvt(ENERGIA_TILE_SQL, {"z": z, "x": x, "y": y, "tol": 40075016 / (4096 * 2 ** z) * 1.5}, 86400, memo=True)

# ---------- OZE: obszary dla wiatraków (przeliczone w wiatr_dostepnosc), strefy POG z OZE, duzi odbiorcy energii (BDOT10k KUPG) ----------
OZE_TILE_SQL = "WITH b AS (SELECT ST_TileEnvelope(%(z)s,%(x)s,%(y)s) e), b2 AS (SELECT ST_Transform(e,2180) e2 FROM b) SELECT " + " || ".join([
    """coalesce((SELECT ST_AsMVT(q, 'wiatr', 4096, 'g') FROM (SELECT t.klasa AS c,
         ST_AsMVTGeom(ST_Transform(ST_SimplifyPreserveTopology(t.geom, %(tol)s),3857), b.e, 4096, 16, true) g
       FROM wiatr_dostepnosc.dostepne t, b, b2 WHERE t.geom && b2.e2) q WHERE g IS NOT NULL), ''::bytea)""",
    """coalesce((SELECT ST_AsMVT(q, 'pog', 4096, 'g') FROM (SELECT t.oznaczenie AS o, t.nazwa_strefy AS n, t.gmina AS gm,
         (t.status = 'uchwalony')::int AS u, round(t.ha::numeric, 1) AS ha,
         (t.profil_dodatkowy_nazwy ILIKE '%%słoneczn%%')::int AS pv, (t.profil_dodatkowy_nazwy ILIKE '%%biogaz%%')::int AS bio,
         ((coalesce(t.profil_dodatkowy_nazwy,'') || coalesce(t.profil_podstawowy_nazwy,'')) ILIKE '%%wiatr%%')::int AS wi,
         ST_AsMVTGeom(ST_Transform(ST_SimplifyPreserveTopology(t.geom, %(tol)s),3857), b.e, 4096, 16, true) g
       FROM bazamocy.strefy_pog_oze t, b, b2 WHERE %(z)s >= 9 AND t.geom && b2.e2) q WHERE g IS NOT NULL), ''::bytea)""",
    """coalesce((SELECT ST_AsMVT(q, 'odb', 4096, 'g') FROM (SELECT t."RODZAJ" AS r, nullif(t."INFORMACJADODATKOWA", '') AS i,
         ST_AsMVTGeom(ST_Transform(t.geom,3857), b.e, 4096, 16, true) g
       FROM bazamocy.potencjalni_odbiorcy_mocy_kupg t, b, b2 WHERE %(z)s >= 9 AND t.geom && b2.e2) q WHERE g IS NOT NULL), ''::bytea)""",
    """coalesce((SELECT ST_AsMVT(q, 'miejsca', 4096, 'g') FROM (SELECT t.id, (t.tech = 'pv')::int AS pv, t.ocena AS s, t.ha, t.ha_k1 AS k1,
         (t.status = 'uchwalony')::int AS u, t.oznaczenie AS o, replace(t.strefa, 'strefa ', '') AS st, t.kv110_m AS kv, t.gpz, t.gpz_m AS gm,
         t.bud_m AS bm, t.n2k_proc AS n2k, array_to_string(t.ochr, ',') AS ochr, t.szac, t.moc_n AS mn, t.moc_v AS mv, t.k,
         ST_AsMVTGeom(ST_Transform(ST_SimplifyPreserveTopology(t.geom, %(tol)s),3857), b.e, 4096, 16, true) g
       FROM oze_analiza.miejsca t, b, b2 WHERE %(z)s >= 8 AND t.geom && b2.e2) q WHERE g IS NOT NULL), ''::bytea)""",
])

@app.route("/tiles/oze/<int:z>/<int:x>/<int:y>.pbf", methods=["GET", "OPTIONS"])
def tile_oze(z, x, y):
    if request.method == "OPTIONS": return Response(status=204)
    if z < 7 or z > 22: return Response(b"", mimetype="application/x-protobuf")
    return _mvt(OZE_TILE_SQL, {"z": z, "x": x, "y": y, "tol": 40075016 / (4096 * 2 ** z) * 1.2}, 86400, memo=True)

_PIG_CACHE = {}
def _pig_identify(url, lon, lat, extra, timeout=4):
    """ArcGIS identify at PIG-PIB. The server is sometimes very slow, so the wait is short and answers are cached
    (keyed by ~10 m grid); a timeout returns None and the card simply omits that item."""
    import urllib.request, urllib.parse
    key = (url, round(lon, 4), round(lat, 4))
    if key in _PIG_CACHE: return _PIG_CACHE[key]
    sr = extra.pop("sr", 4326)
    q = {"geometry": json.dumps({"x": lon, "y": lat, "spatialReference": {"wkid": sr}}), "geometryType": "esriGeometryPoint", "sr": sr, "f": "json"}
    q.update(extra)
    try:
        with urllib.request.urlopen(urllib.request.Request(url + "?" + urllib.parse.urlencode(q), headers={"User-Agent": "plots/1.0"}), timeout=timeout) as r:
            out = json.loads(r.read())
    except Exception:
        return None
    if len(_PIG_CACHE) > 5000: _PIG_CACHE.clear()
    _PIG_CACHE[key] = out
    return out

_KV = "(SELECT max(v::int) FROM unnest(string_to_array(voltage, ';')) v WHERE v ~ '^[0-9]+$') / 1000"
def _teren_energia(c, pt, P):
    """Grid and energy facts for a point: nearest GPZ, HV/EHV/MV lines and charging station, POG renewable zone,
    and whether wind turbines may stand here (statutory exclusions and environmental guideline zones)."""
    e = {}
    def one(sql):
        try: return c.execute(sql, P).fetchone()
        except Exception: c.rollback() if hasattr(c, "rollback") else None; return None
    r = one(f"SELECT replace(coalesce(name,''),'Stacja elektroenergetyczna',''), ST_Distance(geom, {pt}) FROM elektro.gpz_2023 WHERE ST_DWithin(geom, {pt}, 40000) ORDER BY geom <-> {pt} LIMIT 1")
    if r: e["gpz"] = {"n": r[0].strip(" ,"), "m": round(r[1])}
    for key, cond in (("kv110", "BETWEEN 100 AND 150"), ("kv220", ">= 220")):
        r = one(f"SELECT kv, d FROM (SELECT {_KV} kv, ST_Distance(geom, {pt}) d FROM elektro.siec_wysoka_najwyzsza_2023 WHERE ST_DWithin(geom, {pt}, 40000)) l WHERE kv {cond} ORDER BY d LIMIT 1")
        if r: e[key] = {"kv": r[0], "m": round(r[1])}
    r = one(f"SELECT ST_Distance(geom, {pt}) FROM elektro.siec_srednia WHERE ST_DWithin(geom, {pt}, 5000) ORDER BY geom <-> {pt} LIMIT 1")
    if r: e["sn"] = {"m": round(r[0])}
    r = one(f"SELECT ST_Distance(geom, {pt}) FROM bazamocy.stacje_ladowania WHERE ST_DWithin(geom, {pt}, 40000) ORDER BY geom <-> {pt} LIMIT 1")
    if r: e["lad"] = {"m": round(r[0])}
    r = one(f"""SELECT oznaczenie, nazwa_strefy, status, gmina, profil_dodatkowy_nazwy ILIKE '%%słoneczn%%', profil_dodatkowy_nazwy ILIKE '%%biogaz%%',
                 (coalesce(profil_dodatkowy_nazwy,'') || coalesce(profil_podstawowy_nazwy,'')) ILIKE '%%wiatr%%'
                FROM bazamocy.strefy_pog_oze WHERE geom && {pt} AND ST_Intersects(geom, {pt}) LIMIT 1""")
    if r: e["pog_oze"] = {"ozn": r[0], "strefa": r[1], "status": r[2], "gmina": r[3], "pv": r[4], "biogaz": r[5], "wiatr": r[6]}
    r = one(f"""SELECT (SELECT array_agg(DISTINCT z) FROM wiatr_dostepnosc.ustawa_src WHERE geom && {pt} AND ST_Intersects(geom, {pt})),
                       (SELECT array_agg(DISTINCT z) FROM wiatr_dostepnosc.wytyczne_src WHERE geom && {pt} AND ST_Intersects(geom, {pt})),
                       EXISTS (SELECT 1 FROM wiatr_dostepnosc.ochk_src WHERE geom && {pt} AND ST_Intersects(geom, {pt}))""")
    if r: e["wiatr"] = {"ustawa": r[0] or [], "wytyczne": r[1] or [], "ochk": r[2]}
    return e

@app.get("/api/teren")
def api_teren():
    """Everything known about the ground at a point: forest stand, mining area / deposit, ground motion, landslides,
    shallow geothermal conditions, traffic on the nearest national road and recent building permits nearby."""
    try:
        lon, lat = float(request.args["lon"]), float(request.args["lat"])
    except (KeyError, ValueError):
        return {"error": "lon, lat"}, 400
    out = {}
    P = {"lon": lon, "lat": lat}
    pt = "ST_Transform(ST_SetSRID(ST_MakePoint(%(lon)s,%(lat)s),4326),2180)"
    with POOL.connection() as c:
        r = c.execute(f"""SELECT species_cd, spec_age, forest_fun, site_type, prot_categ, sub_area, adr_for, a_year, nazwa FROM lasy.wydzielenia
                          WHERE geom && {pt} AND ST_Intersects(geom, {pt}) ORDER BY sub_area LIMIT 1""", P).fetchone()
        if r: out["las"] = dict(zip(["gatunek", "wiek", "funkcja", "siedlisko", "ochronnosc", "pow_ha", "adres", "rok", "nadlesnictwo"], [str(v) if v is not None else None for v in r]))
        r = c.execute(f"""SELECT species_cd, spec_age, ST_Distance(geom, {pt}) FROM lasy.wydzielenia WHERE area_type='D-STAN' AND ST_DWithin(geom, {pt}, 3000) ORDER BY geom <-> {pt} LIMIT 1""", P).fetchone()
        if r: out["las_najblizszy"] = {"gatunek": r[0], "wiek": r[1], "m": round(r[2])}
        out["tereny_gornicze"] = [dict(zip(["nazwa", "kopalina", "status", "zloze"], r)) for r in c.execute(
            f"SELECT nazwa_tg, kopalina, status, nazwa_zloza FROM pig.midas_tereny WHERE geom && {pt} AND ST_Intersects(geom, {pt}) LIMIT 3", P).fetchall()]
        out["zloza"] = [dict(zip(["nazwa", "kopalina"], r)) for r in c.execute(
            f"SELECT nazwa_zl, kopalina FROM pig.midas_zloza WHERE geom && {pt} AND ST_Intersects(geom, {pt}) LIMIT 3", P).fetchall()]
        r = c.execute(f"""SELECT nrdrogi, nazwa_odc, sdrr2025, ST_Distance(geom, {pt}) FROM gpr.dk2025 WHERE ST_DWithin(geom, {pt}, 1500)
                          ORDER BY geom <-> {pt} LIMIT 1""", P).fetchone()
        if r: out["ruch"] = {"droga": r[0], "odcinek": r[1], "sdrr": r[2], "m": round(r[3]), "rok": 2025}
        rows = c.execute(f"""SELECT typ, kategoria, zamierzenie, left(opis,160), data_wplywu, round(ST_Distance(geom, {pt})) FROM gunb.wnioski
                             WHERE ST_DWithin(geom, {pt}, 500) AND data_wplywu >= now() - interval '3 years'
                               AND (zamierzenie ILIKE 'budowa%%' OR zamierzenie ILIKE 'rozbudowa%%' OR zamierzenie ILIKE 'nadbudowa%%') AND kategoria NOT IN ('XXVI','XXV','VIII')
                             ORDER BY data_wplywu DESC LIMIT 60""", P).fetchall()
        out["pozwolenia"] = [{"typ": r[0], "kat": r[1], "zam": r[2], "opis": r[3], "data": r[4].isoformat() if r[4] else None, "m": int(r[5])} for r in rows]
        out["energia"] = _teren_energia(c, pt, P)
    B = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services"
    import math
    mx, my = lon * 20037508.34 / 180, math.log(math.tan((90 + lat) * math.pi / 360)) * 6378137
    # three PIG-PIB lookups at once: the card waits for the slowest one (at most ~4 s), not for their sum
    with _TP.ThreadPoolExecutor(3) as ex:
        fe = ex.submit(_pig_identify, B + "/geozagrozenia/egms_2016_2020_pion_interpol/ImageServer/identify", mx, my, {"returnGeometry": "false", "sr": 3857})
        fo = ex.submit(_pig_identify, B + "/geozagrozenia/sopo_obszary/MapServer/identify", lon, lat,
                       {"layers": "all:14,12", "tolerance": 2, "mapExtent": f"{lon-0.01},{lat-0.01},{lon+0.01},{lat+0.01}", "imageDisplay": "400,400,96", "returnGeometry": "false"})
        fg = ex.submit(_pig_identify, B + "/geotermia/mpgn/MapServer/identify", lon, lat,
                       {"layers": "all:7", "tolerance": 0, "mapExtent": f"{lon-0.01},{lat-0.01},{lon+0.01},{lat+0.01}", "imageDisplay": "400,400,96", "returnGeometry": "false"})
        e, o, g = fe.result(), fo.result(), fg.result()
    try: out["egms"] = float(e["value"])
    except Exception: out["egms"] = None
    out["osuwiska"] = [{"warstwa": x.get("layerName"), "aktywnosc": (x.get("attributes") or {}).get("Stopień aktywności")} for x in (o or {}).get("results", [])][:3]
    out["geotermia"] = [{k: v for k, v in (x.get("attributes") or {}).items() if k not in ("OBJECTID", "Shape", "SHAPE", "Shape.STArea()", "Shape.STLength()")} for x in (g or {}).get("results", [])][:1]
    _capture_event("terrain_report_viewed")
    posthog_log_logger.info("Terrain report completed", extra={"operation": "terrain_report"})
    return out

# ---------- Internet stacjonarny: zasięg pod adresem (SIDUSIS, UKE). Usługa nie wysyła nagłówków CORS, stąd pośrednik. ----------
_SID = "https://internet.gov.pl/geoserver/public/wms"
_SID_WOJ = ["dolnoslaskie", "kujawsko-pomorskie", "lodzkie", "lubelskie", "lubuskie", "malopolskie", "mazowieckie", "opolskie", "podkarpackie",
            "podlaskie", "pomorskie", "slaskie", "swietokrzyskie", "warminsko-mazurskie", "wielkopolskie", "zachodniopomorskie"]
_SID_LAYERS = ",".join(f"s_{w}_buildings" for w in _SID_WOJ) + "," + ",".join(f"s_{w}_address_points" for w in _SID_WOJ)
_SID_CACHE = {}
def _sid_get(q, timeout=12):
    import urllib.request, urllib.parse
    with urllib.request.urlopen(urllib.request.Request(_SID + "?" + urllib.parse.urlencode(q), headers={"User-Agent": "Mozilla/5.0 (plots)"}), timeout=timeout) as r:
        return r.read(), r.headers.get("Content-Type", "")

@app.get("/api/internet")
def api_internet():
    """Fixed-line internet coverage of the address points nearest to a place (SIDUSIS summary class per address)."""
    import math
    try:
        lon, lat = float(request.args["lon"]), float(request.args["lat"])
    except (KeyError, ValueError):
        return {"error": "lon, lat"}, 400
    merc = lambda lo, la: (lo * 20037508.34 / 180, math.log(math.tan((90 + la) * math.pi / 360)) * 6378137)
    # The service answers only close to the queried pixel, so ask at the nearest address points known from the address register.
    spots = []
    try:
        meta = _adr_meta()
        g2180 = _adr_geom(meta, 2180)
        stmt = _sql.SQL("""WITH p AS (SELECT ST_Transform(ST_SetSRID(ST_MakePoint(%s,%s),4326),2180) g)
            SELECT ST_X({out}), ST_Y({out}), ST_Distance({g2180},p.g) FROM {table},p
            WHERE {geom} && ST_Transform(ST_Expand(p.g,150),{srid}) AND ST_DWithin({g2180},p.g,150) ORDER BY ST_Distance({g2180},p.g) LIMIT 6""").format(
            out=_adr_geom(meta, 4326), table=_sql.Identifier(ADR_SCHEMA, ADR_TABLE), geom=_sql.Identifier(meta["geom"]), srid=_sql.Literal(meta["srid"]), g2180=g2180)
        with POOL.connection() as c:
            spots = [(r[0], r[1], round(r[2])) for r in c.execute(stmt, (lon, lat)).fetchall()]
    except Exception:
        spots = []
    if not spots: spots = [(lon, lat, 0)]
    def ask(spot):
        mx, my = merc(spot[0], spot[1])
        q = {"SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetFeatureInfo", "LAYERS": "layers", "QUERY_LAYERS": "address_points", "SRS": "EPSG:3857",
             "BBOX": f"{mx-30},{my-30},{mx+30},{my+30}", "WIDTH": 101, "HEIGHT": 101, "X": 50, "Y": 50, "BUFFER": 25, "FEATURE_COUNT": 5, "INFO_FORMAT": "application/json"}
        try:
            feats = json.loads(_sid_get(q)[0]).get("features", [])
        except Exception:
            return None
        best = None
        for f in feats:
            g = (f.get("geometry") or {}).get("coordinates") or [mx, my]
            dd = math.hypot(g[0] - mx, g[1] - my)
            if best is None or dd < best[0]: best = (dd, f.get("properties") or {})
        if not best: return {}
        pr = best[1]
        return {"adres": " ".join(str(x) for x in [pr.get("street_name") or pr.get("city_name"), pr.get("house_number")] if x),
                "miejscowosc": pr.get("city_name"), "klasa": pr.get("summary"), "m": spot[2]}
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(ask, spots))
    if all(r is None for r in res):
        return {"error": "upstream"}, 502
    out, seen = [], set()
    for r in res:
        if r and r["adres"] not in seen: seen.add(r["adres"]); out.append(r)
    out.sort(key=lambda x: x["m"])
    _capture_event("internet_coverage_checked")
    posthog_log_logger.info("Internet coverage check completed", extra={"operation": "internet_coverage"})
    return Response(json.dumps({"punkty": out}, ensure_ascii=False), mimetype="application/json", headers={"Cache-Control": "public, max-age=3600"})

@app.route("/tiles/internet/<int:z>/<int:x>/<int:y>.png", methods=["GET", "OPTIONS"])
def tile_internet(z, x, y):
    """Buildings and address points coloured by fixed-line coverage, straight from the SIDUSIS map service."""
    if request.method == "OPTIONS": return ("", 204)
    if z < 14 or z > 19: return Response(b"", status=204)
    key = (z, x, y)
    if key not in _SID_CACHE:
        s_ = 40075016.68557849 / 2 ** z
        bb = (-20037508.342789244 + x * s_, 20037508.342789244 - (y + 1) * s_, -20037508.342789244 + (x + 1) * s_, 20037508.342789244 - y * s_)
        try:
            raw, ct = _sid_get({"SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetMap", "LAYERS": _SID_LAYERS, "STYLES": "", "SRS": "EPSG:3857",
                                "BBOX": ",".join(map(str, bb)), "WIDTH": 512, "HEIGHT": 512, "FORMAT": "image/png", "TRANSPARENT": "TRUE"}, 20)
            if "png" not in ct: raise ValueError(ct)
        except Exception:
            return Response(b"", status=204)
        if len(_SID_CACHE) > 600: _SID_CACHE.clear()
        _SID_CACHE[key] = raw
    return Response(_SID_CACHE[key], mimetype="image/png", headers={"Cache-Control": "public, max-age=86400"})

# ---------- GDDKiA strategic noise maps 2022 (Geoportal WMS, EPSG:2180 only, no CORS, drawn up to 1:10 000) ----------
_NOISE = {"ldwn": ("mapaImisyjnaLDWN", "Imisja_wskaznik_LDWN"), "ln": ("mapaImisyjnaLN", "Imisja_wskaznik_LN")}
_NOISE_CACHE = {}
_NOISE_TR = {}
@app.route("/tiles/halas/<kind>/<int:z>/<int:x>/<int:y>.png", methods=["GET", "OPTIONS"])
def tile_halas(kind, z, x, y):
    """Noise map tile in web mercator: the WMS image is fetched in EPSG:2180 (axis order N,E) and resampled per pixel."""
    if request.method == "OPTIONS": return Response(status=204)
    if kind not in _NOISE or z < 13 or z > 19: return Response(b"", status=204)
    key = (kind, z, x, y)
    if key not in _NOISE_CACHE:
        import io as _io, urllib.request, urllib.parse
        import numpy as np
        from PIL import Image
        from pyproj import Transformer
        tr = _NOISE_TR.get("t") or _NOISE_TR.setdefault("t", Transformer.from_crs(3857, 2180, always_xy=True))
        n = 2 ** z; R = 20037508.342789244; size = 2 * R / n
        xs = -R + (x + (np.arange(256) + .5) / 256) * size; ys = R - (y + (np.arange(256) + .5) / 256) * size
        X, Y = np.meshgrid(xs, ys)
        E, N = tr.transform(X.ravel(), Y.ravel()); E = np.asarray(E); N = np.asarray(N)
        e0, e1, n0, n1 = E.min() - 5, E.max() + 5, N.min() - 5, N.max() + 5
        px = int(min(2048, max(256, 256 * 2 ** max(0, 16 - z))))
        svc, lay = _NOISE[kind]
        q = {"SERVICE": "WMS", "VERSION": "1.3.0", "REQUEST": "GetMap", "LAYERS": lay, "STYLES": "", "CRS": "EPSG:2180",
             "BBOX": f"{n0},{e0},{n1},{e1}", "WIDTH": px, "HEIGHT": px, "FORMAT": "image/png", "TRANSPARENT": "TRUE"}
        try:
            with urllib.request.urlopen(urllib.request.Request(f"https://mapy.geoportal.gov.pl/wss/service/gddkia/{svc}?" + urllib.parse.urlencode(q),
                                                               headers={"User-Agent": "plots/1.0"}), timeout=25) as r:
                if "png" not in r.headers.get("Content-Type", ""): raise ValueError("not png")
                src = np.array(Image.open(_io.BytesIO(r.read())).convert("RGBA"))
        except Exception:
            return Response(b"", status=204)
        c = ((E - e0) / (e1 - e0) * px).astype(int).clip(0, px - 1); rr = ((n1 - N) / (n1 - n0) * px).astype(int).clip(0, px - 1)
        out = src[rr, c].reshape(256, 256, 4)
        buf = _io.BytesIO(); Image.fromarray(out, "RGBA").save(buf, "PNG")
        if len(_NOISE_CACHE) > 800: _NOISE_CACHE.clear()
        _NOISE_CACHE[key] = buf.getvalue()
    return Response(_NOISE_CACHE[key], mimetype="image/png", headers={"Cache-Control": "public, max-age=604800"})

# ---------- EGMS: ruch pionowy 2016-2020 (Copernicus, raster 150 m z PIG-PIB) jako kafelki PNG ----------
_EGMS = {}
def _egms():
    if "a" not in _EGMS:
        import numpy as np
        from pyproj import Transformer
        path = os.environ.get("PLOTS_EGMS", r"C:\Users\kompu\Documents\mapgen\egms\egms_pion_150m.npy")
        a = np.load(path)
        # colour lookup: index = value + 128
        lut = np.zeros((256, 4), np.uint8)
        for v in range(-128, 128):
            if v == -128: continue
            c = ((127,0,0) if v <= -20 else (179,0,0) if v <= -10 else (215,48,31) if v <= -5 else (252,141,89) if v <= -3 else
                 (253,204,138) if v <= -2 else None if v < 2 else (158,202,225) if v < 3 else (33,113,181))
            if c: lut[v + 128] = (*c, 215)
        _EGMS.update(a=a, lut=lut, tr=Transformer.from_crs(3857, 2180, always_xy=True), np=np)
    return _EGMS

@app.route("/tiles/egms/<int:z>/<int:x>/<int:y>.png", methods=["GET", "OPTIONS"])
def tile_egms(z, x, y):
    if request.method == "OPTIONS": return Response(status=204)
    import io as _io
    from PIL import Image
    E = _egms(); np = E["np"]; a = E["a"]
    n = 2 ** z; R = 20037508.342789244; size = 2 * R / n
    xs = -R + (x + (np.arange(256) + .5) / 256) * size; ys = R - (y + (np.arange(256) + .5) / 256) * size
    X, Y = np.meshgrid(xs, ys)
    ex, ey = E["tr"].transform(X.ravel(), Y.ravel())
    c = ((np.asarray(ex) - 140000) // 150).astype(int); r = ((800000 - np.asarray(ey)) // 150).astype(int)
    ok = (c >= 0) & (c < a.shape[1]) & (r >= 0) & (r < a.shape[0])
    v = np.full(c.shape, -128, np.int16); v[ok] = a[r[ok], c[ok]]
    rgba = E["lut"][(v + 128).clip(0, 255)].reshape(256, 256, 4)
    buf = _io.BytesIO(); Image.fromarray(rgba, "RGBA").save(buf, "PNG", optimize=False)
    return Response(buf.getvalue(), mimetype="image/png", headers={"Cache-Control": "public, max-age=604800"})

@app.get("/health")
def health():
    return {"ok": True, "minzoom": MINZ, "port": PORT}

@app.get("/")
def index():
    p = _DOCS / "index.html"
    if not p.is_file():
        return {"ok": True, "port": PORT, "hint": "Brak docs/"}
    return Response(p.read_bytes(), mimetype="text/html; charset=utf-8")

@app.get("/config.js")
@app.get("/grupy.js")
@app.get("/app.js")
@app.get("/gminy.js")
@app.get("/gminy-model.js")
@app.get("/style.css")
@app.get("/design.css")
@app.get("/index.html")
def frontend_asset():
    name = request.path.rsplit("/", 1)[-1]
    p = _DOCS / name
    if not p.is_file():
        abort(404)
    mime = "text/html; charset=utf-8" if name.endswith(".html") else "text/css; charset=utf-8" if name.endswith(".css") else "application/javascript; charset=utf-8"
    return Response(p.read_bytes(), content_type=mime)


@app.get("/data/gminy.json")
def municipality_data() -> Response:
    """Serve the pinned municipality snapshot without opening a database connection."""
    path = _DOCS / "data" / "gminy.json"
    if not path.is_file():
        abort(404)
    return Response(path.read_bytes(), content_type="application/json; charset=utf-8",
                    headers={"Cache-Control": "public, max-age=3600"})


@app.get("/styles/map-light.json")
@app.get("/styles/map-dark.json")
def map_style_asset() -> Response:
    """Serve only the two reviewed map styles, never arbitrary filesystem paths."""
    path = _DOCS / "styles" / request.path.rsplit("/", 1)[-1]
    if not path.is_file():
        abort(404)
    return Response(path.read_bytes(), content_type="application/json; charset=utf-8")


# Closed asset list: new mobile/data modules are served without exposing arbitrary paths.
_EXTRA_ASSETS = {
    "planning.js", "surroundings-model.js", "surroundings.js", "gus-client.js", "mobile.js", "sw.js", "parcel-model.js", "indicator-model.js", "access-model.js", "address-access.js",
    "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable.png",
    "data/map-services.json", "data/surroundings.json", "data/gus-catalog.json", "data/bdl-units.json", "data/gus-population.json",
    "address-picking.js", "municipal-boundaries.js", "building-distance-model.js", "distance-module.js", "place-ui.js", "ui-history.js", "icons.js", "icons/phosphor.svg", "icons/phosphor-duo.svg", "icons/PHOSPHOR-LICENSE.txt", "municipality-model.js", "municipality-context.js", "municipality-crests.js",
    "service-places.js", "layer-ui.js",
    "data/municipality-crests.json", "data/municipalities.topojson",

}

_EXTRA_ASSETS.update({"data/crests-extra-20261110.bin","data/crest-verification.json"})
_EXTRA_ASSETS.update("data/crests-" + code + ".bin" for code in ["02","04","06","08","10","12","14","16","18","20","22","24","26","28","30","32"])

@app.get("/<path:asset_path>")
def extra_frontend_asset(asset_path: str) -> Response:
    """Serve reviewed PWA and catalog assets; reject all other paths."""
    if asset_path not in _EXTRA_ASSETS:
        abort(404)
    path = _DOCS / asset_path
    if not path.is_file():
        abort(404)
    suffix = path.suffix
    content_type = {".js": "application/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
                    ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".bin": "application/octet-stream", ".topojson": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8"}[suffix]
    headers = {"Cache-Control": "no-cache"} if asset_path == "sw.js" else {}
    return Response(path.read_bytes(), content_type=content_type, headers=headers)


# ---------- Struktura gminy: pokrycie terenu i drogi BDOT10k przycięte do jednej gminy (jeden plik JSON, cache na dysku) ----------
_STR_DIR = Path(__file__).with_name("cache_struktura4"); _STR_DIR.mkdir(exist_ok=True)
_STR_PT = """
 select case when rodzaj in ('las','zagajnik') then 'las' else 'krz' end k, geom from bdot_pokrycie.bdot_ptlz
 union all select 'krz', geom from bdot_pokrycie.bdot_ptrk
 union all select case when rodzaj='uprawa na gruntach ornych' then 'orne' else 'traw' end, geom from bdot_pokrycie.bdot_pttr
 union all select case when rodzaj='ogródki działkowe' then 'dzial' else 'orne' end, geom from bdot_pokrycie.bdot_ptut
 union all select case rodzaj when 'jednorodzinna' then 'zjed' when 'wielorodzinna' then 'zwiel' when 'handlowo-usługowa' then 'zusl'
   when 'przemysłowo-składowa' then 'zprz' else 'zpoz' end, geom from bdot_pokrycie.bdot_ptzb
 union all select 'woda', geom from bdot_pokrycie.bdot_ptwp
 union all select 'kom', geom from bdot_pokrycie.bdot_ptkm
 union all select 'niez', geom from bdot_pokrycie.bdot_ptpl
 union all select 'niez', geom from bdot_pokrycie.bdot_ptgn
 union all select 'niez', geom from bdot_pokrycie.bdot_ptnz
 union all select 'niez', geom from bdot_pokrycie.bdot_ptso
 union all select 'niez', geom from bdot_pokrycie.bdot_ptwz"""
_STR_SQL = """with g as (select jpt_nazwa_ n, geom from administracja.gminypolskie where jpt_kod_je = %(t)s limit 1),
cm as (select st_union(st_intersection(c.geom, g.geom)) geom from bdot_pokrycie.cmentarze c, g where c.geom && g.geom and st_intersects(c.geom, g.geom)),
p0 as (select t.k, case when st_within(t.geom, g.geom) then t.geom else st_collectionextract(st_intersection(t.geom, g.geom), 3) end geom
      from (""" + _STR_PT + """) t, g where t.geom && g.geom and st_intersects(t.geom, g.geom)),
p as (select p0.k, case when cm.geom is not null and p0.geom && cm.geom and st_intersects(p0.geom, cm.geom) then st_collectionextract(st_difference(p0.geom, cm.geom), 3) else p0.geom end geom from p0 left join cm on true
      union all select 'cm', geom from cm where geom is not null),
d as (select case d.klasadrogi when 'autostrada' then 0 when 'droga ekspresowa' then 1 when 'droga główna ruchu przyśpieszonego' then 2 when 'droga główna' then 3
        when 'droga zbiorcza' then 4 when 'droga lokalna' then 5 when 'droga dojazdowa' then 6 else 7 end r,
        case when st_within(d.geom, g.geom) then d.geom else st_collectionextract(st_intersection(d.geom, g.geom), 2) end geom
      from bdot_reszta.bdot_skdr d, g where d.geom && g.geom and st_intersects(d.geom, g.geom))
select json_build_object(
 'n', (select n from g),
 'b', (select st_asgeojson(st_transform(st_simplifypreservetopology(geom, 15), 4326), 5)::json from g),
 'bbox', (select json_build_array(st_xmin(e), st_ymin(e), st_xmax(e), st_ymax(e)) from (select st_extent(st_transform(geom, 4326)) e from g) x),
 'ha', (select json_object_agg(k, ha) from (select k, round(sum(st_area(geom))::numeric / 1e4, 1) ha from p group by k) x),
 'km', (select json_object_agg(r, km) from (select r, round(sum(st_length(geom))::numeric / 1e3, 1) km from d group by r) x),
 'pt', (select json_build_object('type', 'FeatureCollection', 'features', coalesce(json_agg(json_build_object('type', 'Feature', 'properties', json_build_object('k', k),
        'geometry', st_asgeojson(st_transform(gs, 4326), 4)::json)), '[]')) from (select k, st_simplifypreservetopology(st_union(geom), 8) gs from p where not st_isempty(geom) and st_area(geom) > 300 group by k, round(st_x(st_centroid(geom)) / 1500), round(st_y(st_centroid(geom)) / 1500)) u where not st_isempty(gs)),
 'dr', (select json_build_object('type', 'FeatureCollection', 'features', coalesce(json_agg(json_build_object('type', 'Feature', 'properties', json_build_object('r', r),
        'geometry', st_asgeojson(st_transform(st_simplify(geom, 8), 4326), 4)::json) order by r), '[]')) from (select r, st_linemerge(st_collect(geom)) geom from d where not st_isempty(geom) group by r, round(st_x(st_centroid(geom)) / 2000), round(st_y(st_centroid(geom)) / 2000)) x))"""
_STR_LOCK = threading.Lock()

@app.route("/api/struktura/<t>", methods=["GET", "OPTIONS"])
def api_struktura(t):
    if request.method == "OPTIONS": return Response(status=204)
    if not re.match(r"^\d{7}$", t): abort(400)
    import gzip
    f = _STR_DIR / (t + ".json.gz")
    if not f.exists():
        with _STR_LOCK:
            if not f.exists():
                with psycopg.connect(DSN, autocommit=True, options="-c statement_timeout=120000") as c:
                    row = c.execute(_STR_SQL, {"t": t}).fetchone()[0]
                if not row or not row.get("n"): abort(404)
                f.write_bytes(gzip.compress(json.dumps(row, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 6))
    b = f.read_bytes()
    if "gzip" in (request.headers.get("Accept-Encoding") or ""):
        return Response(b, mimetype="application/json", headers={"Content-Encoding": "gzip", "Cache-Control": "public, max-age=86400", "Vary": "Accept-Encoding"})
    return Response(gzip.decompress(b), mimetype="application/json", headers={"Cache-Control": "public, max-age=86400"})

from admin_api import register_admin_api
register_admin_api(app, POOL, posthog_client)

if __name__ == "__main__":
    print("PLOTS mapa+API  http://127.0.0.1:%s/  (PostGIS %s)" % (PORT, DSN.split("@")[-1]))
    app.run(host="0.0.0.0", port=PORT, threaded=True)
