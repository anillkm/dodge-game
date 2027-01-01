// "Be the Boss": one player is the boss, the others have a minute to bring it down.
// The room says who the boss is, when an attack begins and how much health is left. Every player still simulates the own character alone, so nothing waits for the network.
import {Boss,bossInfo} from './bosses.js';
import {Rival,RIVALS} from './rivals.js';
import {NetGame} from './netgame.js';
import {DIFFS} from './content.js';
import {TRACKS} from './tracks.js';
import {makeRng} from './rng.js';
import {label} from './plate.js';
import {TAU,glow,rgba,style} from './draw.js';
import {HUNT,END,START,LEAD,CHARGE,PACE,EDGE,THROUGH,FORMS,SKILLS,busyOf,coolOf} from './hunt.js';
const A=(b,p,i)=>bossInfo(b).phases[p][i],R=(b,i)=>RIVALS[b].attacks[i];
// Every attack a boss of this game has, four to a form, in the order of the table in hunt.js.
export const MOVES=[
 A('prism',0,0),A('prism',0,1),A('prism',1,0),A('prism',2,0), A('forge',0,0),A('forge',0,1),A('forge',1,0),A('forge',1,1),
 A('warden',0,0),A('warden',1,0),A('warden',1,1),A('warden',2,2), A('abyss',0,0),A('abyss',1,0),A('abyss',1,1),A('abyss',2,0),
 A('mirror',0,0),A('mirror',1,0),A('mirror',1,1),A('mirror',2,0), R(0,1),R(0,3),A('prism',1,1),A('prism',2,1),
 A('abyss',0,1),R(1,1),A('abyss',2,1),A('prism',2,2), A('warden',0,1),R(2,1),A('forge',2,2),A('warden',2,0),
 A('mirror',0,1),A('abyss',2,2),A('forge',2,0),A('mirror',2,3)];
const HOME=[400,230];
export class Overlord extends Boss{
  constructor(h){super('prism',h.k,makeRng(1));this.hunt=true;this.form=0;this.max=h.max;this.hp=h.hp;this.d={name:h.name,title:'',home:HOME};this.x=HOME[0];this.y=HOME[1];this.vx=this.vy=0;this.run=[];this.rage=0;this.mad=false;this.glow=null}
  to(){} // the player moves it, not the attack
  disc(a){const q=Math.min(a,.4);return[this.x+this.vx*q,this.y+this.vy*q]}
  dist(x,y,a=0){const q=Math.min(a,.4);return this.t+a<2.4?Infinity:Math.hypot(x-this.x-this.vx*q,y-this.y-this.vy*q)-this.r}
  damage(n){if(this.t<2.4||!this.net)return;this.net(n);this.flash=1}
  put(p,dt){if(!p)return;const x=p[0],y=p[1],q=Math.min(1,dt*12);this.vx+=((x-this.x)/dt-this.vx)*q;this.vy+=((y-this.y)/dt-this.vy)*q;const v=Math.hypot(this.vx,this.vy);if(v>PACE*1.4){this.vx*=PACE*1.4/v;this.vy*=PACE*1.4/v}this.x=x;this.y=y}
  update(dt,g){
    this.t+=dt;this.flash=Math.max(0,this.flash-dt*5);this.put(g.me?[g.me.x,g.me.y]:g.lord(this),dt);
    this.phase=Math.min(3,Math.max(0,Math.floor((1-this.hp/this.max)*4)));
    while(g.list.length&&g.list[0].tick<=g.tick){const c=g.list.shift();this.form=c.k>>2;this.glow={k:c.k,t:0};this.run.push({c,w:CHARGE/120,co:null})}
    if(this.glow&&(this.glow.t+=dt)>CHARGE/120)this.glow=null;if(g.tick>END)this.run.length=0;
    this.run=this.run.filter(r=>{r.w-=dt;if(r.w>0)return true;if(!r.co)r.co=MOVES[r.c.k](g,makeRng(r.c.seed),this.k*(SKILLS[r.c.k].str||1),this);const n=r.co.next();if(n.done)return false;r.w+=g.qz(n.value);return true})}
  draw(c,g){
    if(this.gone)return;const f=FORMS[this.form],me=!!g.me;if(this.glow){const p=Math.min(1,this.glow.t/(CHARGE/120));c.strokeStyle=rgba(g.pal.hz,.4+.6*p);c.lineWidth=3+3*p;c.beginPath();c.arc(this.x,this.y,this.r+110*(1-p),0,TAU);c.stroke();glow(c,this.x,this.y,this.r*4,g.pal.hz,.5*p)}
    if(this.form<5){this.id=f.id;super.draw(c,g)}else{const d=this.d;this.d={...d,sides:RIVALS[this.form-5].sides};Rival.prototype.draw.call(this,c,g);this.d=d}
    c.fillStyle=style.light?'#3a1d5c':'#ffffff';c.textAlign='center';c.font=`800 ${g.label||14}px Text, sans-serif`;label(c,me?g.you:this.d.name,Math.max(70,Math.min(730,this.x)),this.y-this.r*1.6-8,g.label||14,'Text, sans-serif',false)}
}
export class BossGame extends NetGame{
  constructor(o){super({...o,mode:HUNT,diff:DIFFS[1],mods:[]})}
  netInit(){super.netInit();const h=this.hunt=this.o.hunt,n=this.net;this.role=h.role;this.you=h.you||'';this.list=(h.casts||[]).slice();this.cd={};this.free=START;this.form=0;this.want=null;this.asked=0;this.won=null;this.net={...n,others:t=>n.others(t).filter(o=>o.slot!==h.boss)};for(const c of this.list)this.note(c)}
  nextWave(){
    this.wave=1;this.waveT=this.wt=this.pt=0;this.main=this.light=null;this.gap=this.lgap=1e9;this.waveDur=1e9;this.plan=[];this.kin=1;this.hitWave=0;this.recent=[];this.state='play';this.clearT=0;this.k0=this.k=this.hunt.k;this.s.maxHp=this.hp=this.hunt.hearts||3;this.boss=new Overlord(this.hunt);
    if(this.role==='boss'){this.me={x:HOME[0],y:HOME[1],vx:0,vy:0,fx:0,fy:1};this.s.speed=PACE;this.s.charges=this.dashes=0}
    this.boss.net=n=>{if(!this.out&&this.role==='run'&&this.tick<=END)this.dmgOut+=n*FORMS[this.boss.form].skin};
    this.track=TRACKS.mirror;this.sfx('boss');this.hooks.track&&this.hooks.track('mirror',true);this.hooks.wave&&this.hooks.wave(this)}
  endWave(){} planChallenge(){this.plan=[]}
  // Where the boss stands. With a tape, one place for a picture, and the steps of the picture go there evenly.
  ahead(n){const q=this.net.one(this.hunt.boss,this.tick+n);if(!q){this.way=null;return null}const l=[Math.round(q[0]*8),Math.round(q[1]*8)];this.way=[l[0]/8,l[1]/8,this.tick+n];return l}
  lord(b){const w=this.way;if(w===undefined)return this.net.one(this.hunt.boss,this.tick);if(!w)return null;const k=Math.max(1,w[2]-this.tick+1);return[b.x+(w[0]-b.x)/k,b.y+(w[1]-b.y)/k]}
  // ---- what the room says ----
  note(c){const s=SKILLS[c.k],q=this.hunt.rest||1;this.busy=s.busy*q;(this.got||={})[c.i]=1;this.cd[c.k]=c.tick+coolOf(s,q);this.free=c.tick+busyOf(s,q)}
  cast(c){if(this.got&&this.got[c.i])return;this.heard(9,c.i);this.list.push(c);this.list.sort((a,b)=>a.tick-b.tick);this.note(c);this.want=null;this.asked=0;this.pop(SKILLS[c.k].name,this.boss.x,this.boss.y+84,this.pal.hz,20);this.sfx('w_laser')}
  health(v){const b=this.boss;if(v<b.hp)b.flash=1;b.hp=v}
  // ---- what the boss does ----
  ready(k){return Math.max(0,(this.cd[k]||0)-this.tick)}
  press(i){ // one attack at a time. Pressed a little early it waits for its turn
    if(this.role!=='boss'||this.tick<1)return false;const k=this.form*4+i;if(this.ready(k)>Math.max(60,this.free-this.tick)){this.sfx('nodash');return false}this.want=k;return true}
  next(){for(let i=0;i<4;i++)if(!this.ready(this.form*4+i))return this.press(i);let b=0;for(let i=1;i<4;i++)if(this.ready(this.form*4+i)<this.ready(this.form*4+b))b=i;return this.press(b)}
  turn(d){this.form=(this.form+d+FORMS.length)%FORMS.length;this.sfx('tick')}
  ask(){if(this.want===null||this.tick<Math.max(START,this.free,this.cd[this.want]||0)||this.tick-this.asked<90&&this.asked)return;this.asked=this.tick;this.o.net.cast(this.want)}
  swap(f){const p=this.player,s=this.inset;this.player=this.me;this.inset=EDGE;try{return f()}finally{this.player=p;this.inset=s}}
  move(dt,inp,first){
    if(!this.me)return super.move(dt,inp,first);if(first&&inp.dash){inp.dash=false;this.next()}this.swap(()=>super.move(dt,inp,first));
    // What the attacks aim at on this screen: whoever is nearest. On the others' screens they aim at them.
    if(first||!this.eye){let b=1e9;for(const o of this.net.others(this.tick)){const d=Math.hypot(o.x-this.me.x,o.y-this.me.y);if(d<b){b=d;this.eye=o}}if(this.eye){this.player.x=this.eye.x;this.player.y=this.eye.y;this.player.vx=this.player.vy=0}}}
  glide(dt,inp){if(this.me)this.swap(()=>super.glide(dt,inp));else super.glide(dt,inp)}
  hits(l){for(const o of l){const w=(this.seen||={})[o.name]??(this.hunt.hearts||3),v=o.dead?0:o.hp??w;if(v<w){this.gain(400*(w-v),false);this.run.hurt=(this.run.hurt||0)+w-v}this.seen[o.name]=Math.min(w,v)}}
  // ---- fairness: nobody is hurt after the bell, and the boss by nothing ----
  // The room has decided.
  settle(won,left=0){this.won=won;this.list=[];this.boss.run=[];const b=this.boss;if(won==='run'&&left>0){this.clearHazards(true);b.gone=true}else if(won==='run'){this.burst(b.x,b.y,'#ffffff',60,380);this.shake(16);this.clearHazards(true);b.gone=true;this.sfx('bosshit')}}
  check(h,dt){if(this.me||this.won||this.tick>END){h.near=Infinity;return}const w=h.phased;super.check(h,dt);if(h===this.boss&&h.phased!==w&&!this.out)this.boss.damage(THROUGH-1.8)}
  hit(h){if(!this.me)super.hit(h)}
  admit(l,dt){if(this.me||this.out){this.held=[];this.hazards.push(...l);return}super.admit(l,dt)}
  updateEcho(dt){if(this.me||this.tick>END){this.echoes=[];return}super.updateEcho(dt)}
  // Whoever comes in the middle starts in the middle. There is nothing to replay.
  update(dt,input,now,raw){
    if(!this.began){const w=this.due??this.net.tick(now);if(w>=1){this.began=true;if(w>240){this.tick=Math.floor(w)-1;this.t=this.waveT=this.boss.t=this.tick/120;this.list=this.list.filter(c=>c.tick>this.tick-120)}}}
    super.update(dt,input,now,raw);if(this.me)this.ask()}
  draw(c){
    if(!this.me)return super.draw(c);const b=this.boss,m=this.own||0,x=b.x,y=b.y,o=this.out,d=this.dieT,own=this.own,lo=14+EDGE,cl=v=>Math.max(lo,Math.min(800-lo,v));b.x=cl(this.me.x+this.me.vx*m);b.y=cl(this.me.y+this.me.vy*m);this.own=0;this.out=o||{};this.dieT=9;
    try{super.draw(c)}finally{b.x=x;b.y=y;this.own=own;this.out=o;this.dieT=d}}
}
