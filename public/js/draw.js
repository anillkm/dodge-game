// Cheap neon drawing helpers. Glow comes from cached sprites and layered strokes, never shadowBlur.
const cache=new Map();
// Theme-wide drawing style. core = bright centre of live hazards; light = pale background, so glows blend normally.
// fx = effects setting: 2 full, 1 simple, 0 minimal. ink = the dark (or, on paper, pale) line around everything that can hurt.
export const style={core:'#ffffff',light:false,fx:2,ink:'#07040f',guard:null};
export const setFx=n=>{style.fx=n===0||n===1?n:2;style.calm=style.fx===0};
export function setStyle(o){style.core=o.core||'#ffffff';style.light=!!o.light;style.ink=o.light?'#ffffff':'#07040f';cache.clear()}
export const TAU=Math.PI*2;
export function rgba(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`}
export function mix(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);const c=s=>Math.round((x>>s&255)*(1-t)+(y>>s&255)*t);return'#'+((1<<24)|(c(16)<<16)|(c(8)<<8)|c(0)).toString(16).slice(1)}
// ---------- keeping the player's looks apart from danger ----------
// While the player is painted, any strong colour too close to the hazard colour moves along the wheel, away from it.
const rgbOf=v=>{let m;if(v[0]==='#'){const h=v.length<6?[...v.slice(1)].map(x=>x+x).join(''):v.slice(1);return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length>6?parseInt(h.slice(6,8),16)/255:1]}
  if(m=v.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/))return[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]];
  if(m=v.match(/^hsla?\(\s*(-?[\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%(?:[ ,/]+([\d.]+))?/)){const h=+m[1],s=m[2]/100,l=m[3]/100,f=n=>{const k=((n+h/30)%12+12)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4),m[4]===undefined?1:+m[4]]}return null};
const hsv=(r,g,b)=>{const x=Math.max(r,g,b),d=x-Math.min(r,g,b);return[d?((x===r?(g-b)/d:x===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:0,x?d/x:0,x/255]};
const lin=v=>(v/=255)<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),cb=Math.cbrt;
// Hue and strength as the eye sees them (OKLab), so equal steps look equal.
const ok=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);const l=cb(.4122*r+.5363*g+.0815*b),m=cb(.2119*r+.6807*g+.1074*b),s=cb(.0883*r+.2817*g+.63*b),A=1.978*l-2.4286*m+.4506*s,B=.0259*l+.7828*m-.8087*s;return[.2105*l+.7936*m-.0041*s,A,B]},seen=(r,g,b)=>{const[,A,B]=ok(r,g,b);return[Math.atan2(B,A)*180/Math.PI,Math.hypot(A,B)]};
// Whites and pastels on themes with pale hazards: a shade darker until they differ.
const shade=(q,v,hz)=>{const z=ok(...rgbOf(hz)),gap=o=>{const p=ok(...o);return Math.hypot(p[0]-z[0],p[1]-z[1],p[2]-z[2])};let o=q.slice(0,3);if(gap(o)>=.2)return v;for(let k=.92;k>.4;k-=.06){o=q.slice(0,3).map(x=>Math.round(x*k));if(gap(o)>=.25)break}return out(o,q[3])};
const turn=(a,b)=>((a-b+540)%360)-180,NEAR=30;
export function away(v,hz){
  const q=typeof v==='string'&&rgbOf(v);if(!q)return v;const[Z,ZC]=seen(...rgbOf(hz)),[h0,C]=seen(q[0],q[1],q[2]),d=turn(h0,Z);if(C<.1||ZC<.05||Math.abs(d)>=NEAR)return shade(q,v,hz);
  const[h,s,b]=hsv(q[0],q[1],q[2]),side=d<0?-1:1,goal=NEAR+12+Math.abs(d)*.3;
  for(let k=6;k<150;k+=6){const n=((h+side*k)%360+360)%360,f=i=>{i=(i+n/60)%6;return Math.round(255*(b-b*s*Math.max(0,Math.min(i,4-i,1))))},o=[f(5),f(3),f(1)];if(turn(seen(...o)[0],Z)*side>=goal)return shade([...o,q[3]],out(o,q[3]),hz)}return v}
const out=(o,a)=>a===1?'#'+o.map(x=>Math.round(x).toString(16).padStart(2,'0')).join(''):`rgba(${o},${a})`;
const guards=new Map();
const guardFor=hz=>{let g=guards.get(hz);if(g)return g;const m=new Map();g=v=>{if(typeof v!=='string')return v;let r=m.get(v);if(r===undefined){if(m.size>3000)m.clear();m.set(v,r=away(v,hz))}return r};guards.set(hz,g);return g};
// Lets one canvas shift colours and scale opacity for a while, without the paint code knowing.
export function prepare(c){if(c.soft)return c;c.soft=1;let p=Object.getPrototypeOf(c);const own=k=>Object.getOwnPropertyDescriptor(p,k);if(!own('fillStyle'))return c;
  for(const k of['fillStyle','strokeStyle']){const o=own(k);Object.defineProperty(c,k,{configurable:true,get(){return o.get.call(this)},set(v){o.set.call(this,style.guard?style.guard(v):v)}})}
  const o=own('globalAlpha');Object.defineProperty(c,'globalAlpha',{configurable:true,get(){return o.get.call(this)/this.soft},set(v){o.set.call(this,Math.min(1,v)*this.soft)}});return c}
export function soft(c,m,f){prepare(c);const was=c.soft;c.save();const a=c.globalAlpha;c.soft=was*m;c.globalAlpha=a;try{f()}finally{c.soft=was;c.restore()}}
export function guarded(c,hz,f){prepare(c);const was=style.guard;style.guard=guardFor(hz);try{f()}finally{style.guard=was}}
// Strokes the current path with a contrasting line underneath, so warnings show on top of any skin.
export function edge(c,w=3){const s=c.strokeStyle,l=c.lineWidth,a=c.globalAlpha;c.strokeStyle=style.ink;c.lineWidth=l+w;c.globalAlpha=a*.5;c.stroke();c.strokeStyle=s;c.lineWidth=l;c.globalAlpha=a;c.stroke()}
export function glowSprite(color){
  let s=cache.get(color);if(s)return s;
  s=document.createElement('canvas');s.width=s.height=128;const c=s.getContext('2d');
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,rgba(color,.85));g.addColorStop(.25,rgba(color,.38));g.addColorStop(.6,rgba(color,.1));g.addColorStop(1,rgba(color,0));
  c.fillStyle=g;c.fillRect(0,0,128,128);cache.set(color,s);return s;
}
export function glow(c,x,y,r,color,a=1){
  if(style.guard){color=style.guard(color);if(color[0]!=='#')color='#'+rgbOf(color).slice(0,3).map(q=>Math.round(q).toString(16).padStart(2,'0')).join('')}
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
  c.fillStyle=style.ink;path(r+2.6);c.fill();c.fillStyle=color;path(r);c.fill();c.fillStyle=style.core;path(r*.56);c.fill();
  cache.set(k,s);return s;
}
export function neonLine(c,x1,y1,x2,y2,w,color,a=1){
  const ga=c.globalAlpha;c.lineCap='round';
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
  c.strokeStyle=color;c.globalAlpha=ga*a*.13;c.lineWidth=w*2.8;c.stroke();
  c.globalAlpha=ga*a*.3;c.lineWidth=w*1.7;c.stroke();
  c.globalAlpha=ga*a*.8;c.strokeStyle=style.ink;c.lineWidth=w+5;c.stroke();c.strokeStyle=color;c.globalAlpha=ga*a;c.lineWidth=w;c.stroke();
  c.strokeStyle=style.core;c.globalAlpha=ga*a*.92;c.lineWidth=w*.45;c.stroke();c.globalAlpha=ga;
}
export function neonRect(c,x,y,w,h,color,a=1){
  const ga=c.globalAlpha;c.fillStyle=color;c.globalAlpha=ga*a*.16;c.fillRect(x-9,y-9,w+18,h+18);
  c.globalAlpha=ga*a*.8;c.fillStyle=style.ink;c.fillRect(x-3,y-3,w+6,h+6);c.fillStyle=color;c.globalAlpha=ga*a;c.fillRect(x,y,w,h);c.fillStyle=style.core;c.globalAlpha=ga*a*.85;
  const p=Math.min(w,h)*.27;c.fillRect(x+p,y+p,w-p*2,h-p*2);c.globalAlpha=ga;
}
