window.PLOTS_CONFIG = {
  // Serwer wydania z działkami (/dzialki/): publiczny HTTPS, Cloudflare Tunnel. Atlas go nie używa. Nadpisz: ?tiles=https://...
  // Lokalnie bez tunelu: ?tiles=http://127.0.0.1:5001
  TILES_URL: "https://condo-seat-personals-recipes.trycloudflare.com",
  // Stare mapy (PMTiles) w Cloudflare R2, np. "https://pub-xxxx.r2.dev". Puste = kafle z data/stare. Nadpisz: ?stare=https://...
  STARE_URL: "https://pub-313f6b9b64f641ec9ef1bdc42305f2d8.r2.dev/stare",
  // Kafle warstw atlasu (spis, lasy, pozwolenia, energia, oze, ruchy terenu, struktura gmin); robi je mapgen/nowe/kafle.
  KAFLE_URL: "https://pub-313f6b9b64f641ec9ef1bdc42305f2d8.r2.dev/kafle",
  // Wydania trzymane w innym magazynie: klucz wydania → adres folderu, w którym jest p/<klucz>.pmtiles. Reszta idzie ze STARE_URL.
  STARE_INNE: {},
  MIN_ZOOM: 13,
  ADR_MIN_ZOOM: 16
};
