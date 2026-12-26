// node reklama/zabory/nagraj.js film pion|poziom|post   → gotowe/zabory-<format>.mp4
// node reklama/zabory/nagraj.js klatki <format> <folder> <s> [<s>…] → pojedyncze klatki PNG
// Wymaga playwright i ffmpeg.
const {chromium}=require("playwright"),{spawn}=require("child_process"),http=require("http"),fs=require("fs"),path=require("path");
const R=path.resolve(__dirname,"../.."),W={pion:[1080,1920],poziom:[1920,1080],post:[1080,1350]},FPS=30;
const T={".html":"text/html",".svg":"image/svg+xml",".webp":"image/webp",".woff":"font/woff"};
const [tryb,fmt,...reszta]=process.argv.slice(2);
(async()=>{
 const srv=http.createServer((q,a)=>{const p=path.join(R,decodeURIComponent(new URL(q.url,"http://x").pathname));if(!p.startsWith(R+path.sep)||!fs.existsSync(p)){a.writeHead(404);return a.end()}a.writeHead(200,{"content-type":T[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(a)});
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const b=await chromium.launch(),[w,h]=W[fmt];
 const strona=async()=>{const p=await b.newPage({viewport:{width:w,height:h}});await p.goto(`http://127.0.0.1:${srv.address().port}/reklama/zabory/film.html?format=${fmt}`);await p.evaluate(()=>gotowe);return p};
 if(tryb==="klatki"){const p=await strona(),dir=reszta.shift();for(const t of reszta){await p.evaluate(t=>klatka(t),+t);await p.screenshot({path:path.join(dir,`${fmt}-${t}.png`)})}}
 else{
  const ile=3,ps=await Promise.all(Array.from({length:ile},strona)),n=await ps[0].evaluate(()=>CZAS)*FPS,wyj=path.join(__dirname,"gotowe",`zabory-${fmt}.mp4`);
  // Cicha ścieżka dźwiękowa: część serwisów gorzej przyjmuje pliki bez dźwięku.
  const ff=spawn("ffmpeg",["-v","error","-y","-f","image2pipe","-c:v","mjpeg","-r",FPS,"-i","-","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-shortest","-vf","scale=out_color_matrix=bt709:out_range=tv","-c:v","libx264","-preset","veryfast","-crf","19","-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:a","aac","-movflags","+faststart",wyj],{stdio:["pipe","inherit","inherit"]});
  for(let i=0;i<n;i+=ile){const k=await Promise.all(ps.map(async(p,j)=>{if(i+j>=n)return;await p.evaluate(t=>klatka(t),(i+j)/FPS);return p.screenshot({type:"jpeg",quality:95})}));for(const x of k)if(x&&!ff.stdin.write(x))await new Promise(r=>ff.stdin.once("drain",r))}
  ff.stdin.end();const kod=await new Promise(r=>ff.on("close",r));if(kod)process.exitCode=kod;console.log(wyj);
 }
 await b.close();srv.close();
})();
