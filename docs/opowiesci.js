/* Opowieści o Polsce: osobna zakładka z galerią. Krótkie historie z danych (wzór: Our World in Data, The Pudding) i rekordy dla zabawy.
   Rodzaje: „groups” (kartogram wskaźnika i mediany dla grup gmin: dawne zabory, wielkość gminy, odległość od dużego miasta, gminy nadmorskie),
   „wiz” (gotowe zbiory z opowiesci-nowe.js: pola przy dawnej granicy, miasta, kolej, nazwy, nazwiska, dojazdy, prognoza), „rec” (rekordy na mapie)
   i „top” (gmina z najwyższą albo najniższą wartością i pierwsza piątka), podzielone na krótkie tematy.
   Wejście z zakładki „Opowieści” (data-mode-go="opowiesci"), po zamknięciu opowieści powrót do galerii.
   Kolory grup z palety Okabe-Ito (czytelne przy daltonizmie). Sterowanie: Dalej/Wstecz, strzałki, Esc.
   Linki: ?tryb=opowiesci (galeria), ?opowiesc=zabory&krok=3, &graj=1 (kroki zmieniają się same); dawne &kino=1 otwiera ten sam widok */
(function () {
  "use strict";
  const app = window.PLOTS; if (!app) return;
  const map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "";
  const pl = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
  const nf = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString("pl-PL", { minimumFractionDigits: 0, maximumFractionDigits: d }) : "–";
  const calm = () => !(window.Motion?.on?.() ?? true);
  const css = document.createElement("style");
  css.textContent = `
body.op-open #panel,body.op-open .side-mods,body.op-open #layerPanel,body.op-open #layersFab,body.op-open .fabs,body.op-open #collapse,body.op-open #search,body.op-open .mode-switch,body.op-open #statsPanel,
body.op-open .maplibregl-ctrl-top-right,body.op-open .urz-pin,body.op-open .urz-panel,body.op-open .ext-chip,body.op-open .bm-toggle,body.op-open .distance-fab,body.op-open .maplibregl-marker:not(.op-fm,.dn-jezdzi),body.op-open .maplibregl-popup{display:none!important}
:root{--op-w:460px}.op-card{box-sizing:border-box;position:fixed;z-index:60;left:16px;bottom:var(--op-dol);width:calc(var(--op-w)/var(--op-zoom,1));max-height:calc((100dvh - 92px - var(--op-top))/var(--op-zoom,1));display:flex;flex-direction:column;overflow:hidden;background:#fff;border-radius:20px;box-shadow:0 14px 44px rgba(16,24,40,.24),0 0 0 1px rgba(16,24,40,.05);font:15px/1.5 var(--ui,system-ui,sans-serif);color:#1c1c1e}.op-card.op-zkadr{height:calc(min(100dvh - 92px - var(--op-top),900px)/var(--op-zoom,1))}
.op-sc{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;padding:14px 22px 14px;scrollbar-width:thin;scrollbar-color:#cfd4da transparent}.op-sc.op-dlugi{mask-image:linear-gradient(#000 calc(100% - 58px),#0002)}.op-sc>*{flex:none;min-width:0}.op-sc>:is(.op-zoom3d,.op-retry){align-self:flex-start}.op-sc>.op-src{order:2}.op-sc>.op-data{order:3}.op-sc>.op-oc{order:4}@media (max-width:767px){.op-sc{scrollbar-width:none}}
.op-k{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;letter-spacing:.02em;color:var(--op-c,#495057);text-transform:uppercase}
.op-k .ic{width:18px;height:18px}.op-k span{flex:1}.op-card .op-k{position:relative;min-height:24px;padding-right:96px}.op-card .op-k .as-lektor{position:absolute;right:0;top:-7px;min-height:34px;padding-block:2px}
.op-card h2{margin:5px 0 9px;font-size:clamp(23px,1.85vw,32px);line-height:1.15;letter-spacing:-.02em;text-wrap:balance}.op-card h2:focus{outline:none}
.op-fk{font-style:normal;font-size:10.5px;line-height:1.3;color:#6b7280}.op-foto{margin:2px 0 12px}.op-foto img{cursor:zoom-in;display:block;width:100%;height:210px;object-fit:contain;border-radius:12px;background:#eceef2}.op-foto figcaption{margin-top:4px;font-size:11.5px;color:#6b7280}.op-card .op-foto.op-f2{float:none;width:auto;margin:10px 0 4px}.op-card .op-foto.op-f2 img{height:auto;max-height:240px;aspect-ratio:auto;object-fit:contain;background:#f4f1ea}.op-foto a{color:inherit}
.op-t{margin:0 0 13px;color:#2b3036;font-size:clamp(16px,1.12vw,19px);line-height:1.58;text-wrap:pretty}.op-t b{color:#1c1c1e}
.op-ch{margin:4px 0 12px}.op-ch h3{margin:0 0 8px;font-size:13px;color:#636366;font-weight:600}
.op-r{display:grid;grid-template-columns:118px 1fr 62px;gap:8px;align-items:center;font-size:13px;margin:5px 0}
.op-r span{line-height:1.2}.op-r i{position:relative;display:block;height:16px;background:#f1f3f5;border-radius:4px}
.op-r i u{position:absolute;top:0;bottom:0;border-radius:4px;transition:left .6s cubic-bezier(.2,.9,.3,1),width .6s cubic-bezier(.2,.9,.3,1)}
.op-r i s{position:absolute;top:-3px;bottom:-3px;border-left:1.5px solid #868e96}
.op-r b{text-align:right;font-variant-numeric:tabular-nums}
.op-me{display:flex;gap:8px;align-items:center;margin:10px 0 0;padding:8px 10px;background:#f8f9fa;border-radius:10px;font-size:13px}.op-me .ic{width:18px;height:18px;flex:none}
.op-leg{display:flex;height:10px;border-radius:5px;overflow:hidden;margin:6px 0 2px}.op-leg i{flex:1}
.op-legt{display:flex;justify-content:space-between;font-size:11.5px;color:#636366}
.op-src{font-size:11.5px;color:#636366;margin:10px 0 0}
.op-top{list-style:none;margin:6px 0 10px;padding:0;counter-reset:t}
.op-top li{display:flex;gap:8px;align-items:baseline;padding:6px 8px;border-radius:10px;font-size:13.5px;counter-increment:t}.op-top li:before{content:counter(t) ".";font-weight:700;color:#868e96;min-width:20px}
.op-top li:first-child{background:#f1f3f5;font-weight:600}.op-top li span{flex:1}.op-top li small{color:#868e96;font-weight:400}.op-top li b{font-variant-numeric:tabular-nums}
.op-rz{display:flex;align-items:center;gap:12px;width:100%;margin:14px 0 4px;padding:10px 14px;border:1px solid #dee2e6;border-radius:14px;background:#fff;color:#1c1c1e;font:inherit;text-align:left;cursor:pointer}.op-rz:hover{border-color:var(--op-c,#495057)}.op-rz span{flex:1;min-width:0}.op-rz b,.op-rz small{display:block}.op-rz small{color:#5c636a}.op-rz .ic{width:20px;height:20px;flex:none;color:var(--op-c,#495057)}
.op-nav{flex:none;display:flex;align-items:center;gap:8px;padding:9px 16px 14px;background:#fff}.op-mjs:empty+.op-nav{border-top:1px solid #edf0f2}
.op-nav button{border:0;border-radius:13px;min-height:46px;padding:0 15px;font:600 14px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer;display:flex;gap:7px;align-items:center;background:#f0f3f4;color:#1c1c1e}.op-nav .ic{width:18px;height:18px;flex:none}.op-nav button:disabled{opacity:.35;cursor:default}
.op-nav .op-prev{width:46px;padding:0;justify-content:center;font-size:0}.op-nav .op-gra[aria-pressed=true]{background:#e5eef0;color:#306078}.op-nav .op-gra{min-width:60px;font-variant-numeric:tabular-nums;gap:4px}.op-nav .op-gra .op-sek{display:inline-block!important;min-width:2.3em;text-align:center;font-size:12px;white-space:nowrap}
.op-nav .op-next{flex:1;min-width:0;padding:5px 14px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;text-align:left;background:var(--op-c,#1c1c1e);color:#fff}.op-nd{grid-column:1;font-size:11.5px;opacity:.86}.op-nt{grid-column:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14.5px}.op-next .ic{grid-area:1/2/3/3;align-self:center}.op-uch,.op-nav :is(.op-mapa,.op-tam),.op-palec{display:none}
.op-wyj{pointer-events:auto;display:flex;align-items:center;gap:7px;min-height:44px;padding:0 17px 0 13px;border:0;border-radius:999px;background:#fff;color:#1c1c1e;box-shadow:0 4px 16px rgba(16,24,40,.2);font:600 14px var(--ui,system-ui,sans-serif);cursor:pointer}.op-wyj{white-space:nowrap}.op-wyj .ic{width:17px;height:17px}.op-wyj:hover{background:#f1f3f5}.op-wyj:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
.op-wie{position:relative;z-index:2;flex:none;height:0}.op-wie button{position:absolute;left:50%;bottom:7px;transform:translateX(-50%);display:flex;align-items:center;gap:5px;min-height:34px;padding:0 13px 0 15px;border:0;border-radius:999px;background:#fff;color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000);box-shadow:0 2px 12px rgba(16,24,40,.24);font:600 12.5px var(--ui,system-ui,sans-serif);white-space:nowrap;pointer-events:none;transition:opacity .2s}.op-wie button .ic{width:15px;height:15px;transform:rotate(90deg);animation:op-kiwa 1.7s ease-in-out infinite}.op-wie.nie button{opacity:0;pointer-events:none;visibility:hidden}@keyframes op-kiwa{50%{transform:translateY(3px) rotate(90deg)}}
.op-card .op-foto svg text{font-family:"Barlow Semi Condensed",var(--ui,system-ui,sans-serif)}
.op-tip{position:fixed;z-index:62;pointer-events:none;background:#1c1c1e;color:#fff;font:600 14px/1.3 "Barlow Semi Condensed",var(--ui,system-ui,sans-serif);padding:6px 9px;border-radius:8px;white-space:nowrap}
.op-card :focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
.op-pk{position:fixed;z-index:6;left:calc(var(--op-w) + 32px);bottom:34px;display:flex;gap:4px;max-width:calc(100vw - var(--op-w) - 50px);padding:5px;flex-wrap:wrap;border-radius:16px;background:rgba(255,255,255,.96);box-shadow:0 4px 18px rgba(20,30,60,.22)}.op-pk[hidden]{display:none}.op-pk>b{flex:none;align-self:center;padding:0 4px 0 9px;font:600 12px/1.2 var(--ui,system-ui,sans-serif);color:#5f636c}
.op-pk button{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 12px 4px 4px;border:0;border-radius:12px;background:none;color:#495057;font:600 13px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer;white-space:nowrap}
.op-pk i{flex:none;display:grid;place-items:center;width:40px;height:36px;border-radius:9px;overflow:hidden;background:#e9edf0;color:#306078}.op-pk img{width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .25s}.op-pk img[src]{opacity:1}.op-pk i .ic{width:20px;height:20px}
.op-pk button[aria-pressed=true]{color:#fff;background:var(--op-c,#1c1c1e)}.op-pk button:focus-visible{outline:3px solid #1c7ed6;outline-offset:-1px}
.op-pk-head{display:none}
@media(max-width:767px){
  .op-pk[data-compact="1"]:not([data-open="1"]){display:none!important}
  .op-pk[data-compact="1"][data-open="1"]:not([hidden]){display:flex;position:fixed;z-index:65;left:auto;right:calc(10px + env(safe-area-inset-right,0px));top:calc(164px + env(safe-area-inset-top,0px));bottom:auto;width:min(264px,calc(100vw - 20px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));max-width:none;max-height:calc(100dvh - 180px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow:auto;overscroll-behavior:contain;flex-direction:column;flex-wrap:nowrap;gap:3px;padding:7px;border-radius:16px;box-shadow:0 7px 30px rgba(20,30,60,.26);transition:none;background:#fff}
  body.op-open:has(.op-card[data-w="duza"]) .op-pk[data-compact="1"][data-open="1"]{top:calc(132px + env(safe-area-inset-top,0px));max-height:calc(100dvh - 146px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))}
  .op-pk[data-compact="1"] .op-pk-head{display:flex;align-items:center;justify-content:space-between;padding:1px 5px 3px 9px;border-bottom:1px solid #E8ECEE;color:#254B5D;font:700 13px var(--ui,system-ui,sans-serif)}
  .op-pk[data-compact="1"] .op-pk-head button{display:grid;place-items:center;width:44px;min-height:44px;padding:0;background:#f1f3f5;border-radius:12px;font-size:23px;line-height:1}
  .op-pk[data-compact="1"][data-open="1"]>button{width:100%;min-height:46px;padding:3px 9px 3px 4px;gap:9px;white-space:normal;text-align:left;font-size:14px}
  .op-pk[data-compact="1"][data-open="1"]>button>i{display:grid;width:38px;height:38px}
  .op-pk[data-compact="1"]>button[aria-pressed=true]::after{content:"✓";font-weight:800;margin-left:auto}
}
@media(max-width:767px) and (max-height:520px){
  .op-pk[data-compact="1"][data-open="1"]:not([hidden]){top:calc(132px + env(safe-area-inset-top,0px));max-height:calc(100dvh - 146px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))}
}
.op-wy{display:grid;gap:4px;margin:0 0 12px}.op-wy button{position:relative;display:flex;align-items:center;gap:10px;min-height:42px;padding:7px 12px;border:0;border-radius:11px;background:#f4f5f7;color:#1c1c1e;font:600 14px/1.2 var(--ui,system-ui,sans-serif);text-align:left;cursor:pointer;overflow:hidden;transition:background .15s}
.op-wy button:hover{background:#eaecef}.op-wy u{position:absolute;inset:auto auto 0 0;height:3px;background:var(--w)}.op-wy i{flex:none;width:14px;height:14px;border-radius:5px;background:var(--w);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}.op-wy span{flex:1}.op-wy b{font-weight:700;font-variant-numeric:tabular-nums}
.op-wy button[aria-pressed=true]{background:color-mix(in srgb,var(--w) 20%,#fff);box-shadow:inset 0 0 0 2px var(--w)}.op-wy button:focus-visible{outline:3px solid #1c7ed6;outline-offset:1px}
.op-seg{display:flex;gap:3px;margin:0 0 12px;padding:3px;border-radius:12px;background:#f1f3f5}.op-seg button{flex:1;border:0;background:none;border-radius:9px;padding:9px 6px;min-height:38px;font:600 13.5px/1.1 var(--ui,system-ui,sans-serif);color:#495057;cursor:pointer}
.op-seg button[aria-pressed=true]{background:#fff;color:#1c1c1e;box-shadow:0 1px 5px rgba(0,0,0,.14)}
.op-lg{display:flex;flex-wrap:wrap;gap:5px 14px;margin:0 0 10px;padding:0;list-style:none;font-size:12.5px;line-height:1.3;color:#48484a}.op-lg li{display:flex;align-items:center;gap:6px}.op-lg i{width:12px;height:12px;border-radius:4px;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.op-lg.op-lgk{gap:6px}.op-lgk>li:not(:has(button)){padding:0 6px}.op-lg button{display:flex;align-items:center;gap:7px;min-height:36px;padding:5px 11px 5px 9px;border:0;border-radius:999px;background:#f1f3f5;color:#1c1c1e;font:600 13px/1.2 var(--ui,system-ui,sans-serif);text-align:left;cursor:pointer;transition:background .15s}.op-lg button:hover{background:#e6e9ed}.op-lg button small{font-size:12px;font-weight:600;color:#5f636c;font-variant-numeric:tabular-nums}@media(pointer:coarse){.op-lg button{min-height:42px}}
.op-pod{margin:-6px 0 10px}
/* galeria */
.op-menu{position:fixed;inset:0;z-index:7;overflow:auto;background:#f6f6f9;font:15px/1.45 var(--ui,var(--ui,system-ui,sans-serif));color:#1c1c1e;padding:76px max(28px,calc((100vw - 1240px)/2)) 60px;scrollbar-gutter:stable}
.op-menu[hidden]{display:none}body.op-menu-on :is(.side-mods,#layersFab,.fabs,.ext-chip,.urz-pin,.urz-panel,.bm-toggle,.distance-fab){visibility:hidden}
.op-menu h1{margin:0;font-size:32px;line-height:1.15;letter-spacing:-.02em}.op-menu h1+p{margin:6px 0 22px;color:#5f636c}
.op-menu h2{margin:34px 0 12px;font-size:20px;letter-spacing:-.01em}.op-menu h2 small{margin-left:8px;font-size:13.5px;font-weight:500;color:#6b7078;letter-spacing:0}
.op-dz{display:flex;flex-wrap:wrap;gap:8px;margin:0 -4px;padding:4px}.op-dz::-webkit-scrollbar{display:none}.op-dz button{flex:none;min-height:40px;padding:8px 15px;border:0;border-radius:999px;background:#eef2f4;color:#254B5D;font:600 14px/1.2 inherit;font-family:inherit;cursor:pointer;transition:background .15s}.op-dz button:hover{background:#dfe7eb}.op-dz button:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}.op-dz small{margin-left:3px;font-size:12px;font-weight:500;color:#5c7480}.op-menu h2{scroll-margin-top:14px}.op-menu [hidden]{display:none!important}
.op-sort{display:flex;align-items:center;gap:8px;margin:0 0 16px;font-size:13px;font-weight:600;color:#254B5D}.op-sort select{min-width:0;font:inherit;min-height:44px;max-width:100%;padding:0 30px 0 12px;border:1px solid #dce4e8;border-radius:12px;background:#fff;color:#254B5D}.op-data{display:block;color:#69747a;font-size:11.5px;line-height:1.35;font-weight:500}.op-card .op-data{margin:2px 0 9px}.op-zoom3d{justify-self:start;display:inline-flex;align-items:center;gap:5px;border:1px solid #dce4e8;border-radius:10px;background:#f1f5f6;color:#254B5D;min-height:44px;padding:4px 10px;font:600 12px var(--ui,system-ui,sans-serif);cursor:pointer;margin:0 0 10px}.op-zoom3d .ic{width:16px;height:16px}.op-gora{display:flex;flex-wrap:wrap;gap:10px;max-width:760px;margin:0 0 14px}.op-gora .op-sz{flex:1 1 260px}.op-los.op-ok{background:#e4ebee;color:#254b5d}.op-los.op-ok:hover{background:#d7e2e6}@media (max-width:560px){.op-gora .op-sz{flex-basis:100%}.op-gora .op-los{flex:1;justify-content:center}}.op-menu h1+p{margin-bottom:14px!important}.op-sz{flex:1;min-width:0;display:flex;align-items:center;gap:9px;height:48px;padding:0 14px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #dde3e6;color:#5f636c}.op-sz:focus-within{box-shadow:0 0 0 2.5px #306078}.op-sz .ic{width:20px;height:20px;flex:none}.op-sz input{flex:1;min-width:0;height:100%;border:0;outline:0!important;background:none;font:inherit;font-size:16px;color:#1c1c1e}
.op-los{display:flex;align-items:center;gap:7px;height:48px;padding:0 16px;border:0;border-radius:14px;background:#306078;color:#fff;font:600 15px/1 inherit;font-family:inherit;cursor:pointer}.op-los:hover{background:#254B5D}.op-los .ic{width:19px;height:19px}.op-ile{margin:0 0 6px;font-weight:600;color:#254B5D}.op-ile:empty{display:none}
.op-szuka :is(.op-dz,.op-dalej,.op-roz,.op-k3:not(.op-wynik)){display:none}body:not(.no-anim) .op-menu.op-szuka:not([hidden]) .op-k2{animation:none}.op-tr{display:flex;align-items:center;gap:5px;font-weight:600;color:#254B5D!important}.op-tr .ic{width:14px;height:14px;flex:none}
.op-kontakt{display:flex;align-items:center;gap:12px;width:100%;max-width:620px;margin:22px 0 6px;padding:14px 16px;border:0;border-radius:16px;background:#fff;color:#22343b;font:inherit;text-align:left;cursor:pointer;box-shadow:0 1px 3px rgba(20,30,60,.08)}.op-kontakt:hover{background:#f3f7f8}.op-kontakt svg{width:22px;height:22px;flex:none;color:#306078}.op-kontakt span{flex:1;min-width:0}.op-kontakt b,.op-kontakt small{display:block}.op-kontakt small{font-size:13.5px;color:#55595f}
.op-dalej{display:flex;align-items:center;gap:14px;width:100%;max-width:620px;margin:0 0 16px;padding:0 14px 0 0;border:0;border-radius:16px;overflow:hidden;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:0 1px 3px rgba(20,30,60,.08),0 6px 20px rgba(20,30,60,.05)}.op-dalej img{width:112px;height:84px;flex:none;object-fit:cover}.op-dalej span{flex:1;min-width:0;padding:8px 0}.op-dalej b{display:block;font-size:16.5px;line-height:1.25}.op-dalej small{font-size:12.5px;font-weight:600;color:color-mix(in srgb,var(--oc) 82%,#000)}.op-dalej em{display:block;overflow:hidden;font-style:normal;font-size:13px;color:#5f636c;white-space:nowrap;text-overflow:ellipsis}.op-dalej>.ic{width:20px;height:20px;flex:none;color:#5f636c}
.op-tyt{margin:0 0 20px;border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(20,30,60,.08),0 10px 30px rgba(20,30,60,.09)}.op-szuka .op-tyt:has(>[hidden]){display:none}.op-tg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.op-tg img{display:block;width:100%;height:100%;min-height:0;height:210px;object-fit:contain}.op-tg u{align-self:flex-start;padding:4px 10px;border-radius:999px;background:color-mix(in srgb,var(--oc) 10%,#fff);color:var(--oc);font-size:12.5px;font-weight:700;text-decoration:none}.op-tg>span{display:flex;flex-direction:column;justify-content:center;gap:7px;padding:14px 26px}.op-tg b{font-size:28px;line-height:1.1;letter-spacing:-.02em}.op-tg small{font-size:16.5px;line-height:1.45;color:#4a4f56}.op-tg em{display:flex;align-items:center;gap:8px;align-self:flex-start;margin-top:4px;padding:9px 16px;border-radius:12px;background:var(--oc);color:#fff;font-style:normal;font-weight:600}.op-tg em .ic{width:18px;height:18px}
.op-roz{display:flex;flex-wrap:wrap;gap:7px;margin:4px 0 14px}.op-roz button{min-height:38px;padding:7px 13px;border:0;border-radius:999px;background:color-mix(in srgb,var(--oc,var(--op-c,#306078)) 9%,#fff);color:color-mix(in srgb,var(--oc,var(--op-c,#306078)) 78%,#000);font:600 13.5px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer}.op-roz button:hover{background:color-mix(in srgb,var(--oc,var(--op-c,#306078)) 17%,#fff)}.op-roz [aria-current]{background:var(--oc,var(--op-c,#306078));color:#fff}
.op-spb{display:flex;flex:1;align-items:center;gap:4px;min-width:0;min-height:28px;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer}.op-k .op-spb span{flex:0 1 auto;min-width:0}.op-k .op-spb .ic{width:14px;height:14px;flex:none}
.op-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:18px}
.op-k2{display:flex;flex-direction:column;text-align:left;padding:0;border:0;border-radius:18px;overflow:hidden;background:#fff;color:inherit;font:inherit;cursor:pointer;box-shadow:0 1px 3px rgba(20,30,60,.08),0 6px 20px rgba(20,30,60,.05);transition:transform .22s cubic-bezier(.3,1.4,.5,1),box-shadow .22s}
.op-k2:hover{transform:translateY(-3px);box-shadow:0 2px 6px rgba(20,30,60,.1),0 14px 34px rgba(20,30,60,.13)}.op-k2:active{transform:scale(.98)}.op-menu :focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}:is(.op-menu,.op-card) :is(h1,h2,h3):focus{outline:none!important}
.op-k2>img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;background:color-mix(in srgb,var(--oc) 12%,#fff)}
.op-k2>span{display:flex;flex-direction:column;gap:4px;padding:13px 15px 14px;flex:1}.op-k2 b{font-size:17px;line-height:1.25;letter-spacing:-.01em}.op-k2 small{font-size:13.5px;line-height:1.4;color:#55595f}
.op-k2 em{display:flex;align-items:center;gap:6px;margin-top:auto;padding-top:6px;font-style:normal;font-size:12.5px;font-weight:600;color:color-mix(in srgb,var(--oc) 82%,#000)}.op-k2 em u{flex:1;height:4px;border-radius:2px;background:#eceef2;overflow:hidden;text-decoration:none}.op-k2 em u i{display:block;height:100%;background:var(--oc)}
.op-g3{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.op-k3{display:flex;align-items:center;gap:11px;text-align:left;border:0;border-radius:14px;background:#fff;padding:11px 12px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 1px 3px rgba(20,30,60,.08)}.op-k3:hover{box-shadow:0 0 0 1.5px var(--oc)}
.op-k3>i{width:38px;height:38px;flex:none;border-radius:11px;display:grid;place-items:center;background:color-mix(in srgb,var(--oc) 14%,#fff);color:var(--oc)}.op-k3>i .ic{width:21px;height:21px}.op-k3 b{display:block;font-size:14.5px;line-height:1.2}.op-k3 small{display:block;margin-top:2px;font-size:12.5px;line-height:1.3;color:#5f636c}
body.no-anim :is(.op-k2,.op-k3){transition:none}body:not(.no-anim) .op-menu:not([hidden]) .op-k2{animation:op-in .4s cubic-bezier(.2,.9,.3,1) backwards;animation-delay:calc(var(--i,0)*35ms)}@keyframes op-in{from{opacity:0;transform:translateY(12px)}}
@media (max-width:760px){.op-menu{padding:calc(18px + env(safe-area-inset-top)) 14px 90px}.op-menu h1{font-size:27px}.op-menu h1+p{margin-bottom:14px}.op-menu h2{margin:26px 0 10px;font-size:18px}.op-menu h2 small{display:block;margin:2px 0 0}
  .op-g{grid-template-columns:1fr;gap:10px}.op-k2{flex-direction:row;align-items:stretch}.op-k2>img{width:116px;flex:none;aspect-ratio:auto;height:auto;min-height:116px;align-self:stretch}.op-k2>span{padding:11px 13px}.op-k2 b{font-size:16px}.op-k2 small{font-size:13px}
  .op-tg{grid-template-columns:112px minmax(0,1fr)}.op-tg img{height:100%;min-height:150px}.op-tg>span{padding:12px 14px;gap:5px}.op-tg b{font-size:21px}.op-tg small{font-size:14px;line-height:1.35}.op-tg em{padding:8px 14px}
  .op-k2.duza{flex-direction:column}.op-k2.duza>img{width:100%;aspect-ratio:16/9;min-height:0}.op-g3{grid-template-columns:1fr 1fr}.op-k3{flex-direction:column;align-items:flex-start}
  body.op-menu-on:not(.dash-open) .mode-switch{display:flex}}
/* Opowieść wygląda jak prezentacja gminy i na każdym ekranie działa tak samo: mapa na całej powierzchni, u góry pasek postępu,
   na mapie strzałki, a na karcie zdjęcie, tekst i przyciski. Na komputerze karta stoi z lewej, na telefonie na dole. */
body.op-open{--op-dol:max(16px,env(safe-area-inset-bottom,0px));--op-top:env(safe-area-inset-top,0px);--atlas-top:0px;--atlas-bottom:0px;--st:var(--op-top)}
body.a11y-big{--op-zoom:1.15}
html[data-atlas-portal] body.op-open #map{inset:0}html body.op-open #atlasChrome{display:none}
.op-belka{position:fixed;z-index:61;inset:0 0 auto;display:flex;flex-direction:column;gap:9px;padding:calc(8px + var(--op-top)) max(16px,env(safe-area-inset-right,0px)) 16px max(16px,env(safe-area-inset-left,0px));background:linear-gradient(rgba(255,255,255,.88),rgba(255,255,255,0));pointer-events:none}
.op-pas{display:flex;gap:3px}.op-pas i{flex:1 1 0;height:4px;border-radius:2px;background:rgba(36,56,62,.24);overflow:hidden}.op-pas b{display:block;height:100%;border-radius:2px;background:var(--op-c,#306078)}
.op-gr{display:flex;gap:8px}.op-gr .op-lista{padding:0 17px 0 11px}.op-prz{display:flex;margin-right:auto;border-radius:999px;background:#fff;box-shadow:0 4px 16px rgba(16,24,40,.2);pointer-events:auto}.op-prz button{display:grid;place-items:center;width:46px;min-height:44px;padding:0;border:0;border-radius:999px;background:none;color:#254b5d;cursor:pointer;touch-action:manipulation}.op-prz button:last-child{border-left:1px solid #e3e8eb;border-radius:0 999px 999px 0}.op-prz button:first-child{border-radius:999px 0 0 999px}.op-prz>i{display:none}.op-belka .op-prz button{display:flex;align-items:center;justify-content:center;gap:7px;width:auto;padding:0 15px;font:650 14px var(--ui,system-ui,sans-serif);white-space:nowrap}.op-prz .ic{width:20px;height:20px}.op-prz button:hover{background:#f1f3f5}.op-prz button:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}@media(max-width:900px){.op-belka .op-prz button{width:42px;padding:0;border:0}.op-belka .op-prz button span{display:none}.op-belka .op-prz>i{display:grid;place-items:center;width:58px;font:650 13px/1.15 var(--ui,system-ui,sans-serif);text-align:center;color:#254b5d}.op-gr .op-lista{width:44px;padding:0;justify-content:center;font-size:0;gap:0}.op-gr .op-lista svg{width:21px;height:21px}}.op-gr .op-pelny{width:44px;padding:0;justify-content:center}
.op-str{position:fixed;z-index:44;top:50%;width:52px;height:52px;margin-top:-26px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.95);color:#254b5d;box-shadow:0 4px 16px rgba(16,24,40,.26);cursor:pointer;touch-action:manipulation;transition:transform .15s}.op-str .ic{width:24px;height:24px}.op-str[hidden]{display:none}.op-str:hover{transform:scale(1.07)}.op-str:active{transform:scale(.93)}.op-str:focus-visible{outline:3px solid #1c7ed6;outline-offset:3px}
.op-str.l{left:calc(var(--op-w) + 34px)}.op-str.p{right:max(18px,env(safe-area-inset-right,0px))}
.op-str.puls::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #306078;pointer-events:none;animation:op-puls 1.9s ease-out 4 both}@keyframes op-puls{0%{transform:scale(1);opacity:.75}75%,100%{transform:scale(1.65);opacity:0}}
.op-mjs{flex:none;display:flex;flex-wrap:wrap;gap:7px;padding:9px 16px 0;border-top:1px solid #edf0f2}.op-mjs:empty{display:none}
.op-zas{display:grid;place-items:center;position:absolute;z-index:4;inset:0;background:#495057;opacity:0;pointer-events:none}.op-zas.wraca{transition:opacity .2s}
.op-zas i{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;border:3px solid rgba(255,255,255,.75);color:#fff;transform:rotate(var(--r,0deg)) scale(var(--s,.7));transition:background .16s,border-color .16s}.op-zas .ic{width:30px;height:30px}.op-zas.go i{background:var(--op-c,#1c1c1e);border-color:#fff}
body:not(.no-anim) .op-card{animation:op-karta .45s cubic-bezier(.2,1.05,.3,1) backwards}@keyframes op-karta{from{transform:translateY(46px);opacity:0}}
@media(min-width:1100px){:root{--op-w:clamp(420px,32vw,610px)}}
@media(max-width:1099px){:root{--op-w:clamp(320px,42vw,430px)}.op-str.l{left:calc(var(--op-w) + 28px)}}
/* telefon trzymany pionowo: karta na dole, uchwyt do powiększania i chowania tekstu */
@media(max-width:767px) and (min-height:501px){
  body.op-open{--op-dol:max(8px,env(safe-area-inset-bottom,0px))}
  .op-belka{padding-inline:max(10px,env(safe-area-inset-right,0px))}.op-gr .op-pelny{display:none}.op-prz{margin-inline:auto}
  .op-card{left:8px;right:8px;width:auto;max-height:none;height:var(--op-h,56dvh);border-radius:18px;transition:height .28s cubic-bezier(.2,.9,.3,1)}.op-card.op-zkadr{height:var(--op-h,60dvh)}
  .op-card[data-w="duza"]{height:calc((100dvh - 220px - var(--op-top))/var(--op-zoom,1))}.op-card[data-w="mini"]{height:auto}.op-card[data-w="mini"] :is(.ok-kadr,.op-mjs,.op-wie,.op-sc>:not(.op-k):not(h2):not(.op-zoom3d)){display:none}
  .op-uch{position:relative;z-index:3;display:grid;place-items:center;flex:none;width:100%;height:20px;padding:0;border:0;background:none;cursor:pointer;touch-action:none}.op-uch::before{content:"";width:44px;height:5px;border-radius:3px;background:#ced4da}
  .op-zkadr:not([data-w="mini"]) .op-uch{position:absolute;inset:0 0 auto;height:26px}.op-zkadr:not([data-w="mini"]) .op-uch::before{background:#fff;box-shadow:0 1px 5px rgba(16,24,40,.5)}
  .op-card .op-sc{padding:11px 16px 12px}.op-card h2{margin:3px 0 7px;font-size:20px}.op-card .op-t{margin-bottom:10px;font-size:15px;line-height:1.5}.op-card .op-k{font-size:11px;min-height:22px;padding-right:58px}.op-card .op-k+h2{padding-right:56px}.op-card .op-k .as-lektor{min-height:44px}.op-card .op-k .ic{width:15px;height:15px}
  .op-card:not(.op-zkadr) .op-sc{padding-top:2px}
  .op-sc>.op-mjs{order:1;padding:2px 0 12px;border:0}.op-sc>.op-mjs [data-op-mapa]{display:none}.op-nav{padding:8px 12px 10px;gap:7px;border-top:1px solid #edf0f2}.op-nav .op-prev,.op-nav :is(.op-gra,.op-mapa,.op-tam) span{display:none}.op-nav :is(.op-gra,.op-mapa,.op-tam){display:flex;width:46px;padding:0;justify-content:center}.op-card[data-w="mini"] .op-mapa .ic{transform:rotate(180deg)}
  .op-sc.op-dlugi{mask-image:linear-gradient(#000 calc(100% - 24px),#0002)}.op-wie.ma{height:26px}.op-wie button{bottom:0;min-height:26px;padding:0 10px;background:none;box-shadow:none}
  .op-str{top:calc((100dvh - var(--op-h,56dvh) + 134px + var(--op-top))/2);width:46px;height:46px;margin-top:-23px}.op-str.l{left:10px}.op-str.p{right:10px}body:has(.op-card[data-w="duza"]) .op-str{display:none}html body.op-open:has(.op-card[data-w="duza"]) :is(.plots-podklad-znak[data-kind],.op-czas){display:none!important}
  body.op-open :is(.maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right){bottom:calc(var(--op-h,56dvh) + var(--op-dol) + 4px)}body:has(.op-card[data-w="duza"]) :is(.maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right){display:none}
  @media(max-height:760px){.op-str{top:calc((100dvh - var(--op-h,56dvh) + 152px + var(--op-top))/2)}body.op-open .maplibregl-ctrl-scale{display:none}body.op-open .maplibregl-ctrl-bottom-right{right:56px}}
  .op-ucz .op-palec{display:grid;place-items:center;align-content:end;position:absolute;z-index:3;inset:auto 0 0;height:190px;padding-bottom:14px;background:linear-gradient(transparent,#fff 46%);color:#1c1c1e;text-align:center;font:600 15.5px/1.35 var(--ui,system-ui,sans-serif);animation:op-pal 5.6s ease both;pointer-events:none}.op-palec svg{width:46px;height:46px;color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000);animation:op-reka 1.8s cubic-bezier(.4,0,.2,1) 3 both}.op-palec small{font-weight:400;font-size:13px;color:#5c636a}
  .op-pk{left:8px;right:8px;bottom:calc(var(--op-h,56dvh) + 22px);width:max-content;max-width:calc(100vw - 16px);padding:3px;border-radius:14px;transition:bottom .3s}.op-pk button{min-height:38px;padding:3px 10px 3px 3px;font-size:12.5px;gap:6px}.op-pk:has(button:nth-of-type(7)) button{min-height:34px;padding:3px 10px}.op-pk:has(button:nth-of-type(7)) button>i{display:none}.op-pk i{width:32px;height:32px}
  .op-r{grid-template-columns:96px 1fr 56px;font-size:12.5px}.op-wy{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:9px}.op-wy button{min-height:38px;padding:6px 11px 6px 9px;gap:7px;font-size:13px;border-radius:999px}.op-wy u{display:none}.op-wy span{flex:none}.op-seg{margin-bottom:9px}.op-seg button{min-height:36px;padding:7px 6px;font-size:13px}
}
/* telefon trzymany poziomo i niskie okna: karta z boku, bez zbędnych odstępów */
@media(min-width:768px) and (max-height:500px){.op-pk{bottom:28px;padding:3px;gap:2px}.op-pk button{min-height:40px;min-width:44px;padding:3px;font-size:0;gap:0;justify-content:center}.op-pk button[aria-pressed=true]{font-size:12px;gap:6px;padding-right:9px}.op-pk i{width:38px;height:34px}}
@media(max-height:500px){
  body.op-open{--op-dol:max(8px,env(safe-area-inset-bottom,0px))}:root{--op-w:clamp(300px,44vw,420px)}.op-belka{gap:5px;padding-top:calc(5px + var(--op-top));padding-bottom:6px}.op-gr .op-wyj,.op-prz button{min-height:38px}.op-gr .op-pelny{display:none}
  .op-card{left:max(10px,env(safe-area-inset-left,0px));max-height:calc((100dvh - 62px)/var(--op-zoom,1));border-radius:14px}.op-card.op-zkadr{height:calc((100dvh - 62px)/var(--op-zoom,1))}
  .op-card .op-sc{padding:8px 14px 6px}.op-card h2{margin:2px 0 5px;font-size:18px}.op-card .op-t{font-size:14px;line-height:1.45}.op-mjs,.op-nav .op-prev{display:none}.op-nav{padding:6px 10px 8px}.op-nav button{min-height:40px}.op-nav :is(.op-gra,.op-tam) span{display:none}.op-nav :is(.op-gra,.op-tam){display:flex;width:44px;padding:0;justify-content:center}
  .op-str{width:44px;height:44px;margin-top:-10px}
}
@keyframes op-pal{0%{opacity:0}7%,90%{opacity:1}100%{opacity:0;visibility:hidden}}@keyframes op-reka{0%{transform:translateX(26px);opacity:0}20%{opacity:1}75%{transform:translateX(-26px);opacity:1}100%{transform:translateX(-30px);opacity:0}}
body.no-anim :is(.op-wie .ic,.op-palec svg,.op-str.puls::after){animation:none}body.no-anim :is(.op-card,.op-r i u,.op-str){transition:none}
@media(prefers-reduced-motion:reduce){:is(.op-wie button .ic,.op-ucz .op-palec svg,.op-card,.op-str.puls::after){animation:none!important}}
/* Redakcja: prawdziwe okładki i tematy, bez dekoracyjnych fikcyjnych map. */
.op-editorial{margin:0 0 27px;padding:0;display:grid;gap:12px;color:#173b43}.op-editorial .op-ed-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.op-editorial .op-ed-head h2{margin:0;font-size:22px;letter-spacing:-.035em;color:#173b43}.op-editorial .op-ed-head span{font-size:11px;color:#50666e;font-weight:600;white-space:nowrap}.op-ed-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px}.op-ed-hero,.op-ed-card{background:#fff;text-align:left;font:inherit;color:#173b43;cursor:pointer;border:1px solid #dfe7ea;border-radius:18px;overflow:hidden;box-shadow:0 3px 16px #163c4b0d;min-width:0}.op-ed-hero{position:relative;display:grid;grid-template-columns:1fr;grid-template-rows:auto 1fr;padding:0}.op-ed-hero>img{width:100%;height:auto;aspect-ratio:16/8;object-fit:cover;background:#e4eeef}.op-ed-hero>span{display:flex;flex-direction:column;gap:6px;padding:17px 19px}.op-ed-kicker{color:#2e6474;font-size:11px;font-weight:750;letter-spacing:.08em;text-transform:uppercase}.op-ed-hero b{font-size:25px;line-height:1.12;letter-spacing:-.025em}.op-ed-hero small{font-size:14px;line-height:1.45;color:#455960}.op-ed-hero .op-fk{font-style:normal}.op-ed-stack{display:grid;gap:10px;align-content:stretch}.op-ed-card{display:flex;align-items:center;gap:12px;padding:10px 13px;min-height:88px}.op-ed-card>i{background:#e7f0f2;border-radius:14px;color:#254b5d;width:49px;height:49px;display:grid;place-items:center;flex:none}.op-ed-card>i .ic{width:25px;height:25px}.op-ed-card>span{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.op-ed-card b{font-size:16px;line-height:1.25;color:#254b5d;overflow-wrap:anywhere}.op-ed-card small{font-size:12px;color:#4e626a;line-height:1.35}.op-ed-card>.ic{width:17px;height:17px;flex:none}.op-ed-hero:hover,.op-ed-card:hover{border-color:#7ea4b2;box-shadow:0 6px 24px #163c4b19}.op-ed-date{font-size:10.5px;color:#596c72;line-height:1.35;font-weight:500;display:block}.op-menu.op-szuka .op-editorial{display:none}.op-ile:empty{display:none}.op-loading{font-size:14px;line-height:1.4;color:#51666e;padding:12px 0}.op-retry{border:1px solid #dce4e8;border-radius:10px;background:#e7eff2;color:#254b5d;min-height:44px;padding:9px 14px;font:650 13px var(--ui,system-ui,sans-serif);cursor:pointer}
@media(max-width:760px){.op-ed-layout{grid-template-columns:minmax(0,1fr)}.op-editorial{gap:9px;margin-bottom:22px}.op-editorial .op-ed-head h2{font-size:19px}.op-ed-hero>img{aspect-ratio:16/7}.op-ed-hero>span{padding:12px 14px}.op-ed-hero b{font-size:22px}.op-ed-stack{gap:7px}.op-ed-card{min-height:70px;padding:8px 11px}.op-ed-card>i{width:43px;height:43px}.op-ed-card b{font-size:15px}}
@media(prefers-reduced-motion:reduce){.op-ed-card,.op-ed-hero{transition:none!important}}
.op-przejscie{box-sizing:border-box;position:fixed;inset:0;z-index:2000;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:clamp(20px,5vw,64px) max(20px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));border:0;background:none;color:#25343a;overflow:auto;overscroll-behavior:contain;display:none;font:15px/1.5 var(--ui,system-ui,sans-serif)}
.op-przejscie[open]{display:grid;place-items:center}.op-przejscie::backdrop{background:rgba(245,245,241,.42);animation:op-kon-tlo 1.1s ease both}body:has(.op-przejscie[open]) :is(.op-card,.op-belka,.op-str,.op-pk,.op-pig,.plots-podklad-znak){visibility:hidden!important;opacity:0!important;transition:opacity .6s ease,visibility 0s .6s!important}@keyframes op-kon-tlo{from{opacity:0}}@keyframes op-kon-karta{from{opacity:0;transform:translateY(26px)}}@keyframes op-kon-czesc{from{opacity:0}}.op-przejscie .op-przej-wnetrze{animation:op-kon-karta 1s cubic-bezier(.22,.7,.25,1) .4s both}.op-przejscie .op-nas,.op-przejscie .op-kon-dol{animation:op-kon-czesc .7s ease 1s both}.op-przejscie .op-przej-wnetrze{width:min(560px,100%);margin:auto;border-radius:24px;overflow:hidden;background:#f5f5f1;box-shadow:0 18px 60px rgba(16,24,40,.28)}.op-przejscie .op-kon-f{position:relative;margin:0}.op-przejscie .op-kon-f img{display:block;width:100%;height:clamp(132px,29dvh,270px);object-fit:cover;background:#dfe7ea}.op-przejscie .op-kon-f .op-fk{position:absolute;right:8px;bottom:8px;max-width:calc(100% - 16px);padding:2px 8px;border-radius:8px;background:rgba(255,255,255,.88);color:#25343a;font:500 11px/1.35 var(--ui,system-ui,sans-serif)}.op-przejscie .op-kon-t{display:grid;gap:clamp(10px,1.8dvh,16px);padding:clamp(12px,2dvh,20px) 20px clamp(10px,1.8dvh,18px)}.op-przejscie p{margin:0;overflow-wrap:anywhere}.op-przejscie h1:focus{outline:none}.op-przejscie .op-kon{text-align:center}.op-przejscie .op-kon p{color:#4c5a61;font-size:15px}.op-przejscie h1{margin:0 0 4px;font-size:clamp(25px,4vw,34px);line-height:1.08;letter-spacing:-.025em;color:#25343a}
.op-przejscie .op-nas{padding:10px 14px 14px;border-radius:18px;background:#fff}.op-przejscie .op-nas-g{display:flex;align-items:center;gap:10px;margin-bottom:8px}.op-przejscie .op-nas-g p{flex:1;min-width:0;font-weight:700;font-size:15px;line-height:1.3;color:#25343a}.op-przejscie .op-nas-czas{font-weight:500;color:#4c5a61;font-variant-numeric:tabular-nums}.op-przejscie .op-prz{margin:0;box-shadow:none;background:#eef2f4}.op-przejscie .op-prz button+button{border-left-color:#d3dce0}.op-przejscie .op-prz button{width:48px}.op-przejscie .op-prz button:hover{background:#e0e7ea}
.op-przejscie .op-nas-k{display:grid;grid-template-columns:128px minmax(0,1fr);gap:14px;align-items:center;min-height:80px}.op-przejscie .op-nas-k img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;border-radius:12px;background:#e5ecee}.op-przejscie .op-nas-k h2{margin:0 0 3px;font-size:19px;line-height:1.15;letter-spacing:-.01em;color:#25343a}.op-przejscie .op-nas-k p{font-size:14px;line-height:1.35;color:#4c5a61}
.op-przejscie .op-przej-linia{height:4px;margin:10px 0;border-radius:3px;background:#dbe5e8;overflow:hidden}.op-przejscie .op-przej-linia i{display:block;width:100%;height:100%;background:#306078;transform:scaleX(0);transform-origin:left;transition:transform 1s linear}.op-przejscie .op-przej-akcje{display:flex;gap:9px}.op-przejscie .op-przej-akcje button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:8px 18px;border:1px solid #cfdade;border-radius:99px;background:#fff;color:#254b5d;font:650 15px var(--ui,system-ui,sans-serif);cursor:pointer;touch-action:manipulation}.op-przejscie .op-przej-akcje .ic{width:18px;height:18px;flex:none}.op-przejscie .op-przej-akcje .op-przej-teraz{flex:1;background:#306078;color:#fff;border-color:#306078}.op-przejscie .op-kon-dol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.op-przejscie .op-kon-dol button{display:grid;justify-items:center;align-content:center;gap:4px;min-height:64px;padding:8px 6px;border:1px solid #d3dce0;border-radius:16px;background:#fff;color:#254b5d;font:650 14px/1.2 var(--ui,system-ui,sans-serif);cursor:pointer;touch-action:manipulation}.op-przejscie .op-kon-dol .ic{width:22px;height:22px}.op-przejscie .op-kon-dol button:hover{background:#eef3f5}.op-przejscie button:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}
@media(max-width:520px){.op-przejscie{padding:14px max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}.op-przejscie .op-kon-t{padding-inline:12px}.op-przejscie .op-kon-f img{height:clamp(110px,21dvh,230px)}.op-przejscie .op-nas{padding:8px 10px 10px}.op-przejscie .op-nas-k{grid-template-columns:92px minmax(0,1fr);gap:11px;min-height:58px}.op-przejscie .op-nas-k h2{font-size:17px}.op-przejscie .op-nas-k p{font-size:13px}.op-przejscie .op-kon-dol button{font-size:13px}}@media(max-height:500px) and (min-width:600px){.op-przejscie .op-przej-wnetrze{width:min(860px,100%);display:grid;grid-template-columns:36% minmax(0,1fr)}.op-przejscie .op-kon-f img{height:100%;position:absolute;inset:0}}@media(prefers-reduced-motion:reduce){.op-przejscie .op-przej-linia i{transition:none}.op-przejscie::backdrop,.op-przejscie :is(.op-przej-wnetrze,.op-nas,.op-kon-dol){animation:none}}body.no-anim .op-przejscie .op-przej-linia i{transition:none}body.no-anim .op-przejscie::backdrop,body.no-anim .op-przejscie :is(.op-przej-wnetrze,.op-nas,.op-kon-dol){animation:none}`;
  document.head.append(css);

  /* ---------- grupy gmin ---------- */
  const OI = { blue: "#0072B2", sky: "#56B4E9", verm: "#D55E00", green: "#009E73", orange: "#E69F00" };
  const GROUPS = {
    zab: { title: "Gminy według granic z 1914 r.", list: [["pru", "zabór pruski", OI.blue], ["zach", "ziemie zachodnie i północne", OI.sky], ["ros", "zabór rosyjski", OI.verm], ["aus", "zabór austriacki", OI.green]],
      of: k => { const z = Z.zab?.gminy?.[k]; if (!z || z[1] < 80) return null; return z[0] === "pru" ? (z[2] ? "pru" : "zach") : z[0]; } },
    size: { title: "Gminy według liczby mieszkańców", list: [[0, "do 5 tys.", "#dadaeb"], [1, "5–10 tys.", "#bcbddc"], [2, "10–20 tys.", "#9e9ac8"], [3, "20–50 tys.", "#807dba"], [4, "50–100 tys.", "#6a51a3"], [5, "ponad 100 tys.", "#3f007d"]],
      of: k => { const p = Z.pop.get(k)?.value; return p ? (p < 5e3 ? 0 : p < 1e4 ? 1 : p < 2e4 ? 2 : p < 5e4 ? 3 : p < 1e5 ? 4 : 5) : null; } },
    band: { title: "Gminy według odległości od miasta ponad 100 tys. mieszkańców", list: [[0, "duże miasto", "#3d1a00"], [1, "do 15 km", "#d94801"], [2, "15–30 km", "#fd8d3c"], [3, "30–50 km", "#fdd0a2"], [4, "ponad 50 km", "#e2e4e8"]],
      of: k => Z.band?.[k] ?? null },
    coast: { title: "Gminy nad morzem i w głębi kraju", list: [[0, "gminy nadmorskie", OI.blue], [1, "reszta Pomorza i Zach. Pomorza", OI.sky], [2, "reszta Polski", "#ced4da"]],
      of: k => Z.coast?.has(k) ? 0 : /^(22|32)/.test(k) ? 1 : 2 }
  };

  /* ---------- opowieści: tekst liczony z danych (mediany grup m, rekordy), żeby zawsze zgadzał się z liczbami ---------- */
  const R = { proste: "data/granice/proste.geojson", ostrowy: "data/granice/ostrowy.geojson", ksztalty: "data/granice/ksztalty.geojson", rekordy: "data/granice/rekordy.geojson",
    geo: "data/granice/geografia.geojson", odl: "data/granice/odludzia.geojson", kolej: "data/granice/kolej_daleko.geojson" };
  const P = f => f.properties, byR = (a, b) => P(a).r - P(b).r, road = n => String(n || "").split("|")[0];
  const gmName = k => Z.names.get(k) || k;
  const STORIES = [
    { id: "zabory", kind: "groups", title: "Zabory wciąż widać", sub: "Granica sprzed ponad 100 lat nadal dzieli Polskę: od wodociągów po wyniki wyborów.", icon: "scroll", color: "#0072B2", groups: "zab", zab: true, steps: [
      { title: "Trzy państwa, jedna mapa", groups: true, text: () => "Przed I wojną światową ziemie dzisiejszej Polski należały do Niemiec, Rosji i Austro-Węgier. Ziemie zachodnie i północne były w Niemczech aż do 1945 r. Czarna linia to granice z 1914 r. Zobaczmy, co z tego zostało w danych gmin." },
      { key: "psr_sr_pow", title: "Gospodarstwa: wielkie na zachodzie, małe na południu", text: m => `Przeciętne gospodarstwo rolne w dawnym zaborze austriackim ma <b>${nf(m.aus, 1)} ha</b>, w rosyjskim ${nf(m.ros, 1)} ha, a w pruskim <b>${nf(m.pru, 1)} ha</b>. W Galicji ziemię przez pokolenia dzielono między dzieci, w Prusach przechodziła na jednego dziedzica.` },
      { key: "gaz_proc", title: "Gaz w Galicji, węgiel w dawnej Rosji", text: m => `Z sieci gazowej korzysta <b>${nf(m.aus)}%</b> mieszkańców typowej gminy dawnego zaboru austriackiego i tylko <b>${nf(m.ros)}%</b> w rosyjskim. Na Podkarpaciu gaz wydobywano od XIX w., a gęsto zaludnione wsie łatwiej było podłączyć.` },
      { key: "wodociag_proc", title: "Wodociągi: pruski porządek", text: m => `Z wodociągu korzysta ${nf(m.pru, 1)}% mieszkańców typowej gminy dawnego zaboru pruskiego, ${nf(m.ros, 1)}% w rosyjskim i ${nf(m.aus, 1)}% w austriackim. Rozproszona zabudowa gór i pogórza wciąż opiera się na studniach.` },
      { key: "nsp_zwiazki_niesf", title: "Rodzina: śluby częściej na wschodzie i południu", text: m => `Pary bez ślubu to <b>${nf(m.zach, 1)}%</b> rodzin na ziemiach zachodnich i północnych, ale ${nf(m.aus, 1)}% w dawnym zaborze austriackim. Na zachodzie po 1945 r. osiedlali się ludzie z całej Polski, bez dawnych więzi parafialnych.` },
      { key: "pkw_sw24_0", title: "Wybory: granica sprzed stu lat", text: m => `W wyborach do sejmików 2024 r. PiS dostało w typowej gminie dawnego zaboru austriackiego <b>${nf(m.aus)}%</b> głosów, w rosyjskim ${nf(m.ros)}%, a na ziemiach zachodnich ${nf(m.zach)}%. To jeden z najbardziej znanych śladów zaborów w danych.` },
      { key: "nsp_rozwiedzeni", title: "Rozwody", text: m => `Osoby rozwiedzione to ${nf(m.zach, 1)}% dorosłych na ziemiach zachodnich i północnych i ${nf(m.aus, 1)}% w dawnej Galicji. Różnica jest prawie dwukrotna, choć gminy w obu grupach mają podobną wielkość.` }] },
    { id: "miasta", kind: "groups", title: "Miasto czy wieś", sub: "Co zmienia się razem z wielkością gminy: kanalizacja, dyplomy, kościoły i podatki.", icon: "buildings", color: "#6a51a3", groups: "size", steps: [
      { title: "Od tysiąca do prawie 2 milionów mieszkańców", groups: true, text: () => "Najmniejsza gmina w Polsce ma około 1,3 tys. mieszkańców, Warszawa prawie 2 mln. Podzielmy gminy na sześć grup według liczby mieszkańców i porównajmy typową gminę z każdej grupy." },
      { key: "kanalizacja_proc", title: "Kanalizacja", text: m => `W typowej gminie do 5 tys. mieszkańców z kanalizacji korzysta <b>${nf(m[0])}%</b> ludzi, w miastach ponad 100 tys. <b>${nf(m[5])}%</b>. Na wsi wciąż królują szamba i przydomowe oczyszczalnie.` },
      { key: "nsp_wyzsze", title: "Wykształcenie wyższe", text: m => `Dyplom ma ${nf(m[0], 1)}% dorosłych w najmniejszych gminach i <b>${nf(m[5], 1)}%</b> w dużych miastach. Absolwenci zostają tam, gdzie studiowali i gdzie jest praca.` },
      { key: "feminizacja", title: "Miasta kobiet", text: m => `Na 100 mężczyzn przypada ${nf(m[0])} kobiet w najmniejszych gminach i <b>${nf(m[5])}</b> w dużych miastach. Młode kobiety częściej wyjeżdżają na studia i nie wracają, a w miastach żyje też więcej starszych pań.` },
      { key: "egib_mediana_m2", title: "Działki: tysiące metrów na wsi", text: m => `Typowa działka ewidencyjna ma ${nf(m[0])} m² w najmniejszych gminach i ${nf(m[5])} m² w dużych miastach. Na wsi działki to głównie pola i łąki.` },
      { key: "usl_kosciol_10k", title: "Kościoły bliżej na wsi", text: m => `Na 10 tys. mieszkańców przypada ${nf(m[0], 1)} miejsca kultu w najmniejszych gminach i ${nf(m[5], 1)} w dużych miastach. Prawie każda wieś ma swój kościół albo kaplicę.` },
      { key: "pit_na_mieszk", title: "Podatki płacone w gminie", text: m => `Udział gminy w PIT to ${nf(m[0])} zł na mieszkańca w najmniejszych gminach i <b>${nf(m[5])} zł</b> w dużych miastach. Ten sam podatek daje miastom ponad dwa razy więcej pieniędzy na mieszkańca.` }] },
    { id: "suburbia", kind: "groups", title: "Życie za miastem", sub: "Duże miasta się kurczą, a gminy wokół nich rosną najszybciej w kraju.", icon: "house-line", color: "#d94801", groups: "band", cities: true, steps: [
      { title: "34 duże miasta i ich obwarzanki", groups: true, text: () => "W Polsce są 34 miasta liczące ponad 100 tys. mieszkańców. Podzielmy pozostałe gminy według odległości od najbliższego z nich: do 15 km, 15–30 km, 30–50 km i dalej." },
      { key: "ludnosc_zmiana_1995", diverging: true, title: "Kto przybywa, kto ubywa", text: m => `Od 1995 r. typowe duże miasto straciło <b>${nf(-m[0], 1)}%</b> mieszkańców, a gmina do 15 km od niego zyskała <b>${nf(m[1], 1)}%</b>. Dalej niż 30 km od miasta ludzi ubywa jeszcze szybciej niż w samym mieście.` },
      { key: "saldo_migracji", diverging: true, title: "Przeprowadzki", text: m => `Na każdy 1000 mieszkańców typowa gmina obok dużego miasta zyskuje rocznie <b>${nf(m[1], 1)}</b> osoby z przeprowadzek, a samo miasto traci ${nf(-m[0], 1)}. Daleko od miast saldo jest ujemne.` },
      { key: "gunb_dom_10k", title: "Budowa domów", text: m => `Na 10 tys. mieszkańców składa się <b>${nf(m[1])}</b> ${pl(Math.round(m[1]), "wniosek", "wnioski", "wniosków")} o pozwolenie na budowę domu w gminach do 15 km od miasta i ${nf(m[0])} w samych miastach. Przedmieścia to dziś największy plac budowy w Polsce.` },
      { key: "nsp_wyzsze", title: "Przedmieścia z dyplomem", text: m => `Wyższe wykształcenie ma ${nf(m[1], 1)}% dorosłych w gminach tuż za miastem i ${nf(m[4], 1)}% ponad 50 km od niego. Na przedmieścia wyprowadzają się głównie dobrze wykształcone rodziny z miast.` },
      { key: "osoby_na_mieszk", title: "Pełne domy za miastem", text: m => `W mieszkaniu w dużym mieście mieszka przeciętnie ${nf(m[0], 1)} osoby, w gminie obok ${nf(m[1], 1)}. Za miasto wyprowadzają się rodziny z dziećmi, a w miastach przybywa singli i seniorów.` }] },
    { id: "morze", kind: "groups", title: "Gminy nad Bałtykiem", sub: "Wąskie pasy wzdłuż plaży z rekordową liczbą Żabek, łóżek dla turystów i wiatru.", icon: "waves", color: "#0072B2", groups: "coast", steps: [
      { title: "Gminy z brzegiem morza", groups: true, text: () => `Brzeg Bałtyku, Zatoki Gdańskiej albo Zalewu Wiślanego ma <b>${Z.coast.size}</b> gmin, od Świnoujścia po Krynicę Morską. Porównajmy je z resztą Pomorza i Zachodniego Pomorza oraz z resztą Polski.` },
      { key: "wydluzenie", title: "Wydłużone wzdłuż plaży", text: m => `Gminy nadmorskie ciągną się wzdłuż brzegu: ich najdłuższy wymiar to typowo <b>${nf(m[0], 2)}</b> średnicy koła o tej samej powierzchni, w reszcie Polski ${nf(m[2], 2)}. ${Z.elTop.slice(0, 5).every(k => Z.coast.has(k)) ? "Pięć najbardziej wydłużonych gmin w Polsce leży nad morzem" : "Wśród najbardziej wydłużonych gmin Polski są gminy nadmorskie"}: ${Z.elTop.slice(0, 5).map(k => esc(gmName(k))).join(", ")}.` },
      { key: "usl_zabka_10k", title: "Żabka co kilka kroków", text: m => `W typowej gminie nadmorskiej jest <b>${nf(m[0], 1)}</b> Żabki na 10 tys. mieszkańców, w reszcie Polski ${nf(m[2], 1)}. To ${nf(m[0] / m[2], 0)} razy więcej: sklepy liczą klientów, a latem nad morzem jest ich wielokrotnie więcej niż stałych mieszkańców.` },
      { key: "noclegi_miejsca_1000", title: "Więcej łóżek niż mieszkańców", text: m => `Na 1000 mieszkańców typowej gminy nadmorskiej przypada <b>${nf(m[0])}</b> miejsc noclegowych, w głębi kraju ${nf(m[2])}. W najbardziej turystycznych gminach miejsc noclegowych jest więcej niż mieszkańców.` },
      { key: "wiatr_100m", title: "Wiatr od morza", text: m => `Na wysokości 100 m wieje średnio <b>${nf(m[0], 1)} m/s</b> nad morzem, ${nf(m[1], 1)} m/s w reszcie Pomorza i ${nf(m[2], 1)} m/s w głębi kraju. Moc wiatru rośnie z trzecią potęgą prędkości, więc ta różnica jest dla wiatraków ogromna.` },
      { key: "mediana_wieku", title: "Starsze gminy", text: m => `Połowa mieszkańców typowej gminy nadmorskiej ma ponad <b>${nf(m[0])} lat</b>, w reszcie Polski ${nf(m[2])}. Nad morzem mieszka więcej seniorów, także tych, którzy przenieśli się tu na emeryturę.` },
      { key: "pit_na_mieszk", title: "Bogatsze budżety", text: m => `Udział w podatku PIT daje typowej gminie nadmorskiej <b>${nf(m[0])} zł</b> na mieszkańca, a gminie z głębi kraju ${nf(m[2])} zł.` }] },
    { id: "rekordy", kind: "rec", title: "Rekordy na mapie", sub: "Najdłuższa prosta droga, zamieszkane wyspy, najdziwniejsze kształty i granice gmin, odludzia.", icon: "trophy", color: "#c2255c", steps: [
      { title: "Najdłuższa prosta droga", rec: { url: R.proste, pick: fs => fs.filter(f => P(f).t === "d").sort(byR).slice(0, 1), z: 11.5, lab: p => nf(p.km, 1) + " km" },
        text: (p, all) => { const f = P(p[0]), nx = all.filter(x => P(x).t === "d").sort(byR).slice(1, 4); return `Najdłuższy prosty odcinek drogi w Polsce ma <b>${nf(f.km, 2)} km</b> bez jednego zakrętu: ${esc(f.c)} ${esc(road(f.n))}${f.s ? ` (${esc(f.s)})` : ""}. Kolejne miejsca: ${nx.map(x => `${esc(road(P(x).n) || P(x).c)} ${nf(P(x).km, 1)} km`).join(", ")}.`; },
        src: "GUGiK, BDOT10k (osie dróg), obliczenia własne" },
      { title: "Najdłuższy prosty tor", rec: { url: R.proste, pick: fs => fs.filter(f => P(f).t === "t").sort(byR).slice(0, 1), z: 11, lab: p => nf(p.km, 1) + " km" },
        text: (p, all) => { const f = P(p[0]), nx = all.filter(x => P(x).t === "t").sort(byR).slice(1, 3); return `Pociąg jedzie w linii prostej przez <b>${nf(f.km, 2)} km</b> na linii nr ${esc(f.n)} (${esc((f.s || "").toLowerCase().replace(/(^|[\s–-])\S/g, c => c.toUpperCase()))}). Następne: linia ${nx.map(x => `${esc(P(x).n)} (${nf(P(x).km, 1)} km)`).join(" i ")}.`; },
        src: "GUGiK, BDOT10k (tory), obliczenia własne" },
      { title: "Zamieszkane wyspy na rzekach", rec: { url: R.ostrowy, pick: fs => [...fs].sort((a, b) => P(b).ad - P(a).ad), focus: 1, z: 12.5, lab: p => p.ad >= 400 ? nf(p.ad) + " adr." : "" },
        text: (p, all) => { const f = P(p[0]), s = P(p.find(x => P(x).g !== f.g) || p[1]), bol = all.find(x => /Bolko/.test(P(x).m)); return `Na <b>${all.length}</b> wyspach otoczonych rzeką, kanałem albo jeziorem ktoś mieszka. Największa „zamieszkana wyspa” jest we Wrocławiu (${esc(f.m.split(", ").slice(0, 3).join(", "))}): <b>${nf(f.ad)} adresów</b> i ${nf(f.b)} budynków między korytami Odry. Poza Wrocławiem najwięcej mieszka na wyspie w mieście ${esc(s.g)} (${nf(s.ad)} adresów)${bol ? `, a w Opolu na Wyspie Bolko jest ${nf(P(bol).ad)} adresów` : ""}.`; },
        src: "GUGiK, BDOT10k (wody, budynki), PRG (adresy), obliczenia własne" },
      { title: "Największa wyspa na jeziorze", rec: { url: R.geo, pick: fs => fs.filter(f => P(f).k === "wy").sort((a, b) => P(b).d - P(a).d).slice(0, 3), focus: 1, z: 12, lab: p => nf(p.d / 1e4) + " ha" },
        text: p => `Największa wyspa na polskim jeziorze leży na jeziorze <b>${esc(P(p[0]).n)}</b> i ma ${nf(P(p[0]).d / 1e4)} ha. Niewiele mniejsze są wyspy na jeziorach ${esc(P(p[1]).n)} (${nf(P(p[1]).d / 1e4)} ha) i ${esc(P(p[2]).n)} (${nf(P(p[2]).d / 1e4)} ha).`,
        src: "GUGiK, BDOT10k (wody), obliczenia własne" },
      { title: "Najbardziej wydłużona gmina", rec: { url: R.ksztalty, gm: true, pick: fs => fs.filter(f => P(f).k === "wy").sort(byR).slice(0, 1), z: 10.5 },
        text: p => { const f = P(p[0]); return `<b>${esc(f.n)}</b> (${esc(f.t)}) jest ${nf(f.el, 1)} razy dłuższa niż szersza: tyle wynosi stosunek boków najmniejszego prostokąta, w który się mieści.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najbardziej okrągła gmina", rec: { url: R.ksztalty, gm: true, pick: fs => fs.filter(f => P(f).k === "zw").sort(byR).slice(0, 1), z: 11.5 },
        text: p => { const f = P(p[0]); return `<b>${esc(f.n)}</b> ma kształt najbliższy kołu: wskaźnik zwartości (4π·powierzchnia/obwód²) wynosi ${nf(f.pp, 2)}, a dla idealnego koła 1.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najbardziej poszarpana granica", rec: { url: R.ksztalty, gm: true, pick: fs => fs.filter(f => P(f).k === "po").sort(byR).slice(0, 1), z: 11 },
        text: p => { const f = P(p[0]); return `<b>${esc(f.n)}</b> (${esc(f.t)}) ma najbardziej poszarpane granice w Polsce: wskaźnik zwartości tylko ${nf(f.pp, 3)}, czyli kilka razy mniej niż typowa gmina.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najdłuższa granica gminy", rec: { custom: "obwod", z: 9.5 },
        text: p => { const k = p[0].properties.k, top = Z.perTop.slice(1, 4); return `Najdłuższą granicę ma gmina <b>${esc(gmName(k))}</b>: <b>${nf(Z.custom.obwod.get(k).value)} km</b> po obwodzie. Dalej: ${top.map(x => `${esc(gmName(x))} (${nf(Z.custom.obwod.get(x).value)} km)`).join(", ")}.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najdłuższa granica dwóch gmin", rec: { url: R.rekordy, pick: fs => fs.filter(f => P(f).k === "L").sort((a, b) => P(b).m - P(a).m).slice(0, 1), z: 10 },
        text: p => { const f = P(p[0]); return `Gminy ${esc(f.a)} i ${esc(f.b)} dzielą granicę długości <b>${nf(f.m / 1000, 1)} km</b>, najdłuższą między dwiema gminami w Polsce.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najkrótsza granica dwóch gmin", rec: { url: R.rekordy, pick: fs => fs.filter(f => P(f).k === "S").sort((a, b) => P(a).m - P(b).m).slice(0, 1), z: 16.5, lab: p => nf(p.m, 1) + " m" },
        text: p => { const f = P(p[0]); return `${esc(f.a)} i ${esc(f.b)} stykają się na odcinku <b>${nf(f.m, 1)} m</b>. Formalnie są sąsiadami, choć granica jest krótsza niż samochód.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Najwięcej sąsiadów", rec: { url: R.rekordy, gm: "a", pick: fs => fs.filter(f => P(f).k === "N").sort((a, b) => P(b).c - P(a).c).slice(0, 1), z: 9 },
        text: (p, all) => { const f = P(p[0]), nx = all.filter(x => P(x).k === "N").sort((a, b) => P(b).c - P(a).c).slice(1, 3); return `${esc(f.a.replace(/ \(.*\)/, ""))} graniczy z <b>${f.c}</b> gminami, najwięcej w Polsce. Dalej: ${nx.map(x => `${esc(P(x).a.replace(/ \(.*\)/, ""))} (${P(x).c})`).join(", ")}.`; },
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Gminy z jednym sąsiadem", rec: { url: R.geo, pick: fs => fs.filter(f => P(f).k === "j1"), poland: true },
        text: p => `<b>${p.length}</b> gmin ma w Polsce tylko jednego sąsiada. Najczęściej to miasto otoczone ze wszystkich stron gminą wiejską, np. ${p.slice(0, 3).map(f => esc(P(f).n)).join(", ")}.`,
        src: "GUGiK, PRG (granice gmin), obliczenia własne" },
      { title: "Biegun niedostępności Polski", rec: { url: R.geo, pick: fs => fs.filter(f => P(f).k === "bn" && P(f).n === "Polska"), z: 7 },
        text: p => `Ten punkt leży najdalej od granicy państwa i brzegu morza: <b>${nf(P(p[0]).d / 1000)} km</b> do najbliższej granicy.`,
        src: "GUGiK, PRG (granica państwa), obliczenia własne" },
      { title: "Najdalej od asfaltu", rec: { url: R.odl, pick: fs => fs.filter(f => P(f).k === "a" && P(f).pl), z: 11.5 },
        text: p => { const f = P(p[0]); return `W Puszczy Białowieskiej, w okolicy miejscowości ${esc(f.m)} (gm. ${esc(f.g)}), do najbliższej drogi utwardzonej jest <b>${nf(f.d / 1000, 1)} km</b>. To najdalsze takie miejsce w Polsce.`; },
        src: "GUGiK, BDOT10k (drogi), obliczenia własne" },
      { title: "Najbardziej samotny dom", rec: { url: R.odl, pick: fs => fs.filter(f => P(f).k === "s").sort(byR).slice(0, 1), z: 13.5 },
        text: p => { const f = P(p[0]); return `Dom w miejscowości ${esc(f.m)} (gm. ${esc(f.g)}) ma do najbliższego innego budynku <b>${nf(f.d)} m</b>. To najbardziej samotny dom mieszkalny w Polsce.`; },
        src: "GUGiK, BDOT10k (budynki), obliczenia własne" },
      { title: "Najdalej od kolei", rec: { url: R.kolej, pick: fs => [...fs].sort((a, b) => P(b).d - P(a).d).slice(0, 1), z: 9.5 },
        text: p => { const f = P(p[0]); return `Z ${f.m ? "miasta" : "wsi"} <b>${esc(f.n)}</b> (gm. ${esc(f.g)}) do najbliższej czynnej stacji kolejowej jest <b>${nf(f.d, 1)} km</b> w linii prostej, najdalej w Polsce.`; },
        src: "OpenStreetMap (stacje), GUGiK PRNG (miejscowości), obliczenia własne" }] },
    { id: "liczby", kind: "top", title: "Rekordy w liczbach", sub: "Najwięcej Żabek, najmłodsza i najstarsza gmina, najwięcej kobiet, wiatraków i turystów.", icon: "medal", color: "#5f3dc4", steps: [
      { key: "usl_zabka_10k", dir: 1, title: "Najwięcej Żabek na mieszkańca", u: "Żabek na 10 tys. mieszkańców" },
      { key: "turysci_1000", dir: 1, title: "Najbardziej turystyczna gmina", u: "turystów rocznie na 1000 mieszkańców" },
      { key: "mediana_wieku", dir: -1, title: "Najmłodsza gmina" },
      { key: "mediana_wieku", dir: 1, title: "Najstarsza gmina" },
      { key: "feminizacja", dir: 1, title: "Najwięcej kobiet", u: "kobiet na 100 mężczyzn" },
      { key: "feminizacja", dir: -1, title: "Najwięcej mężczyzn", u: "kobiet na 100 mężczyzn" },
      { key: "ludnosc_zmiana_1995", dir: 1, title: "Najszybciej rośnie", diverging: true, u: "% mieszkańców więcej niż w 1995 r." },
      { key: "gestosc_ludnosci", dir: -1, title: "Najrzadziej zaludniona" },
      { key: "pt_las_proc", dir: 1, title: "Najbardziej leśna" },
      { key: "turbiny_100km2", dir: 1, title: "Najwięcej wiatraków", u: "turbin na 100 km²" },
      { key: "pvout", dir: 1, title: "Najwięcej słońca dla fotowoltaiki" },
      { key: "msc_liczba", dir: 1, title: "Najwięcej miejscowości", u: "miejscowości" },
      { key: "msc_wsie", dir: 1, title: "Najwięcej wsi", u: "wsi" },
      { key: "msc_czesci", dir: 1, title: "Najwięcej przysiółków i części wsi", u: "nazwanych części miejscowości" },
      { key: "sol_liczba", dir: 1, title: "Najwięcej sołectw", u: "sołectw" },
      { key: "nid_rejestr_100km2", dir: 1, title: "Najgęściej od zabytków", u: "zabytków rejestrowych na 100 km²" },
      { key: "zamki_liczba", dir: 1, title: "Najwięcej zamków", u: "zamków i ruin" }] }
  ];

  /* Rekordy podzielone na krótkie tematy (kroki z listy „rekordy” i „liczby” wybierane po tytule). Stare linki ?opowiesc=rekordy|liczby działają. */
  const TOPICS = [
    { id: "drogi", from: "rekordy", title: "Drogi i tory", sub: "Najdłuższe proste i miejsca najdalej od asfaltu i kolei", icon: "road-horizon", color: "#c2255c", t: ["Najdłuższa prosta droga", "Najdłuższy prosty tor", "Najdalej od asfaltu", "Najdalej od kolei"] },
    { id: "odludzia", from: "rekordy", title: "Wyspy i odludzia", sub: "Zamieszkane wyspy, samotny dom i miejsce najdalej od granic", icon: "park", color: "#2b8a3e", t: ["Zamieszkane wyspy na rzekach", "Największa wyspa na jeziorze", "Najbardziej samotny dom", "Biegun niedostępności Polski"] },
    { id: "ksztaltygmin", from: "rekordy", title: "Kształty gmin", sub: "Najbardziej wydłużona, okrągła i poszarpana gmina", icon: "map-trifold", color: "#7048e8", t: ["Najbardziej wydłużona gmina", "Najbardziej okrągła gmina", "Najbardziej poszarpana granica", "Najdłuższa granica gminy"] },
    { id: "granice", from: "rekordy", title: "Granice i sąsiedzi", sub: "Granica krótsza niż samochód i gmina z największą liczbą sąsiadów", icon: "arrows-left-right", color: "#e8590c", t: ["Najdłuższa granica dwóch gmin", "Najkrótsza granica dwóch gmin", "Najwięcej sąsiadów", "Gminy z jednym sąsiadem"] },
    { id: "ludzie", from: "liczby", title: "Ludzie", sub: "Najmłodsza i najstarsza gmina, najwięcej kobiet, najrzadziej zaludniona", icon: "users-three", color: "#1971c2", t: ["Najmłodsza gmina", "Najstarsza gmina", "Najwięcej kobiet", "Najwięcej mężczyzn", "Najszybciej rośnie", "Najrzadziej zaludniona"] },
    { id: "sklepy", from: "liczby", title: "Sklepy i turyści", sub: "Gdzie najwięcej Żabek, turystów i zabytków", icon: "storefront", color: "#0b7285", t: ["Najwięcej Żabek na mieszkańca", "Najbardziej turystyczna gmina", "Najgęściej od zabytków", "Najwięcej zamków"] },
    { id: "wsieliczby", from: "liczby", title: "Wsie i miejscowości", sub: "Gminy z największą liczbą miejscowości, wsi, przysiółków i sołectw", icon: "map-pin", color: "#c2703d", t: ["Najwięcej miejscowości", "Najwięcej wsi", "Najwięcej przysiółków i części wsi", "Najwięcej sołectw"] },
    { id: "natura", from: "liczby", title: "Lasy, wiatr i słońce", sub: "Najbardziej leśna gmina, najwięcej wiatraków i słońca", icon: "wind", color: "#5c940d", t: ["Najbardziej leśna", "Najwięcej wiatraków", "Najwięcej słońca dla fotowoltaiki"] }
  ];
  /* Opowieści z gotowych zbiorów (opowiesci-nowe.js) stoją przed rekordami. */
  const Z = {}, gj = new Map(), geojson = u => { if (!gj.has(u)) gj.set(u, fetch(u).then(r => r.ok ? r.json() : null).catch(() => null)); return gj.get(u); };
  const values = key => (key === "wydluzenie" || key === "obwod" ? Z.custom[key] : null) || (Z.defs.get(key) ? window.StatsMap.series(Z.defs.get(key)) : new Map());
  const NOWE = window.OPOWIESCI_NOWE?.({ Z, esc, nf, values, gmName, json: geojson, OI });
  if (NOWE) STORIES.unshift(...NOWE.nowe, ...[window.OPOWIESCI_KOLEJNE, window.OPOWIESCI_TRZECIE, window.OPOWIESCI_CZWARTE, window.OPOWIESCI_PIATE, window.OPOWIESCI_SZOSTE, window.OPOWIESCI_SIODME, window.OPOWIESCI_OSME, window.OPOWIESCI_DZIEWIATE, window.OPOWIESCI_DZIESIATE, window.OPOWIESCI_SLASK, window.OPOWIESCI_SLASK2, window.OPOWIESCI_JEDENASTE, window.OPOWIESCI_DWUNASTE, window.OPOWIESCI_TRZYNASTE, window.OPOWIESCI_CZTERNASTE, window.OPOWIESCI_PIETNASTE, window.OPOWIESCI_SZESNASTE, window.OPOWIESCI_SIEDEMNASTE, window.OPOWIESCI_OSIEMNASTE, window.OPOWIESCI_DZIEWIETNASTE, window.OPOWIESCI_DWUDZIESTE, window.OPOWIESCI_DWUDZIESTEPIERWSZE, window.OPOWIESCI_DWUDZIESTEDRUGIE, window.OPOWIESCI_DWUDZIESTETRZECIE, window.OPOWIESCI_DWUDZIESTECZWARTE, window.OPOWIESCI_DWUDZIESTEPIATE, window.OPOWIESCI_DWUDZIESTESZOSTE, window.OPOWIESCI_DWUDZIESTEDZIEWIATE, window.OPOWIESCI_TRZYDZIESTE, window.OPOWIESCI_TRZYDZIESTEPIERWSZE, window.OPOWIESCI_TRZYDZIESTEDRUGIE, window.OPOWIESCI_TRZYDZIESTETRZECIE, window.OPOWIESCI_TRZYDZIESTECZWARTE, window.OPOWIESCI_TRZYDZIESTEPIATE, window.OPOWIESCI_TRZYDZIESTESZOSTE, window.OPOWIESCI_TRZYDZIESTESIODME, window.OPOWIESCI_TRZYDZIESTEOSME, window.OPOWIESCI_WIEJSKIE, window.OPOWIESCI_CZTERDZIESTE, window.OPOWIESCI_CZTERDZIESTEPIERWSZE, window.OPOWIESCI_CZTERDZIESTEDRUGIE, window.OPOWIESCI_CZTERDZIESTETRZECIE, window.OPOWIESCI_CZTERDZIESTECZWARTE, window.OPOWIESCI_CZTERDZIESTEPIATE, window.OPOWIESCI_CZTERDZIESTESZOSTE, window.OPOWIESCI_CZTERDZIESTESIODME, window.OPOWIESCI_CZTERDZIESTEOSME, window.OPOWIESCI_CZTERDZIESTEDZIEWIATE, window.OPOWIESCI_PIECDZIESIATE, window.OPOWIESCI_PIECDZIESIATEPIERWSZE, window.OPOWIESCI_PIECDZIESIATEDRUGIE, window.OPOWIESCI_PIECDZIESIATETRZECIE, window.OPOWIESCI_TYCHY].flatMap(f => f?.({ Z, esc, nf, values, gmName, json: geojson }, NOWE.H) || []));
  for (const [id, d] of Object.entries(NOWE?.H.dodatki || {})) { const s = STORIES.find(x => x.id === id); if (s) s.steps = [...(d.p || []), ...s.steps, ...(d.k || [])]; } // kroki dołożone w nowszych plikach
  const GRUPY = [["miasta", "Miasta i wsie", "skąd się wzięły, jak rosły i jak wyglądają z góry"], ["historia", "Ślady historii", "co z przeszłości widać na mapie do dziś"], ["kultura", "Kultura i nauka", "teatry, muzea i filmy"], ["sport", "Sport i wielkie imprezy", "stadiony, tory, lodowiska i festiwale"], ["praca", "Praca i przemysł", "kopalnie, fabryki, pola i prąd"], ["droga", "W drodze", "granice, samoloty, pociągi i noclegi"], ["ludzie", "Ludzie i miejsca", "jak mieszkamy, mówimy i co jemy"], ["przyroda", "Przyroda i krajobraz", "rzeki, drzewa, skały i morze"]];
  /* Opowieści przeniesione do nowych grup; reszta zostaje w grupie z definicji. */
  const GR = { sceny: "kultura", muzea: "kultura", kino: "kultura", lokacje: "miasta", plan: "miasta", stolice: "miasta", wsie: "miasta", miasta: "miasta", suburbia: "miasta", miedza: "miasta", technika: "praca", prad: "praca", praca: "praca", zakupy: "praca", przyszlosc: "ludzie", ruch: "droga", kolej: "droga", tramwaje: "droga", tablice: "droga", krance: "droga", ulice: "droga", uzdrowiska: "droga" };
  const KOLEJ = ["tychy", "dzieje", "domytowarowe", "krzywe", "dziwnedomy", "beton", "organy", "kultowe", "kwinto", "przebranie", "zaglebia", "kopyto", "bytom", "trzcianka", "jura", "lampy", "osiedla", "porodowki", "slawojka", "radio", "imiona", "uczelnie", "szkoly", "przepis", "ogniem", "apteki", "wiezienia", "konie", "namiot", "grody", "porcelana", "nocleg", "jaskinie", "herbata", "szwedzki", "podwodnica", "cyrk", "bary", "ratownicy", "baseny", "cegielnie", "papier", "poczta", "wczasy", "wilki", "starekina", "rybacy", "len", "autobusy", "bursztyn", "szklo", "blizna", "cukier", "grzyby", "diabel", "srodek", "kawalki", "eksmiasta", "myslnik", "goscie", "legendki", "bociany", "redyk", "widma", "jablko", "sol", "kapliczki", "wino", "emerytury", "tysiaclatki", "pgr", "zalane", "karp", "ameryka", "rowy", "mola", "domkipradu", "remizy", "waly", "ekrany", "blizej", "pedzle", "skocznie", "gazowe", "smok", "goraca", "numerdomu", "ogrodki", "pregierz", "zrodla", "widoki", "pokutne", "mile", "spadlo", "tunele", "drzy", "wyciagi", "losie", "dalekie", "piwo", "ronda", "aleje", "okragle", "enigma", "cop", "cichociemni", "bartnicy", "lubuskie", "opolskie", "swietokrzyskie", "akcjawisla", "traby", "mennice", "szerokitor", "bialeswieta", "metro", "urodzeni", "bruk", "stacje", "litery", "przepasc", "ulicekobiet", "kody", "slonce", "stodni", "biskupi", "miernicy", "wojewodztwa", "prezenty", "wiosna", "bug", "rowne", "grecy", "krainy", "dziury", "zachod", "domy", "chwila", "kanaly", "hanysy", "szkody", "gruzy", "zapory", "ciuchcie", "warszawa35", "lidar", "rzezba", "ogrody", "dworce", "neony", "mlyny", "biblioteki", "cmentarze", "zubrysl", "posynagogach", "wiezewody", "figurki", "zwierzaki", "zegary", "smaki", "oszusci", "dubidze", "slazot", "slgrypa", "slkino", "sldietel", "slksiestwa", "slmapy", "slgrudzien", "slsejm", "slpiramidy", "slstroje", "slbrak", "slpowstania", "slcar", "slwojny", "slschron", "slradio", "slgranice", "slwoda", "slfabryki", "sldawne", "slzwyczaje", "slpalace", "znikaja", "graniczymy", "pojezierza", "gatunki", "lodowiec", "puszcze", "gleby", "lasy", "swieta", "kobiety", "skradzione", "mosty", "ucieczki", "pomniki", "statki", "zwyczaje", "wynalazki", "wisla", "zoo", "wieze", "reczne", "gzm", "rynki", "hanza", "prawo", "ksztalty", "zfabryki", "zkolei", "sceny", "muzea", "rowery", "pilka", "imprezy", "kopalnie", "fabryki", "lotnictwo", "hotele", "przejscia", "jezyki", "zuzel", "hokej", "lod", "rolnictwo", "zamki", "legendy", "skarby", "granica", "panstwa", "zanikle", "podziemia", "bitwy", "technika", "palace", "kopce", "ruiny", "bunkry", "miedzywojnie", "sasiedzi", "unesco", "zabory", "lokacje", "tramwaje", "kolej", "nazwy", "stolice", "kino", "jedzenie", "slawni", "wsie", "wiara", "budynki", "swiat", "uzdrowiska", "krance", "ulice", "zakupy", "nazwiska", "prad", "ruch", "praca", "przyszlosc", "miasta", "suburbia", "zwierzeta", "kosmos", "gory", "jeziora", "zywioly", "deszcz", "drzewa", "dzika", "latarnie", "parki", "morze", "pogoda"];
  STORIES.sort((a, b) => (KOLEJ.indexOf(a.id) + 1 || 99) - (KOLEJ.indexOf(b.id) + 1 || 99));
  const grupa = s => GR[s.id] || s.grupa || (s.id === "zabory" ? "historia" : s.id === "morze" || s.id === "pogoda" ? "przyroda" : "ludzie");
  const ALIAS = { rekordy: "drogi", liczby: "ludzie", brzeznica: "dubidze", pajeczno: "dubidze", laser: "lidar" };
  { const src = Object.fromEntries(["rekordy", "liczby"].map(id => [id, STORIES.splice(STORIES.findIndex(s => s.id === id), 1)[0]]));
    for (const tp of TOPICS) { const base = src[tp.from], steps = tp.t.map(t => base.steps.find(x => x.title === t)).filter(Boolean);
      STORIES.push({ id: tp.id, kind: base.kind, rec: true, title: tp.title, sub: tp.sub, icon: tp.icon, color: tp.color, steps }); } }

  const storyDate = st => window.OPOWIESCI_DATY?.[st.id]?.updated || "";
  const sortByDate = (list, order = "new") => [...list].sort((a,b) => {
    const d = Date.parse(storyDate(a)), e = Date.parse(storyDate(b));
    if (!Number.isFinite(d)) return Number.isFinite(e) ? 1 : a.title.localeCompare(b.title,"pl");
    if (!Number.isFinite(e)) return -1;
    return (order === "old" ? d-e : e-d) || a.title.localeCompare(b.title,"pl");
  });
  const dateHtml = st => {
    const stamp=storyDate(st), d=new Date(stamp);
    return Number.isFinite(d.getTime()) ? `<time class="op-data" datetime="${esc(stamp)}" title="Ostatnia zmiana treści lub ilustracji">Aktualizacja: ${d.toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"})}</time>` : "";
  };

  /* ---------- dane ---------- */
  let ready = null;
  const km = (a, b) => { const r = Math.PI / 180; return 6371 * Math.hypot((b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), (b[1] - a[1]) * r); };
  function hull(P0) { const p = P0.sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  /* Kształty gmin z granic PRG: wydłużenie (najdłuższy wymiar / średnica koła o tej samej powierzchni), obwód i gminy z brzegiem morza
     (odcinki granicy należące tylko do jednej gminy, czyli granica Polski, na północ od 53,9° między Świnoujściem a Mierzeją Wiślaną). */
  function shapes() {
    const key = (a, b) => { const p = a[0].toFixed(5) + "," + a[1].toFixed(5), q = b[0].toFixed(5) + "," + b[1].toFixed(5); return p < q ? p + "|" + q : q + "|" + p; }, seg = new Map(), coast = new Set();
    for (const f of Z.geo.features) for (const poly of f.geometry.coordinates) for (const r of poly) for (let i = 1; i < r.length; i++) { const k = key(r[i - 1], r[i]); seg.set(k, (seg.get(k) || 0) + 1); }
    const el = new Map(), per = new Map();
    for (const f of Z.geo.features) { const k = f.properties.k, polys = f.geometry.coordinates; let lat = 0, n = 0; for (const p of polys) for (const c of p[0]) { lat += c[1]; n++; } lat /= n || 1;
      const cx = 111.32 * Math.cos(lat * Math.PI / 180), cy = 110.57, pts = []; let A = 0, Pm = 0;
      for (const poly of polys) poly.forEach((r, ri) => { let a = 0;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) { a += r[j][0] * cx * r[i][1] * cy - r[i][0] * cx * r[j][1] * cy;
          if (i) { Pm += Math.hypot((r[i][0] - r[i - 1][0]) * cx, (r[i][1] - r[i - 1][1]) * cy);
            if (seg.get(key(r[i - 1], r[i])) === 1) { const mx = (r[i][0] + r[i - 1][0]) / 2, my = (r[i][1] + r[i - 1][1]) / 2; if (my > 53.9 && mx > 14.24 && mx < 19.62) coast.add(k); } } }
        A += (ri ? -1 : 1) * Math.abs(a / 2); if (!ri) for (const c of r) pts.push([c[0] * cx, c[1] * cy]); });
      const h = hull(pts); let D = 0; for (let i = 0; i < h.length; i++) for (let j = i + 1; j < h.length; j++) { const d = Math.hypot(h[i][0] - h[j][0], h[i][1] - h[j][1]); if (d > D) D = d; }
      if (A > 0) el.set(k, { value: D / (2 * Math.sqrt(A / Math.PI)) }); per.set(k, { value: Pm }); }
    const top = m => [...m].sort((a, b) => b[1].value - a[1].value).map(x => x[0]);
    return { custom: { wydluzenie: el, obwod: per }, elTop: top(el), perTop: top(per), coast };
  }
  /* Liczenie kształtów zajmuje pół sekundy, a potrzebuje ich kilka kroków: liczą się przy pierwszym użyciu. */
  function leniwie() {
    let g = null; for (const n of ["custom", "elTop", "perTop", "coast"]) Object.defineProperty(Z, n, { configurable: true, get: () => (g = g || shapes())[n] });
    Z.defs.set("wydluzenie", { key: "wydluzenie", label: "Wydłużenie (najdłuższy wymiar / średnica koła o tej samej powierzchni)", unit: "", source: "GUGiK, PRG (granice gmin), obliczenia własne" });
    Z.defs.set("obwod", { key: "obwod", label: "Długość granicy gminy", unit: "km", source: "GUGiK, PRG (granice gmin), obliczenia własne" });
  }
  function load() {
    return ready || (ready = (async () => {
      await window.StatsMap.ready();
      const [topo, zab, ctr] = await Promise.all([window.MunicipalityContext.ready().then(() => window.MunicipalityContext.topology()).catch(() => null),
        ...["data/zabory.json", "data/gminy-centra.json"].map(u => fetch(u).then(r => r.ok ? r.json() : null))]);
      Z.zab = zab; Z.ctr = ctr || {}; Z.defs = new Map(window.StatsMap.defs().map(d => [d.key, d]));
      Z.list = window.StatsMap.gminy(); Z.names = new Map(Z.list.map(g => [g.k, g.n])); Z.typ = new Map(Z.list.map(g => [g.k, g.typ || ""]));
      Z.pop = window.StatsMap.series(Z.defs.get("ludnosc"));
      Z.geo = { type: "FeatureCollection", features: window.MunicipalityModel.decode(topo).map(f => ({ type: "Feature", properties: { k: f.id }, geometry: { type: "MultiPolygon", coordinates: f.polygons } })) };
      Z.byK = new Map(Z.geo.features.map(f => [f.properties.k, f]));
      // odległość od najbliższego miasta ponad 100 tys. (środki gmin)
      Z.cities = [...Z.pop].filter(([k, o]) => o.value >= 1e5 && Z.ctr[k]).map(([k]) => k); const cs = new Set(Z.cities); Z.band = {};
      for (const k of Z.pop.keys()) { const c = Z.ctr[k]; if (!c) continue; const d = cs.has(k) ? 0 : Math.min(...Z.cities.map(x => km(c, Z.ctr[x]))); Z.band[k] = d === 0 ? 0 : d < 15 ? 1 : d < 30 ? 2 : d < 50 ? 3 : 4; }
      leniwie();
    })().catch(e => { ready = null; throw e; }));
  }
  const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  function medians(G, vals) { const by = {}; for (const [k, o] of vals) { const g = G.of(k); if (g == null || !Number.isFinite(o.value)) continue; (by[g] = by[g] || []).push(o.value); } const m = {}; for (const [id] of G.list) m[id] = median(by[id] || []); return m; }
  /* Gmina po nazwie z rekordów („Lubartów (miasto)”, „Gródek (gm. wiejska)”), przy kilku o tej samej nazwie najbliższa punktowi. */
  function gmFind(label, pt) {
    const m = String(label || "").match(/^(.*?)\s*\(([^)]*)\)$/), n = (m ? m[1] : label || "").trim(), hint = m ? m[2] : "";
    let c = Z.list.filter(g => g.n === n);
    if (hint && c.length > 1) { const h = c.filter(g => /miast/.test(hint) ? /^gmina miejska/.test(g.typ) : /wiej/.test(hint) ? /^gmina wiejska/.test(g.typ) : true); if (h.length) c = h; }
    if (pt && c.length > 1) c.sort((a, b) => km(Z.ctr[a.k] || pt, pt) - km(Z.ctr[b.k] || pt, pt));
    return c[0]?.k || null; }
  const coordsOf = g => { const out = []; const w = a => typeof a[0] === "number" ? out.push(a) : a.forEach(w); w(g.coordinates); return out; };
  const bboxOf = cs => { let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const [x, y] of cs) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [[x0, y0], [x1, y1]]; };

  /* ---------- mapa ---------- */
  const POLAND = [[14.1, 49.0], [24.15, 54.85]];
  // Barlow Medium, bez „naklejki”: etykiety są kartograficzne, kolor opowieści zostaje na obiekcie.
  const aerialLabelBase = v => typeof v === "string" && /^(?:orto(?:$|:)|waw:)/.test(v);
  function storyLabelPaint(aerial = false) {
    return {
      "text-color": aerial ? "#fffdf7" : ["case", ["has", "big"], "#25343a", ["coalesce", ["get", "c"], "#25343a"]],
      "text-halo-color": aerial ? "#17242a" : "#fffdf7",
      "text-halo-width": aerial ? 1.35 : 1.15,
      "text-halo-blur": aerial ? .35 : .22
    };
  }
  function storyLabelTone(aerial) {
    if (!map.getLayer("op-v-t")) return;
    for (const [k,v] of Object.entries(storyLabelPaint(aerial))) map.setPaintProperty("op-v-t", k, v);
  }
  let podklad = null, tip = null;
  /* Telefon: wysokość karty liczy dopasuj(), punkty mieszczą się nad nią. Uchwyt i przycisk mapy zmieniają jej rozmiar. */
  /* Karta leży na dole tylko na telefonie trzymanym pionowo; w każdym innym oknie stoi z lewej strony mapy. */
  const WASKO = matchMedia("(max-width:767px) and (min-height:501px)"), dolem = () => WASKO.matches;
  const kartaH = () => { const c = ui?.card, w = c?.dataset.w; return w === "mini" ? c.offsetHeight : ui?.h || Math.round(innerHeight * .5); };
  let widok = null;
  function rozmiar(w) { if (!ui) return; ui.card.dataset.w = w; const b = ui.card.querySelector(".op-mapa"), u = ui.card.querySelector(".op-uch"), m = w === "mini";
    b.innerHTML = ic("caret-down") + `<span>${m ? "Tekst" : "Zwiń"}</span>`; b.setAttribute("aria-label", m ? "Pokaż tekst" : "Zwiń tekst i pokaż całą mapę"); setTimeout(wiecej, 320); miara(); u.setAttribute("aria-label", w === "duza" ? "Zmniejsz tekst" : "Powiększ tekst");
    if (widok) { requestAnimationFrame(() => { if (ui && widok) flyTo(...widok); }); } }
  const miara = () => { const h = dolem() && ui ? kartaH() : 0; h ? document.body.style.setProperty("--op-h", h + "px") : document.body.style.removeProperty("--op-h"); };
  /* Miejsce zajęte przez kartę, górny pasek i strzałki: w tym, co zostaje, mapa ustawia kadr kroku. */
  const padding = () => {
    const m = map.getContainer().getBoundingClientRect(), c = ui?.card, edge = ui?.gora?.getBoundingClientRect().bottom || m.top + 64;
    if (dolem()) {
      // Używamy docelowego rozmiaru karty, nie jej położenia w trakcie animacji.
      const h = c?.dataset.w === "duza" ? Math.max(0, innerHeight - 220) : kartaH();
      const bottom = Math.min(m.height - 110, Math.max(30, h + (innerHeight - m.bottom) + 32 + (ui?.pk && !ui.pk.hidden && ui.pk.dataset.compact !== "1" ? 54 : 0)));
      const top = Math.min(m.height - bottom - 100, Math.max(72, edge - m.top + 18));
      return { top: Math.max(16, top), bottom: Math.max(16,bottom), left: 36, right: 36 };
    }
    const left = Math.round((c?.getBoundingClientRect().right || m.left + 460) - m.left) + 42;
    return { top: Math.max(40,edge-m.top+14), bottom: ui?.pk && !ui.pk.hidden ? 95 : 42, left: Math.min(m.width-100,left), right: 42 };
  };
  const liniaZaborow = () => { if (!Z.zab?.granice) return; if (!map.getSource("op-zab")) map.addSource("op-zab", { type: "geojson", data: Z.zab.granice });
    if (!map.getLayer("op-zab")) map.addLayer({ id: "op-zab", type: "line", source: "op-zab", filter: ["==", ["get", "t"], "1914"], paint: { "line-color": "#1c1c1e", "line-width": 2.2, "line-dasharray": [2.5, 1.5] } }); };
  function layers(st) {
    const before = map.getStyle().layers.find(l => l.type === "symbol")?.id;
    if (st.kind !== "rec") {
      if (!map.getSource("op-g")) map.addSource("op-g", { type: "geojson", data: Z.geo || { type: "FeatureCollection", features: [] }, promoteId: "k" });
      if (!map.getLayer("op-fill")) map.addLayer({ id: "op-fill", type: "fill", source: "op-g", paint: { "fill-color": ["coalesce", ["feature-state", "c"], "#e9ecef"], "fill-opacity": .92 } }, before);
      if (!map.getLayer("op-line")) map.addLayer({ id: "op-line", type: "line", source: "op-g", paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 5, .15, 9, 1], "line-opacity": .7 } }, before);
      if (!map.getLayer("op-sel")) map.addLayer({ id: "op-sel", type: "line", source: "op-g", paint: { "line-color": "#1c1c1e", "line-width": ["case", ["boolean", ["feature-state", "sel"], false], 2.5, 0] } }, before);
    }
    if (st.zab) liniaZaborow();
    if (st.cities) { if (!map.getSource("op-c")) map.addSource("op-c", { type: "geojson", data: { type: "FeatureCollection", features: Z.cities.map(k => ({ type: "Feature", properties: { n: Z.names.get(k) || k }, geometry: { type: "Point", coordinates: Z.ctr[k] } })) } });
      if (!map.getLayer("op-c")) map.addLayer({ id: "op-c", type: "circle", source: "op-c", paint: { "circle-radius": 3.5, "circle-color": "#1c1c1e", "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
      if (!map.getLayer("op-ct")) map.addLayer({ id: "op-ct", type: "symbol", source: "op-c", layout: { "text-field": ["get", "n"], "text-font": ["Barlow Semi Condensed Medium"], "text-size": 12, "text-offset": [0, .8], "text-anchor": "top", "text-padding": 3 },
        paint: { "text-color": "#25343a", "text-halo-color": "#fffdf7", "text-halo-width": 1.15, "text-halo-blur": .22 } }); }
    // rekordy: obiekty z danych (linie, wyspy, punkty, gminy) w kolorze opowieści
    if (st.kind !== "groups") { const col = st.color;
      if (!map.getSource("op-rec")) map.addSource("op-rec", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      if (!map.getLayer("op-rec-f")) map.addLayer({ id: "op-rec-f", type: "fill", source: "op-rec", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": col, "fill-opacity": .32 } });
      if (!map.getLayer("op-rec-h")) map.addLayer({ id: "op-rec-h", type: "line", source: "op-rec", filter: ["!=", ["geometry-type"], "Point"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 7, "line-opacity": .9 } });
      if (!map.getLayer("op-rec-l")) map.addLayer({ id: "op-rec-l", type: "line", source: "op-rec", filter: ["!=", ["geometry-type"], "Point"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": col, "line-width": 3.5 } });
      if (!map.getLayer("op-rec-p")) map.addLayer({ id: "op-rec-p", type: "circle", source: "op-rec", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-color": col, "circle-radius": ["case", ["==", ["get", "_i"], 0], 9, 5.5], "circle-stroke-color": "#fff", "circle-stroke-width": 2.5 } });
      if (!map.getLayer("op-rec-t")) map.addLayer({ id: "op-rec-t", type: "symbol", source: "op-rec", layout: { "text-field": ["get", "_l"], "text-font": ["Barlow Semi Condensed Medium"], "text-size": 13, "text-line-height": 1.15, "text-letter-spacing": .012, "text-offset": [0, 1.2], "text-anchor": "top", "text-max-width": 10, "symbol-placement": "point" },
        paint: { "text-color": col, "text-halo-color": "#fffdf7", "text-halo-width": 1.15, "text-halo-blur": .22 } }); }
  }
  function unlayers() { lotyOff(); for (const id of ["op-rec-t", "op-rec-p", "op-rec-l", "op-rec-h", "op-rec-f", "op-ct", "op-c", "op-zab", "op-sel", "op-line", "op-fill", ...WIZ]) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-rec", "op-c", "op-zab", "op-g", "op-v", "op-orto", "op-wyc", "op-maska", "op-stara", "op-zf"]) if (map.getSource(id)) map.removeSource(id); }
  /* Kroki z opowiesci-nowe.js: wielokąty, linie, kropki i podpisy z kolorem w danych, pod nimi opcjonalnie ortofotomapa albo obszary państw z 1914 r. */
  const WIZ = ["op-v-n", "op-v-t", "op-v-k", "op-v-p", "op-v-a", "op-v-l", "op-v-h", "op-v-o", "op-v-f", "op-zf", "op-stara", "op-maska", "op-orto", "op-wyc", "op-pod", "op-pod-d"], PUSTY = { type: "FeatureCollection", features: [] };
  const ORTO = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTOFOTOMAPA&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=EPSG:3857&TILEMATRIX=EPSG:3857:{z}&TILEROW={y}&TILECOL={x}";
  /* stara mapa w kroku opowieści (d.stara = klucz wydania z data/stare/p, pliki PMTiles w R2) */
  let staraK = "";
  const WMS = "SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Raster&STYLES=&SRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512";
  /* klucz: wydanie z data/stare/p albo „topo” (mapa topograficzna z końca XX w.) albo „orto:rok” (dawne zdjęcie lotnicze) */
  const stareAdres = key => (((window.PLOTS_CONFIG || {}).STARE_INNE || {})[key] || (window.PLOTS_CONFIG || {}).STARE_URL || "").replace(/\/$/, "");
  /* „nmt”: rzeźba terenu GUGiK na żywo z usługi WMTS (cieniowanie.js), cała Polska, można po niej jeździć; „waw:1935|1945”: zdjęcia lotnicze z serwera m.st. Warszawy */
  const WAW = { 1935: "RASTER_FOTOPLAN_1935", 1945: "RASTER_ORTOFOTO_1945" }, WAWE = { 1900: "LINDLEY_2500_S", 1976: "FOTOSZKIC_1976", 1987: "FOTOSZKIC_1987", 1994: "FOTOSZKIC_1990_1994" }; // WAWE: plan Lindleya i późniejsze loty z drugiego serwera miasta
  const ARK25 = { o25a: [16, "1883–1911"], o25b: [16, "1931–1939"], o25c: [16, "1919–1944"] }, starZ = key => ARK25[String(key).slice(0, 4)]?.[0] || 14; // arkusze 1:25 000 złożone tylko dla miejsc z opowieści: ostrzejsze kafle
  const staraUrl = (key, u) => WAWE[key.slice(4)] && key.startsWith("waw:") ? `https://mapa.um.warszawa.pl/mapviewer/wms?DATASOURCE=dane_wawa&${WMS.replace("LAYERS=Raster", "LAYERS=" + WAWE[key.slice(4)])}&FORMAT=image/jpeg` : key.startsWith("waw:") ? `https://wms.um.warszawa.pl/serwis?${WMS.replace("LAYERS=Raster", "LAYERS=" + WAW[key.slice(4)])}&FORMAT=image/jpeg` : key === "topo" ? `https://mapy.geoportal.gov.pl/wss/service/img/guest/TOPO/MapServer/WMSServer?${WMS}&FORMAT=image/png` : key.startsWith("orto:") ? `https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/StandardResolutionTime?${WMS}&FORMAT=image/jpeg&TIME=${key.slice(5)}-01-01/${key.slice(5)}-12-31` : `pmtiles://${u}/p/${key}.pmtiles/{z}/{x}/{y}`;
  /* Usługa dawnych lotów oddaje czysto biały obraz, gdy piksel kafla ma około 19 m (kafel 512 px z z12) albo więcej. Lot bez własnego wycinka
     pokazujemy więc dopiero od kafli z13, a kadr schodzi co najmniej do LOT_ZOOM. Krok nie otwiera się na takim locie: jest do wyboru w pasku. */
  const LOT_KAFEL = 13, LOT_ZOOM = 12.6, lotZUslugi = (v, at) => String(v).startsWith("orto:") && !wyciety(v, at);
  /* Geoportal potrafi zerwać pojedyncze połączenie, a mapa nie pyta o taki kafel drugi raz i zostaje dziura. Kafel lotu ma jedną powtórkę po chwili. */
  const zPowtorka = u => { maplibregl.addProtocol("lot", async (q, { signal }) => {
    const wez = async () => { const r = await fetch(q.url.slice(6), { signal }); if (!r.ok) throw Error("GUGiK HTTP " + r.status); const data = await r.arrayBuffer(); if (data.byteLength < 6000) throw Error("GUGiK: pusty kafel"); return { data }; }; // czysto biały kafel 512 px ma niecałe 5 kB
    try { return await wez(); } catch (e) { if (!signal.aborted) await new Promise(r => setTimeout(r, 1200)); if (signal.aborted) throw e; return wez(); }
  }); return "lot://" + u; };
  /* Własne wycinki podkładów dla miejsc z opowieści, żeby krok nie zależał od cudzych serwerów: „klucz|lon,lat” → [plik, zachód, południe, wschód, północ, 1 gdy sięga poza granicę albo na morze, skrót treści, rok arkusza, przedruk starszej mapy: r rosyjskiej, a austriackiej, p pruskiej].
     Obrazki leżą w magazynie obok kafli (wysyła je mapgen/r2_obrazy.py), na stronie są tylko miniatury. Skrót w adresie pozwala trzymać plik w przeglądarce, a zmieniony obrazek i tak wczyta się od nowa.
     Robi je mapgen/nowe/podklady: dawne zdjęcia z arkuszy GUGiK, Warszawa z serwera miasta, dawne mapy z naszych plików albo wprost ze skanów arkuszy. Bez wpisu podkład idzie z sieci jak dotąd.
     Mapy 1:25 000 (pruskie „zmtb” i polskie „zwig”) istnieją tylko jako wycinki: gdzie nie ma wpisu, krok ich nie proponuje. */
  const ARK_1_25 = ["zmtb_1885", "zwig_1935", "zmtb_1940", "zwig_1944"], tylkoWycinek = v => ARK_1_25.includes(v);
  const WYCIETE = "data/podklady/wycinki.json"; let wyciete = {}, wycGotowe = false;
  const wycUrl = q => { if (!wycGotowe) { wycGotowe = true; maplibregl.addProtocol("wyc", async (r, { signal }) => { for (let i = 0; ; i++) { // magazyn przy dużym ruchu potrafi odmówić (429), więc są dwie powtórki
    try { const o = await fetch(`${window.PLOTS_CONFIG?.KAFLE_URL || ""}/podklady/${r.url.slice(6)}`, { signal }); if (o.ok) return { data: await o.arrayBuffer() }; throw Error("wycinek HTTP " + o.status); }
    catch (e) { if (signal.aborted || i > 1) throw e; await new Promise(k => setTimeout(k, 900 * (i + 1))); if (signal.aborted) throw e; } } }); } return `wyc://${q[0]}.webp?${q[6]}`; };
  const wyciety = (v, at) => { const q = at && wyciete[`${v}|${(+at[0]).toFixed(4)},${(+at[1]).toFixed(4)}`]; return q ? { u: wycUrl(q), m: `img/podklady/m/${q[0]}.webp`, c: [[q[1], q[4]], [q[3], q[4]], [q[3], q[2]], [q[1], q[2]]], brzeg: q[5], rok: q[7], przedruk: q[8] } : null; };
  const zWycinka = w => ({ type: "image", url: w.u, coordinates: w.c });
  /* Wycinek leży pod żywymi kaflami: widać go od razu, a kafle z sieci tylko dokładają szczegóły i okolicę. */
  function podspod(w) {
    if (w && map.getSource("op-wyc")) { if (podspod.u !== w.u) { map.getSource("op-wyc").updateImage({ url: w.u, coordinates: w.c }); } }
    else if (w) { map.addSource("op-wyc", zWycinka(w)); map.addLayer({ id: "op-wyc", type: "raster", source: "op-wyc", layout: { visibility: "none" }, paint: { "raster-fade-duration": 0 } }, map.getLayer("op-orto") ? "op-orto" : undefined); }
    if (w) podspod.u = w.u; vis("op-wyc", !!w);
  }
  /* Serwer zdjęć potrafi oddać czysto biały kafel zamiast błędu: wtedy zostaje sam wycinek. */
  const zywe = new Map(), zdjecieZ = u => window.MAPA_ZAPAS?.zdjecie(u) || u;
  const zyweOrto = at => { const [x, y] = wezel(at, 16), id = x + "/" + y; if (!zywe.has(id)) zywe.set(id, (async () => { try { const b = await createImageBitmap(await (await fetch(ORTO.replace("{z}", 16).replace("{x}", x).replace("{y}", y), { signal: AbortSignal.timeout(5000) })).blob()), c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0, 24, 24); b.close(); return g.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 < 3 && v < 248); } catch { return false; } })()); return zywe.get(id); };
  function stara(key, bb, at) {
    if ((tylkoWycinek(key) || /^(orto|waw):/.test(key || "")) && wyciety(key, at)) { vis("op-stara", false); return true; } // archiwalny lot i arkusz 1:25 000 w całości z wycinka
    if (tylkoWycinek(key)) { vis("op-stara", false); return false; }
    const u = stareAdres(key), wms = key === "topo" || String(key).startsWith("orto:"), rzezba = key === "nmt" && !!window.CIENIOWANIE;
    if (!key || (!wms && !rzezba && (!u || !window.pmtiles))) { vis("op-stara", false); return false; }
    if (staraK !== key || !map.getLayer("op-stara")) {
      if (map.getLayer("op-stara")) map.removeLayer("op-stara"); if (map.getSource("op-stara")) map.removeSource("op-stara");
      try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch (e) {}
      map.addSource("op-stara", rzezba ? CIENIOWANIE.zrodlo() : { type: "raster", tiles: [wms && key !== "topo" ? zPowtorka(staraUrl(key, u)) : staraUrl(key, u)], tileSize: wms ? 512 : 256, ...(wms ? { minzoom: key === "topo" ? 11 : LOT_KAFEL, maxzoom: 17 } : { maxzoom: starZ(key) }), ...(bb ? { bounds: bb } : {}), attribution: wms ? "© GUGiK" : "Archiwum Map Zachodniej Polski" });
      map.addLayer({ id: "op-stara", type: "raster", source: "op-stara", paint: { "raster-fade-duration": 200 } }, map.getLayer("op-v-f") ? "op-v-f" : undefined); staraK = key; }
    vis("op-stara", true); return true;
  }
  /* Krok z kilkoma obrazami tego samego miejsca (k.loty: [[klucz, podpis], …]): obrazy przenikają się same, w kółko, a dotknięcie zatrzymuje je na wybranym. */
  const LOTY = { t: 0, l: [], id: "", i: 0 }, lotId = v => "op-lot-" + v.replace(":", "-"), dawna = v => !/^(orto|waw|plan|nmt$|topo$|mapa$)/.test(v); // dawna: wydanie z archiwum map (kafle PMTiles)
  function lotyOff() { clearTimeout(LOTY.t); for (const v of LOTY.l) { if (map.getLayer(lotId(v))) map.removeLayer(lotId(v)); if (map.getSource(lotId(v))) map.removeSource(lotId(v)); } LOTY.l = []; LOTY.id = ""; }
  function lotyPokaz(v) {
    LOTY.i = LOTY.l.indexOf(v); LOTY.l.forEach((q, i) => { if (map.getLayer(lotId(q))) map.setPaintProperty(lotId(q), "raster-opacity", v !== "mapa" && i <= LOTY.i ? 1 : 0); });
    for (const b of ui?.pk.querySelectorAll("[data-op-v]") || []) b.setAttribute("aria-pressed", b.dataset.opV === v);
    storyLabelTone(aerialLabelBase(v)); if (map.getLayer("op-v-t") && (dawna(v) || /^(plan|topo)/.test(v))) { map.setPaintProperty("op-v-t", "text-color", "#1c1c1e"); map.setPaintProperty("op-v-t", "text-halo-color", "#fff"); map.setPaintProperty("op-v-t", "text-halo-width", 3); } // na gęstej starej mapie podpis potrzebuje mocnej obwódki
    if (map.getLayer("op-v-k")) { map.setPaintProperty("op-v-k", "circle-stroke-color", dawna(v) ? story.color || "#b4232f" : "#fff"); map.setPaintProperty("op-v-k", "circle-stroke-width", dawna(v) ? 3 : 2.5); } // białe kółko ginie na jasnej dawnej mapie
    window.PLOTS_PODKLAD_ZNAK?.story(v === "orto" ? "orto" : null, {}); syncPodklady(); lotyOpis();
  }
  /* Krok może opisać każdy obraz: [klucz, podpis, zdanie, [rok, mina, konflikt]]. Zdanie stoi w karcie, a Strażnik czasu pokazuje rok oglądanej mapy. */
  function lotyOpis() {
    const v = LOTY.l[LOTY.i], q = story?.steps[idx]?.k, l = q?.loty?.find(x => x[0] === v) || (v === "orto" ? ["orto", "Dziś", q?.dzis, ["Dziś", q?.dzisMina || "spokoj"]] : null), o = ui?.card.querySelector(".op-lo output");
    if (!l?.[2]) return; if (o) o.innerHTML = `<b>${esc(l[1])}</b> ${esc(l[2])}`;
    if (l[3]) sym?.czas({ rok: l[3][0], mina: l[3][1], konflikt: l[3][2] === true });
  }
  function lotyStop(on = !LOTY.stoi) { LOTY.stoi = on; ui?.card.querySelector(".op-lo")?.classList.toggle("op-stoi", on); clearTimeout(LOTY.t); if (!on) { lotyPokaz(LOTY.l[(LOTY.i + 1) % LOTY.l.length]); lotyDalej(); } }
  function lotyDalej() { clearTimeout(LOTY.t); LOTY.t = setTimeout(() => { if (!LOTY.l.length || !ui) return; if (!document.hidden) { const n = LOTY.l.length, k = LOTY.l.map((_, j) => (LOTY.i + 1 + j) % n).find(j => map.isSourceLoaded(lotId(LOTY.l[j]))); if (k != null && k !== LOTY.i) lotyPokaz(LOTY.l[k]); } lotyDalej(); }, story?.steps[idx]?.k?.dzis ? 5200 : 3600); }
  /* k.plany: [{ u: adres skanu, rogi: [[lon, lat] ×4], kad: [x0, y0, x1, y1] }]: dawny plan jako jeden z obrazów („plan0”, „plan1”…). kad (ułamki szerokości i wysokości) wycina samą mapę bez marginesów arkusza. */
  async function planLotu(id, q) {
    try { const im = new Image(); im.crossOrigin = "anonymous"; im.src = q.u; await im.decode(); const [a, b, c, d] = q.kad || [0, 0, 1, 1], W = im.naturalWidth, H = im.naturalHeight, k = document.createElement("canvas"); k.width = Math.round((c - a) * W); k.height = Math.round((d - b) * H);
      k.getContext("2d").drawImage(im, a * W, b * H, k.width, k.height, 0, 0, k.width, k.height); map.getSource(id)?.updateImage({ url: k.toDataURL("image/jpeg", .86), coordinates: q.rogi }); } catch { /* bez planu zostają pozostałe obrazy */ }
  }
  function lotyOn(step, p, on) {
    const id = story.id + "|" + step.title; if (LOTY.id === id) return; lotyOff(); LOTY.id = id; LOTY.stoi = calm(); LOTY.l = p.lista.filter(q => q.v !== "mapa").map(q => q.v);
    LOTY.l.forEach(v => { const wy = wyciety(v, p.at); if (wy) map.addSource(lotId(v), zWycinka(wy)); else if (v === "nmt") map.addSource(lotId(v), CIENIOWANIE.zrodlo());
      else if (v.startsWith("plan")) { const q = step.k.plany[+v.slice(4)]; map.addSource(lotId(v), { type: "image", url: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", coordinates: q.rogi }); planLotu(lotId(v), q); }
      else if (dawna(v)) { try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch (e) {} map.addSource(lotId(v), { type: "raster", tiles: [staraUrl(v, stareAdres(v))], tileSize: 256, maxzoom: starZ(v), attribution: "Archiwum Map Zachodniej Polski" }); }
      else map.addSource(lotId(v), { type: "raster", tiles: [v === "orto" ? zdjecieZ(ORTO) : staraUrl(v)], tileSize: v === "orto" ? 256 : 512, minzoom: 9, maxzoom: v === "orto" ? 19 : 18, attribution: v.startsWith("waw:") ? "© m.st. Warszawa" : "© GUGiK" });
      map.addLayer({ id: lotId(v), type: "raster", source: lotId(v), paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: calm() ? 0 : 1100 }, "raster-fade-duration": 0 } }, map.getLayer("op-v-f") ? "op-v-f" : undefined); });
    lotyPokaz(on); if (!calm() && on !== "mapa") lotyDalej();
  }
  function wizLayers() {
    if (map.getSource("op-v")) return;
    map.addSource("op-v", { type: "geojson", data: PUSTY, tolerance: .1 }); map.addSource("op-orto", { type: "raster", tiles: [zdjecieZ(ORTO)], tileSize: 256, maxzoom: 19, attribution: "© GUGiK" });
    const symbol = map.getStyle().layers.find(l => l.type === "symbol")?.id, g = t => ["in", ["geometry-type"], ["literal", [t, "Multi" + t]]], z = (a, b) => ["interpolate", ["linear"], ["zoom"], 5, ["*", a, ["get", "r"]], 9, ["*", b, ["get", "r"]]];
    map.addLayer({ id: "op-orto", type: "raster", source: "op-orto", layout: { visibility: "none" }, paint: { "raster-fade-duration": 200 } });
    window.MAPA_ZAPAS?.podZdjecie(map, "op-orto"); // na morzu i za granicą urzędowe zdjęcia się kończą
    if (Z.zab?.obszary) { map.addSource("op-zf", { type: "geojson", data: Z.zab.obszary }); map.addLayer({ id: "op-zf", type: "fill", source: "op-zf", layout: { visibility: "none" }, paint: { "fill-color": ["match", ["get", "z"], "pru", "#7fb6dc", "ros", "#f0a35e", "aus", "#6fbd85", "#ced4da"], "fill-opacity": .42 } }, symbol); }
    map.addLayer({ id: "op-v-f", type: "fill", source: "op-v", filter: g("Polygon"), paint: { "fill-color": ["get", "c"], "fill-opacity": ["coalesce", ["get", "o"], .9] } });
    map.addLayer({ id: "op-v-o", type: "line", source: "op-v", filter: g("Polygon"), paint: { "line-color": ["case", ["has", "ob"], ["get", "c"], "#fff"], "line-width": ["interpolate", ["linear"], ["zoom"], 5, ["case", ["has", "ob"], 1.6, .3], 13, .3, 14, .6, 15.5, 1.4], "line-opacity": .95 } });
    map.addLayer({ id: "op-v-h", type: "line", source: "op-v", filter: ["all", g("LineString"), ["has", "h"]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 9 } });
    map.addLayer({ id: "op-v-l", type: "line", source: "op-v", filter: g("LineString"), layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "c"], "line-width": ["coalesce", ["get", "w"], 1.5], "line-opacity": ["coalesce", ["get", "o"], .95] } });
    map.addLayer({ id: "op-v-a", type: "circle", source: "op-v", filter: ["all", g("Point"), [">", ["get", "r"], 0], ["has", "l"]], paint: { "circle-color": ["get", "c"], "circle-opacity": 0, "circle-radius": 7 } }); // kręgi: punktu można dotknąć
    map.addLayer({ id: "op-v-k", type: "circle", source: "op-v", minzoom: 13, filter: ["all", g("Point"), ["==", ["get", "r"], 0], ["has", "big"], ["has", "l"]], paint: { "circle-opacity": 0, "circle-radius": 24, "circle-stroke-color": "#fff", "circle-stroke-width": 2.5, "circle-stroke-opacity": .95 } }); // z lotu ptaka: obiekt w kółku, podpis obok
    map.addLayer({ id: "op-v-p", type: "circle", source: "op-v", filter: ["all", g("Point"), [">", ["get", "r"], 0]], paint: { "circle-color": ["get", "c"], "circle-opacity": ["coalesce", ["get", "o"], 1], "circle-radius": z(app.isMobile() ? .72 : 1, 1.9), "circle-stroke-color": "#fff", "circle-stroke-width": ["case", [">", ["get", "r"], 3], 1, 0] } });
    map.addLayer({ id: "op-v-t", type: "symbol", source: "op-v", filter: ["all", g("Point"), ["has", "l"]], layout: { "text-field": ["get", "l"], "text-font": ["Barlow Semi Condensed Medium"], "text-size": ["case", ["has", "big"], 16, 13], "text-max-width": 11, "text-line-height": 1.15, "text-letter-spacing": .012, "text-variable-anchor": ["top", "bottom", "left", "right", "center"], "text-radial-offset": ["interpolate", ["linear"], ["zoom"], 5, ["case", [">", ["get", "r"], 0], .8, 0], 9, ["case", [">", ["get", "r"], 0], ["max", .8, ["/", ["+", ["*", 1.9, ["get", "r"]], 3], 12]], 0], 12.5, ["case", [">", ["get", "r"], 0], ["max", .8, ["/", ["+", ["*", 1.9, ["get", "r"]], 3], 12]], 0], 13, ["case", [">", ["get", "r"], 0], ["max", .8, ["/", ["+", ["*", 1.9, ["get", "r"]], 3], 12]], ["case", ["has", "big"], 1.9, 0]]], "text-padding": 3, "text-allow-overlap": ["step", ["zoom"], false, 11, true] },
      paint: storyLabelPaint(false) });
    if (window.DROGI_NUMERY) { DROGI_NUMERY.obrazki(map); /* numery dróg i linii kolejowych jak na znakach */
      map.addLayer({ id: "op-v-n", type: "symbol", source: "op-v", filter: ["all", g("Point"), ["has", "tab"]], layout: { "text-field": ["get", "nr"], "text-font": ["Tablice Medium"], "text-size": 14, "icon-image": ["get", "tab"], "icon-text-fit": "both", "icon-text-fit-padding": [1, 3, 1, 3], "text-padding": 4 }, paint: { "text-color": ["case", ["==", ["get", "tab"], "tab-W"], "#111", "#fff"] } }); }
  }
  const SEQ = ["#f7feae", "#b7e6a5", "#7ccba2", "#46aea0", "#089099", "#00718b", "#045275"], DIV = ["#b35806", "#f1a340", "#fee0b6", "#f2f2f2", "#d8daeb", "#998ec3", "#542788"];
  function scheme(vals, div) {
    const a = [...vals.values()].map(o => o.value).filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return null;
    if (div) { const m = Math.max(...a.map(Math.abs)) || 1, q = [...a].map(Math.abs).sort((x, y) => x - y), t = [.35, .7, .92].map(p => q[Math.floor(p * (q.length - 1))] || m / 2);
      const br = [-t[2], -t[1], -t[0], t[0], t[1], t[2]]; return { br, cols: DIV, lab: [nf(-t[2], 1), "0", nf(t[2], 1)] }; }
    const br = [1, 2, 3, 4, 5, 6].map(i => a[Math.floor(i / 7 * (a.length - 1))]); return { br, cols: SEQ, lab: [nf(a[0], 1), nf(a[a.length >> 1], 1), nf(a[a.length - 1], 1)] };
  }
  const colorOf = (v, s) => { let i = 0; while (i < s.br.length && v > s.br[i]) i++; return s.cols[i]; };
  function paintMap(step, story) {
    if (!map.getSource("op-g")) return { vals: null, sc: null };
    map.removeFeatureState({ source: "op-g" });
    const G = GROUPS[story.groups], gc = G ? Object.fromEntries(G.list.map(x => [x[0], x[2]])) : {};
    let vals = null, sc = null;
    if (step.groups) { for (const f of Z.geo.features) { const g = G.of(f.properties.k); if (g != null) map.setFeatureState({ source: "op-g", id: f.properties.k }, { c: gc[g] }); } }
    else { vals = values(step.key); sc = scheme(vals, step.diverging); if (sc) for (const [k, o] of vals) if (Number.isFinite(o.value)) map.setFeatureState({ source: "op-g", id: k }, { c: colorOf(o.value, sc) }); }
    const me = window.PLOTS_GMINY?.current?.(); if (me && story.kind === "groups") map.setFeatureState({ source: "op-g", id: me }, { sel: true });
    return { vals, sc };
  }
  const setRec = fs => (obiekty = fs, map.getSource("op-rec"))?.setData({ type: "FeatureCollection", features: fs });
  /* Krok ze `skos` ogląda się z ukosa. Każdy inny lot i wyjście z opowieści prostują mapę, bo użytkownik sam jej nie wyprostuje. */
  let bliskiModel = false, modelZwiniety = false;
  /* W locie ziemia jest płaska, a potem wyrasta góra i środek kadru ucieka do góry. Gdy teren się wczyta, kamera spokojnie wraca na właściwe miejsce. */
  const osadz = (b, w, step) => {
    let n = 0, ile = 0, reka = false; const stop = () => { reka = true; }, cel = step.k.na || [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]; map.once("dragstart", stop); map.once("wheel", stop);
    const koniec = () => { clearInterval(t); map.off("dragstart", stop); map.off("wheel", stop); };
    const t = setInterval(() => {
      if (story?.steps[idx] !== step || reka || ++n > 40) return koniec();
      if (!map.getTerrain?.() || map.isMoving() || !map.isSourceLoaded(map.getTerrain().source)) return;
      const k = map.getContainer(), q = map.project(cel), x = q.x - (w.left + k.clientWidth - w.right) / 2, y = q.y - (w.top + k.clientHeight - w.bottom) / 2;
      if (++ile > 3 || Math.hypot(x, y) < 26) return koniec();
      map.panBy([x, y], { duration: calm() ? 0 : 600, essential: true });
    }, 160);
  };
  const zawez = (b, zoom, min) => { if (!(zoom < min)) return b; const s = 2 ** (zoom - min) / 2, x = (b[0][0] + b[1][0]) / 2, y = (b[0][1] + b[1][1]) / 2, dx = (b[1][0] - b[0][0]) * s, dy = (b[1][1] - b[0][1]) * s; return [[x - dx, y - dy], [x + dx, y + dy]]; };
  const flyTo = (b, z) => { // b.min: najmniejszy zoom kadru (dawny lot przy szerszym kadrze jest białą plamą)
    const step = story?.steps[idx], p = step?.k?.skos || 0, d = { duration: calm() ? 0 : 1600, essential: true, freezeElevation: true }, w = padding(); widok = [b, z]; if (b.min) b = zawez(b, map.cameraForBounds(b, { padding: w, maxZoom: z })?.zoom, b.min); // freezeElevation: teren 3D wolno włączyć w trakcie lotu, inaczej mapa staje
    if (!p) { map.fitBounds(b, { padding: w, retainPadding:false, maxZoom: z, pitch: 0, bearing: 0, ...d }); return; }
    const api=window.OPOWIESCI_KAMERA, k=map.getContainer();
    // Lokalny budynek: rzeczywisty zarys na obu pozycjach i cały ruch.
    const model=[].concat(step.k.sym || []).map(s=>api?.movingBuilding?.(s)).find(Boolean);
    const target=model || b, max=model ? Math.max(z,19.5) : z;
    const pose=api?.pose?.(target,max,p,w,k.clientWidth,k.clientHeight,bliskiModel);
    if(pose && step.k.kier!=null)pose.bearing=step.k.kier; // krok wybiera stronę świata, na którą patrzy
    if(pose){map.easeTo({...pose,padding:{top:0,bottom:0,left:0,right:0},...d});if(step.k.teren)osadz(b,w,step);}
    else map.fitBounds(target, { padding:w,retainPadding:false,maxZoom:max,pitch:0,bearing:0,...d });
  };
  const prosto = () => { if (!map.getPitch()) return; map.once("moveend", () => { if (!story && map.getPitch()) map.jumpTo({ pitch: 0, bearing: 0 }); }); map.easeTo({ pitch: 0, bearing: 0, duration: calm() ? 0 : 500 }); };

  /* ---------- karta ---------- */
  let ui = null, story = null, idx = 0, rtok = 0, wariant = null, wizTip = null, obiekty = null, punktyGotowe = false, przejscie = null, startSerial = 0;
  /* Pasek u góry: kreska to krok, a w długiej opowieści rozdział. Numer kreski, w której jesteśmy, potrzebny jest odtwarzaniu. */
  const kreski = () => { const n = story.steps.length, R = rozdzialy(story); return n <= 24 ? story.steps.map((_, i) => [i, i + 1]) : R.length > 1 ? R.map(([, i], j) => [j ? i : 0, R[j + 1]?.[1] ?? n]) : [[0, n]]; };
  const wKresce = ([a, b], i) => Math.max(0, Math.min(1, (i - a) / (b - a))) * 100 + "%";
  function pasek() { ui.pas.style.setProperty("--op-c", story.color); ui.pas.innerHTML = kreski().map(k => `<i style="flex-grow:${k[1] - k[0]}"><b style="width:${wKresce(k, idx + 1)}"></b></i>`).join(""); }
  function strzalki() { const [l, p] = ui.strz; l.hidden = !idx; p.hidden = idx >= story.steps.length - 1; p.classList.toggle("puls", !idx); }
  /* Odtwarzanie po bezczynności: zwykle 10 sekund, dłużej na tekst i zdjęcia.
     Lektor, otwarta karta miejsca i pierwszy przebieg symulacji mają pierwszeństwo. */
  let gra = false, graT = 0, graA = null, graOd = 0, graIle = 10000, graZostalo = 10000, graFotoDo = 0, graDotyk = false;
  // Dłuższym tekstom i sekwencjom zdjęć dajemy więcej czasu niż zwykłe 10 s, a ostatniemu krokowi jeszcze 5 s przed ekranem końca.
  const czasKroku = () => (idx >= story.steps.length - 1 ? 5000 : 0) + Math.min(34000, Math.max(10000, 4500 + 34 * [...ui.card.querySelectorAll(".op-sc>:is(h2,.op-t,.op-top)")].reduce((n,e)=>n+e.textContent.length,0), 6500 * Math.min(4,window.OPOWIESCI_KADR.ile())));
  function zegarGry() {
    if (!ui) return;
    const b = ui.card.querySelector(".op-gra");
    b.setAttribute("aria-pressed", String(gra));
    b.setAttribute("aria-label", gra ? "Wstrzymaj automatyczne odtwarzanie" : "Włącz automatyczne odtwarzanie");
    b.title = b.getAttribute("aria-label") + " (spacja)";
    b.innerHTML = ic(gra ? "pause" : "play") + '<span class="op-sek">'+(gra ? Math.ceil(graZostalo/1000)+" s" : "Auto")+'</span>';
  }
  function graj(on) {
    clearTimeout(graT); graA?.cancel(); graA = null; gra = !!on;
    if (!ui) return;
    zegarGry(); if (gra) graDalej();
  }
  function graDalej() {
    clearTimeout(graT); graA?.cancel(); graA = null;
    if (!gra || !ui || !story || przejscie || ui.card.getAttribute("aria-busy") === "true") return;
    graZostalo = graIle = czasKroku(); graOd = performance.now(); graFotoDo = graOd + 12000; zegarGry();
    const st = story, poz = idx, nr = kreski().findIndex(([a,b])=>idx>=a&&idx<b), k = kreski()[nr], b = ui.pas.children[nr]?.firstChild;
    const blokada = () => document.hidden || graDotyk || map.isMoving?.() || ui.card.getAttribute("aria-busy")==="true" || window.AsystentLektor?.speaking?.() || document.querySelector("dialog[open],[role=dialog][aria-modal=true]:not([hidden])") || punkty.otwarty() || window.ListaObiektow?.otwarta() || (!window.getSelection?.()?.isCollapsed && !!window.getSelection?.()?.anchorNode && ui.card.contains(window.getSelection().anchorNode)) || ui.pk?.dataset.open==="1" || ui.card.querySelector(".op-sym[data-op-cycle=pending]") || (performance.now()<graFotoDo && window.OPOWIESCI_KADR.loading?.());
    const tik = () => {
      if (!gra || !ui || story !== st || idx !== poz || przejscie) return;
      const teraz=performance.now(), dt=Math.min(500,Math.max(0,teraz-graOd)); graOd=teraz;
      if (blokada()) graZostalo = graIle;
      else graZostalo = Math.max(0,graZostalo-dt);
      if (b) b.style.width=wKresce(k,idx+1-graZostalo/graIle);
      const sec = ui.card.querySelector(".op-sek"); if(sec) sec.textContent=Math.ceil(graZostalo/1000)+" s";
      if (!graZostalo) {
        przewin(1,"X");
      } else graT=setTimeout(tik,250);
    };
    graT=setTimeout(tik,250);
  }
  const odnow = () => { if (gra) graDalej(); };
  const graGora = () => { if(graDotyk) { graDotyk=false; odnow(); } };
  /* Karty miejsc, „Zobacz na mapie” i „Wróć do opowieści” (opowiesci-punkty.js). */
  const punkty = window.OPOWIESCI_PUNKTY({ app, map, esc, ic, calm, wszystkie: () => STORIES, stan: () => ({ story, idx }), blisko: m => ui?.pk.miejsca?.find(x => x.l === m.l) || null, zbliz: m => zbliz(m), idz: i => go(i), otworz: (id, i) => open(id, i), wyjdz: () => leave(),
    lec: (b, z) => { mapaRuszona = true; flyTo(b, z); }, naKlase: c => tylkoKlasa(c), stop: () => przerwij(), pigulka: n => { const p = ui?.pig; if (!p) return; p.classList.toggle("ma", n >= 0); p.innerHTML = ic("list-bullets") + (n > 0 ? `Lista · ${nf(n)}` : "Lista"); } });
  /* Klasa wybrana na liście: na mapie zostają tylko jej obiekty, a pozostałe gminy bledną. */
  let krokD = null;
  function tylkoKlasa(c) {
    if (!story || !krokD) return; const m = x => String(x || "").toLowerCase(), leg = new Set((krokD.leg || []).map(q => m(q[0]))), F = krokD.feats || [];
    map.getSource("op-v")?.setData({ type: "FeatureCollection", features: c == null ? F : F.filter(f => !leg.has(m(f.properties.c)) || m(f.properties.c) === m(c)) });
    if (krokD.fill && map.getSource("op-g")) for (const f of Z.geo.features) { const k = krokD.fill(f.properties.k); if (k) map.setFeatureState({ source: "op-g", id: f.properties.k }, { c: c == null || m(k) === m(c) ? k : "#eceff1" }); }
  }
  /* Dane kroku dla listy: obiekty, legenda i kolory gmin albo ranking gmin według wskaźnika. */
  function daneKroku(st, step) {
    if (step.draw) return krokD ? { ...krokD, gminy: Z.geo?.features, nazwaGm: gmName } : { feats: obiekty };
    if (!step.key) return { feats: obiekty }; const G = GROUPS[st.groups], vals = values(step.key), sc = G ? null : scheme(vals, step.diverging), d = Z.defs.get(step.key) || {}, dig = v => d.digits ?? (Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0), u = d.unit && d.unit.length < 9 ? " " + d.unit.replace(/\.$/, "") : "";
    const P = [...vals].filter(([k, o]) => Number.isFinite(o.value) && Z.byK.get(k)).sort((a, b) => (step.dir || 1) * (b[1].value - a[1].value)).map(([k, o]) => { const g = G ? G.list.findIndex(x => x[0] === G.of(k)) : -1; return { n: gmName(k), o: (Z.typ.get(k) || "").replace(/^gmina /, ""), gm: "", c: G ? G.list[g]?.[2] || "#adb5bd" : colorOf(o.value, sc), k: g, w: nf(o.value, dig(o.value)) + u, F: [Z.byK.get(k)], ile: 1 }; });
    return { feats: obiekty, ranking: P, klasy: G ? G.list.map((x, i) => ({ kolor: x[2], nazwa: x[1], ile: P.filter(w => w.k === i).length })) : [] };
  }
  function chart(G, m, vals, step) {
    const ids = G.list.filter(([id]) => Number.isFinite(m[id]));
    if (!ids.length) return "";
    const d = Z.defs.get(step.key), u = d?.unit || "", dig = Math.max(...ids.map(([id]) => Math.abs(m[id]))) < 10 ? 2 : Math.max(...ids.map(([id]) => Math.abs(m[id]))) < 100 ? 1 : 0;
    const lo = Math.min(0, ...ids.map(([id]) => m[id])), hi = Math.max(0, ...ids.map(([id]) => m[id])), span = hi - lo || 1, x = v => (v - lo) / span * 100;
    const me = window.PLOTS_GMINY?.current?.(), mv = me ? vals.get(me)?.value : null, mg = me ? G.of(me) : null;
    return `<div class="op-ch"><h3>Mediana: typowa gmina w grupie${u ? ` (${esc(u)})` : ""}</h3>${ids.map(([id, lab, col]) => { const v = m[id], a = Math.min(x(0), x(v)), w = Math.abs(x(v) - x(0));
      return `<div class="op-r"><span>${esc(lab)}</span><i>${lo < 0 ? `<s style="left:${x(0)}%"></s>` : ""}<u style="left:${a}%;width:${w}%;background:${col}"></u></i><b>${nf(v, dig)}</b></div>`; }).join("")}
      ${me && Number.isFinite(mv) ? `<p class="op-me">${ic("map-pin")}<span><b>${esc(Z.names.get(me) || me)}</b>: ${nf(mv, dig)}${u ? " " + esc(u) : ""}${mg != null ? ` · grupa „${esc(G.list.find(x => x[0] === mg)?.[1] || "")}”` : ""}</span></p>` : ""}</div>`;
  }
  function legendG(G) { return `<div class="op-ch">${G.list.map(([id, lab, col]) => { const n = [...Z.pop.keys()].filter(k => G.of(k) === id).length; return `<div class="op-r"><span>${esc(lab)}</span><i><u style="left:0;width:100%;background:${col}"></u></i><b>${nf(n)}</b></div>`; }).join("")}<p class="op-src" style="margin-top:4px">Liczba gmin w grupie.</p></div>`; }
  const SZCZ = `<i class="op-szcz">Szczegółowa</i>`; // długa opowieść z symulacjami
  /* Długa opowieść ma rozdziały: spis jest otwarty na pierwszym kroku, a dalej otwiera go nazwa rozdziału nad tytułem. */
  const rozdzialy = st => st.steps.reduce((R, s, i) => { if (s.rozdz && s.rozdz !== R.at(-1)?.[0]) R.push([s.rozdz, i]); return R; }, []);
  const spisRozdz = st => { const R = rozdzialy(st); return R.length < 2 ? "" : `<nav class="op-roz" aria-label="Rozdziały" hidden>${R.map(([n, i], j) => `<button type="button" data-op-krok="${i}"${idx >= i && idx < (R[j + 1]?.[1] ?? 1e9) ? ' aria-current="true"' : ""}>${esc(n)}</button>`).join("")}</nav>`; };
  const head = (st, step) => `<div class="op-k">${ic(st.icon)}${step.rozdz ? `<button type="button" class="op-spb" aria-expanded="false" aria-label="Spis rozdziałów"><span>${esc(step.rozdz)}</span>${ic("caret-down")}</button>` : `<span>${esc(st.title)} · ${idx + 1}/${st.steps.length}</span>`}${st.szczeg && !idx ? SZCZ : ""}</div><h2 tabindex="-1">${esc(step.title)}</h2>${dateHtml(st)}${step.k?.skos ? `<button type="button" class="op-zoom3d" aria-pressed="${bliskiModel}">${ic("magnifying-glass")}${bliskiModel ? "Cały kadr" : "Zbliż model 3D"}</button>` : ""}`;
  const legHtml = (sc, d) => sc ? `<div class="op-leg" aria-hidden="true">${sc.cols.map(c => `<i style="background:${c}"></i>`).join("")}</div><div class="op-legt"><span>${sc.lab[0]}</span><span>${esc(d?.label || "")}</span><span>${sc.lab[2]}</span></div>` : "";
  /* Rekord na mapie: obiekty z pliku (albo gminy), przelot na pierwszy z nich, opis z danych. */
  async function recStep(st, step) {
    const r = step.rec; let feats = [], all = [];
    if (r.custom) { const k = (r.custom === "obwod" ? Z.perTop : Z.elTop)[0]; feats = [{ ...Z.byK.get(k), properties: { k } }]; }
    else { const d = await geojson(r.url); all = d?.features || []; feats = r.pick(all); }
    if (r.gm) feats = feats.map(f => { const lab = r.gm === "a" ? P(f).a : P(f).n, k = gmFind(lab, f.geometry?.type === "Point" ? f.geometry.coordinates : null), g = k && Z.byK.get(k);
      return g ? { type: "Feature", geometry: g.geometry, properties: { ...P(f), k } } : f; });
    if (!ui || story !== st || st.steps[idx] !== step) return null;
    if (!feats.length) return { html: "<p class=\"op-t\">Brak danych.</p>", src: step.src };
    const draw = feats.map((f, i) => ({ type: "Feature", geometry: f.geometry, properties: { _i: i, _l: i < 6 && r.lab ? r.lab(P(f)) : i === 0 && r.gm ? (Z.names.get(P(f).k) || "") : "" } }));
    // etykieta i punkt na środku wyspy albo gminy (przy małej skali poligon jest niewidoczny)
    for (const f of feats.slice(0, r.focus ? 1 : 3)) if (f.geometry.type !== "Point" && f.geometry.type !== "LineString" && f.geometry.type !== "MultiLineString") { const b = bboxOf(coordsOf(f.geometry)); draw.push({ type: "Feature", geometry: { type: "Point", coordinates: [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2] }, properties: { _i: 9, _l: "" } }); }
    setRec(draw);
    if (r.poland) flyTo(POLAND, 6); else { const cs = coordsOf(feats[0].geometry), b = bboxOf(cs), e = cs.length === 1 ? .004 : 0; flyTo([[b[0][0] - e, b[0][1] - e], [b[1][0] + e, b[1][1] + e]], r.z || 11); }
    return { html: `<p class="op-t">${step.text(feats, all)}</p>`, src: step.src };
  }
  /* Rekord w liczbach: kartogram wskaźnika, gmina z rekordem obrysowana i pokazana z bliska, pierwsza piątka i miejsce wybranej gminy. */
  function topStep(st, step) {
    const { vals, sc } = paintMap(step, st), d = Z.defs.get(step.key) || {}, u = step.u ? (/^%/.test(step.u) ? "" : " ") + step.u : d.unit ? " " + d.unit.replace(/\.$/, "") : "";
    const arr = [...vals].filter(([, o]) => Number.isFinite(o.value)).sort((a, b) => step.dir * (b[1].value - a[1].value));
    if (!arr.length) return { html: "<p class=\"op-t\">Brak danych.</p>" };
    const dig = v => d.digits ?? (Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0), fv = v => nf(v, dig(v));
    const [k1, o1] = arr[0], med = median(arr.map(x => x[1].value)), g = Z.byK.get(k1);
    map.setFeatureState({ source: "op-g", id: k1 }, { sel: true });
    if (g) { const b = bboxOf(coordsOf(g.geometry)); setRec([{ type: "Feature", geometry: { type: "Point", coordinates: Z.ctr[k1] || [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2] }, properties: { _i: 0, _l: gmName(k1) } }]); flyTo(b, 8.6); }
    const me = window.PLOTS_GMINY?.current?.(), mi = me ? arr.findIndex(x => x[0] === me) : -1;
    const typ = k => (Z.typ.get(k) || "").replace(/^gmina /, "");
    return { html: `<p class="op-t"><b>${esc(gmName(k1))}</b> (${esc(typ(k1))}): <b>${fv(o1.value)}${esc(u)}</b>. Typowa gmina w Polsce ma ${fv(med)}${esc(u)}.</p>
      <ol class="op-top">${arr.slice(0, 5).map(([k, o]) => `<li><span>${esc(gmName(k))} <small>${esc(typ(k))}</small></span><b>${fv(o.value)}</b></li>`).join("")}</ol>
      ${mi >= 0 ? `<p class="op-me">${ic("map-pin")}<span><b>${esc(gmName(me))}</b>: ${fv(arr[mi][1].value)}${esc(u)} · ${mi + 1}. miejsce z ${nf(arr.length)}</span></p>` : ""}
      <p class="op-src" style="margin:2px 0 6px">${esc(d.label || "")}</p>${legHtml(sc, d)}`, src: d.source };
  }
  /* Symulacje opowieści szczegółowych (opowiesci-symulacje.js): własne warstwy, sprzątane przed każdym krokiem. */
  /* źródło kafli dawnej mapy dla symulacji (np. „rosnie”: miasto wyrasta na mapie sprzed budowy) */
  const dawneKafle = key => { const u = stareAdres(key); if (!u || !window.pmtiles) return null; try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch (e) {} return { type: "raster", tiles: [staraUrl(key, u)], tileSize: 256, maxzoom: starZ(key), attribution: "Archiwum Map Zachodniej Polski" }; };
  const sym = window.OPOWIESCI_SYM?.({ map, dawneKafle, ic, esc, json: u => geojson(u), bezRuchu: () => bezRuchu(), po: () => { dopasuj(); wiecej(); } });
  const vis = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  /* Widok z ukosa sięga za granicę, gdzie ortofotomapa ma czarne kafle. Zasłania je jasna plama wzdłuż dokładnej granicy; od morza zostaje otwarta. */
  let maskaDane = null, maskaChce = false; // rzeźba terenu poza Polską jest czarna, więc maska leży wtedy nad nią
  const maskaNad = () => { if (map.getLayer("op-stara") && map.getLayer("op-v-f")) map.moveLayer("op-maska", "op-v-f"); };
  const maska = async on => { maskaChce = on; if (!on || map.getLayer("op-maska")) { if (on) maskaNad(); return vis("op-maska", on); }
    maskaDane ??= fetch("data/opowiesci/granica_panstwa.json").then(r => r.json()).then(j => { const L = Object.fromEntries(j.features.map(f => [f.properties.k, f.geometry.coordinates])), w = [...L.cz, ...L.sk, ...L.ua, ...L.by, ...L.lt, ...L.ru, [19.6435, 57], [14.2261, 57], ...L.de]; w.push(w[0]);
      return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[0, 42], [40, 42], [40, 62], [0, 62], [0, 42]], w] } }; }).catch(() => (maskaDane = null));
    const g = await maskaDane; if (!g || !maskaChce || !map.getLayer("op-orto") || map.getSource("op-maska")) return;
    const po = map.getStyle().layers, i = po.findIndex(l => l.id === "op-orto"); map.addSource("op-maska", { type: "geojson", data: g, tolerance: .05 }); map.addLayer({ id: "op-maska", type: "fill", source: "op-maska", paint: { "fill-color": "#e7ebe4", "fill-antialias": false } }, po[i + 1]?.id); maskaNad(); };
  /* Podkład kroku o jednym miejscu: dzisiejsza mapa, zdjęcie z lotu ptaka i dawne mapy tej okolicy. Gdzie mamy starą mapę, wczytuje się od razu.
     Arkusze 1:25 000 mają własny wycinek dla każdego miejsca (data/podklady/wycinki.json); data/opowiesci/wycinki.json: dodatkowo dawne zdjęcia lotnicze
     „opowieść|tytuł kroku” → [obrazek, klucz dla stara(), rok, środek, szerokość kadru w km] */
  const WYCINKI = "data/opowiesci/wycinki.json";
  const wezel = ([x, y], z) => { const n = 2 ** z, r = y * Math.PI / 180; return [Math.floor((x + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)]; };
  function miejsce(step, d) { // środek i szerokość kadru w km, o ile krok pokazuje jedno miejsce, a nie pół Polski
    const k = step.k, at = k?.at || (Array.isArray(k?.na) ? k.na : null); if (at) return { at, km: (k.orto ? k.km : k.mapa || k.km * 4) || 3 };
    const v = d?.view; if (!v) return null; const km = (v[1][0] - v[0][0]) * 68; return km < 45 ? { at: [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2], km } : null; }
  /* Miejsca kroku, do których można zajrzeć z bliska: nazwane punkty w Polsce o znanym położeniu. Bez krain, potraw i ludzi, których punkt pokazuje tylko okolicę. */
  const BEZ_BLISKA = new Set("graniczymy pojezierza gatunki lodowiec puszcze gleby lasy tablice pogoda rowery rolnictwo deszcz swieta jedzenie".split(" "));
  const OGOLNE = /^(Podhale|Beskidy|Tatry|Kaszuby|Suwalszczyzna|Krakowskie|Opolszczyzna|Zatoka|Pojezierze|Bieszczady|Śląsk$|Biebrza|Nad Bzur)/, ROZLEGLE = /Jezior|Śniardwy|Mamry|Miedwie|Łebsko|Kanał|doliny/;
  const cyfry = x => (String(+x.toFixed(6)).split(".")[1] || "").length;
  function miejscaKroku(st, step, feats) {
    if (st.kind !== "wiz" || BEZ_BLISKA.has(st.id) || step.bezPodkladu || step.k?.bezBliska) return [];
    const m = []; for (const f of feats || []) { const q = f.properties || {}, l = String(q.l || ""); if (f.geometry?.type !== "Point" || !l || !q.r && !q.big || q.bz || q.blisko || OGOLNE.test(l) || m.some(x => x.l === l)) continue;
      const c = f.geometry.coordinates.slice(0, 2); if (!window.MunicipalityContext.local(...c)) continue;
      m.push({ c, l, km: ROZLEGLE.test(l) ? 9 : Math.max(...c.map(cyfry)) < 3 ? 4 : 1.8 }); }
    return m.length > 14 ? [] : m;
  }
  let blisko = null, blNowe = false; // miejsce wybrane z kilku; blNowe: właśnie wybrane, mapa ma tam podlecieć
  function zbliz(m) { blisko = m; blNowe = true; wariant = null; punkty.zamknij(); render(); window.Track?.("opowiesc-blisko", { id: story.id }); }
  // Dodatkowe wydania lokalne z katalogu PMTiles: sam prostokąt zasięgu
  // nie wystarcza (może mieć dziury), sprawdzamy kafel miejsca przed wyborem.
  const INDEX_MAP = "data/stare/p/index.json", sprawdzoneKafle = new Map();
  async function kafelIstnieje(q, at) {
    const u = stareAdres(q.v); if (!u || !window.pmtiles) return false;
    const z = q.z || 14, [x, y] = wezel(at, z), key = [q.v,z,x,y].join("/");
    if (sprawdzoneKafle.has(key)) return sprawdzoneKafle.get(key);
    if (!archiwa.has(q.v)) archiwa.set(q.v, new pmtiles.PMTiles(`${u}/p/${q.v}.pmtiles`));
    const task = archiwa.get(q.v).getZxy(z,x,y).then(t => !!t?.data?.byteLength).catch(() => false);
    sprawdzoneKafle.set(key, task);
    if (sprawdzoneKafle.size > 256) sprawdzoneKafle.delete(sprawdzoneKafle.keys().next().value);
    return task;
  }
  /* data/opowiesci/zasieg_arkuszy.json: wydanie → wiersz kafli z13 → [[od, do], …] dla pozostałych wydań (robi go mapgen/nowe/podklady/zasieg_arkuszy.py).
     Dzięki niemu wybór podkładu nie pyta magazynu, a arkusz ucięty w środku kadru zostaje w pasku, ale nie otwiera kroku. */
  const ARKUSZE = "data/opowiesci/zasieg_arkuszy.json";
  const arkuszMa = (r, x, y) => !!r?.[y]?.some(q => q[0] <= x && q[1] >= x);
  function pelnyKadr(r, [x, y], km) {
    if (!r) return true; const a = wezel([x - km / 136, y + km * .4 / 111], 13), b = wezel([x + km / 136, y - km * .4 / 111], 13); let n = 0, ma = 0;
    for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) { n++; if (arkuszMa(r, i, j)) ma++; }
    return ma >= n * .85;
  }
  /* Mapa 1:300 000 z bliska to kilka wielkich liter: każde wydanie ma najmniejszy kadr zależny od skali. */
  /* Wycinek arkusza 1:25 000 ma najwyżej kilkanaście kilometrów szerokości. W szerszym kroku nie otwiera widoku sam, a wybrany z paska przybliża mapę tak, żeby nie było widać jego brzegu.
     Mapa 1:100 000 w widoku szerszym niż kilkanaście kilometrów jest nieczytelna, więc też czeka w pasku. */
  function kadrArkusza(v, o, km) { if (!tylkoWycinek(v)) return { pelny: km <= 12 }; const ile = (o.c[1][0] - o.c[0][0]) * 68 / 2.85; const miesci = ile * (innerWidth < 760 ? .76 : 1.1); /* na telefonie widok jest wyższy niż szerszy */ return Math.max(2.4, Math.min(km * 1.6, 30)) > miesci ? { kmo: Math.min(miesci, ile), pelny: km <= ile * 1.25 } : { pelny: true }; }
  const skalaArk = v => v === "wiel_1736" ? 200 : +(/^[a-z]+(\d{2,3})_\d{4}$/.exec(v)?.[1] || 0), kmArk = v => { const s = skalaArk(v); return s >= 300 ? 10 : s >= 200 ? 6 : s >= 75 ? 4 : 0; };
  // Czekamy tylko chwilę na dodatkowe serwisy; istniejące mapy z lokalnym
  // indeksem zawsze działają także przy chwilowo niedostępnym Geoportalu.
  const zLimitem = (task, ms, fallback) => new Promise(resolve => {
    const t = setTimeout(() => resolve(fallback),ms);
    Promise.resolve(task).then(result => { clearTimeout(t); resolve(result); }, () => { clearTimeout(t); resolve(fallback); });
  });
  /* Archiwalne loty z Geoportalu dochodzą w tle: tekst, zdjęcie i pasek nigdy na nie nie czekają. Odpowiedź zostaje w pamięci,
     więc zmiana podkładu ani powrót do kroku nie pytają drugi raz. Pusta (awaria) nie zostaje, żeby można było spróbować znowu. */
  const LOTY_CZAS = 4000, lotyMiejsc = new Map();
  function lotyMiejsca(klucz, pytaj) {
    let q = lotyMiejsc.get(klucz); if (q) return q;
    q = { od: performance.now(), wynik: null }; lotyMiejsc.set(klucz, q); if (lotyMiejsc.size > 96) lotyMiejsc.delete(lotyMiejsc.keys().next().value);
    q.task = Promise.resolve().then(pytaj).catch(() => []).then(r => { if (!r.length) lotyMiejsc.delete(klucz); return q.wynik = r; });
    return q;
  }
  async function podklady(st, step, d) {
    if (step.bezPodkladu || d?.bezPodkladu || wlasny(step, d) === "inny") return null; // krok ma własny przełącznik
    let m = step.k?.wybor ? null : miejsce(step, d); // k.wybor: kilka miejsc obok siebie, najpierw „Z bliska”
    if (!m && d) { const M = miejscaKroku(st, step, d.feats); if (blisko) m = { at: blisko.c, km: blisko.km, z: 1, wroc: M.length > 1 }; else if (M.length === 1) m = { at: M[0].c, km: M[0].km, z: 1 }; else if (M.length) return { wybor: M, at: M[0].c, lista: [] }; }
    if (!m || m.at[0] < 14 || m.at[0] > 24.2 || m.at[1] < 49 || m.at[1] > 54.9) return null;
    wyciete = await geojson(WYCIETE).catch(() => ({})) || {};
    const model = window.OPOWIESCI_PODKLADY, era = model?.timeFor(st,step,d?.html);
    if (step.k?.loty) { const lista = [...step.k.loty.filter(([v]) => (v !== "nmt" || window.CIENIOWANIE) && (!tylkoWycinek(v) || wyciety(v, m.at))).map(([v, n]) => ({ v, n })), ...(step.k.bezOrto ? [] : [{ v: "orto", n: "Dziś" }]), { v: "mapa", n: "Mapa" }]; return { ...m, km: step.k.km || m.km, lista, loty: 1, era, start: model?.pickSequence(lista,era) || lista[0].v }; }
    const [wyc, indeks, ark] = await Promise.all([geojson(WYCINKI), geojson(INDEX_MAP).catch(() => ({})), geojson(ARKUSZE).catch(() => ({}))]), [x, y] = wezel(m.at, 13), kadr = Math.max(2.4, Math.min((m.km || 2) * 1.6, 30));
    const w0 = wyc?.[st.id + "|" + step.title], w = w0 && Math.hypot((w0[3][0]-m.at[0])*68,(w0[3][1]-m.at[1])*111) <= Math.max(.4, w0[4]/2) ? w0 : null;
    const l = [wlasny(step, d) === "pola" ? { v: "pola", n: "Pola" } : { v: "mapa", n: "Dziś" }, { v: "orto", n: "Z lotu ptaka" }];
    const dodaj = q => { if (!l.some(a => a.v === q.v || (a.rok === q.rok && a.v.startsWith("orto:") === q.v.startsWith("orto:")))) l.push(q); };
    for (const k of [...ARK_1_25, "plwig100_1935"]) { const o = step.k?.bez === k ? null : wyciety(k, m.at); if (o?.rok) dodaj({ v: k, n: String(o.rok), rok: o.rok, stara: 1, ...kadrArkusza(k, o, m.km || 2) }); }
    if (w && w[1] !== "topo" && (!tylkoWycinek(w[1]) || wyciety(w[1], w[3]))) dodaj({ v: w[1], n: w[1].startsWith("orto:") ? "Lot " + w[2] : String(w[2]), rok: w[2], im: w[0], stara: 1, km: w[4], wat: wyciety(w[1], w[3]) ? w[3] : null });
    let loty = null, arkusze = [];
    if (model && era && !era.today) {
      // Zweryfikowane dodatkowe arkusze dla epoki, np. 1953/1956/1965,
      // zamiast poprzestawać na ogólnopolskiej mozaice 1885.
      const extra = model.exactCatalog(indeks,m.at,window.PLOTS_PODKLAD_ZNAK?.resolve)
        .filter(q => q.v !== step.k?.bez && (!ark?.[q.v] || arkuszMa(ark[q.v], x, y)) && !l.some(a => a.rok === q.rok && !a.v.startsWith("orto:")))
        .map(q => ({ ...q, skala: skalaArk(q.v), km: kmArk(q.v) || undefined, pelny: pelnyKadr(ark?.[q.v], m.at, Math.max(kadr, kmArk(q.v))) }))
        .sort((a,b) => model.compare(a,b,era));
      const shows = []; for (const q of extra) { if (!shows.some(a => a.rok === q.rok)) shows.push(q); if (shows.length >= 8) break; }
      // Archiwalne loty dobieramy tylko według jawnych ramki/roku oraz
      // dostępnego piksela WMS; przy błędzie nadal mamy lokalne archiwa.
      const ortoAPI = window.PLOTS_ORTOFOTO_ROCZNIK, point = {lng:m.at[0],lat:m.at[1],z:16};
      const znane = new Set(l.map(a => a.v)), archive = async () => {
        const years = await ortoAPI.years(point,16);
        const choices = years.map(rok => ({v:"orto:"+rok,n:"Lot "+rok,rok,stara:1,km:1.6})).filter(q => !znane.has(q.v)).sort((a,b)=>model.compare(a,b,era)).slice(0,3);
        return (await Promise.all(choices.map(async q => ["coverage","confirmed"].includes((await ortoAPI.getArchive(point,q.rok)).status) ? q : null))).filter(Boolean);
      };
      if (ortoAPI && era.to >= 1990 && era.from < new Date().getFullYear()-1) loty = lotyMiejsca([st.id, step.title, m.at, era.from, era.to].join("|"), archive);
      arkusze = (await Promise.all(shows.map(q => ark?.[q.v] ? q : zLimitem(kafelIstnieje(q,m.at),3400,false).then(ok=>ok?q:null)))).filter(Boolean);
    }
    for (const q of [...arkusze, ...(loty?.wynik || [])]) dodaj(q);
    { const v = step.k?.pk; if (v && !l.some(q => q.v === v) && dawna(v) && /_\d{4}$/.test(v)) { const rok = +(step.k.pkn || v.slice(-4)) || +v.slice(-4), i = l.findIndex(q => q.stara && q.rok === rok); if (i >= 0) l.splice(i, 1); l.push({ v, n: step.k.pkn || v.slice(-4), rok, stara: 1, kmo: step.k.pkm }); } } // dawny arkusz wskazany przez krok zastępuje mniej dokładny z tego samego roku
    const dawne = l.filter(q => q.stara).sort((a,b) => a.rok-b.rok);
    const lista = [l[0], l[1], ...dawne, { v: "topo", n: "Topograficzna" }]; if (window.CIENIOWANIE) lista.splice(2, 0, { v: "nmt", n: "Rzeźba", km: Math.max(.6, Math.min(m.km || 2, 12)) });
    const ownAnimation = [].concat(step.k?.sym || []).some(q => ["mapy","plan","miasto","rosnie","bryla","przejazd","kronika","profil","miara"].includes(q.typ));
    const widac = lista.filter(q => !lotZUslugi(q.v, q.wat || m.at)); // lot bez naszego wycinka bywa ucięty w kadrze albo pusty, więc zostaje do wyboru w pasku
    let start = model?.pick(widac,era,{pk:step.k?.pk,fields:wlasny(step,d)==="pola",preferPhoto:!!(step.k?.orto || step.v0==="orto" || step.k?.pk==="orto" || blisko),ownAnimation}) || lista.find(q=>q.v===step.k?.pk)?.v || (step.v0==="orto"||blisko?"orto":lista[0].v);
    /* Krok o jednym miejscu, który miałby stać na samej jasnej mapie (las, pole, łąka: gładkie tło), otwiera się na naszym zdjęciu z lotu ptaka. */
    const lot = start !== "orto" && !step.k?.sym && !ownAnimation && wyciety("orto", m.at), polKm = (m.km || 2) / 2;
    if (lot && (window.MAPA_ZAPAS?.brak() || start === "mapa" && step.k?.pk !== "mapa" && (m.km || 2) <= 5 && lot.c[1][0] - m.at[0] > polKm / 68 && m.at[0] - lot.c[0][0] > polKm / 68)) start = "orto";
    return { ...m, lista, start, era, krok: st.id + "|" + step.title, czeka: loty && !loty.wynik ? loty : null };
  }
  /* Własny przełącznik kroku: samo zdjęcie z lotu ptaka albo pola zastępuje pasek podkładów, inne wybory (lata, gatunki) zostają w karcie. */
  const wlasny = (step, d) => { if (step.k) return ""; const v = [...(d?.html || "").matchAll(/data-op-v="([^"]*)"/g)].map(x => x[1]); return !v.length ? "" : v.every(x => x === "orto" || x === "mapa") ? "orto" : v.every(x => x === "orto" || x === "pola") ? "pola" : "inny"; };
  const opisPodkladu = q => q.v === "pola" ? "Pola w kolorach" : q.v === "mapa" ? "Dzisiejsza mapa" : q.v === "orto" ? "Dzisiejsze zdjęcie z lotu ptaka" : q.v === "nmt" ? "Rzeźba terenu z lidaru" : q.v.startsWith("waw:") ? `Zdjęcie lotnicze z ${q.v.slice(4)} r.` : q.v === "topo" ? "Mapa topograficzna z końca XX w." : q.v.startsWith("plan") ? `Dawny plan: ${q.n}` : q.v.startsWith("orto:") ? `Zdjęcie lotnicze z ${q.rok} r.` : `Mapa z ${q.rok} r.`;
  const podkladGuzik = (q, on) => `<button type="button" data-op-v="${q.v}" aria-pressed="${q.v === on}" aria-label="${esc(opisPodkladu(q))}"><i>${q.v === "mapa" || q.v === "pola" ? ic("map-trifold") : `<img data-pk="${q.v}" alt=""${q.im ? ` src="img/wycinki/${q.im}.webp"` : ""}>`}</i>${esc(q.n)}</button>`;
  const podkladHtml = (p, on) => p.wybor ? `<b>Z bliska</b>${p.wybor.map((m, i) => `<button type="button" data-op-bl="${i}" aria-label="Zobacz z bliska: ${esc(m.l)}"><i><img data-pk="orto" data-at="${m.c}" alt=""></i>${esc(m.l)}</button>`).join("")}` : `<div class="op-pk-head"><b>Podkład mapy</b><button type="button" class="op-pk-close" aria-label="Zamknij wybór podkładu">×</button></div>${p.wroc ? `<button type="button" data-op-bl="-1" aria-label="Wróć do wszystkich miejsc"><i>${ic("caret-left")}</i>Wszystkie</button>` : ""}${p.lista.map(q => podkladGuzik(q, on)).join("")}`;
  /* Miniatury to kafelki tych samych map, więc zawsze pokazują opisywane miejsce. */
  const miniatury = new Map(), archiwa = new Map();
  async function miniatura(v, at) {
    const id = v + at; if (miniatury.has(id)) return miniatury.get(id);
    if (v.startsWith("plan")) return story?.steps[idx]?.k?.plany?.[+v.slice(4)]?.u || "";
    const u = stareAdres(v), wy = wyciety(v, at); let w = "";
    if (wy) w = wy.m;
    else if (v === "orto") { const [x, y] = wezel(at, 16); w = ORTO.replace("{z}", 16).replace("{x}", x).replace("{y}", y); }
    else if (v === "nmt") { const [x, y] = wezel(at, 14); w = await CIENIOWANIE.obraz(14, x, y); }
    else if (v === "topo" || /^(orto|waw):/.test(v)) { const [x, y] = [at[0] * 111319.49, Math.asinh(Math.tan(at[1] * Math.PI / 180)) * 6378137]; w = staraUrl(v).replace("{bbox-epsg-3857}", [x - 900, y - 900, x + 900, y + 900].join()).replace("WIDTH=512&HEIGHT=512", "WIDTH=160&HEIGHT=160"); }
    else if (u && window.pmtiles) { const q = (await geojson(INDEX_MAP).catch(()=>({})))?.[v], z = Math.min(14, q?.z?.[1] || 14), [x, y] = wezel(at, z); if (!archiwa.has(v)) archiwa.set(v, new pmtiles.PMTiles(`${u}/p/${v}.pmtiles`)); const t = await archiwa.get(v).getZxy(z, x, y).catch(() => null); if (t) w = URL.createObjectURL(new Blob([t.data])); }
    if (w) miniatury.set(id, w); return w;
  }
  function zwinPodklady(focus=false) {
    const e=ui?.pk;if(!e||e.dataset.open!=="1")return false;
    e.dataset.open="0";syncPodklady();
    if(focus)window.PLOTS_PODKLAD_ZNAK?.pickerFocus?.();
    return true;
  }
  function wyborPodkladow() {
    const e=ui?.pk;if(!e||e.hidden||e.dataset.compact!=="1")return;
    if(e.dataset.open==="1"){zwinPodklady();return;}
    e.dataset.open="1";syncPodklady();
    const b=e.querySelector("[aria-pressed=true]");b?.scrollIntoView?.({block:"nearest"});
    b?.focus?.({preventScroll:true});
  }
  function syncPodklady() {
    const e=ui?.pk;if(!e)return;const api=window.PLOTS_PODKLAD_ZNAK;
    const compact=app.isMobile()&&!e.hidden&&!!e.warianty?.lista?.length&&typeof api?.picker==="function";
    e.dataset.compact=compact?"1":"0";
    if(!compact)e.dataset.open="0";
    const on=e.querySelector("[data-op-v][aria-pressed=true]"),q=e.warianty?.lista?.find(x=>x.v===on?.dataset.opV);
    api?.picker?.(compact?{label:q?.n||"Podkład",controls:e.id,open:e.dataset.open==="1",toggle:wyborPodkladow}:null);
  }
  const klikPozaPodkladami=e=>{if(ui?.pk.dataset.open==="1"&&!e.target.closest?.(".op-pk,.plots-podklad-znak"))zwinPodklady();};
  /* Podkłady, które doszły później, wchodzą na swoje miejsce w pasku: stare przyciski, ich miniatury i otwarta lista zostają. */
  function dolozPodklady(p, on, st) {
    const e = ui?.pk, B = [...e?.querySelectorAll("[data-op-v]") || []], sa = new Set(B.map(b => b.dataset.opV));
    if (!B.length || !p.krok || e.warianty?.krok !== p.krok || String(e.warianty.at) !== String(p.at) || !e.warianty.wroc !== !p.wroc || [...sa].some(v => !p.lista.some(q => q.v === v))) return;
    let po = null; for (const q of [...p.lista].reverse()) { const b = B.find(b => b.dataset.opV === q.v); if (b) { po = b; continue; } if (po) po.insertAdjacentHTML("beforebegin", podkladGuzik(q, on)); else B.at(-1).insertAdjacentHTML("afterend", podkladGuzik(q, on)); po = e.querySelector(`[data-op-v="${q.v}"]`); }
    e.dataset.id = idPaska(p, st); wstawMiniatury(p.at);
  }
  const idPaska = (p, st) => p ? st.id + p.at + p.lista.map(q => q.v) + (p.wybor ? p.wybor.map(m => m.l) : "") + !!p.wroc : "";
  function pasekPodkladow(p, on, st) {
    const e = ui?.pk; if (!e) return; const id = idPaska(p, st);
    if (e.dataset.id !== id) { e.scrollLeft=0;e.dataset.open="0"; } e.miejsca=p?.wybor;e.warianty=p;
    e.hidden=!p;if(!p){e.dataset.id="";e.dataset.open="0";syncPodklady();return;}
    e.style.setProperty("--op-c",st.color);
    if (e.dataset.id !== id) { e.dataset.id=id;e.innerHTML=podkladHtml(p,on);wstawMiniatury(p.at); } else for(const b of e.querySelectorAll("[data-op-v]"))b.setAttribute("aria-pressed",b.dataset.opV===on);
    syncPodklady();
    const b=e.querySelector("[aria-pressed=true]");if(b&&e.dataset.compact!=="1")e.scrollTo({left:b.offsetLeft-e.clientWidth/2+b.offsetWidth/2,behavior:"instant"});
  }
  function wstawMiniatury(at) { for (const im of ui?.pk.querySelectorAll("[data-pk]:not([src])") || []) miniatura(im.dataset.pk, im.dataset.at ? im.dataset.at.split(",").map(Number) : at).then(u => { if (u) im.src = u; }).catch(() => {}); }
  /* Wiersz legendy, za którym stoją obiekty albo gminy, otwiera ich listę. */
  const legenda = d => { const l = d.leg; if (!l?.length) return ""; const n = window.ListaObiektow.policz({ ...d, gminy: Z.geo?.features }).klasy, ma = n.filter(Boolean).length > 1;
    return `<ul class="op-lg${ma ? " op-lgk" : ""}">${l.map(([c, t], i) => `<li>${ma && n[i] ? `<button type="button" data-op-klasa="${i}"><i style="background:${c}"></i><span>${esc(t)}</span><small>${nf(n[i])}</small></button>` : `<i style="background:${c}"></i>${esc(t)}`}</li>`).join("")}</ul>`; };
  /* Krok z gotowego zbioru: kolory gmin, obiekty, podkład i widok; ponowne rysowanie z innym wariantem (rok, zdjęcie lotnicze) zostawia mapę w miejscu. */
  async function wizStep(st, step, my, doszly) {
    const kam = map.getCenter(), wst = step.k ? await podklady(st, step) : null, wyb = wst ? (wst.lista.some(q => q.v === wariant) ? wariant : wst.start) : null;
    let d = { ...await step.draw(wst ? (wyb === "mapa" ? "mapa" : step.k.orto ? "orto" : "mapa") : wariant ?? step.v0) }; if (!ui || my !== rtok) return null;
    let p = wst, on = wyb; if (!p && (p = await podklady(st, step, d))) p.dane = { ...d }, on = p.lista.some(q => q.v === wariant) ? wariant : p.start; if (!ui || my !== rtok) return null;
    if (p?.wybor) on = null;
    else if (p?.loty) { const [x, y] = p.at, km = p.km; d.orto = false; d.stara = null; d.view = [[x - km / 136, y - km * .4 / 111], [x + km / 136, y + km * .4 / 111]]; d.feats = (d.feats || []).map(f => f.geometry.type === "Point" && f.properties.l ? { ...f, properties: { ...f.properties, r: step.k.znak ? 5 : 0, big: 1 } } : f); d.src = `${d.src || ""}; ${p.lista.some(q => q.v.startsWith("waw:")) ? "zdjęcia lotnicze: m.st. Warszawa, GUGiK" : p.lista.some(q => dawna(q.v)) ? "dawne mapy: Archiwum Map Zachodniej Polski; GUGiK, ortofotomapa" : "GUGiK, numeryczny model terenu i ortofotomapa"}`; if (p.era && !p.era.today && p.era.to < new Date().getFullYear()-2 && ["mapa","orto","nmt"].includes(on)) d.src += "; współczesny podkład pokazuje położenie, nie stan z epoki"; }
    else if (p) { const q = p.lista.find(x => x.v === on), dawna = on !== "mapa" && on !== "orto" && on !== "pola", km = dawna ? on === "nmt" ? q.km : q.kmo ? q.kmo : Math.max(q.km || 0, on === "topo" ? 1.6 : 2.4, Math.min(p.km * 1.6, 30)) : p.km;
      if (dawna && wlasny(step, d)) d = { ...await step.draw("orto") }; if (!ui || my !== rtok) return null;
      d.orto = on === "orto"; d.stara = dawna ? on : null; d.staraBB = dawna ? q.bb || null : null; const [x, y] = p.at;
      if (dawna || !step.k?.at) d.view = dawna ? [[x - km / 136, y - km * .4 / 111], [x + km / 136, y + km * .4 / 111]] : d.view;
      const jedno = p.z && on === "mapa" && !d.fill && !d.zab && !d.zabFill && (d.feats || []).every(f => f.geometry.type === "Point"); /* samo jedno miejsce: mapa podlatuje do niego od razu */
      if (p.z && (on !== "mapa" || blisko || wariant != null || jedno)) { d.view = [[x - km / 136, y - km * .4 / 111], [x + km / 136, y + km * .4 / 111]]; d.fill = d.zab = d.zabFill = null; if (on !== "mapa") d.leg = null; const c = map.getCenter(); if (Math.hypot((c.lng - x) * 68, (c.lat - y) * 111) > km * 1.5 || map.getZoom() < 10.5) d.lot = true; }
      if (on !== "mapa" && on !== "pola") d.feats = (d.feats || []).map(f => f.geometry.type === "Point" && f.properties.l ? { ...f, properties: { ...f.properties, r: dawna ? 5 : 0, big: 1 } } : f);
      d.html = d.html.replace(/<div class="op-seg"[\s\S]*?<\/div>/, "");
      if (dawna) d.src = `${d.src || ""}; ${on === "nmt" ? "GUGiK, numeryczny model terenu" : /^(topo|orto)/.test(on) ? "GUGiK" : "stara mapa: Archiwum Map Zachodniej Polski"}`; else if (d.orto && !/ortofoto/.test(d.src || "")) d.src = `${d.src || ""}; GUGiK, ortofotomapa`;
      if (!dawna && p.era && !p.era.today && p.era.to < new Date().getFullYear()-2 && (on==="mapa"||on==="orto")) d.src = `${d.src || ""}; współczesny podkład pokazuje położenie, nie stan z epoki`; }
    if (doszly) dolozPodklady(p, on, st); pasekPodkladow(p, on, st);
    wizLayers(); wizTip = d.tip || null; obiekty = d.feats || []; krokD = d;
    if (window.Jezyk?.en) for (const f of d.feats || []) for (const k of ["l", "t"]) if (typeof f.properties[k] === "string") f.properties[k] = f.properties[k].split(/(<[^>]*>)/).map(x => x[0] === "<" ? x : window.Jezyk.czysty(x)).join("");
    map.getSource("op-v").setData({ type: "FeatureCollection", features: d.feats || [] }); window.DROGI_NUMERY?.ruch(step.k?.jedzie);
    if (map.getSource("op-g")) { map.removeFeatureState({ source: "op-g" }); if (d.fill) for (const f of Z.geo.features) { const c = d.fill(f.properties.k); if (c) map.setFeatureState({ source: "op-g", id: f.properties.k }, { c }); }
      const me = window.PLOTS_GMINY?.current?.(); if (d.fill && me) map.setFeatureState({ source: "op-g", id: me }, { sel: true }); }
    if (d.zab || d.zabFill) liniaZaborow();
    vis("op-fill", !!d.fill); vis("op-line", !!d.fill); vis("op-sel", !!d.fill); vis("op-orto", !!d.orto); const wAt = p?.lista?.find(q => q.v === d.stara)?.wat || p?.at, jestStara = stara(d.stara, d.staraBB, wAt); maska(d.stara === "nmt" || !!d.orto && !!(step.k?.skos || step.k?.teren || step.k?.maska)); const wOrto = !p?.loty && d.orto && wyciety("orto", p?.at);
    podspod(p?.loty ? null : wOrto || (jestStara && wyciety(d.stara, wAt)) || null); for (const k of ["op-pod", "op-pod-d"]) vis(k, !p?.loty && !!d.orto); // pod zdjęciem leży satelita: widać go tam, gdzie kończą się urzędowe zdjęcia
    if (wOrto) zyweOrto(p.at).then(ok => { if (!ok && ui && my === rtok) vis("op-orto", false); });
    storyLabelTone(!!d.orto || (jestStara && aerialLabelBase(d.stara)));
    // Znak źródła należy do faktycznie wybranego podkładu, nie do tekstu opowieści.
    if (p?.loty) lotyOn(step, p, on); else { lotyOff(); window.PLOTS_PODKLAD_ZNAK?.story(jestStara ? d.stara : d.orto ? "orto" : null, {bbox:d.staraBB || undefined,point:p?.at,rok:p?.lista?.find(q => q.v === d.stara)?.rok,przedruk:wyciety(d.stara, p?.at)?.przedruk}); } vis("op-zf", !!d.zabFill); vis("op-zab", !!(d.zab || d.zabFill));
    const min = lotZUslugi(d.stara, wAt) ? LOT_ZOOM : 0; if (min && d.view) d.view = Object.assign([...d.view], { min });
    if (doszly && animacjaMapy(step)) { /* kadr prowadzi animacja */ }
    else if (wariant == null || d.lot || blNowe || (min && map.getZoom() < min - .05)) { if (d.view) flyTo(d.view, step.k?.zoom || 16); else flyTo(POLAND, 9); }
    else if (p && d.view) { widok = [d.view, step.k?.zoom || 16]; const z = map.cameraForBounds(d.view, { padding: padding(), maxZoom: 16 })?.zoom; // zmiana podkładu zostawia kadr, chyba że stara mapa nie ma już szczegółów
      const zmin = on === "mapa" || on === "orto" || on === "nmt" ? null : 15.2; if (zmin && !step.k?.skos && map.getZoom() > zmin) map.easeTo({ zoom: Math.min(z, zmin), center: kam, duration: calm() ? 0 : 500 }); }
    const opisLotow = p?.loty && step.k.dzis ? `<div class="op-lo${calm() ? " op-stoi" : ""}"><button type="button" class="op-sy" aria-label="Zatrzymaj albo puść zmianę map"><output aria-live="off"></output><i class="op-sy-z" aria-hidden="true">${ic("play")}</i></button></div>` : "";
    const doRzezby = p && window.CIENIOWANIE && (p.loty ? p.lista.some(q => q.v === "nmt") : on === "nmt") ? `<button type="button" class="op-rz" data-op-rzezba>${ic("mountains")}<span><b>Oglądaj rzeźbę dalej</b><small>cała Polska, już bez opowieści</small></span>${ic("caret-right")}</button>` : "";
    const cala = step.k?.cala ? `<button type="button" class="op-rz" data-op-historia="${esc(step.k.cala[0])}">${ic("book-open")}<span><b>${esc(step.k.cala[1])}</b><small>${esc(step.k.cala[2])}</small></span>${ic("caret-right")}</button>` : ""; // k.cala: [id, tytuł, podpis] odsyła do osobnej opowieści o tym miejscu
    return { html: d.html.replace('<p class="op-t">', opisLotow + '<p class="op-t">') + legenda(d) + doRzezby + cala, src: d.src ? `Źródło: ${esc(d.src)}.` : "", p, on };
  }
  const animacjaMapy = step => [].concat(step.k?.sym || []).some(q => !["schemat", "kadry", "quiz"].includes(q.typ));
  /* Źródło lotu dopisze się później, więc wiersz od razu dostaje na nie miejsce. */
  function miejsceNaZrodlo() { const e = ui.card.querySelector(".op-sc>.op-src"); if (!e) return; const h = e.innerHTML, a = e.offsetHeight; e.insertAdjacentText("beforeend", "; GUGiK"); e.style.minHeight = Math.max(a, e.offsetHeight) + "px"; e.innerHTML = h; }
  /* Archiwalne loty przyszły, gdy krok już stoi. Zawsze trafiają do paska. Podkładem startowym zostają na tych samych zasadach co dotąd (odpowiedź
     do LOTY_CZAS), ale tylko wtedy, gdy czytelnik nie wybrał podkładu, nie ruszył mapy i właśnie nie wybiera. W karcie zmienia się tylko wiersz źródła. */
  const RUCH = ["movestart", "mousedown", "touchstart", "wheel"]; let mapaRuszona = false; const ruszyl = e => { if (e.type !== "movestart" || e.originalEvent) { mapaRuszona = true; odnow(); } };
  function dolaczLoty(st, step, my, { p, on }) {
    if (!p?.czeka) return; const q = p.czeka, zrodlo = ui.card.querySelector(".op-sc>.op-src"), aktualny = () => ui && my === rtok && story === st;
    q.task.then(async loty => {
      if (!aktualny() || !loty.length) return; const naCzas = performance.now() - q.od <= LOTY_CZAS;
      const nowe = await podklady(st, step, p.dane); if (!aktualny() || !nowe?.lista.length) return;
      const wybiera = ui.pk.dataset.open === "1" || ui.pk.matches(":hover") || ui.pk.contains(document.activeElement);
      if (naCzas && nowe.start !== on && wariant == null && !mapaRuszona && !wybiera && !document.querySelector("dialog[open]")) {
        const pod = ["op-orto", "op-wyc"].filter(k => map.getLayer(k) && map.getLayoutProperty(k, "visibility") !== "none"), r = await wizStep(st, step, my, true); if (!r || !aktualny()) return;
        if (zrodlo?.isConnected) zrodlo.innerHTML = r.src;
        if (!pod.length || wyciety(r.on, r.p.at)) return; // dzisiejsze zdjęcie zostaje pod lotem, aż lot się wczyta, więc mapa nie mruga
        for (const k of pod) vis(k, true);
        const zdejmij = () => { map.off("sourcedata", kafel); clearTimeout(t); if (aktualny()) for (const k of pod) vis(k, false); }, kafel = e => { if (e.sourceId === "op-stara" && e.tile && map.isSourceLoaded("op-stara")) { map.off("sourcedata", kafel); clearTimeout(t); t = setTimeout(zdejmij, 250); } };
        let t = setTimeout(zdejmij, 8000); map.on("sourcedata", kafel); return;
      }
      dolozPodklady(nowe, on, st); pasekPodkladow(nowe, on, st);
    }).catch(() => {});
  }
  /* Dodatkowe zdjęcia kroków: data/opowiesci/gal/<id>.json, { tytuł kroku: [[plik Commons, autor, licencja, podpis], …] }. */
  const galerie = new Map();
  const galeria = id => { if (!galerie.has(id)) galerie.set(id, fetch(`data/opowiesci/gal/${id}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))); return galerie.get(id); };
  const commons = (f, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, "_"))}?width=${w}`;
  const kafelek = ([f, a, l, o], tyt) => `<figure class="op-foto op-kf"><img src="${commons(f, 500)}" alt="${esc(o || tyt)}" tabindex="0" role="button" loading="lazy" decoding="async"><figcaption>${o ? esc(o) + (/\.$/.test(o) ? " " : ". ") : ""}<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, "_"))}" target="_blank" rel="noopener">Fot. ${esc(a)}, ${esc(l)}</a></figcaption></figure>`;
  /* Dodatkowe zdjęcia kroku dochodzą na końcu treści, skąd zabiera je kadr na karcie (opowiesci-kadr.js). */
  const ulozZdjecia = (s, G, tyt) => G?.length && s.insertAdjacentHTML("beforeend", G.map(g => kafelek(g, tyt)).join(""));
  /* Następny krok przygotowuje się, gdy czytelnik czyta obecny: dane i zdjęcia są gotowe przed „Dalej”. */
  let zapasT = 0; const gotowe = new Set();
  function zapas(st, i) {
    clearTimeout(zapasT); zapasT = setTimeout(async () => { const step = st.steps[i], id = st.id + i; if (!step?.draw || story !== st || gotowe.has(id)) return; gotowe.add(id);
      const h = await Promise.resolve(step.draw(step.v0)).then(d => d.html).catch(() => ""); for (const m of h.matchAll(/<img[^>]*?src="([^"]+)"/g)) { const im = new Image(); im.decoding = "async"; im.src = window.OPOWIESCI_KADR.adres(m[1].replace(/&amp;/g, "&")); }
      for (const g of ((await galeria(st.id))[step.title] || []).slice(0, 2)) { const im = new Image(); im.decoding = "async"; im.src = window.OPOWIESCI_KADR.adres(commons(g[0], 500)); } }, 350);
  }
  /* Czarne granice działek z podkładu zasłaniałyby rysunek. */
  function wizOff() { lotyOff(); window.DROGI_NUMERY?.ruch(null); window.PLOTS_PODKLAD_ZNAK?.story(null); sym?.stop(); wizTip = null; for (const id of WIZ) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-v", "op-orto", "op-wyc", "op-maska", "op-stara", "op-zf"]) if (map.getSource(id)) map.removeSource(id); staraK = ""; for (const id of ["op-fill", "op-line", "op-sel", "op-zab"]) vis(id, true); }
  async function render() {
    clearTimeout(graT); const st = story, step = st.steps[idx], my = ++rtok; if (window.Jezyk?.en) { await window.Jezyk.opowiesc(st.id); if (!ui || my !== rtok) return; } window.AsystentLektor?.prepare(st.id+":"+idx); if(ui.pk.dataset.compact==="1"){ui.pk.hidden=true;zwinPodklady();syncPodklady();} window.PLOTS_PODKLAD_ZNAK?.story(null); sym?.stop(); punkty.zamknij(); obiekty = null; krokD = null; window.ListaObiektow.zamknij(true); if (tip) tip.hidden = true; // dymek z poprzedniego kroku nie zostaje
    punktyGotowe = false; map.getCanvas().style.cursor = ""; punkty.akcje([]); ui.mjs.innerHTML = "";
    ui.card.style.setProperty("--op-c", st.color);
    if (step.draw) { galeria(st.id); if (!step.bezPodkladu) for (const u of [WYCIETE, WYCINKI, INDEX_MAP, ARKUSZE]) geojson(u); } // spisy podkładów i zdjęć idą razem z danymi kroku, nie po kolei
    let body = "", src = "", failed = false, wiz = null;
    if (wariant == null) mapaRuszona = false;
    ui.card.setAttribute("aria-busy","true");
    if (st.kind === "rec" || step.draw) { const sc=ui.card.querySelector(".op-sc");sc.innerHTML=head(st,step)+'<p class="op-loading" role="status">Wczytuję mapę i treść…</p>' }
    const retryHtml='<p class="op-loading">Nie udało się wczytać danych. Sprawdź połączenie.</p><button class="op-retry" type="button" data-op-retry>Spróbuj ponownie</button>';
    if (!step.draw) { wizOff(); pasekPodkladow(null); }
    if (st.kind === "rec") { setRec([]); const r = await recStep(st, step).catch(() => ({html:retryHtml,src:"",failed:true})); if (!r || !ui || my !== rtok) return; body = r.html; failed=!!r.failed; src = r.src ? `Źródło: ${esc(r.src)}.` : ""; }
    else if (st.kind === "top") { const r = topStep(st, step); body = r.html; src = r.src ? `Źródło: ${esc(r.src)}.` : ""; }
    else if (step.draw) { const r = await wizStep(st, step, my).catch(() => { if(ui && my===rtok)pasekPodkladow(null);return ({ html: retryHtml, src: "", failed:true });}); if (!r || !ui || my !== rtok) return; body = r.html; src = r.src; failed=!!r.failed; wiz = r; }
    else { const G = GROUPS[st.groups], { vals, sc } = paintMap(step, st), m = vals ? medians(G, vals) : {}, d = step.key ? Z.defs.get(step.key) : null;
      body = `<p class="op-t">${step.text(m)}</p>${step.groups ? legendG(G) : chart(G, m, vals, step)}${legHtml(sc, d)}`;
      src = `${d ? `Źródło: ${esc(d.source || "GUS, BDL")}. ` : ""}${st.zab ? "Granice 1914: OpenHistoricalMap. " : ""}${step.groups ? "" : "Mediana, czyli wartość typowej gminy w grupie."}${st.zab ? " Gminy przecięte granicą z 1914 r. (poniżej 80% w jednym państwie) pominięte." : ""}`; }
    const gal = step.draw ? (await galeria(st.id))[step.title] : null; if (!ui || my !== rtok) return;
    { const rzad = punkty.akcje(obiekty, failed ? null : daneKroku(st, step)); ui.mjs.innerHTML = (rzad || "") + (step.k?.mapaNazw ? `<div class="op-mj"><button type="button" class="op-namape" data-nazwy-mapa>${ic("map-trifold")}Przełączaj nazwy na mapie</button></div>` : "") + (step.k?.biogaz ? `<div class="op-mj"><button type="button" class="op-namape" data-biogaz="${step.k.biogaz}">${ic("map-trifold")}Zobacz przykłady w planerze</button></div>` : "") + (step.k?.energia ? `<div class="op-mj"><button type="button" class="op-namape" data-energia-plan="${step.k.energia === 1 ? "" : step.k.energia}">${ic("map-trifold")}Zobacz przykłady w planerze</button></div>` : ""); punktyGotowe = true; }
    if (!step.draw && st.kind === "groups" && st.zab && map.getZoom() > 8) flyTo(POLAND, 9);
    // Starsze rozdziały mają własne miejsca na symulacje; pozostałym dodajemy jedno przed tekstem.
    if (step.k?.sym && !body.includes('class="op-sym"') && body.includes('<p class="op-t">') && sym) {
      body = body.replace('<p class="op-t">', [].concat(step.k.sym).map(() => '<div class="op-sym"></div>').join("") + '<p class="op-t">');
    }
    ui.card.querySelector(".op-sc").innerHTML = head(st, step) + body.replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" ') + spisRozdz(st) + `<p class="op-src">${src}</p>` + (failed ? "" : (window.Opinie?.rzad(st, idx) || "").replace(/<\/div>$/, (window.OpowiesciUdostepnij?.guzik() || "") + "</div>"));
    if (wiz?.p?.czeka) miejsceNaZrodlo();
    const sc=ui.card.querySelector(".op-sc"); ulozZdjecia(sc, gal, step.title); dolem() ? sc.append(ui.mjs) : ui.card.querySelector(".op-nav").before(ui.mjs); ui.card.removeAttribute("aria-busy"); window.OPOWIESCI_KADR.start(ui.card); window.AsystentLektor?.render(ui.card,st.id+":"+idx);
    if (!failed) sym?.start(st, step, ui.card.querySelectorAll(".op-sym"), step.draw ? body : undefined);
    ui.card.querySelector(".op-lo .op-sy")?.addEventListener("click", () => lotyStop()); if (LOTY.l.length) lotyOpis();
    pasek(); strzalki(); sasiedzi();
    ui.card.querySelector(".op-prev").disabled = idx === 0;
    { const kon = idx === st.steps.length - 1; // na telefonie przycisk mówi, co będzie dalej
      ui.card.querySelector(".op-next").innerHTML = `<span class="op-nd">Dalej</span><span class="op-nt">${esc(kon ? "Koniec i ocena" : st.steps[idx + 1].title)}</span>${ic("caret-right")}`; }
    dopasuj(true); wjedz(); requestAnimationFrame(wiecej); setTimeout(wiecej, 700); // zdjęcie potrafi wydłużyć treść
    if (blNowe) blNowe = false;
    else if (wariant == null) { punkty.kregi(); ui.card.querySelector(".op-sc").scrollTop = 0; ui.card.querySelector("h2")?.focus({ preventScroll: true }); }
    if (wiz && !failed) dolaczLoty(st, step, my, wiz);
    if (failed) graj(false); else { postep(st.id, idx + 1); zapas(st, idx + 1); graDalej(); }
    try { const u = new URL(location.href); u.searchParams.set("opowiesc", st.id); u.searchParams.set("krok", idx + 1); u.searchParams.delete("kino"); u.searchParams.delete("graj"); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ }
    window.Track?.("opowiesc", { id: st.id, krok: idx + 1 });
  }
  /* Sąsiednia opowieść z tej samej półki (opowieści albo rekordy); na końcu półki wraca się na początek. */
  const nastepna = (st, d = 1) => { const p = STORIES.filter(s => !!s.rec === !!st?.rec), i = p.indexOf(st); return i < 0 || p.length < 2 ? null : p[(i + d + p.length) % p.length]; };
  /* Podwójne strzałki na belce, jak przewijanie w radiu: od razu inna opowieść. */
  const sasiednia = d => nastepna(story, d);
  function doSasiedniej(d) { const n = !przejscie && sasiednia(d); if (n) start(n.id); }
  function sasiedzi() { for (const b of ui.gora.querySelectorAll("[data-op-s]")) { const d = +b.dataset.opS, n = sasiednia(d), t = `${d < 0 ? "Poprzednia" : "Następna"} opowieść: ${n?.title || ""}`; b.disabled = !n; b.setAttribute("aria-label", t); b.title = t; } }
  const PKEY = "plots.op", postepy = () => { try { return JSON.parse(localStorage.getItem(PKEY) || "{}"); } catch { return {}; } };
  function postep(id, n) { try { const p = postepy(); if ((p[id] || 0) < n || p._ !== id) { p[id] = Math.max(p[id] || 0, n); p._ = id; localStorage.setItem(PKEY, JSON.stringify(p)); } } catch { /* bez pamięci postępu */ } }
  // Okładka może mieć klucz zdjęcia używany przez import, np. s39_mokre. To nie jest podpis przeznaczony dla czytelnika.
  const podpisOkladki = st => { const p = String(st.okl?.[1] || "").trim(); return /^s\d+_[a-z0-9_]+$/i.test(p) ? "" : p; };
  const htmlPodpisOkladki = st => { const p = podpisOkladki(st); return p ? '<i class="op-fk">'+esc(p)+'</i>' : ""; };
  function usunPrzejscie() {
    const p = przejscie; if (!p) return;
    przejscie = null; clearTimeout(p.timer); document.removeEventListener("visibilitychange", p.widocznosc); removeEventListener("pagehide", p.wyjscie);
    if (p.dialog.open) p.dialog.close(); p.dialog.remove();
  }
  /* Koniec opowieści na tle mapy: zdjęcie z okładki, trzy wyjścia, następna opowieść, która rusza sama po 5 sekundach, i ocena na dole. « » (Shift i strzałka) wybiera inną, odliczanie zaczyna się wtedy od nowa. */
  const KONIEC_S = 5, WEJSCIE = 1800; // ekran pojawia się powoli, a odliczanie rusza dopiero, gdy już go widać
  function zapowiedz(n) {
    if (!ui || !story || przejscie) return;
    clearTimeout(graT); graA?.cancel(); graA = null;
    window.AsystentLektor?.stop(); sym?.stop(); punkty.zamknij(); wjazd = 0;
    const sc = ui.card.querySelector(".op-sc"); sc.style.transition = "none"; sc.style.transform = sc.style.opacity = "";
    const dialog = document.createElement("dialog"); dialog.className = "op-przejscie"; dialog.setAttribute("aria-labelledby","op-przej-tyt");
    const st = story, lokalna = q => `img/opowiesci/${esc(q.id)}.webp?v=1`, okladka = q => `<img src="${lokalna(q)}" alt="" width="640" height="400" decoding="async"><div><h2>${esc(q.title)}</h2><p>${esc(q.sub)}</p></div>`;
    dialog.innerHTML = `<div class="op-przej-wnetrze"><figure class="op-kon-f"><img src="${st.okl?.[0] ? commons(st.okl[0], 1280) : lokalna(st)}" onerror="this.onerror=null;this.src='${lokalna(st)}'" alt="" width="1280" height="800" decoding="async">${htmlPodpisOkladki(st)}</figure><div class="op-kon-t"><section class="op-kon"><h1 id="op-przej-tyt" tabindex="-1">Koniec opowieści</h1><p>${esc(st.title)}</p></section><div class="op-kon-dol"><button type="button" class="op-przej-nowa">${ic("od-nowa")}Odtwórz od początku</button><button type="button" class="op-przej-wroc">${ic("caret-left")}Wróć do opowieści</button><button type="button" class="op-przej-menu">${ic("book-open")}Menu opowieści</button></div>${n ? `<section class="op-nas" aria-label="Następna opowieść"><div class="op-nas-g"><p>Następna opowieść <span class="op-nas-czas"></span></p><div class="op-prz" role="group" aria-label="Wybierz inną opowieść"><button type="button" class="op-nas-l" aria-label="Pokaż poprzednią opowieść" title="Poprzednia opowieść" aria-keyshortcuts="Shift+ArrowLeft">${ic("przewin-l")}</button><button type="button" class="op-nas-p" aria-label="Pokaż kolejną opowieść" title="Kolejna opowieść" aria-keyshortcuts="Shift+ArrowRight">${ic("przewin-p")}</button></div></div><div class="op-nas-k" aria-live="polite">${okladka(n)}</div><div class="op-przej-linia" aria-hidden="true"><i></i></div><div class="op-przej-akcje"><button type="button" class="op-przej-teraz">${ic("play")}Zacznij teraz</button><button type="button" class="op-przej-stoj">Zatrzymaj</button></div></section>` : ""}${window.Opinie?.koniec?.(st) || ""}</div></div>`;
    const p = { dialog, timer: 0, st, uid: ui, widocznosc: null, wyjscie: null, wroc: null }; przejscie = p; let zostalo = KONIEC_S, stoi = !n, wstep = WEJSCIE;
    const q = x => dialog.querySelector(x), aktualne = () => przejscie === p && p.uid === ui && p.st === story;
    const licz = () => {
      if (!n || !aktualne()) return; clearTimeout(p.timer);
      q(".op-nas-czas").textContent = stoi ? "" : `za ${zostalo} s`; q(".op-przej-stoj").textContent = stoi ? "Wznów" : "Zatrzymaj"; q(".op-przej-linia i").style.transform = `scaleX(${stoi || wstep ? 0 : (KONIEC_S - zostalo + 1) / KONIEC_S})`;
      if (!stoi && !document.hidden) p.timer = setTimeout(() => { if (!aktualne()) return; if (wstep) wstep = 0; else if (--zostalo <= 0) return dalej(); licz(); }, wstep || 1000);
    };
    const odNowa = () => { zostalo = KONIEC_S; wstep = 0; licz(); };
    const dalej = () => { if (!n || !aktualne()) return; usunPrzejscie(); start(n.id); };
    const wroc = () => { if (!aktualne()) return; usunPrzejscie(); graj(false); ui.card.querySelector(".op-next")?.focus({preventScroll:true}); };
    const zmien = d => { if (!n || !aktualne()) return; let k = nastepna(n, d); if (k === st) k = nastepna(k, d); if (!k) return; n = k; q(".op-nas-k").innerHTML = okladka(n); odNowa(); };
    Object.assign(p, { wroc, dalej, zmien, widocznosc: licz, wyjscie: () => { if (aktualne()) { usunPrzejscie(); graj(false); } } });
    if (n) { q(".op-przej-teraz").onclick = dalej; q(".op-nas-l").onclick = () => zmien(-1); q(".op-nas-p").onclick = () => zmien(1); q(".op-przej-stoj").onclick = () => { stoi = !stoi; odNowa(); }; }
    q(".op-przej-wroc").onclick = wroc; q(".op-przej-nowa").onclick = () => { if (aktualne()) { usunPrzejscie(); start(st.id); } }; q(".op-przej-menu").onclick = () => { if (aktualne()) { usunPrzejscie(); close(); } };
    /* ocena daje chwilę więcej, a pisanie komentarza zatrzymuje odliczanie */
    dialog.addEventListener("click", e => { const b = e.target.closest?.("[data-oc]"); if (!b || !n) return; if (b.dataset.oc === "kom") { stoi = true; licz(); } else if (!stoi) odNowa(); });
    dialog.addEventListener("cancel", e => { e.preventDefault(); wroc(); });
    dialog.addEventListener("close", wroc);
    document.body.append(dialog); dialog.showModal();
    q("h1").focus({preventScroll:true});
    document.addEventListener("visibilitychange", p.widocznosc); addEventListener("pagehide", p.wyjscie);
    licz();
  }
  function go(i) { if (!story || przejscie) return; if (i >= story.steps.length) { zapowiedz(nastepna(story)); return; } idx = Math.max(0, i); bliskiModel=modelZwiniety=false; wariant = blisko = null; render(); }
  const lekka = id => !!STORIES.find(s => s.id === (ALIAS[id] || id))?.lekka;
  async function dane() { try { await load(); return true; } catch { app.toast?.("Dane gmin są chwilowo niedostępne"); close(); return false; } }
  async function start(id, step = 0) {
    usunPrzejscie(); const numer=++startSerial, startUi=ui;
    if (!lekka(id)) { if (!Z.geo && !await dane()) return; if (!ui || ui!==startUi || numer!==startSerial) return; } else if (!Z.geo) setTimeout(() => load().catch(() => {}), 4000);
    const st = STORIES.find(s => s.id === (ALIAS[id] || id)); if (!st) { close(); return; }
    story = st; idx = Math.min(step, st.steps.length - 1); bliskiModel=modelZwiniety=false; wariant = blisko = null;
    unlayers(); layers(st); if (st.kind !== "rec" && !st.steps[idx].draw) flyTo(POLAND, 9);
    render();
  }
  /* Ekran dotykowy: opowieść przewija się palcem jak filmiki. W bok albo w górę następny krok, w drugą stronę poprzedni.
     Treść jedzie za palcem. Dłuższy tekst najpierw przewija się zwyczajnie, krok zmienia dopiero kolejne pociągnięcie od jego końca. */
  let wjazd = 0;
  const bezRuchu = () => document.body.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches;
  WASKO.addEventListener("change", () => { if (ui && story) { ui.card.dataset.w = "pol"; render(); } }); // obrót telefonu przestawia kartę
  function przewin(d, os = "Y") {
    if (!ui || !story || przejscie || (d < 0 && !idx)) return;
    clearTimeout(graT);
    if (idx + d >= story.steps.length) { go(idx + d); return; }
    const sc = ui.card.querySelector(".op-sc"), cel = idx + d;
    try { localStorage.setItem("plots.op.palec", "1"); } catch { /* podpowiedź pokaże się znowu */ } ui.card.classList.remove("op-ucz");
    if (bezRuchu()) { sc.style.transform = sc.style.opacity = ""; go(cel); return; }
    wjazd = d; ui.card.dataset.os = os; sc.style.transition = "transform .16s ease-in,opacity .16s"; sc.style.transform = `translate${os}(${-d * 45}%)`; sc.style.opacity = "0";
    const st = story; setTimeout(() => { if (ui && story === st) go(cel); setTimeout(wjedz, 1200); }, 150); // gdy dane idą długo, karta i tak wraca
  }
  function wjedz() {
    const sc = ui?.card.querySelector(".op-sc"); if (!sc || !wjazd) return;
    const os = ui.card.dataset.os || "Y", d = wjazd; wjazd = 0; sc.style.transition = "none"; sc.style.transform = sc.style.opacity = "";
    sc.animate?.([{ transform: `translate${os}(${d * 38}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 280, easing: "cubic-bezier(.2,.9,.3,1)" });
  }
  /* Telefon: karta ze zdjęciem ma zawsze tę samą wysokość, więc między krokami nic nie skacze. Bez zdjęcia ma tyle, ile potrzebuje treść (od 36% do 60% ekranu). */
  function dopasuj(lot) {
    if (!ui || !story || !dolem()) { if (ui) { ui.h = 0; miara(); wiecej(); } return; }
    const c = ui.card, s = c.querySelector(".op-sc"), wie = c.querySelector(".op-wie"); wie.classList.remove("ma");
    const stala = [...c.children].reduce((n, e) => n + (e === s || getComputedStyle(e).position === "absolute" ? 0 : e.offsetHeight), 0);
    const H = innerHeight, z = parseFloat(getComputedStyle(c).zoom) || 1, tresc = [...s.children].reduce((n, e) => Math.max(n, e.getBoundingClientRect().bottom), 0) / z - s.getBoundingClientRect().top / z + s.scrollTop + 14;
    const h = Math.round(c.classList.contains("op-zkadr") ? H * .6 / Math.sqrt(z) : Math.max(H * .36, Math.min(stala + tresc, Math.max(H * .6, Math.min(400, H - 190))))), bylo = ui.h || Math.round(H * .6);
    ui.h = h; miara(); wie.classList.toggle("ma", dolTresci(s) > 6);
    if (lot && widok && wariant == null && c.dataset.w === "pol" && Math.abs(h - bylo) > 8) flyTo(...widok);
  }
  /* „Czytaj dalej” nad dolnym brzegiem tekstu: widać je tylko wtedy, gdy niżej jest jeszcze coś do przeczytania. */
  function wiecej() { const s = ui?.card.querySelector(".op-sc"); if (!s) return; const nie = !story || ui.card.dataset.w === "mini" || dolTresci(s) < 6; ui.card.querySelector(".op-wie").classList.toggle("nie", nie); s.classList.toggle("op-dlugi", !nie); }
  /* ile treści (bez podpisu zdjęcia i źródła) jest jeszcze pod dolnym brzegiem */
  const dolTresci = s => { const e = [...s.children].filter(x => !x.matches(".op-src,.op-data,.op-oc,.op-wk,.op-mjs")).sort((a, b) => b.offsetTop - a.offsetTop)[0]; return e ? e.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom : 0; };
  const dopasujSam = () => dopasuj();
  const PALEC = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M9 12.5V5.2a1.6 1.6 0 0 1 3.2 0v5.3m0-.6a1.5 1.5 0 0 1 3 0v1m0-.4a1.5 1.5 0 0 1 3 .1v.9m0-.2a1.3 1.3 0 0 1 2.6.2v3.3c0 3.7-2.4 6.2-6 6.2-2.9 0-4.4-1.2-5.7-3.3L5.3 14.8c-1-1.7 1-3 2.2-1.7L9 14.7"/></svg>`;
  const PROG = 56; // tyle trzeba przeciągnąć, żeby zmienić krok
  function gesty(card) {
    const sc = card.querySelector(".op-sc"); let g = null;
    card.addEventListener("touchstart", () => { if (story) card.classList.remove("op-ucz"); }, { passive: true }); // podpowiedź znika przy pierwszym dotknięciu
    const zas = card.querySelector(".op-zas");
    const zaslona = (d, os) => { const t = Math.min(1, Math.abs(d) / PROG), go = Math.abs(d) > PROG; zas.classList.remove("wraca"); zas.classList.toggle("go", go);
      zas.style.opacity = d ? (go ? .82 : t * .62).toFixed(2) : "0"; zas.style.setProperty("--s", (go ? 1 : .7 + t * .2).toFixed(2)); zas.style.setProperty("--r", (os === "X" ? (d < 0 ? -90 : 90) : d < 0 ? 0 : 180) + "deg"); };
    const odslon = () => { zas.classList.add("wraca"); zas.style.opacity = "0"; };
    const puszcza = () => { sc.style.transition = "transform .22s cubic-bezier(.2,.9,.3,1),opacity .22s"; sc.style.transform = sc.style.opacity = ""; };
    card.addEventListener("touchstart", e => {
      g = null; if (e.touches.length > 1 || wjazd || !story || e.target.closest(".op-mjs,.op-uch,.ok-min")) return;
      const t = e.touches[0]; g = { foto: window.OPOWIESCI_KADR.ile() > 1 && !!e.target.closest(".ok-kadr"), x: t.clientX, y: t.clientY, t: Date.now(), os: "", d: 0, gora: sc.scrollTop <= 1, dol: sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 };
    }, { passive: true });
    card.addEventListener("touchmove", e => {
      if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.os) { if (Math.hypot(dx, dy) < 8) return; g.os = Math.abs(dx) > Math.abs(dy) ? "X" : "Y"; if (g.os === "Y" && !(dy < 0 ? g.dol : g.gora)) { g = null; if (gra) odnow(); return; } if (g.os === "Y") g.foto = false; }
      if (e.cancelable) e.preventDefault();
      g.d = g.os === "X" ? dx : dy; if (g.foto) return; const opor = g.d > 0 && !idx ? .18 : .6; // przed pierwszym krokiem nic nie ma
      sc.style.transition = "none"; sc.style.transform = `translate${g.os}(${g.d * opor}px)`; zaslona(g.d > 0 && !idx ? 0 : g.d, g.os);
    }, { passive: false });
    const koniec = e => { odslon(); if (!g?.os) { g = null; return; } const { d, t, os, foto } = g; g = null; if (foto) { if (e.type === "touchend" && Math.abs(d) > 30) window.OPOWIESCI_KADR.przesun(d < 0 ? 1 : -1); return; } const szybko = Math.abs(d) > 24 && Date.now() - t < 260;
      if (e.type === "touchend" && (Math.abs(d) > PROG || szybko) && !(d > 0 && !idx)) przewin(d < 0 ? 1 : -1, os); else puszcza(); };
    card.addEventListener("touchend", koniec, { passive: true }); card.addEventListener("touchcancel", koniec, { passive: true });
    try { if (!localStorage.getItem("plots.op.palec")) card.classList.add("op-ucz"); } catch { /* bez podpowiedzi */ }
  }
  /* Kółko i gładzik nad kartą: najpierw przewijają tekst, a od jego brzegu następny ruch zmienia krok. Jeden ruch to jeden krok. */
  function kolko(card) {
    const sc = card.querySelector(".op-sc"); let ost = 0, suma = 0, skraj = false, juz = false;
    card.addEventListener("wheel", e => {
      if (!story || e.ctrlKey || e.target.closest(".op-mjs")) return; const bok = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = bok ? e.deltaX : e.deltaY, teraz = performance.now(); if (!d) return;
      if (teraz - ost > 180) { suma = 0; juz = false; skraj = bok || (d > 0 ? sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 3 : sc.scrollTop <= 1); } ost = teraz;
      if (!skraj) { if (gra) odnow(); return; } e.preventDefault(); if (juz) return; suma += e.deltaMode ? d * 30 : d;
      if (Math.abs(suma) < 50) return; juz = true; const r = suma > 0 ? 1 : -1; if (idx + r >= 0 && idx + r < story.steps.length) przewin(r, bok ? "X" : "Y");
    }, { passive: false });
  }
  /* Strzałki klawiatury należą do opowieści, także po kliknięciu w mapę: na boki zmieniają krok, w górę i w dół najpierw przewijają tekst. Spacja odtwarza. */
  function klawisze(e) {
    if (przejscie) {
      if (document.querySelector(".oc-okno[open]") || e.altKey || e.ctrlKey || e.metaKey) return; // pisze komentarz
      const k = e.key, d = k === "ArrowRight" ? 1 : k === "ArrowLeft" ? -1 : 0; if (k !== "Escape" && !d || d && !e.shiftKey && e.target.closest?.(".oc-gw")) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
      if (!d) przejscie.wroc(); else if (e.shiftKey) przejscie.zmien(d); else d > 0 ? przejscie.dalej() : przejscie.wroc(); return;
    }
    if (!ui || !story || przejscie || window.ListaObiektow?.otwarta() || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey && !/^Arrow(Left|Right)$/.test(e.key) || e.target.closest?.("input,select,textarea,[contenteditable=true],[role=textbox]") || document.querySelector("dialog[open],[role=dialog][aria-modal=true]:not([hidden])")) return;
    // Po wybraniu podkładu fokus często pozostaje na przycisku mapy. Blokuj strzałki tylko w otwartym kompaktowym wyborze, nie na zamkniętej pieczęci ani w zwykłym pasku.
    if (ui.pk?.dataset?.open === "1" && e.target.closest?.(".op-pk,.plots-podklad-znak")) return;
    const s = ui.card.querySelector(".op-sc"), dol = s.scrollTop + s.clientHeight >= s.scrollHeight - 3, k = e.key; let r = 0;
    if (e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) doSasiedniej(k === "ArrowRight" ? 1 : -1); return; }
    if (k === "ArrowRight" || k === "PageDown") r = 1; else if (k === "ArrowLeft" || k === "PageUp") r = -1;
    else if (k === "ArrowDown" || k === "ArrowUp") { const d = k === "ArrowDown" ? 1 : -1; if (d > 0 ? !dol : s.scrollTop > 1) { s.scrollBy({ top: d * 90, behavior: bezRuchu() ? "auto" : "smooth" }); if (gra) odnow(); } else if (!e.repeat) r = d; }
    else if (k === " " && !e.target.closest?.("button,a,[role=button]")) graj(!gra); else return;
    e.preventDefault(); e.stopPropagation();
    if (r && !e.repeat && idx + r >= 0 && idx + r <= story.steps.length) {
      if (gra) odnow();
      // Klawiatura przechodzi od razu; nie odkłada kolejnych naciśnięć na tę samą, starą pozycję.
      if (!bezRuchu()) { wjazd = r; ui.card.dataset.os = k === "ArrowDown" || k === "ArrowUp" ? "Y" : "X"; }
      go(idx + r);
    }
  }
  function shell() {
    const card = document.createElement("section"); card.className = "op-card"; card.setAttribute("aria-label", "Opowieść"); card.setAttribute("aria-live", "polite");
    card.dataset.w = "pol"; card.innerHTML = `<button type="button" class="op-uch" aria-label="Powiększ tekst"></button><div class="op-sc"><p class="op-loading" role="status">Wczytuję opowieść…</p></div><div class="op-zas" aria-hidden="true"><i>${ic("caret-down")}</i></div><div class="op-wie nie" aria-hidden="true"><button type="button" tabindex="-1">Czytaj dalej${ic("caret-right")}</button></div><div class="op-palec" aria-hidden="true"><i>${PALEC}</i><span>Przesuń palcem w bok<br><small>żeby iść dalej albo wrócić</small></span></div><div class="op-mjs"></div><nav class="op-nav" aria-label="Kroki opowieści"><button type="button" class="op-prev" aria-label="Wstecz" aria-keyshortcuts="ArrowLeft PageUp" title="Wstecz (←)">${ic("caret-left")}</button><button type="button" class="op-gra" aria-pressed="false" aria-label="Odtwarzaj opowieść">${ic("play")}<span>Odtwarzaj</span></button><button type="button" class="op-tam" aria-label="Zobacz na mapie">${ic("map-trifold")}</button><button type="button" class="op-mapa" aria-label="Zwiń tekst i pokaż całą mapę">${ic("caret-down")}<span>Zwiń</span></button><button type="button" class="op-next" aria-keyshortcuts="ArrowRight PageDown" title="Dalej (→)">Dalej${ic("caret-right")}</button></nav>`;
    window.OPOWIESCI_KADR.czekaj(card);
    const wyj = document.createElement("button"); wyj.type = "button"; wyj.className = "op-wyj"; wyj.setAttribute("aria-label", "Zamknij opowieść i wróć do mapy"); wyj.innerHTML = `${ic("x")}Do mapy`; wyj.onclick = () => punkty.maDokad() ? punkty.naWidok() : leave();
    const lista = document.createElement("button"); lista.type = "button"; lista.className = "op-wyj op-lista"; lista.setAttribute("aria-label", "Wróć do listy opowieści"); lista.title = "Wszystkie opowieści"; lista.innerHTML = `${ic("book-open")}Opowieści`; lista.onclick = () => close();
    const prz = document.createElement("div"); prz.className = "op-prz"; prz.setAttribute("role", "group"); prz.setAttribute("aria-label", "Inne opowieści"); prz.innerHTML = [[-1, "przewin-l", "Poprzednia opowieść"], [1, "przewin-p", "Następna opowieść"]].map(([d, i, n]) => `<button type="button" data-op-s="${d}" aria-label="${n}" aria-keyshortcuts="Shift+Arrow${d < 0 ? "Left" : "Right"}">${d < 0 ? ic(i) : ""}<span>${n}</span>${d > 0 ? ic(i) : ""}</button>`).join(`<i aria-hidden="true">Inna opowieść</i>`); prz.onclick = e => { const b = e.target.closest("[data-op-s]"); if (b) doSasiedniej(+b.dataset.opS); };
    const gora = document.createElement("div"); gora.className = "op-belka"; gora.innerHTML = `<div class="op-pas" aria-hidden="true"></div><div class="op-gr"></div>`; const pas = gora.firstChild, rzad = gora.lastChild; rzad.append(lista, prz);
    if (document.fullscreenEnabled) { const p = document.createElement("button"); p.type = "button"; p.className = "op-wyj op-pelny"; p.innerHTML = ic("pelny-ekran"); p.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }; rzad.append(p); }
    rzad.append(wyj);
    /* strzałki na mapie, jak w prezentacji gminy */
    const strz = [["l", "caret-left", "Poprzedni krok", -1], ["p", "caret-right", "Następny krok", 1]].map(([k, i, n, d]) => { const b = document.createElement("button"); b.type = "button"; b.className = "op-str " + k; b.hidden = true; b.setAttribute("aria-label", n); b.innerHTML = ic(i); b.onclick = () => przewin(d, "X"); return b; });
    const pk = document.createElement("div"); pk.className = "op-pk"; pk.id="op-podklady";pk.hidden = true;pk.dataset.open="0"; pk.setAttribute("role", "group"); pk.setAttribute("aria-label", "Podkład mapy");
    pk.onclick = e => {
      if(e.target.closest(".op-pk-close")){zwinPodklady(true);return;}
      const bl=e.target.closest("[data-op-bl]");if(bl){zwinPodklady();zbliz(pk.miejsca?.[+bl.dataset.opBl]||null);return;}
      const b=e.target.closest("[data-op-v]");if(!b)return;
      zwinPodklady();
      if(LOTY.l.length){LOTY.stoi=true;ui.card.querySelector(".op-lo")?.classList.add("op-stoi");clearTimeout(LOTY.t);wariant=b.dataset.opV;lotyPokaz(wariant);return;}
      if(b.getAttribute("aria-pressed")!=="true"){wariant=b.dataset.opV;punkty.zamknij();render();}
      else{wariant??=b.dataset.opV;window.PLOTS_PODKLAD_ZNAK?.pickerFocus?.();} // potwierdzony wybór też jest wyborem
    };
    const pig = document.createElement("button"); pig.type = "button"; pig.className = "lo-p"; pig.setAttribute("aria-label", "Lista obiektów z mapy"); pig.onclick = () => punkty.otworzListe();
    document.body.append(gora, card, ...strz, pk, pig);
    ui = { card, gora, pas, strz, pk, pig, mjs: card.querySelector(".op-mjs") }; pelnyEkran();
    document.addEventListener("pointerdown",klikPozaPodkladami,true);addEventListener("resize",syncPodklady,{passive:true});
    document.addEventListener("fullscreenchange", pelnyEkran); document.addEventListener("visibilitychange", odnow); map.on("dragstart", przerwij); for (const t of RUCH) map.on(t, ruszyl);
    card.querySelector(".op-sc").addEventListener("scroll", wiecej, { passive: true }); card.addEventListener("pointerdown", e => { if(!e.target.closest(".op-gra")) { graDotyk=true; odnow(); } }, {passive:true}); addEventListener("pointerup",graGora); addEventListener("pointercancel",graGora); card.addEventListener("wheel", odnow, {passive:true}); addEventListener("resize", wiecej, { passive: true }); addEventListener("resize", dopasujSam, { passive: true });
    // pastylka przepuszcza dotyk (da się na niej zacząć przewijanie), a stuknięcie w nią przewija tekst
    card.addEventListener("click", e => { const w = card.querySelector(".op-wie"), b = w.firstChild.getBoundingClientRect(); if (w.classList.contains("nie") || !e.clientX || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
      e.stopPropagation(); e.preventDefault(); const s = card.querySelector(".op-sc"); s.scrollBy({ top: s.clientHeight * .75, behavior: bezRuchu() ? "auto" : "smooth" }); }, true);
    card.onclick = e => { if (e.target.closest(".op-gra")) { graj(!gra); return; } if(e.target.closest("[data-op-retry]")){render();return;} const his = e.target.closest("[data-op-historia]"); if (his) { open(his.dataset.opHistoria); return; } const zoom=e.target.closest(".op-zoom3d"); if(zoom && widok){bliskiModel=!bliskiModel;zoom.setAttribute("aria-pressed",bliskiModel);zoom.innerHTML=ic("magnifying-glass")+(bliskiModel?"Cały kadr":"Zbliż model 3D");if(dolem() && bliskiModel && card.dataset.w!=="mini"){modelZwiniety=true;rozmiar("mini");}else if(!bliskiModel && modelZwiniety){modelZwiniety=false;rozmiar("pol");}else flyTo(...widok);return;} if (punkty.wKarcie(e)) { przerwij(); return; } if (e.target.closest("[data-op-rzezba]")) { doRzezbyTerenu(); return; } const v = e.target.closest("[data-op-v]"); if (v) { if (v.getAttribute("aria-pressed") !== "true") { wariant = v.dataset.opV; render(); } } else if (e.target.closest(".op-tam")) punkty.naWidok(); else if (e.target.closest(".op-mapa")) rozmiar(card.dataset.w === "mini" ? "pol" : "mini"); else if (e.target.closest(".op-uch")) rozmiar(card.dataset.w === "duza" ? "pol" : card.dataset.w === "mini" ? "pol" : "duza"); else if (e.target.closest(".op-next")) przewin(1, "X"); else if (e.target.closest(".op-prev")) przewin(-1, "X"); };
    { const u = card.querySelector(".op-uch"); let y0 = null; u.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
      u.addEventListener("touchend", e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; if (Math.abs(d) < 24) return; e.preventDefault(); const S = ["mini", "pol", "duza"], i = S.indexOf(card.dataset.w); rozmiar(S[Math.max(0, Math.min(2, i + (d < 0 ? 1 : -1)))]); }); }
    gesty(card); kolko(card);
  }
  const przerwij = () => { if (gra) odnow(); };
  function pelnyEkran() { const b = ui?.gora.querySelector(".op-pelny"), on = !!document.fullscreenElement; if (b) { b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Zamknij pełny ekran" : "Pełny ekran"); b.title = b.getAttribute("aria-label"); } }
  function onKey(e) {
    if (!ui || e.target.closest?.("input,select,textarea") || document.querySelector("dialog[open]")) return;
    if(e.key==="Escape"&&zwinPodklady(true)){e.preventDefault();return;}
    if(e.target.closest?.(".op-pk,.plots-podklad-znak")&&e.key!=="Escape")return;
    if (e.key === "Escape" && punkty.otwarty()) { e.preventDefault(); punkty.zamknij(); return; }
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".op-foto img")) { e.preventDefault(); e.target.click(); }
  }
  /* Aplikacja może podmienić styl podkładu (np. tuż po starcie z linku): wtedy warstwy opowieści wracają. */
  let rs = 0;
  function restyle() { if (!story || rs) return; rs = setTimeout(() => { rs = 0; if (story && map.style?._loaded && !map.getLayer(story.kind === "rec" ? "op-rec-l" : "op-fill")) { layers(story); render(); } }, 120); }
  function onMove(e) {
    const chowaj = () => { if (tip) tip.hidden = true; }; if (!story || !punktyGotowe || (app.isMobile() && e.type !== "click")) return chowaj();
    const step = story.steps[idx], q = (l, r = 0) => { const x = l.filter(i => map.getLayer(i)); return x.length ? map.queryRenderedFeatures(r ? [[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]] : e.point, { layers: x }) : []; };
    let h = step.draw ? q(["op-v-p", "op-v-l"], app.isMobile() ? 12 : 4).find(f => f.properties.t)?.properties.t || (map.getLayer("op-v-f") && q(["op-v-f"]).find(f => f.properties.t)?.properties.t) || "" : "";
    if (!h) { const k = q(["op-fill"])[0]?.properties.k;
      if (k && step.draw) h = wizTip?.(k) || "";
      else if (k) { const G = GROUPS[story.groups], v = step.key ? values(step.key).get(k)?.value : null, g = G?.of(k), lab = G?.list.find(x => x[0] === g)?.[1];
        h = `<b>${esc(Z.names.get(k) || k)}</b>${Number.isFinite(v) ? ` · ${nf(v, 2)} ${esc(Z.defs.get(step.key)?.unit || "")}` : ""}${lab ? `<br><small>${esc(lab)}</small>` : ""}`; } }
    if (e.type !== "click") map.getCanvas().style.cursor = punkty.trafiony(e.point, 7) ? "pointer" : "";
    if (!h) return chowaj();
    if (!tip) { tip = document.createElement("div"); tip.className = "op-tip"; document.body.append(tip); }
    tip.hidden = false; tip.innerHTML = h; const { clientX: x, clientY: y } = e.originalEvent, b = tip.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(x + 14, innerWidth - b.width - 6)) + "px"; tip.style.top = (y + 12 + b.height > innerHeight ? y - b.height - 10 : y + 12) + "px";
  }
  function onClick(e) {
    if (!story || !punktyGotowe) return; odnow();
    { const f = map.queryRenderedFeatures([[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]], { layers: ["op-v-l", "op-v-f"].filter(i => map.getLayer(i)) }).find(f => f.properties.wv); // obiekt, który da się wybrać (granica z sąsiadem, rodzaj gleby)
      if (f && ui?.card.querySelector(`.op-wy [data-op-v="${f.properties.wv}"]`)) { if (tip) tip.hidden = true; if (wariant !== f.properties.wv) { wariant = f.properties.wv; render(); } return; } }
    if (punkty.klik(e)) { przerwij(); if (tip) tip.hidden = true; } else { onMove(e); if (!tip || tip.hidden) sym?.klik(); } }
  async function open(id, step) {
    if (!id) return menu();
    punkty.bezPasa();
    if (document.body.classList.contains("op-open")) { start(id, step); return; }
    window.Prezentacja?.isOpen?.() && window.Prezentacja.close(true);
    window.Struktura?.isOpen?.() && window.Struktura.close(true);
    window.StatsMap?.isOpen?.() && window.StatsMap.close();
    if (window.Dashboard?.isOpen?.()) await window.Dashboard.close();
    window.DistanceModule?.isOpen?.() && window.DistanceModule.close();
    schowajMenu(); window.PlotsState?.set({ tryb: "opowiesci" }, "opowiesci");
    document.body.classList.add("op-open"); window.PLOTS_PODKLAD_ZNAK?.enter(); window.UIHistory?.open("opowiesci", () => close(true));
    map.resize?.(); shell(); graj(!bezRuchu()); // pasek portalu znika, więc mapa dostaje cały ekran, zanim policzy kadr
    /* Opowieść oznaczona „lekka” nie używa danych gmin (kilka MB), więc pokazuje się od razu, a dane dochodzą w tle. */
    if (!lekka(id) && !await dane()) return;
    if (!ui) return;
    /* Obce warstwy (działki, przyroda, sieci, punkty usług…) chowa solo-mode.js; opowieść zawsze stoi na zwykłej mapie, nie na zdjęciu satelitarnym. */
    if (app.basemap() !== "map") { podklad = podklad || app.basemap(); await app.setBasemap("map", false); if (!ui) return; }
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    window.MAPA_ZAPAS?.opowiesc(true); window.SoloMode?.refresh();
    addEventListener("keydown", onKey); addEventListener("keydown", klawisze, true); map.on("mousemove", onMove); map.on("click", onClick); map.on("styledata", restyle);
    start(id, step || 0);
  }
  /* Zamknięcie wraca do galerii; przełącznik trybów (leave) zamyka bez powrotu. */
  /* Z opowieści prosto do rzeźby terenu: ten sam widok, ale bez karty, cała Polska do oglądania. */
  function doRzezbyTerenu() {
    const c = map.getCenter(), z = map.getZoom(); window.CIENIOWANIE.moc = 1; leave(); map.stop(); map.jumpTo({ center: c, zoom: z, bearing: 0, pitch: 0 });
    window.ExtraLayers?.show("cieniowanie"); if (map.getLayer("x-cieniowanie")) map.setPaintProperty("x-cieniowanie", "raster-opacity", 1);
    app.toast?.("Rzeźba terenu: przesuwaj i przybliżaj mapę. Wyłączysz ją w warstwach."); }
  function close(silent, back = true) {
    if (!document.body.classList.contains("op-open")) return;
    ++startSerial; window.ListaObiektow.zamknij(true); usunPrzejscie(); graj(false); window.OPOWIESCI_KADR.stop(); map.off("dragstart", przerwij); for (const t of RUCH) map.off(t, ruszyl); document.removeEventListener("fullscreenchange", pelnyEkran); if (document.fullscreenElement === document.documentElement) document.exitFullscreen?.().catch?.(() => {});
    window.AsystentLektor?.stop(); document.body.classList.remove("op-open"); removeEventListener("keydown", onKey); removeEventListener("keydown", klawisze, true); map.off("mousemove", onMove); map.off("click", onClick); map.off("styledata", restyle); punkty.zamknij(); map.getCanvas().style.cursor = ""; tip?.remove(); tip = null; ++rtok; sym?.stop(); window.PLOTS_PODKLAD_ZNAK?.leave(); document.removeEventListener("visibilitychange", odnow); removeEventListener("pointerup",graGora); removeEventListener("pointercancel",graGora); graDotyk=false;
    unlayers(); window.MAPA_ZAPAS?.opowiesc(false);
    if (ui) for (const e of [ui.card, ui.gora, ui.pk, ui.pig, ...ui.strz]) e.remove(); document.body.style.removeProperty("--op-h"); document.removeEventListener("pointerdown",klikPozaPodkladami,true);removeEventListener("resize",syncPodklady);removeEventListener("resize", wiecej); removeEventListener("resize", dopasujSam); ui = null; story = null; prosto(); widok=null; map.resize?.();
    if (!silent) window.UIHistory?.dismiss?.("opowiesci");
    try { const u = new URL(location.href); u.searchParams.delete("opowiesc"); u.searchParams.delete("krok"); u.searchParams.delete("kino"); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ }
    if (back) menu();
  }

  /* ---------- galeria ---------- */
  let box = null, zwin = 0;
  const fold = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l"), bezZn = t => String(t || "").replace(/<[^>]+>/g, " ");
  let szuk = "", indeks = null, sortowanie = "new";
  try { const v=localStorage.getItem("plots.op.sort"); if(["new","old","groups","best"].includes(v))sortowanie=v; } catch {}
  /* Szukanie: najpierw tytuł i opis opowieści, potem tytuł, miejsca i treść kroku. */
  const spis = () => indeks ||= new Map(STORIES.map(s => [s.id, { t: fold(s.title + " " + s.sub), k: s.steps.map(q => [fold(q.title), fold([q.k?.n, ...(q.k?.x || []).map(p => p[2]), ...(q.k?.z || []), bezZn(q.k?.t)].join(" "))]) }]));
  function trafienie(s, q) { const w = fold(q).split(/\s+/).filter(Boolean), ma = t => w.every(x => t.includes(x)), d = spis().get(s.id); if (!w.length || ma(d.t)) return { krok: -1 };
    let i = d.k.findIndex(k => ma(k[0])); if (i < 0) i = d.k.findIndex(k => ma(k[0] + " " + k[1])); return i < 0 ? null : { krok: i }; }
  function szukaj(q) { szuk = q; const jest = !!fold(q).trim(); let n = 0;
    box.classList.toggle("op-szuka", jest);
    for (const b of box.querySelectorAll(".op-wynik")) { const s = STORIES.find(x => x.id === b.dataset.openOpowiesci), r = trafienie(s, q), m = b.querySelector(".op-tr"); b.hidden = !r; if (r) n++; if (m) m.remove();
      if (r && r.krok >= 0) { b.dataset.krok = r.krok; b.querySelector("small").insertAdjacentHTML("afterend", `<small class="op-tr">${ic("magnifying-glass")}${esc(s.steps[r.krok].title)}</small>`); } else delete b.dataset.krok; }
    for (const h of box.querySelectorAll(":scope>h2")) h.hidden = jest && !h.nextElementSibling?.querySelector(".op-wynik:not([hidden])");
    box.querySelector(".op-ile").textContent = jest ? (n ? `${n} ${pl(n, "opowieść", "opowieści", "opowieści")}` : "Nic takiego nie ma. Spróbuj krótszego słowa albo nazwy miasta.") : ""; }
  const losuj = () => { const pos = postepy(), w = STORIES.filter(s => !s.rec && !pos[s.id]), z = w.length ? w : STORIES.filter(s => !s.rec); open(z[Math.floor(Math.random() * z.length)].id); };
  function dalej(pos) { const s = STORIES.find(x => x.id === pos._), n = s?.steps.length, p = pos[pos._]; if (!s || !p || p >= n || (s.id === NA_GORZE && sortowanie==="groups")) return "";
    return `<button type="button" class="op-dalej" data-open-opowiesci="${s.id}" data-krok="${p}" style="--oc:${s.color}"><img src="img/opowiesci/${s.id}.webp?v=1" alt="" width="640" height="400" decoding="async" onerror="this.remove()"><span><small>Czytaj dalej</small><b>${esc(s.title)}</b><em>${esc(s.steps[p].title)}</em>${dateHtml(s)}</span>${ic("caret-right")}</button>`; }
  const kafel = (s, i, pos) => { const n = s.steps.length, p = Math.min(pos[s.id] || 0, n);
    return `<button type="button" class="op-k2 op-wynik${i ? "" : " duza"}" data-open-opowiesci="${s.id}" style="--oc:${s.color};--i:${Math.min(i, 7)}"><img src="${s.okl?.[0] ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(s.okl[0].replace(/ /g, "_"))}?width=640" onerror="this.onerror=null;this.src='img/opowiesci/${s.id}.webp?v=1'` : `img/opowiesci/${s.id}.webp?v=1`}" alt="" width="640" height="400" loading="${i < 4 ? "eager" : "lazy"}" decoding="async"><span>${s.szczeg ? SZCZ : ""}<b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${dateHtml(s)}${window.Opinie?.znaczek?.(s.id) || ""}<em>${p >= n ? `${ic("check-circle")}Przeczytane` : p ? `${p} z ${n}<u><i style="width:${p / n * 100}%"></i></u>` : `${n} ${pl(n, "krok", "kroki", "kroków")}`}</em>${htmlPodpisOkladki(s)}</span></button>`; };
  const maly = (attr, icon, t, sub, c, st) => `<button type="button" class="op-k3${/opowiesci/.test(attr) ? " op-wynik" : ""}" ${attr} style="--oc:${c}"><i>${ic(icon)}</i><span><b>${esc(t)}</b><small>${esc(sub)}</small>${st ? dateHtml(st) : ""}</span></button>`;
  /* Najważniejsza publikacja: niski baner nad całą zakładką. Rozdziały są dopiero w opowieści, pod nazwą rozdziału. */
  const NA_GORZE = "tychy";
  function baner(pos) { const s = STORIES.find(x => x.id === NA_GORZE); if (!s) return ""; const n = s.steps.length, p = pos[s.id] || 0, d = p > 0 && p < n ? p : 0;
    return `<section class="op-tyt" style="--oc:${s.color}"><button type="button" class="op-tg op-wynik" data-open-opowiesci="${s.id}"${d ? ` data-krok="${d}"` : ""}><img src="${commons(s.okl[0], 1280)}" onerror="this.onerror=null;this.src='img/opowiesci/${s.id}.webp?v=1'" alt="" width="1280" height="800" decoding="async" fetchpriority="high"><span><u>Najlepsza opowieść</u><b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${dateHtml(s)}<em>${d ? "Czytaj dalej" : "Czytaj"}${ic("caret-right")}</em>${htmlPodpisOkladki(s)}</span></button></section>`; }
  // Rotacja redakcyjna, nie data publikacji. Punkt i odsyłacz pochodzą z rzeczywistej opowieści.
  const WYBRANE = ["domy","warszawa35","numery","rzezba","kanaly","wiezewody","mosty"];
  const MAPY_TYGODNIA = ["numery","rzezba","zabory","lidar","lodowiec","kolej","warszawa35","lasy"];
  const MIEJSCA_DNIA = [["domy","Kościół z Norwegii"],["numery","Kamień w połowie drogi"],["rzezba","Dziury po meteorycie"],["rzezba","Wąwozy jak żyłki liścia"],["domy","Most odsunięty na bok"],["domy","Cała wieś pod górę"],["rzezba","Góra, która zjechała"],["swieta","Piernik z powiedzenia"],["kanaly","Najstarszy, z 1334 r."],["wiezewody","Forteca nad Odrą"],["tychy","Piwo na drodze"],["warszawa35","Rynek, którego nie było"],["mosty","Najpierw przeszły krowy"],["lodowiec","Suwalska Fudżijama"],["neony","Podwórko przy Ruskiej"],["ciuchcie","Buraki i Wenecja"],["ogrody","Park przecięty granicą"],["dworce","Zamek dla pociągów"],["mlyny","Osiemnaście kół"],["biblioteki","Luwr w Poznaniu"],["figurki","Pomocnicy boga wina"],["zapory","Najwyższa: Solina"]];
  function editorialPicks(stories, now = new Date()) {
    const date=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const part=t=>Number(date.find(p=>p.type===t)?.value), y=part("year"), m=part("month"), d=part("day"), day=Math.floor(Date.UTC(y,m-1,d)/86400000), pick=(list,n)=>list.length?list[((n%list.length)+list.length)%list.length]:null;
    const byId=new Map(stories.filter(s=>!s.rec&&s.steps.length).map(s=>[s.id,s])), wyb=ids=>ids.map(id=>byId.get(id)).filter(Boolean);
    const places=MIEJSCA_DNIA.flatMap(([id,title])=>{const s=byId.get(id),i=s?.steps.findIndex(q=>q.title===title)??-1;if(i<0)return [];const p=s.steps[i].k?.x?.find(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])&&typeof x[2]==="string"&&x[2].trim()&&x[0]>=14&&x[0]<=24.2&&x[1]>=49&&x[1]<=55&& !x[2].startsWith("#"));return p?[{s,i,name:p[2]}]:[];});
    // Boże Narodzenie: opowieść dotyczy wprost tych świąt. W inne dni niczego nie przedstawiamy jako rocznicy bez danych.
    const week=Math.floor((day+3)/7),featured=pick(wyb(WYBRANE),week),maps=wyb(MAPY_TYGODNIA);
    return {day,featured,place:pick(places,day),map:pick(maps.filter(q=>q!==featured),week)||pick(maps,week),seasonal:m===12&&d>=24&&d<=26?byId.get("swieta")||null:null};
  }
  function editorialHtml(ops) {
    const {featured:s,place,map,seasonal}=editorialPicks(ops);if(!s&&!place&&!map&&!seasonal)return "";
    const date=q=>dateHtml(q).replace('class="op-data"','class="op-ed-date"');
    const card=(q,t,icon,name,sub,i=0)=>q?`<button class="op-ed-card" type="button" data-op-polec="${q.id}" data-krok="${i}"><i aria-hidden="true">${ic(icon)}</i><span><span class="op-ed-kicker">${t}</span><b>${esc(name)}</b><small>${esc(sub)}</small>${date(q)}</span>${ic("caret-right")}</button>`:"";
    const local=q=>`img/opowiesci/${q.id}.webp?v=1`;
    const hero=s?`<button class="op-ed-hero" type="button" data-op-polec="${s.id}"><img src="${s.okl?.[0]?commons(s.okl[0],640):local(s)}" alt="" decoding="async" onerror="this.parentElement.querySelector('.op-fk')?.remove();this.remove()"><span><span class="op-ed-kicker">Wybrane przez Atlas</span><b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${date(s)}${htmlPodpisOkladki(s)}</span></button>`:"";
    return `<section class="op-editorial" aria-label="Odkrywaj Polskę"><div class="op-ed-head"><h2>Odkrywaj Polskę</h2><span>Propozycje redakcji</span></div><div class="op-ed-layout">${hero}<div class="op-ed-stack">${place?card(place.s,"Miejsce dnia","map-pin",place.name,place.s.steps[place.i].title,place.i):""}${map?card(map,"Mapa tygodnia","map-trifold",map.title,map.sub):""}${seasonal?card(seasonal,"Świąteczne odkrycie","gift",seasonal.title,seasonal.sub):""}</div></div></section>`;
  }
  /* opowieści bez ocen idą na koniec, od najnowszych */
  const najlepsze = ops => { const w = s => window.Opinie?.wynik?.(s.id) ?? -1; return sortByDate(ops).sort((a, b) => w(b) - w(a)); };
  function menuHtml() { const pos = postepy(), ops = STORIES.filter(s => !s.rec); let i = 0;
    const groups=sortowanie==="groups", sorted=sortowanie==="best"?najlepsze(ops):sortByDate(ops,sortowanie), records=sortByDate(STORIES.filter(s=>s.rec),sortowanie);
    return `<h1 tabindex="-1">Opowieści</h1><p>${ops.length} krótkich historii o Polsce opowiedzianych mapami.</p>${groups ? baner(pos) : ""}${editorialHtml(ops)}
      <div class="op-gora"><label class="op-sz">${ic("magnifying-glass")}<input type="search" placeholder="Miasto lub temat" aria-label="Szukaj w opowieściach" autocomplete="off" enterkeyhint="search"></label><button type="button" class="op-los">${ic("sparkle")}Wylosuj</button><button type="button" class="op-los op-ok">${ic("map-pin")}W okolicy</button></div><label class="op-sort">Sortuj <select aria-label="Sortowanie opowieści"><option value="new"${sortowanie==="new"?" selected":""}>Ostatnio aktualizowane</option><option value="old"${sortowanie==="old"?" selected":""}>Najstarsze aktualizacje</option><option value="best"${sortowanie==="best"?" selected":""}>Najlepiej oceniane</option><option value="groups"${groups?" selected":""}>Według tematów</option></select></label><p class="op-ile" role="status"></p>${dalej(pos)}
      ${groups ? `<nav class="op-dz" aria-label="Działy opowieści">${GRUPY.map(([g, t]) => `<button type="button" data-op-dz="${g}">${t} <small>${ops.filter(s => grupa(s) === g && s.id !== NA_GORZE).length}</small></button>`).join("")}</nav>
      ${GRUPY.map(([g, t, d]) => `<h2 id="op-dz-${g}">${t}<small>${d}</small></h2><div class="op-g">${ops.filter(s => grupa(s) === g && s.id !== NA_GORZE).map(s => kafel(s, i++, pos)).join("")}</div>`).join("")}` : `<h2>${sortowanie==="old"?"Najstarsze aktualizacje":sortowanie==="best"?"Najlepiej oceniane":"Ostatnio aktualizowane"}</h2><div class="op-g">${sorted.map(s=>kafel(s,i++,pos)).join("")}</div>`}
      <h2>Rekordy Polski<small>pokazane na mapie, krok po kroku</small></h2><div class="op-g3">${records.map(s => maly(`data-open-opowiesci="${s.id}"`, s.icon, s.title, s.sub, s.color,s)).join("")}</div>
      <h2>Listy i rankingi</h2><div class="op-g3">${[["pl", "list-bullets", "Wszystkie rekordy", "#495057", "budynki, ulice, granice, odludzia, przyroda"], ["n", "map-pin", "Skąd te nazwy", "#a61e4d", "znaczenie nazw miejscowości"], ["g", "sparkle", "Twoja gmina", "#087cfc", "rekordy wybranej gminy"]].map(([k, ik, t, c, d]) => maly(`data-rek-list="${k}"`, ik, t, d, c)).join("")}</div><button type="button" class="op-kontakt" data-kontakt>${ic("envelope")}<span><b>Masz pomysł na opowieść?</b><small>Napisz, co warto pokazać albo co poprawić</small></span>${ic("caret-right")}</button><aside data-atlas-slot="story-gallery" hidden></aside>`; }
  function renderMenu() {
    box.innerHTML=menuHtml();
    if(!window.Opinie?.liczby?.())window.Opinie?.sumy?.().then(s=>{if(s&&box?.isConnected)sortowanie==="best"?renderMenu():window.Opinie.wpisz();});
    const pole=box.querySelector(".op-sz input"); pole.value=szuk;
    pole.addEventListener("input",()=>szukaj(pole.value));
    pole.addEventListener("keydown",e=>{if(e.key==="Enter")pole.blur();});
    box.querySelector(".op-los").addEventListener("click",losuj);
    box.querySelector(".op-sort select").addEventListener("change",e=>{
      sortowanie=e.target.value;
      try{localStorage.setItem("plots.op.sort",sortowanie);}catch{}
      renderMenu(); box.querySelector(".op-sort select").focus({preventScroll:true});
    });
    if(szuk)szukaj(szuk);else box.classList.remove("op-szuka");
    window.OpowiesciOkolica?.schowaj(box);
  }
  const schowajMenu = () => { if (!box || box.hidden) return; zwin = box.scrollTop; box.hidden = true; document.body.classList.remove("op-menu-on"); };
  const adres = () => { if (story && ui) { try { const u = new URL(location.href); u.searchParams.set("opowiesc", story.id); u.searchParams.set("krok", idx + 1); u.searchParams.delete("kino"); u.searchParams.delete("graj"); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ } return; }
    if (!box || box.hidden) { // po wyjściu na mapę cofnięta historia nie może zostawić w adresie galerii
      if (!document.body.classList.contains("op-open") && window.PlotsState?.get("tryb") === "mapa") try { const u = new URL(location.href); if (u.searchParams.get("tryb") === "opowiesci" || u.searchParams.has("opowiesc")) { for (const p of ["tryb", "opowiesc", "krok", "kino"]) u.searchParams.delete(p); history.replaceState(history.state, "", u); } } catch { /* adres to tylko wygoda */ }
      return; } try { const u = new URL(location.href); u.searchParams.set("tryb", "opowiesci"); for (const p of ["opowiesc", "krok", "kino", "stat", "rok", "miara"]) u.searchParams.delete(p); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ } };
  addEventListener("popstate", () => setTimeout(adres, 0)); // zamykany panel cofa historię i podmienia adres
  function menu() {
    if (document.body.classList.contains("op-open")) { close(); return; }
    punkty.bezPasa();
    window.Prezentacja?.isOpen?.() && window.Prezentacja.close(true); window.Struktura?.isOpen?.() && window.Struktura.close(true);
    window.StatsMap?.isOpen?.() && window.StatsMap.close(); window.DistanceModule?.isOpen?.() && window.DistanceModule.close(); app.closeLayers?.();
    if (!box) { box = document.createElement("section"); box.className = "op-menu"; box.hidden = true; box.setAttribute("aria-label", "Opowieści"); document.body.append(box); }
    if (box.hidden) { renderMenu(); box.hidden = false; box.scrollTop = zwin; document.body.classList.add("op-menu-on"); box.querySelector("h1").focus({ preventScroll: true }); }
    window.PlotsState?.set({ tryb: "opowiesci" }, "opowiesci");
    window.UIHistory?.open("opmenu", () => leave(true));
    adres();
    window.Track?.("opowiesci");
  }
  /* Wyjście z zakładki (inny tryb albo przycisk wstecz w przeglądarce). */
  function leave(back) {
    if (document.body.classList.contains("op-open")) close(back, false);
    if (podklad) { app.setBasemap(podklad, false); podklad = null; } // po wyjściu wraca podkład wybrany przez użytkownika
    if (!box || box.hidden) { if (window.PlotsState?.get("tryb") === "opowiesci") window.PlotsState.set({ tryb: "mapa" }, "opowiesci"); return; }
    schowajMenu(); zwin = 0; szuk = ""; if (!back) window.UIHistory?.dismiss?.("opmenu");
    window.PlotsState?.set({ tryb: "mapa" }, "opowiesci");
    try { const u = new URL(location.href); u.searchParams.delete("tryb"); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ }
  }
  /* Sam tekst i pierwsze zdjęcie kroku, dla listy opowieści z okolicy. */
  async function tresc(id, i) { await window.Jezyk?.opowiesc(id); const T = s => window.Jezyk ? window.Jezyk.czysty(s) : s;
    const q = STORIES.find(s => s.id === id)?.steps[i]; if (!q?.draw) return null; const d = document.createElement("template"); d.innerHTML = (await q.draw(q.v0)).html;
    const im = d.content.querySelector(".op-foto img"), g = im ? null : (await galeria(id))[q.title]?.[0];
    return { tekst: T(d.content.querySelector(".op-t")?.textContent.trim() || ""), img: im ? im.getAttribute("src") : g ? commons(g[0], 500) : "", alt: im?.alt || g?.[3] || "", podpis: im?.closest("figure")?.querySelector("figcaption")?.innerHTML || (g ? `Fot. ${esc(g[1])}, ${esc(g[2])}` : "") };
  }
  /* Podkład z sieci zamilkł w trakcie kroku: krok o jednym miejscu przechodzi na nasz wycinek zdjęcia, o ile czytelnik nic jeszcze nie wybrał. */
  document.addEventListener("plots:podklad-zapas", e => { if (e.detail && ui && story?.steps[idx]?.draw && wariant == null && !blisko && !mapaRuszona) render(); });
  window.Opowiesci = { wycinek: at => { const w = wyciety("orto", at); if (w && ui) podspod(w); }, open, menu, leave, close, isOpen: () => document.body.classList.contains("op-open"), stories: () => STORIES.map(s => s.id), catalog: () => STORIES.map(s => {const entry=spis().get(s.id);return {id:s.id,title:s.title,sub:s.sub,updated:storyDate(s)||null,steps:s.steps.map((q,i)=>({title:q.title,search:entry?.k[i]?.[1]||"",x:q.k?.x||null}))};}), go: i => go(i), krok: (id, i) => STORIES.find(s => s.id === id)?.steps[i], tresc, state: () => ({ story: story?.id, idx, gra }), graj };
  document.addEventListener("click", e => { const k = e.target.closest("[data-op-krok]"), s = e.target.closest(".op-spb"); if (k && story) { go(+k.dataset.opKrok); return; }
    if (s) { const n = s.closest(".op-sc").querySelector(".op-roz"), ma = n.hidden; n.hidden = !ma; s.setAttribute("aria-expanded", ma); if (ma) n.scrollIntoView({ block: "nearest", behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" }); } });
  document.addEventListener("click", e => { const d = e.target.closest("[data-op-dz]"); if (d) document.getElementById("op-dz-" + d.dataset.opDz)?.scrollIntoView({ behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" }); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-open-opowiesci],[data-op-polec]"), rl = e.target.closest("[data-rek-list]");
    if (rl) { e.preventDefault(); window.Dashboard?.fun?.(rl.dataset.rekList); }
    else if (b) { e.preventDefault(); open(b.dataset.openOpowiesci || b.dataset.opPolec || null, +b.dataset.krok || 0); } });
  if (new URLSearchParams(location.search).get("tryb") === "opowiesci" && !new URLSearchParams(location.search).has("opowiesc")) menu();
  const q = new URLSearchParams(location.search); if (q.has("opowiesc")) setTimeout(() => open(q.get("opowiesc") || null, Math.max(0, (+q.get("krok") || 1) - 1)).then(() => q.get("graj") === "1" && graj(true)), 600);
})();
