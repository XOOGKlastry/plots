/* More about the gmina population: GUS projection to 2060 (powiat level), commuting to work (NSP 2021 flow matrix, with arrows on
   the map), registered migration over the years and NSP 2021 details (education, households, families, dwellings, work).
   Data: data/pirhist/<teryt>.json, data/prognoza/<woj>.json, data/dojazdy/<woj>.json, data/gminy-centra.json, data/nsp/<woj>.json. */
(function () {
  "use strict";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, d = 0) => Number(v).toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pp = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), d);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const cache = new Map();
  const json = url => { if (!cache.has(url)) cache.set(url, fetch(url).then(r => r.ok ? r.json() : null).catch(() => null)); return cache.get(url); };
  const section = (icon, title, body, note = "") => `<section class="metric-section profile-section">${title ? `<h2>${Icons.svg(icon)}${esc(title)}</h2>` : ""}${body}${note ? `<p class="profile-note">${note}</p>` : ""}</section>`;
  let names = null;
  async function nameOf(k) {
    if (!names) {
      const all = (await (window.PLOTS_GMINY?.all?.() || Promise.resolve([]))) || [], cnt = {};
      all.forEach(g => { cnt[g.n] = (cnt[g.n] || 0) + 1; });
      // Same name for a town and the rural gmina around it (Oleśnica, Oleśnica): add the type.
      names = new Map(all.map(g => [g.k, cnt[g.n] > 1 ? `${g.n} (${g.k[6] === "1" ? "miasto" : g.k[6] === "2" ? "gm. wiejska" : g.k[6] === "3" ? "gm. miejsko-wiejska" : "gmina"})` : g.n]));
    }
    return names.get(k) || k;
  }
  const seg = (attr, opts, on) => `<div class="stats-seg ext-seg" role="group">${opts.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${k === on}">${esc(l)}</button>`).join("")}</div>`;
  function line(vals, x0, opts = {}) {
    const pts = vals.map((v, i) => [i, v]).filter(p => Number.isFinite(p[1]));
    if (pts.length < 2) return "";
    const ref = opts.ref || [], all = [...pts.map(p => p[1]), ...ref.filter(Number.isFinite)], lo = Math.min(...all, opts.zero ? 0 : Infinity), hi = Math.max(...all, opts.zero ? 0 : -Infinity), pad = (hi - lo) * .1 || 1;
    const X = i => i / (vals.length - 1) * 100, Y = v => 100 - (v - lo + pad) / (hi - lo + 2 * pad) * 100;
    const path = arr => arr.map((v, i) => Number.isFinite(v) ? `${i && Number.isFinite(arr[i - 1]) ? "L" : "M"}${X(i).toFixed(2)},${Y(v).toFixed(2)}` : "").join("");
    const low = (() => { const m = Math.min(...pts.map(p => p[1])); return Y(m) > 70 && Math.max(...pts.map(p => p[1])) !== m; })();
    return `<div class="ext-line${low ? " mm-low" : ""}" data-line='${esc(JSON.stringify({ v: vals, x0, r: ref, u: opts.unit || "" }))}'><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${opts.zero && lo < 0 ? `<line x1="0" x2="100" y1="${Y(0)}" y2="${Y(0)}" stroke="#c7c7cc" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 3"/>` : ""}
      ${ref.length ? `<path d="${path(ref)}" fill="none" stroke="#8e8e93" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>` : ""}
      <path d="${path(vals)}" fill="none" stroke="${opts.color || "#306078"}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
      ${mm(pts, X, Y, opts.unit || "", x0)}<span class="ext-dot" hidden></span><span class="ext-tip" hidden></span><div class="ext-years"><span>${x0}</span><span>${x0 + vals.length - 1}</span></div></div>`;
  }
  /* Labels of the series minimum and maximum (with year), on top of the line, with a white halo. */
  function mm(pts, X, Y, u, x0) {
    const hi = pts.reduce((a, p) => p[1] > a[1] ? p : a), lo = pts.reduce((a, p) => p[1] < a[1] ? p : a);
    if (hi[1] === lo[1]) return "";
    const d = v => Math.abs(v) < 20 && v % 1 ? 1 : 0;
    const one = (p, up, t) => { const x = X(p[0]); return `<span class="ext-mm ${up ? "up" : "dn"}" style="left:${x.toFixed(1)}%;top:${Y(p[1]).toFixed(1)}%;--tx:${x < 22 ? "0" : x > 78 ? "-100%" : "-50%"}">${t} ${fmt(p[1], d(p[1]))}${esc(u)} (${x0 + p[0]})</span>`; };
    return one(hi, true, "max") + one(lo, false, "min");
  }
  function bindLines(root) {
    root.querySelectorAll(".ext-line[data-line]").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      const d = JSON.parse(el.dataset.line), svg = el.querySelector("svg"), dot = el.querySelector(".ext-dot"), tip = el.querySelector(".ext-tip");
      const all = [...d.v, ...d.r].filter(Number.isFinite), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * .1 || 1;
      const show = e => {
        const r = svg.getBoundingClientRect(), i = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (d.v.length - 1)), v = d.v[i];
        if (!Number.isFinite(v)) return;
        const x = i / (d.v.length - 1) * 100; dot.hidden = tip.hidden = false; dot.style.left = tip.style.left = x + "%";
        dot.style.top = (100 - (v - lo + pad) / (hi - lo + 2 * pad) * 100) + "%";
        tip.textContent = `${d.x0 + i}: ${fmt(v, Math.abs(v) < 20 && v % 1 ? 1 : 0)}${d.u}${d.r.length && Number.isFinite(d.r[i]) ? ` (Polska ${fmt(d.r[i], 1)})` : ""}`;
        tip.style.transform = `translateX(${x > 70 ? "-100%" : x < 30 ? "0" : "-50%"})`;
      };
      svg.onpointermove = show; svg.onpointerdown = show; svg.onpointerleave = () => { dot.hidden = tip.hidden = true; };
    });
  }

  /* ---------- Prognoza ludności (GUS, powiaty) ---------- */
  function medianAge(m, k) {
    const all = m.map((v, i) => v + k[i]), t = sum(all); let acc = 0;
    for (let i = 0; i < all.length; i++) { if (acc + all[i] >= t / 2) return i * 5 + (t / 2 - acc) / all[i] * 5; acc += all[i]; }
  }
  const share65 = p => (sum(p.m.slice(13)) + sum(p.k.slice(13))) / (sum(p.m) + sum(p.k)) * 100;
  function forecastPyr(P, y, ages) {
    const p = P.p[y], b = P.p["2023"], t = sum(p.m) + sum(p.k), tb = sum(b.m) + sum(b.k);
    const mx = Math.max(...p.m.map(v => v / t), ...p.k.map(v => v / t), ...b.m.map(v => v / tb), ...b.k.map(v => v / tb));
    const w = v => (v / mx * 100).toFixed(1) + "%";
    return ages.map((a, i) => ({ a, i })).reverse().map(({ a, i }) => `<div class="pyr-row ext-prow"><span class="pyr-bar m"><i class="base" style="width:${w(p.m[i] / t)}"></i><b class="ref" style="width:${w(b.m[i] / tb)}"></b></span><span class="pyr-age">${esc(a)}</span><span class="pyr-bar k"><i class="base" style="width:${w(p.k[i] / t)}"></i><b class="ref" style="width:${w(b.k[i] / tb)}"></b></span></div>`).join("");
  }
  function forecastInfo(D, P, y) {
    const p = P.p[y], b = P.p["2023"], i = D.lata.indexOf(+y), ch = (P.t[i] - P.t[0]) / P.t[0] * 100, chPl = (D.pl.t[i] - D.pl.t[0]) / D.pl.t[0] * 100;
    return `<p class="pyr-big"><b>${fmt(P.t[i])}</b> mieszkańców w ${y} r. <small>(${pp(ch)}% od 2023, Polska ${pp(chPl)}%)</small></p>
      <p>Osoby 65+: <b>${fmt(share65(p), 1)}%</b> <small class="muted">(2023: ${fmt(share65(b), 1)}%)</small> · mediana wieku <b>${fmt(medianAge(p.m, p.k), 1)}</b> lat <small class="muted">(2023: ${fmt(medianAge(b.m, b.k), 1)})</small></p>`;
  }
  async function forecast(g) {
    const D = await json(`data/prognoza/${g.k.slice(0, 2)}.json`);
    const P = D?.pow?.[g.k.slice(0, 4)];
    if (!P) return "";
    const years = Object.keys(P.p), ages = D.ages, last = P.t.length - 1;
    const ch40 = (P.t[D.lata.indexOf(2040)] - P.t[0]) / P.t[0] * 100, ch60 = (P.t[last] - P.t[0]) / P.t[0] * 100;
    const pl60 = (D.pl.t[last] - D.pl.t[0]) / D.pl.t[0] * 100;
    const city = /^\d{4}01$/.test(g.k.slice(0, 6)) && g.k[6] === "1" && +g.k.slice(2, 4) >= 61;
    const plNorm = D.pl.t.map(v => v / D.pl.t[0] * P.t[0]);
    return section("chart-line", `Prognoza ludności do 2060`, `<div class="pop-chart ext-fc" data-fc='${esc(JSON.stringify({ k: g.k.slice(0, 4) }))}'>
      <div class="pop-summary"><strong>${pp(ch60)}%</strong> <span>do 2060 r. (${fmt(P.t[0])} → ${fmt(P.t[last])})</span><span class="pop-peak">Do 2040 r.: ${pp(ch40)}%. Polska do 2060 r.: ${pp(pl60)}%.</span></div>
      ${line(P.t, D.lata[0], { ref: plNorm })}
      <p class="ext-legend"><span class="ext-sw"></span>${esc(P.n.replace(/^Powiat /i, "powiat "))}<span class="ext-sw dashed"></span>Polska w tej samej skali</p></div>`,
      `Prognoza GUS jest liczona dla ${city ? "miasta na prawach powiatu" : `całego powiatu (${esc(P.n)}), nie dla pojedynczych gmin`}. GUS, Prognoza ludności rezydującej na lata 2023–2060.`);
  }
  function bindForecast(root, g) {
    root.querySelectorAll(".ext-fc").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      el.addEventListener("click", async e => {
        const b = e.target.closest("[data-fy]"); if (!b) return;
        const D = await json(`data/prognoza/${g.k.slice(0, 2)}.json`), P = D.pow[g.k.slice(0, 4)];
        el.querySelectorAll("[data-fy]").forEach(x => x.setAttribute("aria-pressed", x === b));
        el.querySelector(".ext-fbars").innerHTML = forecastPyr(P, b.dataset.fy, D.ages);
        el.querySelector(".ext-finfo").innerHTML = forecastInfo(D, P, b.dataset.fy);
      });
    });
  }

  /* ---------- Piramida w czasie: GUS rok po roku od 2002, potem szacunek z prognozy powiatu do 2060 ---------- */
  const TL = new Map();
  function interpForecast(P, y) {
    const ys = Object.keys(P.p).map(Number).sort((a, b) => a - b);
    if (y <= ys[0]) return P.p[ys[0]];
    const hi = ys.find(v => v >= y), lo = ys[ys.indexOf(hi) - 1];
    if (hi === y) return P.p[hi];
    const t = (y - lo) / (hi - lo), A = P.p[lo], B = P.p[hi], f = (a, b) => a.map((v, i) => v + (b[i] - v) * t);
    return { m: f(A.m, B.m), k: f(A.k, B.k) };
  }
  async function timeline(g) {
    const [H, D] = await Promise.all([json(`data/pirhist/${g.k}.json`), json(`data/prognoza/${g.k.slice(0, 2)}.json`)]);
    if (!H?.r?.length) return "";
    const frames = H.r.map((r, i) => r && { y: H.y0 + i, m: r.slice(0, 18), k: r.slice(18) }).filter(Boolean);
    const L = frames[frames.length - 1], P = D?.pow?.[g.k.slice(0, 4)];
    if (P) {
      const base = interpForecast(P, Math.max(L.y, 2023)), r = (v, a, b) => b > 0 ? v * a / b : v;
      for (let y = L.y + 1; y <= 2060; y++) {
        const f = interpForecast(P, y);
        frames.push({ y, m: L.m.map((v, i) => r(v, f.m[i], base.m[i])), k: L.k.map((v, i) => r(v, f.k[i], base.k[i])), est: true });
      }
    }
    frames.forEach(f => { f.t = sum(f.m) + sum(f.k); });
    const now = frames.indexOf(L), ages = D?.ages || ["0-4", "5-9", "10-14", "15-19", "20-24", "25-29", "30-34", "35-39", "40-44", "45-49", "50-54", "55-59", "60-64", "65-69", "70-74", "75-79", "80-84", "85+"];
    TL.set(g.k, { frames, now, ages, mx: Math.max(...frames.flatMap(f => [...f.m, ...f.k])) });
    const tmin = Math.min(...frames.map(f => f.t)), tmax = Math.max(...frames.map(f => f.t)), pad = (tmax - tmin) * .15 || 1;
    const X = i => i / (frames.length - 1) * 100, Y = v => 28 - (v - tmin + pad) / (tmax - tmin + 2 * pad) * 26;
    const pts = (a, b) => frames.slice(a, b + 1).map((f, j) => `${j ? "L" : "M"}${X(a + j).toFixed(2)},${Y(f.t).toFixed(2)}`).join("");
    const rows = ages.map((a, i) => ({ a, i })).reverse().map(({ a, i }) => `<button type="button" class="pyr-row tl-row" data-i="${i}" aria-label="${esc(a)} lat"><span class="pyr-bar m"><i class="base"></i><b class="ref"></b></span><span class="pyr-age">${esc(a)}</span><span class="pyr-bar k"><i class="base"></i><b class="ref"></b></span></button>`).join("");
    return section("users", "Piramida wieku w czasie", `<div class="pyramid tl" data-k="${esc(g.k)}">
      <div class="tl-ctl"><button type="button" class="tl-play" aria-label="Odtwórz">${Icons.svg("play")}</button>
        <input type="range" class="tl-range" min="0" max="${frames.length - 1}" value="${now}" aria-label="Rok"><span class="tl-ylab">${L.y}</span></div>
      <div class="tl-spark"><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="${pts(0, now)}" fill="none" stroke="#306078" stroke-width="2" vector-effect="non-scaling-stroke"/>${frames.length - 1 > now ? `<path d="${pts(now, frames.length - 1)}" fill="none" stroke="#306078" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>` : ""}<line class="tl-mark" x1="${X(now)}" x2="${X(now)}" y1="0" y2="30" stroke="#1c1c1e" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>
        <div class="ext-years"><span>${frames[0].y}</span><span>${L.y}</span><span>${frames[frames.length - 1].y}</span></div></div>
      <div class="pyr-head"><span class="pyr-m">Mężczyźni</span><span class="pyr-k">Kobiety</span></div>
      <div class="tl-bars"><span class="tl-big" aria-hidden="true"></span>${rows}</div>
      <div class="pyr-legend"><span><i class="m"></i><i class="k"></i>wybrany rok</span><span><i class="ref"></i>${L.y} (ostatnie dane)</span></div>
      <div class="pyr-info tl-info" aria-live="polite"></div></div>`,
      `Lata ${frames[0].y}–${L.y}: GUS, Bank Danych Lokalnych, stan na 31 XII.${P ? ` Lata ${L.y + 1}–2060: szacunek, struktura gminy z ${L.y} r. zmieniana tak jak w prognozie GUS dla całego powiatu.` : ""} Stuknij grupę wieku, aby śledzić rocznik.`);
  }
  function bindTimeline(root) {
    root.querySelectorAll(".tl[data-k]").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      const T = TL.get(el.dataset.k); if (!T) return;
      const { frames, now, mx } = T, range = el.querySelector(".tl-range"), info = el.querySelector(".tl-info"), big = el.querySelector(".tl-big");
      const ylab = el.querySelector(".tl-ylab"), mark = el.querySelector(".tl-mark"), play = el.querySelector(".tl-play"), N = frames[now];
      const rowEl = [...el.querySelectorAll(".tl-row")].sort((a, b) => a.dataset.i - b.dataset.i);
      const bars = rowEl.map(r => ({ m: r.querySelector(".m .base"), k: r.querySelector(".k .base"), rm: r.querySelector(".m .ref"), rk: r.querySelector(".k .ref") }));
      const w = v => (v / mx * 100).toFixed(2) + "%";
      bars.forEach((b, i) => { b.rm.style.width = w(N.m[i]); b.rk.style.width = w(N.k[i]); });
      let idx = now, cohort = null, timer = null;
      const groupOf = (born, y) => { const a = y - born; return a < 0 ? -1 : Math.min(17, Math.floor(a / 5)); };
      const paint = () => {
        const f = frames[idx];
        bars.forEach((b, i) => { b.m.style.width = w(f.m[i]); b.k.style.width = w(f.k[i]); });
        el.classList.toggle("est", !!f.est);
        big.textContent = ylab.textContent = f.y; range.value = idx;
        const x = idx / (frames.length - 1) * 100; mark.setAttribute("x1", x); mark.setAttribute("x2", x);
        const g = cohort == null ? -1 : groupOf(cohort, f.y);
        rowEl.forEach((r, i) => r.classList.toggle("on", i === g));
        el.classList.toggle("has-sel", g >= 0);
        const ch = (f.t - N.t) / N.t * 100, s65 = (sum(f.m.slice(13)) + sum(f.k.slice(13))) / f.t * 100, fem = sum(f.k) / sum(f.m) * 100;
        let html = `<p class="pyr-big"><b>${f.est ? "ok. " + fmt(Math.round(f.t / 100) * 100) : fmt(f.t)}</b> mieszkańców w ${f.y} r. ${idx !== now ? `<small>(${pp(ch)}% wobec ${N.y})</small>` : ""}</p>
          <p><span class="tl-tag${f.est ? " est" : ""}">${f.est ? "szacunek z prognozy GUS" : "dane GUS"}</span> Osoby 65+: <b>${fmt(s65, 1)}%</b> · mediana wieku <b>${fmt(medianAge(f.m, f.k), 1)}</b> lat · ${fmt(fem)} kobiet na 100 mężczyzn</p>`;
        if (cohort != null) {
          const lbl = `Rocznik ${cohort}–${cohort + 4}`;
          if (g < 0) html += `<p class="pyr-cmp">${lbl}: w ${f.y} r. jeszcze nie urodzony.</p>`;
          else {
            const n = f.m[g] + f.k[g], g0 = groupOf(cohort, N.y), n0 = g0 >= 0 ? N.m[g0] + N.k[g0] : null;
            html += `<p class="pyr-cmp">${lbl}: w ${f.y} r. ${g === 17 ? "85 lat i więcej" : `w wieku ${T.ages[g]} lat`}, <b>${f.est ? "ok. " + fmt(Math.round(n / 10) * 10) : fmt(n)}</b> ${window.GminaProfile?.plural ? window.GminaProfile.plural(Math.round(n), "osoba", "osoby", "osób") : "osób"}${n0 != null && f.y !== N.y ? ` <small>(w ${N.y} r. ${fmt(n0)})</small>` : ""}${g === 17 && groupOf(cohort, f.y - 5) === 17 ? "<br><small>Grupa 85+ obejmuje też starsze roczniki.</small>" : ""}</p>`;
          }
        } else html += `<p class="pyr-hint">Stuknij grupę wieku, aby śledzić rocznik przez lata.</p>`;
        info.innerHTML = html;
      };
      const stop = () => { clearInterval(timer); timer = null; play.innerHTML = Icons.svg("play"); play.setAttribute("aria-label", "Odtwórz"); el.classList.remove("playing"); };
      const start = () => {
        if (idx >= frames.length - 1) idx = 0;
        play.innerHTML = Icons.svg("pause"); play.setAttribute("aria-label", "Zatrzymaj"); el.classList.add("playing");
        timer = setInterval(() => {
          if (!el.isConnected) return stop();
          if (idx >= frames.length - 1) return stop();
          idx++; paint();
        }, 280);
        paint();
      };
      play.onclick = () => timer ? stop() : start();
      range.oninput = () => { stop(); idx = +range.value; paint(); };
      el.querySelector(".tl-spark svg").onpointerdown = e => { const r = e.currentTarget.getBoundingClientRect(); stop(); idx = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (frames.length - 1)); paint(); };
      el.querySelector(".tl-bars").addEventListener("click", e => {
        const b = e.target.closest(".tl-row"); if (!b) return;
        const i = +b.dataset.i, f = frames[idx], born = f.y - i * 5 - 4;
        cohort = cohort != null && groupOf(cohort, f.y) === i ? null : born; paint();
      });
      paint();
    });
  }

  /* ---------- Dojazdy do pracy (NSP 2021) ---------- */
  async function commute(g, lud) {
    const D = await json(`data/dojazdy/${g.k.slice(0, 2)}.json`), c = D?.gminy?.[g.k];
    if (!c) return "";
    const list = async (arr, total, mx) => {
      const top = (arr || []).slice(0, 6), nm = await Promise.all(top.map(x => nameOf(x[0])));
      return top.length ? `<ul class="ext-flow">${top.map((x, i) => `<li><span class="ext-fn">${esc(nm[i])}</span><b>${fmt(x[1])}</b><small>${fmt(x[1] / total * 100, 0)}%</small><span class="ext-fb"><i style="width:${(x[1] / mx * 100).toFixed(1)}%"></i></span></li>`).join("")}</ul>` : `<p class="muted small">Brak przepływów od 3 osób.</p>`;
    };
    const mx = Math.max(c.do?.[0]?.[1] || 1, c.z?.[0]?.[1] || 1);
    const [lo, li] = await Promise.all([list(c.do, c.o, mx), list(c.z, c.i, mx)]);
    const bal = c.i - c.o, tot = c.i + c.o || 1;
    return section("car-profile", "Dojazdy do pracy (Spis 2021)", `<div class="ext-card ext-commute" data-k="${g.k}">
      <div class="cm-bar" aria-hidden="true"><i class="out" style="flex:${c.o / tot}"></i><i class="in" style="flex:${c.i / tot}"></i></div>
      <div class="cm-two"><section class="cm-out"><h3>${Icons.svg("arrow-right")}Wyjeżdżają</h3><p class="cm-n"><b>${fmt(c.o)}</b> osób do pracy w innej gminie${lud ? ` <small>${fmt(c.o / lud * 100, 1)}% mieszkańców</small>` : ""}</p>${lo}</section>
      <section class="cm-in"><h3>${Icons.svg("arrow-right")}Przyjeżdżają</h3><p class="cm-n"><b>${fmt(c.i)}</b> osób do pracy tutaj${lud ? ` <small>${fmt(c.i / lud * 100, 1)} na 100 mieszkańców</small>` : ""}</p>${li}</section></div>
      <p class="ext-bal">${bal >= 0 ? `Gmina przyciąga pracowników: przyjeżdża o <b>${fmt(bal)}</b> więcej osób, niż wyjeżdża.` : `Gmina „oddaje” pracowników: wyjeżdża o <b>${fmt(-bal)}</b> więcej osób, niż przyjeżdża.`}</p>
      <button type="button" class="place-distance-action ext-map-btn" data-cmap>${Icons.svg("map-trifold")}Pokaż oba kierunki na mapie</button></div>`,
      "Pracownicy najemni dojeżdżający do pracy w innej gminie. GUS, NSP 2021: macierz przepływów ludności związanych z zatrudnieniem (bez przepływów poniżej 3 osób).");
  }
  function bindCommute(root) {
    root.querySelectorAll(".ext-commute").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      el.addEventListener("click", e => { if (e.target.closest("[data-cmap]")) showFlows(el.dataset.k, "both"); });
    });
  }
  /* Commuting arcs on the map. One "Cofnij" button (and the phone Back) returns to the gmina card and the previous view;
     choosing another gmina removes them; a basemap switch keeps them (sources are re-added after the style change). */
  let dotStop = null, flow = null;
  const FLOW_LAYERS = ["ext-flow-lbl", "ext-flow-pts", "ext-flows"], FLOW_SOURCES = ["ext-flows", "ext-flow-pts"];
  const FLOW_MODES = [["both", "Razem"], ["do", "Wyjazdy"], ["z", "Przyjazdy"]];
  const shown = d => flow && (flow.dir === "both" || flow.dir === d);
  function stopDots() { dotStop?.(); dotStop = null; }
  /* Liczby w etykiecie w kolorach kierunków: pomarańczowe wyjazdy, niebieskie przyjazdy. */
  const flowLabel = () => { const F = window.FlowDots, part = (k, col) => [["coalesce", ["get", k], ""], { "text-color": col }];
    return ["format", ["get", "name"], {}, "\n", {}, ...(shown("do") ? part("lo", "#c24e00") : []), ...(shown("do") && shown("z") ? [["case", ["all", ["has", "lo"], ["has", "li"]], "  ", ""], {}] : []), ...(shown("z") ? part("li", F.IN) : [])]; };
  const ptFilter = () => ["any", ["has", "home"], ...(shown("do") ? [["has", "lo"]] : []), ...(shown("z") ? [["has", "li"]] : [])];
  function drawFlows() {
    const app = window.PLOTS, map = app?.map, F = window.FlowDots; if (!flow || !map || !F) return;
    const lf = ["in", ["get", "d"], ["literal", flow.dir === "both" ? ["do", "z"] : [flow.dir]]];
    if (!map.getSource("ext-flows")) {
      map.addSource("ext-flows", { type: "geojson", data: flow.data }); map.addSource("ext-flow-pts", { type: "geojson", data: flow.pdata });
      map.addLayer({ id: "ext-flows", type: "line", source: "ext-flows", filter: lf, layout: { "line-cap": "round" }, paint: { "line-color": ["match", ["get", "d"], "do", F.OUT, F.IN], "line-width": ["get", "w"], "line-opacity": .62 } });
      map.addLayer({ id: "ext-flow-pts", type: "circle", source: "ext-flow-pts", filter: ptFilter(), paint: { "circle-radius": ["get", "r"], "circle-color": ["case", ["has", "home"], "#1c1c1e", "#fff"], "circle-stroke-color": "#1c1c1e", "circle-stroke-width": 1.5 } });
      if (map.getStyle().glyphs) map.addLayer({ id: "ext-flow-lbl", type: "symbol", source: "ext-flow-pts", filter: ptFilter(), layout: { "text-field": flowLabel(), "text-size": 12, "text-font": ["Barlow Semi Condensed SemiBold"], "text-offset": [0, 1.2], "text-anchor": "top", "text-max-width": 14, "symbol-sort-key": ["-", 0, ["get", "s"]] }, paint: { "text-color": "#1c1c1e", "text-halo-color": "#fff", "text-halo-width": 1.8 } });
    } else {
      map.getSource("ext-flows").setData(flow.data); map.getSource("ext-flow-pts").setData(flow.pdata);
      map.setFilter("ext-flows", lf); map.setFilter("ext-flow-pts", ptFilter());
      if (map.getLayer("ext-flow-lbl")) { map.setFilter("ext-flow-lbl", ptFilter()); map.setLayoutProperty("ext-flow-lbl", "text-field", flowLabel()); }
    }
    stopDots(); if (window.Motion?.on()) dotStop = F.start(map, flow.lines.filter(x => shown(x.d)));
  }
  function clearFlows(back) {
    const app = window.PLOTS, map = app?.map, f = flow;
    stopDots(); flow = null;
    if (map) { FLOW_LAYERS.forEach(id => map.getLayer(id) && map.removeLayer(id)); FLOW_SOURCES.forEach(id => map.getSource(id) && map.removeSource(id)); }
    const chip = document.getElementById("extFlowChip"); if (chip) chip.hidden = true;
    if (!f) return;
    window.UIHistory?.dismiss("flows");
    if (back) {
      if (f.view) map.easeTo({ ...f.view, duration: 500 });
      window.PLOTS_GMINY?.openDetails?.();
      // Back to the commuting section of the card.
      let n = 0; const find = () => { const el = document.querySelector(".ext-commute"); if (el) el.scrollIntoView({ block: "center" }); else if (++n < 40) setTimeout(find, 150); };
      setTimeout(find, 200);
    }
  }
  document.addEventListener("plots:gmina", e => { if (flow && e.detail?.id !== flow.k) clearFlows(false); });
  // Commuting arcs live only while you look at them: opening another module (Odległości, Komunikacja, Polska) or another place turns them off.
  new MutationObserver(() => { if (flow && /\b(stats-open|distance-mode|transit-module)\b/.test(document.body.className)) clearFlows(false); })
    .observe(document.body, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("plots:selection", () => { if (flow) clearFlows(false); });
  let flowRestyle = 0, flowHooked = false;
  function hookRestyle(map) {
    if (flowHooked) return; flowHooked = true;
    map.on("styledata", () => { if (!flow) return; clearTimeout(flowRestyle); flowRestyle = setTimeout(() => { if (flow && !map.getSource("ext-flows")) drawFlows(); }, 120); });
  }
  async function showFlows(k, dir) {
    const app = window.PLOTS; if (!app) return;
    const [D, C] = await Promise.all([json(`data/dojazdy/${k.slice(0, 2)}.json`), json("data/gminy-centra.json")]);
    const c = D?.gminy?.[k]; if (!c || !C?.[k]) return;
    const F = window.FlowDots; if (!F) return;
    const O = (c.do || []).slice(0, 20).filter(x => C[x[0]]), Z = (c.z || []).slice(0, 20).filter(x => C[x[0]]), home = C[k], mx = Math.max(O[0]?.[1] || 1, Z[0]?.[1] || 1);
    const hn = await nameOf(k), at = new Map();
    const lines = [...O.map(x => ["do", x]), ...Z.map(x => ["z", x])].map(([d, x]) => { const p = at.get(x[0]) || { s: 0 }; p[d] = x[1]; p.s += x[1]; at.set(x[0], p);
      return { d, w: 1.4 + 9 * x[1] / mx, col: d === "do" ? "#c24e00" : "#1864ab", c: d === "do" ? F.arc(home, C[x[0]]) : F.arc(C[x[0]], home) }; });
    const feats = lines.map(x => ({ type: "Feature", properties: { d: x.d, w: x.w }, geometry: { type: "LineString", coordinates: x.c } }));
    const ids = [...at.keys()], nm = await Promise.all(ids.map(nameOf)), ms = Math.max(1, ...[...at.values()].map(p => p.s));
    const pts = ids.map((id, i) => { const p = at.get(id); return { type: "Feature", properties: { name: nm[i], s: p.s, r: 3 + 6 * Math.sqrt(p.s / ms), ...(p.do ? { lo: fmt(p.do) } : {}), ...(p.z ? { li: fmt(p.z) } : {}) }, geometry: { type: "Point", coordinates: C[id] } }; });
    pts.push({ type: "Feature", properties: { name: hn, r: 8, s: 1e9, home: 1 }, geometry: { type: "Point", coordinates: home } });
    const map = app.map, wasOpen = !!flow; hookRestyle(map);
    flow = { k, dir, lines, data: { type: "FeatureCollection", features: feats }, pdata: { type: "FeatureCollection", features: pts }, view: wasOpen ? flow.view : { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() } };
    drawFlows();
    // Frame the places that take 85% of these commuters (at least the first), so one far city does not zoom out to the whole country.
    const b = new maplibregl.LngLatBounds(home, home);
    for (const arr of [O, Z]) { const totN = arr.reduce((t, x) => t + x[1], 0); let acc = 0; arr.forEach((x, i) => { if (i < 1 || acc < totN * .85) b.extend(C[x[0]]); acc += x[1]; }); }
    document.querySelectorAll("dialog[open]").forEach(d => d.close());
    if (app.isMobile()) app.snap("peek");
    map.fitBounds(b, { padding: app.isMobile() ? { top: 120, bottom: 200, left: 40, right: 40 } : 80, maxZoom: 10, duration: 600 });
    let chip = document.getElementById("extFlowChip");
    if (!chip) { chip = document.createElement("div"); chip.id = "extFlowChip"; chip.className = "ext-chip"; document.body.appendChild(chip); }
    chip.innerHTML = `<button type="button" class="ext-back"><svg class="ic" aria-hidden="true"><use href="#i-back"/></svg>Cofnij</button><div class="cm-modes" role="group" aria-label="Kierunek dojazdów">${FLOW_MODES.map(([m, t]) => `<button type="button" data-flow="${m}" aria-pressed="${m === flow.dir}">${m === "both" ? "" : `<i class="${m === "do" ? "out" : "in"}"></i>`}${t}</button>`).join("")}</div>`;
    chip.querySelector(".cm-modes").onclick = e => { const m = e.target.closest("[data-flow]"); if (!m || !flow) return; flow.dir = m.dataset.flow; chip.querySelectorAll("[data-flow]").forEach(x => x.setAttribute("aria-pressed", x === m)); drawFlows(); };
    chip.hidden = false;
    chip.querySelector(".ext-back").onclick = () => clearFlows(true);
    if (!wasOpen) setTimeout(() => window.UIHistory?.open("flows", () => clearFlows(true)), 0);
  }

  /* ---------- Migracje i Spis 2021 ---------- */
  const pctOf = (a, b) => b ? a / b * 100 : NaN;
  function stackBar(parts, total) {
    const PAL = ["#0a84ff", "#30b0c7", "#34c759", "#ffcc00", "#ff9500", "#ff2d55", "#af52de", "#5856d6", "#a2845e", "#8e8e93"];
    return `<div class="bud-bar">${parts.map((x, i) => `<i style="flex:${x.v};background:${x.c || PAL[i % PAL.length]}" title="${esc(x.n)}"></i>`).join("")}</div>
      <ul class="bud-list ext-list">${parts.map((x, i) => `<li><span class="bud-sw" style="background:${x.c || PAL[i % PAL.length]}"></span><span class="bud-n">${esc(x.n)}</span><span class="bud-v"><b>${fmt(pctOf(x.v, total), 1)}%</b>${x.pl != null ? `<small>Polska ${fmt(x.pl, 1)}%</small>` : `<small>${fmt(x.v)}</small>`}</span></li>`).join("")}</ul>`;
  }
  /* Rok po roku: zameldowania w górę, wymeldowania w dół; odtwarzanie przechodzi przez lata i pokazuje skąd i dokąd. */
  function migYears(m) {
    const n = (m.zw || []).length; if (n < 3) return "";
    const A = i => (m.zw[i] ?? NaN) + (m.zz?.[i] ?? 0), Dp = i => (m.ww?.[i] ?? NaN) + (m.wz?.[i] ?? 0);
    const idx = [...Array(n).keys()].filter(i => Number.isFinite(A(i)) && Number.isFinite(Dp(i)));
    if (idx.length < 3) return "";
    const mx = Math.max(...idx.map(i => Math.max(A(i), Dp(i)))) || 1, last = idx[idx.length - 1];
    const cols = idx.map(i => `<button type="button" class="mg-col" data-i="${i}" aria-label="${m.y0 + i}"><span class="mg-up"><i style="height:${(A(i) / mx * 100).toFixed(1)}%"></i></span><span class="mg-dn"><i style="height:${(Dp(i) / mx * 100).toFixed(1)}%"></i></span></button>`).join("");
    return `<div class="ext-mg" data-mg='${esc(JSON.stringify({ y0: m.y0, idx, zw: m.zw, zz: m.zz, ww: m.ww, wz: m.wz, zm: m.zm, zwies: m.zwies, wm: m.wm, wwies: m.wwies }))}'>
      <p class="ext-sub"><b>Rok po roku</b></p>
      <div class="tl-ctl"><button type="button" class="tl-play mg-play" aria-label="Odtwórz lata">${Icons.svg("play")}</button><input type="range" class="tl-range mg-range" min="0" max="${idx.length - 1}" value="${idx.length - 1}" aria-label="Rok"><span class="tl-ylab mg-ylab">${m.y0 + last}</span></div>
      <div class="mg-bars">${cols}</div>
      <div class="mg-axis"><span>${m.y0 + idx[0]}</span><span class="mg-key"><i class="up"></i>zameldowania <i class="dn"></i>wymeldowania</span><span>${m.y0 + last}</span></div>
      <div class="mg-info" aria-live="polite"></div></div>`;
  }
  function bindMig(root) {
    root.querySelectorAll(".ext-mg[data-mg]").forEach(el => {
      if (el.dataset.bound) return; el.dataset.bound = 1;
      const d = JSON.parse(el.dataset.mg), range = el.querySelector(".mg-range"), play = el.querySelector(".mg-play"), info = el.querySelector(".mg-info"), ylab = el.querySelector(".mg-ylab");
      const cols = [...el.querySelectorAll(".mg-col")];
      let k = d.idx.length - 1, timer = 0;
      const v = (a, i) => Number.isFinite(d[a]?.[i]) ? d[a][i] : null;
      const part = (label, x, tot) => x == null ? "" : `<li><span>${label}</span><b>${fmt(x)}</b><small>${tot ? fmt(x / tot * 100) + "%" : ""}</small></li>`;
      const paint = () => {
        const i = d.idx[k], y = d.y0 + i, a = (v("zw", i) || 0) + (v("zz", i) || 0), o = (v("ww", i) || 0) + (v("wz", i) || 0), bal = a - o;
        cols.forEach((c, j) => c.classList.toggle("on", j === k));
        range.value = k; ylab.textContent = y;
        info.innerHTML = `<p class="pyr-big"><b>${pp(bal, 0)}</b> <small>saldo w ${y} r.: ${fmt(a)} zameldowań, ${fmt(o)} wymeldowań</small></p>
          <div class="mg-lists"><ul><li class="h">Skąd przybyli</li>${part("z miast", v("zm", i), a)}${part("ze wsi", v("zwies", i), a)}${part("z zagranicy", v("zz", i), a)}</ul>
          <ul><li class="h">Dokąd wyjechali</li>${part("do miast", v("wm", i), o)}${part("na wieś", v("wwies", i), o)}${part("za granicę", v("wz", i), o)}</ul></div>`;
      };
      const stop = () => { clearInterval(timer); timer = 0; play.innerHTML = Icons.svg("play"); play.setAttribute("aria-label", "Odtwórz lata"); };
      play.onclick = () => {
        if (timer) return stop();
        if (k >= d.idx.length - 1) k = 0;
        play.innerHTML = Icons.svg("pause"); play.setAttribute("aria-label", "Zatrzymaj"); paint();
        timer = setInterval(() => { if (!el.isConnected || k >= d.idx.length - 1) return stop(); k++; paint(); }, 650);
      };
      range.oninput = () => { stop(); k = +range.value; paint(); };
      el.querySelector(".mg-bars").addEventListener("click", e => { const c = e.target.closest(".mg-col"); if (!c) return; stop(); k = cols.indexOf(c); paint(); });
      paint();
    });
  }
  async function migration(g, N, PL) {
    const m = N?.migr; if (!m) return "";
    const s = m.s1000 || [], y0 = m.y0, last = s.length - 1;
    const sumN = a => sum((a || []).filter(Number.isFinite).slice(-5));
    const zm = sumN(m.zm), zw = sumN(m.zwies), wm = sumN(m.wm), ww = sumN(m.wwies), zz = sumN(m.zz), wz = sumN(m.wz);
    let html = `<div class="ext-card">`;
    if (s.some(Number.isFinite)) html += `<p class="pop-summary"><strong>${pp(s[last])}</strong> <span>osób na 1000 mieszkańców w ${y0 + last} r. (saldo migracji, na plusie = więcej osób się melduje, niż wymeldowuje)</span></p>${line(s, y0, { zero: true, ref: PL?.migr?.s1000 || [], unit: "‰" })}<p class="ext-legend"><span class="ext-sw"></span>gmina<span class="ext-sw dashed"></span>Polska</p>`;
    if (zm + zw + wm + ww) html += `<div class="ext-mig"><div><b>Skąd przybywają</b><small>ostatnie 5 lat</small>${stackBar([{ n: "z miast", v: zm, c: "#306078" }, { n: "ze wsi", v: zw, c: "#34c759" }, { n: "z zagranicy", v: zz, c: "#af52de" }], zm + zw + zz)}</div>
      <div><b>Dokąd wyjeżdżają</b><small>ostatnie 5 lat</small>${stackBar([{ n: "do miast", v: wm, c: "#306078" }, { n: "na wieś", v: ww, c: "#34c759" }, { n: "za granicę", v: wz, c: "#af52de" }], wm + ww + wz)}</div></div>`;
    html += migYears(m);
    const z = N.zam;
    if (z && z[0]) {
      const zp = PL?.zam;
      html += `<p class="ext-sub">Według Spisu 2021: <b>${fmt(pctOf(z[1], z[0]), 1)}%</b> mieszkańców mieszka tu od urodzenia${zp ? ` (Polska ${fmt(pctOf(zp[1], zp[0]), 1)}%)` : ""}, <b>${fmt(pctOf(z[3] + z[4], z[0]), 1)}%</b> przybyło w latach 2011–2021${zp ? ` (Polska ${fmt(pctOf(zp[3] + zp[4], zp[0]), 1)}%)` : ""}, w tym ${fmt(z[4])} z zagranicy (także powroty z emigracji).</p>`;
    }
    html += `</div>`;
    return section("arrows-left-right", "Migracje", html, "Zameldowania i wymeldowania na pobyt stały (GUS, Bank Danych Lokalnych) oraz okres zamieszkiwania (GUS, NSP 2021). GUS nie publikuje, z której gminy do której ktoś się przeprowadził; przepływy między gminami pokazuje sekcja dojazdów do pracy.");
  }
  function nspSections(g, N, PL, pick) {
    if (!N) return "";
    const out = [], P = (a, i) => PL?.[a] ? pctOf(PL[a][i], PL[a][0]) : null;
    if (N.wyksz?.[0]) {
      const w = N.wyksz, L = ["wyższe", "średnie i policealne", "zasadnicze zawodowe/branżowe", "gimnazjalne", "podstawowe", "niepełne podstawowe i bez"];
      const idx = [1, 2, 5, 6, 7, 8];
      const fem = w[11] && w[13] ? pctOf(w[11], w[13]) : null, male = w[10] && w[12] ? pctOf(w[10], w[12]) : null;
      out.push(section("graduation-cap", "Wykształcenie (Spis 2021)", `<div class="ext-card">${stackBar(idx.map((j, i) => ({ n: L[i], v: w[j], pl: P("wyksz", j) })), w[0])}
        ${fem != null ? `<p class="ext-sub">Wyższe wykształcenie ma <b>${fmt(fem, 1)}%</b> kobiet i <b>${fmt(male, 1)}%</b> mężczyzn w wieku 13+${PL?.wyksz ? ` (Polska: ${fmt(pctOf(PL.wyksz[11], PL.wyksz[13]), 1)}% i ${fmt(pctOf(PL.wyksz[10], PL.wyksz[12]), 1)}%)` : ""}.</p>` : ""}</div>`, "Ludność w wieku 13 lat i więcej. GUS, NSP 2021."));
    }
    if (N.gosp?.[0]) {
      const h = N.gosp, r = N.rodz;
      let body = `<div class="ext-card"><p class="pop-summary"><strong>${fmt(h[7], 2)}</strong> <span>osoby w przeciętnym gospodarstwie domowym${PL?.gosp ? ` (Polska ${fmt(PL.gosp[6] / PL.gosp[0], 2)})` : ""}</span></p>
        ${stackBar(["1 osoba", "2 osoby", "3 osoby", "4 osoby", "5 i więcej"].map((n, i) => ({ n, v: h[i + 1], pl: P("gosp", i + 1) })), h[0])}`;
      if (r?.[0]) body += `<p class="ext-sub"><b>Rodziny</b></p>${stackBar([["małżeństwa bez dzieci", 2], ["małżeństwa z dziećmi", 3], ["związki niesformalizowane", 4], ["matki z dziećmi", 5], ["ojcowie z dziećmi", 6]].map(([n, i]) => ({ n, v: r[i], pl: P("rodz", i) })), r[0])}
        ${N.dzieci ? `<p class="ext-sub">Przeciętnie <b>${fmt(N.dzieci[6], 2)}</b> dziecka w rodzinie z dziećmi; ${fmt(pctOf(N.dzieci[4] + N.dzieci[5], N.dzieci[0] - N.dzieci[1]), 1)}% rodzin z dziećmi ma troje lub więcej${PL?.dzieci ? ` (Polska ${fmt(pctOf(PL.dzieci[4] + PL.dzieci[5], PL.dzieci[0] - PL.dzieci[1]), 1)}%)` : ""}.</p>` : ""}`;
      out.push(section("house-line", "Gospodarstwa domowe i rodziny (Spis 2021)", body + `</div>`, "GUS, NSP 2021 (Bank Danych Lokalnych). W spisie 2021 GUS ustalał gospodarstwa domowe inaczej niż w 2011 r.: w Polsce wyszło 12,5 mln gospodarstw po średnio 2,99 osoby, wobec 13,6 mln po 2,82 osoby w 2011 r. Dlatego przeciętne gospodarstwo jest w 2021 r. większe, zwłaszcza na wsi, a lat 2011 i 2021 nie należy porównywać wprost."));
    }
    if (N.akt?.[0]) {
      const a = N.akt;
      out.push(section("briefcase", "Praca (Spis 2021)", `<div class="ext-card"><p><span class="terr-chip">wskaźnik zatrudnienia <b>${fmt(a[6], 1)}%</b>${PL?.akt ? ` <small>Polska ${fmt(PL.akt[6], 1)}%</small>` : ""}</span><span class="terr-chip">stopa bezrobocia <b>${fmt(a[7], 1)}%</b>${PL?.akt ? ` <small>Polska ${fmt(PL.akt[7], 1)}%</small>` : ""}</span><span class="terr-chip">aktywni zawodowo <b>${fmt(a[5], 1)}%</b></span></p>
        <p class="ext-sub">Pracuje <b>${fmt(a[8], 1)}%</b> mężczyzn i <b>${fmt(a[9], 1)}%</b> kobiet w wieku 15+.</p>
        ${N.obyw?.[0] ? `<p class="ext-sub">Cudzoziemcy: <b>${fmt(N.obyw[2])}</b> osób, ${fmt(pctOf(N.obyw[2], N.obyw[0]), 2)}% mieszkańców${PL?.obyw ? ` (Polska ${fmt(pctOf(PL.obyw[2], PL.obyw[0]), 2)}%)` : ""}.</p>` : ""}
        ${N.niep ? `<p class="ext-sub">Osoby z niepełnosprawnością: <b>${fmt(N.niep)}</b>.</p>` : ""}</div>`, "Ludność w wieku 15 lat i więcej. GUS, NSP 2021."));
    }
    if (N.cyw?.[0]) {
      const c = N.cyw;
      out.push(section("heart", "Stan cywilny (Spis 2021)", `<div class="ext-card">${stackBar([["kawalerowie i panny", 1], ["w małżeństwie", 2], ["wdowcy i wdowy", 3], ["rozwiedzeni", 4]].map(([n, i]) => ({ n, v: c[i], pl: P("cyw", i) })), c[0])}</div>`, "Ludność w wieku 15 lat i więcej. GUS, NSP 2021."));
    }
    return out.filter(h => !pick || pick.test(h)).join("");
  }
  function housing(g, N, PL) {
    if (!N?.okres?.[0]) return "";
    const o = N.okres, L = ["przed 1918", "1918–1944", "1945–1970", "1971–1978", "1979–1988", "1989–2002", "2003–2011", "2012–2016", "2017–2021"];
    const pl = PL?.okres, m2 = o[1] / o[2], plm2 = pl ? pl[1] / pl[2] : null, w = N.wyp;
    const old = pctOf(o[3] + o[4] + o[5], o[0]), oldPl = pl ? pctOf(pl[3] + pl[4] + pl[5], pl[0]) : null;
    return section("buildings", "Mieszkania (Spis 2021)", `<div class="ext-card">
      <p class="pop-summary"><strong>${fmt(m2, 1)} m²</strong> <span>na osobę${plm2 ? ` (Polska ${fmt(plm2, 1)} m²)` : ""}</span></p>
      <p class="ext-sub"><b>Kiedy zbudowano budynki z mieszkaniami</b></p>${stackBar(L.map((n, i) => ({ n, v: o[3 + i], pl: pl ? pctOf(pl[3 + i], pl[0]) : null, c: ["#5e3c99", "#7b5ba6", "#998ec3", "#b2abd2", "#d8daeb", "#fee0b6", "#fdb863", "#e66101", "#b35806"][i] })), o[0])}
      <p class="ext-sub">${fmt(old, 1)}% mieszkań jest w budynkach sprzed 1971 r.${oldPl != null ? ` (Polska ${fmt(oldPl, 1)}%)` : ""}.${w?.[0] ? ` Łazienka: ${fmt(pctOf(w[1], w[0]), 1)}%, gaz z sieci: ${fmt(pctOf(w[3], w[0]), 1)}% mieszkań${PL?.wyp ? ` (Polska ${fmt(pctOf(PL.wyp[1], PL.wyp[0]), 1)}% i ${fmt(pctOf(PL.wyp[3], PL.wyp[0]), 1)}%)` : ""}.` : ""}</p></div>`,
      "Mieszkania zamieszkane. GUS, NSP 2021.");
  }

  /* Surnames: PESEL publishes them only per voivodeship, so the section says plainly that this is not gmina data. */
  /* Surnames in the powiat: PESEL as of 2002 (Z. Bronk's dictionary service); the most frequent names were fetched. */
  async function surnamesPow(g) {
    const d = await json("data/nazwiska-pow.json"), p = d?.pow?.[g.k.slice(0, 4)];
    if (!p?.top?.length) return "";
    const city = g.k.slice(2, 4) >= "61", where = city ? `w mieście ${p.n}` : `w powiecie ${p.n}`;
    return section("users", `Najczęstsze nazwiska ${where}`, `<div class="ext-card"><p class="nz-note">Dane dla całego ${city ? "miasta na prawach powiatu" : "powiatu"}, stan rejestru PESEL z 2002 r.</p>
      <ol class="nz-list nz-one">${p.top.map(([n, c]) => `<li><b>${esc(n)}</b><span>${fmt(c)} osób</span></li>`).join("")}</ol>
      ${p.ch?.length ? `<p class="ext-sub"><b>Nazwiska typowe dla tego ${city ? "miasta" : "powiatu"}</b>: mieszka tu duża część wszystkich ich nosicieli w Polsce.</p><p>${p.ch.map(([n, c, pr]) => `<span class="terr-chip">${esc(n)} <small>${fmt(c)} os. · ${fmt(pr)}% w Polsce</small></span>`).join(" ")}</p>` : ""}</div>`,
      `${esc(d.zrodlo)}. <a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Serwis nazwisk</a>. Policzono ${fmt(d.nazwisk)} najczęstszych nazwisk.`);
  }
  async function surnames(g) {
    const d = await json("data/nazwiska-woj.json"), w = d?.woj?.[g.k.slice(0, 2)];
    if (!w?.topK) return "";
    const list = (a, unit) => `<ol class="nz-list">${a.slice(0, 10).map(([n, c, r]) => `<li><b>${esc(n)}</b><span>${fmt(c)} <small>${unit(r)}</small></span></li>`).join("")}</ol>`;
    const per = r => `${fmt(r, 1)} na 1000`;
    const seen = new Set(), ch = [...(w.chK || []), ...(w.chM || [])].filter(([n]) => !seen.has(n) && seen.add(n)).slice(0, 10);
    return section("users", `Najczęstsze nazwiska w województwie ${w.n}`, `<div class="ext-card"><p class="nz-note">To dane dla całego województwa, nie dla gminy. Rejestr PESEL nie publikuje nazwisk dla gmin.</p>
      <div class="nz-cols"><div><p class="ext-sub"><b>Kobiety</b></p>${list(w.topK, per)}</div><div><p class="ext-sub"><b>Mężczyźni</b></p>${list(w.topM || [], per)}</div></div>
      ${ch.length ? `<p class="ext-sub"><b>Nazwiska typowe dla regionu</b>: większość ich nosicieli w Polsce mieszka w tym województwie.</p><p>${ch.map(([n, c, p]) => `<span class="terr-chip">${esc(n)} <small>${fmt(p, 0)}% w woj.</small></span>`).join(" ")}</p>` : ""}</div>`,
      `Mieszkańcy z adresem zameldowania na pobyt stały. <a href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${esc(d.zrodlo)}</a>.`);
  }

  /* Energetyka w gminie: nazwy klastrów i spółdzielni, planowane farmy wiatrowe, biogazownie, małe instalacje OZE z rejestru URE,
     stacje GPZ i linie wysokich napięć. Przyciski „Pokaż na mapie” włączają warstwy z grupy Energetyka. */
  async function energy(g) {
    const d = (await json(`data/energia/${g.k.slice(0, 2)}.json`))?.gminy?.[g.k];
    if (!d) return section("lightning", "Energetyka w gminie", `<div class="ext-card"><p class="muted">Brak zarejestrowanych źródeł energii, klastrów i linii wysokiego napięcia w tej gminie.</p></div>`);
    const btn = (layer, label = "Pokaż na mapie") => `<button type="button" class="terr-map" data-gmina-map data-en-layer="${layer}">${Icons.svg("map-trifold")}<span>${label}</span></button>`;
    const sub = (title, layer) => `<p class="ext-sub en-sub"><b>${esc(title)}</b>${layer ? btn(layer) : ""}</p>`;
    const chips = [];
    const chip = (v, txt) => chips.push(`<span class="terr-chip"><b>${fmt(v)}</b> ${esc(txt)}</span>`);
    const pl = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c;
    if (d.turb) chip(d.turb, pl(d.turb, "działająca turbina wiatrowa", "działające turbiny wiatrowe", "działających turbin wiatrowych"));
    const plan = (d.farmy || []).reduce((a, f) => a + (f.t || 0), 0);
    if (plan) chip(plan, pl(plan, "planowana turbina", "planowane turbiny", "planowanych turbin"));
    if (d.bio) chip(d.bio.length, pl(d.bio.length, "biogazownia", "biogazownie", "biogazowni"));
    if (d.mioze) chip(d.mioze.n, pl(d.mioze.n, "mała instalacja OZE (URE)", "małe instalacje OZE (URE)", "małych instalacji OZE (URE)"));
    if (d.gpz_n) chip(d.gpz_n, pl(d.gpz_n, "stacja GPZ", "stacje GPZ", "stacji GPZ"));
    if (d.mag) chip(d.mag.length, pl(d.mag.length, "magazyn energii", "magazyny energii", "magazynów energii"));
    if (d.lad) chip(d.lad, pl(d.lad, "stacja ładowania", "stacje ładowania", "stacji ładowania"));
    const parts = [`<button type="button" class="bg-otworz" data-energia-plan="${g.k}">Zaplanuj energię tej gminy</button>`];
    const ark = !window.Dostep || window.Dostep.moze("ranking-oze") || g.k === window.Dostep.PRZYKLADY.strefy.k; // arkusz i strefy bez kodu tylko dla gminy przykładowej
    if (d.ocena) {
      const L = [["wiatr", "Elektrownie wiatrowe"], ["pv", "Farmy fotowoltaiczne"], ["biogaz", "Biogazownie"], ["spoldzielnia", "Spółdzielnia energetyczna"]];
      const col = v => v >= 70 ? "#2e7d32" : v >= 45 ? "#b26a00" : "#c62828";
      parts.push(`<p class="ext-sub en-sub"><b>Ocena pod inwestycje OZE</b>${ark ? `<a class="terr-map" href="oze.html?k=${g.k}">${Icons.svg("chart-bar")}<span>Arkusz</span></a>` : ""}</p><ul class="terr-list">` +
        L.filter(([t]) => d.ocena[t]).map(([t, n]) => { const [v, r, all] = d.ocena[t]; return `<li>${ark ? `<a href="oze.html?k=${g.k}&t=${t}">${esc(n)}</a>` : esc(n)}: <b style="color:${col(v)}">${v}/100</b><small>${fmt(r)}. miejsce z ${fmt(all)} gmin</small></li>`; }).join("") +
        `</ul><small class="muted">Średnia ważona: teren, zasób wiatru lub słońca, sieć, plan ogólny i inne.${ark ? " Wagi zmienisz w arkuszu." : ""}</small>`);
    }
    if (d.klastry || d.spoldz) {
      parts.push(sub("Wspólnoty energetyczne") + `<ul class="terr-list">${(d.klastry || []).map(n => `<li>${esc(n)}<small>klaster energii w rejestrze Prezesa URE</small></li>`).join("")}${(d.spoldz || []).map(n => `<li>${esc(n)}<small>spółdzielnia energetyczna w wykazie KOWR</small></li>`).join("")}</ul>`);
    }
    if (d.farmy) {
      parts.push(sub("Planowane farmy wiatrowe", "wiatr") + `<ul class="terr-list">${d.farmy.map(f => `<li>${esc(f.n || "Farma wiatrowa")}<small>${[f.t ? `${fmt(f.t)} ${pl(f.t, "turbina", "turbiny", "turbin")} w gminie` : "", f.mw ? `moc farmy do ${fmt(f.mw, f.mw % 1 ? 1 : 0)} MW` : "", f.h ? `wysokość do ${fmt(f.h)} m` : "", f.org || ""].filter(Boolean).join(" · ")}</small></li>`).join("")}</ul>`);
    }
    if (d.bio) parts.push(sub("Biogazownie rolnicze", "inne") + `<ul class="terr-list">${d.bio.map(([n, mw]) => `<li>${esc(n)}<small>${mw ? `${fmt(mw, 3)} MW` : ""}</small></li>`).join("")}</ul>`);
    if (d.mioze) {
      const M = d.mioze, T = [["pv_mw", "fotowoltaika", "#f9a825"], ["wiatr_mw", "wiatr", "#1565c0"], ["woda_mw", "woda", "#0097a7"], ["biogaz_mw", "biogaz", "#43a047"], ["biomasa_mw", "biomasa", "#8d6e63"], ["inne_mw", "inne", "#9e9e9e"]].filter(([k]) => M[k]);
      parts.push(sub("Małe instalacje OZE firm i rolników") + `<p>${fmt(M.n)} ${pl(M.n, "instalacja", "instalacje", "instalacji")} o łącznej mocy <b>${fmt(M.mw, 2)} MW</b>.</p>` +
        `<div class="terr-legend">${T.map(([k, n, c]) => `<span><i style="background:${c}"></i>${esc(n)} ${fmt(M[k], 2)} MW</span>`).join("")}</div>` +
        `<small class="muted">Rejestr wytwórców energii w małej instalacji (MIOZE) Prezesa URE, do 1 MW. Bez mikroinstalacji domowych.</small>`);
    }
    if (d.mag) parts.push(sub("Magazyny energii", "magazyny") + `<ul class="terr-list">${d.mag.map(m => `<li>${esc(m.n || (m.typ === "szczytowo-pompowy" ? "Elektrownia szczytowo-pompowa" : "Magazyn energii"))}<small>${[m.typ === "szczytowo-pompowy" ? "elektrownia szczytowo-pompowa" : "magazyn bateryjny", m.op || "", m.mw ? `${fmt(m.mw, m.mw % 1 ? 1 : 0)} MW` : "", m.mwh ? `${fmt(m.mwh, m.mwh % 1 ? 1 : 0)} MWh` : ""].filter(Boolean).join(" · ")}</small></li>`).join("")}</ul><small class="muted">OpenStreetMap. Rejestry URE nie podają położenia magazynów, lista może być niepełna.</small>`);
    if (d.lad) parts.push(sub("Elektromobilność", "ladowanie") + `<p><b>${fmt(d.lad)}</b> ${pl(d.lad, "ogólnodostępna stacja", "ogólnodostępne stacje", "ogólnodostępnych stacji")} ładowania samochodów elektrycznych.</p><small class="muted">Rejestr EIPA (UDT) i OpenStreetMap, 23.12.2026.</small>`);
    if (d.cie) parts.push(sub("Ciepłownictwo", "inne") + `<p>${Object.entries(d.cie).map(([r, n]) => `<span class="terr-chip"><b>${n}</b> ${esc(n === 1 ? r : r === "ciepłownia" ? pl(n, r, "ciepłownie", "ciepłowni") : r === "elektrociepłownia" ? pl(n, r, "elektrociepłownie", "elektrociepłowni") : r)}</span>`).join(" ")}</p>`);
    if (d.gpz_n || d.kv110 || d.kv220 || d.kv400) {
      const km = [["kv400", "400 kV"], ["kv220", "220 kV"], ["kv110", "110 kV"]].filter(([k]) => d[k]).map(([k, n]) => `<span class="terr-chip"><b>${fmt(d[k])} km</b> linii ${n}</span>`).join(" ");
      parts.push(sub("Sieć wysokich napięć", "wn") + (km ? `<p>${km}</p>` : "") + (d.gpz?.length ? `<ul class="terr-list en-gpz">${d.gpz.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : "") +
        `<small class="muted">OpenStreetMap, stan 2023. Długość linii liczona po trasach, linie wielotorowe mogą być liczone kilka razy.</small>`);
    }
    if (d.wiatr && d.wiatr[0]) {
      const [gm, ust, wyt, ochk, las = 0, pgl = 0, woda = 0, tw = wyt] = d.wiatr, pc = v => fmt(v / gm * 100, v / gm < .1 ? 1 : 0);
      parts.push(sub("Miejsce na elektrownie wiatrowe", ark && "wdost") + `<p>Poza strefami zakazu z ustawy wiatrakowej: <b>${fmt(ust)} ha</b> (${pc(ust)}% gminy). Lasy Państwowe ze 100 m odstępu zabierają z tego ${fmt(pgl)} ha, inne lasy ${fmt(las)} ha, a wody i miejsca cenne przyrodniczo ${fmt(woda)} ha. Zostaje <b>${fmt(tw)} ha</b> (${pc(tw)}%), w tym <b>${fmt(wyt)} ha</b> bez żadnych zastrzeżeń.${ochk ? ` Z tego ${fmt(ochk)} ha w obszarze chronionego krajobrazu.` : ""}</p>` +
        `<small class="muted">Obliczenia na podstawie ustawy o inwestycjach w zakresie elektrowni wiatrowych (Dz.U. 2024 poz. 317): 700 m od budynków mieszkalnych, zakaz w parkach narodowych (z pasem 10H), rezerwatach (z pasem 500 m), parkach krajobrazowych i obszarach Natura 2000, pas 480 m od linii 220 i 400 kV. Turbina 200 m. Ostrożniej niż w ustawie: poza każdym lasem i wodą, 100 m od Lasów Państwowych. Bez zastrzeżeń znaczy też ponad 200 m od lasów, rzek, potoków, jezior i stawów (wytyczne EUROBATS). Dane: BDOT10k (GUGiK), Bank Danych o Lasach, CRFOP (GDOŚ). Bez skrawków poniżej 1 ha.</small>`);
    }
    if (d.odb) {
      const e = Object.entries(d.odb).sort((a, b) => b[1] - a[1]), n = e.reduce((a, x) => a + x[1], 0);
      parts.push(sub("Duzi odbiorcy energii", "odb") + `<p>${e.map(([r, k]) => `<span class="terr-chip">${esc(r)}: <b>${fmt(k)}</b></span>`).join(" ")}</p><small class="muted">${fmt(n)} ${pl(n, "obiekt", "obiekty", "obiektów")} z kompleksów przemysłowo-gospodarczych BDOT10k (GUGiK): potencjalni odbiorcy energii z lokalnych źródeł.</small>`);
    }
    if (d.pog) {
      const p = d.pog, ha = d.pog_oze_ha, st = { uchwalony: "uchwalony", projekt: "w opracowaniu", brak: "brak w Geoportalu" }[p.stan] || p.stan;
      parts.push(sub("Plan ogólny gminy", ha && (ha[0] || ha[1]) ? "pog" : "") + `<p>Stan: <b>${esc(st)}</b>${p.od ? ` (${esc(p.od)})` : ""}.${ha && (ha[0] || ha[1]) ? ` Strefy dopuszczające instalacje OZE: <b>${fmt(ha[0] || ha[1])} ha</b>${ha[0] ? "" : " w projekcie"}.` : ""}</p>`);
    }
    return section("lightning", "Energetyka w gminie", `<div class="ext-card">${chips.length ? `<p>${chips.join(" ")}</p>` : ""}${parts.join("")}</div>`,
      `Źródła: Prezes URE (rejestr klastrów energii, rejestr MIOZE, koncesje), KOWR (spółdzielnie energetyczne, biogazownie rolnicze), UDT (EIPA), GDOŚ i RDOŚ (decyzje środowiskowe, zestawienie bazamocy.pl), Geoportal GUGiK (plany ogólne), GUGiK (BDOT10k), GDOŚ (CRFOP), OpenStreetMap (sieć wysokich napięć, magazyny energii). Stan ${esc((await json(`data/energia/${g.k.slice(0, 2)}.json`))?.stan || "")}.`);
  }

  async function fill(g, el, category, lud) {
    if (!el || !g) return;
    const woj = g.k.slice(0, 2);
    const nspDoc = await json(`data/nsp/${woj}.json`);
    const N = nspDoc?.gminy?.[g.k] || null, PL = nspDoc?.pl || null;
    let html = "";
    if (category === "Ludność") html = (await timeline(g)) + (await forecast(g)) + nspSections(g, N, PL, /Wykształcenie \(Spis|Praca \(Spis/) + (await surnamesPow(g)) + (await surnames(g));
    else if (category === "Migracje") html = await migration(g, N, PL);
    else if (category === "Dojazdy") html = await commute(g, lud);
    else if (category === "Rodziny") html = nspSections(g, N, PL, /Gospodarstwa domowe|Stan cywilny/);
    else if (category === "Warunki życia") html = housing(g, N, PL);
    else if (category === "Energia i ciepło") html = await energy(g);
    if (!el.isConnected) return;
    el.insertAdjacentHTML("beforeend", html);
    bindLines(el); bindForecast(el, g); bindTimeline(el); bindMig(el); bindCommute(el);
  }
  window.GminaExtra = { fill, showFlows };
})();
