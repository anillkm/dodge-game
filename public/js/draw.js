// Cheap neon drawing helpers. Glow comes from cached sprites and layered strokes, never shadowBlur.
const cache=new Map();
// Theme-wide drawing style. core = bright centre of live hazards; light = pale background, so glows blend normally.
export const style={core:'#ffffff',light:false};
export function setStyle(o){style.core=o.core||'#ffffff';style.light=!!o.light;cache.clear()}
export const TAU=Math.PI*2;
export function rgba(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}
export function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);const c=s=>Math.round((x>>s&255)*(1-t)+(y>>s&255)*t);return'#'+((1<<24)|(c(16)<<16)|(c(8)<<8)|c(0)).toString(16).slice(1)}
export function glowSprite(color){
  let s=cache.get(color);if(s)return s;
  s=document.createElement('canvas');s.width=s.height=128;const c=s.getContext('2d');
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,rgba(color,.85));g.addColorStop(.25,rgba(color,.38));g.addColorStop(.6,rgba(color,.1));g.addColorStop(1,rgba(color,0));
  c.fillStyle=g;c.fillRect(0,0,128,128);cache.set(color,s);return s;
}
export function glow(c,x,y,r,color,a=1){
  const ga=c.globalAlpha,op=c.globalCompositeOperation;c.globalAlpha=ga*a*(style.light?.55:1);c.globalCompositeOperation=style.light?'source-over':'lighter';
  c.drawImage(glowSprite(color),x-r,y-r,r*2,r*2);c.globalAlpha=ga;c.globalCompositeOperation=op;
}
export function bulletSprite(color,r,shape){
  const k=color+'|'+r+'|'+shape;let s=cache.get(k);if(s)return s;
  const R=r*3.2,z=3;s=document.createElement('canvas');s.width=s.height=Math.ceil(R*2*z);s.R=R;
  const c=s.getContext('2d');c.scale(z,z);c.translate(R,R);
  const g=c.createRadialGradient(0,0,r*.6,0,0,R);g.addColorStop(0,rgba(color,.55));g.addColorStop(.45,rgba(color,.16));g.addColorStop(1,rgba(color,0));
  c.fillStyle=g;c.fillRect(-R,-R,R*2,R*2);
  const path=q=>{c.beginPath();if(shape==='shard'){c.moveTo(q*1.5,0);c.lineTo(0,q*.8);c.lineTo(-q*1.1,0);c.lineTo(0,-q*.8);c.closePath()}else c.arc(0,0,q,0,TAU)};
  c.fillStyle=color;path(r);c.fill();c.fillStyle=style.core;path(r*.56);c.fill();
  cache.set(k,s);return s;
}
export function neonLine(c,x1,y1,x2,y2,w,color,a=1){
  const ga=c.globalAlpha;c.lineCap='round';
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
  c.strokeStyle=color;c.globalAlpha=ga*a*.13;c.lineWidth=w*2.8;c.stroke();
  c.globalAlpha=ga*a*.3;c.lineWidth=w*1.7;c.stroke();
  c.globalAlpha=ga*a;c.lineWidth=w;c.stroke();
  c.strokeStyle=style.core;c.globalAlpha=ga*a*.92;c.lineWidth=w*.45;c.stroke();c.globalAlpha=ga;
}
export function neonRect(c,x,y,w,h,color,a=1){
  const ga=c.globalAlpha;c.fillStyle=color;c.globalAlpha=ga*a*.16;c.fillRect(x-9,y-9,w+18,h+18);
  c.globalAlpha=ga*a*.9;c.fillRect(x,y,w,h);c.fillStyle=style.core;c.globalAlpha=ga*a*.85;
  const p=Math.min(w,h)*.27;c.fillRect(x+p,y+p,w-p*2,h-p*2);c.globalAlpha=ga;
}
