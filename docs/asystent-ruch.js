/* Gest przeciągnięcia i wyrzucenia kulki. Model jest niezależny od DOM. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.AsystentRuch=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function drop(start,end,target,elapsed){
   const dx=end.x-start.x,dy=end.y-start.y,d=Math.hypot(dx,dy),near=target&&Math.hypot(end.x-target.x,end.y-target.y)<66;
   return d>=8&&(near||d>=58||d>=24&&d/Math.max(1,elapsed)>.55);
 }
 function route(from,target,velocity,viewport){
   const vx=velocity?.x||0,vy=velocity?.y||0,side=Math.abs(vx)>Math.abs(vy);
   const exit=side?{x:vx<0?-65:viewport.w+65,y:clamp(from.y+vy*.14,0,viewport.h)}:{x:clamp(from.x+vx*.14,0,viewport.w),y:vy<0?-65:viewport.h+65};
   if(!velocity||Math.hypot(vx,vy)<.01){exit.x=viewport.w+65;exit.y=from.y;}
   const corner={x:clamp(target.x+36,26,viewport.w-26),y:clamp(target.y-42,26,viewport.h-26)};
   return {exit,corner,target};
 }
 return {center,drop,route,clamp};
});
