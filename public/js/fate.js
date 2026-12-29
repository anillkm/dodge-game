// Absolute Death and Absolute Life: 1 run in 1,000 each. The server draws the lot from the run's own ticket, so the chance is the same for everyone.
import {TAU,glow,rgba,style} from './draw.js';
import {T} from './lang.js';
import {drawSkin} from './cosmetics.js';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=x=>1-Math.pow(1-cl(x),3),H=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)},cos=Math.cos,sin=Math.sin;
const all=(c,f)=>{c.fillStyle=f;c.fillRect(-4000,-4000,8800,8800)};
const me=(c,g,k=1)=>{const p=g.player,o=g.cos;c.save();c.globalAlpha=1;drawSkin(c,o.skin,p.x,p.y,o.color,g.t,Math.atan2(p.fy,p.fx),k,{beat:0,graze:0,dash:0,mult:.3,enter:0});c.fillStyle='#07040f';c.beginPath();c.arc(p.x,p.y,5,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,3.4,0,TAU);c.fill();c.restore()};
const SCENE=7,END=9.4;
export class Death{
  constructor(g){this.g=g;this.t=0;this.near=0;this.gone=0;this.pulse=0;this.next=.9;this.gap=.62;this.cr=0;
    this.past=[...Array(style.fx?12:6)].map((_,i,l)=>g.past(Math.min(7.8,.5+i*7/l.length)));
    this.rays=[...Array(11)].map((_,i)=>{const a=i/11*TAU+H(i,1)*.4,p=[[400,400]];for(let r=70;r<1500;r+=70+H(i,r)*60){const b=a+(H(i,r+1)-.5)*.34;p.push([400+cos(b)*r,400+sin(b)*r])}return p});g.sfx('doom')}
  update(dt,inp){
    const g=this.g,p=g.player,x=p.x,y=p.y;this.t+=dt;const t=this.t;
    if(t<SCENE-.6){g.t+=dt;g.move(dt,{...inp,focus:t>4.5},true);inp.dash=false;this.gone+=Math.hypot(p.x-x,p.y-y)} // every step brings it closer
    this.near=cl(this.near+((t>1.6?cl((t-1.6)/4.6)*.75+cl(this.gone/2600)*.45:0)-this.near)*Math.min(1,dt*2.2),0,1.15);
    this.pulse*=Math.exp(-dt*4.5);if(t>this.next&&t<SCENE-.3){this.next=t+this.gap;this.gap*=1.24;this.pulse=1;g.sfx('thump')}
    if(!this.cr&&t>.55){this.cr=1;g.sfx('crack2');g.shake(16)}if(this.cr===1&&t>1.7){this.cr=2;g.sfx('eye');g.shake(10)}
    if(t>=END){g.killer='fate';g.run.fate='death';g.finish(false)}
  }
  over(c){
    const g=this.g,t=this.t,p=g.player,F=style.fx,o=ease((t-1.5)/1.7),R=170+330*this.near;c.save();
    c.globalCompositeOperation='saturation';c.globalAlpha=cl(t/.9);all(c,'#808080');c.globalCompositeOperation='source-over';c.globalAlpha=.55*cl((t-.4)/1.4);all(c,'#05030a');c.globalAlpha=1;
    // cracks, then the hole they leave
    if(t>.5){const q=cl((t-.5)/1.1),path=()=>{c.beginPath();for(const r of this.rays){const n=Math.max(2,Math.ceil(r.length*q));c.moveTo(...r[0]);for(let i=1;i<n;i++)c.lineTo(...r[i])}};c.lineJoin='round';path();c.strokeStyle='#000';c.lineWidth=9;c.stroke();path();c.strokeStyle='#e9e2ff';c.lineWidth=2.2;c.stroke()}
    if(o>0){c.save();c.beginPath();for(let i=0;i<22;i++){const a=i/22*TAU,r=o*(i%2?1:.8+.2*H(i,3))*(280+900*this.near+520*o);c.lineTo(400+cos(a)*r,400+sin(a)*r)}c.closePath();c.fillStyle='#030107';c.fill();c.strokeStyle='#8d84b5';c.lineWidth=3;c.stroke();c.clip();this.eye(c,400,400,R,cl((t-2.1)/1.1)*(1-.12*this.pulse));c.restore();
      if(F>1)for(let i=0;i<16;i++){const a=i/16*TAU+H(i,4),d=(300+900*this.near)*o*(.9+H(i,5)*.5)+o*120,z=16+H(i,6)*34;c.save();c.translate(400+cos(a)*d,400+sin(a)*d);c.rotate(a+t*(H(i,7)-.5));c.fillStyle='#171127';c.strokeStyle='#6d6496';c.lineWidth=2;c.beginPath();c.moveTo(-z,-z*.4);c.lineTo(z*.7,-z*.7);c.lineTo(z,z*.5);c.lineTo(-z*.5,z*.8);c.closePath();c.fill();c.stroke();c.restore()}}
    // everyone you were in the last seconds
    const k=ease((t-2.4)/2.6);if(k>0)this.past.forEach(([x,y],i)=>{const a=i/this.past.length*TAU+t*.35,r=210-150*cl((t-3.4)/2.6),X=x+(p.x+cos(a)*r-x)*k,Y=y+(p.y+sin(a)*r-y)*k;c.globalAlpha=.85*cl((t-2.4)*1.5);glow(c,X,Y,34,'#b7a6ff',.6);c.strokeStyle='#efe9ff';c.lineWidth=2.4;c.beginPath();c.arc(X,Y,13,0,TAU);c.stroke();c.fillStyle='#0a0614';c.beginPath();c.arc(X,Y,8,0,TAU);c.fill()});
    c.globalAlpha=1;if(t<SCENE-.1)me(c,g,1-.25*cl((t-4)/3));
    if(this.pulse>.02){const q=c.createRadialGradient(p.x,p.y,120,p.x,p.y,900);q.addColorStop(0,'rgba(120,0,20,0)');q.addColorStop(1,`rgba(120,0,20,${.5*this.pulse})`);all(c,q)}
    // the last thing seen: two lids and a line
    const s=ease((t-5.7)/1.05);if(s>0){const h=2600*(1-s);c.fillStyle='#000';c.fillRect(-4000,-4000,8800,4400-h/2);c.fillRect(-4000,400+h/2,8800,4400);const w=t<6.75?4400:4400*Math.pow(1-cl((t-6.75)/.5),3);if(w>1){c.globalAlpha=s;c.fillStyle='#fff';c.fillRect(400-w,398.6,w*2,2.8);glow(c,400,400,Math.min(500,w),'#ffffff',.35*s)}}
    if(t>SCENE+.5){c.globalAlpha=cl((t-SCENE-.5)/.7)*cl((END-t)/.35);c.fillStyle='#e8e4f2';c.font='500 33px Text, sans-serif';c.textAlign='center';c.fillText(T('This was not your fault.'),400,410)}
    c.restore();
  }
  eye(c,x,y,R,open){
    const g=this.g,p=g.player,dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)||1,m=Math.min(.34,d/900),ix=x+dx/d*R*m,iy=y+dy/d*R*m*.7,W=R*1.45,h=R*1.02*open,F=style.fx,lid=()=>{c.beginPath();c.moveTo(x-W,y);c.quadraticCurveTo(x,y-h*2,x+W,y);c.quadraticCurveTo(x,y+h*2,x-W,y);c.closePath()};
    glow(c,x,y,R*2.2,'#b81d3a',.30+.25*this.pulse);if(open<.02)return;c.save();lid();const q=c.createRadialGradient(x,y,R*.2,x,y,W);q.addColorStop(0,'#efe6da');q.addColorStop(.55,'#c9a9a0');q.addColorStop(1,'#3d0f1c');c.fillStyle=q;c.fill();c.clip();
    if(F){c.strokeStyle='#9c1f33';c.lineWidth=2;for(let i=0;i<(F>1?26:10);i++){const a=i/26*TAU*(F>1?1:2.6),r0=W*1.02;c.globalAlpha=.5;c.beginPath();c.moveTo(x+cos(a)*r0,y+sin(a)*r0*.8);let r=r0;for(let j=1;j<6;j++){r-=W*.075;const b=a+(H(i,j)-.5)*.22;c.lineTo(x+cos(b)*r,y+sin(b)*r*.8)}c.stroke()}c.globalAlpha=1}
    const I=R*.6;let z=c.createRadialGradient(ix,iy,I*.15,ix,iy,I);z.addColorStop(0,'#1a0206');z.addColorStop(.35,'#ff3b30');z.addColorStop(.72,'#a80f2a');z.addColorStop(1,'#1d0108');c.fillStyle=z;c.beginPath();c.arc(ix,iy,I,0,TAU);c.fill();
    if(F){c.lineWidth=1.6;for(let i=0,n=F>1?72:30;i<n;i++){const a=i/n*TAU,r1=I*(.36+.1*H(i,8)),r2=I*(.72+.24*H(i,9));c.globalAlpha=.55;c.strokeStyle=i%3?'#ffb089':'#ffe3b0';c.beginPath();c.moveTo(ix+cos(a)*r1,iy+sin(a)*r1);c.lineTo(ix+cos(a+.05)*r2,iy+sin(a+.05)*r2);c.stroke()}c.globalAlpha=1}
    // you are in there
    c.fillStyle='#000';c.beginPath();c.ellipse(ix,iy,I*(.2+.05*this.pulse),I*.62,0,0,TAU);c.fill();glow(c,ix,iy,I*.24,g.cos.color,.7);c.fillStyle=g.cos.color;c.beginPath();c.arc(ix,iy,I*.045,0,TAU);c.fill();c.globalAlpha=.75;c.fillStyle='#fff';c.beginPath();c.ellipse(ix-I*.34,iy-I*.4,I*.13,I*.08,-.6,0,TAU);c.fill();c.globalAlpha=1;
    c.restore();lid();c.strokeStyle='#12060c';c.lineWidth=R*.07;c.stroke();c.strokeStyle='#7c2438';c.lineWidth=3;c.stroke();
  }
}
const LIFE=3.7;
export class Life{
  constructor(g){this.g=g;this.t=0;this.h=0;this.way=[...Array(80)].map((_,i)=>g.past(i/79*2.6));this.from=g.hp;g.sfx('life')}
  update(dt){
    const g=this.g;this.t+=dt;g.t+=dt;const t=this.t,k=ease(t/2.3)*79,i=Math.min(78,Math.floor(k)),f=k-i,a=this.way[i],b=this.way[i+1];g.player.x=a[0]+(b[0]-a[0])*f;g.player.y=a[1]+(b[1]-a[1])*f;g.player.vx=g.player.vy=0;
    for(const h of g.hazards)if(h.vx!==undefined&&h.x!==undefined&&t<1.6){h.x-=h.vx*dt*1.3;h.y-=(h.vy||0)*dt*1.3}if(t>1.5&&g.hazards.length)g.clearHazards(true);
    if(t>1.5&&g.hp<g.s.maxHp&&t>1.5+this.h*Math.min(.32,1.5/g.s.maxHp)){this.h++;g.hp++;g.sfx('lifeheart',this.h)}
    if(t>=LIFE){g.hp=g.s.maxHp;g.run.life=1;g.fate=null;g.state='play';g.echoes=[];g.echoOn=0;g.echoClock=-5;g.main=g.light=null;g.gap=1.2;g.lgap=4;g.inv=2.5;g.acc=0;for(let i=0;i<960;i++)g.move(1/120,{},false);g.pulse(g.player.x,g.player.y,420);g.hooks.fate&&g.hooks.fate(null);g.banner('Absolute Life','Time changed its mind',2.6)}
  }
  over(c){
    const g=this.g,t=this.t,p=g.player,F=style.fx,a=cl(t/.5)*cl((LIFE-t)/.5);c.save();c.globalAlpha=.62*a;all(c,'#1c0f02');c.globalAlpha=1;
    glow(c,p.x,p.y,520+120*sin(t*2),'#ffb93d',.5*a);glow(c,p.x,p.y,190,'#fff1c4',.75*a);
    // the clock that runs the other way
    c.save();c.translate(p.x,p.y);for(let r=0;r<(F?3:1);r++){const q=230-r*62,n=[60,36,12][r];c.save();c.rotate(-t*(1.3+r*.9));c.strokeStyle=['#ffd35c','#fff1c4','#ffb93d'][r];c.globalAlpha=.75*a;c.lineWidth=2;c.beginPath();c.arc(0,0,q,0,TAU);c.stroke();for(let i=0;i<n;i++){const l=i%(n/12)?8:22;c.rotate(TAU/n);c.fillStyle=c.strokeStyle;c.fillRect(-1.5,-q,3,l)}c.restore()}c.restore();
    c.lineCap='round';c.strokeStyle='#ffe9ad';for(let i=0;i<78;i++){c.globalAlpha=.7*a*(1-i/90);c.lineWidth=2+7*(1-i/78);c.beginPath();c.moveTo(...this.way[i]);c.lineTo(...this.way[i+1]);c.stroke()}
    if(F)for(let i=0;i<(F>1?46:16);i++){const q=(H(i,1)+t*(.32+.2*H(i,2)))%1,b=H(i,3)*TAU+q*2.4,r=620*(1-q);c.globalAlpha=a*sin(q*Math.PI)*.95;c.save();c.translate(p.x+cos(b)*r,p.y+sin(b)*r);c.rotate(b+t);c.fillStyle=i%3?'#ffd35c':'#fffbe8';c.beginPath();c.ellipse(0,0,3+4*q,10+6*q,0,0,TAU);c.fill();c.restore()}
    for(let i=0;i<g.s.maxHp;i++){const on=i<g.hp,b=-Math.PI/2+(i-(g.s.maxHp-1)/2)*.36,x=p.x+cos(b)*88,y=p.y+sin(b)*88,z=on?11:8;c.globalAlpha=a*(on?1:.35);c.fillStyle=on?'#fffbe8':'#8a6a2c';c.beginPath();c.moveTo(x,y+z);c.bezierCurveTo(x-z*1.9,y-z*.4,x-z*.8,y-z*1.5,x,y-z*.5);c.bezierCurveTo(x+z*.8,y-z*1.5,x+z*1.9,y-z*.4,x,y+z);c.fill()}
    c.globalAlpha=1;me(c,g,1+.25*a);c.restore();
  }
}
