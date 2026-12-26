/* Dwa wydania z jednego kodu. „atlas” to Polski Atlas dla wszystkich: bez działek i bez własnego serwera (dane z punkt.js i magazynu kafli).
   „dzialki” to pełna mapa działek i adresów z naszego serwera, pod adresem /dzialki/ (przekierowuje na ?wydanie=dzialki).
   Dawne linki do jednej działki (?id=…) też ją otwierają. Wybór trzyma sesja karty, żeby przejście do arkusza OZE i z powrotem go nie zgubiło. Nowe wejście na stronę bez parametru to zawsze atlas.
   Kopia pod własną domeną ma w config.js WYDANIE: "atlas" i wtedy parametr nie działa. */
(function () {
  "use strict";
  const KEY = "mp.wydanie";
  function ktore(param, pamiec, typ, zNas, stale) { if (stale) return stale === "dzialki" ? stale : "atlas"; if (param === "dzialki" || param === "atlas") return param; return pamiec === "dzialki" && (typ !== "navigate" || zNas) ? "dzialki" : "atlas"; }
  if (typeof document === "undefined") { module.exports = { ktore }; return; }
  const CFG = window.PLOTS_CONFIG || {}; let pamiec = null; try { pamiec = sessionStorage.getItem(KEY); } catch { /* bez pamięci zostaje parametr */ }
  const u = new URL(location.href), typ = performance.getEntriesByType?.("navigation")[0]?.type || "navigate";
  let zNas = false; try { zNas = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* brak odsyłacza */ }
  const w = window.WYDANIE = ktore(u.searchParams.get("wydanie") || (u.searchParams.has("id") ? "dzialki" : null), pamiec, typ, zNas, CFG.WYDANIE), dz = w === "dzialki";
  try { sessionStorage.setItem(KEY, w); } catch { /* jak wyżej */ }
  document.documentElement.classList.toggle("wyd-dzialki", dz);
  if (dz ? u.searchParams.get("wydanie") !== w : u.searchParams.has("wydanie")) { if (dz) u.searchParams.set("wydanie", w); else u.searchParams.delete("wydanie"); history.replaceState(history.state, "", u); }
  if (!dz || !document.getElementById("map")) return;
  /* Strona jest napisana dla atlasu. Tu wracają słowa o działkach. */
  document.title = "Polski Atlas: mapa działek i adresów";
  const $ = s => document.querySelector(s), q = $("#q"), tab = $("#tab-info"), pusta = $("#card.empty p");
  $("#map").setAttribute("aria-label", "Interaktywna mapa działek i gmin");
  if (q) { q.placeholder = "Miejsce, adres lub działka"; q.setAttribute("aria-label", "Szukaj adresu, ID działki, nazwy gminy lub TERYT"); }
  if (tab) tab.textContent = "Działka";
  if (pusta) pusta.textContent = "Wyszukaj adres lub wskaż działkę, aby poznać szczegóły.";
  const kat = $("#cadastralLayers"), zr = $("#wydZrodla");
  if (kat) kat.insertAdjacentHTML("afterbegin", `<p class="wyd-info">Oglądasz mapę działek. <a href="./?wydanie=atlas">Przejdź do Polskiego Atlasu</a></p>`);
  if (zr) zr.textContent = "Działki: EGiB · adresy: PRG. ";
  $("#atlasChrome .logo")?.insertAdjacentHTML("afterend", `<span class="wyd-znak">Działki</span>`);
})();
