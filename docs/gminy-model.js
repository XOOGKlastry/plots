/* Pure municipality data rules, shared by the browser and node:test. */
(function (root) {
  "use strict";
  const definitions = [
    { key: "ludnosc", label: "Mieszkańcy", unit: "os.", category: "Ludność", digits: 0, base: true },
    { key: "powierzchnia", label: "Powierzchnia", unit: "km²", category: "Ludność", digits: 2 },
    { key: "przyrost_naturalny", label: "Przyrost naturalny", unit: "na 1000 os.", category: "Ludność", digits: 2 },
    { key: "obciazenie_demograficzne", label: "Osoby w wieku nieprodukcyjnym", unit: "na 100 os. w wieku produkcyjnym", category: "Ludność", digits: 1 },
    { key: "saldo_migracji", label: "Saldo migracji", unit: "na 1000 os.", category: "Ludność", digits: 1, base: true },
    { key: "pit_na_mieszk", label: "PIT na mieszkańca", unit: "zł", category: "Finanse i firmy", digits: 2 },
    { key: "firmy_na_1000", label: "Podmioty REGON", unit: "na 1000 os.", category: "Finanse i firmy", digits: 1 },
    { key: "dochod_na_mieszk", label: "Dochody budżetu na mieszkańca", unit: "zł", category: "Finanse i firmy", digits: 2, base: true },
    { key: "bezrobocie_proc", label: "Udział bezrobotnych w ludności w wieku produkcyjnym", unit: "%", category: "Finanse i firmy", digits: 1, base: true },
    { key: "mieszkanie_m2_os", label: "Powierzchnia mieszkania na osobę", unit: "m²", category: "Warunki życia", digits: 1 },
    { key: "kanalizacja_proc", label: "Korzystający z kanalizacji", unit: "%", category: "Warunki życia", digits: 1, base: true },
    { key: "wodociag_proc", label: "Korzystający z wodociągu", unit: "%", category: "Warunki życia", digits: 1, base: true },
    { key: "lesistosc_proc", label: "Lesistość", unit: "%", category: "Środowisko", digits: 1, base: true }
  ];
  /* Long categories are split into their own tabs: migration and commuting leave "Ludność", "Usługi" splits by kind of place. */
  const USL = { "Sklepy i usługi": "Handel", "Paczki": "Paczki", "Transport": "Transport", "Zdrowie": "Zdrowie i służby", "Bezpieczeństwo i urzędy": "Zdrowie i służby", "Edukacja": "Szkoły i rekreacja", "Kultura, sport, rekreacja": "Szkoły i rekreacja" };
  function recategorize(d) {
    if (d.category === "Ludność") {
      const to = d.group === "Dojazdy do pracy" || /dojazd/.test(d.key) ? "Dojazdy"
        : d.group === "Migracje" || /migr|zamel|wymel|zagranica|cudzoz|przybyli|od_urodzenia|^bdl_(1365224|80122|1365229|80124|1365234|80125)$/.test(d.key) ? "Migracje"
        : /^Gospodarstwa/.test(d.group || "") || /malzen|bdl_450543/.test(d.key) ? "Rodziny" : null;
      if (to) { d.category = to; delete d.group; }
    } else if (d.category === "Usługi") {
      const to = USL[d.group] || "Turystyka";
      d.category = to; if (d.group === to || to === "Handel" || to === "Paczki" || to === "Transport") delete d.group;
    }
    return d;
  }
  definitions.forEach(recategorize);
  function normalize(value) {
    return String(value ?? "").toLocaleLowerCase("pl-PL").replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }
  function parcelTeryt(id) {
    const match = String(id || "").match(/^(\d{6})_(\d)\./);
    if(!match)return null;
    const code=match[1]+match[2];
    return /[45]$/.test(code)?code.slice(0,6)+'3':/[89]$/.test(code)?code.slice(0,4)+'011':code;
  }
  function search(gminy, query, limit = 6) {
    const needle = normalize(query);
    if (needle.length < 2) return [];
    const tokens = needle.split(/\s+/);
    return gminy.map((g) => {
      const name = normalize(g.n), hay = `${name} ${normalize(g.typ)} ${g.k}`;
      if (!tokens.every((t) => hay.includes(t))) return null;
      const rank = g.k === needle ? 0 : name === needle ? 1 : name.startsWith(needle) ? 2 : 3;
      return { g, rank };
    }).filter(Boolean).sort((a, b) => a.rank - b.rank || a.g.n.localeCompare(b.g.n, "pl") || a.g.k.localeCompare(b.g.k)).slice(0, limit).map((item) => item.g);
  }
  function metric(gmina, definition, selectedYear = gmina._selectedYear) {
    // Live API data wins only when it is newer or has a longer series than the bundled national file.
    const own = gmina._gus?.[definition.key], ext = external && external(gmina.k, definition);
    const newer = (a, b) => (a.year || 0) > (b.year || 0) || ((a.year || 0) === (b.year || 0) && (a.history?.length || 0) > (b.history?.length || 0));
    const direct = own && ext ? (newer(own, ext) ? own : ext) : own || ext;
    if (direct) {
      const observation = selectedYear ? direct.history?.find(v => v.year === selectedYear) : direct;
      return { ...definition, value: observation && Number.isFinite(observation.value) ? observation.value : null, year: observation?.year || selectedYear || null, source: direct.source, sourceUrl: direct.sourceUrl, variableId: direct.variableId, history: direct.history || [] };
    }
    const extra = gmina.uzupelnienia || {};
    const hasExtra = !definition.base && Number.isFinite(extra[definition.key]);
    const raw = hasExtra ? extra[definition.key] : gmina[definition.key];
    let value = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
    const rawYear = hasExtra ? extra.lata?.[definition.key] : gmina[definition.key + "_rok"];
    const year = Number.isInteger(rawYear) && rawYear >= 1900 ? rawYear : null;
    if (selectedYear && year !== selectedYear) value = null;
    return { ...definition, value, year, source: hasExtra || year ? "GUS BDL" : "GUS BDL, zestaw referencyjny (rok nieznany)", reference: !year && value !== null, sourceKey: hasExtra ? definition.key : null };
  }
  /* Wartości tego samego wskaźnika we wszystkich gminach, potrzebne do rankingu. Liczone raz na wskaźnik i rok,
     bez kopiowania całej historii każdej gminy; pamięć czyści się, gdy dojdą nowe dane. */
  const peerCache = new Map();
  function peer(gmina, definition, year) {
    const fast = external?.peer && !gmina._gus?.[definition.key] ? external.peer(gmina.k, definition, year) : undefined;
    return fast === undefined ? metric(gmina, definition, year) : fast;
  }
  function peers(gminy, definition, year) {
    year = year || null;
    const key = definition.key + "|" + (year || "");
    let entry = peerCache.get(key);
    if (!entry || entry.gminy !== gminy) peerCache.set(key, entry = { gminy, list: gminy.map(g => peer(g, definition, year)) });
    // dane pobrane na żywo dla oglądanych gmin mogły się zmienić od ostatniego razu
    else gminy.forEach((g, i) => { if (g._gus) entry.list[i] = peer(g, definition, year); });
    return entry.list;
  }
  function touch() { peerCache.clear(); }
  /* Długie liczenie w kawałkach: co kilka milisekund oddaje czas przeglądarce, żeby animacje nie stawały. */
  function breather(ms = 8) {
    let t = performance.now();
    return () => performance.now() - t < ms ? null : new Promise(r => setTimeout(r, 0)).then(() => { t = performance.now(); });
  }
  function addDefinitions(items) {
    touch();
    for (const item of items) {
      const definition = { key:item.key, label:item.label, unit:item.unit, category:item.category, digits:item.digits };
      for (const flag of ["descriptive","lowerBetter","level","source","group","icon","mapVariant"]) if (item[flag] !== undefined) definition[flag] = item[flag];
      const existing = definitions.find(d=>d.key===item.key);
      recategorize(definition);
      if(existing)Object.assign(existing,definition);else definitions.push(definition);
    }
  }
  function metrics(gmina) { return definitions.map((d) => metric(gmina, d)); }
  function formatValue(item, withUnit = true) {
    if (item.value === null) return "Brak danych";
    // kwoty w złotych od 100 zł bez groszy i bez ułamków (7 724 zł zamiast 7724,4 zł)
    const zl = /^zł/.test(item.unit || "") && Math.abs(item.value) >= 100;
    const value = item.value.toLocaleString("pl-PL", { maximumFractionDigits: zl ? 0 : item.digits, useGrouping: zl ? "always" : "auto" });
    return value + (withUnit && item.unit ? " " + item.unit : "");
  }
  let external = null;
  function setExternal(fn) { external = typeof fn === "function" ? fn : null; touch(); }
  const api = { recategorize, definitions, normalize, parcelTeryt, search, metric, metrics, peer, peers, touch, breather, formatValue, addDefinitions, setExternal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.GminyModel = api;
})(typeof window !== "undefined" ? window : globalThis);
