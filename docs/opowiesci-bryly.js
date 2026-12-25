/* Wiatraki 3D stawiane na mapie w prawdziwych miejscach (WebGL2, bez bibliotek). Makiety domów to obrazy, patrz `kadry` w opowiesci-symulacje.js. */
window.OPOWIESCI_BRYLY = (function () {
  "use strict";
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), od = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const wek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], jed = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
  const los = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };
  const BAL = 1, CEG = 2, DES = 3, BLA = 4, TEK = 5, LIS = 6, SZY = 7, WOD = 8, STR = 9, GON = 10, DRE = 11, TRA = 12, ZIE = 13; // wzory: bale, cegła, deski, blacha, napis, liście, szyba, woda, strzecha, gont albo dachówka, drewno okrągłe, trawa, ziemia

  /* ---------- klocki ---------- */
  function Model(R) {
    const cz = []; let P = null;
    const w3 = (q, n, k, w, u) => P.v.push(q[0], q[1] + (m.y0 || 0), q[2], ...n, ...k, w, ...u);
    /* gładka powierzchnia: normalna w każdym rogu osobno */
    const gl4 = (p, n, c, w, u) => { const k = typeof c === "string" ? hex(c) : c; for (const j of [0, 1, 2, 0, 2, 3]) w3(p[j], n[j], k, w, u[j]); };
    /* listek widoczny z obu stron, cieniowany jak cała korona; k: kolor w każdym rogu */
    const lisc = (p, n, k) => { for (const j of p.length < 4 ? [0, 1, 2, 2, 1, 0] : [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) w3(p[j], n, k[j], LIS, [0, 0]); };
    const f = (p, c, w = 0, uv) => { const n = jed(wek(od(p[1], p[0]), od(p[2], p[0]))), k = typeof c === "string" ? hex(c) : c, poz = Math.abs(n[1]) > .98, s = poz ? [1, 0, 0] : jed([n[2], 0, -n[0]]), g = wek(n, s), sk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      for (let i = 1; i < p.length - 1; i++) for (const j of [0, i, i + 1]) { const q = m.y0 ? [p[j][0], p[j][1] + m.y0, p[j][2]] : p[j], t = uv ? uv[j] : [sk(q, s), sk(q, g)]; P.v.push(...q, ...n, ...k, w, ...t); } };
    const m = {
      R, cz, dym: [],
      cz1(o, rys) { P = { v: [], jak: "rosnie", dl: .05, y: 0, ...o }; rys(); P.v = new Float32Array(P.v); cz.push(P); return m; },
      sciana: f,
      box(x0, y0, z0, x1, y1, z1, c, w) { const a = [x0, y0, z1], b = [x1, y0, z1], d = [x1, y1, z1], e = [x0, y1, z1], A = [x0, y0, z0], B = [x1, y0, z0], D = [x1, y1, z0], E = [x0, y1, z0]; f([a, b, d, e], c, w); f([B, A, E, D], c, w); f([b, B, D, d], c, w); f([A, a, e, E], c, w); f([e, d, D, E], c, w); },
      /* graniastosłup albo ostrosłup o n bokach */
      slup(cx, cz_, r0, r1, y0, y1, n, c, w = 0, a0 = 0) { const p = (r, y, i) => [cx + Math.cos(a0 + i / n * 6.28319) * r, y, cz_ - Math.sin(a0 + i / n * 6.28319) * r]; if (n >= 7 && w !== CEG && w !== BLA) { const d = r0 - r1, h = y1 - y0, l = Math.hypot(d, h), nn = i => { const a = a0 + i / n * 6.28319; return [Math.cos(a) * h / l, d / l, -Math.sin(a) * h / l]; }; for (let i = 0; i < n; i++) gl4([p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)], [nn(i), nn(i + 1), nn(i + 1), nn(i)], c, w, [[i * 6.28 / n * r0, y0], [(i + 1) * 6.28 / n * r0, y0], [(i + 1) * 6.28 / n * r0, y1], [i * 6.28 / n * r0, y1]]); }
        else for (let i = 0; i < n; i++) f(r1 ? [p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)] : [p(r0, y0, i), p(r0, y0, i + 1), [cx, y1, cz_]], c, w); if (r1) f(Array.from({ length: n }, (_, i) => p(r1, y1, i)), c, 0); },
      /* gładka elipsoida, obrócona o kąt k w pionie */
      elip(x, y, z, rx, ry, rz, c, k = 0, w = 0, a = 7, b = 10) { const ck = Math.cos(k), sk = Math.sin(k), p = (i, j) => { const v = -1.5708 + i / a * 3.14159, h = j / b * 6.28319, e = [Math.cos(v) * Math.cos(h), Math.sin(v), -Math.cos(v) * Math.sin(h)], o = (X, Y, Z) => [X * ck - Y * sk, X * sk + Y * ck, Z], q = o(e[0] * rx, e[1] * ry, e[2] * rz), n = jed(o(e[0] / rx, e[1] / ry, e[2] / rz)); return [[x + q[0], y + q[1], z + q[2]], n, [h * rx, v * ry]]; };
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; gl4(q.map(v => v[0]), q.map(v => v[1]), c, w, q.map(v => v[2])); } },
      kula(x, y, z, r, c, s = 1) { m.elip(x, y, z, r, r * s, r, c); },
    };
    return m;
  }

  const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float w;layout(location=4)in vec2 u;uniform mat4 M;uniform float cien;out vec3 N,C;out vec2 U;flat out int W;
void main(){vec3 q=p;if(cien>.5){q=vec3(p.x-p.y*.42,.09,p.z+p.y*-.34);}gl_Position=M*vec4(q,1.);N=n;C=c;U=u;W=int(w+.5);}`;
  const FS = `#version 300 es
precision highp float;in vec3 N,C;in vec2 U;flat in int W;uniform float cien;uniform sampler2D T;out vec4 o;
float ln(float x,float s,float g){float d=abs(fract(x/s)-.5)*s,f=fwidth(x);return (1.-smoothstep(g,g+f,s*.5-d))*clamp(1.4-f*3./s,0.,1.);}
void main(){if(cien>.5){o=vec4(.09,.14,.09,.26);return;}vec3 n=normalize(N),k=C;
if(W==1)k*=1.-.34*ln(U.y,.42,.03);else if(W==2){float r=floor(U.y/.34);k*=1.-.05*fract(sin(r*12.9+floor((U.x+r*.42)/.84)*78.2)*437.);k=mix(k,vec3(.86,.78,.7),.42*max(ln(U.y,.34,.02),ln(U.x+r*.42,.84,.02)));}else if(W==3)k*=1.-.22*ln(U.x,.3,.025);else if(W==4)k*=1.-.2*ln(U.x,.9,.04);else if(W==5)k=texture(T,U).rgb;
float l=max(dot(n,normalize(vec3(.62,.86,.5))),0.),h=n.y*.5+.5;o=vec4(k*(vec3(.5,.55,.63)*(.62+.38*h)+vec3(.66,.6,.5)*l),1.);if(cien<-.5)o.rgb=min(o.rgb*1.22,1.);}`;
  /* Warstwa mapy z wiatrakami w prawdziwych miejscach. Powiększone kilka razy, żeby było je widać z daleka. */
  function wiatraki(id, pkt, bezRuchu, dawny) {
    const W = dawny ? 215 : 520, R = dawny ? 165 : 270, X = l => (l + 180) / 360, Y = a => (1 - Math.asinh(Math.tan(a * Math.PI / 180)) / Math.PI) / 2, wieza = Model(1), sm = Model(1); let A = null, uM, uC, b1, b2, mapa = null, ros = pkt.map(() => 0);
    /* Dawny holender: ceglany cokół, ośmioboczna wieża pod ciemnym gontem, obrotowa głowica i cztery drewniane śmigi z kratą. Wzór: wiatrak w Palczewie. */
    if (dawny) { wieza.cz1({ od: 0 }, () => { wieza.slup(0, 0, 74, 70, 0, 44, 8, "#a5533c", CEG, .39); wieza.slup(0, 0, 92, 92, 42, 47, 8, "#7d6248", 0, .39); wieza.slup(0, 0, 68, 42, 47, W - 22, 8, "#4d443d", DES, .39); wieza.box(-40, W - 24, -52, 40, W + 8, 44, "#3a322d", DES); const g = [[-44, W + 8, 50], [44, W + 8, 50], [44, W + 8, -58], [-44, W + 8, -58], [0, W + 54, 40], [0, W + 40, -52]]; for (const q of [[g[0], g[1], g[4]], [g[1], g[2], g[5], g[4]], [g[2], g[3], g[5]], [g[3], g[0], g[4], g[5]]]) wieza.sciana(q, "#5c4a3c"); wieza.box(-11, 0, 70, 11, 32, 77, "#2f5d49"); for (const y of [80, 125]) wieza.box(-7, y, 58 - (y - 47) * .16, 7, y + 17, 66 - (y - 47) * .16, "#e9e2d0"); });
      sm.cz1({ od: 0 }, () => { sm.box(-9, -9, 40, 9, 9, 72, "#2e2723"); for (let i = 0; i < 4; i++) { const a = i * 1.5708, c = Math.cos(a), q = Math.sin(a), b = (r0, w0, r1, w1, z, k) => { const p = [[r0, w0], [r1, w0], [r1, w1], [r0, w1]].map(([r, w]) => [c * r - q * w, q * r + c * w, z]); sm.sciana(p, k); sm.sciana([...p].reverse(), k); }; b(0, -3.5, R, 3.5, 70, "#4a3626"); b(34, 6, R, 32, 66, "#e8dcc0"); for (let j = 0; j <= 8; j++) b(34 + j * (R - 36) / 8, 3, 36 + j * (R - 36) / 8 + 1, 33, 68, "#6d4f36"); b(34, 31, R, 34, 68, "#6d4f36"); b(34, 17, R, 19, 68, "#6d4f36"); } }); }
    else { wieza.cz1({ od: 0 }, () => { wieza.slup(0, 0, 19, 10, 0, W, 12, "#f4f6f7"); wieza.box(-11, W - 9, -30, 11, W + 13, 14, "#e4e8ea"); wieza.slup(0, 0, 46, 44, 0, 3, 16, "#cfc7b4"); });
    sm.cz1({ od: 0 }, () => { for (let i = 0; i < 3; i++) { const a = i * 2.0944, c = Math.cos(a), q = Math.sin(a), p = (r, w, z) => [c * r - q * w, q * r + c * w, z], K = [[8, 6], [50, 17], [R, 3]]; for (let k = 0; k < 2; k++) { const [r, w] = K[k], [t, v] = K[k + 1], f = [p(r, -w, 22), p(t, -v, 22), p(t, v, 22), p(r, w, 22)], g = f.map(x => [x[0], x[1], 17]); sm.sciana(f, "#ffffff"); sm.sciana([...g].reverse(), "#dfe5e8"); sm.sciana([g[0], g[1], f[1], f[0]], "#ccd4d8"); sm.sciana([f[3], f[2], g[2], g[3]], "#ccd4d8"); } } sm.kula(0, 0, 18, 14, "#e4e8ea"); }); }
    const v1 = new Float32Array(wieza.cz[0].v), v2 = new Float32Array(sm.cz[0].v), t0 = performance.now(); let stoi = null, prze = 0;
    const M4 = (m, x, y, s, sy, h) => { const o = new Float32Array(16), K = [[s, 0, 0], [0, 0, s * sy], [0, s, 0], [x, y, s * h]]; // kolumny: oś x modelu, oś y (w górę), oś z (na południe), przesunięcie
      for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) o[i * 4 + r] = m[r] * K[i][0] + m[4 + r] * K[i][1] + m[8 + r] * K[i][2] + (i === 3 ? m[12 + r] : 0); return o; };
    return { wzrost(a) { ros = a; }, stoj(on) { if (on === (stoi !== null)) return; if (on) stoi = performance.now(); else { prze += performance.now() - stoi; stoi = null; mapa?.triggerRepaint(); } }, warstwa: { id, type: "custom", renderingMode: "3d",
      onAdd(m, gl) { mapa = m; const w2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext; if (!w2) return; const pr = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, q); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
        A = pr(VS, FS); uM = gl.getUniformLocation(A, "M"); uC = gl.getUniformLocation(A, "cien"); [b1, b2] = [v1, v2].map(v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); return b; }); },
      onRemove(m, gl) { if (A) { gl.deleteProgram(A); gl.deleteBuffer(b1); gl.deleteBuffer(b2); A = null; } },
      render(gl, arg) { if (!A) return; const m = arg.length ? arg : arg.defaultProjectionData.mainMatrix, kat = bezRuchu ? .5 : -((stoi ?? performance.now()) - t0 - prze) / 1100, po = Math.max(1, Math.min(2.6, 2 ** (12.8 - mapa.getZoom()))); gl.useProgram(A); gl.uniform1f(uC, -1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); // z daleka większe gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
        const atr = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [3, 24], [1, 36], [2, 40]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); }; gl.bindVertexArray?.(null);
        for (const [b, v, sm_] of [[b1, v1, 0], [b2, v2, 1]]) { atr(b); pkt.forEach(([x, y], i) => { const k = ros[i]; if (!k || (sm_ && k < 1)) return; const s = po / (40075016.7 * Math.cos(y * Math.PI / 180)); let q = M4(m, X(x), Y(y), s, sm_ ? 1 : k, sm_ ? W : 0);
          if (sm_) { const a = kat + i * .8, c = Math.cos(a), n = Math.sin(a), o = new Float32Array(q); for (let r = 0; r < 4; r++) { o[r] = q[r] * c + q[4 + r] * n; o[4 + r] = -q[r] * n + q[4 + r] * c; } q = o; } gl.uniformMatrix4fv(uM, false, q); gl.drawArrays(gl.TRIANGLES, 0, v.length / 12); }); }
        if (!bezRuchu && stoi === null) mapa.triggerRepaint(); } } };
  }
  return { wiatraki };
})();
