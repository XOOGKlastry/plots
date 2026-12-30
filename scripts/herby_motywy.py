"""Build the Atlas's evidence-only heraldic motif index (Python 3.11+).

Queries the exact Commons filenames already assigned to TERYT codes, not a town
name search. API metadata is cached to allow deterministic reclassification;
failure is explicit, never equivalent to confirmed absence. Do not fetch images.
"""
from __future__ import annotations

import argparse
import base64
import concurrent.futures
import html
import hashlib
import json
import logging
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

LOG = logging.getLogger("herby_motywy")
ROOT = Path(__file__).resolve().parents[1]
MISSING_REVIEWS = json.loads((ROOT / "docs/data/herby/braki.json").read_text(encoding="utf-8"))["entries"]

def missing_row(k: str) -> dict[str, Any]:
    """Keep dated source-based findings separate from a positive motif."""
    review=MISSING_REVIEWS.get(k)
    if not review: return {"status":"no-image"}
    return {"status":"no-image","missingReview":review,"source":review["source"]}

API = "https://commons.wikimedia.org/w/api.php"
BATCH = 26
WORKERS = 3
MOTIFS = {
    "krzyze": ("Krzyże", r"cross(?:es)?|krzyż(?:e|a|u|em|y|ów|ami|ach|om)?"),
    "orly": ("Orły", r"(?:demi[- ]|double[- ]headed[- ])?eagles?|or(?:zeł|ł(?:a|y|em|om|ami|ów|ach)?|l(?:e|ę|im|ego|emu))"),
    "gryfy": ("Gryfy", r"griff(?:in|on)s?|gryphons?|gryf(?:a|y|em|ów|ami|ach|om)?"),
    "korony": ("Korony", r"crowns?|crowned|koron(?:a|y|ę|ą|ie|ami|ach|om|owana|owany|owane|owanym|owanego|owanych|owaną)?"),
    "lwy": ("Lwy", r"lions?|lionesses?|lew|lwa|lwy|lwem|lwów|lwami|lwom|lwie"),
    "wieze": ("Wieże i zamki", r"towers?|castles?|fortresses|fortress|wież(?:a|e|y|ę|ą|ami|ach|om)?|zam(?:ek|ku|ki|ków|kiem|kami)"),
    "drzewa": ("Drzewa", r"trees?|oaks?|pines?|firs?|spruces?|birches|birch|lindens?|willows?|drzew(?:o|a|em|om|ami|ach)?|dąb|dęb(?:u|y|em|ów|ami)|sosn(?:a|y|ę|ą|ie)|lip(?:a|y|ę|ą|ie)"),
    "gwiazdy": ("Gwiazdy", r"stars?|mullets?|estoiles?|gwiazd(?:a|y|ę|ą|ami|ach|om)?"),
    "ryby": ("Ryby", r"fish(?:es)?|carps?|pikes?|trouts?|salmons?|ryb(?:a|y|ę|ą|ami|ach|om)?|karp(?:ia|ie|iem|i)?|szczupak(?:a|i|iem)?"),
    "jelenie": ("Jelenie", r"deer|stags?|harts?|jeleni(?:e|a|em|om|ami|ach)?|jeleń"),
    "konie": ("Konie", r"horses?|stallions?|koń|koni(?:a|e|em|om|ami|ach)?"),
    "klucze": ("Klucze", r"keys?|klucz(?:e|a|em|y|ami|ach|om|ów)?"),
    "klosy": ("Kłosy i zboża", r"ears of (?:wheat|rye|barley|oats)|wheat ears?|wheat|rye|sheaves|sheaf|kłos(?:y|a|em|ów|ami|ach|om)?|snop(?:y|a|em|ów|ami)?"),
    "kwiaty": ("Kwiaty", r"roses?|flowers?|lilies|lily|fleurs[- ]de[- ]lis|fleur[- ]de[- ]lis|róż(?:a|e|y|ę|ą|ami|ach|om)?|kwiat(?:y|a|em|ów|ami|ach|om)?|lili(?:a|e|i|ę|ą|ami|ach|om)"),
    "mloty": ("Młoty i koła zębate", r"hammers?|cogwheels?|gear wheels?|cog wheels?|młot(?:y|a|em|ów|ami|ach|om)?|koł(?:o|a|em) zębat(?:e|ych|ym|ego)"),
    "rogi": ("Rogi myśliwskie", r"hunting horns?|bugle horns?|post horns?|rog(?:i|u|iem|ów|ami)? myśliwsk(?:i|ie|iego|im|ich)|róg myśliwski|trąb(?:a|y|ę|ą) myśliwsk(?:a|iej|ie|ą)"),
    "statki": ("Statki i łodzie", r"ships?|boats?|sailing ships?|galleys?|stat(?:ek|ku|ki|ków|kiem|kami)|okrę(?:t|tu|ty|tów|tem)|ł(?:ódź|odzie|odzią|odzi)"),
    "niedzwiedzie": ("Niedźwiedzie", r"bears?|niedźwied(?:ź|zia|zie|ziem|zi|ziami)"),
    "ksiezyc": ("Półksiężyce", r"crescents?|półksiężyc(?:a|e|em|ów|ami)?"),
    "slonce": ("Słońca", r"suns?|słońc(?:e|a|u|em|ami)?"),
    "miecze": ("Miecze", r"swords?|miecz(?:a|e|em|y|ów|ami)?"),
    "smoki": ("Smoki", r"dragons?|smok(?:a|i|iem|ów|ami)?"),
    "kozy": ("Kozy i kozły", r"goats?|billy goats?|koz(?:a|y|ę|ą|ie|łem|ła|ły|łów|łami)|kozioł"),
    "barany": ("Barany i owce", r"rams?|sheep|lambs?|baran(?:a|y|em|ów|ami)?|owc(?:a|y|ę|ą|ami)|owiec"),
    "byki": ("Byki, tury i bawoły", r"bulls?|aurochs|oxen|ox|buffalo(?:es)?|byk(?:a|i|iem|ów|ami)?|tur(?:a|y|em|ów|ami)?|baw(?:ół|oł(?:a|y|em|ów|ami))"),
    "zubry": ("Żubry", r"wisents?|european bisons?|bisons?|żubr(?:a|y|em|ów|ami)?"),
    "zbiki": ("Żbiki", r"wildcats?|wild cats?|żbik(?:a|i|iem|ów|ami)?"),
    "koguty": ("Koguty", r"roosters?|cockerels?|cocks?|kogut(?:a|y|em|ów|ami)?"),
    "pelikany": ("Pelikany", r"pelicans?|pelikan(?:a|y|em|ów|ami)?"),
    "labedzie": ("Łabędzie", r"swans?|łabęd(?:ź|zia|zie|ziem|zi|ziami)"),
    "mewy": ("Mewy", r"seagulls?|gulls?|mew(?:a|y|ę|ą|ie|ami)?"),
    "kruki": ("Kruki", r"ravens?|kruk(?:a|i|iem|ów|ami)?"),
    "dziki": ("Dziki", r"wild boars?|boars?|dzik(?:a|i|iem|ów|ami)?"),
    "bobry": ("Bobry", r"beavers?|bóbr|bobr(?:a|y|em|ów|ami)"),
    "jednorozce": ("Jednorożce", r"unicorns?|jednoroż(?:ec|ca|ce|cem|ców|cami)"),
    "wrony": ("Wrony", r"crows?|wron(?:a|y|ę|ą|ie|ami)"),
    "anioly": ("Anioły", r"angels?|anioł(?:a|y|em|ów|ami)?"),
    "podkowy": ("Podkowy", r"horseshoes?|podkow(?:a|y|ę|ą|ie|ami)"),
    "topory": ("Topory", r"axes|battle axes?|axe|top(?:ór|or(?:a|y|em|ów|ami))"),
    "kola": ("Koła", r"wheels?|koł(?:o|a|em|ami)"),
    "wilki": ("Wilki", r"wolves|wolf|wilk(?:a|i|iem|ów|ami)?"),
    "lisy": ("Lisy", r"fox(?:es)?|lis(?:a|y|em|ów|ami)?"),
    "psy": ("Psy i charty", r"dogs?|greyhounds?|hounds?|pies|ps(?:a|y|em|ów|ami)|chart(?:a|y|em|ów|ami)?"),
    "ptaki": ("Pozostałe ptaki", r"cranes?|herons?|storks?|falcons?|hawks?|ducks?|geese|goose|lapwings?|pigeons?|doves?|czapl(?:a|e|i|ą)|żuraw(?:ia|ie|iem|i)?|bocian(?:a|y|em|ów|ami)?|sokoł(?:a|y|em|ów|ami)|sokół|kaczk(?:a|i|ę|ą)|gęś|gęsi|czajk(?:a|i|ę|ą)"),
    "raki": ("Raki", r"crayfish|crawfish|rak(?:a|i|iem|ów|ami)?"),
    "pszczoly": ("Pszczoły", r"bees?|honeybees?|pszczoł(?:a|y|ę|ą|ami)?"),
    "weze": ("Węże", r"snakes?|serpents?|wąż|węż(?:a|e|em|y|ami)"),
    "postacie": ("Postacie ludzkie", r"human figures?|knights?|bishops?|madonnas?|rycerz(?:e|a|em|y|ami)?|biskup(?:a|i|em|ów|ami)?|madonn(?:a|y|ę|ą)"),
    "litery": ("Litery i monogramy", r"letters? [A-Z]|monograms?|liter(?:a|y|ę|ą)|monogram(?:u|y|em)?"),
    "strzaly": ("Strzały i groty", r"arrows?|arrowheads?|strzał(?:a|y|ę|ą|ami)?|grot(?:u|y|em|ów|ami)?"),
    "liscie": ("Liście", r"leaves|leaf|oak leaves|liść|liści(?:e|a|em|ami)?|listk(?:i|a|iem|ów)"),
    "fale": ("Fale i faliste pasy", r"waves?|wavy bands?|wavy bars?|fal(?:a|e|ę|ą|ami)|wstęg(?:a|i|ę|ą) falist(?:a|e|ą|ej)|pas(?:y|a)? falist(?:y|e|ego)"),
    "gory": ("Góry", r"mountains?|mountain peaks?|gór(?:a|y|ę|ą|ami)"),
    "serca": ("Serca", r"hearts?|serc(?:e|a|u|em|ami)"),
    "dzwony": ("Dzwony", r"bells?|dzwon(?:u|y|em|ów|ami)?"),
    "kotwice": ("Kotwice", r"anchors?|kotwic(?:a|e|ę|ą|ami)?"),
    "mlyny": ("Wiatraki i młyny", r"windmills?|watermills?|wiatrak(?:a|i|iem|ów|ami)?|młyn(?:a|y|em|ów|ami)?"),
    "poroze": ("Poroża", r"antlers?|deer antlers?|poroż(?:e|a|em|y|ami)"),
    "muszle": ("Muszle", r"scallop shells?|escallops?|shells?|muszl(?:a|e|ę|ą|ami)"),
    "glowy": ("Głowy i twarze ludzkie", r"human heads?|human faces?|heads? of saint john|głow(?:a|y|ę|ą) ludzk(?:a|ie|ą|iej)|głow(?:a|y|ę|ą) św(?:iętego|iętej|\.)"),
    "oko": ("Oko Opatrzności", r"eye of providence|all-seeing eye|oko opatrzności"),
    "mitry": ("Mitry biskupie", r"mitres?|miters?|mitr(?:a|y|ę|ą|ami)"),
    "pastoraly": ("Pastorały", r"crosiers?|croziers?|pastorał(?:u|y|em|ów|ami)?"),
    "winogrona": ("Winogrona", r"grapes?|bunch(?:es)? of grapes|wine grapes|winogron(?:o|a|u|em|ami)?|kiś(?:ć|ci) winogron"),


    "mury": ("Mury, bramy i fortyfikacje", r"city walls?|fortified gates?|fortifications?|forts?|mur(?:y|ów|em) obronn(?:e|ych|ym)|bram(?:a|y|ę|ą) (?:miejsk|zamkow)(?:a|ie|ą|iej)|fort(?:y|u|em|ów)?"),
    "dlonie": ("Dłonie i ręce", r"human hands?|hands? in heraldry|dło(?:ń|ni(?:e|ą|ami)?)|ręk(?:a|i|ę|ą)"),
    "szable": ("Szable", r"sabres?|sabers?|szabl(?:a|e|i|ą|ami)|szabel"),
    "kopie": ("Włócznie i kopie", r"spears?|lances?|włóczni(?:a|e|ą|ami)|kopi(?:a|e|ą|ami)"),
    "helmy": ("Hełmy i kapelusze", r"helmets?|hats? in heraldry|hełm(?:y|u|em|ów|ami)?|kapelusz(?:e|a|em|y|ami)?|kłobuk(?:a|i|iem)?"),
    "narzedzia_rolnicze": ("Kosy, grabie i narzędzia rolnicze", r"scythes?|rakes?|ploughshares?|plowshares?|ploughs?|plows?|kos(?:a|y|ę|ą)|grabi(?:e|ami)|pług(?:a|i|iem|ów|ami)?|cep(?:a|y|em|ami)?"),
    "losie": ("Łosie", r"moose|elk|łoś|łosi(?:a|e|em|ami|ów)"),
    "nietoperze": ("Nietoperze", r"bats? in heraldry|bats? (?:sable|displayed)|nietoperz(?:e|a|em|y|ami)?"),
    "pasy": ("Pasy, belki i szachownice", r"(?:fesses?|bars?) (?:argent|gules|azure|sable|vert|or)|chequy|checky|szachownic(?:a|y|ę|ą)|pas(?:y|em)? heraldyczn(?:y|e|ym)|belk(?:a|i|ę|ą) heraldyczn(?:a|ie|ą)"),
    "chusty": ("Wiązane chusty", r"knotted (?:cloths?|scarves?)|nałęcz|związana chusta|wiązana chusta"),
    "chmiel": ("Chmiel", r"hop cones?|hops? in heraldry|szyszki chmielu|chmiel(?:u|em)?"),
    "wiewiorki": ("Wiewiórki", r"squirrels?|wiewiórk(?:a|i|ę|ą|ami)"),
    "zolwie": ("Żółwie", r"turtles?|tortoises?|żółw(?:ia|ie|iem|i|iami)?"),
    "delfiny": ("Delfiny", r"dolphins?|delfin(?:a|y|em|ów|ami)?"),


    "wagi": ("Wagi szalkowe", r"scales? in heraldry|balance scales?|waga szalkowa|wagi szalkowe"),
    "ksiegi": ("Księgi", r"books? in heraldry|open books?|księg(?:a|i|ę|ą|ach|ami)"),
    "jablka": ("Jabłka (owoce)", r"apples? in heraldry|jabłk(?:o|a|iem|ami)"),
    "lekawice": ("Łękawice (godło Abdank)", r"łękawic(?:a|e|ę|ą|ami)|abdank"),
    "ruszty": ("Ruszty św. Wawrzyńca", r"gridirons?|ruszt(?:u|y|em|ów|ami)?"),
    "osly": ("Osły", r"donkeys?|asses in heraldry|osioł|oś(?:lej|la|le|łem|łów)"),
    "ostrzewie": ("Ostrzewie i obcięte konary", r"tree trunks? with lopped branches|ostrzew(?:ia|ie|iem|i)?"),
    "konopie": ("Konopie", r"hemp in heraldry|konopi(?:e|i|ami)?"),
    "runo": ("Runo i skóry owcze", r"sheepskins?|fleece in heraldry|owcze runo|owczą skórę"),
    "lamparty": ("Lamparty heraldyczne (lewart)", r"leopards? in heraldry|lampart(?:a|y|em|ów|ami)?|lewart(?:a|y|em)?"),
    "kominy": ("Piece i kominy", r"chimneys? in heraldry|furnaces? in heraldry|komin(?:a|y|em|ów|ami)?|piec hutniczy"),
    "rogi_bydlece": ("Rogi bydła", r"bull horns?|buffalo horns?|róg bawoli|rogi bawole"),
    "mosty": ("Mosty", r"bridges? in heraldry|most(?:u|y|em|ów|ami)?"),
    "koscioly": ("Kościoły i kaplice", r"churches? in heraldry|chapels? in heraldry|kościół|kościoł(?:a|y|em|ów|ami)|kaplic(?:a|e|ę|ą|ami)"),

    "strzemiona": ("Strzemiona", r"stirrups? in heraldry|strzemi(?:ę|enia|eniu|eniem|on)"),
    "lampy": ("Lampy i latarnie", r"oil lamps?|lamps? in heraldry|lamp(?:a|y|ę|ą|ami) naftow(?:a|e|ą|ymi)|karbidówk(?:a|i|ę|ą)"),
    "zajace": ("Zające i króliki", r"hares?|rabbits? in heraldry|zaj(?:ąc|ąca|ące|ęcy|ęcy)|królik(?:a|i|iem|ów|ami)?"),
    "plomienie": ("Płomienie i ogień", r"flames? in heraldry|flame(?:s)? (?:gules|or|argent)|płomie(?:ń|nie|nia|niami|niem)|ognie"),

    "cegly": ("Cegły i kamienie budowlane", r"bricks? in heraldry|cegł(?:a|y|ę|ą|ami)|cegieł"),

    "kielichy": ("Kielichy i puchary", r"chalices? in heraldry|goblets? in heraldry|kielich(?:a|y|em|u|ami|ów)?|puchar(?:y|em|u|ów)?"),
    "fontanny": ("Fontanny i zdroje", r"fountains? in heraldry|fontann(?:a|y|ę|ą|ami)|zdrój herbowy"),
    "skrzydla": ("Skrzydła", r"wings? in heraldry|skrzydł(?:o|a|em|ami|ami|u) (?:orła|orle|srebrne|złote)"),
    "pierscienie": ("Pierścienie i kolczyki", r"rings? in heraldry|earrings? in heraldry|pierście(?:ń|nie|nia|ni)|kolczyk(?:i|iem|ów)?"),

}
RULES = {k: re.compile(r"(?<![\w-])(?:" + pat + r")(?![\w-])", re.I) for k, (_, pat) in MOTIFS.items()}
# A coat group or location name is not a charge. There must be a charge-specific
# category, by heraldic wording, a tincture, or an exact charge noun phrase.
IGNORE = re.compile(r"^(?:coats? of arms (?:of|from|by|in)|herbs? of|herby (?:gmin|miast|powiat)|flag|file|svg|valid|invalid|unspec|pd |cc-|gfdl|license|self-published|media |poland|polish |wikimedia|symbol|arms of)", re.I)
HERALDIC = re.compile(r"\bherald(?:ry|ic)\b|\b(?:gules|azure|argent|sable|vert|purpure|tenné|or in heraldry|proper|rampant|passant|displayed|couped|erased|naiant|salient|cabossed|statant|sejant|regardant|issuant|crowned|bottony|pat(?:t|é)ée|potent|moline|fitchy)\b|^coats? of arms with\b|^or [an ]|\bherald(?:ycz\w*|yce|yki)", re.I)
CHARGE_START = re.compile(r"^(?:(?:double[- ]headed|demi|crowned|latin|greek|maltese|patriarchal|calvary|orthodox|three|two|one|five|four|six|eight|seven)[- ]+)*", re.I)
# Shield motifs in a qualifying description, NOT generic 'Coat of arms of X',
# dates or long municipal histories. Do not mine article introductions.
BLAZON = re.compile(r"\b(?:blazon|blazonowanie|herb przedstawia|herb gminy przedstawia|w (?:polu|tarczy)(?: herbowej)?|na (?:tarczy|polu)(?: herbowej)?|godłem (?:herbu|gminy) jest|coat of arms (?:shows|depicts|features|displays)|shield (?:shows|depicts|features|displays)|(?:azure|gules|argent|sable|vert|purpure),? (?:a|an|two|three|on|per|with)\b)", re.I)
EXCLUDE_TEXT = re.compile(r"\b(?:historic|historical|former|old coat|greater coat|previous|dawny|dawnego|historyczny|poprzedni|nie zawiera|brak|bez|without|does not|not an?\b)\b", re.I)

def clean(value: str) -> str:
    """Strip HTML and canonicalize spacing without incorporating markup."""
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]*>", " ", value))).strip()

def categories(doc: dict[str, Any]) -> list[str]:
    return [c["title"].removeprefix("Category:") for c in doc.get("categories", [])]

def request(params: dict[str, str]) -> dict[str, Any]:
    """Fetch one public API batch, respecting retry delays."""
    params = {"action": "query", "format": "json", "formatversion": "2", "maxlag": "5", **params}
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "PolskiAtlasHeraldry/1.0 (https://github.com/XOOGKlastry/plots; public heraldry metadata; three concurrent workers)"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as f:
                out = json.load(f)
            if "error" in out:
                raise RuntimeError(str(out["error"]))
            return out
        except (OSError, ValueError, RuntimeError) as err:
            if i == 2:
                raise RuntimeError(f"Commons request failed: {err}") from err
            time.sleep(2 * (i + 1))
    raise AssertionError("unreachable")

def fetch_chunk(files: list[str], parent: bool = False) -> dict[str, dict[str, Any]]:
    """Get exact pages and normalize/resolve redirects, including continuation."""
    pre = "Category:" if parent else "File:"
    params = {"titles": "|".join(pre + s for s in files), "prop": "categories|categoryinfo" if parent else "categories|imageinfo",
              "cllimit": "max", "redirects": "1"}
    if not parent:
        params.update(iiprop="extmetadata", iiextmetadatafilter="ImageDescription")
    pages: dict[str, dict[str, Any]] = {}
    aliases: dict[str, str] = {}
    seen = set()
    for _ in range(20):
        data = request(params)
        q = data.get("query", {})
        for d in q.get("normalized", []) + q.get("redirects", []):
            aliases[d["from"]] = d["to"]
        for page in q.get("pages", []):
            title = page["title"]
            if title not in pages:
                pages[title] = page
            else:
                pages[title].setdefault("categories", []).extend(page.get("categories", []))
        cont = data.get("continue")
        if not cont:
            break
        sig = json.dumps(cont, sort_keys=True)
        if sig in seen:
            raise RuntimeError("repeated Commons continuation")
        seen.add(sig)
        params.update(cont)
    else:
        raise RuntimeError("too many Commons continuation pages")
    out = {}
    for name in files:
        title = pre + name
        title = title.replace("_", " ")
        for _ in range(8):
            if title not in aliases:
                break
            nxt = aliases[title]
            if nxt == title:
                break
            title = nxt
        page = pages.get(title)
        if not page or page.get("missing") or "invalid" in page:
            out[name] = {"status": "missing"}
            continue
        d = {"status": "ok", "title": title, "categories": sorted(set(categories(page)))}
        if parent:
            d["categoryinfo"] = page.get("categoryinfo", {})
        else:
            d["description"] = clean((page.get("imageinfo") or [{}])[0].get("extmetadata", {}).get("ImageDescription", {}).get("value", "") if isinstance((page.get("imageinfo") or [{}])[0].get("extmetadata", {}), dict) else "")
        out[name] = d
    return out

def load_cache(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}

def save_cache(path: Path, cache: dict[str, Any]) -> None:
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(cache, ensure_ascii=False, sort_keys=True), encoding="utf-8")
    temp.replace(path)

def fetch_all(names: list[str], path: Path, parent: bool = False) -> dict[str, Any]:
    cache = load_cache(path)
    todo = [n for n in names if n not in cache or cache[n].get("status") == "error"]
    LOG.info("%s: %d names, %d cached, %d left", "categories" if parent else "files", len(names), len(names) - len(todo), len(todo))
    chunks = [todo[i:i+BATCH] for i in range(0, len(todo), BATCH)]
    if not chunks:
        return cache
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        futures = {ex.submit(fetch_chunk, c, parent): c for c in chunks}
        for i, future in enumerate(concurrent.futures.as_completed(futures), 1):
            c = futures[future]
            try:
                cache.update(future.result())
            except RuntimeError as err:
                LOG.warning("Batch failed: %s (%d names)", err, len(c))
                cache.update({n: {"status": "error"} for n in c})
            save_cache(path, cache)
            if i % 5 == 0 or i == len(chunks):
                LOG.info("%s %d/%d batches", "categories" if parent else "files", i, len(chunks))
    return cache

def motif_matches(text: str) -> set[str]:
    # 'crossed' is not a cross: token boundary ensures it is not matched.
    text = re.sub(r"\bcrown of thorns\b|\bkoron[aąy] cierniow\w*\b", "", text, flags=re.I)
    return {k for k, pat in RULES.items() if pat.search(text)}

def category_tags(category: str) -> set[str]:
    if IGNORE.search(category):
        return set()
    # Commons charge categories such as 'Cross bottony or', 'Griffins gules'
    # and 'Or a lion gules' can lack the word 'heraldry'. Require heraldic
    # grammar or a charge at the beginning of a short charge-like category.
    tags = motif_matches(category)
    if not tags:
        return set()
    if HERALDIC.search(category):
        return tags
    if re.search(r"\b(?:or|argent|gules|azure|sable|vert|purpure|cendrée)$", category, re.I):
        return tags
    return set()

def description_tags(description: str) -> set[str]:
    # Only explicit short blazon language in the exact file's description.
    # A town name like Orły/Gryfino is never itself evidence of a motif.
    if not description or len(description) > 1600 or EXCLUDE_TEXT.search(description):
        return set()
    m = BLAZON.search(description)
    if not m:
        return set()
    return motif_matches(description[m.start():])

# Official description verified separately by the Atlas root; these only refer
# to the current municipal shield, not historical or greater coats of arms.
OFFICIAL = {
    "0210062": (["drzewa"], "https://www.gminaplaterowka.pl/a,1354,symbole-gminy-platerowka"),
    "2261011": (["krzyze", "korony"], "https://media.gdansk.pl/komunikaty/670172/wiwat-gdansk"),
    "3262011": (["gryfy", "korony"], "https://bip.um.szczecin.pl/UMSzczecinBIP/files/C6A5C88F67114416BC23475310C6DE38/Statut%20Miasta%20-%20Za%C5%82%C4%85cznik%20nr%205.pdf#page=1"),
    "1661011": (["orly", "krzyze"], "https://www.opole.pl/sites/default/files/field_header_image/Serwisy%20miejskie%20logo/Herb%20i%20logo%20Opola/Ksiega%20Znaku%20Herb%20Miasta%20Opola%20Przebojowe.pdf#page=4"),
    "2469011": (["mloty"], "https://katowice.eu/czas-wolny/o-miescie/symbole-miasta"),
    "2477011": (["rogi"], "https://umtychy.pl/media/get/10016936#page=17"),
    "2411022": (["drzewa"], "https://www.kornowac.pl/nasza-gmina/herb.html"),
    "2405042": (["konie"], "https://pilchowice.pl/historia-herbu/"),
    "2415052": (["orly"], "https://www.godow.pl/o-gminie/herb-i-flaga-logo"),
    "2415011": (["krzyze", "wieze"], "https://www.pszow.pl/strona-4215-herb.html"),
    "2417032": (["krzyze", "korony", "drzewa"], "https://gilowice.pl/nasza-gmina/herb-gminy"),
    "2405032": (["wieze", "klosy"], "https://gieraltowice.pl/152/herb-gminy-gieraltowice.html"),
    "2408042": (["orly", "miecze"], "https://ornontowice.pl/gmina/symbole/herb-i-flaga-gminy/"),
    "2405021": (["wieze"], "https://www.pyskowice.pl/prezentacja-gminy/herb.html"),
    "2005022": (["wieze", "zubry"], "https://cms-v2-files.idcom-jst.pl/sites/255/cms/szablony/8150/pliki/glos_bialowiezy_wrzesien_2023.pdf#page=1"),
}

def verified_visual(manifest: dict[str, Any]) -> dict[str, Any]:
    """Bind observations to the actual exact cached asset bytes."""
    path=ROOT/"scripts/herby_motywy_wizualne.json"
    if not path.exists(): return {}
    out={}
    snapshot=json.loads(path.read_text(encoding="utf-8"))
    positive=snapshot["entries"]
    remote={}
    for part in sorted((ROOT/"scripts/herby_motywy_zdalne").glob("*.json")):
        doc=json.loads(part.read_text(encoding="utf-8"))
        if doc.get("version")!=1 or set(remote).intersection(doc["entries"]):
            raise ValueError(f"Invalid or duplicate remote evidence: {part.name}")
        remote.update(doc["entries"])
    for k,row in snapshot.get("reviewed",positive).items():
        e=manifest.get(k, {})
        if e.get("file") != row["file"]: continue
        if e.get("pack") and row.get("kind")!="commons":
            with (ROOT/"docs/data"/e["pack"]).open("rb") as f:
                f.seek(e["offset"])
                payload=f.read(e["length"])
        elif row.get("kind")=="local" and e.get("plik")==f"herby/gminne/{k}.webp":
            # Exact committed local municipal artwork, never a caller-provided arbitrary path.
            payload=(ROOT/"docs/data"/e["plik"]).read_bytes()
            if payload[:4]!=b"RIFF" or payload[8:12]!=b"WEBP":continue
        elif not e.get("pack") and row.get("kind")=="commons":
            r=remote.get(k,{})
            src=urllib.parse.urlsplit(r.get("source","")); thumb=urllib.parse.urlsplit(r.get("thumbUrl",""))
            if (r.get("file")!=e["file"] or r.get("sha256")!=row["sha256"] or
                not isinstance(r.get("pageid"),int) or r["pageid"]<=0 or
                src.scheme!="https" or src.hostname!="commons.wikimedia.org" or
                thumb.scheme!="https" or thumb.hostname not in {"upload.wikimedia.org","thumb.wikimedia.org"} or
                not re.fullmatch(r"[a-f0-9]{40}",r.get("originalSha1","")) or not r.get("timestamp") or
                not re.fullmatch(r"[a-f0-9]{64}",r.get("downloadSha256","")) or
                not re.match(r"^(Public domain|PD|CC0|CC BY|CC-BY|GFDL)",r.get("license",""),re.I)):
                LOG.warning("Invalid remote evidence for %s",k);continue
            payload=base64.b64decode(r["src"],validate=True)
            if payload[:4]!=b"RIFF" or payload[8:12]!=b"WEBP":continue
        else: continue
        if hashlib.sha256(payload).hexdigest() == row["sha256"]:
            found = positive.get(k)
            if found and any(found.get(field) != row.get(field) for field in ("file", "sha256", "kind")):
                raise ValueError(f"Positive observation does not match reviewed image: {k}")
            out[k] = found or {"motifs": []}
        else: LOG.warning("Visual observation invalidated for changed asset: %s", k)
    return out

def official_visual_row(k: str, file: str, visual: dict[str, Any]) -> dict[str, Any] | None:
    """A manually reviewed exact image plus a current municipal/official source."""
    proof = visual.get(k, {})
    if not proof.get("verifiedOfficial"):
        return None
    tags = sorted(set(proof.get("motifs", [])))
    source = proof.get("reviewSource", "")
    url = urllib.parse.urlsplit(source)
    if not tags or not set(tags).issubset(MOTIFS) or url.scheme != "https" or not url.hostname:
        raise ValueError(f"Invalid official visual review: {k}")
    return {"status": "official", "motifs": tags, "source": source, "file": file,
            "visualReviewed": True, "visualMotifs": tags}


def merge_wikipedia(rows: dict[str, Any], manifest: dict[str, Any]) -> dict[str, Any]:
    """Bind reviewed article motifs to exactly the same assigned crest file and TERYT.

    The article index also records different-file candidates, but they never
    contribute motifs. A revised asset invalidates the association until reviewed.
    Wikipedia is a source description, not a visual or official verification.
    """
    filename=ROOT/"scripts/herby_motywy_wikipedia.json"
    if not filename.exists(): return rows
    doc=json.loads(filename.read_text(encoding="utf-8"))
    if doc.get("version")!=1: raise ValueError("Invalid Wikipedia source index")
    for k,row in rows.items():
        # Regeneration must not silently accumulate stale article tags.
        old_wiki=set(row.pop("wikiMotifs",[]))
        row.pop("wikiArticle",None)
        if old_wiki:
            other=set(row.get("visualMotifs",[]))|set(row.get("metadataMotifs",[]))
            if row.get("status")=="official": other.update(row.get("motifs",[]))
            if other: row["motifs"]=sorted(other)
            else: row.pop("motifs",None); row["status"]="unclassified"
            row["evidence"]=sorted(set(row.get("evidence",[]))-{"opis Wikipedii"})
        w=doc["entries"].get(k)
        if not w: continue
        file=manifest.get(k,{}).get("file")
        if w.get("atlasFile")!=file: continue
        if not isinstance(w.get("revid"),int) or w["revid"]<=0 or not isinstance(w.get("title"),str) or not w["title"].startswith("Herb "): raise ValueError(f"Invalid Wikipedia reference: {k}")
        article={"title":w["title"],"url":"https://pl.wikipedia.org/w/index.php?oldid="+str(w["revid"]),"match":w["match"]}
        row["wikiArticle"]=article
        tags=set(w.get("motifs",[]))
        if not tags: continue
        if (w["match"]!="exact" or not w.get("descriptionReviewed") or
            not isinstance(file,str) or w["wikiFile"].replace("_"," ").casefold()!=file.replace("_"," ").casefold() or
            not tags.issubset(MOTIFS)):
            raise ValueError(f"Unverified Wikipedia motif evidence: {k}")
        if row.get("status") in {"no-image","local-or-unverified","official"}: continue
        row["wikiMotifs"]=sorted(tags)
        row["motifs"]=sorted(set(row.get("motifs",[]))|tags)
        row["evidence"]=sorted(set(row.get("evidence",[]))|{"opis Wikipedii"})
        if row.get("status")!="visual": row["status"]="tagged"
    return rows


def classify(manifest: dict[str, Any], ids: list[str], files: dict[str, Any], parents: dict[str, Any], checked: str) -> dict[str, Any]:
    """Positive evidence only; unclassified is not motif absence."""
    rows = {}
    visual=verified_visual(manifest)
    for k in sorted(ids):
        e = manifest.get(k)
        if not e:
            rows[k] = missing_row(k)
            continue
        f = e["file"]
        supported = official_visual_row(k, f, visual)
        if supported:
            rows[k] = supported
            continue
        if k in OFFICIAL:
            tags, source = OFFICIAL[k]
            rows[k] = {"status": "official", "motifs": sorted(tags), "source": source, "file": f}
            continue
        vtags=set(visual.get(k,{}).get("motifs",[]))
        if e.get("plik") or re.search(r"nieoficjalny|logo gminy|nie potwierdziliśmy uchwały", e.get("note", ""), re.I) or re.search(r"\b(?:flag|flaga)\b", f, re.I):
            rows[k] = {"status": "local-or-unverified", "file": f}
            if e.get("source","").startswith("https://"): rows[k]["source"]=e["source"]
            continue
        info = files.get(f, {"status": "error"})
        if info["status"] != "ok":
            rows[k] = {"status": info["status"], "file": f}
            if e.get("source","").startswith("https://"): rows[k]["source"]=e["source"]
            continue
        metadata_tags = set()
        evidence = set()
        if vtags: evidence.add("oględziny wizerunku")
        evidence_categories = set()
        for c in info["categories"]:
            found = category_tags(c)
            if found:
                metadata_tags.update(found)
                evidence.add("kategoria pliku")
                evidence_categories.add(c)
            # A local group can include historical or larger variants: only
            # inherit its categories when it has exactly one file/zero subcats.
            p = parents.get(c, {})
            ci = p.get("categoryinfo", {})
            if p.get("status") == "ok" and ci.get("files") == 1 and ci.get("subcats") == 0:
                inherited = set().union(*(category_tags(x) for x in p.get("categories", [])))
                if inherited:
                    metadata_tags.update(inherited)
                    evidence.add("jednoplikowa kategoria nadrzędna")
                    evidence_categories.update(x for x in p.get("categories", []) if category_tags(x))
        text_tags = description_tags(info.get("description", ""))
        if text_tags:
            metadata_tags.update(text_tags)
            evidence.add("opis pliku")
        tags=metadata_tags|vtags
        rows[k] = {"status": "visual" if vtags else "tagged" if tags else "unclassified", "file": f}
        if k in visual: rows[k]["visualReviewed"]=True
        if tags:
            rows[k].update(motifs=sorted(tags), evidence=sorted(evidence))
            if vtags: rows[k]["visualMotifs"]=sorted(vtags)
            if metadata_tags: rows[k]["metadataMotifs"]=sorted(metadata_tags)
            if evidence_categories: rows[k]["categories"]=sorted(evidence_categories)
    return {"version": 1, "checked": checked, "metadataChecked":checked, "method": "Dodatnie wskazania: oficjalne opisy, oględziny wybranych obrazów oraz automatyczne dopasowanie motywów do kategorii i krótkich opisów tych samych plików Wikimedia Commons. Sprawdzone opisy osobnych artykułów Wikipedii dopasowano do dokładnego pliku i TERYT. Brak wskazania nie oznacza braku symbolu.",
            "motifs": {k: n for k, (n, _) in MOTIFS.items()}, "entries": merge_wikipedia(rows,manifest)}

def update_visual_only(base: dict[str, Any], manifest: dict[str, Any], ids: list[str], checked: str) -> dict[str, Any]:
    """Merge a review batch with the existing published positive evidence.

    No new source requests; preserve direct metadata tags/categories for the
    exact same current file. A changed image hash invalidates only visual
    observations; a changed file or TERYT does not inherit anyone else's tags.
    """
    if base.get("version")!=1 or "metadataChecked" not in base:
        raise ValueError("Expected the current published metadata snapshot")
    old=base["entries"]
    visual=verified_visual(manifest)
    rows={}
    for k in sorted(ids):
        e=manifest.get(k)
        if not e: rows[k]=missing_row(k); continue
        f=e["file"]
        supported=official_visual_row(k, f, visual)
        if supported:
            rows[k]=supported
            continue
        if k in OFFICIAL:
            tags,source=OFFICIAL[k]
            rows[k]={"status":"official","motifs":sorted(tags),"source":source,"file":f}
            continue
        row=dict(old.get(k,{}))
        if row.get("file")!=f:
            rows[k]={"status":"unclassified","file":f}
            continue
        if row.get("status") in {"local-or-unverified","missing","error"}:
            rows[k]=row
            continue
        metadata=set(row.get("metadataMotifs",[]))
        visual_tags=set(visual.get(k,{}).get("motifs",[]))
        tags=metadata|visual_tags
        evidence=set(row.get("evidence",[]))-{"oględziny wizerunku"}
        if visual_tags: evidence.add("oględziny wizerunku")
        row["status"]="visual" if visual_tags else "tagged" if metadata else "unclassified"
        for field in ("motifs","evidence","visualReviewed","visualMotifs","metadataMotifs"):
            row.pop(field,None)
        if k in visual: row["visualReviewed"]=True
        if tags: row.update(motifs=sorted(tags), evidence=sorted(evidence))
        if visual_tags: row["visualMotifs"]=sorted(visual_tags)
        if metadata: row["metadataMotifs"]=sorted(metadata)
        rows[k]=row
    return {**base,"method":base["method"].split(" Sprawdzone opisy osobnych artykułów")[0]+ " Sprawdzone opisy osobnych artykułów Wikipedii dopasowano do dokładnego pliku i TERYT.","checked":checked,"motifs":{k:n for k,(n,_) in MOTIFS.items()},"entries":merge_wikipedia(rows,manifest)}

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cache-dir", type=Path)
    ap.add_argument("--visual-only", action="store_true", help="merge new visual observations with the published evidence without API requests")
    ap.add_argument("--checked", required=True, help="date of metadata snapshot, YYYY-MM-DD")
    ap.add_argument("--no-fetch", action="store_true", help="rebuild solely from cached responses")
    ap.add_argument("--allow-partial", action="store_true", help="explicitly publish a partial metadata snapshot if requests failed")
    args = ap.parse_args()
    manifest = json.loads((ROOT / "docs/data/municipality-crests.json").read_text(encoding="utf-8"))["entries"]
    groups = json.loads((ROOT / "docs/data/herby/barwy.json").read_text(encoding="utf-8"))
    ids = sorted(k for group in groups.values() for k in group)
    assert len(ids) == len(set(ids)) and set(manifest).issubset(ids)
    result = ROOT / "docs/data/herby/motywy.json"
    if args.visual_only:
        if not result.exists(): raise ValueError("No previous published index")
        out=update_visual_only(json.loads(result.read_text(encoding="utf-8")),manifest,ids,args.checked)
    else:
        if args.cache_dir is None: ap.error("--cache-dir is required unless --visual-only")
        args.cache_dir.mkdir(parents=True, exist_ok=True)
        names = sorted({e["file"] for e in manifest.values() if not e.get("plik")})
        p1, p2 = args.cache_dir/"files.json", args.cache_dir/"parents.json"
        files = load_cache(p1) if args.no_fetch else fetch_all(names, p1)
        # Exact place categories only; no aggregate geography or recursion.
        names2 = sorted({c for info in files.values() if info["status"] == "ok" for c in info["categories"]
                         if c.startswith("Coats of arms of ") and not re.search(r"Voivodeship|Poland|cities|villages|gminas|counties|districts|former|historical", c)})
        parents = load_cache(p2) if args.no_fetch else fetch_all(names2, p2, True)
        if not args.allow_partial and (any(files.get(n,{}).get("status") not in {"ok","missing"} for n in names)
                or any(parents.get(n,{}).get("status") not in {"ok","missing"} for n in names2)):
            raise RuntimeError("Incomplete metadata snapshot: retry failed requests or explicitly use --allow-partial")
        out=classify(manifest,ids,files,parents,args.checked)
    temp = result.with_suffix(".tmp")
    temp.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8")
    temp.replace(result)
    from collections import Counter
    LOG.info("Gminas %d; states %s", len(ids), dict(Counter(e["status"] for e in out["entries"].values())))
    LOG.info("Motifs %s", dict(Counter(t for e in out["entries"].values() for t in e.get("motifs", []))))

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    main()
