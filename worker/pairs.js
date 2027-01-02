// The best pairs of "The Bond": day, week and all time. A round counts only when the room has played it again from the tapes of both and believed both.
import {dayKey,weekKey} from '../public/js/period.js';
export const tables=['CREATE TABLE IF NOT EXISTS bonds(period TEXT NOT NULL,a TEXT NOT NULL,b TEXT NOT NULL,time INTEGER NOT NULL,wave INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(period,a,b)) WITHOUT ROWID', // a comes before b, time in tenths of a second
 'CREATE INDEX IF NOT EXISTS bonds_top ON bonds(period,time DESC,at)','CREATE INDEX IF NOT EXISTS bonds_a ON bonds(a)','CREATE INDEX IF NOT EXISTS bonds_b ON bonds(b)'];
const BETTER=' ON CONFLICT(period,a,b) DO UPDATE SET time=excluded.time,wave=excluded.wave,at=excluded.at WHERE excluded.time>bonds.time';
// r: what the room says about the round. Both players bring the same news, and the second one changes nothing.
export async function add(db,r,now){
  if(!Array.isArray(r.pair)||r.pair.length!==2||r.pair[0]===r.pair[1]||!(r.time>0))return;const[a,b]=r.pair.slice().sort(),t=Math.round(Math.min(1800,r.time)*10),q=db.prepare('INSERT INTO bonds(period,a,b,time,wave,at) SELECT ?1,?2,?3,?4,?5,?6 WHERE (SELECT COUNT(*) FROM players WHERE id IN (?2,?3))=2'+BETTER);
  await db.batch([dayKey(r.at),weekKey(r.at),'all'].map(p=>q.bind(p,a,b,t,r.wave|0,r.at)));
  if(Math.random()<.02)await db.batch([db.prepare("DELETE FROM bonds WHERE period<? AND period>='2'AND period<'3'").bind(dayKey(now-8*864e5)),db.prepare("DELETE FROM bonds WHERE period LIKE 'w%' AND period<?").bind(weekKey(now-35*864e5))])}
const FROM=' FROM bonds x JOIN players p ON p.id=x.a JOIN players q ON q.id=x.b WHERE x.period=? AND p.banned=0 AND q.banned=0';
export async function top(sp,{db,now,out}){
  const p=sp.get('p'),per=p==='week'?weekKey(now):p==='all'?'all':dayKey(now),id=(sp.get('id')||'').slice(0,60),SEL='SELECT p.name AS a,q.name AS b,x.time/10.0 AS time,x.wave,x.at,(x.a=?1 OR x.b=?1) AS me'+FROM.replace('?','?2');
  const rows=(await db.prepare(SEL+' ORDER BY x.time DESC,x.at LIMIT 50').bind(id,per).all()).results;let me=null;
  if(id&&!rows.some(r=>r.me)){me=await db.prepare(SEL+' AND (x.a=?1 OR x.b=?1) ORDER BY x.time DESC,x.at LIMIT 1').bind(id,per).first();if(me)me.rank=1+(await db.prepare('SELECT COUNT(*) AS n FROM (SELECT 1'+FROM+' AND (x.time>? OR x.time=? AND x.at<?) LIMIT 2000)').bind(per,Math.round(me.time*10),Math.round(me.time*10),me.at).first()).n}
  const clean=({at,...r})=>({...r,me:r.me?1:0});return out({rows:rows.map(clean),me:me&&clean(me)})}
// Two nicknames become one: every pair of the old name goes over, the better time stays. A pair with oneself is no pair.
export const fold=(db,from,to)=>db.prepare('INSERT INTO bonds(period,a,b,time,wave,at) SELECT period,MIN(o,?2),MAX(o,?2),time,wave,at FROM (SELECT period,CASE WHEN a=?1 THEN b ELSE a END AS o,time,wave,at FROM bonds WHERE a=?1 OR b=?1) WHERE o<>?2'+BETTER).bind(from,to);
export const wipe=(db,pid)=>db.prepare('DELETE FROM bonds WHERE a=?1 OR b=?1').bind(pid);
export const mine=(db,pid)=>pid?db.prepare('SELECT x.period,p.name AS partner,x.time/10.0 AS seconds,x.wave,x.at FROM bonds x JOIN players p ON p.id=CASE WHEN x.a=?1 THEN x.b ELSE x.a END WHERE x.a=?1 OR x.b=?1').bind(pid).all().then(r=>r.results):[];
