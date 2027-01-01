import {S,Laser,Marker,Shockwave,Wall,Spinner,Homing,Blast,Collapse,Tiles,Orbiter} from './hazards.js';
import {P,LIGHT,aim,shoot,ring} from './patterns.js';
import {makeRng} from './rng.js';
import {glow,rgba,TAU,style} from './draw.js';
const PI=Math.PI;
// Each boss: three phases, each a list of attacks run in turn. b = boss entity (moves, has b.x/b.y).
const B={
 prism:{name:'PRISM',title:'The Splitting Light',hp:100,home:[400,150],phases:[
  [function*(g,r,k,b){for(let j=0;j<(k<2.6?3:4);j++){const a=aim(g,b.x,b.y),n=k<2.6?5:7;for(let i=0;i<n;i++)shoot(g,b.x,b.y,a+(i-(n-1)/2)*(k<2.6?.27:.22),k<2.6?180+k*14:200+k*8);g.sfx('shoot');yield .75*g.warn}yield .5},
   function*(g,r,k,b){for(let j=0;j<3;j++){const a=aim(g,b.x,b.y);for(const o of[-.45,0,.45])g.add(new Laser({x:b.x,y:b.y,ang:a+o,w:26,warn:.95*g.warn}));yield 1.05*g.warn}}],
  [function*(g,r,k,b){b.to(400,400);yield 1;g.add(new Spinner({x:400,y:400,arms:3,om:r.sign()*.62*g.spd,warn:1.2*g.warn,life:6.5,hub:40,flip:3}));yield 1.2*g.warn+1;for(let i=0;i<4;i++){ring(g,b.x,b.y,8,135,r()*TAU);yield 1.35}b.to(400,150);yield .8},
   (g,r,k)=>P.star(g,r,k)],
  [function*(g,r,k,b){let a=r()*TAU;for(let j=0;j<5;j++){for(let i=0;i<3;i++)g.add(new Laser({x:b.x,y:b.y,ang:a+i*PI/3,w:24,warn:.9*g.warn,active:.3}));a+=.32;yield .72*g.warn}yield .6},
   (g,r,k)=>P.lanes(g,r,k+1),function*(g,r,k,b){for(let j=0;j<4;j++){ring(g,b.x,b.y,14,170,j*.22);yield .7}yield .8}]]},
 forge:{name:'FORGE',title:'Keeper of the Hammer',hp:105,home:[400,140],phases:[
  [function*(g,r,k,b){for(let j=0;j<3;j++){const x=g.player.x;b.to(x,140);yield .7*g.warn;g.add(new Shockwave({x:b.x,y:b.y,warn:.9*g.warn,v:230*g.spd,gaps:[{a:PI/2-.75,w:.75},{a:PI/2+.75,w:.75}]}));yield 1.5*g.warn}yield .6},
   (g,r,k)=>P.meteors(g,r,k-1)],
  [function*(g,r,k,b){const s=r.int(0,1);for(let j=0;j<3;j++){g.add(new Wall({side:(s+j)%2,warn:1.15*g.warn,v:220*g.spd,gaps:[[r.range(290,680),180]]}));yield 1.5*g.warn}yield 2},
   function*(g,r,k,b){for(let i=0;i<9;i++){const x=60+i%3*340+(i/3|0)*20;g.add(new Blast({x,y:330+(i/3|0)*190,r:100,warn:1.1*g.warn,spawn:4,sv:120}));yield .3*g.warn}yield 1.4}],
  [function*(g,r,k,b){for(let j=0;j<4;j++){b.to(r.range(200,600),r.range(130,260));yield .6;g.add(new Shockwave({x:b.x,y:b.y,warn:.85*g.warn,v:240*g.spd,gaps:[0,1,2].map(i=>({a:r()*.6+i*TAU/3,w:.9}))}));g.add(new Blast({x:g.player.x,y:g.player.y,r:80,warn:1*g.warn}));yield 1.15*g.warn}b.to(400,140);yield 1},
   (g,r,k)=>P.meteors(g,r,k+1),(g,r,k)=>P.blasts(g,r,k+1)]]},
 warden:{name:'WARDEN',title:'Under the Ice',hp:110,home:[400,150],phases:[
  [(g,r,k)=>P.shards(g,r,k),function*(g,r,k,b){for(let j=0;j<16;j++){const a=PI/2+Math.sin(j*.55)*1.1;for(const o of[-.16,.16])shoot(g,b.x,b.y,a+o,205,{shape:'shard',r:7});g.sfx('tick');yield .17}yield .9}],
  [function*(g,r,k,b){const x=r.range(260,540),y=r.range(420,560);g.add(new Collapse({x,y,r1:185,warn:1.7*g.warn,hold:4.2}));yield 1.7*g.warn+2;for(let j=0;j<4;j++){shoot(g,b.x,b.y,aim(g,b.x,b.y),230,{shape:'shard',r:10});g.sfx('shoot');yield .85}yield 1.4},
   (g,r,k)=>P.shock(g,r,k)],
  [function*(g,r,k,b){let a=0;for(let j=0;j<40;j++){for(let i=0;i<3;i++)shoot(g,b.x,b.y,a+i*TAU/3,165,{shape:'shard',r:7});a+=.17+.05*Math.sin(j*.2);if(j%3===0)g.sfx('tick');yield .1}yield 1.4},
   (g,r,k)=>P.shards(g,r,k+1.5),(g,r,k)=>P.crossfire(g,r,k)]]},
 abyss:{name:'ABYSS',title:'The Mouth Below',hp:115,home:[400,400],phases:[
  [function*(g,r,k,b){const s=r.sign();for(let j=0;j<2;j++)for(let i=0;i<5+j*2;i++)g.add(new Orbiter({cx:400,cy:400,rad:170+j*130,amp:34,om:s*(j?-.85:1.1)*g.spd,ang:i/(5+j*2)*TAU,warn:1.2*g.warn,life:7}));yield 3;for(let i=0;i<3;i++){ring(g,b.x,b.y,10,140,r()*TAU);yield 1.4}yield 1.2},
   function*(g,r,k,b){let a=r()*TAU;const s=r.sign();for(let i=0;i<34;i++){for(let j=0;j<3;j++)shoot(g,b.x,b.y,a+j*TAU/3,150);if(i%3===0)g.sfx('tick');a+=s*.2;yield .11}yield 1.2}],
  [function*(g,r,k,b){for(let j=0;j<3;j++){const a=r()*TAU;g.add(new Shockwave({x:400,y:400,warn:1.1*g.warn,v:205*g.spd,gaps:[{a,w:1},{a:a+PI,w:1}]}));yield 1.7*g.warn}yield 1},
   function*(g,r,k,b){for(let i=0;i<3;i++){const a=i/3*TAU+r();g.add(new Homing({x:400+Math.cos(a)*380,y:400+Math.sin(a)*380,warn:.9*g.warn,v:220*g.spd,turn:1.6,ang:0}));yield .5}yield 4}],
  [function*(g,r,k,b){g.add(new Spinner({x:400,y:400,arms:2,om:r.sign()*.55*g.spd,warn:1.3*g.warn,life:8,hub:46,flip:4}));yield 1.3*g.warn+.8;for(let i=0;i<5;i++){ring(g,b.x,b.y,9,130,r()*TAU);yield 1.25}yield 1},
   (g,r,k)=>P.orbits(g,r,k),function*(g,r,k,b){const s=r.sign();let a=r()*TAU;for(let i=0;i<44;i++){for(let j=0;j<4;j++)shoot(g,b.x,b.y,a+j*TAU/4,155,{curve:s*.22});if(i%3===0)g.sfx('tick');a+=s*.16;yield .12}yield 1.4}]]},
 mirror:{name:'MIRROR',title:'You, Rehearsed',hp:125,home:[400,160],echo:3,phases:[
  [(g,r,k)=>P.mirror(g,r,k-1),function*(g,r,k,b){for(let j=0;j<4;j++){b.to(S-g.player.x,Math.max(110,S-g.player.y));yield .55;const a=aim(g,b.x,b.y);for(let i=0;i<5;i++)shoot(g,b.x,b.y,a+(i-2)*.2,215);g.sfx('shoot');yield .45*g.warn}b.to(400,160);yield .8}],
  [(g,r,k)=>P.sweep(g,r,k),function*(g,r,k,b){const s=r.int(0,1)*2,m=r.range(230,570);for(let j=0;j<2;j++){g.add(new Wall({side:s,warn:1.2*g.warn,v:200*g.spd,gaps:[[m,190]]}));g.add(new Wall({side:s+1,warn:1.2*g.warn,v:200*g.spd,gaps:[[m,190]]}));yield 3.2*g.warn}yield 1}],
  [function*(g,r,k,b){for(let j=0;j<3;j++){const p=j%2,on=[];for(let i=0;i<25;i++)if((i%5+(i/5|0)+p)%2===0)on.push(i);g.add(new Tiles({on,warn:1.05*g.warn}));yield 1.15*g.warn;ring(g,b.x,b.y,9,160,r()*TAU);yield .3}yield 1},
   (g,r,k)=>P.crossfire(g,r,k+1),(g,r,k)=>P.mirror(g,r,k+1),(g,r,k)=>P.spiral(g,r,k)]]},
};
export const BOSS_IDS=Object.keys(B);
export const bossInfo=id=>B[id];
export class Boss{
  constructor(id,k,rng){const d=B[id];this.id=id;this.d=d;this.k=k;this.rng=rng;this.x=d.home[0];this.y=-120;this.tx=d.home[0];this.ty=d.home[1];this.hp=this.max=d.hp;this.phase=0;this.i=0;this.t=0;this.r=44;this.co=null;this.wait=2.4;this.flash=0;this.dead=false;
    // body behaves like a hazard so it can hurt and be grazed
    this.near=Infinity;this.cool=0;this.rearm=1.2;this.kind='boss'}
  to(x,y){this.tx=x;this.ty=y}
  disc(){return[this.x,this.y]}
  dist(x,y,a=0){return this.t+a<2.4?Infinity:Math.hypot(x-this.x,y-this.y)-this.r}
  // Online every attack rolls its own dice and all damage goes through the room, so the boss is the same for everyone.
  dice(g,j=0){return g.net?makeRng((g.seed^0x51ed270b)+g.wave*977+this.phase*131+this.i*17+j*7001):this.rng}
  damage(n){if(this.t<2.4||this.stun>0)return;if(this.net){this.net(n);this.flash=1;return}this.hp-=n;this.flash=1}
  update(dt,g){
    this.t+=dt;this.flash=Math.max(0,this.flash-dt*5);const q=1-Math.exp(-dt*3.2);this.x+=(this.tx-this.x)*q;this.y+=(this.ty-this.y)*q;
    if(this.stun>0){this.stun-=dt;return}
    if(this.t>2.4)this.hp-=dt*1.15;
    const ph=this.hp<=0?3:Math.min(2,Math.floor((1-this.hp/this.max)*3));
    if(ph>this.phase){this.phase=ph;this.co=null;this.i=0;g.clearHazards(true);g.sfx('bosshit');g.shake(16);g.hitStop(.12);
      if(ph===3){this.dead=true;return}this.stun=g.net?g.catchUp(1.5):1.5;this.wait=.2;this.to(...this.d.home);g.banner(['','PHASE 2','FINAL PHASE'][ph],this.d.name,1.6);return}
    this.wait-=dt;if(this.wait>0)return;
    if(!this.co){const l=this.d.phases[this.phase];const r=this.dice(g);this.co=l[this.i++%l.length](g,r,this.k,this)}
    const n=this.co.next();if(n.done){this.co=null;this.wait=g.qz(.55*g.warn)}else this.wait+=g.qz(n.value);
  }
  draw(c,g){
    const col=g.pal.hz,t=this.t,R=this.r;
    if(t<2.4){const p=t/2.4;c.strokeStyle=rgba(col,.35+.6*p);c.lineWidth=3;c.beginPath();c.arc(this.d.home[0],this.d.home[1],R+90*(1-p),0,TAU);c.stroke();c.fillStyle=rgba(col,.10+.16*p);c.beginPath();c.arc(this.d.home[0],this.d.home[1],R,0,TAU);c.fill()}
    c.save();c.translate(this.x,this.y);glow(c,0,0,R*3.4,col,.55+.35*this.flash);
    c.lineJoin='round';c.lineWidth=4;c.strokeStyle=this.flash>.5?style.core:col;c.fillStyle=g.pal.bg;
    const poly=(n,q,a)=>{c.beginPath();for(let i=0;i<n;i++)c.lineTo(Math.cos(a+i/n*TAU)*q,Math.sin(a+i/n*TAU)*q);c.closePath()};
    if(this.id==='prism'){poly(3,R*1.35,-PI/2+Math.sin(t)*.2);c.fill();c.stroke();poly(3,R*.72,PI/2-t);c.strokeStyle=style.core;c.stroke()}
    if(this.id==='forge'){poly(4,R*1.3,PI/4);c.fill();c.stroke();const s=10*Math.abs(Math.sin(t*2.4));c.strokeStyle=style.core;c.strokeRect(-R*.45,-R*.45+s*.4,R*.9,R*.9-s*.8);for(const x of[-1,1]){c.fillStyle=col;c.fillRect(x*R*1.25-6,-20+s,12,40)}}
    if(this.id==='warden'){for(let i=0;i<6;i++){c.save();c.rotate(i/6*TAU+t*.4);c.beginPath();c.moveTo(R*1.5,0);c.lineTo(R*.6,-10);c.lineTo(R*.6,10);c.closePath();c.fillStyle=col;c.fill();c.restore()}c.fillStyle=g.pal.bg;poly(6,R,t*.4);c.fill();c.stroke()}
    if(this.id==='abyss'){for(let i=0;i<4;i++){c.globalAlpha=1-i*.2;c.beginPath();c.ellipse(0,0,R*(1.35-i*.26),R*(1.35-i*.26)*(.8+.2*Math.sin(t*2+i)),t*.7+i,0,TAU);if(!i)c.fill();c.stroke()}c.globalAlpha=1}
    if(this.id==='mirror'){for(const s of[-1,1]){c.save();c.scale(s,1);c.beginPath();c.moveTo(4,-R*1.3);c.quadraticCurveTo(R*1.4,0,4,R*1.3);c.closePath();c.fill();c.stroke();c.restore()}}
    const a=Math.atan2(g.player.y-this.y,g.player.x-this.x);c.fillStyle=style.core;c.beginPath();c.arc(Math.cos(a)*9,Math.sin(a)*9,10,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.arc(Math.cos(a)*13,Math.sin(a)*13,4.5,0,TAU);c.fill();
    if(this.stun>0){c.strokeStyle=rgba(style.core,this.stun/1.5);c.lineWidth=3;c.beginPath();c.arc(0,0,R*1.5+80*(1.5-this.stun),0,TAU);c.stroke()}
    c.restore();
  }
}
