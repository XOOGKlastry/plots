/* Opowieści, seria czwarta: wyspy, miasta zbudowane od zera, miasta przecięte granicą i tablice rejestracyjne.
   Zdjęcia: data/opowiesci/kolejne.json (foto, klucze z przedrostkiem z_), okładki: img/opowiesci/<id>.webp. Narzędzia (H) pochodzą z opowiesci-nowe.js. */
window.OPOWIESCI_CZWARTE = function (ctx, H) {
  "use strict";
  const { krok } = H;
  const k = kol => (title, o) => krok(title, { ...o, x: (o.x || []).map(([a, b, l, r]) => [[a, b], l, kol, r || ((o.x || []).length > 4 ? 6 : 8)]) });
  // kadr mapy wokół punktu: d stopni szerokości w każdą stronę
  const v = (lon, lat, d = .18) => [[lon - d * 1.6, lat - d], [lon + d * 1.6, lat + d]];

  const A = k("#1098ad");
  // Świnoujście: https://www.swinoujscie.pl/artykul/nasze-miasto
  // Sobieszewo: https://www.gdansk.pl/urzad-miejski/wydzial-ekologii-i-energetyki/Historia-Wyspy-Sobieszewskiej,a,3839
  const opWyspy = [
    A("Kraj pełen wysp", { f: "z_swinoujscie", n: "Świnoujście z lotu ptaka", x: [[14.4889, 53.9542, "Wolin"], [14.2, 53.93, "Uznam"], [18.8711, 54.336, "Wyspa Sobieszewska"], [17.3778, 52.5272, "Ostrów Lednicki"], [16.9486, 52.4103, "Ostrów Tumski"], [17.9958, 53.1222, "Wyspa Młyńska"]], t: "Polska nie kojarzy się z wyspami, a jest ich sporo: na morzu, w zalewach, na jeziorach i na rzekach w środku miast. Świnoujście leży na 44 wyspach. Zamieszkane są trzy: Uznam, Wolin i Karsibór." }),
    A("Największa polska wyspa", { f: "z_wolin", n: "Klif w Wolińskim Parku Narodowym", x: [[14.4889, 53.9542, "Woliński Park Narodowy"], [14.6, 53.84, "Wolin"]], view: v(14.55, 53.88, .2), t: "Wolin ma około 265 km² i jest największą wyspą w Polsce. Od lądu oddziela go wąska Dziwna, a od Uznamu Świna. Na północy wysokie klify Wolińskiego Parku Narodowego spadają prosto do morza." }),
    A("Wyspa na dwa kraje", { f: "z_uznam", n: "Plaża na Uznamie", x: [[14.2475, 53.9078, "Świnoujście"], [14.165, 53.94, "Ahlbeck (Niemcy)"]], view: v(14.15, 53.92, .16), t: "Większość Uznamu należy do Niemiec. Polska ma tylko wschodni skrawek z częścią Świnoujścia. Granica przecina plażę, więc nad morzem można przejść pieszo z Polski do niemieckiego Ahlbecku." }),
    A("Jak półwysep stał się wyspą", { sym: { typ: "schemat", rodzaj: "delta", alt: "Schemat: Wisła Śmiała po zachodniej stronie półwyspu od 1840 r.; Przekop Wisły od wschodu od 1895 r., wtedy powstała wyspa.", sceny: [[4800,1840,"curious","1840: woda przebija wydmy. Sobieszewo nadal jest półwyspem"],[5300,1895,"curious","31 marca 1895: Przekop Wisły odcina półwysep także od wschodu"]], u: "Schemat pokazuje kolejność powstania odnóg, nie dokładny przebieg dawnych koryt." }, f: "z_sobieszewo", n: "Plaża w Sobieszewie", x: [[18.8711, 54.336, "Wyspa Sobieszewska"], [18.79, 54.36, "Wisła Śmiała"]], view: v(18.85, 54.33, .12), t: "Zimą 1840 r. Wisła przebiła się przez wydmy pod Górkami. Powstała Wisła Śmiała, ale dzisiejsza wyspa była jeszcze półwyspem. Dopiero otwarcie Przekopu Wisły koło Świbna 31 marca 1895 r. odcięło ją od lądu od wschodu. Dziś to dzielnica Gdańska." }),
    A("Wyspa pierwszych Piastów", { f: "z_lednica", n: "Ruiny grodu na Ostrowie Lednickim", x: [[17.3785, 52.5275, "Ostrów Lednicki"]], at: [17.3785, 52.5275], km: .55, mapa: 8, orto: 1, t: "Na wyspie na jeziorze Lednica Mieszko I miał gród z kamiennym pałacem i kaplicą. Część historyków sądzi, że właśnie tu mógł przyjąć chrzest w 966 r. Na wyspę płynie się promem." }),
    A("Katedra na wyspie", { f: "z_ostrow", n: "Ostrów Tumski w Poznaniu na dawnej widokówce", x: [[16.94861, 52.41167, "Ostrów Tumski"]], at: [16.9486, 52.4113], km: .8, mapa: 2.1, orto: 1, t: "Między Wartą a Cybiną w Poznaniu stoi najstarsza katedra w Polsce. Według tradycji pochowano w niej pierwszych władców: Mieszka I i Bolesława Chrobrego." }),
    A("Wyspa w środku miasta", { f: "z_mlynska", n: "Wyspa Młyńska w Bydgoszczy", x: [[17.9958, 53.1222, "Wyspa Młyńska"]], at: [17.9958, 53.1222], km: .35, mapa: 4, orto: 1, t: "W Bydgoszczy między Brdą a Młynówką leży Wyspa Młyńska. Kiedyś stały tu młyny i spichrze. Dziś są muzea i park, a latem ludzie leżą na trawie kilka kroków od Starego Rynku." })];

  const B = k("#364fc7");
  const opPlan = [
    B("Miasto, które narysowano", { f: "z_zamosc", n: "Ratusz w Zamościu", x: [[23.25258, 50.7175, "Zamość"]], at: [23.25258, 50.7175], km: 1, mapa: 2.6, orto: 1, f2: ["z_zamosc1635", "Twierdza Zamość na rycinie z XVII w."], t: "W 1580 r. kanclerz Jan Zamoyski postanowił zbudować miasto od zera. Plan zrobił włoski architekt Bernardo Morando. Rynek, ratusz, pałac i twierdza powstały w jednym projekcie. Od 1992 r. stare miasto jest na liście UNESCO." }),
    B("Miasto od nazwiska wynalazcy", { f: "z_zyrardow", n: "Dawna przędzalnia w Żyrardowie", x: [[20.43658, 52.05582, "Stara Przędzalnia"]], at: [20.43658, 52.05582], km: .6, mapa: 1.6, orto: 1, f2: ["z_zyrardow1900", "Żyrardów na widokówce z 1900 r."], t: "W XIX w. pod Warszawą wyrosła wielka fabryka lnu, a wokół niej całe miasto: domy dla robotników, szkoły, kościół i szpital. Nazwę wzięło od Filipa de Girarda, Francuza, który wymyślił maszynę do przędzenia lnu." }),
    B("Miasto w lesie", { f: "z_podkowa", n: "Podkowa Leśna", x: [[20.725, 52.1231, "Podkowa Leśna"]], at: [20.725, 52.1231], km: 1.2, mapa: 8, orto: 1, t: "W 1925 r. las pod Warszawą podzielono na działki z zasadą, że domy mają stać między drzewami. Tak powstało miasto-ogród Podkowa Leśna. Ulice wiją się wśród sosen, a całe miasto do dziś wygląda jak park." }),
    B("Miasto dla huty", { f: "z_nowahuta", n: "Plac Centralny w Nowej Hucie", x: [[20.0372, 50.0722, "Nowa Huta"], [19.9372, 50.0617, "Kraków"]], at: [20.0366, 50.0722], km: .6, mapa: 9, orto: 1, t: "Od 1949 r. obok Krakowa budowano wielką hutę stali i miasto dla jej pracowników. Szerokie aleje rozchodzą się promieniście od Placu Centralnego. Już w 1951 r. Nowa Huta została dzielnicą Krakowa." }),
    B("Osiedla od A do Z", { f: "z_tychy", n: "Tychy", x: [[18.9869, 50.1236, "Tychy"]], at: [18.99, 50.124], km: 2.2, mapa: 9, orto: 1, stara: ["rwig_1933", "Mapa z 1933 r.", [18.5, 49.91667, 19.33333, 50.5]], t: "Po wojnie Tychy miały odciążyć zatłoczone miasta Śląska. Od 1951 r. budowano tu nowe miasto dla górników i hutników. Osiedla dostawały litery, a do nich kobiece imiona: A to Anna, B to Barbara. Z małego miasteczka wyrosło miasto, w którym mieszka ponad sto tysięcy ludzi. Tychy mają też własną opowieść." })];

  const C = k("#e8590c");
  // Zgorzelec: https://zgorzelec.eu/aktualnosci/otwieramy-most-staromiejski/
  // Gubin: https://guben-gubin.eu/pl/guben-gubin-odkryj/kataster-kulturalny/gubin/zabytki/dgi7
  const opMiedza = [
    C("Jedno miasto, dwa państwa", { f: "z_cieszyn", n: "Ratusz w Czeskim Cieszynie", x: [[18.6339, 49.7486, "Cieszyn"], [18.6244, 49.7458, "Czeski Cieszyn"]], at: [18.629, 49.7475], mapa: 1.6, t: "W 1920 r. o podziale Śląska Cieszyńskiego zdecydowały mocarstwa. Granicę poprowadzono rzeką Olzą, przez środek Cieszyna. Stare miasto zostało po polskiej stronie, a dworzec po czeskiej. Tak powstał Czeski Cieszyn." }),
    C("Przedmieście, które stało się miastem", { f: "z_zgorzelec", n: "Centrum Zgorzelca", x: [[15.0067, 51.1497, "Zgorzelec"], [14.987, 51.152, "Görlitz (Niemcy)"]], at: [14.998, 51.152], mapa: 1.8, t: "Do 1945 r. Zgorzelec był wschodnią częścią niemieckiego Görlitz. Granica na Nysie Łużyckiej przecięła miasto na pół. Jedną z przepraw jest pieszo-rowerowy Most Staromiejski, oddany ponownie do użytku w październiku 2004 r. Zgorzelec i Görlitz współpracują jako Europa-Miasto." }),
    C("Za mostem jest Frankfurt", { f: "z_slubice", n: "Słubice", x: [[14.5672, 52.3536, "Słubice"], [14.55, 52.342, "Frankfurt nad Odrą (Niemcy)"]], view: v(14.56, 52.35, .03), t: "Słubice to dawne przedmieście Frankfurtu nad Odrą. Po wojnie zostały po polskiej stronie rzeki. Polska i niemiecka uczelnia prowadzą tu razem Collegium Polonicum, a studenci codziennie chodzą przez most z jednego kraju do drugiego." }),
    C("Stare miasto po drugiej stronie", { f: "z_gubin", n: "Ratusz w Gubinie", x: [[14.7242, 51.9519, "Gubin"], [14.715, 51.95, "Guben (Niemcy)"]], at: [14.722, 51.953], mapa: 1.6, f2: ["z_guben1772", "Gubin na rycinie z 1772 r."], t: "Niemieckie Guben straciło po wojnie swoje centrum. Ratusz i ruiny wielkiego kościoła farnego leżą w polskim Gubinie. Nawa fary pozostaje ruiną, ale część wieży udostępniono zwiedzającym. Od 2005 r. nad odbudową pracują polska fundacja i niemieckie stowarzyszenie." }),
    C("Starówka, której nie ma", { f: "z_kostrzyn", n: "Kostrzyn nad Odrą z lotu ptaka", x: [[14.6356, 52.5789, "Stare Miasto"], [14.6497, 52.5872, "Kostrzyn nad Odrą"]], at: [14.6375, 52.58], km: .65, mapa: 2.5, orto: 1, f2: ["z_kostrzyn1728", "Plan twierdzy Kostrzyn z 1728 r. Miasto stało wewnątrz murów"], t: "W 1945 r. Kostrzyn był twierdzą, a po bitwie zostały z niego gruzy. Starego miasta nie odbudowano. Spod trawy wystają bruk ulic, schody i piwnice kamienic, dlatego mówi się o nim Pompeje Północy." })];


  /* ---------- tablice rejestracyjne ---------- */
  const { Z, esc, gmName } = ctx, { pt, p, fo, list } = H, gj = async u => (await ctx.json("data/" + u))?.features || [];
  // Wyróżniki: https://api.sejm.gov.pl/eli/acts/DU/2024/1709/text.html (zał. 13)
  // Zmiany: https://www.dziennikustaw.gov.pl/D2025000093901.pdf i https://www.dziennikustaw.gov.pl/D2026000089101.pdf
  // Poznań: komunikat miasta z 14.07.2026, „Poznań zyska nowe oznaczenie tablic rejestracyjnych”.
  // Czarne tablice: https://samorzad.gov.pl/web/powiat-swiebodzinski/nowe-zasady-wymiany-tablic-rejestracyjnych
  const TSRC = "Rozporządzenie Ministra Infrastruktury, załącznik nr 13 (Dz.U. 2024 poz. 1709, z późn. zm.: Dz.U. 2025 poz. 939, Dz.U. 2026 poz. 891)";
  const KW = ["#a5d8ff", "#ffd8a8", "#b2f2bb", "#d0bfff", "#ffc9c9"];
  const WOJ = { "02": ["D/V", 0, [16.4, 51.1]], "04": ["C", 1, [18.5, 53.05]], "06": ["L", 0, [22.9, 51.2]], "08": ["F", 1, [15.3, 52.2]], "10": ["E", 2, [19.4, 51.6]], "12": ["K/J", 1, [20.3, 49.85]], "14": ["W/A", 3, [21.1, 52.5]], "16": ["O", 4, [17.9, 50.65]],
    "18": ["R/Y", 2, [22.2, 49.95]], "20": ["B", 1, [22.9, 53.4]], "22": ["G/X", 2, [17.9, 54.2]], "24": ["S/I", 3, [19.0, 50.4]], "26": ["T", 4, [20.75, 50.75]], "28": ["N", 0, [20.8, 53.85]], "30": ["P/M", 3, [17.3, 52.3]], "32": ["Z", 0, [15.4, 53.5]] };
  const sr = l => { const a = Object.keys(Z.ctr).filter(g => l.some(x => g.startsWith(x))).map(g => Z.ctr[g]); return a.length ? [a.reduce((s, c) => s + c[0], 0) / a.length, a.reduce((s, c) => s + c[1], 0) / a.length] : null; };
  const WYJ2 = [["OB", "1601", "powiat brzeski"], ["OK", "1603", "powiat kędzierzyńsko-kozielski"], ["PP", "3019", "powiat pilski"], ["PZ / POZ", "3021", "powiat poznański"], ["WG", "1403", "powiat garwoliński"], ["WL", "1408", "powiat legionowski"], ["WM", "1412", "powiat miński"], ["WZ", "1432", "powiat warszawski zachodni"], ["WV / WWL", "1434", "powiat wołomiński"], ["SE / SBE / SBN", "2401", "powiat będziński"]];
  const WYJ3 = [["GSP", "2264", "Sopot"], ["SJZ", "2467", "Jastrzębie-Zdrój"], ["SPI", "2471", "Piekary Śląskie"], ["SZO", "2479", "Żory"], ["ZSW", "3263", "Świnoujście"]];
  const opTablice = [
    { title: "Litera wskazuje województwo", async draw() {
      return { fill: g => KW[WOJ[g.slice(0, 2)]?.[1]], tip: g => `<b>${esc(gmName(g))}</b><br>wyróżnik województwa: ${WOJ[g.slice(0, 2)]?.[0] || ""}`, feats: Object.values(WOJ).map(([l, , c]) => pt(c, { r: 0, c: "#1c1c1e", l, big: 1 })),
        html: await fo("z_tablica", "Tablica z województwa śląskiego") + p("Pierwsza litera wskazuje województwo. Zwykle pochodzi od jego nazwy albo stolicy: W to Warszawa, K Kraków, P Poznań, G Gdańsk. Gdy litera była zajęta, brano inną: łódzkie ma E, a kujawsko-pomorskie C. Świętokrzyskie dostało T, bo ta litera wygląda jak krzyż, a Święty Krzyż (po angielsku Holy Cross) jest w nazwie województwa. Olsztyn nie mógł dostać O, bo miało je Opole, więc warmińsko-mazurskie ma N. Mówi się, że od angielskiego north, czyli północ. Gdy kończą się numery, dochodzi druga litera, na przykład A na Mazowszu albo I na Śląsku."), src: TSRC }; } },
    { title: "Dlaczego lubuskie ma F", async draw() {
      return { fill: g => g.startsWith("08") ? "#ffd43b" : null, tip: g => `<b>${esc(gmName(g))}</b>`, view: [[14.4, 51.3], [16.5, 53.2]], feats: [pt([15.2288, 52.7368], { c: "#1971c2", r: 8, l: "Gorzów Wielkopolski: FG" }), pt([15.5064, 51.9355], { c: "#2b8a3e", r: 8, l: "Zielona Góra: FZ" })],
        html: await fo("z_falubaz", "Znak Falubazu, żużlowego klubu z Zielonej Góry") + p("L zajął Lublin, G zajął Gdańsk, a Z zachodniopomorskie. Dla lubuskiego została litera, która nic nie znaczy: F wybrano losowo. Jest jednak pewna hipoteza. Zielona Góra kocha żużel, a jej klub to Falubaz, z Myszką Miki w znaku. F jak Falubaz? Mieszkańcy Gorzowa Wielkopolskiego się z tym nie zgadzają. Mają własny klub, Stal, i to z Falubazem jeżdżą najgorętsze derby."),
        src: "auto-swiat.pl, Skąd się wzięły litery na tablicach (o Falubazie jako legendzie); znak klubu: Falubaz, Wikimedia Commons" }; } },
    { title: "Zwykle dwie albo trzy litery", async draw() {
      const m = g => +g.slice(2, 4) >= 61;
      return { fill: g => m(g) ? "#c2255c" : "#dee2e6", tip: g => `<b>${esc(gmName(g))}</b><br>${m(g) ? "miasto na prawach powiatu: zwykle 2 litery" : "powiat: zwykle 3 litery"}`,
        html: p("Po literze województwa idzie wyróżnik powiatu. Miasta na prawach powiatu mają zwykle dwie litery, a powiaty trzy. KR to Kraków, a KRA powiat krakowski dookoła niego. DW to Wrocław, DWR powiat wrocławski. Warszawa ma osobne litery dla dzielnic: WI to Śródmieście, WE Mokotów."), leg: [["#c2255c", "miasto na prawach powiatu (zwykle 2 litery)"], ["#dee2e6", "powiat (zwykle 3 litery)"]], src: TSRC }; } },
    { title: "Większy bierze lepszą literę", async draw() {
      const M = [["1017", "#c2255c", "Wieluń: EWI"], ["1018", "#1971c2", "Wieruszów: EWE"], ["2461", "#c2255c", "Bielsko-Biała: SB"], ["2462", "#1971c2", "Bytom: SY"]], c = new Map(M.map(m => [m[0], m[1]]));
      return { fill: g => c.get(g.slice(0, 4)) || null, tip: g => `<b>${esc(gmName(g))}</b>`, view: [[17.6, 49.6], [19.7, 51.6]], feats: M.map(m => pt(sr([m[0]]), { r: 0, c: "#1c1c1e", l: m[2], big: 1 })),
        html: p("Co zrobić, gdy dwa miejsca w województwie zaczynają się tak samo? Zwykle większy bierze ważniejszą literę, a mniejszy musi się zadowolić kolejną. Wieluń i Wieruszów mają wspólne trzy pierwsze litery. Większy Wieluń dostał EWI, a mniejszy Wieruszów EWE. Na Śląsku większe Bielsko-Biała ma SB, więc dla Bytomia zostało SY."), leg: [["#c2255c", "większy, ważniejsza litera"], ["#1971c2", "mniejszy, następna litera"]], src: TSRC }; } },
    { title: "Wyjątki od reguły", async draw() {
      const z = new Map(WYJ2.map(x => [x[1], x])), c = new Map(WYJ3.map(x => [x[1], x]));
      return { fill: g => z.has(g.slice(0, 4)) ? "#f08c00" : c.has(g.slice(0, 4)) ? "#7048e8" : "#f1f3f5", tip: g => { const x = z.get(g.slice(0, 4)) || c.get(g.slice(0, 4)); return `<b>${esc(gmName(g))}</b>` + (x ? `<br>${esc(x[2])}: ${x[0]}` : ""); },
        feats: WYJ2.concat(WYJ3).map(([k, t]) => sr([t]) && pt(sr([t]), { r: 0, c: "#1c1c1e", l: k.split(" / ")[0] })).filter(Boolean),
        html: p("Niektórym powiatom przydzielono wyróżniki dwuliterowe: na przykład legionowski WL, pilski PP czy będziński SE (obok SBE i SBN). Z kolei Sopot GSP, Świnoujście ZSW, Żory SZO, Piekary Śląskie SPI i Jastrzębie-Zdrój SJZ mają trzy litery. Mapa pokazuje przykłady z pierwszą literą województwa."), leg: [["#f08c00", "powiat z wyróżnikiem dwuliterowym"], ["#7048e8", "wybrane miasta z trzema literami"]], src: TSRC }; } },
    { title: "Jedno miasto, kilka serii", async draw() {
      const M = [["2472011", "Ruda Śląska: SL i SRS"], ["1261011", "Kraków: KR i KK"], ["3064011", "Poznań: PO, PY → PX"], ["0264011", "Wrocław: DW i DX"], ["1061011", "Łódź: EL i ED"], ["3062011", "Konin: PN i PKO"]];
      return { feats: M.filter(m => Z.ctr[m[0]]).map(([g, l]) => pt(Z.ctr[g], { c: "#c2255c", r: 8, l })), view: [[14.6, 49.6], [21.2, 53]],
        html: p("Przepisy przewidują dla Rudy Śląskiej SL i SRS, a dla Konina PN i PKO. W dużych miastach rosnąca liczba pojazdów wymusiła kolejne serie numerów. W Poznaniu po PO zaczęto wydawać PY; miasto zapowiedziało PX po wyczerpaniu PY. Dla Płocka przewidziano WP oraz AP z dodatkową literą województwa."), src: TSRC + "; Miasto Poznań, 14.07.2026" }; } },
    { title: "Czarne blachy", async draw() {
      const a = await gj("granice/woj49.geojson"), W = KW;
      return { feats: a.map(f => f.properties.k === "g" ? { ...f, properties: { c: "#495057", w: 1.2 } } : { ...f, properties: { c: W[f.properties.i] || W[0], o: .32 } })
          .concat(a.filter(f => f.properties.t).map(f => pt(f.properties.c, { r: 0, c: "#1c1c1e", l: f.properties.t.split(" ").slice(0, 2).join(" "), t: `<b>województwo ${esc(f.properties.n)}</b><br>${esc(f.properties.t)}` }))),
        html: await fo("z_czarna", "Czarna tablica z lat 1976–2000") + p("Od 1976 do 2000 r. tablice były czarne z białymi literami. Pierwsze dwie litery oznaczały jedno z 49 województw. Małe województwo miało dwie albo trzy takie pary, elbląskie EL i EG. Katowickie miało sześć, a warszawskie dziesięć. Czarne tablice wciąż można spotkać na drogach, ale przy przerejestrowaniu pojazdu trzeba je wymienić."),
        src: "Wikipedia: Historyczne tablice rejestracyjne w Polsce (wyróżniki z 31 grudnia 1998 r.); granice województw z lat 1975–1998 odtworzone z granic gmin (GUGiK, PRG); Powiat Świebodziński, zasady wymiany tablic od 10.06.2026" }; } }];

  /* Okładki: [plik z Commons, podpis]. */
  const OKL = { wyspy: ["Wolinski Park Narod Miedzyzdroje beax.jpg", "Fot. Beax, CC BY-SA 2.5 pl"], plan: ["Zamojski ratusz 2026.jpg", "Fot. Szymon Staniec, CC BY 4.0"], miedza: ["Słubice, Polen 001b.jpg", "Fot. Wolkenkratzer, CC BY-SA 4.0"], tablice: ["Polish license plate 1976-2000.jpg", "Fot. Tb808, CC BY-SA 3.0"] };
  const S = (id, grupa, title, sub, icon, color, steps) => ({ id, kind: "wiz", grupa, title, sub, icon, color, steps, okl: OKL[id], ...(id === "wyspy" ? { szczeg: 1 } : {}) });
  return [
    S("wyspy", "przyroda", "Wyspy, o których nie wiesz", "Wyspa na dwa kraje, wyspa między dwoma ujściami Wisły i katedra na wyspie.", "waves", "#1098ad", opWyspy),
    S("plan", "historia", "Miasta zbudowane od zera", "Miasto idealne, miasto w lesie i osiedla nazwane literami.", "buildings", "#364fc7", opPlan),
    S("miedza", "historia", "Miasta przecięte granicą", "Pół miasta w Czechach, przedmieście Frankfurtu i starówka, której nie ma.", "arrows-left-right", "#e8590c", opMiedza),
    S("tablice", "ludzie", "Skąd te litery na tablicach", "Litery województw, wyjątki od reguły i dawne czarne blachy.", "car", "#c2255c", opTablice)
  ];
};
