/* Informacja o źródle KRZ, nie warstwa danych. Nie pobiera ani nie przechowuje danych dłużników. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.KRZInvestmentSource = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";
  var source = Object.freeze({
    status: "reuse_pending",
    coverage: null,
    checkedAt: "2026-12-30",
    assets: "https://krz.ms.gov.pl/#!/application/KRZPortalPUB/1.9/KrzRejPubGui.WyszukiwanieSkladnikowMasy?params=JTdCJTdE&itemId=item-4&seq=0",
    notices: "https://krz.ms.gov.pl/#!/application/KRZPortalPUB/1.9/KrzRejPubGui.TablicaObwieszczen?params=JTdCJTdE&itemId=item-1&seq=0",
    portal: "https://prs.ms.gov.pl/krz",
    reuse: "https://www.gov.pl/web/sprawiedliwosc/ponowne-wykorzystywanie"
  });
  function cardHtml() {
    return '<section class="atlas-invest-source krz-invest-source" data-krz-status="reuse_pending" aria-label="KRZ – oferty sprzedaży działek">'
      + '<div class="atlas-invest-source-head"><strong>KRZ – oferty sprzedaży działek</strong> <span class="atlas-invest-source-badge">Dane do uzgodnienia</span></div>'
      + '<p>Brak potwierdzonego strumienia ofert do umieszczenia na mapie. Nie oznacza to braku ofert w okolicy.</p>'
      + '<p>Wpis w masie upadłości nie jest ogłoszeniem sprzedaży. Aktualność, przedmiot i termin sprawdź w obwieszczeniu.</p>'
      + '<div class="atlas-invest-source-links"><a href="'+source.notices.replace(/&/g,"&amp;")+'" target="_blank" rel="noopener noreferrer">Tablica obwieszczeń ↗</a>'
      + '<a href="'+source.assets.replace(/&/g,"&amp;")+'" target="_blank" rel="noopener noreferrer">Wyszukaj grunty ↗</a>'
      + '<a href="'+source.portal+'" target="_blank" rel="noopener noreferrer">Portal publiczny KRZ ↗</a></div>'
      + '<small>Źródło: Ministerstwo Sprawiedliwości. Sprawdzono 30.12.2026. <a href="'+source.reuse+'" target="_blank" rel="noopener noreferrer">Ponowne wykorzystywanie danych</a>.</small>'
      + '</section>';
  }
  function mount(target) {
    if (!target || typeof target.insertAdjacentHTML !== "function") return false;
    if (typeof target.querySelector === "function" && target.querySelector(".krz-invest-source")) return false;
    target.insertAdjacentHTML("beforeend", cardHtml());
    return true;
  }
  return Object.freeze({ source: source, cardHtml: cardHtml, mount: mount });
});
