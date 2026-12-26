/* Asystent mapy (prototyp bez AI): wykonywanie poleceń rozpoznanych przez asystent-parser.js. */
(() => {
  'use strict';
  const A = window.Asystent, $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EXAMPLES = ["pokaż Pszczynę", "bufor 200 m wokół rynku w Pszczynie", "odległość z Pszczyny do Żor", "zabytki w promieniu 2 km od tego punktu", "włącz warstwę GPZ", "pokaż miejsce urodzenia Reja i zrób bufor 200 m"];
  const map = new maplibregl.Map({ container: "map", style: "https://tiles.openfreemap.org/styles/positron", center: [19.3, 52.1], zoom: 5.4 });
  const ready = new Promise(r => map.on("load", r));
  let current = null, marker = null, busy = false;
  const fc = f => ({ type: "FeatureCollection", features: f });
  const POINTS = ["zabytki", "pomniki", "grodziska", "gpz", "blisko"];

  ready.then(() => {
    for (const id of ["wynik", ...POINTS]) map.addSource(id, { type: "geojson", data: fc([]) });
    map.addLayer({ id: "wynik-f", type: "fill", source: "wynik", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#1F4E9F", "fill-opacity": .13 } });
    map.addLayer({ id: "wynik-l", type: "line", source: "wynik", paint: { "line-color": "#1F4E9F", "line-width": 2.5 } });
    for (const [id, color] of [["zabytki", "#8e44ad"], ["pomniki", "#c0392b"], ["grodziska", "#9a6b2f"], ["gpz", "#e67e00"], ["blisko", "#007aff"]]) {
      map.addLayer({ id, type: "circle", source: id, paint: { "circle-radius": id === "blisko" ? 6 : 4.5, "circle-color": color, "circle-stroke-color": "#fff", "circle-stroke-width": 1.2 } });
      map.on("click", id, e => new maplibregl.Popup().setLngLat(e.lngLat).setText(e.features[0].properties.n || "bez nazwy").addTo(map));
      map.on("mouseenter", id, () => map.getCanvas().style.cursor = "pointer"); map.on("mouseleave", id, () => map.getCanvas().style.cursor = "");
    }
  });
  map.on("click", e => {
    if (map.queryRenderedFeatures(e.point, { layers: POINTS.filter(l => map.getLayer(l)) }).length) return;
    setPoint({ lon: e.lngLat.lng, lat: e.lngLat.lat, name: "wskazany punkt", kind: "punkt" });
  });
  function setPoint(p) {
    current = p; if (!marker) marker = new maplibregl.Marker({ color: "#DC143C" });
    marker.setLngLat([p.lon, p.lat]).addTo(map);
  }

  /* ---- czat ---- */
  function say(html, who = "bot") { const d = document.createElement("div"); d.className = who; d.innerHTML = html; $("#log").append(d); $("#log").scrollTop = who === "me" ? $("#log").scrollHeight : d.offsetTop - $("#log").offsetTop - 50; return d; }
  const chips = L => `<div class="got">Rozumiem: ${L.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("")}</div>`;
  function choose(text, options) {
    return new Promise(done => {
      const d = say(`${esc(text)}<div class="opts">${options.map((o, i) => `<button type="button" data-i="${i}">${esc(o.label)}</button>`).join("")}</div>`);
      d.onclick = e => { const b = e.target.closest("[data-i]"); if (!b) return; d.querySelectorAll("button").forEach(x => x.disabled = true); b.style.borderColor = "#1F4E9F"; done(options[+b.dataset.i].value); };
    });
  }
  class Stop extends Error {}

  /* ---- dane ---- */
  const cache = new Map();
  function getJson(url) {
    if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Stop("Usługa nie odpowiada (" + r.status + "). Spróbuj za chwilę."); return r.json(); }).catch(e => { cache.delete(url); throw e; }));
    return cache.get(url);
  }
  let names = null;
  async function dictionary() {
    if (!names) names = new Map((await getJson("../data/gminy.json")).gminy.map(g => [A.fold(g.n), g.n]));
    return names;
  }
  /* adresy i miejscowości: usługa GUGiK (../punkt.js), a w wydaniu z działkami nasz serwer */
  const BASE = (new URLSearchParams(location.search).get("tiles") || window.PLOTS_CONFIG?.TILES_URL || "http://127.0.0.1:5001").replace(/\/$/, "");
  async function api(path) {
    const zPunktu = window.Punkt?.api(path); if (zPunktu) return zPunktu;
    let r;
    try { r = await fetch(BASE + path, { signal: AbortSignal.timeout(20000) }); }
    catch { throw new Stop("Serwer z danymi nie odpowiada. Spróbuj za chwilę."); }
    if (!r.ok) { const e = new Stop("Serwer z danymi odpowiedział błędem " + r.status + "."); e.status = r.status; throw e; }
    return r.json();
  }
  const PRG = ["Państwowy Rejestr Granic, punkty adresowe, Główny Urząd Geodezji i Kartografii", "https://www.geoportal.gov.pl/"];
  const PRNG = ["Państwowy Rejestr Nazw Geograficznych, Główny Urząd Geodezji i Kartografii", "https://www.gov.pl/web/gugik/panstwowy-rejestr-nazw-geograficznych"];
  const addresses = async q => (await api("/api/adres?q=" + encodeURIComponent(q))).wyniki || [];
  const middle = L => { const m = k => L.map(x => +x[k]).sort((a, b) => a - b)[Math.floor(L.length / 2)]; return { lon: m("lon"), lat: m("lat") }; };
  const label = r => [r.nazwa, r.rodzaj !== "miasto" && r.gmina ? "gm. " + r.gmina.replace(/-gmina.*$/, "") : "", r.powiat ? "pow. " + r.powiat : "", r.wojewodztwo].filter(Boolean).join(", ");

  /* możliwe mianowniki nazwy (także wielowyrazowej), najwyżej 150 */
  function variants(phrase, lemma) {
    let combos = [""];
    phrase.split(/([ -])/).forEach((part, i) => { const o = i % 2 ? [part] : A.wordForms(part); combos = combos.flatMap(c => o.map(x => c + x)).slice(0, 150); });
    return [...new Set([lemma, phrase, ...combos].filter(Boolean))].slice(0, 150);
  }
  async function locality(phrase) {
    const lemma = A.lemmaName(phrase, await dictionary());
    let rows;
    try { rows = (await api("/api/miejsce?" + variants(phrase, lemma).map(v => "q=" + encodeURIComponent(v)).join("&"))).wyniki; }
    catch (e) { if (e.status !== 404) throw e; return fromAddresses(lemma || phrase); }
    if (!rows.length) return null;
    // kolejność zaufania: nazwa wpisana dosłownie, dopełniacz, nazwa gminy ze słownika, pozostałe warianty
    const f = A.fold, tiers = [r => r.rodzaj === "miasto" && (f(r.nazwa) === f(phrase) || (lemma && f(r.nazwa) === f(lemma))), r => f(r.nazwa) === f(phrase) && !(lemma && f(lemma) !== f(phrase)), r => r.po_dopelniaczu && !lemma, r => lemma && f(r.nazwa) === f(lemma), () => true];
    let L = []; for (const t of tiers) { L = rows.filter(t); if (L.length) break; }
    if (L.some(r => r.rodzaj === "miasto")) L = L.filter(r => r.rodzaj === "miasto");
    else if (L.some(r => r.rodzaj === "wieś")) L = L.filter(r => r.rodzaj === "wieś");
    const r = L.length > 1 ? await choose(`Pasujących miejscowości: ${L.length}${L.length > 12 ? " (pokazuję 12, w razie czego wpisz pełny adres)" : ""}. Która?`, L.slice(0, 12).map(x => ({ label: label(x), value: x }))) : L[0];
    return { lon: r.lon, lat: r.lat, name: label(r), nominative: r.nazwa, zoom: r.rodzaj === "miasto" ? 13 : 14, note: "To umowny punkt miejscowości, nie konkretny adres.", src: [PRNG] };
  }
  /* zapas, dopóki serwer nie ma jeszcze /api/miejsce */
  async function fromAddresses(name) {
    const L = (await addresses(name)).filter(r => A.fold(r.miejscowosc || "") === A.fold(name));
    if (!L.length) return null;
    const first = L.filter(r => r.TERYT_GMI === L[0].TERYT_GMI);
    return { ...middle(first), name: [L[0].miejscowosc, "gm. " + (L[0].gmina || "")].join(", "), nominative: L[0].miejscowosc, zoom: 14, note: "Punkt policzony z kilku adresów w tej miejscowości, to nie jest jej dokładny środek. Przy powtarzających się nazwach sprawdź, czy to właściwa gmina.", src: [PRG] };
  }
  /* „rynek w Pszczynie”, „ulica Długa 5 w Gdańsku”, „Rynek 1, Pszczyna” */
  async function street(what, town) {
    const place = await locality(town); if (!place) return null;
    const name = what.replace(/^(ulic\S*|ul\.)\s+/i, "").replace(/^(rynek|rynku|rynkiem)(?=$|\s)/i, "Rynek");
    const nr = name.match(/\s(\d+[a-z]?(?:\/\d+)?)$/i)?.[1], base = nr ? name.slice(0, -nr.length).trim() : name;
    let L = (await addresses(`${name} ${place.nominative}`)).filter(r => A.fold(r.miejscowosc || "") === A.fold(place.nominative) && A.fold(r.ulica || r.miejscowosc || "").includes(A.fold(base)) && (!nr || A.fold(r.numer) === A.fold(nr)));
    if (!L.length) return null;
    L = L.filter(r => r.TERYT_GMI === L[0].TERYT_GMI);
    const road = L[0].ulica || L[0].miejscowosc;
    return { ...(nr ? { lon: +L[0].lon, lat: +L[0].lat } : middle(L)), name: [`${road}${nr ? " " + L[0].numer : ""}`, L[0].miejscowosc].join(", "), zoom: 16.5, note: nr ? "" : "Punkt pośrodku kilku adresów przy tej ulicy.", src: [PRG] };
  }
  async function plot(id) {
    let d = null;
    try { d = await api("/api/dzialka?id=" + encodeURIComponent(id)); } catch (e) { console.warn(e); }
    // granicę działki do bufora daje usługa ULDK
    try { return await parcel(d ? d.id_dzialki : id); }
    catch (e) {
      if (!d) throw e;
      return { lon: (d.bbox[0][0] + d.bbox[1][0]) / 2, lat: (d.bbox[0][1] + d.bbox[1][1]) / 2, name: "działka " + d.id_dzialki, zoom: 17, note: "Nie udało się pobrać granicy, pokazuję środek działki.", src: [["Ewidencja Gruntów i Budynków", "https://www.geoportal.gov.pl/"]] };
    }
  }

  async function bornPlace(person) {
    // odmienione nazwisko: Reja → Rej, Kopernika → Kopernik, Chopina → Chopin
    const list = [...new Set([person.replace(/(ego|a|u)$/i, ""), person])];
    const WD = "https://www.wikidata.org/w/api.php?format=json&origin=*&";
    const ids = new Set();
    for (const sort of ["incoming_links_desc", "relevance"]) for (const s of list) {
      const r = await getJson(WD + "action=query&list=search&srlimit=25&srsort=" + sort + "&srsearch=" + encodeURIComponent(s + " haswbstatement:P31=Q5 haswbstatement:P19"));
      (r.query?.search || []).forEach(x => ids.add(x.title));
    }
    if (!ids.size) throw new Stop(`Nie znalazłem w Wikidacie osoby „${person}” z miejscem urodzenia.`);
    const E = (await getJson(WD + "action=wbgetentities&props=labels|descriptions|claims|sitelinks&languages=pl|mul|en&ids=" + [...ids].slice(0, 50).join("|"))).entities;
    const lab = e => e.labels?.pl?.value || e.labels?.mul?.value || e.labels?.en?.value || e.id;
    // tylko osoby, w których nazwie naprawdę są wpisane wyrazy (bez trafień w rodzaju Rej → Ray)
    const wanted = list.map(x => A.fold(x).split(" "));
    const named = e => { const w = A.fold(lab(e)).split(/[ -]/); return wanted.some(L => L.every(x => w.includes(x))); };
    const people = Object.values(E).filter(e => named(e) && e.claims?.P19?.[0]?.mainsnak?.datavalue).sort((a, b) => Object.keys(b.sitelinks || {}).length - Object.keys(a.sitelinks || {}).length).slice(0, 4);
    if (!people.length) throw new Stop(`Nie znalazłem w Wikidacie osoby „${person}” z miejscem urodzenia. Spróbuj podać imię i nazwisko w mianowniku.`);
    const links = e => Object.keys(e.sitelinks || {}).length;
    const who = people.length === 1 || links(people[0]) > 3 * links(people[1]) ? people[0] : await choose("O którą osobę chodzi?", people.map(e => ({ label: lab(e) + (e.descriptions?.pl ? " (" + e.descriptions.pl.value + ")" : ""), value: e })));
    const pid = who.claims.P19[0].mainsnak.datavalue.value.id;
    const P = (await getJson(WD + "action=wbgetentities&props=labels|claims&languages=pl|mul|en&ids=" + pid)).entities[pid];
    const c = P.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    if (!c) throw new Stop(`Wikidata podaje miejsce urodzenia: ${lab(P)}, ale bez współrzędnych.`);
    return { lon: c.longitude, lat: c.latitude, name: `${lab(P)}, miejsce urodzenia: ${lab(who)}`, zoom: 13,
      note: `Wikidata wskazuje tylko miejsce „${lab(P)}”, a punkt to jego ogólne współrzędne. To nie musi być dom ani dokładne miejsce urodzenia.`,
      src: [["Wikidata: " + lab(who), "https://www.wikidata.org/wiki/" + who.id], ["Wikidata: " + lab(P), "https://www.wikidata.org/wiki/" + pid]] };
  }

  async function parcel(id) {
    const r = await fetch("https://uldk.gugik.gov.pl/?request=GetParcelByIdOrNr&result=geom_wkt,teryt&srid=4326&id=" + encodeURIComponent(id));
    const lines = (await r.text()).trim().split("\n");
    if (!/^\d+/.test(lines[0]) || /^-/.test(lines[0]) || !lines[1]) throw new Stop(`Nie znalazłem działki „${id}” w usłudze ULDK. Podaj identyfikator, np. 141201_1.0001.1867/2, albo nazwę obrębu i numer.`);
    if (lines.length > 2) throw new Stop("Takich działek jest kilka. Podaj pełny identyfikator działki.");
    const [wkt, teryt] = lines[1].split("|");
    const body = wkt.replace(/^SRID=\d+;/, ""), multi = /^MULTI/.test(body);
    const rings = [...body.matchAll(/\(([^()]+)\)/g)].map(m => m[1].split(",").map(p => p.trim().split(/\s+/).map(Number)));
    const geom = multi ? { type: "MultiPolygon", coordinates: rings.map(x => [x]) } : { type: "Polygon", coordinates: rings };
    const feature = { type: "Feature", geometry: geom, properties: {} }, c = turf.centroid(feature).geometry.coordinates;
    return { lon: c[0], lat: c[1], name: "działka " + teryt.trim(), feature, zoom: 16, src: [["Usługa Lokalizacji Działek Katastralnych, Główny Urząd Geodezji i Kartografii", "https://uldk.gugik.gov.pl/"]] };
  }

  /* zamienia opis miejsca na punkt */
  async function resolve(phrase) {
    const f = A.fold(phrase || "");
    if (!f || /^(tego |ten |tym )?(punkt\w*|miejsc\w*)$|^(tu|tutaj|niego|niej|tego)$/.test(f)) {
      if (!current) throw new Stop("Najpierw kliknij mapę albo podaj miejsce.");
      return current;
    }
    let m = phrase.match(/^(?:miejsce urodzenia|miejsca urodzenia|miejscu urodzenia|dom urodzenia)\s+(.+)/i);
    if (m) return bornPlace(m[1]);
    m = phrase.match(/^(-?\d{2}\.\d+)\s*[,; ]\s*(-?\d{2}\.\d+)$/);
    if (m) { const a = +m[1], b = +m[2], lat = Math.max(a, b), lon = Math.min(a, b); return { lat, lon, name: `${lat}, ${lon}`, zoom: 15 }; }
    if (/^dzialk/.test(f) || /^\d{6}_\d\./.test(f)) return plot(phrase.replace(/^dzia[łl]\S*\s+(?:nr\s+)?/i, ""));
    m = phrase.match(/^(.+?)(?:\s+(?:w|we)\s+|\s*,\s*)(.+)$/i);
    const hit = m ? await street(m[1], m[2]) : await locality(phrase);
    if (hit) return hit;
    throw new Stop(m ? `Nie znalazłem w adresach „${m[1]}” w miejscowości „${m[2]}”. Umiem szukać ulic, rynku i adresów, a budynków po nazwie jeszcze nie.` : `Nie znalazłem miejscowości „${phrase}”. Spróbuj w mianowniku, a dla adresu napisz np. „Rynek 1, Pszczyna”.`);
  }

  const foot = p => `${p.note ? `<span class="warn">${esc(p.note)}</span>` : ""}${p.src ? `<span class="small">Źródło: ${p.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")}</span>` : ""}`;
  const km = m => m < 1000 ? Math.round(m) + " m" : (m / 1000).toLocaleString("pl-PL", { maximumFractionDigits: m < 10000 ? 2 : 1 }) + " km";
  const draw = features => map.getSource("wynik").setData(fc(features));
  const fit = g => { const b = turf.bbox(g); map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 50, maxZoom: 16, duration: 900 }); };

  /* ---- warstwy ---- */
  const LNAME = { zabytki: "zabytki (wybór z rejestru)", pomniki: "pomniki historii", grodziska: "grodziska", gpz: "stacje GPZ" };
  const LSRC = { zabytki: "Narodowy Instytut Dziedzictwa, rejestr zabytków nieruchomych (aplikacja ma tylko wybór obiektów)", pomniki: "Narodowy Instytut Dziedzictwa, pomniki historii", grodziska: "© autorzy OpenStreetMap", gpz: "stacje z zestawień dostępnych mocy przyłączeniowych operatorów sieci elektroenergetycznych" };
  const loaded = {};
  function layerData(id) {
    if (!loaded[id]) loaded[id] = (async () => {
      if (id === "gpz") return (await getJson("../data/gpz-moce.geojson")).features.map(f => ({ type: "Feature", geometry: f.geometry, properties: { n: f.properties.n } }));
      if (id === "pomniki") return (await getJson("../data/zabytki/pomniki.geojson")).features;
      if (id === "grodziska") return (await getJson("../data/zabytki/grodziska.geojson")).features;
      const all = await Promise.all(["02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22", "24", "26", "28", "30", "32"].map(w => getJson(`../data/dziedzictwo/${w}.json`)));
      return all.flatMap(d => Object.values(d.gminy).flatMap(g => (g.z || []).filter(z => z.c).map(z => ({ type: "Feature", geometry: { type: "Point", coordinates: z.c }, properties: { n: [z.n, z.m].filter(Boolean).join(", ") } }))));
    })().catch(e => { delete loaded[id]; throw e; });
    return loaded[id];
  }

  const HELP = `Umiem na razie tyle:<ul><li>pokazać miejsce, adres, działkę (po identyfikatorze) lub współrzędne,</li><li>zrobić bufor wokół miejsca, działki lub klikniętego punktu,</li><li>zmierzyć odległość w linii prostej,</li><li>znaleźć w promieniu zabytki, pomniki historii, grodziska i stacje GPZ,</li><li>włączyć lub wyłączyć te cztery warstwy,</li><li>poszukać miejsca urodzenia znanej osoby.</li></ul>Napisz „wyczyść”, żeby zacząć od nowa.`;

  async function run(c) {
    if (c.cmd === "help") return say(HELP);
    if (c.cmd === "clear") { for (const id of ["wynik", ...POINTS]) map.getSource(id).setData(fc([])); marker?.remove(); current = null; return say("Wyczyszczone."); }
    if (c.cmd === "layer") {
      const f = c.on ? await layerData(c.layer) : [];
      map.getSource(c.layer).setData(fc(f));
      return say(chips([c.on ? "włącz" : "wyłącz", LNAME[c.layer]]) + (c.on ? `Pokazuję obiekty: ${f.length.toLocaleString("pl-PL")}.<span class="small">Źródło: ${esc(LSRC[c.layer])}</span>` : "Warstwa wyłączona."));
    }
    if (c.cmd === "show") {
      const p = await resolve(c.place); setPoint(p); draw(p.feature ? [p.feature] : []);
      p.feature ? fit(p.feature) : map.flyTo({ center: [p.lon, p.lat], zoom: p.zoom || 14, duration: 900 });
      return say(chips(["pokaż", p.name]) + "Pokazuję na mapie." + foot(p));
    }
    if (c.cmd === "buffer") {
      const r = c.radius || await choose("Jak duży ma być bufor?", [100, 200, 500, 1000, 5000].map(m => ({ label: km(m), value: m })));
      if (r < 1 || r > 100000) throw new Stop("Bufor może mieć od 1 m do 100 km.");
      const p = await resolve(c.place);
      const buf = turf.buffer(p.feature || turf.point([p.lon, p.lat]), r / 1000, { units: "kilometers", steps: 64 });
      setPoint(p); draw(p.feature ? [buf, p.feature] : [buf]); fit(buf);
      const d = say(chips(["bufor", km(r), p.name]) + `Gotowe. Bufor ${p.feature ? "wokół granicy działki" : "wokół punktu"} ma ok. ${(turf.area(buf) / 10000).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} ha.` + foot(p) +
        `<div class="opts"><button type="button" data-k="1">Co jest w tym zasięgu?</button></div>`);
      d.onclick = e => { const b = e.target.closest("[data-k]"); if (b && !busy) { b.disabled = true; current = p; exec({ cmd: "nearby", radius: r, kinds: Object.keys(LNAME), place: "" }); } };
      return;
    }
    if (c.cmd === "distance") {
      const a = await resolve(c.a), b = await resolve(c.b), line = turf.lineString([[a.lon, a.lat], [b.lon, b.lat]]);
      draw([line, turf.point([a.lon, a.lat]), turf.point([b.lon, b.lat])]); setPoint(b); fit(line);
      return say(chips(["odległość", a.name, b.name]) + `<b>${km(turf.length(line, { units: "kilometers" }) * 1000)}</b> w linii prostej. Drogą będzie zwykle dalej.` + foot({ note: a.note || b.note, src: [...(a.src || []), ...(b.src || [])] }));
    }
    if (c.cmd === "nearby") {
      if (c.radius > 100000) throw new Stop("Największy promień to 100 km.");
      const p = await resolve(c.place), area = turf.buffer(p.feature || turf.point([p.lon, p.lat]), c.radius / 1000, { units: "kilometers", steps: 64 });
      const hits = [], parts = [];
      for (const k of c.kinds) {
        const L = (await layerData(k)).filter(f => f.geometry?.type === "Point" && turf.booleanPointInPolygon(f, area))
          .map(f => ({ f, d: turf.distance([p.lon, p.lat], f.geometry.coordinates) * 1000 })).sort((x, y) => x.d - y.d);
        hits.push(...L.map(x => x.f));
        parts.push(`<div><b>${esc(LNAME[k])}: ${L.length}</b>${L.length ? `<ul>${L.slice(0, 6).map(x => `<li>${esc(x.f.properties.n || "bez nazwy")} (${km(x.d)})</li>`).join("")}${L.length > 6 ? `<li>i jeszcze ${L.length - 6}, są na mapie</li>` : ""}</ul>` : ""}</div>`);
      }
      setPoint(p); draw(p.feature ? [area, p.feature] : [area]); map.getSource("blisko").setData(fc(hits)); fit(area);
      return say(chips(["w zasięgu", km(c.radius), p.name]) + parts.join("") + `<span class="small">Dane: ${esc(c.kinds.map(k => LSRC[k]).join("; "))}. Brak na liście nie znaczy, że w terenie nic nie ma.</span>` + foot(p));
    }
    say((c.why === "layer" ? "Nie mam takiej warstwy. " : "Nie rozumiem tego polecenia. ") + HELP);
  }

  async function exec(c) {
    if (busy) return;
    busy = true; $("#log").setAttribute("aria-busy", "true");
    try { await ready; await run(c); }
    catch (e) { console.error(e); say(esc(e instanceof Stop ? e.message : "Coś poszło nie tak. Spróbuj ponownie za chwilę.")); }
    finally { busy = false; $("#log").removeAttribute("aria-busy"); }
  }
  function submit(text) {
    if (!text.trim()) return false;
    if (busy) { say("Chwila, kończę poprzednie polecenie. Jeśli o coś pytam, wybierz odpowiedź."); return false; }
    say(esc(text), "me"); exec(A.parse(text) || { cmd: "unknown" }); return true;
  }
  $("#f").onsubmit = e => { e.preventDefault(); if (submit($("#q").value)) $("#q").value = ""; };
  $("#ex").innerHTML = EXAMPLES.map(x => `<button type="button">${esc(x)}</button>`).join("");
  $("#ex").onclick = e => { if (e.target.tagName === "BUTTON") submit(e.target.textContent); };
  say("Cześć! Napisz polecenie albo wybierz przykład poniżej. " + HELP);
})();
