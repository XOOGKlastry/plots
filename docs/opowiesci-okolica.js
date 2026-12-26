/* Opowieści z okolicy: w zakładce Opowieści, po wpisaniu miejscowości albo na życzenie z położenia telefonu.
   Lista kroków, które mają punkt w wybranej odległości, ze zdjęciem, dwoma zdaniami i drogą do miejsca, oraz pomysł na wycieczkę.
   Położenie zostaje w przeglądarce: odległości liczymy tutaj, z punktów w samych opowieściach. */
globalThis.OpowiesciOkolica = (() => {
  "use strict";
  const km = (a, b, c, d) => { const R = Math.PI / 180, h = Math.sin((d - b) * R / 2) ** 2 + Math.cos(b * R) * Math.cos(d * R) * Math.sin((c - a) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const SKROTY = /(?:^|[\s(„])(?:św|ok|im|ul|nr|prof|dr|gen|ks|płk|mjr|kpt|al|pl|np|tzw|m\.in|in|bł|inż|abp|bp|[A-ZŁŚŻ])$/;
  const goly = s => String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  /* o: nazwy miejsca. Tekst kroku o kilku miastach daje pierwsze zdanie i to, które mówi o wybranym miejscu. */
  function zdaniaO(t, o) {
    const Z = zdania(t, 40, 9e9, 1), R = o.flatMap(n => goly(n).split(/[^a-z0-9]+/)).filter(w => w.length > 3).map(w => w.slice(0, Math.max(4, w.length - 3))), ma = z => R.some(r => (" " + goly(z)).includes(" " + r)); const i = Z.findIndex(ma);
    return i > 1 ? zdania(Z[0] + " " + Z[i], 2, 300) : zdania(t);
  }
  /* pierwsze zdania tekstu; skrót ani inicjał nie kończy zdania */
  function zdania(t, ile = 2, max = 230, lista) {
    t = String(t || "").replace(/\s+/g, " ").trim(); const O = []; let od = 0;
    for (const m of t.matchAll(/[.!?]”?(?=\s+[„A-ZĄĆĘŁŃÓŚŹŻ0-9]|$)/g)) { const z = t.slice(od, m.index); if (m[0][0] === "." && SKROTY.test(z)) continue; O.push(t.slice(od, m.index + m[0].length).trim()); od = m.index + m[0].length; if (O.length === ile) break; }
    if (!O.length) O.push(t); if (lista) return O; while (O.length > 1 && O.join(" ").length > max) O.pop(); const s = O.join(" "); return s.length > max + 60 ? s.slice(0, max).replace(/\s+\S*$/, "") + "…" : s;
  }
  /* K: katalog opowieści z punktami. Kroki rozrzucone po całej Polsce (ponad 12 punktów) zostają na mapach, nie na liście wycieczek. */
  function blisko(K, m, r) {
    const L = []; for (const s of K) s.steps.forEach((q, i) => { const P = (q.x || []).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])); if (!P.length || P.length > 12) return; let n = null, d = 1e9; for (const p of P) { const o = km(m.lon, m.lat, p[0], p[1]); if (o < d) { d = o; n = p; } } if (d <= r) L.push({ id: s.id, krok: i, tytul: q.title, opowiesc: s.title, d, lon: n[0], lat: n[1], n: String(n[2] || "").replace(/^#/, ""), ile: P.length }); });
    L.sort((a, b) => a.d - b.d || a.ile - b.ile); /* dwa kroki o tym samym miejscu, reszta na koniec listy */ const B = new Map(), ile = q => { const k = `${q.lon.toFixed(2)},${q.lat.toFixed(2)}`, n = (B.get(k) || 0) + 1; B.set(k, n); return n > 2; }, dalsze = new Set(L.filter(ile)); return [...L.filter(q => !dalsze.has(q)), ...dalsze];
  }
  /* Wycieczka: do pięciu różnych miejsc, najpierw takie, o których krok opowiada osobno; kolejność od najbliższego do najbliższego. */
  function wycieczka(L, m, ile = 5) {
    const W = []; for (const q of [...L].sort((a, b) => (a.ile > 2) - (b.ile > 2) || a.d - b.d)) if (q.n && q.d > .3 && W.every(w => km(w.lon, w.lat, q.lon, q.lat) > 1.5 && w.id !== q.id) && W.push(q) === ile) break;
    const O = []; let p = m; while (W.length) { W.sort((a, b) => km(p.lon, p.lat, a.lon, a.lat) - km(p.lon, p.lat, b.lon, b.lat)); O.push(p = W.shift()); }
    let s = 0; p = m; for (const q of [...O, m]) { s += km(p.lon, p.lat, q.lon, q.lat); p = q; } return { T: O, km: s };
  }
  if (typeof document === "undefined") { module.exports = { km, zdania, zdaniaO, blisko, wycieczka }; return null; }

  const app = window.PLOTS, esc = app.esc, ic = n => window.Icons?.svg(n) || "", fmt = d => d < 1 ? `${Math.max(100, Math.round(d * 10) * 100)} m` : `${d.toLocaleString("pl-PL", { maximumFractionDigits: d < 10 ? 1 : 0 })} km`;
  const pl = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c, naP = q => `${q.lat.toFixed(5)},${q.lon.toFixed(5)}`;
  const css = `.op-menu:not(.op-okol)>.oo{display:none}.op-okol>:not(h1,h1+p,.op-gora,.oo){display:none!important}.op-okol .op-gora>:not(.op-ok){display:none}.op-okol .op-gora .op-los.op-ok{flex:none}.oo{margin:18px 0 0}.oo h2{margin:0 0 12px!important}
.oo-f{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;max-width:620px;position:relative}.oo-f input{min-width:0;min-height:48px;box-sizing:border-box;padding:0 15px;border:1px solid #cfd8dc;border-radius:14px;background:#fff;color:#1b1e24;font:16px var(--ui,system-ui,sans-serif)}.oo button,.oo a.oo-g{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;box-sizing:border-box;padding:0 15px;border:0;border-radius:13px;background:#e9eff1;color:#254b5d;font:650 14.5px/1.2 var(--ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}.oo .ic{flex:none;width:18px;height:18px}.oo :is(button,a.oo-g).gl{background:#306078;color:#fff}
.oo-s{position:absolute;z-index:3;top:52px;left:0;right:0;margin:0;padding:5px;list-style:none;border-radius:14px;background:#fff;box-shadow:0 10px 34px #14203c33}.oo-s[hidden]{display:none}.oo .oo-s button{display:block;width:100%;padding:8px 11px;background:none;text-align:left;color:#1b1e24}.oo-s button:is(:hover,:focus-visible){background:#eef2f4}.oo-s small{display:block;margin-top:2px;font-weight:500;color:#5b646d}
.oo-r{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}.oo-r button[aria-pressed=true]{background:#254b5d;color:#fff}.oo-u{margin:10px 0 0;color:#565b66;font-size:14px}.oo-w{margin:20px 0 0;padding:16px;border-radius:18px;background:#fff;box-shadow:0 1px 3px #141e3c14,0 6px 18px #141e3c12}.oo-w h3{margin:0 0 4px;font-size:18px}.oo-w p{margin:0 0 10px;color:#4b535c}.oo-w ol{margin:0 0 14px;padding:0 0 0 22px}.oo-w li{padding:3px 0}
.oo-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:14px;margin:18px 0 0;padding:0;list-style:none}.oo-k{display:flex;flex-direction:column;border-radius:18px;background:#fff;box-shadow:0 1px 3px #141e3c14,0 6px 18px #141e3c12;overflow:hidden}.oo-z{position:relative;margin:0;background:#dfe6e9}.oo-z img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}.oo-z figcaption{padding:5px 14px 0;background:#fff;color:#6b7280;font-size:10.5px;line-height:1.35}.oo-z figcaption a{color:inherit}
.oo-t{flex:1;padding:12px 14px 4px}.oo-t b{display:block;font-size:17px;line-height:1.25}.oo-t small{display:block;margin:3px 0 7px;color:#306078;font-size:13.5px;font-weight:600}.oo-t p{margin:0;color:#3d434c;font-size:14.5px;line-height:1.5}.oo-b{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 14px 14px}.oo :focus-visible{outline:3px solid #306078;outline-offset:2px}`;
  let katalog = null, M = null, R = 30, ile = 9, nr = 0, box = null, el = null, L = [];
  const dane = () => katalog ||= window.OpowiesciMiejsca.katalog().then(K => K.filter(s => s.steps.length)).catch(e => { katalog = null; throw e; });
  function styl() { if (!document.getElementById("ooStyl")) document.head.append(Object.assign(document.createElement("style"), { id: "ooStyl", textContent: css })); }
  /* podpis punktu z nazwą gminy, gdy sam podpis jej nie mówi („stacja”, „zabawki”) */
  let GM = new Map(); const gmina = q => GM.get(window.MunicipalityContext?.local(q.lon, q.lat)) || "", gdzieTo = q => { const g = gmina(q); return !q.n ? g : !g || goly(q.n).includes(goly(g).slice(0, Math.max(4, g.length - 2))) ? q.n : `${q.n}, ${g}`; };
  function karta(q) {
    return `<li class="oo-k"><figure class="oo-z"><img src="img/opowiesci/${esc(q.id)}.webp?v=1" alt="" width="640" height="360" loading="lazy" decoding="async"></figure><div class="oo-t"><b>${esc(q.tytul)}</b><small>${esc([gdzieTo(q), `${fmt(q.d)} stąd`].filter(Boolean).join(", "))}</small><p></p></div><div class="oo-b"><button type="button" class="gl" data-open-opowiesci="${esc(q.id)}" data-krok="${q.krok}">${ic("book-open")}Czytaj</button><a class="oo-g" href="https://www.google.com/maps/dir/?api=1&destination=${naP(q)}" target="_blank" rel="noopener">${ic("path")}Prowadź</a></div></li>`;
  }
  /* zdjęcie i tekst kroku dochodzą po kolei, tak samo jak przy czytaniu opowieści */
  async function uzupelnij(moj, od) {
    const K = [...el.querySelectorAll(".oo-k")]; for (let i = od; i < Math.min(K.length, L.length); i += 3) { await Promise.all(K.slice(i, i + 3).map(async (k, j) => { const q = L[i + j], t = await window.Opowiesci.tresc(q.id, q.krok).catch(() => null); if (moj !== nr || !t) return; k.querySelector("p").textContent = zdaniaO(t.tekst, [q.n, gmina(q)]); if (!t.img) return;
      const f = k.querySelector(".oo-z"), im = new Image(); im.alt = t.alt || q.tytul; im.width = 640; im.height = 360; im.decoding = "async"; im.loading = "lazy"; im.onerror = () => { f.innerHTML = `<img src="img/opowiesci/${esc(q.id)}.webp?v=1" alt="" width="640" height="360">`; }; im.src = t.img; f.replaceChildren(im); if (t.podpis) { const c = document.createElement("figcaption"); c.innerHTML = t.podpis; f.append(c); } })); if (moj !== nr) return; }
  }
  async function szukaj(dalej) {
    const moj = ++nr, w = el.querySelector(".oo-wyn"), od = dalej ? el.querySelectorAll(".oo-k").length : 0; el.querySelectorAll("[data-oo-r]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.ooR === R)));
    if (!M) { w.innerHTML = ""; return; } if (!dalej) { ile = 9; w.innerHTML = `<p class="oo-u" role="status">Szukam…</p>`; }
    let K; try { K = await dane(); if (!GM.size) { const [A] = await Promise.all([window.PLOTS_GMINY.all(), window.MunicipalityContext?.ready?.()]); GM = new Map(A.map(g => [g.k, g.n])); } } catch { w.innerHTML = `<p class="oo-u" role="status">Nie udało się wczytać opowieści. Spróbuj ponownie.</p>`; return; } if (moj !== nr) return;
    L = blisko(K, M, R); const T = wycieczka(L, M), n = L.length;
    if (dalej) { const u = w.querySelector(".oo-l"); u.insertAdjacentHTML("beforeend", L.slice(od, ile).map(karta).join("")); if (ile >= n) w.querySelector("[data-oo-wiecej]")?.remove(); return uzupelnij(moj, od); }
    w.innerHTML = n ? `<p class="oo-u" role="status">${n} ${pl(n, "miejsce", "miejsca", "miejsc")} do ${R} km od: ${esc(M.n)}.</p>${T.T.length > 2 ? `<section class="oo-w"><h3>Pomysł na wycieczkę</h3><p>${T.T.length} ${pl(T.T.length, "miejsce", "miejsca", "miejsc")}, około ${Math.max(1, Math.round(T.km * 1.3))} km razem z powrotem.</p><ol>${T.T.map(q => `<li>${esc(gdzieTo(q))}</li>`).join("")}</ol><a class="oo-g gl" href="https://www.google.com/maps/dir/?api=1&origin=${naP(M)}&destination=${naP(M)}&waypoints=${encodeURIComponent(T.T.map(naP).join("|"))}&travelmode=driving" target="_blank" rel="noopener">${ic("path")}Otwórz trasę w Google Maps</a></section>` : ""}<ul class="oo-l">${L.slice(0, ile).map(karta).join("")}</ul>${n > ile ? `<p class="oo-u"><button type="button" data-oo-wiecej>Pokaż więcej</button></p>` : ""}`
      : `<p class="oo-u" role="status">Do ${R} km od: ${esc(M.n)} nie mamy jeszcze opowieści.${R < 60 ? " Spróbuj dalej." : ""}</p>`;
    window.Track?.("opowiesci_okolica", { km: R, ile: n }); uzupelnij(moj, 0);
  }
  const ustaw = m => { M = m; el.querySelector("input").value = m.n; el.querySelector(".oo-s").hidden = true; szukaj(); };
  function gdzie() { const b = el.querySelector("[data-oo-gps]"); if (!navigator.geolocation) return app.toast("To urządzenie nie podaje położenia"); b.disabled = true; navigator.geolocation.getCurrentPosition(p => { b.disabled = false; ustaw({ lon: p.coords.longitude, lat: p.coords.latitude, n: "Twoje miejsce" }); }, () => { b.disabled = false; app.toast("Brak zgody na położenie. Wpisz miejscowość."); }, { timeout: 10000, maximumAge: 300000 }); }
  let deb = 0, P = [];
  async function podpowiedz(s) {
    const ul = el.querySelector(".oo-s"), moj = s; if (s.length < 2) { ul.hidden = true; return; }
    const G = await (window.PLOTS_GMINY?.search(s) || Promise.resolve([])).catch(() => []); let A = []; if (s.length > 2) A = await app.api(`/api/adres?q=${encodeURIComponent(s)}`).then(j => j?.wyniki || []).catch(() => []);
    if (el.querySelector("input").value.trim() !== moj) return;
    P = [...G.filter(g => Number.isFinite(+g.data.lon)).slice(0, 4).map(g => ({ lon: +g.data.lon, lat: +g.data.lat, n: g.title, o: g.sub.replace(/ · TERYT.*/, "") })), ...A.slice(0, 4).filter(w => Number.isFinite(+w.lon)).map(w => ({ lon: +w.lon, lat: +w.lat, n: [w.ulica || w.miejscowosc, w.numer].filter(Boolean).join(" "), o: [w.miejscowosc, w.gmina && w.gmina !== w.miejscowosc ? "gm. " + w.gmina : ""].filter(Boolean).join(", ") }))];
    ul.innerHTML = P.map((q, i) => `<li><button type="button" data-oo-p="${i}">${esc(q.n)}<small>${esc(q.o)}</small></button></li>`).join(""); ul.hidden = !P.length;
  }
  function pokaz(w, m) {
    styl(); box = w; el = box.querySelector(".oo"); if (!el) {
      el = document.createElement("section"); el.className = "oo"; el.setAttribute("aria-label", "Opowieści z okolicy");
      el.innerHTML = `<h2>Opowieści z okolicy</h2><form class="oo-f"><input type="search" placeholder="Miejscowość albo adres" aria-label="Miejscowość albo adres" autocomplete="off" enterkeyhint="search"><button type="button" data-oo-gps>${ic("crosshair")}Gdzie jestem</button><ul class="oo-s" hidden></ul></form><div class="oo-r" role="group" aria-label="Jak daleko">${[15, 30, 60].map(r => `<button type="button" data-oo-r="${r}" aria-pressed="${r === R}">do ${r} km</button>`).join("")}</div><div class="oo-wyn"></div>`;
      box.querySelector(".op-gora").after(el); const pole = el.querySelector("input");
      pole.addEventListener("input", () => { clearTimeout(deb); deb = setTimeout(() => podpowiedz(pole.value.trim()), 250); });
      el.querySelector("form").addEventListener("submit", async e => { e.preventDefault(); clearTimeout(deb); await podpowiedz(pole.value.trim()); if (P[0]) { pole.blur(); ustaw(P[0]); } else app.toast("Nie znam takiego miejsca"); });
      el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if ("ooGps" in b.dataset) gdzie(); else if (b.dataset.ooR) { R = +b.dataset.ooR; szukaj(); } else if (b.dataset.ooP) ustaw(P[+b.dataset.ooP]); else if ("ooWiecej" in b.dataset) { ile += 9; szukaj(true); } });
    }
    box.classList.add("op-okol"); przycisk(box, true);
    if (!m && !M) { const k = window.PLOTS_GMINY?.current?.(); if (k) window.PLOTS_GMINY.all().then(A => { const g = A.find(x => x.k === k); if (g && !M && Number.isFinite(+g.lon)) ustaw({ lon: +g.lon, lat: +g.lat, n: g.n }); }).catch(() => {}); }
    if (m) { ustaw(m); box.scrollTop = 0; } else if (M) ustaw(M); else if (!matchMedia("(pointer:coarse)").matches) el.querySelector("input").focus();
  }
  const przycisk = (w, on) => { const b = w.querySelector(".op-ok"); if (b) b.innerHTML = on ? `${ic("caret-left")}Wszystkie opowieści` : `${ic("map-pin")}W okolicy`; };
  function schowaj(w) { nr++; w?.classList.remove("op-okol"); w && przycisk(w, false); }
  document.addEventListener("click", e => { const b = e.target.closest?.(".op-ok"); if (!b) return; const w = b.closest(".op-menu"); w.classList.contains("op-okol") ? schowaj(w) : pokaz(w); });
  return { pokaz, schowaj, stan: () => ({ M, R, n: L.length }) };
})();
