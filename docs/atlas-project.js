/* Polski Atlas · informacje i miejsca na współpracę. Moduł nie ładuje zewnętrznych skryptów.
   Uzupełnij wyłącznie potwierdzone odnośniki; puste miejsca nie pobierają nic z sieci.
   Baner: banners['wstep'] = { title, href, image: '/plots/img/partner.webp', description? }.
   Obraz banera musi być plikiem z tej samej witryny. data-atlas-slot="wstep" hidden
   może znajdować się w naturalnym przewijanym widoku. Bez wartości pozostaje niewidoczny. */
(function (root, factory) {
  const api = factory(root && root.document, root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root && root.document) root.AtlasProject = api;
})(typeof window !== "undefined" ? window : null, function (doc, root) {
  "use strict";
  const config = {
    social: { facebook: null, instagram: null, tiktok: null },
    coffee: null,
    banners: { "wstep": null, "story-gallery": null, "profile-bottom": null }
  };
  const channels = [
    { id: "facebook", label: "Facebook", domain: "facebook.com" },
    { id: "instagram", label: "Instagram", domain: "instagram.com" },
    { id: "tiktok", label: "TikTok", domain: "tiktok.com" }
  ];
  const version = {
    first: "2026-10-27",
    source: "https://github.com/XOOGKlastry/plots/commit/74f7bda96be3b1838fbab411ac28a6e805863638"
  };
  const ns = "http://www.w3.org/2000/svg";
  const paths = {
    facebook: "M14.4 21v-8h2.7l.4-3h-3.1V8c0-.9.3-1.6 1.6-1.6h1.7V3.7c-.3 0-1.3-.1-2.5-.1-2.6 0-4.4 1.6-4.4 4.5V10H8v3h2.8v8z",
    instagram: "M7.3 2.5h9.4A4.8 4.8 0 0 1 21.5 7.3v9.4a4.8 4.8 0 0 1-4.8 4.8H7.3a4.8 4.8 0 0 1-4.8-4.8V7.3a4.8 4.8 0 0 1 4.8-4.8zm0 1.8a3 3 0 0 0-3 3v9.4a3 3 0 0 0 3 3h9.4a3 3 0 0 0 3-3V7.3a3 3 0 0 0-3-3zm4.7 2.8a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8zm0 1.8a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zm5.1-3.1a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3z",
    tiktok: "M14 3h3c.4 2.6 1.7 4 4 4.4v3.1a8.6 8.6 0 0 1-4-1.4v6.2a5.7 5.7 0 1 1-5.7-5.7h.9v3.2a2.6 2.6 0 1 0 1.8 2.5z",
    coffee: "M5 8h13v6a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5zm13 1h1.5a2.5 2.5 0 0 1 0 5H18M3 21h17M9 5V2m5 3V2",
    arrow: "M7 17 17 7M7 7h10v10"
  };
  function linkUrl(value, domain) {
    if (typeof value !== "string") return null;
    try {
      const u = new URL(value);
      if (u.protocol !== "https:" || u.username || u.password) return null;
      const h = u.hostname.toLowerCase();
      if (domain && h !== domain && !h.endsWith("." + domain)) return null;
      return u.href;
    } catch { return null; }
  }
  function localImage(value, base) {
    if (typeof value !== "string" || !value.trim() || !base) return null;
    try {
      const u = new URL(value, base), origin = new URL(base).origin;
      if (u.origin !== origin || !["http:", "https:"].includes(u.protocol) || u.username || u.password) return null;
      if (!/\.(avif|gif|jpe?g|png|svg|webp)$/i.test(u.pathname)) return null;
      return u.href;
    } catch { return null; }
  }
  function bannerSpec(value, base) {
    if (!value || typeof value !== "object") return null;
    const title = typeof value.title === "string" ? value.title.trim() : "";
    const href = linkUrl(value.href), image = localImage(value.image, base);
    if (!title || !href || !image) return null;
    return { title, href, image, description: typeof value.description === "string" ? value.description.trim() : "" };
  }
  let dialog = null, lastFocus = null, observer = null, reopenInert = false;
  function el(tag, cls, txt) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    return n;
  }
  function icon(name, cls = "") {
    const s = doc.createElementNS(ns, "svg"), p = doc.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    p.setAttribute("d", paths[name]);
    if (name === "coffee" || name === "arrow") {
      p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "1.7"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    } else p.setAttribute("fill", "currentColor");
    s.append(p); return s;
  }
  function external(href, cls) {
    const a = el("a", cls); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a;
  }
  function renderSocial() {
    const section = el("section", "ap-section"), h = el("h3", "", "Polski Atlas poza mapą");
    const list = el("ul", "ap-social-list"); list.setAttribute("aria-label", "Kanały społecznościowe");
    for (const { id, label, domain } of channels) {
      const href = linkUrl(config.social[id], domain), item = el("li");
      const card = href ? external(href, "ap-social ap-live") : el("div", "ap-social ap-unavailable");
      const text = el("span", "ap-social-label", label);
      card.append(icon(id), text);
      if (!href) card.append(el("small", "", "W przygotowaniu"));
      item.append(card); list.append(item);
    }
    section.append(h, list); return section;
  }
  function renderCoffee() {
    const section = el("section", "ap-section ap-support");
    const href = linkUrl(config.coffee), card = href ? external(href, "ap-coffee ap-live") : el("div", "ap-coffee ap-unavailable");
    const text = el("div", "ap-coffee-copy");
    text.append(el("strong", "", "Postaw kawę"), el("small", "", href ? "Jeśli Atlas Ci się przydaje, możesz wesprzeć jego rozwój." : "Opcja wsparcia w przygotowaniu."));
    card.append(icon("coffee"), text);
    if (href) card.append(icon("arrow", "ap-arrow"));
    section.append(card); return section;
  }
  /* „Napisz do nas” otwiera formularz (opinie.js przez side-modules.js). Skrót do panelu widzi tylko przeglądarka z zapisanym kluczem administratora. */
  function renderContact() {
    const section = el("section", "ap-section"), b = el("button", "ap-contact"); b.type = "button"; b.dataset.kontakt = "";
    b.append(el("strong", "", "Napisz do nas"), el("small", "", "Pytanie, pomysł albo błąd na mapie"), icon("arrow", "ap-arrow")); section.append(b);
    let klucz = null; try { klucz = root.localStorage?.getItem("admin-klucz"); } catch { /* bez pamięci nie ma skrótu */ }
    if (klucz) { const a = el("a", "ap-source", "Opinie i wiadomości (panel)"); a.href = "opinie.html"; section.append(a); }
    return section;
  }
  function projectInfo() {
    const content = el("div", "ap-info");
    content.append(el("p", "ap-eyebrow", "Niezależny projekt geograficzny"), el("h2", "", "Cześć, jestem Dawid."));
    content.lastElementChild.id = "atlas-project-title";
    content.append(el("p", "ap-lead", "Z zawodu i zamiłowania jestem geografem. Lubię odkrywać Polskę przez mapy, dane i historie miejsc."));
    const origin = el("div", "ap-timeline");
    const time = el("time", "", "Październik 2026"); time.dateTime = version.first;
    const originText = el("div");
    originText.append(el("b", "", "Pierwsza publiczna wersja"), el("p", "", "Zaczęło się od interaktywnej mapy działek. Z czasem dołączyły profile gmin, statystyki, opowieści, mapy historyczne i gra."));
    const source = external(version.source, "ap-source"); source.textContent = "Historia projektu";
    originText.append(source); origin.append(time, originText); content.append(origin);
    const method = el("section", "ap-section");
    method.append(el("h3", "", "Jak powstaje Polski Atlas"), el("p", "", "Łączę narzędzia GIS, publiczne zbiory danych przestrzennych i statystycznych z własnymi analizami oraz interaktywną kartografią. Korzystam m.in. z danych GUGiK i Banku Danych Lokalnych GUS, OpenStreetMap, map archiwalnych oraz materiałów publikowanych w otwartych repozytoriach. Przy danych i ilustracjach szukaj informacji o źródle, dacie i licencji."), el("p", "ap-note", "Atlas służy do poznawania Polski. Nie zastępuje urzędowych dokumentów ani weryfikacji aktualności danych u ich dostawców."));
    content.append(method); return content;
  }
  function ensureDialog() {
    if (!doc?.body) return null;
    if (dialog?.isConnected) return dialog;
    dialog = el("dialog", "atlas-project"); dialog.id = "atlasProject";
    dialog.setAttribute("aria-labelledby", "atlas-project-title");
    const top = el("div", "ap-top");
    top.append(el("span", "ap-wordmark", "polskiatlas.pl"));
    const close = el("button", "ap-close", "×"); close.type = "button"; close.setAttribute("aria-label", "Zamknij informacje o projekcie");
    close.addEventListener("click", () => dialog.close()); top.append(close);
    const body = el("div", "ap-body"); body.append(projectInfo(), renderContact(), renderSocial(), renderCoffee());
    dialog.append(top, body);
    dialog.addEventListener("keydown", e => { if (e.key === "Escape" || e.key === "Tab") e.stopPropagation(); });
    dialog.addEventListener("close", () => {
      if (reopenInert && root.MPWstep?.otwarty?.()) dialog.inert = true;
      reopenInert = false;
      if (lastFocus?.isConnected) lastFocus.focus({preventScroll:true}); lastFocus = null;
    });
    // Zamknięcie tylko po kliknięciu rzeczywiście poza kartą; nie na pustej przestrzeni w środku.
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    doc.body.append(dialog);
    return dialog;
  }
  function open() {
    const d = ensureDialog(); if (!d || d.open) return;
    lastFocus = doc.activeElement;
    reopenInert = !!d.inert; d.inert = false;
    d.showModal(); d.querySelector(".ap-close")?.focus({preventScroll:true});
  }
  function renderOne(node) {
    const key = node.dataset.atlasSlot;
    const spec = bannerSpec(config.banners[key], doc.baseURI || root.location.href);
    if (node.dataset.apRendered === JSON.stringify(spec)) return;
    node.replaceChildren(); node.dataset.apRendered = JSON.stringify(spec);
    node.hidden = !spec;
    if (!spec) return;
    const a = external(spec.href, "ap-banner-card");
    const img = el("img", "ap-banner-image"); img.src = spec.image; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
    const info = el("div", "ap-banner-copy");
    info.append(el("small", "ap-ad-label", "Reklama"), el("strong", "", spec.title));
    if (spec.description) info.append(el("span", "", spec.description));
    a.append(img, info, icon("arrow", "ap-arrow")); node.append(a);
  }
  function renderSlots(scope = doc) {
    if (!scope?.querySelectorAll) return;
    if (scope.matches?.("[data-atlas-slot]")) renderOne(scope);
    scope.querySelectorAll("[data-atlas-slot]").forEach(renderOne);
  }
  function fromUrl() {
    try {
      const u = new URL(root.location.href);
      if (u.searchParams.get("o-projekcie") !== "1") return;
      u.searchParams.delete("o-projekcie");
      try { root.history.replaceState(root.history.state, "", u.href); } catch { /* w trybie bez historii dialog też działa */ }
      open();
    } catch { /* nie ingerujemy w inne parametry */ }
  }
  function init() {
    if (!doc?.body) return;
    doc.addEventListener("click", e => {
      const b = e.target?.closest?.("[data-atlas-about]");
      if (!b) return;
      e.preventDefault(); open();
    });
    renderSlots();
    if (root.MutationObserver) {
      observer = new root.MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) renderSlots(node);
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }
    fromUrl();
  }
  if (doc) {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init, {once:true});
    else init();
  }
  return { open, isOpen: () => !!dialog?.open, refreshSlots: renderSlots, renderSlots, linkUrl, localImage, bannerSpec, version, config };
});
