/* Podpowiedź w panelu warstw: co z każdej warstwy leży w wybranej gminie.
   Liczby są policzone wcześniej (data/warstwy-gminy/WW.json, generator mapgen/nowe/s46): w = identyfikatory przełączników,
   n = nazwy gmin, u = w ilu procentach gmin warstwa coś ma, g = gmina → [numer warstwy, liczba, …], gdzie -1 znaczy „jest, ale nie liczymy sztuk”. */
(function () {
  "use strict";
  const RZADKO = 30; // połysk dostają tylko warstwy obecne w najwyżej 30% gmin, inaczej świeciłby cały panel
  function wGminie(d, k) { const r = d?.g?.[k]; if (!r) return null; const m = new Map(d.w.map(id => [id, 0])); for (let i = 0; i < r.length; i += 2) m.set(d.w[r[i]], r[i + 1]); return m; }
  const rzadka = (d, id) => d.u[d.w.indexOf(id)] <= RZADKO;
  const napis = n => n < 0 ? "Jest w tej gminie" : `${n.toLocaleString("pl-PL")} w tej gminie`;
  const api = { wGminie, rzadka, napis, RZADKO }; if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  const app = window.PLOTS, panel = document.getElementById("layerPanel"), stan = window.PlotsState; if (!app?.map || !panel || !stan) return;
  const pliki = {}, wez = w => pliki[w] ||= fetch(`data/warstwy-gminy/${w}.json?v=4`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete pliki[w]; throw e; });
  let gmina = null, zrobione = "", tylko = false;

  const pasek = document.createElement("div"); pasek.className = "wg-pasek"; pasek.hidden = true;
  pasek.innerHTML = `<p><b></b><span></span></p><button type="button" aria-pressed="false">Ukryj puste</button>`;
  const nazwa = pasek.querySelector("b"), opis = pasek.querySelector("span"), ukryj = pasek.querySelector("button");
  ukryj.onclick = () => { tylko = !tylko; ukryj.setAttribute("aria-pressed", String(tylko)); ukryj.textContent = tylko ? "Pokaż wszystkie" : "Ukryj puste"; panel.classList.toggle("wg-tylko", tylko); };

  function czysc() { panel.querySelectorAll(".wg-n").forEach(e => e.remove()); panel.querySelectorAll(".wg-jest,.wg-brak,.wg-polysk").forEach(e => e.classList.remove("wg-jest", "wg-brak", "wg-polysk")); panel.querySelectorAll(".wg-ile").forEach(e => e.remove()); panel.classList.remove("wg-tylko"); pasek.hidden = true; zrobione = ""; }
  function pokazNaMapie(cb) {
    if (!cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); }
    if (app.isMobile()) app.closeLayers();
    window.MunicipalBoundaries?.select(gmina, true);
  }
  async function rysuj() {
    if (panel.hidden || !panel.dataset.grouped) return;
    const k = gmina; if (!/^\d{7}$/.test(k || "")) { if (zrobione) czysc(); return; }
    let d; try { d = await wez(k.slice(0, 2)); } catch { return; }
    if (k !== gmina) return; const W = wGminie(d, k); if (!W) { czysc(); return; }
    const wiersze = [...panel.querySelectorAll(".layer-entry")].map(el => [el, el.querySelector("label.sw input[type=checkbox]")]).filter(q => q[1] && W.has(q[1].id));
    const klucz = k + "|" + wiersze.length + "|" + panel.querySelectorAll(".layer-section").length; if (klucz === zrobione && pasek.isConnected) return;
    czysc(); zrobione = klucz; let ile = 0;
    for (const [el, cb] of wiersze) {
      const n = W.get(cb.id), jest = n !== 0, e = document.createElement(jest ? "button" : "p"); e.className = "wg-n"; el.classList.add(jest ? "wg-jest" : "wg-brak");
      if (jest) { ile++; e.type = "button"; e.textContent = napis(n); e.title = "Pokaż na mapie gminy"; e.onclick = () => pokazNaMapie(cb); if (rzadka(d, cb.id)) { el.classList.add("wg-polysk"); el.style.setProperty("--wg-o", `${(ile % 5) * .35}s`); } }
      else e.textContent = "Brak w tej gminie";
      el.querySelector(":scope > label.sw").after(e);
    }
    for (const s of panel.querySelectorAll(".layer-section")) { const n = s.querySelectorAll(".wg-jest").length, h = s.querySelector("summary > span"); if (!n || !h) continue; const i = document.createElement("i"); i.className = "wg-ile"; i.textContent = n; i.title = `Warstwy, które mają coś w tej gminie: ${n}`; h.after(i); }
    nazwa.textContent = d.n?.[k] || "Wybrana gmina";
    opis.textContent = `Coś ciekawego jest w ${ile} ${ile === 1 ? "warstwie" : "warstwach"}`;
    const szukaj = document.getElementById("layerFilter")?.closest("label"); if (szukaj && pasek.previousElementSibling !== szukaj) szukaj.after(pasek);
    pasek.hidden = false; panel.classList.toggle("wg-tylko", tylko);
  }
  let t = 0; const pozniej = () => { clearTimeout(t); t = setTimeout(rysuj, 80); };
  const ustaw = k => { if (k === gmina) return; gmina = k || null; pozniej(); };
  gmina = stan.get("gmina"); stan.on(z => { if (z.changed.includes("gmina")) ustaw(z.state.gmina); });
  document.addEventListener("plots:gmina", e => ustaw(e.detail?.id)); document.addEventListener("plots:layers-ready", pozniej);
  new MutationObserver(pozniej).observe(panel, { attributes: true, attributeFilter: ["hidden", "data-v2"] }); pozniej();
  window.WarstwyWGminie = { ...api, wez, gmina: () => gmina };
})();
