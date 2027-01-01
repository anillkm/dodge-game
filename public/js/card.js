// The picture of a finished run, drawn on this device. Nothing here is uploaded.
import * as D from './draw.js';import {backdrop} from './backdrop.js';import {drawSkin,drawTrail,find} from './cosmetics.js';import {themeOf} from './themes.js';import {T,fmtNow,lang} from './lang.js';import {SITE} from './config.js';import {MODES,DIFFS} from './content.js';
export const W=1080,H=1350;const M=76,F='Display,sans-serif',X='Text,sans-serif',PLAIN=['daily','event','rival'];
// g: the finished game. o: {run,mode,diff,eq,time,best,name}
export async function card(cv,g,o){
  cv.width=W;cv.height=H;const c=D.prepare(cv.getContext('2d')),u=(g.pal.theme||themeOf(o.eq.theme)).ui,t=12.4,col=find('color',o.eq.color).hex,r=D.rgba;
  try{await Promise.all([document.fonts.load('900 italic 60px Display','Aş'),document.fonts.load('700 40px Text','Aş')])}catch(e){}
  c.fillStyle=g.pal.bg;c.fillRect(0,0,W,H);c.save();c.translate((W-H)/2,0);c.scale(H/800,H/800);backdrop(c,g,t,.3);c.restore();c.globalAlpha=1;
  const s=c.createLinearGradient(0,0,0,H);for(const[a,b]of[[0,.72],[.16,.05],[.42,.05],[.6,.86],[1,.97]])s.addColorStop(a,r(u.ink,b));c.fillStyle=s;c.fillRect(0,0,W,H);
  // the way the player took, and the Echo that follows on it
  const way=q=>{const a=q*1.9;return[620-q*520+Math.sin(a*2.2)*26,370+Math.sin(a*2.6)*92,-.15]},z=2.6,dots=(a,b)=>{c.beginPath();for(let q=a;q<=b;q+=.02){const p=way(q);c.lineTo(p[0],p[1])}c.stroke()};
  c.save();c.strokeStyle=u.echo;c.globalAlpha=.55;c.lineWidth=5;c.lineCap='round';c.setLineDash([2,18]);dots(.3,.885);dots(1.02,1.3);c.setLineDash([]);const e=way(.95);c.globalAlpha=.9;c.lineWidth=7;c.beginPath();c.arc(e[0],e[1],30,0,7);c.stroke();c.globalAlpha=.28;c.fillStyle=u.echo;c.fill();c.restore();
  c.save();c.scale(z,z);const h=q=>{const p=way(q*.5);return[p[0]/z,p[1]/z,p[2]]},p=h(0);drawTrail(c,o.eq.trail,h,col,t,()=>{},undefined);drawSkin(c,o.eq.skin,p[0],p[1],col,t,0,1.5);c.restore();c.globalAlpha=1;
  c.strokeStyle=u.text;c.globalAlpha=.8;c.lineWidth=7;const B=34,L=54;for(const[x,y,a,b]of[[B,B,1,1],[W-B,B,-1,1],[B,H-B,1,-1],[W-B,H-B,-1,-1]]){c.beginPath();c.moveTo(x+a*L,y);c.lineTo(x,y);c.lineTo(x,y+b*L);c.stroke()}c.globalAlpha=1;
  const text=(s,x,y,f,fill,al='left')=>{c.font=f;c.fillStyle=fill;c.textAlign=al;c.textBaseline='alphabetic';c.fillText(s,x,y);return c.measureText(s).width},big=n=>`900 italic ${n}px ${F}`,fit=(s,px,f)=>{for(;px>24;px-=4){c.font=f(px);if(c.measureText(s).width<=W-2*M)break}return f(px)};
  text('ECHOSKIM',M,132,big(62),u.text);
  if(o.best){const s=T('New best');c.font=`700 34px ${X}`;const w=c.measureText(s).width+56,x=W-M-w,y=82;c.fillStyle=u.sun;c.beginPath();c.moveTo(x+14,y);c.lineTo(x+w,y);c.lineTo(x+w-14,y+60);c.lineTo(x,y+60);c.fill();text(s,x+28,y+42,`700 34px ${X}`,u.on)}
  let y=o.name?772:790;if(o.name){text(o.name,M,y,fit(o.name,54,n=>`800 ${n}px ${X}`),u.text);y+=14}
  const S=fmtNow(o.run.score),f=fit(S,236,big);y+=parseInt(f.slice(11))*.78;text(S,M+6,y,f,u.sun);
  const m=T(MODES.find(m=>m.id===o.mode).name),l=PLAIN.includes(o.mode)?m:m+'  ·  '+T(DIFFS.find(d=>d.id===o.diff).name);y+=76;text(l,M,y,fit(l,56,big),u.text);
  y+=96;let x=M;for(const[v,n]of[[T(o.time),'Survived'],[String(o.run.wave),'Wave'],['x'+(lang()==='tr'?String(o.run.maxMult).replace('.',','):o.run.maxMult),'Best multiplier']]){const a=text(v,x,y,big(46),u.text),b=text(T(n),x,y+44,`500 32px ${X}`,u.dim);x+=Math.max(a,b)+58}
  text(T('Can you beat it?'),M,H-78,`700 38px ${X}`,u.text);text(new URL(SITE).host,W-M,H-78,`700 34px ${X}`,u.dim,'right');
  return new Promise(ok=>cv.toBlob(ok,'image/png'))}
