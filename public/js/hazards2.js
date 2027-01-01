// The second family of hazards. Same contract as hazards.js: dist(x,y,a) is the distance to the lethal part in `a` seconds.
import './det.js';
import {S,Hazard,segDist} from './hazards.js';
import {edge,TAU,rgba,glow,neonLine,style} from './draw.js';
const hyp=Math.hypot,ease=t=>t*t*(3-2*t),cl=(v,a,b)=>v<a?a:v>b?b:v,sin=Math.sin,cos=Math.cos;
const look=(h,c,g)=>{const L=g.pal.look;if(!L||!L[h.kind])return false;c.save();L[h.kind](c,h,g);c.restore();return true};
const begin=(h,dt,g,s,k=0)=>{const b=h.t<h.warn;h.t+=dt;if(b&&h.t>=h.warn){g.sfx(s);k&&g.shake(k)}};
// A heavy ball on a rod. Duck under it, or wait in the corner it never reaches.
export class Pendulum extends Hazard{
  constructor(o){super('pendulum');Object.assign(this,{x:400,y:-40,base:Math.PI/2,len:640,amp:.92,om:1.3,r:36,w:12,warn:1.5,life:7},o);this.rearm=.9}
  angle(a=0){const l=Math.max(0,this.t+a-this.warn);return this.base+this.amp*cos(this.om*l)}
  tip(a=0){const q=this.angle(a);return[this.x+cos(q)*this.len,this.y+sin(q)*this.len]}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>this.warn+this.life)return Infinity;const[u,v]=this.tip(a);return Math.min(hyp(x-u,y-v)-this.r,segDist(x,y,this.x,this.y,u,v)-this.w/2)}
  update(dt,g){begin(this,dt,g,'spin');if(this.t>this.warn+this.life+.25)this.dead=true}
  draw(c,g){
    const col=g.pal.hz,[u,v]=this.tip();
    if(this.t<this.warn){const p=this.t/this.warn;c.strokeStyle=rgba(col,.2+.5*p);c.lineWidth=3;c.beginPath();c.moveTo(this.x,this.y);c.lineTo(u,v);edge(c);c.beginPath();c.arc(u,v,this.r,0,TAU);edge(c);
      c.setLineDash([8,12]);c.lineWidth=2;for(const q of[-1,1]){c.beginPath();c.arc(this.x,this.y,this.len+q*this.r,this.base-this.amp,this.base+this.amp);c.stroke()}c.fillStyle=rgba(col,.05+.07*p);c.beginPath();c.moveTo(this.x,this.y);c.arc(this.x,this.y,this.len+this.r,this.base-this.amp,this.base+this.amp);c.closePath();c.fill();c.setLineDash([]);return}
    const f=cl((this.warn+this.life+.25-this.t)/.25,0,1),ga=c.globalAlpha;c.globalAlpha=ga*f;if(!look(this,c,g)){neonLine(c,this.x,this.y,u,v,this.w,col);glow(c,u,v,this.r*2.2,col,.9);c.fillStyle=col;c.beginPath();c.arc(u,v,this.r,0,TAU);c.fill();c.fillStyle=style.core;c.beginPath();c.arc(u,v,this.r*.6,0,TAU);c.fill()}c.globalAlpha=ga;
  }
}
// A net that sways. Stay in your cell and sway with it.
export class Lattice extends Hazard{
  constructor(o){super('lattice');Object.assign(this,{ang:0,sp:210,off:[0,0],amp:78,om:1.25,w:12,sets:2,warn:1.5,life:5.5},o);this.rearm=.8}
  shift(i,a=0){const l=Math.max(0,this.t+a-this.warn);return this.off[i]+this.amp*sin(this.om*l+i*.9)-this.amp*sin(i*.9)}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>this.warn+this.life)return Infinity;let m=Infinity;for(let i=0;i<this.sets;i++){const q=this.ang+i*Math.PI/2,p=(x-400)*cos(q)+(y-400)*sin(q)-this.shift(i,a),r=((p%this.sp)+this.sp)%this.sp;m=Math.min(m,r,this.sp-r)}return m-this.w/2}
  lines(){const o=[];for(let i=0;i<this.sets;i++){const q=this.ang+i*Math.PI/2,s=this.shift(i),n=Math.ceil(620/this.sp);for(let k=-n-1;k<=n+1;k++){const d=k*this.sp+s;if(Math.abs(d)>575)continue;const x=400+cos(q)*d,y=400+sin(q)*d,l=Math.sqrt(Math.max(0,580*580-d*d));o.push([x-sin(q)*l,y+cos(q)*l,x+sin(q)*l,y-cos(q)*l])}}return o}
  update(dt,g){begin(this,dt,g,'zone');if(this.t>this.warn+this.life+.25)this.dead=true}
  draw(c,g){
    const col=g.pal.hz,L=this.lines();if(this.t<this.warn){const p=this.t/this.warn;c.strokeStyle=rgba(col,.15+.45*p);c.lineWidth=2+this.w*.5*p;c.setLineDash([14,14*(1-p)+.01]);c.beginPath();for(const[a,b,d,e]of L){c.moveTo(a,b);c.lineTo(d,e)}c.stroke();c.setLineDash([]);return}
    const f=cl((this.warn+this.life+.25-this.t)/.25,0,1),ga=c.globalAlpha;c.globalAlpha=ga*f;this.L=L;if(!look(this,c,g)){const p=new Path2D();for(const[a,b,d,e]of L){p.moveTo(a,b);p.lineTo(d,e)}for(const[w,al,cc]of[[this.w*2.6,.14,col],[this.w+5,.8,style.ink],[this.w,1,col],[this.w*.4,.95,style.core]]){c.globalAlpha=ga*f*al;c.lineWidth=w;c.strokeStyle=cc;c.stroke(p)}}c.globalAlpha=ga;
  }
}
// Flies out, turns and comes back. Dodge it twice.
export class Boomerang extends Hazard{
  constructor(o){super('boomerang');Object.assign(this,{ang:0,len:620,wide:150,r:21,warn:1,time:2.7},o);this.rearm=.6}
  at(a=0){const u=cl((this.t+a-this.warn)/this.time,0,1),f=sin(u*Math.PI)*this.len,s=sin(u*TAU)*this.wide,x=cos(this.ang),y=sin(this.ang);return[this.x+x*f-y*s,this.y+y*f+x*s]}
  disc(a){return this.at(a)}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>this.warn+this.time)return Infinity;const[u,v]=this.at(a);return hyp(x-u,y-v)-this.r}
  update(dt,g){begin(this,dt,g,'missile');if(this.t>this.warn+this.time)this.dead=true}
  draw(c,g){
    const col=g.pal.hz,[u,v]=this.at();if(this.t<this.warn+.6){const p=Math.min(1,this.t/this.warn),f=this.t<this.warn?1:1-(this.t-this.warn)/.6;c.strokeStyle=rgba(col,(.18+.45*p)*f);c.lineWidth=2.5;c.setLineDash([9,9]);c.lineDashOffset=-this.t*50;c.beginPath();for(let i=0;i<=28;i++){const q=this.at(this.warn-this.t+this.time*i/28);c.lineTo(q[0],q[1])}c.stroke();c.setLineDash([])}
    if(this.t<this.warn){const p=this.t/this.warn;c.strokeStyle=rgba(col,.4+.5*p);c.lineWidth=3;c.beginPath();c.arc(this.x,this.y,this.r*(2.2-1.2*p),0,TAU);edge(c);return}
    if(look(this,c,g))return;glow(c,u,v,this.r*2.6,col,.9);c.save();c.translate(u,v);c.rotate(this.t*13);c.lineCap='round';c.lineJoin='round';for(const[w,s]of[[18,style.ink],[13,col],[5,style.core]]){c.lineWidth=w;c.strokeStyle=s;c.beginPath();c.moveTo(-14,12);c.lineTo(0,-12);c.lineTo(14,12);c.stroke()}c.restore();
  }
}
// Two blades snap shut. Leave the wedge before they close.
export class Shears extends Hazard{
  constructor(o){super('shears');Object.assign(this,{ang:0,open:.42,len:1000,w:20,warn:1.25,close:.8,hold:.16},o);this.rearm=2}
  half(a=0){const l=(this.t+a-this.warn)/this.close;return this.open*(1-ease(cl(l,0,1)))+.012}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>this.warn+this.close+this.hold)return Infinity;const h=this.half(a);let m=Infinity;for(const s of[-1,1])m=Math.min(m,segDist(x,y,this.x,this.y,this.x+cos(this.ang+s*h)*this.len,this.y+sin(this.ang+s*h)*this.len));return m-this.w/2}
  // How deep a spot lies inside the closing wedge. Only the bot asks.
  trap(x,y){if(this.t>this.warn+this.close)return 0;let d=Math.atan2(y-this.y,x-this.x)-this.ang;d=Math.atan2(sin(d),cos(d));return Math.max(0,(this.open+.05-Math.abs(d))*hyp(x-this.x,y-this.y))}
  update(dt,g){const b=this.t<this.warn+this.close;begin(this,dt,g,'wall');if(b&&this.t>=this.warn+this.close){g.sfx('tile');g.shake(4)}if(this.t>this.warn+this.close+this.hold+.2)this.dead=true}
  draw(c,g){
    const col=g.pal.hz,h=this.half();if(this.t<this.warn){const p=this.t/this.warn;c.fillStyle=rgba(col,.08+.16*p);c.beginPath();c.moveTo(this.x,this.y);c.arc(this.x,this.y,this.len+200,this.ang-h,this.ang+h);c.closePath();c.fill();c.strokeStyle=rgba(col,.4+.5*p);c.lineWidth=2+3*p;for(const s of[-1,1]){c.beginPath();c.moveTo(this.x,this.y);c.lineTo(this.x+cos(this.ang+s*h)*this.len*p*1.2,this.y+sin(this.ang+s*h)*this.len*p*1.2);c.stroke()}return}
    const f=cl((this.warn+this.close+this.hold+.2-this.t)/.2,0,1),ga=c.globalAlpha;c.globalAlpha=ga*f;c.fillStyle=rgba(col,.12);c.beginPath();c.moveTo(this.x,this.y);c.arc(this.x,this.y,this.len+200,this.ang-h,this.ang+h);c.closePath();c.fill();
    if(!look(this,c,g)){for(const s of[-1,1])neonLine(c,this.x,this.y,this.x+cos(this.ang+s*h)*this.len,this.y+sin(this.ang+s*h)*this.len,this.w,col);glow(c,this.x,this.y,60,col,1)}c.globalAlpha=ga;
  }
}
// A burning stretch races along a line you can see in advance. Wait, then cross behind it.
export class Fuse extends Hazard{
  constructor(o){super('fuse');Object.assign(this,{pts:[[0,400],[800,400]],v:470,burn:300,w:24,warn:1.2},o);this.rearm=1.4;const P=this.pts,q=[];
    for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],d=P[i+1],e=P[Math.min(P.length-1,i+2)];for(let j=0;j<8;j++){const t=j/8,f=k=>.5*(2*b[k]+(d[k]-a[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*t*t+(3*b[k]-a[k]-3*d[k]+e[k])*t*t*t);q.push([f(0),f(1)])}}
    q.push(P[P.length-1]);this.q=q;this.cum=[0];for(let i=1;i<q.length;i++)this.cum.push(this.cum[i-1]+hyp(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));this.L=this.cum[this.cum.length-1]}
  span(a=0){const h=(this.t+a-this.warn)*this.v;return[h-this.burn,h]}
  part(lo,hi){const o=[],q=this.q,m=this.cum;for(let i=1;i<q.length;i++){if(m[i]<=lo||m[i-1]>=hi)continue;const d=m[i]-m[i-1]||1,f=(s)=>{const t=cl((s-m[i-1])/d,0,1);return[q[i-1][0]+(q[i][0]-q[i-1][0])*t,q[i-1][1]+(q[i][1]-q[i-1][1])*t]};if(!o.length)o.push(f(lo));o.push(f(hi))}return o}
  // The burning stretch for one moment is kept, because many spots ask about the same moment. Far away, the distance to its frame is enough.
  dist(x,y,a=0){
    if(this.t+a<this.warn)return Infinity;const[lo,hi]=this.span(a);if(lo>this.L)return Infinity;let m=this.memo;
    if(!m||m.hi!==hi){const p=this.part(lo,hi);m=this.memo={hi,p,x0:1e9,x1:-1e9,y0:1e9,y1:-1e9};for(const q of p){m.x0=Math.min(m.x0,q[0]);m.x1=Math.max(m.x1,q[0]);m.y0=Math.min(m.y0,q[1]);m.y1=Math.max(m.y1,q[1])}}
    const u=Math.max(m.x0-x,x-m.x1,0),v=Math.max(m.y0-y,y-m.y1,0);if(u>90||v>90)return Math.max(u,v)-this.w/2;
    const p=m.p;let b=1e9;for(let i=1;i<p.length;i++){const x1=p[i-1][0],y1=p[i-1][1],dx=p[i][0]-x1,dy=p[i][1]-y1,t=cl(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1),e=x-x1-dx*t,f=y-y1-dy*t,d=e*e+f*f;if(d<b)b=d}return Math.sqrt(b)-this.w/2;
  }
  update(dt,g){begin(this,dt,g,'laser');if(this.span()[0]>this.L)this.dead=true}
  draw(c,g){
    const col=g.pal.hz,line=p=>{c.beginPath();for(const q of p)c.lineTo(q[0],q[1])},p=Math.min(1,this.t/this.warn),[lo,hi]=this.span();c.lineJoin='round';c.lineCap='round';
    if(hi<this.L){line(this.part(Math.max(0,hi),this.L));c.strokeStyle=rgba(col,.10+.10*p);c.lineWidth=this.w;c.stroke();c.strokeStyle=rgba(col,.4+.45*p);c.lineWidth=3;c.setLineDash([4,10]);c.stroke();c.setLineDash([])}
    if(this.t<this.warn){const[a,b]=this.q[0];glow(c,a,b,30+50*p,col,.4+.5*p);return}this.P=this.part(Math.max(0,lo),hi);if(this.P.length<2)return;this.H=this.P[this.P.length-1];if(look(this,c,g))return;
    const ga=c.globalAlpha;line(this.P);for(const[w,al,cc]of[[2.6,.14,col],[1.3,.8,style.ink],[1,1,col],[.42,.95,style.core]]){c.globalAlpha=ga*al;c.lineWidth=this.w*w;c.strokeStyle=cc;c.stroke()}c.globalAlpha=ga;if(hi<this.L)glow(c,this.H[0],this.H[1],64,col,1);
  }
}
// Floods in from one side, waits, and drains away. Step back, then return.
export class Tide extends Hazard{
  constructor(o){super('tide');Object.assign(this,{side:0,reach:430,warn:1.4,rise:2,hold:.7,fall:1.3},o);this.rearm=1.5}
  level(a=0){const l=this.t+a-this.warn;if(l<0)return-60;if(l<this.rise)return-30+(this.reach+30)*ease(l/this.rise);const e=l-this.rise-this.hold;return e<0?this.reach:this.reach-(this.reach+60)*ease(cl(e/this.fall,0,1))}
  wave(s,a=0){return 20*sin(s*.021+(this.t+a)*2.6)+9*sin(s*.047-(this.t+a)*3.4)}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>this.warn+this.rise+this.hold+this.fall)return Infinity;const v=this.side<2,d=v?(this.side?S-x:x):(this.side===3?S-y:y);return d-this.level(a)-this.wave(v?y:x,a)}
  path(c,lv,flat){const v=this.side<2,f=this.side&1;c.beginPath();for(let s=-30;s<=S+30;s+=30){const d=lv+(flat?0:this.wave(s)),q=f?S-d:d;v?c.lineTo(q,s):c.lineTo(s,q)}const e=f?S+80:-80;if(v){c.lineTo(e,S+30);c.lineTo(e,-30)}else{c.lineTo(S+30,e);c.lineTo(-30,e)}c.closePath()}
  update(dt,g){begin(this,dt,g,'zone',3);if(this.t>this.warn+this.rise+this.hold+this.fall)this.dead=true}
  draw(c,g){
    const col=g.pal.hz;if(this.t<this.warn+this.rise){const p=Math.min(1,this.t/this.warn);this.path(c,this.reach);c.fillStyle=rgba(col,.05+.09*p);c.fill();c.strokeStyle=rgba(col,.3+.4*Math.abs(sin(this.t*6)));c.lineWidth=3;c.setLineDash([12,12]);c.stroke();c.setLineDash([])}
    if(this.t<this.warn)return;if(look(this,c,g))return;this.path(c,this.level());c.fillStyle=rgba(col,.34);c.fill();c.strokeStyle=rgba(col,.3);c.lineWidth=22;c.stroke();c.strokeStyle=style.ink;c.lineWidth=14;c.stroke();c.strokeStyle=col;c.lineWidth=8;c.stroke();c.strokeStyle=style.core;c.lineWidth=3;c.stroke();
  }
}
