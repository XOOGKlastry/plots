/* Prezentacja gminy: opowieść o gminie na mapie w rozdziałach. Startuje od razu (bez ekranu wczytywania): pierwszy rozdział gra,
   a dane kolejnych liczą się w tle; rozdział bez danych znika z paska, a niegotowy czeka chwilę za swoją planszą. Rozdziały: gmina (powiat,
   województwo, sąsiedzi, miejscowości), czym się wyróżnia (wskaźniki z czołówki i końca Polski), zdjęcia, czy wiesz, że…,
   10 lat zmian, ludzie (gęstość w równej siatce sześciokątów), pokolenia (piramida i prognoza), dojazdy, struktura terenu,
   drogi i kolej z przystankami, inwestycje, usługi, przyroda, historia, sieć energetyczna, OZE, ciekawostki, enklawy,
   zagrożenia, finał (po nim prezentacja sama się zamyka). Zdjęcia, ciekawostki i wskaźniki to osobne kroki: strzałka,
   przycisk albo stuknięcie przechodzi do następnego kroku, a po ostatnim do kolejnego rozdziału.
   Herb i nazwa gminy są stale w górnym pasku, ekran telefonu nie gaśnie (Wake Lock).
   Tryb wyłączny jak Struktura: zamyka inne moduły, chowa panele, po zakończeniu przywraca włączone warstwy.
   Sterowanie jak w relacjach: stuknięcie w prawą część ekranu to dalej, w lewą to wstecz, przytrzymanie wstrzymuje.
   Przy „ogranicz ruch” bez przelotów, plansz i animacji. */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const map = app.map, esc = app.esc, BASE = app.base;
  // „ogranicz ruch” z systemu albo wyłączone animacje w aplikacji (Warstwy → Animacje, ustawienia dostępności); liczone przy każdym otwarciu
  const calmNow = () => !(window.Motion?.on?.() ?? true) || (() => { try { return localStorage.getItem("plots.anim") === "0"; } catch { return false; } })();
  let calm = calmNow();
  const ic = n => window.Icons?.svg(n) || "";
  const nf = (v, d = 0) => Number(v).toLocaleString("pl-PL", { minimumFractionDigits: d, maximumFractionDigits: d });
  // limit czasu: zawieszony serwer nie blokuje startu prezentacji
  const json = u => fetch(u, { signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined }).then(r => r.ok ? r.json() : null).catch(() => null);
  const memo = new Map(), cached = u => { if (!memo.has(u)) memo.set(u, json(u)); return memo.get(u); };
  const JD = "https://xoogklastry.github.io/jakdaleko/";
  const timeout = ms => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
  const bin = u => { const k = "bin:" + u; if (!memo.has(k)) memo.set(k, fetch(JD + u, { signal: timeout(20000) }).then(r => r.ok ? r.arrayBuffer() : null).catch(() => { memo.delete(k); return null; })); return memo.get(k); };
  const pl = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
  const cnt = (n, a, b, c) => `${nf(n)} ${pl(n, a, b, c)}`;
  const PIG = "https://cbdgmapa.pgi.gov.pl/arcgis/rest/services";
  const arc = (svc, layers) => `${PIG}/${svc}/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&dpi=96&format=png32&transparent=true&layers=show:${layers}&f=image`;
  const W = (a, b) => ["interpolate", ["linear"], ["zoom"], 8, a, 14, b];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const BLUE = "#1c7ed6"; // kontur gminy i akcenty prezentacji w kolorach aplikacji

  const css = document.createElement("style");
  css.textContent = `
.pz-card{--pz-c:#1c7ed6;position:fixed;z-index:60;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));background:rgba(255,255,255,.93);-webkit-backdrop-filter:saturate(180%) blur(22px);backdrop-filter:saturate(180%) blur(22px);border-radius:22px;box-shadow:0 14px 44px rgba(16,24,40,.2),0 0 0 1px rgba(16,24,40,.05);padding:13px 16px 11px 20px;font-family:var(--ui,-apple-system,system-ui,sans-serif);color:#1c1c1e;transform:translateY(calc(100% + 40px));opacity:0;transition:transform .5s cubic-bezier(.2,1.1,.3,1),opacity .3s;max-height:42vh;overflow:auto;overscroll-behavior:contain;scrollbar-width:none}
.pz-card::-webkit-scrollbar{display:none}
.pz-card:before{content:"";position:absolute;left:0;top:14px;bottom:14px;width:4px;border-radius:0 4px 4px 0;background:var(--pz-c)}
.pz-card.in{transform:none;opacity:1}
@media(min-width:900px){.pz-card{left:20px;right:auto;bottom:20px;width:390px;max-height:calc(100vh - 110px);padding:16px 20px 13px 24px}}
.pz-k{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--pz-c)}
.pz-ic{width:24px;height:24px;border-radius:7px;display:grid;place-items:center;flex:none;background:var(--pz-c)}.pz-ic .ic{width:15px;height:15px;color:#fff}
.pz-n{margin-left:auto;font-variant-numeric:tabular-nums;color:#aeaeb2;font-weight:600;letter-spacing:0}
.pz-t{font-size:20px;font-weight:700;letter-spacing:-.02em;margin:7px 0 0;line-height:1.18}
.pz-big{display:flex;align-items:baseline;gap:7px;margin-top:4px;flex-wrap:wrap}.pz-big:has(b:empty){display:none}
.pz-big b{font-size:40px;font-weight:800;letter-spacing:-.035em;font-variant-numeric:tabular-nums;line-height:1.02;color:var(--pz-c)}.pz-big small{font-size:14px;color:#48484a;font-weight:600}
.pz-tx{font-size:14.5px;line-height:1.42;margin:5px 0 0;color:#3a3a3c}.pz-tx b{color:#1c1c1e}.pz-tx:empty{display:none}
.pz-more:empty{display:none}.pz-more{margin-top:8px}
.pz-spark{display:block;width:100%;height:50px;overflow:visible}.pz-spark path{fill:none;stroke:var(--pz-c);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.pz-spark .ar{fill:var(--pz-c);opacity:.1;stroke:none}.pz-spark text{font:600 10.5px -apple-system,system-ui,sans-serif;fill:#636366}
.pz-rows{display:grid;gap:5px;margin-top:6px}.pz-row{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:baseline;padding:5px 10px;background:#f2f2f7;border-radius:12px}
.pz-row span{font-size:13px;font-weight:600}.pz-row b{font-size:15px;font-variant-numeric:tabular-nums}.pz-row b.up{color:#2b8a3e}.pz-row b.dn{color:#c92a2a}.pz-row small{grid-column:1/-1;font-size:11.5px;color:#8e8e93}
.pz-chips{display:flex;gap:6px;margin:10px -16px 0 -20px;padding:0 16px 2px 20px;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap}.pz-chips::-webkit-scrollbar{display:none}.pz-chips:empty{display:none}
@media(min-width:900px){.pz-chips{flex-wrap:wrap;margin:10px 0 0;padding:0;overflow:visible}}
.pz-chip{flex:none;display:inline-flex;align-items:center;gap:6px;background:#f2f2f7;border-radius:999px;padding:5px 10px;font-size:12.5px;font-weight:600;transition:background .3s,color .3s,opacity .3s,transform .3s;white-space:nowrap}
.pz-chip i{width:10px;height:10px;border-radius:50%;flex:none}.pz-chip i.pz-grad{width:84px;height:8px;border-radius:5px}.pz-chip i.ring{background:#fff!important;border:2.5px solid currentColor;box-sizing:border-box}.pz-chip svg{width:18px;height:18px;flex:none}
.pz-chip.on{background:#1c1c1e;color:#fff;transform:scale(1.04)}.pz-chip.dim{opacity:.42}
.pz-foot{display:flex;align-items:center;gap:10px;margin-top:9px;flex-wrap:wrap}.pz-ctl:has(.pz-wide){flex:1 1 100%;justify-content:flex-start;order:-1}
.pz-src{flex:1;font-size:11px;color:#8e8e93;margin:0;line-height:1.3}
.pz-ctl{display:flex;gap:6px;flex:none;flex-wrap:wrap;justify-content:flex-end}
.pz-ctl button{width:36px;height:36px;border-radius:50%;border:0;background:#f2f2f7;color:#1c1c1e;display:grid;place-items:center;cursor:pointer}
.pz-ctl button .ic{width:18px;height:18px}.pz-ctl button[data-pz=play]{background:var(--pz-c);color:#fff}.pz-ctl button:active{transform:scale(.93)}
.pz-ctl .pz-wide{width:auto;border-radius:999px;padding:0 13px;font:600 13px -apple-system,system-ui,sans-serif;display:flex;gap:6px;align-items:center;height:36px}.pz-ctl .pz-wide .ic{width:16px;height:16px}
.pz-top{position:fixed;z-index:61;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 18px;display:flex;align-items:center;gap:10px;pointer-events:none;background:linear-gradient(rgba(255,255,255,.8),rgba(255,255,255,0))}
.pz-bars{flex:1;display:flex;gap:3px}.pz-bars span{flex:1;height:4px;border-radius:2px;background:rgba(60,60,67,.18);overflow:hidden}.pz-bars i{display:block;height:100%;width:0;border-radius:2px}
.pz-x{pointer-events:auto;border:0;border-radius:999px;background:rgba(255,255,255,.95);color:#1c1c1e;font:600 13px -apple-system,system-ui,sans-serif;padding:7px 12px;cursor:pointer;box-shadow:0 4px 16px rgba(16,24,40,.16);display:flex;gap:5px;align-items:center}.pz-x .ic{width:14px;height:14px}
.pz-tap{position:fixed;z-index:58;inset:0;touch-action:none;-webkit-tap-highlight-color:transparent}
.pz-dal{position:fixed;z-index:58;top:36%;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.93);color:#306078;box-shadow:0 4px 16px rgba(16,24,40,.22);pointer-events:none;opacity:0;transition:opacity .3s}.pz-dal .ic{width:22px;height:22px}.pz-dal.on{opacity:1}.pz-dal.p{right:12px}.pz-dal.l{left:12px}.pz-dal.l.on{opacity:.72}
.pz-dal.p::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #306078;animation:pzPuls 1.9s ease-out infinite}.pz-dal.p .ic{animation:pzKiw 1.9s ease-in-out infinite}@keyframes pzPuls{0%{transform:scale(1);opacity:.7}75%,100%{transform:scale(1.65);opacity:0}}@keyframes pzKiw{50%{transform:translateX(3px)}}
@media(min-width:900px){.pz-dal{top:50%;width:54px;height:54px}.pz-dal.p{right:22px}.pz-dal.l{left:430px}}
.pz-wst{position:fixed;z-index:63;inset:0;display:grid;grid-template:1fr auto/3fr 7fr;background:rgba(18,33,42,.6);color:#fff;font-family:var(--ui,-apple-system,system-ui,sans-serif);cursor:pointer;-webkit-tap-highlight-color:transparent;animation:pzWst .3s both}@keyframes pzWst{from{opacity:0}}
.pz-top.pz-w{z-index:64;background:none}.pz-top.pz-w :is(.pz-id,.pz-bars){visibility:hidden}
.pz-wst>div{display:grid;place-content:center;justify-items:center;text-align:center;gap:10px;padding:76px 8px 8px;font-size:15px;line-height:1.3}.pz-wst>div+div{border-left:2px dashed rgba(255,255,255,.45)}.pz-wst b{display:block;font-size:20px}.pz-wst i{position:relative;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#306078}.pz-wst i .ic{width:30px;height:30px}.pz-wst i::after{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid #fff;animation:pzPuls 1.9s ease-out infinite}.pz-wst div:first-child i::after{animation-delay:.95s}
.pz-wst footer{grid-column:1/3;padding:14px 20px calc(24px + env(safe-area-inset-bottom));text-align:center;font-size:14.5px;line-height:1.4}.pz-wst footer button{display:block;margin:14px auto 0;min-height:50px;padding:0 32px;border:0;border-radius:999px;background:#fff;color:#1f4456;font:700 16.5px var(--ui,system-ui,sans-serif);cursor:pointer}
body.no-anim :is(.pz-dal,.pz-dal .ic,.pz-wst,.pz-wst i,.pz-dal.p)::after,body.no-anim :is(.pz-dal .ic,.pz-wst){animation:none}@media(prefers-reduced-motion:reduce){.pz-dal.p::after,.pz-dal .ic,.pz-wst,.pz-wst i::after{animation:none!important}}
.pz-paused .pz-bars i{filter:grayscale(1) opacity(.6)}
.pz-intro{position:fixed;z-index:59;inset:0;display:grid;place-items:center;pointer-events:none;background:radial-gradient(closest-side,rgba(255,255,255,.92),rgba(255,255,255,.55) 70%,rgba(255,255,255,0));opacity:0;transition:opacity .3s}
.pz-intro.on{opacity:1}
.pz-intro>div{text-align:center;transform:translateY(8px) scale(.97);transition:transform .45s cubic-bezier(.2,1.2,.3,1);max-width:80vw;font-family:var(--ui,-apple-system,system-ui,sans-serif)}
.pz-intro.on>div{transform:none}
.pz-intro .pz-ii{width:58px;height:58px;border-radius:18px;display:grid;place-items:center;margin:0 auto 10px;box-shadow:0 12px 30px rgba(0,0,0,.18)}.pz-intro .pz-ii .ic{width:32px;height:32px;color:#fff}
.pz-intro small{display:block;font-size:12.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8e8e93}
.pz-intro h2{font-size:32px;font-weight:800;letter-spacing:-.03em;margin:4px 0 0;color:#1c1c1e;line-height:1.08}
.pz-intro p{font-size:15px;color:#48484a;margin:6px 0 0}
.pz-intro .pz-prog{width:210px;height:5px;border-radius:3px;background:rgba(60,60,67,.15);margin:14px auto 0;overflow:hidden}.pz-intro .pz-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#4dabf7,#1c7ed6);border-radius:3px;transition:width .3s}
.pz-in{animation:pzIn .5s cubic-bezier(.2,1,.3,1) both}@keyframes pzIn{from{opacity:0;transform:translateY(8px);filter:blur(6px)}}
.pz-spin{width:16px;height:16px;border:2.5px solid #e5e5ea;border-top-color:var(--pz-c);border-radius:50%;animation:pzSp .8s linear infinite;display:inline-block;vertical-align:-3px;margin-right:6px}@keyframes pzSp{to{transform:rotate(360deg)}}
.pz-pin{background:#1c1c1e;color:#fff;font:600 12.5px -apple-system,system-ui,sans-serif;padding:5px 10px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:62vw;overflow:hidden;text-overflow:ellipsis;transform-origin:50% 100%;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both;position:relative;margin-bottom:9px}
.pz-pin:after{content:"";position:absolute;left:50%;bottom:-5px;width:10px;height:10px;background:inherit;transform:translateX(-50%) rotate(45deg);border-radius:2px}
.pz-pin small{opacity:.75;font-weight:500;margin-left:4px}
.pz-pin.ph{width:168px;padding:4px;border-radius:13px;white-space:normal;text-align:left;background:#fff;color:#1c1c1e}
.pz-pin.ph img{display:block;width:100%;height:104px;object-fit:cover;border-radius:10px;background:#eee}
.pz-pin.ph span{display:block;padding:5px 6px 3px;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.pz-pin.ph small{display:inline;margin-left:3px;color:#a61e4d;opacity:1;font-weight:700}
.pz-pin.ph em{display:block;font-style:normal;font-weight:500;font-size:11.5px;color:#6b7280}
.pz-mk{display:flex;flex-direction:column;align-items:center;pointer-events:none}.pz-dot{width:14px;height:14px;border-radius:50%;background:#1c7ed6;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);box-sizing:border-box;animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both}
@keyframes pzPin{from{opacity:0;transform:translateY(8px) scale(.6)}}
.pz-oz{pointer-events:none}.pz-oz>i{display:block;position:relative;filter:drop-shadow(0 2px 4px rgba(16,24,40,.3));transition:opacity .5s,transform .5s cubic-bezier(.2,1.3,.3,1);transform-origin:50% 100%}
.pz-oz>i.hid{opacity:0;transform:scale(.3) translateY(6px)}.pz-oz>i.dim{opacity:.35;transform:scale(.8)}.pz-oz svg{display:block;overflow:visible}
.pz-oz b{position:absolute;top:-5px;right:-7px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#1c1c1e;color:#fff;font:700 10.5px/17px -apple-system,system-ui,sans-serif;text-align:center;border:1.5px solid #fff}
.pz-chip .pz-mini{display:inline-flex;width:18px;height:22px}.pz-chip .pz-mini svg{width:18px;height:22px}
.pz-ph{position:fixed;z-index:57;left:12px;top:82px;width:200px;height:150px;border-radius:20px;overflow:hidden;background:#e9ecef;box-shadow:0 14px 40px rgba(16,24,40,.22);opacity:0;transform:scale(.96);transition:opacity .5s,transform .5s cubic-bezier(.2,1.2,.3,1),left .5s cubic-bezier(.2,.9,.3,1),top .5s cubic-bezier(.2,.9,.3,1),width .5s cubic-bezier(.2,.9,.3,1),height .5s cubic-bezier(.2,.9,.3,1)}
.pz-ph.on{opacity:1;transform:none}.pz-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .7s;transform-origin:50% 50%}
.pz-ph img.on{opacity:1;animation:pzKb 7s ease-out both}@keyframes pzKb{from{transform:scale(1.03)}to{transform:scale(1)}}
.pz-ph figcaption{position:absolute;left:0;right:0;bottom:0;padding:22px 12px 8px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.62));color:#fff;font:500 11px/1.3 -apple-system,system-ui,sans-serif}
.pz-ph figcaption b{display:block;font-size:14px;font-weight:700;margin-bottom:2px}
body.no-anim .pz-ph img.on{animation:none}
.pz-x.pz-sh{padding:7px 10px}
.pz-hist{display:block;width:100%;height:auto;margin:10px 0 2px;overflow:visible}.pz-hist text{font:600 10px -apple-system,system-ui,sans-serif;fill:#8e8e93}.pz-hist text.me{font-size:11.5px;font-weight:800;fill:#0b3d91}
.pz-cm{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pz-cm section{min-width:0;border-radius:14px;padding:9px 11px;background:#fff4e9}.pz-cm .in{background:#e7f3ff}
.pz-cm h3{margin:0;font-size:12.5px;font-weight:700;color:#b04700}.pz-cm .in h3{color:#1864ab}.pz-cm p{margin:1px 0 5px;font-size:12.5px;color:#48484a}.pz-cm p b{font-size:20px;color:#1c1c1e}
.pz-cm ul{list-style:none;margin:0;padding:0;font-size:12.5px}.pz-cm li{display:flex;justify-content:space-between;gap:6px;padding:2px 0}.pz-cm li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pz-verd{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 11px;font-weight:700;font-size:13px;margin:0 0 8px}.pz-verd.good{background:#d8f5e1;color:#166534}.pz-verd.bad{background:#ffe3e0;color:#b42318}.pz-verd.neutral{background:#eceef2;color:#48484a}
.pz-podium{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:baseline;margin-top:8px;font-size:12px}.pz-podium span{color:#636366;font-weight:600;flex:1 1 100%}
.pz-podium b{background:#f2f2f7;border-radius:999px;padding:3px 9px;font-weight:600;white-space:nowrap}.pz-podium b small{color:#636366;font-weight:500}.pz-podium b.me{background:#d0ebff;color:#0b3d91}
.pz-intro.pz-load{background:radial-gradient(closest-side,rgba(255,255,255,.85),rgba(255,255,255,0))}.pz-intro.pz-load .pz-ii,.pz-intro.pz-load small,.pz-intro.pz-load h2,.pz-intro.pz-load p{display:none}.pz-intro.pz-load .pz-prog{width:min(260px,62vw);height:6px;margin:0 auto}
.pz-top{flex-direction:column;align-items:stretch;gap:7px;padding-bottom:12px}
.pz-r1{display:flex;align-items:center;gap:8px}
.pz-id{flex:1;min-width:0;display:flex;align-items:center;gap:8px;pointer-events:none}
.pz-id .municipality-crest{min-width:0;min-height:0;width:30px;height:34px;flex:none}.pz-id .municipality-crest img{width:30px;height:34px;object-fit:contain}.pz-id .municipality-crest>svg{width:22px;height:22px}
.pz-gn{font:800 16px/1.15 -apple-system,system-ui,sans-serif;letter-spacing:-.01em;color:#1c1c1e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 8px #fff,0 0 3px #fff}
.pz-gn small{display:block;font-size:11px;font-weight:600;color:#636366;letter-spacing:0}
.pz-viz{position:fixed;z-index:57;left:12px;right:12px;top:calc(72px + env(safe-area-inset-top));height:46vh;border-radius:20px;background:rgba(255,255,255,.97);box-shadow:0 14px 40px rgba(16,24,40,.18),0 0 0 1px rgba(16,24,40,.05);padding:12px 14px;box-sizing:border-box;display:flex;flex-direction:column;opacity:0;transform:scale(.97);transition:opacity .45s,transform .45s cubic-bezier(.2,1.2,.3,1);font-family:var(--ui,-apple-system,system-ui,sans-serif);color:#1c1c1e;overflow:hidden}
.pz-viz.on{opacity:1;transform:none}
@media(min-width:900px){.pz-viz{left:450px;right:auto;width:min(640px,calc(100vw - 490px));top:84px;height:min(560px,calc(100vh - 130px))!important}}
.pz-pyr{flex:1;display:flex;flex-direction:column;min-height:0}
.pz-pyr-h{display:grid;grid-template-columns:1fr 46px 1fr;align-items:baseline;font-size:12px;font-weight:700;color:#636366;margin-bottom:4px}.pz-pyr-h span:first-child{text-align:right}.pz-pyr-h b{text-align:center;font-size:16px;color:#1c1c1e;font-variant-numeric:tabular-nums}
.pz-pr{flex:1;min-height:0;display:grid;grid-template-columns:1fr 46px 1fr;align-items:stretch}
.pz-pr em{font-style:normal;font-size:10px;color:#636366;display:grid;place-items:center;font-variant-numeric:tabular-nums}
.pz-pr i{position:relative;display:block;margin:1px 0}
.pz-pr u{position:absolute;top:0;bottom:0;left:0;right:0;border-radius:3px;transition:transform .6s cubic-bezier(.2,.9,.3,1);transform:scaleX(0)}
.pz-pr i.m u{background:#4dabf7;transform-origin:100% 50%;border-radius:3px 0 0 3px}.pz-pr i.k u{background:#f783ac;transform-origin:0 50%;border-radius:0 3px 3px 0}
.pz-pr s{position:absolute;top:-1px;bottom:-1px;width:0;border-left:2px solid rgba(28,28,30,.6);transition:left .6s cubic-bezier(.2,.9,.3,1),right .6s cubic-bezier(.2,.9,.3,1),opacity .4s;opacity:0}
.pz-pyr.ref .pz-pr s{opacity:1}
.pz-pyr-f{flex:none;height:44px;margin-top:6px}.pz-pyr-f:empty{display:none}.pz-pyr-f svg{display:block;width:100%;height:100%;overflow:visible}
.pz-pyr-f path{fill:none;stroke:#d6336c;stroke-width:2.2}.pz-pyr-f circle{fill:#d6336c;stroke:#fff;stroke-width:2}.pz-pyr-f text{font:600 10px -apple-system,system-ui,sans-serif;fill:#636366}
.pz-sbar{display:flex;height:16px;border-radius:8px;overflow:hidden;margin-top:8px;gap:2px}.pz-sbar i{display:block;height:100%;transition:opacity .4s,flex-grow .6s}.pz-sbar i.dim{opacity:.28}
.pz-ref{font:800 12px/1 -apple-system,system-ui,sans-serif;padding:4px 7px;border-radius:5px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);animation:pzPin .5s cubic-bezier(.2,1.4,.3,1) both;pointer-events:none}
.pz-ref.k,.pz-ref.a,.pz-ref.s{background:#d62828;color:#fff}.pz-ref.w{background:#ffd43b;color:#1c1c1e}
body.pz-open .maplibregl-ctrl-attrib,body.pz-open .maplibregl-ctrl-logo{display:none!important}
body.pz-open #panel,body.pz-open .side-mods,body.pz-open #layerPanel,body.pz-open #layersFab,body.pz-open .layer-fab,body.pz-open .fabs,body.pz-open #collapse,body.pz-open #search,body.pz-open .maplibregl-ctrl-top-right,body.pz-open .maplibregl-ctrl-scale,body.pz-open .maplibregl-ctrl-bottom-right .maplibregl-ctrl-group,
body.pz-open .urz-pin,body.pz-open .urz-panel,body.pz-open .urz-view,body.pz-open .ext-chip,body.pz-open .bm-toggle,body.pz-open .maplibregl-popup,body.pz-open .distance-fab,body.pz-open .mode-switch{display:none!important}`;
  css.textContent += `
/* Prezentacja jest trybem pełnoekranowym: nawigacja nie przykrywa karty,
   a stale widoczne sterowanie nie jest częścią przewijanego tekstu. */
html[data-atlas-portal] body.pz-open #map{inset:0!important}
html[data-atlas-portal] body.pz-open #atlasChrome,body.pz-open .plots-podklad-znak{display:none!important}
.pz-card{box-sizing:border-box;display:flex;flex-direction:column;max-height:46dvh;overflow:hidden;padding-bottom:10px}
.pz-content{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:0 3px 4px 0}.pz-content .pz-chips{margin:8px 0 0;padding:0 0 3px}
.pz-card .pz-foot{flex:none;padding-top:7px;margin-top:3px;border-top:1px solid #e8ebee}
.pz-card .pz-ctl{gap:5px}.pz-card .pz-ctl button{min-width:40px;min-height:40px}
.pz-card .pz-src{overflow-wrap:anywhere;max-width:100%}
.pz-t,.pz-tx,.pz-row span{overflow-wrap:anywhere}.pz-k{min-width:0}.pz-kl{min-width:0}
.pz-top .pz-gn{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.pz-crest{pointer-events:none;display:inline-flex!important;align-items:center;justify-content:center;filter:grayscale(1);opacity:.56;transition:opacity .55s}
.pz-crest .municipality-crest{position:relative;min-width:0;min-height:0;width:28px;height:34px;overflow:visible}
.pz-crest .municipality-crest a{pointer-events:none}.pz-crest .municipality-crest img{width:28px;height:34px;object-fit:contain}
.pz-crest .municipality-crest>svg{width:18px;height:21px}
.pz-crest.me{opacity:1;filter:none;z-index:2}
.pz-crest.me .municipality-crest{width:42px;height:49px;filter:drop-shadow(0 0 7px #fff)}
.pz-crest.me .municipality-crest img{width:42px;height:49px}
.pz-crest.me .municipality-crest::after{content:"";position:absolute;inset:-5px;border:2px solid #1c7ed6;border-radius:20px;animation:pzCrest 2s ease-out infinite}
@keyframes pzCrest{0%{opacity:.9;transform:scale(.88)}75%,100%{opacity:0;transform:scale(1.3)}}
.pz-crest.fade{opacity:0}
@media(min-width:900px){.pz-card{max-height:calc(100dvh - 110px)}}
@media(max-height:500px) and (max-width:899px){.pz-card{max-height:50dvh;padding-top:8px}.pz-card .pz-foot{gap:5px}.pz-card .pz-ctl button{min-width:36px;min-height:36px}.pz-big b{font-size:30px}}
@media(prefers-reduced-motion:reduce){.pz-crest.me .municipality-crest::after{animation:none}.pz-card,.pz-crest{transition:none}}
body.no-anim .pz-crest.me .municipality-crest::after{animation:none}
`;
  document.head.append(css);

  /* ---------- ikony OZE: pinezka z białym krążkiem i animowanym rysunkiem (SVG SMIL, bez konfliktu z pozycją markera) ---------- */
  const anim = (x) => calm ? "" : x;
  const badge = (ring, inner, dash) => `<svg width="34" height="42" viewBox="0 0 34 42"><path d="M17 41 11.5 31h11z" fill="${ring}"/><circle cx="17" cy="17" r="15" fill="#fff" stroke="${ring}" stroke-width="2.6"${dash ? ' stroke-dasharray="4 3"' : ""}/>${inner}</svg>`;
  const blade = c => `<path d="M17 15.5c-.9-3.2-.8-7 .3-10.4.4-1 1-.9 1.2.1.5 3.2-.2 7-1.5 10.3z" fill="${c}"/>`;
  const SVG = {
    wind: (c, speed) => badge(c, `<path d="M16.1 16h1.8l.8 13.5h-3.4z" fill="${c}"/><g>${blade(c)}<g transform="rotate(120 17 15.5)">${blade(c)}</g><g transform="rotate(240 17 15.5)">${blade(c)}</g>` +
      (speed ? anim(`<animateTransform attributeName="transform" type="rotate" from="0 17 15.5" to="360 17 15.5" dur="${speed}s" repeatCount="indefinite"/>`) : "") + `</g><circle cx="17" cy="15.5" r="1.9" fill="#fff" stroke="${c}" stroke-width="1.4"/>`, !speed),
    pv: () => badge("#f59f00", `<defs><linearGradient id="pzPvG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82e0"/><stop offset="1" stop-color="#0f3470"/></linearGradient></defs>` +
      `<circle cx="24.3" cy="8.4" r="4.6" fill="#ffe066" opacity=".45"/><circle cx="24.3" cy="8.4" r="2.8" fill="#fab005">${anim('<animate attributeName="r" values="2.5;3.2;2.5" dur="2.4s" repeatCount="indefinite"/>')}</circle>` +
      `<path d="M10.5 24.6v3.4M22 24.6v3.4" stroke="#495057" stroke-width="1.6" stroke-linecap="round"/><path d="M5.2 24.8 9.6 12.6h17.6l-3.3 12.2z" fill="url(#pzPvG)" stroke="#0b2a5b" stroke-width=".9" stroke-linejoin="round"/>` +
      `<path d="M7.4 18.7h18.2M14 12.6l-3.3 12.2M18.4 12.6l-2.9 12.2M22.8 12.6l-2.6 12.2" stroke="#9cc3ff" stroke-width=".75"/>` +
      `<path d="M9.6 12.6h3l-4.4 12.2h-3z" fill="#fff" opacity="0">${anim('<animate attributeName="opacity" values="0;0;.7;0" keyTimes="0;.55;.75;1" dur="2.4s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;13 0;16 0" keyTimes="0;.55;.85;1" dur="2.4s" repeatCount="indefinite"/>')}</path>`),
    bio: () => badge("#2f9e44", `<path d="M6 26v-5.5a6 6 0 0 1 12 0V26z" fill="#2f9e44"/><path d="M16 26v-4a5 5 0 0 1 10 0v4z" fill="#69db7c" stroke="#fff" stroke-width="1"/><path d="M5 26.2h23" stroke="#495057" stroke-width="1.6" stroke-linecap="round"/>` +
      [[12, 1.6, 0], [21, 1.3, 1.1]].map(([x, r, d]) => `<circle cx="${x}" cy="13" r="${r}" fill="#40c057" opacity="${calm ? .8 : 0}">${anim(`<animate attributeName="cy" values="14;6" dur="2.2s" begin="${d}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.9;0" dur="2.2s" begin="${d}s" repeatCount="indefinite"/>`)}</circle>`).join("")),
    hydro: () => badge("#0c8599", `<path d="M9 8h16v10H9z" fill="#0c8599"/><path d="M18.5 9.5l-3.5 4.5h2.8l-1.6 3.5 4.3-5h-2.7l1.7-3z" fill="#fff"/><g>${anim('<animateTransform attributeName="transform" type="translate" values="0 0;-4 0;0 0" dur="1.8s" repeatCount="indefinite"/>')}<path d="M5 23q3-3 6 0t6 0 6 0 6 0 6 0" fill="none" stroke="#1c7ed6" stroke-width="2.2" stroke-linecap="round"/></g>`)
  };
  /* Marker z animowaną ikoną; zwraca wewnętrzny element (klasy hid/dim), n > 1 rysuje licznik. */
  function ozMarker(c, svg, n = 0) { const el = document.createElement("div"); el.className = "pz-oz"; el.innerHTML = `<i class="hid">${svg}${n > 1 ? `<b>${n}</b>` : ""}</i>`;
    const m = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat(c).addTo(map); owned.scene.markers.push(m); return el.firstChild; }
  /* Łączy punkty bliższe niż px pikseli przy danym zoomie (żeby ikony na siebie nie nachodziły). */
  function groupPts(pts, zoom, px = 30, w = () => 1) { const mpp = 78271.5 * Math.cos(G.center[1] * Math.PI / 180) / Math.pow(2, zoom) / 1000, lim = px * mpp, out = [];
    for (const p of pts) { const g = out.find(o => km(o.c, p.c) < lim); if (g) g.n += w(p); else out.push({ c: p.c, n: w(p) }); } return out; }

  const GPZ_SVG = (px = 96) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 96 96"><rect x="4" y="14" width="78" height="78" rx="22" fill="#c92a2a" stroke="#fff" stroke-width="6"/><circle cx="33" cy="53" r="15" fill="none" stroke="#fff" stroke-width="6"/><circle cx="53" cy="53" r="15" fill="none" stroke="#fff" stroke-width="6"/><circle cx="74" cy="22" r="18" fill="#ffd43b" stroke="#fff" stroke-width="5"/><path d="M78 9 66 25h8l-4 13 12-17h-8z" fill="#c92a2a"/></svg>`;
  const svgImg = svg => { const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); return im.decode().then(() => im, () => null); };

  /* ---------- geometria ---------- */
  let G = null; // { k, n, g (wiersz gminy), polys, bbox, center, diag (m) }
  const inR = (p, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const inside = p => !!G && p[0] >= G.bbox[0] && p[0] <= G.bbox[2] && p[1] >= G.bbox[1] && p[1] <= G.bbox[3] && G.polys.some(poly => inR(p, poly[0]) && !poly.slice(1).some(h => inR(p, h)));
  const near = (p, m = .01) => !!G && p[0] >= G.bbox[0] - m && p[0] <= G.bbox[2] + m && p[1] >= G.bbox[1] - m && p[1] <= G.bbox[3] + m;
  const centroid = ring => { let x = 0, y = 0; for (const c of ring) { x += c[0]; y += c[1]; } return [x / ring.length, y / ring.length]; };
  const km = (a, b) => { const dx = (b[0] - a[0]) * 111.32 * Math.cos((a[1] + b[1]) * Math.PI / 360), dy = (b[1] - a[1]) * 110.57; return Math.hypot(dx, dy); };
  const bboxOf = cs => { let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const c of cs) { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; } return [x0, y0, x1, y1]; };
  const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2) * 111.32 * 110.57 * Math.cos((r[0]?.[1] || 52) * Math.PI / 180); };
  const polysOf = g => g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
  const linesOf = g => g?.type === "LineString" ? [g.coordinates] : g?.type === "MultiLineString" ? g.coordinates : [];
  const lineIn = g => linesOf(g).some(l => l.some(inside));
  const kmIn = g => { let s = 0; for (const l of linesOf(g)) for (let i = 1; i < l.length; i++) if (inside(l[i - 1]) && inside(l[i])) s += km(l[i - 1], l[i]); return s; };
  const fc = features => ({ type: "FeatureCollection", features });
  const ptOf = g => g.type === "Point" ? g.coordinates : g.type === "Polygon" ? centroid(g.coordinates[0]) : g.type === "MultiPolygon" ? centroid(g.coordinates[0][0]) : null;
  /* Punkty podwarstwy kafli w granicach gminy (bez powtórzeń z sąsiednich kafli). */
  function tilePts(src, layer) { const s = new Map(); for (const f of map.querySourceFeatures(src, { sourceLayer: layer })) { const p = ptOf(f.geometry); if (p && inside(p)) s.set(p.map(v => v.toFixed(4)).join(), { c: p, p: f.properties }); } return [...s.values()]; }

  /* ---------- mapa: warstwy należące do prezentacji ---------- */
  const owned = { scene: { layers: [], sources: [], markers: [], stop: [] }, global: { layers: [], sources: [], markers: [], stop: [] } };
  function addSrc(id, spec, scope = "scene") { if (!map.getSource(id)) { map.addSource(id, spec); owned[scope].sources.push(id); } return map.getSource(id); }
  function addLyr(spec, before, scope = "scene") { if (map.getLayer(spec.id)) return; try { map.addLayer(spec, before && map.getLayer(before) ? before : undefined); owned[scope].layers.push(spec.id); } catch (e) { console.warn("Prezentacja:", spec.id, e.message); } }
  function pin(lngLat, html, scope = "scene") { const el = document.createElement("div"); el.className = "pz-mk"; el.innerHTML = `<div class="pz-pin">${html}</div><i class="pz-dot"></i>`;
    const m = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 7] }).setLngLat(lngLat).addTo(map); owned[scope].markers.push(m); return m; }
  const unpin = () => { const keep = []; owned.scene.markers.splice(0).forEach(m => m.getElement().classList.contains("pz-mk") ? m.remove() : keep.push(m)); owned.scene.markers.push(...keep); };
  function clear(scope) { const o = owned[scope];
    o.stop.splice(0).forEach(f => { try { f(); } catch { /* już zatrzymane */ } });
    o.markers.splice(0).forEach(m => m.remove());
    o.layers.splice(0).reverse().forEach(id => map.getLayer(id) && map.removeLayer(id));
    o.sources.splice(0).forEach(id => map.getSource(id) && map.removeSource(id)); }
  const paint = (id, p, v) => map.getLayer(id) && map.setPaintProperty(id, p, v);
  const lineFull = () => { if (!map.getLayer("pz-line")) return; map.setPaintProperty("pz-line", "line-gradient", undefined); map.setPaintProperty("pz-line", "line-color", BLUE); };
  /* Pętla klatek dla animacji sceny; fn zwraca false, żeby skończyć. Zatrzymywana przy zmianie sceny. */
  function frames(fn, scope = "scene") { let on = true, r = 0; const f = t => { if (!on) return; if (fn(t) === false) { on = false; return; } r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); owned[scope].stop.push(() => { on = false; cancelAnimationFrame(r); }); }
  /* Animacja od 0 do 1 w czasie ms (np. rysowanie linii, pojawianie się pól). */
  function tween(ms, fn) { const t0 = performance.now(), L = calm ? 1 : ms; frames(now => { const p = Math.min(1, (now - t0) / L); fn(1 - Math.pow(1 - p, 2)); if (p >= 1) return false; }); }
  /* Czeka, aż źródło wczyta kafle w bieżącym widoku i mapa stanie (najwyżej ms). */
  function idle(src, ms = 7000, still = true) { return new Promise(r => { const t0 = performance.now(); const f = () => { if (!document.body.classList.contains("pz-open")) return r(false);
    if ((map.getSource(src) && map.isSourceLoaded(src) && (!still || !map.isMoving())) || performance.now() - t0 > ms) return r(true); setTimeout(f, 120); }; setTimeout(f, 200); }); }
  // Rzeczywisty obszar mapy i kart, także przy krótkim ekranie i pasku Chrome.
  const stacked = () => innerWidth < 900;
  const frameInsets = (h, header, card, stacked) => {
    const top = Math.min(Math.max(0, header + 12), h * .22);
    const bottom = stacked ? Math.min(Math.max(card + 20, h * .29), h - top - Math.min(110, h * .25)) : 34;
    return { top, bottom, left: stacked ? 18 : 440, right: stacked ? 18 : 28 };
  };
  function pad() {
    const h = map.getCanvas().clientHeight || innerHeight;
    return frameInsets(h, ui?.top.offsetHeight || 64, ui?.card.offsetHeight || h * .30, stacked());
  }
  function freeFrame() {
    const p = pad(), w = innerWidth, h = innerHeight;
    return { L: p.left, R: p.right, T: p.top + 5, B: p.bottom + 5, width: Math.max(1, w - p.left - p.right), height: Math.max(1, h - p.top - p.bottom - 10) };
  }
  function watchFrame(fn) {
    addEventListener("resize", fn);
    const ob = typeof ResizeObserver === "function" && ui ? new ResizeObserver(fn) : null;
    if (ob) { ob.observe(ui.top); ob.observe(ui.card); }
    owned.scene.stop.push(() => { removeEventListener("resize",fn); ob?.disconnect(); });
  }
  /* Kamera na obszar: środek obszaru w środku widocznej części mapy (nad kartą), zoom liczony w Mercatorze, przy pochyleniu nieco mniejszy. */
  const merc = ([x, y]) => [(x + 180) / 360 * 512, (1 - Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / Math.PI) / 2 * 512];
  function camFor(bounds, extra = {}) {
    const p = pad(), [[x0, y0], [x1, y1]] = bounds, a = merc([x0, y1]), b = merc([x1, y0]), Wd = map.getCanvas().clientWidth, H = map.getCanvas().clientHeight;
    const z = Math.log2(Math.min(Math.max(1, Wd - p.left - p.right) / Math.max(1e-9, b[0] - a[0]), Math.max(1, H - p.top - p.bottom) / Math.max(1e-9, b[1] - a[1])));
    const tilt = (extra.pitch || 0) / 220 + Math.abs(extra.bearing || 0) / 300;
    return { center: [(x0 + x1) / 2, (y0 + y1) / 2], zoom: Math.max(2, Math.min(16, z - .08 - tilt + (extra.dz || 0))), padding: p, pitch: extra.pitch || 0, bearing: extra.bearing || 0 };
  }
  function fly(cam, ms) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.flyTo({ ...c, duration: ms, essential: true, curve: 1.3 }); }
  function ease(cam, ms, linear) { if (!cam) return; const { dz, ...c } = cam; void dz; if (calm || !ms) map.jumpTo(c); else map.easeTo({ ...c, duration: ms, ...(linear ? { easing: x => x } : {}), essential: true }); }
  const gBounds = () => [[G.bbox[0], G.bbox[1]], [G.bbox[2], G.bbox[3]]];
  const bnds = b => [[b[0], b[1]], [b[2], b[3]]];
  /* Powolny najazd kamery w trakcie sceny, żeby mapa żyła także wtedy, gdy nic się nie zmienia. */
  const drift = (ms, dz = .3, db = 0) => { if (!calm) map.easeTo({ zoom: map.getZoom() + dz, bearing: map.getBearing() + db, duration: ms, easing: x => x, essential: true }); };
  /* Szybkie przybliżenie na punkt albo grupę punktów (najwyżej o dz poziomów bliżej niż cała gmina) i powrót do całej gminy. */
  const gz = () => camFor(gBounds())?.zoom || 11;
  function zoomOn(pts, o = {}) { const P = (typeof pts?.[0] === "number" ? [pts] : pts || []).filter(Array.isArray); if (!P.length) return;
    const b = bboxOf(P), zmax = Math.min(o.max || 15.5, gz() + (o.dz ?? 2.4)), pitch = o.pitch ?? 45, bearing = o.bearing ?? 0;
    let cam; if (b[2] - b[0] < 2e-4 && b[3] - b[1] < 2e-4) cam = { center: P[0], zoom: zmax, padding: pad(), pitch, bearing };
    else { const e = Math.max(b[2] - b[0], b[3] - b[1]) * .15 + .003; cam = camFor([[b[0] - e, b[1] - e], [b[2] + e, b[3] + e]], { pitch, bearing }); cam.zoom = Math.min(cam.zoom, zmax); }
    fly(cam, o.ms ?? 1200); }
  const back = (ms = 1000, pitch = 30, bearing = 0) => ease(camFor(gBounds(), { pitch, bearing }), ms);

  /* ---------- karta, plansze i sterowanie ---------- */
  const INTRO = 800;
  let hid = [], ui = null, scenes = [], cur = -1, t = 0, dur = 1, steps = [], subs = [], endTimer = 0, paused = false, held = false, loading = false, raf = 0, last = 0, token = 0, saved = [], ended = false, off = 0;
  const ctlHtml = () => `<button type="button" data-pz="prev" aria-label="Wstecz">${ic("caret-left")}</button><button type="button" data-pz="play" aria-label="${paused ? "Odtwarzaj" : "Wstrzymaj"}">${ic(paused ? "play" : "pause")}</button><button type="button" data-pz="next" aria-label="Dalej">${ic("caret-right")}</button>`;
  function shell() {
    ui?.root.forEach(e => e.remove());
    const top = document.createElement("div"); top.className = "pz-top"; top.innerHTML = `<div class="pz-bars"></div><div class="pz-r1"><div class="pz-id"></div><button type="button" class="pz-x pz-sh" aria-label="Udostępnij prezentację">${ic("share-network")}</button><button type="button" class="pz-x pz-end">${ic("x")}Zakończ</button></div>`;
    const tap = document.createElement("div"); tap.className = "pz-tap"; tap.setAttribute("aria-hidden", "true");
    const intro = document.createElement("div"); intro.className = "pz-intro"; intro.innerHTML = `<div><i class="pz-ii"></i><small></small><h2></h2><p></p><div class="pz-prog" hidden role="progressbar" aria-label="Wczytywanie prezentacji" aria-valuemin="0" aria-valuemax="100"><i></i></div></div>`;
    const card = document.createElement("section"); card.className = "pz-card"; card.setAttribute("aria-label", "Prezentacja gminy"); card.setAttribute("aria-live", "polite");
    card.innerHTML = `<div class="pz-content"><div class="pz-k"><i class="pz-ic"></i><span class="pz-kl"></span><span class="pz-n"></span></div><h2 class="pz-t"></h2><div class="pz-big"><b></b><small></small></div><p class="pz-tx"></p><div class="pz-more"></div><div class="pz-chips"></div></div>
      <div class="pz-foot"><p class="pz-src"></p><div class="pz-ctl">${ctlHtml()}</div></div>`;
    const strz = ["l", "p"].map(k => { const e = document.createElement("div"); e.className = "pz-dal " + k; e.setAttribute("aria-hidden", "true"); e.innerHTML = ic(k === "l" ? "caret-left" : "caret-right"); return e; });
    document.body.append(...strz, tap, intro, card, top);
    ui = { root: [top, tap, intro, card, ...strz], strz, top, tap, intro, card, bars: top.querySelector(".pz-bars"), q: s => card.querySelector(s) };
    let lastPad = "";
    const refit = () => {
      if (!ui || ui.card !== card || cur < 0 || !stacked()) return;
      const p = pad(), key = JSON.stringify(p);
      if (key !== lastPad) { lastPad = key; if (!map.isMoving() && JSON.stringify(map.getPadding()) !== key) map.setPadding(p); }
    };
    const obs = typeof ResizeObserver === "function" ? new ResizeObserver(refit) : null;
    if (obs) { obs.observe(top); obs.observe(card); owned.global.stop.push(() => obs.disconnect()); }
    const settled = () => { const p = pad(); if (["top","bottom","left","right"].some(k => Math.abs(map.getPadding()[k] - p[k]) > 1)) { lastPad = ""; refit(); } };
    map.on("moveend", settled); owned.global.stop.push(() => map.off("moveend", settled));
    top.querySelector(".pz-end").onclick = () => close(); top.querySelector(".pz-sh").onclick = () => share();
    card.querySelector(".pz-ctl").onclick = e => { const b = e.target.closest("[data-pz]"); if (!b) return; const a = b.dataset.pz;
      if (a === "prev") nav(-1); else if (a === "next") nav(1); else if (a === "play") { if (ended) restart(); else setPaused(!paused); }
      else if (a === "again") restart(); else if (a === "end") close(); else if (a === "share") share(); else if (a === "struct") { close(); setTimeout(() => window.Struktura?.open?.(), 350); } };
    // stuknięcie: lewa część wstecz, reszta dalej; przytrzymanie wstrzymuje
    let down = 0, hold = 0;
    tap.addEventListener("pointerdown", e => { down = performance.now(); hold = setTimeout(() => { held = true; ui.top.classList.add("pz-paused"); }, 230); e.preventDefault(); });
    const up = e => { clearTimeout(hold); const wasHeld = held; held = false; ui.top.classList.toggle("pz-paused", paused);
      if (!down) return; down = 0; if (wasHeld) return; if (e.type === "pointercancel") return;
      if (ended || !scenes.length) return; nav(e.clientX < innerWidth * .3 ? -1 : 1); };
    tap.addEventListener("pointerup", up); tap.addEventListener("pointercancel", up);
    tap.addEventListener("wheel", e => e.preventDefault(), { passive: false });
  }
  /* Pulsująca strzałka z prawej (dalej) i spokojna z lewej (wstecz): pokazują, gdzie stuknąć. */
  function strzalki(on = true) { if (!ui) return; ui.strz[0].classList.toggle("on", on && cur > 0); ui.strz[1].classList.toggle("on", on); }
  /* Krótkie wprowadzenie przed prezentacją, przy pierwszych trzech uruchomieniach. Dane wczytują się w tym czasie w tle. */
  function wstep() {
    let ile = 0; try { ile = +localStorage.getItem("plots.pz.wstep") || 0; } catch { /* bez pamięci */ }
    if (ile >= 3) return Promise.resolve();
    return new Promise(r => { const mob = app.isMobile(), e = document.createElement("div"); e.className = "pz-wst"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Jak oglądać prezentację"); const co = mob ? "Stuknij" : "Kliknij";
      e.innerHTML = `<div><i>${ic("caret-left")}</i><span><b>Wstecz</b>${co} z lewej</span></div><div><i>${ic("caret-right")}</i><span><b>Dalej</b>${co} z prawej</span></div><footer>Prezentacja leci sama. Przytrzymaj ${mob ? "palec" : "przycisk myszy"}, żeby ją zatrzymać.${mob ? "" : " Działają też strzałki na klawiaturze."}<button type="button">Zaczynamy</button></footer>`;
      const klaw = z => { if (!e.isConnected) { removeEventListener("keydown", klaw, true); return; } if (z.key === "Escape") { z.stopPropagation(); removeEventListener("keydown", klaw, true); close(); } else if (["Enter", " ", "ArrowRight"].includes(z.key)) { z.preventDefault(); z.stopPropagation(); start(); } };
      const start = () => { removeEventListener("keydown", klaw, true); e.remove(); try { localStorage.setItem("plots.pz.wstep", ile + 1); } catch { /* bez pamięci */ } r(); };
      e.onclick = start; addEventListener("keydown", klaw, true); ui.root.push(e); document.body.append(e); ui.top.classList.add("pz-w"); e.querySelector("button").focus({ preventScroll: true }); });
  }
  function setPaused(v) { paused = v; ui.top.classList.toggle("pz-paused", v); const b = ui.q("[data-pz=play]"); if (b) { b.innerHTML = ic(v ? "play" : "pause"); b.setAttribute("aria-label", v ? "Odtwarzaj" : "Wstrzymaj"); } }
  function bars() { ui.bars.innerHTML = scenes.map(s => `<span><i style="background:${s.color}"></i></span>`).join(""); }
  function barFill() { if (!ui) return; [...ui.bars.children].forEach((s, i) => { s.firstChild.style.width = i < cur ? "100%" : i > cur ? "0" : Math.min(100, t / dur * 100) + "%"; }); }
  function plate(icon, color, small, title, sub, prog) {
    const q = s2 => ui.intro.querySelector(s2); ui.intro.classList.remove("pz-load");
    q(".pz-ii").style.background = color; q(".pz-ii").innerHTML = ic(icon);
    q("small").textContent = small; q("h2").textContent = title; q("p").textContent = sub || "";
    q(".pz-prog").hidden = prog == null; if (prog != null) q(".pz-prog i").style.width = Math.round(prog * 100) + "%";
    ui.intro.classList.add("on"); ui.card.classList.remove("in");
  }
  function hideIntro() { if (!ui) return; ui.intro.classList.remove("on", "pz-load"); ui.intro.querySelector(".pz-prog").hidden = true; ui.card.classList.add("in"); }
  /* Karta: nagłówek rozdziału, tytuł, duża liczba, tekst, dodatkowy blok, legenda i źródło. Podane pola zastępują poprzednie. */
  function card(o, animate = true) {
    if (!ui) return; const q = ui.q, s = scenes[cur];
    if (s) { ui.card.style.setProperty("--pz-c", s.color); q(".pz-ic").innerHTML = ic(s.icon); q(".pz-kl").textContent = o.kicker || s.label; q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; }
    const set = (sel, html) => { const el = q(sel); el.innerHTML = html; if (animate && !calm && html) { el.classList.remove("pz-in"); void el.offsetWidth; el.classList.add("pz-in"); } };
    if ("title" in o) { set(".pz-t", esc(o.title || "")); q(".pz-content").scrollTop = 0; }
    if ("big" in o) { const b = q(".pz-big b"); b.dataset.n = ""; b.textContent = o.big == null ? "" : typeof o.big === "number" ? nf(0, o.dec || 0) : o.big; q(".pz-big small").textContent = o.unit || "";
      if (typeof o.big === "number") count(b, o.big, o.dec || 0, o.countMs); }
    if ("text" in o) set(".pz-tx", o.text || "");
    if ("more" in o) set(".pz-more", o.more || "");
    if ("chips" in o) q(".pz-chips").innerHTML = (o.chips || []).map((c, i) => `<span class="pz-chip" data-i="${i}"${c.ring ? ` style="color:${c.c}"` : ""}>${c.svg || (c.c ? `<i${c.ring ? ` class="ring"` : ""} style="background:${c.c}"></i>` : "")}${c.html || esc(c.t)}</span>`).join("");
    if ("src" in o) q(".pz-src").textContent = (o.src ? "Źródło: " + o.src + ". " : "") + ("baseSrc" in o ? o.baseSrc : "Podkład: © OpenStreetMap, OpenFreeMap");
  }
  function chipState(i, cls = "on") { if (!ui) return; ui.card.querySelectorAll(".pz-chip").forEach(c => { const k = +c.dataset.i; c.classList.toggle("on", cls === "on" && k === i); if (cls === "upto") c.classList.toggle("dim", k > i); if (cls === "on" && k === i) c.parentElement.scrollTo?.({ left: Math.max(0,c.offsetLeft-c.parentElement.offsetLeft-(c.parentElement.clientWidth-c.offsetWidth)/2), behavior: calm ? "auto" : "smooth" }); }); }
  function count(el, to, dec, ms = 1300) { const t0 = performance.now(), my = String(++count.n); el.dataset.n = my;
    const f = now => { if (el.dataset.n !== my) return; const q = calm ? 1 : Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - q, 3); el.textContent = nf(to * e, dec); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  count.n = 0;
  const bigNow = (v, unit, dec = 0) => { if (!ui) return; const b = ui.q(".pz-big b"); ui.q(".pz-big small").textContent = unit || ""; if (typeof v === "number") count(b, v, dec, 700); else { b.dataset.n = ""; b.textContent = v ?? ""; } };
  const at = (ms, fn) => { steps.push({ at: Math.max(0, (calm ? Math.min(ms, 50) : ms) + off), fn }); steps.sort((a, b) => a.at - b.at); };
  const setDur = ms => { dur = Math.max(dur, (calm ? Math.max(4000, ms * .8) : ms) + off); };
  /* Kroki wewnątrz rozdziału (kolejne zdjęcia, ciekawostki, wskaźniki): strzałki i stuknięcia przechodzą po nich jak po rozdziałach.
     Czas kroków nie jest skracany przy „ogranicz ruch”, bo każdy krok trzeba przeczytać. */
  const subAt = (ms, fn) => { const a = ms + off; subs.push(a); steps.push({ at: a, fn }); steps.sort((x, y) => x.at - y.at); };
  const subDur = ms => { dur = Math.max(dur, ms + off); };
  function seek(ms) { t = ms; while (steps.length && steps[0].at <= t) { const s = steps.shift(); try { s.fn(); } catch (e) { console.warn("Prezentacja:", e); } } barFill(); }
  function nav(dir) { if (!scenes.length || !ui) return; setPaused(false);
    if (dir > 0) { const n = subs.find(x => x > t + 40); if (n != null && !loading) seek(n); else go(cur + 1, 1); return; }
    let i = -1; subs.forEach((x, j) => { if (x <= t + 40) i = j; });
    if (i > 0 && !loading) go(cur, -1, i - 1); else go(cur - 1, -1); }
  /* Po zakończeniu prezentacja sama się zamyka (odliczanie na przycisku), chyba że ktoś ją wstrzyma albo wybierze inną akcję. */
  function autoEnd() { clearInterval(endTimer); let n = 6; const tick = () => { if (!ui || !ended || paused) { clearInterval(endTimer); return; }
      const b = ui.card.querySelector("[data-pz=end]"); if (b) b.textContent = `Zakończ (${n})`; if (n-- <= 0) { clearInterval(endTimer); close(); } };
    tick(); endTimer = setInterval(tick, 1000); }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(100, now - (last || now)); last = now;
    if (paused || held || loading || document.hidden || ended) return;
    t += dt;
    while (steps.length && steps[0].at <= t) { const s = steps.shift(); try { s.fn(); } catch (e) { console.warn("Prezentacja:", e); } }
    barFill();
    if (t >= dur) { if (cur >= scenes.length - 1) { ended = true; barFill(); strzalki(false); autoEnd(); } else go(cur + 1, 1); }
  }
  const SCENE_RASTERS = ["pow", "osuw", "egms", "gorn"];
  async function go(i, dir = 1, sub = null) {
    if (i < 0) i = 0; if (i >= scenes.length) return;
    // Nawigacja może pominąć pierwszy przelot; kafle demograficzne i infrastrukturalne muszą wtedy i tak zobaczyć całą gminę.
    if (scenes[cur]===S.gmina && i!==cur && t<off+3400) map.jumpTo(camFor(gBounds()));
    const my = ++token; clear("scene"); steps = []; subs = []; t = 0; ended = false; clearInterval(endTimer); cur = i; barFill(); strzalki();
    const s = scenes[i]; off = calm || sub != null ? 0 : INTRO; dur = 0; setDur(s.dur);
    if (s !== S.gmina) { lineFull(); mask(.86); }
    paint("pz-veil", "fill-opacity", .38); paint("pz-line-glow", "line-opacity", .22);
    const nb = s === S.skrot ? 1 : 0; paint("pz-nb", "line-opacity", .7 * nb); paint("pz-nb-t", "text-opacity", nb); paint("pz-place", "text-opacity", nb);
    SCENE_RASTERS.forEach(id => paint("pz-z-" + id, "raster-opacity", 0));
    card({ kicker: s.label, title: s.title || G.n, big: null, text: "", more: "", chips: [], src: "" }, false);
    ui.q(".pz-ctl").innerHTML = ctlHtml();
    if (off) plate(s.icon, s.color, `Rozdział ${i + 1} z ${scenes.length}`, s.title || s.label, s === S.gmina ? G.region : s.sub); else hideIntro();
    steps.push({ at: off, fn: hideIntro });
    loading = true;
    // dane rozdziału liczone w tle; jeśli jeszcze nie są gotowe, czekamy za planszą rozdziału (zwykle ułamek sekundy)
    // rozdziały liczone z kafli muszą się policzyć w widoku całej gminy, zanim kamera odjedzie (np. do mapy Polski)
    if (s !== S.gmina && tilesP) { if (!off) card({ text: `<span class="pz-spin"></span>Wczytuję…` }, false); await tilesP; if (my !== token) return; }
    if (s.d === undefined && prepOf) { if (!off) card({ text: `<span class="pz-spin"></span>Wczytuję…` }, false); await prepOf(s); if (my !== token) return; }
    if (!s.d) { const j = scenes.indexOf(s); if (j >= 0) scenes.splice(j, 1); bars(); loading = false; if (!scenes.length) return close();
      return go(Math.max(0, Math.min(dir < 0 ? j - 1 : j, scenes.length - 1)), dir); }
    try { await s.play(s.d); } catch (e) { console.warn("Prezentacja:", s.key, e); }
    if (my !== token) return;
    loading = false;
    if (sub != null && subs[sub] != null) seek(subs[sub]);
  }
  function restart() { ended = false; setPaused(false); mask(.86); go(0, 1); }
  function mask(op) { paint("pz-mask", "fill-opacity", op); }

  /* ---------- dane ---------- */
  let D = {};
  const yearOf = d => { if (!d) return null; const s = String(d), m = s.match(/\b(9\d{2}|1\d{3}|20[0-2]\d)\b/); if (m) return +m[1];
    const r = s.match(/\b([IVX]+)\s*w\b/); if (!r) return null; const R = { I: 1, V: 5, X: 10 }; let n = 0, p = 0; for (const ch of r[1].split("").reverse()) { const v = R[ch]; n += v < p ? -v : v; p = Math.max(p, v); }
    if (!n || n > 21) return null; return (n - 1) * 100 + (/1\s*poł|pocz/.test(s) ? 25 : /2\s*poł|koni|kon\./.test(s) ? 75 : 50); };
  const short = (s, n = 40) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 2) + "…" : s; };
  const tileKeys = cfg => { const [x0, y0, x1, y1] = G.bbox, o = cfg.origin, T = cfg.tile, keys = [];
    for (let x = Math.floor((x0 - o[0]) / T); x <= Math.floor((x1 - o[0]) / T); x++) for (let y = Math.floor((y0 - o[1]) / T); y <= Math.floor((y1 - o[1]) / T); y++) keys.push(x + "_" + y); return keys; };
  /* Sąsiednie gminy z topologii kraju (wspólny łuk granicy), jak w module granic. */
  let nbIndex = null;
  function neighbours(id) { const topo = window.MunicipalityContext?.topology?.(); if (!topo) return [];
    if (!nbIndex) { const own = new Map(), seen = new Set(); const walk = (a, k) => Array.isArray(a) ? a.forEach(x => walk(x, k)) : (() => { const i = a < 0 ? ~a : a; (own.get(i) || own.set(i, new Set()).get(i)).add(k); })();
      for (const o of Object.values(topo.objects)) for (const g of o.geometries || []) { if (!g.arcs || seen.has(g.properties.k)) continue; seen.add(g.properties.k); walk(g.arcs, String(g.properties.k)); }
      nbIndex = new Map(); for (const ks of own.values()) for (const a of ks) for (const b of ks) if (a !== b) (nbIndex.get(a) || nbIndex.set(a, new Set()).get(a)).add(b); }
    return [...(nbIndex.get(String(id)) || [])]; }

  /* ---------- rozdziały: prep() liczy dane przed startem (false = rozdział pomijany), play(d) pokazuje ---------- */
  const S = {};
  // Otoczenie tworzą prawdziwe sąsiednie gminy z PRG, nie schemat.
  function contextRows(g) {
    const rows = [{id:g.k,n:g.n,c:g.center,polys:g.polys,me:1},...g.nb.map(x=>({...x,me:0}))];
    return rows.filter(x=>x.polys?.length);
  }
  function crestPoints(rows, project, minGap, limit=8) {
    const used=[], result=[];
    for (const row of rows) {
      if (!row.c?.every(Number.isFinite)) continue;
      const p = project(row.c);
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || used.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<minGap)) continue;
      result.push(row); used.push(p);
      if (result.length>=limit) break;
    }
    return result;
  }
  function localCard(g, area) {
    return { kicker:"Gmina · z bliska", title:G.n,big:g.ludnosc||null,unit:g.ludnosc?pl(g.ludnosc,"mieszkaniec","mieszkańców","mieszkańców")+(g.ludnosc_rok?" · "+g.ludnosc_rok:""):"",
      text:`${esc(G.mnpp ? "Miasto na prawach powiatu" : g.typ ? g.typ.charAt(0).toUpperCase()+g.typ.slice(1) : "Gmina")}${G.pow?` w powiecie <b>${esc(G.powMsc)}</b>`:""}${G.woj?`, województwo <b>${esc(G.woj)}</b>`:""}.` +
        (G.nb.length?` Sąsiaduje z ${G.nb.length===1?"gminą":cnt(G.nb.length,"gminą","gminami","gminami")}: ${G.nb.map(x=>esc(x.n)).join(", ")}.`:""),
      chips:[area&&{t:nf(area,2)+" km²"},area&&g.ludnosc&&{t:nf(g.ludnosc/area)+" os./km²"},g.lesistosc_proc!=null&&{t:"lasy "+nf(g.lesistosc_proc,1)+"%"}].filter(Boolean),
      src:"GUS (Bank Danych Lokalnych), GUGiK (PRG, urzędowe nazwy miejscowości PRNG)" };
  }
  S.gmina = { key:"gmina",label:"Gmina",icon:"map-trifold",color:BLUE,dur:11500,async prep(){return true;}, async play(){
    const rows=contextRows(G), g=G.g, area=g.powierzchnia, region=bboxOf(rows.flatMap(r=>r.polys.flatMap(p=>p[0])));
    const rCam=()=>camFor(bnds(region),{pitch:0,dz:-.15}), markers=[];
    const cr=(row)=>{const el=document.createElement("div");el.className="pz-crest"+(row.me?" me":"");el.innerHTML=window.MunicipalityCrests?.render({k:row.id,n:row.n})||"";
      const m=new maplibregl.Marker({element:el,anchor:"center"}).setLngLat(row.c).addTo(map);
      markers.push(m);owned.scene.markers.push(m);};
    addSrc("pz-region",{type:"geojson",data:fc(rows.map(r=>({type:"Feature",properties:{me:r.me},geometry:{type:"MultiPolygon",coordinates:r.polys}})))});
    addLyr({id:"pz-region-f",type:"fill",source:"pz-region",paint:{"fill-color":["match",["get","me"],1,"#d4ebf9","#e0e3e7"],"fill-opacity":0,"fill-opacity-transition":{duration:calm?0:600}}},"pz-line-glow");
    addLyr({id:"pz-region-l",type:"line",source:"pz-region",paint:{"line-color":["match",["get","me"],1,BLUE,"#a3abb4"],"line-width":["match",["get","me"],1,3,1],"line-opacity":0,"line-opacity-transition":{duration:calm?0:600}}},"pz-line-glow");
    map.jumpTo({...rCam(),zoom:Math.max(2,rCam().zoom-0.8)});
    subAt(0,()=>{
      mask(.97);paint("pz-veil","fill-opacity",.98);paint("pz-line-glow","line-opacity",.42);
      paint("pz-nb","line-opacity",0);paint("pz-nb-t","text-opacity",0);paint("pz-place","text-opacity",0);
      paint("pz-region-f","fill-opacity",1);paint("pz-region-l","line-opacity",1);
      card({kicker:"Gmina · położenie",title:G.n,big:null,text:esc(G.region||g.typ||"Gmina")+" · na tle sąsiadów",chips:[],src:"Granice: GUGiK (PRG); herby z katalogu Polskiego Atlasu"});
      fly(rCam(),calm?0:1000);
      // Po dojściu kamery wyświetlamy herby, tylko te, które mieszczą się bez kolizji.
      const show=()=>{if(!map.getLayer("pz-region-f")||t>off+3400)return;crestPoints(rows,c=>map.project(c),stacked()?38:44).forEach(cr);};
      if(calm)show();else at(1200,show);
    });
    subAt(3400,()=>{
      markers.forEach(m=>m.getElement().classList.add("fade"));
      paint("pz-region-f","fill-opacity",0);paint("pz-region-l","line-opacity",0);
      mask(.86);paint("pz-veil","fill-opacity",.18);paint("pz-line-glow","line-opacity",.22);
      paint("pz-nb","line-opacity",.7);paint("pz-nb-t","text-opacity",1);paint("pz-place","text-opacity",1);
      card(localCard(g,area));fly(camFor(gBounds(),{pitch:0,bearing:0,dz:-.18}),calm?0:2600);
      paint("pz-line","line-gradient",["step",["line-progress"],BLUE,.0001,"rgba(28,126,214,0)"]);
      tween(2200,p=>{if(p>=1)lineFull();else paint("pz-line","line-gradient",["step",["line-progress"],BLUE,Math.max(.0001,p),"rgba(28,126,214,0)"]);});
    });
    subDur(11500);
  }};

  /* Zmiany 2015–2025 (data/zmiany): mieszkańcy zawsze, do tego trzy wskaźniki, w których gmina najbardziej odstaje od innych. */
  const sgn = v => (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), Math.abs(v) < 10 ? 1 : 0);
  const fmtCh = (m, v) => m.kind === "rel" ? sgn(v) + "%" : m.kind === "pp" ? sgn(v) + " pp" : sgn(v) + (m.unit ? " " + m.unit : "");
  S.skrot = { key: "skrot", label: "10 lat zmian", sub: "Jak się zmieniła gmina", icon: "trend-up", color: "#7048e8", dur: 12500, async prep() {
    const w = G.k.slice(0, 2), [zm, pr, fk] = await Promise.all([cached(`data/zmiany/${w}.json`), cached(`data/profil/${w}.json`), cached("data/gmina-fakty.json")]);
    const z = zm?.g?.[G.k]?.z || {}, meta = zm?.meta || [], lud = pr?.gminy?.[G.k]?.lud, facts = []; void fk;
    const ch = meta.filter(m => Array.isArray(z[m.key]) && z[m.key][0] != null && z[m.key][0] !== 0).map(m => ({ m, v: z[m.key][0], r: z[m.key][1], ex: Math.min(z[m.key][1], m.n - z[m.key][1]) / m.n }));
    const pop = ch.find(c => c.m.key === "ludnosc"), rest = ch.filter(c => c !== pop).sort((a, b) => a.ex - b.ex).slice(0, app.isMobile() ? 2 : 3);
    if (!facts.length && !pop && !rest.length) return false;
    return { facts, rows: [pop, ...rest].filter(Boolean), lud, y: meta[0] ? [meta[0].y0, meta[0].y1] : [2015, 2025] };
  }, async play(d) {
    ease(camFor(gBounds(), { pitch: 40, bearing: 15, dz: -.1 }), 1400);
    const BAD = new Set(["mediana_wieku", "udzial_65", "bezrobocie_proc", "pomoc_spol_10k"]);
    const rowsHtml = d.rows.map(c => { const good = (c.v > 0) !== BAD.has(c.m.key), pct = Math.round((c.m.n - c.r) / Math.max(1, c.m.n - 1) * 100);
      const up = c.v >= 0, cmp = pct >= 50 ? `${up ? "wzrost większy" : "spadek mniejszy"} niż w ${pct}% gmin` : `${up ? "wzrost mniejszy" : "spadek większy"} niż w ${100 - pct}% gmin`;
      return `<div class="pz-row"><span>${esc(c.m.label)}</span><b class="${good ? "up" : "dn"}">${fmtCh(c.m, c.v)}</b><small>${cmp} · mediana ${fmtCh(c.m, c.m.med)}</small></div>`; }).join("");
    let spark = "";
    if (d.lud) { const [y0, vals] = d.lud, i0 = Math.max(0, d.y[0] - y0), v = vals.slice(i0).filter(x => x != null);
      if (v.length > 2) { const mn = Math.min(...v), mx = Math.max(...v), X = i => 6 + i / (v.length - 1) * 288, Y = x => 46 - (mx === mn ? .5 : (x - mn) / (mx - mn)) * 38;
        const path = v.map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(x).toFixed(1)}`).join("");
        spark = `<svg class="pz-spark" viewBox="0 0 300 58" preserveAspectRatio="none"><path class="ar" d="${path}L294 58L6 58Z"/><path d="${path}" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1.6s ease-out"/><text x="6" y="57">${d.y[0]}: ${nf(v[0])}</text><text x="294" y="${Y(v.at(-1)) > 30 ? 12 : 57}" text-anchor="end">${d.y[0] + v.length - 1}: ${nf(v.at(-1))}</text></svg>`; } }
    let tt = 0;
    d.facts.forEach(f => { at(tt, () => card({ title: f.t, big: null, text: esc(f.o), more: "", chips: [], src: "Ciekawostki o gminie (Wikipedia i inne źródła)" })); tt += 3600; });
    at(tt, () => { card({ kicker: "W skrócie · 10 lat", title: `Jak się zmieniła (${d.y[0]}–${d.y[1]})`, big: null, text: d.lud ? "Liczba mieszkańców rok po roku:" : "", more: spark + `<div class="pz-rows">${rowsHtml}</div>`, chips: [],
      src: "GUS, Bank Danych Lokalnych; porównanie ze wszystkimi gminami" });
      requestAnimationFrame(() => requestAnimationFrame(() => { const p = ui?.card.querySelector(".pz-spark path:not(.ar)"); if (p) p.style.strokeDashoffset = "0"; }));
      ui?.card.querySelectorAll(".pz-row").forEach((r, i) => { r.style.animation = `pzIn .5s ${calm ? 0 : .25 + i * .35}s both`; }); });
    at(400, () => drift(tt + 6000, .1, 25));
    dur = 0; setDur(tt + 6800);
  } };

  /* Zdjęcia gminy z Wikimedia Commons: wczytane przed startem, przenikanie z lekkim najazdem, autor i licencja na zdjęciu. */
  const imgOk = u => new Promise(r => { const im = new Image(); im.referrerPolicy = "no-referrer"; const t = setTimeout(() => r(null), 8000); im.onload = () => { clearTimeout(t); r(im); }; im.onerror = () => { clearTimeout(t); r(null); }; im.src = u; });
  const photoTitle = f => { const s = String(f || "").replace(/\.[a-z]{3,4}$/i, "").replace(/_/g, " ").trim(); return /^(dsc|img|p\d|dscn|\d)/i.test(s) || s.length < 4 ? "" : s; };
  /* Ramka zdjęcia o proporcjach zdjęcia, wpisana w wolne miejsce nad kartą (telefon) albo obok karty (komputer): całe zdjęcie widać bez przycinania. */
  const auth = a => /machine-readable|^$/i.test(a || "") ? "autor z Wikimedia Commons" : a;
  function photoBox(items) {
    const fig = document.createElement("figure"); fig.className = "pz-ph"; fig.style.margin = "0";
    fig.innerHTML = items.map(x => x ? `<img alt="" referrerpolicy="no-referrer" src="${esc(x.t)}">` : `<img alt="" hidden>`).join("") + "<figcaption></figcaption>";
    document.body.append(fig); owned.scene.stop.push(() => { fig.classList.remove("on"); setTimeout(() => fig.remove(), 500); });
    const imgs = [...fig.querySelectorAll("img")], cap = fig.querySelector("figcaption");
    const place=r=>{const f=freeFrame(),w=Math.min(f.width,f.height*r),h=w/r;
      Object.assign(fig.style,{left:f.L+(f.width-w)/2+"px",top:f.T+(f.height-h)/2+"px",width:Math.round(w)+"px",height:Math.round(h)+"px"});};
    let curI=-1;const ratio=i=>items[i]?.r||(imgs[i].naturalWidth&&imgs[i].naturalWidth/imgs[i].naturalHeight)||1.5;
    watchFrame(()=>{if(curI>=0&&items[curI])place(ratio(curI));});
    return { show(i, html) { curI = i; const x = items[i]; fig.classList.toggle("on", !!x); imgs.forEach((im, j) => im.classList.toggle("on", j === i)); if (!x) return;
      place(ratio(i)); cap.innerHTML = html; } };
  }
  S.zdjecia = { key: "zdjecia", label: "W obiektywie", sub: "Zdjęcia z gminy", icon: "camera", color: "#0b7285", dur: 15000, async prep() {
    const fo = await cached(`data/foto/${G.k.slice(0, 2)}.json`);
    const all = (fo?.gminy?.[G.k] || []).filter(x => x.t && /\.jpe?g$/i.test(x.f || "") && !/fotopolska/i.test(JSON.stringify(x)) && !/\b(COA|herb|mapa?|locator|location)\b/i.test(x.f));
    // pierwsze zdjęcie zawsze to samo co w karcie gminy (najlepsze w galerii), potem widoki, rynki, zabytki i przyroda; cmentarze, bramy, wnętrza i urzędy na koniec
    const weak = x => /cmentarz|cemetery|brama|nagrob|gr[oó]b|wn[eę]trz|interior|o[lł]tarz|tablic|plebani|urz[aą]d|szko[lł]|przychodni|kapliczk|krzy[zż]/i.test(x.f);
    const rest = all.slice(1).filter(x => (x.r || 1.3) >= .7).sort((a, b) => weak(a) - weak(b)), list = [all[0], ...rest].filter(Boolean).slice(0, 10);
    const ims = (await Promise.all(list.map(async x => { const im = await imgOk(x.t); return im ? { ...x, r: x.r || im.naturalWidth / im.naturalHeight } : null; }))).filter(Boolean).slice(0, 8);
    return ims.length >= 2 ? { ims } : false;
  }, async play({ ims }) {
    ease(camFor(gBounds(), { pitch: 20, bearing: 0, dz: -.2 }), 1200); mask(.86);
    card({ title: "Gmina w obiektywie", big: null, text: "Zdjęcia z gminy wykonane i udostępnione przez autorów Wikimedia Commons. Strzałkami albo stuknięciem przechodzisz do następnego i poprzedniego zdjęcia.", src: "Wikimedia Commons (licencje CC, autorzy podani na zdjęciach)" });
    const box = photoBox(ims), per = 3400;
    ims.forEach((x, i) => subAt(i * per, () => { const tt = photoTitle(x.f);
      box.show(i, `${tt ? `<b>${esc(tt)}</b>` : ""}fot. ${esc(auth(x.a))}, ${esc(x.l || "")}`);
      if (ui) ui.q(".pz-n").textContent = `${cur + 1}/${scenes.length} · zdjęcie ${i + 1}/${ims.length}`; }));
    dur = 0; subDur(ims.length * per + 400);
  } };

  /* Czym gmina wyróżnia się w Polsce: wskaźniki trybu „Polska”, w których jest wśród kilku procent gmin o najwyższej albo najniższej
     wartości (pomijane liczby bezwzględne, wybory, dane powiatowe i wskaźniki o tej samej treści). Każdy wskaźnik to osobny krok:
     najpierw cała Polska w pięciu klasach (5% najniższych, poniżej przeciętnej, przeciętnie, powyżej, 5% najwyższych) z pinezką gminy,
     cały czas w widoku całej Polski. Na karcie histogram wszystkich gmin z miejscem gminy i pierwsza trójka w Polsce. */
  const WY_ABS = /^(szt\.|osoba|os\.|osób|ob\.|gosp\.|MWh|km|ha|m³|kg|GJ|mln zł|msc\.|miejsc|wol\.|MW|kWh|m²|zł)$/;
  const WY_REL = /%|na \d|na mieszk|na jedn|na 1 |na km|udział|odsetek|średni|mediana|gęstość|wskaźnik|współczynnik|przeciętn|indeks|saldo|kobiety na|mieszkańcy na/i;
  const WY_GEN = new Set(["udzia", "powie", "gminy", "gmina", "miesz", "liczb", "wsrod", "osoby", "lacze", "ogole", "ludno", "domow", "zglos"]);
  // klasy: 5% najniższych, 5–25%, 25–75%, 75–95%, 5% najwyższych (pomarańcze w dół, błękity w górę, szary środek)
  const WY_Q = [.05, .25, .75, .95], WY_C = ["#d9480f", "#ffc078", "#dde1e6", "#74c0fc", "#1864ab"], WY_NA = "#f1f3f5";
  const POLSKA = [14.1, 49.0, 24.15, 54.85];
  S.wyroznia = { key: "wyroznia", label: "Czym się wyróżnia", sub: "Gdzie gmina jest w czołówce albo na końcu Polski", icon: "medal", color: "#1971c2", dur: 20000, async prep() {
    const SM = window.StatsMap; if (!SM?.ready) return false;
    try { await SM.ready(); } catch { return false; }
    const out = [], M = window.GminyModel, gm = SM.gminy(), gi = gm.findIndex(g => g.k === G.k), pause = M.breather(), my = sid;
    for (const d of SM.defs()) {
      const w = pause(); if (w) { await w; if (my !== sid) return false; }
      if (d.category === "Wybory" || /^bdl_/.test(d.key) || d.label.length > 75 || /powiat|prognoz|\(miasta\)/i.test(d.label)) continue;
      const okAbs = d.key === "ludnosc" || d.key === "powierzchnia", txt = d.label + " " + (d.unit || "");
      if (!okAbs && ((WY_ABS.test(d.unit || "") && !WY_REL.test(d.label)) || !(WY_REL.test(txt) || /\//.test(d.unit || "")))) continue;
      if (d.cat) continue; const sr = M.peers(gm, d, null), v = sr[gi]?.value; if (v == null || !isFinite(v)) continue;
      const arr = []; for (const o of sr) if (o.value != null && isFinite(o.value)) arr.push(o.value);
      if (arr.length < 1500) continue;
      let b = 0, e = 0; for (const x of arr) { if (x < v) b++; else if (x === v) e++; }
      if (e > arr.length * .03) continue;
      const pp = (b + e / 2) / arr.length; if (Math.min(pp, 1 - pp) > .07) continue;
      if (arr.filter(x => x === 0).length > arr.length * .4) continue;
      out.push({ d, v, p: pp, n: arr.length, rank: pp >= .5 ? arr.length - b - e + 1 : b + 1, hi: pp >= .5, arr, sr });
    }
    out.sort((a, b) => Math.min(a.p, 1 - a.p) - Math.min(b.p, 1 - b.p));
    const st = t => new Set((String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").match(/[a-z]{5,}/g) || []).map(w => w.slice(0, 5)).filter(w => !WY_GEN.has(w)));
    const pick = [], perCat = {};
    for (const o of out) { if (pick.length >= 6) break; if ((perCat[o.d.category] || 0) >= 2) continue;
      const ss = st(o.d.label); if (pick.some(q => [...ss].filter(w => q.ss.has(w)).length >= 2 || (ss.size && [...ss].every(w => q.ss.has(w))))) continue;
      o.ss = ss; perCat[o.d.category] = (perCat[o.d.category] || 0) + 1; pick.push(o); }
    if (pick.length < 2) return false;
    const ids = [G.k, ...G.nb.map(x => x.id)], name = new Map((G.all || []).map(x => [x.k, x.n]));
    for (const o of pick) {
      o.sr = new Map(gm.map((g, i) => [g.k, o.sr[i]]));
      const a = o.arr.sort((x, y) => x - y), N = a.length, qv = q => a[Math.min(N - 1, Math.floor(q * (N - 1)))];
      o.br = WY_Q.map(qv); o.med = qv(.5);
      const cls = v => { let i = 0; while (i < o.br.length && v > o.br[i]) i++; return i; };
      o.cl = {}; for (const [k, x] of o.sr) if (x?.value != null && isFinite(x.value)) o.cl[k] = cls(x.value);
      // histogram: 1–99 percentyl w 30 przedziałach (skrajne wartości w skrajnych słupkach), kolory klas jak na mapie
      const lo = qv(.01), hi = qv(.99), nb = 30, w = (hi - lo) / nb || 1, bin = v => Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / w)));
      const c = new Array(nb).fill(0); for (const x of a) c[bin(x)]++;
      o.hist = { c, lo, hi, me: bin(o.v), med: (o.med - lo) / (hi - lo || 1), col: c.map((_, j) => WY_C[cls(lo + (j + .5) * w)]), cutL: a[0] < lo, cutR: a[N - 1] > hi };
      const top = [...o.sr].filter(([, x]) => x?.value != null && isFinite(x.value)).sort((x, y) => o.hi ? y[1].value - x[1].value : x[1].value - y[1].value).slice(0, 3);
      o.top = top.map(([k, x]) => ({ k, n: name.get(k) || k, v: x.value }));
      o.vals = Object.fromEntries(ids.map(k => [k, o.sr.get(k)?.value])); delete o.arr; delete o.sr; delete o.ss; }
    return { pick };
  }, async play({ pick }) {
    const shapes = await window.MunicipalityContext.ready();
    addSrc("pz-wy", { type: "geojson", maxzoom: 7, data: fc(shapes.map(f => ({ type: "Feature", properties: { id: f.id, me: f.id === G.k ? 1 : 0, ...Object.fromEntries(pick.map((o, i) => ["c" + i, o.cl[f.id] ?? -1])) }, geometry: { type: "MultiPolygon", coordinates: f.polygons } }))) });
    const fillOf = i => ["match", ["get", "c" + i], 0, WY_C[0], 1, WY_C[1], 2, WY_C[2], 3, WY_C[3], 4, WY_C[4], WY_NA];
    // każdy wskaźnik ma swoją warstwę: przejście to samo przenikanie, bez przeliczania kolorów 2,5 tys. gmin w trakcie pokazu
    pick.forEach((_, i) => addLyr({ id: "pz-wy" + i, type: "fill", source: "pz-wy", paint: { "fill-color": fillOf(i), "fill-opacity": 0, "fill-opacity-transition": { duration: 600 } } }, "pz-line-glow"));
    addLyr({ id: "pz-wy-l", type: "line", source: "pz-wy", paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, .15, 8, .6], "line-opacity": .8 } }, "pz-line-glow");
    mask(.55); paint("pz-veil", "fill-opacity", 0);
    // przez cały rozdział widać całą Polskę, bez zbliżeń na okolicę
    ease(camFor(bnds(POLSKA), { pitch: 0, bearing: 0 }), 1300);
    const dig = (o, v) => o.d.digits ?? (Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0);
    const fmt = (o, v) => v == null || !isFinite(v) ? "brak danych" : nf(v, dig(o, v));
    const hist = o => { const h = o.hist, W = 300, H = 46, bw = W / h.c.length, mx = Math.max(...h.c) || 1, xm = (h.me + .5) * bw, lab = esc(short(G.n, 22));
      return `<svg class="pz-hist" viewBox="0 -22 ${W} ${H + 38}" role="img" aria-label="Rozkład wartości we wszystkich gminach i miejsce gminy ${esc(G.n)}">` +
        h.c.map((c, j) => { const hh = c ? Math.max(1.5, c / mx * H) : 0; return `<rect x="${(j * bw + .8).toFixed(1)}" y="${(H - hh).toFixed(1)}" width="${(bw - 1.6).toFixed(1)}" height="${hh.toFixed(1)}" rx="1.5" fill="${h.col[j]}"/>`; }).join("") +
        `<line x1="${(h.med * W).toFixed(1)}" x2="${(h.med * W).toFixed(1)}" y1="-4" y2="${H}" stroke="#495057" stroke-width="1.2" stroke-dasharray="3 2"/>` +
        `<line x1="${xm}" x2="${xm}" y1="-6" y2="${H}" stroke="#0b3d91" stroke-width="2.4"/><circle cx="${xm}" cy="-8" r="4.5" fill="#1971c2" stroke="#fff" stroke-width="2"/>` +
        `<text x="${Math.max(4, Math.min(W - 4, xm))}" y="-15" text-anchor="${xm < 60 ? "start" : xm > W - 60 ? "end" : "middle"}" class="me">${lab}</text>` +
        `<text x="0" y="${H + 13}">${h.cutL ? "≤ " : ""}${esc(fmt(o, h.lo))}</text><text x="${(h.med * W).toFixed(1)}" y="${H + 13}" text-anchor="middle">mediana</text><text x="${W}" y="${H + 13}" text-anchor="end">${h.cutR ? "≥ " : ""}${esc(fmt(o, h.hi))}</text></svg>`; };
    const verd = o => { const j = window.IndicatorModel.judge(o.d, o.hi ? "hi" : "lo"); return `<p class="pz-verd ${j.tone}">${j.mark} ${j.word} <span style="font-weight:500">${j.why}</span></p>`; };
    const per = 6200;
    pick.forEach((o, i) => {
      subAt(i * per, () => {
        pick.forEach((_, j) => paint("pz-wy" + j, "fill-opacity", j === i ? .9 : 0)); unpin(); pin(G.center, `${esc(short(G.n, 24))}<small>${esc(fmt(o, o.v))}</small>`);
        const pct = o.hi ? o.p * 100 : (1 - o.p) * 100, pt = nf(Math.min(99.9, pct), pct >= 95 ? 1 : 0), u = o.d.unit ? " " + o.d.unit.replace(/\.$/, "") : "";
        card({ kicker: `Czym się wyróżnia · ${i + 1}/${pick.length}`, title: o.d.label, big: fmt(o, o.v), unit: o.d.unit || "",
          text: `${o.hi ? "Więcej" : "Mniej"} niż w <b>${pt}%</b> gmin w Polsce${o.rank <= 50 ? `: <b>${o.rank}. miejsce ${o.hi ? "w kraju" : "od końca"}</b>` : ""}. Typowa gmina (mediana): ${esc(fmt(o, o.med) + u)}.`,
          more: verd(o) + hist(o) + `<div class="pz-podium"><span>${o.hi ? "Najwięcej" : "Najmniej"} w Polsce:</span>${o.top.map((x, j) => `<b${x.k === G.k ? ' class="me"' : ""}>${j + 1}. ${esc(short(x.n, 22))} <small>${esc(fmt(o, x.v))}</small></b>`).join("")}</div>`,
          chips: [], src: (o.d.source || "GUS, Bank Danych Lokalnych i inne źródła trybu Polska") + "; porównanie z " + nf(o.n) + " gminami" });
        if (ui) ui.q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; });
    });
    dur = 0; subDur(pick.length * per + 300);
  } };

  /* Tylko zatwierdzone zdjęcia konkretnej ciekawostki; galeria ma oddzielny rozdział. */
  S.fakty = { key: "fakty", label: "Czy wiesz, że…", sub: "Ciekawostki z historii gminy", icon: "sparkle", color: "#e8590c", dur: 15000, async prep() {
    const ff = await cached("data/gmina-fakty.json");
    const facts = (ff?.gminy?.[G.k] || []).filter(f => f.t && f.o);
    const photo = f => window.FactMedia?.photo(f);
    const list = [...facts].sort((a, b) => Number(!!photo(b)) - Number(!!photo(a))).slice(0, 5)
      .map(f => ({ f, ph: photo(f) ? { ...photo(f) } : null }));
    await Promise.all(list.map(async x => { if (!x.ph) return; const im = await imgOk(x.ph.t); if (!im) x.ph = null; else x.ph.r = im.naturalWidth / im.naturalHeight; }));
    return list.length ? { list } : false;
  }, async play({ list }) {
    ease(camFor(gBounds(), { pitch: 15, bearing: 0, dz: -.2 }), 1200); mask(.86);
    const box = photoBox(list.map(x => x.ph)), per = 5200;
    list.forEach((x, i) => subAt(i * per, () => {
      const source = window.FactMedia?.https(x.f.src);
      const citation = source ? ` <a href="${esc(source.href)}" target="_blank" rel="noopener noreferrer">${esc(x.f.ks || "Źródło")}</a>` : x.f.ks ? ` <small>${esc(x.f.ks)}</small>` : "";
      card({ kicker: `Czy wiesz, że… ${i + 1}/${list.length}`, title: x.f.t, big: null, text: esc(x.f.o) + citation, src: "" });
      // ciekawostka bez pasującego zdjęcia: sama karta nad mapą gminy
      box.show(i, x.ph ? `${x.ph.c ? `<b>${esc(x.ph.c)}</b>` : ""}${x.ph.ks ? `Z książki: ${esc(x.ph.ks)}` : `fot. <a href="${esc(x.ph.u)}" target="_blank" rel="noopener noreferrer">${esc(auth(x.ph.a))} · ${esc(x.ph.l)}</a>`}` : "");
      if (ui) ui.q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; }));
    dur = 0; subDur(list.length * per + 400);
  } };

  /* Ludność w równej siatce sześciokątów: mieszkańcy obwodu rozłożeni na jego budynki mieszkalne, więc wielkość obwodu nie zniekształca obrazu. */
  const GEST = { stops: [50, 150, 500, 1500, 4000, 10000], colors: ["#fff5eb", "#fdd0a2", "#fdae6b", "#fd8d3c", "#e6550d", "#a63603", "#6b2104"] };
  S.ludzie = { key: "ludzie", label: "Ludzie", sub: "Gdzie mieszkają", icon: "users-three", color: "#f76707", dur: 11500, async prep() {
    const by = new Map();
    for (const f of map.querySourceFeatures("pz-spis", { sourceLayer: "spis" })) { const p = f.properties; let e = by.get(p.id); if (!e) by.set(p.id, e = { p, parts: [], keys: new Set() });
      for (const poly of polysOf(f.geometry)) { const key = poly[0].length + ":" + poly[0][0].join(); if (!e.keys.has(key)) { e.keys.add(key); e.parts.push(poly); } } }
    const rows = [...by.values()].filter(e => e.parts.some(q => inside(centroid(q[0]))));
    const lud = rows.reduce((a, e) => a + (+e.p.lud || 0), 0); if (!lud) return false;
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel, homes = new Map();
    if (cfg?.tiles && M) { const keys = tileKeys(cfg).filter(k => cfg.tiles[k]), [x0, y0, x1, y1] = G.bbox;
      const bufs = await Promise.all(keys.map(k => bin(`p/${k}.bin`)));
      const grid = new Map(), cell = .02, gk = (x, y) => Math.floor(x / cell) + ":" + Math.floor(y / cell);
      rows.forEach(e => { e.bb = bboxOf(e.parts.flatMap(q => q[0])); for (let x = Math.floor(e.bb[0] / cell); x <= Math.floor(e.bb[2] / cell); x++) for (let y = Math.floor(e.bb[1] / cell); y <= Math.floor(e.bb[3] / cell); y++) { const k = x + ":" + y; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); } });
      keys.forEach((k, i) => { if (!bufs[i]) return; let B; try { B = M.parseBuildings(bufs[i], k, cfg); } catch { return; }
        for (let j = 0; j < B.n; j++) { const q = B.point(j), c = [q.lon, q.lat]; if (c[0] < x0 || c[0] > x1 || c[1] < y0 || c[1] > y1) continue;
          const e = (grid.get(gk(c[0], c[1])) || []).find(e => c[0] >= e.bb[0] && c[0] <= e.bb[2] && c[1] >= e.bb[1] && c[1] <= e.bb[3] && e.parts.some(pp => inR(c, pp[0])));
          if (e) { if (!homes.has(e)) homes.set(e, []); homes.get(e).push(c); } } }); }
    // siatka: bok dobrany tak, by gmina miała ok. 350 pól (od 120 m do 1,2 km)
    const lat0 = G.center[1], kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.57, area = G.g.powierzchnia || rows.reduce((a, e) => a + e.parts.reduce((b, q) => b + ringArea(q[0]), 0), 0);
    const s = Math.max(.12, Math.min(1.2, Math.sqrt(area / 350 / 2.598))), r3 = Math.sqrt(3), hexA = 2.598 * s * s;
    const cells = new Map(), add = (c, v) => { const x = c[0] * kx, y = c[1] * ky; let q = (r3 / 3 * x - y / 3) / s, r = (2 / 3 * y) / s, z = -q - r;
      let rq = Math.round(q), rr = Math.round(r), rz = Math.round(z); const dq = Math.abs(rq - q), dr = Math.abs(rr - r), dz = Math.abs(rz - z);
      if (dq > dr && dq > dz) rq = -rr - rz; else if (dr > dz) rr = -rq - rz; const k = rq + ":" + rr; cells.set(k, (cells.get(k) || 0) + v); };
    let kids = 0, sen = 0;
    for (const e of rows) { const p = e.p, L = +p.lud || 0; if (!L) continue; kids += L * Math.max(0, +p.p_dzieci || 0) / 100; sen += L * Math.max(0, +p.p_senior || 0) / 100;
      const hs = homes.get(e); if (hs?.length) { hs.forEach(h => add(h, L / hs.length)); continue; }
      const q = e.parts[0], b = bboxOf(q[0]); let n = 0, tries = 0; const pts = [];
      while (n < 25 && tries++ < 400) { const c = [b[0] + Math.random() * (b[2] - b[0]), b[1] + Math.random() * (b[3] - b[1])]; if (inR(c, q[0])) { pts.push(c); n++; } }
      (pts.length ? pts : [centroid(q[0])]).forEach(c => add(c, L / Math.max(1, pts.length))); }
    const feats = []; let top = null;
    for (const [k, v] of cells) { if (v < .5) continue; const [q, r] = k.split(":").map(Number), cx = s * (r3 * q + r3 / 2 * r), cy = s * 1.5 * r;
      const ring = []; for (let i = 0; i <= 6; i++) { const a = Math.PI / 180 * (60 * (i % 6) - 30); ring.push([(cx + s * .97 * Math.cos(a)) / kx, (cy + s * .97 * Math.sin(a)) / ky]); }
      const c = [cx / kx, cy / ky]; if (!inside(c) && !ring.some(inside)) continue;
      const f = { type: "Feature", geometry: { type: "Polygon", coordinates: [ring] }, properties: { v: Math.round(v), d: v / hexA, o: Math.min(1, km(c, G.center) / (G.diag / 2000)) } }; feats.push(f);
      if (!top || v > top.v) top = { v, c }; }
    if (!feats.length) return false;
    return { feats, lud, kids, sen, s, hexA, top };
  }, async play(d) {
    ease(camFor(gBounds()), 900);
    addSrc("pz-hex", { type: "geojson", data: fc(d.feats) });
    const col = ["step", ["get", "d"], GEST.colors[0]]; GEST.stops.forEach((s, i) => col.push(s, GEST.colors[i + 1]));
    addLyr({ id: "pz-hex", type: "fill", source: "pz-hex", paint: { "fill-color": col, "fill-opacity": 0 } }, "pz-mask");
    card({ title: "Gdzie mieszkają ludzie", big: d.lud, unit: "osób w spisie 2021",
      text: `Każdy sześciokąt ma tę samą powierzchnię (${d.hexA >= 1 ? nf(d.hexA, 1) + " km²" : nf(d.hexA * 100) + " ha"}), więc kolory można porównywać. Mieszkańców obwodu spisowego rozłożono na jego budynki mieszkalne.`,
      chips: [{ html: `os./km²: rzadko<i class="pz-grad" style="background:linear-gradient(90deg,${GEST.colors.join(",")})"></i>gęsto` },
        { t: `dzieci i młodzież ${nf(d.kids / d.lud * 100)}%` }, { t: `seniorzy ${nf(d.sen / d.lud * 100)}%` }],
      src: "GUS, Narodowy Spis Powszechny 2021 (obwody spisowe), GUGiK (budynki mieszkalne BDOT10k), obliczenia własne" });
    at(0, () => tween(2600, p => paint("pz-hex", "fill-opacity", ["case", ["<", ["get", "o"], p * 1.02], .82, 0])));
    at(3200, () => { if (d.top) pin(d.top.c, `${nf(d.top.v)} osób <small>najwięcej w jednym polu</small>`); });
    at(800, () => drift(10000, .3, 0));
  } };

  /* Usługi pokazywane po kolei, każda kategoria osobno; każda sieć sklepów osobno, z logo (icons/logos, znaki towarowe właścicieli, tylko do oznaczenia sieci). */
  const SV = [["szkola", "#3b5bdb", ["szkoła podstawowa", "szkoły podstawowe", "szkół podstawowych"]], ["przedszkole", "#ae3ec9", ["przedszkole", "przedszkola", "przedszkoli"]],
    ["poz", "#e03131", ["przychodnia POZ", "przychodnie POZ", "przychodni POZ"]], ["apteka", "#2f9e44", ["apteka", "apteki", "aptek"]]];
  const CHAINS = [["zabka", "Żabka", "#2b8a3e"], ["biedronka", "Biedronka", "#e03131"], ["lidl", "Lidl", "#1864ab"], ["dino", "Dino", "#c92a2a"], ["netto", "Netto", "#f59f00"],
    ["kaufland", "Kaufland", "#e03131"], ["stokrotka", "Stokrotka", "#2f9e44"], ["rossmann", "Rossmann", "#c2255c"], ["hebe", "Hebe", "#d6336c"], ["pepco", "Pepco", "#1c1c1e"]];
  CHAINS.forEach(([id, n, c]) => SV.push([id, c, [`sklep ${n}`, `sklepy ${n}`, `sklepów ${n}`], n, true]));
  SV.push(["piekarnia", "#b08968", ["piekarnia lub cukiernia", "piekarnie i cukiernie", "piekarni i cukierni"]], ["targowisko", "#f76707", ["targowisko", "targowiska", "targowisk"]],
    ["biblioteka", "#f08c00", ["biblioteka publiczna", "biblioteki publiczne", "bibliotek publicznych"]], ["any_locker", "#495057", ["automat paczkowy", "automaty paczkowe", "automatów paczkowych"]]);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* Ikony usług bez logo: kółko w kolorze kategorii z białym piktogramem Phosphor (duotone), rysowane do obrazka dla mapy i legendy. */
  const SVI = { szkola: "graduation-cap", przedszkole: "baby-carriage", poz: "stethoscope", apteka: "pill", piekarnia: "bread", targowisko: "basket", biblioteka: "books", any_locker: "package" };
  let sprite = null;
  async function svIcon(id, col) { const name = SVI[id]; if (!name) return null;
    sprite = sprite || fetch("icons/phosphor-duo.svg").then(r => r.ok ? r.text() : "").then(t => new DOMParser().parseFromString(t, "image/svg+xml")).catch(() => null);
    const sym = (await sprite)?.getElementById(name); if (!sym) return null;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="38" fill="${col}" stroke="#fff" stroke-width="5"/><g transform="translate(19 19) scale(.1797)" fill="#fff" color="#fff">${sym.innerHTML}</g></svg>`;
    const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); try { await im.decode(); return im; } catch { return null; } }
  S.uslugi = { key: "uslugi", label: "Usługi", sub: "Szkoły, lekarze, apteki, sklepy, paczkomaty", icon: "storefront", color: "#3b5bdb", dur: 11000, async prep() {
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel; if (!cfg || !M) return false;
    const keys = tileKeys(cfg);
    const res = await Promise.all(SV.map(async ([id]) => { const n = cfg.networks.find(v => v.id === id); if (!n) return [];
      const out = [];
      if (n.ptiles) { await Promise.all(keys.map(async k => { const e = n.ptiles[k]; if (!e) return; const b = await bin(`poi/${id}/t/${k}.bin`); if (b) try { out.push(...M.parsePoi(b, e[1])); } catch { /* uszkodzony kafel */ } })); }
      else { const b = await bin(`poi/${id}/all.bin`); if (b) try { out.push(...M.parsePoi(b)); } catch { /* uszkodzony plik */ } }
      return out.filter(p => inside([p.lon, p.lat])); }));
    const logos = {}; await Promise.all(SV.map(async ([id, col, , , logo], i) => { if (!res[i].length) return;
      if (!logo) { const im = await svIcon(id, col); if (im) logos[id] = im; return; }
      const im = new Image(); im.src = `icons/logos/${id}.png`; try { await im.decode(); logos[id] = im; } catch { /* bez logo zostaje kolorowy punkt */ } }));
    const total = res.reduce((a, r) => a + r.length, 0); return total ? { res, total, logos } : false;
  }, async play({ res, total, logos }) {
    ease(camFor(gBounds()), 900);
    for (const [id, im] of Object.entries(logos)) { const n = "pz-logo-" + id; if (!map.hasImage(n)) map.addImage(n, im, { pixelRatio: 3 }); }
    addSrc("pz-sv", { type: "geojson", data: fc(res.flatMap((r, c) => r.map(p => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { c, l: logos[SV[c][0]] ? "pz-logo-" + SV[c][0] : "" } })))) });
    const col = ["match", ["get", "c"], ...SV.flatMap(([, c], i) => [i, c]), "#888"], none = ["==", ["get", "c"], -1];
    addLyr({ id: "pz-sv-h", type: "circle", source: "pz-sv", filter: none, paint: { "circle-color": col, "circle-radius": W(10, 20), "circle-blur": .8, "circle-opacity": .35 } }, "pz-mask");
    addLyr({ id: "pz-sv", type: "circle", source: "pz-sv", filter: none, paint: { "circle-color": col, "circle-radius": W(5, 9), "circle-stroke-color": "#fff", "circle-stroke-width": 2 } }, "pz-mask");
    addLyr({ id: "pz-sv-logo", type: "symbol", source: "pz-sv", filter: none, layout: { "icon-image": ["get", "l"], "icon-size": W(.7, 1.05), "icon-allow-overlap": true, "icon-ignore-placement": true } });
    const lud = G.g.ludnosc, list = SV.map((x, i) => i).filter(i => res[i].length);
    const chips = list.map(i => ({ c: logos[SV[i][0]] ? null : SV[i][1], html: (logos[SV[i][0]] ? `<img src="${logos[SV[i][0]].src}" alt="" style="width:18px;height:18px">` : "") + esc(`${SV[i][3] || SV[i][2][1]}: ${nf(res[i].length)}`) }));
    card({ title: "Codzienne sprawy", big: total, unit: "miejsc w granicach gminy", text: "Szkoły, przedszkola, przychodnie, apteki, sklepy, biblioteki i automaty paczkowe. Po kolei, każde osobno.",
      chips, src: "rejestry szkół i bibliotek, NFZ (RPWDL), Rejestr Aptek, sieci handlowe (logo: znaki towarowe właścicieli), operatorzy automatów paczkowych, OpenStreetMap" });
    const per = list.length > 9 ? 1700 : 2100, shops = res.filter((r, i) => SV[i][4]).reduce((a, r) => a + r.length, 0);
    list.forEach((i, j) => at(500 + j * per, () => {
      chipState(j); const f = ["==", ["get", "c"], i], lg = !!logos[SV[i][0]];
      if (!G.big && res[i].length <= 4) zoomOn(res[i].map(p => [p.lon, p.lat]), { dz: 2.2, pitch: 40, bearing: j % 2 ? 12 : -12, ms: 1000 }); else ease(camFor(gBounds()), 900);
      if (map.getLayer("pz-sv")) { map.setFilter("pz-sv", lg ? none : f); map.setFilter("pz-sv-h", f); map.setFilter("pz-sv-logo", lg ? f : none); }
      if (ui) ui.q(".pz-t").textContent = SV[i][4] ? SV[i][3] : cap(SV[i][2][1]);
      bigNow(res[i].length, pl(res[i].length, ...SV[i][2]));
      const tx = (lud ? `Jedna na <b>${nf(lud / res[i].length)}</b> mieszkańców.` : "") + (SV[i][4] && shops ? ` Razem w gminie ${cnt(shops, "sklep sieciowy", "sklepy sieciowe", "sklepów sieciowych")}.` : "");
      if (ui) ui.q(".pz-tx").innerHTML = tx.trim();
    }));
    dur = 0; setDur(500 + list.length * per + 600);
  } };

  const PRICE = [[0, "#fff2bc", "< 5 tys."], [5000, "#fed381", "5–8 tys."], [8000, "#fda85b", "8–11 tys."], [11000, "#ef6c45", "11–14 tys."], [14000, "#b93338", "≥ 14 tys. zł/m²"]];
  S.ceny = { key: "ceny", label: "Mieszkania", sub: "Ile kosztuje metr kwadratowy", icon: "house-line", color: "#d9480f", dur: 10500, async prep() {
    const cfg = await cached("data/surroundings.json"), M = window.SurroundingsModel; if (!cfg?.price || !M) return false;
    const ctr = c => [c.x + c.dx / 2, c.y + c.dy / 2], all = {};
    for (const key of ["g1", "g5"]) { const b = await bin(`price/${key}.bin`); if (b) try { all[key] = M.parsePrices(b, cfg.price.grids[key], cfg.price.origin, cfg.price.min_n); } catch { /* uszkodzony plik */ } }
    let cells = (all.g1 || []).filter(c => [ctr(c), [c.x, c.y], [c.x + c.dx, c.y], [c.x, c.y + c.dy], [c.x + c.dx, c.y + c.dy]].some(inside)), mode = "in";
    if (!cells.length) cells = (all.g5 || []).filter(c => inside(ctr(c)) || (G.center[0] >= c.x && G.center[0] < c.x + c.dx && G.center[1] >= c.y && G.center[1] < c.y + c.dy));
    // za mało sprzedaży w gminie: ceny z najbliższej okolicy (kwadraty 5 km do 30 km od środka gminy)
    if (!cells.length) { cells = (all.g5 || []).filter(c => km(ctr(c), G.center) <= 30); mode = "near"; }
    if (!cells.length) return false;
    cells.sort((a, b) => a.median - b.median);
    return { cells, mode, cfg };
  }, async play({ cells, mode, cfg }) {
    const tx = cells.reduce((a, c) => a + c.count, 0), mean = cells.reduce((a, c) => a + c.median * c.count, 0) / tx, ctr = c => [c.x + c.dx / 2, c.y + c.dy / 2];
    addSrc("pz-rcn", { type: "geojson", data: fc(cells.map((c, i) => ({ type: "Feature", properties: { m: c.median, o: (i + .5) / cells.length, l: nf(c.median / 1000, 1) },
      geometry: { type: "Polygon", coordinates: [[[c.x, c.y], [c.x + c.dx, c.y], [c.x + c.dx, c.y + c.dy], [c.x, c.y + c.dy], [c.x, c.y]]] } }))) });
    const step = ["step", ["get", "m"], PRICE[0][1]]; PRICE.slice(1).forEach(([v, c]) => step.push(v, c));
    const before = mode === "near" ? undefined : "pz-mask";
    addLyr({ id: "pz-rcn", type: "fill", source: "pz-rcn", paint: { "fill-color": step, "fill-opacity": 0 } }, before);
    addLyr({ id: "pz-rcn-l", type: "line", source: "pz-rcn", paint: { "line-color": "#fff", "line-width": 1.5, "line-opacity": 0 } }, before);
    addLyr({ id: "pz-rcn-t", type: "symbol", source: "pz-rcn", layout: { "text-field": ["get", "l"], "text-size": ["interpolate", ["linear"], ["zoom"], 8, 10, 13, 14], "text-font": ["Barlow Semi Condensed SemiBold"] },
      paint: { "text-color": "#3b0d0c", "text-halo-color": "rgba(255,255,255,.85)", "text-halo-width": 1.4, "text-opacity": 0 } }, before);
    if (mode === "near") { mask(.55); const b = bboxOf(cells.flatMap(c => [[c.x, c.y], [c.x + c.dx, c.y + c.dy]])); ease(camFor([[Math.min(b[0], G.bbox[0]), Math.min(b[1], G.bbox[1])], [Math.max(b[2], G.bbox[2]), Math.max(b[3], G.bbox[3])]]), 1200); }
    else ease(camFor(gBounds()), 900);
    const PLm = cfg.price.median_pl || 8968, d = mean / PLm - 1, per = cfg.price.period || [];
    const yr = s => String(s || "").slice(0, 7).split("-").reverse().join(".");
    card({ title: mode === "near" ? "Ceny mieszkań w okolicy" : "Ceny mieszkań", big: Math.round(mean / 10) * 10, unit: "zł/m² średnio",
      text: (mode === "near" ? "W samej gminie sprzedano za mało mieszkań, by podać cenę. Mapa pokazuje kwadraty 5 km w promieniu 30 km. " : "") +
        `Mediany cen z ${cnt(tx, "transakcji", "transakcji", "transakcji")} (${yr(per[0])}–${yr(per[1])}), w tysiącach zł/m². ${Math.abs(d) < .03 ? "Tyle co mediana Polski" : `O <b>${nf(Math.abs(d) * 100)}%</b> ${d > 0 ? "drożej" : "taniej"} niż mediana Polski`} (${nf(PLm)} zł/m²).`,
      chips: PRICE.map(([, c, t]) => ({ c, t })), src: "GUGiK, Rejestr Cen Nieruchomości (opendata.geoportal.gov.pl), obliczenia własne" });
    at(0, () => tween(2400, p => { const o = ["case", ["<", ["get", "o"], p * 1.01], 1, 0]; paint("pz-rcn", "fill-opacity", ["*", .72, o]); paint("pz-rcn-l", "line-opacity", o); paint("pz-rcn-t", "text-opacity", o); }));
    const mid = mode === "near" ? cells : cells.filter(c => inside(ctr(c)));
    if (mid.length >= 3) { const lo = mid[0], hi = mid.at(-1);
      const box = c => [[c.x, c.y], [c.x + c.dx, c.y + c.dy]];
      at(3400, () => { pin(ctr(hi), `${nf(hi.median)} zł/m² <small>najdrożej</small>`); zoomOn(box(hi), { dz: 1.6, pitch: 40, bearing: -15 }); });
      at(5900, () => { unpin(); pin(ctr(lo), `${nf(lo.median)} zł/m² <small>najtaniej</small>`); zoomOn(box(lo), { dz: 1.6, pitch: 40, bearing: 15 }); });
      at(8400, () => { unpin(); if (mode === "near") ease(camFor(bnds(bboxOf(cells.flatMap(box)))), 1000); else back(1000, 0); }); }
    else at(600, () => drift(9000, .2, 0));
  } };

  S.tram = { key: "tram", label: "Tramwaje i trolejbusy", sub: "Sieć komunikacji miejskiej", icon: "train", color: "#c2255c", dur: 9000, async prep() {
    const d = await cached("data/granice/tramwaje.geojson");
    const fs = (d?.features || []).filter(f => f.properties.g === G.n && lineIn(f.geometry)); return fs.length ? { fs } : false;
  }, async play({ fs }) {
    const len = k => fs.filter(f => f.properties.k === k).reduce((a, f) => a + (+f.properties.l || 0), 0), tr = len("t"), tb = len("tb");
    addSrc("pz-tram", { type: "geojson", lineMetrics: true, data: fc(fs) });
    const C = { t: "#c2255c", tb: "#1c7ed6" };
    for (const k of ["t", "tb"]) {
      addLyr({ id: "pz-tram-g-" + k, type: "line", source: "pz-tram", filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": C[k], "line-width": W(6, 14), "line-blur": 6, "line-opacity": 0 } }, "pz-mask");
      addLyr({ id: "pz-tram-" + k, type: "line", source: "pz-tram", filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": W(2.2, 5), "line-gradient": ["step", ["line-progress"], C[k], .0001, "rgba(0,0,0,0)"] } }, "pz-mask");
    }
    const b = bboxOf(fs.flatMap(f => linesOf(f.geometry).flat()));
    ease(camFor(bnds(b), { pitch: 30, bearing: -8 }), 1300);
    card({ title: tr ? "Sieć tramwajowa" : "Sieć trolejbusowa", big: Math.round(tr || tb), unit: tr ? "km torów tramwajowych" : "km sieci trolejbusowej",
      text: (tr && tb ? `Do tego <b>${nf(tb)} km</b> sieci trolejbusowej. ` : "") + "Długość liczona po torach i przewodach, więc odcinek dwutorowy liczy się podwójnie.",
      chips: [tr && { c: C.t, t: "tramwaj" }, tb && { c: C.tb, t: "trolejbus" }].filter(Boolean), src: "© OpenStreetMap (stan 2026), obliczenia własne" });
    at(0, () => tween(3400, p => { for (const k of ["t", "tb"]) { if (p >= 1) { paint("pz-tram-" + k, "line-gradient", undefined); paint("pz-tram-" + k, "line-color", C[k]); }
      else paint("pz-tram-" + k, "line-gradient", ["step", ["line-progress"], C[k], Math.max(.0001, p), "rgba(0,0,0,0)"]); paint("pz-tram-g-" + k, "line-opacity", .35 * p); } }));
    at(3600, () => drift(5000, .2, 14));
  } };

  /* Wszystkie formy ochrony przyrody (GDOŚ, BDOT10k), pokazywane po kolei; udział w gminie liczony na siatce punktów. */
  const OCH = { PN: ["Park narodowy", "#2b8a3e", "parki narodowe"], PK: ["Park krajobrazowy", "#74b816", "parki krajobrazowe"], OchK: ["Obszar chronionego krajobrazu", "#a9e34b", "obszary chronionego krajobrazu"],
    "N2k OSO": ["Natura 2000, obszar ptasi", "#4dabf7", "obszary ptasie Natura 2000"], "N2k SOO": ["Natura 2000, obszar siedliskowy", "#1971c2", "obszary siedliskowe Natura 2000"],
    Rez: ["Rezerwat przyrody", "#087f5b", "rezerwaty"], ZPK: ["Zespół przyrodniczo-krajobrazowy", "#94d82d", "zespoły przyrodniczo-krajobrazowe"], UE: ["Użytek ekologiczny", "#f08c00", "użytki ekologiczne"] };
  const OCH_INFO = { PN: "Najwyższa forma ochrony: przyroda chroniona w całości, z wyznaczonymi szlakami.", PK: "Chroni krajobraz i przyrodę, ale pozwala na zwykłe życie, rolnictwo i budowę z ograniczeniami.",
    OchK: "Najłagodniejsza ochrona krajobrazu: ogranicza głównie wielkie inwestycje i niszczenie zadrzewień.", "N2k OSO": "Europejska sieć Natura 2000 chroniąca miejsca lęgowe i żerowiska ptaków.",
    "N2k SOO": "Europejska sieć Natura 2000 chroniąca rzadkie siedliska, rośliny i zwierzęta.", Rez: "Ścisła ochrona najcenniejszych fragmentów przyrody: lasów, torfowisk, stepów lub skał.",
    ZPK: "Chroniony fragment krajobrazu, np. dolina, park dworski albo jezioro z otoczeniem.", UE: "Mała chroniona enklawa przyrody: oczko wodne, bagno, łąka lub zadrzewienie." };
  S.przyroda = { key: "przyroda", label: "Przyroda", sub: "Lasy i obszary chronione", icon: "tree", color: "#2f9e44", dur: 15000, async prep() {
    const o = D.fun?.g?.[G.k] || {}, g = G.g;
    const pom = (D.pomniki?.features || []).filter(f => String(f.properties.i || "").startsWith(G.k));
    const och = await cached(`data/przyroda/${G.k.slice(0, 2)}.json`);
    const chr = (och?.features || []).filter(f => { if (!OCH[f.properties.t]) return false; const polys = polysOf(f.geometry); if (!polys.length) return false;
      const b = bboxOf(polys.flatMap(p => p[0])); f.bb = b; if (b[2] < G.bbox[0] || b[0] > G.bbox[2] || b[3] < G.bbox[1] || b[1] > G.bbox[3]) return false;
      return polys.some(p => p[0].some((c, i) => i % 2 === 0 && inside(c))) || G.polys.some(gp => gp[0].some((c, i) => i % 5 === 0 && polys.some(p => inR(c, p[0])))); });
    // udział w powierzchni gminy: siatka ok. 4000 punktów
    const [x0, y0, x1, y1] = G.bbox, N = 64, pts = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const c = [x0 + (i + .5) * (x1 - x0) / N, y0 + (j + .5) * (y1 - y0) / N]; if (inside(c)) pts.push(c); }
    const hit = f => { const polys = polysOf(f.geometry); return c => c[0] >= f.bb[0] && c[0] <= f.bb[2] && c[1] >= f.bb[1] && c[1] <= f.bb[3] && polys.some(p => inR(c, p[0]) && !p.slice(1).some(h => inR(c, h))); };
    const tests = chr.map(f => ({ f, t: f.properties.t, h: hit(f), n: 0 })), share = {}; let any = 0;
    for (const c of pts) { let a = false; const seen = new Set(); for (const x of tests) if (x.h(c)) { x.n++; if (!seen.has(x.t)) { seen.add(x.t); a = true; share[x.t] = (share[x.t] || 0) + 1; } } if (a) any++; }
    // obszar, który tylko dotyka granicy gminy, odpada; mały (bez trafienia w siatkę) zostaje, gdy leży głównie w gminie
    const keep = new Set(tests.filter(x => x.n > 0 || (() => { const v = polysOf(x.f.geometry).flatMap(p => p[0]); return v.filter(inside).length >= v.length * .4; })()).map(x => x.f));
    chr.splice(0, chr.length, ...chr.filter(f => keep.has(f)));
    const pct = v => pts.length ? v / pts.length * 100 : 0;
    const types = Object.keys(OCH).filter(t => chr.some(f => f.properties.t === t)).map(t => { const fs = chr.filter(f => f.properties.t === t);
      return { t, n: fs.length, pct: pct(share[t] || 0), names: [...new Set(fs.map(f => f.properties.n).filter(Boolean))] }; });
    chr.forEach(f => { delete f.bb; });
    const hasH = Number.isFinite(o.hmax) && o.cmax && o.cmin && o.hmax - o.hmin > 150; // w płaskiej gminie najwyższy i najniższy punkt nic nie mówią
    if (!hasH && g.lesistosc_proc == null && !pom.length && !chr.length) return false;
    return { o, pom, chr, types, all: pct(any), hasH };
  }, async play({ o, pom, chr, types, all, hasH }) {
    const g = G.g;
    if (map.getSource("openmaptiles")) addLyr({ id: "pz-las", type: "fill", source: "openmaptiles", "source-layer": "landcover", filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": "#2f9e44", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 1200 } } }, "pz-mask");
    if (pom.length) { addSrc("pz-pom", { type: "geojson", data: fc(pom) });
      addLyr({ id: "pz-pom", type: "circle", source: "pz-pom", paint: { "circle-color": "#2b8a3e", "circle-radius": W(3, 7), "circle-stroke-color": "#fff", "circle-stroke-width": 1.5,
        "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 600 }, "circle-stroke-opacity-transition": { duration: 600 } } }); }
    if (chr.length) { addSrc("pz-och", { type: "geojson", data: fc(chr) });
      const oc = ["match", ["get", "t"], ...Object.entries(OCH).flatMap(([k, v]) => [k, v[1]]), "#868e96"];
      addLyr({ id: "pz-och", type: "fill", source: "pz-och", filter: ["==", ["get", "t"], ""], paint: { "fill-color": oc, "fill-opacity": .5 } }, "pz-mask");
      addLyr({ id: "pz-och-l", type: "line", source: "pz-och", filter: ["==", ["get", "t"], ""], paint: { "line-color": oc, "line-width": 2.2, "line-opacity": .95 } }, "pz-mask"); }
    const SP = { SO: "sosna", DB: "dąb", BK: "buk", JD: "jodła", "ŚW": "świerk", OL: "olsza", BRZ: "brzoza", JS: "jesion", GB: "grab", MD: "modrzew" };
    const pomT = pom.length && { t: cnt(pom.length, "pomnik przyrody", "pomniki przyrody", "pomników przyrody"), c: "#2b8a3e" };
    card({ title: "Przyroda", big: g.lesistosc_proc ?? null, dec: 1, unit: g.lesistosc_proc != null ? "% powierzchni to lasy" : "",
      text: hasH ? `Różnica wysokości w gminie to <b>${nf(o.hmax - o.hmin)} m</b>. Lecimy od najniższego do najwyższego punktu.` : "Lasy w gminie zaznaczone na zielono.",
      chips: [hasH && { t: `najwyżej ${nf(o.hmax, 1)} m n.p.m.`, c: "#8c6d31" }, hasH && { t: `najniżej ${nf(o.hmin, 1)} m`, c: "#5aa9c9" }, pomT, o.ls && { t: `w lasach państwowych najwięcej: ${SP[o.ls] || o.ls}` }].filter(Boolean),
      src: `GUS (lesistość), ${hasH ? "GUGiK (NMT), " : ""}Bank Danych o Lasach, GDOŚ (pomniki przyrody), OpenStreetMap (lasy na mapie)` });
    ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1300);
    at(-200, () => paint("pz-las", "fill-opacity", .5));
    if (hasH) {
      at(900, () => { chipState(1); pin(o.cmin, `${ic("caret-down")} ${nf(o.hmin, 1)} m <small>najniżej</small>`); zoomOn(o.cmin, { dz: 2.2, max: 14, pitch: 50, bearing: -25, ms: 1300 }); });
      at(3300, () => { chipState(0); pin(o.cmax, `${ic("mountains")} ${nf(o.hmax, 1)} m <small>najwyżej</small>`); zoomOn(o.cmax, { dz: 2.2, max: 14, pitch: 55, bearing: 25, ms: 1400 }); });
    }
    let tt = hasH ? 5800 : 2400;
    at(tt, () => { chipState(-1); unpin(); back(1100, 0); paint("pz-pom", "circle-opacity", 1); paint("pz-pom", "circle-stroke-opacity", 1); if (chr.length) paint("pz-las", "fill-opacity", .12); });
    if (!chr.length) { dur = 0; setDur(tt + 3000); return; }
    const SRC = "GDOŚ, Centralny Rejestr Form Ochrony Przyrody; GUGiK (BDOT10k)";
    const chips = types.map(x => ({ c: OCH[x.t][1], t: OCH[x.t][2] })).concat(pomT ? [pomT] : []);
    const per = types.length > 5 ? 2600 : 3200;
    types.forEach((x, i) => at(tt + 200 + i * per, () => {
      const f = ["==", ["get", "t"], x.t]; if (map.getLayer("pz-och")) { map.setFilter("pz-och", f); map.setFilter("pz-och-l", f); }
      const nm = x.names.slice(0, 3).join(", ") + (x.names.length > 3 ? ` i ${x.names.length - 3} innych` : "");
      card({ kicker: `Przyroda · ochrona ${i + 1}/${types.length}`, title: x.n > 1 ? OCH[x.t][2].charAt(0).toUpperCase() + OCH[x.t][2].slice(1) : OCH[x.t][0], big: x.pct >= .5 ? Math.round(x.pct) : x.n, unit: x.pct >= .5 ? "% powierzchni gminy" : pl(x.n, "obszar", "obszary", "obszarów"),
        text: (nm ? `<b>${esc(nm)}</b>. ` : "") + OCH_INFO[x.t], chips, src: SRC });
      chipState(i);
    }));
    tt += 200 + types.length * per;
    at(tt, () => { chipState(-1); if (map.getLayer("pz-och")) { map.setFilter("pz-och", null); map.setFilter("pz-och-l", null); } paint("pz-och", "fill-opacity", .3);
      card({ kicker: "Przyroda · ochrona", title: "Wszystkie obszary chronione", big: Math.round(all), unit: "% gminy pod jakąś formą ochrony przyrody",
        text: `${cnt(chr.length, "obszar chroniony", "obszary chronione", "obszarów chronionych")}${pom.length ? ` i ${cnt(pom.length, "pomnik przyrody", "pomniki przyrody", "pomników przyrody")}` : ""}. Formy ochrony mogą na siebie zachodzić.`, chips, src: SRC }); });
    dur = 0; setDur(tt + 3600);
  } };

  const ZNAME = { pru: ["Cesarstwa Niemieckiego (Prusy)", "#5c7cfa", "Cesarstwo Niemieckie"], ros: ["Imperium Rosyjskiego", "#e03131", "Imperium Rosyjskie"], aus: ["Austro-Węgier", "#f59f00", "Austro-Węgry"] };
  S.historia = { key: "historia", label: "Historia", sub: "Zabory i zabytki", icon: "scroll", color: "#a61e4d", dur: 14000, async prep() {
    const zb = D.zabory?.obszary ? D.zabory?.gminy?.[G.k] : null;
    let zab = (D.dz?.gminy?.[G.k]?.z || []).filter(z => Array.isArray(z.c)).map(z => ({ ...z, y: yearOf(z.d) })).filter(z => z.y);
    // przy wielu zabytkach pierwszeństwo mają te ze zdjęciem, potem kolejność lat
    if (zab.length > 14) { const wi = zab.filter(z => z.img), wo = zab.filter(z => !z.img); zab = [...wi.slice(0, 14), ...wo.slice(0, Math.max(0, 14 - wi.length))]; }
    zab.sort((a, b) => a.y - b.y);
    if (!zb && zab.length < 2) return false;
    // miniatury z Wikimedia Commons; zdjęcie, które się nie wczyta, po prostu pomijamy
    await Promise.all(zab.map(async z => { if (!z.img) return; const u = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(z.img)}?width=320`; z.th = (await imgOk(u)) ? u : null; }));
    return { zb, zab, zn: D.dz?.gminy?.[G.k]?.zn };
  }, async play({ zb, zab, zn }) {
    let tt = 0; dur = 0;
    if (zb) {
      addSrc("pz-zab", { type: "geojson", data: D.zabory.obszary }); addSrc("pz-zab-g", { type: "geojson", data: D.zabory.granice });
      addLyr({ id: "pz-zab", type: "fill", source: "pz-zab", paint: { "fill-color": ["match", ["get", "z"], "pru", ZNAME.pru[1], "ros", ZNAME.ros[1], ZNAME.aus[1]], "fill-opacity": 0, "fill-opacity-transition": { duration: 900 } } }, "pz-line-glow");
      addLyr({ id: "pz-zab-g", type: "line", source: "pz-zab-g", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#343a40", "line-width": 2, "line-dasharray": [2, 1.5], "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-line-glow");
      const [z, pct, ii] = zb, nm = ZNAME[z] || [z, "#868e96"];
      card({ title: "Historia", big: "1914", unit: "", text: `W 1914 r. ${pct >= 99 ? "cały teren gminy" : nf(pct) + "% terenu gminy"} leżał w granicach <b>${nm[0]}</b>. ${ii ? "Po I wojnie światowej znalazł się w odrodzonej Polsce." : "W dwudziestoleciu międzywojennym był poza granicami Polski."}`,
        chips: Object.values(ZNAME).map(([, c, t]) => ({ c, t })), src: "OpenHistoricalMap (granice 1914)" });
      ui.card.querySelectorAll(".pz-chip").forEach((c, i) => c.classList.toggle("on", Object.keys(ZNAME)[i] === z));
      mask(.35); ease(camFor(bnds(POLSKA), { pitch: 0, bearing: 0 }), 1800); pin(G.center, esc(short(G.n, 24)));
      at(-200, () => { paint("pz-zab", "fill-opacity", .28); paint("pz-zab-g", "line-opacity", .9); });
      at(4000, () => { unpin(); paint("pz-zab", "fill-opacity", 0); paint("pz-zab-g", "line-opacity", 0); mask(.86); });
      tt = 4200;
    }
    if (zab.length >= 2) {
      addSrc("pz-zbt", { type: "geojson", data: fc(zab.map((z, i) => ({ type: "Feature", geometry: { type: "Point", coordinates: z.c }, properties: { o: i } }))) });
      addLyr({ id: "pz-zbt", type: "circle", source: "pz-zbt", filter: ["<", ["get", "o"], 0], paint: { "circle-color": "#a61e4d", "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 5, 15, 9], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
      const b = bboxOf(zab.map(z => z.c)), e = Math.max(.004, (b[2] - b[0]) * .15);
      const go1 = () => { ease(camFor([[b[0] - e, b[1] - e], [b[2] + e, b[3] + e]], { pitch: 40, bearing: -10 }), 1800);
        card({ title: "Zabytki w kolejności lat", big: String(zab[0].d), unit: "", text: zn ? `W rejestrze zabytków gminy jest ${cnt(zn, "obiekt", "obiekty", "obiektów")}. Na mapie te z ustaloną datą i położeniem.` : "Zabytki z rejestru w kolejności powstania.", chips: [], src: "Narodowy Instytut Dziedzictwa (rejestr zabytków)" + (zab.some(z => z.th) ? ", zdjęcia Wikimedia Commons" : "") }); };
      if (tt) at(tt + 100, go1); else go1();
      const ph = zab.filter(z => z.th).length, per = Math.max(ph ? 1200 : 800, Math.min(ph ? 1700 : 1100, ((ph ? 21000 : 15000) - tt - 2200) / zab.length));
      const zH = () => Math.min(15, gz() + 1.7);
      zab.forEach((z, i) => at(tt + 1500 + i * per, () => {
        map.setFilter("pz-zbt", ["<=", ["get", "o"], i]); unpin();
        const nm = `${esc(short(z.n || "zabytek"))} <small>${esc(z.d)}</small>`;
        const m = pin(z.c, z.th ? `<img src="${esc(z.th)}" alt="" referrerpolicy="no-referrer"><span>${nm}${z.m ? `<em>${esc(z.m)}</em>` : ""}</span>` : nm);
        if (z.th) m.getElement().firstElementChild.classList.add("ph");
        // kamera podąża za zabytkiem (w dużym mieście tylko przesuwa zabytek ze zdjęciem znad krawędzi)
        if (!G.big) ease({ center: z.c, zoom: zH(), pitch: 45, bearing: (i % 2 ? 1 : -1) * 10, padding: pad() }, Math.min(950, per * .75));
        else if (z.th) { const pp = map.project(z.c), W = map.getContainer().clientWidth; if (pp.x < 95 || pp.x > W - 95 || pp.y < 200) map.easeTo({ center: z.c, duration: 700 }); }
        if (ui) { const bb = ui.q(".pz-big b"); bb.dataset.n = ""; bb.textContent = String(z.d).replace(/\s*r\.$/, ""); } }));
      at(tt + 1500 + zab.length * per, () => { unpin(); map.setFilter("pz-zbt", null); ease(camFor([[b[0] - e, b[1] - e], [b[2] + e, b[3] + e]], { pitch: 30, bearing: 0 }), 1000); });
      setDur(tt + 1500 + zab.length * per + 2000);
    } else setDur(Math.max(5500, tt + 800));
  } };

  S.energia = { key: "energia", label: "Sieć energetyczna", sub: "Linie wysokiego napięcia i stacje GPZ", icon: "lightning", color: "#c92a2a", dur: 9000, async prep() {
    let lenKm = 0; const seg = new Set(), kvs = new Set();
    for (const f of map.querySourceFeatures("pz-en", { sourceLayer: "wn" })) for (const ln of linesOf(f.geometry)) for (let i = 1; i < ln.length; i++) { const a = ln[i - 1], b = ln[i]; if (!inside(a) || !inside(b)) continue;
      const key = [a, b].map(p => p.map(v => v.toFixed(5)).join()).sort().join("|"); if (seg.has(key)) continue; seg.add(key); lenKm += km(a, b); kvs.add(f.properties.kv); }
    const gp = tilePts("pz-en", "gpz");
    return { lenKm, kvl: [...kvs].filter(Boolean).sort((a, b) => a - b), gpz: gp.length, gpc: gp.length <= 3 && !G.big ? gp.map(x => x.c) : [] };
  }, async play({ lenKm, kvl, gpz, gpc }) {
    ease(camFor(gBounds(), { pitch: 35, bearing: 10 }), 1300);
    // granica gminy niebieska, odróżnia się od czerwonych linii
    paint("pz-line", "line-color", BLUE); paint("pz-line-glow", "line-opacity", 0);
    const kvc = ["case", [">=", ["get", "kv"], 380], "#5c0a0a", [">=", ["get", "kv"], 220], "#8f1414", "#b51f1f"];
    addLyr({ id: "pz-wn-glow", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ff2d2d", "line-width": W(8, 18), "line-blur": 7, "line-opacity": 0, "line-opacity-transition": { duration: 900 } } }, "pz-mask");
    addLyr({ id: "pz-wn", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": kvc, "line-width": W(2.4, 5.5), "line-opacity": 0, "line-opacity-transition": { duration: 700 } } }, "pz-mask");
    addLyr({ id: "pz-wn-flow", type: "line", source: "pz-en", "source-layer": "wn", layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-color": "#ff4d4d", "line-width": W(1.4, 3), "line-opacity": 0, "line-dasharray": [0, 4, 3] } }, "pz-mask");
    // stacja GPZ: czerwony kafelek z symbolem transformatora, poświata i podpis „GPZ”
    const gim = await svgImg(GPZ_SVG()); if (gim && !map.hasImage("pz-gpz-ic")) map.addImage("pz-gpz-ic", gim, { pixelRatio: 3 });
    addLyr({ id: "pz-gpz-g", type: "circle", source: "pz-en", "source-layer": "gpz", paint: { "circle-color": "#ff6b6b", "circle-radius": W(16, 28), "circle-blur": .85, "circle-opacity": 0, "circle-opacity-transition": { duration: 600 } } }, "pz-mask");
    addLyr({ id: "pz-gpz", type: "symbol", source: "pz-en", "source-layer": "gpz", layout: { "icon-image": "pz-gpz-ic", "icon-size": W(.8, 1.2), "icon-allow-overlap": true, "icon-ignore-placement": true,
      "text-field": "GPZ", "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": W(9.5, 12), "text-offset": [0, 1.55], "text-anchor": "top", "text-allow-overlap": true, "text-ignore-placement": true, "text-letter-spacing": .06 },
      paint: { "icon-opacity": 0, "text-opacity": 0, "text-color": "#a61e1e", "text-halo-color": "#fff", "text-halo-width": 2, "icon-opacity-transition": { duration: 500 }, "text-opacity-transition": { duration: 500 } } }, "pz-mask");
    card({ title: "Sieć energetyczna", big: lenKm >= .5 ? Math.round(lenKm) : null, unit: lenKm >= .5 ? "km linii wysokiego napięcia (około)" : "",
      text: lenKm >= .5 ? `Przez gminę biegną linie ${kvl.map(v => v + " kV").join(", ")}${gpz ? `, a prąd rozdziela ${cnt(gpz, "stacja GPZ", "stacje GPZ", "stacji GPZ")} (główne punkty zasilające)` : ""}.`
        : gpz ? `W gminie ${gpz === 1 ? "jest" : "są"} ${cnt(gpz, "stacja GPZ", "stacje GPZ", "stacji GPZ")} (główne punkty zasilające).` : "Przez gminę nie biegną linie wysokiego napięcia. Na mapie widać sieć w okolicy.",
      chips: kvl.map(v => ({ c: v >= 380 ? "#5c0a0a" : v >= 220 ? "#8f1414" : "#b51f1f", t: v + " kV" })).concat(gpz ? [{ svg: GPZ_SVG(18), t: cnt(gpz, "stacja GPZ", "stacje GPZ", "stacji GPZ") }] : []),
      src: "OpenStreetMap (linie i stacje, stan 2023)" });
    at(0, () => { paint("pz-wn", "line-opacity", .95); paint("pz-wn-glow", "line-opacity", .3); });
    at(600, () => { if (calm) return; paint("pz-wn-flow", "line-opacity", 1);
      const seq = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0], [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]];
      let k = -1, tPrev = 0; frames(now => { if (now - tPrev < 55) return; tPrev = now; k = (k + 1) % seq.length; paint("pz-wn-flow", "line-dasharray", seq[k]); }); });
    at(1400, () => { paint("pz-gpz", "icon-opacity", 1); paint("pz-gpz", "text-opacity", 1); paint("pz-gpz-g", "circle-opacity", .45); });
    if (gpc.length) { gpc.forEach((c, j) => at(2600 + j * 1800, () => zoomOn(c, { dz: 2.4, max: 15, pitch: 50, bearing: j % 2 ? 20 : -20, ms: 1200 })));
      at(2600 + gpc.length * 1800, () => back(1000, 35, 10)); dur = 0; setDur(2600 + gpc.length * 1800 + 2200); }
    else at(1800, () => drift(6500, .15, 12));
  } };

  S.oze = { key: "oze", label: "Odnawialne źródła energii", sub: "Wiatraki, farmy słoneczne, biogazownie", icon: "wind", color: "#1971c2", dur: 14000, async prep() {
    const [wp, en] = await Promise.all([cached("data/energia/wiatr_pozwolenia.geojson"), cached(`data/energia/${G.k.slice(0, 2)}.json`)]);
    const e = en?.gminy?.[G.k] || {};
    const P = { turbiny: tilePts("pz-en", "turbiny"), wpoz: (wp?.features || []).filter(f => !f.properties.u && inside(f.geometry.coordinates)).map(f => ({ c: f.geometry.coordinates, p: f.properties })),
      turbiny_plan: tilePts("pz-en", "turbiny_plan"), pv: tilePts("pz-en", "pv"), biogaz: tilePts("pz-en", "biogaz"), woda: tilePts("pz-en", "woda"), odb: tilePts("pz-oze", "odb") };
    if (!Object.values(P).some(a => a.length) && !e.mioze?.n) return false;
    return { P, e };
  }, async play({ P, e }) {
    ease(camFor(gBounds(), { pitch: 30, bearing: -6 }), 1300);
    const n = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.length]));
    if (n.odb) { addSrc("pz-odb", { type: "geojson", data: fc(P.odb.map(x => ({ type: "Feature", geometry: { type: "Point", coordinates: x.c }, properties: {} }))) });
      addLyr({ id: "pz-odb", type: "circle", source: "pz-odb", paint: { "circle-color": "#495057", "circle-radius": W(3, 6), "circle-stroke-color": "#fff", "circle-stroke-width": 1.3, "circle-opacity": 0, "circle-stroke-opacity": 0, "circle-opacity-transition": { duration: 500 }, "circle-stroke-opacity-transition": { duration: 500 } } }, "pz-mask"); }
    // animowane ikony: wiatraki kręcą się (z pozwoleniem wolniej, planowane stoją), panele błyskają, biogazownie bulgoczą; bliskie punkty łączone z licznikiem
    const K = { turbiny: () => SVG.wind("#1864ab", 2.8), wpoz: () => SVG.wind("#5c7cfa", 6), turbiny_plan: () => SVG.wind("#91a7ff", 0), pv: SVG.pv, biogaz: SVG.bio, woda: SVG.hydro };
    const zg = camFor(gBounds(), { pitch: 30, bearing: -6 })?.zoom || 11, els = {};
    const placed = [], lim = 30 * 78271.5 * Math.cos(G.center[1] * Math.PI / 180) / Math.pow(2, zg) / 1000;
    for (const k of Object.keys(K)) { const svg = K[k](); els[k] = groupPts(P[k], zg, 30, k === "wpoz" ? x => x.p.n || 1 : () => 1).slice(0, 80).map(g => {
      // różne rodzaje w tym samym miejscu: kolejne pinezki odsunięte w bok
      const j = placed.filter(c => km(c, g.c) < lim).length; placed.push(g.c); const el = ozMarker(g.c, svg, g.n);
      if (j) owned.scene.markers.at(-1).setOffset([(j % 2 ? 1 : -1) * 26 * Math.ceil(j / 2), 0]); return el; }); }
    const show = (ks, st) => ks.forEach(k => { (els[k] || []).forEach((el, i) => setTimeout(() => { el.classList.toggle("hid", st === "hid"); el.classList.toggle("dim", st === "dim"); }, st === "on" && !calm ? Math.min(900, i * 40) : 0));
      if (k === "odb") { const o = st === "on" ? 1 : st === "dim" ? .35 : 0; paint("pz-odb", "circle-opacity", o); paint("pz-odb", "circle-stroke-opacity", o); } });
    const pozT = P.wpoz.reduce((a, x) => a + (x.p.n || 0), 0), yrs = P.wpoz.map(x => +String(x.p.d).slice(0, 4)).filter(Boolean);
    const odbTop = Object.entries(e.odb || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const tw = n.turbiny + pozT;
    const groups = [
      (n.turbiny || n.wpoz || n.turbiny_plan) && { ks: ["turbiny", "wpoz", "turbiny_plan"], title: "Wiatraki", big: tw || n.wpoz || n.turbiny_plan,
        unit: tw ? pl(tw, "turbina wiatrowa", "turbiny wiatrowe", "turbin wiatrowych") + (pozT ? " (działające i z pozwoleniem)" : "") : n.wpoz ? pl(n.wpoz, "pozwolenie na budowę", "pozwolenia na budowę", "pozwoleń na budowę") : pl(n.turbiny_plan, "planowana turbina", "planowane turbiny", "planowanych turbin"),
        text: [n.turbiny && `${cnt(n.turbiny, "turbina działa", "turbiny działają", "turbin działa")} według rejestru URE`, n.wpoz && `${cnt(n.wpoz, "pozwolenie", "pozwolenia", "pozwoleń")} na budowę ${pozT ? `(${cnt(pozT, "turbina", "turbiny", "turbin")})` : "farm wiatrowych"} wydane ${Math.min(...yrs) === Math.max(...yrs) ? `w ${yrs[0]} roku` : `w latach ${Math.min(...yrs)}–${Math.max(...yrs)}`}`, n.turbiny_plan && `${cnt(n.turbiny_plan, "planowana turbina", "planowane turbiny", "planowanych turbin")} z decyzji środowiskowych`].filter(Boolean).join(", ") + "." },
      n.pv && { ks: ["pv"], title: "Farmy fotowoltaiczne", big: n.pv, unit: pl(n.pv, "farma słoneczna", "farmy słoneczne", "farm słonecznych"), text: "Elektrownie słoneczne na gruncie." + (e.mioze?.pv_mw ? ` Do tego małe instalacje fotowoltaiczne z rejestru URE: <b>${nf(e.mioze.pv_mw, 1)} MW</b>.` : "") },
      (n.biogaz || n.woda) && { ks: ["biogaz", "woda"], title: n.biogaz ? "Biogazownie" + (n.woda ? " i elektrownie wodne" : "") : "Elektrownie wodne", big: n.biogaz || n.woda, unit: n.biogaz ? pl(n.biogaz, "biogazownia", "biogazownie", "biogazowni") : pl(n.woda, "elektrownia wodna", "elektrownie wodne", "elektrowni wodnych"),
        text: [n.biogaz && "Biogazownie rolnicze z rejestru KOWR.", n.woda && `${cnt(n.woda, "elektrownia wodna", "elektrownie wodne", "elektrowni wodnych")}.`].filter(Boolean).join(" ") },
      n.odb && { ks: ["odb"], title: "Duzi odbiorcy energii", big: n.odb, unit: pl(n.odb, "zakład lub obiekt", "zakłady i obiekty", "zakładów i obiektów"), text: odbTop.length ? "Najwięcej: " + odbTop.map(([k, v]) => `${esc(k)} (${v})`).join(", ") + "." : "Zakłady, fermy, oczyszczalnie i inne obiekty, które zużywają dużo energii lub ciepła." }
    ].filter(Boolean);
    const SRC = "Prezes URE, GUNB (pozwolenia na budowę), GDOŚ i RDOŚ, KOWR, bazamocy.pl, GUGiK (BDOT10k)";
    const mini = k => `<span class="pz-mini">${K[k]()}</span>`;
    const chips = [n.turbiny && { svg: mini("turbiny"), t: "działająca turbina" }, n.wpoz && { svg: mini("wpoz"), t: "pozwolenie na budowę" }, n.turbiny_plan && { svg: mini("turbiny_plan"), t: "planowana turbina" },
      n.pv && { svg: mini("pv"), t: "farma PV" }, n.biogaz && { svg: mini("biogaz"), t: "biogazownia" }, n.woda && { svg: mini("woda"), t: "elektrownia wodna" }, n.odb && { c: "#495057", t: "duży odbiorca" }].filter(Boolean);
    const per = 3200; let zoomed = false;
    groups.forEach((gr, i) => at(i * per, () => {
      groups.slice(0, i).forEach(p => show(p.ks, "dim")); show(gr.ks, "on");
      // przybliżenie tylko na małe skupiska (do 12 obiektów); gęsto rozsiane obiekty pokazuje cała gmina
      const pts = gr.ks.flatMap(k => (P[k] || []).map(x => x.c));
      if (!G.big && pts.length <= 12) { zoomOn(pts, { dz: 2, pitch: 35, bearing: i % 2 ? 10 : -10, ms: 1300 }); zoomed = true; } else if (zoomed) { back(1100, 30, -6); zoomed = false; }
      card({ title: gr.title, big: gr.big, unit: gr.unit, text: gr.text, chips, src: SRC });
    }));
    const tEnd = groups.length * per;
    at(tEnd, () => { groups.forEach(p => show(p.ks, "on")); back(1100, 30, -6);
      card({ title: "Energia z odnawialnych źródeł", big: e.mioze?.mw ? e.mioze.mw : null, dec: 1, unit: e.mioze?.mw ? "MW w małych instalacjach OZE (URE)" : "",
        text: e.mioze?.n ? `Poza dużymi farmami w gminie działa ${cnt(e.mioze.n, "mała instalacja", "małe instalacje", "małych instalacji")} OZE z rejestru URE (od 50 kW do 1 MW).` : "Wszystkie źródła i odbiorcy na jednej mapie.", chips, src: SRC }); });
    at(tEnd + 1200, () => drift(2000, .15, -6));
    dur = 0; setDur(tEnd + 3200);
  } };

  /* Enklawy i eksklawy: gmina w środku innej, inna gmina w środku tej, kawałki oderwane od reszty. */
  S.enklawy = { key: "enklawy", label: "Enklawy i eksklawy", sub: "Nietypowe granice", icon: "map-trifold", color: "#7048e8", dur: 10000, async prep() {
    const enk = await cached("data/granice/enklawy.geojson"), n = G.n, items = [];
    const nbPolys = name => G.nb.find(x => x.n === name)?.polys;
    for (const f of (enk?.features || [])) { const p = f.properties, g = f.geometry, pt = g.type === "Point" ? g.coordinates : null, polys = polysOf(g);
      const c = pt || centroid(polys[0]?.[0] || []); if (!c.length || !near(c, .3)) continue;
      if (p.e === "enk" && p.n === n && inside(c)) { const ps = nbPolys(p.s); items.push({ c, polys: ps, t: "Enklawa", d: `Cała gmina leży w środku gminy ${p.s} i graniczy tylko z nią.`, b: ps ? bnds(bboxOf(ps.flatMap(q => q[0]))) : null }); }
      else if (p.e === "enk" && p.s === n && !inside(c)) { const ps = nbPolys(p.n); items.push({ c, polys: ps, t: "Enklawa w środku gminy", d: `W środku gminy leży ${(p.t || "gmina").replace(/^gm\./, "gmina")} ${p.n}${p.a ? ` (${nf(p.a, 1)} km²)` : ""}. Gmina otacza ją ze wszystkich stron.` }); }
      else if (p.e === "eks" && p.n === n && inside(c)) items.push({ c, polys, b: bnds(bboxOf(polys.flatMap(q => q[0]))), t: "Eksklawa", d: `Kawałek gminy oderwany od reszty (${nf(p.a, 1)} km²). Żeby do niego dojechać, trzeba przejechać przez inną gminę.` });
      else if (p.e === "dziw" && polys.length && ((p.n === n && inside(c)) || (p.s === n && !inside(c)))) items.push({ c, polys, b: bnds(bboxOf(polys.flatMap(q => q[0]))), t: inside(c) ? "Kawałek w obcej gminie" : "Obcy kawałek w gminie", d: p.o || (inside(c) ? `Część gminy w środku gminy ${p.s}.` : `Kawałek gminy ${p.n} w środku tej gminy.`) }); }
    return items.length ? { items } : false;
  }, async play({ items }) {
    addSrc("pz-enk", { type: "geojson", data: fc(items.filter(i => i.polys).map((it, i) => ({ type: "Feature", properties: { i }, geometry: { type: "MultiPolygon", coordinates: it.polys } }))) });
    addLyr({ id: "pz-enk", type: "fill", source: "pz-enk", paint: { "fill-color": "#7048e8", "fill-opacity": 0 } });
    addLyr({ id: "pz-enk-l", type: "line", source: "pz-enk", paint: { "line-color": "#5f3dc4", "line-width": 3, "line-opacity": 0 } });
    mask(.45); paint("pz-nb", "line-opacity", .7); paint("pz-nb-t", "text-opacity", 1);
    const all = bboxOf([G.bbox.slice(0, 2), G.bbox.slice(2), ...items.flatMap(i => i.polys ? i.polys.flatMap(q => q[0]) : [i.c])]);
    ease(camFor(bnds(all)), 1200);
    card({ title: items[0].t, big: null, text: esc(items[0].d), chips: items.map(i => ({ c: "#7048e8", t: i.t })), src: "GUGiK (PRG), obliczenia własne" });
    const per = 4200; let k = -1;
    at(0, () => { if (calm) return; frames(now => { const q = (Math.sin(now / 380) + 1) / 2; paint("pz-enk", "fill-opacity", ["case", ["==", ["get", "i"], k], .25 + .3 * q, .12]); }); });
    items.forEach((it, i) => at(i * per, () => {
      k = items.filter(x => x.polys).indexOf(it); chipState(i); unpin(); paint("pz-enk-l", "line-opacity", .95); if (calm) paint("pz-enk", "fill-opacity", .4);
      if (ui && i) { ui.q(".pz-t").textContent = it.t; ui.q(".pz-tx").innerHTML = esc(it.d); }
      if (it.b) fly(camFor(it.b, { pitch: 25, bearing: 0, dz: -.6 }), 2200); else ease(camFor(bnds(all)), 1500);
      const my = token; setTimeout(() => { if (my === token) pin(it.c, esc(it.t)); }, calm ? 0 : 1600);
    }));
    dur = 0; setDur(items.length * per + 1200);
  } };

  /* Dojazdy do pracy (NSP 2021): wyjazdy i przyjazdy jednocześnie, w dwóch kolorach; kropki na osobnym płótnie (flow-dots.js). */
  S.dojazdy = { key: "dojazdy", label: "Dojazdy do pracy", sub: "Kto wyjeżdża i kto przyjeżdża", icon: "car-profile", color: "#1098ad", dur: 11000, async prep() {
    const [D, C] = await Promise.all([cached(`data/dojazdy/${G.k.slice(0, 2)}.json`), cached("data/gminy-centra.json")]);
    const c = D?.gminy?.[G.k], home = C?.[G.k] || G.center; if (!c || (!c.o && !c.i)) return false;
    const nm = id => G.all.find(x => x.k === id)?.n || id;
    const pick = arr => (arr || []).filter(x => C[x[0]]).slice(0, 8).map(([id, n]) => ({ id, n, name: nm(id), c: C[id] }));
    return { o: c.o, i: c.i, out: pick(c.do), inn: pick(c.z), home };
  }, async play({ o, i: inn_n, out, inn, home }) {
    const F = window.FlowDots, CO = { o: F.OUT, i: F.IN }, mx = Math.max(out[0]?.n || 1, inn[0]?.n || 1), pl = new Map();
    const L = [...out.map(x => ["o", x]), ...inn.map(x => ["i", x])].map(([d, x]) => { const q = pl.get(x.id) || { name: x.name, c: x.c, s: 0 }; q[d] = x.n; q.s += x.n; pl.set(x.id, q);
      return { d, w: 1.6 + 8 * x.n / mx, col: d === "o" ? "#c24e00" : "#1864ab", c: d === "o" ? F.arc(home, x.c) : F.arc(x.c, home) }; });
    addSrc("pz-dj", { type: "geojson", data: fc(L.map(x => ({ type: "Feature", properties: { d: x.d, w: x.w }, geometry: { type: "LineString", coordinates: x.c } }))) });
    addSrc("pz-dj-p", { type: "geojson", data: fc([...pl.values()].map(q => ({ type: "Feature", properties: { n: q.name, s: q.s, ...(q.o ? { o: nf(q.o) } : {}), ...(q.i ? { i: nf(q.i) } : {}) }, geometry: { type: "Point", coordinates: q.c } }))) });
    for (const d of ["o", "i"]) addLyr({ id: "pz-dj-" + d, type: "line", source: "pz-dj", filter: ["==", ["get", "d"], d], layout: { "line-cap": "round" }, paint: { "line-color": CO[d], "line-width": ["get", "w"], "line-opacity": 0, "line-opacity-transition": { duration: 700 } } });
    addLyr({ id: "pz-dj-c", type: "circle", source: "pz-dj-p", paint: { "circle-radius": 4, "circle-color": "#fff", "circle-stroke-color": "#1c1c1e", "circle-stroke-width": 1.5 } });
    addLyr({ id: "pz-dj-t", type: "symbol", source: "pz-dj-p", layout: { "text-field": ["format", ["get", "n"], {}, "\n", {}, ["coalesce", ["get", "o"], ""], { "text-color": "#c24e00" }, ["case", ["all", ["has", "o"], ["has", "i"]], "  ", ""], {}, ["coalesce", ["get", "i"], ""], { "text-color": F.IN }],
      "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": 12, "text-offset": [0, .8], "text-anchor": "top", "text-max-width": 12, "symbol-sort-key": ["-", 0, ["get", "s"]] },
      paint: { "text-color": "#212529", "text-halo-color": "rgba(255,255,255,.95)", "text-halo-width": 1.8 } });
    mask(.2); paint("pz-veil", "fill-opacity", .15);
    const pts = [home, G.bbox.slice(0, 2), G.bbox.slice(2)];
    for (const arr of [out, inn]) { const tot = arr.reduce((a, x) => a + x.n, 0); let acc = 0; arr.forEach((x, j) => { if (j < 1 || acc < tot * .85) pts.push(x.c); acc += x.n; }); }
    const b = bboxOf(pts), e = .03, lud = G.g.ludnosc, bal = inn_n - o;
    const col = (d, t, n, sub, arr) => `<section class="${d}"><h3>${t}</h3><p><b>${nf(n)}</b> ${sub}</p><ul>${arr.slice(0, app.isMobile() ? 3 : 5).map(x => `<li><span>${esc(x.name)}</span><b>${nf(x.n)}</b></li>`).join("")}</ul></section>`;
    card({ title: "Dojazdy do pracy", big: null, unit: "",
      text: bal >= 0 ? `Przyjeżdża o <b>${nf(bal)}</b> więcej osób, niż wyjeżdża. Gmina przyciąga pracowników.` : `Wyjeżdża o <b>${nf(-bal)}</b> więcej osób, niż przyjeżdża.${lud ? ` Poza gminą pracuje ${nf(o / lud * 100, 1)}% mieszkańców.` : ""}`,
      more: `<div class="pz-cm">${col("out", "Wyjeżdżają do", o, "osób", out)}${col("in", "Przyjeżdżają z", inn_n, "osób", inn)}</div>`,
      chips: [], src: "GUS, NSP 2021: przepływy ludności związane z zatrudnieniem (bez przepływów poniżej 3 osób)" });
    ease(camFor([[b[0] - e, b[1] - e], [b[2] + e, b[3] + e]], { pitch: 0, bearing: 0 }), 1600);
    at(0, () => paint("pz-dj-o", "line-opacity", .62)); at(900, () => paint("pz-dj-i", "line-opacity", .62));
    at(300, () => { if (!calm) owned.scene.stop.push(F.start(map, L)); });
    dur = 0; setDur(11000);
  } };

  S.ciekawe = { key: "ciekawe", label: "Ciekawostki", sub: "Budynki, ulice i granice", icon: "trophy", color: "#5f3dc4", dur: 12000, async prep() {
    const n = G.n, items = [];
    const bg = D.bud?.features.find(f => f.properties.k === "G" && f.properties.g === n && inside(f.geometry.coordinates));
    if (bg) { const p = bg.properties; items.push({ c: bg.geometry.coordinates, t: "Największy budynek", d: `${nf(p.v)} m², ${p.f}${p.nz ? " " + p.nz : ""}`, z: 15.5 }); }
    const bw = await cached("data/granice/bud_wysokie.geojson");
    const tall = (bw?.features || []).filter(f => f.properties.k === "W" && inside(f.geometry.coordinates)).sort((a, b) => b.properties.n - a.properties.n);
    if (tall.length) { const p = tall[0].properties; items.push({ c: tall[0].geometry.coordinates, t: "Najwyższy budynek", d: `${p.n} kondygnacji${p.nz ? ", " + p.nz : ""}${tall.length > 1 ? ` · w gminie ${cnt(tall.length, "budynek", "budynki", "budynków")} od 15 kondygnacji` : ""}`, z: 15.5, tall: tall.slice(0, 40) }); }
    const hall = (bw?.features || []).filter(f => f.properties.k === "H" && inside(f.geometry.coordinates)).sort((a, b) => b.properties.a - a.properties.a)[0];
    if (hall) { const p = hall.properties; items.push({ c: hall.geometry.coordinates, t: "Największa hala", d: `${nf(p.a / 10000, 1)} ha pod dachem${p.nz ? ", " + p.nz : ""}`, z: 15 }); }
    for (const f of (D.daleko?.features || [])) { const p = f.properties; if (p.g !== n) continue;
      if (p.k === "u") { const cs = linesOf(f.geometry).flat(); if (!cs.some(inside)) continue; items.push({ c: cs[cs.length >> 1], line: f, b: bnds(bboxOf(cs)), t: "Najdłuższa ulica", d: `ul. ${p.n}, ${nf(p.d / 1000, 1)} km` }); }
      if (p.k === "w" && f.geometry.type === "LineString" && inside(f.geometry.coordinates[0])) items.push({ c: f.geometry.coordinates[0], line: f, b: [f.geometry.coordinates[0], f.geometry.coordinates.at(-1)], t: "Najdalej do urzędu", d: `${p.n}, ${nf(p.d, 1)} km` }); }
    if (!items.length) return false;
    // zdjęcie z Commons zrobione najbliżej rekordu (do 120 m), bez map i planów
    await Promise.all(items.filter(it => it.z && !it.line).map(async it => { try {
      const u = `https://commons.wikimedia.org/w/api.php?action=query&list=geosearch&gscoord=${it.c[1]}|${it.c[0]}&gsradius=120&gsnamespace=6&gslimit=8&format=json&origin=*`;
      const r = await fetch(u, { signal: timeout(6000) }).then(x => x.json()), f = (r?.query?.geosearch || []).map(x => x.title.replace(/^File:/, "")).find(n => /\.jpe?g$/i.test(n) && !/\b(map|mapa|plan|herb|coa|logo|diagram)\b/i.test(n));
      if (f) { const t = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=320`; if (await imgOk(t)) it.th = t; } } catch { /* bez zdjęcia */ } }));
    return { items };
  }, async play({ items }) {
    const lines = items.filter(i => i.line).map(i => i.line), polys = items.filter(i => i.poly).map(i => i.poly), tallAll = items.find(i => i.tall)?.tall || [];
    if (lines.length) { addSrc("pz-rek-l", { type: "geojson", data: fc(lines) });
      addLyr({ id: "pz-rek-l", type: "line", source: "pz-rek-l", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#7048e8", "line-width": 5, "line-opacity": 0, "line-opacity-transition": { duration: 500 } } }); }
    if (polys.length) { addSrc("pz-rek-p", { type: "geojson", data: fc(polys) });
      addLyr({ id: "pz-rek-p", type: "fill", source: "pz-rek-p", paint: { "fill-color": "#7048e8", "fill-opacity": 0, "fill-opacity-transition": { duration: 500 } } }); }
    if (tallAll.length) { addSrc("pz-rek-w", { type: "geojson", data: fc(tallAll) });
      addLyr({ id: "pz-rek-w", type: "circle", source: "pz-rek-w", paint: { "circle-color": "#c2255c", "circle-radius": W(4, 8), "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-opacity": 0, "circle-stroke-opacity": 0 } }); }
    card({ title: "Ciekawostki", big: null, text: "Miejsca, które wyróżniają gminę na mapie.", chips: items.map(i => ({ t: i.t })), src: "GUGiK (PRG, BDOT10k), KAPP gov.pl, obliczenia własne" + (items.some(i => i.th) ? ", zdjęcia Wikimedia Commons" : "") });
    const per = 3200;
    items.forEach((it, i) => at(i * per, () => {
      chipState(i); unpin();
      paint("pz-rek-l", "line-opacity", it.line ? .95 : .25); paint("pz-rek-p", "fill-opacity", it.poly ? .5 : .15);
      if (it.tall) { paint("pz-rek-w", "circle-opacity", 1); paint("pz-rek-w", "circle-stroke-opacity", 1); }
      if (ui) { ui.q(".pz-t").textContent = it.t; ui.q(".pz-tx").innerHTML = esc(it.d); }
      if (it.b) fly(camFor(it.b, { pitch: 35, bearing: 0, dz: -.3 }), 2200); else fly({ center: it.c, zoom: it.z || 14, pitch: 50, bearing: (i % 2 ? 1 : -1) * 20 }, 2200);
      const my = token; setTimeout(() => { if (my !== token) return; const nm = `${esc(it.t)} <small>${esc(short(it.d))}</small>`;
        const m = pin(it.c, it.th ? `<img src="${esc(it.th)}" alt="" referrerpolicy="no-referrer"><span>${nm}</span>` : nm); if (it.th) m.getElement().firstElementChild.classList.add("ph"); }, calm ? 0 : 1500);
    }));
    at(items.length * per, () => { chipState(-1); unpin(); if (ui) ui.q(".pz-t").textContent = "Ciekawostki"; ease(camFor(gBounds(), { pitch: 30, bearing: 0 }), 1500); });
    dur = 0; setDur(items.length * per + 1800);
  } };

  S.inwest = { key: "inwest", label: "Inwestycje", sub: "Drogi i kolej w budowie i w planach", icon: "road-horizon", color: "#d9480f", dur: 12000, async prep() {
    const [dr, kol, dec] = await Promise.all(["data/drogi/inwestycje.geojson", "data/kolej/inwestycje.geojson", "data/drogi/decyzje.geojson"].map(cached));
    const roads = (dr?.features || []).filter(f => lineIn(f.geometry)), rails = (kol?.features || []).filter(f => f.properties.c !== "st" && lineIn(f.geometry));
    const st = (kol?.features || []).filter(f => f.properties.c === "st" && inside(f.geometry.coordinates)), zr = (dec?.features || []).filter(f => inside(f.geometry.coordinates));
    return roads.length || rails.length || st.length || zr.length ? { roads, rails, st, zr } : false;
  }, async play({ roads, rails, st, zr }) {
    const RC = { b: "#d9480f", p: "#7048e8" }, KC = { b: "#1971c2", p: "#4dabf7" };
    const sum = (fs, k) => fs.filter(f => f.properties.k === k).reduce((a, f) => a + kmIn(f.geometry), 0);
    const rb = sum(roads, "b"), rp = sum(roads, "p"), kb = sum(rails, "b"), kp = sum(rails, "p");
    const lbl = p => p.c === "rail" ? (p.ref ? "linia kolejowa " + p.ref : "") : p.c === "tram" ? "linia tramwajowa" : p.ref ? (/^\d/.test(p.ref) ? (p.c === "DK" ? "DK " : p.c === "DW" ? "DW " : "") : "") + p.ref.split(";")[0] : p.n;
    const names = (fs, k) => [...new Set(fs.filter(f => f.properties.k === k).map(f => lbl(f.properties)).filter(Boolean))].slice(0, 4);
    const ptsIn = fs => fs.flatMap(f => linesOf(f.geometry).flat()).filter(inside);
    addSrc("pz-inw-d", { type: "geojson", lineMetrics: true, data: fc(roads) }); addSrc("pz-inw-k", { type: "geojson", lineMetrics: true, data: fc(rails) });
    const lyr = (id, src, k, col, wd) => addLyr({ id, type: "line", source: src, filter: ["==", ["get", "k"], k], layout: { "line-cap": "round", "line-join": "round" },
      paint: k === "b" ? { "line-width": wd, "line-gradient": ["step", ["line-progress"], col, .0001, "rgba(0,0,0,0)"] } : { "line-color": col, "line-width": wd, "line-dasharray": [1.4, 1.2], "line-opacity": 0, "line-opacity-transition": { duration: 800 } } }, "pz-mask");
    lyr("pz-inw-dp", "pz-inw-d", "p", RC.p, W(2.5, 6)); lyr("pz-inw-db", "pz-inw-d", "b", RC.b, W(3, 7)); lyr("pz-inw-kp", "pz-inw-k", "p", KC.p, W(2, 5)); lyr("pz-inw-kb", "pz-inw-k", "b", KC.b, W(2.5, 6));
    if (st.length) { addSrc("pz-inw-s", { type: "geojson", data: fc(st) });
      addLyr({ id: "pz-inw-s", type: "circle", source: "pz-inw-s", paint: { "circle-color": "#fff", "circle-stroke-color": KC.b, "circle-stroke-width": 3, "circle-radius": W(4.5, 8), "circle-opacity": 0, "circle-stroke-opacity": 0 } }, "pz-mask"); }
    if (zr.length) { addSrc("pz-inw-z", { type: "geojson", data: fc(zr) });
      addLyr({ id: "pz-inw-z", type: "circle", source: "pz-inw-z", paint: { "circle-color": ["match", ["get", "z"], 1, "#e8590c", "#f59f00"], "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-radius": W(3.5, 7), "circle-opacity": 0, "circle-stroke-opacity": 0 } }, "pz-mask"); }
    ease(camFor(gBounds(), { pitch: 32, bearing: 8 }), 1300);
    const SRC = "GDDKiA (Mapa Stanu Budowy Dróg), PKP PLK, GUNB (decyzje drogowe od 2023 r.), przebieg z OpenStreetMap";
    const draw = (id, col) => tween(2400, p => { if (p >= 1) { paint(id, "line-gradient", undefined); paint(id, "line-color", col); } else paint(id, "line-gradient", ["step", ["line-progress"], col, Math.max(.0001, p), "rgba(0,0,0,0)"]); });
    const chips = [rb && { c: RC.b, t: `droga w budowie ${nf(rb, 1)} km` }, rp && { c: RC.p, t: `droga planowana ${nf(rp, 1)} km` }, kb && { c: KC.b, t: `kolej w budowie ${nf(kb, 1)} km` }, kp && { c: KC.p, t: `kolej planowana ${nf(kp, 1)} km` },
      st.length && { c: KC.b, ring: true, t: cnt(st.length, "nowy przystanek", "nowe przystanki", "nowych przystanków") }, zr.length && { c: "#e8590c", t: cnt(zr.length, "decyzja drogowa", "decyzje drogowe", "decyzji drogowych") }].filter(Boolean);
    let tt = 0;
    if (roads.length) { at(tt, () => { card({ title: "Drogi", big: Math.round((rb + rp) * 10) / 10, dec: 1, unit: "km dróg w budowie i w planach",
        text: [rb && `W budowie: ${names(roads, "b").map(esc).join(", ") || "odcinki dróg"}.`, rp && `W planach: ${names(roads, "p").map(esc).join(", ") || "odcinki dróg"}.`].filter(Boolean).join(" "), chips, src: SRC });
      if (!G.big) zoomOn(ptsIn(roads), { dz: 1.8, pitch: 35, bearing: -10 });
      draw("pz-inw-db", RC.b); paint("pz-inw-dp", "line-opacity", .95); }); tt += 3500; }
    if (rails.length || st.length) { at(tt, () => { card({ title: "Kolej", big: Math.round((kb + kp) * 10) / 10, dec: 1, unit: "km linii w budowie i w planach",
        text: [kb && `Modernizacja lub budowa ${nf(kb, 1)} km torów.`, kp && `Planowane ${nf(kp, 1)} km.`, st.length && `Nowe przystanki: ${st.map(f => esc(f.properties.n || "bez nazwy")).slice(0, 4).join(", ")}.`].filter(Boolean).join(" "), chips, src: SRC });
      if (!G.big) zoomOn([...ptsIn(rails), ...st.map(f => f.geometry.coordinates)], { dz: 1.8, pitch: 35, bearing: 10 });
      draw("pz-inw-kb", KC.b); paint("pz-inw-kp", "line-opacity", .95); paint("pz-inw-s", "circle-opacity", 1); paint("pz-inw-s", "circle-stroke-opacity", 1); }); tt += 3500; }
    if (zr.length) { at(tt, () => { const z1 = zr.filter(f => f.properties.z === 1).length;
      card({ title: "Decyzje na budowę dróg", big: zr.length, unit: pl(zr.length, "decyzja od 2023 r.", "decyzje od 2023 r.", "decyzji od 2023 r."), text: `${z1 ? `${cnt(z1, "zezwolenie", "zezwolenia", "zezwoleń")} na realizację inwestycji drogowej (ZRID) i ` : ""}${cnt(zr.length - z1, "pozwolenie", "pozwolenia", "pozwoleń")} na budowę dróg i ulic.`, chips, src: SRC });
      if (!G.big && zr.length <= 12) zoomOn(zr.map(f => f.geometry.coordinates), { dz: 1.8, pitch: 30, bearing: 0 });
      paint("pz-inw-z", "circle-opacity", 1); paint("pz-inw-z", "circle-stroke-opacity", 1); }); tt += 3300; }
    at(tt, () => back(1100, 32, 8));
    dur = 0; setDur(tt + 1600);
  } };

  /* Zagrożenia: rastry dodane i wczytane przed startem (warstwy globalne), tu tylko pokazywane po kolei. */
  let RAST = [];
  const rasterDefs = () => { const T = window.TerrainTiles, FL = T?.FLOOD || { 10: "#0d2f81", 100: "#1e88e5", 500: "#90caf9", wal: "#f4a261" };
    return [
      { id: "pow", name: "Powódź", tiles: T ? [T.flood("NZ.Fluvial")] : null, size: 512, minzoom: 8, op: .9, text: "Obszary, które zalewa woda przy powodzi raz na 10, 100 i 500 lat. Pomarańczowe dopiero po przerwaniu wału. Brak koloru oznacza brak zagrożenia na mapach ISOK.", src: "Wody Polskie, ISOK (mapy zagrożenia powodziowego)",
        chips: [{ t: "raz na 10 lat", c: FL[10] }, { t: "raz na 100 lat", c: FL[100] }, { t: "raz na 500 lat", c: FL[500] }, { t: "po przerwaniu wału", c: FL.wal }] },
      { id: "osuw", name: "Osuwiska", tiles: [arc("geozagrozenia/sopo_obszary", "14,12")], size: 512, op: .9, text: "Osuwiska i tereny zagrożone ruchami masowymi z rejestru SOPO. Czysta mapa oznacza brak zarejestrowanych osuwisk.", src: "PIG-PIB, SOPO",
        chips: [{ t: "osuwiska i tereny zagrożone", c: "#e8590c" }] },
      { id: "egms", name: "Ruchy terenu", tiles: [BASE + "/tiles/egms/{z}/{x}/{y}.png"], size: 256, maxzoom: 13, op: .9, text: "Pomiar satelitarny 2016–2020: czerwone miejsca osiadają, niebieskie się podnoszą. Bez koloru teren jest stabilny.", src: "Copernicus EGMS, PIG-PIB",
        chips: [{ t: "osiada > 10 mm/rok", c: "#b30000" }, { t: "osiada 3–10 mm", c: "#fc8d59" }, { t: "podnosi się", c: "#2171b5" }] },
      { id: "gorn", name: "Tereny górnicze i złoża", tiles: [arc("midas", "0,2")], size: 512, op: .8, text: "Udokumentowane złoża kopalin i tereny górnicze, na których kopalnia może wpływać na powierzchnię.", src: "PIG-PIB, MIDAS",
        chips: [{ t: "złoża i tereny górnicze", c: "#b08968" }] }
    ].filter(l => l.tiles); };
  S.zagrozenia = { key: "zagrozenia", label: "Zagrożenia", sub: "Powódź, osuwiska, ruchy terenu, górnictwo", icon: "warning", color: "#e8590c", dur: 16000, async prep() { return RAST.length ? true : false; }, async play() {
    ease(camFor(gBounds(), { pitch: 0, bearing: 0 }), 1000); paint("pz-veil", "fill-opacity", .55);
    const tk = token; await Promise.all(RAST.map(l => idle("pz-z-" + l.id, 4000))); if (tk !== token || !ui) return;
    const step = 4000;
    RAST.forEach((l, i) => at(i * step, () => {
      RAST.forEach((o, j) => paint("pz-z-" + o.id, "raster-opacity", j === i ? o.op : 0));
      card({ kicker: `Zagrożenia · ${i + 1}/${RAST.length}`, title: l.name, big: null, text: l.text, chips: l.chips, src: l.src });
    }));
    dur = 0; setDur(RAST.length * step + 300);
  } };

  S.final = { key: "final", label: "Polska", sub: "Gmina na mapie kraju", icon: "map-pin", color: "#1c7ed6", dur: 8000, async prep() { return true; }, async play() {
    addSrc("pz-pulse", { type: "geojson", data: { type: "Feature", geometry: { type: "Point", coordinates: G.center }, properties: {} } });
    addLyr({ id: "pz-pulse", type: "circle", source: "pz-pulse", paint: { "circle-color": BLUE, "circle-opacity": 0, "circle-radius": 6, "circle-stroke-color": BLUE, "circle-stroke-width": 2 } });
    addLyr({ id: "pz-dot", type: "circle", source: "pz-pulse", paint: { "circle-color": BLUE, "circle-radius": 6, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    const g = G.g;
    const typ = G.mnpp ? "Miasto na prawach powiatu" : (g.typ || "gmina").replace(/^./, c => c.toUpperCase());
    card({ title: G.n, big: null, text: `${esc(typ)}${G.pow ? ` w powiecie ${esc(G.powMsc)}` : ""}${g.ludnosc ? `, ${cnt(g.ludnosc, "mieszkaniec", "mieszkańców", "mieszkańców")}` : ""}${g.powierzchnia ? `, ${nf(g.powierzchnia, 1)} km²` : ""}. Niebieska kropka pokazuje ją na mapie Polski.`, chips: [], src: "" });
    mask(.5); fly({ ...camFor([[14.1, 49.0], [24.15, 54.85]], { pitch: 0, bearing: 0 }) }, 4000);
    at(0, () => { if (calm) return; const t0 = performance.now(); frames(now => { const q = ((now - t0) % 1600) / 1600; paint("pz-pulse", "circle-radius", 6 + q * 26); paint("pz-pulse", "circle-stroke-opacity", 1 - q); }); });
    at(2800, () => { if (ui) ui.q(".pz-ctl").innerHTML = `<button type="button" class="pz-wide" data-pz="again">${ic("clock-counter-clockwise")}Jeszcze raz</button><button type="button" class="pz-wide" data-pz="share">${ic("share-network")}Udostępnij</button>${window.Struktura ? `<button type="button" class="pz-wide" data-pz="struct">${ic("squares-four")}Struktura</button>` : ""}<button type="button" class="pz-wide" data-pz="end" style="background:var(--pz-c);color:#fff">Zakończ</button>`; });
  } };
  /* ---------- nakładka z wykresem nad mapą (piramida wieku) ---------- */
  function viz(html) { const el = document.createElement("div"); el.className = "pz-viz"; el.innerHTML = html; document.body.append(el);
    owned.scene.stop.push(() => { el.classList.remove("on"); setTimeout(() => el.remove(), 450); });
    const fit = () => { if (!stacked() || !ui) return; const f=freeFrame(); el.style.top=f.T+"px";el.style.height=f.height+"px"; };
    watchFrame(fit);
    return { el, fit, show() { fit(); requestAnimationFrame(() => el.classList.add("on")); } }; }

  /* Struktura terenu z BDOT10k (to samo API co moduł Struktura): grupy klas po kolei, od największej. */
  let stP = null;
  const strukt = () => stP || (stP = fetch(BASE + "/api/struktura/" + G.k + "?v=4", { signal: timeout(30000) }).then(r => r.ok ? r.json() : null).catch(() => null));
  const STC = { las: "#5b9a6e", krz: "#94c4a3", traw: "#c6de9f", orne: "#e3cf8c", dzial: "#cdbf82", cm: "#8fa39a", zjed: "#e3ad90", zwiel: "#c97c64", zusl: "#bb8db3", zprz: "#9b8faa", zpoz: "#c2bdb6", kom: "#a9a9b3", niez: "#ddd3c1", woda: "#86b8e0" };
  const STN = { orne: "uprawy", dzial: "ogródki działkowe", traw: "łąki i pastwiska", las: "lasy", krz: "zadrzewienia i krzewy", woda: "wody", zjed: "domy jednorodzinne", zwiel: "bloki", zusl: "usługi i handel", zprz: "przemysł", zpoz: "pozostała zabudowa", cm: "cmentarze", kom: "drogi, place i tory", niez: "nieużytki" };
  const STG = [["Pola uprawne", ["orne", "dzial"], "#e3cf8c"], ["Łąki i pastwiska", ["traw"], "#c6de9f"], ["Lasy i zadrzewienia", ["las", "krz"], "#5b9a6e"], ["Wody", ["woda"], "#86b8e0"],
    ["Zabudowa", ["zjed", "zwiel", "zusl", "zprz", "zpoz", "cm"], "#d9967a"], ["Drogi, place i nieużytki", ["kom", "niez"], "#a9a9b3"]];
  S.struktura = { key: "struktura", label: "Struktura terenu", sub: "Pola, lasy, wody i zabudowa", icon: "squares-four", color: "#5b9a6e", dur: 15000, async prep() {
    const d = await strukt(); if (!d?.pt?.features?.length || !d.ha) return false;
    const tot = Object.values(d.ha).reduce((a, v) => a + (+v || 0), 0); if (!tot) return false;
    const groups = STG.map(([n, ks, c]) => ({ n, ks, c, ha: ks.reduce((a, k) => a + (+d.ha[k] || 0), 0) })).filter(g => g.ha / tot >= .003).sort((a, b) => b.ha - a.ha);
    return { pt: d.pt, ha: d.ha, tot, groups };
  }, async play({ pt, ha, tot, groups }) {
    ease(camFor(gBounds(), { pitch: 0, bearing: 0 }), 1000); mask(.86);
    addSrc("pz-st", { type: "geojson", data: pt, tolerance: .6 });
    addLyr({ id: "pz-st", type: "fill", source: "pz-st", paint: { "fill-color": ["match", ["get", "k"], ...Object.entries(STC).flat(), "#ccc"], "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 700 } } }, "pz-mask");
    const bar = cur => `<div class="pz-sbar">${groups.map((g, i) => `<i style="flex-grow:${g.ha};background:${g.c}" class="${cur >= 0 && i !== cur ? "dim" : ""}"></i>`).join("")}</div>`;
    const chips = groups.map(g => ({ c: g.c, t: `${g.n.toLowerCase()} ${nf(g.ha / tot * 100, g.ha / tot < .1 ? 1 : 0)}%` }));
    const SRC = "GUGiK, BDOT10k (pokrycie terenu), obliczenia własne";
    card({ title: "Z czego składa się gmina", big: Math.round(tot / 100), unit: "km² powierzchni w bazie topograficznej", text: "Pokrycie terenu z państwowej Bazy Danych Obiektów Topograficznych, grupami od największej.", more: bar(-1), chips, src: SRC });
    const per = 2300, shown = [];
    groups.forEach((g, i) => at(900 + i * per, () => {
      const op = ["match", ["get", "k"], g.ks, .92]; if (shown.length) op.push(shown, .42); op.push(0); map.getLayer("pz-st") && paint("pz-st", "fill-opacity", op); shown.push(...g.ks);
      const parts = g.ks.filter(k => (+ha[k] || 0) >= .5).sort((a, b) => ha[b] - ha[a]).map(k => `${STN[k]} ${nf(ha[k] >= 100 ? ha[k] : ha[k], ha[k] >= 100 ? 0 : 1)} ha`);
      card({ title: g.n, big: g.ha / tot * 100, dec: 1, unit: "% powierzchni gminy", text: `${nf(g.ha)} ha${parts.length > 1 ? ": " + parts.join(", ") : ""}.`, more: bar(i) }); chipState(i); }));
    const tEnd = 900 + groups.length * per;
    at(tEnd, () => { paint("pz-st", "fill-opacity", .85); chipState(-1);
      card({ title: "Cała gmina", big: groups[0].ha / tot * 100, dec: 0, unit: `% to ${groups[0].n.toLowerCase()}`, text: `Najwięcej miejsca zajmują ${groups[0].n.toLowerCase()}${groups[1] ? `, potem ${groups[1].n.toLowerCase()} (${nf(groups[1].ha / tot * 100)}%)` : ""}.`, more: bar(-1) }); });
    at(1200, () => drift(tEnd + 2000, .15, 0));
    dur = 0; setDur(tEnd + 3200);
  } };

  /* Drogi (BDOT10k, z API Struktury) z numerami, tory (OpenStreetMap z podkładu), stacje kolejowe i przystanki autobusowe z nazwami. */
  const RDC = [[[0, 1, 2], "autostrady i ekspresowe", "#d62828", 5], [[3], "drogi główne", "#f08c3a", 4], [[4], "drogi zbiorcze", "#e8b10f", 3], [[5, 6], "drogi lokalne i dojazdowe", "#868e96", 1.8]]; // drogi wewnętrzne pomijane (prośba użytkownika)
  const jdj = u => cached(JD + u);
  S.drogi = { key: "drogi", label: "Drogi i kolej", sub: "Drogi, tory, stacje i przystanki", icon: "bus", color: "#495057", dur: 15000, async prep() {
    const [st, cfg] = await Promise.all([strukt(), cached("data/surroundings.json")]), M = window.SurroundingsModel;
    const roads = st?.dr?.features?.length ? st.dr : null, rkm = st?.km || {};
    // numery dróg z podkładu (A, S, DK, DW) jak w Strukturze; jedna tabliczka na numer, na najdłuższym odcinku w gminie
    const refs = new Map();
    if (map.getSource("openmaptiles")) for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "transportation_name" })) {
      const p = f.properties, ref = String(p.ref || "").split(";")[0].trim(), nets = [1, 2, 3, 4].map(i => p["route_" + i + "_network"] || ""), cls = String(p.class || "");
      const kind = /^A\d{1,2}$/.test(ref) ? "a" : /^S\d{1,2}$/.test(ref) ? "s" : /^\d{1,2}$/.test(ref) && (nets.includes("pl:national") || /^(trunk|primary)/.test(cls)) ? "k" : /^\d{3}$/.test(ref) && (nets.includes("pl:regional") || /^(secondary|primary)/.test(cls)) ? "w" : null;
      if (!kind) continue;
      for (const ln of linesOf(f.geometry)) { const keep = ln.filter(inside); if (keep.length < 2) continue; let len = 0; for (let i = 1; i < keep.length; i++) len += km(keep[i - 1], keep[i]);
        const o = refs.get(ref); if (!o || len > o.len) refs.set(ref, { ref, kind, len: Math.max(len, o?.len || 0), c: keep[keep.length >> 1] }); } }
    // tory: linie kolejowe z kafli podkładu (bez bocznic i torów stacyjnych)
    const rails = [], seen = new Set();
    if (map.getSource("openmaptiles")) for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "transportation" })) { const p = f.properties;
      if (p.class !== "rail" || (p.subclass && p.subclass !== "rail") || p.service || !lineIn(f.geometry)) continue;
      const key = JSON.stringify(linesOf(f.geometry).map(l => [l[0], l.at(-1)])); if (seen.has(key)) continue; seen.add(key); rails.push({ type: "Feature", geometry: f.geometry, properties: {} }); }
    // stacje i przystanki z nazwami (OpenStreetMap, jak w module Otoczenie)
    let stations = [], stops = [];
    if (cfg && M) { const nk = cfg.networks.find(n => n.id === "przystanek_kolejowy"), nb = cfg.networks.find(n => n.id === "przystanek");
      if (nk) { const [b, nm] = await Promise.all([bin("poi/przystanek_kolejowy/all.bin"), jdj("poi/przystanek_kolejowy/names.json")]);
        if (b) try { stations = M.parsePoi(b).filter(p => inside([p.lon, p.lat])).map(p => ({ c: [p.lon, p.lat], n: nm?.[p.index] || "", t: nk.types?.[p.type] || "" })); } catch { /* uszkodzony plik */ } }
      if (nb?.ptiles) { const keys = tileKeys(cfg).filter(k => nb.ptiles[k]);
        const got = await Promise.all(keys.map(async k => { const [b, nm] = await Promise.all([bin(`poi/przystanek/t/${k}.bin`), jdj(`poi/przystanek/n/${k}.json`)]); if (!b) return [];
          try { return M.parsePoi(b, nb.ptiles[k][1]).filter(p => inside([p.lon, p.lat])).map(p => ({ c: [p.lon, p.lat], n: nm?.[p.index] || "" })); } catch { return []; } }));
        stops = got.flat(); } }
    if (!roads && !rails.length && !stations.length && !stops.length) return false;
    return { roads, rkm, refs: [...refs.values()].sort((a, b) => "asksw".indexOf(a.kind) - "asksw".indexOf(b.kind) || b.len - a.len).slice(0, 7), rails, stations, stops };
  }, async play({ roads, rkm, refs, rails, stations, stops }) {
    ease(camFor(gBounds(), { pitch: 25, bearing: -6 }), 1100); mask(.86);
    let tt = 0;
    if (roads) {
      addSrc("pz-rd", { type: "geojson", lineMetrics: true, data: { ...roads, features: roads.features.filter(f => f.properties.r !== 7) }, tolerance: .5 });
      [...RDC].reverse().forEach(([rs, , col, w], j) => { const i = RDC.length - 1 - j;
        addLyr({ id: "pz-rd" + i, type: "line", source: "pz-rd", filter: ["in", ["get", "r"], ["literal", rs]], layout: { "line-cap": "round", "line-join": "round" },
          paint: G.big ? { "line-width": W(w * .55, w * 1.6), "line-color": col, "line-opacity": 0, "line-opacity-transition": { duration: calm ? 0 : 700 } }
            : { "line-width": W(w * .55, w * 1.6), "line-gradient": ["step", ["line-progress"], col, .0001, "rgba(0,0,0,0)"] } }, "pz-mask"); });
      const kmOf = rs => rs.reduce((a, r) => a + (+rkm[r] || 0), 0), all = RDC.reduce((a, c) => a + kmOf(c[0]), 0);
      const chips = RDC.filter(c => kmOf(c[0]) >= .1).map(c => ({ c: c[2], t: `${c[1]} ${nf(kmOf(c[0]), kmOf(c[0]) < 10 ? 1 : 0)} km` }));
      card({ title: "Drogi", big: Math.round(all), unit: "km dróg w gminie", text: refs.length ? `Przez gminę biegną: <b>${refs.map(r => esc((r.kind === "k" ? "DK " : r.kind === "w" ? "DW " : "") + r.ref)).join(", ")}</b>.` : "Drogi od autostrad do lokalnych, bez dróg wewnętrznych.", chips, src: "GUGiK, BDOT10k (drogi); numery dróg i tory: © OpenStreetMap; przystanki: OpenStreetMap" });
      // w dużym mieście linie pojawiają się klasami (rysowanie po długości przy tysiącach odcinków zacina animację)
      RDC.forEach(([, , col], i) => at(200 + i * 700, () => { chipState(i); if (G.big) { paint("pz-rd" + i, "line-opacity", 1); return; } tween(1100, p => { if (p >= 1) { paint("pz-rd" + i, "line-gradient", undefined); paint("pz-rd" + i, "line-color", col); } else paint("pz-rd" + i, "line-gradient", ["step", ["line-progress"], col, Math.max(.0001, p), "rgba(0,0,0,0)"]); }); }));
      at(2400, () => refs.forEach((r, i) => setTimeout(() => { if (!ui) return; const el = document.createElement("div"); el.className = "pz-ref " + r.kind; el.textContent = (r.kind === "k" ? "" : "") + r.ref;
        owned.scene.markers.push(new maplibregl.Marker({ element: el }).setLngLat(r.c).addTo(map)); }, i * 220)));
      tt = 5200;
    }
    if (rails.length || stations.length) {
      addSrc("pz-rail", { type: "geojson", data: fc(rails) });
      addLyr({ id: "pz-rail-b", type: "line", source: "pz-rail", paint: { "line-color": "#343a40", "line-width": W(2.5, 5), "line-opacity": 0, "line-opacity-transition": { duration: 700 } } }, "pz-mask");
      addLyr({ id: "pz-rail-w", type: "line", source: "pz-rail", paint: { "line-color": "#fff", "line-width": W(1.2, 2.6), "line-dasharray": [2, 2], "line-opacity": 0, "line-opacity-transition": { duration: 700 } } }, "pz-mask");
      addSrc("pz-sta", { type: "geojson", data: fc(stations.map(s => ({ type: "Feature", geometry: { type: "Point", coordinates: s.c }, properties: { n: s.n, big: /stacja/.test(s.t) ? 1 : 0 } }))) });
      addLyr({ id: "pz-sta", type: "circle", source: "pz-sta", paint: { "circle-color": "#fff", "circle-stroke-color": "#343a40", "circle-stroke-width": 3, "circle-radius": ["case", ["==", ["get", "big"], 1], 7, 5.5], "circle-opacity": 0, "circle-stroke-opacity": 0 } });
      addLyr({ id: "pz-sta-t", type: "symbol", source: "pz-sta", layout: { "text-field": ["get", "n"], "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": 13, "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 9 },
        paint: { "text-color": "#1c1c1e", "text-halo-color": "#fff", "text-halo-width": 2, "text-opacity": 0, "text-opacity-transition": { duration: 600 } } });
      const nm = [...new Set(stations.map(s => s.n).filter(Boolean))], nSt = stations.filter(s => /stacja/.test(s.t)).length;
      at(tt, () => { chipState(-1); ["pz-rd2", "pz-rd3"].forEach(id => paint(id, "line-opacity", .35));
        paint("pz-rail-b", "line-opacity", .95); paint("pz-rail-w", "line-opacity", 1); paint("pz-sta", "circle-opacity", 1); paint("pz-sta", "circle-stroke-opacity", 1); paint("pz-sta-t", "text-opacity", 1);
        card({ title: "Kolej", big: stations.length || null, unit: stations.length ? pl(stations.length, "stacja lub przystanek kolejowy", "stacje i przystanki kolejowe", "stacji i przystanków kolejowych") : "",
          text: stations.length ? `${nSt ? `${cnt(nSt, "stacja", "stacje", "stacji")}, reszta to przystanki osobowe. ` : ""}${nm.length ? `<b>${nm.slice(0, 8).map(esc).join(", ")}</b>${nm.length > 8 ? " i inne" : ""}.` : ""}` : "Przez gminę biegną tory, ale nie ma w niej stacji ani przystanku osobowego.", chips: [{ c: "#343a40", t: "linie kolejowe" }, stations.length && { c: "#343a40", ring: true, t: "stacje i przystanki" }].filter(Boolean) }); });
      // przelot nad stacjami: najpierw stacje, potem przystanki osobowe (najwyżej 3)
      // gęsta sieć (duże miasto albo więcej niż 4 stacje): bez przybliżeń
      const tour = G.big || stations.length > 4 ? [] : [...stations].sort((a, b) => /stacja/.test(b.t) - /stacja/.test(a.t)).slice(0, 3);
      tour.forEach((s, j) => at(tt + 1500 + j * 1700, () => zoomOn(s.c, { dz: 2.6, max: 15, pitch: 50, bearing: j % 2 ? 18 : -18, ms: 1200 })));
      tt += tour.length ? 1500 + tour.length * 1700 : 4200;
      if (tour.length) at(tt - 200, () => back(1000, 25, -6));
    }
    if (stops.length) {
      const ctr = G.center, far = Math.max(...stops.map(s => km(s.c, ctr))) || 1, seenN = new Set();
      addSrc("pz-bus", { type: "geojson", data: fc(stops.map(s => { const first = s.n && !seenN.has(s.n); if (first) seenN.add(s.n); return { type: "Feature", geometry: { type: "Point", coordinates: s.c }, properties: { o: km(s.c, ctr) / far, n: first ? s.n : "" } }; })) });
      const many = G.big || stops.length > 400;
      addLyr({ id: "pz-bus", type: "circle", source: "pz-bus", paint: { "circle-color": "#1971c2", "circle-stroke-color": "#fff", "circle-stroke-width": many ? .8 : 1.5, "circle-radius": many ? W(1.8, 4) : W(3, 6), "circle-opacity": 0, "circle-stroke-opacity": 0,
        "circle-opacity-transition": { duration: calm ? 0 : 450 }, "circle-stroke-opacity-transition": { duration: calm ? 0 : 450 } } });
      if (!many) addLyr({ id: "pz-bus-t", type: "symbol", source: "pz-bus", filter: ["!=", ["get", "n"], ""], layout: { "text-field": ["get", "n"], "text-font": ["Barlow Semi Condensed Medium"], "text-size": 11.5, "text-offset": [0, .9], "text-anchor": "top", "text-max-width": 8, "text-padding": 4 },
        paint: { "text-color": "#1864ab", "text-halo-color": "#fff", "text-halo-width": 1.6, "text-opacity": 0, "text-opacity-transition": { duration: 600 } } });
      const names = seenN.size;
      at(tt, () => { paint("pz-sta-t", "text-opacity", 0);
        card({ title: "Przystanki autobusowe", big: names || stops.length, unit: names ? pl(names, "przystanek z nazwą", "przystanki z nazwami", "przystanków z nazwami") : pl(stops.length, "przystanek", "przystanki", "przystanków"),
          text: `Razem ${cnt(stops.length, "słupek przystankowy", "słupki przystankowe", "słupków przystankowych")} (zwykle po jednym z każdej strony drogi).${many ? "" : " Nazwy pokazują się tam, gdzie się mieszczą."}`, chips: [{ c: "#1971c2", t: "przystanki autobusowe i tramwajowe" }] });
        // przystanki rozchodzą się od środka gminy w 6 krokach (płynność daje przejście w stylu, a nie zmiana w każdej klatce)
        for (let q = 1; q <= 6; q++) setTimeout(() => { const e = ["case", ["<=", ["get", "o"], q / 6 + .001], 1, 0]; paint("pz-bus", "circle-opacity", e); paint("pz-bus", "circle-stroke-opacity", e); }, calm ? 0 : (q - 1) * 380);
        setTimeout(() => paint("pz-bus-t", "text-opacity", 1), calm ? 0 : 1600); });
      tt += 4800;
    }
    if (!stations.length) at(600, () => drift(tt + 1500, .15, 8));
    dur = 0; setDur(Math.max(tt, 4000) + 800);
  } };

  /* Piramida wieku gminy (GUS BDL) na tle kształtu Polski, potem prognoza GUS dla powiatu do 2060 r. jako płynna zmiana piramidy. */
  const shares = (m, k) => { const T = m.reduce((a, b) => a + (+b || 0), 0) + k.reduce((a, b) => a + (+b || 0), 0) || 1; return { m: m.map(x => (+x || 0) / T * 100), k: k.map(x => (+x || 0) / T * 100), T }; };
  const medAge = (sh, ages) => { const t = sh.m.map((v, i) => v + sh.k[i]); let acc = 0; for (let i = 0; i < t.length; i++) { if (acc + t[i] >= 50) { const lo = parseInt(ages[i]), w = i === t.length - 1 ? 10 : 5; return lo + (50 - acc) / (t[i] || 1) * w; } acc += t[i]; } return null; };
  const sumIdx = (sh, from, to) => sh.m.slice(from, to).reduce((a, b) => a + b, 0) + sh.k.slice(from, to).reduce((a, b) => a + b, 0);
  S.pokolenia = { key: "pokolenia", label: "Pokolenia", sub: "Piramida wieku i prognoza", icon: "baby", color: "#d6336c", dur: 16000, async prep() {
    const w = G.k.slice(0, 2), [pr, pg] = await Promise.all([cached(`data/profil/${w}.json`), cached(`data/prognoza/${w}.json`)]);
    const pir = pr?.gminy?.[G.k]?.pir; if (!pir?.m?.length || !pir?.k?.length) return false;
    const pw = pg?.pow?.[G.k.slice(0, 4)], years = pw?.p ? Object.keys(pw.p).map(Number).filter(y => y >= 2025).sort((a, b) => a - b) : [];
    return { ages: pr.ages, pir, ref: pr.ref?.pl, pw: years.length > 1 ? pw : null, years, lata: pg?.lata || [] };
  }, async play({ ages, pir, ref, pw, years, lata }) {
    ease(camFor(gBounds(), { pitch: 0, bearing: 0, dz: -.3 }), 1000); mask(.9);
    const n = ages.length, g = shares(pir.m, pir.k), R = ref ? shares(ref.m, ref.k) : null, frames = years.map(y => shares(pw.p[y].m, pw.p[y].k));
    const max = Math.max(...g.m, ...g.k, ...(R ? [...R.m, ...R.k] : []), ...frames.flatMap(f => [...f.m, ...f.k])) * 1.06;
    const v = viz(`<div class="pz-pyr"><div class="pz-pyr-h"><span>mężczyźni</span><b>${pir.y}</b><span>kobiety</span></div>${ages.map((a, i) => ({ a, i })).reverse().map(({ a, i }) => `<div class="pz-pr" data-i="${i}"><i class="m"><u></u><s></s></i><em>${esc(a)}</em><i class="k"><u></u><s></s></i></div>`).join("")}<div class="pz-pyr-f"></div></div>`);
    const rows = [...v.el.querySelectorAll(".pz-pr")].sort((a, b) => a.dataset.i - b.dataset.i), yb = v.el.querySelector(".pz-pyr-h b");
    const set = (sh, rf, stagger) => rows.forEach((r, i) => { const [um, uk] = r.querySelectorAll("u"), [sm, sk] = r.querySelectorAll("s");
      [um, uk].forEach(u => { u.style.transitionDelay = stagger ? (i * 45) + "ms" : "0ms"; }); um.style.transform = `scaleX(${sh.m[i] / max})`; uk.style.transform = `scaleX(${sh.k[i] / max})`;
      if (rf) { sm.style.right = (rf.m[i] / max * 100) + "%"; sk.style.left = (rf.k[i] / max * 100) + "%"; } });
    const kid = sumIdx(g, 0, 3), old = sumIdx(g, 13, n), med = medAge(g, ages);
    card({ title: "Piramida wieku", big: med ? Math.round(med * 10) / 10 : null, dec: 1, unit: "lat: połowa mieszkańców jest młodsza", text: `Dzieci do 14 lat to <b>${nf(kid, 1)}%</b> mieszkańców, osoby po 65. roku życia <b>${nf(old, 1)}%</b> (${pir.y} r.).${R ? " Czarne kreski pokazują kształt piramidy całej Polski." : ""}`,
      chips: [{ c: "#4dabf7", t: "mężczyźni" }, { c: "#f783ac", t: "kobiety" }, R && { c: "#1c1c1e", t: "Polska" }].filter(Boolean), src: "GUS, Bank Danych Lokalnych (ludność według płci i wieku)" });
    at(100, () => { v.show(); requestAnimationFrame(() => set(g, R, true)); });
    at(2600, () => { if (R) v.el.querySelector(".pz-pyr").classList.add("ref"); });
    if (!pw) { at(200, v.fit); dur = 0; setDur(7500); return; }
    const pn = G.mnpp ? G.n : "powiatu " + String(pw.n).split(" ").map(w2 => w2.replace(/i$/, "iego").replace(/y$/, "ego")).join(" "), t0 = pw.t[lata.indexOf(years[0])], t1 = pw.t[lata.indexOf(years.at(-1))], ch = t0 ? (t1 - t0) / t0 * 100 : 0;
    const old1 = sumIdx(frames.at(-1), 13, n), kid1 = sumIdx(frames.at(-1), 0, 3);
    // linia liczby mieszkańców powiatu rok po roku z kropką bieżącego roku
    const ty = lata.map((y, i) => [y, pw.t[i]]).filter(([y, v2]) => y >= years[0] && v2), mn = Math.min(...ty.map(x => x[1])), mx = Math.max(...ty.map(x => x[1]));
    const X = y => 4 + (y - years[0]) / (years.at(-1) - years[0]) * 292, Y = v2 => 34 - (mx === mn ? .5 : (v2 - mn) / (mx - mn)) * 28;
    const line = `<svg viewBox="0 0 300 44" preserveAspectRatio="none"><path d="${ty.map(([y, v2], i) => `${i ? "L" : "M"}${X(y).toFixed(1)} ${Y(v2).toFixed(1)}`).join("")}"/><circle r="4" cx="${X(years[0])}" cy="${Y(ty[0][1])}"/><text x="4" y="44">${years[0]}: ${nf(ty[0][1])}</text><text x="296" y="44" text-anchor="end">${years.at(-1)}: ${nf(ty.at(-1)[1])}</text></svg>`;
    const T1 = 6600, per = 900;
    at(T1, () => { v.el.querySelector(".pz-pyr").classList.remove("ref"); v.el.querySelector(".pz-pyr-f").innerHTML = line; yb.textContent = years[0]; set(frames[0], null, false);
      card({ kicker: "Pokolenia · prognoza GUS", title: `Prognoza dla ${pn} do ${years.at(-1)} r.`, big: years[0], unit: "", text: `Liczba mieszkańców: <b>${nf(t0)}</b> w ${years[0]} r., w ${years.at(-1)} r. <b>${nf(t1)}</b> (${ch > 0 ? "+" : "−"}${nf(Math.abs(ch), 1)}%). GUS liczy prognozę dla powiatów, nie dla pojedynczych gmin.`, chips: [{ c: "#4dabf7", t: "mężczyźni" }, { c: "#f783ac", t: "kobiety" }], src: "GUS, Prognoza ludności 2023–2060 (powiaty)" });
      v.fit(); });
    years.forEach((y, i) => { if (!i) return; at(T1 + 900 + (i - 1) * per, () => { set(frames[i], null, false); yb.textContent = y; if (ui) { const b = ui.q(".pz-big b"); b.dataset.n = ""; b.textContent = y; }
      const c = v.el.querySelector(".pz-pyr-f circle"), tv = pw.t[lata.indexOf(y)]; if (c && tv) { c.setAttribute("cx", X(y)); c.setAttribute("cy", Y(tv)); } }); });
    const T2 = T1 + 900 + (years.length - 1) * per + 600;
    at(T2, () => { if (ui) ui.q(".pz-tx").innerHTML = `W ${years.at(-1)} r. osoby po 65. roku życia to według prognozy <b>${nf(old1, 1)}%</b> mieszkańców ${esc(pn)}, dzieci do 14 lat <b>${nf(kid1, 1)}%</b>. Mieszkańców ${ch < 0 ? "ubędzie" : "przybędzie"} ${nf(Math.abs(ch), 1)}%.`; v.fit(); });
    dur = 0; setDur(T2 + 3800);
  } };

  // kolejność: struktura, potem drogi i kolej, zaraz po nich inwestycje (prośba użytkownika); zagrożenia na końcu
  // Mapa archiwalna: tylko lokalny rok arkusza z indeksu i faktycznie dostępny kafel.
  const archiveTile=(c,z=13)=>{const n=2**z;return [Math.floor((c[0]+180)/360*n),Math.floor((1-Math.asinh(Math.tan(c[1]*Math.PI/180))/Math.PI)/2*n)];};
  function archivalCandidates(coverage,c,cfg){
    const [x,y]=archiveTile(c);
    return Object.entries(coverage||{}).flatMap(([key,rows])=>{
      const hit=rows?.[y]?.find(q=>q[0]<=x&&x<=q[1]&&Number.isInteger(q[2])&&q[2]>=1500&&q[2]<=new Date().getFullYear());
      const base=String(cfg.STARE_INNE?.[key]||cfg.STARE_URL||"").replace(/\/$/,"");
      return hit&&base&&/^[a-z0-9_]+$/.test(key)?[{key,year:hit[2],base,x,y}]:[];
    }).sort((a,b)=>a.year-b.year||a.key.localeCompare(b.key));
  }
  S.archiwum={key:"archiwum",label:"Dawne mapy",sub:"Ten sam fragment gminy w czasie",icon:"scroll",color:"#92573d",dur:14000,async prep(){
    if(!window.pmtiles?.PMTiles)return false;
    const c=G.center.slice(),coverage=await cached("data/opowiesci/stare_zasieg.json"), list=archivalCandidates(coverage,c,window.PLOTS_CONFIG||{});
    const byYear=new Map();
    for(const q of list){if(!byYear.has(q.year))byYear.set(q.year,[]);byYear.get(q.year).push(q);}
    const distinct=[...byYear.values()], ordered=distinct.length<=4?distinct:[distinct[0],distinct[1],distinct.at(-2),distinct.at(-1)];
    const checks=await Promise.all(ordered.map(async group=>{
      const found=await Promise.all(group.slice(0,2).map(async q=>{
        try{
          const ok=await Promise.race([new window.pmtiles.PMTiles(q.base+"/p/"+q.key+".pmtiles").getZxy(13,q.x,q.y).then(tile=>!!tile?.data?.byteLength).catch(()=>false),sleep(3200).then(()=>false)]);
          return ok?q:null;
        }catch{return null;}
      }));
      return found.find(Boolean)||null;
    }));
    const good=checks.filter(Boolean);
    return good.length?{c,frames:good.length===1?good:[good[0],good.at(-1)]}:false;
  },async play({c,frames:maps}){
    try{maplibregl.addProtocol("pmtiles",new window.pmtiles.Protocol().tile);}catch{/* zarejestrowano wcześniej */}
    mask(.18);paint("pz-veil","fill-opacity",0);paint("pz-line-glow","line-opacity",.12);
    // Brakujący kafel historyczny nie może odsłonić współczesnej mapy.
    addLyr({id:"pz-archive-paper",type:"background",paint:{"background-color":"#e9e6df"}},"pz-mask");
    maps.forEach((q,i)=>{
      const id="pz-archive-"+i;
      addSrc(id,{type:"raster",tiles:["pmtiles://"+q.base+"/p/"+q.key+".pmtiles/{z}/{x}/{y}"],tileSize:256,maxzoom:13,attribution:"Archiwum Map Zachodniej Polski"});
      addLyr({id,type:"raster",source:id,paint:{"raster-opacity":0,"raster-opacity-transition":{duration:calm?0:750},"raster-fade-duration":0}},"pz-mask");
    });
    const cam={center:c,zoom:13,padding:pad(),pitch:0,bearing:0};
    fly(cam,calm?0:1200);
    maps.forEach((q,i)=>subAt(i*5900,()=>{
      maps.forEach((_,j)=>paint("pz-archive-"+j,"raster-opacity",j===i?1:0));
      const origin=window.PLOTS_PODKLAD_ZNAK?.resolve(q.key,{year:q.year},c)?.source;
      card({kicker:"Dawne mapy · arkusz",title:"Fragment gminy na starej mapie",big:String(q.year),unit:origin||"wydanie archiwalne",text:"Rok według lokalnego indeksu map. Pokazujemy dostępny fragment w okolicy środka gminy, nie całe jej historyczne terytorium. Jasne puste obszary oznaczają brak obrazu.",chips:[],src:"Archiwum Map Zachodniej Polski; granice: GUGiK (PRG, współczesne)",baseSrc:""});
    }));
    subDur(maps.length*5900);
  }};

  const ORDER = [S.gmina, S.wyroznia, S.zdjecia, S.fakty, S.skrot, S.ludzie, S.pokolenia, S.dojazdy, S.struktura, S.drogi, S.tram, S.inwest, S.uslugi, S.przyroda, S.historia, S.archiwum, S.energia, S.oze, S.ciekawe, S.enklawy, S.zagrozenia, S.final];

  /* ---------- otwieranie: wczytanie wszystkiego przed startem ---------- */
  /* Rozdział bez danych znika z paska (przy liczeniu w tle); bieżący zostaje na swoim miejscu. */
  let prepOf = null, tilesP = null, sid = 0; // sid: numer otwarcia prezentacji (token zmienia się przy każdym rozdziale)
  function prune() { if (!ui || !scenes.length) return; const curS = scenes[cur]; scenes = scenes.filter(s => s === curS || s.d !== false); cur = Math.max(0, scenes.indexOf(curS)); bars(); barFill();
    if (curS && !subs.length) ui.q(".pz-n").textContent = `${cur + 1}/${scenes.length}`; }
  async function open() {
    const k = window.PLOTS_GMINY?.current(); if (!k) { app.toast?.("Najpierw wybierz gminę"); return; }
    if (document.body.classList.contains("pz-open")) close(true);
    window.Struktura?.isOpen?.() && window.Struktura.close(true);
    window.StatsMap?.isOpen?.() && window.StatsMap.close();
    if (window.Dashboard?.isOpen?.()) await window.Dashboard.close();
    window.DistanceModule?.isOpen?.() && window.DistanceModule.close();
    saved = [...document.querySelectorAll("#layerPanel .layer-entry input[type=checkbox]:checked")].map(i => i.id).filter(id => id && id !== "lyrAdr" && id !== "lyrAnim");
    document.getElementById("layersOff")?.click(); app.closeLayers?.();
    document.body.classList.add("pz-open"); map.resize(); window.UIHistory?.open("prezentacja", () => close(true));
    calm = calmNow(); paused = false; held = false; ended = false; scenes = []; cur = -1; const my = ++token, ss = ++sid;
    shell(); G = null; keepAwake();
    const all = await window.PLOTS_GMINY.all?.(), g = all?.find(x => x.k === k);
    await window.MunicipalityContext?.ready?.().catch?.(() => {});
    const shp = window.MunicipalityContext?.shape?.(k);
    if (my !== token) return;
    if (!g || !shp?.polygons?.length) { plate("warning", BLUE, "Prezentacja", "Nie udało się wczytać granic gminy", ""); return; }
    const b = shp.bbox, reg = (window.PLOTS_GMINY.report?.region?.(g) || "").split(" · ");
    G = { k, n: g.n, g, all, polys: shp.polygons, bbox: b, center: [g.lon ?? (b[0] + b[2]) / 2, g.lat ?? (b[1] + b[3]) / 2], diag: km([b[0], b[1]], [b[2], b[3]]) * 1000,
      woj: reg.find(x => !x.startsWith("powiat")) || "", pow: (reg.find(x => x.startsWith("powiat")) || "").replace(/^powiat\s+/, "") };
    // miasto na prawach powiatu ma powiat nazwany od siebie (wielka litera), zwykły powiat ma nazwę przymiotnikową
    if (/^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(G.pow)) { G.mnpp = true; G.pow = ""; }
    G.powMsc = /[iy]$/.test(G.pow) ? G.pow + "m" : G.pow;
    G.region = [G.mnpp ? "miasto na prawach powiatu" : G.pow && "powiat " + G.pow, G.woj && "województwo " + G.woj].filter(Boolean).join(" · ");
    // duża gmina (od 50 tys. mieszkańców): lżejsze rysowanie, mniej przybliżeń; dane Struktury pobierane od razu, równolegle z kaflami
    G.big = (+g.ludnosc || 0) >= 50000; stP = null; strukt();
    const idBox = ui.top.querySelector(".pz-id"); idBox.innerHTML = (window.MunicipalityCrests?.render({ k, n: g.n }) || "") + `<b class="pz-gn">${esc(g.n)}<small>${esc(G.mnpp ? "miasto na prawach powiatu" : g.typ || "gmina")}</small></b>`;
    G.nb = neighbours(k).map(id => ({ id, row: all.find(x => x.k === id), shp: window.MunicipalityContext.shape(id) })).filter(x => x.row && x.shp).map(x => ({ id: x.id, n: x.row.n, c: [x.row.lon, x.row.lat], polys: x.shp.polygons }));
    // dane wspólne rozdziałów pobierane w tle; pierwszy rozdział na nie nie czeka
    D = {}; const Dp = Promise.all(["data/ciekawostki.json", `data/dziedzictwo/${k.slice(0, 2)}.json`, "data/zabory.json",
      "data/granice/bud_rekordy.geojson", "data/granice/daleko.geojson", "data/granice/pomniki_przyrody.geojson", `data/miejscowosci/${k.slice(0, 2)}.json`].map(cached))
      .then(([fun, dz, zabory, bud, daleko, pomniki, msc]) => { if (ss === sid) D = { fun, dz, zabory, bud, daleko, pomniki, msc }; });
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    // maska świata poza gminą, jasna zasłona podkładu w gminie (pod napisami), sąsiedzi, miejscowości i granica rysowana od zera
    // warstwy aplikacji z granicami sąsiadów, punktami i trasami chowane na czas prezentacji (prześwitywały przy jaśniejszej masce)
    hid = map.getStyle().layers.filter(l => /^(municipal-|near-poi|poi-all|address-direction|urz-link|adr-|distance-building)/.test(l.id) && map.getLayoutProperty(l.id, "visibility") !== "none").map(l => l.id);
    hid.forEach(id => map.setLayoutProperty(id, "visibility", "none"));
    const world = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]], gm = { type: "MultiPolygon", coordinates: G.polys };
    const firstSym = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    addSrc("pz-mask", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [world, ...G.polys.map(p => p[0])] } } }, "global");
    addSrc("pz-in", { type: "geojson", data: { type: "Feature", properties: {}, geometry: gm } }, "global");
    addSrc("pz-line", { type: "geojson", lineMetrics: true, data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: G.polys.flat() } } }, "global");
    addSrc("pz-nb", { type: "geojson", data: fc(G.nb.map(x => ({ type: "Feature", properties: { n: x.n }, geometry: { type: "MultiPolygon", coordinates: x.polys } }))) }, "global");
    addSrc("pz-nb-p", { type: "geojson", data: fc(G.nb.filter(x => x.c[0] != null).map(x => ({ type: "Feature", properties: { n: x.n }, geometry: { type: "Point", coordinates: x.c } }))) }, "global");
    addLyr({ id: "pz-veil", type: "fill", source: "pz-in", paint: { "fill-color": "#ffffff", "fill-opacity": .38, "fill-opacity-transition": { duration: 600 } } }, firstSym, "global");
    addLyr({ id: "pz-mask", type: "fill", source: "pz-mask", paint: { "fill-color": "#eceef2", "fill-opacity": 0, "fill-opacity-transition": { duration: calm ? 0 : 900 } } }, null, "global");
    addLyr({ id: "pz-nb", type: "line", source: "pz-nb", paint: { "line-color": "#868e96", "line-width": 1.3, "line-dasharray": [3, 2], "line-opacity": 0, "line-opacity-transition": { duration: 600 } } }, null, "global");
    addLyr({ id: "pz-nb-t", type: "symbol", source: "pz-nb-p", layout: { "text-field": ["upcase", ["get", "n"]], "text-font": ["Barlow Semi Condensed SemiBold"], "text-size": 11.5, "text-letter-spacing": .12, "text-max-width": 8 },
      paint: { "text-color": "#868e96", "text-halo-color": "rgba(255,255,255,.9)", "text-halo-width": 1.5, "text-opacity": 0, "text-opacity-transition": { duration: 600 } } }, null, "global");
    addSrc("pz-place", { type: "geojson", data: fc([]) }, "global");
    Dp.then(() => { if (ss !== sid) return; const places = (D.msc?.m || []).filter(r => inside([r[1], r[2]]));
      map.getSource("pz-place")?.setData(fc(places.map(r => ({ type: "Feature", geometry: { type: "Point", coordinates: [r[1], r[2]] }, properties: { n: r[0], t: r[3], o: r[3] ?? 9 } })))); });
    addLyr({ id: "pz-place", type: "symbol", source: "pz-place",
      layout: { "text-field": ["get", "n"], "text-font": ["Barlow Semi Condensed Medium"], "text-size": ["match", ["get", "t"], 0, 14, 1, 12.5, 11.5], "text-max-width": 11, "text-padding": 3, "symbol-sort-key": ["get", "o"] },
      paint: { "text-color": ["match", ["get", "t"], 2, "#495057", "#212529"], "text-halo-color": "rgba(255,255,255,.95)", "text-halo-width": 1.6, "text-opacity": 0, "text-opacity-transition": { duration: 600 } } }, null, "global");
    addLyr({ id: "pz-line-glow", type: "line", source: "pz-line", layout: { "line-join": "round" }, paint: { "line-color": "#4dabf7", "line-width": 12, "line-blur": 8, "line-opacity": .22 } }, "pz-nb", "global");
    addLyr({ id: "pz-line-halo", type: "line", source: "pz-line", layout: { "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 6, "line-opacity": .85 } }, "pz-nb", "global");
    addLyr({ id: "pz-line", type: "line", source: "pz-line", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-width": 3, "line-gradient": ["step", ["line-progress"], BLUE, .0001, "rgba(28,126,214,0)"] } }, "pz-nb", "global");
    // kafle spisu, energii, OZE i rastry zagrożeń wczytują się teraz, w widoku całej gminy
    addSrc("pz-spis", { type: "vector", tiles: [BASE + "/tiles/spis/{z}/{x}/{y}.pbf"], minzoom: 8, maxzoom: 14, attribution: "GUS, NSP 2021" }, "global");
    addSrc("pz-en", { type: "vector", tiles: [BASE + "/tiles/energia/{z}/{x}/{y}.pbf"], minzoom: 5, maxzoom: 14, attribution: "URE, GDOŚ, KOWR, © OpenStreetMap" }, "global");
    addSrc("pz-oze", { type: "vector", tiles: [BASE + "/tiles/oze/{z}/{x}/{y}.pbf"], minzoom: 7, maxzoom: 14, attribution: "GUGiK (BDOT10k)" }, "global");
    addLyr({ id: "pz-pre-spis", type: "fill", source: "pz-spis", "source-layer": "spis", paint: { "fill-opacity": 0 } }, "pz-mask", "global");
    addLyr({ id: "pz-pre-en", type: "line", source: "pz-en", "source-layer": "wn", paint: { "line-opacity": 0 } }, "pz-mask", "global");
    addLyr({ id: "pz-pre-oze", type: "circle", source: "pz-oze", "source-layer": "odb", paint: { "circle-opacity": 0, "circle-stroke-opacity": 0 } }, "pz-mask", "global");
    RAST = rasterDefs();
    for (const l of RAST) { addSrc("pz-z-" + l.id, { type: "raster", tiles: l.tiles, tileSize: l.size, ...(l.maxzoom ? { maxzoom: l.maxzoom } : {}), ...(l.minzoom ? { minzoom: l.minzoom } : {}), attribution: l.src }, "global");
      addLyr({ id: "pz-z-" + l.id, type: "raster", source: "pz-z-" + l.id, paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: calm ? 0 : 700 }, "raster-fade-duration": 0 } }, "pz-mask", "global"); }
    for (const id of ["pz-mask", "pz-in", "pz-line", "pz-nb", "pz-nb-p", "pz-place", "pz-spis", "pz-en", "pz-oze"]) app.registerOverlaySource?.(id);
    map.jumpTo(camFor(gBounds()));
    await wstep(); if (ss !== sid || !ui) return; ui.top.classList.remove("pz-w");
    // Start bez ekranu wczytywania: pierwszy rozdział rusza od razu, dane kolejnych liczą się w tle (po 4 naraz, w kolejności rozdziałów).
    // Rozdziały liczone z kafli (NEEDS) czekają, aż kamera dojdzie do widoku całej gminy i kafle się wczytają; rastry zagrożeń
    // wczytują się w tle (rozdział Zagrożenia sam na nie czeka). Rozdział bez danych znika z paska.
    const atFit = sleep(calm ? 4200 : 7200);
    const ready = Object.fromEntries(["pz-spis", "pz-en", "pz-oze", "openmaptiles"].map(s => [s, atFit.then(() => idle(s, 6000, false))]));
    const NEEDS = { ludzie: ["pz-spis"], energia: ["pz-en"], oze: ["pz-en", "pz-oze"], drogi: ["openmaptiles"] };
    const prep1 = async s => { let d = false;
      try { await Dp; await Promise.all((NEEDS[s.key] || []).map(k => ready[k])); if (ss !== sid) return; d = await Promise.race([s.prep(), sleep(8000).then(() => (console.warn("Prezentacja: za długo", s.key), false))]); }
      catch (e) { console.warn("Prezentacja:", s.key, e); }
      if (ss !== sid) return; s.d = d || false; if (!s.d) prune(); };
    ORDER.forEach(s => { s.d = undefined; s.p = null; }); S.gmina.d = true;
    prepOf = s => s.p || (s.p = prep1(s));
    tilesP = atFit.then(() => Promise.all(Object.keys(NEEDS).map(k => S[k] && prepOf(S[k]))));
    const queue = ORDER.filter(s => s !== S.gmina); let qi = 0;
    const worker = async () => { while (qi < queue.length && ss === sid) await prepOf(queue[qi++]); };
    scenes = [...ORDER];
    bars(); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop);
    for (let w = 0; w < 4; w++) worker();
    go(0, 1);
  }
  /* Link otwierający od razu prezentację tej gminy (?gmina=TERYT&pz=1). */
  function share() { if (!G) return; const u = new URL(location.pathname, location.origin); u.searchParams.set("gmina", G.k); u.searchParams.set("pz", "1"); const url = u.href;
    if (navigator.share && app.isMobile()) { navigator.share({ title: `${G.n}: prezentacja gminy`, url }).catch(() => {}); return; }
    (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => app.toast?.("Skopiowano link do prezentacji gminy " + G.n), () => window.prompt("Link do prezentacji:", url)); }
  /* Ekran telefonu nie gaśnie w czasie prezentacji (Screen Wake Lock); po powrocie do karty blokada wraca. */
  let wake = null;
  async function keepAwake() { try { if (!wake && navigator.wakeLock && document.visibilityState === "visible" && document.body.classList.contains("pz-open")) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch { /* przeglądarka nie pozwala */ } }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });
  function close(silent) {
    if (!document.body.classList.contains("pz-open")) return;
    try { wake?.release(); } catch { /* już zwolniona */ } wake = null; stP = null; clearInterval(endTimer); sid++;
    ++token; cancelAnimationFrame(raf); steps = [];
    clear("scene"); clear("global");
    hid.splice(0).forEach(id => map.getLayer(id) && map.setLayoutProperty(id, "visibility", "visible"));
    document.body.classList.remove("pz-open"); map.resize();
    const r = ui?.root; ui?.card.classList.remove("in"); ui?.intro.classList.remove("on"); r?.filter(e => e.matches(".pz-wst,.pz-dal")).forEach(e => e.remove()); ui = null; setTimeout(() => r?.forEach(e => e.remove()), 500);
    map.stop(); map.easeTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: calm ? 0 : 900 });
    for (const id of saved) { const i = document.getElementById(id); if (i && !i.checked) { i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); } }
    saved = []; G = null; D = {}; prepOf = null; tilesP = null; ORDER.forEach(s => { s.d = null; s.p = null; }); if (!silent) window.UIHistory?.dismiss?.("prezentacja");
    try { const u = new URL(location.href); if (u.searchParams.has("pz")) { u.searchParams.delete("pz"); history.replaceState(history.state, "", u); } } catch { /* bez zmiany adresu */ }
  }
  // wejście także z przełącznika trybów (obok Mapy, Polski i Wykresów)
  const addSw = () => { const sw = document.querySelector(".mode-switch"); if (sw && !sw.querySelector("[data-open-prezentacja]")) sw.insertAdjacentHTML("beforeend", `<button type="button" data-open-prezentacja>${ic("play")}<span>Prezentacja</span></button>`); };
  addSw(); setTimeout(addSw, 1500);
  document.addEventListener("click", e => { if (e.target.closest("[data-open-prezentacja]")) open(); else if (e.target.closest(".mode-switch [data-mode-go]") && document.body.classList.contains("pz-open")) close(); });
  addEventListener("keydown", e => { if (!document.body.classList.contains("pz-open") || !scenes.length) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") nav(1); else if (e.key === "ArrowLeft") nav(-1); else if (e.key === " ") { e.preventDefault(); if (ended) restart(); else setPaused(!paused); } });
  window.PlotsState?.on(({ changed, state }) => { if (changed.includes("tryb") && state.tryb !== "mapa") close(); });
  document.addEventListener("stats:open", () => close());
  // ?pz=1 w adresie: prezentacja startuje sama, gdy gmina z ?gmina= jest wybrana i mapa gotowa
  if (new URLSearchParams(location.search).has("pz")) { const want = new URLSearchParams(location.search).get("gmina"), t0 = Date.now();
    const tryOpen = () => { const k = window.PLOTS_GMINY?.current?.(); if (k && (!want || k === want) && map.loaded() && window.MunicipalityContext) setTimeout(open, 600); else if (Date.now() - t0 < 30000) setTimeout(tryOpen, 400); };
    tryOpen(); }
  window.Prezentacja = { open, close, isOpen: () => document.body.classList.contains("pz-open"), go: i => go(i, 1), goKey: k => { const i = scenes.findIndex(s => s.key === k); if (i >= 0) go(i, 1); return i; }, pause: v => setPaused(v), seek: ms => { t = Math.max(t, ms); },
    state: () => ({ cur, t, dur, scene: scenes[cur]?.key, loading, ended, scenes: scenes.map(s => s.key) }) };
})();
