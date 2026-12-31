/* PDF report of a gmina: every data tab, the office and all elections in one printable document.
   The tabs are rendered one by one in the data dialog (so charts, maps and Wikipedia fill as usual), copied, and the
   copy is shown as a preview. "Zapisz PDF" prints it; the browser's print dialog saves it as a PDF. */
(function () {
  "use strict";
  const app = window.PLOTS, esc = app.esc, svg = n => window.Icons.svg(n);
  const SKIP = ["Przegląd", "Wybory", "Źródła"]; // drawn separately: Przegląd opens the report, Wybory has every election, Źródła closes it
  const STRIP = ".data-heading,.data-tools,.gus-status,.score-method,.dz-nav,.ind-search,.ind-results,.el-tabs,.urz-wl-acts,.urz-wl-links,.urz-map,.urz-actions,.sp-all,.urz-thumbs,.cmp-tools,.cmp-pick,[data-refresh-gus],.cmp-add,.cmp-sugg,.cmp-x,[data-cmp-del],input,select,.urz-cnt,.stat-map-link,[data-wiki-more],.ext-seg,.pyr-modes,.stats-seg,.tl-play,.mg-play,.ext-map-btn,.ext-back,.pyr-jump,.pyr-hint,.photo-nav,.photo-close,.tl-big";
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let kind = "gmina", placeTitle = "";
  let uid = 0, dlg = null, doc = null, bar = null, printBtn = null, root = null, run = 0, title = "";

  function ensure() {
    if (dlg) return;
    dlg = document.createElement("dialog");
    dlg.className = "rep-dialog"; dlg.setAttribute("aria-label", "Raport gminy");
    dlg.innerHTML = `<header class="rep-bar"><button type="button" class="rep-close" data-rep-close aria-label="Zamknij raport">${svg("x")}</button><div class="rep-state"><b id="repKind">Raport gminy</b><span id="repProg">Przygotowuję…</span><i><s id="repBar"></s></i></div><button type="button" class="rep-print" data-rep-print disabled>${svg("file-text")}<span class="rp-n">Zapisz PDF</span></button></header><div class="rep-scroll"><article class="report" id="repDoc"></article></div>`;
    document.body.append(dlg);
    root = document.createElement("div"); root.id = "repPrint"; root.className = "report"; document.body.append(root);
    doc = dlg.querySelector("#repDoc"); bar = dlg.querySelector("#repBar"); printBtn = dlg.querySelector("[data-rep-print]");
    dlg.addEventListener("click", e => {
      if (e.target.closest("[data-rep-close]")) dlg.close(); if (e.target.closest("[data-rep-print]")) print();
      const a = e.target.closest('a[href^="#rep-"]'); if (a) { e.preventDefault(); doc.querySelector(a.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    dlg.addEventListener("close", () => { run++; window.UIHistory?.dismiss("raport"); });
    addEventListener("afterprint", () => { document.body.classList.remove("rep-printing"); if (title) { document.title = title; title = ""; } root.replaceChildren(); });
  }
  function progress(text, part) { dlg.querySelector("#repProg").textContent = text; bar.style.width = `${Math.round(part * 100)}%`;
    // przycisk „Zapisz PDF” jest paskiem postępu, a na końcu wraca do zwykłej postaci
    printBtn.style.setProperty("--p", part); printBtn.querySelector(".rp-n").textContent = part >= 1 ? "Zapisz PDF" : `${Math.round(part * 100)} %`; }

  /* Wait until the tab stops changing (async fills: GUS, Wikipedia, charts) and no "Wczytuję…" placeholder is left. */
  async function settle(el, max = 7000) {
    let last = Date.now(); const mo = new MutationObserver(() => { last = Date.now(); });
    mo.observe(el, { subtree: true, childList: true, characterData: true });
    const t0 = Date.now();
    while (Date.now() - t0 < max) { await wait(120); if (Date.now() - last > 450 && !/Wczytuję|Przygotowuję/.test(el.textContent)) break; }
    mo.disconnect();
  }
  function copy(src) {
    const out = document.createElement("div"); out.innerHTML = src.innerHTML;
    const live = src.querySelectorAll("canvas"), dead = out.querySelectorAll("canvas");
    dead.forEach((c, i) => { try { const img = new Image(); img.src = live[i].toDataURL("image/png"); img.className = "rep-canvas " + c.className; img.width = live[i].clientWidth || live[i].width; c.replaceWith(img); } catch (e) { c.remove(); } });
    out.querySelectorAll("[data-cdir]").forEach(b => { const l = out.querySelector(`[data-cl="${b.dataset.cdir}"]`); if (l) { l.hidden = false; l.insertAdjacentHTML("beforebegin", `<h3 class="rep-sub">${esc(txt(b))}</h3>`); } });
    out.querySelectorAll(STRIP).forEach(e => e.remove());
    out.querySelectorAll("p,small,span,div").forEach(e => { if (!e.children.length && /^(Stuknij|Kliknij|Dotknij|Przesuń|Wybierz)\b/.test(txt(e))) e.remove(); });
    out.querySelectorAll("p,small").forEach(e => { e.innerHTML = e.innerHTML.replace(/\s*(Stuknij|Kliknij|Dotknij) [^.]*\./g, ""); });
    out.querySelectorAll("button").forEach(b => { const s = document.createElement("span"); s.className = b.className + " rep-btn"; s.innerHTML = b.innerHTML; b.replaceWith(s); });
    out.querySelectorAll(".indicator-grid").forEach(grid => { const t = table(grid); if (t) grid.outerHTML = t; else grid.remove(); });
    out.querySelectorAll(".m-pre").forEach(e => e.classList.remove("m-pre")); // charts that never scrolled into view stay hidden otherwise
    out.querySelectorAll("svg [id]").forEach(e => { const id = e.id, nid = id + "-rep" + (++uid), svg = e.closest("svg"); e.id = nid; svg.querySelectorAll("*").forEach(x => [...x.attributes].forEach(a => { if (a.value.includes("#" + id)) a.value = a.value.split("#" + id).join("#" + nid); })); });
    out.querySelectorAll(":not(svg *)[id]").forEach(e => e.removeAttribute("id"));
    out.querySelectorAll("img[loading]").forEach(i => i.loading = "eager");
    out.querySelectorAll("details").forEach(d => d.open = true);
    out.querySelectorAll(".wiki-card").forEach(d => d.classList.add("open"));
    out.querySelectorAll("button,a").forEach(b => { b.tabIndex = -1; });
    return out.innerHTML;
  }
  /* Indicator cards become one compact table row each; indicators without a value are left out. */
  const txt = el => (el?.textContent || "").replace(/\s+/g, " ").trim();
  function table(grid) {
    const rows = [...grid.querySelectorAll(".indicator-card")].map(c => {
      const v = c.querySelector(".indicator-value"), unit = txt(v?.querySelector("small")), val = txt(v).slice(0, txt(v).length - unit.length).trim();
      if (!val || /^(—|–|-|brak.*|b\.d\.)$/i.test(val)) return "";
      const tone = (c.className.match(/score-(\w+)/) || [])[1] || "neutral";
      const [pos = "", tr = ""] = [...c.querySelectorAll(".indicator-context span")].map(txt);
      return `<tr class="t-${tone}"><td><b>${esc(txt(c.querySelector(".metric-caption > span:last-child")))}</b><small>${esc(txt(c.querySelector("footer span")))}</small></td><td class="t-v"><b>${esc(val)}</b> ${esc(unit)}</td><td><span class="t-pill">${esc(txt(c.querySelector(".score-pill")))}</span></td><td class="t-n">${esc(pos.replace(/^Pozycja\s*/, "").replace("—", ""))}</td><td class="t-n">${esc(/brak danych/i.test(tr) ? "" : tr)}</td></tr>`;
    }).join("");
    return rows ? `<table class="rep-tab"><thead><tr><th>Wskaźnik</th><th>Wartość</th><th>Ocena</th><th>Pozycja</th><th>Zmiana</th></tr></thead><tbody>${rows}</tbody></table>` : "";
  }
  const hasData = html => /metric-row|section|<svg|<img|<li/.test(html);
  const slug = c => "rep-" + c.toLocaleLowerCase("pl-PL").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-");
  const section = (c, icon, html) => `<section class="rep-sec data-content" id="${slug(c)}"><h1 class="rep-h">${icon ? svg(icon) : ""}${esc(c)}<a class="rep-up" href="#rep-toc">Spis treści ↑</a></h1>${html}</section>`;

  async function elections(g) {
    const P = window.GminaProfile; let html = "";
    const u = await window.Urzedy?.get(g.k).catch(() => null);
    if (u) html += window.Urzedy.rulers(u);
    const d = await P?.load(g.k).catch(() => null), w = d?.wyb;
    if (w?.g) for (const e of w.elections.filter(e => w.g[e.id])) html += `<div class="rep-el"><h2 class="rep-el-h">${esc(e.label)}</h2>${P.elections(w, e.id)}</div>`;
    const out = document.createElement("div"); out.innerHTML = html;
    out.querySelectorAll(STRIP).forEach(e => e.remove());
    out.querySelectorAll(".rep-el .metric-section > h2").forEach(h => h.remove());
    return out.innerHTML;
  }

  async function open() {
    const R = window.PLOTS_GMINY?.report, g = R?.gmina(); if (!g) return;
    ensure(); kind = "gmina"; dlg.querySelector("#repKind").textContent = "Raport gminy"; const id = ++run, before = R.category();
    window.Track?.("raport_pdf", { gmina: g.n, teryt: g.k });
    doc.innerHTML = ""; printBtn.disabled = true; dlg.classList.remove("is-ready");
    if (!dlg.open) { dlg.showModal(); window.UIHistory?.open("raport", () => dlg.close()); }
    const cats = R.categories(), steps = cats.length + 1; let step = 0;
    const alive = () => id === run && R.gmina() === g;
    progress("Wczytuję dane GUS…", 0);
    // Profil mapy ładuje dodatkowe dane krajowe na żądanie. Raport czeka na pełen zestaw, nie tylko status krótkiej karty.
    if(R.ready)await R.ready();
    else for (let t = 0; t < 80 && !g._gusStatus && alive(); t++) await wait(250);
    const parts = [], toc = [];
    try {
      for (const c of cats) {
        if (!alive()) return;
        progress(`Zbieram: ${c}`, ++step / steps);
        if (c === "Wybory") { const h = await elections(g); if (h) { parts.push(section(c, R.icon(c), h)); toc.push(c); } continue; }
        const el = R.render(c); await settle(el, c === "Przegląd" ? 9000 : 6000);
        if (c === "Źródła") el.querySelectorAll(".indicator-grid").forEach(x => x.remove()); // the tables above already name each source
        const h = copy(el);
        if (c === "Przegląd") {
          parts.push(`<section class="rep-sec rep-first data-content" id="${slug("Przegląd")}">${h}</section>`);
          const o = await window.Urzedy?.report(g.k).catch(() => null);
          if (o) { const box = document.createElement("div"); box.innerHTML = o.html; box.querySelectorAll(STRIP).forEach(e => e.remove()); parts.push(section("Urząd gminy", "bank", box.innerHTML)); toc.push("Urząd gminy"); }
          continue;
        }
        if (!hasData(h)) continue;
        parts.push(section(c, R.icon(c), h)); toc.push(c);
      }
    } finally { R.restore(before); }
    if (!alive()) return;
    const crest = window.MunicipalityCrests?.render(g) || "", D = window.DawneWoj?.dawne[g.k];
    const today = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
    const cover = `<header class="rep-cover"><div class="rep-crest">${crest}</div><div><small>Raport gminy</small><h1>${esc(g.n)}</h1><p>${esc(g.typ || "Gmina")} · ${esc(R.region(g))}</p><p>TERYT ${esc(g.k)}${D ? ` · kiedyś stolica województwa ${esc(D[0])} (${D[1]}–1998)` : ""}</p></div></header>
      <nav class="rep-toc" id="rep-toc"><h2>Spis treści</h2><ol>${["Przegląd", ...toc].map(c => `<li><a href="#${slug(c)}">${esc(c)}</a></li>`).join("")}</ol>
      <p class="rep-note">Stan danych na ${esc(today)}. Źródła: GUS Bank Danych Lokalnych, Narodowy Spis Powszechny 2021, PKW, Krajowy Rejestr Sądowy, Katalog Podmiotów Publicznych, rejestr zabytków NID, GDOŚ, Wikipedia i Wikimedia Commons. Rok każdego wskaźnika podano przy wartości. Zielony oznacza najlepsze 20% gmin, czerwony najsłabsze 20%.</p></nav>`;
    doc.innerHTML = cover + parts.join("") + `<footer class="rep-foot">Wygenerowano ${esc(today)} · xoogklastry.github.io/plots</footer>`;
    progress(`Gotowe: ${toc.length + 1} rozdziałów`, 1);
    printBtn.disabled = false; dlg.classList.add("is-ready");
  }
  function print() {
    const g = window.PLOTS_GMINY?.report?.gmina();
    root.innerHTML = doc.innerHTML.replace(/(id="|href="#)rep-/g, "$1rp-").replace(/-rep(\d+)/g, "-prn$1");
    title = document.title; document.title = kind === "place" ? placeTitle : `Raport gminy ${g ? g.n + " " + g.k : ""}`.trim();
    document.body.classList.add("rep-printing");
    window.Track?.("raport_pdf_zapis", { gmina: g?.n, teryt: g?.k });
    setTimeout(() => window.print(), 50);
  }
  const przez = (id, fn, o) => window.Dostep ? window.Dostep.wejdz(id, fn, o) : fn();
  window.GminaReport = { open: () => przez("raport-gminy", open, { klucz: "gmina:" + (window.PLOTS_GMINY?.report?.gmina()?.k || ""), przyklad: async () => { await window.PLOTS_GMINY?.select?.("1002043"); window.PLOTS_GMINY?.openDetails(); open(); } }) };

  /* Parcel / address report: the place card as it is on screen (every section opened), a snapshot of the map and the sources. */
  const PLACE_STRIP = ".place-distance-action,.copy,.nav-apps,.navbtns,.nav-actions,.google-action,.terr-obw-slot:empty,.key-strip,.ios-chev,.lst,[data-near-more]";
  /* Landscape crop of the map around the place (on a phone the sheet covers the lower half of the canvas). */
  function snapshot(pl) {
    return new Promise(res => {
      let done = false; const t = setTimeout(() => { if (!done) { done = true; res(""); } }, 3000);
      map.once("render", () => {
        if (done) return; done = true; clearTimeout(t);
        try {
          const c = map.getCanvas(), sx = c.width / c.clientWidth, w = c.width, h = Math.min(c.height, Math.round(w * 0.72));
          const at = Number.isFinite(+pl.lon) ? map.project([+pl.lon, +pl.lat]) : { y: c.clientHeight / 2 };
          const y0 = Math.max(0, Math.min(c.height - h, Math.round(at.y * sx - h / 2)));
          const o = document.createElement("canvas"); o.width = w; o.height = h; o.getContext("2d").drawImage(c, 0, y0, w, h, 0, 0, w, h);
          res(o.toDataURL("image/jpeg", 0.88));
        } catch (e) { res(""); }
      });
      map.triggerRepaint();
    });
  }
  const map = app.map, DZ = window.WYDANIE === "dzialki", CO = DZ ? "działki" : "miejsca";
  async function openPlace() {
    const card = document.getElementById("card"); if (!card || card.classList.contains("empty")) return;
    ensure(); kind = "place"; const id = ++run;
    dlg.querySelector("#repKind").textContent = "Raport " + CO;
    doc.innerHTML = ""; printBtn.disabled = true; dlg.classList.remove("is-ready");
    if (!dlg.open) { dlg.showModal(); window.UIHistory?.open("raport", () => dlg.close()); }
    window.Track?.("raport_dzialki");
    card.querySelectorAll("details.place-section").forEach(d => { d.open = true; });
    progress("Czekam na dane o terenie i planach…", .3);
    await settle(card, 9000);
    if (id !== run) return;
    progress("Zapisuję widok mapy…", .7);
    const pl0 = app.currentPlace?.() || {};
    window.PlaceNear?.clear();
    if (Number.isFinite(+pl0.lon)) { map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); map.jumpTo({ center: [+pl0.lon, +pl0.lat], zoom: Math.min(18, Math.max(map.getZoom(), 16.5)) }); }
    await new Promise(r => { const t = setTimeout(r, 4000); map.once("idle", () => { clearTimeout(t); r(); }); map.triggerRepaint(); });
    const img = await snapshot(pl0);
    const out = document.createElement("div"); out.innerHTML = copy(card);
    out.querySelectorAll(PLACE_STRIP + ",.near-hint").forEach(e => e.remove());
    out.querySelectorAll(".rep-btn").forEach(e => { if (/^(Pokaż|Ukryj)/.test(txt(e))) e.remove(); });
    out.querySelectorAll(".near-row.on").forEach(e => e.classList.remove("on"));
    const adr = out.querySelector(":scope > .idrow"), head = adr || out.querySelector(".phead"), name = txt(head?.querySelector(adr ? "code" : "h2")) || "Wskazane miejsce", code = adr ? "" : txt(head?.querySelector("code"));
    head?.remove(); out.querySelector(":scope > .kicker")?.remove();
    const srcEls = [...out.querySelectorAll(".source-note")].filter(e => /^Źródł/.test(txt(e)));
    const notes = [...new Set(srcEls.map(txt))]; srcEls.forEach(e => e.remove());
    const pl = app.currentPlace?.() || {};
    const today = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
    const ll = Number.isFinite(+pl.lat) ? `${(+pl.lat).toFixed(5)}, ${(+pl.lon).toFixed(5)}` : "";
    const link = Number.isFinite(+pl.lat) ? `https://xoogklastry.github.io/plots/?lon=${(+pl.lon).toFixed(5)}&lat=${(+pl.lat).toFixed(5)}&z=17` : "";
    placeTitle = `Raport ${name}${code ? " " + code : ""}`;
    doc.innerHTML = `<header class="rep-cover rep-place-cover"><div><small>Raport ${CO}</small><h1>${esc(name)}</h1>${code ? `<p>Identyfikator ${esc(code)}</p>` : ""}${ll ? `<p>Współrzędne ${esc(ll)} (WGS84)</p>` : ""}<p>Stan danych na ${esc(today)}</p></div></header>
      ${img ? `<figure class="rep-map"><img src="${img}" alt="Widok mapy"><figcaption>Widok mapy z aplikacji w chwili tworzenia raportu. Podkład: Esri, OpenStreetMap${DZ ? "; działki: EGiB (GUGiK)" : ""}.</figcaption></figure>` : ""}
      <section class="rep-sec rep-place data-content">${out.innerHTML}</section>
      <section class="rep-sec"><h1 class="rep-h">${svg("books")}Źródła danych</h1><ul class="rep-src"><li>${DZ ? "Działki i adresy: ewidencja gruntów i budynków (EGiB) oraz Państwowy" : "Adresy: Państwowy"} Rejestr Granic i adresów (PRG), GUGiK.</li>${notes.map(n => `<li>${esc(n.replace(/^Źródła?:\s*/, ""))}</li>`).join("")}</ul>
      <p class="rep-note">Raport ma charakter informacyjny i nie zastępuje wypisu z rejestru gruntów, wypisu i wyrysu z planu miejscowego ani warunków przyłączenia.</p></section>
      <footer class="rep-foot">Wygenerowano ${esc(today)} · ${link ? `<a href="${esc(link)}">${esc(link.replace("https://", ""))}</a>` : "xoogklastry.github.io/plots"}</footer>`;
    progress("Gotowe", 1); printBtn.disabled = false; dlg.classList.add("is-ready");
  }
  /* Dokument z gotową treścią, np. analiza punktu albo obszaru: { rodzaj, tytul, pod, m, html, zrodla, link, plik }. */
  async function openDoc(o) {
    ensure(); kind = "place"; placeTitle = o.plik; const id = ++run; dlg.querySelector("#repKind").textContent = o.rodzaj; doc.innerHTML = ""; printBtn.disabled = true; dlg.classList.remove("is-ready");
    if (!dlg.open) { dlg.showModal(); window.UIHistory?.open("raport", () => dlg.close()); }
    progress("Zapisuję widok mapy…", .5); let img = ""; if (o.m) { await new Promise(r => { const t = setTimeout(r, 5000); map.once("idle", () => { clearTimeout(t); r(); }); map.triggerRepaint(); }); img = await snapshot(o.m); if (id !== run) return; }
    const today = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" }), adres = o.link.replace(/^https?:\/\//, "");
    doc.innerHTML = `<header class="rep-cover rep-place-cover${o.krotko ? " rep-krotki" : ""}"><div><small>${esc(o.rodzaj)}</small><h1>${esc(o.tytul)}</h1><p>${esc(o.pod)}</p><p>Stan danych na ${esc(today)}</p></div></header>
      ${img ? `<figure class="rep-map"><img src="${img}" alt="Widok mapy"><figcaption>Podkład: Esri, © OpenStreetMap.</figcaption></figure>` : ""}<div class="rep-doc">${o.html}</div>
      ${o.krotko ? `<p class="rep-note" style="margin:6px 0 0;font-size:9.5px;line-height:1.35">Źródła: ${esc(o.zrodla.join(", "))}. To wstępna analiza. Przed decyzją sprawdź plany w gminie, warunki przyłączenia i działkę na miejscu.</p>` : `<div class="rep-doc"><h1 class="rep-h">${svg("books")}Źródła danych</h1><ul class="rep-src">${o.zrodla.map(z => `<li>${esc(z)}</li>`).join("")}</ul><p class="rep-note">Dokument ma charakter informacyjny. Nie zastępuje wypisu i wyrysu z planu miejscowego, mapy do celów projektowych ani warunków przyłączenia.</p></div>`}
      <footer class="rep-foot">Wygenerowano ${esc(today)} · <a href="${esc(o.link)}">${esc(adres.length > 90 ? adres.slice(0, 88) + "…" : adres)}</a></footer>`;
    progress("Gotowe", 1); printBtn.disabled = false; dlg.classList.add("is-ready"); window.Track?.("raport_analizy");
  }
  window.ReportDoc = { open: openDoc };
  window.PlaceReport = { open: () => przez("raport-dzialki", openPlace, { klucz: (p => p && Number.isFinite(+p.lon) ? `punkt:${(+p.lon).toFixed(5)},${(+p.lat).toFixed(5)}` : "")(app.currentPlace?.()) }) };
})();
