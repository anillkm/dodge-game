// "Be the Boss" in the room: who is the boss, when an attack may begin, how much health is left and who has won. The pages only ask.
import {END,START,LEAD,CHARGE,IDLE,BACK,HEARTS,EDGE,RATE,BURST,SKILLS,power,nextBoss} from '../public/js/hunt.js';
export {HUNT,END,BACK} from '../public/js/hunt.js';
const LATE=700; // the last near misses are still on their way when the minute is over
export const who=(s,l)=>nextBoss(l,s.turn,s.was,s.lastBoss);
export function open(s,m,l){ // l: the players of this round
  const id=who(s,l),p=power(l.length-1),n=(s.was||{})[id],low=Math.min(...l.map(q=>(s.was||{})[q.id]?s.was[q.id][0]:0));
  s.was={...(s.was||{}),[id]:[(n?n[0]:low)+1,m.no]};for(const k of Object.keys(s.was))if(!Object.hasOwn(s.pl,k))delete s.was[k];s.lastBoss=id;
  Object.assign(m,{diff:'standard',mods:[],lots:{},boss:id,hp:p.hp,max:p.hp,k:p.k,cd:{},free:START,casts:[],dealt:{},no2:0})}
export const brief=m=>({boss:m.sl[m.boss],name:m.nm[m.boss],hp:m.hp,max:m.max,k:m.k,casts:m.casts.slice(-3)});
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
function begin(core,k,T){const m=core.s.m,s=SKILLS[k],c={t:'cast',i:++m.no2,k,tick:Math.ceil(T)+LEAD,seed:seed()};m.cd[k]=c.tick+s.cool*120;m.free=c.tick+s.busy*120;m.casts=[...m.casts.slice(-5),c];core.all(c)}
// The boss asks for an attack. One at a time, each with its own rest.
export function cast(core,id,k){const m=core.s.m,T=core.tick;if(id!==m.boss||!Number.isInteger(k)||!SKILLS[k]||T<START-LEAD||T>END-CHARGE-LEAD||T+LEAD<m.free||T+LEAD<(m.cd[k]||0))return false;begin(core,k,T);return true}
// Called with every place a player sends: the clock of the round needs no alarm of its own while anybody plays.
export function heard(core,id,q,dmg,tick,hp){
  const m=core.s.m,T=core.tick,now=core.io.now();
  if(id!==m.boss){q.hp=Math.min(q.hp??HEARTS,hp);
    // What is dealt fills up slowly, so nobody can claim more than the best player could do. A sudden big hit is not lost: the rest of it counts as soon as there is room again.
    const pot=Math.min(BURST,(q.pot??BURST)+(now-(q.potAt||now))/1e3*RATE);q.potAt=now;q.pot=pot;
    if(dmg>q.dmg){const on=tick>=START&&tick<=END+1,d=on?Math.min(dmg-q.dmg,pot):0;q.dmg=on?q.dmg+d:dmg;if(d>0){q.pot-=d;m.hp=Math.max(0,Math.round((m.hp-d)*100)/100);m.dealt[id]=Math.round(((m.dealt[id]||0)+d)*100)/100;core.pend=1}}}
  else if(q.x<14+EDGE-6||q.x>786-EDGE+6||q.y<14+EDGE-6||q.y>786-EDGE+6)q.bad=(q.bad||0)+1;
  if(m.hp<=0)return core.end('run');
  if(core.pend&&now-core.lf>=250){core.lf=now;core.pend=0;core.all({t:'bhp',v:m.hp})}
  if(T>END)return over(core);
  const b=core.s.pl[m.boss];if(T>=Math.max(START,m.free)+IDLE&&T<END-CHARGE-120&&b&&core.here(b)){const l=SKILLS.filter(s=>(m.cd[s.k]||0)<=T);if(l.length)begin(core,l[seed()%l.length].k,T)}}
// The minute is over: a boss who still stands has won, but only if that player is still there.
export function over(core){const s=core.s,m=s.m;if(core.io.now()<ends(m))return;const b=s.pl[m.boss];if(!b||!core.here(b)){core.drop(m.boss,{left:1});return}core.end('boss')}
export const ends=m=>m.at+END/.12+LATE;
export function rows(m,won){
  const l=m.ids.map(id=>{const o=m.out[id],b=id===m.boss;return{slot:m.sl[id],name:m.nm[id],title:(m.ti||{})[id]||'',guest:m.gu.includes(id),boss:b,won:b?won==='boss':won==='run',tick:o?o.tick:END,time:Math.round((o?Math.min(o.tick,END):m.endAt)/12)/10,left:!!(o&&o.left),dmg:b?0:Math.round(m.dealt[id]||0),hp:b?Math.ceil(m.hp):0,score:0}});
  l.sort((a,b)=>b.won-a.won||a.boss-b.boss||a.left-b.left||b.dmg-a.dmg||b.tick-a.tick||a.slot-b.slot);l.forEach((o,i)=>o.rank=i+1);return l}
