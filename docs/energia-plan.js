/* Planer energii gminy: wybierasz gminę (najwyżej trzy sąsiednie), a planer liczy godzina po godzinie, ile jej prądu dadzą
   słońce, wiatr, biogaz i magazyn. Na wierzchu jest prosta odpowiedź i trzy gotowe zestawy, reszta rozwija się po dotknięciu pytania.
   Otwiera go skrót w widoku Analityk energii, [data-energia-plan] albo adres ?energia=kod.kod,zużycie,słońce,wiatraki,biogaz,magazyn.
   Dane: data/energia-plan/gminy.json (g: kod, nazwa, rodzaj 1 miasto 2 wieś 3 miejsko-wiejska, ludność, MWh domów, MWh usług, MWh rolnictwa,
   kWh z 1 kWp, wiatr 100 m w m/s, MW małych instalacji, wiatraki, sąsiedzi, teren pod wiatr w ha: po ustawie, zabrany przez las, przez pas 100 m od Lasów Państwowych, przez wody z pasem, reszta, z tego bez zastrzeżeń; v: średni wiatr z danych godzinowych),
   Działki gminne (gminne.js, z osobnym kodem na jeden dzień): mają pierwszeństwo przy wyborze miejsc i własny gotowy zestaw.
   data/energia-plan/<województwo>.bin: po 8760 bajtów zużycia w kraju, mocy słońca i wiatru (m/s razy 8), godziny 2025 r. w UTC. */
window.EnergiaPlan = (() => {
  "use strict";
  const app = window.PLOTS, map = app?.map; if (!map) return null;
  const esc = app.esc, ic = n => window.Icons?.svg(n) || "", $ = q => box.querySelector(q), fmt = (v, d = 0) => (+v).toLocaleString("pl-PL", { maximumFractionDigits: d });
  const H = 8760, TURB = 3, BIOH = 8000, SPR = Math.sqrt(.88), MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"], DNI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const MIESIACE = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"], DN = ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"];
  const DOP = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  const ZR = [["bio", "Biogaz", "#3f9b57"], ["wi", "Wiatr", "#1f78c1"], ["pv", "Słońce", "#f0b000"], ["mag", "Z magazynu", "#5b3a8c"]];
  const WOJ = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", 10: "łódzkie", 12: "małopolskie", 14: "mazowieckie", 16: "opolskie", 18: "podkarpackie", 20: "podlaskie", 22: "pomorskie", 24: "śląskie", 26: "świętokrzyskie", 28: "warmińsko-mazurskie", 30: "wielkopolskie", 32: "zachodniopomorskie" }, TYP = { 1: "miasto", 2: "gmina wiejska", 3: "gmina miejsko-wiejska" };
  const css = `
body.energia-on :is(#panel,.side-mods,#collapse,#search,#mpKamerdyner,.urz-pin,.urz-panel,.ext-chip,.distance-fab){display:none!important}
.ep[hidden],.ep [hidden]{display:none!important}
.ep{position:fixed;z-index:7;left:calc(20px + env(safe-area-inset-left,0px));top:78px;width:410px;max-height:calc(100dvh - 98px);overflow:auto;box-sizing:border-box;padding:18px;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 8px 30px rgba(20,30,40,.18);font:15px/1.45 var(--ui);overscroll-behavior:contain;scrollbar-width:thin}
.ep button,.ep input{font:inherit;color:inherit}.ep button{cursor:pointer;touch-action:manipulation}.ep svg{fill:currentColor}
.ep-g{display:flex;align-items:flex-start;gap:10px}.ep-g>div{flex:1;min-width:0}.ep h2{margin:0;font-size:23px;line-height:1.15;letter-spacing:-.02em}.ep-g p{margin:4px 0 0;color:#565b66;font-size:14px}
.ep-x{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;border-radius:50%;background:#eef1f3;display:grid;place-items:center}.ep-x svg{width:18px;height:18px}
.ep-e{display:block;margin:16px 0 5px;font-size:13.5px;font-weight:600;color:#3d434c}.ep h3{margin:20px 0 6px;font-size:16px;font-weight:650}
.ep-s{position:relative;margin-top:12px}.ep-s input,.ep-w input{width:100%;box-sizing:border-box;min-height:44px;padding:0 13px;border:1px solid #cfd5da;border-radius:13px;background:#fff;font-size:16px}
.ep-l{margin:4px 0 0;padding:0;list-style:none}.ep-l button{display:block;width:100%;min-height:44px;padding:6px 12px;border:0;border-radius:10px;background:none;text-align:left}.ep-l button:hover,.ep-l button:focus-visible{background:#eef1f3}.ep-l small{display:block;color:#6b7078;font-size:12.5px}
.ep-c{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.ep-c button{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:#dfe8ec;color:#254b5d;font-weight:650;font-size:14.5px}.ep-c svg{width:14px;height:14px}.ep-c .do{background:#fff;box-shadow:inset 0 0 0 1px #b9c5cc}.ep-c .do[aria-pressed=true]{background:#306078;color:#fff}
.ep-p{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;border-radius:14px;background:#eef1f3}.ep-p button{min-height:40px;padding:0 4px;border:0;border-radius:11px;background:none;font-size:14px;font-weight:600;color:#4a515c;line-height:1.15}.ep-p button[aria-pressed=true]{background:#306078;color:#fff}
.ep-w{display:grid;grid-template-columns:130px 1fr;gap:10px;align-items:center;margin-top:8px;font-size:14px;color:#565b66}
.ep-m{margin-top:14px}.ep-m strong{display:block;font-size:32px;line-height:1.1;letter-spacing:-.02em;color:#254b5d}.ep-m p{margin:5px 0 0;color:#3d434c;font-size:14.5px}
.ep-r{display:grid;grid-template-columns:22px 1fr auto;gap:0 8px;align-items:center;margin-top:8px;font-size:14.5px}.ep-r svg{width:20px;height:20px;color:var(--c)}.ep-r output{font-weight:650;white-space:nowrap}.ep-r input{grid-column:1/-1;width:100%;height:30px;margin:0;accent-color:#306078;cursor:pointer;touch-action:pan-y}
.ep-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;padding:0 12px;border:0;border-radius:13px;background:#eef1f3;font-weight:650!important;font-size:14.5px!important}.ep-b svg{width:18px;height:18px}.ep-b.gl{background:#306078;color:#fff}.ep-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.ep-k{position:relative;margin-top:10px}.ep-k svg{display:block;width:100%;height:auto;touch-action:pan-y}.ep-k text{font:11.5px var(--ui);fill:#565b66}
.ep-dm svg{display:block;width:100%;height:auto;margin-top:12px}.ep-n b{font-weight:650;color:#1b1e24}
.ep-pl{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;margin-top:8px}.ep-pl button{display:flex;flex-direction:column;justify-content:space-between;gap:3px;min-height:64px;padding:9px 11px;border:0;border-radius:14px;background:#eef1f3;text-align:left;font-size:13.5px;line-height:1.2;font-weight:600;color:#3d434c}.ep-pl b{font-size:19px;line-height:1.1;color:#254b5d}.ep-pl button[aria-pressed=true]{background:#306078;color:#fff}.ep-pl [aria-pressed=true] b{color:#fff}
.ep-rs small{color:#6b7078;font-weight:400;font-size:13px;white-space:nowrap}.ep-rs:not(.su) input{display:none}.ep-rs:not(.su) .ep-r.zero{display:none}
.ep details.ep-f{margin:0}.ep details.ep-f:first-of-type{margin-top:16px}.ep .ep-f>summary{min-height:58px;gap:10px;padding:8px 0;box-sizing:border-box;list-style:none;color:#1b1e24}.ep-f>summary::-webkit-details-marker{display:none}.ep-f>summary>span{flex:1;min-width:0}.ep-f>summary b{display:block;font-size:15.5px;font-weight:650;line-height:1.25}.ep-f>summary small{display:block;margin-top:2px;font-size:14px;font-weight:400;line-height:1.35;color:#565b66}.ep-f>summary svg{flex:none;width:18px;height:18px;color:#306078;transition:transform .2s}.ep-f[open]>summary svg{transform:rotate(180deg)}.ep .ep-f>div{padding:2px 0 16px}.ep .ep-f p{margin:0 0 10px;color:#3d434c;font-size:14.5px;line-height:1.45}
.ep-kl{display:flex;align-items:center;gap:3px;margin:8px 0 0;font-size:13px;color:#3d434c}.ep-kl i{width:22px;height:12px;border-radius:3px;background:var(--c)}.ep-kl span:first-child{margin-right:6px}.ep-kl span:last-child{margin-left:6px}
.ep-zn{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#fff;color:var(--c);box-shadow:0 0 0 2px var(--c),0 2px 8px rgba(20,30,40,.3);pointer-events:none}.ep-zn svg{width:22px;height:22px;fill:currentColor}.ep-zn.wi{width:30px;height:30px}@media(max-width:767px){.ep-zn,.ep-zn.wi{width:27px;height:27px}.ep-zn svg{width:17px;height:17px}}.ep-zn.wi.duzo{width:20px;height:20px;box-shadow:0 0 0 1.5px var(--c)}.ep-zn.duzo svg{width:14px;height:14px}
.ep-d{position:absolute;top:0;z-index:1;padding:7px 10px;border-radius:10px;background:#1b1e24;color:#fff;font-size:12.5px;line-height:1.45;pointer-events:none;white-space:nowrap}.ep-d i{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:2px;background:var(--c)}
.ep-n{display:flex;flex-wrap:wrap;gap:3px 14px;margin:6px 0 0;padding:0;list-style:none;font-size:13px;color:#3d434c}.ep-n i{display:inline-block;width:11px;height:11px;margin-right:6px;border-radius:3px;background:var(--c);vertical-align:-1px}.ep-n .l i{height:3px;width:15px;vertical-align:3px}
.ep-t{width:100%;border-collapse:collapse;font-size:14px}.ep-t td{padding:6px 0;border-bottom:1px solid #eceef1;vertical-align:baseline}.ep-t td:last-child{text-align:right;font-weight:650;white-space:nowrap;padding-left:10px}.ep-t small{display:block;color:#6b7078;font-size:12.5px;font-weight:400}
.ep-pl.cz{grid-auto-flow:row;grid-template-columns:1fr 1fr}.ep-gl{margin:0 0 10px;padding:0;list-style:none}.ep-gl button{display:flex;gap:10px;align-items:center;justify-content:space-between;width:100%;min-height:48px;padding:7px 0;border:0;border-bottom:1px solid #eceef1;background:none;text-align:left;font-size:14px}.ep-gl small{display:block;color:#6b7078;font-size:12.5px}.ep-gl b{flex:none;font-weight:650}.ep-zn.gm{background:#d9480f;color:#fff;box-shadow:0 0 0 2px #fff,0 2px 8px rgba(20,30,40,.4)}
.ep-wt:not(:empty){margin:0 0 12px}
.ep-o{margin:4px 0 0;padding:0;list-style:none}.ep-o li{display:flex;gap:9px;padding:5px 0;font-size:14.5px;line-height:1.4}.ep-o svg{flex:none;width:20px;height:20px;margin-top:1px}.ep-o .ok svg{color:#2b8a3e}.ep-o .uw svg{color:#c77700}.ep-o .zle svg{color:#c92a2a}
.ep details{margin-top:14px;border-top:1px solid #e6e8ec}.ep summary{min-height:44px;display:flex;align-items:center;font-size:14px;font-weight:600;color:#254b5d;cursor:pointer}.ep details p{margin:0 0 8px;color:#565b66;font-size:13px;line-height:1.5}.ep-u{margin:8px 0 0;color:#6b7078;font-size:13px;line-height:1.45}
.ep :is(button,input,summary):focus-visible{outline:3px solid #30607866;outline-offset:1px}
@media(max-width:767px){.ep{left:8px;right:8px;top:auto;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:auto;max-height:52dvh;padding:12px 14px;border-radius:18px}.ep h2{font-size:19px}.ep.ma .ep-g p{display:none}.ep-g{align-items:center}
 body.energia-on.layers-open .ep{display:none}body.energia-on :is(.fabs,.maplibregl-ctrl-top-right){display:none!important}}
html:not(.no-anim):not(.bez-ruchu) .ep:not([hidden]){animation:ep .3s cubic-bezier(.2,1,.4,1)}@keyframes ep{from{opacity:0;transform:translateY(12px)}}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
  let box = null, okno = null, on = false, D = null, W = [], godz = null, czyje = "u", wlasne = 500, Z = { pv: 0, wi: 0, bio: 0, mag: 0 }, X = { pv: 1, wi: 1, bio: 1, mag: 1 }, okres = "rok", dod = false, wyn = null, ter = null, plany = null, plan = "naj", reczne = false, otw = new Set(), znaki = [], udzialy = null, bylo = null, schowane = [], nr = 0, t = 0, rf = 0, osie = null, GM = null, gmStan = "";
  const mobil = () => innerWidth < 768, ruch = () => document.documentElement.classList.contains("bez-ruchu") ? 0 : 900;
  const margines = () => mobil() ? { top: 100, left: 16, right: 16, bottom: (box?.offsetHeight || 300) + 84 } : { top: 40, right: 80, bottom: 40, left: 460 };
  const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
  const FC = f => ({ type: "FeatureCollection", features: f });
  const en = v => v < 995 ? `${fmt(v, v < 10 ? 1 : 0)}\u00a0MWh` : `${fmt(v / 1000, v < 1e5 ? 1 : 0)}\u00a0GWh`, moc = v => !v ? "0" : v < .995 ? `${fmt(v * 1000)}\u00a0kW` : `${fmt(v, 1)}\u00a0MW`, proc = v => `${fmt(Math.round(v * 100))}%`;
  const ladna = v => { const p = 10 ** Math.floor(Math.log10(v)), q = v / p; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 3 ? 3 : q <= 5 ? 5 : 10) * p; };

  /* ---------- dane ---------- */
  const js = u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); });
  let czek = null; const G = new Map();
  const dane = () => czek ||= Promise.all([js("data/energia-plan/gminy.json?v=2"), js("data/biogaz/poglowie.json?v=1"), js("data/biogaz/gpz.json?v=1"), window.MunicipalityContext.ready()]).then(([d, p, g, k]) => (D = { ...d, p, gpz: g, k: new Map(k.map(f => [f.id, f])), po: new Map(d.g.map((q, i) => [q[0], i])) })).catch(e => { czek = null; throw e; });
  const godziny = w => { if (!G.has(w)) G.set(w, fetch(`data/energia-plan/${w}.bin?v=1`).then(r => { if (!r.ok) throw Error(w); return r.arrayBuffer(); }).then(b => { const a = new Uint8Array(b), s = i => { let n = 0; for (let j = i * H; j < (i + 1) * H; j++) n += a[j]; return n; }; return { a, sz: s(0), sp: s(1) }; }).catch(e => { G.delete(w); throw e; })); return G.get(w); };
  const suma = i => W.reduce((s, q) => s + D.g[q][i], 0), potrzeba = () => czyje === "w" ? wlasne : suma(4) + (czyje === "u" ? suma(5) + suma(6) : 0);
  const srednia = i => W.reduce((s, q) => s + D.g[q][i], 0) / W.length;
  /* krzywa mocy typowego wiatraka na lądzie, z 13% strat; wiatr godzinowy skalowany do średniej z atlasu wiatru dla gminy */
  const wiatrak = v => v < 3 || v > 25 ? 0 : Math.min(1, (v ** 3 - 27) / (10.8 ** 3 - 27)) * .87;
  let krzywa = null, krzywaK = 0;
  const wspolcz = () => { const k = srednia(8) / D.v[D.g[W[0]][0].slice(0, 2)]; if (k !== krzywaK) { krzywaK = k; krzywa = Float32Array.from({ length: 256 }, (_, i) => wiatrak(i / 8 * k)); } return krzywa; };
  /* rok godzina po godzinie; zwraca sumy, a z `pelne` także przebieg */
  function symuluj(z, rok, pelne) {
    const { a, sz, sp } = godz, K = wspolcz(), kz = rok / sz, kp = z.pv * srednia(7) / sp, kw = z.wi * TURB, b = z.bio * BIOH / H, cap = z.mag, mocM = cap / 2, S = pelne ? { zu: new Float32Array(H), pv: new Float32Array(H), wi: new Float32Array(H), bio: new Float32Array(H).fill(b), mag: new Float32Array(H), br: new Float32Array(H) } : null;
    let e = cap / 2, pro = 0, wpr = 0, brak = 0, poz = 0, up = 0, uw = 0, ub = 0;
    for (let h = 0; h < H; h++) {
      const u = a[h] * kz, p = a[H + h] * kp, w = K[a[2 * H + h]] * kw, g = p + w + b; let r = g - u, m = 0; pro += g; if (g > 0) { const q = Math.min(u, g) / g; up += p * q; uw += w * q; ub += b * q; }
      if (r > 0) { const l = Math.min(r, mocM, (cap - e) / SPR); e += l * SPR; r -= l; wpr += r; } else if (r < 0) { m = Math.min(-r, mocM, e * SPR); e -= m / SPR; r += m; brak -= r; }
      poz += m; if (S) { S.zu[h] = u; S.pv[h] = p; S.wi[h] = w; S.mag[h] = m; S.br[h] = r < 0 ? -r : 0; }
    }
    return { rok, pro, wpr, brak, poz, pok: 1 - brak / rok, ud: { bio: ub / rok, wi: uw / rok, pv: up / rok, mag: poz / rok }, S };
  }
  function skala() {
    const r = potrzeba(); X = { pv: ladna(Math.max(.05, r / 750)), wi: Math.max(1, Math.min(40, Math.ceil(r / 5200))), bio: ladna(Math.max(.05, r / 16000)), mag: ladna(Math.max(.1, r / 365)) };
    if (X.wi > 5) X.wi = Math.ceil(X.wi / 5) * 5; for (const k in Z) Z[k] = Math.min(Z[k], X[k]);
  }
  const krok = k => k === "wi" ? 1 : X[k] / 100, dokroku = (k, v) => +(Math.round(Math.max(0, Math.min(X[k], v)) / krok(k)) * krok(k)).toFixed(5);
  /* zestaw, który w roku daje mniej więcej tyle, ile trzeba, i najczęściej trafia w godziny zużycia; gdy się da, mieści się w 10 MW.
     maxWi: najwięcej wiatraków, samo: tylko panele, gm: tylko to, co zmieści się na działkach gminnych */
  function dobierz(maxWi = 99, samo = false, gm = null) {
    const r = potrzeba(); let bs = 0; for (const q of W) { const v = D.p[D.g[q][0]]; if (v) bs += (v[0] * 9 * 45 + v[1] * 1.7 * 28) * .25 * .228 / 1e6; }
    let bio = dokroku("bio", Math.min(bs, r * .3 / BIOH)); if (bio < .02 || samo || gm && !gm.bio) bio = 0; const mag = samo ? 0 : dokroku("mag", r / 365 * .2), c = TURB * wspolcz1(), pvk = srednia(7), miejsce = gm ? gm.wi : Math.min(zmiesci(), maxWi), pvMax = gm ? gm.pvHa / HA : ter && !ter.blad ? ter.pvHa / 2 : 1e9, prob = lim => { let b = null; for (let n = 0; n <= Math.min(miejsce, X.wi); n++) { let pv = Math.min(pvMax, Math.max(0, (r - bio * BIOH - n * c) / pvk)); if (lim) pv = Math.min(pv, 10 - bio - n * TURB); if (pv < 0) break; if (n && n * c > r * 1.05) break; const z = { pv: Math.floor(dokroku("pv", pv) / krok("pv") + 1e-6) * krok("pv"), wi: n, bio, mag }, w = symuluj(z, r); if (!b || w.pok > b.w.pok) b = { z, w }; } return b; };
    let b = prob(true); if (!b || b.w.pro < r * .7) b = prob(false); return b;
  }
  /* Działki gminne: ile hektarów każdej to pole pod panele (100 m od domów, poza ochroną), gdzie stanie wiatrak i gdzie jest 500 m od domów na biogazownię.
     Punkty próbne co 25 m, warunki z tej samej siatki co reszta planera. */
  const HA = 1.5, gmDobre = () => !!ter?.gm && (ter.gm.pvHa >= .5 || ter.gm.wi > 0);
  function policzGm(r) {
    const t = ter, k = 25 / t.m, A = [], WI = []; let pvHa = 0, ha = 0;
    for (const o of r.d) {
      const P = GM.punkty(o.g, px, k), pv = [], bio = [], wi = new Map(); ha += o.ha;
      for (const p of P) { const x = Math.floor(p[0] - t.x0), y = Math.floor(p[1] - t.y0); if (x < 1 || y < 1 || x > t.w - 2 || y > t.h - 2) continue; const i = y * t.w + x; if (t.kl[i] >= 1) pv.push(p); if (t.kl[i] >= 4) bio.push(p);
        if (t.wk[i] && !wi.has(i)) { let n = 0; for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) n += t.wk[(y + j) * t.w + x + l] > 0; if (n > 3) wi.set(i, [p[0] - t.x0 - .5, p[1] - t.y0 - .5, t.wk[i], t.kl[i]]); } }
      const q = { ...o, pvHa: pv.length / P.length * o.ha, bioHa: bio.length / P.length * o.ha, wi: wi.size, sr: GM.srodek(pv.length ? pv : P), sb: GM.srodek(bio) }; q.pvOk = q.pvHa >= .5; q.ok = q.pvOk || q.wi > 0; if (q.pvOk) pvHa += q.pvHa; WI.push(...wi.values()); A.push(q);
    }
    A.sort((a, b) => b.pvHa - a.pvHa || b.wi - a.wi); return { d: A, znane: r.znane, pvHa, ha, WI, wi: 0, bio: 0 };
  }
  /* pobiera działki z serwera; bez kodu zostaje samo zaproszenie do jego wpisania */
  async function wczytajGm(n) {
    gmStan = ""; if (zam() || !ter || ter.blad) return; GM ||= await window.AtlasGminne?.() || null; if (!GM || n !== nr || !on) return; if (!GM.kod()) { gmStan = "kod"; return; } gmStan = "czeka";
    try { const r = await GM.pobierz("gminy=" + W.map(q => D.g[q][0]).join(",")); if (n !== nr || !on || !ter) return; ter.gm = policzGm(r); ter.gdzie = miejsca(); gmStan = "ok"; } catch (e) { if (n === nr) gmStan = e.status === 403 ? "kod" : "blad"; }
  }
  function poGm() { if (!on || !W.length || !ter) return; const wlasny = !plan; ulozPlany(); if (!wlasny) wezPlan(gmDobre() ? "gm" : "naj"); warstwy(); pokaz(); }
  /* trzy gotowe zestawy; „bez wiatraków” znika, gdy i tak nie ma na nie miejsca */
  function ulozPlany() {
    const n = dobierz(), P = [["naj", "Najlepszy zestaw", n]]; if (gmDobre()) P.push(["gm", "Na działkach gminnych", dobierz(99, false, ter.gm)]); if (n?.z.wi) P.push(["bw", "Bez wiatraków", dobierz(0)]); P.push(["sl", "Same panele", dobierz(0, true)]);
    plany = P.filter(p => p[2]);
  }
  const wezPlan = k => { const p = plany?.find(p => p[0] === k) || plany?.[0]; if (p) { plan = p[0]; Z = { ...p[2].z }; } };
  /* ile wiatraków się zmieści przy odstępach 500 m; liczymy najwyżej do 40 */
  const zmiesci = () => { const n = ter?.gdzie?.wi.length ?? 99; return n >= 40 ? 99 : n; };
  const wspolcz1 = () => { const K = wspolcz(), a = godz.a; let s = 0; for (let h = 0; h < H; h++) s += K[a[2 * H + h]]; return s; };

  /* ---------- teren: siatka planera biogazowni (czerwony kanał: bity 0-2 odległość od domu, 3 ochrona, 4 pole, 128 poza Polską; zielony kanał: wiatr 2 bez zastrzeżeń, 1 wymaga badań, 0 wykluczony, sprawdzane dla środka kratki) ---------- */
  const SW = 1024 * 256, px = ([lo, la]) => { const s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * SW, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * SW]; }, ll = (x, y) => [x / SW * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / SW))) * 180 / Math.PI];
  const kaf = new Map(), kafel = (x, y) => { const k = x + "-" + y; if (!kaf.has(k)) kaf.set(k, fetch(`data/biogaz/kafle/${k}.webp?v=3`).then(r => r.ok ? r.blob() : null).then(b => b && createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" })).catch(() => { kaf.delete(k); return null; })); return kaf.get(k); };
  const obrys = q => D.k.get(D.g[q][0])?.polygons || [], ramka = Q => { let a = 99, b = 99, c = 0, d = 0; for (const q of Q) for (const p of obrys(q)) for (const [x, y] of p[0]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
  async function teren() {
    const [a, b, c, d] = ramka(W), [x1, y1] = px([a, d]), [x2, y2] = px([c, b]), x0 = Math.floor(x1) - 1, y0 = Math.floor(y1) - 1, w = Math.ceil(x2) - x0 + 2, h = Math.ceil(y2) - y0 + 2;
    const cv = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); const C = [];
    for (let x = x0 >> 8; x <= (x0 + w) >> 8; x++) for (let y = y0 >> 8; y <= (y0 + h) >> 8; y++) C.push(kafel(x, y).then(k => k && g.drawImage(k, x * 256 - x0, y * 256 - y0)));
    await Promise.all(C); const v = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.fillStyle = "#000"; g.beginPath(); for (const q of W) for (const p of obrys(q)) for (const r of p) { r.forEach((o, i) => { const [x, y] = px(o); i ? g.lineTo(x - x0, y - y0) : g.moveTo(x - x0, y - y0); }); g.closePath(); } g.fill("evenodd");
    const m = g.getImageData(0, 0, w, h).data, im = g.createImageData(w, h), ha = (40075016.7 * Math.cos((b + d) / 2 * Math.PI / 180) / SW) ** 2 / 1e4; let nw = 0, np = 0; const kl = new Uint8Array(w * h), wk = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const o = v[i * 4]; if (m[i * 4 + 3] < 128 || o >= 128 || o & 8 || !(o & 16)) continue; kl[i] = o & 7; if ((o & 7) >= 1) np++; const e = v[i * 4 + 1]; if (e) { wk[i] = e; nw++; im.data.set(e > 1 ? [31, 120, 193, 175] : [120, 178, 224, 165], i * 4); } }
    g.putImageData(im, 0, 0); return { wiHa: nw * ha, pvHa: np * ha, kl, wk, w, h, x0, y0, m: Math.sqrt(ha * 1e4), u: cv.toDataURL(), c: [ll(x0, y0), ll(x0 + w, y0), ll(x0 + w, y0 + h), ll(x0, y0 + h)] };
  }

  /* przykładowe miejsca: wiatraki co 500 m, najpierw tam, gdzie nie ma zastrzeżeń, i najdalej od domów, panele i magazyn na polu blisko stacji sieci, biogazownia 500 m od domów */
  function miejsca() {
    const t = ter, O = { wi: [], pv: [], mag: [], bio: [], wiBez: 0 }; if (!t?.kl) return O; const [a, b, c, d] = ramka(W), S = stacje()[0], [gx, gy] = S ? px([S[0], S[1]]) : px([(a + c) / 2, (b + d) / 2]), [sx, sy] = px([(a + c) / 2, (b + d) / 2]), zaj = [];
    const wolne = (x, y, r) => zaj.every(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 >= r * r), blok = (x, y, k, n) => { for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if ((t.kl[(y + j) * t.w + x + i] || 0) < k) return false; return true; };
    const szuk = (k, n, X, Y, r) => { let g = null, m = 1e12; for (let y = n; y < t.h - n; y++) for (let x = n; x < t.w - n; x++) { if (t.kl[y * t.w + x] < k) continue; const q = (x - X) ** 2 + (y - Y) ** 2; if (q < m && wolne(x, y, r) && blok(x, y, k, n)) { m = q; g = [x, y]; } } return g; };
    const dodaj = (k, g) => { if (!g) return false; zaj.push(g); O[k].push(ll(t.x0 + g[0] + .5, t.y0 + g[1] + .5)); return true; }, od = 500 / t.m, X = sx - t.x0, Y = sy - t.y0;
    /* najpierw działki gminne: wiatraki od miejsc bez zastrzeżeń i najdalszych od domów, panele i biogazownia na największej działce, która pasuje */
    const R = Math.max(10, Math.min(t.w, t.h) * .24), GD = {}; if (t.gm) { t.gm.bio = 0; for (const q of [...t.gm.WI].sort((a, b) => b[2] - a[2] || b[3] - a[3])) { if (O.wi.length >= 40) break; if (wolne(q[0], q[1], od) && dodaj("wi", q) && q[2] > 1) O.wiBez++; } t.gm.wi = O.wi.length;
      const na = (k, A, r) => { for (const [q, p] of A) { const g = [p[0] - t.x0 - .5, p[1] - t.y0 - .5]; if (wolne(g[0], g[1], r) && dodaj(k, g)) { GD[k] = q; return g; } } return null; }, pv = t.gm.d.filter(q => q.pvOk).map(q => [q, q.sr]), bio = t.gm.d.filter(q => q.bioHa >= 1).sort((a, b) => b.bioHa - a.bioHa).map(q => [q, q.sb]);
      GD.p = na("pv", pv, 3) || na("pv", pv, 0); if (na("bio", bio, R / 2) || na("bio", bio, 4)) t.gm.bio = 1; if (GD.p) na("mag", pv.filter(q => q[0] !== GD.pv), 3); }
    O.gm = { wi: O.wi.length, pv: !!GD.pv, bio: !!GD.bio, mag: !!GD.mag };
    const K = []; for (let i = 0; i < t.wk.length; i++) if (t.wk[i]) { const x = i % t.w, y = (i - x) / t.w; let n = 0; for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) n += (t.wk[(y + j) * t.w + x + l] || 0) > 0; if (n > 3) K.push([x, y, t.wk[i], t.kl[i], (x - X) ** 2 + (y - Y) ** 2]); }
    if (K.length) { const p = K.reduce((a, q) => (q[2] - a[2] || q[3] - a[3] || a[4] - q[4]) > 0 ? q : a), dp = q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; K.sort((q, r) => r[2] - q[2] || dp(q) - dp(r)); for (const q of K) { if (O.wi.length >= 40) break; if (wolne(q[0], q[1], od) && dodaj("wi", q) && q[2] > 1) O.wiBez = O.wiBez + 1; } }
    if (!O.bio.length) dodaj("bio", szuk(4, 1, X, Y, R) || szuk(4, 1, X, Y, 10) || szuk(3, 0, X, Y, 6)); const e = GD.p ? GD.p.map(Math.round) : szuk(1, 1, gx - t.x0, gy - t.y0, R) || szuk(1, 1, gx - t.x0, gy - t.y0, 8); if ((GD.p || dodaj("pv", e)) && !O.mag.length) dodaj("mag", szuk(1, 0, e[0], e[1], R) || szuk(1, 0, e[0], e[1], 8)); return O;
  }
  function stawZnaki() {
    for (const q of znaki) q.remove(); znaki = []; if (!on || !W.length || !ter?.gdzie) return;
    for (const [k, o] of Object.entries(opisZ)) for (const [i, c] of ter.gdzie[k].slice(0, k === "wi" ? Z.wi : Z[k] > 0 ? 1 : 0).entries()) { const e = document.createElement("div"), g = ter.gdzie.gm; e.className = `ep-zn ${k} ${k === "wi" && Z.wi > 8 ? "duzo" : ""} ${g && (k === "wi" ? i < g.wi : g[k]) ? "gm" : ""}`; e.style.setProperty("--c", o[1]); e.innerHTML = ic(o[0]); e.setAttribute("aria-hidden", "true"); znaki.push(new maplibregl.Marker({ element: e }).setLngLat(c).addTo(map)); }
  }

  /* ---------- mapa ---------- */
  const LAY = ["ep-gl", "ep-g", "ep-s", "ep-w", "ep-n", "ep-nl", "ep-t"], SRC = ["ep-g", "ep-n", "ep-w", "ep-t"];
  function warstwy() {
    if (!on || !D || !map.isStyleLoaded() && !map.style?._loaded) return; const add = (id, s) => { if (!map.getSource(id)) { map.addSource(id, s); app.registerOverlaySource?.(id); } }, lay = (l, b) => { if (!map.getLayer(l.id)) map.addLayer(l, b); }, pod = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    add("ep-n", { type: "geojson", data: FC([]) }); add("ep-w", { type: "geojson", data: FC([]) }); add("ep-g", { type: "geojson", attribution: "GUS; PSE; Global Solar Atlas; Global Wind Atlas; Open-Meteo; GUGiK; GDOŚ; © OpenStreetMap", data: FC([]) });
    lay({ id: "ep-n", type: "fill", source: "ep-n", paint: { "fill-color": "#306078", "fill-opacity": .16 } }, pod); lay({ id: "ep-nl", type: "line", source: "ep-n", paint: { "line-color": "#306078", "line-width": 1.6, "line-dasharray": [2, 1.6] } }, pod);
    if (ter?.u) { add("ep-t", { type: "image", url: ter.u, coordinates: ter.c }); lay({ id: "ep-t", type: "raster", source: "ep-t", layout: { visibility: otw.has("gdzie") ? "visible" : "none" }, paint: { "raster-fade-duration": 0, "raster-opacity": .8 } }, pod); }
    lay({ id: "ep-w", type: "line", source: "ep-w", layout: { "line-join": "round" }, paint: { "line-color": "#254b5d", "line-width": 3.2 } });
    lay({ id: "ep-g", type: "circle", source: "ep-g", minzoom: 7.5, paint: { "circle-color": ["case", [">", ["coalesce", ["get", "w"], 0], 0], "#c2255c", "#fff"], "circle-radius": 6, "circle-stroke-color": "#c2255c", "circle-stroke-width": 2.2 } });
    lay({ id: "ep-gl", type: "symbol", source: "ep-g", minzoom: 9, layout: { "text-field": ["get", "n"], "text-size": 12, "text-font": ["Barlow Semi Condensed Medium"], "text-offset": [0, .9], "text-anchor": "top" }, paint: { "text-color": "#8c1840", "text-halo-color": "#fff", "text-halo-width": 1.7 } });
    rysuj();
  }
  const F = q => ({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: obrys(q) } }), sasiedzi = () => [...new Set(W.flatMap(q => D.g[q][11]))].filter(q => !W.includes(q));
  function rysuj() {
    if (GM && ter?.gm) GM.rysuj(ter.gm.d);
    if (!map.getSource("ep-w")) return; map.getSource("ep-w").setData(FC(W.map(F))); map.getSource("ep-n").setData(FC(dod ? sasiedzi().map(F) : []));
    map.getSource("ep-g").setData(FC(W.length && otw.has("gdzie") ? stacje().map(q => ({ type: "Feature", properties: { n: q[2] || "stacja", w: q[3] }, geometry: { type: "Point", coordinates: [q[0], q[1]] } })) : []));
  }
  const stacje = () => { const [a, b, c, d] = ramka(W), x = (a + c) / 2, y = (b + d) / 2, k = Math.cos(y * Math.PI / 180); return D.gpz.map(q => [q[0], q[1], q[2], q[3] ?? null, Math.hypot((q[0] - x) * 111.32 * k, (q[1] - y) * 111.2)]).sort((p, q) => p[4] - q[4]).slice(0, 4); };
  const zdejmij = () => { GM?.zdejmij(); for (const i of LAY) if (map.getLayer(i)) map.removeLayer(i); for (const i of SRC) if (map.getSource(i)) map.removeSource(i); for (const q of znaki) q.remove(); znaki = []; };
  const styl = () => { clearTimeout(t); t = setTimeout(() => { if (on && !map.getLayer("ep-g")) warstwy(); }, 200); };
  const kadr = () => { const [a, b, c, d] = ramka(dod ? [...W, ...sasiedzi()] : W); map.fitBounds([[a, b], [c, d]], { padding: margines(), duration: ruch() }); };

  /* ---------- panel ---------- */
  const seg = (k, A, v, n) => `<div class="ep-p" role="group" aria-label="${n}">${A.map(([a, b]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === v}">${b}</button>`).join("")}</div>`;
  const opisZ = { wi: ["windmill", "#1f78c1"], pv: ["solar-panel", "#c98f00"], bio: ["plant", "#3f9b57"], mag: ["battery-charging", "#5b3a8c"] }, wartZ = { pv: moc, bio: moc, wi: v => moc(v * TURB), mag: v => v < 1 ? `${fmt(v * 1000)}\u00a0kWh` : `${fmt(v, 1)}\u00a0MWh` };
  const okragla = v => { const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
  /* to samo po ludzku: boiska, sztuki, krowy, godziny */
  const ludzko = {
    pv: v => { const b = Math.round(v * 1.5 / .714); return !v ? "Bez paneli" : b < 1 ? "Panele na mniej niż jednym boisku" : `Panele wielkości ${fmt(b)} ${b === 1 ? "boiska" : "boisk"}`; },
    wi: v => !v ? "Bez wiatraków" : `${fmt(v)} ${odm(v, "wiatrak, wysoki", "wiatraki, każdy wysoki", "wiatraków, każdy wysoki")} na około 200 m`,
    bio: v => { const k = okragla(v * 1e6 / (9 * 45 * .228)); return !v ? "Bez biogazowni" : `Biogazownia na obornik od ${fmt(k)} krów`; },
    mag: v => { const g = v / (potrzeba() / H), m = Math.round(g * 60 / 5) * 5; return !v ? "Bez magazynu" : g < 1 ? `Magazyn z zapasem na ${Math.max(5, m)} minut` : `Magazyn z zapasem na ${fmt(g)} ${Math.round(g) === 1 ? "godzinę" : odm(Math.round(g), "", "godziny", "godzin")}`; } };
  const nazwa = () => W.length > 1 ? W.map(q => D.g[q][1]).join(W.length > 2 ? ", " : " i ").replace(/, ([^,]*)$/, " i $1") : D.g[W[0]][1];
  const sek = (id, t, h) => `<details class="ep-f" data-f="${id}" ${otw.has(id) ? "open" : ""}><summary><span><b>${t}</b><small></small></span>${ic("caret-down")}</summary><div>${h}</div></details>`, odp = (id, t) => { const e = $(`[data-f="${id}"] summary small`); if (e) e.textContent = t; };
  function pokaz() {
    const z = zam(); $(".ep-zam").innerHTML = z ? window.Dostep.pas("planer-energii", "Na razie działają tylko przykłady.") : ""; $(".ep-g p").textContent = `Wybierz ${z ? "przykładową gminę" : "gminę"}. Zobaczysz, co trzeba by zbudować, żeby miała własny prąd, i kiedy mimo to go zabraknie.`; $(".ep-a .ep-e").textContent = z ? "Przykładowe gminy" : "Albo zobacz przykład";
    box.classList.toggle("ma", !!W.length); $(".ep-s").hidden = z || !!W.length && !dod; const c = $(".ep-cg"), w = $(".ep-b0"); $("h2").textContent = W.length ? `${nazwa()} na własnym prądzie` : "Czy gmina może mieć własny prąd?"; $(".ep-g p").hidden = !!W.length;
    c.innerHTML = (W.length === 1 ? `<button type="button" class="do" data-usun="${W[0]}">${z ? "Inny przykład" : "Zmień gminę"}</button>` : W.map(q => `<button type="button" data-usun="${q}" aria-label="Usuń gminę ${esc(D.g[q][1])}">${esc(D.g[q][1])}${ic("x")}</button>`).join("")) + (W.length && W.length < 3 && !z ? `<button type="button" class="do" data-dodaj aria-pressed="${dod}">${dod ? "Wskaż sąsiednią gminę" : "Dodaj sąsiednią"}</button>` : "");
    $(".ep-a").hidden = !!W.length; if (!W.length) { w.innerHTML = ""; udzialy = null; return; } const g = D.g[W[0]], st = stacje().slice(0, 3), male = suma(9), tur = suma(10), P = suma(3);
    w.innerHTML = `<div class="ep-m" aria-live="polite"><strong></strong><p></p></div><div class="ep-dm"></div><ul class="ep-n ep-ud"></ul>
      <h3>Co trzeba by zbudować</h3><div class="ep-pl ${(plany || []).length > 3 ? "cz" : ""}" role="group" aria-label="Gotowe zestawy">${(plany || []).map(([k, n, q]) => `<button type="button" data-plan="${k}" aria-pressed="${k === plan}">${n}<b>${proc(q.w.pok)}</b></button>`).join("")}</div>
      <div class="ep-rs ${reczne ? "su" : ""}">${Object.entries(opisZ).map(([k, o]) => `<label class="ep-r" style="--c:${o[1]}">${ic(o[0])}<span></span><small></small><input type="range" data-z="${k}" min="0" max="${X[k]}" step="${krok(k)}" value="${Z[k]}"></label>`).join("")}</div><ul class="ep-o ep-mu" hidden></ul>
      <button type="button" class="ep-b" data-reczne aria-expanded="${reczne}">${ic("sliders-horizontal")}<span>${reczne ? "Schowaj suwaki" : "Ustaw po swojemu"}</span></button>
      <p class="ep-u">Znaki na mapie to przykładowe miejsca, a nie plan budowy.${gmDobre() ? " Pomarańczowe stoją na działkach gminnych." : ""}</p>
      ${sekGm()}
      ${sek("kiedy", "Kiedy zabraknie prądu?", `<div class="ep-k"></div><div style="margin-top:10px">${seg("okres", [["rok", "Cały rok"], ["lato", "Tydzień w czerwcu"], ["zle", "Najgorszy tydzień"]], okres, "Okres na wykresie")}</div>`)}
      ${sek("gdzie", "Gdzie to postawić i podłączyć?", `<p class="ep-tp"></p><table class="ep-t ep-wt"></table><p>Różowe kółka to stacje, przez które prąd wchodzi do sieci. Pełne mają jeszcze wolne miejsce.</p><table class="ep-t">${st.map(q => `<tr><td>${esc(q[2] || "stacja bez nazwy")}<small>${q[3] == null ? "o wolne miejsce trzeba zapytać operatora" : q[3] > 0 ? `wolne miejsce w 2026 r.: ${fmt(q[3])} MW` : "brak wolnego miejsca w 2026 r."}</small></td><td>${fmt(q[4])} km</td></tr>`).join("")}</table>${male || tur ? `<p class="ep-u">Już działa: ${[male ? `${fmt(male, 1)} MW w małych instalacjach z rejestru URE` : "", tur ? `${fmt(tur)} ${odm(tur, "wiatrak", "wiatraki", "wiatraków")}` : ""].filter(Boolean).join(" i ")}. Nie doliczamy ich, bo zwykle sprzedają prąd komuś innemu.</p>` : ""}`)}
      ${sek("kto", "Dla kogo ma być ten prąd?", `${seg("czyje", [["d", "Tylko domy"], ["u", "Domy, usługi i rolnictwo"], ["w", "Własna liczba"]], czyje, "Dla kogo ma być prąd")}${czyje === "w" ? `<label class="ep-w"><input type="number" inputmode="numeric" min="10" max="5000000" value="${wlasne}"><span>MWh na rok, na przykład z faktur szkoły, urzędu i wodociągu</span></label>` : `<p style="margin-top:10px">${czyje === "d" ? `W domach ${W.length > 1 ? "tych gmin" : "tej gminy"} zużywa się średnio ${fmt(suma(4) / P * 1000)} kWh na osobę rocznie.` : "Liczymy domy, sklepy, urzędy, szkoły i gospodarstwa. Dużych fabryk tu nie ma."}</p>`}`)}
      ${sek("reszta", "Ile prądu nadal z sieci?", `<table class="ep-t ep-rach"></table>`)}
      ${sek("spol", "Czy może tu powstać spółdzielnia energetyczna?", `<p>To grupa mieszkańców, firm i urząd gminy, którzy razem wytwarzają prąd i rozliczają go między sobą.</p><ul class="ep-o ep-sp"></ul>`)}
      <div class="ep-2" style="margin-top:14px"><button type="button" class="ep-b" data-link>${ic("link")}Kopiuj link</button><button type="button" class="ep-b gl" data-opo>${ic("book-open")}Opowieść</button></div><button type="button" class="ep-b" data-bio>${ic("plant")}Sprawdź biogazownię w tej okolicy</button>
      <p class="ep-u">To wstępny szacunek, a nie projekt. O budowie decydują plan gminy, środowisko i zgoda na przyłączenie.</p>`;
    w.querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => { const k = d.dataset.f; d.open ? otw.add(k) : otw.delete(k); if (k === "gdzie") { if (map.getLayer("ep-t")) map.setLayoutProperty("ep-t", "visibility", d.open ? "visible" : "none"); rysuj(); } }));
    odpGm(); opisTeren(); przelicz();
  }
  /* co da się zbudować na działkach gminnych */
  const ilePV = v => moc(v / HA), ileWi = n => `${n >= 40 ? "co najmniej 40" : fmt(n)} ${n >= 40 ? "wiatraków" : odm(n, "wiatrak", "wiatraki", "wiatraków")}`;
  function sekGm() {
    if (!gmStan) return ""; const g = ter?.gm, kilka = W.length > 1; let h;
    if (gmStan === "kod") h = `<p>Rodzaj własności działek otwiera osobny kod, ważny jeden dzień. Planer wstawi wtedy wiatraki, panele i biogazownię najpierw na działki gminne.</p><button type="button" class="ep-b gl" data-gmkod>${ic("map-pin")}Wpisz kod do działek</button>`;
    else if (gmStan === "blad") h = `<p>Serwer działek teraz nie odpowiada. Reszta planera działa bez niego.</p><button type="button" class="ep-b" data-gmznow>Spróbuj ponownie</button>`;
    else if (gmStan === "czeka") h = "<p>Sprawdzam działki.</p>";
    else if (g.znane < .1) h = `<p>Powiat nie podaje tu rodzaju własności działek, więc nie wiemy, które są gminne. Ich listę ma urząd gminy.</p>`;
    else { const n = g.d.filter(q => q.ok).length, A = g.d.filter(q => q.ok).slice(0, 6);
      h = `<p>${g.d.length ? `${kilka ? "Te gminy mają" : "Gmina ma"} tu ${fmt(g.d.length)} ${odm(g.d.length, "działkę większą", "działki większe", "działek większych")} niż pół hektara, razem ${fmt(g.ha)} ha. ${n ? `${fmt(n)} z nich ${odm(n, "nadaje", "nadają", "nadaje")} się pod panele albo wiatrak.` : "Żadna nie ma pola, które leży dość daleko od domów i poza ochroną przyrody."}` : "Nie ma tu działek gminnych większych niż pół hektara."}${g.znane < .9 ? " Część działek nie ma podanego właściciela, więc może ich być więcej." : ""}</p>${A.length ? `<ul class="ep-gl">${A.map(q => `<li><button type="button" data-gm="${esc(q.id)}"><span>${GM.nazwa(q)}<small>${fmt(q.ha, 1)} ha${q.wi ? ", jest miejsce na wiatrak" : ""}</small></span><b>${q.pvOk ? `${ilePV(q.pvHa)} paneli` : "wiatrak"}</b></button></li>`).join("")}</ul>` : ""}${n ? "<p>Działki są pomarańczowe, dotknij którejś na mapie. Zanim gmina coś zaplanuje, trzeba sprawdzić, czy działka nie jest wydzierżawiona. Skrzydła wiatraka nad sąsiednią działką wymagają zgody jej właściciela.</p>" : ""}<p class="ep-u">Bez dróg, wąskich pasków i działek oddanych w użytkowanie wieczyste. Gmina może mieć też grunty przez swoje spółki, tych tu nie ma.</p>`; }
    return sek("gm", "Co zmieści się na działkach gminnych?", h);
  }
  function odpGm() { const g = ter?.gm; if (!gmStan) return; odp("gm", gmStan === "kod" ? "Potrzebny kod do działek" : gmStan === "blad" ? "Serwer działek nie odpowiada" : gmStan === "czeka" ? "Sprawdzam działki" : g.znane < .1 ? "Nie wiadomo, które działki są gminne" : !gmDobre() ? "Nie ma odpowiedniej działki" : [g.pvHa >= .5 ? `${ilePV(g.pvHa)} paneli` : "", g.wi ? ileWi(g.wi) : ""].filter(Boolean).join(" albo ")); }
  const pokazDzialke = q => { const [a, b] = GM.ramka(q.g), s = q.sr, c = ll(s[0], s[1]); map.fitBounds([a, b], { padding: margines(), maxZoom: 15.5, duration: ruch() }); GM.dymek(q, c, `${fmt(q.ha, 1)} ha, działka gminna. ${[q.pvOk ? `Pole pod panele: ${fmt(q.pvHa, 1)} ha, czyli około ${ilePV(q.pvHa)}.` : "", q.wi ? "Jest tu miejsce na wiatrak." : "", q.bioHa >= 1 ? "Stąd jest co najmniej 500 m do domów, więc pasuje też biogazownia." : ""].filter(Boolean).join(" ") || "Leży za blisko domów, w lesie, na wodzie albo pod ochroną."}`); };
  function opisTeren() {
    const b = $(".ep-tp"); if (!b) return; if (!ter || ter.blad) { b.textContent = "Nie udało się sprawdzić terenu."; odp("gdzie", "Nie udało się sprawdzić terenu"); return; } const n = zmiesci(), q = stacje()[0], k = v => v < 1000 ? `${fmt(v)} ha` : `${fmt(v / 100, v < 1e4 ? 1 : 0)} km²`;
    b.innerHTML = `${n ? `Na niebiesko: pola pod wiatraki. Leżą co najmniej 700 m od domów, 100 m od lasów państwowych, 500 m od rzek, 300 m od strumieni i poza każdym innym lasem. Przy odstępach 500 m zmieści się ${n > 40 ? "ponad 40" : `najwyżej ${fmt(n)}`} ${n > 40 ? "wiatraków" : odm(n, "wiatrak", "wiatraki", "wiatraków")}.${ter.gdzie.wiBez < Math.min(n, 40) ? ` Jaśniejszy niebieski: do 200 m jest las, jezioro lub staw, więc potrzebne są dokładniejsze badania ptaków i nietoperzy.${ter.gdzie.wiBez ? "" : " Innych miejsc tu nie ma."}` : ""}` : "Nie ma tu pola pod wiatrak, które leży dość daleko od domów, lasów i rzek."} Pod panele nadaje się ${k(ter.pvHa)} pól. Parki, rezerwaty i Natura 2000 są pominięte.${n ? " Duży wiatrak wymaga planu miejscowego. Pole przy linii 110 kV może odpaść, bo tych linii tu nie odejmujemy." : ""}`;
    const R = [0, 1, 2, 3, 4].map(i => W.reduce((s, q) => s + (D.g[q][12]?.[i] || 0), 0)); $(".ep-wt").innerHTML = R[0] ? [["Teren dozwolony dla wiatraków w ustawie", R[0]], ["Zabiera las, także prywatny", -R[1]], ["Zabiera pas 100 m od Lasów Państwowych", -R[2]], ["Zabierają rzeki, strumienie i wody", -R[3]], ["Zostaje", R[4]]].map(([a, v], i) => `<tr><td>${i === 4 ? `<b>${a}</b>` : a}</td><td>${v < 0 ? "−" : ""}${k(Math.abs(v))}</td></tr>`).join("") : "";
    odp("gdzie", `${n ? `Miejsce na ${n > 40 ? "ponad 40 wiatraków" : `${fmt(n)} ${odm(n, "wiatrak", "wiatraki", "wiatraków")}`}` : "Bez miejsca na wiatraki"}, ${q ? `stacja sieci ${fmt(q[4])} km stąd` : "stacja sieci daleko"}`); miejsceUwaga();
  }
  function miejsceUwaga() { const e = $(".ep-mu"); if (!e || !ter || ter.blad) return; const n = zmiesci(), W1 = Z.wi > n, S1 = Z.pv * 1.5 > ter.pvHa; e.hidden = !W1 && !S1; e.innerHTML = [W1 ? (n ? `Tyle wiatraków się nie zmieści. Jest miejsce najwyżej na ${fmt(n)}.` : "W tej okolicy nie ma pola pod wiatrak, które leży dość daleko od domów, lasów i rzek.") : "", S1 ? "Na tyle paneli brakuje pól. Część musiałaby stanąć na dachach." : ""].filter(Boolean).map(q => `<li class="uw">${ic("warning-circle")}<span>${q}</span></li>`).join(""); }
  /* dziesięć domów: kolor mówi, skąd mają prąd, szare biorą go z sieci */
  function domy(u) {
    const x = f => { const i = Math.min(9, Math.floor(f * 10 + 1e-9)); return i * 37 + Math.min(1, f * 10 - i) * 33; }; let a = 0, o = `<rect width="370" height="44" fill="#ccd3d8"/>`;
    for (const [k, , c] of ZR) { const b = Math.min(1, a + u[k]); if (b - a > .002) o += `<rect x="${x(a).toFixed(1)}" width="${(x(b) - x(a)).toFixed(1)}" height="44" fill="${c}"/>`; a = b; }
    $(".ep-dm").innerHTML = `<svg viewBox="0 0 370 44" role="img" aria-label="${fmt(Math.round(wyn.pok * 10))} z 10 domów z własnym prądem"><defs><clipPath id="ep-dc">${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 37 + 16.5} 2 l5.5 5 v-4 h5 v8.5 l6 5.5 v24 q0 3 -3 3 h-27 q-3 0 -3 -3 v-24 z"/>`).join("")}</clipPath></defs><g clip-path="url(#ep-dc)">${o}</g>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 37 + 13} 44 v-13 h7 v13z" fill="#fff" opacity=".85"/>`).join("")}</svg>`;
  }
  let ra = 0;
  function domyPlynnie(cel) {
    cancelAnimationFrame(ra); const st = udzialy; udzialy = { ...cel }; if (!st || !ruch() || document.documentElement.classList.contains("no-anim")) return domy(cel); const t0 = performance.now();
    const k = t => { const p = Math.min(1, (t - t0) / 420), e = 1 - (1 - p) ** 3, u = {}; for (const q in cel) u[q] = st[q] + (cel[q] - st[q]) * e; if (!on || !$(".ep-dm")) return; domy(u); if (p < 1) ra = requestAnimationFrame(k); }; ra = requestAnimationFrame(k);
  }
  const WM = ["w styczniu", "w lutym", "w marcu", "w kwietniu", "w maju", "w czerwcu", "w lipcu", "w sierpniu", "we wrześniu", "w październiku", "w listopadzie", "w grudniu"], PORY = [["rano", 5, 10], ["w środku dnia", 10, 16], ["wieczorem", 16, 22], ["nocą", 22, 29]];
  /* część zużycia, której brakuje, dla każdego miesiąca i godziny zegarowej */
  function kalendarz() { const S = wyn.S, b = new Float64Array(288), z = new Float64Array(288); let i = 0; DNI.forEach((d, m) => { for (const k = i + d * 24; i < k; i++) { const g = (i + (i > 88 * 24 && i < 299 * 24 ? 2 : 1)) % 24; b[m * 24 + g] += S.br[i]; z[m * 24 + g] += S.zu[i]; } }); return b.map((v, j) => v / z[j]); }
  function przelicz() {
    const r = potrzeba(); wyn = symuluj(Z, r, true); const w = wyn, moce = Z.pv + Z.bio + Z.wi * TURB, miasto = W.some(q => D.g[q][2] === 1), OK = "check-circle", UW = "warning-circle", li = (k, h) => `<li class="${k}">${ic(k === "ok" ? OK : UW)}<span>${h}</span></li>`, po = Math.max(0, w.brak - .6 * w.wpr);
    const n10 = Math.round(w.pok * 10); $(".ep-m strong").textContent = `${proc(w.pok)} własnego prądu`;
    $(".ep-m p").textContent = n10 >= 10 ? "Prawie cały prąd byłby z okolicy, sieć pomagałaby tylko chwilami." : n10 < 1 ? "Prawie cały prąd nadal przychodziłby z sieci." : `To tak, jakby ${n10} z 10 domów ${odm(n10, "miał", "miały", "miało")} prąd z okolicy, a ${10 - n10} ${odm(10 - n10, "brał", "brały", "brało")} go z sieci.`;
    domyPlynnie(w.ud); $(".ep-ud").innerHTML = ZR.filter(([k]) => w.ud[k] > .004).map(([k, a, c]) => `<li><i style="--c:${c}"></i>${a} <b>${proc(w.ud[k])}</b></li>`).join("") + `<li><i style="--c:#ccd3d8"></i>Z sieci <b>${proc(1 - w.pok)}</b></li>`;
    box.querySelectorAll(".ep-r").forEach(l => { const i = l.querySelector("input"), k = i.dataset.z, o = ludzko[k](Z[k]); l.querySelector("span").textContent = o; l.querySelector("small").textContent = Z[k] ? wartZ[k](Z[k]) : ""; l.classList.toggle("zero", !Z[k]); i.setAttribute("aria-valuetext", o); });
    box.querySelectorAll("[data-plan]").forEach(b => b.setAttribute("aria-pressed", b.dataset.plan === plan));
    odp("kto", czyje === "d" ? `Dla domów, razem ${en(r)} rocznie` : czyje === "u" ? `Dla domów, usług i rolnictwa, razem ${en(r)} rocznie` : `Dla wybranych odbiorców, ${en(r)} rocznie`);
    odp("reszta", w.brak < r * .005 ? "Prawie wcale" : `${en(w.brak)} rocznie, gdy zabraknie własnego`);
    $(".ep-rach").innerHTML = [["Potrzeba w ciągu roku", "", r], ["Własny prąd zużyty na miejscu", "od razu albo z magazynu", r - w.brak], ["Prąd z sieci", "gdy brakuje własnego", w.brak], ["Nadwyżka oddana do sieci", "gdy własnego jest za dużo", w.wpr], ["Do kupienia w spółdzielni", "za każde 10 kWh oddane do sieci odbiera się 6 kWh", po]].map(([a, b, v]) => `<tr><td>${a}${b ? `<small>${b}</small>` : ""}</td><td>${en(v)}</td></tr>`).join("") + `<tr><td colspan="2" style="text-align:left;font-weight:400;border:0;white-space:normal;padding-left:0"><small>1 GWh to 1000 MWh, czyli milion kilowatogodzin z domowego licznika.</small></td></tr>`;
    const za = moce > 10.0001, mal = w.pro < r * .7; odp("spol", miasto ? "W mieście trzeba jeszcze poczekać na zgodę Komisji Europejskiej" : za ? "Ten zestaw jest za duży, limit to 10 MW" : mal ? "Ten zestaw daje za mało prądu" : "Tak, ten zestaw spełnia warunki");
    $(".ep-sp").innerHTML = li(w.pro >= r * .7 ? "ok" : "zle", `Prąd z zestawu to <b>${proc(w.pro / r)}</b> rocznych potrzeb. Wymagane jest co najmniej 70%.`) + li(moce <= 10.0001 ? "ok" : "zle", `Moc źródeł: <b>${moc(moce)}</b>. Limit to 10 MW.${moce > 10.0001 ? " Większy zestaw pasuje do klastra energii, który może objąć powiat albo 5 sąsiednich gmin." : ""}`) + li("ok", `${W.length === 1 ? "Jedna gmina" : W.length === 2 ? "Dwie sąsiednie gminy" : "Trzy sąsiednie gminy"}. Można połączyć najwyżej trzy.`) + (miasto ? li("uw", "W miastach trzeba jeszcze poczekać: przepis o spółdzielniach w gminach miejskich działa dopiero po zgodzie Komisji Europejskiej.") : "") + li("uw", "Sprawdź u operatora: wszyscy członkowie muszą być w sieci tego samego operatora.");
    miejsceUwaga(); stawZnaki(); const K = wyn.K = kalendarz(); let gm = 0, gp = 0, bm = -1, bp = -1; for (let m = 0; m < 12; m++) { let q = 0; for (let h = 0; h < 24; h++) q += K[m * 24 + h]; if (q > bm) { bm = q; gm = m; } } PORY.forEach(([, a, b], i) => { let q = 0; for (let m = 0; m < 12; m++) for (let h = a; h < b; h++) q += K[m * 24 + h % 24]; q /= b - a; if (q > bp) { bp = q; gp = i; } });
    odp("kiedy", w.pok > .985 ? "Prawie nigdy" : `Najczęściej ${WM[gm]}, zwykle ${PORY[gp][0]}`); wykres();
  }
  const KOL = ["#ffd257", "#ffe9a8", "#cfd8de", "#8399a8", "#254b5d"], klasa = v => v < .05 ? 0 : v < .25 ? 1 : v < .5 ? 2 : v < .75 ? 3 : 4;
  /* rok w jednym obrazku: miesiące w poziomie, godziny doby w pionie, ciemne tam, gdzie brakuje własnego prądu */
  function rokNaRaz() {
    const K = wyn.K, sz = 374, L = 58, T = 6, dx = (sz - L) / 12, dy = 7, wy = T + 24 * dy + 22; let o = "";
    for (let m = 0; m < 12; m++) for (let h = 0; h < 24; h++) o += `<rect x="${(L + m * dx).toFixed(1)}" y="${T + h * dy}" width="${(dx - 1.5).toFixed(1)}" height="${dy + .2}" fill="${KOL[klasa(K[m * 24 + h])]}"/>`;
    o += [[0, "północ"], [6, "6 rano"], [12, "południe"], [18, "18"]].map(([h, n]) => `<text x="${L - 6}" y="${T + h * dy + 9}" text-anchor="end">${n}</text>`).join("") + MIES.map((n, m) => `<text x="${(L + (m + .5) * dx - .7).toFixed(1)}" y="${wy - 7}" text-anchor="middle">${n}</text>`).join("") + `<rect class="ep-kr" fill="none" stroke="#1b1e24" stroke-width="1.6" width="${(dx - 1.5).toFixed(1)}" height="${dy - 1}" opacity="0"/>`;
    $(".ep-k").innerHTML = `<svg viewBox="0 0 ${sz} ${wy}" role="img" aria-label="Kiedy w ciągu roku i doby starcza własnego prądu">${o}</svg><div class="ep-d" hidden></div><div class="ep-kl"><span>starcza własnego</span>${KOL.map(c => `<i style="--c:${c}"></i>`).join("")}<span>brakuje</span></div>`;
    osie = { rok: 1, L, T, dx, dy, sz, K };
  }

  /* ---------- wykres ---------- */
  function wykres() {
    if (okres === "rok") return rokNaRaz();
    const S = wyn.S, e = $(".ep-k"), sz = 374, wy = 190, L = 40, T = 10, B = 24, w = sz - L - 4, h = wy - T - B; let pt = [], jed = "MWh", os = [];
    { jed = "MW"; let p = 166 * 24 - 2; if (okres === "zle") { let m = -1; for (let i = 5 * 24 - 1; i + 168 < H; i += 168) { let s = 0; for (let j = i; j < i + 168; j++) s += S.br[j]; if (s > m) { m = s; p = i; } } } const lato = okres === "lato" ? 2 : p > 88 * 24 && p < 299 * 24 ? 2 : 1; if (okres === "zle") p = p + 1 - lato;
      for (let j = 0; j < 168; j++) { const i = p + j, d = new Date(Date.UTC(2025, 0, 1, i + lato)); pt.push({ d: `${d.getUTCDate()} ${DOP[d.getUTCMonth()]}`, n: `${DN[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}, godz. ${d.getUTCHours()}`, zu: S.zu[i], pv: S.pv[i], wi: S.wi[i], bio: S.bio[i], mag: S.mag[i] }); if (d.getUTCHours() === 12) os.push([j + .5, `${["pn", "wt", "śr", "cz", "pt", "so", "nd"][(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}`]); } }
    const mx = Math.max(...pt.map(q => Math.max(q.zu, q.pv + q.wi + q.bio + q.mag))) || 1, kr = ladna(mx / 3.2), gora = Math.max(mx * 1.04, kr), y = v => T + h - v / gora * h, n = pt.length, dx = w / n, x = i => L + i * dx, dz = kr >= 1000 ? 1000 : 1, jd = dz > 1 ? "GWh" : jed; let o = "";
    for (let v = 0; v <= gora; v += kr) o += `<line x1="${L}" x2="${sz - 4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${v ? "#e6e8ec" : "#aab1b9"}"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v / dz, 2)}</text>`;
    const baza = new Float64Array(n), AKT = ZR.filter(([k]) => pt.some(q => q[k] > gora / 400));
    for (const [k, , c] of AKT) { let d = "", u = ""; pt.forEach((q, i) => { const X0 = (x(i) + dx / 2).toFixed(1); d += `${i ? "L" : "M"}${X0} ${y(baza[i] + q[k]).toFixed(1)}`; u = `L${X0} ${y(baza[i]).toFixed(1)}` + u; baza[i] += q[k]; }); o += `<path d="${d}${u}Z" fill="${c}" stroke="#fff" stroke-width=".7"/>`; }
    o += `<path d="${pt.map((q, i) => `${i ? "L" : "M"}${(x(i) + dx / 2).toFixed(1)} ${y(q.zu).toFixed(1)}`).join("")}" fill="none" stroke="#1b1e24" stroke-width="2" stroke-linejoin="round"/>`;
    o += os.map(([i, s]) => `<text x="${x(i).toFixed(1)}" y="${wy - 7}" text-anchor="middle">${s}</text>`).join("") + `<line class="ep-kr" y1="${T}" y2="${T + h}" stroke="#1b1e24" stroke-width="1" opacity="0"/>`;
    e.innerHTML = `<svg viewBox="0 0 ${sz} ${wy}" role="img" aria-label="Wytwarzanie i zużycie prądu, godzina po godzinie">${o}</svg><div class="ep-d" hidden></div><ul class="ep-n">${[...AKT].reverse().map(([, a, c]) => `<li><i style="--c:${c}"></i>${a}</li>`).join("")}<li class="l"><i style="--c:#1b1e24"></i>Zużycie</li><li>${pt[0].d} do ${pt[167].d} 2025, ${jd}</li></ul>`;
    osie = { pt, L, dx, n, sz, jed, AKT };
  }
  function dymek(ev) {
    const o = osie, s = $(".ep-k svg"), d = $(".ep-d"); if (!o || !s || !d) return; const r = s.getBoundingClientRect(), sk = r.width / o.sz;
    if (o.rok) { const m = Math.floor(((ev.clientX - r.left) / sk - o.L) / o.dx), h = Math.floor(((ev.clientY - r.top) / sk - o.T) / o.dy), k = s.querySelector(".ep-kr"); if (ev.type === "pointerleave" || m < 0 || m > 11 || h < 0 || h > 23) { d.hidden = true; k.setAttribute("opacity", 0); return; }
      const v = o.K[m * 24 + h], l = (o.L + (m + .5) * o.dx) * sk; d.hidden = false; d.innerHTML = `<b>${MIESIACE[m]}, godz. ${h}</b><br>${v < .005 ? "starcza własnego prądu" : `z sieci ${proc(v)} prądu`}`; const sw = d.offsetWidth; d.style.left = `${l + 16 + sw > r.width ? Math.max(0, l - sw - 16) : l + 16}px`; k.setAttribute("x", (o.L + m * o.dx).toFixed(1)); k.setAttribute("y", o.T + h * o.dy); k.setAttribute("opacity", 1); return; }
    const i = Math.floor(((ev.clientX - r.left) / sk - o.L) / o.dx); if (ev.type === "pointerleave" || i < 0 || i >= o.n || ev.clientY > r.bottom || ev.clientY < r.top) { d.hidden = true; s.querySelector(".ep-kr").setAttribute("opacity", 0); return; }
    const q = o.pt[i], j = v => o.jed === "MWh" ? en(v) : moc(v), X0 = o.L + (i + .5) * o.dx; d.hidden = false; d.innerHTML = `<b>${q.n}</b><br>${[...o.AKT].reverse().filter(([k]) => q[k] > 0).map(([k, a, c]) => `<i style="--c:${c}"></i>${a}: ${j(q[k])}<br>`).join("")}<i style="--c:#fff"></i>Zużycie: ${j(q.zu)}`;
    const l = X0 * sk, sw = d.offsetWidth; d.style.left = `${l + 12 + sw > r.width ? Math.max(0, l - sw - 12) : l + 12}px`; const k = s.querySelector(".ep-kr"); k.setAttribute("x1", X0); k.setAttribute("x2", X0); k.setAttribute("opacity", .5);
  }

  /* ---------- wybór gminy ---------- */
  /* Bez kodu planer otwiera tylko gminy przykładowe, pojedynczo. */
  const PRZ = window.Dostep?.PRZYKLADY.gminy || [], zam = () => !!window.Dostep && !window.Dostep.moze("planer-energii");
  document.addEventListener("plots:dostep", () => { if (on) pokaz(); });
  document.addEventListener("plots:dzialki", async e => { if (!on || !W.length || !ter) return; if (!e.detail.jest) { ter.gm = null; GM?.zdejmij(); if (!ter.blad) ter.gdzie = miejsca(); gmStan = "kod"; return poGm(); } otw.add("gm"); await wczytajGm(nr); poGm(); });
  async function ustaw(nowe, o = {}) {
    if (nowe.length && zam() && (nowe.length > 1 || !PRZ.some(q => q[0] === D?.g[nowe[0]]?.[0]))) { app.toast("Inne gminy są na razie zamknięte. Wybierz jeden z przykładów."); return; }
    const n = ++nr; try { await dane(); godz = nowe.length ? await godziny(D.g[nowe[0]][0].slice(0, 2)) : null; } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } if (n !== nr || !on) return;
    W = nowe; dod = false; ter = plany = null; udzialy = null; gmStan = ""; GM?.zdejmij(); stawZnaki(); if (map.getLayer("ep-t")) map.removeLayer("ep-t"); if (map.getSource("ep-t")) map.removeSource("ep-t"); warstwy(); rysuj(); if (!W.length) { pokaz(); return; }
    skala(); if (o.z) for (const k in Z) Z[k] = dokroku(k, o.z[k] || 0); if (o.lec !== false) kadr();
    ter = await teren().catch(() => ({ blad: 1, wiHa: 99, pvHa: 99 })); if (n !== nr || !on) return; if (!ter.blad) ter.gdzie = miejsca(); let pozno = false; const gm = wczytajGm(n).then(() => { if (pozno && n === nr && on) poGm(); }); await Promise.race([gm, new Promise(k => setTimeout(k, 2500))]); if (n !== nr || !on) return; pozno = true; ulozPlany(); if (o.z) { plan = ""; reczne = true; } else { reczne = false; wezPlan(gmDobre() ? "gm" : "naj"); } warstwy(); pokaz(); box.scrollTop = 0; if (mobil() && o.lec !== false) kadr(); window.Track?.("energia-plan");
  }
  function wskaz(i) {
    if (i == null) return; okno?.ustaw(false); if (dod) { if (W.includes(i)) return; if (sasiedzi().includes(i)) return ustaw([...W, i]); app.toast("Ta gmina nie sąsiaduje z wybraną. Wskaż jedną z podświetlonych."); return; }
    if (W.length === 1 && W[0] === i) return; ustaw([i]);
  }
  async function klik(e) { try { await dane(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } const dz = !dod && GM?.trafiona(e); if (dz) return pokazDzialke(dz); const id = window.MunicipalityContext.local(e.lngLat.lng, e.lngLat.lat), i = D.po.get(id); if (i == null) app.toast("W tym miejscu nie ma gminy."); else wskaz(i); }
  const prosto = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  async function szukaj(v) {
    const l = $(".ep-l"), q = prosto(v.trim()); if (q.length < 2) { l.innerHTML = ""; return; } try { await dane(); } catch { return; } const S = dod ? new Set(sasiedzi()) : null, A = [];
    D.g.forEach((g, i) => { if (S && !S.has(i)) return; const p = prosto(g[1]).indexOf(q); if (p >= 0) A.push([p ? 1 : 0, -g[3], i]); }); A.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    l.innerHTML = A.slice(0, 6).map(([, , i]) => `<li><button type="button" data-g="${i}">${esc(D.g[i][1])}<small>${TYP[D.g[i][2]]}, ${WOJ[D.g[i][0].slice(0, 2)]}</small></button></li>`).join("") || `<li class="ep-u">Nie ma takiej gminy${dod ? " wśród sąsiednich" : ""}.</li>`;
  }
  const adres = () => `${location.origin}${location.pathname}?energia=${W.map(q => D.g[q][0]).join(".")},${czyje === "w" ? wlasne : czyje},${["pv", "wi", "bio", "mag"].map(k => +Z[k].toFixed(3)).join(",")}`;
  function zbuduj() {
    box = document.createElement("section"); box.className = "ep"; box.hidden = true; box.setAttribute("aria-label", "Planer energii gminy");
    box.innerHTML = `<div class="ep-g"><div><h2></h2><p></p></div><button type="button" class="ep-x" aria-label="Zamknij planer">${ic("x")}</button></div><div class="ep-zam"></div>
      <div class="ep-c ep-cg"></div><div class="ep-s"><input type="search" placeholder="Wpisz gminę albo dotknij jej na mapie" aria-label="Nazwa gminy" autocomplete="off"><ul class="ep-l"></ul></div><div class="ep-a"><span class="ep-e">Albo zobacz przykład</span><div class="ep-c" style="margin-top:0">${PRZ.map(([k, n]) => `<button type="button" class="do" data-przyklad="${k}">${n}</button>`).join("")}</div></div><div class="ep-b0"></div>
      <details><summary>Skąd te liczby</summary><p>Zużycie domów: GUS 2025, średnia na mieszkańca w powiecie razy ludność gminy. Usługi, urzędy i rolnictwo: GUS podaje je tylko dla województw (2024), więc dzielimy je na gminy według liczby mieszkańców, pracujących i gospodarstw. Dużych zakładów przemysłowych tu nie ma. Prawdziwe liczby są na fakturach i u operatora sieci.</p><p>Godziny zużycia: cały kraj w 2025 r., Polskie Sieci Elektroenergetyczne. Mały odbiorca zużywa prąd mniej równo, więc jego wynik będzie trochę gorszy.</p><p>Słońce i wiatr godzina po godzinie: pogoda z 2025 r. dla jednego miejsca w województwie (Open-Meteo, dane ERA5), dopasowana do rocznych wartości dla gminy z Global Solar Atlas i Global Wind Atlas. Dla całego kraju ten sposób dobrze odtwarza prawdziwą produkcję z PSE: korelacja 0,97 dla słońca i 0,92 dla wiatru.</p><p>Najlepszy zestaw to ten, który w roku daje mniej więcej tyle prądu, ile trzeba, i najczęściej trafia w godziny zużycia. Gdy się da, mieści się w 10 MW, bo tyle może mieć spółdzielnia.</p><p>Boisko ma 0,7 ha, a 1 MW paneli zajmuje zwykle 1 do 2 ha. Wiatrak ma moc 3 MW, a wiatraki stoją co najmniej 500 m od siebie. Krowa daje 9 t obornika rocznie, a tona obornika 45 m³ gazu. Zapas magazynu liczymy od średniego zużycia.</p><p>Biogaz pracuje 8000 godzin w roku. Magazyn oddaje 88% włożonego prądu i ładuje się w dwie godziny.</p><p>Spółdzielnie i klastry: ustawa o odnawialnych źródłach energii (Dz.U. 2026 poz. 68 i 1347), art. 38ab, 38c i 38e, oraz warunki KOWR z 26 listopada 2026 r.</p><p>Miejsca pod wiatraki: ustawa wiatrakowa (Dz.U. 2024 poz. 317) dla wiatraka wysokiego na 200 m, czyli 700 m od domów, zakaz w parkach, rezerwatach i Naturze 2000, pas przy liniach 220 i 400 kV. Do tego nasze ostrożniejsze zasady, których ustawa nie wymaga: poza każdym lasem z mapy BDOT10k, 100 m od gruntów Lasów Państwowych (Bank Danych o Lasach), 500 m od rzek i 300 m od strumieni. Europejskie wytyczne ochrony nietoperzy (EUROBATS, 2014) zalecają 200 m od lasów i wód. Zabudowy dopiero planowanej nie sprawdzamy, bo plany ogólne ma tylko część gmin.</p><p>Teren: BDOT10k, GUGiK, i GDOŚ, w kratkach po około 100 m. Stacje: © OpenStreetMap, wolna moc: Energa-Operator. Odległość do stacji liczymy od środka gminy.</p><p>Działki gminne: ewidencja gruntów i budynków z powiatów, grupa rejestrowa 4, czyli gminy bez użytkowników wieczystych. Na 1 MW paneli liczymy tu 1,5 ha.</p></details>`;
    document.body.append(box); okno = window.Okienko?.dodaj(box, $(".ep-x"));
    box.addEventListener("input", e => { const i = e.target; if (i.dataset.z) { Z[i.dataset.z] = +i.value; plan = ""; cancelAnimationFrame(rf); rf = requestAnimationFrame(przelicz); } else if (i.type === "search") szukaj(i.value); });
    box.addEventListener("change", e => { const i = e.target; if (i.type === "number") { wlasne = Math.max(10, Math.min(5e6, Math.round(+i.value) || 500)); nowaSkala(); } });
    box.addEventListener("pointermove", e => { if (e.target.closest(".ep-k")) dymek(e); }); box.addEventListener("pointerdown", e => { if (e.target.closest(".ep-k")) dymek(e); }); box.addEventListener("pointerleave", dymek); box.addEventListener("pointerout", e => { if (e.target.closest(".ep-k") && !e.relatedTarget?.closest?.(".ep-k")) dymek({ type: "pointerleave" }); });
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, y = box.scrollTop;
      if (b.matches(".ep-x")) close(); else if (d.g) { const i = $(".ep-s input"); i.value = ""; $(".ep-l").innerHTML = ""; wskaz(+d.g); } else if (d.gm) { const q = ter?.gm?.d.find(q => q.id === d.gm); if (q) { if (mobil()) okno?.ustaw(true); pokazDzialke(q); } } else if ("gmkod" in d) GM?.pytaj(); else if ("gmznow" in d) wczytajGm(nr).then(poGm); else if (d.usun) ustaw(W.filter(q => q !== +d.usun)); else if ("dodaj" in d) { dod = !dod; pokaz(); rysuj(); if (dod) kadr(); }
      else if (d.czyje) { czyje = d.czyje; nowaSkala(); box.scrollTop = y; } else if (d.plan) { wezPlan(d.plan); box.querySelectorAll("[data-z]").forEach(i => i.value = Z[i.dataset.z]); przelicz(); } else if ("reczne" in d) { reczne = !reczne; $(".ep-rs").classList.toggle("su", reczne); b.setAttribute("aria-expanded", reczne); b.querySelector("span").textContent = reczne ? "Schowaj suwaki" : "Ustaw po swojemu"; } else if (d.okres) { okres = d.okres; b.parentNode.querySelectorAll("button").forEach(q => q.setAttribute("aria-pressed", q === b)); wykres(); }
      else if (d.przyklad) dane().then(() => ustaw([D.po.get(d.przyklad)])).catch(() => app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."));
      else if ("link" in d) { const u = adres(); (navigator.clipboard?.writeText(u) || Promise.reject()).then(() => app.toast("Link skopiowany"), () => prompt("Skopiuj link do tego planu:", u)); }
      else if ("opo" in d) opowiesc(); else if ("bio" in d) { const [a, q, c, f] = ramka(W); close(false); window.AtlasBiogaz?.({ pt: [(a + c) / 2, (q + f) / 2], r: 15 }); } });
  }
  const nowaSkala = () => { skala(); ulozPlany(); wezPlan(gmDobre() ? "gm" : "naj"); pokaz(); };
  async function opowiesc() { const w = wroc; close(false); try { (window.Opowiesci || await window.AtlasLoadStories()).open("prad", w?.story === "prad" ? w.idx : 0); } catch { app.toast("Nie udało się wczytać opowieści. Spróbuj ponownie."); } }
  let wroc = null;
  const klaw = e => { if (e.key === "Escape" && !document.body.classList.contains("layers-open")) { e.stopPropagation(); if (dod) { dod = false; pokaz(); rysuj(); } else close(); } };
  /* Na czas planera inne warstwy znikają, a po zamknięciu wracają. */
  const przelacz = (i, v) => { const el = document.getElementById(i); if (el && el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
  /* ?energia=kod.kod,zużycie,słońce,wiatraki,biogaz,magazyn */
  async function zAdresu(s) {
    const [k, c, ...z] = String(s).split(","); try { await dane(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); return; } const w = [...new Set(k.split(".").map(q => D.po.get(q)).filter(q => q != null))].slice(0, 3).filter((q, i, a) => !i || a.slice(0, i).some(p => D.g[p][11].includes(q))); if (!w.length) return;
    if (c === "d" || c === "u") czyje = c; else if (+c >= 10) { czyje = "w"; wlasne = Math.min(5e6, Math.round(+c)); } const l = z.map(Number); return ustaw(w, { z: l.length === 4 && l.every(q => Number.isFinite(q) && q >= 0) ? { pv: l[0], wi: l[1], bio: l[2], mag: l[3] } : null });
  }
  async function open(o = {}) {
    if (on) { if (o.adres) zAdresu(o.adres); return; } on = true; if (!box) zbuduj(); if (window.HerbyMapa?.isOpen()) window.HerbyMapa.close(false); window.NazwyMapa?.close(false); window.Biogaz?.close(false); window.Inwestycje?.close(false); window.Potencjal?.close(false); app.closeLayers?.();
    bylo = { c: map.getCenter(), z: map.getZoom() }; wroc = o.wroc || null; schowane = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(i => i && !/^(lyr|poi)/.test(i)); for (const i of schowane) przelacz(i, false);
    document.body.classList.add("energia-on"); box.hidden = false; okno?.ustaw(false); W = []; ter = plany = null; dod = false; otw.clear(); pokaz();
    window.UIHistory?.open("energia-plan", () => close(true)); map.on("click", klik); map.on("styledata", styl); addEventListener("keydown", klaw, true);
    if (o.adres && /^\d{7}/.test(o.adres)) return zAdresu(o.adres); if (map.getZoom() < 6 || o.wroc) map.fitBounds([[14.1, 49], [24.2, 54.9]], { padding: margines(), duration: ruch() });
    try { await dane(); warstwy(); } catch { app.toast("Nie udało się wczytać danych planera. Spróbuj ponownie."); }
  }
  function close(cofnij = true) {
    if (!on) return; on = false; nr++; window.UIHistory?.dismiss("energia-plan"); document.body.classList.remove("energia-on"); box.hidden = true; map.off("click", klik); map.off("styledata", styl); removeEventListener("keydown", klaw, true); zdejmij();
    for (const i of schowane) przelacz(i, true); schowane = []; if (cofnij) map.easeTo({ center: bylo.c, zoom: bylo.z, duration: ruch() });
  }
  return { open, close, isOpen: () => on, stan: () => ({ W: W.map(q => D.g[q][0]), Z, wyn, ter, adres: W.length ? adres() : "" }) };
})();
