import {S,Bullet,Blast} from './hazards.js';
import {P,LIGHT,MAIN,DRILLS} from './patterns.js';
import {WORLDS,DIFFS,EVENTS,UPGRADES,SETS,TAGS,baseStats} from './content.js';
import {Boss,BOSS_IDS,bossInfo} from './bosses.js';
import {makeRng} from './rng.js';
import {TAU,rgba,glow,mix} from './draw.js';
import {find,drawSkin} from './cosmetics.js';
const STEP=1/120,cl=(v,a,b)=>v<a?a:v>b?b:v,HN=720;
const nop=()=>{};
export const CB={hz:'#ff8a1f',safe:'#4db8ff'}; // colour-blind safe pair

class Echo{ // the player's own path, replayed late
  constructor(g,delay){this.g=g;this.delay=delay;this.kind='echo';this.near=Infinity;this.cool=0;this.rearm=.55;this.live=false;this.a=0;this.grace=true;this.x=g.player.x;this.y=g.player.y}
  sync(){[this.x,this.y]=this.g.past(this.delay)}
  dist(x,y,a=0){if(!this.live||this.grace)return Infinity;const p=a?this.g.past(Math.max(0,this.delay-a)):[this.x,this.y];return Math.hypot(x-p[0],y-p[1])-9}
}
export class Game{
  constructor(o){
    this.o=o;this.mode=o.mode;this.diff=o.mode==='daily'?DIFFS[1]:o.diff||DIFFS[1];this.hooks=o.hooks||{};this.head=!!o.headless;this.set=o.settings||{};
    this.seed=(o.seed??Math.floor(Math.random()*4294967296))>>>0;this.rng=makeRng(this.seed);this.upRng=makeRng(this.seed^0x5bd1e995);this.pc=0;
    this.order=(o.mode==='adventure'||o.mode==='bossrush')?[0,1,2,3,4]:[0,...this.rng.shuffle([1,2,3,4])];
    this.s=baseStats(this.diff.hp);this.hp=this.s.maxHp;this.up={};this.sets=new Set();
    this.player={x:400,y:560,vx:0,vy:0,fx:0,fy:-1};this.hist=new Float32Array(HN*2);this.hi=0;for(let i=0;i<HN;i++){this.hist[i*2]=400;this.hist[i*2+1]=560}
    this.hazards=[];this.q=[];this.echoes=[];this.parts=[];this.pops=[];this.rings=[];
    this.t=0;this.acc=0;this.score=0;this.mult=1;this.multIdle=0;this.inv=1;this.dashT=0;this.dashes=1;this.dashCd=0;this.dashN=0;this.slipT=0;this.slowT=0;this.stillT=0;this.bub=0;this.kin=1;this.staticN=0;
    this.stop=0;this.shk=0;this.state='play';this.main=null;this.light=null;this.boss=null;this.event=null;this.evDone=false;this.echoClock=-7;this.echoOn=0;this.well=null;this.dark=0;
    this.run={score:0,time:0,waves:0,grazes:0,close:0,great:0,perfect:0,phase:0,echo:0,dashes:0,hits:0,bosses:0,bossIds:[],maxMult:1,events:0,clean:0,upgrades:0,sets:0,worlds:0,win:false};
    this.wave=0;this.world=WORLDS[0];this.startWorld=o.world||0;this.wave=o.mode==='adventure'?this.startWorld*5:0;this.beat=0;this.still=false;
    this.drill=o.drill||'lasers';this.drillK=o.drillK??1;this.tut=o.tutorial||false;
    this.pendingPicks=o.mode==='adventure'?this.startWorld*2:0;
    this.setWorld(0);
    if(this.pendingPicks)this.offer();else this.nextWave();
  }
  // ---- services used by hazards ----
  get warn(){return this.diff.warn} get spd(){return this.diff.spd} get lead(){return this.diff.lead}
  add(h){if(this.hazards.length+this.q.length<420)this.q.push(h);return h}
  sfx(n,a){if(!this.head&&this.hooks.sfx)this.hooks.sfx(n,a)}
  shake(n){this.shk=Math.max(this.shk,n)}
  hitStop(t){this.stop=Math.max(this.stop,t)}
  burst(x,y,col,n,v=170){if(this.head||this.set.reduced)return;n=Math.min(n,260-this.parts.length);for(let i=0;i<n;i++){const a=Math.random()*TAU,q=v*(.3+Math.random());this.parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,l:.35+Math.random()*.4,c:col,r:1.5+Math.random()*2.5})}}
  pop(text,x,y,c,s=15){if(this.head)return;if(this.pops.length>9)this.pops.shift();this.pops.push({text,x,y,c,s,t:0})}
  banner(a,b,t=1.7){this.hooks.banner&&this.hooks.banner(a,b,t)}
  past(d){const i=this.hi-1-Math.min(HN-2,Math.round(d/STEP));const k=((i%HN)+HN)%HN;return[this.hist[k*2],this.hist[k*2+1]]}
  heal(n){this.hp=Math.min(this.s.maxHp,this.hp+n)}
  clearHazards(all){for(const h of this.hazards){if(h.x!==undefined&&(h.kind==='bullet'||all))this.burst(h.x,h.y,this.pal.accent,h.kind==='bullet'?2:10,90)}this.hazards.length=0;this.q.length=0}
  pulse(x,y,r){this.rings.push({x,y,r,t:0});let n=0;for(const h of this.hazards)if((h.kind==='bullet'||h.kind==='missile')&&h.vx!==0&&Math.hypot(h.x-x,h.y-y)<r){h.dead=true;n++;this.burst(h.x,h.y,this.pal.accent,3,80)}return n}
  setWorld(i){
    const w=this.world=WORLDS[i];this.wi=i;const cb=this.set.colorblind;
    this.pal={bg:w.bg,bg2:w.bg2,accent:w.accent,hz:cb?CB.hz:w.hz,safe:cb?CB.safe:w.safe};
    this.well=w.well?{x:400,y:400,a:0}:null;this.hooks.world&&this.hooks.world(w);
  }
  // ---- flow ----
  nextWave(){
    const m=this.mode;this.wave++;this.waveT=0;this.main=this.light=null;this.gap=1.1;this.lgap=5;this.evDone=false;this.kin=1;this.hitWave=0;this.recent=[];this.state='play';this.clearT=0;
    let n=(this.wave-1)%5+1,wi,boss=false;
    if(m==='rush'){this.setWorld(this.order[Math.floor(this.rng()*5)]);this.waveDur=60;this.k0=1.2;this.banner('60 seconds','Hits cost multiplier, not hearts')}
    else if(m==='training'){this.setWorld(0);this.waveDur=1e9;this.k0=this.drillK;this.gap=.7}
    else if(m==='bossrush'){wi=(this.wave-1)%5;boss=true;this.setWorld(wi);this.k0=1+this.wave*.5}
    else{
      const seq=Math.floor((this.wave-1)/5);wi=this.order[seq%5];if(this.wi!==wi||n===1)this.setWorld(wi);boss=n===5;
      this.k0=m==='adventure'?seq*.85+(n-1)*.25:Math.min(7,(this.wave-1)*.24);this.waveDur=17+Math.min(8,this.wave*.6);
      if(n===1)this.banner(this.world.name,this.world.rule,3);else if(!boss)this.banner('Wave '+this.wave,'',1.2);
    }
    this.k=Math.max(0,this.k0+this.diff.dens);
    if(boss){const id=WORLDS[wi].boss;this.boss=new Boss(id,this.k,makeRng(this.seed+this.wave*977));this.waveDur=1e9;this.banner(bossInfo(id).name,bossInfo(id).title,2.4);this.sfx('boss');if(id==='abyss')this.player.y=Math.max(this.player.y,600)}
    this.sfx('wave');this.hooks.wave&&this.hooks.wave(this);
  }
  endWave(){
    const r=this.run,b=!!this.boss;r.waves++;if(!this.hitWave)r.clean++;this.gain((b?2500:400+60*this.wave)*this.s.finish,false);this.pop(b?'BOSS DOWN':'WAVE CLEAR',400,360,this.pal.accent,30);
    if(b){r.bosses++;r.bossIds.push(this.boss.id);this.burst(this.boss.x,this.boss.y,'#ffffff',60,380);this.boss=null;this.sfx('win');this.heal(1);if((this.wave%5)===0&&this.mode!=='bossrush'||this.mode==='bossrush')r.worlds++}
    this.clearHazards(true);this.main=this.light=null;this.event=null;this.echoes=[];this.echoOn=0;this.echoClock=-5;
    if(this.s.patch&&r.waves%this.s.patch===0)this.heal(1);
    const n=(this.wave-1)%5+1;this.state='clear';this.clearT=1.15;this.sfx('clear');
    this.after=this.mode==='rush'?'win':this.mode==='adventure'&&this.wave>=25||this.mode==='bossrush'&&this.wave>=5?'win':(b||n===2||n===4)?'offer':'next';
  }
  offer(){
    const pool=UPGRADES.filter(u=>(this.up[u.id]||0)<u.max),r=this.upRng,out=[];
    while(out.length<3&&pool.length){ // lean toward tags already in the build so sets come together
      const w=pool.map(u=>1+.45*this.tagCount(u.tag)),tot=w.reduce((a,b)=>a+b,0);let q=r()*tot,i=0;while(i<w.length-1&&(q-=w[i])>0)i++;out.push(pool.splice(i,1)[0]);
    }
    this.choices=out;this.state='upgrade';this.hooks.upgrade&&this.hooks.upgrade(out,this);
  }
  tagCount(t){let n=0;for(const u of UPGRADES)if(u.tag===t)n+=this.up[u.id]||0;return n}
  choose(i){
    const u=this.choices[i];if(!u||this.state!=='upgrade')return;this.up[u.id]=(this.up[u.id]||0)+1;u.u(this.s,this);this.run.upgrades++;this.dashes=this.s.charges;this.sfx('pick');
    if(this.tagCount(u.tag)>=3&&!this.sets.has(u.tag)){this.sets.add(u.tag);this.run.sets++;if(u.tag==='guard')this.phoenix=true;this.banner(TAGS[u.tag]+' complete',SETS[u.tag],2.6)}
    if(this.pendingPicks>1){this.pendingPicks--;this.offer();return}this.pendingPicks=0;this.inv=Math.max(this.inv,1);this.nextWave();
  }
  finish(win){this.state='over';this.run.win=win;this.run.score=Math.floor(this.score);this.run.time=Math.round(this.t*10)/10;this.run.maxMult=Math.round(this.run.maxMult*10)/10;this.run.wave=this.wave;this.run.world=this.world.id;this.hooks.over&&this.hooks.over(this.run,this)}
  // ---- scoring ----
  gain(n,m=true){const v=n*(m?this.mult:1)*this.diff.mul*this.s.score*(this.event&&this.event.id==='slowmo'?2:1);this.score+=v;return v}
  addMult(n){this.mult=Math.min(10,this.mult+n*this.s.gain);this.multIdle=0;this.run.maxMult=Math.max(this.run.maxMult,this.mult)}
  graze(h,d){
    const p=this.player,r=this.run,s=this.s;h.near=Infinity;h.cool=h.rearm;
    let pts,m,name,dmg;const echo=h.kind==='echo';
    if(d<s.perfect){pts=120*(this.sets.has('edge')?2:1);m=.34;name='PERFECT';dmg=2.2;r.perfect++;if(this.world.id==='driftline'&&!echo)this.refill();if(s.breath)this.slowT=Math.max(this.slowT,s.breath);this.hitStop(.028)}
    else if(d<s.graze*.56){pts=60;m=.2;name='GREAT';dmg=1.3;r.great++}else{pts=25;m=.1;name='CLOSE';dmg=.7;r.close++}
    r.grazes++;if(echo){pts=(pts+60)*s.echoMul;m+=.1;name='ECHO '+name;r.echo++;dmg+=.6;if(s.resonance)this.refill()}
    this.addMult(m);const v=this.gain(pts);if(this.boss)this.boss.damage(dmg);
    if(s.slip)this.slipT=1;if(s.static&&++this.staticN>=s.static){this.staticN=0;this.pulse(p.x,p.y,190);this.sfx('pulse')}
    this.pop(name+' +'+Math.round(v),p.x,p.y-24,echo?'#c9adff':name==='PERFECT'?'#ffffff':this.pal.accent,name.endsWith('PERFECT')?19:14);
    this.burst(p.x,p.y,echo?'#b18cff':this.pal.accent,name==='PERFECT'?10:4,120);this.sfx(echo?'echo':'graze',d<s.perfect?2:d<s.graze*.56?1:0);this.hooks.graze&&this.hooks.graze(name,echo);
  }
  refill(){if(this.dashes<this.s.charges){this.dashes++;this.dashCd=0}}
  hit(h){
    const s=this.s,p=this.player;if(this.inv>0||this.dashT>0||this.state!=='play')return;
    if(h.kind==='echo'&&s.kindred&&this.kin){this.kin=0;this.inv=.8;this.sfx('shield');this.pop('KINDRED',p.x,p.y-26,'#c9adff',18);return}
    if(s.bubble&&this.bub<=0){this.bub=s.bubble;this.inv=1;this.rings.push({x:p.x,y:p.y,r:90,t:0});this.sfx('shield');this.pop('BLOCKED',p.x,p.y-26,this.pal.safe,18);return}
    this.run.hits++;this.hitWave=1;this.mult=Math.max(1,this.mult*(1-s.loss));this.inv=s.inv;this.shake(14);this.hitStop(.09);this.burst(p.x,p.y,this.pal.hz,26,260);h.cool=1.6;h.near=Infinity;this.flash=1;this.sfx('hit');this.hooks.hit&&this.hooks.hit();
    for(const q of this.hazards)if(q.kind==='bullet'&&q.vx!==undefined&&Math.hypot(q.x-p.x,q.y-p.y)<150)q.dead=true;
    if(this.sets.has('flux'))this.slowT=2;
    if(this.mode==='rush'||this.mode==='training'||this.tut)return;
    this.hp--;if(this.hp<=0){if(this.phoenix){this.phoenix=false;this.hp=1;this.inv=3;this.pulse(p.x,p.y,500);this.banner('Phoenix','One more chance',1.6);this.sfx('win');return}
      this.state='dying';this.dieT=0;this.sfx('die')}
  }
  // ---- update ----
  update(dt,input){
    if(this.state==='upgrade'||this.state==='over')return;
    dt=Math.min(dt,.05);this.fx(dt);
    if(this.stop>0){this.stop-=dt;return}
    if(this.state==='dying'){this.dieT+=dt;for(const h of this.hazards)h.update(dt*.12,this);this.hazards=this.hazards.filter(h=>!h.dead);if(this.dieT>1.15)this.finish(false);return}
    this.acc+=dt;let first=true;while(this.acc>=STEP){this.acc-=STEP;this.step(STEP,input,first);first=false;if(this.state!=='play'&&this.state!=='clear')break}
    if(!first)input.dash=false;
  }
  fx(dt){
    this.shk*=Math.exp(-dt*9);this.flash=Math.max(0,(this.flash||0)-dt*3);
    for(const p of this.parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96}this.parts=this.parts.filter(p=>p.t<p.l);
    for(const p of this.pops)p.t+=dt;this.pops=this.pops.filter(p=>p.t<.8);for(const r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<.45);
  }
  step(dt,inp,first){
    const p=this.player,s=this.s;this.t+=dt;
    if(this.state==='clear'){this.clearT-=dt;this.move(dt,inp,first);if(this.clearT<=0){if(this.after==='win')this.finish(true);else if(this.after==='offer')this.offer();else this.nextWave()}return}
    this.waveT+=dt;this.inv-=dt;this.slipT-=dt;if(this.bub>0)this.bub-=dt;
    this.move(dt,inp,first);
    // hazards run on their own clock so slow motion never slows the player
    let ts=s.haz;if(this.slowT>0){this.slowT-=dt;ts*=.45}if(this.event&&this.event.id==='slowmo')ts*=.5;const hd=dt*ts;this.ts=ts;
    this.direct(hd);if(this.boss){this.boss.update(hd,this);if(this.boss.dead){this.endWave();return}}
    for(const h of this.hazards)h.update(hd,this);
    if(this.q.length){this.hazards.push(...this.q);this.q.length=0}
    this.updateEcho(dt);
    for(const h of this.hazards)this.check(h,dt);for(const e of this.echoes)this.check(e,dt);if(this.boss)this.check(this.boss,dt);
    this.hazards=this.hazards.filter(h=>!h.dead);
    if(this.state!=='play')return;
    if(this.mode!=='training'){this.gain(10*dt);this.multIdle+=dt;if(this.multIdle>5)this.mult=Math.max(1,this.mult-.16*dt)}
    if(this.waveT>this.waveDur&&!this.boss)this.endWave();
  }
  check(h,dt){
    if(h.cool>0)h.cool-=dt;const p=this.player,s=this.s,d=h.dead?Infinity:h.dist(p.x,p.y)-s.hit;
    if(d<=0){
      if(this.dashT>0){if(h.phased!==this.dashN){h.phased=this.dashN;h.near=Infinity;h.cool=h.rearm;this.run.phase++;const v=this.gain(150*s.phaseMul);this.addMult(.25);this.pop('PHASED +'+Math.round(v),p.x,p.y-24,'#fff',17);this.sfx('phase');if(this.boss)this.boss.damage(1.8)}}
      else if(this.inv<=0)this.hit(h);return;
    }
    if(h.cool>0||this.inv>0||this.dashT>0){h.near=Infinity;return}
    if(d<h.near&&d<s.graze)h.near=d;else if(h.near<Infinity&&(d>h.near+9||d>=s.graze))this.graze(h,h.near);
  }
  move(dt,inp,first){
    const p=this.player,s=this.s;let mx=inp.mx||0,my=inp.my||0;const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
    let sp=s.speed*(inp.focus?.45:1)*(this.slipT>0?1+s.slip:1),vx=mx*sp,vy=my*sp;
    if(inp.target){const dx=inp.target.x-p.x,dy=inp.target.y-p.y,d=Math.hypot(dx,dy),v=Math.min(d/dt*.35,sp*1.3);if(d>.6){vx=dx/d*v;vy=dy/d*v}else vx=vy=0}
    if(first&&inp.dash&&this.dashes>0&&this.dashT<=0){
      this.dashN++;this.run.dashes++;if(!(this.sets.has('dash')&&this.dashN%2===0))this.dashes--;this.dashT=.155;const v=Math.hypot(vx,vy);if(v>20){p.fx=vx/v;p.fy=vy/v}this.sfx('dash');this.burst(p.x,p.y,this.cos.color,8,140);this.hooks.dash&&this.hooks.dash();
    }
    if(this.dashes<s.charges){this.dashCd+=dt;if(this.dashCd>=s.dashCd){this.dashCd=0;this.dashes++;this.sfx('ready')}}else this.dashCd=0;
    if(this.dashT>0){this.dashT-=dt;const v=1120*s.dashLen;p.vx=p.fx*v;p.vy=p.fy*v;if(this.dashT<=0){this.inv=Math.max(this.inv,.09);p.vx=vx;p.vy=vy;if(s.dashClear)this.pulse(p.x,p.y,s.dashClear);if(inp.target&&inp.onDash)inp.onDash(p)}}
    else{const zg=this.event&&this.event.id==='zerog',ice=this.world.ice;if(zg||ice){const q=1-Math.exp(-dt*(zg?3.4:6));p.vx+=(vx-p.vx)*q;p.vy+=(vy-p.vy)*q}else{p.vx=vx;p.vy=vy}}
    let wx=0,wy=0;if(this.well&&this.state==='play'){const w=this.well;w.a+=dt*.35;w.x=400+Math.cos(w.a)*120;w.y=400+Math.sin(w.a*1.3)*120;const dx=w.x-p.x,dy=w.y-p.y,d=Math.hypot(dx,dy)||1,f=62*Math.min(1,d/60);wx=dx/d*f;wy=dy/d*f}
    const v=Math.hypot(p.vx,p.vy);if(v>20&&this.dashT<=0){p.fx=p.vx/v;p.fy=p.vy/v}
    p.x=cl(p.x+(p.vx+wx)*dt,14,S-14);p.y=cl(p.y+(p.vy+wy)*dt,14,S-14);
    if((p.x<=14&&p.vx<0)||(p.x>=S-14&&p.vx>0))p.vx=0;if((p.y<=14&&p.vy<0)||(p.y>=S-14&&p.vy>0))p.vy=0;
    this.hist[this.hi%HN*2]=p.x;this.hist[this.hi%HN*2+1]=p.y;this.hi++;
    if(this.world.id==='cinder'&&this.state==='play'){this.stillT=v<25?this.stillT+dt:0;if(this.stillT>1.5){this.stillT=0;this.add(new Blast({x:p.x,y:p.y,r:74,warn:.9*this.warn}))}}
  }
  updateEcho(dt){
    const w=this.world,sw=this.event&&this.event.id==='swarm',boss=this.boss&&this.boss.d.echo,tr=this.mode==='training'&&this.drill!=='echo';if(tr||this.tut==='noecho'){this.echoes=[];return}
    if(this.echoOn<=0){this.echoClock+=dt;const need=this.mode==='training'?1:w.twin?3.5:9;
      if(this.echoClock>need||sw&&!this.echoes.length){const n=sw||boss?3:w.twin||this.k>5?2:1;this.echoes=[];for(let i=0;i<n;i++)this.echoes.push(new Echo(this,this.s.echoDelay+i*.85));this.echoOn=(sw?8:7.5*this.s.echoDur)+1.2;this.echoAge=0;this.echoClock=0;this.sfx('echoin');this.hooks.echo&&this.hooks.echo()}
    }else{
      this.echoOn-=dt;this.echoAge+=dt;const p=this.player;
      for(const e of this.echoes){e.sync();e.live=this.echoAge>1.2;e.a=Math.min(1,this.echoAge/1.2)*Math.min(1,this.echoOn/.4);if(e.live&&e.grace&&Math.hypot(e.x-p.x,e.y-p.y)>40)e.grace=false;
        if(this.sets.has('echo')&&e.live)for(const h of this.hazards)if(h.kind==='bullet'&&h.vx!==undefined&&Math.hypot(h.x-e.x,h.y-e.y)<46){h.dead=true;this.burst(h.x,h.y,'#b18cff',3,80)}}
      if(this.echoOn<=0)this.echoes=[];
    }
  }
  pick(tab,r){const names=Object.keys(tab);return tab[r.pick(names)]}
  direct(dt){
    if(this.tut)return;
    const run=(slot)=>{const c=this[slot];if(!c)return false;c.w-=dt;let i=0;while(c.w<=0&&i++<20){const n=c.g.next();if(n.done){this[slot]=null;return false}c.w+=n.value}return true};
    if(this.mode==='rush')this.k=Math.min(6.5,1.2+this.waveT/60*4.2+this.diff.dens*.8);
    // events
    if(this.event){this.event.t-=dt/(this.ts||1);if(this.event.t<=0){this.run.events++;this.gain(600);this.event=null;this.hooks.event&&this.hooks.event(null)}}
    else if(!this.evDone&&!this.boss&&this.mode!=='training'&&(this.wave>=3||this.mode==='rush')&&this.waveT>(this.mode==='rush'?18:5)){
      this.evDone=true;const r=makeRng(this.seed^(this.wave*7919));if(this.mode==='rush'||r()<.42){const id=r.pick(Object.keys(EVENTS));this.event={id,t:EVENTS[id].dur};this.banner(EVENTS[id].name,EVENTS[id].hint,2.2);this.sfx('event');this.hooks.event&&this.hooks.event(id);if(id==='storm')this.light={g:this.storm(r),w:.8}}
    }
    if(this.boss)return;
    if(!run('main')){this.gap-=dt;if(this.gap<=0&&this.waveT<this.waveDur-2.5){
      const r=makeRng((this.seed^0x9e3779b9)+this.wave*131+this.pc++*7);let nm;
      if(this.mode==='training'){const l=DRILLS[this.drill];if(!l.length)return;nm=r.pick(l)}
      else{let pool=Object.keys(MAIN).filter(n=>MAIN[n]<=this.k+.01&&!this.recent.includes(n));for(const q of this.world.sig)if(!this.recent.includes(q))pool.push(q,q,q);nm=r.pick(pool);this.recent.push(nm);if(this.recent.length>3)this.recent.shift()}
      this.last=nm;this.main={g:P[nm](this,r,this.k),w:0};this.gap=cl(1.15-this.k*.1,.35,1.4)*this.warn;
    }}
    if(!run('light')&&this.mode!=='training'){this.lgap-=dt;if(this.lgap<=0&&this.k>1.6&&!['collapse','tiles','pincer'].includes(this.last)){const r=makeRng((this.seed^0x7f4a7c15)+this.wave*173+this.pc++*11);this.light={g:LIGHT[r.pick(Object.keys(LIGHT))](this,r,this.k),w:0};this.lgap=cl(9-this.k,3,8)}}
  }
  *storm(r){for(let i=0;i<34;i++){const s=r.int(0,3),q=r.range(0,S),a=[0,Math.PI,Math.PI/2,-Math.PI/2][s]+r.range(-.35,.35);this.add(new Bullet({x:[0,S,q,q][s],y:[q,q,0,S][s],vx:Math.cos(a)*125,vy:Math.sin(a)*125,r:7}));yield .2}}
  // ---- drawing (arena units, 0..800) ----
  get cos(){return this.o.cos||{skin:'spark',trail:'line',burst:'shatter',color:'#ffe14d'}}
  draw(c){
    const p=this.player,pal=this.pal,cos=this.cos,skin=x=>find('skin',cos.skin).d(x,cos.color,this.t);
    if(this.well){const w=this.well;for(let i=0;i<4;i++){c.strokeStyle=rgba(pal.accent,.16);c.lineWidth=2;const q=1-((this.t*.35+i/4)%1);c.beginPath();c.arc(w.x,w.y,20+210*q,0,TAU);c.stroke()}glow(c,w.x,w.y,70,pal.accent,.5)}
    const top=[];for(const h of this.hazards){if(h.kind==='bullet'||h.kind==='missile'||h.kind==='comet')top.push(h);else h.draw(c,this)}
    if(this.boss)this.boss.draw(c,this);for(const h of top)h.draw(c,this);
    for(const r of this.rings){const f=r.t/.45;c.globalAlpha=1-f;c.strokeStyle=pal.accent;c.lineWidth=5*(1-f)+1;c.beginPath();c.arc(p===r?0:r.x,r.y,r.r*Math.sqrt(f),0,TAU);c.stroke()}c.globalAlpha=1;
    if(this.dark>.01){const g=c.createRadialGradient(p.x,p.y,70,p.x,p.y,250);g.addColorStop(0,'rgba(3,2,8,0)');g.addColorStop(1,`rgba(3,2,8,${.84*this.dark})`);c.fillStyle=g;c.fillRect(-60,-60,S+120,S+120)}
    this.dark+=((this.event&&this.event.id==='blackout'?1:0)-this.dark)*.06;
    for(const e of this.echoes){ // the ghost and the thread of path between it and you
      c.strokeStyle='#b18cff';c.lineWidth=2;c.setLineDash([3,9]);c.globalAlpha=.4*e.a;c.beginPath();for(let q=0;q<=20;q++){const[x,y]=this.past(e.delay*(1-q/20));q?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.setLineDash([]);
      c.globalAlpha=e.a*(e.live?1:.45);glow(c,e.x,e.y,44,'#b18cff',.9);c.save();c.translate(e.x,e.y);c.strokeStyle='#d9c6ff';c.lineWidth=2.5;c.beginPath();c.arc(0,0,14+Math.sin(this.t*7)*1.5,0,TAU);c.stroke();c.fillStyle=e.live?'#b18cff':'rgba(177,140,255,.3)';c.beginPath();c.arc(0,0,9,0,TAU);c.fill();c.restore();c.globalAlpha=1;
    }
    for(const q of this.parts){c.globalAlpha=1-q.t/q.l;c.fillStyle=q.c;c.fillRect(q.x-q.r,q.y-q.r,q.r*2,q.r*2)}c.globalAlpha=1;
    if(this.state!=='dying'&&this.state!=='over'){
      const n=Math.min(this.hi,46);c.save();if(!this.set.reduced)find('trail',cos.trail).d(c,q=>q*46>n?null:this.past(q*46/120),cos.color,this.t,skin);c.restore();
      if(this.inv>0&&this.t%.16<.08&&this.dashT<=0)c.globalAlpha=.35;
      drawSkin(c,cos.skin,p.x,p.y,cos.color,this.t,Math.atan2(p.fy,p.fx),this.dashT>0?.8:1);c.globalAlpha=1;
      if(this.s.bubble&&this.bub<=0){c.strokeStyle=rgba(pal.safe,.8);c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,24,0,TAU);c.stroke()}
      const q=this.dashes>=this.s.charges?1:this.dashCd/this.s.dashCd;if(q<1){c.strokeStyle=rgba('#ffffff',.75);c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y,20,-Math.PI/2,-Math.PI/2+TAU*q);c.stroke()}
      if(this.focus){c.fillStyle='#fff';c.strokeStyle='#ff2255';c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y,this.s.hit,0,TAU);c.fill();c.stroke();c.strokeStyle=rgba('#ffffff',.25);c.lineWidth=1;c.beginPath();c.arc(p.x,p.y,this.s.graze+this.s.hit,0,TAU);c.stroke()}
    }else if(this.dieT<1.1){c.save();c.translate(p.x,p.y);find('burst',cos.burst).d(c,Math.min(1,this.dieT/1.1),cos.color);c.restore();c.globalAlpha=1}
    c.textAlign='center';for(const q of this.pops){const f=q.t/.8;c.globalAlpha=f<.6?1:1-(f-.6)/.4;c.font=`800 italic ${q.s*(1+.25*Math.max(0,1-q.t*9))}px Display, sans-serif`;c.fillStyle='rgba(5,4,12,.75)';const x=cl(q.x,80,S-80),y=Math.max(26,q.y-34*Math.sqrt(f));c.fillText(q.text,x+1.5,y+2);c.fillStyle=q.c;c.fillText(q.text,x,y)}c.globalAlpha=1;
  }
}
