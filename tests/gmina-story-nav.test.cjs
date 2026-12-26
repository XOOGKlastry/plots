const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8');
const js = read('gminy.js'), css = read('dashboard.css'), design = read('design.css'), html=read('index.html');

test('O gminie: temat ma własny rząd poza przewijaną treścią, bez prześwitu i sticky overlay', () => {
  assert.match(html, /<\/aside><div class="data-main"><nav id="gminaStoryNav" class="gs-nav"[^>]+hidden><\/nav><main id="gminaDetails" class="data-content"/);
  assert.match(css, /\.data-main\{[^}]*display:flex;flex-direction:column;[^}]*min-height:0/);
  assert.match(css, /\.data-main>#gminaDetails\{[^}]*flex:1 1 0;min-height:0;[^}]*overflow-y:auto/);
  const nav = css.match(/\.gs-nav\{([^}]*)\}/)[1];
  assert.match(nav, /position:relative;flex:0 0 auto/);
  assert.match(nav, /background:var\(--solid\)/);
  assert.doesNotMatch(nav, /sticky|gradient|absolute|fixed/);
  assert.match(css, /@media\(max-width:767px\)\{\.data-shell:has\(\.gs-nav:not\(\[hidden\]\)\)\)?>\.data-sidebar\{padding-bottom:4px;border-bottom:0\}/);
  assert.match(design, /#gminaStory \.gs-sec\{scroll-margin-top:8px\}/);
  assert.doesNotMatch(js, /el\.innerHTML = `\$\{hero\}\$\{rightsHtml\}\$\{nav\}/);
});

test('kliknięcie tematu przewija tylko widoczne karty, z małym odstępem i ograniczeniem brzegów', () => {
  const src = js.match(/function storyScrollTop\(box, target, center = false\) \{[\s\S]*?\n  \}/)[0];
  const scroll = vm.runInNewContext(src + '\nstoryScrollTop');
  const box = {scrollTop:400,scrollHeight:2400,clientHeight:600,getBoundingClientRect:()=>({top:180})};
  const target = {getBoundingClientRect:()=>({top:480,height:130})};
  assert.equal(scroll(box,target),692); // nagłówek 8px pod krawędzią, bez dodatkowego offsetu paska
  assert.equal(scroll(box,target,true),465);
  assert.equal(scroll(box,{getBoundingClientRect:()=>({top:-400,height:100})}),0);
  assert.equal(scroll(box,{getBoundingClientRect:()=>({top:4000,height:100})}),1800);
  assert.match(js, /box\.scrollTo\(\{ top: storyScrollTop\(box, target, center\)/);
  assert.match(js, /scrollStory\(section\.querySelector\("\.gs-h"\) \|\| section\)/);
  assert.match(js, /scrollStory\(a, true\)/);
  assert.doesNotMatch(js, /rootMargin: "-70px 0px -65% 0px"/);
});

test('zmiana działu i późne odpowiedzi nie zostawiają pustego paska ani przestarzałych listenerów', () => {
  assert.match(js, /cleanupStoryNavigation\?\.\(\); cleanupStoryNavigation = null/);
  assert.match(js, /category !== "O gminie" \|\| storyNav\.dataset\.gmina !== selected\.k/);
  assert.match(js, /storyNav\.hidden = true; storyNav\.innerHTML = ""/);
  assert.match(js, /el !== story \|\| selected !== g \|\| category !== "O gminie"/);
  assert.match(js, /navEl\.hidden = secs\.length < 2/);
  assert.match(js, /box\.removeEventListener\("scroll", queue\)/);
  assert.match(js, /fillStory\(selected, keepTop\)/);
  assert.match(js, /if \(keepTop && !\(storyFocus\?\.k === g\.k.*\)\) box\.scrollTop = keepTop/);
  assert.match(js, /b\.setAttribute\("aria-current", "true"\)/);
  assert.match(js, /box\.before\(wrap\); wrap\.append\(nav, box\)/); // PWA ze starszym dokumentem
});
