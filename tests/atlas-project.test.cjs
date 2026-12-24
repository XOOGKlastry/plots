const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../docs/atlas-project.js'), 'utf8');
const api = require('../docs/atlas-project.js');

// Native dialog, inert and dynamic DOM exercised through a small deterministic fixture.
function fixture(href = 'https://example.org/plots/') {
  const events = {}, history = [];
  let doc;
  const withAttr = /^\[data-([\w-]+)\]$/;
  const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  class Node {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.className = ''; this.dataset = {}; this.children = []; this.events = {}; this.attributes = {}; this.nodeType = 1; this.hidden = false; this.inert = false; this.open = false; this._text = ''; }
    append(...nodes) { for (const n of nodes) { n.parentNode = this; this.children.push(n); } }
    replaceChildren(...nodes) { this.children.forEach(n => n.parentNode = null); this.children = []; this.append(...nodes); }
    get lastElementChild() { return this.children.at(-1); }
    set textContent(s) { this._text = s; }
    get textContent() { return this._text + this.children.map(c => c.textContent).join(' '); }
    get isConnected() { return this === doc.body || !!this.parentNode?.isConnected; }
    setAttribute(k,v) { this.attributes[k] = v; }
    matches(sel) { const a=sel.match(withAttr); if(a) return this.dataset[camel(a[1])] !== undefined; if(sel.startsWith('.'))return this.className.split(' ').includes(sel.slice(1)); return this.tagName===sel.toUpperCase(); }
    closest(sel) { return this.matches(sel) ? this : this.parentNode?.closest(sel) || null; }
    querySelectorAll(sel) { return this.children.flatMap(n => [...(n.matches(sel) ? [n] : []), ...n.querySelectorAll(sel)]); }
    querySelector(sel) { return this.querySelectorAll(sel)[0]||null; }
    addEventListener(type, cb) { this.events[type] = cb; }
    trigger(type, event = {}) { return this.events[type]?.(event); }
    focus() { doc.activeElement = this; }
    showModal() { if(this.inert) throw new Error('inert'); this.open = true; }
    close() { this.open = false; this.trigger('close'); }
  }
  const body = new Node('body');
  doc={body,activeElement:body,baseURI:'https://example.org/plots/',readyState:'complete',createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t),addEventListener:(type,cb)=>events[type]=cb,querySelectorAll:s=>body.querySelectorAll(s)};
  const button = doc.createElement('button'); button.dataset.atlasAbout=''; body.append(button); button.focus();
  const banner = doc.createElement('aside'); banner.dataset.atlasSlot='wstep'; body.append(banner);
  let intro = false, callback;
  const win={document:doc,location:{href},history:{state:{keep:'x'},replaceState(state,_,url){history.push({state,url})}},MPWstep:{otwarty:()=>intro},MutationObserver:class {constructor(cb){callback=cb;} observe(){} }};
  vm.runInNewContext(src,{window:win, URL, JSON});
  return {api:win.AtlasProject,doc,button,banner,history,body,click:()=>events.click({target:button,preventDefault(){}}),dialog:()=>body.querySelector('dialog'),setIntro:v=>intro=v,notify:node=>callback([{addedNodes:[node]}])};
}

test('potwierdzone odnośniki: HTTPS, brak podszywania się pod domeny i danych logowania',()=>{
  assert.equal(api.linkUrl('https://www.facebook.com/atlas','facebook.com'),'https://www.facebook.com/atlas');
  assert.equal(api.linkUrl('https://instagram.com/atlas','instagram.com'),'https://instagram.com/atlas');
  for(const v of ['javascript:alert(1)','http://facebook.com/atlas','https://facebook.com.evil.example/atlas','https://evil-facebook.com/','https://user:pass@facebook.com/atlas','https://facebook.com@evil.example/atlas',null])assert.equal(api.linkUrl(v,'facebook.com'),null,String(v));
});
test('baner wymaga tytułu, bezpiecznego HTTPS i lokalnego pliku; brak pikseli śledzących',()=>{
  const base='https://example.org/plots/';
  assert.equal(api.localImage('img/a.webp',base),'https://example.org/plots/img/a.webp');
  for(const value of ['https://tracker.org/pixel.png','//tracker.org/pixel.png','data:image/png;base64,abc','img/script.js',''])assert.equal(api.localImage(value,base),null);
  assert.equal(api.bannerSpec(null,base),null);
  assert.equal(api.bannerSpec({title:'Partner',href:'https://example.com/',image:'https://tracker.org/1.png'},base),null);
  assert.deepEqual(api.bannerSpec({title:' Partner ',href:'https://example.com/',image:'img/partner.webp',description:' O projekcie '},base),{title:'Partner',href:'https://example.com/',image:'https://example.org/plots/img/partner.webp',description:'O projekcie'});
});
test('domyślne sloty są ukryte, O projekcie lazily otwiera dialog bez fikcyjnych linków',()=>{
  const f=fixture();
  assert.equal(f.dialog(),null); assert.equal(f.banner.hidden,true);assert.equal(f.banner.children.length,0);
  f.click();const dialog=f.dialog();assert.equal(dialog.open,true);assert.equal(f.api.isOpen(),true);
  assert.match(dialog.textContent,/jestem Dawid/i);assert.match(dialog.textContent,/Z zawodu i zamiłowania jestem geografem/);assert.match(dialog.textContent,/Październik 2026/);assert.match(dialog.textContent,/GUGiK.+BDL GUS|GUGiK.+Banku Danych Lokalnych GUS/);
  assert.equal(dialog.querySelectorAll('.ap-social').length,3);
  assert.equal(dialog.querySelectorAll('.ap-unavailable').length,4);
  const links=dialog.querySelectorAll('a');assert.equal(links.length,1);assert.equal(links[0].href,api.version.source);
  assert.equal(dialog.querySelectorAll('img').length,0);
  f.api.open();assert.equal(f.body.querySelectorAll('dialog').length,1);
  dialog.querySelector('.ap-close').trigger('click');assert.equal(f.api.isOpen(),false);assert.equal(f.doc.activeElement,f.button);
});
test('link do projektu z gry usuwa tylko własny parametr, zachowuje stan, inne parametry i hash',()=>{
  const f=fixture('https://example.org/plots/?lat=52.1&o-projekcie=1&lon=19.2#test');
  assert.equal(f.api.isOpen(),true);assert.equal(f.history.length,1);assert.equal(f.history[0].url,'https://example.org/plots/?lat=52.1&lon=19.2#test');assert.equal(f.history[0].state.keep,'x');
  assert.equal(fixture('https://example.org/plots/?o-projekcie=0').api.isOpen(),false);
});
test('dialog wraca do wstępu i nie przechwytuje jego klawiatury; wcześniej zainicjalizowany inert nie blokuje otwarcia',()=>{
  const f=fixture();f.api.open();f.dialog().close();f.setIntro(true);f.dialog().inert=true;f.api.open();
  assert.equal(f.dialog().inert,false);assert.equal(f.dialog().open,true);
  let stopped=false;f.dialog().trigger('keydown',{key:'Escape',stopPropagation(){stopped=true;}});assert.equal(stopped,true);
  f.dialog().close();assert.equal(f.dialog().inert,true);
  f.setIntro(false);f.dialog().inert=false;f.api.open();assert.equal(f.dialog().open,true);
});
test('późno wstawiony slot wstępu: bez reklamy jest ukryty, po konfiguracji widać oznaczoną kartę, bez śledzenia',()=>{
  const f=fixture();const extra=f.doc.createElement('aside');extra.dataset.atlasSlot='story-gallery';f.body.append(extra);f.notify(extra);assert.equal(extra.hidden,true);
  f.api.config.banners.wstep={title:'Przykład',href:'https://example.com/',image:'img/partner.webp',description:'Sponsor'};f.api.refreshSlots();
  assert.equal(f.banner.hidden,false);assert.equal(f.banner.querySelector('img').src,'https://example.org/plots/img/partner.webp');assert.match(f.banner.textContent,/Reklama/);assert.equal(f.banner.querySelector('a').rel,'noopener noreferrer');assert.equal(extra.hidden,true);
  f.api.config.banners.wstep=null;f.api.refreshSlots();assert.equal(f.banner.hidden,true);assert.equal(f.banner.children.length,0);
});
