// The season ranking. The server adds the points itself: from runs it has checked, and from online rounds the room vouches for.
import {seasonNo,seasonEnds} from '../public/js/period.js';
import {runPoints,FIRST} from '../public/js/season.js';
import {add as tally} from './tally.js';
import {add as pairUp} from './pairs.js';
import {COLS,JOIN,shown,worn} from './titles.js';
import {rank as place0} from './rank.js';
import * as awards from './awards.js';
export const tables=['CREATE TABLE IF NOT EXISTS sea(season INTEGER NOT NULL,pid TEXT NOT NULL,pts INTEGER NOT NULL,runs INTEGER NOT NULL DEFAULT 1,at INTEGER NOT NULL,PRIMARY KEY(season,pid)) WITHOUT ROWID',
 'CREATE INDEX IF NOT EXISTS sea_top ON sea(season,pts DESC,at)','CREATE INDEX IF NOT EXISTS sea_pid ON sea(pid)'];
const KEEP=12,ROOM=/^[A-Z0-9]{6}$/,AGE=24*36e5; // the list of rounds already counted is tidied up after 31 hours, so an older round is not taken any more
const short=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('');
const put=(db,pid,pts,now,at)=>db.prepare('INSERT INTO sea(season,pid,pts,runs,at) VALUES(?,?,?,1,?) ON CONFLICT(season,pid) DO UPDATE SET pts=pts+excluded.pts,runs=runs+1,at=excluded.at').bind(seasonNo(at),pid,pts,now);
export const worth=r=>runPoints(r);
// A run counts for the season it began in.
export const add=async(db,pid,run,now,at)=>{const p=runPoints(run);if(p>0)await put(db,pid,p,now,at).run()};
// An online round: the page only says which one. The room knows who was in it, for how long and who won, and has played it again; each round counts once.
// The same group of people can earn points ten times a day. Guests are all counted as one person, so somebody with two devices gets no further than that.
export const SAME=10;
export async function round(b,{db,env,now,out,no,auth,limit}){
  const pl=await auth(b.auth);if(!pl)return no('Pick a nickname first',403);if(!ROOM.test(b.c||'')||!Number.isInteger(b.no)||!env.ROOMS)return no('Bad request');if(!await limit('z'+pl.id,400))return no('Too many tries. Come back tomorrow.',429);
  const r=await(await env.ROOMS.get(env.ROOMS.idFromName(b.c)).fetch(`https://room/score?no=${b.no}&acc=${encodeURIComponent(pl.id)}`)).json();if(r.wait)return out({pts:0,wait:1});if(!(r.pts>0)||!(now-r.at<AGE))return out({pts:0});
  if(r.pair)await pairUp(db,r,now);const about={...(r.mode?{mode:r.mode}:{}),...(r.time!==undefined?{time:r.time,revives:r.revives|0}:{})};
  const one=await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(`z${b.c}:${r.at}:${pl.id}`,now).run();if(!one.meta.changes)return out({pts:0});
  if(r.h)await tally(db,now,r.h,async()=>(await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(`h${b.c}:${r.at}`,now).run()).meta.changes);
  if(Array.isArray(r.with)&&!await limit('zg'+pl.id+':'+await short(r.with.join()),SAME))return out({pts:0,same:1,...about});
  await put(db,pl.id,Math.min(1300,Math.round(r.pts)),now,r.at).run();const aw=await awards.online(db,pl.id,r,now).catch(e=>{console.error('awards',e&&e.message);return null});return out({pts:r.pts,...(aw?{aw}:{}),...about})}
const ROWS='FROM sea s JOIN players p ON p.id=s.pid',ALIVE=' WHERE s.season=? AND p.banned=0';
async function place(db,n,pid){const me=pid?await db.prepare('SELECT pts,runs,at FROM sea WHERE season=? AND pid=?').bind(n,pid).first():null;if(!me)return null;
  const r=await place0(db,{from:'sea s',where:'s.season=?',v:'s.pts',at:'s.at',pid:'s.pid'},[n],'sea:'+n,me.pts,me.at);return{...r,pts:me.pts,runs:me.runs}}
const best=async(db,env,n,pid,few)=>shown(db,env,(await db.prepare('SELECT p.name,s.pts,'+COLS()+',s.pid=? AS me '+ROWS+JOIN+ALIVE+' ORDER BY s.pts DESC,s.at LIMIT ?').bind(pid,n,few).all()).results);
export async function get(sp,{db,env,now,out}){
  const n=seasonNo(now),pid=(sp.get('id')||'').slice(0,60);
  if(sp.get('past')){const l=[];for(let k=n-1;k>=Math.max(FIRST,n-KEEP);k--)l.push({n:k,rows:await best(db,env,k,pid,3),me:await place(db,k,pid)});return out({past:l})}
  if(Math.random()<.01)await db.prepare('DELETE FROM sea WHERE season<?').bind(n-KEEP).run();
  const me=await place(db,n,pid);if(me)me.title=await worn(db,env,pid);return out({n,ends:seasonEnds(now),rows:await best(db,env,n,pid,50),me})}
