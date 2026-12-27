/* Strona dla administratora: wiadomości, zgłoszenia błędów, komentarze i sumy ocen opowieści.
   Dane oddaje wyłącznie admin_raport po podaniu klucza (ten sam klucz i ta sama pamięć przeglądarki co w panelu gry).
   Treści od czytelników są obce: wszystko wstawiamy przez esc(), a odnośniki składamy sami. */
(function (root, zrob) { const P = zrob(); if (typeof module === "object" && module.exports) module.exports = P; else P.start(root); })(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";
  const SERWER = "https://dhzjqxhoiaroauimoepq.supabase.co/rest/v1/rpc/", KLUCZ = "sb_publishable_tfncaLD_9cjaDGmOZAbeaw_zyE4TX04", PAM = "admin-klucz";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const lb = x => Number(x || 0).toLocaleString("pl-PL"), sr = x => x.toLocaleString("pl-PL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const mail = e => /^[^\s@<>"'?&]+@[^\s@<>"'?&]+\.[a-z]{2,}$/i.test(e || "") ? e : "";
  const RODZAJ = { kontakt: "Wiadomość", blad: "Zgłoszony błąd", ocena: "Komentarz do oceny" };

  /* sumy z ruchu: łapki i oceny z odjętymi cofnięciami */
  function podsumuj(ruch) {
    const O = {}, daj = id => O[id] ||= { id, tak: 0, nie: 0, n: 0, s: 0, kroki: {} };
    for (const { z, n } of ruch || []) {
      let m = /^pa\.(tak|nie)(-?):([a-z0-9-]+):(\d+)(?:\.(.*))?$/.exec(z);
      if (m) { const o = daj(m[3]), k = o.kroki[m[4]] ||= { nr: +m[4], tak: 0, nie: 0 }, d = m[2] ? -n : n; o[m[1]] += d; k[m[1]] += d; continue; }
      m = /^pa\.ocena([1-5])(-?):([a-z0-9-]+)$/.exec(z); if (m) { const o = daj(m[3]), d = m[2] ? -n : n; o.n += d; o.s += d * m[1]; }
    }
    return Object.values(O).filter(o => o.tak > 0 || o.nie > 0 || o.n > 0);
  }
  const moje = z => (z || []).filter(x => x.gra === "polskiatlas");
  function odnosnik(x) {
    const k = x.kontekst || {};
    if (/^[a-z0-9-]+$/.test(k.opowiesc || "")) return `./?opowiesc=${k.opowiesc}&krok=${Math.max(1, parseInt(k.krok, 10) || 1)}`;
    try { const u = new URL(k.adres); if (/^https?:$/.test(u.protocol) && /^(xoogklastry\.github\.io|(www\.)?polskiatlas\.pl)$/.test(u.hostname)) return u.href; } catch { /* bez adresu */ }
    return "";
  }
  function wpis(x) {
    const k = x.kontekst || {}, e = mail(k.email), a = odnosnik(x), nowe = x.status === "nowe", t = k.tresc && typeof k.tresc === "string" ? k.tresc : x.uwagi;
    return `<article class="${nowe ? "" : "stare"}"><header><b>${esc(RODZAJ[x.typ] || "Zgłoszenie")}</b><time>${esc(new Date(x.kiedy).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}</time>${x.typ === "ocena" && k.ocena ? `<span>ocena ${esc(k.ocena)} z 5</span>` : ""}${nowe ? "" : `<span>${x.status === "poprawione" ? "załatwione" : "odrzucone"}</span>`}</header>${x.typ === "kontakt" ? "" : `<div>${esc(x.pytanie)}</div>`}<p>${esc(t)}</p><div class="lnk">${a ? `<a href="${esc(a)}" target="_blank" rel="noopener">${k.opowiesc ? "Otwórz ten krok" : "Otwórz to miejsce"}</a>` : ""}${e ? `<a href="mailto:${esc(e)}">Odpisz: ${esc(e)}</a>` : ""}</div><div class="akc">${nowe ? `<button type="button" data-st="poprawione" data-id="${+x.id}">Załatwione</button><button type="button" data-st="odrzucone" data-id="${+x.id}">Odrzuć</button>` : `<button type="button" data-st="nowe" data-id="${+x.id}">Przywróć</button>`}</div></article>`;
  }
  function widok(d, filtr = "nowe") {
    const Z = moje(d.zgloszenia), S = podsumuj(d.ruch), suma = k => S.reduce((a, o) => a + o[k], 0), n = suma("n"), N = Z.filter(x => x.status === "nowe").length;
    const F = [["nowe", `Nowe (${N})`], ["kontakt", "Wiadomości"], ["blad", "Błędy"], ["ocena", "Komentarze"], ["wszystkie", "Wszystkie"]], L = Z.filter(x => filtr === "wszystkie" || (filtr === "nowe" ? x.status === "nowe" : x.typ === filtr));
    S.sort((a, b) => b.tak + b.nie + b.n - a.tak - a.nie - a.n);
    const slabe = S.flatMap(o => Object.values(o.kroki).filter(k => k.nie >= 2 && k.nie >= k.tak).map(k => ({ id: o.id, ...k }))).sort((a, b) => b.nie - a.nie).slice(0, 10);
    return `<ul class="sumy"><li><b>${lb(N)}</b><span>nowych zgłoszeń</span></li><li><b>${lb(suma("tak"))}</b><span>łapek w górę</span></li><li><b>${lb(suma("nie"))}</b><span>łapek w dół</span></li><li><b>${n ? sr(suma("s") / n) : "0"}</b><span>średnia ocena, głosów: ${lb(n)}</span></li></ul>
<h2>Wiadomości i zgłoszenia</h2><div class="wyb">${F.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === filtr}">${t}</button>`).join("")}</div>${L.map(wpis).join("") || `<p class="pusto">${filtr === "nowe" ? "Nic nowego. Wszystko załatwione." : "Nic tu jeszcze nie ma."}</p>`}
<h2>Opowieści: łapki i oceny</h2>${S.length ? `<table><thead><tr><th>Opowieść</th><th>W górę</th><th>W dół</th><th>Ocena</th></tr></thead><tbody>${S.map(o => `<tr><td><a href="./?opowiesc=${esc(o.id)}" target="_blank" rel="noopener">${esc(d.tytuly?.[o.id] || o.id)}</a></td><td>${lb(Math.max(0, o.tak))}</td><td>${lb(Math.max(0, o.nie))}</td><td>${o.n > 0 ? `${sr(o.s / o.n)} (${lb(o.n)})` : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="pusto">Nikt jeszcze nie ocenił żadnej opowieści.</p>`}
${slabe.length ? `<h2>Kroki, które się nie podobają</h2><table><thead><tr><th>Krok</th><th>W dół</th><th>W górę</th></tr></thead><tbody>${slabe.map(k => `<tr><td><a href="./?opowiesc=${esc(k.id)}&krok=${k.nr}" target="_blank" rel="noopener">${esc(d.tytuly?.[k.id] || k.id)}, krok ${k.nr}</a></td><td>${lb(k.nie)}</td><td>${lb(k.tak)}</td></tr>`).join("")}</tbody></table>` : ""}
<p class="wst" style="margin-top:20px">Łapki i oceny z ostatnich 120 dni.</p>`;
  }

  function start(w) {
    const D = w.document, $ = id => D.getElementById(id); let dane = null, filtr = "nowe";
    const pam = { get() { try { return w.localStorage.getItem(PAM) || ""; } catch { return ""; } }, set(v) { try { v ? w.localStorage.setItem(PAM, v) : w.localStorage.removeItem(PAM); } catch { /* tylko na czas strony */ } } };
    let klucz = pam.get();
    const rpc = async (f, b) => { const r = await w.fetch(SERWER + f, { method: "POST", headers: { apikey: KLUCZ, "Content-Type": "application/json" }, body: JSON.stringify(b) }), j = await r.json().catch(() => null); if (!r.ok) throw Error(j?.message || "Błąd połączenia"); return j; };
    const tytuly = () => w.fetch("data/opowiesci-tytuly.json").then(r => r.ok ? r.json() : {}).catch(() => ({}));
    const rysuj = () => { $("tresc").innerHTML = widok(dane, filtr); $("tresc").hidden = false; };
    async function wczytaj() {
      $("wejscie").hidden = true; $("stan").className = ""; $("stan").textContent = "Wczytuję…";
      try { const [d, t] = await Promise.all([rpc("admin_raport", { p_klucz: klucz, p_dni: 120 }), tytuly()]); dane = { ...d, tytuly: t }; pam.set(klucz); $("stan").textContent = ""; rysuj(); }
      catch (e) { $("stan").className = "blad"; $("stan").textContent = /klucz/i.test(e.message) ? "Ten klucz nie pasuje." : "Nie udało się połączyć. Spróbuj ponownie."; $("wejscie").hidden = false; }
    }
    $("wejscie").addEventListener("submit", e => { e.preventDefault(); klucz = $("klucz").value.trim(); $("klucz").value = ""; if (klucz) wczytaj(); });
    $("tresc").addEventListener("click", async e => {
      const f = e.target.closest("[data-f]"), b = e.target.closest("[data-st]");
      if (f) { filtr = f.dataset.f; rysuj(); $("tresc").querySelector(`[data-f="${filtr}"]`)?.focus(); }
      if (b) { b.disabled = true; try { await rpc("admin_zgloszenie", { p_klucz: klucz, p_id: +b.dataset.id, p_status: b.dataset.st }); const x = dane.zgloszenia.find(q => q.id === +b.dataset.id); if (x) x.status = b.dataset.st; $("stan").textContent = ""; rysuj(); } catch { b.disabled = false; $("stan").className = "blad"; $("stan").textContent = "Nie udało się zapisać. Spróbuj ponownie."; } }
    });
    klucz ? wczytaj() : $("wejscie").hidden = false;
  }
  return { podsumuj, widok, odnosnik, start };
});
