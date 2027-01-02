// What a movement, a dash, a close pass and a hit look like. Drawing only: nothing here changes where anything is, and the server never needs it.
// Everything but the mark on what ended the run lies under the hazards. Full, Simple and Minimal (style.fx 2/1/0) get all, half and the bare shapes.
import {edge,style,TAU} from './draw.js';
import {T} from './lang.js';
const now=()=>performance.now()/1000,cl=(v,a,b)=>v<a?a:v>b?b:v,calm=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):{matches:false},amp=()=>calm.matches?0:[0,.5,1][style.fx],ease=f=>1-Math.pow(1-cl(f,0,1),3);
let F={};const of=g=>F.g===g?F:F={g,at:now(),k:0,v:0,x:1,y:0,n:g.dashN,dash:null,near:null,hit:null,dead:false};
// From the player toward the nearest point of a hazard: downhill on its distance. Works for shots, beams and walls alike.
function toward(g,h){const p=g.player,d=(x,y)=>{const v=h.dist(x,y);return Number.isFinite(v)?v:0},x=d(p.x-2,p.y)-d(p.x+2,p.y),y=d(p.x,p.y-2)-d(p.x,p.y+2);return x||y?Math.atan2(y,x):h.x!==undefined?Math.atan2(h.y-p.y,h.x-p.x):0}
const GR={CLOSE:[.34,2.5,.26],GREAT:[.6,3.5,.32],PERFECT:[.95,5,.42]}; // half the width of the arc, its line, how long it stays
export function near(g,name,h){const f=of(g),q=name.split(' ').pop(),s=GR[q];if(!s||!h)return;const t=now(),o=f.near;if(o&&t-o.t<.12&&o.s[1]>s[1])return;f.near={t,s,a:toward(g,h),echo:name!==q,top:q==='PERFECT'}} // a series of passes keeps one arc lit, it never blinks
export function hit(g,h,name){if(!h)return;const f=of(g);f.hit={t:now(),h,name,a:toward(g,h),x:g.player.x,y:g.player.y}}
// The body leans into its way: a little longer, a little thinner, and one soft swing when it stops. The white point stays exactly where it is.
function swing(g,f){const t=now(),p=g.player,v=Math.hypot(p.vx,p.vy);let dt=Math.min(.05,t-f.at);f.at=t;if(g.stop>0)return;if(v>30){const q=Math.min(1,dt*22);f.x+=(p.vx/v-f.x)*q;f.y+=(p.vy/v-f.y)*q}
  const goal=g.dashT>0?.3:Math.min(1,v/g.s.speed)*.09;for(;dt>0;dt-=.008){const d=Math.min(.008,dt);f.v+=((goal-f.k)*900-f.v*32)*d;f.k+=f.v*d}}
export function body(c,g,draw){figure(c,g,draw);if(g.pal.cb)mark(c,g)}
// Colorblind mode: a white ring in a dark one (the other way round on light themes). Yellow, orange and green look alike to some eyes, and no hazard wears this.
export const MARK={r:23,w:3.5};
function mark(c,g){const p=g.player,r=MARK.r*(g.has('big')?1.5:1);c.save();for(const[w,col]of[[MARK.w+5,style.light?'#ffffff':'#07040f'],[MARK.w,style.light?'#07040f':'#ffffff']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.stroke()}c.restore()}
function figure(c,g,draw){const f=of(g),p=g.player;swing(g,f);const k=f.k*amp();if(Math.abs(k)<.004){draw();return}const a=Math.atan2(f.y,f.x);c.save();c.translate(p.x,p.y);c.rotate(a);c.scale(1+k,1-k*.7);c.rotate(-a);c.translate(-p.x,-p.y);draw();c.restore()}
// Under the body: the way of the last dash, the shell while nothing can touch you, and the side a close pass came from.
export function under(c,g){
  const f=of(g),p=g.player,t=now(),m=amp();
  if(f.n!==g.dashN){f.n=g.dashN;const q=g.past(.01);f.dash={x:q[0],y:q[1],t,end:0};if(m)f.k=Math.max(f.k,.2)}
  const d=f.dash;if(d){const on=g.dashT>0;if(on||!d.end){d.X=p.x;d.Y=p.y}if(!on&&!d.end)d.end=t;const o=d.end?(t-d.end)/.24:0;
    if(o>=1||t-d.t>1)f.dash=null;else{const l=Math.hypot(d.X-d.x,d.Y-d.y);
      if(l>6){const nx=-(d.Y-d.y)/l,ny=(d.X-d.x)/l,w=9*(1-o*.6);c.fillStyle=g.cos.color;c.globalAlpha=(style.fx?.42:.24)*(1-o);c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.X+nx*w,d.Y+ny*w);c.lineTo(d.X-nx*w,d.Y-ny*w);c.closePath();c.fill();
        if(style.fx)for(const q of style.fx>1?[.25,.5,.75]:[.5]){c.globalAlpha=.4*q*(1-o);c.beginPath();c.arc(d.x+(d.X-d.x)*q,d.y+(d.Y-d.y)*q,5+5*q,0,TAU);c.fill()}}
      c.globalAlpha=.85*(1-o);c.strokeStyle=g.pal.safe;c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y,24-(m?10*ease(o):0),0,TAU);c.stroke()}c.globalAlpha=1}
  const n=f.near;if(n){const q=(t-n.t)/n.s[2];if(q>=1)f.near=null;else{const r=27+(m?5*ease(q)*m:0);c.save();c.globalAlpha=q<.45?1:1-(q-.45)/.55;c.lineCap='round';c.strokeStyle=n.echo?'#c9adff':n.top?style.light?'#3a1d5c':'#ffffff':g.pal.accent;c.lineWidth=n.s[1];c.beginPath();c.arc(p.x,p.y,r,n.a-n.s[0],n.a+n.s[0]);edge(c,3);if(n.top){c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,r+8,n.a-.5,n.a+.5);c.stroke()}c.restore()}}
  const h=f.hit;if(h&&g.state!=='dying'&&g.state!=='over'){const q=(t-h.t)/.6;if(q>=1)f.hit=null;else{c.save();c.globalAlpha=q<.5?1:2-q*2;c.translate(h.x,h.y);c.rotate(h.a);c.fillStyle=c.strokeStyle=style.light?'#3a1d5c':'#ffffff';c.beginPath();c.moveTo(17,0);c.lineTo(36,-9);c.lineTo(36,9);c.closePath();c.lineWidth=2;edge(c,4);c.fill();c.restore()}} // where the hit came from
}
// The run is over: everything steps back except what ended it, and that gets a ring and its name.
export function last(c,g){
  const f=of(g),h=f.hit;if(g.state!=='dying'||!h)return;f.dead=true;const k=ease(g.dieT/.5),S=800;c.save();c.globalAlpha=.5*k;c.fillStyle=g.pal.bg;c.fillRect(0,0,S,S);c.globalAlpha=1;if(h.h.draw)h.h.draw(c,g);
  const dot=h.h.x!==undefined&&Math.hypot(h.h.x-h.x,h.h.y-h.y)<90,x=dot?h.h.x:h.x+Math.cos(h.a)*8,y=dot?h.h.y:h.y+Math.sin(h.a)*8,r=dot?cl((h.h.r||9)+13,20,60):22,ink=style.light?'#3a1d5c':'#ffffff';
  c.globalAlpha=k;c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(x,y,r+(1-k)*22*amp(),0,TAU);edge(c,4);
  const s=T(h.name);c.font='700 17px Text, sans-serif';c.textAlign='center';const w=c.measureText(s).width+20,X=cl(x,w/2+70,S-w/2-70),Y=y<150?y+r+30:y-r-24;c.fillStyle=style.light?'rgba(255,255,255,.9)':'rgba(5,4,12,.85)';c.fillRect(X-w/2,Y-16,w,26);c.fillStyle=ink;c.fillText(s,X,Y+3);c.restore()}
// The picture leans in on the last moment. The arena's own frame stays where it is.
export function zoom(c,g){if(F.g!==g||!F.dead)return;const z=1+.2*amp()*ease(g.dieT/.8),p=g.player;if(z>1){c.translate(p.x,p.y);c.scale(z,z);c.translate(-p.x,-p.y)}}
