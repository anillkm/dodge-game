// Online rooms and presence, as Durable Objects in a Worker of their own (echoskim-online). Only the site's Worker can reach it.
// Each room is one object. It hands out the seed, the start time and the order of the finish. It never moves anybody: every player does that alone.
import {tell} from './say.js';
import {sit} from './judge.js';
import {lot,weekNo,dayKey,decreeDefault,DECREE_IDS} from '../public/js/period.js';
import {WEEKLY,MODES,DIFFS,UPGRADES,CURSES} from '../public/js/content.js';
import {plausible} from './index.js';
import {CrowdCore,seal,fits,goodPw} from './crowd.js';
import * as hunt from './hunt.js';
import {roundPoints} from '../public/js/season.js';
const J=JSON.stringify,own=(o,k)=>Object.hasOwn(o,k),MODE=new Set([...MODES.map(m=>m.id),hunt.HUNT]),DIFF=new Set(DIFFS.map(d=>d.id)),DRILL=new Set(['lasers','bullets','shockwaves','walls','spinners','missiles','zones','pendulums','nets','boomerangs','shears','fuses','tides','echo']);
export const VIS=['open','locked','private'];
export const CAP={duel:2,group:8},MIN={duel:2,group:2},WAIT=4500,GRACE=3e4,KEEP=9e5,HOST=12e4,AWAY=3e4,SILENT=3e4; // half a minute: a tunnel, a phone call or the change from Wi-Fi to mobile data does not cost the round
const WINS={adventure:300,rush:58,bossrush:40,rival:15,training:58}; // modes with an end, and the seconds it takes at the very least
// Finishers first, the earlier the better, then the higher score. Then whoever lived longest. The same moment is the same place.
export function ranks(l){
  const k=o=>o.win?[2,-o.tick,o.score]:[o.last?1:0,o.tick,0],cmp=(a,b)=>{const x=k(a),y=k(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return y[i]-x[i];return 0},s=l.slice().sort((a,b)=>cmp(a,b)||a.slot-b.slot);
  s.forEach((o,i)=>o.rank=i&&!cmp(s[i-1],o)?s[i-1].rank:i+1);return s}
export const look=l=>{l=l&&typeof l==='object'?l:{};return{skin:/^[a-z0-9_-]{1,24}$/i.test(l.skin)?l.skin:'spark',color:/^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#ffe14d',trail:/^[a-z0-9_-]{1,24}$/i.test(l.trail)?l.trail:'line'}};
const CARD=Object.fromEntries([...UPGRADES,...CURSES].map(u=>[u.id,u.max||1]));
const sane=(r,m,d,secs)=>!plausible(r,['daily','event','training'].includes(m)?'endless':m==='rival'?'bossrush':m,d,secs);
// The rules of a room without any network in them. io: now, send(id,data), cut(id,code), save(state), wake(ms|null).
export class RoomCore{
  constructor(io,s){this.io=io;this.s=s||null;this.mem={};this.lf=0;this.pend=0;this.boot=io.now()}
  list(){return Object.values(this.s.pl).sort((a,b)=>a.slot-b.slot)}
  all(m,not){const d=typeof m==='object'&&!(m instanceof Uint8Array)?J(m):m;for(const p of this.list())if(p.on&&p.id!==not)this.io.send(p.id,d)}
  get tick(){return(this.io.now()-this.s.m.at)*.12}
  state(){const s=this.s;for(const p of this.list())if(p.on)this.io.send(p.id,J({t:'room',code:s.code,kind:s.kind,cap:CAP[s.kind],min:MIN[s.kind],mode:s.mode,diff:s.diff,drill:s.drill,vis:s.vis||'private',phase:s.phase,...this.turns(),you:p.slot,pl:this.list().map(q=>({slot:q.slot,name:q.name,title:q.title||'',guest:!!q.guest,look:q.look,ready:!!q.ready,on:!!q.on&&!q.hid,ms:q.ms||0,host:q.id===s.host,...(q.vol?{vol:1}:{})}))}))}
  // Who the next boss is, for the room page.
  turns(){const s=this.s;if(s.mode!==hunt.HUNT)return{};const l=this.list().filter(p=>this.here(p)),b=s.pl[hunt.who(s,l)];return{turn:s.turn||'order',...(b?{next:b.slot}:{})}}
  keep(){this.report();this.io.save(this.s);this.plan()}
  // What the list of rooms and the counter may know. Told when it changes, and every two minutes as a sign of life.
  report(){
    const s=this.s,h=s&&s.pl[s.host];if(!s||!this.io.tell||!h)return;const l=this.list().filter(p=>this.here(p)),now=this.io.now(),o={c:s.code,n:h.name,...(h.title?{ti:h.title}:{}),...(h.guest?{g:1}:{}),k:s.kind,m:s.mode,d:s.diff,p:l.length,cap:CAP[s.kind],ph:s.phase,v:s.vis||'private',...(s.vis==='locked'?{l:1}:{}),...(this.list().length>=CAP[s.kind]&&!this.idle()?{f:1}:{}),who:[...new Set(l.map(p=>p.did||p.id))]},k=J(o);
    if(s.told&&s.told.k===k&&(now-s.told.at<115e3||!l.length))return;s.told={k,at:now};this.io.tell(o)}
  // Phones cut the line whenever another app is in front, so being away is normal: the seat waits.
  here(p){return!!p.on&&!p.hid&&!(this.io.stale&&this.io.stale(p.id))}
  since(p){return this.here(p)?0:!p.on?p.gone:p.hid||this.io.now()}
  idle(){const now=this.io.now();return this.list().filter(p=>!this.here(p)&&now-this.since(p)>=HOST&&!(this.s.phase==='play'&&this.s.m.ids.includes(p.id)&&!this.s.m.out[p.id])).sort((a,b)=>this.since(a)-this.since(b))[0]||null}
  // Why somebody cannot come in, or null.
  // o: who has blocked this player, their mark, and what the password check said (null: right).
  deny(id,acc=id,o={}){
    const s=this.s;if(!s)return'gone';if(own(s.pl,id))return null;if(s.no.includes(acc))return'removed';if(o.nb&&own(s.pl,s.host)&&o.nb.includes(s.pl[s.host].acc))return'shut';
    if(this.list().length>=CAP[s.kind]&&!this.idle())return'full';return s.vis==='locked'&&id!=='?'&&!(o.ref&&(s.let||[]).includes(o.ref))?o.pw===undefined?'pw':o.pw:null}
  // Five wrong passwords from one place in ten minutes, or forty from anywhere, and the door stays shut for a while. Counted before the check, so asking faster does not help.
  async knock(pw,from){
    const s=this.s;if(!s||s.vis!=='locked')return null;if(!pw)return'pw';const now=this.io.now(),T=(s.tries||[]).filter(t=>now-t[1]<6e5);if(T.filter(t=>t[0]===from).length>=5||T.length>=40)return'tries';
    const t=[from,now];s.tries=[...T,t];const ok=await fits(pw,s.pw);if(ok&&this.s){this.s.tries=this.s.tries.filter(x=>x!==t)}if(this.s)this.io.save(this.s);return ok?null:'pwbad'}
  async lock(v,pw){const s=this.s;if(!s||!VIS.includes(v))return;if(v==='locked'){if(pw===undefined&&s.pw);else if(!goodPw(pw))return'A password has 4 to 20 characters.';else{const h=await seal(pw);if(this.s!==s)return;s.pw=h;s.tries=[]}}else{delete s.pw;delete s.tries}s.vis=v}
  join(p,make){
    const mine=!this.s;if(!this.s){if(!make)return'gone';this.s={code:make.code,kind:own(CAP,make.kind)?make.kind:'duel',mode:MODE.has(make.mode)?make.mode:'endless',diff:DIFF.has(make.diff)?make.diff:'standard',drill:'bullets',host:p.id,phase:'lobby',pl:{},no:[],m:null,vis:VIS.includes(make.vis)&&(make.vis!=='locked'||make.pw)?make.vis:'private',...(make.vis==='locked'&&make.pw?{pw:make.pw}:{})}}
    const why=mine?null:this.deny(p.id,p.acc,{nb:p.nb,ref:p.ref,pw:p.pass});if(why)return why;const s=this.s,old=own(s.pl,p.id)?s.pl[p.id]:null,acc=p.acc||p.id;if(!old&&this.list().length>=CAP[s.kind]){const q=this.idle();this.io.send(q.id,J({t:'bye',why:'seat'}));this.io.cut(q.id,4003);delete s.pl[q.id]}
    // The same account on a second device is a second player: "name (2)".
    let nth=1;if(!old)while(this.list().some(q=>q.acc===acc&&q.nth===nth))nth++;
    if(old)Object.assign(old,{...(p.did?{did:p.did}:{}),on:1,gone:0,hid:0,title:p.title||'',name:p.name+(old.nth>1?` (${old.nth})`:''),look:p.look});else{let i=0;while(this.list().some(q=>q.slot===i))i++;s.pl[p.id]={id:p.id,...(p.did?{did:p.did}:{}),acc,nth,slot:i,name:p.name+(nth>1?` (${nth})`:''),title:p.title||'',guest:p.guest?1:0,look:p.look,ready:0,on:1,gone:0,ms:0}}
    s.pl[p.id].nb=p.nb||[];this.mem[p.id]={...this.mem[p.id],seen:this.io.now()};this.crown();this.state();
    // The round this player missed the end of. The page knows whether it still waits for it.
    if(s.phase==='lobby'&&s.last&&s.last.ids.includes(p.id))this.io.send(p.id,J({t:'over',no:s.last.no,rows:s.last.rows,...(s.last.won?{won:s.last.won}:{})}));
    if(s.phase==='play'){this.io.send(p.id,J(this.start(p.id,1)));for(const l of s.m.led)this.io.send(p.id,J(l));for(const g of s.m.gos)this.io.send(p.id,J(g));for(const[id,u]of Object.entries(s.m.ups||{}))if(id!==p.id)this.io.send(p.id,J({t:'ups',slot:s.m.sl[id],u}));for(const[id,o]of Object.entries(s.m.out))this.io.send(p.id,J({t:'dead',slot:s.m.sl[id],tick:o.tick,win:o.win}));this.settle()}
    this.keep();return null}
  start(id,back){const m=this.s.m;return{t:'go',back:!!back,no:m.no,now:this.io.now(),at:m.at,seed:m.seed,mode:m.mode,diff:m.diff,drill:m.drill,mods:m.mods,kind:m.kind,n:m.ids.length,slots:m.ids.map(i=>m.sl[i]),out:!!m.out[id],watch:!m.ids.includes(id),lot:m.lots[id]||null,...(m.boss?{hunt:hunt.brief(m)}:{})}}
  begin(o){
    const s=this.s,on=this.list().filter(p=>this.here(p)||p.id===s.host&&p.on);if(on.length<MIN[s.kind])return'Waiting for a second player.';if(on.some(p=>!p.ready&&p.id!==s.host))return'Not everyone is ready yet.';
    const now=this.io.now(),r=n=>crypto.getRandomValues(new Uint32Array(n)),ids=on.map(p=>p.id),d=dayKey(now),rule=DECREE_IDS.includes(o.rule)?o.rule:decreeDefault(d),lots={};
    for(const i of ids){const q=r(2),l=lot(q[0],q[1],s.mode);if(l)lots[i]=l} // the same 1 in 1,000 as anywhere else, drawn for each player
    s.m={no:(s.m?s.m.no:0)+1,at:now+WAIT,seed:r(1)[0],mode:s.mode,diff:s.diff,drill:s.drill,mods:s.mode==='daily'&&rule?[rule]:s.mode==='event'?WEEKLY[weekNo(now)%WEEKLY.length].mods:[],kind:Number.isInteger(o.boss)&&o.boss>=0&&o.boss<4?o.boss:weekNo(now)%4,ids,sl:Object.fromEntries(on.map(p=>[p.id,p.slot])),nm:Object.fromEntries(on.map(p=>[p.id,p.name])),ti:Object.fromEntries(on.filter(p=>p.title).map(p=>[p.id,p.title])),gu:on.filter(p=>p.guest).map(p=>p.id),lots,ups:{},out:{},pick:{},led:[],gos:[]};s.last=null;if(s.mode===hunt.HUNT)hunt.open(s,s.m,on);
    s.phase='play';this.pend=0;this.lf=now;for(const p of this.list()){p.ready=0;if(p.hid)p.hid=now;this.mem[p.id]={seen:now,dmg:0,bad:0}}for(const p of on)this.io.send(p.id,J(this.start(p.id)));this.keep();return null}
  // ---- a run ends ----
  drop(id,o){
    const m=this.s.m;if(this.s.phase!=='play'||!m||m.out[id]||!m.ids.includes(id))return;const q=this.mem[id]||{},now=Math.max(0,this.tick),low=q.tick||0,secs=now/120+WAIT/1000,run=o.run&&typeof o.run==='object'?o.run:null,ok=run&&sane(run,m.mode,m.diff,secs);
    let tick=Number.isFinite(o.tick)?Math.floor(o.tick):Math.floor(low);tick=Math.max(low,Math.min(tick,Math.ceil(now)+12));
    const win=!!o.win&&ok&&own(WINS,m.mode)&&run.time>=WINS[m.mode]&&tick/120>=WINS[m.mode];
    m.out[id]={tick,win,last:!!o.last&&!o.win,score:ok?Math.floor(run.score):0,time:ok?Math.min(run.time,Math.round(tick/12)/10):Math.round(tick/12)/10,wave:ok?Math.floor(run.wave):0,left:!!o.left};
    this.all({t:'dead',slot:m.sl[id],tick,win});this.settle();if(this.s&&this.s.phase==='play')this.keep()}
  settle(){
    const s=this.s,m=s.m;if(s.phase!=='play')return;const live=m.ids.filter(i=>!m.out[i]),outs=Object.values(m.out);
    if(m.boss){if(m.out[m.boss])this.end('run');else if(live.length===1)this.end('boss');return}
    if(!live.length)return this.end();
    // One left: that player has won once their own clock has passed the moment of the last death.
    if(live.length===1&&!outs.some(o=>o.win)){const T=Math.max(...outs.map(o=>o.tick));this.io.send(live[0],J({t:'check',tick:T}));m.chk=T}
    else this.picks()}
  end(won){
    const s=this.s,m=s.m;if(m.boss){m.endAt=Math.max(0,Math.min(hunt.END,Math.round(this.tick)));if(this.pend)this.all({t:'bhp',v:m.hp});this.pend=0}
    const rows=m.boss?hunt.rows(m,won):ranks(Object.entries(m.out).map(([id,o])=>({slot:m.sl[id],name:m.nm[id],title:(m.ti||{})[id]||'',guest:m.gu.includes(id),...o})));
    this.worth(m,rows,won);s.phase='lobby';m.led=[];m.gos=[];s.last={no:m.no,ids:m.ids,rows,...(won?{won}:{})};this.all({t:'over',no:m.no,rows,...(won?{won}:{})});this.crown();this.state();this.keep()}
  // What the round is worth for the season ranking, for everybody with a nickname. The main worker asks for it once per player.
  worth(m,rows,won){if(m.mode==='training'||new Set(m.ids.map(i=>i.split('~')[0])).size<2)return;const id=Object.fromEntries(m.ids.map(i=>[m.sl[i],i])),pts={};
    for(const r of rows){const i=id[r.slot];if(i===undefined||m.gu.includes(i))continue;const a=i.split('~')[0],v=roundPoints(Math.min(r.time??(r.tick||0)/120,Math.max(0,this.tick)/120),r.won===undefined?r.rank===1:r.won);pts[a]=Math.max(pts[a]||0,v)}this.s.sea=[...(this.s.sea||[]),{no:m.no,at:m.at,pts,...(m.boss?{h:hunt.tally(m,won)}:{})}].slice(-3)}
  score(no,acc){const r=((this.s||{}).sea||[]).find(x=>x.no===no);return r&&own(r.pts,acc)?{pts:r.pts[acc],at:r.at,...(r.h?{h:r.h}:{})}:{pts:0}}
  crown(){const s=this.s,h=own(s.pl,s.host)?s.pl[s.host]:null;if(h&&(this.here(h)||this.io.now()-this.since(h)<HOST-50))return;const l=this.list(),n=l.find(p=>this.here(p))||(h?null:l.find(p=>p.on)||l[0]);if(n)s.host=n.id}
  leave(id){
    const s=this.s;if(!s||!own(s.pl,id))return;const play=s.phase==='play'&&s.m.ids.includes(id);s.pl[id].on=0;if(play)this.drop(id,{left:1});if(!own(s.pl,id))return;delete s.pl[id];this.crown();
    if(!this.list().length){if(this.io.tell)this.io.tell({c:s.code,gone:1});this.s=null;this.io.save(null);this.io.wake(null);return}this.state();this.keep()}
  gone(id){const s=this.s;if(!s||!own(s.pl,id)||!s.pl[id].on)return;s.pl[id].on=0;s.pl[id].gone=this.io.now();this.state();this.keep()}
  // The next moment something has to happen without anybody sending a message.
  plan(){
    const s=this.s;if(!s)return;let t=Infinity;const now=this.io.now();for(const p of this.list()){const a=this.since(p),run=s.phase==='play'&&s.m.ids.includes(p.id)&&!s.m.out[p.id],B=run&&s.m.boss===p.id;if(this.io.tell&&!a&&s.told)t=Math.min(t,s.told.at+12e4);if(!p.on)t=Math.min(t,p.gone+(B?hunt.BACK:run?GRACE:KEEP));if(p.id===s.host&&a&&now-a<HOST)t=Math.min(t,a+HOST);if(p.hid&&s.phase==='play'&&!s.m.out[p.id])t=Math.min(t,p.hid+(B?hunt.BACK:AWAY))}
    if(s.phase==='play'&&s.m.boss)t=Math.min(t,Math.max(now+200,hunt.ends(s.m)+20));
    if(s.phase==='play')for(const i of s.m.ids)if(!s.m.out[i]&&own(s.pl,i)&&s.pl[i].on)t=Math.min(t,Math.max(now+1e3,Math.max((this.mem[i]||{}).seen||0,s.m.at,this.boot)+(i===s.m.boss?hunt.BACK:SILENT)+50));if(t===Infinity)return;if(this.due&&this.due<=t&&this.due>now)return;this.due=t;this.io.wake(Math.max(now+50,t))}
  alarm(){
    this.due=0;const s=this.s;if(!s)return;const now=this.io.now();
    for(const p of this.list()){if(!p.on&&now>=p.gone+KEEP-50){this.leave(p.id);if(!this.s)return;continue}const B=s.phase==='play'&&s.m.boss===p.id;if(!p.on&&now>=p.gone+(B?hunt.BACK:GRACE)-50&&s.phase==='play')this.drop(p.id,{left:1});
      if(this.s.phase==='play'&&this.s.m.ids.includes(p.id)&&!this.s.m.out[p.id]){const q=this.mem[p.id]||{};if(p.hid&&now>=p.hid+(B?hunt.BACK:AWAY)-50||p.on&&now>Math.max(q.seen||0,s.m.at,this.boot)+(B?hunt.BACK:SILENT))this.lost(p.id)}}
    if(this.s&&this.s.phase==='play'&&this.s.m.boss)hunt.over(this);
    if(this.s){const h=this.s.host;this.crown();if(h!==this.s.host)this.state();this.keep()}}
  lost(id){this.io.send(id,J({t:'lost'}));this.drop(id,{left:1})}
  // ---- what players send ----
  bytes(id,b){
    const v=new DataView(b.buffer||b,b.byteOffset||0,b.byteLength),now=this.io.now(),q=this.mem[id]||(this.mem[id]={dmg:0,bad:0});q.seen=now;
    if(v.byteLength===9&&v.getUint8(0)===3){const o=new Uint8Array(17);o.set(new Uint8Array(v.buffer,v.byteOffset,9));new DataView(o.buffer).setFloat64(9,now);this.io.send(id,o);return}
    const s=this.s,m=s&&s.m;if(v.byteLength!==16||v.getUint8(0)!==1||!m||s.phase!=='play'||m.out[id]||!m.ids.includes(id))return;
    const tick=v.getUint8(1)<<16|v.getUint16(2),x=v.getUint16(4)/80,y=v.getUint16(6)/80,wave=v.getUint8(13),dmg=v.getUint16(14)/10,T=this.tick;
    if(tick>T+60||tick<(q.tick||0)||x>800||y>800){if(++q.bad>40)this.lost(id);return}
    if(q.x!==undefined&&Math.hypot(x-q.x,y-q.y)>(tick-q.tick)/120*2000+70&&++q.bad>12)return this.lost(id); // faster than any dash
    if(q.tick===undefined&&tick>240)q.dmg=m.boss?Math.min(dmg,m.dealt[id]||0):dmg; // the room slept or moved: what was dealt before is already counted
    const span=q.tick===undefined?tick:tick-q.tick;q.tick=tick;q.x=x;q.y=y;
    const o=new Uint8Array(15);o[0]=2;o[1]=m.sl[id];o.set(new Uint8Array(v.buffer,v.byteOffset+1,12),2);this.all(o,id);
    if(m.boss)return hunt.heard(this,id,q,dmg,tick,v.getUint8(8));
    if(dmg>q.dmg){const d=Math.min(dmg-q.dmg,span/120*30+12);q.dmg=dmg;if(q.w!==wave)q.w=wave;if(this.pw!==wave){this.pw=wave;this.pend=0;}this.pend+=d/m.ids.length}
    if(this.pend>.05&&now-this.lf>=400){this.lf=now;const e={t:'hp',w:this.pw,tick:Math.ceil(T)+60,d:Math.round(this.pend*100)/100};this.pend=0;m.led.push(e);if(m.led.length>4000)m.led.shift();this.all(e)}
    if(m.chk&&Object.keys(m.out).length===m.ids.length-1&&!q.asked){q.asked=1;this.io.send(id,J({t:'check',tick:m.chk}))}}
  picks(){const m=this.s.m,live=m.ids.filter(i=>!m.out[i]);if(!live.length)return;const o=Math.max(0,...live.map(i=>m.pick[i]||0));if(o&&!m.gos.some(g=>g.no>=o)&&live.every(i=>m.pick[i]===o)){const g={t:'pick',no:o,tick:Math.ceil(this.tick)+60};m.gos.push(g);this.all(g)}}
  text(id,raw){
    let b;try{b=JSON.parse(raw)}catch(e){return}const s=this.s;if(!b||typeof b!=='object'||!s||!own(s.pl,id))return;const p=s.pl[id],host=s.host===id,lobby=s.phase==='lobby',m=s.m;if(this.mem[id])this.mem[id].seen=this.io.now();else this.mem[id]={seen:this.io.now(),dmg:0,bad:0};
    const say=e=>this.io.send(id,J({t:'no',e})),show=()=>{this.state();this.keep()};
    switch(b.t){
      case'ready':if(lobby){p.ready=b.v?1:0;show()}break;
      case'look':p.look=look(b.look);show();break;
      case'ms':{const v=Math.max(0,Math.min(9999,b.v|0));if(Math.abs(v-(p.ms||0))>15&&lobby){p.ms=v;show()}break}
      case'set':if(host&&lobby){const was=[s.mode,s.diff,s.drill,s.kind].join();if(MODE.has(b.mode))s.mode=b.mode;if(DIFF.has(b.diff))s.diff=b.diff;if(DRILL.has(b.drill))s.drill=b.drill;if(b.turn==='order'||b.turn==='free')s.turn=b.turn;if(own(CAP,b.kind)&&this.list().length<=CAP[b.kind])s.kind=b.kind;if([s.mode,s.diff,s.drill,s.kind].join()!==was){for(const q of this.list())q.ready=0}show()}break; // choosing what is already chosen must not undo a Ready that was on its way
      case'say':tell(this,id,b.n);break;
      case'vol':if(lobby){p.vol=b.v?1:0;show()}break;
      case'cast':if(!lobby&&m.boss&&b.no===m.no)hunt.cast(this,id,b.k);break;
      case'start':if(host&&lobby){const e=this.begin(b);if(e)say(e)}break;
      case'vis':if(host&&lobby)return this.lock(b.v,b.pw).then(e=>{if(e)say(e);if(this.s)show()});break;
      case'let':if(host&&/^[a-f0-9]{12}$/.test(b.ref||'')){s.let=[...(s.let||[]).filter(r=>r!==b.ref),b.ref].slice(-30);this.keep()}break; // a friend the owner invites needs no password
      case'kick':if(host&&lobby){const q=this.list().find(x=>x.slot===b.slot);if(q&&q.id!==id){s.no=[...s.no,q.acc].slice(-50);this.io.send(q.id,J({t:'bye',why:'removed'}));this.io.cut(q.id,4003);this.leave(q.id)}}break;
      case'leave':this.leave(id);this.io.cut(id,4000);break;
      case'hide':p.hid=b.v?p.hid||this.io.now():0;if(!b.v)this.crown();show();break;
      case'picked':if(!lobby&&m.ids.includes(id)&&!m.out[id]&&Number.isInteger(b.no)&&b.no>0&&b.no<200){m.pick[id]=b.no;this.picks()}break;
      // What somebody has picked, for the list at the edge of the others' screens. Only cards that exist, never more than there are.
      case'ups':if(!lobby&&b.no===m.no&&m.ids.includes(id)&&!m.out[id]&&b.u&&typeof b.u==='object'){const u={};for(const k of Object.keys(b.u).slice(0,80))if(own(CARD,k)&&Number.isInteger(b.u[k])&&b.u[k]>0)u[k]=Math.min(b.u[k],CARD[k]);(m.ups||={})[id]=u;this.all({t:'ups',slot:m.sl[id],u},id)}break;
      case'out':if(!lobby&&b.no===m.no)this.drop(id,b);break;
      case'at':if(!lobby&&b.no===m.no&&m.chk!==undefined&&b.tick>=m.chk&&Object.keys(m.out).length===m.ids.length-1&&!Object.values(m.out).some(o=>o.win)&&Math.max(...Object.values(m.out).map(o=>o.tick))<=b.tick)this.drop(id,{tick:b.tick,run:b.run,last:1});break;
    }}
}
// ---------- who is online, and invitations. One object that sleeps between messages. ----------
export class HubCore{
  // io: now, conns() -> [{id,get(),set(a),send(data)}]
  constructor(io){this.io=io}
  of(ref){return this.io.conns().filter(c=>c.get().ref===ref)}
  tell(ref,m){for(const c of this.of(ref))c.send(J(m))}
  join(c){const a=c.get(),on=new Set(this.io.conns().map(x=>x.get().ref));if(this.of(a.ref).length===1)for(const f of a.fr)if(on.has(f))this.tell(f,{t:'on',ref:a.ref,v:1});c.send(J({t:'who',on:a.fr.filter(f=>on.has(f))}))}
  left(c){const a=c.get();if(this.of(a.ref).some(x=>x!==c&&x.ws!==c.ws))return;for(const f of a.fr)this.tell(f,{t:'on',ref:a.ref,v:0})}
  // The site's Worker changed somebody's friends.
  set(ref,fr){const on=new Set(this.io.conns().map(x=>x.get().ref));for(const c of this.of(ref)){const a=c.get(),lost=a.fr.filter(f=>!fr.includes(f));c.set({...a,fr});for(const f of fr)if(!a.fr.includes(f)&&on.has(f))this.tell(f,{t:'on',ref,v:1});for(const f of lost)this.tell(f,{t:'on',ref,v:0});c.send(J({t:'who',on:fr.filter(f=>on.has(f))}));c.send(J({t:'friends'}))}}
  text(c,raw){
    let b;try{b=JSON.parse(raw)}catch(e){return}if(!b||typeof b!=='object')return;const a=c.get(),now=this.io.now();if(typeof b.to!=='string'||!a.fr.includes(b.to))return;const to=this.of(b.to);
    if(b.t==='ask'){
      if(!/^[A-Z0-9]{6}$/.test(b.code||'')||!own(CAP,b.kind)||!MODE.has(b.mode)||!DIFF.has(b.diff))return;
      const l=(a.sent||[]).filter(t=>now-t<36e5);if(l.length>=30||l.filter(t=>now-t<2e4).length>=5)return c.send(J({t:'no',to:b.to,e:'Too many requests. Wait a moment.'}));
      if(!to.length)return c.send(J({t:'no',to:b.to,e:'Your friend just went offline.'}));c.set({...a,sent:[...l,now]});
      for(const x of to)x.send(J({t:'ask',ref:a.ref,name:a.name,code:b.code,kind:b.kind,mode:b.mode,diff:b.diff}));c.send(J({t:'sent',to:b.to}))}
    else if(b.t==='ans')for(const x of to)x.send(J({t:'ans',ref:a.ref,name:a.name,v:!!b.v}))}
}
// ---------- the Durable Objects around them ----------
// A connection that was asked for before the one in use, and arrives after it, must not take its place: a phone coming out of a tunnel sends old tries late.
const older=(w,p)=>!!w&&w.readyState===1&&p.k>0&&((w.deserializeAttachment()||{}).k||0)>p.k;
const player=req=>JSON.parse(decodeURIComponent(req.headers.get('x-p')||'{}')),up=(client,why)=>new Response(null,{status:101,webSocket:client,headers:{'sec-websocket-protocol':'echoskim'}});
const pair=()=>{const p=new WebSocketPair();return[p[0],p[1]]};
// ---------- a line made of plain requests, for networks without live connections ----------
// It looks like a socket to the room. What it has to say waits here until the player's next request takes it, and stays until that player has confirmed it.
const b64=u=>{let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export const HOLD=2e4,FAST=350,QUIET=9e3;
class Line{
  constructor(id,sid,k){this.k=k||0;this.id=id;this.sid=sid;this.readyState=1;this.out=[];this.no=0;this.done=0;this.seen=Date.now();this.held=null;this.told=0;this.poll=true}
  deserializeAttachment(){return{id:this.id,k:this.k}}
  send(d){if(this.readyState!==1)return;const bin=typeof d!=='string';this.out.push([++this.no,bin?{b:b64(d)}:d]);if(this.out.length>900)this.out.shift();if(!bin||d[0]!==2)this.flush();else if(this.held)this.soon()}
  close(c){if(this.readyState===3)return;this.readyState=3;this.code=c;this.flush()}
  soon(){this.t||=setTimeout(()=>{this.t=0;if(this.told<this.no)this.flush()},FAST)} // places of others may travel together, everything else goes at once
  flush(){const h=this.held;if(h){this.held=null;clearTimeout(this.max);h()}}
  answer(){this.told=this.no;return{m:this.out,...(this.readyState===3?{x:this.code||1000}:{})}}
  // One request: what the player confirms, what the player says, then wait for something to tell.
  async turn(b,hear){
    this.seen=Date.now();this.out=this.out.filter(m=>m[0]>b.a);
    if(b.q.length&&b.n>this.done){this.done=b.n;for(const m of b.q.slice(0,200)){if(this.readyState!==1)break;if(typeof m==='string')hear(m);else if(m&&typeof m.b==='string'&&m.b.length<90)try{hear(un64(m.b))}catch(e){}}}
    if(b.q.length)return this.answer();this.flush();
    if(this.readyState===1&&!this.out.some(m=>typeof m[1]==='string'||m[1].b[0]!=='A'||m[1].b[1]!=='g'))await new Promise(r=>{this.held=r;this.max=setTimeout(()=>{if(this.held===r)this.flush()},HOLD);if(this.out.length)this.soon()});
    this.seen=Date.now();return this.answer()}
}
export class Room{
  constructor(ctx,env){this.ctx=ctx;this.busy=new Map();this.gone=new Set();let telling=Promise.resolve();
    ctx.blockConcurrencyWhile(async()=>{const s=await ctx.storage.get('s');this.map=new Map();for(const w of ctx.getWebSockets()){const a=w.deserializeAttachment();if(a&&w.readyState===1)this.map.set(a.id,w)}
      this.core=new RoomCore({now:()=>Date.now(),send:(id,d)=>{const w=this.map.get(id);if(w)try{w.send(d)}catch(e){}},cut:(id,c)=>{const w=this.map.get(id);if(w){this.map.delete(id);try{w.close(c,'')}catch(e){}}},save:s=>{s?ctx.storage.put('s',s):ctx.storage.deleteAll()},wake:t=>{t===null?ctx.storage.deleteAlarm():ctx.storage.setAlarm(t)},
        tell:o=>{if(env&&env.HUB)telling=telling.then(()=>env.HUB.get(env.HUB.idFromName('crowd')).fetch('https://hub/crowd/room',{method:'POST',body:J(o)})).catch(()=>{})}, // the list is a bonus: a room works without it
        // A phone can go silent without closing the line. The page asks for a sign of life every 10 seconds; the room answers in its sleep.
        stale:id=>{const w=this.map.get(id);if(w&&w.poll)return Date.now()-w.seen>35e3;const a=w&&ctx.getWebSocketAutoResponseTimestamp&&ctx.getWebSocketAutoResponseTimestamp(w);return!!a&&Date.now()-Math.max(+a,(this.core.mem[id]||{}).seen||0)>35e3}},s);
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
      if(s)for(const p of Object.values(s.pl))if(p.on&&!this.map.has(p.id))this.core.gone(p.id)})} // a polling player from before a restart: their next request brings them back
  async poll(p,b,make){
    if(make&&this.core.s&&this.core.s.code!==make)return new Response('taken',{status:409});if(this.gone.has(b.id))return Response.json({m:[],x:4001});let w=this.map.get(p.id);
    if(!w||w.sid!==b.id){
      if(b.bye)return Response.json({m:[],x:1000});if(older(w,p))return Response.json({m:[],x:4009});const why=make?null:await this.door(p);if(why)return Response.json({m:[[1,J({t:'bye',why})]],x:4004});if(make&&this.core.s)return new Response('taken',{status:409});
      const old=this.map.get(p.id);w=new Line(p.id,b.id,p.k);w.no=w.told=b.a|0;w.done=(b.n|0)-(b.q.length?1:0);this.map.set(p.id,w);if(old){if(old.sid)this.gone.add(old.sid);try{old.close(4001,'')}catch(e){}}this.core.join(p,make)}
    const hear=m=>{if(m==='ping')w.send('pong');else this.webSocketMessage(w,typeof m==='string'?m:m.buffer.slice(m.byteOffset,m.byteOffset+m.byteLength))};
    if(b.bye){b.q.push('');await w.turn(b,hear);if(this.map.get(p.id)===w)this.webSocketClose(w);return Response.json({m:[],x:1000})}
    const r=await w.turn(b,hear);
    clearTimeout(w.idle);if(w.readyState===3)this.gone.add(w.sid);else w.idle=setTimeout(()=>{if(!w.held&&Date.now()-w.seen>=QUIET-100&&this.map.get(p.id)===w){this.map.delete(p.id);w.readyState=3;this.core.gone(p.id)}},QUIET);
    return Response.json(r)}
  // May this player come in? Asks for the password only when everything else is all right.
  async door(p){const c=this.core,o={nb:p.nb,ref:p.ref};let why=c.deny(p.id,p.acc,o);if(why==='pw'){p.pass=await c.knock(p.pw,p.ip||p.acc);why=c.deny(p.id,p.acc,{...o,pw:p.pass})}return why}
  async fetch(req){
    const u=new URL(req.url),p=player(req),q=u.searchParams,k=q.get('make'),make=k?{code:k,kind:q.get('kind'),mode:q.get('mode'),diff:q.get('diff'),vis:q.get('vis')}:null;if(k&&this.core.s)return new Response('taken',{status:409});if(make&&make.vis==='locked'&&goodPw(p.pw))make.pw=await seal(p.pw);
    if(u.pathname==='/poll')return this.poll(p,await req.json(),make);
    if(u.pathname==='/score')return Response.json(this.core.score(+q.get('no'),q.get('acc')||''));
    if(u.pathname==='/look')return Response.json({why:this.core.deny('?')});
    const why=make?null:await this.door(p),[c,s]=pair();if(make&&this.core.s)return new Response('taken',{status:409});this.ctx.acceptWebSocket(s,[p.id]);
    if(why){s.send(J({t:'bye',why}));s.close(4004,why);return up(c)}
    const old=this.map.get(p.id);if(older(old,p)){s.close(4009,'');return up(c)}s.serializeAttachment({id:p.id,k:p.k});this.map.set(p.id,s);if(old&&old.sid)this.gone.add(old.sid);if(old)try{old.close(4001,'')}catch(e){}
    this.core.join(p,make);return up(c)}
  webSocketMessage(w,m){
    const a=w.deserializeAttachment();if(!a||this.map.get(a.id)!==w)return;const n=Date.now(),b=this.busy.get(a.id)||{t:n,n:0};if(n-b.t>1e3){b.t=n;b.n=0}this.busy.set(a.id,b);if(++b.n>60)return;
    if(typeof m==='string'){if(m.length<2e4)this.core.text(a.id,m)}else if(m.byteLength<64)this.core.bytes(a.id,new Uint8Array(m))}
  webSocketClose(w,code){const a=w.deserializeAttachment();try{w.close(1000,'')}catch(e){}if(!a||this.map.get(a.id)!==w)return;this.map.delete(a.id);this.core.gone(a.id)}
  webSocketError(w){this.webSocketClose(w)}
  alarm(){this.core.alarm()}
}
export class Hub{
  constructor(ctx){this.ctx=ctx;this.v={};const wrap=w=>({ws:w,get:()=>w.deserializeAttachment()||{ref:'',fr:[]},set:a=>w.serializeAttachment(a),send:d=>{try{w.send(d)}catch(e){}}});this.wrap=wrap;
    this.core=new HubCore({now:()=>Date.now(),conns:()=>[...ctx.getWebSockets('hub').filter(w=>w.readyState===1).map(wrap),...Object.values(this.v).map(o=>this.line(o))]});ctx.blockConcurrencyWhile(async()=>{this.v=await ctx.storage.get('v')||{};
      this.crowd=new CrowdCore({now:()=>Date.now(),socks:()=>ctx.getWebSockets('crowd').filter(w=>w.readyState===1).map(w=>this.face(w)),put:(k,v)=>ctx.storage.put(k,v),del:k=>ctx.storage.delete(k),wake:t=>ctx.storage.setAlarm(t),later:(ms,f)=>setTimeout(f,ms)},Object.fromEntries([...await ctx.storage.list({prefix:'r:'}),...await ctx.storage.list({prefix:'p:'}),...await ctx.storage.list({prefix:'b'})]))});ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
  // Polling players ask every few seconds instead of holding a line, so this object can go back to sleep in between.
  line(o){return{ws:o,get:()=>o.a,set:a=>{o.a=a},send:d=>{o.q.push([++o.no,d]);if(o.q.length>60)o.q.shift()}}}
  prune(){for(const k in this.v)if(Date.now()-this.v[k].at>45e3){const o=this.v[k];delete this.v[k];this.core.left(this.line(o))}}
  async poll(p,b){
    this.prune();let o=this.v[b.id];if(b.bye){if(o){delete this.v[b.id];this.core.left(this.line(o))}await this.ctx.storage.put('v',this.v);return Response.json({m:[],x:1000})}
    if(!o){o=this.v[b.id]={a:{ref:p.ref,name:p.name,fr:p.fr,sent:[]},q:[],no:b.a|0,done:(b.n|0)-(b.q.length?1:0),at:Date.now()};this.core.join(this.line(o))}
    o.at=Date.now();o.q=o.q.filter(m=>m[0]>b.a);if(b.q.length&&b.n>o.done){o.done=b.n;for(const m of b.q.slice(0,20))if(typeof m==='string'&&m.length<2e3)this.core.text(this.line(o),m)}
    await this.ctx.storage.put('v',this.v);return Response.json({m:o.q,w:1e4})}
  async fetch(req){
    const u=new URL(req.url);if(u.pathname==='/crowd/room'){this.crowd.room(await req.json());return Response.json({ok:true})}if(u.pathname==='/crowd/here'){const p=player(req);return Response.json(this.crowd.here(p.d,p.w,await req.json()))}
    if(u.pathname==='/judge')return Response.json(await sit(await req.json()));if(u.pathname==='/poll')return this.poll(player(req),await req.json());if(Object.keys(this.v).length)this.prune();if(u.pathname==='/ok')return Response.json({ok:true});if(u.pathname==='/set'){for(const x of await req.json())this.core.set(x.ref,x.fr);return Response.json({ok:true})}if(u.pathname==='/tell'){const x=await req.json();this.core.tell(x.ref,x.m);return Response.json({ok:true})}
    const p=player(req),[c,s]=pair();if(u.pathname==='/crowd'){this.ctx.acceptWebSocket(s,['crowd']);s.serializeAttachment({cr:1,d:p.d,w:p.w,at:Date.now()});this.crowd.join(this.face(s));return up(c)}this.ctx.acceptWebSocket(s,['hub']);s.serializeAttachment({ref:p.ref,name:p.name,fr:p.fr,sent:[]});this.core.join(this.wrap(s));return up(c)}
  // The crowd is another object of this class: pages that only want to be counted, and to see the open rooms.
  face(w){return{get:()=>w.deserializeAttachment()||{},set:a=>w.serializeAttachment(a),send:d=>{try{w.send(d)}catch(e){}},close:c=>{try{w.close(c,'')}catch(e){}},seen:()=>+(this.ctx.getWebSocketAutoResponseTimestamp&&this.ctx.getWebSocketAutoResponseTimestamp(w)||0)}}
  alarm(){this.crowd.tick()}
  webSocketMessage(w,m){if(typeof m!=='string'||m.length>=2e3)return;(w.deserializeAttachment()||{}).cr?this.crowd.text(this.face(w),m):this.core.text(this.wrap(w),m)}
  webSocketClose(w){if((w.deserializeAttachment()||{}).cr)this.crowd.left();else this.core.left(this.wrap(w));try{w.close(1000,'')}catch(e){}}
  webSocketError(w){this.webSocketClose(w)}
}
export default{fetch:()=>new Response('Not found',{status:404})};
