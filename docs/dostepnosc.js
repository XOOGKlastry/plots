/* Ustawienia dostępności (WCAG 2.1): większy tekst, wysoki kontrast, kolory dla daltonistów, mniej ruchu, podkreślone linki.
   Zapis w localStorage „plots.a11y”; klasy na <body> (a11y-big, a11y-contrast, a11y-cvd, a11y-links).
   Kolory dla daltonistów: kartogramy rozbieżne w trybie „Polska” dostają paletę fioletowo-pomarańczową (PuOr), czytelną przy deuteranopii i protanopii.
   Serwis nie używa dźwięku: wszystko, co pokazuje prezentacja i opowieści, jest też tekstem (dla osób niesłyszących). */
(function () {
  "use strict";
  const app = window.PLOTS, ic = n => window.Icons?.svg(n) || "", KEY = "plots.a11y";
  const OPTS = [
    ["big", "Większy tekst", "Powiększa panele, karty i przyciski o około 15%."],
    ["contrast", "Wysoki kontrast", "Czarny tekst, wyraźne obramowania przycisków i grubsza ramka zaznaczenia."],
    ["cvd", "Kolory dla daltonistów", "Mapy zmian (plus i minus) w fiolecie i pomarańczu zamiast zieleni i różu. Wykresy w opowieściach mają takie kolory zawsze."],
    ["links", "Podkreślone linki", "Linki i przyciski tekstowe są podkreślone, nie tylko kolorowe."],
    ["calm", "Mniej ruchu", "Bez animacji, przelotów kamery i migających ikon (to samo co Animacje w panelu Warstwy)."]
  ];
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  function apply() {
    const s = get(), b = document.body;
    for (const [k] of OPTS) if (k !== "calm") b.classList.toggle("a11y-" + k, !!s[k]);
    window.PLOTS_A11Y = { cvd: !!s.cvd, big: !!s.big, contrast: !!s.contrast };
  }
  function set(k, v) {
    const s = get(); s[k] = v; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* bez zapisu */ }
    if (k === "calm") window.Motion?.set?.(!v);
    apply();
    if (k === "cvd" && window.StatsMap?.isOpen?.()) { const sel = document.getElementById("statsYear"); sel?.dispatchEvent(new Event("change", { bubbles: true })); }
    app?.toast?.(v ? "Włączono: " + OPTS.find(o => o[0] === k)[1] : "Wyłączono: " + OPTS.find(o => o[0] === k)[1]);
  }
  const css = document.createElement("style");
  css.textContent = `
.a11y-fab{display:grid;place-items:center}.a11y-fab .ic{width:22px;height:22px}
#a11yDialog{border:0;border-radius:20px;padding:0;max-width:460px;width:calc(100% - 24px);box-shadow:0 20px 60px rgba(0,0,0,.25);color:#1c1c1e;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
#a11yDialog::backdrop{background:rgba(0,0,0,.35)}
#a11yDialog header{display:flex;align-items:center;gap:10px;padding:16px 18px 6px}#a11yDialog h2{margin:0;font-size:20px;flex:1}
#a11yDialog .a11y-x{border:0;background:#f1f3f5;border-radius:999px;width:36px;height:36px;display:grid;place-items:center;cursor:pointer}
#a11yDialog .a11y-b{padding:4px 18px 18px}
#a11yDialog label{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid #f1f3f5;cursor:pointer}
#a11yDialog input{width:22px;height:22px;flex:none;margin-top:2px;accent-color:#1c7ed6}
#a11yDialog label b{display:block}#a11yDialog label small{display:block;color:#495057;font-size:13px}
#a11yDialog .a11y-note{font-size:13.5px;color:#343a40;background:#f8f9fa;border-radius:12px;padding:10px 12px;margin:12px 0 0}
#a11yDialog .a11y-keys{font-size:13px;color:#343a40;margin:10px 0 0;padding-left:18px}
#a11yDialog a{color:#1864ab}
.a11y-skip{position:fixed;left:12px;top:-60px;z-index:100;background:#1c1c1e;color:#fff;padding:10px 14px;border-radius:10px;text-decoration:none;font-weight:600}.a11y-skip:focus{top:12px}
:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
body.a11y-big :is(#panel,#statsPanel,#layerPanel,#gminaDialog .data-shell,.pz-card,.op-card,.dash,.mode-switch,#search,.side-mods,#distancePanel){zoom:1.15}
body.a11y-contrast{--muted:#1c1c1e}
body.a11y-contrast :is(.muted,small,.source-note,.op-src,.pz-src,.gmina-type,p){color:#000!important}
body.a11y-contrast :is(button,.fab,select,input){outline:1.5px solid #1c1c1e;outline-offset:-1.5px}
body.a11y-contrast :focus-visible{outline:4px solid #000!important;outline-offset:2px!important;box-shadow:0 0 0 7px #ffd43b!important}
body.a11y-contrast :is(#panel,.floating-panel,.pz-card,.op-card){box-shadow:0 0 0 2px #1c1c1e!important}
body.a11y-links a,body.a11y-links .gmina-report-link{text-decoration:underline!important;text-underline-offset:3px}`;
  document.head.append(css);

  function dialog() {
    let d = document.getElementById("a11yDialog");
    if (!d) {
      d = document.createElement("dialog"); d.id = "a11yDialog"; d.setAttribute("aria-labelledby", "a11yTitle");
      d.innerHTML = `<header>${ic("person-arms-spread")}<h2 id="a11yTitle">Dostępność</h2><button type="button" class="a11y-x" data-a11y-close aria-label="Zamknij">${ic("x")}</button></header><div class="a11y-b">
        ${OPTS.map(([k, t, s]) => `<label><input type="checkbox" data-a11y="${k}"><span><b>${t}</b><small>${s}</small></span></label>`).join("")}
        <p class="a11y-note"><b>Dla osób niesłyszących:</b> serwis nie używa dźwięku. Wszystko, co pokazuje prezentacja gminy i opowieści, jest napisane w kartach. Prezentację można zatrzymać (przytrzymanie, spacja) i przewijać w swoim tempie.</p>
        <p class="a11y-note"><b>Klawiatura:</b></p><ul class="a11y-keys"><li>Tab i Shift+Tab: przejście między przyciskami</li><li>1, 2, 3: Mapa, Polska, Wykresy</li><li>Prezentacja i opowieści: strzałki w lewo i w prawo, spacja (pauza), Esc (wyjście)</li></ul>
        <p class="a11y-note"><a href="dostepnosc.html">Deklaracja dostępności i tekst łatwy do czytania (ETR)</a></p></div>`;
      document.body.append(d);
      d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-a11y-close]")) d.close(); });
      d.addEventListener("change", e => { const i = e.target.closest("[data-a11y]"); if (i) set(i.dataset.a11y, i.checked); });
    }
    const s = get(), animOff = (() => { try { return localStorage.getItem("plots.anim") === "0"; } catch { return false; } })();
    d.querySelectorAll("[data-a11y]").forEach(i => { i.checked = i.dataset.a11y === "calm" ? animOff || !!s.calm : !!s[i.dataset.a11y]; });
    d.showModal(); d.querySelector("input")?.focus();
  }
  function init() {
    apply();
    // link „Przejdź do wyszukiwarki” dla klawiatury i czytników ekranu
    if (!document.querySelector(".a11y-skip")) { const a = document.createElement("a"); a.className = "a11y-skip"; a.href = "#q"; a.textContent = "Przejdź do wyszukiwarki"; a.onclick = e => { e.preventDefault(); document.getElementById("q")?.focus(); }; document.body.prepend(a); }
    const fabs = document.querySelector(".fabs");
    if (fabs && !document.getElementById("a11yFab")) { const b = document.createElement("button"); b.id = "a11yFab"; b.className = "fab a11y-fab"; b.type = "button"; b.setAttribute("aria-label", "Ustawienia dostępności"); b.title = "Dostępność"; b.innerHTML = ic("person-arms-spread"); b.onclick = dialog; fabs.prepend(b); }
    document.addEventListener("click", e => { if (e.target.closest("[data-open-a11y]")) dialog(); });
  }
  window.A11y = { open: dialog, get, apply };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
