/* Asystent mapy: rozpoznawanie poleceń według schematów (bez AI). Działa w przeglądarce i w node. */
(function (root) {
  'use strict';
  const fold = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  const LAYERS = [["gpz", /\bgpz\b|stacj\w* (elektro)?energetyczn/], ["pomniki", /pomnik\w* histori/], ["grodziska", /grodzisk/], ["zabytki", /zabytk/]];
  const num = s => parseFloat(String(s).replace(/\s/g, "").replace(",", "."));
  const RAD = /(\d+(?:[.,]\d+)?)\s*(km|kilometr\w*|m|metr\w*)(?![a-ząćęłńóśźż])/i;
  function radius(text) { const m = text.match(RAD); if (!m) return null; return { m: num(m[1]) * (/^k/i.test(m[2]) ? 1000 : 1), raw: m[0] }; }
  const clean = s => s.replace(/[?!]+$/, "").replace(/\.$/, "").replace(/\s+/g, " ").trim()
    .replace(/^(?:(?:wokół|wokol|od|przy|koło|kolo|dla|do|na mapie|w pobliżu|w poblizu|obok)\s+)+/i, "")
    .replace(/\s+(?:i|oraz|a potem|potem)$/i, "").trim();
  function parse(input) {
    let t = String(input).trim().replace(/\s+/g, " "); const f = fold(t);
    if (!t) return null;
    if (/^(wyczysc|usun wszystko|od nowa|reset)/.test(f)) return { cmd: "clear" };
    if (/^(pomoc|help|co umiesz|jak (to )?dzial|jak uzyw)/.test(f)) return { cmd: "help" };
    // warstwy: włącz / wyłącz
    if (/^(wlacz|wylacz|ukryj|schowaj|dodaj warstw|pokaz warstw)/.test(f)) {
      const l = LAYERS.find(x => x[1].test(f));
      return l ? { cmd: "layer", layer: l[0], on: !/^(wylacz|ukryj|schowaj)/.test(f) } : { cmd: "unknown", why: "layer" };
    }
    // odległość z A do B
    let m = t.match(/(?:odległość|odleglosc|jak daleko(?:\s+jest)?|ile (?:jest )?(?:km|kilometrów|kilometrow))\s+(?:jest\s+)?(?:z|ze|od)\s+(.+?)\s+(?:do|a)\s+(.+)/i)
      || t.match(/(?:odległość|odleglosc)\s+(?:między|miedzy|pomiędzy)\s+(.+?)\s+(?:i|a|oraz)\s+(.+)/i);
    if (m) return { cmd: "distance", a: clean(m[1]), b: clean(m[2]) };
    const r = radius(t);
    // bufor (także „pokaż X i zrób bufor 200 m”)
    if (/bufor|okrag|kolo o promieniu/.test(f)) {
      let rest = r ? t.replace(r.raw, " ") : t;
      rest = rest.replace(/\bo promieniu\b|\bpromień\b|\bpromien\b/gi, " ")
        .replace(/(?:^|\s)(?:i\s+|oraz\s+|a potem\s+)?(?:zrób|zrob|narysuj|dodaj|utwórz|utworz|wyznacz|pokaż|pokaz|wskaż|wskaz|znajdź|znajdz)(?=\s|$)/gi, " ")
        .replace(/(?:^|\s)(?:bufor\w*|okrąg|okrag)(?=\s|$)/gi, " ");
      return { cmd: "buffer", radius: r && r.m, place: clean(rest) };
    }
    // co jest w promieniu
    const what = /zabytk|pomnik|grodzisk|gpz|co (jest|sie znajduje|lezy|mamy)/.test(f);
    if (what && (r || /w poblizu|w okolicy/.test(f))) {
      const kinds = LAYERS.filter(x => x[1].test(f)).map(x => x[0]);
      let rest = (r ? t.replace(r.raw, "§") : t.replace(/w pobliżu|w okolicy/i, "§"));
      rest = rest.slice(rest.indexOf("§") + 1);
      return { cmd: "nearby", radius: r ? r.m : 2000, kinds: kinds.length ? kinds : ["zabytki", "pomniki", "grodziska", "gpz"], place: clean(rest) };
    }
    m = t.match(/^(?:pokaż|pokaz|znajdź|znajdz|wskaż|wskaz|idź do|idz do|przejdź do|przejdz do|zaznacz|gdzie (?:jest|leży|lezy|urodził\w* się))\s+(.+)/i);
    if (m) { const born = /^gdzie urodził/i.test(t); return { cmd: "show", place: (born ? "miejsce urodzenia " : "") + clean(m[1]) }; }
    if (t.split(" ").length <= 4 && !/^(zrób|zrob|policz|ile|czy|dlaczego)/i.test(t)) return { cmd: "show", place: clean(t) };
    return { cmd: "unknown" };
  }
  /* Sprowadzanie odmienionych nazw do mianownika: kandydaci porównywani ze słownikiem nazw gmin. */
  const ENDS = [["ie", ["", "a", "o"]], ["niu", ["ń", "n"]], ["iu", ["", "e"]], ["u", ["", "o", "a", "e"]], ["ia", [""]], ["ich", ["ie"]], ["ych", ["e"]], ["y", ["a", "", "e"]], ["i", ["", "a", "e", "ia"]], ["ą", ["a"]], ["ę", ["a"]], ["a", ["", "o", "e"]], ["em", ["", "o", "e"]],
    ["ej", ["a"]], ["im", ["i", "ie"]], ["ym", ["y", "e"]], ["iego", ["i", "ie"]], ["ego", ["y", "e"]], ["ach", ["y", "e", "i", "ice"]], ["ami", ["y", "e", "i"]], ["ami", ["ice"]], ["ic", ["ice"]], ["", ["y", "e", "i"]], ["ów", ["y", "ów"]],
    ["dzie", ["d", "da", "dź"]], ["cie", ["t", "ta", "ć"]], ["rze", ["r", "ra"]], ["le", ["ł", "ła", "l", "le"]], ["ce", ["ka"]], ["dze", ["ga"]], ["sie", ["s", "sa", "ś"]], ["zie", ["z", "za", "ź"]], ["nie", ["n", "na", "ń"]], ["wie", ["w", "wa"]]];
  function wordForms(w) {
    const out = new Set([w]), low = w.toLowerCase();
    for (const [e, reps] of ENDS) if (low.endsWith(e) && low.length - e.length >= 2) for (const r of reps) out.add(w.slice(0, w.length - e.length) + r);
    for (const x of [...out]) { // wymiana o/ó, ę/ą (Krakowa → Kraków, Dębem → Dąb)
      const v = x.replace(/o(?=[^aeiouyąęó]{1,2}$)/i, "ó"); if (v !== x) out.add(v);
      const z = x.replace(/ę(?=[^aeiouyąęó]{1,2}$)/i, "ą"); if (z !== x) out.add(z);
      const k = x.replace(/dz$/i, "dź"); if (k !== x) out.add(k);
    }
    return [...out];
  }
  const SPECIAL = { bialymstoku: "Białystok", bialegostoku: "Białystok", sosnowca: "Sosnowiec", sosnowcu: "Sosnowiec", lodzi: "Łódź", zor: "Żory", zorach: "Żory", zorami: "Żory", wloszech: "Włochy", rudzie: "Ruda", gdansku: "Gdańsk", kielc: "Kielce", tychow: "Tychy", gorze: "Góra" };
  /* names: Map(fold(nazwa) → nazwa). Zwraca nazwę w mianowniku albo null. */
  function lemmaName(phrase, names) {
    const whole = fold(phrase); if (names.has(whole)) return names.get(whole);
    if (SPECIAL[whole]) return SPECIAL[whole];
    const parts = phrase.split(/([ -])/); if (parts.length > 7) return null;
    let combos = [""];
    for (let i = 0; i < parts.length; i++) {
      const opts = i % 2 ? [parts[i]] : [...(SPECIAL[fold(parts[i])] ? [SPECIAL[fold(parts[i])]] : []), ...wordForms(parts[i])];
      combos = combos.flatMap(c => opts.map(o => c + o)).slice(0, 4000);
    }
    // najpierw zgodność z polskimi znakami, potem bez nich
    const hits = combos.filter(c => names.has(fold(c)));
    const exact = hits.find(c => names.get(fold(c)).toLowerCase() === c.toLowerCase());
    return exact ? names.get(fold(exact)) : hits.length ? names.get(fold(hits[0])) : null;
  }
  const API = { parse, lemmaName, wordForms, fold };
  if (typeof module !== "undefined") module.exports = API; else root.Asystent = API;
})(this);
