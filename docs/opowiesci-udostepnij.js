/* Udostępnianie kroku opowieści: obraz z mapą, tytułem i zdjęciem oraz odnośnik do tego samego kroku.
   Odnośnik prowadzi przez stronę o/<id>.html, bo tylko z niej Facebook i komunikatory biorą tytuł i obraz podglądu. */
window.OpowiesciUdostepnij = (() => {
  "use strict";
  const app = window.PLOTS, map = app.map, esc = app.esc, ic = n => window.Icons?.svg(n) || "", B = 1080, MH = 600;
  const T = s => window.Jezyk ? window.Jezyk.czysty(s) : s, adres = (id, i) => { const u = new URL(`${window.Jezyk?.en ? "en/" : ""}o/${id}.html`, document.baseURI); if (i) u.searchParams.set("krok", i + 1); return u.href; };
  const guzik = () => `<button type="button" class="op-ud" data-op-udostepnij>${ic("udostepnij")}<span>Udostępnij</span></button>`;
  const css = `.ud{width:420px;max-width:calc(100vw - 28px);max-height:calc(100dvh - 28px);box-sizing:border-box;padding:18px;border:0;border-radius:20px;background:#fff;color:#1b1e24;box-shadow:0 18px 60px #14203c40;font:15px/1.5 var(--ui,system-ui,sans-serif);overflow:auto}.ud::backdrop{background:#142c3866}.ud h2{margin:0 0 12px;font-size:20px;line-height:1.25}.ud-o{display:grid;place-items:center;aspect-ratio:9/16;max-height:46dvh;margin:0 auto 14px;border-radius:12px;background:#eef1f3;overflow:hidden;color:#565b66}.ud-o img{display:block;width:100%;height:100%;object-fit:contain}
.ud-f{display:flex;gap:8px;margin:0 0 12px}.ud-f button{flex:1;min-height:44px;border:0;border-radius:12px;background:#eef1f3;color:#254b5d;font:650 14px var(--ui,system-ui,sans-serif);cursor:pointer}.ud-f button[aria-pressed=true]{background:#306078;color:white}.ud-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ud-g>*{display:flex;align-items:center;justify-content:center;min-height:46px;box-sizing:border-box;padding:0 10px;border:0;border-radius:13px;background:#eef1f3;color:#1b1e24;font:650 14.5px/1.2 var(--ui,system-ui,sans-serif);text-align:center;text-decoration:none;cursor:pointer}.ud-g .gl{grid-column:1/-1;background:#306078;color:#fff}.ud-g :focus-visible{outline:3px solid #30607866;outline-offset:2px}`;
  const obrazek = u => new Promise((ok, nie) => { const im = new Image(); im.crossOrigin = "anonymous"; const t = setTimeout(() => nie(Error("czas")), 6000); im.onload = () => { clearTimeout(t); ok(im); }; im.onerror = () => { clearTimeout(t); nie(Error("obraz")); }; im.src = u; });
  /* Adres zdjęcia, który wolno narysować na płótnie: Commons podaje go w swoim API. */
  async function zdjecie(u) { const m = /Special:FilePath\/([^?]+)/.exec(u || ""); if (!m) return u ? obrazek(new URL(u, document.baseURI).href) : null; const j = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&iiurlwidth=960&titles=File:${m[1]}`, { signal: AbortSignal.timeout(6000) }).then(r => r.json()), i = Object.values(j.query.pages)[0].imageinfo[0]; return obrazek(i.thumburl || i.url); }
  /* Mapa bez karty i pasków: wycinek widocznej części w proporcji 9:5. Płótno jest pełne tylko w chwili rysowania klatki. */
  function mapa(karta) {
    return new Promise((ok,nie) => {
      const timeout=setTimeout(()=>{map.off?.("render",rys);nie(Error("Mapa niedostępna"));},3500);
      const rys = () => { clearTimeout(timeout); try{ if(map.isStyleLoaded?.()===false)throw Error("Mapa jeszcze się wczytuje");const c = map.getCanvas(), r = c.getBoundingClientRect(), k = karta.getBoundingClientRect(), s = c.width / r.width, bok = k.width < r.width * .7; let x = 0, y = bok ? 0 : 56, w = r.width, h = r.height; if (bok) { x = k.right - r.left + 8; w -= x; } else h = Math.max(120, k.top - r.top) - y;
        if(!r.width||!r.height||w<60||h<60)throw Error("Za mało widocznej mapy");const p = B / MH; let ww = w, hh = w / p; if (hh > h) { hh = h; ww = h * p; } const o = document.createElement("canvas"); o.width = B; o.height = MH; const g = o.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, (x + (w - ww) / 2) * s, (y + (h - hh) / 2) * s, ww * s, hh * s, 0, 0, B, MH); ok(o); }catch(e){nie(e);} };
      map.once("render", rys); map.triggerRepaint();
    });
  }
  function lamane(g,t,szer,max){const words=String(t||"").trim().split(/\s+/).filter(Boolean),out=[];let line="";for(const word of words){const n=line?line+" "+word:word;if(g.measureText(n).width<=szer){line=n;continue;}if(line){out.push(line);line="";}if(out.length>=max)break;let rest=word;while(rest&&g.measureText(rest).width>szer){let i=1;while(i<rest.length&&g.measureText(rest.slice(0,i+1)).width<=szer)i++;out.push(rest.slice(0,i));rest=rest.slice(i);if(out.length>=max)break;}line=rest;if(out.length>=max)break;}if(line&&out.length<max)out.push(line);if(out.join(" ")!==words.join(" ")&&out.length>=max){let last=out[max-1];while(last&&g.measureText(last+"…").width>szer)last=last.slice(0,-1);out[max-1]=last+"…";}return out.slice(0,max);}

  function kadr(g, im, x, y, w, h) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = w / s, b = h / s; g.drawImage(im, (im.naturalWidth - a) / 2, (im.naturalHeight - b) / 2, a, b, x, y, w, h); }
  async function material(o) {const [m,f,logo]=await Promise.all([mapa(o.karta),o.foto?zdjecie(o.foto).catch(()=>null):null,obrazek(new URL("mapapolski/logo.svg",document.baseURI).href).catch(()=>null),document.fonts?.ready]);return {m,f,logo};}
  async function rysuj(o,assets,format) {
    const {m,f,logo}=await assets,square=format==="1:1",H=square?1080:1920;
    const c=document.createElement("canvas");c.width=B;c.height=H;const g=c.getContext("2d"),F=getComputedStyle(document.body).fontFamily||"sans-serif";
    g.fillStyle="#f7f5ee";g.fillRect(0,0,B,H);
    // Zachowaj rzeczywisty zrzut bez rozciągania. Na kwadratowej karcie mapa dostaje mniejsze, proporcjonalne pole.
    const mw=square?900:B,mh=MH*mw/B,mx=(B-mw)/2;g.drawImage(m,mx,0,mw,mh);
    const txt=(t,x,y,size,weight,color)=>{g.font=`${weight} ${size}px ${F}`;g.fillStyle=color;g.fillText(t,x,y);};
    let y=mh+30;g.font=`500 21px ${F}`;g.fillStyle="#53656d";for(const line of lamane(g,o.mapa,B-96,2)){g.fillText(line,48,y);y+=26;}
    y+=18;g.font=`650 27px ${F}`;g.fillStyle=o.kolor;g.fillText(lamane(g,o.opowiesc,B-96,1)[0],48,y);y+=square?49:66;
    g.font=`750 ${square?48:62}px ${F}`;g.fillStyle="#1b1e24";for(const line of lamane(g,o.tytul,B-96,2)){g.fillText(line,48,y);y+=square?53:68;}
    const foot=H-140,photoH=!square&&f?Math.min(490,Math.max(0,foot-y-230)):0,textEnd=photoH?foot-photoH-60:foot-26,step=square?31:46;g.font=`400 ${square?25:34}px ${F}`;g.fillStyle="#3d434c";y+=12;const count=Math.max(1,Math.floor((textEnd-y)/step)+1);for(const line of lamane(g,o.tekst,B-96,count)){g.fillText(line,48,y);y+=step;}
    if(photoH>100){const py=foot-photoH-36;kadr(g,f,48,py,B-96,photoH);g.font=`500 20px ${F}`;g.fillStyle="#53656d";g.fillText(lamane(g,o.podpis,B-96,1)[0]||"",48,py+photoH+26);}
    g.fillStyle="#dce7e9";g.fillRect(48,foot,B-96,2);if(logo){const h=46,w=h*logo.naturalWidth/logo.naturalHeight;g.drawImage(logo,48,foot+18,w,h);}else txt("Polski Atlas",48,foot+54,36,750,"#254b5d");g.font=`500 20px ${F}`;g.fillStyle="#416b7b";let ly=foot+91;for(const line of lamane(g,o.link.replace(/^https:\/\//,""),B-96,2)){g.fillText(line,48,ly);ly+=24;}
    return new Promise((ok,nie)=>c.toBlob(b=>b?ok(b):nie(Error("plik")),"image/png"));
  }
  let okno = null, url = null, serial=0;
  async function otworz(karta) {
    const st = window.Opowiesci.state(), kat = window.Opowiesci.catalog().find(s => s.id === st.story), k0 = kat?.steps[st.idx]; if (!k0 || !karta || okno?.open) return; const k = { title: T(k0.title) }; kat.title = T(kat.title);
    const link = adres(st.story, st.idx), im = karta.querySelector(".op-foto img"), fig = im?.closest("figure")?.querySelector("figcaption a,.op-fk"), tekst = karta.querySelector(".op-t")?.textContent.trim() || "", podpis = fig?.textContent.trim() || "";
    if (!document.getElementById("udStyl")) document.head.append(Object.assign(document.createElement("style"), { id: "udStyl", textContent: css }));
    if (!okno) { okno = document.createElement("dialog"); okno.className = "ud"; okno.setAttribute("aria-labelledby", "udT"); document.body.append(okno); okno.addEventListener("click", e => { if (e.target === okno || e.target.closest("[data-ud=x]")) okno.close(); }); okno.addEventListener("close", () => { serial++; if (url) URL.revokeObjectURL(url); url = null; }); }
    window.Opowiesci.graj(false); window.Track?.("opowiesc_udostepnij", { id: st.story, krok: st.idx + 1 });
    const zrodlo = [...document.querySelectorAll(".maplibregl-ctrl-attrib-inner")].map(e => e.textContent.trim()).find(Boolean) || "© OpenStreetMap", znak = (document.querySelector(".plots-podklad-znak:not([hidden])")?.getAttribute("aria-label") || "").replace(/^Podkład( mapy)?: /, "").replace(/\. .*$/, "");
    okno.innerHTML = `<h2 id="udT">Udostępnij „${esc(k.title)}”</h2><div class="ud-f" role="group" aria-label="Format obrazu"><button type="button" data-f="9:16" aria-pressed="true">Pionowy 9:16</button><button type="button" data-f="1:1" aria-pressed="false">Kwadrat 1:1</button></div><div class="ud-o" role="status">Robię obraz z mapą…</div><div class="ud-g"><button type="button" class="gl" data-ud="wyslij" disabled>Udostępnij</button><button type="button" data-ud="link">Skopiuj link</button><a data-ud="pobierz" aria-disabled="true">Pobierz PNG</a><button type="button" data-ud="x">Zamknij</button></div>`;
    const q=s=>okno.querySelector(s),kopiuj=async()=>{try{await navigator.clipboard.writeText(link);app.toast("Link skopiowany");}catch{prompt("Skopiuj link",link);}};
    q("[data-ud=link]").onclick=kopiuj;
    const o={karta,foto:podpis&&im?im.getAttribute("src"):"",podpis,tytul:k.title,opowiesc:kat.title,tekst,kolor:getComputedStyle(karta).getPropertyValue("--op-c").trim()||"#306078",mapa:`${T("Mapa")}: ${[znak,zrodlo].filter(Boolean).join(", ")}`,link};
    const assets=material(o);assets.catch(()=>{});okno.showModal();let file=null;const w=q("[data-ud=wyslij]"),a=q("[data-ud=pobierz]"),box=q(".ud-o"),d={title:`${kat.title}: ${k.title}`,url:link};
    if(!navigator.share){w.style.display="none";q("[data-ud=link]").classList.add("gl");}
    else{w.disabled=false;w.onclick=()=>{const can=file&&navigator.canShare?.({files:[file]});navigator.share(can?{title:d.title,text:`${d.title}\n${link}`,files:[file]}:d).then(()=>okno.close()).catch(e=>{if(e?.name!=="AbortError")kopiuj();});};}
    async function render(format){const token=++serial;file=null;if(url){URL.revokeObjectURL(url);url=null;}a.removeAttribute("href");a.setAttribute("aria-disabled","true");box.style.aspectRatio=format==="1:1"?"1":"9/16";box.textContent="Robię obraz z mapą…";okno.querySelectorAll("[data-f]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.f===format)));
      try{const b=await rysuj(o,assets,format);if(!okno.open||token!==serial)return;file=new File([b],`${st.story}-${st.idx+1}-${format.replace(":","x")}.png`,{type:"image/png"});url=URL.createObjectURL(file);const img=document.createElement("img");img.src=url;img.alt=k.title+": podgląd obrazu";box.replaceChildren(img);a.href=url;a.download=file.name;a.removeAttribute("aria-disabled");}catch{if(okno.open&&token===serial)box.textContent="Obrazu nie udało się zrobić. Link działa.";}}
    okno.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>render(b.dataset.f));await render("9:16");

  }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-op-udostepnij]"); if (b) { e.stopPropagation(); otworz(b.closest(".op-card")); } });
  return { guzik, adres, otworz };
})();
