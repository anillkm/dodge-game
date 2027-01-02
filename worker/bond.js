// "The Bond" in the room: three lives for both, who has fallen, who was lifted, and when the line broke. The pages say what touched them; everything else the room sees from their places.
import {BOND,LIVES,START,SAFE,HELP,REACH,LIFT,REST2,QUIET,BACK,LONGEST,waveAt} from '../public/js/bond.js';
export {BOND,BACK} from '../public/js/bond.js';
const LATE=1200,ok=Number.isFinite;
export const open=m=>Object.assign(m,{diff:'standard',mods:[],lots:{},bond:1,lives:LIVES,safe:START,log:[],no2:0,down:null,slack:null,fell:{},lifts:{},falls:{}});
export const brief=(core,id)=>{const m=core.s.m,q=core.mem[id]||{};return{mate:m.sl[m.ids.find(i=>i!==id)??id],log:m.log,...(q.x!==undefined?{at:[q.x,q.y]}:{})}};
function say(core,k,tick,o={}){const m=core.s.m,c={t:'cast',i:++m.no2,k,tick,...o};m.log.push({...c,t:undefined});core.all(c);core.io.save(core.s)}
// What a page says of itself: a fall, or something on the core. It can only ever cost the pair something.
export function claim(core,id,b){
  const m=core.s.m,T=core.tick,q=core.mem[id]||{},t=b.tick;if(!Number.isInteger(t)||t<START||t>T+12||t<T-LATE||m.out[id])return false;
  if(b.k==='core'){if(m.slack||m.down||t<m.safe)return false;m.lives--;m.safe=t+SAFE;say(core,'crack',t,{lives:m.lives});if(m.lives<=0)end(core,'core',t);return true}
  if(b.k!=='fall'||t<=(m.fell[id]||0)||m.down&&m.down.id===id)return false;
  let x=ok(b.x)?b.x:400,y=ok(b.y)?b.y:400;if(q.x!==undefined&&Math.hypot(x-q.x,y-q.y)>Math.abs(t-(q.tick||0))/120*1400+60){x=q.x;y=q.y}x=Math.round(Math.max(0,Math.min(800,x)));y=Math.round(Math.max(0,Math.min(800,y)));
  const by=Math.ceil(T)+HELP,both=!!m.down;m.fell[id]=t;m.falls[id]=(m.falls[id]||0)+1;say(core,'fall',Math.ceil(T),{slot:m.sl[id],at:t,by,x,y});if(both){end(core,'both',t);return true}m.down={id,x,y,by,near:null};return true}
// Called with every place a player sends. While one of the two plays, this is the clock of the round.
export function heard(core,id,q,tick){
  const m=core.s.m,T=core.tick,now=core.io.now(),s=core.s;q.place=now;
  if(m.slack&&m.slack.id===id&&tick>T-120){const gap=Math.ceil(T)-m.slack.tick;m.slack=null;m.safe=Math.max(m.safe,Math.ceil(T)+REST2);if(m.down)m.down.by+=gap;say(core,'tight',Math.ceil(T),m.down?{by:m.down.by}:{})}
  if(!m.slack&&T>START)for(const i of m.ids)if(i!==id){const p=s.pl[i],o=core.mem[i]||{},last=Math.max(o.place||0,m.at,core.boot);if(!p||!core.here(p)||now-last>QUIET/.12){m.slack={id:i,tick:Math.ceil(T)};say(core,'slack',m.slack.tick,{slot:m.sl[i]});break}}
  const d=m.down;if(d&&d.id!==id&&!m.slack){
    if(Math.hypot(q.x-d.x,q.y-d.y)>REACH+6)d.near=null;else if(d.near===null)d.near=tick;
    if(d.near!==null&&tick-d.near>=LIFT&&T<=d.by+60){m.down=null;m.lifts[id]=(m.lifts[id]||0)+1;m.safe=Math.max(m.safe,Math.ceil(T)+REST2);say(core,'up',Math.ceil(T),{slot:m.sl[d.id]})}}
  over(core)}
export function over(core){const m=core.s.m,T=core.tick;if(m.down&&!m.slack&&T>m.down.by+60)end(core,'time',m.down.by);else if(T>=LONGEST)end(core,'long',LONGEST)}
// When something has to happen without anybody sending a place.
export const due=m=>Math.min(m.down&&!m.slack?m.at+(m.down.by+70)/.12:Infinity,m.at+LONGEST/.12);
function end(core,why,t){core.s.m.endAt=Math.max(0,Math.min(LONGEST,Math.round(t)));core.end(why)}
// Somebody left, or the line did not come back: the round counts up to the last place they sent. A fall that could not be helped any more does not count against anybody.
export function broke(core){const m=core.s.m,l=m.ids.filter(i=>m.out[i]);end(core,'left',Math.min(core.tick,...l.map(i=>(core.mem[i]||{}).tick??0)))}
export const rows=m=>m.ids.map(id=>({slot:m.sl[id],name:m.nm[id],title:(m.ti||{})[id]||'',guest:m.gu.includes(id),bond:1,rank:1,tick:m.endAt,time:Math.round(m.endAt/12)/10,wave:waveAt(m.endAt).w,lifts:m.lifts[id]||0,falls:m.falls[id]||0,left:!!(m.out[id]||{}).left,score:0})).sort((a,b)=>a.slot-b.slot);
