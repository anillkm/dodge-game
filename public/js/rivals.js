// The Rival Boss: one a week, with one pool of health for everybody. Time never hurts it. Near misses, dashing through it and leading an Echo into it do.
import './det.js';
import {TAU,glow,rgba,style} from './draw.js';
import {bossInfo,Boss} from './bosses.js';
import {P,LIGHT,aim,shoot,ring} from './patterns.js';
import {Shockwave,Laser,Blast,Homing} from './hazards.js';
const PI=Math.PI,A=(b,p,i)=>bossInfo(b).phases[p][i],cos=Math.cos,sin=Math.sin;
// Attacks nobody else has.
const crown=function*(g,r,k,b){for(let j=0;j<3;j++){const a=r()*TAU,n=26,hole=r.int(0,n-1);for(let i=0;i<n;i++){const q=Math.min((i-hole+n)%n,(hole-i+n)%n);if(q>2)shoot(g,b.x,b.y,a+i/n*TAU,150+k*5,{r:8})}g.sfx('shoot');yield 1.25*g.warn}yield .6};
const verdict=function*(g,r,k,b){for(let j=0;j<4;j++){const a=aim(g,b.x,b.y);g.add(new Laser({x:b.x,y:b.y,ang:a,w:46,warn:1*g.warn,active:.35}));for(const s of[-1,1])for(let i=1;i<4;i++)shoot(g,b.x,b.y,a+s*(.34+i*.2),170);yield 1.15*g.warn}yield .7};
const hunt=function*(g,r,k,b){for(let j=0;j<3;j++){g.add(new Homing({x:b.x,y:b.y,warn:.9*g.warn,v:205*g.spd,turn:1.5,ang:r()*TAU}));yield .8}ring(g,b.x,b.y,12,140,r()*TAU);yield 3.2};
const quake=function*(g,r,k,b){for(let j=0;j<3;j++){const a=r()*TAU;b.to(r.range(230,570),r.range(150,420));yield .8;g.add(new Shockwave({x:b.x,y:b.y,warn:1*g.warn,v:215*g.spd,gaps:[0,1,2].map(i=>({a:a+i*TAU/3,w:.85}))}));g.add(new Blast({x:g.player.x,y:g.player.y,r:86,warn:1.1*g.warn}));yield 1.5*g.warn}b.to(...b.d.home);yield 1};
// Each opens with one attack and adds another with every phase.
export const RIVALS=[
 {id:'korvax',name:'KORVAX',title:'The Hand That Counts',home:[400,190],track:'forge',sides:5,attacks:[A('prism',0,0),crown,(g,r,k)=>P.star(g,r,k),verdict]},
 {id:'nocturn',name:'NOCTURN',title:'What the Dark Kept',home:[400,240],track:'abyss',sides:3,attacks:[A('abyss',0,1),hunt,(g,r,k)=>P.orbits(g,r,k),crown]},
 {id:'obelus',name:'OBELUS',title:'The Weight of Every Miss',home:[400,180],track:'warden',sides:4,attacks:[A('warden',0,1),quake,(g,r,k)=>P.blasts(g,r,k),A('warden',2,0)]},
 {id:'vespera',name:'VESPERA',title:'She Remembers You',home:[400,200],track:'mirror',sides:7,attacks:[A('mirror',0,1),(g,r,k)=>P.mirror(g,r,k),verdict,A('abyss',2,2)]},
];
const share=b=>Math.max(0,b.hp/b.max),PH=['','PHASE 2','PHASE 3','FINAL PHASE'];
export class Rival extends Boss{
  constructor(o,k,rng){
    const d=RIVALS[o.kind%RIVALS.length];super('prism',k,rng);this.id='rival';this.rival=true;this.d={...d,phases:[0,1,2,3].map(p=>d.attacks.slice(0,p+1))};
    this.k0=k;this.rage=o.rage||0;this.max=o.max;this.hp=Math.min(o.max,o.hp);this.x=this.tx=d.home[0];this.ty=d.home[1];this.r=54;this.phase=this.at();this.i=this.phase;this.dealt=this.lures=this.through=0;this.co2=null;this.w2=0;this.mad=false}
  at(){const s=share(this);return this.hp<=0?4:s>.75?0:s>.5?1:s>.25?2:3}
  hurt(n){if(this.t<2.4||this.stun>0||this.dead)return 0;if(this.net){this.net(n);this.dealt+=n;this.flash=1;return n}const v=Math.min(n,this.hp);this.hp-=v;this.dealt+=v;this.flash=1;return v}
  damage(n){this.hurt(n)}
  update(dt,g){
    this.t+=dt;this.flash=Math.max(0,this.flash-dt*5);const q=1-Math.exp(-dt*3.2);this.x+=(this.tx-this.x)*q;this.y+=(this.ty-this.y)*q;if(this.stun>0){this.stun-=dt;return}
    // The longer a run lasts, the harder it presses.
    this.k=Math.min(10,this.k0+this.t/32);const late=Math.max(.6,1-this.t/420);const ph=this.at();
    if(ph>this.phase){this.phase=ph;this.co=this.co2=null;this.w2=3;this.i=ph;g.clearHazards(true);g.sfx('bosshit');g.shake(16);g.hitStop(.12);if(ph===4){this.dead=true;return}this.stun=g.net?g.catchUp(1.5):1.5;this.wait=.2;this.to(...this.d.home);g.banner(PH[ph],this.d.name,1.6);return}
    if(!this.mad&&share(this)<=.1&&this.t>2.6){this.mad=true;g.perm.add('dark');g.s.haz+=.14;g.sfx('eye');g.shake(14);g.banner('It is almost over','And it knows',2.4)}
    // An Echo that walks into it hurts it badly.
    for(const e of g.echoes)if(e.live&&!e.grace&&this.t>2.4&&Math.hypot(e.x-this.x,e.y-this.y)<this.r+16&&!(e.struck>g.t)){e.struck=g.t+2.4;const v=this.hurt(9);if(v>0){this.lures++;g.gain(300);g.pop('ECHO STRIKE',this.x,this.y-70,'#c9adff',22);g.burst(e.x,e.y,'#b18cff',26,300);g.shake(8);g.sfx('phase');g.sfx('echo')}}
    // After the first minute smaller attacks run beside the big ones, closer and closer together.
    if(this.t>55&&(this.w2-=dt)<=0){if(!this.co2){const l=Object.values(LIGHT),r=this.dice(g,this.j2=(this.j2||0)+1);this.co2=l[Math.floor(r()*l.length)](g,r,Math.min(6,this.k*.6))}const n=this.co2.next();if(n.done){this.co2=null;this.w2=g.qz(Math.max(1.6,6.5-this.t/45))}else this.w2=g.qz(n.value)}
    this.wait-=dt;if(this.wait>0)return;
    if(!this.co){const l=this.d.phases[this.phase];const r=this.dice(g);this.co=l[this.i++%l.length](g,r,this.k,this)}
    const n=this.co.next(),f=late*(this.mad?.8:1-.03*Math.min(4,this.rage));if(n.done){this.co=null;this.wait=g.qz(.55*g.warn*f)}else this.wait+=g.qz(n.value*(n.value>2?1:f));
  }
  draw(c,g){
    const col=g.pal.hz,t=this.t,R=this.r,d=this.d,s=share(this),mad=this.mad?1:0;
    if(t<2.4){const p=t/2.4;c.strokeStyle=rgba(col,.35+.6*p);c.lineWidth=3;for(const m of[1,1.6]){c.beginPath();c.arc(...d.home,R+150*m*(1-p),0,TAU);c.stroke()}c.fillStyle=rgba(col,.10+.16*p);c.beginPath();c.arc(...d.home,R,0,TAU);c.fill()}
    c.save();c.translate(this.x,this.y);glow(c,0,0,R*(3.4+.5*mad*sin(t*7)),col,.6+.35*this.flash);c.lineJoin='round';
    const poly=(n,q,a,k=1)=>{c.beginPath();for(let i=0;i<n*2;i++){const z=i%2?q*k:q,w=a+i/(n*2)*TAU;c.lineTo(cos(w)*z,sin(w)*z)}c.closePath()};
    // one ring of teeth for every phase still ahead, one more spike for every week it got away
    for(let i=3;i>=this.phase;i--){const n=d.sides+i*2+Math.min(4,this.rage),q=R*(1.12+i*.17);c.globalAlpha=.9-.16*i;c.lineWidth=3;c.strokeStyle=col;poly(n,q,(i%2?-1:1)*t*(.35+.12*i),.86);c.stroke()}
    c.globalAlpha=1;c.lineWidth=5;c.strokeStyle=this.flash>.5?style.core:col;c.fillStyle=g.pal.bg;poly(d.sides,R,sin(t*.6)*.25-PI/2,.82);c.fill();c.stroke();
    // its wounds are everyone's work
    const n=Math.floor((1-s)*12);c.strokeStyle=style.core;c.lineWidth=2.2;for(let i=0;i<n;i++){const a=i*2.4+.3,q=R*.86;c.beginPath();c.moveTo(cos(a)*q,sin(a)*q);c.lineTo(cos(a+.22)*q*.72,sin(a+.22)*q*.72);c.lineTo(cos(a-.1)*q*.5,sin(a-.1)*q*.5);c.stroke()}
    c.save();c.rotate(-t*.8);c.lineWidth=2.5;c.strokeStyle=style.core;c.setLineDash([9,7]);c.beginPath();c.arc(0,0,R*.6,0,TAU);c.stroke();c.setLineDash([]);c.restore();
    const a=Math.atan2(g.player.y-this.y,g.player.x-this.x);c.fillStyle=style.core;c.beginPath();c.ellipse(0,0,R*.46,R*(mad?.2:.3),a,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.arc(cos(a)*9,sin(a)*9,R*.19,0,TAU);c.fill();c.fillStyle=g.pal.bg;c.beginPath();c.arc(cos(a)*11,sin(a)*11,R*.08,0,TAU);c.fill();
    if(this.stun>0){c.strokeStyle=rgba(style.core,this.stun/1.5);c.lineWidth=3;c.beginPath();c.arc(0,0,R*1.5+80*(1.5-this.stun),0,TAU);c.stroke()}
    c.restore();
  }
}
