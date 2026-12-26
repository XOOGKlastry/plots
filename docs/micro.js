/* Mikroruch interfejsu, wspólny dla całej aplikacji (style w micro.css):
   1. pigułka zakładek: przednia krawędź rusza pierwsza, tylna ją dogania,
   2. przełącznik: gałka rozciąga się w drodze i ląduje okrągła (tylko CSS),
   3. magnetyczny przycisk: lekko pochyla się ku kursorowi, ikona trochę dalej,
   4. szkielet: „Wczytuję…” zamienia się w szkielet, a jego połysk odsłania gotową treść,
   5. panel rośnie z przycisku, który go otworzył,
   6. wyszukiwarka rozwija się z ikony lupy,
   7. dymek przechyla się zależnie od prędkości przeciągania,
   8. przycisk zamienia się w pasek postępu (raport PDF).
   Ruch idzie po transform/opacity, więc liczy go karta graficzna i praca mapy go nie przycina.
   Wszystko wyłącza przełącznik „Animacje” (body.no-anim). */
(function (root) {
  "use strict";

  /* ---------- czysta matematyka (testy w tests/micro.test.cjs) ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const N = 18;
  const lead = t => 1 - Math.pow(1 - clamp(t / .62, 0, 1), 3);              // przód: szybki start
  const trail = t => { const u = clamp((t - .14) / .86, 0, 1); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }; // tył: dogania
  /* Krawędzie pigułki w czasie: a0,a1 = stara pigułka; b0,b1 = nowa. Zwraca [[lewa, prawa], …]. */
  function edges(a0, a1, b0, b1, n = N) {
    const fwd = b0 + b1 >= a0 + a1, out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, l = lead(t), r = trail(t);
      out.push([a0 + (b0 - a0) * (fwd ? r : l), a1 + (b1 - a1) * (fwd ? l : r)]);
    }
    return out;
  }
  /* Jeden krok sprężyny (stały krok wewnętrzny, żeby długa klatka jej nie rozhuśtała). */
  function spring(s, target, dt, k, c) {
    for (let left = Math.min(dt, .064); left > 0; left -= .008) { const h = Math.min(.008, left); s.v += (k * (target - s.x) - c * s.v) * h; s.x += s.v * h; }
    return s;
  }
  const tiltFor = (v, max = 16) => clamp(v * 13, -max, max); // v w px/ms, wynik w stopniach
  const api = { edges, spring, tiltFor };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  if (root.Micro) return; root.Micro = api;

  const doc = document;
  const on = () => { if (root.Motion) return root.Motion.on(); try { return localStorage.getItem("plots.anim") !== "0"; } catch { return true; } };
  let press = { x: 0, y: 0, t: -1e9 }, bub = null;

  /* ---------- jedna pętla dla wszystkich sprężyn; stoi, gdy nic się nie rusza ---------- */
  const loops = new Set(); let raf = 0, last = 0;
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    loops.forEach(fn => { if (fn(dt, now) === false) loops.delete(fn); });
    raf = loops.size ? requestAnimationFrame(tick) : 0;
  }
  function run(fn) { loops.add(fn); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* ---------- 1. pigułka zakładek ---------- */
  const active = b => b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true" || /^(true|page)$/.test(b.getAttribute("aria-current") || "");
  const isTab = b => b.hasAttribute("aria-pressed") || b.hasAttribute("aria-selected") || b.hasAttribute("aria-current") || b.parentElement?.id === "dataCategories";
  const kids = g => [...g.children].filter(x => x.tagName === "BUTTON");
  const solid = c => c && c !== "transparent" && !/,\s*0\)$|\/\s*0\)$/.test(c);
  const sel = e => e.tagName.toLowerCase() + [...e.classList].filter(c => !/^(mi-|on$|open$)/.test(c)).map(c => "." + CSS.escape(c)).join("");
  let glideRun = 0;
  function box(b, g) {
    const r = b.getBoundingClientRect(), p = g.getBoundingClientRect(), z = p.width / (g.offsetWidth || 1) || 1; // z: powiększenie interfejsu (dostępność)
    return { x: (r.left - p.left) / z - g.clientLeft + g.scrollLeft, y: (r.top - p.top) / z - g.clientTop + g.scrollTop, w: r.width / z, h: r.height / z };
  }
  function onTab(e) {
    const b = e.target.closest?.("button"); if (!b || !isTab(b) || b.disabled || !on()) return;
    const g = b.parentElement, all = kids(g), now = all.filter(active);
    if (all.length < 2 || now.length !== 1 || now[0] === b) return;
    // wiele grup rysuje się po kliknięciu od nowa, więc szukam potem tej samej grupy po id albo po miejscu w rodzicu
    const i = all.indexOf(b), j = all.indexOf(now[0]), from = box(now[0], g), host = g.parentElement?.closest("[id]"), key = sel(g);
    const idx = host && !g.id ? [...host.querySelectorAll(key)].indexOf(g) : -1, id = ++glideRun, t0 = performance.now();
    const find = () => g.isConnected ? g : g.id ? doc.getElementById(g.id) : idx >= 0 ? doc.getElementById(host.id)?.querySelectorAll(key)[idx] : null;
    const look = t => {
      if (id !== glideRun || t - t0 > 1200) return;
      const G = find(), K = G && kids(G), B = K?.[i];
      if (B && active(B) && K.length === all.length && K.filter(active).length === 1) return glide(G, K[j], B, from);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }
  function glide(g, old, b, from) {
    old?.classList.add("mi-snap"); b.classList.add("mi-snap");
    const cs = getComputedStyle(b), bg = cs.backgroundColor, shadow = cs.boxShadow !== "none", r = cs.borderTopLeftRadius, to = box(b, g);
    const X = Math.abs(from.y - to.y) < 3 && Math.abs(from.h - to.h) < 3, tall = Math.abs(from.x - to.x) < 3 && Math.abs(from.w - to.w) < 3;
    const free = () => { old?.classList.remove("mi-snap"); b.classList.remove("mi-snap"); };
    if (!solid(bg) || !to.w || (!X && !tall)) return free();
    const E = X ? edges(from.x, from.x + from.w, to.x, to.x + to.w) : edges(from.y, from.y + from.h, to.y, to.y + to.h);
    // dwie zaokrąglone końcówki i prostokąt między nimi rozciągany skalą: rogi się nie zniekształcają, a wszystko liczy karta graficzna
    const cap = Math.max(4, Math.min(X ? Math.min(from.w, to.w) : Math.min(from.h, to.h), Math.min(parseFloat(r) || 0, (X ? to.h : to.w) / 2) * 2 + 2));
    const pill = doc.createElement("i"); pill.className = "mi-pill" + (shadow ? " sh" : ""); pill.setAttribute("aria-hidden", "true");
    const part = (size, rad) => { const p = doc.createElement("b"); p.style.cssText = `background:${bg};border-radius:${rad};` + (X ? `width:${size}px;height:${to.h}px;top:${to.y}px` : `height:${size}px;width:${to.w}px;left:${to.x}px`); pill.append(p); return p; };
    const M = part(100, 0), A = part(cap, r), Z = part(cap, r), ax = X ? "X" : "Y";
    const fix = getComputedStyle(g).position === "static"; if (fix) g.style.position = "relative";
    g.classList.add("mi-glide"); b.classList.add("mi-land"); g.append(pill);
    const opt = { duration: 440, easing: "linear", fill: "both" };
    A.animate(E.map(([l]) => ({ transform: `translate${ax}(${l}px)` })), opt);
    M.animate(E.map(([l, q]) => ({ transform: `translate${ax}(${l + cap / 2}px) scale${ax}(${Math.max(0, q - l - cap) / 100})` })), opt);
    const an = Z.animate(E.map(([, q]) => ({ transform: `translate${ax}(${q - cap}px)` })), opt);
    let over = false;
    const end = () => {
      if (over) return; over = true; b.classList.remove("mi-land"); pill.remove();
      if (!g.querySelector(":scope > .mi-pill")) { g.classList.remove("mi-glide"); if (fix) g.style.position = ""; }
      requestAnimationFrame(() => requestAnimationFrame(free));
    };
    an.onfinish = end; setTimeout(end, 700);
  }
  doc.addEventListener("click", onTab, true);

  /* ---------- 3. magnetyczny przycisk (tylko mysz) ---------- */
  const NOMAG = ".maplibregl-ctrl,#sugg,.gallery,ol,ul,table,.gs-photo,.photo-nav,.mi-no";
  const mags = new WeakMap(); let mag = null;
  function magFor(b) {
    let m = mags.get(b); if (m) return m;
    m = { b, X: { x: 0, v: 0 }, Y: { x: 0, v: 0 }, tx: 0, ty: 0, kids: [] }; mags.set(b, m);
    m.step = dt => {
      spring(m.X, m.tx, dt, 260, 24); spring(m.Y, m.ty, dt, 260, 24);
      const still = Math.abs(m.X.x - m.tx) + Math.abs(m.Y.x - m.ty) < .05 && Math.abs(m.X.v) + Math.abs(m.Y.v) < 1;
      if (!b.isConnected || (still && !m.tx && !m.ty)) { m.X.x = m.Y.x = m.X.v = m.Y.v = 0; b.style.translate = ""; m.kids.forEach(k => { k.style.translate = ""; }); return false; }
      b.style.translate = `${m.X.x.toFixed(2)}px ${m.Y.x.toFixed(2)}px`;
      const inner = `${(m.X.x * .55).toFixed(2)}px ${(m.Y.x * .55).toFixed(2)}px`; m.kids.forEach(k => { k.style.translate = inner; });
      return !still;
    };
    return m;
  }
  function leave() { if (!mag) return; mag.tx = mag.ty = 0; run(mag.step); mag = null; }
  doc.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const b = e.target.closest?.("button,a.primary,a.more"); if (mag && b === mag.b) return; leave();
    if (!b || b.disabled || isTab(b) || b.closest(NOMAG) || !on()) return;
    const r = b.getBoundingClientRect(); if (r.width > 380 || r.height > 84 || r.width < 20) return;
    mag = magFor(b); mag.r = { x: r.left - mag.X.x + r.width / 2, y: r.top - mag.Y.x + r.height / 2, w: r.width / 2, h: r.height / 2 };
    mag.max = r.width > 200 ? 3 : 5; mag.kids = [...b.children].filter(k => k.offsetWidth === undefined || k.offsetWidth < r.width * .9);
  }, { passive: true });
  doc.addEventListener("pointermove", e => {
    if (mag && e.pointerType === "mouse") { const r = mag.r; mag.tx = clamp((e.clientX - r.x) / r.w, -1, 1) * mag.max; mag.ty = clamp((e.clientY - r.y) / r.h, -1, 1) * Math.min(4, mag.max); run(mag.step); }
    swing(e);
  }, { passive: true });
  doc.documentElement.addEventListener("pointerleave", leave);
  addEventListener("scroll", leave, { capture: true, passive: true });

  /* ---------- 7. przechył od prędkości: dymek na mapie Polski, dymek opowieści i dymek suwaka ---------- */
  const tips = doc.getElementsByClassName("stats-popup"), opTip = doc.getElementsByClassName("op-tip"), mapBox = doc.getElementById("map") || doc.body;
  const sw = { x: 0, v: 0, vel: 0, at: 0, px: 0, set: null };
  const swingStep = (dt, now) => {
    if (now - sw.at > 40) sw.vel *= Math.pow(.02, dt * 6);
    spring(sw, -tiltFor(sw.vel), dt, 190, 13);
    const rest = Math.abs(sw.x) < .06 && Math.abs(sw.v) < .6 && Math.abs(sw.vel) < .01; if (rest) sw.x = sw.v = sw.vel = 0;
    sw.set?.(sw.x); return !rest;
  };
  function feed(x, set) {
    const now = performance.now(), dt = now - sw.at; if (dt < 4) return;
    if (dt < 120) sw.vel += ((x - sw.px) / dt - sw.vel) * .35;
    sw.px = x; sw.at = now; sw.set = set; run(swingStep);
  }
  function swing(e) {
    if (bub?.on) return;
    const p = tips[0], o = !p && opTip[0] && !opTip[0].hidden ? opTip[0] : null; if ((!p && !o) || !on()) return;
    // MapLibre tworzy dymek od nowa przy każdym ruchu myszy, więc kąt trzyma kontener mapy, a nie sam dymek
    feed(e.clientX, p ? a => mapBox.style.setProperty("--tilt", (/anchor-top/.test(tips[0]?.className) ? -a : a).toFixed(2) + "deg") : a => { o.style.rotate = a.toFixed(2) + "deg"; });
  }
  /* Dymek nad suwakiem: pokazuje wartość, jedzie za palcem i buja się jak na sznurku. */
  function label(i) {
    const out = i.id && doc.querySelector(`output[for="${CSS.escape(i.id)}"]`); if (out) return out.textContent;
    for (let p = i.parentElement, n = 0; p && n < 4; p = p.parentElement, n++) { const y = p.querySelector(".tl-ylab,#statsTimeYear,[data-md-y],output"); if (y?.textContent.trim()) return y.textContent; }
    return i.getAttribute("aria-valuetext") || i.value + (i.max === "100" ? " %" : "");
  }
  function bubble(i) {
    if (!on()) return;
    if (!bub) { const el = doc.createElement("div"); el.className = "mi-bub"; el.setAttribute("aria-hidden", "true"); el.innerHTML = "<b></b>"; bub = { el, b: el.firstChild }; }
    (i.closest("dialog") || doc.body).append(bub.el); bub.on = true; bub.i = i; bub.r = i.getBoundingClientRect();
    bub.el.style.transform = "none"; const z = bub.el.getBoundingClientRect(); bub.ox = z.left; bub.oy = z.top; // okno z transform przesuwa punkt zerowy
    place(); bub.b.getBoundingClientRect(); bub.el.classList.add("on");
  }
  function place() {
    const i = bub.i, a = +i.min || 0, z = +(i.max || 100), k = z > a ? (i.value - a) / (z - a) : 0, r = bub.r, x = r.left + 8 + k * (r.width - 16);
    bub.el.style.transform = `translate3d(${(x - bub.ox).toFixed(1)}px,${(r.top + r.height / 2 - 18 - bub.oy).toFixed(1)}px,0)`;
    const t = label(i); if (bub.b.textContent !== t) bub.b.textContent = t;
    return x;
  }
  doc.addEventListener("pointerdown", e => {
    press = { x: e.clientX, y: e.clientY, t: performance.now() };
    const i = e.target.closest?.("input[type=range]"); if (i && !i.disabled) bubble(i);
  }, { capture: true, passive: true });
  doc.addEventListener("input", e => { if (bub?.on && e.target === bub.i) requestAnimationFrame(() => { if (bub.on) feed(place(), a => { bub.b.style.rotate = a.toFixed(2) + "deg"; }); }); });
  const drop = () => { if (bub?.on) { bub.on = false; bub.el.classList.remove("on"); } };
  ["pointerup", "pointercancel", "blur"].forEach(t => addEventListener(t, drop, { passive: true }));

  /* ---------- 5. panel rośnie z klikniętego przycisku, 6. wyszukiwarka rozwija się z lupy ---------- */
  doc.addEventListener("click", e => { // Enter i spacja: punktem wyjścia jest środek przycisku
    const b = e.detail === 0 && e.isTrusted && e.target.closest?.("button,a,summary"); if (!b) return;
    const r = b.getBoundingClientRect(); press = { x: r.left + r.width / 2, y: r.top + r.height / 2, t: performance.now() };
  }, true);
  api.from = (x, y) => { press = { x, y, t: performance.now() }; }; // mapapolski: klik w zakładkę paska leży poza ramką aplikacji
  const PANELS = "#layerPanel,#statsPanel,#urzPanel,#distancePanel,dialog";
  function origin(p) {
    if (performance.now() - press.t > 1500) { p.style.transformOrigin = ""; return; }
    let x = 0, y = 0; // offset nie widzi skali w trakcie animacji, a getBoundingClientRect tak
    if (p.tagName === "DIALOG") { x = (innerWidth - p.offsetWidth) / 2; y = (innerHeight - p.offsetHeight) / 2; }
    else for (let n = p; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    p.style.transformOrigin = `${Math.round(press.x - x)}px ${Math.round(press.y - y)}px`;
  }
  const FIELD = ".filter-input,.dtbl-q,.dv-search,.ind-search,.ios-search";
  function unroll(f, delay = 90) {
    const w = f.offsetWidth, h = f.offsetHeight, ic = f.querySelector("svg"), inp = f.querySelector("input"); if (!ic || !inp || w < 90 || f.contains(doc.activeElement)) return;
    const cs = getComputedStyle(f), iw = parseFloat(getComputedStyle(ic).width) || 18, side = Math.round((w - h) / 2), o = { duration: 520, delay, easing: "cubic-bezier(.3,1,.3,1)", fill: "backwards" };
    f.animate([{ clipPath: `inset(0 ${side}px round ${h / 2}px)` }, { clipPath: `inset(0 0 round ${cs.borderTopLeftRadius})` }], o);
    ic.animate([{ translate: `${Math.round(w / 2 - iw / 2 - (parseFloat(cs.paddingLeft) || 0))}px 0` }, { translate: "0 0" }], o);
    inp.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], o);
  }
  function opened(p) {
    if (p.matches(PANELS)) origin(p);
    const f = [...p.querySelectorAll(FIELD)].find(x => x.offsetWidth); if (f) unroll(f);
  }

  /* ---------- 4. szkielet i jego połysk, który odsłania treść ---------- */
  const WAIT = /^\s*(Wczytuję|Sprawdzam|Pobieram|Ładuję|Loading|Checking|Fetching)(\s|…)/;
  function skeleton(p) {
    if (p.classList.contains("sk") || p.childElementCount || !WAIT.test(p.textContent)) return;
    const t = p.textContent; p.classList.add("sk"); p.setAttribute("role", "status");
    p.innerHTML = `<span class="sk-t"></span><i style="width:46%"></i><i></i><i style="width:88%"></i><i class="big"></i>`; p.firstChild.textContent = t;
    p._born = performance.now();
    requestAnimationFrame(() => { if (p.isConnected) p._top = p.getBoundingClientRect().top - p.parentElement.getBoundingClientRect().top; });
  }
  const backdrop = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (solid(c)) return c.replace(/rgba\(([^,]+,[^,]+,[^,]+),[^)]+\)/, "rgb($1)"); } return "#fff"; };
  function handoff(host, p) {
    if (!(performance.now() - p._born > 160) || !host.isConnected || !host.childElementCount || host.querySelector(":scope > .sk, :scope > .sk-out")) return;
    const top = Math.max(0, p._top || 0), r = host.getBoundingClientRect(), h = Math.min(r.height - top, innerHeight * 1.1);
    if (h < 24 || r.width < 60 || r.bottom < 0 || r.top > innerHeight) return;
    const fix = getComputedStyle(host).position === "static"; if (fix) host.style.position = "relative";
    const c = doc.createElement("div"); c.className = "sk-out"; c.setAttribute("aria-hidden", "true"); c.style.cssText = `top:${top}px;height:${h}px`;
    c.innerHTML = `<div class="sk-w"><div class="sk-n"></div></div><div class="sk-b"></div>`;
    const n = c.querySelector(".sk-n"); n.style.background = backdrop(host); p.removeAttribute("role"); p.firstChild.remove(); p.classList.add("still"); n.append(p);
    host.append(c); const o = { duration: 620, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" };
    c.firstChild.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], o);
    n.animate([{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }], o);
    const end = () => { c.remove(); if (fix) host.style.position = ""; };
    c.lastChild.animate([{ transform: "translateX(-60px)" }, { transform: `translateX(${Math.round(r.width) - 60}px)` }], o).onfinish = end; setTimeout(end, 900);
  }

  /* Jeden obserwator na całą stronę: otwarcia paneli oraz wstawiane i usuwane komunikaty „Wczytuję…”. */
  new MutationObserver(list => {
    if (!on()) return;
    for (const m of list) {
      const t = m.target;
      if (m.type === "attributes") {
        if (m.attributeName === "open" ? t.tagName === "DIALOG" && t.open : m.oldValue !== null && !t.hidden && t.matches(PANELS + ",#statsPicker,.dpick")) opened(t);
        continue;
      }
      for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches("p.muted")) skeleton(n); else if (n.firstElementChild) n.querySelectorAll("p.muted").forEach(skeleton); }
      for (const n of m.removedNodes) if (n.nodeType === 1 && n._born && !n.isConnected && !n.classList.contains("still")) handoff(t, n);
    }
  }).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open"], attributeOldValue: true });

  // panel schowany na komputerze: z wyszukiwarki zostaje lupa, klik rozwija pole i ustawia kursor
  const S = doc.getElementById("search"), q = doc.getElementById("q");
  if (S && q) S.addEventListener("click", e => { if (!e.target.closest("button,li,input")) q.focus(); });
})(typeof globalThis !== "undefined" ? globalThis : this);
