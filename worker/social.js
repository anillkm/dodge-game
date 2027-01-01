// Friend challenges, the daily ghost, weekly leagues and the anonymous balance counters.
import {dayKey,weekNo,weekEnds} from '../public/js/period.js';
import {COLS,JOIN,shown} from './titles.js';
export const TIERS=5,ID=/^[A-Za-z0-9]{10}$/;
const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789',code=()=>{const r=crypto.getRandomValues(new Uint8Array(10));return[...r].map(x=>A[x%A.length]).join('')};
// ---- leagues: the ten best runs of the week count, long runs count less than their raw score ----
export const runPoints=score=>Math.floor(Math.sqrt(Math.max(0,score)));
const SOLO=[400,900,1600,2500];
export const moves=n=>({up:n<3?1:Math.min(7,Math.ceil(n*.25)),down:n<5?0:Math.min(6,Math.floor(n*.2))});
export function settle(tier,rank,n,pts){const m=moves(n);if(tier<TIERS-1&&rank<=m.up&&(n>=3?pts>0:pts>=SOLO[tier]))return tier+1;if(tier>0&&m.down&&rank>n-m.down)return tier-1;return tier}
const ROW='FROM lg l JOIN players p ON p.id=l.pid WHERE l.week=? AND l.tier=? AND l.grp=? AND p.banned=0';
async function place(db,r){const n=(await db.prepare('SELECT COUNT(*) AS n '+ROW).bind(r.week,r.tier,r.grp).first()).n,k=(await db.prepare('SELECT COUNT(*) AS n '+ROW+' AND (l.pts>? OR (l.pts=? AND l.at<?))').bind(r.week,r.tier,r.grp,r.pts,r.pts,r.at).first()).n+1;return{n:Math.max(n,k),rank:k}}
async function before(db,pid,week){const r=await db.prepare('SELECT * FROM lg WHERE pid=? AND week<? ORDER BY week DESC LIMIT 1').bind(pid,week).first();if(!r)return null;const p=await place(db,r);return{week:r.week,tier:r.tier,pts:r.pts,...p,next:settle(r.tier,p.rank,p.n,r.pts)}}
export async function leagueRun(db,pid,score,now,at){
  const week=weekNo(at);if(week!==weekNo(now))return;let r=await db.prepare('SELECT * FROM lg WHERE week=? AND pid=?').bind(week,pid).first();const p=runPoints(score);if(!p)return;
  if(!r){const l=await before(db,pid,week),tier=l?l.next:0,g=await db.prepare('SELECT grp FROM lg WHERE week=? AND tier=? GROUP BY grp HAVING COUNT(*)<30 ORDER BY grp LIMIT 1').bind(week,tier).first(),grp=g?g.grp:((await db.prepare('SELECT MAX(grp) AS m FROM lg WHERE week=? AND tier=?').bind(week,tier).first()).m??-1)+1;
    await db.prepare('INSERT OR IGNORE INTO lg(week,pid,tier,grp,pts,runs,at) VALUES(?,?,?,?,?,?,?)').bind(week,pid,tier,grp,p,JSON.stringify([p]),now).run();return}
  const runs=[...JSON.parse(r.runs),p].sort((a,b)=>b-a).slice(0,10),pts=runs.reduce((a,b)=>a+b,0);if(pts>r.pts)await db.prepare('UPDATE lg SET pts=?,runs=?,at=? WHERE week=? AND pid=?').bind(pts,JSON.stringify(runs),now,week,pid).run();
}
async function league(db,env,pid,now){
  const week=weekNo(now),r=pid?await db.prepare('SELECT * FROM lg WHERE week=? AND pid=?').bind(week,pid).first():null,last=pid?await before(db,pid,week):null;
  const o={week,ends:weekEnds(now),tier:r?r.tier:last?last.next:0,rows:[],last};if(!r)return o;
  const l=await shown(db,env,(await db.prepare('SELECT p.name,l.pts,'+COLS()+',l.pid=? AS me '+ROW.replace(' WHERE',JOIN+'WHERE')+' ORDER BY l.pts DESC,l.at LIMIT 30').bind(pid,week,r.tier,r.grp).all()).results),m=moves(l.length);return{...o,rows:l,runs:JSON.parse(r.runs).length,up:r.tier<TIERS-1?m.up:0,down:r.tier?m.down:0,solo:l.length<3&&r.tier<TIERS-1?SOLO[r.tier]:0};
}
// ---- ghosts ----
export const badPath=(p,time)=>{if(!p||!Array.isArray(p.w)||p.w.length>200||p.w.some(n=>!Number.isInteger(n)||n<0||n>9000)||typeof p.p!=='string'||p.p.length>40000||!/^[A-Za-z0-9+/]*=*$/.test(p.p))return true;const n=p.w.reduce((a,b)=>a+b,0),b=Math.floor(p.p.replace(/=+$/,'').length*3/4);return b!==n*2||time!=null&&n>time*10+60};
const CAUSE=/^[a-z_]{2,16}(\+[a-z_]{2,16})?$/;
export async function get(path,sp,{db,env,now,out,no,sha,held=(k,ms,f)=>f()}){
  if(path==='/api/league')return out(await league(db,env,sp.get('id')||'',now));
  if(path==='/api/ghost'){const g=await db.prepare('SELECT g.score,g.path,p.name FROM ghosts g JOIN players p ON p.id=g.pid WHERE g.day=? AND p.banned=0').bind(dayKey(now)).first();return out(g?{name:g.name,score:g.score,path:JSON.parse(g.path)}:{none:true})}
  if(path==='/api/duel'){
    const id=sp.get('id')||'';if(!ID.test(id))return no('This challenge no longer exists.',404);const d=await db.prepare('SELECT * FROM duels WHERE id=?').bind(id).first();if(!d)return no('This challenge no longer exists.',404);
    const me=sp.get('g')?'g'+(await sha('guest'+sp.get('g'))).slice(0,20):sp.get('p')||'',runs=(await db.prepare("SELECT r.score,r.wave,r.pid=? AS me,r.pid=? AS host,COALESCE(p.name,'') AS name FROM duel_runs r LEFT JOIN players p ON p.id=r.pid WHERE r.duel=? AND COALESCE(p.banned,0)=0 ORDER BY r.score DESC,r.at LIMIT 20").bind(me,d.pid,id).all()).results;
    return out({id,seed:d.seed,mode:d.mode,diff:d.diff,world:d.world,mods:JSON.parse(d.mods),runs});
  }
  if(path==='/api/numbers'){const w=weekNo(now),n=Math.min(26,Math.max(1,sp.get('weeks')|0||4));return out({weeks:n,rows:await held('numbers'+n,6e5,async()=>(await db.prepare('SELECT mode,diff,world,wave,cause,SUM(n) AS n,SUM(secs) AS secs FROM ends WHERE week>? GROUP BY mode,diff,world,wave,cause').bind(w-n).all()).results)})}
  return null;
}
export async function post(path,b,{db,now,out,no,sha,auth,limit,me,ticket,plausible,take,champPid,verdict}){
  if(path==='/api/stat'||path==='/api/end'){
    const M=['adventure','endless','rush','bossrush','daily','event','rival'],D=['calm','standard','sharp','brutal','hairline'],W=['driftline','cinder','glasswater','undertow','hall'];
    if(!M.includes(b.mode)||!D.includes(b.diff)||!W.includes(b.world)||!Number.isInteger(b.wave)||b.wave<1||!CAUSE.test(b.cause||'')||!(b.secs>=0&&b.secs<14400))return no('Bad request');if(!await limit('s'+me,300))return out({ok:true});
    await db.prepare('INSERT INTO ends(week,mode,diff,world,wave,cause,n,secs) VALUES(?,?,?,?,?,?,1,?) ON CONFLICT DO UPDATE SET n=n+1,secs=secs+excluded.secs').bind(weekNo(now),b.mode,b.diff,b.world,Math.min(60,b.wave),b.cause,Math.round(b.secs)).run();return out({ok:true});
  }
  if(path==='/api/ghost'){const p=await auth(b.auth);if(!p)return no('Pick a nickname first',403);const top=await champPid();if(!top||top.pid!==p.id)return no('Only the number one of the day leaves a ghost.',403);if(badPath(b.path,null))return no('Bad request');
    await db.batch([db.prepare('INSERT INTO ghosts(day,pid,score,path,at) VALUES(?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET pid=excluded.pid,score=excluded.score,path=excluded.path,at=excluded.at').bind(dayKey(now),p.id,top.score,JSON.stringify({w:b.path.w,p:b.path.p}),now),db.prepare('DELETE FROM ghosts WHERE day<?').bind(dayKey(now-3*864e5))]);return out({ok:true})}
  if(path==='/api/duel'||path==='/api/duel/run'){
    const t=await ticket(b.ticket);if(t.error)return no(t.error,403);if(t.mode==='rival')return no('Bad request');const why=plausible(b.run,t.mode,t.diff,(now-t.at)/1000);if(why)return no(why,422);if(!await limit('d'+me,120))return no('Too many tries. Come back tomorrow.',429);
    const p=b.auth?await auth(b.auth):null,pid=p?p.id:typeof b.guest==='string'&&/^[a-f0-9]{16,64}$/.test(b.guest)?'g'+(await sha('guest'+b.guest)).slice(0,20):null;if(!pid)return no('Bad request');let id=b.id;
    if(path==='/api/duel'){
      const w=b.world|0,mods=Array.isArray(b.mods)?b.mods:[];if(!Number.isInteger(b.seed)||b.seed<0||b.seed>4294967295||w<0||w>4||mods.length>3||mods.some(m=>!/^[a-z]{2,12}$/.test(m)))return no('Bad request');const v=await verdict(b,t,t.mode==='daily'||t.mode==='event'?{seed:b.seed,mods}:{seed:b.seed,world:w,mods:[]});if(v.why)return no(v.why,v.status);b.run=v.run;if(!await take('d'+t.id))return no('This run already has a challenge link.',409);id=code();
      await db.batch([db.prepare('INSERT INTO duels(id,seed,mode,diff,world,mods,pid,at) VALUES(?,?,?,?,?,?,?,?)').bind(id,b.seed,t.mode,t.diff,w,JSON.stringify(mods),pid,now),db.prepare('DELETE FROM duels WHERE at<?').bind(now-60*864e5),db.prepare('DELETE FROM duel_runs WHERE duel NOT IN (SELECT id FROM duels)')]);
    }else{const d=ID.test(id||'')?await db.prepare('SELECT mode,diff,seed,world,mods FROM duels WHERE id=?').bind(id).first():null;if(!d)return no('This challenge no longer exists.',404);if(d.mode!==t.mode||d.diff!==t.diff)return no('Ticket is for another mode',403);const v=await verdict(b,t,{seed:d.seed,world:d.world,mods:JSON.parse(d.mods)});if(v.why)return no(v.why,v.status);b.run=v.run;if(!await take('d'+t.id))return no('This run was already submitted',409);
      if(!await db.prepare('SELECT 1 AS x FROM duel_runs WHERE duel=? AND pid=?').bind(id,pid).first()&&(await db.prepare('SELECT COUNT(*) AS n FROM duel_runs WHERE duel=?').bind(id).first()).n>=100)return no('This challenge is full.',409)}
    await db.prepare("INSERT INTO duel_runs(duel,pid,name,score,wave,at) VALUES(?,?,'',?,?,?) ON CONFLICT(duel,pid) DO UPDATE SET score=excluded.score,wave=excluded.wave,at=excluded.at WHERE excluded.score>duel_runs.score").bind(id,pid,Math.floor(b.run.score),Math.floor(b.run.wave),now).run();return out({id});
  }
  return null;
}
