// Timed twists that arrive without warning mid-wave (well, with two seconds of it).
// ban: main patterns that would be unfair together with this twist. '*' pauses them all.
import {S,Bullet,Homing,Laser,Comet} from './hazards.js';
import {TAU,rgba,glow} from './draw.js';
const W4=['gates','pincer','collapse','tiles','rain','orbits','twins','tide','lattice','pendulum','shears'];
const PUSH=['pincer','twins','tide','lattice','pendulum'];
// Clouds are one soft sprite, stamped many times.
let puff=null;const cloud=()=>{if(puff)return puff;puff=document.createElement('canvas');puff.width=puff.height=128;const c=puff.getContext('2d'),q=c.createRadialGradient(64,64,6,64,64,64);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.5,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,128,128);return puff};
const arrow=(c,x,y,a,l)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-l,-l);c.lineTo(l*.4,0);c.lineTo(-l,l);c.stroke();c.restore()};
export const CH={
 overdrive:{name:'Overdrive',hint:'Everything speeds up',dur:9,ban:['pincer','collapse','shears','pendulum']},
 shrink:{name:'Closing In',hint:'The walls move in, then back out',dur:11,ban:W4.concat('spinner','shock','spiral')},
 mirror:{name:'Mirror Mirror',hint:'Your controls are flipped',dur:8,ban:['missiles','rain','collapse','pincer','twins','tide','shears','pendulum']},
 nodash:{name:'Grounded',hint:'No dashing',dur:10,ban:['pincer']},
 giant:{name:'Supersize',hint:'Bullets, missiles and comets are huge',dur:10,ban:['rain','spiral','orbits','mirror']},
 hunt:{name:'Missile Hunt',hint:'They all want you',dur:9,ban:'*',*gen(g,r){for(let i=0;i<9;i++){const s=r.int(0,3),q=r.range(80,720),[x,y]=[[10,q],[790,q],[q,10],[q,790]][s];g.add(new Homing({x,y,warn:.9*g.warn,v:(205+g.k*5)*g.spd,turn:1.35,life:3.1,ang:0}));yield 1}}},
 dark:{name:'Blackout',hint:'Only the glow around you stays on',dur:9,ban:['collapse','tiles','lattice']},
 swarm:{name:'Echo Swarm',hint:'Three of your pasts at once',dur:9,ban:['pincer']},
 quota:{name:'Graze Quota',hint:g=>`Graze ${g.need} hazards in time`,dur:11,goal:1,start(g,e){e.need=g.need;e.have=0}},
 zone:{name:'Hold the Zone',hint:'Stay inside the moving circle',dur:10,ban:['collapse','tiles','pincer','gates','tide','lattice','pendulum','shears'],goal:1,start(g,e){e.r=128;e.a=g.rngFx()*TAU;e.out=0;this.step(g,e,0)},
  step(g,e,dt){e.a+=dt*.5;e.x=400+Math.cos(e.a)*190;e.y=400+Math.sin(e.a*1.7)*190;const p=g.player;if(e.dur-e.t>1.6&&Math.hypot(p.x-e.x,p.y-e.y)>e.r){e.out+=dt;if(e.out>2.5)e.fail=true}},
  draw(c,g,e){const f=1-e.out/2.5;c.strokeStyle=rgba(g.pal.safe,.9);c.lineWidth=5;c.beginPath();c.arc(e.x,e.y,e.r,-Math.PI/2,-Math.PI/2+TAU*Math.max(.001,f));c.stroke();c.fillStyle=rgba(g.pal.safe,.13);c.beginPath();c.arc(e.x,e.y,e.r,0,TAU);c.fill()}},
 rhythm:{name:'On the Beat',hint:'Beams land with the music. Feel it',dur:11,ban:'*',beat:1,*gen(g,r){const b=60/g.bpm,L=r.pick([[0,2,4,1,3,0,2,4],[0,1,2,3,4,3,2,1],[2,0,4,2,1,3,2,0]]);let v=r()<.5;for(let i=0;i<18;i++){const k=L[i%8];for(const q of[k,(k+2)%5])g.add(Object.assign(new Laser({x:v?80+q*160:400,y:v?400:80+q*160,ang:v?Math.PI/2:0,w:78,warn:b*2,active:Math.min(.2,b*.45)}),{nq:1}));if(i%8===7)v=!v;yield b}}},
 zerog:{name:'Zero Gravity',hint:'You drift. Steer early',dur:9,ban:[...PUSH,'shears']},
 storm:{name:'Bullet Storm',hint:'Slow rain from every side',dur:9,ban:['rain','spiral','rings','mirror'],*gen(g,r){for(let i=0;i<40;i++){const s=r.int(0,3),q=r.range(0,S),a=[0,Math.PI,Math.PI/2,-Math.PI/2][s]+r.range(-.35,.35);g.add(new Bullet({x:[0,S,q,q][s],y:[q,q,0,S][s],vx:Math.cos(a)*125,vy:Math.sin(a)*125,r:7}));yield .2}}},
 slowmo:{name:'Slow Motion',hint:'Hazards crawl, points double',dur:8},
 wind:{name:'Crosswind',hint:'Something pushes you around',dur:10,ban:PUSH,start(g,e){e.dir=g.rngFx()*TAU},step(g,e){if(e.t<e.dur*.45&&!e.turn){e.turn=1;e.dir+=Math.PI*.8}},
  draw(c,g,e){c.strokeStyle=rgba(g.pal.accent,.3);c.lineWidth=2.5;c.lineCap='round';const x=Math.cos(e.dir),y=Math.sin(e.dir);for(let i=0;i<20;i++){const l=40+i%3*30,q=((g.t*(260+i%4*70)+i*137)%1200)-200,o=(i*173)%1000-500;const X=400+x*(q-400)-y*o,Y=400+y*(q-400)+x*o;c.beginPath();c.moveTo(X,Y);c.lineTo(X+x*l,Y+y*l);c.stroke()}}},
 floor:{name:'Hot Floor',hint:'Stand still and it erupts',dur:10,ban:['collapse']},
 still:{name:'Stopwatch',hint:'Time moves when you move',dur:10},
 orbs:{name:'Orb Rush',hint:'Grab at least 6 orbs',dur:12,goal:1,start(g,e){e.o=[];e.have=0;e.need=6;e.n=0;e.w=0},step(g,e,dt){e.w-=dt;if(e.w<=0&&e.n<10){e.w=.9;e.n++;e.o.push({x:110+g.rngFx()*580,y:110+g.rngFx()*580,t:0})}for(const o of e.o){o.t+=dt;if(Math.hypot(o.x-g.player.x,o.y-g.player.y)<34){o.got=1;e.have++;g.gain(150,false);g.sfx('orb',e.have%4);g.burst(o.x,o.y,'#ffe14d',10)}}e.o=e.o.filter(o=>!o.got&&o.t<5)},
  draw(c,g,e){for(const o of e.o){const f=Math.min(1,o.t*4)*(o.t>4?.5+.5*Math.sin(o.t*30):1);glow(c,o.x,o.y,42*f,'#ffe14d',.9);c.fillStyle='#ffe14d';c.strokeStyle='#7a5b00';c.lineWidth=2;c.beginPath();const s=11*f;c.moveTo(o.x,o.y-s*1.3);c.lineTo(o.x+s,o.y);c.lineTo(o.x,o.y+s*1.3);c.lineTo(o.x-s,o.y);c.closePath();c.fill();c.stroke()}}},
 // ---- second set ----
 gusts:{name:'Gusts',hint:'Follow the arrows, then brace',dur:11,ban:PUSH,start(g,e){e.dir=g.rngFx()*TAU;e.p=0},step(g,e,dt){e.p+=dt;if(e.p>=2.2){e.p-=2.2;e.dir+=Math.PI*(.6+g.rngFx()*.8)}},on:e=>e.p>1.1,
  draw(c,g,e){const on=e.p>1.1,f=on?1-(e.p-1.1)/1.1*.5:e.p/1.1;c.strokeStyle=rgba(g.pal.accent,on?.5*f:.14+.2*f);c.lineWidth=on?6:4;c.lineCap='round';const m=on?(e.p-1.1)*420:0;for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=((80+i*160+Math.cos(e.dir)*m)%S+S)%S,y=((80+j*160+Math.sin(e.dir)*m)%S+S)%S;arrow(c,x,y,e.dir,16)}}},
 conveyor:{name:'Conveyor',hint:'The floor carries you sideways',dur:11,ban:[...PUSH,'gates','collapse'],start(g,e){e.s=g.rngFx()<.5?1:-1},
  draw(c,g,e){const p=g.pal.accent;for(let j=0;j<5;j++){const d=(j%2?-1:1)*e.s;c.fillStyle=rgba(p,j%2?.05:.09);c.fillRect(0,j*160,S,160);c.strokeStyle=rgba(p,.3);c.lineWidth=4;c.lineCap='round';for(let i=-1;i<7;i++)arrow(c,((i*150+d*g.t*80)%900+900)%900-50,j*160+80,d>0?0:Math.PI,18)}}},
 whirl:{name:'Whirlpool',hint:'The current circles. Swim with it',dur:11,ban:PUSH,start(g,e){e.s=g.rngFx()<.5?1:-1},
  draw(c,g,e){c.strokeStyle=rgba(g.pal.accent,.26);c.lineWidth=4;c.lineCap='round';for(let k=0;k<5;k++)for(let i=0;i<4;i++){const r=90+k*85,a=e.s*(g.t*80/r)+i*TAU/4+k*.8;c.beginPath();c.arc(400,400,r,a,a+.6);c.stroke()}}},
 fog:{name:'Fog Bank',hint:'Clouds drift in. Watch for shapes',dur:10,ban:['collapse','tiles','lattice','rain'],start(g,e){e.o=Array.from({length:7},()=>[g.rngFx()*S,g.rngFx()*S,150+g.rngFx()*90,(g.rngFx()-.5)*60])}},
 spotlight:{name:'Spotlight',hint:'A moving light shows the way',dur:10,ban:['collapse','tiles','lattice'],start(g,e){e.a=g.rngFx()*TAU;this.step(g,e,0)},step(g,e,dt){e.a+=dt*.7;e.x=400+Math.cos(e.a)*230;e.y=400+Math.sin(e.a*1.6)*230}},
 warp:{name:'Time Warp',hint:'Hazards speed up and slow down in waves',dur:10,ban:['pincer','collapse','shears','rain']},
 big:{name:'Growth Spurt',hint:'You are bigger. Points +50%',dur:10,ban:['pincer','twins','rain','gates','lattice','spiral','orbits']},
 relay:{name:'Relay',hint:'Touch 5 rings before time runs out',dur:13,goal:1,ban:['collapse','tiles','tide','lattice','pincer'],start(g,e){e.need=5;e.have=0;e.put=()=>{let i=0;do{e.x=110+g.rngFx()*580;e.y=110+g.rngFx()*580}while(Math.hypot(e.x-g.player.x,e.y-g.player.y)<220&&++i<20)};e.put()},step(g,e){if(Math.hypot(e.x-g.player.x,e.y-g.player.y)<40&&e.have<e.need){e.have++;g.gain(180,false);g.sfx('orb',e.have%4);g.burst(e.x,e.y,g.pal.safe,12);e.put()}},
  draw(c,g,e){const q=1+.12*Math.sin(g.t*7),p=g.player;glow(c,e.x,e.y,70,g.pal.safe,.7);c.strokeStyle=g.pal.safe;c.lineWidth=6;c.beginPath();c.arc(e.x,e.y,30*q,0,TAU);c.stroke();c.lineWidth=2;c.globalAlpha=.4;c.setLineDash([4,12]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(e.x,e.y);c.stroke();c.setLineDash([]);c.globalAlpha=1}},
 fireworks:{name:'Fireworks',hint:'Shells burst into rings',dur:11,ban:'*',*gen(g,r){for(let i=0;i<9;i++){const x=r.range(120,680),v=r.range(250,390);g.add(new Bullet({x,y:S+20,vx:r.range(-30,30),vy:-v,r:11,split:{at:1.45,n:11,v:135*g.spd}}));g.sfx('shoot');yield 1}}},
 pinball:{name:'Pinball',hint:'Balls bounce off every wall',dur:11,ban:['pincer','collapse','tiles','twins','spinner','comet','lattice','tide','pendulum','orbits','shears'],*gen(g,r){for(let i=0;i<4;i++){const s=i%4,q=r.range(120,680),[x,y]=[[40,q],[760,q],[q,40],[q,760]][s],a=[0,Math.PI,Math.PI/2,-Math.PI/2][s]+r.range(-.7,.7),v=(195+g.k*4)*g.spd;g.add(new Comet({x,y,r:22,vx:Math.cos(a)*v,vy:Math.sin(a)*v,warn:1.1*g.warn,life:8-i*.5}));yield .5}}},
};
// Clouds and moving light are painted over the arena. Hazards are then drawn faintly on top, so nothing hits from nowhere.
export function veil(c,g){let on=false;for(const e of g.ev){const f=Math.min(1,(e.dur-e.t)*1.5,e.t*2);if(f<=0)continue;
  if(e.id==='fog'){on=true;const s=cloud();c.globalAlpha=.8*f;for(const o of e.o){const x=((o[0]+g.t*o[3])%1100+1100)%1100-150;for(const[a,b,z]of[[0,0,1],[-.5,.2,.75],[.5,.15,.8]])c.drawImage(s,x+(a-z)*o[2],o[1]+(b-z)*o[2],o[2]*2*z,o[2]*2*z)}c.globalAlpha=1}
  if(e.id==='spotlight'){on=true;const q=c.createRadialGradient(e.x,e.y,120,e.x,e.y,270);q.addColorStop(0,'rgba(3,2,8,0)');q.addColorStop(1,`rgba(3,2,8,${.82*f})`);c.fillStyle=q;c.fillRect(-60,-60,S+120,S+120);c.strokeStyle=rgba(g.pal.accent,.35*f);c.lineWidth=3;c.beginPath();c.arc(e.x,e.y,190,0,TAU);c.stroke()}}return on}
// Extra push on the player from the floor or the air, in units per second.
export function push(g,x,y){let u=0,v=0;for(const e of g.ev){if(e.id==='gusts'&&e.p>1.1){u+=Math.cos(e.dir)*120;v+=Math.sin(e.dir)*120}else if(e.id==='conveyor')u+=(Math.floor(Math.min(799,Math.max(0,y))/160)%2?-80:80)*e.s;else if(e.id==='whirl'){const dx=x-400,dy=y-400,d=Math.hypot(dx,dy)||1,f=80*Math.min(1,d/90)*e.s;u-=dy/d*f;v+=dx/d*f}}return[u,v]}
export const CH_IDS=Object.keys(CH);
// Pairs that stay fair together. Only used deep into a run.
export const PAIRS=[['overdrive','orbs'],['zerog','slowmo'],['giant','slowmo'],['dark','slowmo'],['wind','orbs'],['nodash','orbs'],['swarm','slowmo'],['floor','quota'],['mirror','slowmo'],['storm','slowmo'],['conveyor','orbs'],['fog','slowmo'],['whirl','quota'],['fireworks','slowmo'],['spotlight','slowmo'],['gusts','orbs']];
// First wave each twist may appear in, so the early game stays gentle.
export const FROM={slowmo:2,orbs:2,quota:2,nodash:2,storm:3,rhythm:3,floor:3,dark:4,giant:4,wind:4,shrink:4,zone:4,swarm:5,zerog:5,hunt:5,still:5,overdrive:6,mirror:7,relay:2,fireworks:3,conveyor:3,pinball:4,fog:4,whirl:5,gusts:5,big:5,spotlight:6,warp:6};
