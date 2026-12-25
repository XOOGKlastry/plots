/* Kadr modeli 3D: rzeczywisty zarys i droga przemieszczania, bez zmiany geometrii. */
(function(root){
  "use strict";
  const valid=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
  const merc=y=>Math.asinh(Math.tan(Math.max(-85,Math.min(85,y))*Math.PI/180))/(2*Math.PI);
  const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
  function bounds(points) {
    const p=points.filter(valid); if(!p.length)return null;
    return [[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1]))],[Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]];
  }
  function movingBuilding(s) {
    if(s.typ!=="przesuw"||!s.obrys?.length||!s.obrys.every(valid))return null;
    const [ox,oy]=s.os||s.obrys[0],ky=111200,kx=111320*Math.cos(oy*Math.PI/180),p=[];
    if(!kx)return null;
    // Sample the complete sweep, not just the two endpoints (rotating palace).
    const n=Math.max(16,Math.ceil(Math.abs(s.kat||0)/2));
    for(let i=0;i<=n;i++){
      const e=i/n,a=-(s.kat||0)*Math.PI/180*(1-e),C=Math.cos(a),S=Math.sin(a);
      for(const [x,y] of s.obrys){
        const X=(x-ox)*kx,Y=(y-oy)*ky;
        p.push([ox+(X*C-Y*S+(s.dx||0)*(1-e))/kx,oy+(X*S+Y*C+(s.dy||0)*(1-e))/ky]);
      }
    }
    const b=bounds(p),cx=(b[0][0]+b[1][0])/2,cy=(b[0][1]+b[1][1])/2;
    // Around 15% breathing room plus the equivalent of roof height.
    const dx=Math.max((b[1][0]-b[0][0])*.65, (s.h||14)*.9/kx, 12/kx);
    const dy=Math.max((b[1][1]-b[0][1])*.65, (s.h||14)*.9/ky, 12/ky);
    return [[cx-dx,cy-dy],[cx+dx,cy+dy]];
  }
  function pose(b,z,p,w,width,height,close=false) {
    if(!b||!valid(b[0])||!valid(b[1])||!Number.isFinite(width)||!Number.isFinite(height))return null;
    const left=w.left||0,right=w.right||0,top=w.top||0,bottom=w.bottom||0;
    const sx=Math.max(80,width-left-right),sy=Math.max(65,height-top-bottom);
    const x=Math.abs(b[1][0]-b[0][0])/360,y=Math.abs(merc(b[1][1])-merc(b[0][1]));
    const bearing=-14,a=Math.abs(bearing)*Math.PI/180,cp=Math.cos(p*Math.PI/180);
    const rw=Math.max(1e-8,Math.cos(a)*x+Math.sin(a)*y),rh=Math.max(1e-8,(Math.sin(a)*x+Math.cos(a)*y)*cp);
    const fit=Math.min(Math.log2(sx*.90/512/rw),Math.log2(sy*.88/512/rh));
    const zoom=limit(Math.min(z+ (close?1.15:0),fit+(close?1.0:0)),1,20);
    return {center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom,pitch:p,bearing,offset:[(left-right)/2,(top-bottom)/2]};
  }
  const api={movingBuilding,pose};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.OPOWIESCI_KAMERA=api;
})(typeof window==="object"?window:globalThis);
