"""Opowieści o nazwach miejscowości do trybu Rekordy na mapie: docs/data/nazwy-opowiesci.json.
Wejście: docs/data/granice/nazwy_opowiesci.geojson (z nazwy_opowiesci.sql) i nazwy_sufiksy.geojson. Źródło nazw: GUGiK PRNG."""
import json, os, collections
D = os.path.join(os.path.dirname(__file__), "..", "docs", "data")
F = lambda n: json.load(open(os.path.join(D, "granice", n + ".geojson"), encoding="utf-8"))["features"]

STORIES = [
  ("wo", "Wola i Wólka", "stamp", "Wola to wieś na ulgach. Nowych osadników zwalniano na kilka, a nawet kilkanaście lat z czynszu i pańszczyzny, żeby zechcieli karczować las. Wolność od powinności dała nazwę."),
  ("li", "Ligota i Lgota", "stamp", "Ligota znaczy dokładnie to samo co Wola: ulga, czyli lata wolne od danin. Na Mazowszu i Lubelszczyźnie mówiono Wola, a na Śląsku i Opolszczyźnie Ligota, jak w Czechach Lhota. Mapa pokazuje dawną granicę dwóch zwyczajów językowych."),
  ("pl", "Polskie", "poland", "Dopisek Polska albo Polski odróżniał wieś od sąsiedniej o tej samej nazwie, w której mieszkała inna społeczność: Rusini, Niemcy albo Olędrzy. Gdy obok jest wieś bez dopisku, to często ślad po nazwie zmienionej po 1945 r."),
  ("ru", "Ruskie", "church", "Wsie Rusinów, prawosławnych lub grekokatolików. Najwięcej na Lubelszczyźnie, Podkarpaciu i w Beskidzie Niskim, często tuż obok wsi Polskiej o tej samej nazwie."),
  ("de", "Niemieckie", "poland", "Prawie ich nie ma. Po 1945 r. nazwy z dopiskiem Niemiecki zmieniano niemal wszędzie, zwykle na Polski, Nowy albo usuwano dopisek. Przetrwały pojedyncze."),
  ("ol", "Olędry i Holendry", "drop", "Osady olęderskie zakładane od XVI w. przez osadników z Niderlandów, a potem Niemców, którzy osuszali doliny Wisły, Warty i Noteci. Prawo olęderskie dawało wolność osobistą w zamian za stały czynsz."),
  ("sz", "Szlacheckie", "castle-turret", "Wsie drobnej szlachty zagrodowej. Często mają bliźniaczą wieś Włościańską (chłopską) albo Kościelną o tej samej nazwie. Najwięcej na Mazowszu i Podlasiu."),
  ("ta", "Tatary", "paw-print", "Ślad osadnictwa Tatarów, którzy od XIV w. dostawali ziemię za służbę wojskową, głównie na wschodzie."),
  ("wl", "Wołoskie", "mountains", "Pasterze wołoscy wędrowali łukiem Karpat i zakładali wsie na prawie wołoskim. Ślady zostały głównie na Podkarpaciu."),
  ("hu", "Huty", "flame", "Osady przy dawnych hutach szkła i żelaza. Stawiano je w głębi lasów, bo huta zużywała ogromne ilości drewna."),
  ("bu", "Budy", "tree", "Osady drwali, smolarzy i węglarzy w lasach. Nazwa pochodzi od bud, czyli prostych szałasów."),
  ("gr", "Krawędź i granica", "map-trifold", "Krajno, Krajnik, Brzeg, Granica, Skrajne. Wsie na skraju: dawnych ziem, księstw, parafii albo puszczy. Na mapie układają się w pasy i pokazują szwy dawnych granic.", "teren"),
  ("st", "Straż i zapora", "shield", "Stróża, Stróże, Zawada, Zasieki, Słup, Wał. Osady strażników przy granicy i szlakach, miejsca zasieków z drzew i wałów, które zamykały przejście.", "teren"),
  ("os", "Ostrowy i kępy", "waves", "Ostrów, Ostrowy, Kępa, Łacha. Ostrów to nie tylko wyspa na rzece. Tak nazywano też suchą kępę gruntu albo lasu wśród bagien, na której dało się zamieszkać.", "teren"),
  ("mi", "Między i wśród", "arrows-left-right", "Międzybórz, Międzyrzecze, Międzylesie, Śródlesie. Nazwa mówi, co otacza wieś: dwie rzeki, dwa lasy, góry.", "teren"),
  ("za", "Za lasem, pod górą", "tree", "Zalesie, Zagórze, Załęże, Podgórze, Podlesie, Nadbrzeże. Wieś opisana z punktu widzenia sąsiadów: po drugiej stronie lasu, góry albo łąk.", "teren"),
  ("pr", "Brody i przewozy", "waves", "Bród, Brody, Przewóz, Mosty, Mostki. Miejsca, w których przechodzono przez rzekę: płytki bród, prom albo pierwszy most. Na mapie leżą przy rzekach i dawnych traktach.", "teren"),
  ("ro", "Rozstaje i trakty", "path", "Rozstaje, Rozdroże, Krzyżówki, Trakt, Gościniec. Osady przy skrzyżowaniach dawnych dróg i przy gościńcach, którymi jechali kupcy.", "teren"),
  ("do", "Doliny, jary i doły", "drop", "Dolina, Kotlina, Jar, Wąwóz, Doły. Nazwy z dna obniżenia: wieś schowana w dolinie albo wąwozie.", "teren"),
  ("gu", "Góry, górki i kopce", "mountains", "Góra, Górki, Wzgórze, Kopiec, Grzbiet. Nazwy z wyniesienia, często tam, gdzie każde wzniesienie było widoczne z daleka, także na równinach.", "teren"),
  ("ka", "Karczunki i pogorzeliska", "flame", "Poręba, Trzebinia, Łazy, Żary, Pogorzela. Ślady wycinania i wypalania lasu pod pola: poręba to wyrąb, łaz to karczunek, żar i pogorzel to wypalisko. Leżą na styku dawnych puszcz i pól.", "teren"),
  ("dp", "Spolszczone nazwy niemieckie", "poland", "Po 1945 r. Komisja Ustalania Nazw Miejscowości nadała nowe nazwy tysiącom miejscowości na Ziemiach Zachodnich i Północnych. Tu nowa nazwa brzmi podobnie do niemieckiej albo wraca do dawnej słowiańskiej: Mendrienen to Mędrzyny, Warschowitz to Warszowice.", "hist"),
  ("dn", "Nazwy nadane od nowa", "stamp", "Tu nowa nazwa nie przypomina niemieckiej: została przetłumaczona (Schatzberg to Skarbiec) albo wymyślona od zera (Kleppelsdorf to Gościradz). Mapa pokazuje, jak gęsto przemianowano wsie na dawnych ziemiach niemieckich.", "hist"),
]
SUF = [
  ("ice", "-ice, -owice", "Nazwy od ludzi założyciela: Bogusławice to ludzie Bogusława. Najstarsza warstwa nazw, przeważa na Śląsku, w Małopolsce i w Wielkopolsce."),
  ("ów", "-ów, -ew", "Nazwy dzierżawcze: Bogusławów to gród Bogusława. Częste w Małopolsce, na Śląsku i w Łódzkiem."),
  ("owo", "-owo, -ewo", "Też dzierżawcze, ale w rodzaju nijakim. Typowe dla Wielkopolski, Kujaw, Pomorza i Mazur. Na Pomorzu i Mazurach wiele z nich nadano po 1945 r. w miejsce nazw niemieckich."),
  ("in", "-in, -yn", "Dzierżawcze od imion i przezwisk, np. Lublin od imienia Lubla. Rozsiane po całym kraju."),
  ("no", "-no, -na", "Nazwy od terenu, roślin i wody: Dębno to miejsce dębów, Jasienna miejsce jesionów."),
  ("isko", "-isko, -iska", "Nazwy mówiące, co tu kiedyś było: Grodzisko to miejsce po grodzie, Pastwiska po pastwiskach."),
  ("ki", "-ki, -ka, -ko", "Zdrobnienia i nazwy od rodów, np. Borki, Kowalki. Masowo na Mazowszu i Podlasiu, gdzie drobna szlachta dzieliła wsie na coraz mniejsze."),
  ("y", "-y, -i", "Nazwy mieszkańców w liczbie mnogiej, często od zawodu: Psary to psiarze, Bartniki bartnicy, Kobylniki hodowcy koni."),
]
op = F("nazwy_opowiesci"); P = lambda f: f["properties"]
out = {"zrodla": "Państwowy Rejestr Nazw Geograficznych, Główny Urząd Geodezji i Kartografii (obliczenia własne)",
       "intro": "Na nazwy wsi wpływały: czas założenia (najstarsze to -ice i -owice), prawo, na którym ją zakładano (Wola, Ligota, Olędry), kto w niej mieszkał (Polskie, Ruskie, Tatary), czym się zajmowano (Huty, Budy, Psary) i zmiany urzędowe po 1945 r.",
       "stories": [], "suffixes": []}
for k, t, ic, o, *gr in STORIES:
    xs = [f for f in op if P(f)["k"] == k]
    woj = collections.Counter(P(f)["w"] for f in xs if P(f).get("w")).most_common(3)
    pairs = sorted([f for f in xs if P(f).get("t")], key=lambda f: P(f).get("d", 0))[:3]
    ex = list(dict.fromkeys(P(f)["n"] for f in xs[::max(1, len(xs) // 8)]))[:4]
    out["stories"].append({"k": k, "t": t, "ic": ic, "o": o, "g": (gr or ["hist"])[0], "n": len(xs), "woj": woj,
        "ex": [f'{P(f)["n"]} ({P(f)["t"]})' for f in xs[::max(1, len(xs) // 4)]][:4] if k in ("dp", "dn") else [f'{P(f)["n"]} i {P(f)["t"]} ({str(P(f)["d"]).replace(".", ",")} km)' for f in pairs] or ex})
sf = F("nazwy_sufiksy"); cnt = collections.Counter(P(f)["s"] for f in sf)
for s, lab, o in SUF:
    ex = [P(f)["n"] for f in sf if P(f)["s"] == s][::max(1, cnt[s] // 4)][:4]
    out["suffixes"].append({"s": s, "t": lab, "o": o, "n": cnt[s], "ex": ex})
json.dump(out, open(os.path.join(D, "nazwy-opowiesci.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ok", [(s["k"], s["n"]) for s in out["stories"]])
