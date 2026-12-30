// The title a player wears right now, kept once per player, so a change shows everywhere at once. Old scores keep the title they were made with, as a fallback.
// "The Chosen" is only shown when the server itself knows about the Absolute Death: its own draw (fates), a hand-picked one (proof), or an account with every look.
import {TITLES,MAKER} from '../public/js/titles.js';
export {MAKER};
export const tables=['CREATE TABLE IF NOT EXISTS wear(pid TEXT PRIMARY KEY,title TEXT,proof INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL)'];
export const valid=t=>typeof t==='string'&&Object.hasOwn(TITLES,t)?t:'';
// For a query that has players as p. old: where to look for players who have not said what they wear.
export const JOIN=' LEFT JOIN wear w ON w.pid=p.id ',LAST="(SELECT b2.title FROM best b2 WHERE b2.pid=p.id AND b2.title<>'' ORDER BY b2.at DESC LIMIT 1)";
export const COLS=(old=LAST)=>`COALESCE(w.title,${old},'') AS title,(COALESCE(w.proof,0) OR EXISTS(SELECT 1 FROM fates f2 WHERE f2.pid=p.id)) AS ok,p.id AS tid`;
// The maker's nickname while they wear The Creator, so the name shines in places that show no titles. The account is a Cloudflare secret.
export const maker=async(db,env)=>env.OWNER_UID?((await db.prepare('SELECT p.name FROM users u JOIN players p ON p.id=u.pid JOIN wear w ON w.pid=p.id WHERE u.uid=? AND w.title=? AND p.banned=0').bind(env.OWNER_UID,MAKER).first())||{}).name||'':'';
export async function shown(db,env,rows){
  if(rows.some(r=>r.title===MAKER)){const o=env.OWNER_UID?await db.prepare('SELECT pid FROM users WHERE uid=?').bind(env.OWNER_UID).first():null;for(const r of rows)if(r.title===MAKER&&!(o&&o.pid===r.tid))r.title=''}
  let full=null;for(const r of rows){if(r.title==='chosen'&&!r.ok){if(!full){const u=[env.OWNER_UID,...(env.EXTRA_UIDS||'').split(',')].filter(Boolean).slice(0,90);full=new Set(u.length?(await db.prepare(`SELECT pid FROM users WHERE uid IN (${u.map(()=>'?').join()})`).bind(...u).all()).results.map(x=>x.pid):[])}if(!full.has(r.tid))r.title=''}
    r.title=valid(r.title);delete r.ok;delete r.tid}
  return rows}
export const worn=async(db,env,pid)=>{const r=await db.prepare(`SELECT ${COLS()} FROM players p${JOIN}WHERE p.id=?`).bind(pid).first();return r?(await shown(db,env,[r]))[0].title:''};
export const wear=(db,pid,title,now)=>db.prepare('INSERT INTO wear(pid,title,at) VALUES(?,?,?) ON CONFLICT(pid) DO UPDATE SET title=excluded.title,at=excluded.at').bind(pid,title,now);
// A run that comes in tells the title only for players the server knows nothing about yet: it may have waited for days.
export const first=(db,pid,title,now)=>db.prepare('INSERT INTO wear(pid,title,at) VALUES(?,?,?) ON CONFLICT(pid) DO UPDATE SET title=COALESCE(wear.title,excluded.title)').bind(pid,title,now);
export const prove=(db,pid,now)=>db.prepare('INSERT INTO wear(pid,proof,at) VALUES(?,1,?) ON CONFLICT(pid) DO UPDATE SET proof=1').bind(pid,now);
