// Awards and the season reward. The server counts by itself, from runs it has played again and from rounds a room vouches for; the page only asks how far it is.
// One small row a player, changed by one statement a run. An award is earned when the counters say so, which makes it impossible to hand one out twice.
import {reached,OF_TITLE} from '../public/js/awards.js';
import {runXp,TIER_XP,TIERS} from '../public/js/season.js';
import {seasonMissions} from '../public/js/missions.js';
import {seasonNo,weekNo,dayKey,DECREE_IDS} from '../public/js/period.js';
import {SKINS} from '../public/js/cosmetics.js';
import {DIFFS,WEEKLY} from '../public/js/content.js';
export const tables=['CREATE TABLE IF NOT EXISTS awards(pid TEXT PRIMARY KEY,c TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID',
 'CREATE TABLE IF NOT EXISTS rights(pid TEXT NOT NULL,season INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(pid,season)) WITHOUT ROWID',
 'CREATE TABLE IF NOT EXISTS picks(pid TEXT NOT NULL,skin TEXT NOT NULL,season INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(pid,skin)) WITHOUT ROWID'];
export const GOAL=TIER_XP*TIERS,choices=()=>SKINS.filter(s=>s.rar===7).map(s=>s.id);
const has=(o,k)=>Object.hasOwn(o,k),num=v=>Number.isFinite(+v)?Math.max(0,+v):0,lv=d=>DIFFS.findIndex(x=>x.id===d)+1,round=v=>Math.round(v*100)/100;
// ---- how two sets of counters become one ----
// Plain names add up, m_ and l_ keep the highest. In a run n_x only counts when its l_x is new; between two nicknames the higher n_x stays, because both may have played the same days.
const sum=(max,rows)=>`(SELECT json_group_object(key,v) FROM (SELECT key,CASE WHEN key GLOB '[${max}]_*' THEN MAX(value) ELSE SUM(value) END AS v FROM (${rows}) GROUP BY key))`;
const PUT=`INSERT INTO awards(pid,c,at) VALUES(?1,?2,?3) ON CONFLICT(pid) DO UPDATE SET at=excluded.at,c=${sum('ml',"SELECT key,value FROM json_each(awards.c) WHERE NOT (key GLOB 'q[0-9]*' AND CAST(substr(key,2) AS INTEGER)<?4) UNION ALL SELECT key,value FROM json_each(excluded.c) WHERE NOT (key GLOB 'n_*' AND COALESCE(json_extract(awards.c,'$.l_'||substr(key,3)),-1)>=json_extract(excluded.c,'$.l_'||substr(key,3)))")} WHERE ?5 IS NULL OR COALESCE(json_extract(awards.c,'$.m_rest'),0)=?5 RETURNING c`;
const put=async(db,pid,d,now,rest=null)=>{const r=await db.prepare(PUT).bind(pid,JSON.stringify(d),now,(seasonNo(now)-1)*6+2,rest).first();return r&&JSON.parse(r.c)};
// A rested run is used up once: when another run of the same player took it in the meantime, this one is worked out again; after six tries it counts as a plain one.
async function add(db,pid,make,now){for(let i=0;;i++){const c=await load(db,pid),r=i<6?await put(db,pid,make(c),now,num(c.m_rest)):await put(db,pid,make({...c,m_rest:1e9}),now);if(r)return r}}
// Two nicknames become one: one row, one right a season, and every skin that was chosen stays.
export const fold=(db,from,to)=>[db.prepare(`INSERT INTO awards(pid,c,at) SELECT ?1,${sum('mln','SELECT j.key,j.value FROM awards a,json_each(a.c) j WHERE a.pid IN (?1,?2)')},MAX(at) FROM awards WHERE pid IN (?1,?2) HAVING COUNT(*)>0 ON CONFLICT(pid) DO UPDATE SET c=excluded.c,at=excluded.at`).bind(to,from),
 db.prepare('INSERT OR IGNORE INTO rights(pid,season,at) SELECT ?,season,at FROM rights WHERE pid=?').bind(to,from),db.prepare('INSERT OR IGNORE INTO picks(pid,skin,season,at) SELECT ?,skin,season,at FROM picks WHERE pid=?').bind(to,from)];
// ---- what a run was ----
export function facts(r,x,t){
  const n=k=>num(r[k]),d={},a=(k,v)=>{if(v>0)d[k]=round(v)},L=lv(t.diff),m=t.mode,pure=x&&x.pure||0;
  a('runs',1);for(const k of['time','grazes','perfect','echo','phase','clean'])a(k,n(k));for(const b of r.bossIds||[])d['boss_'+b]=(d['boss_'+b]||0)+1;
  a('m_mult',n('maxMult'));a('m_grazes',n('grazes'));a('m_sets',n('sets'));a('m_best',n('score'));d['m_k_'+m]=1;
  if(x){if(!['rush','bossrush','rival'].includes(m)){a('m_pure',pure);a('m_nodash',x.nodash)}a('m_edge',x.edge);a('m_still',x.still)}
  if(r.curses>=3)a('m_curse',n('waves'));const s=String(Math.floor(n('score')));if(s.length>4&&s===[...s].reverse().join(''))d.m_pal=1;
  if(m==='adventure'&&r.win){d.m_adv=L;if(!t.world){d.m_adv0=1;if(!n('hits'))d.m_advp=1}}
  if(m==='endless'){a('m_end',n('wave'));if(t.diff==='hairline')a('m_hair',n('wave'));if(t.champ)d.m_champ=1}
  if(m==='rush'){a('m_rush',n('score'));if(r.win&&!n('hits'))d.m_rushp=L}
  if(m==='bossrush'&&r.win){d.m_br=L;if(!n('hits'))d.m_brp=L;if(!n('dashes'))d.m_brn=1}
  if(m==='daily'){d.l_day=Math.floor(t.at/864e5);d.n_day=1;a('m_daily',n('wave'));if(n('wave')>=5&&DECREE_IDS.includes(r.rule))d['m_law_'+r.rule]=1}
  if(m==='event'){const w=weekNo(t.at),f=n('score')/WEEKLY[w%8].goal;a('m_evx',Math.floor(f*100)/100);if(f>=1){d.l_ev=w;d.n_ev=1}}
  if(m==='rival'){const v=t.rival;a('m_rd',n('dmg'));if(v&&v.dmg>0&&v.fell)d.m_rfell=1;if(v&&v.last)d.m_rlast=1}
  return d}
// A round with other people. r: what the room says. Fields a room does not send simply count nothing.
export function roundFacts(r){
  const d={on:1};if(r.won){d.onwin=1;if(num(r.n)>1)d.m_onwin=num(r.n)}if(r.mode==='asboss'&&r.won)d[r.boss?'hbwin':'hbrun']=1;
  if(r.mode==='bond'){const t=Math.min(3600,num(r.time));if(t)d.m_bond=round(t);if(r.revives>0)d.m_rev=Math.min(99,Math.floor(num(r.revives)))}return d}
// ---- season XP, the way the track on the page counts it ----
// Rested runs: three a day, at most nine wait. m_rest holds how many were used up, counted in thirds of a day, so it only ever grows.
const rest=(c,at)=>{const day=3*(Math.floor(at/864e5)+1),u=Math.max(num(c.m_rest),day-9);return{left:day-u,next:u+1}};
function season(d,c,at,r,online){const n=seasonNo(at),w=weekNo(at),q=rest(c,at),xp=online?Math.min(5000,online):runXp(r);d['s'+n]=xp*(q.left>0?2:1);if(q.left>0)d.m_rest=q.next;
  seasonMissions('w'+w).forEach(({t},i)=>{const k=t[0],v=k==='runs'?1:k==='online'?online?1:0:num(r[k]);if(v)d[`q${w}_${i}`]=round(v)});return d}
// Missions count the moment their goal is reached; nobody has to collect them for it.
export function xpOf(c,n){let x=num(c['s'+n])+num(c['m_leg'+n]);for(let w=n*6+2;w<n*6+8;w++)seasonMissions('w'+w).forEach((m,i)=>{if(num(c[`q${w}_${i}`])>=m.n)x+=500});return Math.floor(x)}
// ---- what a player has ----
async function state(db,pid,c,now){
  const n=seasonNo(now),[R,P]=await Promise.all([db.prepare('SELECT season FROM rights WHERE pid=? ORDER BY season').bind(pid).all(),db.prepare('SELECT skin,season FROM picks WHERE pid=? ORDER BY at').bind(pid).all()]),rights=R.results.map(x=>x.season);
  // Every season the counters still hold is looked at, so a right that got lost on the way comes back with the next run or visit.
  for(const k in c)if(/^s\d+$/.test(k)){const s=+k.slice(1);if(s<=n&&s>=n-1&&!rights.includes(s)&&xpOf(c,s)>=GOAL){await db.prepare('INSERT OR IGNORE INTO rights(pid,season,at) VALUES(?,?,?)').bind(pid,s,now).run();rights.push(s)}}
  c={...c,seasons:rights.length};const got=reached(c);c.awards=got.length;const used=new Set(P.results.map(p=>p.season)),show={};for(const k in c)if(!/^(q\d|s\d|m_leg|m_rest|p\d|l_)/.test(k))show[k]=c[k];
  return{c:show,got,season:n,xp:xpOf(c,n),goal:GOAL,rights,left:rights.filter(s=>!used.has(s)).length,picks:P.results}}
export const load=async(db,pid)=>{const r=await db.prepare('SELECT c FROM awards WHERE pid=?').bind(pid).first();return r?JSON.parse(r.c):{}};
// ---- a run or a round comes in ----
export async function run(db,pid,r,x,t,pts,now){return state(db,pid,await add(db,pid,c=>{const d=season(facts(r,x,t),c,t.at,r,0);if(pts)d['p'+seasonNo(t.at)]=pts;return d},now),now)}
export async function online(db,pid,r,now){
  const hunt=r.mode==='asboss',w=hunt?0:Math.max(0,Math.floor(num(r.wave))-1),q={score:num(r.score),time:num(r.time),waves:Math.min(w,num(r.time)/5),bosses:r.mode==='bossrush'||hunt||r.mode==='bond'?0:Math.floor(w/5)};
  return state(db,pid,await add(db,pid,c=>({...season(roundFacts(r),c,r.at,q,Math.max(num(r.pts),runXp(q))),['p'+seasonNo(r.at)]:Math.round(num(r.pts))}),now),now)}
// ---- the season that was running when this came ----
// Its ranking points are from runs the server checked, but it did not count XP then. What the page says is believed up to what those points can have been worth: bosses, challenges and rested runs make at most two and a half times as much, and missions nobody finished without playing.
const born=new WeakMap();
async function since(db,now){if(!born.has(db)){await db.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('awards',?)").bind(String(now)).run();born.set(db,+(await db.prepare("SELECT v FROM meta WHERE k='awards'").first()).v)}return born.get(db)}
async function before(db,pid,c,page,now){
  const at=await since(db,now),n=seasonNo(at);if(!page||page.n!==n||!Number.isFinite(page.xp)||seasonNo(now)>n+1)return c;const s=await db.prepare('SELECT pts FROM sea WHERE season=? AND pid=?').bind(n,pid).first(),pre=s?Math.max(0,s.pts-num(c['p'+n])):0;if(!pre)return c;
  const old=num(c['m_leg'+n]),most=Math.floor(pre*2.5+Math.min(pre,2000*(weekNo(at)-n*6-1))),leg=Math.min(most,Math.max(0,Math.floor(page.xp)-(xpOf(c,n)-old)));
  return leg>old&&(leg>old+200||xpOf(c,n)-old+leg>=GOAL)?put(db,pid,{['m_leg'+n]:leg,['s'+n]:0},now):c}
export const see=async(db,pid,page,now)=>{const c=await before(db,pid,await load(db,pid),page,now);return state(db,pid,c,now)};
// One statement finds a free right and uses it, so two requests at the same moment cannot both have it. Asking again for a skin that was chosen already says the same as the first time.
export async function pick(db,pid,skin,now){
  const r=await db.prepare('INSERT OR IGNORE INTO picks(pid,skin,season,at) SELECT r.pid,?2,r.season,?3 FROM rights r WHERE r.pid=?1 AND NOT EXISTS(SELECT 1 FROM picks p WHERE p.pid=?1 AND (p.season=r.season OR p.skin=?2)) ORDER BY r.season LIMIT 1').bind(pid,skin,now).run();
  return!!r.meta.changes||!!await db.prepare('SELECT 1 AS x FROM picks WHERE pid=? AND skin=?').bind(pid,skin).first()}
// A title of an award is only worn by those who have the award, or by an account that has every look.
export async function mayWear(db,env,pid,title){
  if(!has(OF_TITLE,title))return true;const R=await db.prepare('SELECT COUNT(*) AS n FROM rights WHERE pid=?').bind(pid).first();if(reached({...await load(db,pid),seasons:R.n}).includes(OF_TITLE[title]))return true;
  const u=await db.prepare('SELECT uid FROM users WHERE pid=?').bind(pid).first();return!!u&&[env.OWNER_UID,...(env.EXTRA_UIDS||'').split(',')].filter(Boolean).includes(u.uid)}
export async function post(path,b,{db,now,out,no,auth,limit}){
  const pl=await auth(b.auth);if(!pl)return no('Pick a nickname first',403);
  if(path==='/api/awards')return out(await see(db,pl.id,b.sea&&typeof b.sea==='object'?b.sea:null,now));
  if(typeof b.skin!=='string'||!choices().includes(b.skin))return no('Bad request');if(!await limit('pk'+pl.id+dayKey(now),40))return no('Too many tries. Come back tomorrow.',429);
  if(!await pick(db,pl.id,b.skin,now))return no('You have no free choice right now. Reach tier 30 of a season to earn one.',409);return out(await see(db,pl.id,null,now))}
