/* Wejście do działek na kod ważny jeden dzień. Kod sprawdza serwer (server/dostep_dzialek.py): oddaje bilet, bez którego nie poda ani granic, ani rodzaju własności.
   Bilet leży w pamięci przeglądarki (mp.dzialki: { t, do }) i wygasa razem z kodem. Z tego samego biletu korzysta mapa działek (app.js) i działki gminne w planerach (gminne.js).
   Link ?dzien=kod otwiera dostęp od razu. */
window.DzialkiKod = (() => {
  "use strict";
  const KEY = "mp.dzialki", DZ = window.WYDANIE === "dzialki", moje = u => /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(u);
  let adr = (() => { const p = (new URLSearchParams(location.search).get("tiles") || "").replace(/\/$/, ""); return moje(p) ? p : String(window.PLOTS_CONFIG?.TILES_URL || "").replace(/\/$/, ""); })(); // własny adres serwera tylko z tego komputera, żeby cudzy link nie przejął kodu
  let okno = null, zegar = 0, trwa = 0, otwieranie = false;
  const bilet = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); return b && b.do * 1000 > Date.now() ? b : null; } catch { return null; } }, zapisz = b => { try { b ? localStorage.setItem(KEY, JSON.stringify(b)) : localStorage.removeItem(KEY); } catch { /* bez pamięci dostęp zniknie po odświeżeniu */ } };
  const kiedy = s => new Date(s * 1000).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  /* adres serwera zmienia się po jego ponownym uruchomieniu; gdy stary milczy, czytamy konfigurację jeszcze raz */
  async function serwer(sciezka, o = {}) {
    const raz = () => fetch(adr + sciezka, { signal: AbortSignal.timeout(15000), ...o });
    try { return await raz(); } catch (e) { const t = await fetch("config.js?x=" + Date.now(), { cache: "no-store" }).then(r => r.text()).catch(() => ""), n = (t.match(/TILES_URL:\s*"([^"]+)"/) || [])[1]?.replace(/\/$/, ""); if (!n || n === adr || moje(adr)) throw e; adr = n; return raz(); }
  }
  async function wejdz(kod) { trwa++; try { return await sprawdz(kod); } finally { trwa--; } }
  async function sprawdz(kod) {
    let r, j; try { r = await serwer("/api/wejscie", { method: "POST", headers: { "Content-Type": "text/plain" }, body: String(kod).trim() }); j = await r.json(); } catch { return { blad: "Serwer działek teraz nie odpowiada. Spróbuj później." }; }
    if (!r.ok) return { blad: j.error || "Nie udało się sprawdzić kodu." }; zapisz({ t: j.t, do: j.do }); pilnuj(); if (okno?.open) okno.close(); document.dispatchEvent(new CustomEvent("plots:dzialki", { detail: { jest: true } })); return { do: j.do };
  }
  /* zapytanie z biletem */
  async function api(sciezka) {
    const b = bilet(); if (!b) throw Object.assign(Error("Potrzebny kod do działek"), { status: 403 }); const r = await serwer(`${sciezka}${sciezka.includes("?") ? "&" : "?"}t=${encodeURIComponent(b.t)}`);
    if (r.status === 403) wygasl(b.t); if (!r.ok) throw Object.assign(Error("Błąd serwera działek"), { status: r.status }); return r.json();
  }
  /* skad: adres albo bilet, któremu serwer odmówił. Spóźniona odmowa dla zapytania sprzed wpisania kodu nie może skasować nowego biletu. */
  function wygasl(skad) {
    const b = bilet(); if (b && skad != null && !String(skad).includes(encodeURIComponent(b.t))) return; if (!localStorage.getItem(KEY)) { if (DZ && !trwa) pytaj(); return; } zapisz(null); document.dispatchEvent(new CustomEvent("plots:dzialki", { detail: { jest: false } })); if (DZ) pytaj({ wygasl: true }); }
  function pilnuj() { clearTimeout(zegar); const b = bilet(); if (b) zegar = setTimeout(wygasl, Math.min(b.do * 1000 - Date.now() + 500, 2e9)); }

  const css = `.dzk{width:420px;max-width:calc(100vw - 28px);box-sizing:border-box;padding:22px;border:0;border-radius:18px;background:#fff;color:#202126;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif)}.dzk::backdrop{background:#142c3866}
.dzk h2{margin:0 0 6px;font-size:21px;line-height:1.25;letter-spacing:-.01em}.dzk p{margin:0 0 8px;color:#3d434c}.dzk form{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:12px}.dzk input{min-width:0;min-height:44px;box-sizing:border-box;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;color:#1b1e24;font:16px var(--ui,system-ui,sans-serif)}
.dzk :is(button,a){display:flex;align-items:center;justify-content:center;min-height:44px;box-sizing:border-box;padding:0 16px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px var(--ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}.dzk [type=submit]{background:#306078;color:#fff}.dzk .dzk-b{grid-column:1/-1;margin:0;color:#a3341f}.dzk .dzk-b:empty{display:none}.dzk>a,.dzk>button{width:100%;margin-top:10px}.dzk :is(button,input,a):focus-visible{outline:3px solid #30607866;outline-offset:2px}`;
  function pytaj(o = {}) {
    if (okno?.open&&!o.inwestycje) return; if (okno?.open) okno.close(); if (!okno) { document.head.append(Object.assign(document.createElement("style"), { textContent: css })); okno = document.createElement("dialog"); okno.className = "dzk"; okno.setAttribute("aria-labelledby", "dzkT"); document.body.append(okno); okno.addEventListener("cancel", e => { if (DZ) e.preventDefault(); }); okno.addEventListener("click", e => { if (e.target === okno && !DZ || e.target.closest?.("[data-x]")) okno.close(); }); }
    const inv = o.inwestycje === true;
    okno.innerHTML = `<h2 id="dzkT">${inv ? "Planowanie inwestycji" : DZ ? "Mapa działek" : "Działki gminne"}</h2><p>${o.wygasl ? "Kod jest nieważny lub wygasł. Każdy działa tylko jeden dzień." : inv ? "To prywatny moduł atlasu. Wpisz ważny kod do działek; dostęp sprawdza serwer." : DZ ? "Granice działek i rodzaj własności otwiera kod ważny jeden dzień." : "Rodzaj własności działek otwiera osobny kod, ważny jeden dzień."}</p><form><input name="kod" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Wpisz kod" aria-label="Kod do działek"><button type="submit">Otwórz</button><p class="dzk-b" role="status"></p></form>${DZ&&!inv ? `<a href="./?wydanie=atlas">Przejdź do atlasu bez działek</a>` : `<button type="button" data-x>Zamknij</button>`}`;
    const f = okno.querySelector("form"), b = okno.querySelector(".dzk-b"); f.onsubmit = async e => { e.preventDefault(); if (!f.elements.kod.value.trim()) return; b.textContent = "Sprawdzam…"; const w = await wejdz(f.elements.kod.value); if (w.blad) { b.textContent = w.blad; return; } window.PLOTS?.toast?.(`Kod przyjęty, ważny do ${kiedy(w.do)}`); if(inv) await inwestycje(); };
    okno.showModal(); f.elements.kod.focus();
  }
  // Sprawdzamy bieżący bilet, stan prywatnej instalacji i wersję protokołu.
  // Bilet nie jest parametrem adresu; po potwierdzeniu formularz POST otwiera osobny serwer.
  async function inwestycje() {
    if (otwieranie) return;
    const b = bilet(), toast = t => window.PLOTS?.toast?.(t);
    if (!b) { pytaj({ inwestycje: true }); return; }
    if (!adr) { toast("Prywatny moduł inwestycji nie jest jeszcze podłączony do serwera."); return; }
    otwieranie = true;
    try {
      const r = await serwer("/api/inwestycje", { method: "POST", headers: { "Content-Type": "text/plain" }, body: b.t, cache: "no-store", redirect: "error" });
      if (r.status === 403) {
        if (bilet()?.t === b.t) { zapisz(null); document.dispatchEvent(new CustomEvent("plots:dzialki", { detail: { jest: false } })); }
        pytaj({ inwestycje: true, wygasl: true }); return;
      }
      if (!r.ok) { toast("Moduł inwestycji nie jest obecnie dostępny na prywatnym serwerze."); return; }
      const j = await r.json();
      if (j?.kind !== "polski-atlas-inwestycje-v1" || j.ready !== true || bilet()?.t !== b.t || b.do*1000 <= Date.now()) {
        toast("Nie udało się potwierdzić dostępu do modułu inwestycji."); return;
      }
      const f = document.createElement("form"); f.method = "POST"; f.action = adr + "/inwestycje/"; f.hidden = true;
      const t = document.createElement("input"); t.type = "hidden"; t.name = "t"; t.value = b.t; f.append(t); document.body.append(f); f.submit(); f.remove();
    } catch { toast("Prywatny serwer inwestycji nie odpowiada."); }
    finally { otwieranie = false; }
  }
  async function start() {
    let k = null; try { const u = new URL(location.href); k = u.searchParams.get("dzien"); if (k) { u.searchParams.delete("dzien"); history.replaceState(history.state, "", u); } } catch { /* bez adresu */ }
    if (k) { const w = await wejdz(k); window.PLOTS?.toast?.(w.blad || `Kod przyjęty, ważny do ${kiedy(w.do)}`); } pilnuj(); if (DZ && !bilet()) pytaj();
  }
  return { start, pytaj, wejdz, wygasl, api, inwestycje, jest: () => !!bilet(), dostepne: () => !!adr };
})();
