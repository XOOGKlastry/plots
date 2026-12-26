// node reklama/nagraj.js film <wstep|tysiac-lat|zabory> <pion|poziom|post>   → <folder>/gotowe/<folder>-<format>.mp4
// node reklama/nagraj.js klatki <folder> <format> <gdzie> <s> [<s>…]          → pojedyncze klatki PNG
// Wymaga playwright i ffmpeg.
const {chromium}=require("playwright"),{spawn}=require("child_process"),http=require("http"),fs=require("fs"),path=require("path");
const R=path.resolve(__dirname,".."),W={pion:[1080,1920],poziom:[1920,1080],post:[1080,1350]},FPS=30;
const T={".html":"text/html",".js":"text/javascript",".svg":"image/svg+xml",".webp":"image/webp",".woff":"font/woff"};
const [tryb,film,fmt,...reszta]=process.argv.slice(2),dpr=film==="zabory"?1:2;
(async()=>{
 const srv=http.createServer((q,a)=>{const p=path.join(R,decodeURIComponent(new URL(q.url,"http://x").pathname));if(!p.startsWith(R+path.sep)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){a.writeHead(404);return a.end()}a.writeHead(200,{"content-type":T[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(a)});
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const b=await chromium.launch(),[w,h]=W[fmt];
 const strona=async()=>{const p=await b.newPage({viewport:{width:w/dpr,height:h/dpr},deviceScaleFactor:dpr});p.on("pageerror",e=>{console.error(e.stack||e.message);process.exitCode=1});await p.goto(`http://127.0.0.1:${srv.address().port}/reklama/${film}/film.html?format=${fmt}`);await p.evaluate(()=>gotowe);return p};
 if(tryb==="klatki"){const p=await strona(),dir=reszta.shift();for(const t of reszta){await p.evaluate(t=>klatka(t),+t);await p.screenshot({path:path.join(dir,`${film}-${fmt}-${t}.png`)})}}
 else{
  const ile=3,ps=await Promise.all(Array.from({length:ile},strona)),n=await ps[0].evaluate(()=>CZAS)*FPS,wyj=path.join(__dirname,film,"gotowe",`${film}-${fmt}.mp4`);
  // Cicha ścieżka dźwiękowa: część serwisów gorzej przyjmuje pliki bez dźwięku.
  const ff=spawn("ffmpeg",["-v","error","-y","-f","image2pipe","-c:v","mjpeg","-r",FPS,"-i","-","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-shortest","-vf","scale=out_color_matrix=bt709:out_range=tv","-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:a","aac","-movflags","+faststart",wyj],{stdio:["pipe","inherit","inherit"]});
  for(let i=0;i<n;i+=ile){const k=await Promise.all(ps.map(async(p,j)=>{if(i+j>=n)return;await p.evaluate(t=>klatka(t),(i+j)/FPS);return p.screenshot({type:"jpeg",quality:95})}));for(const x of k)if(x&&!ff.stdin.write(x))await new Promise(r=>ff.stdin.once("drain",r))}
  ff.stdin.end();const kod=await new Promise(r=>ff.on("close",r));if(kod)process.exitCode=kod;console.log(wyj);
 }
 await b.close();srv.close();
})();
