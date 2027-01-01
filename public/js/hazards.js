// Every hazard answers one question: how far is (x,y) from the lethal part, `a` seconds from now?
// dist() <= 0 means inside. Infinity means it cannot hurt at that moment. The game, the menu bot and the tests all use it.
import './det.js';
import {TUNE} from './content.js';
import {TAU,rgba,glow,bulletSprite,neonLine,neonRect,style,edge} from './draw.js';
export const S=800;
const hyp=Math.hypot,ease=t=>t*t*(3-2*t),cl=(v,a,b)=>v<a?a:v>b?b:v;
export function rectDist(x,y,rx,ry,rw,rh){
  const dx=Math.max(rx-x,x-rx-rw),dy=Math.max(ry-y,y-ry-rh);
  return dx>0&&dy>0?hyp(dx,dy):Math.max(dx,dy);
}
export function segDist(x,y,x1,y1,x2,y2){
  const dx=x2-x1,dy=y2-y1,t=cl(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1);return hyp(x-x1-dx*t,y-y1-dy*t);
}
// A theme may bring its own paint for live hazards (looks.js). Returns false when it does not.
const look=(k,c,g,...a)=>{const L=g.pal.look;if(!L||!L[k])return false;c.save();L[k](c,...a);c.restore();return true};
export class Hazard{
  constructor(kind){this.kind=kind;this.t=0;this.dead=false;this.near=Infinity;this.cool=0;this.rearm=.7}
  dist(){return Infinity}
  update(dt){this.t+=dt}
}
export class Laser extends Hazard{
  constructor(o){super('laser');Object.assign(this,{w:26,warn:1,active:.38},o);this.nx=-Math.sin(this.ang);this.ny=Math.cos(this.ang)}
  live(a){const t=this.t+a;return t>=this.warn&&t<this.warn+this.active}
  dist(x,y,a=0){return this.live(a)?Math.abs((x-this.x)*this.nx+(y-this.y)*this.ny)-this.w/2:Infinity}
  update(dt,g){const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn){g.sfx('laser');g.shake(3)}if(this.t>this.warn+this.active+.18)this.dead=true}
  draw(c,g){
    const L=1300,cx=Math.cos(this.ang),sy=Math.sin(this.ang),x1=this.x-cx*L,y1=this.y-sy*L,x2=this.x+cx*L,y2=this.y+sy*L,col=g.pal.hz;
    if(this.t<this.warn){
      const p=this.t/this.warn,h=this.w/2;
      c.strokeStyle=rgba(col,.1+.16*p);c.lineWidth=this.w;c.lineCap='butt';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
      c.strokeStyle=rgba(col,.45+.5*p);c.lineWidth=1.6;
      for(const s of[-1,1]){const o=h*s*(1-p*.75);c.beginPath();c.moveTo(x1+this.nx*o,y1+this.ny*o);c.lineTo(x2+this.nx*o,y2+this.ny*o);edge(c)}
    }else{
      const e=this.t-this.warn,f=e<this.active?1:1-(e-this.active)/.18;
      if(f>0&&!look('laser',c,g,this,g,e<this.active?1:f*.6,x1,y1,x2,y2))neonLine(c,x1,y1,x2,y2,this.w*(e<this.active?1:f*.6),col,f);
    }
  }
}
export class Bullet extends Hazard{
  constructor(o){super('bullet');Object.assign(this,{r:8,curve:0,acc:0,life:14,shape:'dot'},o);this.rearm=9}
  dist(x,y,a=0){return hyp(x-this.x-this.vx*a,y-this.y-this.vy*a)-this.r}
  update(dt,g){
    this.t+=dt;
    if(this.curve){const k=this.curve*dt,c=Math.cos(k),s=Math.sin(k),vx=this.vx;this.vx=vx*c-this.vy*s;this.vy=vx*s+this.vy*c}
    if(this.acc){const v=hyp(this.vx,this.vy),n=Math.max(60,v+this.acc*dt)/v;this.vx*=n;this.vy*=n}
    this.x+=this.vx*dt;this.y+=this.vy*dt;
    if(this.split&&this.t>=this.split.at){
      this.dead=true;g.sfx('crack');const b=Math.atan2(this.vy,this.vx),n=this.split.n;
      for(let i=0;i<n;i++){const an=b+i/n*TAU+Math.PI/n;g.add(new Bullet({x:this.x,y:this.y,vx:Math.cos(an)*this.split.v,vy:Math.sin(an)*this.split.v,r:6,shape:'shard'}))}
    }
    if(this.x<-40||this.y<-40||this.x>S+40||this.y>S+40||this.t>this.life)this.dead=true;
  }
  draw(c,g){
    const L=g.pal.look,s=L?null:bulletSprite(g.pal.hz,this.r,this.shape),R=s&&s.R;
    if(L)L.bullet(c,this,g);else if(this.shape==='dot')c.drawImage(s,this.x-R,this.y-R,R*2,R*2);
    else{c.save();c.translate(this.x,this.y);c.rotate(Math.atan2(this.vy,this.vx));c.drawImage(s,-R,-R,R*2,R*2);c.restore()}
    if(this.split&&this.split.at-this.t<.6){c.strokeStyle=style.core;c.lineWidth=1.5;c.beginPath();c.arc(this.x,this.y,this.r+4+30*(this.split.at-this.t),0,TAU);c.stroke()}
  }
}
// Harmless marker that shows where something is about to fire from, and which way.
export class Marker extends Hazard{
  constructor(o){super('marker');Object.assign(this,{warn:1,r:26,dirs:null,quiet:false,follow:false},o)}
  update(dt,g){this.t+=dt;if(this.follow)this.dirs=[Math.atan2(g.player.y-this.y,g.player.x-this.x)];if(this.t>this.warn+(this.hold||0))this.dead=true}
  draw(c,g){
    const p=Math.min(1,this.t/this.warn),col=g.pal.hz;glow(c,this.x,this.y,this.r*(1+p*1.6),col,.25+.5*p);
    c.strokeStyle=rgba(col,.9);c.lineWidth=2;c.beginPath();c.arc(this.x,this.y,this.r*(1.7-.7*p),0,TAU);edge(c);
    c.beginPath();c.arc(this.x,this.y,this.r*.62,-Math.PI/2,-Math.PI/2+TAU*p);c.lineWidth=4;c.stroke();
    if(this.dirs){c.strokeStyle=rgba(col,.2+.35*p);c.lineWidth=2;for(const a of this.dirs){c.beginPath();c.moveTo(this.x+Math.cos(a)*this.r,this.y+Math.sin(a)*this.r);c.lineTo(this.x+Math.cos(a)*(this.r+90+90*p),this.y+Math.sin(a)*(this.r+90+90*p));edge(c)}}
  }
}
export class Shockwave extends Hazard{
  constructor(o){super('shockwave');Object.assign(this,{warn:1.1,v:210,th:20,gaps:[]},o);this.v*=TUNE.shock.speed;this.gaps=this.gaps.map(g=>({...g,w:g.w*TUNE.shock.gap}));this.rearm=5}
  R(a=0){return(this.t+a-this.warn)*this.v}
  inGap(x,y){const an=Math.atan2(y-this.y,x-this.x);return this.gaps.some(g=>{let d=(an-g.a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return Math.abs(d)<g.w/2})}
  dist(x,y,a=0){
    const R=this.R(a);if(R<=6)return Infinity;const d=hyp(x-this.x,y-this.y);
    const q=Math.abs(d-R)-this.th/2;if(q>70||!this.inGap(x,y))return q;
    let m=Infinity;for(const g of this.gaps)for(const s of[-.5,.5]){const an=g.a+g.w*s;m=Math.min(m,hyp(x-this.x-Math.cos(an)*R,y-this.y-Math.sin(an)*R)-this.th/2)}return Math.max(m,.5);
  }
  update(dt,g){const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn){g.sfx('shock');g.shake(5)}if(this.R()>1180)this.dead=true}
  arcs(){const gs=this.gaps.slice().sort((a,b)=>a.a-b.a);if(!gs.length)return[[0,TAU]];return gs.map((g,i)=>{const n=gs[(i+1)%gs.length];let e=n.a-n.w/2;const s=g.a+g.w/2;while(e<=s)e+=TAU;return[s,e]})}
  draw(c,g){
    const col=g.pal.hz,ga=c.globalAlpha;
    if(this.t<this.warn){
      const p=this.t/this.warn;glow(c,this.x,this.y,40+50*p,col,.6*p+.2);c.strokeStyle=rgba(col,.35+.5*p);c.lineWidth=2.5;
      for(const[s,e]of this.arcs()){for(const q of[34,34+90*p]){c.beginPath();c.arc(this.x,this.y,q,s,e);edge(c)}}
      c.fillStyle=rgba(g.pal.safe,.10+.08*Math.sin(this.t*10));
      for(const q of this.gaps){c.beginPath();c.moveTo(this.x,this.y);c.arc(this.x,this.y,420,q.a-q.w/2,q.a+q.w/2);c.closePath();c.fill()}
    }else{
      const R=Math.max(1,this.R());c.lineCap='round';if(look('shockwave',c,g,this,g,R))return;
      for(const[s,e]of this.arcs()){c.beginPath();c.arc(this.x,this.y,R,s,e);
        c.strokeStyle=col;c.globalAlpha=ga*.14;c.lineWidth=this.th*2.6;c.stroke();c.globalAlpha=ga*.8;c.strokeStyle=style.ink;c.lineWidth=this.th+6;c.stroke();c.strokeStyle=col;c.globalAlpha=ga;c.lineWidth=this.th;c.stroke();c.strokeStyle=style.core;c.lineWidth=this.th*.36;c.stroke()}
      c.globalAlpha=ga;
    }
  }
}
export class Wall extends Hazard{
  // side 0 left, 1 right, 2 top, 3 bottom. gaps are [centre,width] along the wall.
  constructor(o){super('wall');Object.assign(this,{side:0,warn:1.1,v:230,th:26,gaps:[[400,150]],stop:null},o);this.rearm=5}
  pos(a=0){const t=this.t+a-this.warn;if(t<0)return null;let p=-this.th+t*this.v;if(this.stop!=null)p=Math.min(p,this.stop);return p}
  rects(a=0){
    const p=this.pos(a);if(p==null)return[];const at=this.side&1?S-p-this.th:p,seg=[];let q=0;
    for(const[m,w]of this.gaps.slice().sort((x,y)=>x[0]-y[0])){if(m-w/2>q)seg.push([q,m-w/2]);q=Math.max(q,m+w/2)}if(q<S)seg.push([q,S]);
    return seg.map(([s,e])=>this.side<2?[at,s-(s?0:40),this.th,e-s+(s?0:40)+(e>=S?40:0)]:[s-(s?0:40),at,e-s+(s?0:40)+(e>=S?40:0),this.th]);
  }
  dist(x,y,a=0){const k=this.t+a;if(this.mk!==k){this.mk=k;this.mr=this.rects(a)}let m=Infinity;for(const r of this.mr)m=Math.min(m,rectDist(x,y,r[0],r[1],r[2],r[3]));return m}
  update(dt,g){const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn)g.sfx('wall');const p=this.pos();if(p!=null&&(p>S+10||this.stop!=null&&this.t>this.warn+this.life))this.dead=true}
  draw(c,g){
    const col=g.pal.hz;
    if(this.t<this.warn){
      const p=this.t/this.warn,v=this.side<2,at=this.side&1?S:0,d=(this.side&1?-1:1);
      c.fillStyle=rgba(col,.25+.45*p);v?c.fillRect(at-(d<0?10:0),0,10,S):c.fillRect(0,at-(d<0?10:0),S,10);
      for(const[m,w]of this.gaps){
        const grd=v?c.createLinearGradient(at,0,at+d*320,0):c.createLinearGradient(0,at,0,at+d*320);
        grd.addColorStop(0,rgba(g.pal.safe,.4*p+.1));grd.addColorStop(1,rgba(g.pal.safe,0));c.fillStyle=grd;
        v?c.fillRect(d>0?0:S-320,m-w/2,320,w):c.fillRect(m-w/2,d>0?0:S-320,w,320);
      }
    }else if(!look('wall',c,g,this,g))for(const r of this.rects())neonRect(c,...r,col);
  }
}
export class Spinner extends Hazard{
  constructor(o){super('spinner');Object.assign(this,{x:400,y:400,arms:2,len:520,w:16,om:.8,ang:0,warn:1.3,life:8,flip:null,hub:26},o);this.rearm=.9;this.cur=this.om}
  ext(a=0){const t=this.t+a;if(t<this.warn)return 0;return this.len*ease(Math.min(1,(t-this.warn)/.9))*Math.min(1,Math.max(0,(this.warn+this.life-t)/.4))}
  dist(x,y,a=0){
    const L=this.ext(a);if(L<=2)return Infinity;let m=hyp(x-this.x,y-this.y)-this.hub;const b=this.ang+(this.flip==null?this.cur*a:this.swept(this.t+a-this.warn)-this.swept(this.t-this.warn));
    for(let i=0;i<this.arms;i++){const an=b+i*TAU/this.arms;m=Math.min(m,segDist(x,y,this.x,this.y,this.x+Math.cos(an)*L,this.y+Math.sin(an)*L)-this.w/2)}return m;
  }
  // Angle covered after q seconds, with the change of direction included.
  swept(q){if(q<=0)return 0;const f=this.flip;if(q<f)return this.om*q;const e=q-f;return this.om*(f+Math.sin(Math.min(1,e/1.1)*Math.PI)*1.1/Math.PI-Math.max(0,e-1.1))}
  update(dt,g){
    const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn)g.sfx('spin');
    if(this.flip!=null){const f=this.t-this.warn-this.flip;this.cur=f<0?this.om:this.om*Math.cos(Math.min(1,f/1.1)*Math.PI)}
    if(this.t>=this.warn)this.ang+=this.cur*dt;if(this.t>this.warn+this.life)this.dead=true;
  }
  draw(c,g){
    const col=g.pal.hz,p=Math.min(1,this.t/this.warn),L=this.ext();
    if(this.t<this.warn){c.strokeStyle=rgba(col,.2+.6*p);c.lineWidth=2;for(let i=0;i<this.arms;i++){const a=this.ang+i*TAU/this.arms;c.beginPath();c.moveTo(this.x,this.y);c.lineTo(this.x+Math.cos(a)*this.len*p,this.y+Math.sin(a)*this.len*p);edge(c);
        c.beginPath();c.arc(this.x,this.y,90+i*0,a,a+.55*Math.sign(this.om)*p,this.om<0);c.stroke()}}
    else if(!look('spinner',c,g,this,g,L))for(let i=0;i<this.arms;i++){const a=this.ang+i*TAU/this.arms;neonLine(c,this.x,this.y,this.x+Math.cos(a)*L,this.y+Math.sin(a)*L,this.w,col)}
    if(!g.pal.look||this.t<this.warn){glow(c,this.x,this.y,this.hub*2.6,col,p);c.fillStyle=g.pal.bg;c.strokeStyle=style.core;c.lineWidth=3;c.beginPath();c.arc(this.x,this.y,this.hub*p,0,TAU);c.fill();c.stroke()}
    if(this.flip!=null){const f=this.warn+this.flip-this.t;if(f>0&&f<.8){c.strokeStyle=style.core;c.lineWidth=3;c.globalAlpha=1-f/.8;c.beginPath();c.arc(this.x,this.y,this.hub+30*f,0,TAU);c.stroke();c.globalAlpha=1}}
  }
}
export class Homing extends Hazard{
  constructor(o){super('missile');Object.assign(this,{warn:.8,v:235,turn:1.7,life:4.6,r:11},o);this.ang=o.ang;this.rearm=1.2;this.tr=[]}
  dist(x,y,a=0){if(this.t+a<this.warn)return Infinity;const d=Math.min(a,this.t+a-this.warn)*this.v;return hyp(x-this.x-Math.cos(this.ang)*d,y-this.y-Math.sin(this.ang)*d)-this.r}
  update(dt,g){
    const b=this.t<this.warn;this.t+=dt;const want=Math.atan2(g.player.y-this.y,g.player.x-this.x);
    if(b){this.ang=want;if(this.t>=this.warn)g.sfx('missile');return}
    let d=(want-this.ang)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;this.ang+=cl(d,-this.turn*dt,this.turn*dt);
    this.x+=Math.cos(this.ang)*this.v*dt;this.y+=Math.sin(this.ang)*this.v*dt;
    this.tr.push(this.x,this.y);if(this.tr.length>44)this.tr.splice(0,2);
    if(this.t>this.warn+this.life){this.dead=true;g.burst(this.x,this.y,g.pal.hz,14);g.sfx('pop')}
  }
  draw(c,g){
    const col=g.pal.hz;if(this.t<this.warn){const p=this.t/this.warn;glow(c,this.x,this.y,60*p+20,col,.8);c.strokeStyle=rgba(col,.5);c.lineWidth=2;c.beginPath();c.moveTo(this.x,this.y);c.lineTo(this.x+Math.cos(this.ang)*130*p,this.y+Math.sin(this.ang)*130*p);edge(c);return}
    const n=this.tr.length;for(let i=0;i<n-2;i+=4){c.globalAlpha=i/n*.5;c.fillStyle=col;c.beginPath();c.arc(this.tr[i],this.tr[i+1],2+5*i/n,0,TAU);c.fill()}c.globalAlpha=1;
    if(look('missile',c,g,this,g))return;const end=this.warn+this.life-this.t,bl=end<1&&Math.sin(end*40)>0;
    glow(c,this.x,this.y,38,col,.9);c.save();c.translate(this.x,this.y);c.rotate(this.ang);c.fillStyle=bl?col:style.core;c.strokeStyle=col;c.lineWidth=3;
    c.beginPath();c.moveTo(16,0);c.lineTo(-10,10);c.lineTo(-5,0);c.lineTo(-10,-10);c.closePath();{const s=c.strokeStyle;c.strokeStyle=style.ink;c.lineWidth=8;c.stroke();c.strokeStyle=s;c.lineWidth=3}c.fill();c.stroke();c.restore();
  }
}
export class Blast extends Hazard{
  constructor(o){super('zone');Object.assign(this,{r:90,warn:1.05,active:.24,spawn:0,sv:190},o)}
  dist(x,y,a=0){const t=this.t+a;return t>=this.warn&&t<this.warn+this.active?hyp(x-this.x,y-this.y)-this.r:Infinity}
  update(dt,g){
    const b=this.t<this.warn;this.t+=dt;
    if(b&&this.t>=this.warn){g.sfx('blast');g.shake(4);g.burst(this.x,this.y,g.pal.hz,10);const o=this.t;for(let i=0;i<this.spawn;i++){const a=i/this.spawn*TAU+o;g.add(new Bullet({x:this.x+Math.cos(a)*this.r*.8,y:this.y+Math.sin(a)*this.r*.8,vx:Math.cos(a)*this.sv,vy:Math.sin(a)*this.sv,r:7}))}}
    if(this.t>this.warn+this.active+.25)this.dead=true;
  }
  draw(c,g){
    const col=g.pal.hz,p=this.t/this.warn;
    if(p<1){c.fillStyle=rgba(col,.14);c.beginPath();c.arc(this.x,this.y,this.r,0,TAU);c.fill();c.fillStyle=rgba(col,.12+.26*p);c.beginPath();c.arc(this.x,this.y,this.r*p,0,TAU);c.fill();c.strokeStyle=rgba(col,.55+.4*p);c.lineWidth=2.5;c.beginPath();c.arc(this.x,this.y,this.r,0,TAU);edge(c)}
    else{const e=this.t-this.warn,f=e<this.active?1:Math.max(0,1-(e-this.active)/.25);if(look('blast',c,g,this,g,f,this.r*(e<this.active?1:f)))return;glow(c,this.x,this.y,this.r*1.9,col,f);c.fillStyle=rgba(style.core,.85*f);c.beginPath();c.arc(this.x,this.y,this.r*(e<this.active?1:f),0,TAU);c.fill();c.strokeStyle=rgba(col,f);c.lineWidth=8;c.stroke()}
  }
}
export class Collapse extends Hazard{
  // Everything outside a shrinking circle is lethal.
  constructor(o){super('zone');Object.assign(this,{x:400,y:400,r1:150,warn:1.7,shrink:2,hold:2.6,mx:0,my:0},o);this.rearm=1.4;this.x0=this.x;this.y0=this.y}
  rad(a=0){const t=this.t+a-this.warn;if(t<0)return 1200;if(t<this.shrink)return 640+(this.r1-640)*ease(t/this.shrink);const e=t-this.shrink-this.hold;return e<0?this.r1:this.r1+e*1600}
  dist(x,y,a=0){return this.t+a<this.warn?Infinity:this.rad(a)-hyp(x-this.x,y-this.y)}
  update(dt,g){const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn)g.sfx('zone');const h=this.t-this.warn-this.shrink;if(h>0&&h<this.hold){this.x+=this.mx*dt;this.y+=this.my*dt}if(this.t>this.warn+this.shrink+this.hold+.6)this.dead=true}
  draw(c,g){
    const col=g.pal.hz;
    if(this.t<this.warn+this.shrink){const p=Math.min(1,this.t/this.warn);c.strokeStyle=rgba(g.pal.safe,.35+.4*Math.abs(Math.sin(this.t*6)));c.lineWidth=3;c.beginPath();c.arc(this.x,this.y,this.r1,0,TAU);c.stroke();c.fillStyle=rgba(g.pal.safe,.09*p);c.fill()}
    if(this.t<this.warn){c.strokeStyle=rgba(col,.3+.5*this.t/this.warn);c.lineWidth=10;c.strokeRect(5,5,S-10,S-10);return}
    const R=this.rad();c.beginPath();c.rect(-60,-60,S+120,S+120);c.arc(this.x,this.y,R,0,TAU,true);c.fillStyle=rgba(col,.24);c.fill();if(look('collapse',c,g,this,g,R))return;
    c.beginPath();c.arc(this.x,this.y,R+4,0,TAU);c.strokeStyle=rgba(col,.3);c.lineWidth=22;c.stroke();c.strokeStyle=style.ink;c.lineWidth=14;c.stroke();c.strokeStyle=col;c.lineWidth=8;c.stroke();c.strokeStyle=style.core;c.lineWidth=3;c.stroke();
  }
}
export class Tiles extends Hazard{
  constructor(o){super('zone');Object.assign(this,{n:5,on:[],warn:1.15,active:.45},o)}
  dist(x,y,a=0){const t=this.t+a;if(t<this.warn||t>=this.warn+this.active)return Infinity;const q=S/this.n;let m=Infinity;for(const k of this.on)m=Math.min(m,rectDist(x,y,k%this.n*q+3,Math.floor(k/this.n)*q+3,q-6,q-6));return m}
  update(dt,g){const b=this.t<this.warn;this.t+=dt;if(b&&this.t>=this.warn){g.sfx('tile');g.shake(3)}if(this.t>this.warn+this.active+.2)this.dead=true}
  draw(c,g){
    const q=S/this.n,col=g.pal.hz,p=this.t/this.warn,e=this.t-this.warn,f=e<this.active?1:Math.max(0,1-(e-this.active)/.2);
    for(const k of this.on){const x=k%this.n*q+3,y=Math.floor(k/this.n)*q+3,z=q-6;
      if(p<1){c.fillStyle=rgba(col,.1+.2*p);c.fillRect(x,y,z,z);c.strokeStyle=rgba(col,.4+.5*p);c.lineWidth=2;c.strokeRect(x+1,y+1,z-2,z-2);const i=z/2*(1-p);c.strokeRect(x+i,y+i,z-2*i,z-2*i)}
      else if(!look('tiles',c,g,this,g,f,x,y,z)){c.fillStyle=rgba(col,.75*f);c.fillRect(x,y,z,z);c.fillStyle=rgba(style.core,.7*f);c.fillRect(x+10,y+10,z-20,z-20)}}
  }
}
export class Comet extends Hazard{
  constructor(o){super('comet');Object.assign(this,{r:32,warn:1,life:8},o);this.rearm=1.1;this.tr=[]}
  dist(x,y,a=0){if(this.t+a<this.warn)return Infinity;const f=(p,v)=>{let q=p+v*a;const lo=this.r,hi=S-this.r;if(q<lo)q=2*lo-q;if(q>hi)q=2*hi-q;return q};return hyp(x-f(this.x,this.vx),y-f(this.y,this.vy))-this.r}
  update(dt,g){
    this.t+=dt;if(this.t<this.warn)return;this.x+=this.vx*dt;this.y+=this.vy*dt;const r=this.r;let b=false;
    if(this.x<r&&this.vx<0||this.x>S-r&&this.vx>0){this.vx*=-1;b=true}if(this.y<r&&this.vy<0||this.y>S-r&&this.vy>0){this.vy*=-1;b=true}
    if(b){g.sfx('bounce');g.burst(this.x,this.y,g.pal.hz,6)}this.tr.push(this.x,this.y);if(this.tr.length>50)this.tr.splice(0,2);
    if(this.t>this.warn+this.life){this.dead=true;g.burst(this.x,this.y,g.pal.hz,20)}
  }
  draw(c,g){
    const col=g.pal.hz,p=Math.min(1,this.t/this.warn);
    if(p<1){const a=Math.atan2(this.vy,this.vx);c.strokeStyle=rgba(col,.3+.6*p);c.lineWidth=3;c.beginPath();c.arc(this.x,this.y,this.r*(2-p),0,TAU);c.stroke();c.beginPath();c.moveTo(this.x+Math.cos(a)*this.r,this.y+Math.sin(a)*this.r);c.lineTo(this.x+Math.cos(a)*(this.r+140*p),this.y+Math.sin(a)*(this.r+140*p));c.stroke();return}
    for(let i=0,n=this.tr.length;i<n-1;i+=6){c.globalAlpha=i/n*.28;c.fillStyle=col;c.beginPath();c.arc(this.tr[i],this.tr[i+1],this.r*(.4+.6*i/n),0,TAU);c.fill()}c.globalAlpha=1;if(look('comet',c,g,this,g))return;
    glow(c,this.x,this.y,this.r*2.3,col,.9);c.fillStyle=col;c.beginPath();c.arc(this.x,this.y,this.r,0,TAU);c.fill();c.fillStyle=style.core;c.beginPath();c.arc(this.x,this.y,this.r*.68,0,TAU);c.fill();
    c.fillStyle=col;c.beginPath();c.arc(this.x+this.r*.2,this.y-this.r*.12,this.r*.22,0,TAU);c.fill();
  }
}
export class Orbiter extends Hazard{
  // Circles a centre while its orbit breathes in and out.
  constructor(o){super('bullet');Object.assign(this,{r:10,warn:1.1,life:8,om:1,rad:200,amp:0},o);this.rearm=1.2;this.t0=this.ang}
  // The same few moments ahead are asked for again and again in one step, so they are worked out once.
  at(a=0){if(this.kt!==this.t){this.kt=this.t;this.ka=[];this.kv=[];this.kn=0}else if(a===this.la)return this.lv;const k=this.ka.indexOf(a);this.la=a;if(k>=0)return this.lv=this.kv[k];
    const t=this.t+a,l=Math.max(0,t-this.warn),R=this.rad+this.amp*Math.sin(l*1.1),q=this.t0+this.om*l,n=this.kn++%10;this.ka[n]=a;return this.lv=this.kv[n]=[this.cx+Math.cos(q)*R,this.cy+Math.sin(q)*R]}
  disc(a){return this.at(a)}
  dist(x,y,a=0){if(this.t+a<this.warn)return Infinity;const[u,v]=this.at(a);return hyp(x-u,y-v)-this.r}
  update(dt){this.t+=dt;if(this.t>this.warn+this.life)this.dead=true}
  draw(c,g){const[u,v]=this.at(),col=g.pal.hz;if(this.t<this.warn){const p=this.t/this.warn;c.strokeStyle=rgba(col,.25+.6*p);c.lineWidth=2;c.beginPath();c.arc(u,v,this.r*(2.4-1.4*p),0,TAU);c.stroke();c.strokeStyle=rgba(col,.12*p);c.beginPath();c.arc(this.cx,this.cy,this.rad,0,TAU);c.stroke();return}if(look('orbiter',c,g,this,g,u,v))return;const s=bulletSprite(col,this.r,'dot'),R=s.R;c.drawImage(s,u-R,v-R,R*2,R*2)}
}
