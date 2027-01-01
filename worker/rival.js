// The Rival Boss: one pool of health a week, checked damage, and the monuments of those that fell.
import {weekNo,weekEnds} from '../public/js/period.js';
import {okWords} from '../public/js/words.js';
export const tables=[
  'CREATE TABLE IF NOT EXISTS rival(week INTEGER PRIMARY KEY,kind INTEGER NOT NULL,rage INTEGER NOT NULL,hp REAL NOT NULL,max REAL NOT NULL,born INTEGER NOT NULL,per REAL NOT NULL,c REAL NOT NULL,fell INTEGER,last TEXT)',
  'CREATE TABLE IF NOT EXISTS rival_hits(week INTEGER NOT NULL,pid TEXT NOT NULL,dmg REAL NOT NULL,runs INTEGER NOT NULL DEFAULT 1,words TEXT,said INTEGER,at INTEGER NOT NULL,PRIMARY KEY(week,pid)) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS rival_top ON rival_hits(week,dmg DESC)',
];
const WEEK=7*864e5,cl=(v,a,b)=>Math.min(b,Math.max(a,v));
/* How much health the next boss gets. per = damage one active player deals in a full week, measured from the weeks before.
   c is a slow correction: up when a boss fell, down half as far when one escaped. It settles where one boss in three falls, with any number of players. */
export function nextBoss(prev,dealt,wasActive,active,left=1){
  if(!prev)return{kind:0,rage:0,per:220,c:1,max:Math.max(250,Math.round(220*Math.max(1,active)*left))};
  const span=cl((prev.fell?prev.fell-prev.born:WEEK*Math.min(1,(weekEnds(prev.born)-prev.born)/WEEK))/WEEK,.12,1),seen=dealt/Math.pow(span,.8)/Math.max(1,wasActive),per=cl(prev.per*.5+seen*.5,prev.per*.4,prev.per*2.5),c=cl(prev.c*(prev.fell?1.28:.884),.2,8);
  return{kind:prev.fell?(prev.kind+1)%4:prev.kind,rage:prev.fell?0:Math.min(6,prev.rage+1),per,c,max:Math.max(250,Math.round(per*Math.max(1,active)*c*left))};
}
const active=async(db,w)=>(await db.prepare('SELECT COUNT(*) AS n FROM lg WHERE week=?').bind(w).first()).n;
export async function rivalOf(db,now){
  const w=weekNo(now),get=()=>db.prepare('SELECT * FROM rival WHERE week=?').bind(w).first();let r=await get();if(r)return r;
  const prev=await db.prepare('SELECT * FROM rival WHERE week<? ORDER BY week DESC LIMIT 1').bind(w).first(),dealt=prev?(await db.prepare('SELECT COALESCE(SUM(dmg),0) AS n FROM rival_hits WHERE week=?').bind(prev.week).first()).n:0;
  const n=nextBoss(prev,dealt,prev?await active(db,prev.week):0,Math.max(await active(db,w-1),prev?0:await active(db,w)),(weekEnds(now)-now)/WEEK);
  await db.prepare('INSERT OR IGNORE INTO rival(week,kind,rage,hp,max,born,per,c) VALUES(?,?,?,?,?,?,?,?)').bind(w,n.kind,n.rage,n.max,n.max,now,n.per,n.c).run();return get();
}
// What a run can have dealt, from its own numbers. Anything above is cut off, whatever the page says.
export function allowed(r){
  const n=k=>Number.isFinite(r[k])&&r[k]>0?r[k]:0,through=Math.min(n('through'),n('phase'),r.time/1.2+2),lures=Math.min(n('lures'),r.time/2.4+1),close=Math.min(n('grazes'),r.time*3+10);
  return Math.max(0,Math.min(n('dmg'),close*2.2+n('echo')*.6+through*7+lures*9,25+r.time*5,1200));
}
// Counts one accepted run. The blow that empties the pool is decided here, once.
export async function strike(db,run,pid,now,ts){
  const w=weekNo(ts);if(w!==weekNo(now))return{why:'The week ended while you were fighting. A new boss is here.'};const r=await rivalOf(db,now),d=allowed(run);if(d<=0)return{hp:r.hp,max:r.max,dmg:0,fell:!!r.fell};
  // A run that began before the fall still helped.
  if(r.fell&&ts>=r.fell)return{hp:0,max:r.max,dmg:0,fell:true};
  await db.prepare('INSERT INTO rival_hits(week,pid,dmg,at) VALUES(?,?,?,?) ON CONFLICT(week,pid) DO UPDATE SET dmg=dmg+excluded.dmg,runs=runs+1,at=excluded.at').bind(w,pid,d,now).run();
  const h=await db.prepare('UPDATE rival SET last=CASE WHEN hp<=?1 THEN ?2 ELSE last END,fell=CASE WHEN hp<=?1 THEN ?3 ELSE fell END,hp=MAX(0,hp-?1) WHERE week=?4 AND hp>0 RETURNING hp').bind(d,pid,now,w).first();
  return{hp:h?Math.max(0,h.hp):0,max:r.max,dmg:Math.round(d),fell:!h||h.hp<=0,last:!!h&&h.hp<=0};
}
const J='LEFT JOIN players p ON p.id=h.pid AND p.banned=0';
export async function state(db,now,pid){
  const r=await rivalOf(db,now),top=(await db.prepare(`SELECT p.name,h.dmg,h.pid=? AS me FROM rival_hits h ${J} WHERE h.week=? AND p.name IS NOT NULL ORDER BY h.dmg DESC,h.at LIMIT 10`).bind(pid,r.week).all()).results,n=(await db.prepare('SELECT COUNT(*) AS n FROM rival_hits WHERE week=?').bind(r.week).first()).n;
  const mine=pid?await db.prepare('SELECT dmg,words FROM rival_hits WHERE week=? AND pid=?').bind(r.week,pid).first():null,won=pid?!!await db.prepare('SELECT 1 AS x FROM rival_hits h JOIN rival r ON r.week=h.week WHERE h.pid=? AND r.fell IS NOT NULL LIMIT 1').bind(pid).first():false;
  const L=r.fell?await db.prepare('SELECT name FROM players WHERE id=? AND banned=0').bind(r.last||'').first():null;
  return{now,week:r.week,kind:r.kind,rage:r.rage,hp:Math.ceil(r.hp),max:r.max,ends:weekEnds(now),fell:r.fell,last:L?L.name:'',players:n,top:top.map(x=>({name:x.name,dmg:Math.round(x.dmg),me:!!x.me})),mine:mine?{dmg:Math.round(mine.dmg),said:!!mine.words,rank:(await db.prepare('SELECT COUNT(*)+1 AS n FROM rival_hits WHERE week=? AND dmg>?').bind(r.week,mine.dmg).first()).n}:null,won};
}
export async function monuments(db,now,pid,held=(k,ms,f)=>f()){
  const l=structuredClone(await held('monuments',2e4,async()=>{const l=(await db.prepare("SELECT r.week,r.kind,r.rage,r.max,r.fell,COALESCE(p.name,'') AS last FROM rival r LEFT JOIN players p ON p.id=r.last AND p.banned=0 WHERE r.fell IS NOT NULL ORDER BY r.week DESC LIMIT 12").all()).results;
  for(const m of l){m.players=(await db.prepare('SELECT COUNT(*) AS n FROM rival_hits WHERE week=?').bind(m.week).first()).n;m.words=(await db.prepare(`SELECT p.name,h.words,h.pid FROM rival_hits h ${J} WHERE h.week=? AND h.words IS NOT NULL AND p.name IS NOT NULL ORDER BY h.dmg DESC LIMIT 80`).bind(m.week).all()).results.map(x=>({name:x.name,w:JSON.parse(x.words),pid:x.pid}))}return l}));
  for(const m of l){m.words=m.words.map(({pid:p,...x})=>({...x,me:!!pid&&p===pid}));
    m.may=!!pid&&now-m.fell<2*WEEK&&!!await db.prepare('SELECT 1 AS x FROM rival_hits WHERE week=? AND pid=? AND words IS NULL').bind(m.week,pid).first()}
  return{now,list:l};
}
export async function say(db,now,pid,week,w){
  if(!okWords(w)||!Number.isInteger(week))return'Bad request';const r=await db.prepare('SELECT fell FROM rival WHERE week=?').bind(week).first();if(!r||!r.fell||now-r.fell>=2*WEEK)return'This boss is still standing.';
  const h=await db.prepare('UPDATE rival_hits SET words=?,said=? WHERE week=? AND pid=? AND words IS NULL').bind(JSON.stringify(w),now,week,pid).run();return h.meta.changes?'':'Only those who hurt the boss can sign its monument, once each.';
}
