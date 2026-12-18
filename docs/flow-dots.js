/* Płynące kropki na łukach (dojazdy do pracy): rysowane na osobnym płótnie nad mapą, a nie przez setData.
   Źródło GeoJSON odświeżane 25–30 razy na sekundę zatykało wątek kafli MapLibre i animacja się zacinała. */
(function () {
  "use strict";
  /* lines: [{ c: [[lng, lat], …], w: szerokość łuku, col: kolor, on?: () => bool }]; zwraca funkcję zatrzymującą. */
  function start(map, lines) {
    const host = map.getCanvasContainer(), cv = document.createElement("canvas"), ctx = cv.getContext("2d");
    cv.className = "flow-dots"; cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    map.getCanvas().after(cv);
    const L = lines.map((x, j) => ({ ...x, n: Math.max(2, Math.round(1 + x.w / 1.8)), r: 1.9 + x.w * .3, ms: 5200 - x.w * 170, ph: (j * .37) % 1, xy: null, len: null, sum: 0 }));
    let raf = 0, dirty = true, W = 0, H = 0, dpr = 1, alive = true;
    const size = () => { const b = map.getContainer(); dpr = Math.min(2, window.devicePixelRatio || 1); W = b.clientWidth; H = b.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px"; dirty = true; };
    const moved = () => { dirty = true; };
    const project = () => { dirty = false;
      for (const l of L) { l.xy = l.c.map(p => { const q = map.project(p); return [q.x, q.y]; }); l.len = [0]; l.sum = 0;
        for (let i = 1; i < l.xy.length; i++) { l.sum += Math.hypot(l.xy[i][0] - l.xy[i - 1][0], l.xy[i][1] - l.xy[i - 1][1]); l.len.push(l.sum); } } };
    const t0 = performance.now();
    const tick = now => {
      if (!alive) return; raf = requestAnimationFrame(tick);
      if (!cv.isConnected) { stop(); return; }
      if (dirty) project();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1.8; ctx.fillStyle = "#fff";
      for (const l of L) {
        if (l.sum < 14 || (l.on && !l.on())) continue; ctx.strokeStyle = l.col;
        let i = 1; const base = ((now - t0) / l.ms + l.ph) % 1, us = [];
        for (let k = 0; k < l.n; k++) us.push((base + k / l.n) % 1);
        us.sort((a, b) => a - b);
        for (const u of us) { const d = u * l.sum; while (i < l.len.length - 1 && l.len[i] < d) i++;
          const a = l.xy[i - 1], b = l.xy[i], f = (d - l.len[i - 1]) / Math.max(.001, l.len[i] - l.len[i - 1]), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
          if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
          ctx.globalAlpha = Math.min(1, u * 7, (1 - u) * 7); ctx.beginPath(); ctx.arc(x, y, l.r, 0, 6.2832); ctx.fill(); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    };
    function stop() { if (!alive) return; alive = false; cancelAnimationFrame(raf); map.off("move", moved); map.off("resize", size); cv.remove(); }
    size(); map.on("move", moved); map.on("resize", size); raf = requestAnimationFrame(tick);
    return stop;
  }
  /* Łuk od a do b; droga powrotna wygina się w drugą stronę, więc wyjazdy i przyjazdy nie leżą na sobie. */
  function arc(a, b, bend = .18, steps = 32) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], cx = mx - dy * bend * 1.5, cy = my + dx * bend / 1.5, pts = [];
    for (let i = 0; i <= steps; i++) { const t = i / steps; pts.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * b[1]]); }
    return pts;
  }
  window.FlowDots = { start, arc, OUT: "#f76707", IN: "#1c7ed6" };
})();
