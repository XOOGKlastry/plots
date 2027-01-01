/* Wersja angielska. Teksty w kodzie zostają po polsku, a ten moduł podmienia je na stronie: gotowy napis albo wzór z wstawkami ze słownika data/en/*.json.
   Słownik wczytuje się tylko po wybraniu angielskiego (przycisk EN w nagłówku albo ?lang=en). Treść opowieści ma osobne pliki data/en/o/<id>.json.
   Klucze: odstępy pojedyncze; {} to wstawka z kodu, # to liczba. W tłumaczeniu {1}, {2}… wskazują kolejne wstawki, więc szyk może być inny.
   Zmiana języka przeładowuje stronę, więc żaden moduł nie musi o tym wiedzieć. Tekst rysowany na płótnie i podpisy na mapie tłumaczą się wprost: Jezyk.czysty("…"). */
globalThis.Jezyk = (() => {
  "use strict";
  const WER = "63ad1b48", KEY = "mp.jezyk", LICZ = /(?<![\p{L}\d.,])(?:\d{1,3}(?: \d{3})+(?!\d| \d\d?(?!\d))|\d+)(?:,\d+)?(?![\d,])/gu, LIN = /^(B|I|EM|STRONG|U|SUP|SUB|BR)$/, ATR = ["aria-label", "title", "placeholder", "alt", "data-label"];
  const norm = s => s.replace(/\u00ad/g, "").replace(/[\s\u00a0\u202f\u2009]+/g, " ").trim(), re = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /* 1 234,5 → 1,234.5; po przecinku tysięcy stoi niewidoczny znak ZN, żeby ten sam napis przetłumaczony drugi raz nie zmienił się w ułamek */
  const ZN = "\u2060", liczba = s => { const [a, b] = s.split(","); return a.replace(/ /g, "," + ZN) + (b ? "." + b : ""); }, liczby = s => s.replace(LICZ, liczba).replace(/(\d) r\.$/, "$1");
  const D = new Map(), IX = new Map(), pam = new Map(); let brak = null; const wyn = new Set();
  function dodaj(o) { pam.clear(); for (const k in o) { o[k] = o[k].replace(/(\d),(?=\d{3}(?!\d))/g, "$1," + ZN); D.set(k, o[k]); if (k.includes("{}")) { const w = (k.replace(/<[^>]+>/g, " ").split("{}").join(" ").match(/\p{L}{2,}/gu) || []).sort((a, b) => b.length - a.length)[0]; if (!w) continue; const q = { k, e: o[k], n: k.replace(/\{\}/g, "").length }; if (IX.has(w)) IX.get(w).push(q); else IX.set(w, [q]); } } }
  const wzor = q => q.r ||= new RegExp("^" + q.k.split("{}").map((c, i, A) => re(c).replace(/^ /, i ? " ?" : " ").replace(/ $/, i < A.length - 1 ? " ?" : " ")).join("(.*?)") + "$", "u");
  const wstaw = (e, W) => { let i = 0; return e.replace(/\{(\d*)\}|#/g, (m, n) => W[n ? n - 1 : i++] ?? ""); };
  const ZDANIA = /\p{L}{2}[.!?…] +\p{Lu}/u; // wstawka z kilku nieprzetłumaczonych zdań to nie wstawka: lepiej zostawić całość po polsku
  const OGON = /^(z|ze|na|w|we|do|od|po|za|przy|nad|pod|dla|bez|przez|o|i|oraz|się|jest|są|był|była|było|który|która|które) \S/u; // „Rok {}” nie pasuje do „Rok po polsku”: zostałaby połowa zdania
  /* zwraca angielski tekst albo null, gdy nie ma czego zmieniać */
  function t(s, g = 0) {
    const n = norm(String(s)); if (!n) return null; if (pam.has(n)) return pam.get(n); let w = D.get(n) ?? null;
    if (w === null && /\d/.test(n)) { const L = [], k = n.replace(LICZ, m => (L.push(liczba(m)), "#")); if (L.length && D.has(k)) w = wstaw(D.get(k), L); }
    /* „Stacja w innej wsi · 1/10”: gotowy tytuł przed kropką jest pewniejszy niż ogólny wzór „Stacja {}”, który zostawiłby połowę po polsku */
    if (w === null && g < 4 && n.includes(" · ")) { const C = n.split(" · "); if (C.some(c => D.has(c))) w = C.map(c => t(c, g + 1) ?? liczby(c)).join(" · "); }
    if (w === null && /\p{L}/u.test(n) && g < 4) {
      const K = []; for (const x of new Set(n.match(/\p{L}{2,}/gu) || [])) for (const q of IX.get(x) || []) K.push(q); K.sort((a, b) => b.n - a.n);
      for (const q of K) { const m = wzor(q).exec(n); if (m && !m.slice(1).some(c => (ZDANIA.test(c) || OGON.test(c)) && t(c, g + 1) === null)) { w = wstaw(q.e, m.slice(1).map(c => c ? t(c, g + 1) ?? liczby(c) : "")).replace(/ {2,}/g, " ").trim(); break; } }
      /* „Berta”, nadajnik.: sama kropka na końcu, cudzysłów z początku należy do hasła */
      if (w === null && /^„/.test(n)) { const m = /^([\s\S]*[^.])([.:,;])$/u.exec(n); if (m && D.has(m[1])) w = D.get(m[1]) + m[2]; }
      if (w === null) { const m = /^([\s·•:;,.()„"–›→←+*|/-]*)([\s\S]*?)([\s·•:;,.()”"–›→←…|/-]*)$/u.exec(n); if (m && m[2] && m[2] !== n) { const c = t(m[2], g + 1); if (c !== null) w = m[1].replace("„", "“") + c + m[3]; } }
      if (w === null) for (const z of [" · ", " | ", "; ", " → ", ": ", ", "]) if (n.includes(z)) { const C = n.split(z), T = C.map(c => t(c, g + 1)); if (T.some(c => c !== null) && (z !== ", " || T.every((c, i) => c !== null || !/\p{L}/u.test(C[i]) || /^\p{Lu}/u.test(C[i])))) { w = T.map((c, i) => c ?? liczby(C[i])).join(z); break; } }
    }
    if (w === null) { if (brak && !g && !wyn.has(n) && /\p{L}{2}/u.test(n)) brak.set(n, (brak.get(n) || 0) + 1); const l = liczby(n); if (l !== n) w = l; }
    if (pam.size > 20000) pam.clear(); pam.set(n, w); if (brak && w) wyn.add(norm(w)); return w;
  }
  if (typeof document === "undefined") { module.exports = { t, dodaj, liczby, norm, ZN }; return null; }

  const baza = new URL("data/en/", document.currentScript.src); let j = "pl"; try { j = localStorage.getItem(KEY) === "en" ? "en" : "pl"; } catch { /* bez pamięci wystarczy adres */ }
  const u = new URL(location.href), p = u.searchParams.get("lang"); if (p === "en" || p === "pl") j = p; const en = j === "en", zapisz = v => { try { localStorage.setItem(KEY, v); } catch { /* jw. */ } }; if (p) zapisz(j);
  if (en ? p !== "en" : p) { if (en) u.searchParams.set("lang", "en"); else u.searchParams.delete("lang"); history.replaceState(history.state, "", u); }
  function zmien(v) { zapisz(v); const a = new URL(location.href); if (v === "en") a.searchParams.set("lang", "en"); else a.searchParams.delete("lang"); a.href === location.href ? location.reload() : location.replace(a); }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-jezyk]"); if (b) { e.preventDefault(); zmien(en ? "pl" : "en"); } });
  const przyciski = () => document.querySelectorAll("[data-jezyk]").forEach(b => { const v = en ? "pl" : "en"; b.dataset.jezyk = v; b.textContent = v.toUpperCase(); b.lang = v; b.setAttribute("aria-label", en ? "Wersja polska" : "English version"); b.title = en ? "Polski" : "English"; });
  if (!en) { document.addEventListener("DOMContentLoaded", przyciski); return { en, t: s => s, czysty: s => s, opowiesc: async () => {}, zmien, przyciski, szukaj: s => s }; }

  /* ---------- angielski ---------- */
  document.documentElement.lang = "en"; const st = document.createElement("style"); st.textContent = "html.en-czeka body{visibility:hidden}"; document.head.append(st); document.documentElement.classList.add("en-czeka"); if (u.searchParams.has("braki")) brak = new Map();
  let zrob = new WeakMap(); const POMIN = "script,style,textarea,code,pre,[translate=no],[data-jezyk]";
  function tekst(n) { const v = n.data; if (zrob.get(n) === v || !/[\p{L}\d]/u.test(v)) return; const w = t(v); if (w === null) return zrob.set(n, v); const r = /^\s*/.exec(v)[0] + w + (/\S(\s*)$/.exec(v)?.[1] || ""); zrob.set(n, r); if (r !== v) n.data = r; }
  function atrybut(e, a) { const v = e.getAttribute(a); if (!v || (e.tagName === "TEXTAREA" ? e.parentElement : e)?.closest(POMIN)) return; const w = t(v); if (w !== null && w !== v) e.setAttribute(a, w); }
  /* akapit z pogrubieniami tłumaczy się w całości, bo szyk zdania jest inny */
  function calosc(e) { const C = e.children; if (!C.length || C.length > 40) return false; for (const c of C) if (!LIN.test(c.tagName) || c.attributes.length || c.children.length) return false; const h = norm(e.innerHTML.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")); if (!/<\/|<br/.test(h)) return false; const w = D.has(h) ? D.get(h) : h.length < 1500 ? t(h, 1) : null; if (w === null || w === h || (!D.has(h) && w === liczby(h)) || (!D.has(h) && /[ąćęłńóśźż]/.test(w) && w.length > h.length * .98)) return false; e.innerHTML = w.replace(/&(?!\w+;)/g, "&amp;"); for (const x of e.childNodes) if (x.nodeType === 3) zrob.set(x, x.data); return true; }
  function element(e) { if (e.matches(POMIN)) { if (e.tagName === "TEXTAREA") atrybut(e, "placeholder"); return; } for (const a of ATR) if (e.hasAttribute(a)) atrybut(e, a); if (e.firstElementChild && calosc(e)) return; for (const c of [...e.childNodes]) if (c.nodeType === 3) tekst(c); else if (c.nodeType === 1) element(c); }
  const wezel = n => { if (n.nodeType === 3) { const r = n.parentElement; if (r && !r.closest(POMIN)) { if (LIN.test(r.tagName) || r.firstElementChild) { if (r.firstElementChild && calosc(r)) return; } tekst(n); } } else if (n.nodeType === 1 && !n.closest(POMIN)) element(n); };
  const ob = new MutationObserver(R => { const byly = new Set(); for (const m of R) { if (m.type === "characterData") wezel(m.target); else if (m.type === "attributes") atrybut(m.target, m.attributeName); else for (const n of m.addedNodes) if (n.isConnected && !byly.has(n)) { byly.add(n); wezel(n); } } });
  const plik = (f, n = 0) => fetch(new URL(f + "?v=" + WER, baza)).then(r => { if (r.ok) return r.json(); if (r.status < 500) return {}; throw Error(r.status); }).catch(() => n < 2 ? new Promise(r => setTimeout(r, 600 * (n + 1))).then(() => plik(f, n + 1)) : {}), pokaz = () => document.documentElement.classList.remove("en-czeka"), zegar = setTimeout(pokaz, 5000);
  const gotowe = Promise.all([plik("ui.json"), plik("dane.json")]).then(L => { L.forEach(dodaj); const start = () => { przyciski(); element(document.documentElement); ob.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR }); clearTimeout(zegar); pokaz(); }; document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start(); });
  for (const f of ["alert", "confirm", "prompt"]) { const s = window[f].bind(window); window[f] = (m, ...r) => s(t(m ?? "") ?? m, ...r); }
  /* napisy animacji i kart są wspólne dla wszystkich opowieści; nazwa pliku bez podkreślenia na początku, bo takich GitHub Pages nie publikuje */
  let wspolne; const opow = new Map(), opowiesc = id => { if (!opow.has(id)) opow.set(id, gotowe.then(() => Promise.all([wspolne ||= plik("o/animacje.json").then(dodaj), plik(`o/${id}.json`).then(dodaj)]))); return opow.get(id); };
  /* ciekawostki gmin są w osobnych plikach, po jednym na powiat; dochodzą po wyborze gminy i tłumaczą to, co już widać */
  const fakty = new Map(), odswiez = () => { zrob = new WeakMap(); element(document.body); };
  document.addEventListener("plots:gmina", e => { const k = String(e.detail?.id || "").slice(0, 4); if (!/^\d{4}$/.test(k) || fakty.has(k)) return; fakty.set(k, gotowe.then(() => plik(`f/${k}.json`)).then(o => { if (Object.keys(o).length) { dodaj(o); odswiez(); } })); });
  /* szukaj: polski tekst z dopisanym angielskim, dla wyszukiwarek w panelach */
  return { en, t: s => t(s) ?? s, czysty: s => (t(s) ?? String(s)).replaceAll(ZN, ""), opowiesc, zmien, przyciski, gotowe, szukaj: s => { const w = t(s); return w ? `${s} ${w}` : s; }, braki: () => brak && [...brak].sort((a, b) => b[1] - a[1]) };
})();
