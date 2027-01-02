// "The Bond": two players on one elastic bond, with a core in the middle that nothing may touch. Waves without an end, three lives for both.
// The attacks depend on the seed alone, never on where anybody stands, so both screens and the server see exactly the same ones and no message can come too late for them.
// The own character never waits for the network. The partner, the pull and the core come from the partner's places as they arrive, softened, and all of it is on the tape.
import {NetGame} from './netgame.js';
import {DIFFS} from './content.js';
import {P,LIGHT} from './patterns.js';
import {makeRng} from './rng.js';
import {S} from './hazards.js';
import {place} from './tape.js';
import {label} from './plate.js';
import {figure,pictures,trails} from './crew.js';
import {TAU,edge,guarded,glow,rgba,style} from './draw.js';
import {BOND,LIVES,LAG,CORE,START,SAFE,HELP,REACH,LIFT,UP,REST2,QUIET,MARK,pull,waveAt,hardOf,Ask,beat,Zone} from './bond.js';
// name: [from this strength, up to this strength]. Left out is what nobody can foresee from the seed: what follows a player, and shots that split or come without a mark.
export const KIT={lanes:[0],crossfire:[0],gates:[0],blasts:[0],rings:[0,3.4],fan:[0],sweep:[.4],shock:[.6],spiral:[.9],orbits:[1],spinner:[1],tiles:[1],comet:[.8],meteors:[.8],mirror:[1.2],tide:[.9],pendulum:[1.1],collapse:[1.2],shears:[1.3],star:[1.4],twins:[1.5,3.4],fuse:[.5],boomerang:[.6],pincer:[1.8],lattice:[1.7,3]};
const SIDE=['poke','snipe'],NQ={spiral:1,sweep:1},cl=(v,a,b)=>v<a?a:v>b?b:v;
export class BondGame extends NetGame{
  constructor(o){super({...o,mode:BOND,diff:DIFFS[1],mods:[]})}
  get warn(){return this.lvl?this.lvl.warn:1.6} get spd(){return this.lvl?this.lvl.spd:1} get hard(){return false}
  netInit(){super.netInit();const b=this.bond=this.o.bond;this.slot=b.slot;this.lure={x:400,y:400,vx:0,vy:0};this.lr=makeRng(this.seed^0x51ed270b);this.goal=null;this.ml=[];this.mlag=LAG;this.heardAt=0;this.mine=new Float32Array(128);this.pm=this.core=null;this.tug=[0,0];
    this.got={};this.log=[];this.marks=[];this.late=[];this.job=null;this.down=this.fell=null;this.near0=0;this.slack=0;this.safe=START;this.spared=0;this.said=[];this.ask=null;this.won=null;this.behind=0;this.hurtAt=-999;this.back=!!b.back}
  // ---- the waves, by the clock alone ----
  nextWave(){
    const first=!this.wave,q=this.part=waveAt(first?0:this.tick);this.wave=q.w;this.lvl=hardOf(q.w);this.waveT=this.wt=this.pt=0;this.main=this.light=null;this.gap=first?2:1.1;this.lgap=6;this.plan=[];this.kin=1;this.hitWave=0;this.recent=[];this.state='play';this.clearT=1e9;this.waveDur=1e9;this.k0=this.k=this.lvl.k;this.pc=0;this.boss=null;
    const wi=this.order[Math.floor((q.w-1)/2)%5];if(this.wi!==wi)this.setWorld(wi);
    if(first){this.s.maxHp=LIVES;this.hp=LIVES;const l=this.slot<this.bond.mate?-1:1,p=this.player;p.x=400+l*90;p.y=520;this.hist.fill(520);for(let i=0;i<this.hist.length;i+=2)this.hist[i]=p.x;for(let i=0;i<64;i++){this.mine[i*2]=p.x;this.mine[i*2+1]=p.y}this.pm={x:400-l*90,y:520};this.core={x:400,y:520}}
    else this.banner('Wave '+q.w,'',1.2);this.hooks.track&&this.hooks.track(this.world.id);this.sfx('wave');this.hooks.wave&&this.hooks.wave(this)}
  endWave(){this.run.waves++;if(!this.hitWave)this.run.clean++;this.gain(400+60*this.wave,false);this.pop('WAVE CLEAR',400,360,this.pal.accent,30);this.clearHazards(true);this.marks=[];this.late=[];this.job=null;this.main=this.light=null;this.echoes=[];this.echoOn=0;this.echoClock=-5;this.state='clear';this.clearT=1e9;this.sfx('clear')}
  planChallenge(){this.plan=[]}
  // ---- the attacks. While they move, `player` is a point that wanders by the seed: what aims, aims at that ----
  updateChallenges(dt){
    const l=this.lure,g=this.goal;if(!g||(g.t-=dt)<0)this.goal={x:this.lr.range(50,750),y:this.lr.range(50,750),t:this.lr.range(.8,1.9)};const G=this.goal,dx=G.x-l.x,dy=G.y-l.y,d=Math.hypot(dx,dy)||1,v=Math.min(300,d*3),q=Math.min(1,dt*6);l.vx+=(dx/d*v-l.vx)*q;l.vy+=(dy/d*v-l.vy)*q;l.x=cl(l.x+l.vx*dt,20,780);l.y=cl(l.y+l.vy*dt,20,780);
    const w=this.well;if(w){w.a=this.waveT*.35;w.x=400+Math.cos(w.a)*120;w.y=400+Math.sin(w.a*1.3)*120}
    this.marks=this.marks.filter(m=>(m.t+=dt)<m.warn+m.active);this.self=this.player;this.player=l}
  updateEcho(dt){this.player=this.self;this.self=null;this.work();super.updateEcho(dt)}
  direct(dt){
    const left=(this.part.to-this.tick)/120,run=slot=>{const c=this[slot];if(!c)return false;c.w-=dt;let i=0;while(c.w<=0&&i++<20){const n=c.g.next();if(n.done){this[slot]=null;return false}c.w+=c.nq?n.value:this.qz(n.value)}return true};
    if(!run('main')&&(this.gap-=dt)<=0&&(this.onBeat||this.gap<-.7)&&left>3){
      const r=makeRng((this.seed^0x9e3779b9)+this.wave*131+this.pc++*7),ok=n=>KIT[n]&&KIT[n][0]<=this.k&&this.k<=(KIT[n][1]??99)&&!this.recent.includes(n),pool=Object.keys(KIT).filter(ok);for(const n of this.world.sig)if(ok(n))pool.push(n,n);
      const nm=r.pick(pool);this.recent.push(nm);if(this.recent.length>4)this.recent.shift();this.last=nm;this.main={g:P[nm](this,r,this.k),w:0,nq:NQ[nm]};this.gap=cl(1.25-this.k*.1,.4,1.4)}
    if(!run('light')&&(this.lgap-=dt)<=0&&this.k>1.6&&left>4){const r=makeRng((this.seed^0x7f4a7c15)+this.wave*173+this.pc++*11);this.light={g:LIGHT[r.pick(SIDE)](this,r,Math.min(3,this.k)),w:0};this.lgap=cl(9-this.k,3,8)}}
  // A comet bounces many times while it lives; the search has to know where it will be then.
  add(h){h.born=this.tick;if(h.kind==='comet'){const w=2*(S-2*h.r),f=(p,v,a)=>{const q=(((p-h.r+v*a)%w)+w)%w;return h.r+Math.min(q,w-q)};h.dist=(x,y,a=0)=>h.t+a<h.warn?Infinity:Math.hypot(x-f(h.x,h.vx,Math.min(a,h.t+a-h.warn)),y-f(h.y,h.vy,Math.min(a,h.t+a-h.warn)))-h.r}return super.add(h)}
  // An attack comes in only if every pair that could still get away can get away from this one too: see bond.js. The answer takes one beat of the grid, and the warning counts from before it.
  admit(l){this.q=l}
  work(){
    const n=beat(this.world),e=this.tick%n,j=this.job,t=this.tick;if(j&&e)j.run(e);if(e)return;this.job=null;
    if(j){const l=j.l;if(j.ok){for(const h of l){if(h.warn)this.sfx('w_'+h.kind);if(h.kind==='marker')this.marks.push(new Zone(h))}this.hazards.push(...l)}else if(t-l[0].born<110&&!l.every(h=>h.kind==='bullet'&&h.vx!==undefined))this.late.push({l,at:t+20});else this.dropped++}
    let l=this.q;this.q=[];if(!l.length){const i=this.late.findIndex(b=>b.at<=t);if(i<0)return;l=this.late.splice(i,1)[0].l}
    else for(const h of l){if(h.warn)h.t=(t+n-h.born)/120;if(h.spawn)h.spawn=0;if(h.mx)h.mx=h.my=0} // nothing here may do what the search cannot foresee
    this.job=new Ask([...this.hazards.filter(h=>!h.dead&&h.kind!=='marker'),...this.marks],l.map(h=>h.kind==='marker'?new Zone(h):h),n);this.job.l=l}
  // ---- the partner ----
  mate(t,x,y){const l=this.ml,a=l.length?l[l.length-1][0]:0;if(t<=a||this.won)return;this.heard(11,place(t-a,x,y));l.push([t,x/80,y/80]);if(l.length>40)l.shift();const late=this.tick-t+14;this.mlag=Math.min(240,this.mlag+(late-this.mlag)*(late>this.mlag?.5:.04));this.heardAt=this.tick}
  mateAt(t){const l=this.ml;if(!l.length)return[this.pm.x,this.pm.y];for(let i=l.length-1;i>=0;i--)if(l[i][0]<=t){const a=l[i],b=l[i+1];if(!b)return[a[1],a[2]];const f=(t-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}return[l[0][1],l[0][2]]}
  get calm(){return this.behind>120||this.tick-this.heardAt>QUIET&&this.tick>START} // far behind the clock, or no word from the partner
  get quietNow(){return this.slack||this.won||this.tick<START||this.calm}
  link(dt){
    const p=this.player,t=this.tick,i=(t&63)*2;this.mine[i]=p.x;this.mine[i+1]=p.y;const near=(o,x,y,k,top)=>{let u=(x-o.x)*k,v=(y-o.y)*k;const d=Math.hypot(u,v);if(d>top){u*=top/d;v*=top/d}o.x+=u;o.y+=v};
    {const[x,y]=this.mateAt(t-this.mlag);near(this.pm,x,y,.16,12)}
    {const j=(t-LAG+64&63)*2,[x,y]=this.mateAt(t-Math.max(LAG,this.mlag));near(this.core,(this.mine[j]+x)/2,(this.mine[j+1]+y)/2,.14,7)}
    const dx=this.pm.x-p.x,dy=this.pm.y-p.y,d=Math.hypot(dx,dy)||1,loose=this.slack||this.down||this.fell||this.won||this.calm,f=loose?0:pull(d),q=dt*9;this.tug[0]+=(dx/d*f-this.tug[0])*q;this.tug[1]+=(dy/d*f-this.tug[1])*q;this.far1=d;
    if(this.fell)this.near0=Math.hypot(p.x-this.fell.x,p.y-this.fell.y)<REACH?this.near0+1:0;
    if(this.calm&&!this.slack&&!this.won&&t>START)this.spared++;
    if(this.state!=='play'||this.jolt||this.quietNow||this.down||this.fell||t<this.safe)return;
    for(const h of this.hazards)if(!h.dead&&h.dist(this.core.x,this.core.y)-CORE<=0){this.safe=t+SAFE;this.said.push({k:'core',tick:t});this.hurtAt=t;this.shake(10);this.sfx('hit');this.claim({k:'core',tick:t});break}}
  claim(o){const q=this.o.net;if(q.bond)q.bond(o);if(o.k==='fall')this.ask={o,at:this.tick}}
  // ---- what the room says ----
  cast(c){
    if(this.got[c.i])return;this.got[c.i]=1;this.heard(9,c.i);this.log.push(c);const own=c.slot===this.slot,t=this.tick,loud=!this.far&&!this.back;
    if(c.k==='crack'){this.hp=c.lives;this.safe=Math.max(this.safe,c.tick+SAFE);this.hitWave=1;if(loud){this.hurtAt=t;this.flash=1;this.rings.push({x:this.core.x,y:this.core.y,r:130,t:0});this.burst(this.core.x,this.core.y,this.pal.safe,18,220);this.pop('CORE HIT',this.core.x,this.core.y-34,'#ffffff',22);if(c.lives===1)this.sfx('heart')}}
    else if(c.k==='fall'){if(own){this.down={...this.down,tick:c.at,by:c.by,x:c.x,y:c.y};this.ask=null}else{this.fell={tick:c.at,by:c.by,x:c.x,y:c.y};this.near0=0;if(loud){this.banner('Your partner is down','Reach them within 5 seconds',2);this.sfx('chalwarn')}}}
    else if(c.k==='up'){if(own){this.down=null;this.ask=null;this.inv=UP/120}else{this.fell=null;this.run.lifts=(this.run.lifts||0)+1}this.safe=Math.max(this.safe,t+REST2);if(loud){const p=own?this.player:this.pm;this.rings.push({x:p.x,y:p.y,r:120,t:0});this.pop(own?'BACK ON YOUR FEET':'LIFTED',p.x,p.y-30,'#ffffff',20);this.sfx('win')}}
    else if(c.k==='slack')this.slack=1;
    else if(c.k==='tight'){this.slack=0;this.safe=Math.max(this.safe,t+REST2);this.inv=Math.max(this.inv,1);for(const o of[this.down,this.fell])if(o&&c.by)o.by=c.by}}
  settle(won){this.won=won;this.down=this.fell=null;if(!this.head){this.burst(this.core.x,this.core.y,this.pal.safe,40,300);this.clearHazards(true);this.sfx('die');this.shake(12)}}
  // ---- hits ----
  check(h,dt){if(this.quietNow||this.down||this.state!=='play'){h.near=Infinity;return}super.check(h,dt)}
  hit(h){
    if(this.inv>0||this.dashT>0||this.state!=='play'||this.down)return;const p=this.player;
    // Only the own screen knows the own Echo, and the partner could not see what happened. So here it takes the dash and the multiplier, and nobody falls.
    if(h.kind==='echo'){this.dashes=0;this.dashCd=0;this.mult=Math.max(1,this.mult*.5);this.inv=.8;h.near=Infinity;this.pop('ECHO',p.x,p.y-26,'#c9adff',18);this.sfx('denied');return}
    this.run.hits++;this.killer=h.kind||'other';this.hitWave=1;this.mult=Math.max(1,this.mult*.5);p.vx=p.vy=0;this.down={tick:this.tick,by:this.tick+HELP,x:p.x,y:p.y};const o={k:'fall',tick:this.tick,x:Math.round(p.x),y:Math.round(p.y)};this.said.push(o);this.claim(o);this.shake(14);this.flash=1;this.burst(p.x,p.y,this.pal.hz,26,260);this.sfx('hit');this.banner('You are down','Your partner can lift you',2);this.hooks.hit&&this.hooks.hit()}
  move(dt,inp,first){
    this.stillT=0;if(!this.down&&!this.won)return super.move(dt,inp,first);const p=this.player;p.vx=p.vy=0;if(inp.dash)inp.dash=false;this.dashT=0;this.hist[this.hi%960*2]=p.x;this.hist[this.hi%960*2+1]=p.y;this.hi++}
  glide(dt,inp){if(!this.down&&!this.won)super.glide(dt,inp)}
  update(dt,input,now,raw){this.aimAt=this.due??this.net.tick(now);const a=this.ask;if(a&&this.tick-a.at>150){a.at=this.tick;this.o.net.bond&&this.o.net.bond(a.o)}super.update(dt,input,now,raw);
    if(this.back&&this.behind<2&&this.tick>1){this.back=false;const q=this.bond.at;if(q){this.player.x=q[0];this.player.y=q[1]}this.inv=2}}
  netStep(input,first){
    this.behind=Math.floor(this.aimAt-this.tick);const q=waveAtFast(this,this.tick);if(this.state==='play'&&q.rest)this.endWave();else if(this.state==='clear'&&!q.rest)this.nextWave();this.part=q;super.netStep(input,first);this.link(1/120)}
  // ---- drawing: the bond, the partner and the core, under every hazard ----
  drawGhost(c){
    if(!this.pm)return;const p=this.player,m=this.pm,k=this.core,pal=this.pal,L=style.light,ink=L?'#241038':'#05030c',lit=L?'#ffffff':'#ffffff',col=L?'#1d6b46':pal.safe,t=this.t,out=this.won,loose=this.slack||this.down||this.fell||this.calm,lab=this.label||13;
    // Where shots are about to come from.
    for(const h of this.hazards)if(h.kind==='marker'){const q=Math.min(1,h.t/h.warn);c.fillStyle=rgba(pal.hz,.05+.09*q);c.beginPath();c.arc(h.x,h.y,MARK-14,0,TAU);c.fill();c.strokeStyle=rgba(pal.hz,.25+.3*q);c.lineWidth=1.5;c.setLineDash([4,8]);c.stroke();c.setLineDash([])}
    if(out)return;const pu=Math.min(1,pull(this.far1||0)/150);
    // One curve from player to player that runs through the core: thinner and dashed the tighter it is, so no colour is needed to read it.
    const cx=2*k.x-(p.x+m.x)/2,cy=2*k.y-(p.y+m.y)/2,path=()=>{c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(cx,cy,m.x,m.y)};
    c.save();c.lineCap='round';c.globalAlpha=loose?.35:1;if(loose)c.setLineDash([2,12]);else if(pu>.05)c.setLineDash([14,4+10*pu]);path();c.strokeStyle=ink;c.globalAlpha*=.55;c.lineWidth=10-4*pu;c.stroke();path();c.globalAlpha=loose?.5:.95;c.strokeStyle=pu>.45&&!loose?(L?'#8a5200':'#ffe14d'):col;c.lineWidth=5.5-3*pu;c.stroke();c.restore();
    // The partner.
    const l=this.net.others(this.tick).filter(o=>o.slot===this.bond.mate);for(const o of l){o.x=m.x;o.y=m.y}
    guarded(c,pal.hz,()=>{pictures(l,t);c.save();c.globalAlpha=.5;if(!this.fell)trails(c,l,t);c.restore();for(const o of l){c.save();c.globalAlpha=this.fell?.55:1;figure(c,o);c.restore()}});
    c.save();c.strokeStyle=col;c.lineWidth=2.5;c.beginPath();c.arc(m.x,m.y,23,0,TAU);edge(c,3);c.fillStyle=L?'#241038':'#ffffff';c.font=`700 ${lab}px Text, sans-serif`;c.textAlign='center';for(const o of l)label(c,o.name,cl(m.x,60,S-60),m.y<62?m.y+(this.fell?84:40):m.y-(this.fell?48:30),lab,'Text, sans-serif',style.fx<1);c.restore();
    for(const o of[this.down,this.fell])if(o)this.ring(c,o,o===this.fell,ink,col);
    // The core: a white point in a dark ring in a bright one. Asleep it is only a ring.
    const nap=loose||this.tick<this.safe,hurt=this.tick-this.hurtAt<60;c.save();if(!nap&&style.fx)glow(c,k.x,k.y,34,col,.55);c.globalAlpha=nap?.6:1;const beat=style.calm?0:this.react.beat*1.5;
    c.beginPath();c.arc(k.x,k.y,CORE+8+beat,0,TAU);c.strokeStyle=hurt?lit:col;c.lineWidth=3;if(nap)c.setLineDash([5,5]);edge(c,3);c.setLineDash([]);c.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/2;c[i?'lineTo':'moveTo'](k.x+Math.cos(a)*(CORE+2),k.y+Math.sin(a)*(CORE+2))}c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
    if(!nap||hurt){c.beginPath();c.arc(k.x,k.y,5.5,0,TAU);c.fillStyle=lit;c.fill()}c.restore()}
  // A fallen player: the ring empties with the time, a thicker one fills while the partner is near.
  ring(c,o,mine,ink,col){
    const q=cl((o.by-this.tick)/HELP,0,1),lab=(this.label||13)+5;c.save();c.strokeStyle=rgba(col,.5);c.lineWidth=2;c.setLineDash([6,8]);c.beginPath();c.arc(o.x,o.y,REACH,0,TAU);edge(c,2);c.setLineDash([]);if(mine&&this.near0){c.fillStyle=rgba(col,.3);c.beginPath();c.moveTo(o.x,o.y);c.arc(o.x,o.y,REACH,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,this.near0/LIFT));c.fill()}
    c.strokeStyle=style.light?'#ffffff':ink;c.globalAlpha=.6;c.lineWidth=11;c.beginPath();c.arc(o.x,o.y,36,0,TAU);c.stroke();c.globalAlpha=1;c.strokeStyle=style.light?'#1d1030':'#ffffff';c.lineWidth=6;c.beginPath();c.arc(o.x,o.y,36,-Math.PI/2,-Math.PI/2+TAU*q);c.stroke();
    c.font=`800 ${lab}px Display, sans-serif`;c.textAlign='center';c.fillStyle=style.light?'#1d1030':'#ffffff';label(c,String(Math.max(0,Math.ceil((o.by-this.tick)/120))),o.x,o.y>S-90?o.y-50:o.y+62,lab,'Display, sans-serif',true);c.restore()}
}
const waveAtFast=(g,t)=>g.part&&t>=g.part.from&&t<g.part.to?g.part:waveAt(t);
