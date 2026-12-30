/* Publiczne odnośniki do ofert syndyków; nie wyciąg z KRZ, nie warstwa dostępnych działek. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SyndykInvestmentSource = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";
  var source = Object.freeze({
    status: "notice_only",
    coverage: null,
    checkedAt: "2026-12-30",
    publishedAt: "2026-12-08",
    deadline: "2027-01-25T15:00:00+01:00",
    notice: "https://pmrsa.pl/oferta-sprzedazy-nieruchomosci-w-postepowaniu-bm-kobylin-sp-z-o-o-w-upadlosci/",
    notices: "https://pmrsa.pl/komunikaty/",
    privacy: "https://pmrsa.pl/ochrona-danych-osobowych/"
  });
  function cardHtml(now) {
    var expired = (now instanceof Date ? now.getTime() : Date.now()) >= Date.parse(source.deadline);
    return '<section class="atlas-invest-source syndyk-invest-source" data-syndyk-status="notice_only" aria-label="Oferty syndyków – pilotaż">'
      + '<div class="atlas-invest-source-head"><strong>Oferty syndyków – pilotaż</strong> <span class="atlas-invest-source-badge">Odnośniki do ogłoszeń</span></div>'
      + '<p>Osobne źródło, niezależne od KRZ. Ogłoszenie z 8.12.2026 dotyczy nieruchomości gospodarczych. '+ (expired ? 'Termin wskazany w ogłoszeniu upłynął.' : 'Termin podany przez syndyka: 25.01.2027, godz. 15:00.') + '</p>'
      + '<p>Nie potwierdzono bieżącej dostępności ani warunków dalszego udostępniania danych. Sprawdź najnowsze komunikaty u syndyka. Nie ma jeszcze zweryfikowanej warstwy mapowej.</p>'
      + '<div class="atlas-invest-source-links"><a href="'+source.notice+'" target="_blank" rel="noopener noreferrer">Ogłoszenie sprzedaży ↗</a>'
      + '<a href="'+source.notices+'" target="_blank" rel="noopener noreferrer">Komunikaty kancelarii ↗</a></div>'
      + '<small>Źródło: PMR Restrukturyzacje. Sprawdzono ogłoszenie 30.12.2026.</small>'
      + '</section>';
  }
  function mount(target) {
    if (!target || typeof target.insertAdjacentHTML !== "function") return false;
    if (typeof target.querySelector === "function" && target.querySelector(".syndyk-invest-source")) return false;
    target.insertAdjacentHTML("beforeend", cardHtml());
    return true;
  }
  return Object.freeze({ source: source, cardHtml: cardHtml, mount: mount });
});
