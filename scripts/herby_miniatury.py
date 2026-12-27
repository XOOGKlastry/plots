"""Pack exact cached crest bytes for the motif selector; no generated shields."""
from __future__ import annotations
import base64
import hashlib
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs/data"
# Representative positively identified municipality per motif, checked visually.
SAMPLES = {
    "orly":"2410053","gryfy":"2214011","lwy":"1002011","jelenie":"0261011",
    "konie":"1434011","niedzwiedzie":"3022053","kozy":"0663011","ryby":"2473011",
    "smoki":"1262011","barany":"1418043","byki":"2202011","zubry":"3063011",
    "zbiki":"1421021","koguty":"0215011","pelikany":"1005011","labedzie":"3208011",
    "mewy":"2264011","kruki":"0203011","korony":"2261011","krzyze":"2861011",
    "miecze":"2479011","klucze":"1402011","rogi":"2477011","wieze":"2209011",
    "mloty":"2469011","statki":"1061011","drzewa":"0265011","kwiaty":"1607053",
    "klosy":"2412013","gwiazdy":"1263011","ksiezyc":"1864011","slonce":"2601013",
    "dziki":"0610033","bobry":"1434113","jednorozce":"2803043","wrony":"3024083",
    "anioly":"1206123","podkowy":"2002063","topory":"2801011","kola":"3009011",
    "wilki":"0208103",
    "lisy":"3212012",
    "psy":"0810043",
    "ptaki":"3209042",
    "raki":"0612012",
    "pszczoly":"0402062",
    "weze":"0618022",
    "postacie":"0224013",
    "litery":"0620043",
    "strzaly":"1007052",
    "liscie":"1004043",
    "fale":"2203072",
    "gory":"0807053",
    "serca":"0208051",
    "dzwony":"2201012",
    "kotwice":"3204073",
    "mlyny":"0601042",
    "poroze":"0812023",
    "muszle":"1015013",
    "glowy":"2470011",
    "oko":"1434093",
    "mitry":"1418063",
    "pastoraly":"0405022",
    "winogrona":"3031023",
    "mury":"2209011",
    "dlonie":"0402011",
    "szable":"0610012",
    "kopie":"0620072",
    "helmy":"2408021",
    "narzedzia_rolnicze":"2415031",
    "losie":"2002133",
    "nietoperze":"2007052",
    "pasy":"1435053",
    "chusty":"1423043",
    "chmiel":"2604043",
    "wiewiorki":"0416042",
    "zolwie":"1436032",
    "delfiny":"1430042",

    "wagi":"0216022",
    "ksiegi":"0664011",
    "jablka":"1406012",
    "lekawice":"2010082",
    "ruszty":"3006013",
    "osly":"1818053",
    "ostrzewie":"3010073",
    "konopie":"2404072",
    "runo":"1210082",
    "lamparty":"0614072",
    "kominy":"1017042",
    "rogi_bydlece":"1813042",
    "mosty":"1403132",
    "koscioly":"2407022",

    "strzemiona":"1204073",
    "lampy":"1807012",
    "zajace":"0209073",
    "plomienie":"1432063",

    "cegly":"1609123",
    "kielichy":"0603082",
    "fontanny":"2601052",
    "skrzydla":"3013062",
    "pierscienie":"0804032",


}
def main() -> None:
    manifest = json.loads((DATA/"municipality-crests.json").read_text(encoding="utf-8"))["entries"]
    motifs = json.loads((DATA/"herby/motywy.json").read_text(encoding="utf-8"))
    names = {g["k"]:g["n"] for g in json.loads((DATA/"gminy.json").read_text(encoding="utf-8"))["gminy"]}
    # Remote previews must be the same verified bytes used for review.
    reviewed = json.loads((ROOT/"scripts/herby_motywy_wizualne.json").read_text(encoding="utf-8"))["reviewed"]
    remote = {}
    for part in sorted((ROOT/"scripts/herby_motywy_zdalne").glob("*.json")):
        evidence = json.loads(part.read_text(encoding="utf-8"))
        if evidence.get("version") != 1 or set(remote).intersection(evidence["entries"]):
            raise ValueError(f"duplicate or invalid evidence: {part.name}")
        remote.update(evidence["entries"])
    out = {}
    for motif,k in sorted(SAMPLES.items()):
        row=motifs["entries"][k]; e=manifest[k]
        if motif not in row.get("motifs",[]) or row.get("file")!=e["file"]:
            raise ValueError(f"unverified preview for {motif}: {k}")
        if e.get("pack"):
            with (DATA/e["pack"]).open("rb") as f:
                f.seek(e["offset"]); b=f.read(e["length"])
        else:
            proof=remote.get(k, {})
            review=reviewed.get(k, {})
            if proof.get("file") != e["file"] or review.get("kind") != "commons" or proof.get("sha256") != review.get("sha256"):
                raise ValueError(f"unverified remote preview for {motif}: {k}")
            b=base64.b64decode(proof["src"], validate=True)
            if hashlib.sha256(b).hexdigest() != proof["sha256"]:
                raise ValueError(f"remote preview hash mismatch for {motif}: {k}")
        if b[:4]!=b"RIFF" or b[8:12]!=b"WEBP": raise ValueError(f"invalid preview for {k}")
        out[motif]={"k":k,"n":names[k],"file":e["file"],"sha256":hashlib.sha256(b).hexdigest(),
                    "src":"data:image/webp;base64,"+base64.b64encode(b).decode("ascii")}
    path=DATA/"herby/miniatury.json"
    path.write_text(json.dumps({"version":1,"entries":out},ensure_ascii=False,separators=(",",":"),sort_keys=True)+"\n",encoding="utf-8")

if __name__=="__main__":
    main()
