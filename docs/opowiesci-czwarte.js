/* Opowieści, seria czwarta: wyspy, miasta zbudowane od zera i miasta przecięte granicą.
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
    A("Jak półwysep stał się wyspą", { f: "z_sobieszewo", n: "Plaża w Sobieszewie", x: [[18.8711, 54.336, "Wyspa Sobieszewska"], [18.79, 54.36, "Wisła Śmiała"]], view: v(18.85, 54.33, .12), t: "Zimą 1840 r. Wisła przebiła się przez wydmy pod Górkami. Powstała Wisła Śmiała, ale dzisiejsza wyspa była jeszcze półwyspem. Dopiero otwarcie Przekopu Wisły koło Świbna 31 marca 1895 r. odcięło ją od lądu od wschodu. Dziś to dzielnica Gdańska." }),
    A("Wyspa pierwszych Piastów", { f: "z_lednica", n: "Ruiny grodu na Ostrowie Lednickim", x: [[17.3778, 52.5272, "Ostrów Lednicki"]], view: v(17.38, 52.53, .08), t: "Na wyspie na jeziorze Lednica Mieszko I miał gród z kamiennym pałacem i kaplicą. Część historyków sądzi, że właśnie tu mógł przyjąć chrzest w 966 r. Na wyspę płynie się promem." }),
    A("Katedra na wyspie", { f: "z_ostrow", n: "Ostrów Tumski w Poznaniu na dawnej widokówce", x: [[16.9486, 52.4103, "Ostrów Tumski"]], view: v(16.95, 52.41, .04), t: "Między Wartą a Cybiną w Poznaniu stoi najstarsza katedra w Polsce. Według tradycji pochowano w niej pierwszych władców: Mieszka I i Bolesława Chrobrego." }),
    A("Wyspa w środku miasta", { f: "z_mlynska", n: "Wyspa Młyńska w Bydgoszczy", x: [[17.9958, 53.1222, "Wyspa Młyńska"]], view: v(18, 53.122, .03), t: "W Bydgoszczy między Brdą a Młynówką leży Wyspa Młyńska. Kiedyś stały tu młyny i spichrze. Dziś są muzea i park, a latem ludzie leżą na trawie kilka kroków od Starego Rynku." })];

  const B = k("#364fc7");
  const opPlan = [
    B("Miasto, które narysowano", { f: "z_zamosc", n: "Ratusz w Zamościu", x: [[23.2519, 50.7231, "Zamość"]], view: v(23.25, 50.72, .1), t: "W 1580 r. kanclerz Jan Zamoyski postanowił zbudować miasto od zera. Plan zrobił włoski architekt Bernardo Morando. Rynek, ratusz, pałac i twierdza powstały w jednym projekcie. Od 1992 r. stare miasto jest na liście UNESCO." }),
    B("Miasto od nazwiska wynalazcy", { f: "z_zyrardow", n: "Dawna przędzalnia w Żyrardowie", x: [[20.4469, 52.0561, "Żyrardów"]], view: v(20.45, 52.06, .08), t: "W XIX w. pod Warszawą wyrosła wielka fabryka lnu, a wokół niej całe miasto: domy dla robotników, szkoły, kościół i szpital. Nazwę wzięło od Filipa de Girarda, Francuza, który wymyślił maszynę do przędzenia lnu." }),
    B("Miasto w lesie", { f: "z_podkowa", n: "Podkowa Leśna", x: [[20.725, 52.1231, "Podkowa Leśna"]], view: v(20.73, 52.12, .06), t: "W 1925 r. las pod Warszawą podzielono na działki z zasadą, że domy mają stać między drzewami. Tak powstało miasto-ogród Podkowa Leśna. Ulice wiją się wśród sosen, a całe miasto do dziś wygląda jak park." }),
    B("Miasto dla huty", { f: "z_nowahuta", n: "Plac Centralny w Nowej Hucie", x: [[20.0372, 50.0722, "Nowa Huta"], [19.9372, 50.0617, "Kraków"]], view: v(20, 50.07, .08), t: "Od 1949 r. obok Krakowa budowano wielką hutę stali i miasto dla jej pracowników. Szerokie aleje rozchodzą się promieniście od Placu Centralnego. Już w 1951 r. Nowa Huta została dzielnicą Krakowa." }),
    B("Osiedla od A do Z", { f: "z_tychy", n: "Tychy", x: [[18.9869, 50.1236, "Tychy"]], view: v(18.99, 50.12, .1), t: "Po wojnie Tychy miały odciążyć zatłoczone miasta Śląska. Od 1951 r. budowano tu nowe miasto dla górników i hutników. Osiedla dostawały litery zamiast nazw: A, B, C i dalej. Z małego miasteczka wyrosło miasto, w którym mieszka ponad sto tysięcy ludzi." })];

  const C = k("#e8590c");
  const opMiedza = [
    C("Jedno miasto, dwa państwa", { f: "z_cieszyn", n: "Ratusz w Czeskim Cieszynie", x: [[18.6339, 49.7486, "Cieszyn"], [18.6244, 49.7458, "Czeski Cieszyn"]], view: v(18.63, 49.75, .03), t: "W 1920 r. o podziale Śląska Cieszyńskiego zdecydowały mocarstwa. Granicę poprowadzono rzeką Olzą, przez środek Cieszyna. Stare miasto zostało po polskiej stronie, a dworzec po czeskiej. Tak powstał Czeski Cieszyn." }),
    C("Przedmieście, które stało się miastem", { f: "z_zgorzelec", n: "Centrum Zgorzelca", x: [[15.0067, 51.1497, "Zgorzelec"], [14.987, 51.152, "Görlitz (Niemcy)"]], view: v(15, 51.15, .03), t: "Do 1945 r. Zgorzelec był wschodnią częścią niemieckiego Görlitz. Granica na Nysie Łużyckiej przecięła miasto na pół. Dziś oba brzegi łączy kładka dla pieszych, a miasta mówią o sobie wspólnie: Europa-Miasto." }),
    C("Za mostem jest Frankfurt", { f: "z_slubice", n: "Słubice", x: [[14.5672, 52.3536, "Słubice"], [14.55, 52.342, "Frankfurt nad Odrą (Niemcy)"]], view: v(14.56, 52.35, .03), t: "Słubice to dawne przedmieście Frankfurtu nad Odrą. Po wojnie zostały po polskiej stronie rzeki. Polska i niemiecka uczelnia prowadzą tu razem Collegium Polonicum, a studenci codziennie chodzą przez most z jednego kraju do drugiego." }),
    C("Stare miasto po drugiej stronie", { f: "z_gubin", n: "Ratusz w Gubinie", x: [[14.7269, 51.955, "Gubin"], [14.715, 51.95, "Guben (Niemcy)"]], view: v(14.72, 51.95, .03), t: "Niemieckie Guben straciło po wojnie swoje centrum. Ratusz i ruiny wielkiego kościoła farnego leżą w polskim Gubinie. Fara czeka na odbudowę, przy której pracują razem Polacy i Niemcy." }),
    C("Starówka, której nie ma", { f: "z_kostrzyn", n: "Kostrzyn nad Odrą z lotu ptaka", x: [[14.6356, 52.5789, "Stare Miasto"], [14.6497, 52.5872, "Kostrzyn nad Odrą"]], view: v(14.64, 52.58, .03), t: "W 1945 r. Kostrzyn był twierdzą, a po bitwie zostały z niego gruzy. Starego miasta nie odbudowano. Spod trawy wystają bruk ulic, schody i piwnice kamienic, dlatego mówi się o nim Pompeje Północy." })];

  /* Okładki: [plik z Commons, podpis]. */
  const OKL = { wyspy: ["Wolinski Park Narod Miedzyzdroje beax.jpg", "Fot. Beax, CC BY-SA 2.5 pl"], plan: ["Zamojski ratusz 2026.jpg", "Fot. Szymon Staniec, CC BY 4.0"], miedza: ["Słubice, Polen 001b.jpg", "Fot. Wolkenkratzer, CC BY-SA 4.0"] };
  const S = (id, grupa, title, sub, icon, color, steps) => ({ id, kind: "wiz", grupa, title, sub, icon, color, steps, okl: OKL[id] });
  return [
    S("wyspy", "przyroda", "Wyspy, o których nie wiesz", "Wyspa na dwa kraje, wyspa między dwoma ujściami Wisły i katedra na wyspie.", "waves", "#1098ad", opWyspy),
    S("plan", "historia", "Miasta zbudowane od zera", "Miasto idealne, miasto w lesie i osiedla nazwane literami.", "buildings", "#364fc7", opPlan),
    S("miedza", "historia", "Miasta przecięte granicą", "Pół miasta w Czechach, przedmieście Frankfurtu i starówka, której nie ma.", "arrows-left-right", "#e8590c", opMiedza)
  ];
};
