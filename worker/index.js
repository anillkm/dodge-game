// Cloudflare Worker: serves the site and keeps the worldwide rankings and the champion message in D1.
import {checkName,checkMessage,nameKey} from '../public/js/names.js';
import {dayKey,weekKey,lot,decreeChoices,decreeDefault} from '../public/js/period.js';
import {account,tables as T1,userOf,wipe} from './account.js';
import * as social from './social.js';
import * as rival from './rival.js';
import * as friends from './friends.js';
import * as titles from './titles.js';
import * as season from './season.js';
import {SITES} from '../public/js/config.js';
const N0=o=>Object.assign(Object.create(null),o); // no inherited names, so odd input is simply unknown
const MODES=N0({adventure:1,endless:1,rush:1,bossrush:1,daily:1,event:1,rival:1}),DIFF=N0({calm:.6,standard:1,sharp:1.5,brutal:2.2,hairline:3.2}),FIXED=N0({daily:'standard',event:'standard',rival:'standard'});
const CHAMP='endless:hairline',HIDE_AT=5;
const H={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H}),no=(e,s=400)=>out({error:e},s);
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
let secret=null;
async function setup(db){
  if(secret)return;const q=s=>db.prepare(s);
  await db.batch([
    q('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,key TEXT NOT NULL UNIQUE,name TEXT NOT NULL,hash TEXT NOT NULL,at INTEGER NOT NULL,banned INTEGER NOT NULL DEFAULT 0)'),
    q('CREATE TABLE IF NOT EXISTS best(board TEXT NOT NULL,period TEXT NOT NULL,pid TEXT NOT NULL,score INTEGER NOT NULL,wave INTEGER NOT NULL,title TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(board,period,pid)) WITHOUT ROWID'),
    q('CREATE INDEX IF NOT EXISTS best_top ON best(board,period,score DESC,at)'),
    q('CREATE INDEX IF NOT EXISTS best_pid ON best(pid)'),
    q('CREATE TABLE IF NOT EXISTS used(id TEXT PRIMARY KEY,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS champ(day TEXT NOT NULL,pid TEXT NOT NULL,msg TEXT NOT NULL,edits INTEGER NOT NULL DEFAULT 1,hidden INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL,PRIMARY KEY(day,pid))'),
    q('CREATE TABLE IF NOT EXISTS reports(day TEXT NOT NULL,pid TEXT NOT NULL,who TEXT NOT NULL,PRIMARY KEY(day,pid,who))'),
    q('CREATE TABLE IF NOT EXISTS rate(k TEXT PRIMARY KEY,n INTEGER NOT NULL,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS lg(week INTEGER NOT NULL,pid TEXT NOT NULL,tier INTEGER NOT NULL,grp INTEGER NOT NULL,pts INTEGER NOT NULL DEFAULT 0,runs TEXT NOT NULL DEFAULT \'[]\',at INTEGER NOT NULL,PRIMARY KEY(week,pid)) WITHOUT ROWID'),
    q('CREATE INDEX IF NOT EXISTS lg_grp ON lg(week,tier,grp,pts DESC)'),
    q('CREATE INDEX IF NOT EXISTS lg_pid ON lg(pid,week DESC)'),
    q('CREATE TABLE IF NOT EXISTS ghosts(day TEXT PRIMARY KEY,pid TEXT NOT NULL,score INTEGER NOT NULL,path TEXT NOT NULL,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS duels(id TEXT PRIMARY KEY,seed INTEGER NOT NULL,mode TEXT NOT NULL,diff TEXT NOT NULL,world INTEGER NOT NULL,mods TEXT NOT NULL,pid TEXT NOT NULL,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS duel_runs(duel TEXT NOT NULL,pid TEXT NOT NULL,name TEXT NOT NULL,score INTEGER NOT NULL,wave INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(duel,pid))'),
    q('CREATE TABLE IF NOT EXISTS ends(week INTEGER NOT NULL,mode TEXT NOT NULL,diff TEXT NOT NULL,world TEXT NOT NULL,wave INTEGER NOT NULL,cause TEXT NOT NULL,n INTEGER NOT NULL,secs INTEGER NOT NULL,PRIMARY KEY(week,mode,diff,world,wave,cause)) WITHOUT ROWID'),
    // What the ranking reset of December 2026 took out, kept private. Nothing reads it.
    q('CREATE TABLE IF NOT EXISTS old_best(board TEXT,period TEXT,pid TEXT,score INTEGER,wave INTEGER,title TEXT,at INTEGER)'),
    q('CREATE TABLE IF NOT EXISTS old_champ(day TEXT,pid TEXT,msg TEXT,edits INTEGER,hidden INTEGER,at INTEGER)'),
    q('CREATE TABLE IF NOT EXISTS old_ghosts(day TEXT,pid TEXT,score INTEGER,path TEXT,at INTEGER)'),
    q('CREATE TABLE IF NOT EXISTS decrees(day TEXT PRIMARY KEY,rule TEXT NOT NULL,pid TEXT NOT NULL,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS moves(id TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL)'),
    q('CREATE TABLE IF NOT EXISTS fates(pid TEXT PRIMARY KEY,at INTEGER NOT NULL)'),
    ...rival.tables.map(t=>q(t)),
    ...friends.tables.map(t=>q(t)),
    ...titles.tables.map(t=>q(t)),...season.tables.map(t=>q(t)),
    ...T1.map(t=>q(t)),
    q('INSERT OR IGNORE INTO meta(k,v) VALUES(?,?)').bind('secret',crypto.randomUUID()+crypto.randomUUID()),
  ]);
  secret=(await q('SELECT v FROM meta WHERE k=?').bind('secret').first()).v;
}
// 1 run in 1,000 meets Absolute Death, 1 in 1,000 Absolute Life. Drawn from the ticket's own number, so it can be checked when the run comes back.
async function fateOf(id,m){const h=await sha(secret+'fate'+id);return lot(parseInt(h.slice(0,8),16),parseInt(h.slice(8,14),16),m)}
// A single look at Absolute Death for the owner's own account, switched on by hand (moderate.yml, owner-scene). It ends once seen,
// is never announced on the menu, and nobody else's chances change. scene1 is the same for one other player, chosen by hand (fate-once): 'pid|until'.
const owner=async(db,env,pid)=>!!(env.OWNER_UID&&typeof pid==='string'&&pid&&await db.prepare('SELECT 1 AS x FROM users WHERE uid=? AND pid=?').bind(env.OWNER_UID,pid).first());
async function scene(db,env,pid,now){if(!pid||typeof pid!=='string')return null;const o=await db.prepare("SELECT v FROM meta WHERE k='scene1'").first();if(o){const[w,u]=o.v.split('|');if(w===pid&&+u>now)return{doom:10+Math.random()*10}}if(!env.OWNER_UID)return null;const m=await db.prepare("SELECT v FROM meta WHERE k='scene'").first();return m&&+m.v>now&&await owner(db,env,pid)?{doom:10+Math.random()*10}:null}
async function sign(t){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(t)))}
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
// Our own relays (tools/relay) pass the player's address on, with a key only they and this Worker know. Anybody else's word is ignored.
// A live connection cannot carry headers of its own everywhere, so there the same pair travels as a protocol: r.<key>.<address>
function ipOf(req,env){const h=req.headers,own=h.get('cf-connecting-ip')||'local',K=env.RELAY_KEY;if(!K||K.length<32)return own;let k=h.get('x-relay-key'),ip=h.get('x-relay-ip');
  if(!k){const r=(h.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()).find(s=>s.startsWith('r.'));if(r){k=r.split('.')[1];try{ip=atob(r.split('.')[2].replace(/-/g,'+').replace(/_/g,'/'))}catch(e){ip=''}}}
  return k&&same(k,K)&&/^[0-9a-f.:]{3,45}$/i.test(ip||'')?ip:own}
// Addresses are only ever stored as a salted hash that changes daily.
const who=async(req,now)=>(await sha(secret+dayKey(now)+req.ip)).slice(0,24);
// Only the game's own addresses may talk to the server from a page.
export const okOrigin=(o,url)=>!o||o===url.origin||SITES.some(s=>s.url===o+'/')||url.hostname==='localhost'&&/^http:\/\/localhost(:\d+)?$/.test(o);
async function limit(db,k,max,now){const r=await db.prepare('INSERT INTO rate(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').bind(k,now).first();return r.n<=max}
async function auth(db,a){if(a&&typeof a.s==='string'){const u=await userOf(db,a,Date.now());if(!u||!u.pid)return null;const p=await db.prepare('SELECT id,name,hash,banned FROM players WHERE id=?').bind(u.pid).first();return p&&!p.banned?p:null}if(!a||typeof a.id!=='string'||typeof a.key!=='string'||a.key.length>80)return null;const p=await db.prepare('SELECT id,name,hash,banned FROM players WHERE id=?').bind(a.id).first();return p&&!p.banned&&same(p.hash,await sha(a.key))?p:null}

// A run has to be possible: enough real time passed, and every wave earned no more than its own numbers allow.
export function plausible(r,mode,diff,elapsed){
  const f=['score','time','waves','wave','grazes','echo','phase','events','upgrades'];if(!r||f.some(k=>!Number.isFinite(r[k])||r[k]<0))return'Bad run data';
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
  if(l.length&&(q[0]>r.time+1||q[1]>r.score+1||q[2]>r.grazes))return'Waves do not add up';
  return null;
}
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
  const n=await db.prepare('SELECT COUNT(*) AS n FROM best b JOIN players p ON p.id=b.pid WHERE b.board=? AND b.period=? AND p.banned=0 AND (b.score>? OR (b.score=? AND b.at<?))').bind(board,period,me.score,me.score,me.at).first();return{rank:n.n+1,...me};
}
const path0=u=>u.pathname;
async function api(req,env,url){
  if(req.method==='OPTIONS')return new Response(null,{headers:H});
  if(path0(url)==='/api/ping')return out({echoskim:1,now:Date.now(),sites:SITES.map(s=>s.url)}); // is this way open? Costs no database
  if(path0(url)==='/api/online/echo')return friends.echo(req,no);
  const db=env.DB;if(!db)return no('No database',503);await setup(db);const now=Date.now(),path=url.pathname,sp=url.searchParams;const online={db,env,now,out,no,sign,same,sha:s=>sha(secret+s),auth:a=>auth(db,a),limit:async(k,n)=>limit(db,k+await who(req,now),n,now),ip:async()=>(await who(req,now)).slice(0,12)};
  if(req.method==='GET'){
    if(path==='/api/home'){const c=await champion(db,now);const f=(await db.prepare('SELECT p.name FROM fates f JOIN players p ON p.id=f.pid WHERE f.at>? AND p.banned=0 ORDER BY f.at DESC LIMIT 3').bind(now-864e5).all()).results.map(x=>x.name);const mine=!!(c&&sp.get('id')===c.pid),dy=await decree(db,dayKey(now)),x=mine&&c.wrote?await decree(db,dayKey(now+864e5)):null;return out({now,champion:pub(c),mine,maker:await titles.maker(db,env),fates:f,decree:dy&&{day:dy.day,rule:dy.rule,by:dy.by},...(x?{next:{options:decreeChoices(x.day),pick:x.chosen?x.rule:''}}:{})})}
    if(path==='/api/top'){
      const m=sp.get('mode'),d=FIXED[m]||sp.get('diff'),pr={__proto__:null,day:day0(now),week:weekKey(now),all:'all'}[sp.get('period')||'day'];if(!MODES[m]||!DIFF[d]||!pr)return no('Unknown board');const b=m+':'+d,few=sp.get('n')==='10'; // the ten best for the main menu
      const wc=titles.COLS('b.title'),r=await db.prepare('SELECT p.name,b.score,b.wave,'+wc+',b.pid=? AS me FROM best b JOIN players p ON p.id=b.pid'+titles.JOIN+'WHERE b.board=? AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at ASC LIMIT ?').bind(sp.get('id')||'',b,pr,few?10:100).all();
      let me=null,above=[];if(sp.get('id')){me=await rankOf(db,b,pr,sp.get('id'));if(me&&me.rank>100&&!few)above=(await db.prepare('SELECT p.name,b.score,b.wave,'+wc+' FROM best b JOIN players p ON p.id=b.pid'+titles.JOIN+'WHERE b.board=? AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at ASC LIMIT 3 OFFSET ?').bind(b,pr,me.rank-4).all()).results}
      await titles.shown(db,env,r.results);await titles.shown(db,env,above);if(me)me.title=await titles.worn(db,env,sp.get('id'));return out({rows:r.results,me,above});
    }
    if(path.startsWith('/api/online/'))return friends.online(path,sp,req,online);
    if(path==='/api/season')return season.get(sp,{db,env,now,out});
    if(path==='/api/rival')return out(await rival.state(db,now,sp.get('id')||''));
    if(path==='/api/monuments')return out(await rival.monuments(db,now,sp.get('id')||''));
    return await social.get(path,sp,{db,env,now,out,no,sha})||no('Not found',404);
  }
  if(req.method!=='POST')return no('Not found',404);
  const text=await req.text();if(text.length>({'/api/account/save':4e5,'/api/move':9e5,'/api/ghost':5e4}[path]||16000))return no('Too large',413);let b;try{b=JSON.parse(text)}catch(e){return no('Bad JSON')}if(!b||typeof b!=='object')return no('Bad JSON');
  if(path==='/api/online/poll')return friends.poll(b,req,online);
  if(path==='/api/online/here')return friends.here(b,online);
  // Progress on its way from one of our addresses to another. The page locks it with a key that never comes here; it can be fetched once, within ten minutes.
  if(path==='/api/move'){
    if(!/^[a-f0-9]{32}$/.test(b.id||'')||typeof b.data!=='string'||!/^[\w-]{20,}$/.test(b.data))return no('Bad request');if(!await limit(db,'m'+await who(req,now),60,now))return no('Too many tries. Come back tomorrow.',429);
    await db.batch([db.prepare('DELETE FROM moves WHERE at<?').bind(now-6e5),db.prepare('INSERT OR IGNORE INTO moves(id,data,at) VALUES(?,?,?)').bind(await sha(secret+'move'+b.id),b.data,now)]);return out({ok:true})}
  if(path==='/api/move/take'){if(!/^[a-f0-9]{32}$/.test(b.id||''))return no('Bad request');const r=await db.prepare('DELETE FROM moves WHERE id=? RETURNING data,at').bind(await sha(secret+'move'+b.id)).first();return r&&now-r.at<6e5?out({data:r.data}):no('This link was already used.',410)}
  if(path==='/api/nonce'||path==='/api/google'||path.startsWith('/api/account/')){
    if(path==='/api/google'&&!await limit(db,'g'+await who(req,now),200,now))return no('Too many tries. Come back tomorrow.',429);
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
  if(path==='/api/start'){const d=FIXED[b.mode]||b.diff;if(!MODES[b.mode]||!DIFF[d])return no('Unknown mode');const t=[crypto.randomUUID(),now,b.mode,d].join('.'),f=await scene(db,env,b.p,now)||await fateOf(t.slice(0,36),b.mode);return out({ticket:t+'.'+await sign(t),...(f?{fate:f}:{})})}
  const ticket=async v=>{const p=String(v||'').split('.');if(p.length!==5||!same(await sign(p.slice(0,4).join('.')),p[4]))return{error:'Bad ticket'};if(now-p[1]>6*36e5)return{error:'Ticket expired'};return{id:p[0],at:+p[1],mode:p[2],diff:p[3]}},take=async id=>(await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(id,now).run()).meta.changes;
  if(path==='/api/submit'){
    const tk=await ticket(b.ticket);if(tk.error)return no(tk.error,403);const{id,at:ts,mode:m,diff:d}=tk;if(m!==b.mode||d!==(FIXED[m]||b.diff))return no('Ticket is for another mode',403);
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'r'+pl.id+dayKey(now),600,now))return no('Too many tries. Come back tomorrow.',429);if(b.run&&b.run.fate==='death'&&(await db.prepare("DELETE FROM meta WHERE k='scene1' AND v LIKE ?||'|%'").bind(pl.id).run()).meta.changes)await titles.prove(db,pl.id,now).run();if(b.run&&b.run.fate==='death'&&await owner(db,env,pl.id))await db.prepare("DELETE FROM meta WHERE k='scene'").run();const why=plausible(b.run,m,d,(now-ts)/1000);if(why)return no(why,422);
    if(m==='daily'){const x=await decree(db,dayKey(+ts));if(x&&b.run.rule!==x.rule)return no('This run was played without the rule of the day, so it stays on this device. Reload the page for the next one.',412)}
    const first=await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(id,now).run();if(!first.meta.changes){const l=[];for(const q of[day0(+ts),weekKey(+ts),'all'])l.push(((await rankOf(db,m+':'+d,q,pl.id))||{}).rank);return out({error:'This run was already submitted',done:{day:l[0],week:l[1],all:l[2]}},409)}
    // A run that began before the rankings were reset belongs to the old ones. It still counts for the league.
    const rs=await db.prepare("SELECT v FROM meta WHERE k='reset1'").first();if(rs&&+ts<+rs.v){await social.leagueRun(db,pl.id,Math.floor(b.run.score),now,+ts);return no('The rankings started over while you were playing. Your next run counts.',410)}
    // Runs count for the day they started, with a short grace period around midnight.
    const bd=m+':'+d,s=Math.floor(b.run.score),w=Math.floor(b.run.wave),ti=titles.valid(b.title),P=[day0(+ts),weekKey(+ts),'all'];
    await db.batch([...P.map(q=>db.prepare('INSERT INTO best(board,period,pid,score,wave,title,at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(board,period,pid) DO UPDATE SET score=excluded.score,wave=excluded.wave,title=excluded.title,at=excluded.at WHERE excluded.score>best.score').bind(bd,q,pl.id,s,w,ti,now)),titles.first(db,pl.id,ti,now),
      db.prepare('DELETE FROM used WHERE at<?').bind(now-12*36e5),db.prepare('DELETE FROM rate WHERE at<?').bind(now-2*864e5)]);
    if(crypto.getRandomValues(new Uint8Array(1))[0]<4)await db.batch([db.prepare("DELETE FROM best WHERE period LIKE 'd%' AND at<?").bind(now-10*864e5),db.prepare("DELETE FROM best WHERE period LIKE 'w%' AND at<?").bind(now-60*864e5),db.prepare('DELETE FROM reports WHERE day<?').bind(dayKey(now-10*864e5))]);
    if(b.run.fate==='death'){const f=await fateOf(id,m);if(f&&f.doom&&b.run.time>=f.doom-1)await db.prepare('INSERT INTO fates(pid,at) VALUES(?,?) ON CONFLICT(pid) DO UPDATE SET at=excluded.at').bind(pl.id,now).run()}
    await social.leagueRun(db,pl.id,s,now,+ts);await season.add(db,pl.id,b.run,now,+ts);
    const r=[];for(const q of P)r.push(await rankOf(db,bd,q,pl.id));let champ=false;if(bd===CHAMP){const c=await champion(db,now);champ=!!c&&c.pid===pl.id}
    const rv=m==='rival'?await rival.strike(db,b.run,pl.id,now,+ts):null;
    const ghost=m==='daily'&&r[0]&&r[0].rank===1&&r[0].score===s&&day0(now)===day0(+ts);
    return out({...(ghost?{ghost}:{}),...(rv?{rival:rv}:{}),day:r[0]&&r[0].rank,week:r[1]&&r[1].rank,all:r[2]&&r[2].rank,champion:champ});
  }
  if(path==='/api/message'){
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);const c=await champion(db,now);if(!c||c.pid!==pl.id)return no('Someone has beaten your score. Take the top spot back to write.',403);
    if(c.removed)return no('Your message for today was removed.',403);const m=checkMessage(b.message);if(!m.ok)return no(m.why);
    const r=await db.prepare('INSERT INTO champ(day,pid,msg,at) VALUES(?,?,?,?) ON CONFLICT(day,pid) DO UPDATE SET msg=excluded.msg,at=excluded.at,edits=edits+1 WHERE edits<5 AND hidden=0').bind(dayKey(now),pl.id,m.message,now).run();
    if(!r.meta.changes)return no('You have changed your message 5 times today. That is the limit.',429);await db.prepare('DELETE FROM reports WHERE day=? AND pid=?').bind(dayKey(now),pl.id).run();return out({message:m.message});
  }
  // The title a player puts on. It shows everywhere at once; the answer says what others really see.
  if(path==='/api/title'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'t'+pl.id+dayKey(now),200,now))return no('Too many tries. Come back tomorrow.',429);await titles.wear(db,pl.id,titles.valid(b.title),now).run();return out({title:await titles.worn(db,env,pl.id)})}
  if(path==='/api/word'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'w'+pl.id+dayKey(now),20,now))return no('Too many tries. Come back tomorrow.',429);const e=await rival.say(db,now,pl.id,b.week,b.words);return e?no(e,403):out({ok:true})}
  if(path==='/api/decree'){
    const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);const c=await champion(db,now),day=dayKey(now+864e5);if(!c||c.pid!==pl.id)return no('Someone has beaten your score. Take the top spot back to choose.',403);if(!c.wrote)return no('Write your message first. Then you choose the rule.',403);
    if(!decreeChoices(day).includes(b.rule))return no('Bad request');if(!await limit(db,'c'+pl.id+dayKey(now),20,now))return no('Too many tries. Come back tomorrow.',429);
    await db.batch([db.prepare('INSERT INTO decrees(day,rule,pid,at) VALUES(?,?,?,?) ON CONFLICT(day) DO UPDATE SET rule=excluded.rule,pid=excluded.pid,at=excluded.at').bind(day,b.rule,pl.id,now),db.prepare('DELETE FROM decrees WHERE day<?').bind(dayKey(now-30*864e5))]);return out({ok:true});
  }
  if(path==='/api/friends'){const pl=await auth(db,b.auth);if(!pl)return no('Pick a nickname first',403);if(!await limit(db,'q'+pl.id+dayKey(now),600,now))return no('Too many tries. Come back tomorrow.',429);return friends.post(b,pl,{db,env,now,out,no,sha:s=>sha(secret+s),limit:(k,n)=>limit(db,k+pl.id+dayKey(now),n,now)})}
  if(path==='/api/season/round')return season.round(b,{db,env,now,out,no,auth:a=>auth(db,a),limit:(k,n)=>limit(db,k+dayKey(now),n,now)});
  if(path==='/api/report'){
    const c=await champion(db,now);if(!c||!c.message||c.message!==b.message)return out({ok:true});
    await db.prepare('INSERT OR IGNORE INTO reports(day,pid,who) VALUES(?,?,?)').bind(dayKey(now),c.pid,await who(req,now)).run();
    const n=await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE day=? AND pid=?').bind(dayKey(now),c.pid).first();if(n.n>=HIDE_AT)await db.prepare('UPDATE champ SET hidden=1 WHERE day=? AND pid=?').bind(dayKey(now),c.pid).run();return out({ok:true});
  }
  const me=await who(req,now),more=await social.post(path,b,{db,now,out,no,sha,auth:a=>auth(db,a),limit:(k,n)=>limit(db,k,n,now),me,ticket,plausible,take,champPid:()=>db.prepare("SELECT b.pid,b.score FROM best b JOIN players p ON p.id=b.pid WHERE b.board='daily:standard' AND b.period=? AND p.banned=0 ORDER BY b.score DESC,b.at LIMIT 1").bind(day0(now)).first()});if(more)return more;
  return no('Not found',404);
}
export default{async fetch(req,env){const url=new URL(req.url);if(url.pathname.startsWith('/api/')){
  const o=req.headers.get('origin');let r;if(!okOrigin(o,url))return no('Not allowed',403);
  try{const q=req;Object.defineProperty(q,'ip',{value:ipOf(req,env)});r=await api(q,env,url)}catch(e){console.error(e&&e.message);r=no('Server error',500)}
  if(o&&o!==url.origin&&r.status!==101){r=new Response(r.body,r);r.headers.set('access-control-allow-origin',o);r.headers.set('vary','origin')}return r}return env.ASSETS.fetch(req)}};
