// Runs inside a real browser. Every skin, trail and aura is painted on every theme with real hazards on top, and measured.
// clash: share of the player's looks that could pass for the hazard colour. seen: how clearly the hazard stands out, 1 = as on an empty arena.
async(opt={})=>{
  const[{COSMETICS,COLLECTIONS,find,skinMantle,drawSkin,drawTrail,aura},{applyTheme,negative,negStyle},{WORLDS},H,H2,D]=await Promise.all(['cosmetics','themes','content','hazards','hazards2','draw'].map(m=>import(`/js/${m}.js`)));
  const N=300,cv=()=>{const e=document.createElement('canvas');e.width=e.height=N;return e.getContext('2d',{willReadFrequently:true})},a=cv(),px=()=>a.getImageData(0,0,N,N).data;
  const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)},LT=Float32Array.from({length:256},(_,i)=>lin(i)),cb=Math.cbrt;
  const lab=(r,g,b)=>{r=LT[r];g=LT[g];b=LT[b];const l=cb(.4122*r+.5363*g+.0815*b),m=cb(.2119*r+.6807*g+.1074*b),s=cb(.0883*r+.2817*g+.63*b);return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]};
  const dE=(A,i,B,j)=>{const p=lab(A[i],A[i+1],A[i+2]),q=lab(B[j],B[j+1],B[j+2]);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
  const themes=COSMETICS.theme.filter((t,i)=>opt.theme?t.id===opt.theme:i%(opt.parts||1)===(opt.part||0)),G=t=>({pal:(p=>opt.odd?negative(p):p)(applyTheme(t.id,WORLDS[0],false)),player:{x:400,y:400},t:2,mult:9,world:WORLDS[0],hazards:[]}),R={beat:.8,graze:.7,dash:.4,mult:.9,under:true,enter:0};
  const live={bullet:()=>new H.Bullet({x:436,y:380,vx:0,vy:0}),laser:()=>Object.assign(new H.Laser({x:445,y:400,ang:1.3,w:20}),{t:1.1}),wall:()=>{const w=new H.Wall({side:0,gaps:[[700,60]],v:200});w.t=w.warn+2.15;return w},missile:()=>{const m=new H.Homing({x:370,y:440,ang:.6});m.t=m.warn+.5;return m},blast:()=>{const b=new H.Blast({x:430,y:430,r:46});b.t=b.warn+.1;return b}};
  const warn={laser:()=>Object.assign(new H.Laser({x:445,y:400,ang:1.3,w:26}),{t:.6}),blast:()=>{const b=new H.Blast({x:430,y:430,r:60});b.t=b.warn*.6;return b}};
  const at=f=>{a.setTransform(1,0,0,1,N/2-400,N/2-400);f();a.setTransform(1,0,0,1,0,0)},bad=[];let n=0,worst=1,clashTop=0;
  for(const fx of opt.fx||[2]){D.setFx(fx);for(const th of themes){D.setStyle(opt.odd?{...th,...negStyle(th)}:th);const g=G(th),bg=()=>{a.globalAlpha=1;a.globalCompositeOperation='source-over';a.fillStyle=g.pal.bg2;a.fillRect(0,0,N,N)};
    const haz={...Object.fromEntries(Object.entries(live).map(([k,f])=>[k,[f,1]])),...Object.fromEntries(Object.entries(warn).map(([k,f])=>[k+' warning',[f,0]]))},ref={};bg();const B0=px().slice();
    for(const k in haz){bg();at(()=>haz[k][0]().draw(a,g));const P=px(),m=[];let s=0;for(let i=0;i<P.length;i+=12){const d=dE(P,i,B0,i);if(d>.12){m.push(i);s+=d}}ref[k]=[m,s]}
    const hz=[1,3,5].map(i=>parseInt(g.pal.hz.slice(i,i+2),16)),HZ=lab(...hz);
    const looks=[...COSMETICS.skin.map(s=>['skin',s.id,()=>{skinMantle(a,s.id,400,400,'#ffe14d',2.3,.4,R);drawSkin(a,s.id,400,400,'#ffe14d',2.3,.4,1,R)}]),...COSMETICS.trail.map(s=>['trail',s.id,()=>drawTrail(a,s.id,q=>[400+q*130,400+Math.sin(q*5)*50],'#ffe14d',2.3,x=>{},R)]),...COLLECTIONS.map(s=>['aura',s.id,()=>aura(a,400,400,s.id,'#ffe14d',2.3,R)])].filter(l=>!opt.id||l[1]===opt.id);
    for(const[kind,id,f]of looks){const paint=()=>{bg();at(()=>opt.raw?f():D.guarded(a,g.pal.hz,f))};paint();const I=a.getImageData(0,0,N,N),A=I.data;let area=0,hit=0;
      for(let i=0;i<A.length;i+=12){if(dE(A,i,B0,i)<.08)continue;area++;const q=lab(A[i],A[i+1],A[i+2]);if(Math.hypot(q[0]-HZ[0],q[1]-HZ[1],q[2]-HZ[2])<.13)hit++}
      n++;const clash=area>60?hit/area:0;clashTop=Math.max(clashTop,clash);const low=[];
      for(const k in haz){a.putImageData(I,0,0);a.globalAlpha=1;at(()=>haz[k][0]().draw(a,g));const P=px(),[m,s]=ref[k];let v=0;for(const i of m)v+=dE(P,i,A,i);const seen=v/s,need=haz[k][1]?.42:.38;if(seen<worst)worst=seen;if(seen<need)low.push(k+' '+seen.toFixed(2))}
      if(clash>.32||low.length)bad.push([fx,th.id,kind,id,'clash '+clash.toFixed(2),...low].join(' '))}
  }}
  D.setFx(2);return{n,worst:+worst.toFixed(2),clash:+clashTop.toFixed(2),bad};
}
