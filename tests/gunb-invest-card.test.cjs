const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('Kliknięcie prawdziwej działki GUNB wyświetla wszystkie przypisane dokumenty bez danych osobowych',async()=>{
 const src=fs.readFileSync('docs/terrain.js','utf8'),start=src.indexOf('  let gunbCardSeq = 0;'),end=src.indexOf('  // Below the parcel zoom',start);
 assert.ok(start>0&&end>start);
 const meta=JSON.parse(fs.readFileSync('docs/data/gunb/tychy.json','utf8')),p=JSON.parse(fs.readFileSync('docs/data/gunb/'+meta.files[0],'utf8'))[0];
 const el={isConnected:true,innerHTML:''};let heading='';
 const feature={layer:{id:'terr-gunb-tychy'},properties:{pid:p[0]},geometry:{type:'Point',coordinates:p[1]}};
 const ctx={map:{getZoom:()=>16,getLayer:()=>true,getLayoutProperty:()=>undefined,queryRenderedFeatures:()=>[feature],project:()=>({x:1,y:1})},window:{matchMedia:()=>({matches:false}),Punkt:{gunbLocal:async(key)=>{assert.equal(key,"tychy");return {meta,parcels:[p]}}}},
 document:{getElementById:id=>id==='terr-gunb'?{checked:true}:el},app:{showInfo:s=>heading=s},GUNB_LOCAL_CITIES:[{key:'tychy',label:'Tychy'},{key:'katowice',label:'Katowice'}],gunbSource:c=>'terr-gunb-'+c.key,gunbArea:c=>'terr-gunb-'+c.key+'-area',fmt:n=>String(n),katName:k=>'Kategoria '+k,esc:s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]))};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);assert.equal(vm.runInContext('gunbClick({point:{x:1,y:1}})',ctx),true);
 await new Promise(r=>setImmediate(r));assert.match(heading,/Dokumenty budowlane na działce/);assert.ok(el.innerHTML.includes(p[0]));
 assert.equal((el.innerHTML.match(/<li>/g)||[]).length,p[3].length);assert.match(el.innerHTML,/wyszukiwarka\.gunb\.gov\.pl/);
 assert.ok(el.innerHTML.includes(encodeURIComponent(p[0])));assert.match(el.innerHTML,/nie granica robót/);assert.doesNotMatch(el.innerHTML,/inwestor|projektant|pesel/i);
 feature.layer.id='terr-gunb';feature.properties={pid:p[0],kat:'I',rok:2024};
 assert.equal(vm.runInContext('gunbClick({point:{x:1,y:1}})',ctx),true);assert.match(heading,/Dokument budowlany GUNB/);assert.match(heading,/2024/);
 assert.match(src,/function handleClick\(e\) \{\s*if \(gunbClick\(e\)\) return true;/);
});
