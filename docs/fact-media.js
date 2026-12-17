/* Ciekawostka nie dziedziczy zdjęcia z galerii, artykułu ani innej karty. */
(function (root) {
  "use strict";
  function https(value) {
    try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password ? u : null; }
    catch { return null; }
  }
  function photo(fact) {
    const p = fact?.img;
    if (p?.ok !== true || ![p.t, p.u, p.a, p.l, p.c].every(x => typeof x === "string" && x.trim())) return null;
    const image = https(p.t), file = https(p.u);
    if (!image || !["upload.wikimedia.org", "thumb.wikimedia.org", "commons.wikimedia.org"].includes(image.hostname) ||
        file?.hostname !== "commons.wikimedia.org" || !file.pathname.startsWith("/wiki/File:")) return null;
    return p;
  }
  function hideBroken(root) {
    for (const img of root.querySelectorAll("img[data-fact-photo]")) {
      const hide = () => {
        const card = img.closest(".dyk, .gs-fact");
        card?.classList.remove("gs-hasph");
        if (card?.classList.contains("dyk")) card.classList.add("dyk-noimg");
        (img.closest(".dyk-ph, .gs-fph") || img).remove();
      };
      img.addEventListener("error", hide, { once: true });
      if (img.complete && img.naturalWidth === 0) hide();
    }
  }
  const api = { photo, https, hideBroken };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FactMedia = api;
})(globalThis);
