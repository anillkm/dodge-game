// Cloudflare Worker: serves the site and keeps the worldwide rankings and the champion message in D1.
import {checkName,checkMessage,nameKey} from '../public/js/names.js';
import {dayKey,weekKey,lot,decreeChoices,decreeDefault} from '../public/js/period.js';
import {account,tables as T1,userOf,wipe} from './account.js';
import * as social from './social.js';
import * as rival from './rival.js';
import {judge,ask,BAD} from './judge.js';
import {SIM} from '../public/js/simver.js';
import {hash} from '../public/js/rng.js';
import {WEEKLY} from '../public/js/content.js';
import {weekNo} from '../public/js/period.js';
import * as friends from './friends.js';
import * as titles from './titles.js';
import * as season from './season.js';
import * as pairs from './pairs.js';
import * as hunt from './tally.js';
import * as marks from './marks.js';
import * as awards from './awards.js';
import * as tracks from './tracks.js';
import {rank,nextUp} from './rank.js';
import {SITES} from '../public/js/config.js';
const N0=o=>Object.assign(Object.create(null),o); // no inherited names, so odd input is simply unknown
const MODES=N0({adventure:1,endless:1,rush:1,bossrush:1,daily:1,event:1,rival:1}),DIFF=N0({calm:.6,standard:1,sharp:1.5,brutal:2.2,hairline:3.2}),FIXED=N0({daily:'standard',event:'standard',rival:'standard'});
const CHAMP='endless:hairline',HIDE_AT=5;
const H={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H}),no=(e,s=400)=>out({error:e},s);
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const SCHEMA=[
  'CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,key TEXT NOT NULL UNIQUE,name TEXT NOT NULL,hash TEXT NOT NULL,at INTEGER NOT NULL,banned INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS best(board TEXT NOT NULL,period TEXT NOT NULL,pid TEXT NOT NULL,score INTEGER NOT NULL,wave INTEGER NOT NULL,title TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(board,period,pid)) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS best_top ON best(board,period,score DESC,at)',
  'CREATE INDEX IF NOT EXISTS best_pid ON best(pid)',
  'CREATE TABLE IF NOT EXISTS used(id TEXT PRIMARY KEY,at INTEGER NOT NULL)','CREATE INDEX IF NOT EXISTS used_at ON used(at)',
  'CREATE TABLE IF NOT EXISTS champ(day TEXT NOT NULL,pid TEXT NOT NULL,msg TEXT NOT NULL,edits INTEGER NOT NULL DEFAULT 1,hidden INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL,PRIMARY KEY(day,pid))',
  'CREATE TABLE IF NOT EXISTS reports(day TEXT NOT NULL,pid TEXT NOT NULL,who TEXT NOT NULL,PRIMARY KEY(day,pid,who))',
  'CREATE TABLE IF NOT EXISTS rate(k TEXT PRIMARY KEY,n INTEGER NOT NULL,at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS lg(week INTEGER NOT NULL,pid TEXT NOT NULL,tier INTEGER NOT NULL,grp INTEGER NOT NULL,pts INTEGER NOT NULL DEFAULT 0,runs TEXT NOT NULL DEFAULT \'[]\',at INTEGER NOT NULL,PRIMARY KEY(week,pid)) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS lg_grp ON lg(week,tier,grp,pts DESC)',
  'CREATE INDEX IF NOT EXISTS lg_pid ON lg(pid,week DESC)',
  'CREATE TABLE IF NOT EXISTS ghosts(day TEXT PRIMARY KEY,pid TEXT NOT NULL,score INTEGER NOT NULL,path TEXT NOT NULL,at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS duels(id TEXT PRIMARY KEY,seed INTEGER NOT NULL,mode TEXT NOT NULL,diff TEXT NOT NULL,world INTEGER NOT NULL,mods TEXT NOT NULL,pid TEXT NOT NULL,at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS duel_runs(duel TEXT NOT NULL,pid TEXT NOT NULL,name TEXT NOT NULL,score INTEGER NOT NULL,wave INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(duel,pid))',
  'CREATE TABLE IF NOT EXISTS ends(week INTEGER NOT NULL,mode TEXT NOT NULL,diff TEXT NOT NULL,world TEXT NOT NULL,wave INTEGER NOT NULL,cause TEXT NOT NULL,n INTEGER NOT NULL,secs INTEGER NOT NULL,PRIMARY KEY(week,mode,diff,world,wave,cause)) WITHOUT ROWID',
    // What the ranking reset of December 2026 took out, kept private. Nothing reads it.
  'CREATE TABLE IF NOT EXISTS old_best(board TEXT,period TEXT,pid TEXT,score INTEGER,wave INTEGER,title TEXT,at INTEGER)',
  'CREATE TABLE IF NOT EXISTS old_champ(day TEXT,pid TEXT,msg TEXT,edits INTEGER,hidden INTEGER,at INTEGER)',
  'CREATE TABLE IF NOT EXISTS old_ghosts(day TEXT,pid TEXT,score INTEGER,path TEXT,at INTEGER)',
  'CREATE TABLE IF NOT EXISTS decrees(day TEXT PRIMARY KEY,rule TEXT NOT NULL,pid TEXT NOT NULL,at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS moves(id TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS fates(pid TEXT PRIMARY KEY,at INTEGER NOT NULL)',
    ...rival.tables,
    ...friends.tables,
    ...titles.tables,...season.tables,...hunt.tables,...marks.tables,...awards.tables,...tracks.tables,...pairs.tables,
    ...T1,
  // The handful of banned players, so a place in the ranking can be counted without looking at everybody.
  'CREATE INDEX IF NOT EXISTS players_ban ON players(id) WHERE banned=1',
  // Every fiftieth score of a big ranking, so a place far down costs one row instead of thousands. No players in it.
  'CREATE TABLE IF NOT EXISTS rungs(k TEXT PRIMARY KEY,v TEXT NOT NULL,at INTEGER NOT NULL) WITHOUT ROWID',
];
// A number that changes with any table above. A copy of the server that wakes up asks one question instead of creating everything again.
const MADE=(()=>{let h=5381;for(const c of SCHEMA.join(';'))h=(Math.imul(h,33)^c.charCodeAt(0))>>>0;return'v'+h})();
let secret=null;const kept=new Map(); // rankings that were asked for in the last 20 seconds; anything a player changes empties it
// The same server also runs on our second address, which has no secrets of its own: it reads here which accounts have every look.
let told=false;async function tell(db,env){const v=JSON.stringify([env.OWNER_UID||'',env.EXTRA_UIDS||'']);await db.prepare("INSERT INTO meta(k,v) VALUES('own',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE v<>excluded.v").bind(v).run();told=true}
async function setup(db){
  if(secret)return;const q=s=>db.prepare(s),l=await q("SELECT k,v FROM meta WHERE k IN ('secret','schema')").all().then(r=>Object.fromEntries(r.results.map(x=>[x.k,x.v])),()=>({}));
  if(l.secret&&l.schema===MADE){secret=l.secret;return}
  await db.batch([...SCHEMA.map(t=>q(t)),q('INSERT OR IGNORE INTO meta(k,v) VALUES(?,?)').bind('secret',crypto.randomUUID()+crypto.randomUUID()),q('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('schema',MADE)]);
  secret=(await q('SELECT v FROM meta WHERE k=?').bind('secret').first()).v;
}
// 1 run in 1,000 meets Absolute Death, 1 in 1,000 Absolute Life. Drawn from the ticket's own number, so it can be checked when the run comes back.
async function fateOf(id,m){const h=await sha(secret+'fate'+id);return lot(parseInt(h.slice(0,8),16),parseInt(h.slice(8,14),16),m)}
// A single look at Absolute Death for the owner's own account, switched on by hand (moderate.yml, owner-scene). It ends once seen,
// is never announced on the menu, and nobody else's chances change. scene1 is the same for one other player, chosen by hand (fate-once): 'pid|until'.
const owner=async(db,env,pid)=>!!(env.OWNER_UID&&typeof pid==='string'&&pid&&await db.prepare('SELECT 1 AS x FROM users WHERE uid=? AND pid=?').bind(env.OWNER_UID,pid).first());
async function scene(db,env,pid,now){if(!pid||typeof pid!=='string')return null;const o=await db.prepare("SELECT v FROM meta WHERE k='scene1'").first();if(o){const[w,u]=o.v.split('|');if(w===pid&&+u>now)return{doom:1}}if(!env.OWNER_UID)return null;const m=await db.prepare("SELECT v FROM meta WHERE k='scene'").first();return m&&+m.v>now&&await owner(db,env,pid)?{doom:1}:null}
const soon=async id=>10+parseInt((await sha(secret+'soon'+id)).slice(0,6),16)/16777216*10;
async function sign(t){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(t)))}
// The seed of the next run comes from here, so nobody can look for an easy one at home. The page gets a signed number (sid) with the seed that belongs to it; the run's ticket carries that number on, and only one run with it is ranked.
// The Daily Challenge and friend challenges have a seed of their own and need none.
const TOKEN=864e5,seedOf=async sid=>parseInt((await sha(secret+'seed'+sid)).slice(0,8),16);
async function token(now){const sid=hex(crypto.getRandomValues(new Uint8Array(16))),t=sid+'.'+now;return{t:t+'.'+await sign('seed'+t),seed:await seedOf(sid)}}
async function sidOf(v,now){const p=String(v||'').split('.');return p.length===3&&/^[a-f0-9]{32}$/.test(p[0])&&same(await sign('seed'+p[0]+'.'+p[1]),p[2])&&now-p[1]<=TOKEN?p[0]:null}
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
// Our own relays (tools/relay) pass the player's address on, with a key only they and this Worker know. Anybody else's word is ignored.
// A live connection cannot carry headers of its own everywhere, so there the same pair travels as a protocol: r.<key>.<address>
function ipOf(req,env){const h=req.headers,own=h.get('cf-connecting-ip')||'local',K=env.RELAY_KEY;if(!K||K.length<32)return own;let k=h.get('x-relay-key'),ip=h.get('x-relay-ip');
  if(!k){const r=(h.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()).find(s=>s.startsWith('r.'));if(r){k=r.split('.')[1];try{ip=atob(r.split('.')[2].replace(/-/g,'+').replace(/_/g,'/'))}catch(e){ip=''}}}
  return k&&same(k,K)&&/^[0-9a-f.:]{3,45}$/i.test(ip||'')?ip:own}
// One home has a whole block of the long addresses (IPv6) for itself, so those count by their first half.
export const netOf=ip=>{if(!ip.includes(':'))return ip;const v4=ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);if(v4)return v4[1];const[a,b]=ip.toLowerCase().split('::'),l=a?a.split(':'):[],r=b?b.split(':'):[];while(b!==undefined&&l.length+r.length<8)l.push('0');return[...l,...r].slice(0,4).map(x=>x.replace(/^0+(?=.)/,'')).join(':')+'::'};
// Addresses are only ever stored as a salted hash that changes daily.
const who=async(req,now)=>(await sha(secret+dayKey(now)+netOf(req.ip))).slice(0,24);
// A flood from one address is turned away before it costs anything. Counted in memory: looking (get), writing (dear) and rooms over plain requests (poll) for a minute each, and all but the rooms for a day.
// Measured: a page whose menus are clicked through without a pause asks 100 times a minute, quick restarts 75 times. Whole mobile networks share an address, so the lines stay well above that.
export const FLOOD={get:300,dear:240,poll:1800,day:8000};
export const BAD_RUNS=300; // refused runs from one address a day
const seen=new Map(),spent=new Map(),ROOM=2e4,keep1=(m,k,v)=>{if(!m.has(k)&&m.size>=ROOM)m.delete(m.keys().next().value);m.set(k,v)}; // full: the oldest goes
const count=(k,span,now)=>{const o=seen.get(k),n=o&&now>=o[0]&&now-o[0]<span?[o[0],o[1]+1]:[now,1];keep1(seen,k,n);return n[1]};
function flood(net,path,post,now){const poll=path==='/api/online/poll',k=poll?'poll':post?'dear':'get';return count(k+net,6e4,now)>FLOOD[k]||!poll&&count('day'+net,864e5,now)>FLOOD.day}
// Only the game's own addresses may talk to the server from a page.
export const okOrigin=(o,url)=>!o||o===url.origin||SITES.some(s=>s.url===o+'/')||url.hostname==='localhost'&&/^http:\/\/localhost(:\d+)?$/.test(o);
// A limit that is used up is remembered, so whoever goes on asking does not reach the database any more. Every key here lasts a day.
async function limit(db,k,max,now){const till=spent.get(k);if(till>now&&till-now<=864e5)return false;const r=await db.prepare('INSERT INTO rate(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').bind(k,now).first();if(r.n>=max)keep1(spent,k,now+864e5);return r.n<=max}
// How long somebody has played today can never be more than the time that has passed since their first run began. Runs that only fit side by side are ranked, but add nothing to the season, the league or the Rival Boss.
// One row a day keeps both the number of runs and their seconds (number * a million + seconds).
async function played(db,pid,time,ts,now){const s=Math.min(3e5,Math.ceil(time)),r=await db.prepare('INSERT INTO rate(k,n,at) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET n=n+excluded.n,at=MIN(at,excluded.at) RETURNING n,at').bind('r'+pid+dayKey(ts),1e6+s,ts).first();return{n:Math.floor(r.n/1e6),ok:r.n%1e6<=(now-r.at)/1e3+60}}
async function auth(db,a){if(a&&typeof a.s==='string'){const u=await userOf(db,a,Date.now());if(!u||!u.pid)return null;const p=await db.prepare('SELECT id,name,hash,banned FROM players WHERE id=?').bind(u.pid).first();return p&&!p.banned?p:null}if(!a||typeof a.id!=='string'||typeof a.key!=='string'||a.key.length>80)return null;const p=await db.prepare('SELECT id,name,hash,banned FROM players WHERE id=?').bind(a.id).first();return p&&!p.banned&&same(p.hash,await sha(a.key))?p:null}

const LONG=100;
// A run has to be possible: enough real time passed, and every wave earned no more than its own numbers allow.
export function plausible(r,mode,diff,elapsed){
  const f=['score','time','waves','wave','grazes','echo','phase','events','upgrades'];if(!r||f.some(k=>!Number.isFinite(r[k])||r[k]<0))return'Bad run data';
  if([r.waves,r.wave,r.upgrades,r.events,r.grazes,r.echo,r.phase].some(v=>!Number.isInteger(v)))return'Bad run data';
  // The wave being played is the one after the last finished one, except in Adventure, which can begin in a later world.
  const gap=r.wave-r.waves;if(gap<0||gap>(mode==='adventure'?21:1)||r.wave>2000)return'Waves do not add up';
  if(r.time>elapsed+10)return'Run is longer than the time since it started';
  if(r.grazes>r.time*9+20||r.phase>r.time*8+20||r.echo>r.grazes)return'Too many grazes for the time played';
  if(r.waves>r.time/8+2||mode==='rush'&&(r.time>80||r.waves>1)||mode==='bossrush'&&r.waves>5||mode==='rival'&&r.waves>1||mode==='adventure'&&r.wave>25)return'Too many waves for the time played';
  if(r.upgrades>r.waves*.75+9||r.events>r.time/7+2)return'Bad run data';
  const mul=FIXED[mode]?1:DIFF[diff],F=mul*3.4*Math.min(2.8,Math.pow(1.25,r.upgrades))*(r.curses>0?Math.min(6,Math.pow(2.2,Math.min(r.curses,r.upgrades,4))):1);
  const cap=(t,g,e,p,ev,wv,w)=>F*10*(10*t+600*Math.max(0,g-e)+4500*e+900*p)+mul*3.4*ev*42000+mul*3.4*wv*(2500+60*(w+1))*9+1500;
  if(r.score>cap(r.time,r.grazes,r.echo,r.phase,r.events,r.waves,r.wave))return'Score is too high for this run';
  const l=r.log;if(!Array.isArray(l)||l.length<Math.min(r.waves,300)||l.length>400)return'Bad run data';
  // A normal wave lasts at least 17 seconds, and only every fifth one is a boss that can end sooner.
  const first=r.wave-r.waves+(r.time&&r.wave>r.waves?0:1),waves=!['rush','bossrush','rival'].includes(mode);let i=0;
  let q=[0,0,0];for(const x of l){const wn=first+i++;if(!Array.isArray(x)||x.length!==3||x.some(v=>!Number.isFinite(v)))return'Bad run data';const dt=x[0]-q[0],ds=x[1]-q[1],dg=x[2]-q[2];if(dt<(mode==='rush'?50:waves&&wn%5?16.5:5)||ds<0||dg<0||dg>dt*9+15)return'Waves do not add up';if(ds>cap(dt,dg,dg,dt*3,3,1,r.wave))return'Score is too high for this run';q=x}
  const open=first+i; // a wave that is no boss is over after 25 seconds of play, or a little more while a challenge ends
  if(waves&&open%5&&r.time-q[0]>LONG)return'Waves do not add up';
  if(l.length&&(q[0]>r.time+1||q[1]>r.score+1||q[2]>r.grazes))return'Waves do not add up';
  return null;
}
const LIFE=30*36e5; // a day's free share of the server comes back at midnight UTC, and a score may wait for it
const day0=now=>'d'+dayKey(now);
async function champion(db,now){
  const p=day0(now),t=await db.prepare('SELECT b.pid,b.score,b.title,p.name FROM best b JOIN players p ON p.id=b.pid WHERE b.board=? AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at ASC LIMIT 1').bind(CHAMP,p).first();if(!t)return null;
  const m=await db.prepare('SELECT msg,hidden FROM champ WHERE day=? AND pid=?').bind(dayKey(now),t.pid).first();return{...t,wrote:!!m,message:m&&!m.hidden?m.msg:null,removed:!!(m&&m.hidden)};
}
// The rule of a day's Daily Challenge. It can only change while that day has not begun.
async function decree(db,day){
  const l=decreeChoices(day);if(!l.length)return null;const r=await db.prepare('SELECT d.rule,d.pid,p.name FROM decrees d LEFT JOIN players p ON p.id=d.pid AND p.banned=0 WHERE d.day=?').bind(day).first();
  return r&&l.includes(r.rule)?{day,rule:r.rule,by:r.name||'',chosen:true}:{day,rule:decreeDefault(day),by:'',chosen:false};
}
const pub=c=>c&&{name:c.name,score:c.score,title:c.title===titles.MAKER?'':c.title,message:c.message};
async function rankOf(db,board,period,pid){
  const me=await db.prepare('SELECT score,wave,title,at FROM best WHERE board=? AND period=? AND pid=?').bind(board,period,pid).first();if(!me)return null;
  return{...await rank(db,{from:'best b',where:'b.board=? AND b.period=?',v:'b.score',at:'b.at',pid:'b.pid'},[board,period],board+':'+period,me.score,me.at),...me};
}
const path0=u=>u.pathname;
// What somebody sends, never read further than this path allows.
const BIG=N0({'/api/account/save':4e5,'/api/move':9e5,'/api/ghost':5e4,'/api/submit':3e6,'/api/judge':4e5,'/api/duel':3e6,'/api/duel/run':3e6});
async function body(req,max){if(+req.headers.get('content-length')>max*3)return null;if(!req.body)return'';const rd=req.body.getReader(),d=new TextDecoder();let s='';for(;;){const{done,value}=await rd.read();if(done)break;s+=d.decode(value,{stream:true});if(s.length>max){await rd.cancel().catch(()=>{});return null}}return s+d.decode()}
const CHANGES=/^\/api\/(submit|name|forget|title|google|word|account\/(choose|delete))$/; // after these a kept list may be wrong
async function api(req,env,url){
  if(req.method==='OPTIONS')return new Response(null,{headers:H});
  if(path0(url)==='/api/ping')return out({echoskim:1,now:Date.now(),sites:SITES.map(s=>s.url),...(env.SIDE?{side:1}:{})}); // is this way open? Costs no database
  if(path0(url)==='/api/online/echo')return friends.echo(req,no);
  const now=Date.now(),path=url.pathname,sp=url.searchParams,net=netOf(req.ip);if(flood(net,path,req.method==='POST',now))return no('Too many requests. Wait a moment.',503); // 503: the page keeps the score and sends it later
  const db=env.DB;if(!db)return no('No database',503);await setup(db);if(!told&&!env.SIDE){await tell(db,env)}const online={db,env,now,out,no,sign,same,sha:s=>sha(secret+s),auth:a=>auth(db,a),limit:async(k,n)=>limit(db,k+await who(req,now),n,now),ip:async()=>(await who(req,now)).slice(0,12)};
  if(req.method==='GET'){const held=async(k,ms,f)=>{let h=kept.get(k);if(env.NOCACHE||!h||now-h.at>ms||now<h.at){h={at:now,rows:await f()};if(kept.size>200)kept.clear();kept.set(k,h)}return h.rows}; // the same list for everybody, read once in a while
    if(path==='/api/home'){const c=await champion(db,now);const f=(await db.prepare('SELECT p.name FROM fates f JOIN players p ON p.id=f.pid WHERE f.at>? AND p.banned=0 ORDER BY f.at DESC LIMIT 3').bind(now-864e5).all()).results.map(x=>x.name);const mine=!!(c&&sp.get('id')===c.pid),dy=await decree(db,dayKey(now)),x=mine&&c.wrote?await decree(db,dayKey(now+864e5)):null;return out({now,...(count('tok'+net,864e5,now)>400?{}:{token:await token(now)}),champion:pub(c),mine,maker:await titles.maker(db,env),fates:f,decree:dy&&{day:dy.day,rule:dy.rule,by:dy.by},...(x?{next:{options:decreeChoices(x.day),pick:x.chosen?x.rule:''}}:{})})}
    if(path==='/api/top'){
      const m=sp.get('mode'),d=FIXED[m]||sp.get('diff'),pr={__proto__:null,day:day0(now),week:weekKey(now),all:'all'}[sp.get('period')||'day'];if(!MODES[m]||!DIFF[d]||!pr)return no('Unknown board');const b=m+':'+d,few=sp.get('n')==='10'; // the ten best for the main menu
      const ck=b+'|'+pr+'|'+(few?10:100),me0=sp.get('id')||'';let hit=kept.get(ck);const wc=titles.COLS('b.title');if(env.NOCACHE||!hit||now-hit.at>2e4||now<hit.at){const r=await db.prepare('SELECT p.name,b.score,b.wave,'+wc+',b.pid AS pid FROM best b JOIN players p ON p.id=b.pid'+titles.JOIN+'WHERE b.board=? AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at ASC LIMIT ?').bind(b,pr,few?10:100).all();await titles.shown(db,env,r.results);hit={at:now,rows:r.results};if(kept.size>200)kept.clear();kept.set(ck,hit)}
      const rows=hit.rows.map(({pid,...x})=>({...x,me:pid===me0?1:0}));
      let me=null,above=[];if(sp.get('id')){me=await rankOf(db,b,pr,sp.get('id'));if(me&&me.rank>100&&!few)above=(await db.prepare('SELECT p.name,b.score,b.wave,'+wc+' FROM best b JOIN players p ON p.id=b.pid'+titles.JOIN+'WHERE b.board=? AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at ASC LIMIT 3 OFFSET ?').bind(b,pr,me.rank-4).all()).results}
      await titles.shown(db,env,above);if(me)me.title=await titles.worn(db,env,sp.get('id'));return out({rows,me,above});
    }
    if(path.startsWith('/api/online/'))return friends.online(path,sp,req,online);
    if(path==='/api/bond')return pairs.top(sp,{db,now,out});
    if(path==='/api/season')return season.get(sp,{db,env,now,out});
    if(path==='/api/rival')return out(await rival.state(db,now,sp.get('id')||''));
    if(path==='/api/monuments')return out(await rival.monuments(db,now,(sp.get('id')||'').slice(0,60),held));
    return await social.get(path,sp,{db,env,now,out,no,sha,held})||no('Not found',404);
  }
  if(req.method!=='POST')return no('Not found',404);
  const text=await body(req,BIG[path]||16000);if(text===null)return no('Too large',413);let b;try{b=JSON.parse(text)}catch(e){return no('Bad JSON')}if(!b||typeof b!=='object')return no('Bad JSON');
  if(path==='/api/online/poll')return friends.poll(b,req,online);
  if(path==='/api/online/here')return friends.here(b,online);
  // Progress on its way from one of our addresses to another. The page locks it with a key that never comes here; it can be fetched once, within ten minutes.
  if(path==='/api/move'){
    if(!/^[a-f0-9]{32}$/.test(b.id||'')||typeof b.data!=='string'||!/^[\w-]{20,}$/.test(b.data))return no('Bad request');if(!await limit(db,'m'+await who(req,now),60,now))return no('Too many tries. Come back tomorrow.',429);
    await db.batch([db.prepare('DELETE FROM moves WHERE at<?').bind(now-6e5),db.prepare('INSERT OR IGNORE INTO moves(id,data,at) VALUES(?,?,?)').bind(await sha(secret+'move'+b.id),b.data,now)]);return out({ok:true})}
  if(path==='/api/move/take'){if(!/^[a-f0-9]{32}$/.test(b.id||''))return no('Bad request');const r=await db.prepare('DELETE FROM moves WHERE id=? RETURNING data,at').bind(await sha(secret+'move'+b.id)).first();return r&&now-r.at<6e5?out({data:r.data}):no('This link was already used.',410)}
  if(path==='/api/nonce'||path==='/api/google'||path.startsWith('/api/account/')){
    if(path==='/api/google'&&!await limit(db,'g'+await who(req,now),200,now))return no('Too many tries. Come back tomorrow.',429);
    if(path==='/api/account/save'&&count('save'+String(b.auth&&b.auth.s).slice(0,64),864e5,now)>1500)return no('Too many tries. Come back tomorrow.',429);
    return account(path,b,{db,env,now,no,out,auth:a=>auth(db,a),sign,same,take:async id=>(await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(id,now).run()).meta.changes});
  }
  if(path==='/api/forget'){const p=b.auth&&b.auth.key?await auth(db,b.auth):null;if(!p)return no('This device no longer owns that nickname',403);await db.batch([db.prepare('UPDATE users SET pid=NULL WHERE pid=?').bind(p.id),...wipe(db,p.id)]);return out({ok:true})}
  if(path==='/api/name'){
    const nm=checkName(b.name);if(!nm.ok)return no(nm.why);const key=nameKey(nm.name);if(!await limit(db,'n'+await who(req,now),80,now))return no('Too many tries. Come back tomorrow.',429);
    const u=b.auth&&b.auth.s?await userOf(db,b.auth,now):null;if(b.auth&&b.auth.s&&!u)return no('Please sign in again.',401);
    if(b.auth&&!(u&&!u.pid)){const p=await auth(db,b.auth);if(!p)return no('This device no longer owns that nickname',403);
      const r=await db.prepare('UPDATE OR IGNORE players SET name=?,key=? WHERE id=?').bind(nm.name,key,p.id).run();return r.meta.changes?out({name:nm.name,id:p.id}):no('That nickname is taken.',409)}
    const id=crypto.randomUUID(),k=/^[a-f0-9]{48}$/.test(b.key||'')?b.key:hex(crypto.getRandomValues(new Uint8Array(24)));const r=await db.prepare('INSERT OR IGNORE INTO players(id,key,name,hash,at) VALUES(?,?,?,?,?)').bind(id,key,nm.name,await sha(k),now).run();
    if(r.meta.changes&&u)await db.prepare('UPDATE users SET pid=? WHERE uid=?').bind(id,u.uid).run();
    // The answer to the first try got lost on the way: the same device asks again with the same key and gets the same nickname.
    if(!r.meta.changes&&b.key===k&&!u){const p=await db.prepare('SELECT id,name,hash FROM players WHERE key=? AND banned=0').bind(key).first();if(p&&same(p.hash,await sha(k)))return out({name:p.name,auth:{id:p.id,key:k}})}
    return r.meta.changes?out({name:nm.name,auth:u?{id,s:b.auth.s}:{id,key:k}}):no('That nickname is taken.',409);
  }
  if(path==='/api/start'){const d=FIXED[b.mode]||b.diff;if(!MODES[b.mode]||!DIFF[d])return no('Unknown mode');if(!await limit(db,'y'+await who(req,now),1500,now))return no('Too many tries. Come back tomorrow.',429);
    // Without a token the ticket ends in n: good for the Daily Challenge, whose seed is the day's, and for friend challenges, but not for the other rankings.
    const sid=b.s?await sidOf(b.s,now):null,next=await token(now);if(b.s&&!sid)return out({ticket:null,token:next});const id=sid||crypto.randomUUID()+'n',t=[id,now,b.mode,d].join('.'),f=await scene(db,env,b.p,now)?{doom:await soon(id)}:await fateOf(id,b.mode);return out({ticket:t+'.'+await sign(t),token:next,...(f?{fate:f}:{})})}
  const ticket=async v=>{const p=String(v||'').split('.');if(p.length!==5||!same(await sign(p.slice(0,4).join('.')),p[4]))return{error:'Bad ticket'};if(now-p[1]>LIFE)return{error:'Ticket expired'};return{id:p[0],at:+p[1],mode:p[2],diff:p[3]}},take=async id=>(await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(id,now).run()).meta.changes;
  // What the server itself knows about a run that began with this ticket, for the judge. more: a friend challenge brings its own seed and rules. made: the run somebody makes a challenge of, which has to be the one the ticket belongs to.
  const verdict=async(b,t,more,pid,made)=>{const day=dayKey(t.at),w={fate:await fateOf(t.id,t.mode)};
    if(more)Object.assign(w,more);else if(t.mode==='daily'){const x=await decree(db,day);w.seed=hash('echoskim'+day);w.mods=x?[x.rule]:[];w.way=!made}else if(t.mode==='event')w.mods=WEEKLY[weekNo(t.at)%8].mods;
    else if(t.mode==='rival'&&b.tape){const q=await rival.rivalOf(db,t.at),p=b.tape.rival||{};if(p.kind!==q.kind||p.rage!==q.rage||p.max!==q.max||!(p.hp<=q.max)||!(p.hp>=q.hp-1))return{why:BAD,status:422};w.rival={kind:p.kind,rage:p.rage,max:p.max,hp:p.hp}}
    w.marks=!more&&!made;if(!more&&t.mode!=='daily'){if(t.id.length===32)w.seed=await seedOf(t.id);else if(t.id.endsWith('n'))w.old=1} // a plain id is from before the seeds came from here; those tickets run out by themselves after thirty hours
    if(made){const m=JSON.stringify(made.mods);if(w.seed!==undefined&&w.seed!==made.seed||m!==JSON.stringify(w.mods||[])&&!(t.mode==='daily'&&m==='[]'))return{why:BAD,status:422};Object.assign(w,made)}
    if(!w.fate&&b.tape&&b.run.fate==='death'&&await scene(db,env,pid,now))w.fate={doom:await soon(t.id)};
    let v;try{v=await judge(env,b,t,w,(now-t.at)/1e3)}catch(e){console.error('judge',e&&e.message);return{why:'The server could not check this run right now. It stays on this device and is sent again later.',status:503}}
    if(v.why)await limit(db,'no:'+v.kind+dayKey(now),1e9,now);return v};
  // The live check after publishing: plays one tape and says what came out. Nothing is kept, and a few a day are enough.
  if(path==='/api/judge'){if(!MODES[b.mode]||!DIFF[b.diff]||!Number.isInteger(b.seed)||typeof b.d!=='string'||b.d.length>3e5)return no('Bad request');if(!await limit(db,'j'+await who(req,now),12,now))return no('Too many tries. Come back tomorrow.',429);const r=await ask(env,b.d.length+'',{mode:b.mode,diff:b.diff,seed:b.seed>>>0,d:b.d});return out({sim:SIM,score:r.run?r.run.score:null,time:r.run?r.run.time:null})}
  if(path==='/api/submit'){
    // Playing a run again is the dearest thing there is. Whoever sends one bad run after the other waits until tomorrow; the page keeps its scores until then.
    const B=seen.get('bad'+net);if(B&&now-B[0]<864e5&&B[1]>=BAD_RUNS)return no('Too many requests. Wait a moment.',503);
    const tk=await ticket(b.ticket);if(tk.error)return no(tk.error,403);const{id,at:ts,mode:m,diff:d}=tk;if(m!==b.mode||d!==(FIXED[m]||b.diff))return no('Ticket is for another mode',403);
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);const why=plausible(b.run,m,d,(now-ts)/1000);if(why)return no(why,422);
    let seed=null,way=null,signs=null,more=null,world=0,again=true;if(!await db.prepare('SELECT 1 AS x FROM used WHERE id=?').bind(id).first()){ // a run that was already counted needs no second look, and its seconds are not added a second time
      again=false;      const n=await db.prepare('SELECT n FROM rate WHERE k=?').bind('r'+pl.id+dayKey(+ts)).first();if(n&&n.n>6e8)return no('Too many tries. Come back tomorrow.',429);
      const v=await verdict(b,tk,null,pl.id);if(v.why){if(v.status!==503)count('bad'+net,864e5,now);await played(db,pl.id,0,+ts,now);return no(v.why,v.status)}b.run=v.run;way=v.path;signs=v.marks;more=v.x;world=v.world;if(way&&await tracks.copied(db,dayKey(+ts),id,way)){count('bad'+net,864e5,now);await played(db,pl.id,0,+ts,now);return no('This run was already submitted',409)}if(m==='daily'&&b.tape)seed='sd'+dayKey(+ts)+(await sha(JSON.stringify(v.run))).slice(0,24);if(v.seed!==undefined&&m!=='daily'&&id.length===36)seed='s'+m+v.seed}
    if(b.run&&b.run.fate==='death'&&(await db.prepare("DELETE FROM meta WHERE k='scene1' AND v LIKE ?||'|%'").bind(pl.id).run()).meta.changes)await titles.prove(db,pl.id,now).run();if(b.run&&b.run.fate==='death'&&await owner(db,env,pl.id))await db.prepare("DELETE FROM meta WHERE k='scene'").run();const pace=await played(db,pl.id,again?0:b.run.time,+ts,now);if(pace.n>600)return no('Too many tries. Come back tomorrow.',429);
    if(m==='daily'){const x=await decree(db,dayKey(+ts));if(x&&b.run.rule!==x.rule)return no('This run was played without the rule of the day, so it stays on this device. Reload the page for the next one.',412)}
    // One play, one place. Seeds from before they came from here cannot come back with a new ticket (kept for three weeks).
    const put=db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)'),[first,own]=await db.batch([put.bind(id,now),...(seed?[put.bind(seed,now+20*864e5)]:[])]);if(first.meta.changes&&own&&!own.meta.changes)return no('This run was already submitted',409);if(!first.meta.changes){const l=[];for(const q of[day0(+ts),weekKey(+ts),'all'])l.push(((await rankOf(db,m+':'+d,q,pl.id))||{}).rank);return out({error:'This run was already submitted',done:{day:l[0],week:l[1],all:l[2]}},409)}
    // A run that began before the rankings were reset belongs to the old ones. It still counts for the league.
    const rs=await db.prepare("SELECT v FROM meta WHERE k='reset1'").first();if(rs&&+ts<+rs.v){await social.leagueRun(db,pl.id,Math.floor(b.run.score),now,+ts);return no('The rankings started over while you were playing. Your next run counts.',410)}
    // Runs count for the day they started, with a short grace period around midnight.
    const bd=m+':'+d,s=Math.floor(b.run.score),w=Math.floor(b.run.wave),t0=titles.valid(b.title),ti=await awards.mayWear(db,env,pl.id,t0)?t0:'',P=[day0(+ts),weekKey(+ts),'all'];
    await db.batch([...P.map(q=>db.prepare('INSERT INTO best(board,period,pid,score,wave,title,at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(board,period,pid) DO UPDATE SET score=excluded.score,wave=excluded.wave,title=excluded.title,at=excluded.at WHERE excluded.score>best.score').bind(bd,q,pl.id,s,w,ti,now)),titles.first(db,pl.id,ti,now)]);
    // Tidying up looks at whole tables, so it only happens now and then.
    if(crypto.getRandomValues(new Uint8Array(1))[0]<2)await db.batch([db.prepare('DELETE FROM used WHERE at<?').bind(now-LIFE-TOKEN-36e5),db.prepare('DELETE FROM rate WHERE at<?').bind(now-2*864e5),db.prepare("DELETE FROM best WHERE period LIKE 'd%' AND at<?").bind(now-10*864e5),db.prepare("DELETE FROM best WHERE period LIKE 'w%' AND at<?").bind(now-60*864e5),db.prepare('DELETE FROM reports WHERE day<?').bind(dayKey(now-10*864e5)),db.prepare('DELETE FROM marks WHERE day<?').bind(dayKey(now-marks.KEEP*864e5)),tracks.tidy(db,dayKey(now-3*864e5))]);
    if(b.run.fate==='death'){const f=await fateOf(id,m);if(f&&f.doom&&b.run.time>=f.doom-1)await db.prepare('INSERT INTO fates(pid,at) VALUES(?,?) ON CONFLICT(pid) DO UPDATE SET at=excluded.at').bind(pl.id,now).run()}
    if(pace.ok){await social.leagueRun(db,pl.id,s,now,+ts);await season.add(db,pl.id,b.run,now,+ts)}
    const r=[];for(const q of P)r.push(await rankOf(db,bd,q,pl.id));let champ=false;if(bd===CHAMP){const c=await champion(db,now);champ=!!c&&c.pid===pl.id}
    const rv=m==='rival'&&pace.ok?await rival.strike(db,b.run,pl.id,now,+ts):null;
    // The ghost of the day is the path the server itself saw, never one the page sends.
    const ghost=m==='daily'&&way&&r[0]&&r[0].rank===1&&r[0].score===s&&day0(now)===day0(+ts);
    if(signs)await marks.note(db,pl.id,signs,dayKey(+ts)).catch(e=>console.error('marks',e&&e.message)); // only a note; the answer is the same with and without it
    // The run is ranked already, so trouble with the awards never takes that back; it is tried once more.
    const note=()=>awards.run(db,pl.id,b.run,more,{mode:m,diff:d,world,at:+ts,champ,rival:rv},season.worth(b.run),now),aw=pace.ok?await note().catch(note).catch(e=>{console.error('awards',e&&e.message);return null}):null;
    if(ghost)await social.putGhost(db,pl.id,s,way,now);
    const next=await nextUp(db,bd,P,r,s).catch(()=>null);return out({...(aw?{aw}:{}),...(next?{next}:{}),...(ghost?{ghost:true}:{}),...(rv?{rival:rv}:{}),day:r[0]&&r[0].rank,week:r[1]&&r[1].rank,all:r[2]&&r[2].rank,champion:champ});
  }
  if(path==='/api/message'){
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);const c=await champion(db,now);if(!c||c.pid!==pl.id)return no('Someone has beaten your score. Take the top spot back to write.',403);
    if(c.removed)return no('Your message for today was removed.',403);const m=checkMessage(b.message);if(!m.ok)return no(m.why);
    const r=await db.prepare('INSERT INTO champ(day,pid,msg,at) VALUES(?,?,?,?) ON CONFLICT(day,pid) DO UPDATE SET msg=excluded.msg,at=excluded.at,edits=edits+1 WHERE edits<5 AND hidden=0').bind(dayKey(now),pl.id,m.message,now).run();
    if(!r.meta.changes)return no('You have changed your message 5 times today. That is the limit.',429);await db.prepare('DELETE FROM reports WHERE day=? AND pid=?').bind(dayKey(now),pl.id).run();return out({message:m.message});
  }
  // The title a player puts on. It shows everywhere at once; the answer says what others really see.
  if(path==='/api/title'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'t'+pl.id+dayKey(now),200,now))return no('Too many tries. Come back tomorrow.',429);const ti=titles.valid(b.title);await titles.wear(db,pl.id,await awards.mayWear(db,env,pl.id,ti)?ti:'',now).run();return out({title:await titles.worn(db,env,pl.id)})}
  if(path==='/api/word'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'w'+pl.id+dayKey(now),20,now))return no('Too many tries. Come back tomorrow.',429);const e=await rival.say(db,now,pl.id,b.week,b.words);return e?no(e,403):out({ok:true})}
  if(path==='/api/decree'){
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);const c=await champion(db,now),day=dayKey(now+864e5);if(!c||c.pid!==pl.id)return no('Someone has beaten your score. Take the top spot back to choose.',403);if(!c.wrote)return no('Write your message first. Then you choose the rule.',403);
    if(!decreeChoices(day).includes(b.rule))return no('Bad request');if(!await limit(db,'c'+pl.id+dayKey(now),20,now))return no('Too many tries. Come back tomorrow.',429);
    await db.batch([db.prepare('INSERT INTO decrees(day,rule,pid,at) VALUES(?,?,?,?) ON CONFLICT(day) DO UPDATE SET rule=excluded.rule,pid=excluded.pid,at=excluded.at').bind(day,b.rule,pl.id,now),db.prepare('DELETE FROM decrees WHERE day<?').bind(dayKey(now-30*864e5))]);return out({ok:true});
  }
  if(path==='/api/friends'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'q'+pl.id+dayKey(now),600,now))return no('Too many tries. Come back tomorrow.',429);return friends.post(b,pl,{db,env,now,out,no,sha:s=>sha(secret+s),limit:(k,n)=>limit(db,k+pl.id+dayKey(now),n,now)})}
  if(path==='/api/season/round')return season.round(b,{db,env,now,out,no,auth:a=>auth(db,a),limit:(k,n)=>limit(db,k+dayKey(now),n,now)});
  if(path==='/api/awards'||path==='/api/reward')return awards.post(path,b,{db,now,out,no,auth:a=>auth(db,a),limit:(k,n)=>limit(db,k,n,now)});
  if(path==='/api/report'){
    const c=await champion(db,now);if(!c||!c.message||c.message!==b.message)return out({ok:true});
    if(!(await db.prepare('INSERT OR IGNORE INTO reports(day,pid,who) VALUES(?,?,?)').bind(dayKey(now),c.pid,await who(req,now)).run()).meta.changes)return out({ok:true}); // said already
    const n=await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE day=? AND pid=?').bind(dayKey(now),c.pid).first();if(n.n>=HIDE_AT)await db.prepare('UPDATE champ SET hidden=1 WHERE day=? AND pid=?').bind(dayKey(now),c.pid).run();return out({ok:true});
  }
  const me=await who(req,now),more=await social.post(path,b,{verdict,db,now,out,no,sha,auth:a=>auth(db,a),limit:(k,n)=>limit(db,k,n,now),me,ticket,plausible,take});if(more)return more;
  return no('Not found',404);
}
// What the database says when a day's free share is used up, or when too many ask at once.
const FULL=/limit|exceeded|quota|overloaded|too many/i;
export default{async fetch(req,env){const url=new URL(req.url);if(url.pathname.startsWith('/api/')){
  const o=req.headers.get('origin');let r;if(!okOrigin(o,url))return no('Not allowed',403);
  try{const q=req;Object.defineProperty(q,'ip',{value:ipOf(req,env)});r=await api(q,env,url);if(r.status===200&&req.method==='POST'&&CHANGES.test(url.pathname))kept.clear()}catch(e){console.error(e&&e.message);r=FULL.test(e&&e.message||'')?no('The server is full right now. You can keep playing; scores are kept on this device and sent later.',503):e instanceof TypeError&&/primitive value/.test(e.message)?no('Bad request'):no('Server error',500)}
  if(o&&o!==url.origin&&r.status!==101){r=new Response(r.body,r);r.headers.set('access-control-allow-origin',o);r.headers.set('vary','origin')}return r}return env.ASSETS.fetch(req)}};
