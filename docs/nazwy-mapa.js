/* Mapa dawnych nazw: jak nazywały się miejscowości ziem zachodnich i północnych przed 1945 r., w pierwszych miesiącach po wojnie i dziś.
   Widok włącza warstwa „Dawne nazwy miejscowości”, przycisk w opowieści albo adres ?nazwy=1.
   Dane: data/opowiesci/nazwy.json (p = [x, y, dziś, po niemiecku, ranga, nr gminy, nazwa z 1945 r. albo 0, pochodzenie], o = obrys obszaru);
   nazwy_skad.json: opisy pochodzenia i hasła Wikipedii, wczytywane dopiero w tym widoku. */
window.NazwyMapa = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), ID = "dawne-nazwy", W = "x-dawne-nazwy";
  const POLA = [["d", "Niemiecka", "#3d5a73", "Przed 1945 r."], ["w", "W 1945 r.", "#9a5b13", "Po wojnie"], ["n", "Dzisiejsza", "#8f1226", "Dziś"]];
  /* Skąd wzięła się polska nazwa: o = od człowieka, t = ten sam sens, c = ten sam sens tylko części nazwy, b = podobne brzmienie, i = zupełnie inna; brak = nie rozstrzygamy. */
  const SKAD = [["o", "Od człowieka", "#8f1226"], ["t", "Przetłumaczona", "#2f7d4f"], ["c", "Częściowo ta sama", "#8a9a2b"], ["b", "Podobne brzmienie", "#3f6fb0"], ["i", "Zupełnie inna", "#b0701a"]];
  const css = `
body.nazwy-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab,.maplibregl-popup){display:none!important}
.nm[hidden],.nm [hidden]{display:none!important}
.nm{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:360px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 10px 34px rgba(20,30,60,.18);font-size:15px;line-height:1.45}
.nm button,.nm input{font:inherit;color:inherit}.nm button{cursor:pointer;touch-action:manipulation}
.nm-g{display:flex;align-items:flex-start;gap:10px}.nm-g>div{flex:1;min-width:0}.nm h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.nm-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.nm-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.nm-x svg{width:18px;height:18px;fill:currentColor}
.nm-p{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:14px;padding:4px;border-radius:14px;background:#eef1f3}
.nm-p button{min-height:44px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;color:#4a515c}
.nm-p button[aria-pressed=true]{background:var(--c);color:#fff}
.nm-s{position:relative;display:block;margin-top:10px}.nm-s svg{position:absolute;left:13px;top:14px;width:18px;height:18px;fill:#6b7078;pointer-events:none}.nm-s input{width:100%;height:46px;box-sizing:border-box;padding:0 12px 0 40px;border:1.5px solid #d5dae0;border-radius:13px;background:#fff;font-size:16px}
.nm-w{display:grid;margin-top:6px}.nm-w button{display:flex;justify-content:space-between;gap:12px;min-height:44px;padding:8px 10px;border:0;border-radius:10px;background:none;text-align:left}.nm-w button:is(:hover,:focus-visible){background:#eef1f3}.nm-w b{font-weight:650}.nm-w span{color:#565b66;text-align:right}.nm-w p{margin:6px 10px;color:#565b66}
.nm-r{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:8px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-size:14.5px;font-weight:650}.nm-r svg{width:18px;height:18px;fill:currentColor}.nm-r[aria-expanded=true]{background:#dfe8ec;color:#254B5D}
.nm-l{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px}.nm-l button{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 8px;border:0;border-radius:10px;background:none;text-align:left;font-size:13.5px;line-height:1.2}.nm-l button:is(:hover,:focus-visible){background:#eef1f3}.nm-l button[aria-pressed=true]{background:#e3e9ec;font-weight:650}.nm-l i,.nm-sk i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--c)}
.nm-sk{margin-top:12px}.nm-sk b{display:flex;align-items:center;gap:8px;font-weight:650}.nm-sk p{margin:3px 0 0;color:#1b1e24;font-size:14.5px}.nm-sk a{display:inline-flex;align-items:center;min-height:32px;margin-right:16px;color:#254B5D;font-size:14px;font-weight:600}
.nm-k{margin-top:14px;padding-top:14px;border-top:1px solid #e6e8ec}.nm-k dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:baseline;margin:0}.nm-k dt{color:#565b66;font-size:13.5px}.nm-k dd{margin:0;font-size:19px;font-weight:650;line-height:1.2;color:var(--c);overflow-wrap:anywhere}.nm-k .nm-d,.nm-w b i{font-family:"Grenze Gotisch",serif;font-weight:560;font-style:normal;font-size:1.12em}.nm-k .nm-d{font-size:22px}.nm-k dd s{text-decoration-thickness:1.5px;text-decoration-color:#c92a2a}.nm-k p{margin:8px 0 0;color:#565b66;font-size:14px}
.nm-a{display:flex;gap:8px;margin-top:12px}.nm-a button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 10px;border:0;border-radius:13px;background:#eef1f3;font-weight:650;font-size:14.5px}.nm-szu{display:none!important}.nm-los i{font-style:normal}@media(max-width:767px){.nm.ma .nm-los i{display:none}.nm.ma .nm-a{position:sticky;bottom:-12px;margin:4px -14px -12px;padding:8px 14px 12px;background:#fff}.nm.ma .nm-szu{display:flex!important}}.nm-a svg{width:18px;height:18px;fill:currentColor}.nm-a .nm-op{background:#306078;color:#fff}
.nm.okn-zw .nm-k :is(.nm-sk,.nm-ops){display:none!important}
.nm small{display:block;margin-top:12px;color:#6b7078;font-size:12px;line-height:1.4}
@media(max-width:767px){.nm{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:52dvh;padding:12px 14px;border-radius:18px}.nm h2{font-size:19px}.nm-g p,.nm small{display:none}.nm-g{align-items:center}.nm-x{margin:-4px -6px -4px 0}.nm-p{margin-top:8px}.nm-k{margin-top:10px;padding-top:10px}.nm-a{margin-top:10px}
 .nm-g{position:sticky;top:-12px;z-index:1;margin:-12px -14px 0;padding:12px 14px 4px;background:#fff}.nm.ma{max-height:46dvh}.nm.ma :is(.nm-p,.nm-s,.nm-w,.nm-r,.nm-l){display:none}.nm.ma .nm-k{margin-top:0;padding-top:4px;border-top:0}
 body.nazwy-on .maplibregl-ctrl-scale{display:none}
 body.nazwy-on.layers-open .nm{display:none}body.nazwy-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}
 body.nazwy-on :is(.maplibregl-ctrl-bottom-right,.maplibregl-ctrl-bottom-left){bottom:calc(var(--nm,260px) + 74px - (100dvh - var(--nmm,782px)))}}
html:not(.no-anim) .nm:not([hidden]){animation:nm .3s cubic-bezier(.2,1,.4,1)}@keyframes nm{from{opacity:0;transform:translateY(12px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
  const goly = s => String(s).toLowerCase().replace(/ł/g, "l").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let box = null, okno = null, on = false, pole = "d", kto = null, skad = false, tylko = "", O = null, D = null, S = null, bylo = null, wroc = null, schowane = [], t = 0;

  /* ---------- mapa ---------- */
  const kol = p => skad ? ["match", ["get", "k"], ...SKAD.flatMap(q => [q[0], q[2]]), "#a7adb5"] : p === "w" ? ["case", ["has", "w"], POLA[1][2], "#9fabb6"] : POLA.find(q => q[0] === p)[2];
  /* Stara nazwa zostaje wyżej, przekreślona i w swoim kolorze, a nowa stoi pod nią. Niemieckie nazwy mają krój gotycki. */
  const kr = (k, x) => ["literal", [k === "d" ? `Grenze Gotisch ${x ? "Skreslony" : "Medium"}` : `Barlow Semi Condensed ${x ? "Skreslony" : "Medium"}`]], kk = k => POLA.find(q => q[0] === k)[2];
  const napis = p => { const g = k => ["get", k], ma = ["has", "w"], rozne = (a, b) => ["!=", ["coalesce", g(a), ""], ["coalesce", g(b), ""]];
    const teraz = k => [g(k), { "text-font": kr(k), ...(k === "d" ? { "font-scale": 1.1 } : {}) }], stara = k => [g(k), { "text-font": kr(k, 1), "font-scale": k === "d" ? .92 : .82, "text-color": kk(k) }, "\n", {}], dalej = k => ["\n", {}, g(k), { "text-font": kr(k), "font-scale": .78, "text-color": "#5b6470" }], sam = k => ["format", ...teraz(k)];
    const pelny = p === "d" ? ["case", rozne("d", "n"), ["format", ...teraz("d"), ...dalej("n")], sam("d")] : p === "w" ? ["case", ma, ["format", ...stara("d"), ...teraz("w"), ...dalej("n")], ["format", ...teraz("d"), ...dalej("n")]] : ["case", rozne("d", "n"), ["format", ...stara("d"), ...teraz("n")], sam("n")];
    return pelny; }; // bez ["zoom"]: przy zależności od zbliżenia MapLibre gubi osobne kolory części napisu
  function maluj() {
    if (!map.getLayer(W)) return; const w = pole === "w" && !skad, ma = ["has", "w"], jest = q => skad && tylko ? ["all", q, ["==", ["get", "k"], tylko]] : q;
    map.setPaintProperty(W, "circle-color", kol(pole)); map.setPaintProperty(W, "circle-opacity", w ? ["case", ma, 1, .45] : skad && tylko ? ["case", ["==", ["get", "k"], tylko], 1, .12] : .85);
    map.setPaintProperty(W, "circle-radius", ["interpolate", ["linear"], ["zoom"], 5, w ? ["case", ma, 3, 1] : skad ? ["case", ["==", ["get", "k"], "o"], 4, ["match", ["get", "r"], 0, 3.8, 1, 2.6, 1.5]] : ["match", ["get", "r"], 0, 3.8, 1, 2.6, 1.1], 11, w ? ["case", ma, 7, 3.5] : ["match", ["get", "r"], 0, 8, 1, 7, 4.5]]);
    map.setFilter(W + "-t", w ? ma : tylko === "o" && skad ? ["==", ["get", "k"], "o"] : jest(["<", ["get", "r"], 2])); map.setFilter(W + "-w", w ? ["!", ma] : tylko === "o" && skad ? ["==", ["get", "i"], -1] : jest([">", ["get", "r"], 1]));
    for (const id of [W + "-t", W + "-w"]) { map.setLayoutProperty(id, "text-field", napis(pole)); map.setPaintProperty(id, "text-color", kol(pole)); }
    map.setFilter(W + "-s", ["==", ["get", "i"], kto ?? -1]);
  }
  /* Podpisy podkładu znikają tylko tam, gdzie mamy swoje: w środku Polski zostają. */
  function podklad() {
    if (!on || !D?.o) return;
    for (const w of map.getStyle()?.layers || []) { if (w.type !== "symbol" || w["source-layer"] !== "place" || /state|country|continent/.test(w.id)) continue;
      const f = map.getFilter(w.id) || null; if (JSON.stringify(f || "").includes('"within"')) continue;
      schowane.push([w.id, f]); map.setFilter(w.id, ["all", ...(f ? [f] : []), ["!", ["within", D.o]]]); }
  }
  const oddaj = () => { for (const [id, f] of schowane) if (map.getLayer(id)) map.setFilter(id, f); schowane = []; };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on) { podklad(); maluj(); } }, 250); };
  const mobil = () => innerWidth < 768, margines = () => mobil() ? { top: 74, left: 14, right: 14, bottom: (box?.offsetHeight || 220) + 84 } : { top: 30, right: 80, bottom: 30, left: 400 };
  const wys = () => { document.body.style.setProperty("--nm", (box?.offsetHeight || 260) + "px"); document.body.style.setProperty("--nmm", map.getContainer().offsetHeight + "px"); };
  const calosc = ms => map.fitBounds([[14.1, 49.95], [22.9, 54.85]], { padding: margines(), duration: ms });

  /* ---------- panel ---------- */
  const gm = p => { const g = S?.gm?.get(D.g[p[5]]); return g ? `gmina ${g}` : ""; };
  function wybierz(p) { pole = p; if (p === "w" && skad) pokazSkad(false); box.querySelectorAll(".nm-p button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p)); maluj(); losNapis(); karta(kto); }
  const losNapis = () => { $(".nm-los span").innerHTML = pole === "w" || (skad && tylko) ? "Inna taka nazwa" : "Wylosuj<i> miejsce</i>"; };
  function pokazSkad(v, k = "") { skad = v; tylko = v ? k : ""; const b = $(".nm-r"), l = $(".nm-l"); b.setAttribute("aria-expanded", v); l.hidden = !v; l.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.k === tylko)); losNapis(); maluj(); wys(); }
  /* „Linde to po niemiecku lipa”: znaczenie pokazujemy na słowach, które widać w obu nazwach */
  function opisSkad(i, q) {
    const w = O?.o?.[i], rod = SKAD.find(x => x[0] === q[7]), h = O?.w?.[i], wiki = (t, n) => `<a href="https://pl.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, "_"))}" target="_blank" rel="noopener">${esc(n)}</a>`; if (!O) return "";
    const sl = (O.s?.[i] || []).map(j => O.c[j]).map(([a, b]) => `${esc(a)} to ${esc(b)}`).join(", ");
    const t = w ? esc(w[0]) : q[7] === "t" ? `To samo znaczenie: ${sl}.` : q[7] === "c" ? `Zgadza się część nazwy: ${sl}. Reszta jest inna.` : q[7] === "b" ? "Obie nazwy brzmią podobnie, więc jedna najpewniej powstała z drugiej." : q[7] === "i" ? "Porównanie samych nazw nie pokazuje podobieństwa w brzmieniu ani w znaczeniu. Nie sprawdził tego jeszcze językoznawca." : "Z samych nazw nie da się tego rozstrzygnąć.";
    const art = h === 1 ? q[2] : h; return `<div class="nm-sk"><b style="--c:${rod?.[2] || "#a7adb5"}"><i></i>${rod?.[1] || "Pochodzenie niepewne"}</b><p>${t}</p>${w?.[1] ? wiki(w[1], w[1].replace(/ \(.*/, "")) : ""}${art ? wiki(art, "Wikipedia: " + q[2]) : ""}</div>`;
  }
  function karta(i) {
    kto = i; const e = $(".nm-k"), q = i == null ? null : D.p[i]; e.hidden = !q; if (map.getLayer(W + "-s")) map.setFilter(W + "-s", ["==", ["get", "i"], i ?? -1]);
    if (q) e.innerHTML = `<dl>${POLA.map(([p, , c, l]) => { const v = p === "d" ? q[3] : p === "w" ? q[6] : q[2]; return v ? `<dt>${l}</dt><dd class="nm-${p}" style="--c:${c}">${p === "n" || (p === "d" && v === q[2]) ? esc(v) : `<s>${esc(v)}</s>`}</dd>` : ""; }).join("")}</dl>${pole === "w" && !q[6] ? "<p>Nie znamy nazwy, której używano tu w pierwszych miesiącach.</p>" : gm(q) ? `<p>${esc(gm(q))}</p>` : ""}${opisSkad(i, q)}<section class="nm-ops" hidden></section>`;
    const OM = window.OpowiesciMiejsca; if (q && OM) Promise.all([q[7] === "o" ? OM.krok("zachod", "Kętrzyn od") : null, OM.punkt(q[0], q[1], q[4] < 2 ? 5 : 2.5)]).then(([o, L]) => { if (kto !== i) return; if (o) L = [o, ...L.filter(x => x.id !== o.id)]; L = L.filter(x => !(wroc && x.id === wroc.story && x.krok === wroc.idx)); OM.wstaw(e.querySelector(".nm-ops"), L, "W opowieściach", 2); wys(); }).catch(() => {});
    /* telefon: przy wybranym miejscu zostaje tytuł i karta, a okienko nie przewija się samo */
    box.classList.toggle("ma", !!q); if (mobil()) box.scrollTop = 0; else if (q) e.scrollIntoView?.({ block: "nearest" }); wys();
  }
  function lec(i, z) { const q = D.p[i]; if (skad && tylko && q[7] !== tylko) pokazSkad(true); karta(i); map.fitBounds([[q[0], q[1]], [q[0], q[1]]], { padding: margines(), maxZoom: z || Math.max(map.getZoom(), q[4] < 2 ? 9 : 10.5), duration: 1500 }); }
  function szukaj(v) {
    const s = goly(v.trim()), e = $(".nm-w"); if (s.length < 2 || !S) { e.innerHTML = ""; wys(); return; }
    const L = []; for (let i = 0; i < S.k.length; i++) { const m = S.k[i], a = m.findIndex(x => x === s), b = a < 0 ? m.findIndex(x => x.startsWith(s)) : a, c = b < 0 && s.length > 3 ? m.findIndex(x => x.includes(s)) : b; if (c >= 0) L.push([a >= 0 ? 0 : b >= 0 ? 1 : 2, D.p[i][4], i]); }
    L.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
    e.innerHTML = L.slice(0, mobil() ? 4 : 6).map(([, , i]) => { const q = D.p[i]; return `<button type="button" data-i="${i}"><b><i>${esc(q[3])}</i>${q[6] ? ` <span>${esc(q[6])}</span>` : ""}</b><span>${esc(q[2])}</span></button>`; }).join("") || "<p>Nie ma takiej nazwy. Mapa obejmuje ziemie, które przypadły Polsce w 1945 r.</p>"; wys();
  }
  function losuj() { const L = []; D?.p.forEach((q, i) => { if (i !== kto && (skad && tylko ? q[7] === tylko : pole === "w" ? q[6] : q[4] < 3)) L.push(i); }); if (L.length) lec(L[Math.floor(Math.random() * L.length)]); }
  const klik = e => { if (!map.getLayer(W)) return; const r = mobil() ? 18 : 10, H = map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: [W, W + "-t", W + "-w"] });
    const b = H.map(f => { const q = map.project(f.geometry.coordinates); return [Math.hypot(q.x - e.point.x, q.y - e.point.y) - (pole === "w" && f.properties.w ? 12 : 0), f.properties.i]; }).sort((x, y) => x[0] - y[0])[0]; karta(b ? b[1] : null); };
  const ruch = e => { map.getCanvas().style.cursor = map.getLayer(W) && map.queryRenderedFeatures(e.point, { layers: [W, W + "-t", W + "-w"] }).length ? "pointer" : ""; };
  function zbuduj() {
    box = document.createElement("section"); box.className = "nm"; box.hidden = true; box.setAttribute("aria-label", "Dawne nazwy miejscowości");
    box.innerHTML = `<div class="nm-g"><div><h2>Dawne nazwy</h2><p>Dotknij miejscowości albo wpisz nazwę, dawną lub dzisiejszą.</p></div><button type="button" class="nm-x" aria-label="Zamknij mapę dawnych nazw">${ic("x")}</button></div>
      <div class="nm-p" role="group" aria-label="Którą nazwę pokazać">${POLA.map(([p, n, c]) => `<button type="button" data-p="${p}" aria-pressed="${p === pole}" style="--c:${c}">${n}</button>`).join("")}</div>
      <label class="nm-s">${ic("magnifying-glass")}<input type="search" placeholder="Np. Breslau albo Giżycko" aria-label="Szukaj miejscowości" autocomplete="off" enterkeyhint="search"></label><div class="nm-w"></div>
      <button type="button" class="nm-r" aria-expanded="false">${ic("signpost")}<span>Skąd się wzięły te nazwy?</span></button><div class="nm-l" role="group" aria-label="Pokaż tylko takie nazwy" hidden>${SKAD.map(([k, n, c]) => `<button type="button" data-k="${k}" aria-pressed="false" style="--c:${c}"><i></i>${n}</button>`).join("")}</div>
      <div class="nm-k" hidden aria-live="polite"></div>
      <div class="nm-a"><button type="button" class="nm-los">${ic("sparkle")}<span>Wylosuj<i> miejsce</i></span></button><button type="button" class="nm-szu">${ic("magnifying-glass")}Szukaj</button><button type="button" class="nm-op" hidden>${ic("book-open")}Do opowieści</button></div>
      <small>Nazwy niemieckie i dzisiejsze: © autorzy OpenStreetMap. Nazwy z pierwszych miesięcy: polska Wikipedia. Tych ostatnich nie znamy dla wszystkich miejsc. Pochodzenie: polska Wikipedia, a gdzie milczy, porównanie obu nazw.</small>`;
    document.body.append(box); const pole0 = $("input"); okno = window.Okienko?.dodaj(box, $(".nm-x"), { karta: ".nm-k", po: v => { if (v) karta(null); wys(); } });
    pole0.addEventListener("input", () => szukaj(pole0.value)); pole0.addEventListener("keydown", e => { if (e.key === "Enter") { $(".nm-w button")?.click(); pole0.blur(); } });
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.openOpowiesci) close(false); else if (b.dataset.p) wybierz(b.dataset.p); else if (b.dataset.k) { const k = tylko === b.dataset.k ? "" : b.dataset.k; if (pole === "w") wybierz("n"); pokazSkad(true, k); if (k) { karta(null); calosc(700); } } else if (b.matches(".nm-r")) { if (!skad && pole !== "n") wybierz("n"); pokazSkad(!skad); } else if (b.dataset.i) { pole0.value = ""; szukaj(""); lec(+b.dataset.i); } else if (b.matches(".nm-x")) close(); else if (b.matches(".nm-los")) losuj();
      else if (b.matches(".nm-szu")) { karta(null); pole0.focus(); }
      else if (b.matches(".nm-op")) { const w = wroc; close(false); window.Opowiesci?.open(w.story, w.idx); } });
  }
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open")) { e.stopPropagation(); kto != null ? karta(null) : close(); } };
  const cb = () => document.getElementById("x-" + ID);
  async function open(o = {}) {
    if (on) return; on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false);
    bylo = { c: map.getCenter(), z: map.getZoom() }; wroc = o.wroc || null; $(".nm-op").hidden = !wroc; document.body.classList.add("nazwy-on"); box.hidden = false; okno?.ustaw(false); $("input").value = ""; $(".nm-w").innerHTML = "";
    window.UIHistory?.open("nazwy", () => close(true)); map.on("click", klik); map.on("mousemove", ruch); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    const c = cb(); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } app.store.set("extra." + ID, false); // widok nie wraca sam po odświeżeniu strony
    kto = null; $(".nm-k").hidden = true; wys(); calosc(900);
    try { D = await window.ExtraLayers.data(ID); if (!S) S = { k: D.p.map(q => [q[2], q[3], q[6]].filter(Boolean).map(goly)), gm: new Map() }; } catch { return; }
    if (!on) return; pokazSkad(!!o.skad); wybierz(o.pole || pole); podklad();
    if (!O) fetch("data/opowiesci/nazwy_skad.json?v=4").then(r => r.ok ? r.json() : null).then(x => { O = x; if (on && kto != null) karta(kto); }).catch(() => {});
    window.PLOTS_GMINY?.all?.().then(L => { S.gm = new Map(L.map(g => [g.k, g.n])); }).catch(() => {});
    window.Track?.("nazwy");
  }
  function close(cofnij = true) {
    if (!on) return; on = false; window.UIHistory?.dismiss("nazwy"); document.body.classList.remove("nazwy-on"); box.hidden = true; map.getCanvas().style.cursor = "";
    map.off("click", klik); map.off("mousemove", ruch); map.off("styledata", styl); removeEventListener("keydown", klaw, true); oddaj();
    const c = cb(); if (c?.checked) { c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); }
    if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: 700 });
  }
  /* przełącznik w panelu warstw włącza i wyłącza cały widok */
  function przelacz(v) { if (v && !on) { open(); if (mobil()) app.closeLayers?.(); } else if (!v && on) close(false); else if (v) maluj(); }
  document.addEventListener("click", e => { if (!e.target.closest?.("[data-nazwy-mapa]")) return; const s = window.Opowiesci?.state?.(), w = window.Opowiesci?.isOpen?.() && s?.story ? s : null; window.Opowiesci?.leave?.(); setTimeout(() => open({ wroc: w }), 60); });
  if (new URLSearchParams(location.search).has("nazwy")) { let n = 0; const idz = () => { if (map.style?._loaded && cb() && window.ExtraLayers?.data) open(); else if (n++ < 600) setTimeout(idz, 100); }; idz(); }
  return { open, close, przelacz, isOpen: () => on, napis };
})();
