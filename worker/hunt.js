// "Be the Boss" in the room: who is the boss, when an attack may begin, how much health is left and who has won. The pages only ask.
import {END,START,LEAD,CHARGE,IDLE,BACK,HEARTS,EDGE,PACE,RATE,BURST,shareOf,SKILLS,power,busyOf,coolOf,nextBoss} from '../public/js/hunt.js';
export {HUNT,END,BACK,HEARTS} from '../public/js/hunt.js';
const LATE=700; // the last near misses are still on their way when the minute is over
export const who=(s,l)=>nextBoss(l,s.turn,s.was,s.lastBoss);
export function open(s,m,l){ // l: the players of this round
  const id=who(s,l),p=power(l.length-1),n=(s.was||{})[id],low=Math.min(...l.map(q=>(s.was||{})[q.id]?s.was[q.id][0]:0));
  s.was={...(s.was||{}),[id]:[(n?n[0]:low)+1,m.no]};for(const k of Object.keys(s.was))if(!Object.hasOwn(s.pl,k))delete s.was[k];s.lastBoss=id;
  Object.assign(m,{diff:'standard',mods:[],lots:{},boss:id,hp:p.hp,max:p.hp,k:p.k,rest:p.rest,cd:{},free:START,casts:[],log:[],dealt:{},no2:0,used:{}})}
export const brief=m=>({boss:m.sl[m.boss],name:m.nm[m.boss],hp:m.hp,max:m.max,k:m.k,rest:m.rest,hearts:HEARTS,casts:m.casts.slice(-3)});
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
function begin(core,k,T){const m=core.s.m,s=SKILLS[k],c={t:'cast',i:++m.no2,k,tick:Math.ceil(T)+LEAD,seed:seed()};m.cd[k]=c.tick+coolOf(s,m.rest);m.free=c.tick+busyOf(s,m.rest);m.casts=[...m.casts.slice(-5),c];m.log=[...(m.log||[]),{i:c.i,k,tick:c.tick,seed:c.seed}];m.used={...m.used,[s.form]:((m.used||{})[s.form]||0)+1};core.all(c)}
// For the nameless count of worker/tally.js: how many people, the form used most, did the boss win. A round somebody walked out of says nothing about the balance.
export const tally=(m,won)=>{const u=Object.entries(m.used||{}).sort((a,b)=>b[1]-a[1])[0];return!u||Object.values(m.out).some(o=>o.left)?null:[m.ids.length,+u[0],won==='boss'?1:0]};
// The boss asks for an attack. One at a time, each with its own rest.
export function cast(core,id,k){const m=core.s.m,T=core.tick;if(id!==m.boss||!Number.isInteger(k)||!SKILLS[k]||T<START-LEAD||T>END-CHARGE-LEAD||T+LEAD<m.free||T+LEAD<(m.cd[k]||0))return false;begin(core,k,T);return true}
// Called with every place a player sends: the clock of the round needs no alarm of its own while anybody plays.
export function heard(core,id,q,dmg,tick,hp){
  const m=core.s.m,T=core.tick,now=core.io.now();
  if(id!==m.boss){q.hp=Math.min(q.hp??HEARTS,hp);
    // What is dealt fills up slowly, so nobody can claim more than the best player could do. A sudden big hit is not lost: the rest of it counts as soon as there is room again.
    const top=Math.min(BURST,m.max*.6),pot=Math.min(top,(q.pot??top)+(now-(q.potAt||now))/1e3*RATE);q.potAt=now;q.pot=pot;
    if(dmg>q.dmg){const on=tick>=START&&tick<=END+1,d=on?Math.max(0,Math.min(dmg-q.dmg,pot,m.max*shareOf(m.ids.length-1)-(m.dealt[id]||0))):0;q.dmg=on?q.dmg+d:dmg;if(d>0){q.pot-=d;m.hp=Math.max(0,Math.round((m.hp-d)*100)/100);m.dealt[id]=Math.round(((m.dealt[id]||0)+d)*100)/100;core.pend=1}}}
  else{
    // The way of the boss, for the referee. A finger pulls it a third faster than keys do, and a late picture catches up.
    const l=core.lord,p=l[l.length-1];if(!p||tick-p[0]>=24){if(p&&Math.hypot(q.x-p[1],q.y-p[2])>(tick-p[0])/120*PACE*1.45+40)q.off=(q.off||0)+1;if(l.length<400)l.push([tick,q.x,q.y])}
    if(q.x<14+EDGE-6||q.x>786-EDGE+6||q.y<14+EDGE-6||q.y>786-EDGE+6)q.bad=(q.bad||0)+1}
  if(m.hp<=0)return core.end('run');
  if(core.pend&&now-core.lf>=250){core.lf=now;core.pend=0;core.all({t:'bhp',v:m.hp})}
  if(T>END)return over(core);
  const b=core.s.pl[m.boss];if(T>=Math.max(START,m.free)+IDLE&&T<END-CHARGE-120&&b&&core.here(b)){const l=SKILLS.filter(s=>(m.cd[s.k]||0)<=T);if(l.length)begin(core,l[seed()%l.length].k,T)}}
// The minute is over: whoever is still alive has won, however much health the boss has left. The boss wins only by taking every heart in time.
export function over(core){if(core.io.now()<ends(core.s.m))return;core.end('run')}
export const ends=m=>m.at+END/.12+LATE;
export function rows(m,won){
  const l=m.ids.map(id=>{const o=m.out[id],b=id===m.boss;return{slot:m.sl[id],name:m.nm[id],title:(m.ti||{})[id]||'',guest:m.gu.includes(id),boss:b,won:b?won==='boss':won==='run',tick:o?o.tick:END,time:Math.round((o?Math.min(o.tick,END):m.endAt)/12)/10,left:!!(o&&o.left),dmg:b?0:Math.round(m.dealt[id]||0),hp:b?Math.ceil(m.hp):0,score:0}});
  l.sort((a,b)=>b.won-a.won||a.boss-b.boss||a.left-b.left||b.dmg-a.dmg||b.tick-a.tick||a.slot-b.slot);l.forEach((o,i)=>o.rank=i+1);return l}
