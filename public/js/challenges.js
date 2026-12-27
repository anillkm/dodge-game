// Timed twists that arrive without warning mid-wave (well, with two seconds of it).
// ban: main patterns that would be unfair together with this twist. '*' pauses them all.
import {S,Bullet,Homing,Laser} from './hazards.js';
import {TAU,rgba,glow} from './draw.js';
const W4=['gates','pincer','collapse','tiles','rain','orbits','twins'];
export const CH={
 overdrive:{name:'Overdrive',hint:'Everything speeds up',dur:9,ban:['pincer','collapse']},
 shrink:{name:'Closing In',hint:'The walls move in, then back out',dur:11,ban:W4.concat('spinner','shock','spiral')},
 mirror:{name:'Mirror Mirror',hint:'Your controls are flipped',dur:8,ban:['missiles','rain','collapse','pincer','twins']},
 nodash:{name:'Grounded',hint:'No dashing',dur:10,ban:['pincer']},
 giant:{name:'Supersize',hint:'Bullets, missiles and comets are huge',dur:10,ban:['rain','spiral','orbits','mirror']},
 hunt:{name:'Missile Hunt',hint:'They all want you',dur:9,ban:'*',*gen(g,r){for(let i=0;i<9;i++){const s=r.int(0,3),q=r.range(80,720),[x,y]=[[10,q],[790,q],[q,10],[q,790]][s];g.add(new Homing({x,y,warn:.9*g.warn,v:(205+g.k*5)*g.spd,turn:1.35,life:3.1,ang:0}));yield 1}}},
 dark:{name:'Blackout',hint:'Only the glow around you stays on',dur:9,ban:['collapse','tiles']},
 swarm:{name:'Echo Swarm',hint:'Three of your pasts at once',dur:9,ban:['pincer']},
 quota:{name:'Graze Quota',hint:g=>`Graze ${g.need} hazards in time`,dur:11,goal:1,start(g,e){e.need=g.need;e.have=0}},
 zone:{name:'Hold the Zone',hint:'Stay inside the moving circle',dur:10,ban:['collapse','tiles','pincer','gates'],goal:1,start(g,e){e.r=128;e.a=g.rngFx()*TAU;e.out=0;this.step(g,e,0)},
  step(g,e,dt){e.a+=dt*.5;e.x=400+Math.cos(e.a)*190;e.y=400+Math.sin(e.a*1.7)*190;const p=g.player;if(e.dur-e.t>1.6&&Math.hypot(p.x-e.x,p.y-e.y)>e.r){e.out+=dt;if(e.out>2.5)e.fail=true}},
  draw(c,g,e){const f=1-e.out/2.5;c.strokeStyle=rgba(g.pal.safe,.9);c.lineWidth=5;c.beginPath();c.arc(e.x,e.y,e.r,-Math.PI/2,-Math.PI/2+TAU*Math.max(.001,f));c.stroke();c.fillStyle=rgba(g.pal.safe,.13);c.beginPath();c.arc(e.x,e.y,e.r,0,TAU);c.fill()}},
 rhythm:{name:'On the Beat',hint:'Beams land with the music. Feel it',dur:11,ban:'*',beat:1,*gen(g,r){const b=60/g.bpm,L=r.pick([[0,2,4,1,3,0,2,4],[0,1,2,3,4,3,2,1],[2,0,4,2,1,3,2,0]]);let v=r()<.5;for(let i=0;i<18;i++){const k=L[i%8];for(const q of[k,(k+2)%5])g.add(Object.assign(new Laser({x:v?80+q*160:400,y:v?400:80+q*160,ang:v?Math.PI/2:0,w:78,warn:b*2,active:Math.min(.2,b*.45)}),{nq:1}));if(i%8===7)v=!v;yield b}}},
 zerog:{name:'Zero Gravity',hint:'You drift. Steer early',dur:9,ban:['pincer','twins']},
 storm:{name:'Bullet Storm',hint:'Slow rain from every side',dur:9,ban:['rain','spiral','rings','mirror'],*gen(g,r){for(let i=0;i<40;i++){const s=r.int(0,3),q=r.range(0,S),a=[0,Math.PI,Math.PI/2,-Math.PI/2][s]+r.range(-.35,.35);g.add(new Bullet({x:[0,S,q,q][s],y:[q,q,0,S][s],vx:Math.cos(a)*125,vy:Math.sin(a)*125,r:7}));yield .2}}},
 slowmo:{name:'Slow Motion',hint:'Hazards crawl, points double',dur:8},
 wind:{name:'Crosswind',hint:'Something pushes you around',dur:10,ban:['pincer','twins'],start(g,e){e.dir=g.rngFx()*TAU},step(g,e){if(e.t<e.dur*.45&&!e.turn){e.turn=1;e.dir+=Math.PI*.8}},
  draw(c,g,e){c.strokeStyle=rgba(g.pal.accent,.3);c.lineWidth=2.5;c.lineCap='round';const x=Math.cos(e.dir),y=Math.sin(e.dir);for(let i=0;i<20;i++){const l=40+i%3*30,q=((g.t*(260+i%4*70)+i*137)%1200)-200,o=(i*173)%1000-500;const X=400+x*(q-400)-y*o,Y=400+y*(q-400)+x*o;c.beginPath();c.moveTo(X,Y);c.lineTo(X+x*l,Y+y*l);c.stroke()}}},
 floor:{name:'Hot Floor',hint:'Stand still and it erupts',dur:10,ban:['collapse']},
 still:{name:'Stopwatch',hint:'Time moves when you move',dur:10},
 orbs:{name:'Orb Rush',hint:'Grab at least 6 orbs',dur:12,goal:1,start(g,e){e.o=[];e.have=0;e.need=6;e.n=0;e.w=0},step(g,e,dt){e.w-=dt;if(e.w<=0&&e.n<10){e.w=.9;e.n++;e.o.push({x:110+g.rngFx()*580,y:110+g.rngFx()*580,t:0})}for(const o of e.o){o.t+=dt;if(Math.hypot(o.x-g.player.x,o.y-g.player.y)<34){o.got=1;e.have++;g.gain(150,false);g.sfx('orb',e.have%4);g.burst(o.x,o.y,'#ffe14d',10)}}e.o=e.o.filter(o=>!o.got&&o.t<5)},
  draw(c,g,e){for(const o of e.o){const f=Math.min(1,o.t*4)*(o.t>4?.5+.5*Math.sin(o.t*30):1);glow(c,o.x,o.y,42*f,'#ffe14d',.9);c.fillStyle='#ffe14d';c.strokeStyle='#7a5b00';c.lineWidth=2;c.beginPath();const s=11*f;c.moveTo(o.x,o.y-s*1.3);c.lineTo(o.x+s,o.y);c.lineTo(o.x,o.y+s*1.3);c.lineTo(o.x-s,o.y);c.closePath();c.fill();c.stroke()}}},
};
export const CH_IDS=Object.keys(CH);
// Pairs that stay fair together. Only used deep into a run.
export const PAIRS=[['overdrive','orbs'],['zerog','slowmo'],['giant','slowmo'],['dark','slowmo'],['wind','orbs'],['nodash','orbs'],['swarm','slowmo'],['floor','quota'],['mirror','slowmo'],['storm','slowmo']];
// First wave each twist may appear in, so the early game stays gentle.
export const FROM={slowmo:2,orbs:2,quota:2,nodash:2,storm:3,rhythm:3,floor:3,dark:4,giant:4,wind:4,shrink:4,zone:4,swarm:5,zerog:5,hunt:5,still:5,overdrive:6,mirror:7};
