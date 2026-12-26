/* Opowieści o Polsce: osobna zakładka z galerią. Krótkie historie z danych (wzór: Our World in Data, The Pudding) i rekordy dla zabawy.
   Rodzaje: „groups” (kartogram wskaźnika i mediany dla grup gmin: dawne zabory, wielkość gminy, odległość od dużego miasta, gminy nadmorskie),
   „wiz” (gotowe zbiory z opowiesci-nowe.js: pola przy dawnej granicy, miasta, kolej, nazwy, nazwiska, dojazdy, prognoza), „rec” (rekordy na mapie)
   i „top” (gmina z najwyższą albo najniższą wartością i pierwsza piątka), podzielone na krótkie tematy.
   Wejście z zakładki „Opowieści” (data-mode-go="opowiesci"), po zamknięciu opowieści powrót do galerii.
   Kolory grup z palety Okabe-Ito (czytelne przy daltonizmie). Sterowanie: Dalej/Wstecz, strzałki, Esc.
   Linki: ?tryb=opowiesci (galeria), ?opowiesc=zabory&krok=3, ?opowiesc=domy&krok=2&kino=1 (tryb kinowy bez żądania pełnego ekranu) */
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
:root{--op-w:460px}.op-card{position:fixed;z-index:60;left:16px;top:16px;bottom:16px;width:var(--op-w);display:flex;flex-direction:column;background:#fff;border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.16);font:15px/1.5 var(--ui,system-ui,sans-serif);color:#1c1c1e}
.op-sc{flex:1;overflow:auto;padding:18px 20px 8px;scrollbar-width:thin;scrollbar-color:#cfd4da transparent}@media (max-width:760px){.op-sc{scrollbar-width:none}}
.op-k{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;letter-spacing:.02em;color:var(--op-c,#495057);text-transform:uppercase}
.op-k .ic{width:18px;height:18px}.op-k span{flex:1}
.op-back{border:0;background:#f1f3f5;border-radius:999px;height:34px;padding:0 12px 0 8px;display:flex;align-items:center;gap:4px;cursor:pointer;color:#1c1c1e;font:600 13px var(--ui,system-ui,sans-serif);text-transform:none;letter-spacing:0}.op-back .ic{width:16px;height:16px}
.op-card h2{margin:8px 0 6px;font-size:23px;line-height:1.2;letter-spacing:-.015em}
.op-fk{font-style:normal;font-size:10.5px;line-height:1.3;color:#6b7280}.op-foto{margin:2px 0 12px}.op-foto img{cursor:zoom-in;display:block;width:100%;height:210px;object-fit:cover;border-radius:12px;background:#eceef2}.op-foto figcaption{margin-top:4px;font-size:11.5px;color:#6b7280}.op-card .op-foto.op-f2{float:none;width:auto;margin:10px 0 4px}.op-card .op-foto.op-f2 img{height:auto;max-height:240px;aspect-ratio:auto;object-fit:contain;background:#f4f1ea}.op-foto a{color:inherit}
.op-t{margin:0 0 14px;color:#343a40;font-size:16px;line-height:1.55}.op-t b{color:#1c1c1e}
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
.op-nav{display:flex;align-items:center;gap:10px;padding:10px 14px 14px;border-top:1px solid #f1f3f5}
.op-nav button{border:0;border-radius:12px;padding:10px 14px;font:600 14px var(--ui,system-ui,sans-serif);cursor:pointer;display:flex;gap:6px;align-items:center}
.op-nav .op-prev{background:#f1f3f5;color:#1c1c1e}.op-nav .op-next{background:var(--op-c,#1c1c1e);color:#fff;margin-left:auto}
.op-nav button:disabled{opacity:.35;cursor:default}.op-nav .ic{width:16px;height:16px}.op-uch,.op-nav .op-mapa,.op-palec,.op-dziob{display:none}
.op-wyj{position:fixed;z-index:46;top:calc(12px + env(safe-area-inset-top));right:12px;display:flex;align-items:center;gap:7px;min-height:44px;padding:0 17px 0 13px;border:0;border-radius:999px;background:#fff;color:#1c1c1e;box-shadow:0 4px 16px rgba(16,24,40,.2);font:600 14px var(--ui,system-ui,sans-serif);cursor:pointer}.op-wyj .ic{width:17px;height:17px}.op-wyj:hover{background:#f1f3f5}
.op-wie{position:relative;z-index:2;flex:none;height:0}.op-wie button{position:absolute;left:50%;bottom:7px;transform:translateX(-50%);display:flex;align-items:center;gap:5px;min-height:34px;padding:0 13px 0 15px;border:0;border-radius:999px;background:#fff;color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000);box-shadow:0 2px 12px rgba(16,24,40,.24);font:600 12.5px var(--ui,system-ui,sans-serif);white-space:nowrap;pointer-events:none;transition:opacity .2s}.op-wie button .ic{width:15px;height:15px;transform:rotate(90deg);animation:op-kiwa 1.7s ease-in-out infinite}.op-wie.nie button{opacity:0;pointer-events:none;visibility:hidden}@keyframes op-kiwa{50%{transform:translateY(3px) rotate(90deg)}}
.op-dots{display:flex;gap:clamp(2px,.4vw,5px);flex:0 1 128px;min-width:0;justify-content:center}.op-dots i{flex:0 1 7px;min-width:3px;aspect-ratio:1;border-radius:50%;background:#dee2e6}.op-dots i.on{background:var(--op-c,#1c1c1e)}.op-dots.duzo{gap:0;border-radius:3px;overflow:hidden;align-self:center}.op-dots.duzo i{flex:1 1 0;min-width:0;height:5px;aspect-ratio:auto;border-radius:0}.op-dots.duzo i.by{background:var(--op-c,#1c1c1e)}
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
.op-pod{margin:-6px 0 10px}
/* galeria */
.op-menu{position:fixed;inset:0;z-index:7;overflow:auto;background:#f6f6f9;font:15px/1.45 var(--ui,var(--ui,system-ui,sans-serif));color:#1c1c1e;padding:76px max(28px,calc((100vw - 1240px)/2)) 60px;scrollbar-gutter:stable}
.op-menu[hidden]{display:none}body.op-menu-on :is(.side-mods,#layersFab,.fabs,.ext-chip,.urz-pin,.urz-panel,.bm-toggle,.distance-fab){visibility:hidden}
.op-menu h1{margin:0;font-size:32px;line-height:1.15;letter-spacing:-.02em}.op-menu h1+p{margin:6px 0 22px;color:#5f636c}
.op-menu h2{margin:34px 0 12px;font-size:20px;letter-spacing:-.01em}.op-menu h2 small{margin-left:8px;font-size:13.5px;font-weight:500;color:#6b7078;letter-spacing:0}
.op-dz{display:flex;flex-wrap:wrap;gap:8px;margin:0 -4px;padding:4px}.op-dz::-webkit-scrollbar{display:none}.op-dz button{flex:none;min-height:40px;padding:8px 15px;border:0;border-radius:999px;background:#eef2f4;color:#254B5D;font:600 14px/1.2 inherit;font-family:inherit;cursor:pointer;transition:background .15s}.op-dz button:hover{background:#dfe7eb}.op-dz button:focus-visible{outline:3px solid #1c7ed6;outline-offset:2px}.op-dz small{margin-left:3px;font-size:12px;font-weight:500;color:#5c7480}.op-menu h2{scroll-margin-top:14px}.op-menu [hidden]{display:none!important}
.op-sort{display:flex;align-items:center;gap:8px;margin:0 0 16px;font-size:13px;font-weight:600;color:#254B5D}.op-sort select{min-width:0;font:inherit;min-height:44px;max-width:100%;padding:0 30px 0 12px;border:1px solid #dce4e8;border-radius:12px;background:#fff;color:#254B5D}.op-data{display:block;color:#69747a;font-size:11.5px;line-height:1.35;font-weight:500}.op-card .op-data{margin:2px 0 9px}.op-zoom3d{justify-self:start;display:inline-flex;align-items:center;gap:5px;border:1px solid #dce4e8;border-radius:10px;background:#f1f5f6;color:#254B5D;min-height:44px;padding:4px 10px;font:600 12px var(--ui,system-ui,sans-serif);cursor:pointer;margin:0 0 10px}.op-zoom3d .ic{width:16px;height:16px}.op-gora{display:flex;gap:10px;max-width:620px;margin:0 0 14px}.op-menu h1+p{margin-bottom:14px!important}.op-sz{flex:1;min-width:0;display:flex;align-items:center;gap:9px;height:48px;padding:0 14px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #dde3e6;color:#5f636c}.op-sz:focus-within{box-shadow:0 0 0 2.5px #306078}.op-sz .ic{width:20px;height:20px;flex:none}.op-sz input{flex:1;min-width:0;height:100%;border:0;outline:0!important;background:none;font:inherit;font-size:16px;color:#1c1c1e}
.op-los{display:flex;align-items:center;gap:7px;height:48px;padding:0 16px;border:0;border-radius:14px;background:#306078;color:#fff;font:600 15px/1 inherit;font-family:inherit;cursor:pointer}.op-los:hover{background:#254B5D}.op-los .ic{width:19px;height:19px}.op-ile{margin:0 0 6px;font-weight:600;color:#254B5D}.op-ile:empty{display:none}
.op-szuka :is(.op-dz,.op-dalej,.op-roz,.op-k3:not(.op-wynik)){display:none}body:not(.no-anim) .op-menu.op-szuka:not([hidden]) .op-k2{animation:none}.op-tr{display:flex;align-items:center;gap:5px;font-weight:600;color:#254B5D!important}.op-tr .ic{width:14px;height:14px;flex:none}
.op-dalej{display:flex;align-items:center;gap:14px;width:100%;max-width:620px;margin:0 0 16px;padding:0 14px 0 0;border:0;border-radius:16px;overflow:hidden;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:0 1px 3px rgba(20,30,60,.08),0 6px 20px rgba(20,30,60,.05)}.op-dalej img{width:112px;height:84px;flex:none;object-fit:cover}.op-dalej span{flex:1;min-width:0;padding:8px 0}.op-dalej b{display:block;font-size:16.5px;line-height:1.25}.op-dalej small{font-size:12.5px;font-weight:600;color:color-mix(in srgb,var(--oc) 82%,#000)}.op-dalej em{display:block;overflow:hidden;font-style:normal;font-size:13px;color:#5f636c;white-space:nowrap;text-overflow:ellipsis}.op-dalej>.ic{width:20px;height:20px;flex:none;color:#5f636c}
.op-tyt{margin:0 0 20px;border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(20,30,60,.08),0 10px 30px rgba(20,30,60,.09)}.op-szuka .op-tyt:has(>[hidden]){display:none}.op-tg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.op-tg img{display:block;width:100%;height:100%;min-height:0;height:210px;object-fit:cover}.op-tg u{align-self:flex-start;padding:4px 10px;border-radius:999px;background:color-mix(in srgb,var(--oc) 10%,#fff);color:var(--oc);font-size:12.5px;font-weight:700;text-decoration:none}.op-tg>span{display:flex;flex-direction:column;justify-content:center;gap:7px;padding:14px 26px}.op-tg b{font-size:28px;line-height:1.1;letter-spacing:-.02em}.op-tg small{font-size:16.5px;line-height:1.45;color:#4a4f56}.op-tg em{display:flex;align-items:center;gap:8px;align-self:flex-start;margin-top:4px;padding:9px 16px;border-radius:12px;background:var(--oc);color:#fff;font-style:normal;font-weight:600}.op-tg em .ic{width:18px;height:18px}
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
@media (max-width:760px){.op-card{left:8px;right:8px;top:auto;bottom:8px;width:auto;height:46dvh;max-height:none;border-radius:16px;transition:height .28s cubic-bezier(.2,.9,.3,1)}.op-card[data-w="duza"]{height:min(80dvh,calc(100dvh - 96px))}.op-card[data-w="mini"]{height:auto}.op-card[data-w="mini"] :is(.op-mjs,.op-sc>:not(.op-k):not(h2):not(.op-zoom3d)){display:none}.op-card[data-w="mini"] .op-sc{flex:none;padding-bottom:10px}body.no-anim .op-card{transition:none}.op-uch{display:flex;flex:none;align-items:center;justify-content:center;width:100%;height:24px;padding:0;border:0;background:none;cursor:pointer;touch-action:none}.op-uch::before{content:"";width:44px;height:5px;border-radius:3px;background:#ced4da}.op-uch+.op-sc{padding-top:2px}.op-nav{padding:7px 12px 10px;gap:8px}.op-nav .op-mapa{display:flex;background:#f1f3f5;color:#1c1c1e;padding:10px 11px}.op-nav .op-prev{font-size:0;gap:0;padding:12px}.op-dots{max-width:88px}.op-card h2{font-size:20px}.op-sc{padding:14px 16px 6px}.op-t{font-size:15.5px;line-height:1.5}.op-foto{float:right;width:34%;margin:4px 0 6px 12px}.op-foto img{height:auto;aspect-ratio:1}.op-foto figcaption{font-size:10.5px;line-height:1.3}.op-sc::after{content:"";display:block;clear:both}.op-r{grid-template-columns:96px 1fr 56px;font-size:12.5px}}
/* zdjęcia: na dużym ekranie mozaika nad tekstem, na telefonie rządek do przesuwania pod tekstem */
.op-gal{display:flex;gap:8px;min-height:122px;overflow-x:auto;scrollbar-width:none;margin:4px 0 12px;overscroll-behavior-x:contain}.op-gal::-webkit-scrollbar{display:none}.op-card .op-kf{position:relative;float:none;flex:none;width:148px;margin:0}.op-card .op-kf img{width:100%;height:104px;aspect-ratio:auto;object-fit:cover;object-position:50% 35%;border-radius:12px}.op-card .op-kf figcaption{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10px}
@media (min-width:1100px){:root{--op-w:clamp(500px,46vw,1080px)}body.a11y-big{--op-w:clamp(440px,40vw,940px)}
  .op-card .op-sc{padding:22px 30px 10px}.op-card h2{margin:12px 0 14px;font-size:clamp(28px,2.25vw,42px);line-height:1.12;letter-spacing:-.022em;text-wrap:balance}.op-card .op-t{max-width:64ch;margin:18px 0 14px;font-size:clamp(17.5px,1.12vw,21px);line-height:1.6;color:#2b3036;text-wrap:pretty}
  .op-card .op-foto.op-gl img{height:clamp(230px,44vh,600px);border-radius:16px}
  .op-moz{display:grid;gap:8px;height:clamp(240px,46vh,640px);grid-template-columns:1.75fr 1fr;grid-template-rows:1fr 1fr}.op-moz[data-n="1"]{grid-template-columns:1.35fr 1fr;grid-template-rows:1fr}.op-moz:is([data-n="3"],[data-n="4"]){grid-template-columns:1.5fr .8fr .8fr}.op-moz.pion{grid-template-columns:.95fr 1fr}.op-moz.pion:is([data-n="3"],[data-n="4"]){grid-template-columns:1.1fr .9fr .9fr}
  .op-moz>.op-foto{position:relative;float:none!important;width:auto!important;margin:0!important;min-width:0;min-height:0;overflow:hidden;border-radius:14px}.op-moz>.op-gl{grid-row:1/-1}.op-moz[data-n="3"]>.op-kf:nth-child(2){grid-column:2/-1}
  .op-card .op-moz>.op-foto img{width:100%;height:100%!important;max-height:none;aspect-ratio:auto!important;object-fit:cover!important;object-position:50% 35%;border-radius:0;transition:transform .5s cubic-bezier(.2,.9,.3,1)}.op-moz>.op-foto img:hover{transform:scale(1.03)}
  .op-moz figcaption{position:absolute;inset:auto 0 0;margin:0!important;padding:22px 11px 8px;background:linear-gradient(transparent,rgba(12,16,22,.78));color:#fff!important;font-size:12px!important;line-height:1.3;white-space:normal!important;pointer-events:none}.op-moz figcaption a{pointer-events:auto;color:#e6e9ed}.op-moz>.op-kf figcaption{font-size:11px!important;padding:18px 9px 6px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .op-sc:has(.op-sym,.op-lo) .op-moz{height:clamp(190px,30vh,420px)}.op-sc:has(.op-sym)>.op-foto.op-gl img{height:clamp(190px,30vh,420px)!important}.op-sc:has(.op-prf,.op-mia) .op-moz{height:clamp(150px,21vh,320px)}.op-sc:has(.op-prf,.op-mia)>.op-foto.op-gl img{height:clamp(150px,21vh,320px)!important}
  .op-card .op-foto.op-f2 img{max-height:min(46vh,560px)}.op-card .op-mjs{padding-inline:18px!important}.op-card .op-nav{padding:12px 28px 18px}.op-card .op-nav button{padding:13px 22px;font-size:16px;border-radius:14px}.op-card .op-dots{flex-basis:220px}.op-card .op-src{font-size:12.5px}}
body.no-anim .op-moz img{transition:none!important}
.op-pas,.op-nt,.op-zas,.op-wyj.op-lista{display:none}.op-card .op-foto.op-szer{float:none;width:auto;margin:2px 0 12px}
@media (max-width:760px){.op-card{overflow:hidden}.op-card[data-w="pol"]{height:50dvh}.op-sc{overscroll-behavior:contain;padding-bottom:20px;mask-image:linear-gradient(#000 calc(100% - 20px),transparent)}.op-uch,.op-pas,.op-mjs{position:relative;z-index:1;background:#fff}.op-pas{display:flex;flex:none;gap:3px;padding:0 16px 8px}.op-pas i{flex:1;height:3px;border-radius:2px;background:#e3e7ea;transition:background .25s}.op-pas i.on{background:var(--op-c,#1c1c1e)}
  .op-nav{border-top:0;padding-top:5px;position:relative;background:#fff}.op-nav .op-dots,.op-nav .op-prev:disabled{display:none}.op-nav .op-prev{order:-2;min-width:44px;min-height:44px;justify-content:center}.op-nav .op-prev .ic{transform:rotate(90deg)}.op-nav .op-mapa{order:-1;min-height:44px}
  .op-nav .op-next{flex:1;min-width:0;min-height:44px;margin:0;padding:6px 14px;gap:0 10px;display:grid;grid-template-columns:1fr auto;text-align:left;background:color-mix(in srgb,var(--op-c,#1c1c1e) 11%,#fff);color:#1c1c1e}
  .op-nd{grid-column:1;font-size:11px;line-height:1.2;font-weight:600;color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000)}.op-nt{display:block;grid-column:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;line-height:1.25}
  .op-next .ic{grid-area:1/2/3/3;align-self:center;transform:rotate(90deg);color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000)}
  .op-next .ic{display:none}.op-nav{padding-bottom:2px}
  .op-dziob{display:grid;flex:none;place-items:center;width:100%;height:30px;padding:0 0 4px;border:0;background:#fff;color:color-mix(in srgb,var(--op-c,#1c1c1e) 85%,#000);cursor:pointer;touch-action:none}.op-dziob svg{width:46px;height:17px;animation:op-dziob 1.7s ease-in-out infinite}@keyframes op-dziob{0%,100%{transform:translateY(-3px);opacity:.55}50%{transform:translateY(3px);opacity:1}}
  .op-ucz .op-palec{display:grid;place-items:center;align-content:center;gap:8px;position:absolute;z-index:3;inset:auto 0 80px;height:150px;padding-top:46px;background:linear-gradient(transparent,#fff 42%);color:#1c1c1e;text-align:center;font:600 15.5px/1.35 var(--ui,system-ui,sans-serif);animation:op-pal 5.6s ease both;pointer-events:none}.op-palec i{display:none}.op-palec i::before{content:"";position:absolute;left:50%;top:6px;width:4px;height:84px;margin-left:-13px;border-radius:2px;background:linear-gradient(var(--op-c,#1c1c1e),transparent);opacity:.45}.op-palec svg{position:absolute;left:6px;top:50px;width:50px;height:50px;color:color-mix(in srgb,var(--op-c,#1c1c1e) 80%,#000);animation:op-reka 1.6s cubic-bezier(.4,0,.2,1) 3 both}.op-palec small{font-weight:400;font-size:13px;color:#5c636a}
  .op-ucz .op-sc{animation:op-podskok 1.6s cubic-bezier(.4,0,.2,1) 3}}
/* telefon: tekst na całą szerokość, małe zdjęcie obok tytułu, karta tak wysoka, jak treść (dopasuj) */
@media (max-width:760px){.op-card[data-w="pol"]{height:var(--op-h,50dvh)}.op-wyj.op-lista{display:flex;right:auto;left:12px;padding:0 17px 0 11px}.op-card .op-back{display:none}
  /* przeciąganie: szara zasłona gęstnieje, strzałka zapełnia się kolorem, gdy puszczenie zmieni krok */
  .op-zas{display:grid;place-items:center;position:absolute;z-index:2;inset:0;background:#495057;opacity:0;pointer-events:none}.op-zas.wraca{transition:opacity .2s}
  .op-zas i{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;border:3px solid rgba(255,255,255,.75);color:#fff;transform:rotate(var(--r,0deg)) scale(var(--s,.7));transition:background .16s,border-color .16s}.op-zas .ic{width:30px;height:30px}
  .op-zas.go i{background:var(--op-c,#1c1c1e);border-color:#fff}
  .op-uch{height:20px}.op-pas{padding-bottom:9px}.op-uch+.op-pas+.op-sc{padding:0 18px 22px;mask-image:linear-gradient(#000 calc(100% - 12px),transparent)}.op-sc:has(+.op-wie.ma){mask-image:linear-gradient(#000 calc(100% - 30px),transparent)!important}
  .op-sc{display:grid;grid-template-columns:minmax(0,1fr) auto;align-content:start}.op-sc::after{display:none}.op-sc>*{grid-column:1/-1;min-width:0}
  .op-card .op-k{font-size:11px;gap:6px;min-height:22px;align-self:end}.op-card .op-k .ic{width:15px;height:15px}.op-card h2{margin:2px 0 9px;font-size:20px;line-height:1.18;text-wrap:balance}
  .op-t{margin-bottom:11px;font-size:15px;line-height:1.5;color:#2b3036;text-wrap:pretty}
  .op-sc.op-zf>:is(.op-k,h2){grid-column:1}.op-card[data-w="mini"] .op-sc.op-zf>:is(.op-k,h2){grid-column:1/-1}.op-sc.op-zf>.op-k{grid-row:1}.op-sc.op-zf>h2{grid-row:2;align-self:start}
  .op-sc.op-zf>.op-gl{display:contents}.op-sc.op-zf>.op-gl img{grid-column:2;grid-row:1/3;width:108px;height:84px!important;aspect-ratio:auto!important;margin:1px 0 10px 14px;border-radius:12px;align-self:start}
  .op-sc.op-zf>.op-gl figcaption{grid-column:1/-1;order:1;margin:0 0 4px;font-size:11px}.op-sc>.op-f2{order:2}.op-card .op-foto.op-f2 img{min-height:150px}.op-pk{left:8px;right:8px;bottom:calc(var(--op-h,50vh) + 14px);width:max-content;max-width:calc(100vw - 16px);padding:3px;border-radius:14px;transition:bottom .3s}.op-pk button{min-height:38px;padding:3px 10px 3px 3px;font-size:12.5px;gap:6px}.op-pk:has(button:nth-of-type(7)) button{min-height:34px;padding:3px 10px}.op-pk:has(button:nth-of-type(7)) button>i{display:none}.op-pk i{width:32px;height:32px}.op-sc>.op-src{order:3;margin-top:2px;font-size:11px}
  .op-wy{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:9px}.op-sc>.op-wy{grid-column:1/-1}.op-wy button{min-height:38px;padding:6px 11px 6px 9px;gap:7px;font-size:13px;border-radius:999px}.op-wy u{display:none}.op-wy span{flex:none}.op-seg{margin-bottom:9px}.op-seg button{min-height:36px;padding:7px 6px;font-size:13px}
  .op-card .op-k span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .op-wie.ma{height:26px}.op-wie button{bottom:0;min-height:26px;padding:0 10px;background:none;box-shadow:none}.op-card[data-w="mini"] .op-wie{height:0}
  .op-mj{padding:4px 18px 3px}.op-nav{padding-top:4px}.op-dziob{height:24px;padding-bottom:3px}.op-dziob svg{width:40px;height:14px}}
@keyframes op-pal{0%{opacity:0}7%,90%{opacity:1}100%{opacity:0;visibility:hidden}}@keyframes op-reka{0%{transform:translateY(6px);opacity:0}18%{transform:none;opacity:1}70%{transform:translateY(-46px);opacity:1}100%{transform:translateY(-52px);opacity:0}}@keyframes op-podskok{18%{transform:none}70%{transform:translateY(-26px)}100%{transform:none}}
body.no-anim :is(.op-dziob svg,.op-wie .ic,.op-palec svg,.op-sc){animation:none}
@media (prefers-reduced-motion:reduce){:is(.op-dziob svg,.op-wie button .ic,.op-ucz .op-palec svg,.op-ucz .op-sc){animation:none}}
body.no-anim .op-r i u{transition:none}
/* Kino: wciąż ta sama mapa i te same animacje. Tylko układ czytania jest inny. */
body:not(.op-film) :is(.op-film-kicker,.op-film-czytaj,.op-film-mapa){display:none!important}.op-film-enter{background:#e8eff1;color:#254b5d;min-width:44px;min-height:44px;justify-content:center;flex:none}.op-film-exit[hidden]{display:none!important}.op-film-exit{display:none}
.op-film :is(.op-film-czytaj,.op-film-mapa):focus-visible,.op-film-enter:focus-visible,.op-film-exit:focus-visible{outline:3px solid #1c7ed6;outline-offset:3px}
body.op-film{--op-film-h:min(34dvh,248px);--op-film-bottom:max(8px,env(safe-area-inset-bottom,0px));--op-film-top:max(12px,env(safe-area-inset-top,0px))}
html[data-atlas-portal] body.op-film #map{inset:0!important}body.op-film #atlasChrome,body.op-film :is(.op-wyj,.op-pk,#mpKamerdyner,.op-uch,.op-wie,.op-dziob,.op-palec,.op-mapa,.op-film-enter){display:none!important}
html[data-atlas-portal] body.op-film .op-card,body.op-film .op-card{position:fixed;inset:auto max(8px,env(safe-area-inset-right,0px)) var(--op-film-bottom) max(8px,env(safe-area-inset-left,0px));width:min(650px,calc(100% - 24px));height:var(--op-film-h);max-height:var(--op-film-h);margin:0 auto;border-radius:20px;box-shadow:0 10px 40px #172a3d4d;background:#fff;transition:none;overflow:hidden}
body.op-film .op-card .op-sc{display:flex;flex-direction:column;flex:1;min-height:0;gap:3px;padding:10px 16px 3px;mask-image:none;overflow:auto;overscroll-behavior:contain}
body.op-film:not(.op-czytaj) .op-mjs,body.op-film.op-czytaj .op-card .op-sc>:is(.op-k,.op-data,.op-moz,.op-foto,.op-gal,.op-roz),body.op-film:not(.op-czytaj) .op-card .op-sc>:not(:is(h2,.op-t,.op-film-kicker,.op-sym,.op-lo,.op-lg,.op-leg,.op-legt,.op-wy,.op-seg,.op-src,.op-zoom3d,.op-loading,.op-retry)){display:none!important}
body.op-film .op-card .op-sc>h2{display:block;font-size:clamp(17px,2.4vw,25px);line-height:1.13;color:#24383e;margin:0 0 2px;letter-spacing:-.02em;overflow-wrap:anywhere;flex:none}
body.op-film .op-card .op-sc>:is(.op-t,.op-film-kicker,.op-sym,.op-lo,.op-lg,.op-leg,.op-legt,.op-wy,.op-seg,.op-src,.op-zoom3d,.op-loading,.op-retry){display:block!important;flex:none;margin:0 0 3px}
body.op-film .op-card .op-sc>:is(.op-lg,.op-leg,.op-legt,.op-wy,.op-seg){display:flex!important;flex-wrap:wrap}
body.op-film .op-card .op-sc>.op-leg{flex-wrap:nowrap}
body.op-film .op-card .op-sc>.op-src:empty{display:none!important}
body.op-film .op-card .op-sc>.op-film-kicker{order:-4}
body.op-film .op-card .op-sc>h2{order:-3}
body.op-film .op-card .op-sc>:is(.op-sym,.op-lo){order:-2}
body.op-film .op-card .op-sc>.op-t{order:-1;font-size:14px;line-height:1.45;color:#2b3f47}
body.op-film .op-film-kicker{font-size:11px;font-weight:750;color:#254b5d;text-transform:uppercase;letter-spacing:.055em}
body.op-film .op-card.op-ciasno .op-sc>.op-src{display:none!important}body.op-film .op-card.op-ucina .op-sc{mask-image:linear-gradient(#000 calc(100% - 26px),transparent);padding-bottom:22px}
html body.op-film:not(.no-anim) .op-card.op-film-ruch.op-film-ruch{transition:height .28s cubic-bezier(.2,.9,.3,1)}
body.op-film .op-nav :is(.op-film-czytaj,.op-film-mapa){flex:none;min-height:44px;padding:0 13px;justify-content:center;gap:7px;font-size:13.5px;color:#203e49;background:#f1f4f5;white-space:nowrap}.op-film .op-nav .op-film-mapa{background:color-mix(in srgb,var(--op-c,#306078) 11%,#fff)}.op-film .op-nav :is(.op-film-czytaj,.op-film-mapa) .ic{width:17px;height:17px;flex:none;transition:transform .2s}.op-film .op-nav .op-film-czytaj:not(.op-zw) .ic{transform:rotate(180deg)}
body.op-film.op-czytaj .op-mjs:not(:empty){display:flex;flex-wrap:wrap;gap:6px;flex:none;max-height:142px;overflow-y:auto;padding:8px 14px!important;border-top:1px solid #e6eced}.op-film .op-mjs .op-mj{display:contents}.op-film .op-mjs .op-mj:has([data-op-mapa]){display:none}.op-film.op-czytaj .op-mjs:not(:has(.op-mj:not(:has([data-op-mapa])))){display:none!important}
body.op-film .op-card .op-src{font-size:10px;color:#51616a;line-height:1.3}
body.op-film .op-card .op-sy[aria-label="Zatrzymaj animację"] .op-sy-z:has(.ic)::before,.op-film .op-lo:not(.op-stoi) .op-sy-z:has(.ic)::before{content:"Ⅱ";font-weight:750}.op-film .op-card .op-sy[aria-label="Zatrzymaj animację"] .op-sy-z .ic,.op-film .op-lo:not(.op-stoi) .op-sy-z .ic{display:none}
body.op-film .op-card .op-sy{min-height:32px;align-items:center;padding:0}.op-film .op-card .op-sy output{font-size:14px;line-height:1.25}.op-film .op-card .op-sy-z{opacity:1;transform:none;width:30px;height:30px}
body.op-film .op-card .op-nav{padding:5px 10px 8px;gap:8px;min-height:52px;background:#fff;border-top:1px solid #e6eced;flex:none}.op-film .op-nav .op-prev{display:flex;min-width:44px;min-height:44px;justify-content:center;font-size:0}.op-film .op-nav .op-next{min-width:0;min-height:44px;flex:1;display:grid;grid-template-columns:1fr auto;gap:0 9px;margin:0;justify-content:start;padding:5px 12px;color:#203e49;background:#e8eff1;text-align:left}.op-film .op-nd{font-size:11px}.op-film .op-nt{display:block;font-size:13px;grid-column:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.op-film .op-next .ic{display:block;grid-column:2;grid-row:1/3;transform:none}.op-film .op-nav .op-dots,.op-film .op-pas{display:none}
body.op-film .op-film-exit:not([hidden]){display:flex;position:fixed;z-index:85;top:var(--op-film-top);right:max(12px,env(safe-area-inset-right,0px));align-items:center;gap:7px;min-height:44px;padding:0 14px;border:0;border-radius:14px;box-shadow:0 3px 15px #172a3d38;background:#fff;color:#254b5d;font:700 13px var(--ui,system-ui,sans-serif);cursor:pointer}.op-film-exit .ic{width:17px;height:17px}
html[data-atlas-portal] body.op-film .op-czas,body.op-film .op-czas{left:max(12px,env(safe-area-inset-left,0px));top:var(--op-film-top);width:100px;transform:none}
html[data-atlas-portal] body.op-open.op-film .plots-podklad-znak:not([hidden]){display:block!important}
html[data-atlas-portal] body.op-film .plots-podklad-znak,body.op-film .plots-podklad-znak{top:calc(var(--op-film-top) + 52px);right:max(12px,env(safe-area-inset-right,0px));pointer-events:none}
body.op-film :is(.maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right){bottom:calc(var(--op-film-h) + var(--op-film-bottom) + 8px);transition:none}
@media(max-width:760px){.op-film-enter{font-size:0!important;padding:10px!important;gap:0!important}.op-film-enter .ic{width:20px;height:20px}.op-film .op-nav .op-prev .ic{transform:none}.op-film .op-card .op-nav .op-next{font-size:13px}}
@media(max-height:500px){body.op-film{--op-film-h:min(43dvh,212px)}body.op-film .op-czas{width:74px}.op-film .op-card .op-sc{padding-top:6px}.op-film .op-card .op-nav{min-height:48px;padding:2px 6px}body.op-film .op-card .op-sc>.op-t{font-size:12.5px}body.op-film .op-nav :is(.op-film-czytaj,.op-film-mapa) span{display:none}}
@media(max-width:760px) and (min-height:501px){body.op-film{--op-film-h:min(42dvh,310px)}.op-film .op-card .op-nav{flex-wrap:wrap}.op-film .op-nav .op-film-czytaj{order:-4}.op-film .op-nav .op-film-mapa{order:-3}body.op-film .op-card .op-nav :is(.op-film-czytaj,.op-film-mapa){flex:1 1 calc(50% - 8px);padding:0 6px}body.op-film:not(.op-czytaj) .op-card .op-lo output{display:block;min-width:0;min-height:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}html[data-atlas-portal] body.op-film.op-czytaj.op-czytaj :is(.op-czas,.plots-podklad-znak){visibility:hidden}}
/* Redakcja: prawdziwe okładki i tematy, bez dekoracyjnych fikcyjnych map. */
.op-editorial{margin:0 0 27px;padding:0;display:grid;gap:12px;color:#173b43}.op-editorial .op-ed-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.op-editorial .op-ed-head h2{margin:0;font-size:22px;letter-spacing:-.035em;color:#173b43}.op-editorial .op-ed-head span{font-size:11px;color:#50666e;font-weight:600;white-space:nowrap}.op-ed-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px}.op-ed-hero,.op-ed-card{background:#fff;text-align:left;font:inherit;color:#173b43;cursor:pointer;border:1px solid #dfe7ea;border-radius:18px;overflow:hidden;box-shadow:0 3px 16px #163c4b0d;min-width:0}.op-ed-hero{position:relative;display:grid;grid-template-columns:1fr;grid-template-rows:auto 1fr;padding:0}.op-ed-hero>img{width:100%;height:auto;aspect-ratio:16/8;object-fit:cover;background:#e4eeef}.op-ed-hero>span{display:flex;flex-direction:column;gap:6px;padding:17px 19px}.op-ed-kicker{color:#2e6474;font-size:11px;font-weight:750;letter-spacing:.08em;text-transform:uppercase}.op-ed-hero b{font-size:25px;line-height:1.12;letter-spacing:-.025em}.op-ed-hero small{font-size:14px;line-height:1.45;color:#455960}.op-ed-hero .op-fk{font-style:normal}.op-ed-stack{display:grid;gap:10px;align-content:stretch}.op-ed-card{display:flex;align-items:center;gap:12px;padding:10px 13px;min-height:88px}.op-ed-card>i{background:#e7f0f2;border-radius:14px;color:#254b5d;width:49px;height:49px;display:grid;place-items:center;flex:none}.op-ed-card>i .ic{width:25px;height:25px}.op-ed-card>span{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.op-ed-card b{font-size:16px;line-height:1.25;color:#254b5d;overflow-wrap:anywhere}.op-ed-card small{font-size:12px;color:#4e626a;line-height:1.35}.op-ed-card>.ic{width:17px;height:17px;flex:none}.op-ed-hero:hover,.op-ed-card:hover{border-color:#7ea4b2;box-shadow:0 6px 24px #163c4b19}.op-ed-date{font-size:10.5px;color:#596c72;line-height:1.35;font-weight:500;display:block}.op-menu.op-szuka .op-editorial{display:none}.op-ile:empty{display:none}.op-loading{font-size:14px;line-height:1.4;color:#51666e;padding:12px 0}.op-retry{border:1px solid #dce4e8;border-radius:10px;background:#e7eff2;color:#254b5d;min-height:44px;padding:9px 14px;font:650 13px var(--ui,system-ui,sans-serif);cursor:pointer}
@media(max-width:760px){.op-ed-layout{grid-template-columns:minmax(0,1fr)}.op-editorial{gap:9px;margin-bottom:22px}.op-editorial .op-ed-head h2{font-size:19px}.op-ed-hero>img{aspect-ratio:16/7}.op-ed-hero>span{padding:12px 14px}.op-ed-hero b{font-size:22px}.op-ed-stack{gap:7px}.op-ed-card{min-height:70px;padding:8px 11px}.op-ed-card>i{width:43px;height:43px}.op-ed-card b{font-size:15px}}
@media(prefers-reduced-motion:reduce){.op-ed-card,.op-ed-hero,.op-film .op-card{transition:none!important}}`;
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
      { key: "dz_szerokosc", dir: -1, title: "Najwęższe pola", u: "m szerokości" },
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
    { id: "wsieliczby", from: "liczby", title: "Wsie i miejscowości", sub: "Gminy z największą liczbą miejscowości, wsi, sołectw i najwęższymi polami", icon: "map-pin", color: "#c2703d", t: ["Najwięcej miejscowości", "Najwięcej wsi", "Najwięcej przysiółków i części wsi", "Najwięcej sołectw", "Najwęższe pola"] },
    { id: "natura", from: "liczby", title: "Lasy, wiatr i słońce", sub: "Najbardziej leśna gmina, najwięcej wiatraków i słońca", icon: "wind", color: "#5c940d", t: ["Najbardziej leśna", "Najwięcej wiatraków", "Najwięcej słońca dla fotowoltaiki"] }
  ];
  /* Opowieści z gotowych zbiorów (opowiesci-nowe.js) stoją przed rekordami. */
  const Z = {}, gj = new Map(), geojson = u => { if (!gj.has(u)) gj.set(u, fetch(u).then(r => r.ok ? r.json() : null).catch(() => null)); return gj.get(u); };
  const values = key => (key === "wydluzenie" || key === "obwod" ? Z.custom[key] : null) || (Z.defs.get(key) ? window.StatsMap.series(Z.defs.get(key)) : new Map());
  const NOWE = window.OPOWIESCI_NOWE?.({ Z, esc, nf, values, gmName, json: geojson, OI });
  if (NOWE) STORIES.unshift(...NOWE.nowe, ...[window.OPOWIESCI_KOLEJNE, window.OPOWIESCI_TRZECIE, window.OPOWIESCI_CZWARTE, window.OPOWIESCI_PIATE, window.OPOWIESCI_SZOSTE, window.OPOWIESCI_SIODME, window.OPOWIESCI_OSME, window.OPOWIESCI_DZIEWIATE, window.OPOWIESCI_DZIESIATE, window.OPOWIESCI_SLASK, window.OPOWIESCI_SLASK2, window.OPOWIESCI_JEDENASTE, window.OPOWIESCI_DWUNASTE, window.OPOWIESCI_TRZYNASTE, window.OPOWIESCI_CZTERNASTE, window.OPOWIESCI_PIETNASTE, window.OPOWIESCI_SZESNASTE, window.OPOWIESCI_SIEDEMNASTE, window.OPOWIESCI_OSIEMNASTE, window.OPOWIESCI_DZIEWIETNASTE, window.OPOWIESCI_DWUDZIESTE, window.OPOWIESCI_DWUDZIESTEPIERWSZE, window.OPOWIESCI_DWUDZIESTEDRUGIE, window.OPOWIESCI_DWUDZIESTETRZECIE, window.OPOWIESCI_DWUDZIESTECZWARTE, window.OPOWIESCI_DWUDZIESTEPIATE, window.OPOWIESCI_DWUDZIESTESZOSTE, window.OPOWIESCI_DWUDZIESTEDZIEWIATE, window.OPOWIESCI_TRZYDZIESTE, window.OPOWIESCI_TYCHY].flatMap(f => f?.({ Z, esc, nf, values, gmName, json: geojson }, NOWE.H) || []));
  for (const [id, d] of Object.entries(NOWE?.H.dodatki || {})) { const s = STORIES.find(x => x.id === id); if (s) s.steps = [...(d.p || []), ...s.steps, ...(d.k || [])]; } // kroki dołożone w nowszych plikach
  const GRUPY = [["miasta", "Miasta i wsie", "skąd się wzięły, jak rosły i jak wyglądają z góry"], ["historia", "Ślady historii", "co z przeszłości widać na mapie do dziś"], ["kultura", "Kultura i nauka", "teatry, muzea i filmy"], ["sport", "Sport i wielkie imprezy", "stadiony, tory, lodowiska i festiwale"], ["praca", "Praca i przemysł", "kopalnie, fabryki, pola i prąd"], ["droga", "W drodze", "granice, samoloty, pociągi i noclegi"], ["ludzie", "Ludzie i miejsca", "jak mieszkamy, mówimy i co jemy"], ["przyroda", "Przyroda i krajobraz", "rzeki, drzewa, skały i morze"]];
  /* Opowieści przeniesione do nowych grup; reszta zostaje w grupie z definicji. */
  const GR = { sceny: "kultura", muzea: "kultura", kino: "kultura", lokacje: "miasta", plan: "miasta", stolice: "miasta", wsie: "miasta", miasta: "miasta", suburbia: "miasta", miedza: "miasta", technika: "praca", prad: "praca", praca: "praca", zakupy: "praca", przyszlosc: "ludzie", ruch: "droga", kolej: "droga", tramwaje: "droga", tablice: "droga", krance: "droga", ulice: "droga", uzdrowiska: "droga" };
  const KOLEJ = ["tychy", "dzieje", "blizej", "bialeswieta", "metro", "urodzeni", "bruk", "stacje", "litery", "przepasc", "ulicekobiet", "kody", "slonce", "stodni", "biskupi", "miernicy", "wojewodztwa", "prezenty", "wiosna", "bug", "rowne", "grecy", "krainy", "dziury", "zachod", "domy", "chwila", "kanaly", "hanysy", "szkody", "gruzy", "zapory", "ciuchcie", "warszawa35", "lidar", "rzezba", "ogrody", "dworce", "neony", "mlyny", "biblioteki", "cmentarze", "zubrysl", "posynagogach", "wiezewody", "figurki", "zwierzaki", "zegary", "smaki", "oszusci", "dubidze", "slazot", "slgrypa", "slkino", "sldietel", "slksiestwa", "slmapy", "slgrudzien", "slsejm", "slpiramidy", "slstroje", "slbrak", "slpowstania", "slcar", "slwojny", "slschron", "slradio", "slgranice", "slwoda", "slfabryki", "sldawne", "slzwyczaje", "slpalace", "znikaja", "graniczymy", "pojezierza", "gatunki", "lodowiec", "puszcze", "gleby", "lasy", "swieta", "kobiety", "skradzione", "mosty", "ucieczki", "pomniki", "statki", "zwyczaje", "wynalazki", "wisla", "zoo", "wieze", "reczne", "gzm", "rynki", "hanza", "prawo", "ksztalty", "zfabryki", "zkolei", "sceny", "muzea", "rowery", "pilka", "imprezy", "kopalnie", "fabryki", "lotnictwo", "hotele", "przejscia", "jezyki", "zuzel", "hokej", "lod", "rolnictwo", "zamki", "legendy", "skarby", "granica", "panstwa", "zanikle", "podziemia", "bitwy", "technika", "palace", "kopce", "ruiny", "bunkry", "miedzywojnie", "sasiedzi", "unesco", "zabory", "lokacje", "tramwaje", "kolej", "nazwy", "stolice", "kino", "jedzenie", "slawni", "wsie", "wiara", "budynki", "swiat", "uzdrowiska", "krance", "ulice", "zakupy", "nazwiska", "prad", "ruch", "praca", "przyszlosc", "miasta", "suburbia", "zwierzeta", "kosmos", "gory", "jeziora", "zywioly", "deszcz", "drzewa", "dzika", "latarnie", "parki", "morze", "pogoda"];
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
  const kartaH = () => { const c = ui?.card, w = c?.dataset.w; return w === "mini" ? c.offsetHeight : ui?.h || Math.round(innerHeight * .5); };
  let widok = null;
  function rozmiar(w) { if (!ui) return; ui.card.dataset.w = w; ui.pk.style.setProperty("--op-h", (w === "duza" ? innerHeight * .9 : kartaH()) + "px"); const b = ui.card.querySelector(".op-mapa"), u = ui.card.querySelector(".op-uch"), m = w === "mini";
    b.innerHTML = ic(m ? "book-open" : "caret-down") + (m ? "Tekst" : "Zwiń"); b.setAttribute("aria-label", m ? "Pokaż tekst" : "Zwiń tekst i pokaż całą mapę"); setTimeout(wiecej, 320); u.setAttribute("aria-label", w === "duza" ? "Zmniejsz tekst" : "Powiększ tekst");
    if (w !== "duza" && widok) flyTo(widok[0], widok[1]); }
  const filmPadding = (height, rect) => ({top:Math.round(Math.min(140, height * .23)),bottom:Math.round(Math.min(height * .6, height - (rect?.top || height * .66) + 12)),left:14,right:14});
  const padding = () => film ? filmPadding(innerHeight,ui?.card.getBoundingClientRect()) : app.isMobile() ? { top: innerHeight > 640 ? 58 : 34, bottom: kartaH() + (ui?.pk && !ui.pk.hidden && ui.pk.dataset.compact !== "1" ? 66 : 26), left: 10, right: 10 } : { top: 30, bottom: ui?.pk && !ui.pk.hidden ? 95 : 30, left: Math.round(ui?.card.getBoundingClientRect().right || 476) + 24, right: 30 };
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
  const WIZ = ["op-v-n", "op-v-t", "op-v-k", "op-v-p", "op-v-a", "op-v-l", "op-v-h", "op-v-o", "op-v-f", "op-zf", "op-stara", "op-maska", "op-orto", "op-wyc"], PUSTY = { type: "FeatureCollection", features: [] };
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
  /* Własne wycinki podkładów dla miejsc z opowieści, żeby krok nie zależał od cudzych serwerów: „klucz|lon,lat” → [plik, zachód, południe, wschód, północ, 1 gdy sięga poza granicę albo na morze].
     Robi je mapgen/nowe/podklady: dawne zdjęcia z arkuszy GUGiK, Warszawa z serwera miasta, dawne mapy z naszych plików. Bez wpisu podkład idzie z sieci jak dotąd. */
  const WYCIETE = "data/podklady/wycinki.json"; let wyciete = {};
  const wyciety = (v, at) => { const q = at && wyciete[`${v}|${(+at[0]).toFixed(4)},${(+at[1]).toFixed(4)}`]; return q ? { u: `img/podklady/${q[0]}.webp`, m: `img/podklady/m/${q[0]}.webp`, c: [[q[1], q[4]], [q[3], q[4]], [q[3], q[2]], [q[1], q[2]]], brzeg: q[5] } : null; };
  const zWycinka = w => ({ type: "image", url: w.u, coordinates: w.c });
  /* Wycinek leży pod żywymi kaflami: widać go od razu, a kafle z sieci tylko dokładają szczegóły i okolicę. */
  function podspod(w) {
    if (w && map.getSource("op-wyc")) { if (podspod.u !== w.u) { map.getSource("op-wyc").updateImage({ url: w.u, coordinates: w.c }); } }
    else if (w) { map.addSource("op-wyc", zWycinka(w)); map.addLayer({ id: "op-wyc", type: "raster", source: "op-wyc", layout: { visibility: "none" }, paint: { "raster-fade-duration": 0 } }, map.getLayer("op-orto") ? "op-orto" : undefined); }
    if (w) podspod.u = w.u; vis("op-wyc", !!w);
  }
  /* Serwer zdjęć potrafi oddać czysto biały kafel zamiast błędu: wtedy zostaje sam wycinek. */
  const zywe = new Map();
  const zyweOrto = at => { const [x, y] = wezel(at, 16), id = x + "/" + y; if (!zywe.has(id)) zywe.set(id, (async () => { try { const b = await createImageBitmap(await (await fetch(ORTO.replace("{z}", 16).replace("{x}", x).replace("{y}", y), { signal: AbortSignal.timeout(5000) })).blob()), c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0, 24, 24); b.close(); return g.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 < 3 && v < 248); } catch { return false; } })()); return zywe.get(id); };
  function stara(key, bb, at) {
    if (/^(orto|waw):/.test(key || "") && wyciety(key, at)) { vis("op-stara", false); return true; } // archiwalny lot w całości z wycinka
    const u = stareAdres(key), wms = key === "topo" || String(key).startsWith("orto:"), rzezba = key === "nmt" && !!window.CIENIOWANIE;
    if (!key || (!wms && !rzezba && (!u || !window.pmtiles))) { vis("op-stara", false); return false; }
    if (staraK !== key || !map.getLayer("op-stara")) {
      if (map.getLayer("op-stara")) map.removeLayer("op-stara"); if (map.getSource("op-stara")) map.removeSource("op-stara");
      try { maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile); } catch (e) {}
      map.addSource("op-stara", rzezba ? CIENIOWANIE.zrodlo() : { type: "raster", tiles: [staraUrl(key, u)], tileSize: wms ? 512 : 256, ...(wms ? { minzoom: 11, maxzoom: 17 } : { maxzoom: starZ(key) }), ...(bb ? { bounds: bb } : {}), attribution: wms ? "© GUGiK" : "Archiwum Map Zachodniej Polski" });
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
      else map.addSource(lotId(v), { type: "raster", tiles: [v === "orto" ? ORTO : staraUrl(v)], tileSize: v === "orto" ? 256 : 512, minzoom: 9, maxzoom: v === "orto" ? 19 : 18, attribution: v.startsWith("waw:") ? "© m.st. Warszawa" : "© GUGiK" });
      map.addLayer({ id: lotId(v), type: "raster", source: lotId(v), paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: calm() ? 0 : 1100 }, "raster-fade-duration": 0 } }, map.getLayer("op-v-f") ? "op-v-f" : undefined); });
    lotyPokaz(on); if (!calm() && on !== "mapa") lotyDalej();
  }
  function wizLayers() {
    if (map.getSource("op-v")) return;
    map.addSource("op-v", { type: "geojson", data: PUSTY, tolerance: .1 }); map.addSource("op-orto", { type: "raster", tiles: [ORTO], tileSize: 256, maxzoom: 19, attribution: "© GUGiK" });
    const symbol = map.getStyle().layers.find(l => l.type === "symbol")?.id, g = t => ["in", ["geometry-type"], ["literal", [t, "Multi" + t]]], z = (a, b) => ["interpolate", ["linear"], ["zoom"], 5, ["*", a, ["get", "r"]], 9, ["*", b, ["get", "r"]]];
    map.addLayer({ id: "op-orto", type: "raster", source: "op-orto", layout: { visibility: "none" }, paint: { "raster-fade-duration": 200 } });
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
  const flyTo = (b, z) => {
    const step = story?.steps[idx], p = step?.k?.skos || 0, d = { duration: calm() ? 0 : 1600, essential: true, freezeElevation: true }, w = padding(); widok = [b, z]; // freezeElevation: teren 3D wolno włączyć w trakcie lotu, inaczej mapa staje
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
  let ui = null, story = null, idx = 0, rtok = 0, wariant = null, wizTip = null, obiekty = null, punktyGotowe = false;
  let film = false, filmOwnFullscreen = false, filmNativeWanted=false, filmFrame = 0;
  function filmUrl(on) { try { const u = new URL(location.href); if (on) u.searchParams.set("kino", "1"); else u.searchParams.delete("kino"); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ } }
  function filmKadr() { cancelAnimationFrame(filmFrame); filmFrame = requestAnimationFrame(() => { filmFrame = 0; if (!ui) return; map.resize?.(); if (widok && story && ui.card.getAttribute?.("aria-busy")!=="true") flyTo(...widok); }); }
  const filmResize = () => { if (film) { filmCzytaj(false); filmPrzyciski(); filmKadr(); } };
  function filmChange() { if (film && filmNativeWanted && document.fullscreenElement === document.documentElement) filmOwnFullscreen = true; if (film && filmOwnFullscreen && !document.fullscreenElement) { filmOwnFullscreen = false; setFilm(false); } }
  function setFilm(on, native = false, focus = true) {
    if (!ui || film === !!on) return;
    filmCzytaj(false); film = !!on; document.body.classList.toggle("op-film", film); filmUrl(film); ui.filmExit.hidden = !film; ui.card.querySelector(".op-film-enter").setAttribute("aria-pressed", String(film));
    zwinPodklady(); syncPodklady(); punkty.zamknij(); if (tip) tip.hidden = true;
    ui.card.querySelector(".op-sc").scrollTop = 0; // tekst przewinięty wcześniej chował tytuł pod kadrem
    if (film) window.KINO_ZDJECIA?.start(ui.card); else window.KINO_ZDJECIA?.stop();
    filmPrzyciski();
    if (film) {
      ui.card.classList.remove("op-ucz"); addEventListener("resize", filmResize); document.addEventListener("fullscreenchange", filmChange);
      if (focus) ui.filmExit.focus({preventScroll:true});
      // Native fullscreen is optional; a PWA or a browser without it still has a full-viewport map.
      if (native && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        filmNativeWanted=true;try { Promise.resolve(document.documentElement.requestFullscreen()).then(() => { if (film) filmOwnFullscreen = document.fullscreenElement === document.documentElement; else if (document.fullscreenElement === document.documentElement) return document.exitFullscreen?.(); }).catch(() => {filmNativeWanted=false;}); } catch { filmNativeWanted=false; /* starszy WebView */ }
      }
    } else {
      removeEventListener("resize",filmResize);document.removeEventListener("fullscreenchange",filmChange);
      if (filmOwnFullscreen && document.fullscreenElement === document.documentElement) Promise.resolve(document.exitFullscreen?.()).catch(() => {});
      filmOwnFullscreen = filmNativeWanted = false; if (focus) ui.card.querySelector(".op-film-enter").focus({preventScroll:true});
      dopasuj();
    }
    filmKadr();
  }
  function filmTytul(sc, st) {
    const h=sc.querySelector("h2"); if(!h)return;
    const k=document.createElement("span");k.className="op-film-kicker";k.textContent=`${st.title} · ${idx+1}/${st.steps.length}`;
    h.before(k); // widać go tylko w kinie, tekst do czytania zostaje bez zmian
  }
  /* „Czytaj dalej” w kinie: karta rośnie w górę do wysokości treści i pokazuje cały tekst, miejsca, źródła i ocenę. Mapa zostaje na swoim miejscu,
     a następny krok zaczyna się znowu od małej karty. */
  let filmCzytam = false, filmUciety = false;
  function filmCzytaj(on, ruch) {
    if (filmCzytam === !!on || !ui || on && !film) return; filmCzytam = !!on;
    const B = document.body, c = ui.card, s = c.querySelector(".op-sc"), ma = c.offsetHeight, uc = c.classList.contains("op-ucina"), w = (k, v) => v ? B.style.setProperty(k, v + "px") : B.style.removeProperty(k);
    c.classList.toggle("op-film-ruch", !!ruch); B.classList.toggle("op-czytaj", filmCzytam); s.scrollTop = 0; if (filmCzytam) c.classList.remove("op-ciasno", "op-ucina");
    if (filmCzytam) { w("--op-film-b", ma); const h = Math.round(Math.min(app.isMobile() ? innerHeight - 76 : innerHeight * .82, Math.max(ma, ma - s.clientHeight + s.scrollHeight + 2))); w("--op-film-h", h); filmUciety = uc; }
    else { w("--op-film-h"); w("--op-film-b"); if (ruch) { c.classList.add("op-ciasno"); c.classList.toggle("op-ucina", filmUciety); } } // w trakcie ruchu karta nie ma jeszcze swojej wysokości, więc pamiętamy, czy tekst się mieścił
    filmPrzyciski(ruch);
  }
  /* Ucięty tekst gaśnie nad przyciskami; w ciasnej karcie najpierw ustępuje źródło, które i tak widać po rozwinięciu. */
  function filmPrzyciski(bezMiary) {
    if (!ui || !film) return; const c = ui.card, s = c.querySelector(".op-sc"), b = c.querySelector(".op-film-czytaj"), pelno = () => s.scrollHeight > s.clientHeight + 3;
    if (!filmCzytam && !bezMiary) { c.classList.remove("op-ciasno", "op-ucina"); if (pelno()) c.classList.add("op-ciasno"); if (pelno()) c.classList.add("op-ucina"); }
    b.setAttribute("aria-expanded", String(filmCzytam)); b.classList.toggle("op-zw", filmCzytam); b.setAttribute("aria-label", filmCzytam ? "Zwiń tekst" : "Czytaj dalej, rozwiń tekst"); b.querySelector("span").textContent = filmCzytam ? "Zwiń" : c.classList.contains("op-ucina") ? "Czytaj dalej" : "Więcej";
  }
  /* Karty miejsc, „Zobacz na mapie” i „Wróć do opowieści” (opowiesci-punkty.js). */
  const punkty = window.OPOWIESCI_PUNKTY({ app, map, esc, ic, calm, wszystkie: () => STORIES, stan: () => ({ story, idx, kino: film }), blisko: m => ui?.pk.miejsca?.find(x => x.l === m.l) || null, zbliz: m => zbliz(m), idz: i => go(i), otworz: (id, i, kino) => { if (kino) filmUrl(true); open(id, i); }, wyjdz: () => leave() });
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
  const head = (st, step) => `<div class="op-k">${ic(st.icon)}${step.rozdz ? `<button type="button" class="op-spb" aria-expanded="false" aria-label="Spis rozdziałów"><span>${esc(step.rozdz)}</span>${ic("caret-down")}</button>` : `<span>${esc(st.title)} · ${idx + 1}/${st.steps.length}</span>`}${st.szczeg && !idx ? SZCZ : ""}<button type="button" class="op-back" data-op-close aria-label="Wróć do listy opowieści">${ic("caret-left")}Opowieści</button></div><h2 tabindex="-1">${esc(step.title)}</h2>${dateHtml(st)}${step.k?.skos ? `<button type="button" class="op-zoom3d" aria-pressed="${bliskiModel}">${ic("magnifying-glass")}${bliskiModel ? "Cały kadr" : "Zbliż model 3D"}</button>` : ""}`;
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
  let maskaDane = null, maskaChce = false;
  const maska = async on => { maskaChce = on; if (!on || map.getLayer("op-maska")) return vis("op-maska", on);
    maskaDane ??= fetch("data/opowiesci/granica_panstwa.json").then(r => r.json()).then(j => { const L = Object.fromEntries(j.features.map(f => [f.properties.k, f.geometry.coordinates])), w = [...L.cz, ...L.sk, ...L.ua, ...L.by, ...L.lt, ...L.ru, [19.6435, 57], [14.2261, 57], ...L.de]; w.push(w[0]);
      return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[0, 42], [40, 42], [40, 62], [0, 62], [0, 42]], w] } }; }).catch(() => (maskaDane = null));
    const g = await maskaDane; if (!g || !maskaChce || !map.getLayer("op-orto") || map.getSource("op-maska")) return;
    const po = map.getStyle().layers, i = po.findIndex(l => l.id === "op-orto"); map.addSource("op-maska", { type: "geojson", data: g, tolerance: .05 }); map.addLayer({ id: "op-maska", type: "fill", source: "op-maska", paint: { "fill-color": "#e7ebe4", "fill-antialias": false } }, po[i + 1]?.id); };
  /* Podkład kroku o jednym miejscu: dzisiejsza mapa, zdjęcie z lotu ptaka i dawne mapy tej okolicy. Gdzie mamy starą mapę, wczytuje się od razu.
     data/opowiesci/stare_zasieg.json: wydanie → wiersz kafli z13 → [od, do, rok]; wycinki.json: dodatkowo dawne zdjęcia lotnicze
     „opowieść|tytuł kroku” → [obrazek, klucz dla stara(), rok, środek, szerokość kadru w km] */
  const ZASIEG = "data/opowiesci/stare_zasieg.json", WYCINKI = "data/opowiesci/wycinki.json";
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
  // Czekamy tylko chwilę na dodatkowe serwisy; istniejące mapy z lokalnym
  // indeksem zawsze działają także przy chwilowo niedostępnym Geoportalu.
  const zLimitem = (task, ms, fallback) => new Promise(resolve => {
    const t = setTimeout(() => resolve(fallback),ms);
    Promise.resolve(task).then(result => { clearTimeout(t); resolve(result); }, () => { clearTimeout(t); resolve(fallback); });
  });
  async function podklady(st, step, d) {
    if (step.bezPodkladu || d?.bezPodkladu || wlasny(step, d) === "inny") return null; // krok ma własny przełącznik
    let m = step.k?.wybor ? null : miejsce(step, d); // k.wybor: kilka miejsc obok siebie, najpierw „Z bliska”
    if (!m && d) { const M = miejscaKroku(st, step, d.feats); if (blisko) m = { at: blisko.c, km: blisko.km, z: 1, wroc: M.length > 1 }; else if (M.length === 1) m = { at: M[0].c, km: M[0].km, z: 1 }; else if (M.length) return { wybor: M, at: M[0].c, lista: [] }; }
    if (!m || m.at[0] < 14 || m.at[0] > 24.2 || m.at[1] < 49 || m.at[1] > 54.9) return null;
    wyciete = await geojson(WYCIETE).catch(() => ({})) || {};
    if (step.k?.loty) { const lista = [...step.k.loty.filter(([v]) => v !== "nmt" || window.CIENIOWANIE).map(([v, n]) => ({ v, n })), ...(step.k.bezOrto ? [] : [{ v: "orto", n: "Dziś" }]), { v: "mapa", n: "Mapa" }]; return { ...m, km: step.k.km || m.km, lista, loty: 1, start: lista[0].v }; }
    const model = window.OPOWIESCI_PODKLADY, era = model?.timeFor(st,step,d?.html);
    const [zas, wyc, indeks] = await Promise.all([geojson(ZASIEG), geojson(WYCINKI), geojson(INDEX_MAP).catch(() => ({}))]), [x, y] = wezel(m.at, 13);
    const w0 = wyc?.[st.id + "|" + step.title], w = w0 && Math.hypot((w0[3][0]-m.at[0])*68,(w0[3][1]-m.at[1])*111) <= Math.max(.4, w0[4]/2) ? w0 : null;
    const l = [wlasny(step, d) === "pola" ? { v: "pola", n: "Pola" } : { v: "mapa", n: "Dziś" }, { v: "orto", n: "Z lotu ptaka" }];
    const dodaj = q => { if (!l.some(a => a.v === q.v || (a.rok === q.rok && a.v.startsWith("orto:") === q.v.startsWith("orto:")))) l.push(q); };
    for (const k in zas || {}) { if (step.k?.bez === k || wyciete[`${k}|${(+m.at[0]).toFixed(4)},${(+m.at[1]).toFixed(4)}`] === 0) continue; /* 0: sprawdzone, że arkusz jest tu pusty */ const o = zas[k][y]?.find(q => q[0] <= x && q[1] >= x); if (o && Number.isInteger(o[2])) dodaj({ v: k, n: String(o[2]), rok: o[2], stara: 1 }); }
    if (w && w[1] !== "topo") dodaj({ v: w[1], n: w[1].startsWith("orto:") ? "Lot " + w[2] : String(w[2]), rok: w[2], im: w[0], stara: 1, km: w[4], wat: wyciety(w[1], w[3]) ? w[3] : null });
    if (model && era && !era.today) {
      // Zweryfikowane dodatkowe arkusze dla epoki, np. 1953/1956/1965,
      // zamiast poprzestawać na ogólnopolskiej mozaice 1885.
      const extra = model.exactCatalog(indeks,m.at,zas,window.PLOTS_PODKLAD_ZNAK?.resolve)
        .filter(q => q.v !== step.k?.bez && !l.some(a => a.rok === q.rok && !a.v.startsWith("orto:")))
        .sort((a,b) => model.compare(a,b,era));
      const shows = []; for (const q of extra) { if (!shows.some(a => a.rok === q.rok)) shows.push(q); if (shows.length >= 8) break; }
      // Archiwalne loty dobieramy tylko według jawnych ramki/roku oraz
      // dostępnego piksela WMS; przy błędzie nadal mamy lokalne archiwa.
      const ortoAPI = window.PLOTS_ORTOFOTO_ROCZNIK, point = {lng:m.at[0],lat:m.at[1],z:16};
      const archive = async () => {
        if (!ortoAPI || era.to < 1990 || era.from >= new Date().getFullYear()-1) return [];
        const years = await ortoAPI.years(point,16);
        const choices = years.map(rok => ({v:"orto:"+rok,n:"Lot "+rok,rok,stara:1,km:1.6})).filter(q => !l.some(a=>a.v===q.v)).sort((a,b)=>model.compare(a,b,era)).slice(0,3);
        return (await Promise.all(choices.map(async q => ["coverage","confirmed"].includes((await ortoAPI.getArchive(point,q.rok)).status) ? q : null))).filter(Boolean);
      };
      const [maps, flights] = await Promise.all([
        Promise.all(shows.map(q => zLimitem(kafelIstnieje(q,m.at),3400,false).then(ok=>ok?q:null))),
        zLimitem(archive(),4000,[])
      ]);
      for (const q of [...maps,...flights].filter(Boolean)) dodaj(q);
    }
    { const v = step.k?.pk; if (v && !l.some(q => q.v === v) && dawna(v) && /_\d{4}$/.test(v)) { const rok = +(step.k.pkn || v.slice(-4)) || +v.slice(-4), i = l.findIndex(q => q.stara && q.rok === rok); if (i >= 0) l.splice(i, 1); l.push({ v, n: step.k.pkn || v.slice(-4), rok, stara: 1, kmo: step.k.pkm }); } } // dawny arkusz wskazany przez krok zastępuje mniej dokładny z tego samego roku
    const dawne = l.filter(q => q.stara).sort((a,b) => a.rok-b.rok);
    const lista = [l[0], l[1], ...dawne, { v: "topo", n: "Topograficzna" }]; if (window.CIENIOWANIE) lista.splice(2, 0, { v: "nmt", n: "Rzeźba", km: Math.max(.6, Math.min(m.km || 2, 12)) });
    const ownAnimation = [].concat(step.k?.sym || []).some(q => ["mapy","plan","miasto","rosnie","bryla","przejazd","kronika","profil","miara"].includes(q.typ));
    const start = model?.pick(lista,era,{pk:step.k?.pk,fields:wlasny(step,d)==="pola",preferPhoto:!!(step.k?.orto || step.v0==="orto" || step.k?.pk==="orto" || blisko),ownAnimation}) || lista.find(q=>q.v===step.k?.pk)?.v || (step.v0==="orto"||blisko?"orto":lista[0].v);
    return { ...m, lista, start, era };
  }
  /* Własny przełącznik kroku: samo zdjęcie z lotu ptaka albo pola zastępuje pasek podkładów, inne wybory (lata, gatunki) zostają w karcie. */
  const wlasny = (step, d) => { if (step.k) return ""; const v = [...(d?.html || "").matchAll(/data-op-v="([^"]*)"/g)].map(x => x[1]); return !v.length ? "" : v.every(x => x === "orto" || x === "mapa") ? "orto" : v.every(x => x === "orto" || x === "pola") ? "pola" : "inny"; };
  const opisPodkladu = q => q.v === "pola" ? "Pola w kolorach" : q.v === "mapa" ? "Dzisiejsza mapa" : q.v === "orto" ? "Dzisiejsze zdjęcie z lotu ptaka" : q.v === "nmt" ? "Rzeźba terenu z lidaru" : q.v.startsWith("waw:") ? `Zdjęcie lotnicze z ${q.v.slice(4)} r.` : q.v === "topo" ? "Mapa topograficzna z końca XX w." : q.v.startsWith("plan") ? `Dawny plan: ${q.n}` : q.v.startsWith("orto:") ? `Zdjęcie lotnicze z ${q.rok} r.` : `Mapa z ${q.rok} r.`;
  const podkladHtml = (p, on) => p.wybor ? `<b>Z bliska</b>${p.wybor.map((m, i) => `<button type="button" data-op-bl="${i}" aria-label="Zobacz z bliska: ${esc(m.l)}"><i><img data-pk="orto" data-at="${m.c}" alt=""></i>${esc(m.l)}</button>`).join("")}` : `<div class="op-pk-head"><b>Podkład mapy</b><button type="button" class="op-pk-close" aria-label="Zamknij wybór podkładu">×</button></div>${p.wroc ? `<button type="button" data-op-bl="-1" aria-label="Wróć do wszystkich miejsc"><i>${ic("caret-left")}</i>Wszystkie</button>` : ""}${p.lista.map(q => `<button type="button" data-op-v="${q.v}" aria-pressed="${q.v === on}" aria-label="${esc(opisPodkladu(q))}"><i>${q.v === "mapa" || q.v === "pola" ? ic("map-trifold") : `<img data-pk="${q.v}" alt=""${q.im ? ` src="img/wycinki/${q.im}.webp"` : ""}>`}</i>${esc(q.n)}</button>`).join("")}`;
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
    const e=ui?.pk;if(film||!e||e.hidden||e.dataset.compact!=="1")return;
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
    api?.picker?.(compact&&!film?{label:q?.n||"Podkład",controls:e.id,open:e.dataset.open==="1",toggle:wyborPodkladow}:null);
  }
  const klikPozaPodkladami=e=>{if(ui?.pk.dataset.open==="1"&&!e.target.closest?.(".op-pk,.plots-podklad-znak"))zwinPodklady();};
  function pasekPodkladow(p, on, st) {
    const e = ui?.pk; if (!e) return; const id = p ? st.id + p.at + p.lista.map(q => q.v) + (p.wybor ? p.wybor.map(m => m.l) : "") + !!p.wroc : "";
    if (e.dataset.id !== id) { e.scrollLeft=0;e.dataset.open="0"; } e.miejsca=p?.wybor;e.warianty=p;
    e.hidden=!p;if(!p){e.dataset.id="";e.dataset.open="0";syncPodklady();return;}
    e.style.setProperty("--op-c",st.color);
    if (e.dataset.id !== id) { e.dataset.id=id;e.innerHTML=podkladHtml(p,on);wstawMiniatury(p.at); } else for(const b of e.querySelectorAll("[data-op-v]"))b.setAttribute("aria-pressed",b.dataset.opV===on);
    syncPodklady();
    const b=e.querySelector("[aria-pressed=true]");if(b&&e.dataset.compact!=="1")e.scrollTo({left:b.offsetLeft-e.clientWidth/2+b.offsetWidth/2,behavior:"instant"});
  }
  function wstawMiniatury(at) { for (const im of ui?.pk.querySelectorAll("[data-pk]:not([src])") || []) miniatura(im.dataset.pk, im.dataset.at ? im.dataset.at.split(",").map(Number) : at).then(u => { if (u) im.src = u; }).catch(() => {}); }
  const legenda = l => l?.length ? `<ul class="op-lg">${l.map(([c, t]) => `<li><i style="background:${c}"></i>${esc(t)}</li>`).join("")}</ul>` : "";
  /* Krok z gotowego zbioru: kolory gmin, obiekty, podkład i widok; ponowne rysowanie z innym wariantem (rok, zdjęcie lotnicze) zostawia mapę w miejscu. */
  async function wizStep(st, step, my) {
    const kam = map.getCenter(), wst = step.k ? await podklady(st, step) : null, wyb = wst ? (wst.lista.some(q => q.v === wariant) ? wariant : wst.start) : null;
    let d = { ...await step.draw(wst ? (wyb === "mapa" ? "mapa" : step.k.orto ? "orto" : "mapa") : wariant ?? step.v0) }; if (!ui || my !== rtok) return null;
    let p = wst, on = wyb; if (!p && (p = await podklady(st, step, d))) on = p.lista.some(q => q.v === wariant) ? wariant : p.start; if (!ui || my !== rtok) return null;
    if (p?.wybor) on = null;
    else if (p?.loty) { const [x, y] = p.at, km = p.km; d.orto = false; d.stara = null; d.view = [[x - km / 136, y - km * .4 / 111], [x + km / 136, y + km * .4 / 111]]; d.feats = (d.feats || []).map(f => f.geometry.type === "Point" && f.properties.l ? { ...f, properties: { ...f.properties, r: step.k.znak ? 5 : 0, big: 1 } } : f); d.src = `${d.src || ""}; ${p.lista.some(q => q.v.startsWith("waw:")) ? "zdjęcia lotnicze: m.st. Warszawa, GUGiK" : p.lista.some(q => dawna(q.v)) ? "dawne mapy: Archiwum Map Zachodniej Polski; GUGiK, ortofotomapa" : "GUGiK, numeryczny model terenu i ortofotomapa"}`; }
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
    pasekPodkladow(p, on, st);
    wizLayers(); wizTip = d.tip || null; obiekty = d.feats || [];
    map.getSource("op-v").setData({ type: "FeatureCollection", features: d.feats || [] }); window.DROGI_NUMERY?.ruch(step.k?.jedzie);
    if (map.getSource("op-g")) { map.removeFeatureState({ source: "op-g" }); if (d.fill) for (const f of Z.geo.features) { const c = d.fill(f.properties.k); if (c) map.setFeatureState({ source: "op-g", id: f.properties.k }, { c }); }
      const me = window.PLOTS_GMINY?.current?.(); if (d.fill && me) map.setFeatureState({ source: "op-g", id: me }, { sel: true }); }
    if (d.zab || d.zabFill) liniaZaborow();
    vis("op-fill", !!d.fill); vis("op-line", !!d.fill); vis("op-sel", !!d.fill); vis("op-orto", !!d.orto); maska(!!d.orto && !!(step.k?.skos || step.k?.teren || step.k?.maska)); const wAt = p?.lista?.find(q => q.v === d.stara)?.wat || p?.at, jestStara = stara(d.stara, d.staraBB, wAt), wOrto = !p?.loty && d.orto && wyciety("orto", p?.at);
    podspod(p?.loty ? null : wOrto || (jestStara && wyciety(d.stara, wAt)) || null); if (wOrto?.brzeg) vis("op-orto", false); // przy granicy i nad morzem żywe kafle są czarne, wycinek ma tam przezroczystość
    else if (wOrto) zyweOrto(p.at).then(ok => { if (!ok && ui && my === rtok) vis("op-orto", false); });
    storyLabelTone(!!d.orto || (jestStara && aerialLabelBase(d.stara)));
    // Znak źródła należy do faktycznie wybranego podkładu, nie do tekstu opowieści.
    if (p?.loty) lotyOn(step, p, on); else { lotyOff(); window.PLOTS_PODKLAD_ZNAK?.story(jestStara ? d.stara : d.orto ? "orto" : null, {bbox:d.staraBB || undefined,point:p?.at}); } vis("op-zf", !!d.zabFill); vis("op-zab", !!(d.zab || d.zabFill));
    if (wariant == null || d.lot || blNowe) { if (d.view) flyTo(d.view, step.k?.zoom || 16); else flyTo(POLAND, 9); }
    else if (p && d.view) { widok = [d.view, step.k?.zoom || 16]; const z = map.cameraForBounds(d.view, { padding: padding(), maxZoom: 16 })?.zoom; // zmiana podkładu zostawia kadr, chyba że stara mapa nie ma już szczegółów
      const zmin = on === "mapa" || on === "orto" || on === "nmt" ? null : 15.2; if (zmin && !step.k?.skos && map.getZoom() > zmin) map.easeTo({ zoom: Math.min(z, zmin), center: kam, duration: calm() ? 0 : 500 }); }
    const opisLotow = p?.loty && step.k.dzis ? `<div class="op-lo${calm() ? " op-stoi" : ""}"><button type="button" class="op-sy" aria-label="Zatrzymaj albo puść zmianę map"><output aria-live="off"></output><i class="op-sy-z" aria-hidden="true">${ic("play")}</i></button></div>` : "";
    const doRzezby = p && window.CIENIOWANIE && (p.loty ? p.lista.some(q => q.v === "nmt") : on === "nmt") ? `<button type="button" class="op-rz" data-op-rzezba>${ic("mountains")}<span><b>Oglądaj rzeźbę dalej</b><small>cała Polska, już bez opowieści</small></span>${ic("caret-right")}</button>` : "";
    const cala = step.k?.cala ? `<button type="button" class="op-rz" data-op-historia="${esc(step.k.cala[0])}">${ic("book-open")}<span><b>${esc(step.k.cala[1])}</b><small>${esc(step.k.cala[2])}</small></span>${ic("caret-right")}</button>` : ""; // k.cala: [id, tytuł, podpis] odsyła do osobnej opowieści o tym miejscu
    return { html: d.html.replace('<p class="op-t">', opisLotow + '<p class="op-t">') + legenda(d.leg) + doRzezby + cala, src: d.src ? `Źródło: ${esc(d.src)}.` : "" };
  }
  /* Dodatkowe zdjęcia kroków: data/opowiesci/gal/<id>.json, { tytuł kroku: [[plik Commons, autor, licencja, podpis], …] }. */
  const galerie = new Map(), DUZY = matchMedia("(min-width:1100px)");
  const galeria = id => { if (!galerie.has(id)) galerie.set(id, fetch(`data/opowiesci/gal/${id}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))); return galerie.get(id); };
  const commons = (f, w) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, "_"))}?width=${w}`;
  const kafelek = ([f, a, l, o], tyt) => `<figure class="op-foto op-kf"><img src="${commons(f, 500)}" alt="${esc(o || tyt)}" tabindex="0" role="button" decoding="async" onerror="this.parentNode.remove()"><figcaption>${o ? esc(o) + (/\.$/.test(o) ? " " : ". ") : ""}<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, "_"))}" target="_blank" rel="noopener">Fot. ${esc(a)}, ${esc(l)}</a></figcaption></figure>`;
  function ulozZdjecia(s, G, tyt) {
    const f1 = s.querySelector(":scope>.op-foto:not(.op-f2):not(.op-szer)"), im = f1?.querySelector("img"); let K = (G || []).map(g => kafelek(g, tyt));
    if (!DUZY.matches) { if (K.length) { const t = [...s.querySelectorAll(":scope>.op-t")].pop(); (t || s.lastElementChild).insertAdjacentHTML("afterend", `<div class="op-gal">${K.join("")}</div>`); } return; }
    if (im) { im.src = im.src.replace(/width=640$/, "width=960"); const f2 = [...s.querySelectorAll(":scope>.op-f2")]; if (!K.length && !f2.length) return;
      const m = document.createElement("div"); m.className = "op-moz"; f1.before(m); f1.classList.add("op-gl"); m.append(f1); f2.forEach(e => { e.classList.remove("op-f2"); e.classList.add("op-kf"); m.append(e); }); m.insertAdjacentHTML("beforeend", K.slice(0, 4 - Math.min(4, f2.length)).join(""));
      const n = () => { m.dataset.n = Math.min(4, m.children.length - 1); }; n(); new MutationObserver(n).observe(m, { childList: true }); const p = () => m.classList.toggle("pion", im.naturalHeight > im.naturalWidth); im.complete ? p() : im.addEventListener("load", p, { once: true });
    } else if (K.length && !s.querySelector(".op-foto")) { s.querySelector("h2").insertAdjacentHTML("afterend", `<div class="op-moz">${K.slice(0, 5).join("")}</div>`); const m = s.querySelector(".op-moz"); m.firstElementChild.classList.add("op-gl"); m.dataset.n = Math.min(4, m.children.length - 1); }
    else if (K.length) s.querySelector(".op-foto").insertAdjacentHTML("afterend", `<div class="op-gal">${K.join("")}</div>`);
  }
  DUZY.addEventListener("change", () => { if (ui && story) render(); });
  /* Następny krok przygotowuje się, gdy czytelnik czyta obecny: dane i zdjęcia są gotowe przed „Dalej”. */
  let zapasT = 0; const gotowe = new Set();
  function zapas(st, i) {
    clearTimeout(zapasT); zapasT = setTimeout(async () => { const step = st.steps[i], id = st.id + i; if (!step?.draw || story !== st || gotowe.has(id)) return; gotowe.add(id);
      const h = await Promise.resolve(step.draw(step.v0)).then(d => d.html).catch(() => ""); for (const m of h.matchAll(/<img[^>]*?src="([^"]+)"/g)) { const im = new Image(); im.decoding = "async"; im.src = DUZY.matches ? m[1].replace(/&amp;/g, "&").replace(/width=640$/, "width=960") : m[1].replace(/&amp;/g, "&"); }
      for (const g of ((await galeria(st.id))[step.title] || []).slice(0, 4)) { const im = new Image(); im.decoding = "async"; im.src = commons(g[0], 500); } }, 350);
  }
  /* Czarne granice działek z podkładu zasłaniałyby rysunek. */
  function wizOff() { lotyOff(); window.DROGI_NUMERY?.ruch(null); window.PLOTS_PODKLAD_ZNAK?.story(null); sym?.stop(); wizTip = null; for (const id of WIZ) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["op-v", "op-orto", "op-wyc", "op-maska", "op-stara", "op-zf"]) if (map.getSource(id)) map.removeSource(id); staraK = ""; for (const id of ["op-fill", "op-line", "op-sel", "op-zab"]) vis(id, true); }
  async function render() {
    filmCzytaj(false); const st = story, step = st.steps[idx], my = ++rtok; window.AsystentLektor?.prepare(st.id+":"+idx); if(ui.pk.dataset.compact==="1"){ui.pk.hidden=true;zwinPodklady();syncPodklady();} window.PLOTS_PODKLAD_ZNAK?.story(null); sym?.stop(); punkty.zamknij(); obiekty = null; if (tip) tip.hidden = true; // dymek z poprzedniego kroku nie zostaje
    punktyGotowe = false; map.getCanvas().style.cursor = ""; punkty.akcje([]); ui.card.querySelector(".op-mjs").innerHTML = "";
    ui.card.style.setProperty("--op-c", st.color);
    let body = "", src = "", failed = false;
    ui.card.setAttribute("aria-busy","true");
    if (st.kind === "rec" || step.draw) { const sc=ui.card.querySelector(".op-sc");sc.innerHTML=head(st,step)+'<p class="op-loading" role="status">Wczytuję mapę i treść…</p>';filmTytul(sc,st); }
    const retryHtml='<p class="op-loading">Nie udało się wczytać danych. Sprawdź połączenie.</p><button class="op-retry" type="button" data-op-retry>Spróbuj ponownie</button>';
    if (!step.draw) { wizOff(); pasekPodkladow(null); }
    if (st.kind === "rec") { setRec([]); const r = await recStep(st, step).catch(() => ({html:retryHtml,src:"",failed:true})); if (!r || !ui || my !== rtok) return; body = r.html; failed=!!r.failed; src = r.src ? `Źródło: ${esc(r.src)}.` : ""; }
    else if (st.kind === "top") { const r = topStep(st, step); body = r.html; src = r.src ? `Źródło: ${esc(r.src)}.` : ""; }
    else if (step.draw) { const r = await wizStep(st, step, my).catch(() => { if(ui && my===rtok)pasekPodkladow(null);return ({ html: retryHtml, src: "", failed:true });}); if (!r || !ui || my !== rtok) return; body = r.html; src = r.src; failed=!!r.failed; }
    else { const G = GROUPS[st.groups], { vals, sc } = paintMap(step, st), m = vals ? medians(G, vals) : {}, d = step.key ? Z.defs.get(step.key) : null;
      body = `<p class="op-t">${step.text(m)}</p>${step.groups ? legendG(G) : chart(G, m, vals, step)}${legHtml(sc, d)}`;
      src = `${d ? `Źródło: ${esc(d.source || "GUS, BDL")}. ` : ""}${st.zab ? "Granice 1914: OpenHistoricalMap. " : ""}${step.groups ? "" : "Mediana, czyli wartość typowej gminy w grupie."}${st.zab ? " Gminy przecięte granicą z 1914 r. (poniżej 80% w jednym państwie) pominięte." : ""}`; }
    const gal = step.draw ? (await galeria(st.id))[step.title] : null; if (!ui || my !== rtok) return;
    { const rzad = punkty.akcje(obiekty); ui.card.querySelector(".op-mjs").innerHTML = (rzad || "") + (step.k?.mapaNazw ? `<div class="op-mj"><button type="button" class="op-namape" data-nazwy-mapa>${ic("map-trifold")}Przełączaj nazwy na mapie</button></div>` : "") + (step.k?.biogaz ? `<div class="op-mj"><button type="button" class="op-namape" data-biogaz="${step.k.biogaz}">${ic("map-trifold")}Otwórz planer biogazowni</button></div>` : "") + (step.k?.energia ? `<div class="op-mj"><button type="button" class="op-namape" data-energia-plan="${step.k.energia === 1 ? "" : step.k.energia}">${ic("map-trifold")}Otwórz planer energii gminy</button></div>` : ""); punktyGotowe = true; }
    if (!step.draw && st.kind === "groups" && st.zab && map.getZoom() > 8) flyTo(POLAND, 9);
    // Starsze rozdziały mają własne miejsca na symulacje; pozostałym dodajemy jedno przed tekstem.
    if (step.k?.sym && !body.includes('class="op-sym"') && body.includes('<p class="op-t">') && sym) {
      body = body.replace('<p class="op-t">', [].concat(step.k.sym).map(() => '<div class="op-sym"></div>').join("") + '<p class="op-t">');
    }
    ui.card.querySelector(".op-sc").innerHTML = head(st, step) + body + spisRozdz(st) + `<p class="op-src">${src}</p>` + (failed ? "" : window.Opinie?.rzad(st, idx) || "");
    const sc=ui.card.querySelector(".op-sc"); ulozZdjecia(sc, gal, step.title); filmTytul(sc,st); ui.card.removeAttribute("aria-busy"); if (film && window.KINO_ZDJECIA?.start(ui.card)) filmKadr(); filmPrzyciski(); if (film) setTimeout(() => { if (my === rtok && !filmCzytam) filmPrzyciski(); }, 700); window.AsystentLektor?.render(ui.card,st.id+":"+idx);
    if (!failed) sym?.start(st, step, ui.card.querySelectorAll(".op-sym"));
    ui.card.querySelector(".op-lo .op-sy")?.addEventListener("click", () => lotyStop()); if (LOTY.l.length) lotyOpis();
    { const d = ui.card.querySelector(".op-dots"); d.classList.toggle("duzo", st.steps.length > 16); d.innerHTML = st.steps.map((_, i) => `<i class="${i === idx ? "on" : i < idx ? "by" : ""}"></i>`).join(""); } // w długiej opowieści kropki zlewają się w pasek
    ui.card.querySelector(".op-pas").innerHTML = st.steps.map((_, i) => `<i class="${i <= idx ? "on" : ""}"></i>`).join("");
    ui.card.querySelector(".op-prev").disabled = idx === 0;
    { const kon = idx === st.steps.length - 1, n = kon ? nastepna(st) : null; // na telefonie przycisk mówi, co będzie dalej
      ui.card.querySelector(".op-next").innerHTML = `<span class="op-nd">${kon ? (n ? "Następna" : "Zakończ") : "Dalej"}</span><span class="op-nt">${esc(kon ? (n ? n.title : "Wróć do opowieści") : st.steps[idx + 1].title)}</span>${ic("caret-right")}`; }
    { const s = ui.card.querySelector(".op-sc"), f = s.querySelector(":scope>.op-foto:not(.op-f2):not(.op-szer)"); f?.classList.add("op-gl"); s.classList.toggle("op-zf", !!f); }
    dopasuj(true); wjedz(); requestAnimationFrame(wiecej); setTimeout(wiecej, 700); // zdjęcie potrafi wydłużyć treść
    if (blNowe) blNowe = false;
    else if (wariant == null) { punkty.kregi(); ui.card.querySelector(".op-sc").scrollTop = 0; ui.card.querySelector("h2")?.focus({ preventScroll: true }); }
    if (!failed) { postep(st.id, idx + 1); zapas(st, idx + 1); }
    try { const u = new URL(location.href); u.searchParams.set("opowiesc", st.id); u.searchParams.set("krok", idx + 1); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ }
    window.Track?.("opowiesc", { id: st.id, krok: idx + 1 });
  }
  /* Po ostatnim kroku następna opowieść z tej samej półki (opowieści albo rekordy). */
  const nastepna = st => { const p = STORIES.filter(s => !!s.rec === !!st.rec); return p[p.indexOf(st) + 1] || null; };
  const PKEY = "plots.op", postepy = () => { try { return JSON.parse(localStorage.getItem(PKEY) || "{}"); } catch { return {}; } };
  function postep(id, n) { try { const p = postepy(); if ((p[id] || 0) < n || p._ !== id) { p[id] = Math.max(p[id] || 0, n); p._ = id; localStorage.setItem(PKEY, JSON.stringify(p)); } } catch { /* bez pamięci postępu */ } }
  function go(i) { if (!story) return; if (i >= story.steps.length) { const n = nastepna(story); n ? start(n.id) : close(); return; } idx = Math.max(0, i); bliskiModel=modelZwiniety=false; wariant = blisko = null; render(); }
  const lekka = id => !!STORIES.find(s => s.id === (ALIAS[id] || id))?.lekka;
  async function dane() { try { await load(); return true; } catch { app.toast?.("Dane gmin są chwilowo niedostępne"); close(); return false; } }
  async function start(id, step = 0) {
    if (!lekka(id)) { if (!Z.geo && !await dane()) return; if (!ui) return; } else if (!Z.geo) setTimeout(() => load().catch(() => {}), 4000);
    const st = STORIES.find(s => s.id === (ALIAS[id] || id)); if (!st) { close(); return; }
    story = st; idx = Math.min(step, st.steps.length - 1); bliskiModel=modelZwiniety=false; wariant = blisko = null;
    unlayers(); layers(st); if (st.kind !== "rec" && !st.steps[idx].draw) flyTo(POLAND, 9);
    render();
  }
  /* Telefon: opowieść przewija się palcem jak filmiki. W górę następny krok, w dół poprzedni, w bok też działa.
     Treść jedzie za palcem. Dłuższy tekst najpierw przewija się zwyczajnie, krok zmienia dopiero kolejne pociągnięcie od jego końca. */
  let wjazd = 0;
  const bezRuchu = () => document.body.classList.contains("no-anim") || matchMedia("(prefers-reduced-motion:reduce)").matches;
  function przewin(d, os = "Y") {
    if (!ui || !story || (d < 0 && !idx)) return;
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
  /* Telefon: karta ma tyle wysokości, ile potrzebuje treść (od 36% do 60% ekranu), a mapa ustawia się nad nią. */
  function dopasuj(lot) {
    if (film) return;
    if (!ui || !story || !app.isMobile()) { if (ui) ui.h = 0; return; }
    const c = ui.card, s = c.querySelector(".op-sc"), wie = c.querySelector(".op-wie"); wie.classList.remove("ma");
    const stala = [...c.children].reduce((n, e) => n + (e === s || getComputedStyle(e).position === "absolute" ? 0 : e.offsetHeight), 0);
    const H = innerHeight, z = parseFloat(getComputedStyle(c).zoom) || 1, r = document.createRange(); r.selectNodeContents(s);
    const tresc = (r.getBoundingClientRect().bottom - s.getBoundingClientRect().top) / z + s.scrollTop + 22;
    const h = Math.round(Math.max(H * .36, Math.min(stala + tresc, Math.max(H * .6, Math.min(400, H - 190))))), bylo = ui.h || Math.round(H * .5);
    wie.classList.toggle("ma", dolTresci(s) + s.getBoundingClientRect().height + s.scrollTop * z > (h - stala) * z + 6);
    ui.h = h; c.style.setProperty("--op-h", h + "px"); ui.pk.style.setProperty("--op-h", kartaH() + "px");
    if (lot && widok && wariant == null && c.dataset.w === "pol" && Math.abs(h - bylo) > 8) flyTo(...widok);
  }
  /* „Czytaj dalej” nad dolnym brzegiem tekstu: widać je tylko wtedy, gdy niżej jest jeszcze coś do przeczytania. */
  function wiecej() { const s = ui?.card.querySelector(".op-sc"); if (s) ui.card.querySelector(".op-wie").classList.toggle("nie", !story || ui.card.dataset.w === "mini" || dolTresci(s) < 6); }
  /* ile treści (bez podpisu zdjęcia i źródła) jest jeszcze pod dolnym brzegiem */
  const dolTresci = s => { const e = [...s.children].filter(x => !x.matches(".op-src,.op-gl,.op-oc")).sort((a, b) => b.offsetTop - a.offsetTop)[0]; return e ? e.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom : 0; };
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
      g = null; if (film || e.touches.length > 1 || wjazd || !story || !app.isMobile() || e.target.closest(".op-mj,.op-mjs,.op-uch")) return;
      const t = e.touches[0]; g = { gal: !!e.target.closest(".op-gal"), x: t.clientX, y: t.clientY, t: Date.now(), os: "", d: 0, gora: sc.scrollTop <= 1, dol: sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 };
    }, { passive: true });
    card.addEventListener("touchmove", e => {
      if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.os) { if (Math.hypot(dx, dy) < 8) return; g.os = Math.abs(dx) > Math.abs(dy) ? "X" : "Y"; if ((g.os === "X" && g.gal) || (g.os === "Y" && !(dy < 0 ? g.dol : g.gora))) { g = null; return; } }
      if (e.cancelable) e.preventDefault();
      g.d = g.os === "X" ? dx : dy; const opor = g.d > 0 && !idx ? .18 : .6; // przed pierwszym krokiem nic nie ma
      sc.style.transition = "none"; sc.style.transform = `translate${g.os}(${g.d * opor}px)`; zaslona(g.d > 0 && !idx ? 0 : g.d, g.os);
    }, { passive: false });
    const koniec = e => { odslon(); if (!g?.os) { g = null; return; } const { d, t, os } = g; g = null; const szybko = Math.abs(d) > 24 && Date.now() - t < 260;
      if (e.type === "touchend" && (Math.abs(d) > PROG || szybko) && !(d > 0 && !idx)) przewin(d < 0 ? 1 : -1, os); else puszcza(); };
    card.addEventListener("touchend", koniec, { passive: true }); card.addEventListener("touchcancel", koniec, { passive: true });
    try { if (!localStorage.getItem("plots.op.palec")) card.classList.add("op-ucz"); } catch { /* bez podpowiedzi */ }
  }
  function shell() {
    const card = document.createElement("section"); card.className = "op-card"; card.setAttribute("aria-label", "Opowieść"); card.setAttribute("aria-live", "polite");
    card.dataset.w = "pol"; card.innerHTML = `<button type="button" class="op-uch" aria-label="Powiększ tekst"></button><div class="op-pas" aria-hidden="true"></div><div class="op-sc"><p class="op-loading" role="status">Wczytuję opowieść…</p></div><div class="op-zas" aria-hidden="true"><i>${ic("caret-down")}</i></div><div class="op-wie nie" aria-hidden="true"><button type="button" tabindex="-1">Czytaj dalej${ic("caret-right")}</button></div><div class="op-palec" aria-hidden="true"><i>${PALEC}</i><span>Przesuń palcem w górę<br><small>a zobaczysz, co jest dalej</small></span></div><div class="op-mjs"></div><nav class="op-nav" aria-label="Kroki opowieści"><button type="button" class="op-prev" aria-label="Wstecz">${ic("caret-left")}Wstecz</button><div class="op-dots" aria-hidden="true"></div><button type="button" class="op-mapa" aria-label="Zwiń tekst i pokaż całą mapę">${ic("caret-down")}Zwiń</button><button type="button" class="op-film-enter" aria-label="Tryb kinowy — pełny ekran opowieści" aria-pressed="false" title="Tryb kinowy">${ic("film-strip")}Kino</button><button type="button" class="op-film-czytaj" aria-expanded="false">${ic("caret-down")}<span>Czytaj dalej</span></button><button type="button" class="op-film-mapa" aria-label="Zobacz na mapie">${ic("map-trifold")}<span>Zobacz na mapie</span></button><button type="button" class="op-next">Dalej${ic("caret-right")}</button></nav><button type="button" class="op-dziob" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 46 17"><path d="M4 4l19 9 19-9" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const wyj = document.createElement("button"); wyj.type = "button"; wyj.className = "op-wyj"; wyj.setAttribute("aria-label", "Zamknij opowieść i wróć do mapy"); wyj.innerHTML = `${ic("x")}Do mapy`; wyj.onclick = () => leave();
    const lista = document.createElement("button"); lista.type = "button"; lista.className = "op-wyj op-lista"; lista.setAttribute("aria-label", "Wróć do listy opowieści"); lista.innerHTML = `${ic("caret-left")}Opowieści`; lista.onclick = () => close();
    const pk = document.createElement("div"); pk.className = "op-pk"; pk.id="op-podklady";pk.hidden = true;pk.dataset.open="0"; pk.setAttribute("role", "group"); pk.setAttribute("aria-label", "Podkład mapy");
    pk.onclick = e => {
      if(e.target.closest(".op-pk-close")){zwinPodklady(true);return;}
      const bl=e.target.closest("[data-op-bl]");if(bl){zwinPodklady();zbliz(pk.miejsca?.[+bl.dataset.opBl]||null);return;}
      const b=e.target.closest("[data-op-v]");if(!b)return;
      zwinPodklady();
      if(LOTY.l.length){LOTY.stoi=true;ui.card.querySelector(".op-lo")?.classList.add("op-stoi");clearTimeout(LOTY.t);wariant=b.dataset.opV;lotyPokaz(wariant);return;}
      if(b.getAttribute("aria-pressed")!=="true"){wariant=b.dataset.opV;punkty.zamknij();render();}
      else window.PLOTS_PODKLAD_ZNAK?.pickerFocus?.();
    };
    const filmExit=document.createElement("button");filmExit.type="button";filmExit.className="op-film-exit";filmExit.hidden=true;filmExit.setAttribute("aria-label","Zakończ tryb kinowy i wróć do czytania");filmExit.innerHTML=ic("x")+"Zakończ kino";filmExit.onclick=()=>setFilm(false);
    document.body.append(card, lista, wyj, pk, filmExit);
    ui = { card, wyj, lista, pk, filmExit };
    document.addEventListener("pointerdown",klikPozaPodkladami,true);addEventListener("resize",syncPodklady,{passive:true});
    card.addEventListener("load", e => { if (e.target.closest?.(".op-f2")) { dopasuj(); wiecej(); } }, true); // drugie zdjęcie zmienia wysokość treści
    card.querySelector(".op-sc").addEventListener("scroll", wiecej, { passive: true }); addEventListener("resize", wiecej, { passive: true }); addEventListener("resize", dopasujSam, { passive: true });
    // pastylka przepuszcza dotyk (da się na niej zacząć przewijanie), a stuknięcie w nią przewija tekst
    card.addEventListener("click", e => { const w = card.querySelector(".op-wie"), b = w.firstChild.getBoundingClientRect(); if (w.classList.contains("nie") || !e.clientX || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
      e.stopPropagation(); e.preventDefault(); const s = card.querySelector(".op-sc"); s.scrollBy({ top: s.clientHeight * .75, behavior: bezRuchu() ? "auto" : "smooth" }); }, true);
    card.onclick = e => { if(e.target.closest(".op-film-enter")){setFilm(true,true);return;} if(e.target.closest(".op-film-czytaj")){filmCzytaj(!filmCzytam,true);return;} if(e.target.closest(".op-film-mapa")){punkty.naWidok();return;} if(e.target.closest("[data-op-retry]")){render();return;} const his = e.target.closest("[data-op-historia]"); if (his) { open(his.dataset.opHistoria); return; } const zoom=e.target.closest(".op-zoom3d"); if(zoom && widok){bliskiModel=!bliskiModel;zoom.setAttribute("aria-pressed",bliskiModel);zoom.innerHTML=ic("magnifying-glass")+(bliskiModel?"Cały kadr":"Zbliż model 3D");if(!film && app.isMobile() && bliskiModel && card.dataset.w!=="mini"){modelZwiniety=true;rozmiar("mini");}else if(!bliskiModel && modelZwiniety){modelZwiniety=false;rozmiar("pol");}else flyTo(...widok);return;} if (punkty.wKarcie(e)) return; if (e.target.closest("[data-op-rzezba]")) { doRzezbyTerenu(); return; } const v = e.target.closest("[data-op-v]"); if (v) { if (v.getAttribute("aria-pressed") !== "true") { wariant = v.dataset.opV; render(); } } else if (e.target.closest(".op-mapa")) rozmiar(card.dataset.w === "mini" ? "pol" : "mini"); else if (e.target.closest(".op-uch")) rozmiar(card.dataset.w === "duza" ? "pol" : card.dataset.w === "mini" ? "pol" : "duza"); else if (e.target.closest(".op-next,.op-dziob")) app.isMobile() && !film ? przewin(1) : go(idx + 1); else if (e.target.closest(".op-prev")) app.isMobile() && !film ? przewin(-1) : go(idx - 1); else if (e.target.closest("[data-op-close]")) close(); };
    { const u = card.querySelector(".op-uch"); let y0 = null; u.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
      u.addEventListener("touchend", e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; if (Math.abs(d) < 24) return; e.preventDefault(); const S = ["mini", "pol", "duza"], i = S.indexOf(card.dataset.w); rozmiar(S[Math.max(0, Math.min(2, i + (d < 0 ? 1 : -1)))]); }); }
    gesty(card);
  }
  function onKey(e) {
    if (!ui || e.target.closest?.("input,select,textarea") || document.querySelector("dialog[open]")) return;
    if(e.key==="Escape"&&zwinPodklady(true)){e.preventDefault();return;}
    if(e.target.closest?.(".op-pk,.plots-podklad-znak")&&e.key!=="Escape")return;
    if (e.key === "Escape" && punkty.otwarty()) { e.preventDefault(); punkty.zamknij(); return; }
    if (e.key === "Escape" && film) { e.preventDefault(); setFilm(false); return; }
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".op-foto img")) { e.preventDefault(); e.target.click(); }
    else if (story && (e.key === "ArrowRight" || e.key === "PageDown")) { e.preventDefault(); go(idx + 1); }
    else if (story && (e.key === "ArrowLeft" || e.key === "PageUp")) { e.preventDefault(); go(idx - 1); }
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
    if (!story || !punktyGotowe) return;
    { const f = map.queryRenderedFeatures([[e.point.x - 8, e.point.y - 8], [e.point.x + 8, e.point.y + 8]], { layers: ["op-v-l", "op-v-f"].filter(i => map.getLayer(i)) }).find(f => f.properties.wv); // obiekt, który da się wybrać (granica z sąsiadem, rodzaj gleby)
      if (f && ui?.card.querySelector(`.op-wy [data-op-v="${f.properties.wv}"]`)) { if (tip) tip.hidden = true; if (wariant !== f.properties.wv) { wariant = f.properties.wv; render(); } return; } }
    if (punkty.klik(e)) { if (tip) tip.hidden = true; } else { onMove(e); if (!tip || tip.hidden) sym?.klik(); } }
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
    shell(); if(new URLSearchParams(location.search).get("kino")==="1")setFilm(true,false,false);
    /* Opowieść oznaczona „lekka” nie używa danych gmin (kilka MB), więc pokazuje się od razu, a dane dochodzą w tle. */
    if (!lekka(id) && !await dane()) return;
    if (!ui) return;
    /* Obce warstwy (działki, przyroda, sieci, punkty usług…) chowa solo-mode.js; opowieść zawsze stoi na zwykłej mapie, nie na zdjęciu satelitarnym. */
    if (app.basemap() !== "map") { podklad = podklad || app.basemap(); await app.setBasemap("map", false); if (!ui) return; }
    if (!map.style?._loaded) await new Promise(r => { const f = () => { if (map.style?._loaded) { map.off("styledata", f); r(); } }; map.on("styledata", f); f(); });
    window.SoloMode?.refresh();
    addEventListener("keydown", onKey); map.on("mousemove", onMove); map.on("click", onClick); map.on("styledata", restyle);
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
    if(film)setFilm(false,false,false);cancelAnimationFrame(filmFrame);filmFrame=0;
    window.AsystentLektor?.stop(); document.body.classList.remove("op-open"); removeEventListener("keydown", onKey); map.off("mousemove", onMove); map.off("click", onClick); map.off("styledata", restyle); punkty.zamknij(); map.getCanvas().style.cursor = ""; tip?.remove(); tip = null; ++rtok; sym?.stop(); window.PLOTS_PODKLAD_ZNAK?.leave();
    unlayers();
    ui?.card.remove(); ui?.wyj.remove(); ui?.lista.remove(); ui?.pk.remove(); ui?.filmExit.remove(); document.removeEventListener("pointerdown",klikPozaPodkladami,true);removeEventListener("resize",syncPodklady);removeEventListener("resize", wiecej); removeEventListener("resize", dopasujSam); ui = null; story = null; prosto(); widok=null; map.resize?.();
    if (!silent) window.UIHistory?.dismiss?.("opowiesci");
    try { const u = new URL(location.href); u.searchParams.delete("opowiesc"); u.searchParams.delete("krok"); u.searchParams.delete("kino"); history.replaceState(history.state, "", u); } catch { /* bez zmiany adresu */ }
    if (back) menu();
  }

  /* ---------- galeria ---------- */
  let box = null, zwin = 0;
  const fold = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l"), bezZn = t => String(t || "").replace(/<[^>]+>/g, " ");
  let szuk = "", indeks = null, sortowanie = "new";
  try { const v=localStorage.getItem("plots.op.sort"); if(["new","old","groups"].includes(v))sortowanie=v; } catch {}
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
    return `<button type="button" class="op-k2 op-wynik${i ? "" : " duza"}" data-open-opowiesci="${s.id}" style="--oc:${s.color};--i:${Math.min(i, 7)}"><img src="${s.okl?.[0] ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(s.okl[0].replace(/ /g, "_"))}?width=640" onerror="this.onerror=null;this.src='img/opowiesci/${s.id}.webp?v=1'` : `img/opowiesci/${s.id}.webp?v=1`}" alt="" width="640" height="400" loading="${i < 4 ? "eager" : "lazy"}" decoding="async"><span>${s.szczeg ? SZCZ : ""}<b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${dateHtml(s)}<em>${p >= n ? `${ic("check-circle")}Przeczytane` : p ? `${p} z ${n}<u><i style="width:${p / n * 100}%"></i></u>` : `${n} ${pl(n, "krok", "kroki", "kroków")}`}</em>${s.okl ? `<i class="op-fk">${esc(s.okl[1])}</i>` : ""}</span></button>`; };
  const maly = (attr, icon, t, sub, c, st) => `<button type="button" class="op-k3${/opowiesci/.test(attr) ? " op-wynik" : ""}" ${attr} style="--oc:${c}"><i>${ic(icon)}</i><span><b>${esc(t)}</b><small>${esc(sub)}</small>${st ? dateHtml(st) : ""}</span></button>`;
  /* Najważniejsza publikacja: niski baner nad całą zakładką. Rozdziały są dopiero w opowieści, pod nazwą rozdziału. */
  const NA_GORZE = "tychy";
  function baner(pos) { const s = STORIES.find(x => x.id === NA_GORZE); if (!s) return ""; const n = s.steps.length, p = pos[s.id] || 0, d = p > 0 && p < n ? p : 0;
    return `<section class="op-tyt" style="--oc:${s.color}"><button type="button" class="op-tg op-wynik" data-open-opowiesci="${s.id}"${d ? ` data-krok="${d}"` : ""}><img src="${commons(s.okl[0], 1280)}" onerror="this.onerror=null;this.src='img/opowiesci/${s.id}.webp?v=1'" alt="" width="1280" height="800" decoding="async" fetchpriority="high"><span><u>Najlepsza opowieść</u><b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${dateHtml(s)}<em>${d ? "Czytaj dalej" : "Czytaj"}${ic("caret-right")}</em><i class="op-fk">${esc(s.okl[1])}</i></span></button></section>`; }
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
    const hero=s?`<button class="op-ed-hero" type="button" data-op-polec="${s.id}"><img src="${s.okl?.[0]?commons(s.okl[0],640):local(s)}" alt="" decoding="async" onerror="this.parentElement.querySelector('.op-fk')?.remove();this.remove()"><span><span class="op-ed-kicker">Wybrane przez Atlas</span><b>${esc(s.title)}</b><small>${esc(s.sub)}</small>${date(s)}${s.okl?.[1]?`<i class="op-fk">${esc(s.okl[1])}</i>`:""}</span></button>`:"";
    return `<section class="op-editorial" aria-label="Odkrywaj Polskę"><div class="op-ed-head"><h2>Odkrywaj Polskę</h2><span>Propozycje redakcji</span></div><div class="op-ed-layout">${hero}<div class="op-ed-stack">${place?card(place.s,"Miejsce dnia","map-pin",place.name,place.s.steps[place.i].title,place.i):""}${map?card(map,"Mapa tygodnia","map-trifold",map.title,map.sub):""}${seasonal?card(seasonal,"Świąteczne odkrycie","gift",seasonal.title,seasonal.sub):""}</div></div></section>`;
  }
  function menuHtml() { const pos = postepy(), ops = STORIES.filter(s => !s.rec); let i = 0;
    const groups=sortowanie==="groups", sorted=sortByDate(ops,sortowanie), records=sortByDate(STORIES.filter(s=>s.rec),sortowanie);
    return `<h1 tabindex="-1">Opowieści</h1><p>${ops.length} krótkich historii o Polsce opowiedzianych mapami.</p>${groups ? baner(pos) : ""}${editorialHtml(ops)}
      <div class="op-gora"><label class="op-sz">${ic("magnifying-glass")}<input type="search" placeholder="Miasto lub temat" aria-label="Szukaj w opowieściach" autocomplete="off" enterkeyhint="search"></label><button type="button" class="op-los">${ic("sparkle")}Wylosuj</button></div><label class="op-sort">Sortuj <select aria-label="Sortowanie opowieści"><option value="new"${sortowanie==="new"?" selected":""}>Ostatnio aktualizowane</option><option value="old"${sortowanie==="old"?" selected":""}>Najstarsze aktualizacje</option><option value="groups"${groups?" selected":""}>Według tematów</option></select></label><p class="op-ile" role="status"></p>${dalej(pos)}
      ${groups ? `<nav class="op-dz" aria-label="Działy opowieści">${GRUPY.map(([g, t]) => `<button type="button" data-op-dz="${g}">${t} <small>${ops.filter(s => grupa(s) === g && s.id !== NA_GORZE).length}</small></button>`).join("")}</nav>
      ${GRUPY.map(([g, t, d]) => `<h2 id="op-dz-${g}">${t}<small>${d}</small></h2><div class="op-g">${ops.filter(s => grupa(s) === g && s.id !== NA_GORZE).map(s => kafel(s, i++, pos)).join("")}</div>`).join("")}` : `<h2>${sortowanie==="old"?"Najstarsze aktualizacje":"Ostatnio aktualizowane"}</h2><div class="op-g">${sorted.map(s=>kafel(s,i++,pos)).join("")}</div>`}
      <h2>Rekordy Polski<small>pokazane na mapie, krok po kroku</small></h2><div class="op-g3">${records.map(s => maly(`data-open-opowiesci="${s.id}"`, s.icon, s.title, s.sub, s.color,s)).join("")}</div>
      <h2>Listy i rankingi</h2><div class="op-g3">${[["pl", "list-bullets", "Wszystkie rekordy", "#495057", "budynki, ulice, granice, odludzia, przyroda"], ["n", "map-pin", "Skąd te nazwy", "#a61e4d", "znaczenie nazw miejscowości"], ["g", "sparkle", "Twoja gmina", "#087cfc", "rekordy wybranej gminy"]].map(([k, ik, t, c, d]) => maly(`data-rek-list="${k}"`, ik, t, d, c)).join("")}</div><aside data-atlas-slot="story-gallery" hidden></aside>`; }
  function renderMenu() {
    box.innerHTML=menuHtml();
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
  }
  const schowajMenu = () => { if (!box || box.hidden) return; zwin = box.scrollTop; box.hidden = true; document.body.classList.remove("op-menu-on"); };
  const adres = () => { if (story && ui) { try { const u = new URL(location.href); u.searchParams.set("opowiesc", story.id); u.searchParams.set("krok", idx + 1); history.replaceState(history.state, "", u); } catch { /* adres to tylko wygoda */ } return; }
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
  window.Opowiesci = { wycinek: at => { const w = wyciety("orto", at); if (w && ui) podspod(w); }, open, menu, leave, close, isOpen: () => document.body.classList.contains("op-open"), stories: () => STORIES.map(s => s.id), catalog: () => STORIES.map(s => {const entry=spis().get(s.id);return {id:s.id,title:s.title,sub:s.sub,updated:storyDate(s)||null,steps:s.steps.map((q,i)=>({title:q.title,search:entry?.k[i]?.[1]||"",x:q.k?.x||null}))};}), go: i => go(i), krok: (id, i) => STORIES.find(s => s.id === id)?.steps[i], state: () => ({ story: story?.id, idx, kino:film }) };
  document.addEventListener("click", e => { const k = e.target.closest("[data-op-krok]"), s = e.target.closest(".op-spb"); if (k && story) { go(+k.dataset.opKrok); return; }
    if (s) { const n = s.closest(".op-sc").querySelector(".op-roz"), ma = n.hidden; n.hidden = !ma; s.setAttribute("aria-expanded", ma); if (ma) n.scrollIntoView({ block: "nearest", behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" }); } });
  document.addEventListener("click", e => { const d = e.target.closest("[data-op-dz]"); if (d) document.getElementById("op-dz-" + d.dataset.opDz)?.scrollIntoView({ behavior: document.body.classList.contains("no-anim") ? "auto" : "smooth" }); });
  document.addEventListener("click", e => { const b = e.target.closest("[data-open-opowiesci],[data-op-polec]"), rl = e.target.closest("[data-rek-list]");
    if (rl) { e.preventDefault(); window.Dashboard?.fun?.(rl.dataset.rekList); }
    else if (b) { e.preventDefault(); open(b.dataset.openOpowiesci || b.dataset.opPolec || null, +b.dataset.krok || 0); } });
  if (new URLSearchParams(location.search).get("tryb") === "opowiesci" && !new URLSearchParams(location.search).has("opowiesc")) menu();
  const q = new URLSearchParams(location.search); if (q.has("opowiesc")) setTimeout(() => open(q.get("opowiesc") || null, Math.max(0, (+q.get("krok") || 1) - 1)), 600);
})();
