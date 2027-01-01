// Aktualizacja metryki redakcyjnej: npm run stories:dates po edycji opowieści.
// Historia Git (nie data pobrania ani rok przedstawianego wydarzenia).
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { execFileSync } = require('node:child_process'), { createHash } = require('node:crypto');
const root = path.join(__dirname, '..'), docs = path.join(root, 'docs');
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:64*1024*1024});
const defs = /^opowiesci-(?!(?:bryly|czas|symulacje|punkty|podklady|miejsca|daty|kamera|kadr|okolica|udostepnij)\.js$)[a-z0-9-]+\.js$/;
const hash = a => createHash('sha256').update(a).digest('hex');
const serialize = v => JSON.stringify(v, (_, x) => typeof x === 'function' ? x.toString() : x);
function catalogue(read, names) {
  const window = {PLOTS:{map:{},esc:String},MIEJSCA:{K:{}}};
  const context = vm.createContext({window,document:{createElement:()=>({}),head:{append(){}}}});
  for (const f of names.filter(n=>defs.test(n)&&n!=='opowiesci.js')) vm.runInContext(read(f), context, {filename:f,timeout:3000});
  const main=read('opowiesci.js'), end=main.indexOf('/* ---------- dane ---------- */');
  if(end<0) throw Error('Brak granicy definicji opowieści');
  vm.runInContext(main.slice(0,end)+'window.__stories = STORIES; })();',context,{filename:'opowiesci.js',timeout:3000});
  return Array.from(window.__stories);
}
function revision(story, read, blob) {
  // Three comparison frames in "dzieje" use the runtime calendar year.
  // Normalise only those explicitly contemporary frames to the year used
  // when the original fingerprint was generated; New Year is not an edit.
  const currentFrames=new Set(["Granica dzisiejsza","I dla porównania Polska dzisiejsza","A dziś Wrocław, Szczecin i Olsztyn"]);
  const serialized=JSON.stringify(story,(_,x)=>typeof x==='function'?x.toString():
    story.id==="dzieje"&&Array.isArray(x)&&Number.isInteger(x[0])&&currentFrames.has(x[1])?[2026,...x.slice(1)]:x), keys=new Set();
  for(const step of story.steps||[]) {
    if(step.k?.f) keys.add(step.k.f);
    if(step.k?.f2?.[0]) keys.add(step.k.f2[0]);
    for(const m of serialize(step).matchAll(/\bfo\(\\?"([^"\\]+)\\?"/g)) keys.add(m[1]);
  }
  const photos={};
  if(keys.size) for(const name of ['kolejne','trzecie']) {
    const data=JSON.parse(read('data/opowiesci/'+name+'.json')||'{}');
    for(const key of keys) if(data.foto?.[key]) photos[key]=data.foto[key];
  }
  const dataFiles=[...new Set([...serialized.matchAll(/data\/opowiesci\/[\w-]+\.json/g)].map(m=>m[0]))].sort();
  return hash(serialize([serialized,photos,blob('data/opowiesci/gal/'+story.id+'.json')||'',blob('img/opowiesci/'+story.id+'.webp')||'',dataFiles.map(f=>[f,blob(f)||''])]));
}
const fileCache=new Map();
function historic(commit) {
  const files=new Map(git('ls-tree','-r','--full-tree',commit,'docs').split('\n').flatMap(l=>{
    const m=l.match(/^\d+ blob ([a-f0-9]+)\tdocs\/(.+)$/);return m?[[m[2],m[1]]]:[];
  }));
  const read=f=>{const sha=files.get(f);if(!sha)return '';if(!fileCache.has(sha))fileCache.set(sha,git('cat-file','blob',sha));return fileCache.get(sha);};
  if(!files.has('opowiesci.js'))return new Map();
  return new Map(catalogue(read,[...files.keys()]).map(s=>[s.id,revision(s,read,f=>files.get(f))]));
}
function worktree() {
  const read=f=>fs.existsSync(path.join(docs,f))?fs.readFileSync(path.join(docs,f),'utf8'):'';
  const blob=f=>{if(!fs.existsSync(path.join(docs,f)))return '';let b=fs.readFileSync(path.join(docs,f));/* końce wierszy Windows w kopii roboczej to nie zmiana treści */if(f.endsWith('.json')&&b.includes(13))b=Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n'));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
  return new Map(catalogue(read,fs.readdirSync(docs)).map(s=>[s.id,revision(s,read,blob)]));
}
function generate() {
  const current=worktree(), remaining=new Set(current.keys()), dates={}, history=git('log','--format=%H %cI','--','docs/opowiesci*.js','docs/data/opowiesci','docs/img/opowiesci').trim().split('\n').filter(Boolean).map(l=>l.split(' '));
  // Compare the actual assembled individual story to its previous committed content.
  // Local edits receive today's date only for the stories that differ.
  const output=path.join(docs,'opowiesci-daty.js');
  if(fs.existsSync(output)){
    const w={};vm.runInNewContext(fs.readFileSync(output,'utf8'),{window:w},{timeout:2000});
    for(const id of remaining){const old=w.OPOWIESCI_DATY?.[id];if(old?.fingerprint===current.get(id)&&Number.isFinite(Date.parse(old.updated))){dates[id]=old.updated;remaining.delete(id);}}
  }
  let previous=current, boundary=new Date().toISOString();
  // Any unresolved ID has either changed or never been indexed; compute its
  // revision date using available history. Do not assign a date on mere rebuild.

  for(const [commit,date] of history) {
    if(!remaining.size)break;
    let snapshot;
    try{snapshot=historic(commit);}catch(e){console.warn(commit.slice(0,7),e.message);continue;}
    for(const id of remaining) if(snapshot.get(id)!==previous.get(id)) {
      dates[id]=boundary;remaining.delete(id);
    }
    previous=snapshot;boundary=date;
  }
  if(remaining.size&&git('rev-parse','--is-shallow-repository').trim()==='true')
    throw Error('Historia opowieści niepełna: git fetch --unshallow, potem ponów.');
  for(const id of remaining) dates[id]=boundary;
  const data=Object.fromEntries([...current].sort(([a],[b])=>a.localeCompare(b)).map(([id,fingerprint])=>[id,{updated:dates[id],fingerprint}]));
  fs.writeFileSync(output,'/* Wygenerowane przez npm run stories:dates. Zmiany treści / ilustracji opowieści. */\nwindow.OPOWIESCI_DATY = '+'{\n'+Object.entries(data).map(([id,v])=>'  '+JSON.stringify(id)+': '+JSON.stringify(v)).join(',\n')+'\n};\n');
  // Tytuły dla strony z opiniami (opinie.html): bez wczytywania całej kolekcji.
  const czytaj=f=>fs.existsSync(path.join(docs,f))?fs.readFileSync(path.join(docs,f),'utf8'):'';
  fs.writeFileSync(path.join(docs,'data/opowiesci-tytuly.json'),JSON.stringify(Object.fromEntries(catalogue(czytaj,fs.readdirSync(docs)).map(s=>[s.id,s.title]).sort(([x],[y])=>x.localeCompare(y))))+'\n');
  console.log(Object.keys(data).length+' opowieści i tematów, '+Object.keys(dates).length+' dat');
}
if(require.main===module)generate();
module.exports={catalogue,revision,worktree};
