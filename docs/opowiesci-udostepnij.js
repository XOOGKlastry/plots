/* Udostępnianie kroku opowieści: obraz z mapą, tytułem i zdjęciem oraz odnośnik do tego samego kroku.
   Odnośnik prowadzi przez stronę o/<id>.html, bo tylko z niej Facebook i komunikatory biorą tytuł i obraz podglądu. */
window.OpowiesciUdostepnij = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "", B = 1080, H = 1350, MH = 600;
  const T = s => window.Jezyk ? window.Jezyk.czysty(s) : s, adres = (id, i) => { const u = new URL(`${window.Jezyk?.en ? "en/" : ""}o/${id}.html`, document.baseURI); if (i) u.searchParams.set("krok", i + 1); return u.href; };
  const guzik = () => `<button type="button" class="op-ud" data-op-udostepnij>${ic("udostepnij")}<span>Udostępnij</span></button>`;
  const css = `.ud{width:420px;max-width:calc(100vw - 28px);max-height:calc(100dvh - 28px);box-sizing:border-box;padding:18px;border:0;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif);overflow:auto}.ud::backdrop{background:#142c3866}.ud h2{margin:0 0 12px;font-size:20px;line-height:1.25}.ud-o{display:grid;place-items:center;aspect-ratio:4/5;max-height:46dvh;margin:0 auto 14px;border-radius:12px;background:#eef1f3;overflow:hidden;color:#565b66}.ud-o img{display:block;width:100%;height:100%;object-fit:contain}
.ud-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ud-g>*{display:flex;align-items:center;justify-content:center;min-height:46px;box-sizing:border-box;padding:0 10px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px/1.2 var(--ui,system-ui,sans-serif);text-align:center;text-decoration:none;cursor:pointer}.ud-g .gl{grid-column:1/-1;background:#306078;color:#fff}.ud-g :focus-visible{outline:3px solid #30607866;outline-offset:2px}`;
  const obrazek = u => new Promise((ok, nie) => { const im = new Image(); im.crossOrigin = "anonymous"; const t = setTimeout(() => nie(Error("czas")), 6000); im.onload = () => { clearTimeout(t); ok(im); }; im.onerror = () => { clearTimeout(t); nie(Error("obraz")); }; im.src = u; });
  /* Adres zdjęcia, który wolno narysować na płótnie: Commons podaje go w swoim API. */
  async function zdjecie(u) { const m = /Special:FilePath\/([^?]+)/.exec(u || ""); if (!m) return u ? obrazek(new URL(u, document.baseURI).href) : null; const j = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=960&titles=File:${m[1]}`, { signal: AbortSignal.timeout(6000) }).then(r => r.json()), i = Object.values(j.query.pages)[0].imageinfo[0]; return obrazek(i.thumburl || i.url); }
  /* Mapa bez karty i pasków: wycinek widocznej części w proporcji 9:5. Płótno jest pełne tylko w chwili rysowania klatki. */
  function mapa(karta) {
    return new Promise(ok => {
      const rys = () => { const c = map.getCanvas(), r = c.getBoundingClientRect(), k = karta.getBoundingClientRect(), s = c.width / r.width, bok = k.width < r.width * .7; let x = 0, y = bok ? 0 : 56, w = r.width, h = r.height; if (bok) { x = k.right - r.left + 8; w -= x; } else h = Math.max(120, k.top - r.top) - y;
        const p = B / MH; let ww = w, hh = w / p; if (hh > h) { hh = h; ww = h * p; } const o = document.createElement("canvas"); o.width = B; o.height = MH; const g = o.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, (x + (w - ww) / 2) * s, (y + (h - hh) / 2) * s, ww * s, hh * s, 0, 0, B, MH); ok(o); };
      map.once("render", rys); map.triggerRepaint();
    });
  }
  function lamane(g, t, szer, max) { const O = [], S = String(t).split(/\s+/); let l = ""; while (S.length) { const n = l ? l + " " + S[0] : S[0]; if (g.measureText(n).width <= szer || !l) { l = n; S.shift(); } else { O.push(l); l = ""; if (O.length === max) break; } } if (l && O.length < max) O.push(l); if (S.length || (l && O[O.length - 1] !== l && O.length === max)) { let z = O[max - 1] || ""; while (g.measureText(z + "…").width > szer) z = z.replace(/\s*\S+$/, ""); O[max - 1] = z.replace(/[.,;:]$/, "") + "…"; } return O; }
  function kadr(g, im, x, y, w, h) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = w / s, b = h / s; g.drawImage(im, (im.naturalWidth - a) / 2, (im.naturalHeight - b) / 2, a, b, x, y, w, h); }
  async function rysuj(o) {
    const [m, f, logo] = await Promise.all([mapa(o.karta), o.foto ? zdjecie(o.foto).catch(() => null) : null, obrazek(new URL("mapapolski/logo.svg", document.baseURI).href).catch(() => null), document.fonts?.ready]);
    const c = document.createElement("canvas"); c.width = B; c.height = H; const g = c.getContext("2d"), F = getComputedStyle(document.body).fontFamily || "sans-serif"; g.fillStyle = "#fff"; g.fillRect(0, 0, B, H); g.drawImage(m, 0, 0);
    /* zdjęcie stoi obok tekstu, nie na mapie, żeby nie zasłoniło miejsca z opowieści */
    let y = MH + 26; const zw = 390, zh = 500, wT = f ? B - 48 * 2 - zw - 34 : B - 96; g.fillStyle = "#5b646d"; g.font = `16px ${F}`; g.fillText(lamane(g, o.mapa, B - 96, 1)[0], 48, y); if (f) kadr(g, f, B - 48 - zw, MH + 58, zw, zh);
    g.fillStyle = o.kolor; g.font = `650 28px ${F}`; g.fillText(lamane(g, o.opowiesc, wT, 1)[0], 48, y += 62);
    g.fillStyle = "#1b1e24"; g.font = `750 ${f ? 50 : 58}px ${F}`; y += 8; for (const l of lamane(g, o.tytul, wT, 3)) g.fillText(l, 48, y += f ? 56 : 64);
    g.fillStyle = "#3d434c"; g.font = `400 30px ${F}`; y += 14; for (const l of lamane(g, o.tekst, wT, Math.floor((H - 130 - y) / 42))) g.fillText(l, 48, y += 42);
    g.fillStyle = "#e3e9ec"; g.fillRect(48, H - 104, B - 96, 2); if (logo) { const h = 46, w = h * logo.naturalWidth / logo.naturalHeight; g.drawImage(logo, 48, H - 76, w, h); } else { g.fillStyle = "#254b5d"; g.font = `750 36px ${F}`; g.fillText("polskiatlas.pl", 48, H - 40); }
    if (o.podpis && f) { g.fillStyle = "#6b7280"; g.font = `17px ${F}`; g.textAlign = "right"; g.fillText(lamane(g, o.podpis, 620, 1)[0], B - 48, H - 46); g.textAlign = "left"; }
    return new Promise((ok, nie) => c.toBlob(b => b ? ok(b) : nie(Error("plik")), "image/jpeg", .9));
  }
  let okno = null, url = null;
  async function otworz(karta) {
    const st = window.Opowiesci.state(), kat = window.Opowiesci.catalog().find(s => s.id === st.story), k0 = kat?.steps[st.idx]; if (!k0) return; const k = { title: T(k0.title) }; kat.title = T(kat.title);
    const link = adres(st.story, st.idx), im = karta.querySelector(".op-foto img"), fig = im?.closest("figure")?.querySelector("figcaption a,.op-fk"), tekst = karta.querySelector(".op-t")?.textContent.trim() || "", podpis = fig?.textContent.trim() || "";
    if (!document.getElementById("udStyl")) document.head.append(Object.assign(document.createElement("style"), { id: "udStyl", textContent: css }));
    if (!okno) { okno = document.createElement("dialog"); okno.className = "ud"; okno.setAttribute("aria-labelledby", "udT"); document.body.append(okno); okno.addEventListener("click", e => { if (e.target === okno || e.target.closest("[data-ud=x]")) okno.close(); }); okno.addEventListener("close", () => { if (url) URL.revokeObjectURL(url); url = null; }); }
    window.Opowiesci.graj(false); window.Track?.("opowiesc_udostepnij", { id: st.story, krok: st.idx + 1 });
    const zrodlo = [...document.querySelectorAll(".maplibregl-ctrl-attrib-inner")].map(e => e.textContent.trim()).find(Boolean) || "© OpenStreetMap", znak = (document.querySelector(".plots-podklad-znak:not([hidden])")?.getAttribute("aria-label") || "").replace(/^Podkład( mapy)?: /, "").replace(/\. .*$/, "");
    okno.innerHTML = `<h2 id="udT">Udostępnij „${esc(k.title)}”</h2><div class="ud-o" role="status">Robię obraz z mapą…</div><div class="ud-g"><button type="button" class="gl" data-ud="wyslij" disabled>Wyślij</button><button type="button" data-ud="link">Skopiuj link</button><a data-ud="pobierz" aria-disabled="true">Pobierz obraz</a><a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}" target="_blank" rel="noopener">Facebook</a><button type="button" data-ud="x">Zamknij</button></div>`;
    const q = s => okno.querySelector(s), kopiuj = async () => { try { await navigator.clipboard.writeText(link); app.toast("Link skopiowany"); } catch { prompt("Skopiuj link", link); } }; q("[data-ud=link]").onclick = kopiuj; okno.showModal();
    let plik = null; try { const b = await rysuj({ karta, foto: podpis && im ? im.getAttribute("src") : "", podpis, tytul: k.title, opowiesc: kat.title, tekst, kolor: getComputedStyle(karta).getPropertyValue("--op-c").trim() || "#306078", mapa: `${T("Mapa")}: ${[znak, zrodlo].filter(Boolean).join(", ")}` }); plik = new File([b], `${st.story}-${st.idx + 1}.jpg`, { type: "image/jpeg" }); } catch { /* bez obrazu zostaje link */ }
    if (!okno.open) return; if (plik) { url = URL.createObjectURL(plik); q(".ud-o").innerHTML = `<img src="${url}" alt="${esc(k.title)}: podgląd obrazu">`; const a = q("[data-ud=pobierz]"); a.href = url; a.download = plik.name; a.removeAttribute("aria-disabled"); } else { q(".ud-o").textContent = "Obrazu nie udało się zrobić. Link działa."; q("[data-ud=pobierz]").remove(); }
    const w = q("[data-ud=wyslij]"), d = { title: `${kat.title}: ${k.title}`, url: link }, zPlikiem = plik && navigator.canShare?.({ files: [plik] }); if (!navigator.share) { w.remove(); q("[data-ud=link]").classList.add("gl"); return; }
    w.disabled = false; w.onclick = () => navigator.share(zPlikiem ? { ...d, text: `${d.title}\n${link}`, url: undefined, files: [plik] } : d).then(() => okno.close()).catch(e => { if (e?.name !== "AbortError") kopiuj(); });
  }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-op-udostepnij]"); if (b) { e.stopPropagation(); otworz(b.closest(".op-card")); } });
  return { guzik, adres, otworz };
})();
