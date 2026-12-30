// Attack patterns as generators: `yield n` waits n seconds of game time.
// g = game, r = seeded rng, k = intensity (0 = first wave, about 6 = brutal).
import {S,Laser,Bullet,Marker,Shockwave,Wall,Spinner,Homing,Blast,Collapse,Tiles,Comet,Orbiter} from './hazards.js';
import {makeRng} from './rng.js';
import {Pendulum,Lattice,Boomerang,Shears,Fuse,Tide} from './hazards2.js';
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,mn=Math.min;
export const aim=(g,x,y,lead=0)=>Math.atan2(g.player.y+g.player.vy*lead-y,g.player.x+g.player.vx*lead-x);
export const shoot=(g,x,y,a,v,o={})=>g.add(new Bullet({x,y,vx:Math.cos(a)*v*g.spd,vy:Math.sin(a)*v*g.spd,...o}));
export const ring=(g,x,y,n,v,off=0,o={})=>{for(let i=0;i<n;i++)shoot(g,x,y,off+i/n*TAU,v,o);g.sfx('shoot')};
// Online the tries that depend on where a player stands use their own dice, so the next attack stays the same for everyone.
const own=(g,r)=>g.net?makeRng(r()*4294967296>>>0):r;
const far=(g,r,min=250,lo=90,hi=S-90)=>{r=own(g,r);let x,y,i=0;do{x=r.range(lo,hi);y=r.range(lo,hi)}while(Math.hypot(x-g.player.x,y-g.player.y)<min&&++i<30);return[x,y]};
const edge=(g,r)=>{r=own(g,r);let p,i=0;do{const s=r.int(0,3),q=r.range(80,S-80);p=[[8,q],[S-8,q],[q,8],[q,S-8]][s]}while(Math.hypot(p[0]-g.player.x,p[1]-g.player.y)<260&&++i<20);return p};

export const P={
  *lanes(g,r,k){ // parallel beams, then the lanes between them
    const n=mn(3+Math.floor(k/2),5),gap=S/n,rounds=2+(k>2?1:0);let v=r()<.5;const o=r.range(0,gap);
    for(let j=0;j<rounds;j++){for(let i=-1;i<=n;i++){const q=(o+(j%2)*gap/2)+i*gap;if(q>-30&&q<S+30)g.add(new Laser({x:v?q:400,y:v?400:q,ang:v?Math.PI/2:0,w:30,warn:1.05*g.warn}))}yield 1.1*g.warn+.15;if(k>1.5&&j%2)v=!v}
  },
  *sweep(g,r,k){ // beams marching across the arena
    const n=8,v=r()<.5,dir=r()<.5,ga=.24*g.warn;for(let i=0;i<n;i++){const q=(dir?i+.5:n-i-.5)*S/n;g.add(new Laser({x:v?q:400,y:v?400:q,ang:v?Math.PI/2:0,w:54,warn:.95*g.warn,active:.2}));yield ga}yield .9*g.warn;
  },
  *crossfire(g,r,k){const n=4+Math.floor(k*.8);let a=r()*TAU;for(let i=0;i<n;i++){g.add(new Laser({x:g.player.x,y:g.player.y,ang:a,w:24,warn:.85*g.warn,active:.3}));a+=r.range(.7,1.5);yield cl(.62-k*.04,.34,.7)*g.warn}yield .8},
  *star(g,r,k){const[x,y]=[r.range(280,520),r.range(280,520)],n=mn(3+Math.floor(k/2),5);let a=r()*TAU;for(let j=0;j<3;j++){for(let i=0;i<n;i++)g.add(new Laser({x,y,ang:a+i*Math.PI/n,w:26,warn:1.05*g.warn}));yield 1.2*g.warn;a+=Math.PI/n/2}},
  *rings(g,r,k){const n=3+Math.floor(k/3);for(let j=0;j<n;j++){const[x,y]=far(g,r);g.add(new Marker({x,y,warn:.8*g.warn}));yield .8*g.warn;const m=Math.floor(cl(11+k*1.2,11,18)),o=r()*TAU;ring(g,x,y,m,150+k*8,o);if(k>2){yield .45;ring(g,x,y,m,150+k*8,o+Math.PI/m)}yield .55*g.warn}yield 1.2},
  *spiral(g,r,k){const x=r.range(330,470),y=r.range(330,470),arms=2+(k>2?1:0)+(k>5?1:0),s=r.sign();g.add(new Marker({x,y,warn:1.1*g.warn,hold:3.6,r:32}));yield 1.1*g.warn;let a=r()*TAU;for(let i=0;i<34;i++){for(let j=0;j<arms;j++)shoot(g,x,y,a+j/arms*TAU,140+k*7);if(i%3===0)g.sfx('tick');a+=s*.23;yield .105}yield 1.6},
  *fan(g,r,k){const n=3+Math.floor(k/2);for(let j=0;j<n;j++){const[x,y]=edge(g,r);g.add(new Marker({x,y,warn:.75*g.warn,follow:true}));yield .75*g.warn;const m=mn(5+Math.floor(k/2),9),a=aim(g,x,y,g.lead);for(let i=0;i<m;i++)shoot(g,x,y,a+(i-(m-1)/2)*.2,215+k*9);g.sfx('shoot');yield .4*g.warn}yield 1.1},
  *rain(g,r,k){ // curtain with a drifting opening
    const v=r.int(0,3),col=13;let gap=r.range(3,9),dg=r.sign()*.75;const rows=7+Math.floor(k*.7),sp=160+k*7;for(let i=0;i<4;i++)g.add(new Marker({x:[100+i*200,100+i*200,10,S-10][v],y:[10,S-10,100+i*200,100+i*200][v],warn:.9*g.warn,r:18}));yield .9*g.warn;
    for(let j=0;j<rows;j++){for(let i=0;i<=col;i++){if(Math.abs(i-gap)<1.75)continue;const q=i*S/col,x=[q,q,-10,S+10][v],y=[-10,S+10,q,q][v];shoot(g,x,y,[Math.PI/2,-Math.PI/2,0,Math.PI][v],sp)}g.sfx('tick');gap+=dg;if(gap<2||gap>col-2)dg*=-1;yield 98/sp/g.spd*1.0}yield 2.2},
  *shock(g,r,k){const n=2+Math.floor(k/2.5);for(let j=0;j<n;j++){const[x,y]=far(g,r,220,120,S-120),a=r()*TAU,ng=k>4?2:3,w=cl(1.15-k*.05,.85,1.2),gaps=[];for(let i=0;i<ng;i++)gaps.push({a:a+i/ng*TAU,w});g.add(new Shockwave({x,y,warn:1.15*g.warn,v:(185+k*7)*g.spd,gaps}));yield 1.75*g.warn}yield 1.4},
  *gates(g,r,k){let s=r.int(0,3),m=r.range(200,600);const n=3+Math.floor(k/3),w=cl(185-k*8,135,185);for(let j=0;j<n;j++){m=cl(m+r.sign()*r.range(110,230),130,S-130);g.add(new Wall({side:s,warn:1.1*g.warn,v:(215+k*8)*g.spd,gaps:[[m,w]]}));yield 1.55*g.warn}yield 2.2},
  *pincer(g,r,k){const n=2+(k>3?1:0);for(let j=0;j<n;j++){const v=r()<.5?0:2,m=r.range(180,620),w=cl(200-k*8,145,200);g.add(new Wall({side:v,warn:1.25*g.warn,v:200*g.spd,gaps:[[m,w]]}));g.add(new Wall({side:v+1,warn:1.25*g.warn,v:200*g.spd,gaps:[[m,w]]}));yield 3.4*g.warn}yield 1.6},
  *spinner(g,r,k){const arms=2+(k>1.5?1:0)+(k>5?1:0),s=r.sign();g.add(new Spinner({arms,om:s*cl(.62+k*.05,.6,.9)*g.spd,ang:r()*TAU,warn:1.4*g.warn,life:7,flip:k>2?3.4:null}));yield 1.4*g.warn+7.3},
  *twins(g,r,k){const s=r.sign(),o=r()<.5;for(const i of[0,1])g.add(new Spinner({x:o?210+i*380:400,y:o?400:210+i*380,len:215,arms:2+(k>3?1:0),om:s*(i?-1:1)*cl(1+k*.05,1,1.3)*g.spd,ang:r()*TAU,warn:1.3*g.warn,life:6.5,hub:20}));yield 1.3*g.warn+3;if(k>1)yield*P.fan(g,r,0);else yield 3.5},
  *missiles(g,r,k){const n=2+Math.floor(k/2);for(let i=0;i<n;i++){const[x,y]=edge(g,r);g.add(new Homing({x,y,warn:.9*g.warn,v:(215+k*7)*g.spd,turn:1.55+k*.05,ang:0}));yield 1.05*g.warn}yield 3},
  *blasts(g,r,k){const n=6+Math.floor(k*1.2);for(let i=0;i<n;i++){const l=g.lead*r();g.add(new Blast({x:cl(g.player.x+g.player.vx*l,40,S-40),y:cl(g.player.y+g.player.vy*l,40,S-40),r:78,warn:.92*g.warn}));if(k>2){const[x,y]=far(g,r,100);g.add(new Blast({x,y,r:78,warn:.92*g.warn}))}yield cl(.56-k*.025,.36,.6)*g.warn}yield 1},
  *collapse(g,r,k){const x=r.range(210,590),y=r.range(210,590),a=r()*TAU,m=k>2.5?38:0;g.add(new Collapse({x,y,r1:cl(165-k*5,130,165),warn:1.7*g.warn,mx:Math.cos(a)*m,my:Math.sin(a)*m}));yield 1.7*g.warn+2;if(k>1.5){for(let i=0;i<2+(k>4?1:0);i++){const an=r()*TAU;g.add(new Laser({x:x+Math.cos(an)*30,y:y+Math.sin(an)*30,ang:an+Math.PI/2,w:22,warn:.85*g.warn,active:.25}));yield .8*g.warn}}else yield 2;yield 1.5},
  *tiles(g,r,k){let p=r.int(0,1);const n=4+Math.floor(k/3);for(let j=0;j<n;j++){const on=[];for(let i=0;i<25;i++)if((i%5+(i/5|0)+p)%2===0||(k>3&&r()<.1&&i!==12))on.push(i);g.add(new Tiles({on,warn:1.05*g.warn}));p^=1;yield 1.3*g.warn}},
  *comet(g,r,k){const n=1+(k>2.5?1:0);for(let i=0;i<n;i++){const[x,y]=far(g,r,300,60,S-60),a=r.range(.35,1.2)+r.int(0,3)*Math.PI/2,v=(235+k*9)*g.spd;g.add(new Comet({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,warn:1.1*g.warn}));yield .5}yield 5},
  // ---- second family ----
  *pendulum(g,r,k){const s=r.int(0,3),at=r.range(300,500),b=[0,Math.PI,Math.PI/2,-Math.PI/2][s],two=k>4.5;g.add(new Pendulum({x:[-40,S+40,at,at][s],y:[at,at,-40,S+40][s],base:b,amp:r.sign()*.78,len:cl(580+k*8,580,640),om:(1+k*.045)*g.spd,warn:1.7*Math.max(.82,g.warn),life:6.6}));yield 1.7*Math.max(.82,g.warn)+(two?1.6:1);for(let i=0;i<(two?2:1);i++){yield*P.fan(g,r,0);if(k<2)break}yield 1.6},
  *lattice(g,r,k){const sp=cl(236-k*7,186,236);g.add(new Lattice({ang:r()*Math.PI/2,sp,sets:k>2.2?2:1,off:[r()*sp,r()*sp],amp:62+Math.min(20,k*3),om:(1.05+k*.03)*g.spd,warn:1.5*g.warn,life:k>4?5.6:4.8}));yield 1.5*g.warn+1.2;if(k>3)for(let i=0;i<2;i++){g.add(new Blast({x:g.player.x,y:g.player.y,r:60,warn:1.05*g.warn}));yield 1.3}else yield 2.4;yield 2},
  *boomerang(g,r,k){const n=3+Math.floor(k/1.6);for(let i=0;i<n;i++){const[x,y]=edge(g,r),a=aim(g,x,y),d=Math.hypot(g.player.x-x,g.player.y-y);for(const s of k>3.5?[-1,1]:[r.sign()])g.add(new Boomerang({x,y,ang:a+s*r.range(.1,.3),len:cl(d*1.25,380,700),wide:s*r.range(110,190),time:cl(2.8-k*.08,2.1,2.8)/g.spd,warn:1.05*g.warn}));yield .85*g.warn}yield 2.6},
  *shears(g,r,k){const n=3+Math.floor(k/2.5);for(let i=0;i<n;i++){const[x,y]=edge(g,r);g.add(new Shears({x,y,ang:aim(g,x,y),open:cl(.28+k*.012,.28,.36),close:1/g.spd,warn:1.45*g.warn}));yield 1.5*g.warn;if(k>3&&i%2){const[u,v]=edge(g,r);g.add(new Shears({x:u,y:v,ang:aim(g,u,v),open:.28,close:1/g.spd,warn:1.45*g.warn}))}yield .5}yield 1.8},
  *fuse(g,r,k){const n=3+Math.floor(k*.8);for(let i=0;i<n;i++){const v=r()<.5,f=r()<.5,m=3+(k>2?1:0),p=[];for(let j=0;j<=m;j++){let q=j===Math.floor(m/2)+(m%2&&r()<.5?1:0)?(v?g.player.x:g.player.y):r.range(70,S-70),w=(f?m-j:j)/m*(S+60)-30;p.push(v?[q,w]:[w,q])}g.add(new Fuse({pts:p,v:(430+k*16)*g.spd,burn:260+k*14,warn:1.15*g.warn}));yield cl(.95-k*.06,.5,.95)*g.warn}yield 2.4},
  *tide(g,r,k){const n=2+(k>3?1:0);let s=r.int(0,3);for(let i=0;i<n;i++){g.add(new Tide({side:s,reach:cl(390+k*14,390,480),warn:1.35*g.warn,rise:2/g.spd,hold:.6,fall:1.2/g.spd}));yield 1.35*g.warn+1.4;if(k>1.8){const[x,y]=edge(g,r);g.add(new Marker({x,y,warn:.75*g.warn,follow:true}));yield .75*g.warn;const a=aim(g,x,y,g.lead);for(const o of[-.22,0,.22])shoot(g,x,y,a+o,205+k*6);g.sfx('shoot')}else yield .8;yield 1.5;s=k>4&&r()<.5?(s+2)%4:s^1}yield 1},
  // ---- world signatures ----
  *meteors(g,r,k){const n=4+Math.floor(k*.6);for(let i=0;i<n;i++){const h=i%2===0,[fx,fy]=far(g,r,130);g.add(new Blast({x:h?g.player.x:fx,y:h?g.player.y:fy,r:92,warn:1.15*g.warn,spawn:7+Math.floor(k/2),sv:150*g.spd}));yield .95*g.warn}yield 1.6},
  *shards(g,r,k){const n=3+Math.floor(k/2);for(let i=0;i<n;i++){const[x,y]=edge(g,r);g.add(new Marker({x,y,warn:.75*g.warn,follow:true}));yield .75*g.warn;shoot(g,x,y,aim(g,x,y),215,{r:14,shape:'shard',split:{at:1.05,n:7+Math.floor(k/2),v:165*g.spd}});g.sfx('shoot');yield .5*g.warn}yield 1.8},
  *orbits(g,r,k){const cx=g.well?g.well.x:400,cy=g.well?g.well.y:400,s=r.sign();for(let j=0;j<3;j++){const n=4+j*2+(k>3?1:0);for(let i=0;i<n;i++)g.add(new Orbiter({cx,cy,rad:130+j*115,amp:28,om:s*(j%2?-1:1)*(1.15-j*.22)*g.spd,ang:i/n*TAU,warn:1.2*g.warn,life:6.5}))}yield 1.2*g.warn+6.4},
  *mirror(g,r,k){ // every shot comes from both sides of the glass
    const n=5+Math.floor(k*.7);for(let i=0;i<n;i++){const a=r()*TAU,[x,y]=edge(g,r);for(const[u,v]of[[x,y],[S-x,S-y]])g.add(new Marker({x:u,y:v,warn:.7*g.warn,r:20}));yield .7*g.warn;for(const[u,v]of[[x,y],[S-x,S-y]]){const b=aim(g,u,v);for(const o of[-.24,0,.24])shoot(g,u,v,b+o,190+k*6)}g.sfx('shoot');yield .28*g.warn}yield 1.6},
};
// Light patterns that may overlap a main one in later waves.
export const LIGHT={
  *snipe(g,r,k){const n=3+Math.floor(k/2);for(let i=0;i<n;i++){const[x,y]=edge(g,r);g.add(new Marker({x,y,warn:.8*g.warn,follow:true,r:18}));yield .8*g.warn;shoot(g,x,y,aim(g,x,y,g.lead),260+k*8,{r:9});g.sfx('shoot');yield .7}},
  *hunter(g,r){const[x,y]=edge(g,r);g.add(new Homing({x,y,warn:1*g.warn,v:200*g.spd,turn:1.4,life:4,ang:0}));yield 4},
  *poke(g,r,k){for(let i=0;i<3;i++){g.add(new Blast({x:g.player.x,y:g.player.y,r:70,warn:1*g.warn}));yield 1.2}},
  *drift(g,r){const a=r()*TAU;for(let i=0;i<7;i++){const q=r.range(0,S),s=r.int(0,3);shoot(g,[0,S,q,q][s],[q,q,0,S][s],[0,Math.PI,Math.PI/2,-Math.PI/2][s]+r.range(-.4,.4),120,{r:10});yield .45}},
};
// Only on Hairline: short extras that arrive together with a main attack.
export const HARD={...LIGHT,
  *cut(g,r){for(let i=0;i<2;i++){const[x,y]=edge(g,r);g.add(new Shears({x,y,ang:aim(g,x,y),open:.28,close:1/g.spd,warn:1.45*g.warn}));yield 1.9}},
  *spark(g,r,k){for(let i=0;i<3;i++){const v=r()<.5,p=[];for(let j=0;j<4;j++){const q=j===1?(v?g.player.x:g.player.y):r.range(60,S-60),w=j/3*(S+60)-30;p.push(v?[q,w]:[w,q])}g.add(new Fuse({pts:p,v:(420+k*12)*g.spd,burn:260,warn:1.2*g.warn}));yield 1.1}},
  *loop(g,r){for(let i=0;i<3;i++){const[x,y]=edge(g,r);g.add(new Boomerang({x,y,ang:aim(g,x,y),len:Math.hypot(g.player.x-x,g.player.y-y)*1.2,wide:r.sign()*150,warn:1.05*g.warn,time:2.3}));yield 1.2}},
  *strike(g,r){for(let i=0;i<4;i++){g.add(new Laser({x:g.player.x,y:g.player.y,ang:r()*TAU,w:22,warn:.95*g.warn,active:.25}));yield .8}},
};
// name -> [generator, minimum intensity]
export const MAIN={lanes:0,rings:0,gates:0,crossfire:0,fan:0,blasts:0,sweep:.4,shock:.6,rain:.8,spiral:.9,missiles:.7,spinner:1,comet:.8,star:1.4,pincer:1.8,twins:1.5,collapse:1.2,tiles:1,fuse:.5,boomerang:.6,tide:.9,pendulum:1.1,shears:1.3,lattice:1.7};
// Training menu: hazard family -> patterns
export const DRILLS={lasers:['lanes','crossfire','sweep','star'],bullets:['rings','fan','spiral','rain'],shockwaves:['shock'],walls:['gates','pincer'],spinners:['spinner','twins'],missiles:['missiles'],zones:['blasts','collapse','tiles'],pendulums:['pendulum'],nets:['lattice'],boomerangs:['boomerang'],shears:['shears'],fuses:['fuse'],tides:['tide'],echo:[]};
