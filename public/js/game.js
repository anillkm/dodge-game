import './det.js';
import {label} from './plate.js';
import {S,Blast} from './hazards.js';
import {CH,CH_IDS,PAIRS,FROM,push,veil} from './challenges.js';
import {canEscape} from './reach.js';
import {TRACKS} from './tracks.js';
import {applyTheme,hour} from './themes.js';
import {P,LIGHT,HARD,MAIN,DRILLS} from './patterns.js';
import {Death,Life} from './fate.js';
import {TUNE,WORLDS,DIFFS,UPGRADES,CURSES,SETS,TAGS,baseStats} from './content.js';
import {Boss,BOSS_IDS,bossInfo} from './bosses.js';
import {Rival,RIVALS} from './rivals.js';
import {makeRng} from './rng.js';
import {edge,guarded,TAU,rgba,glow,style} from './draw.js';
import {T} from './lang.js';import * as Feel from './feel.js';
import {find,drawSkin,aura,skinCopy,skinMantle,drawTrail,drawBurst} from './cosmetics.js';
const STEP=1/120,cl=(v,a,b)=>v<a?a:v>b?b:v,HN=960;
const nop=()=>{};
const NOQ={rain:1,spiral:1,sweep:1}; // these depend on exact spacing, so they ignore the beat grid

class Echo{ // the player's own path, replayed late
  constructor(g,delay){this.g=g;this.delay=delay;this.kind='echo';this.near=Infinity;this.cool=0;this.rearm=.55;this.live=false;this.a=0;this.grace=true;this.x=g.player.x;this.y=g.player.y}
  sync(){[this.x,this.y]=this.g.past(this.delay)}
  dist(x,y,a=0){if(!this.live||this.grace)return Infinity;const p=a?this.g.past(Math.max(0,this.delay-a)):[this.x,this.y];return Math.hypot(x-p[0],y-p[1])-9}
}
export class Game{
  constructor(o){
    this.o=o;this.net=o.net||null;this.mode=o.mode;this.diff=!this.net&&['daily','event','rival'].includes(o.mode)?DIFFS[1]:o.diff||DIFFS[1];this.hooks=o.hooks||{};this.head=!!o.headless;this.set=o.settings||{};
    this.seed=(o.seed??Math.floor(Math.random()*4294967296))>>>0;this.rng=makeRng(this.seed);this.upRng=makeRng(this.seed^0x5bd1e995);this.pc=0;this.chRng=makeRng(this.seed^0x2545f491);this.rngFx=makeRng(this.seed^0x1b873593);this.perm=new Set(o.mods||[]);if(this.net)this.netInit();this.ev=[];this.inc=null;this.inset=0;this.bt=0;this.beatN=0;this.sinceHit=0;this.lowT=0;this.chain=0;
    this.order=(o.mode==='adventure'||o.mode==='bossrush')?[0,1,2,3,4]:[0,...this.rng.shuffle([1,2,3,4])];
    this.s=baseStats(this.diff.hp);this.hp=this.s.maxHp;this.up={};this.sets=new Set();
    this.player={x:400,y:560,vx:0,vy:0,fx:0,fy:-1};this.hist=new Float32Array(HN*2);this.hi=0;for(let i=0;i<HN;i++){this.hist[i*2]=400;this.hist[i*2+1]=560}
    this.react={graze:0,dash:0,mult:0,beat:0};this.track=TRACKS.driftline;this.hazards=[];this.q=[];this.held=[];this.waited=this.dropped=0;this.echoes=[];this.parts=[];this.pops=[];this.rings=[];
    this.t=0;this.k=0;this.acc=0;this.score=0;this.mult=1;this.multIdle=0;this.inv=1;this.dashT=0;this.dashes=1;this.dashCd=0;this.dashN=0;this.slipT=0;this.slowT=0;this.stillT=0;this.bub=0;this.kin=1;this.staticN=0;
    this.stop=0;this.shk=0;this.state='play';this.main=null;this.light=null;this.boss=null;this.echoClock=-7;this.echoOn=0;this.well=null;this.dark=0;
    this.run={score:0,time:0,waves:0,grazes:0,close:0,great:0,perfect:0,phase:0,echo:0,dashes:0,hits:0,challenges:0,flawless:0,log:[],bosses:0,bossIds:[],maxMult:1,events:0,clean:0,upgrades:0,sets:0,worlds:0,win:false};
    this.wave=0;this.world=WORLDS[0];this.startWorld=o.world||0;this.wave=o.mode==='adventure'?this.startWorld*5:0;this.beat=0;this.still=false;
    this.drill=o.drill||'lasers';this.drillK=o.drillK??1;this.tut=o.tutorial||false;
    this.pendingPicks=o.mode==='adventure'?this.startWorld*2:o.mode==='rival'?3:0;
    this.path=o.record?{w:[],b:[]}:null;this.tape=o.tape||null;this.pt=0;this.wt=0;
    this.doom=o.doom||0;this.grace=!!o.grace;this.fate=null;this.offers=0; // see fate.js
    this.setWorld(0);
    if(this.pendingPicks)this.offer();else this.nextWave();
  }
  // ---- services used by hazards ----
  get hard(){return this.diff.id==='hairline'&&this.mode!=='training'}
  get warn(){return this.diff.warn} get spd(){return this.diff.spd} get lead(){return this.diff.lead}
  get bpm(){return this.track.bpm}
  has(id){return this.perm.has(id)||this.ev.some(e=>e.id===id)}
  get need(){return 6+Math.min(6,Math.floor(this.k))}
  qz(n){if(n<.3)return n;const h=30/this.bpm;return Math.max(h,Math.round(n/h)*h)} // snap to half beats
  add(h){
    if(this.hazards.length+this.q.length>=420)return h;if(h.warn>.35&&!h.nq)h.warn=this.qz(h.warn);
    if(this.has('giant')){if(h.kind==='bullet'&&h.vx!==undefined){h.r*=1.75;h.vx*=.9;h.vy*=.9}else if(h.kind==='missile')h.r*=1.6;else if(h.kind==='comet')h.r*=1.35}
    this.q.push(h);return h}
  // Hitbox radius right now.
  get hitR(){return this.s.hit*(this.has('big')?1.5:1)}
  // Lets a batch of new hazards in only if the player can still get away from everything. Otherwise it waits a moment, then gives up.
  admit(l,dt){
    const go=l=>{for(const h of l)if(h.warn)this.sfx('w_'+h.kind);this.hazards.push(...l)},safe=l=>l.every(h=>h.kind==='marker')||canEscape(this,l);
    if(this.held.length)this.held=this.held.filter(b=>{b.t+=dt;if((b.n-=dt)>0)return true;b.n=.12;if(safe(b.l)){go(b.l);return false}if(b.t<.8)return true;this.dropped++;return false});
    if(!l.length)return;if(safe(l)){go(l);return}this.waited++;if(l.every(h=>h.kind==='bullet'&&h.vx!==undefined))this.dropped++;else this.held.push({l,t:0,n:.12})}
  sfx(n,a){if(!this.head&&this.hooks.sfx)this.hooks.sfx(n,a)}
  shake(n){this.shk=Math.max(this.shk,n)}
  hitStop(t){this.stop=Math.max(this.stop,t)}
  burst(x,y,col,n,v=170){if(this.head||!style.fx)return;n=Math.min(style.fx>1?n:Math.ceil(n*.4),260-this.parts.length);for(let i=0;i<n;i++){const a=Math.random()*TAU,q=v*(.3+Math.random());this.parts.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,t:0,l:.35+Math.random()*.4,c:col,r:1.5+Math.random()*2.5})}}
  pop(text,x,y,c,s=15){if(this.head)return;if(this.pops.length>9)this.pops.shift();this.pops.push({text,x,y,c,s,t:0})}
  banner(a,b,t=1.7){this.hooks.banner&&this.hooks.banner(a,b,t)}
  past(d){const i=this.hi-1-Math.min(HN-2,Math.round(d/STEP));const k=((i%HN)+HN)%HN;return[this.hist[k*2],this.hist[k*2+1]]}
  heal(n){this.hp=Math.min(this.s.maxHp,this.hp+n)}
  clearHazards(all){for(const h of this.hazards){if(h.x!==undefined&&(h.kind==='bullet'||all))this.burst(h.x,h.y,this.pal.accent,h.kind==='bullet'?2:10,90)}this.hazards.length=0;this.q.length=0;this.held.length=0}
  pulse(x,y,r){r*=this.s.pulse;this.rings.push({x,y,r,t:0});let n=0;for(const h of this.hazards)if((h.kind==='bullet'||h.kind==='missile')&&h.vx!==0&&Math.hypot(h.x-x,h.y-y)<r){h.dead=true;n++;this.burst(h.x,h.y,this.pal.accent,3,80)}return n}
  setWorld(i){
    const w=this.world=WORLDS[i];this.wi=i;this.track=TRACKS[w.id];this.pal=applyTheme(this.cos.theme,w,this.set.colorblind);if(this.o.odd)this.pal=hour(this.pal);
    this.well=w.well?{x:400,y:400,a:0}:null;this.hooks.world&&this.hooks.world(w);
  }
  // ---- flow ----
  nextWave(){
    const m=this.mode;this.wave++;this.waveT=0;this.wt=0;this.pt=0;if(this.path)this.path.w.push(0);this.main=this.light=null;this.gap=1.1;this.lgap=5;this.planChallenge();this.kin=1;this.hitWave=0;this.recent=[];this.state='play';this.clearT=0;
    let n=(this.wave-1)%5+1,wi,boss=false;
    if(m==='rush'){this.setWorld(this.order[Math.floor(this.rng()*5)]);this.waveDur=60;this.k0=1.2;this.banner('60 seconds','Hits cost multiplier, not hearts')}
    else if(m==='training'){this.setWorld(0);this.waveDur=1e9;this.k0=this.drillK;this.gap=.7}
    else if(m==='rival'){wi=4;boss=true;this.setWorld(wi);const v=this.o.rival||(this.o.rival={kind:0,hp:1000,max:1000,rage:0});this.k0=3+Math.min(1.2,v.rage*.3);this.waveDur=1e9}
    else if(m==='bossrush'){wi=(this.wave-1)%5;boss=true;this.setWorld(wi);this.k0=1+this.wave*.5;this.waveDur=1e9}
    else{
      const seq=Math.floor((this.wave-1)/5);wi=this.order[seq%5];if(this.wi!==wi||n===1)this.setWorld(wi);boss=n===5;
      this.k0=m==='adventure'?seq*.85+(n-1)*.25:Math.min(7,(this.wave-1)*.24);this.waveDur=17+Math.min(8,this.wave*.6);
      if(n===1)this.banner(this.world.name,this.world.rule,3);else if(!boss)this.banner('Wave '+this.wave,'',1.2);
    }
    this.k=Math.max(0,this.k0-(boss&&this.wave===5&&this.mode!=='bossrush'?TUNE.first:0)+(this.diff.dens>1?this.diff.dens*(m==='bossrush'?TUNE.bosses[this.wave-1]??1:m==='rush'||m==='training'?(this.hard?.9:TUNE.ramp):this.hard?TUNE.open[this.wave-1]??1:Math.min(1,TUNE.ramp+(this.wave-1)*(1-TUNE.ramp)/3)):this.diff.dens));
    if(this.hard)this.k=Math.min(11,this.k+Math.max(0,this.wave-2)*TUNE.hairline.climb); // Hairline keeps getting tighter
    if(m==='rival'){const v=this.o.rival,d=RIVALS[v.kind%RIVALS.length];this.boss=new Rival(v,this.k,makeRng(this.seed+977));this.banner(d.name,d.title,2.6);this.track=TRACKS[d.track];this.sfx('boss');this.hooks.track&&this.hooks.track(d.track,true)}
    else if(boss){const id=WORLDS[wi].boss;this.boss=new Boss(id,this.k,makeRng(this.seed+this.wave*977));this.waveDur=1e9;this.banner(bossInfo(id).name,bossInfo(id).title,2.4);this.track=TRACKS[id];this.sfx('boss');this.hooks.track&&this.hooks.track(id,true)}else if(m!=='training')this.hooks.track&&this.hooks.track(this.world.id);
    this.sfx('wave');this.hooks.wave&&this.hooks.wave(this);
  }
  endWave(){
    const r=this.run,b=!!this.boss;r.waves++;if(!this.hitWave)r.clean++;this.gain((b?2500:400+60*this.wave)*this.s.finish*(this.hitWave?1:1+this.s.dd),false);if(r.log.length<390)r.log.push([Math.round(this.t*10)/10,Math.floor(this.score),r.grazes]);this.endChallenges(false);this.pop(b?'BOSS DOWN':'WAVE CLEAR',400,360,this.pal.accent,30);
    this.tally();if(b){r.bosses++;r.bossIds.push(this.boss.id);this.burst(this.boss.x,this.boss.y,'#ffffff',60,380);this.boss=null;this.sfx('win');this.heal(1);if((this.wave%5)===0&&this.mode!=='bossrush'||this.mode==='bossrush')r.worlds++}
    this.clearHazards(true);this.main=this.light=null;this.echoes=[];this.echoOn=0;this.echoClock=this.s.stay?6:-5;
    if(this.s.patch&&r.waves%this.s.patch===0)this.heal(1);if(this.s.cleanHeal&&!this.hitWave)this.heal(1);
    const n=(this.wave-1)%5+1;this.state='clear';this.clearT=1.15;this.inc=null;this.sfx('clear');
    this.after=this.mode==='rush'?'win':this.mode==='adventure'&&this.wave>=25||this.mode==='rival'||this.mode==='bossrush'&&this.wave>=5?'win':(b||n===2||n===4)?'offer':'next';
  }
  offer(){
    const pool=UPGRADES.filter(u=>(this.up[u.id]||0)<u.max&&(!u.ok||u.ok(this))),r=this.upRng,out=[];
    while(out.length<3&&pool.length){ // lean toward tags already in the build so sets come together
      const w=pool.map(u=>1+.45*this.tagCount(u.tag)),tot=w.reduce((a,b)=>a+b,0);let q=r()*tot,i=0;while(i<w.length-1&&(q-=w[i])>0)i++;out.push(pool.splice(i,1)[0]);
    }
    // One offer in five also holds a cursed card. Its own dice, so the normal cards stay the same.
    const q=makeRng((this.seed^0x3c6ef372)+this.offers++*7919),luck=q(),l=CURSES.filter(u=>!this.up[u.id]&&(!u.ok||u.ok(this))&&(u.id!=='c_glass'||!this.up.c_blood));if((luck<.2||this.o.curse)&&l.length&&this.pendingPicks<2)out.push(l[Math.floor(q()*l.length)]);
    this.choices=out;this.state='upgrade';this.hooks.upgrade&&this.hooks.upgrade(out,this);
  }
  tagCount(t){let n=0;for(const u of UPGRADES)if(u.tag===t)n+=this.up[u.id]||0;return n}
  choose(i){
    const u=this.choices[i];if(!u||this.state!=='upgrade')return;if(this.tape)this.tape.event(0,i);this.up[u.id]=(this.up[u.id]||0)+1;u.u(this.s,this);this.run.upgrades++;this.dashes=this.s.charges;if(!u.tag)this.run.curses=(this.run.curses||0)+1;this.sfx(u.tag?'pick':'curse');
    if(u.tag&&this.tagCount(u.tag)>=3&&!this.sets.has(u.tag)){this.sets.add(u.tag);this.run.sets++;if(u.tag==='guard')this.phoenix=true;this.banner(TAGS[u.tag]+' complete',SETS[u.tag],2.6)}
    if(this.pendingPicks>1){this.pendingPicks--;this.offer();return}this.pendingPicks=0;this.inv=Math.max(this.inv,1);this.picked();
  }
  picked(){this.nextWave()}
  tally(){const b=this.boss;if(b&&b.rival)Object.assign(this.run,{dmg:Math.round(b.dealt*10)/10,lures:b.lures,through:b.through})}
  finish(win){this.tally();this.state='over';if(this.o.odd&&this.mode!=='training')this.run.hour=1;this.run.win=win;this.run.score=Math.floor(this.score);this.run.time=Math.round(this.t*10)/10;this.run.maxMult=Math.round(this.run.maxMult*10)/10;this.run.wave=this.wave;this.run.world=this.world.id;this.hooks.over&&this.hooks.over(this.run,this)}
  // ---- scoring ----
  gain(n,m=true){const v=n*(m?this.mult:1)*this.diff.mul*this.s.score*(this.has('slowmo')?2:1)*(this.has('big')?1.5:1)*(this.s.edgew&&this.hp===1?1.5:1);this.score+=v;return v}
  // ---- challenges ----
  planChallenge(){ // when, and which, is fixed by the seed: rare early, usual later
    this.plan=[];if(['training','bossrush','rival'].includes(this.mode)||this.tut)return;const r=this.chRng,w=this.mode==='rush'?6:this.wave,b=(this.wave-1)%5===4&&this.mode!=='rush';
    const a=r(),c=r(),d=r(),e=r(),f=r();if(b)return;const id=(q,not)=>{const l=CH_IDS.filter(i=>FROM[i]<=w&&!this.perm.has(i)&&i!==this.lastCh&&i!==not);return l[Math.floor(q*l.length)]};
    if(this.mode==='rush'){const i=id(c),j=id(d,i);this.plan=[{at:9+a*9,ids:[i]},{at:34+e*9,ids:[j]}];return}
    if(w<2||a>Math.min(.9,.3+w*.055))return;let ids=[id(c)];if(w>=11&&d<.35){const p=PAIRS.filter(q=>!q.some(i=>this.perm.has(i)||i===this.lastCh));ids=p[Math.floor(e*p.length)]}
    this.plan=[{at:3+f*5,ids}];
  }
  updateChallenges(dt){
    if(this.plan.length&&!this.ev.length&&!this.inc&&this.waveT>=this.plan[0].at&&this.waveT<this.waveDur-6){const p=this.plan.shift();this.lastCh=p.ids[0];this.inc={ids:p.ids,t:60/this.bpm*4};this.need0=this.need;const h=CH[p.ids[0]];
      this.hooks.banner&&this.hooks.banner(p.ids.map(i=>CH[i].name).join(' + '),typeof h.hint==='function'?h.hint(this):h.hint,2.4,'ch');this.sfx('chalwarn');this.hooks.cue&&this.hooks.cue('build',this.inc.t)}
    if(this.inc&&(this.inc.t-=dt)<=0){const ids=this.inc.ids;this.inc=null;this.startChallenge(ids)}
    for(const e of this.ev){e.t-=dt;if(e.over){e.end=e.t<=0;continue}const h=CH[e.id];h.step&&h.step(this,e,dt);if(e.need&&e.have>=e.need||e.t<=0||e.fail){if(this.net&&e.t>0){this.finishChallenge(e);e.over=true}else e.end=true}} // online a twist keeps its place until its time is up, so attacks stay the same for everyone
    if(this.ev.some(e=>e.end)){const d=this.ev.filter(e=>e.end);this.ev=this.ev.filter(e=>!e.end);for(const e of d)if(!e.over)this.finishChallenge(e)}
    const sh=this.ev.find(e=>e.id==='shrink'),goal=this.perm.has('shrink')?150:sh?150*Math.min(1,(sh.dur-sh.t)/1.6,sh.t/1.2):0;this.inset+=(goal-this.inset)*Math.min(1,dt*8);if(this.inset<.3&&!goal)this.inset=0;
  }
  startChallenge(ids){for(const id of ids){const h=CH[id],e={id,t:h.dur,dur:h.dur,hits:this.run.hits};h.start&&h.start(this,e);this.ev.push(e);if(h.ban==='*')this.main=null;if(h.gen)this.chGen={g:h.gen(this,makeRng(this.seed^(this.wave*7919)^this.pc++)),w:0,sync:!!h.beat,id}}this.hooks.cue&&this.hooks.cue('drop');this.shake(8);this.waveDur=Math.max(this.waveDur,this.waveT+ids.reduce((m,i)=>Math.max(m,CH[i].dur),0)+1.5)}
  finishChallenge(e){
    const h=CH[e.id],ok=!e.fail&&!(e.need&&e.have<e.need);if(this.chGen&&this.chGen.id===e.id)this.chGen=null;
    if(!ok){this.pop('MISSED',400,300,this.pal.accent,26);this.sfx('chalfail');return}
    const clean=this.run.hits===e.hits;this.run.challenges++;if(clean)this.run.flawless++;this.run.events++;const v=this.gain((700+45*this.wave)*(clean?2:1)*(1+this.s.dare)*(this.sets.has('risk')?2:1),false);this.pop((clean?'FLAWLESS +':'SURVIVED +')+Math.round(v),400,300,'#ffe14d',28);this.sfx('chalwin');this.addMult(.5);if(this.s.mend)this.heal(1);this.hooks.challenge&&this.hooks.challenge(e.id,clean);
  }
  endChallenges(){for(const e of this.ev)if(!CH[e.id].goal&&!e.over)this.finishChallenge(e);this.ev=[];this.inc=null;this.chGen=null}
  banned(n){for(const e of this.ev){const b=CH[e.id].ban;if(b==='*'||b&&b.includes(n))return true}for(const i of this.perm){const b=CH[i].ban;if(b&&b!=='*'&&b.includes(n))return true}return false}
  addMult(n){this.mult=Math.min(10,this.mult+n*this.s.gain);this.multIdle=0;this.run.maxMult=Math.max(this.run.maxMult,this.mult)}
  graze(h,d){
    const p=this.player,r=this.run,s=this.s;h.near=Infinity;h.cool=h.rearm;
    let pts,m,name,dmg;const echo=h.kind==='echo';
    if(d<s.perfect){pts=120*(this.sets.has('edge')?1.6:1);m=.34;name='PERFECT';dmg=2.2;r.perfect++;if(this.world.id==='driftline'&&!echo)this.refill();if(s.breath)this.slowT=Math.max(this.slowT,s.breath);this.hitStop(.028)}
    else if(d<s.graze*.56){pts=60;m=.2;name='GREAT';dmg=1.3;r.great++}else{pts=25;m=.1;name='CLOSE';dmg=.7;r.close++}
    if(name==='PERFECT'){if(s.chain&&++this.chain>=3){this.chain=0;this.dashes=s.charges;this.dashCd=0}}else this.chain=0;
    const f=this.bt%1,on=f<.16||f>.86;if(on&&s.onbeat)pts*=1+s.onbeat;for(const e of this.ev)if(e.id==='quota')e.have++;this.react.graze=1;
    pts*=s.grazeMul;if(name==='PERFECT'&&s.needle)this.pulse(p.x,p.y,130);
    r.grazes++;if(echo){pts=(pts+60)*s.echoMul;m+=.1;name='ECHO '+name;r.echo++;dmg+=.6;if(s.resonance)this.refill()}
    this.addMult(m);const v=this.gain(pts);if(this.boss)this.boss.damage(dmg);
    if(s.slip)this.slipT=1;if(s.static&&++this.staticN>=s.static){this.staticN=0;this.pulse(p.x,p.y,190);this.sfx('pulse')}
    this.pop((on&&s.onbeat?'ON BEAT ':'')+name+' +'+Math.round(v),p.x,p.y-24,echo?'#c9adff':name==='PERFECT'?'#ffffff':this.pal.accent,name.endsWith('PERFECT')?19:14);
    this.burst(p.x,p.y,echo?'#b18cff':this.pal.accent,name==='PERFECT'?10:4,120);this.sfx(echo?'echo':'graze',d<s.perfect?2:d<s.graze*.56?1:0);this.hooks.graze&&this.hooks.graze(name,echo,h);
  }
  refill(){if(this.dashes<this.s.charges){this.dashes++;this.dashCd=0}}
  hit(h){
    const s=this.s,p=this.player;if(this.inv>0||this.dashT>0||this.state!=='play')return;
    if(h.kind==='echo'&&s.kindred&&this.kin){this.kin=0;this.inv=.8;this.sfx('shield');this.pop('KINDRED',p.x,p.y-26,'#c9adff',18);return}
    if(s.bubble&&this.bub<=0){this.bub=s.bubble;this.inv=1;this.rings.push({x:p.x,y:p.y,r:90,t:0});this.sfx('shield');this.pop('BLOCKED',p.x,p.y-26,this.pal.safe,18);return}
    this.run.hits++;this.killer=(h.d&&h.d.name?'boss':h.kind||'other')+(this.ev[0]?'+'+this.ev[0].id:'');this.hitWave=1;this.sinceHit=0;this.chain=0;this.mult=s.reset?1:Math.max(1,this.mult*(1-s.loss));this.inv=s.inv;this.shake(14);this.hitStop(.09);this.burst(p.x,p.y,this.pal.hz,26,260);h.cool=1.6;h.near=Infinity;this.flash=1;this.sfx('hit');this.hooks.hit&&this.hooks.hit(h);
    for(const q of this.hazards)if(q.kind==='bullet'&&q.vx!==undefined&&Math.hypot(q.x-p.x,q.y-p.y)<150)q.dead=true;
    if(this.sets.has('flux'))this.slowT=2;
    if(this.mode==='rush'||this.mode==='training'||this.tut)return;
    this.hp-=s.toll;if(this.hp===1){this.sfx('heart');this.lowT=1.6}if(this.hp<=0){if(this.phoenix){this.phoenix=false;this.hp=1;this.inv=3;this.pulse(p.x,p.y,500);this.banner('Phoenix','One more chance',1.6);this.sfx('win');return}
      if(this.grace){this.grace=false;this.hp=0;this.state='fate';this.fate=new Life(this);this.hooks.fate&&this.hooks.fate('life');return}
      this.state='dying';this.dieT=0;this.sfx('die')}
  }
  // ---- update ----
  update(dt,input){
    if(this.state==='upgrade'||this.state==='over')return;
    dt=Math.min(dt,.05);this.fx(dt);
    if(this.state==='fate'){this.fate.update(dt,input);return}
    if(this.doom&&this.t>=this.doom&&this.state==='play'){this.doom=0;this.grace=false;this.stop=0;this.state='fate';this.fate=new Death(this);this.hooks.fate&&this.hooks.fate('death');return}
    if(this.stop>0){this.stop-=dt;return}
    if(this.state==='dying'){this.dieT+=dt;for(const h of this.hazards)h.update(dt*.12,this);this.hazards=this.hazards.filter(h=>!h.dead);if(this.dieT>1.15)this.finish(false);return}
    this.acc+=dt;let first=true;while(this.acc>=STEP){this.acc-=STEP;this.step(STEP,input,first);first=false;if(this.state!=='play'&&this.state!=='clear')break}
  }
  // One picture of a real run. With a tape, the game only ever sees what the tape can hold, so the server can play the very same run again (worker/judge.js).
  play(dt,input,beat,now,raw){
    const t=this.tape;if(!t){this.sync(beat);this.update(dt,input,now,raw);return}if(this.state==='upgrade'||this.state==='over')return;
    const r=t.frame(Math.min(dt,.05),input,beat);this.sync(r.beat);this.update(r.dt,r);if(input.dash&&!r.dash)input.dash=false}
  // What the lot of this run is: see fate.js
  lot(f){const t=this.tape;if(f.doom){const ms=Math.round(f.doom*1e3);if(t)t.event(1,ms);this.doom=Math.max(ms/1e3,this.t+3)}if(f.grace){if(t)t.event(2);this.grace=true}}
  sync(b){ // follow the music's beat when there is one
    if(b==null)return;const d=b-this.bt;if(Math.abs(d)>1)this.bt=b,this.beatN=Math.floor(b);else this.bt+=Math.max(0,d)}
  fx(dt){
    const R=this.react;R.graze=Math.max(0,R.graze-dt*3);R.dash=Math.max(0,R.dash-dt*3);R.mult=(this.mult-1)/9;const f=this.bt%1;R.beat=Math.pow(1-f,3);
    this.shk*=Math.exp(-dt*9);this.flash=Math.max(0,(this.flash||0)-dt*3);
    for(const p of this.parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96}this.parts=this.parts.filter(p=>p.t<p.l);
    for(const p of this.pops)p.t+=dt;this.pops=this.pops.filter(p=>p.t<.8);for(const r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<.45);
  }
  step(dt,inp,first){
    const p=this.player,s=this.s;this.t+=dt;this.wt+=dt;if(this.path&&(this.pt+=dt)>=.1&&this.path.b.length<24000){this.pt-=.1;this.path.w[this.path.w.length-1]++;this.path.b.push(Math.round(p.x*.3125),Math.round(p.y*.3125))}this.bt+=dt*this.bpm/60*(this.has('overdrive')?1.12:1);this.onBeat=false;if(Math.floor(this.bt)!==this.beatN){this.beatN=Math.floor(this.bt);this.onBeat=true;if(this.state==='play')this.beatTick()}
    if(this.state==='clear'){this.clearT-=dt;this.move(dt,inp,first);if(this.clearT<=0){if(this.after==='win')this.finish(true);else if(this.after==='offer')this.offer();else this.nextWave()}return}
    this.waveT+=dt;this.inv-=dt;this.lowT-=dt;this.slipT-=dt;if(this.bub>0)this.bub-=dt;
    this.move(dt,inp,first);
    // hazards run on their own clock so slow motion never slows the player
    let ts=s.haz;if(this.slowT>0){this.slowT-=dt;ts*=.45}if(this.has('slowmo'))ts*=.5;if(this.has('overdrive'))ts*=1.27;if(this.has('warp'))ts*=.92+.33*Math.sin(this.t*2.4);if(this.has('still')){const v=Math.hypot(p.vx,p.vy);this.still2=(this.still2??1)+(Math.min(1,v/200)-(this.still2??1))*Math.min(1,dt*14);ts*=.12+.88*this.still2}const hd=dt*ts,sd=this.net?dt*this.pace():hd;this.ts=ts;
    this.updateChallenges(dt);this.direct(sd);if(this.boss){this.boss.update(sd,this);if(this.boss.dead){this.endWave();return}}
    for(const h of this.hazards)h.update(hd,this);
    if(this.q.length||this.held.length){const l=this.q;this.q=[];this.admit(l,hd)}
    this.updateEcho(dt);
    for(const h of this.hazards)this.check(h,dt);for(const e of this.echoes)this.check(e,dt);if(this.boss)this.check(this.boss,dt);
    this.hazards=this.hazards.filter(h=>!h.dead);
    if(this.state!=='play')return;
    if(this.mode!=='training'){this.gain(10*dt);this.multIdle+=dt;if(this.multIdle>s.idle)this.mult=Math.max(1,this.mult-.16*dt)}
    if(this.waveT>this.waveDur&&!this.boss)this.endWave();
  }
  beatTick(){const s=this.s;this.sinceHit++;if(s.back&&this.sinceHit%s.back===0){this.addMult(.5/s.gain);this.pop('BACKBEAT',this.player.x,this.player.y-30,this.pal.accent,15)}if(this.sets.has('beat')&&this.beatN%16===0){this.pulse(this.player.x,this.player.y,170);this.sfx('pulse')}}
  check(h,dt){
    if(h.cool>0)h.cool-=dt;const p=this.player,s=this.s,d=h.dead?Infinity:h.dist(p.x,p.y)-this.hitR;
    if(d<=0){
      if(this.dashT>0){if(h.phased!==this.dashN){h.phased=this.dashN;h.near=Infinity;h.cool=h.rearm;this.run.phase++;const v=this.gain(150*s.phaseMul);this.addMult(.25);this.pop('PHASED +'+Math.round(v),p.x,p.y-24,'#fff',17);this.sfx('phase');if(this.boss){if(!this.boss.rival)this.boss.damage(1.8);else if(h===this.boss&&this.boss.hurt(7)>0)this.boss.through++}}}
      else if(this.inv<=0)this.hit(h);return;
    }
    if(h.cool>0||this.inv>0||this.dashT>0){h.near=Infinity;return}
    if(d<h.near&&d<s.graze)h.near=d;else if(h.near<Infinity&&(d>h.near+9||d>=s.graze))this.graze(h,h.near);
  }
  move(dt,inp,first){
    const p=this.player,s=this.s;let mx=inp.mx||0,my=inp.my||0;if(this.has('mirror')){mx=-mx;my=-my}const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
    let sp=s.speed*(inp.focus?.45:1)*(this.slipT>0?1+s.slip:1),vx=mx*sp,vy=my*sp;
    if(inp.target){const dx=inp.target.x-p.x,dy=inp.target.y-p.y,d=Math.hypot(dx,dy),v=Math.min(d/dt*.35,sp*1.3);if(d>.6){vx=dx/d*v;vy=dy/d*v}else vx=vy=0}
    if(inp.dash&&this.has('nodash')){inp.dash=false;this.sfx('nodash')}
    if(inp.dash&&this.dashes>0&&this.dashT<=0){inp.dash=false;this.react.dash=1;const f=this.bt%1;if(s.kickb&&(f<.18||f>.84))this.dashCd+=s.dashCd*s.kickb*.5;
     
      this.dashN++;this.run.dashes++;if(s.dashTax&&this.state==='play')this.mult=Math.max(1,this.mult-s.dashTax);if(!(this.sets.has('dash')&&this.dashN%2===0))this.dashes--;this.dashT=.155;const v=Math.hypot(vx,vy);if(v>20){p.fx=vx/v;p.fy=vy/v}this.sfx('dash');this.burst(p.x,p.y,this.cos.color,8,140);this.hooks.dash&&this.hooks.dash();
    }
    if(this.dashes<s.charges){this.dashCd+=dt;if(this.dashCd>=s.dashCd){this.dashCd=0;this.dashes++;this.sfx('ready')}}else this.dashCd=0;
    if(this.dashT>0){
      if(this.dashT>.11&&!inp.target){const n=Math.hypot(vx,vy);if(n>20){p.fx=vx/n;p.fy=vy/n}} // a direction pressed just after the dash still counts
      this.dashT-=dt;const v=1120*s.dashLen;p.vx=p.fx*v;p.vy=p.fy*v;if(this.dashT<=0){this.inv=Math.max(this.inv,.09);const v2=Math.hypot(vx,vy);if(v2<1&&!this.world.ice&&!this.has('zerog'))p.vx=p.vy=0;else{p.vx=vx;p.vy=vy}if(s.dashClear)this.pulse(p.x,p.y,s.dashClear);if(inp.target&&inp.onDash)inp.onDash(p)}}
    else{const zg=this.has('zerog'),ice=this.world.ice;if(zg||ice){const q=1-Math.exp(-dt*(zg?3.4:9.4));p.vx+=(vx-p.vx)*q;p.vy+=(vy-p.vy)*q}else if(inp.target){p.vx=vx;p.vy=vy}else{const q=1-Math.exp(-dt/(vx||vy?.015:.011));p.vx+=(vx-p.vx)*q;p.vy+=(vy-p.vy)*q;if(!vx&&!vy&&Math.hypot(p.vx,p.vy)<6)p.vx=p.vy=0}} // full speed in three frames, a stop in two
    let wx=0,wy=0;if(this.well&&this.state==='play'){const w=this.well;w.a+=dt*.35;w.x=400+Math.cos(w.a)*120;w.y=400+Math.sin(w.a*1.3)*120;const dx=w.x-p.x,dy=w.y-p.y,d=Math.hypot(dx,dy)||1,f=62*Math.min(1,d/60);wx=dx/d*f;wy=dy/d*f}
    if(this.has('wind')&&this.state==='play'){const e=this.ev.find(e=>e.id==='wind'),a=e?e.dir:Math.floor(this.t/6)*2.4;wx+=Math.cos(a)*105;wy+=Math.sin(a)*105}
    if(this.ev.length&&this.state==='play'){const[a,b]=push(this,p.x,p.y);wx+=a;wy+=b}
    if(this.tug){wx+=this.tug[0];wy+=this.tug[1]} // the bond, see bondgame.js
    const v=Math.hypot(vx,vy);if(v>20&&this.dashT<=0){ // two keys let go a moment apart still mean the diagonal
      const X=vx/v,Y=vy/v,turn=Math.abs(p.fx)>.4&&Math.abs(p.fy)>.4&&Math.min(Math.abs(X),Math.abs(Y))<.4&&X*p.fx+Y*p.fy>.6;this.axT=turn?(this.axT||0)+dt:0;if(!turn||this.axT>.07){p.fx=X;p.fy=Y}}
    const lo=14+this.inset,hi=S-lo;p.x=cl(p.x+(p.vx+wx)*dt,lo,hi);p.y=cl(p.y+(p.vy+wy)*dt,lo,hi);
    if((p.x<=lo&&p.vx<0)||(p.x>=hi&&p.vx>0))p.vx=0;if((p.y<=lo&&p.vy<0)||(p.y>=hi&&p.vy>0))p.vy=0;
    this.hist[this.hi%HN*2]=p.x;this.hist[this.hi%HN*2+1]=p.y;this.hi++;
    if((this.world.id==='cinder'||this.has('floor'))&&this.state==='play'&&this.mode!=='training'){this.stillT=v<25?this.stillT+dt:0;if(this.stillT>1.5){this.stillT=0;this.add(new Blast({x:p.x,y:p.y,r:74,warn:.9*this.warn}))}}
  }
  updateEcho(dt){
    const w=this.world,sw=this.has('swarm'),boss=this.boss&&this.boss.d.echo,tr=this.mode==='training'&&this.drill!=='echo';if(tr||this.tut==='noecho'){this.echoes=[];return}
    if(this.echoOn<=0){this.echoClock+=dt;const need=this.mode==='training'?1:w.twin?3.5:9;
      if(this.echoClock>need||sw&&!this.echoes.length){const n=Math.min(4,(sw||boss?3:w.twin||this.k>5?2:1)+(this.s.twin?1:0));this.echoes=[];for(let i=0;i<n;i++)this.echoes.push(new Echo(this,this.s.echoDelay+i*.85));this.echoOn=this.s.stay?1e9:(sw?8:7.5*this.s.echoDur)+1.2;this.echoAge=0;this.echoClock=0;this.sfx('echoin');this.hooks.echo&&this.hooks.echo()}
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
    const run=slot=>{const c=this[slot];if(!c)return false;c.w-=dt;let i=0;while(c.w<=0&&i++<20){const n=c.g.next();if(n.done){this[slot]=null;return false}c.w+=c.nq?n.value:this.qz(n.value)}return true};
    if(this.chGen){if(this.chGen.sync&&this.onBeat)this.chGen.sync=false;if(!this.chGen.sync)run('chGen')}
    if(this.mode==='rush')this.k=Math.min(6.5,1.2+this.waveT/60*4.2+this.diff.dens*.8);
    if(this.boss)return;const quiet=this.ev.some(e=>CH[e.id].ban==='*');
    if(!run('main')){this.gap-=dt;const go=this.gap<=0&&(this.onBeat||this.gap<-.7);if(go&&!quiet&&!(this.inc&&this.inc.t<.8)&&this.waveT<this.waveDur-2.5){
      const r=makeRng((this.seed^0x9e3779b9)+this.wave*131+this.pc++*7);let nm;
      if(this.mode==='training'){const l=DRILLS[this.drill]||DRILLS.lasers;if(!l.length)return;nm=r.pick(l)}
      else{const free=n=>!this.recent.includes(n)&&!this.banned(n)&&!(this.inc&&CH[this.inc.ids[0]].ban&&(CH[this.inc.ids[0]].ban==='*'||CH[this.inc.ids[0]].ban.includes(n)));let pool=Object.keys(MAIN).filter(n=>MAIN[n]<=this.k+(this.hard?1.4:.01)&&free(n));for(const q of this.world.sig)if(free(q))pool.push(q,q,q);if(!pool.length)pool=['fan','crossfire'];nm=r.pick(pool);this.recent.push(nm);if(this.recent.length>3)this.recent.shift()}
      this.last=nm;this.main={g:P[nm](this,r,this.k),w:0,nq:NOQ[nm]};this.gap=cl(1.15-this.k*.1,.35,1.4)*this.warn;if(this.hard&&this.wave>1&&r()<Math.min(.6,.2+this.wave*.04))this.lgap=Math.min(this.lgap,.5);
    }}
    if(!run('light')&&this.mode!=='training'){this.lgap-=dt;const T=this.hard?HARD:LIGHT;if(this.lgap<=0&&this.k>1.6&&!this.ev.length&&!this.inc&&!['collapse','tiles','pincer','lattice'].includes(this.last)){const r=makeRng((this.seed^0x7f4a7c15)+this.wave*173+this.pc++*11);this.light={g:T[r.pick(Object.keys(T))](this,r,this.k),w:0};this.lgap=this.hard?cl(TUNE.hairline.gap-this.k*.55,1.4,5):cl(9-this.k,3,8)}}
  }
  // ---- drawing (arena units, 0..800) ----
  get cos(){return this.o.cos||{skin:'spark',trail:'line',burst:'shatter',color:'#ffe14d'}}
  // Another run of today's seed, faint and underneath every hazard. It never collides with anything.
  drawGhost(c){
    const G=this.o.ghost;if(!G||this.state==='over')return;const n=G.w[this.wave-1];if(!n)return;const q=Math.min(n-1,this.wt*10-1),i=Math.max(0,Math.floor(q)),o=G.at[this.wave-1]+i,f=Math.max(0,Math.min(1,q-i)),j=Math.min(o+1,G.at[this.wave-1]+n-1),x=(G.b[o*2]+(G.b[j*2]-G.b[o*2])*f)*3.2,y=(G.b[o*2+1]+(G.b[j*2+1]-G.b[o*2+1])*f)*3.2,last=!G.w[this.wave],a=last&&this.wt*10>n?Math.max(0,1-(this.wt*10-n)/12):1;if(!a)return;
    c.save();c.globalAlpha=.3*a;c.strokeStyle=c.fillStyle=style.light?'#3a1d5c':'#ffffff';c.lineWidth=2;c.beginPath();c.arc(x,y,13,0,TAU);c.stroke();c.globalAlpha=.16*a;c.beginPath();c.arc(x,y,10,0,TAU);c.fill();c.globalAlpha=.3*a;c.font='700 14px Text, sans-serif';c.textAlign='center';label(c,G.name,cl(x,60,S-60),y<40?y+32:y-20,14,'Text, sans-serif',style.fx<1);c.restore();
  }
  // The world moves in fixed steps. What is left over of a frame is drawn ahead, so motion is even at 60, 90, 120 or 144 Hz.
  draw(c){
    const a=this.state==='play'&&this.stop<=0?Math.min(this.acc,STEP):0,m=this.own===undefined?a:this.own,p=this.player,x=p.x,y=p.y,b=a*(this.ts||1),l=a?this.hazards.filter(h=>h.kind==='bullet'&&h.vx!==undefined):[];
    if(a||m){const lo=14+this.inset;p.x=cl(x+p.vx*m,lo,S-lo);p.y=cl(y+p.vy*m,lo,S-lo);for(const h of l){h.x0=h.x;h.y0=h.y;h.x+=h.vx*b;h.y+=h.vy*b}}
    try{this.paint(c)}finally{if(a||m){p.x=x;p.y=y;for(const h of l){h.x=h.x0;h.y=h.y0}}}
  }
  paint(c){
    this.drawGhost(c);const p=this.player,pal=this.pal,cos=this.cos,R={...this.react,under:true,enter:style.calm?0:Math.max(0,1-this.t/1.5)},skin=x=>skinCopy(x,cos.skin,cos.color,this.t,R);
    if(this.inset>1){const i=this.inset;c.fillStyle=rgba(pal.hz,.16);c.beginPath();c.rect(-10,-10,S+20,S+20);c.rect(i,S-i,S-2*i,2*i-S);c.fill('evenodd');c.strokeStyle=pal.accent;c.lineWidth=4;c.strokeRect(i,i,S-2*i,S-2*i)}
    for(const e of this.ev)!e.over&&CH[e.id].draw&&CH[e.id].draw(c,this,e);if(this.perm.has('wind'))CH.wind.draw(c,this,{dir:Math.floor(this.t/6)*2.4});
    if(this.well){const w=this.well;for(let i=0;i<4;i++){c.strokeStyle=rgba(pal.accent,.16);c.lineWidth=2;const q=1-((this.t*.35+i/4)%1);c.beginPath();c.arc(w.x,w.y,20+210*q,0,TAU);c.stroke()}glow(c,w.x,w.y,70,pal.accent,.5)}
    // Everything the player wears goes under every hazard and warning, in colours that cannot pass for danger.
    const alive=this.state!=='dying'&&this.state!=='over'&&!this.out,ang=Math.atan2(p.fy,p.fx),body=()=>{
      if(this.inv>0&&this.t%.16<.08&&this.dashT<=0)c.globalAlpha=.35;Feel.body(c,this,()=>drawSkin(c,cos.skin,p.x,p.y,cos.color,this.t,ang,(this.dashT>0?.8:1)*(this.has('big')?1.5:1)*(1+.07*R.beat+.12*R.graze),R));c.globalAlpha=1};
    guarded(c,pal.hz,()=>{
      if(this.state!=='over'&&!this.out&&!this.o.headless)skinMantle(c,cos.skin,p.x,p.y,cos.color,this.t,ang,R);
      if(alive){const n=Math.min(this.hi,46);drawTrail(c,cos.trail,q=>q*46>n?null:this.past(q*46/120),cos.color,this.t,skin,R);if(cos.aura)aura(c,p.x,p.y,cos.aura,cos.color,this.t,R);Feel.under(c,this);body()}
      else if(this.dieT<1.1){c.save();c.translate(p.x,p.y);drawBurst(c,cos.burst,Math.min(1,this.dieT/1.1),cos.color);c.restore();c.globalAlpha=1}
    });
    const top=[];for(const h of this.hazards){if(h.kind==='bullet'||h.kind==='missile'||h.kind==='comet')top.push(h);else h.draw(c,this)}
    if(this.boss)this.boss.draw(c,this);for(const h of top)h.draw(c,this);
    for(const r of this.rings){const f=r.t/.45;c.globalAlpha=1-f;c.strokeStyle=pal.accent;c.lineWidth=5*(1-f)+1;c.beginPath();c.arc(r.x,r.y,r.r*Math.sqrt(f),0,TAU);c.stroke()}c.globalAlpha=1;
    if(this.dark>.01){const g=c.createRadialGradient(p.x,p.y,70,p.x,p.y,250);g.addColorStop(0,'rgba(3,2,8,0)');g.addColorStop(1,`rgba(3,2,8,${.84*this.dark})`);c.fillStyle=g;c.fillRect(-60,-60,S+120,S+120);c.globalAlpha=.34*this.dark;for(const h of this.hazards)h.draw(c,this);if(this.boss)this.boss.draw(c,this);c.globalAlpha=1} // hazards stay faintly visible: no invisible hits
    if(this.ev.length&&veil(c,this)){if(alive)guarded(c,pal.hz,body);c.globalAlpha=.38;for(const h of this.hazards)h.draw(c,this);if(this.boss)this.boss.draw(c,this);c.globalAlpha=1}
    this.dark+=((this.has('dark')?1:0)-this.dark)*.06;
    for(const e of this.echoes){ // the ghost and the thread of path between it and you
      c.strokeStyle='#b18cff';c.lineWidth=2;c.setLineDash([3,9]);c.globalAlpha=.4*e.a;c.beginPath();for(let q=0;q<=20;q++){const[x,y]=this.past(e.delay*(1-q/20));q?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.setLineDash([]);
      c.globalAlpha=e.a*(e.live?1:.45);glow(c,e.x,e.y,44,'#b18cff',.9);c.save();c.translate(e.x,e.y);c.strokeStyle='#d9c6ff';c.lineWidth=2.5;c.beginPath();c.arc(0,0,14+Math.sin(this.t*7)*1.5,0,TAU);edge(c,5);c.fillStyle=e.live?'#b18cff':'rgba(177,140,255,.3)';c.beginPath();c.arc(0,0,9,0,TAU);c.fill();c.restore();c.globalAlpha=1;
    }
    for(const q of this.parts){c.globalAlpha=1-q.t/q.l;c.fillStyle=q.c;c.fillRect(q.x-q.r,q.y-q.r,q.r*2,q.r*2)}c.globalAlpha=1;
    if(alive){
      if(this.s.bubble&&this.bub<=0){c.strokeStyle=rgba(pal.safe,.8);c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,24,0,TAU);c.stroke()}
      const q=this.dashes>=this.s.charges?1:this.dashCd/this.s.dashCd;if(q<1){c.strokeStyle=rgba('#ffffff',.75);c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y,20,-Math.PI/2,-Math.PI/2+TAU*q);c.stroke()}
      if(this.focus){c.fillStyle='#fff';c.strokeStyle='#ff2255';c.lineWidth=2.5;c.beginPath();c.arc(p.x,p.y,this.hitR,0,TAU);c.fill();c.stroke();c.strokeStyle=rgba('#ffffff',.25);c.lineWidth=1;c.beginPath();c.arc(p.x,p.y,this.s.graze+this.s.hit,0,TAU);c.stroke()}
      else{c.fillStyle='#07040f';c.beginPath();c.arc(p.x,p.y,5,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,3.4,0,TAU);c.fill()} // the point that must not be touched, the same for every skin
    }
    Feel.last(c,this);c.textAlign='center';for(const q of this.pops){const f=q.t/.8;c.globalAlpha=f<.6?1:1-(f-.6)/.4;c.font=`800 italic ${q.s*(1+.25*Math.max(0,1-q.t*9))}px Display, sans-serif`;c.fillStyle=style.light?'rgba(255,255,255,.85)':'rgba(5,4,12,.75)';const x=cl(q.x,80,S-80),y=Math.max(26,q.y-34*Math.sqrt(f));const tx=T(q.text);c.fillText(tx,x+1.5,y+2);c.fillStyle=style.light&&/^#(fff|ffe14d|c9adff)/.test(q.c)?'#3a1d5c':q.c;c.fillText(tx,x,y)}c.globalAlpha=1;
  }
}
