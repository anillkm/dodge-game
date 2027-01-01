// A run shared with other people. Every device plays the same attacks on the same clock, and your own character never waits for the network.
// The clock is counted in ticks of 1/120 s from a start time the room gives out. What only one player has (slower hazards, a pulse, an Echo) stays with that player.
import {label} from './plate.js';
import {Game} from './game.js';
import {CH} from './challenges.js';
import {Death} from './fate.js';
import {makeRng} from './rng.js';
import {S} from './hazards.js';
import {guarded,glow,style} from './draw.js';
import {pictures,figure,trails} from './crew.js';
import {T} from './lang.js';
const STEP=1/120,PICK=960; // 8 seconds for a card
export const RIVAL_HP=160;
const swap=l=>[...new Set(l.map(i=>i==='still'?'slowmo':i))]; // time that waits for one player cannot be shared, so it is plain slow motion here
export class NetGame extends Game{
  constructor(o){super({...o,mods:swap(o.mods||[]),rival:o.mode==='rival'?{kind:o.kind||0,hp:RIVAL_HP,max:RIVAL_HP,rage:0}:null})}
  netInit(){this.rec=this.o.rec||null;this.due=this.lim=this.way=undefined;this.autoN=0;this.perm0=new Set(this.perm);this.tick=0;this.debt=0;this.goAt=null;this.pickBy=0;this.offerNo=0;this.out=null;this.watch=null;this.ledger=[];this.dmgOut=0;this.dieT=9;this.steps=0;this.goes={}}
  // ---- the tape: see tape.js. The room plays it again after the round (worker/referee.js), so here too the game only sees what the tape can hold ----
  play(dt,input,beat,now,raw){
    const r=this.rec;this.way=undefined;if(!r||this.out||this.state==='over'||raw===undefined)return this.update(dt,input,now,raw);
    const w=this.net.tick(now),n=w<1?0:1+Math.max(0,Math.min(1e6,Math.floor(w-this.tick))),q=r.pic(raw,input,n,n>1?this.ahead(n-1):null);this.due=w;this.update(Math.min(.05,q.dt),q,now,q.dt);this.due=undefined;if(this.steps<Math.min(2400,n-1))r.event(6,this.steps);if(input.dash&&!q.dash)input.dash=false}
  ahead(){return null}
  heard(k,v){if(this.rec&&!this.out)this.rec.event(k,v)}
  wound(e){this.heard(7,e.tick);this.ledger.push(e)}
  choose(i){if(!this.self&&this.state==='upgrade'&&this.choices[i])this.heard(0,i);super.choose(i)}
  // ---- one clock ----
  pace(){let q=1;if(this.has('slowmo'))q*=.5;if(this.has('overdrive'))q*=1.27;if(this.has('warp'))q*=.92+.33*Math.sin(this.t*2.4);return q}
  hitStop(){} sync(){}
  // A message that came late leaves this device a little behind. Pauses are shortened until it is level again.
  catchUp(n,keep=.2){const q=Math.max(0,Math.min(this.debt,n-keep));this.debt-=q;return n-q}
  shared(f){const p=this.perm;this.perm=this.perm0;try{return f()}finally{this.perm=p}}
  banned(n){return this.shared(()=>super.banned(n))}
  planChallenge(){this.shared(()=>super.planChallenge());for(const p of this.plan)p.ids=swap(p.ids)}
  startChallenge(ids){this.rngFx=makeRng((this.seed^0x1b873593)+this.wave*389+this.pc*13);super.startChallenge(ids)}
  nextWave(){super.nextWave();if(this.mode==='training')this.waveDur=60;if(this.boss){const w=this.wave;this.boss.net=n=>{if(!this.out&&!this.fate&&this.wave===w)this.dmgOut+=n}}}
  endWave(){super.endWave();if(this.mode==='training')this.after='win';this.clearT=this.catchUp(this.clearT)}
  // ---- upgrades: the same moment for everyone ----
  offer(){
    if(this.goAt===null){this.goAt=this.tick+PICK*Math.max(1,this.pendingPicks)-Math.round(this.debt*120);this.debt=0;this.offerNo++;const at=this.goes[this.offerNo];if(at!==undefined&&at<this.goAt)this.goAt=at}
    this.pickBy=this.tick+PICK;if(this.out){this.pendingPicks=0;this.state='ready';return}
    const h=this.hooks,late=this.fate;if(late)this.hooks={...h,upgrade:null};super.offer();this.hooks=h}
  picked(){this.state='ready';if(!this.out&&this.hooks.ready)this.hooks.ready(this)}
  auto(){const l=this.choices.map((u,i)=>[u,i]).filter(x=>x[0].tag),r=makeRng((this.seed^0x6a09e667)+this.autoN++*7919);this.self=true;this.choose((l.length?l[Math.floor(r()*l.length)]:[0,0])[1]);this.self=false}
  go(no,at){this.heard(8,no);this.goes[no]=at;if(no!==this.offerNo||this.goAt===null||at>=this.goAt)return;if(this.tick>at)this.debt+=(this.tick-at)/120;this.goAt=at}
  // ---- a boss fought together ----
  apply(){
    if(!this.ledger.length)return;const l=[];
    for(const e of this.ledger){if(e.tick>this.tick){l.push(e);continue}const b=this.boss;if(!b||b.dead||e.w!==this.wave)continue;const late=(this.tick-e.tick)/120,at=()=>b.rival?b.at():Math.min(3,Math.floor((1-b.hp/b.max)*3)),p=at();b.hp-=e.d;if(late>.01&&at()>p)this.debt+=late}
    this.ledger=l}
  // ---- the end of a run ----
  // Somebody who came late, or came back, runs through the round so far without its noise.
  sfx(n,a){if(!this.far)super.sfx(n,a)} banner(a,b,t){if(!this.far)super.banner(a,b,t)} shake(n){if(!this.far)super.shake(n)} burst(...a){if(!this.far)super.burst(...a)} pop(...a){if(!this.far)super.pop(...a)}
  admit(l,dt){if(this.out&&this.far){this.held=[];this.hazards.push(...l);return}super.admit(l,dt)}
  heal(n){if(!this.out)super.heal(n)}
  gain(n,m){return this.out?0:super.gain(n,m)}
  result(win){if(this.o.odd&&this.mode!=='training')this.run.hour=1;const r=JSON.parse(JSON.stringify(this.run));return Object.assign(r,{win:!!win,score:Math.floor(this.score),time:Math.round(this.t*10)/10,maxMult:Math.round(r.maxMult*10)/10,wave:this.wave,world:this.world.id})}
  lose(cause){if(this.out)return;this.tally();if(cause)this.run.fate=cause;this.killer=cause?'fate':this.killer;this.out={tick:this.tick,win:false,run:this.result(false)};this.dieT=cause?9:0;this.phoenix=this.grace=false;if(this.state==='upgrade'){this.pendingPicks=0;this.state='ready'}this.hooks.out&&this.hooks.out(this.out,this)}
  finish(win){if(this.scene){this.sceneDone=true;return}this.state='over';if(this.out)return;this.tally();this.out={tick:this.tick,win:!!win,run:this.result(win)};this.hooks.out&&this.hooks.out(this.out,this)}
  hit(h){if(this.out||this.fate)return;super.hit(h);if(this.state==='fate'){this.state='play';this.inv=99}else if(this.state==='dying'){this.state='play';this.lose()}}
  check(h,dt){if(this.jolt&&!this.out){h.near=Infinity;return}if(!this.out&&!this.fate)super.check(h,dt)}
  // After the end you stay and watch. The attacks then follow the player you look at.
  move(dt,inp,first){
    if(this.inScene)return super.move(dt,inp,first);const p=this.player;
    if(this.out&&!this.fate){const q=this.watch&&this.watch(this.tick);if(q){p.vx=p.vy=0;p.x=q[0];p.y=q[1]}else p.vx=p.vy=0}
    if(!this.out&&!this.fate)return super.move(this.mdt??dt,inp,first);
    this.hist[this.hi%960*2]=p.x;this.hist[this.hi%960*2+1]=p.y;this.hi++}
  glide(dt,inp){super.move(dt,inp,true)}
  updateEcho(dt){if(this.out||this.fate){this.echoes=[];return}super.updateEcho(dt)}
  // ---- time ----
  // The attacks follow the shared clock. The own character follows this device's pictures, exactly as it does alone: when the device stutters or the clock is corrected,
  // the attacks catch up at once, but nobody is carried on by a key that was held for a moment. now: when this picture began. raw: how long the last one really took.
  update(dt,input,now,raw){
    if(this.state==='over'){this.fx(dt);return}this.fx(dt);this.dieT+=dt;const want=this.due??this.net.tick(now);this.steps=0;let first=true;const t0=performance.now();this.mdt=null;this.jolt=false;
    if(raw!==undefined){
      // A device that is always slow still walks at full speed. Only a picture that took much longer than usual is a stutter, and nothing can hit during one.
      this.pic=this.pic?this.pic+(Math.min(raw,.1)-this.pic)*.08:.017;const cap=Math.max(.05,Math.min(.1,this.pic*1.5));this.jolt=raw>cap+.01;this.own=(this.own||0)+Math.min(raw,cap);
      const n=Math.min(2400,Math.floor(want-this.tick));if(want<1||!['play','clear'].includes(this.state))this.own=0;else if(n>0){const k=Math.floor(this.own/STEP);this.mdt=k*STEP/n;this.own-=k*STEP}else if(this.own>.02&&!this.out&&!this.fate){const o=this.own;this.own=0;this.glide(o,input)}}
    while(this.tick+1<=want&&this.steps<(this.lim??2400)&&(this.lim!==undefined||this.steps<240||performance.now()-t0<14)){this.far=want-this.tick>240;this.tick++;this.steps++;this.netStep(input,first);first=false;if(this.state==='over')return}
    this.far=want-this.tick>240;this.acc=Math.max(0,Math.min(1,want-this.tick))*STEP;
    if(this.fate){ // the scene plays on top; the shared run goes on underneath
      const k={t:this.t,main:this.main,light:this.light,gap:this.gap,lgap:this.lgap,state:this.state,acc:this.acc,mode:this.mode},own=this.hist.slice(),hi=this.hi;this.inScene=true;this.scene=true;this.fate.update(dt,input);this.inScene=this.scene=false;Object.assign(this,k);
      if(!this.fate){this.hist=own;this.hi=hi;if(this.state==='upgrade')this.hooks.upgrade&&this.hooks.upgrade(this.choices,this)}
      else if(this.sceneDone){this.fate=null;this.hooks.fate&&this.hooks.fate(null);this.hooks.sceneOver&&this.hooks.sceneOver(this)}
    }
  }
  netStep(input,first){
    this.apply();
    if(this.state==='upgrade'||this.state==='ready'){
      if(this.state==='upgrade'&&this.tick>=this.pickBy){this.hooks.auto&&this.hooks.auto(this);this.auto()}
      if(this.tick>=this.goAt){while(this.state==='upgrade'){this.hooks.auto&&this.hooks.auto(this);this.auto()}this.goAt=null;this.nextWave()}return}
    if(this.doom&&this.t>=this.doom&&this.state==='play'&&!this.out&&!this.fate){this.doom=0;this.hooks.fate&&this.hooks.fate('death');this.fate=new Death(this);this.lose('death')}
    this.step(STEP,input,first);
  }
  // ---- the others, under every hazard ----
  drawGhost(c){
    const all=this.net.others(this.tick),seen=o=>this.out&&o.watched,l=this.o.settings.rivals===false?all.filter(seen):all;if(!l.length)return;
    guarded(c,this.pal.hz,()=>{pictures(l,this.t);c.save();c.globalAlpha=.5;trails(c,l,this.t);c.restore();
      for(const o of l){const w=!!seen(o);c.save();c.globalAlpha=w?.95:.62;if(w)glow(c,o.x,o.y,40,o.color,.6);figure(c,o);c.globalAlpha=w?.9:.5;c.fillStyle=style.light?'#3a1d5c':'#ffffff';c.font=`700 ${this.label||13}px Text, sans-serif`;c.textAlign='center';label(c,o.name,Math.max(50,Math.min(S-50,o.x)),o.y<40?o.y+30:o.y-20,this.label||13,'Text, sans-serif',l.length>3||style.fx<1);c.restore()}});
  }
}
export const evOn=g=>g.ev.filter(e=>!e.over);
