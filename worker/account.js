// Optional Google accounts. Stored: Google's account number, the linked nickname and the game save. Nothing else from Google is kept.
import {GOOGLE_CLIENT_ID} from '../public/js/config.js';
import {dayKey} from '../public/js/period.js';
import {fold as both} from './awards.js';
import * as pairs from './pairs.js';
const enc=new TextEncoder(),b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export const tables=['CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY,sub TEXT NOT NULL UNIQUE,pid TEXT,save TEXT NOT NULL DEFAULT \'\',rev INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS users_pid ON users(pid)','CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,uid TEXT NOT NULL,at INTEGER NOT NULL)','CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)'];
const LIFE=180*864e5;let keys=null,keysAt=0;
async function googleKeys(env,now,fresh){if(env.TEST_KEYS)return env.TEST_KEYS;if(!keys||fresh||now-keysAt>36e5){const r=await fetch('https://www.googleapis.com/oauth2/v3/certs');if(!r.ok)throw new Error('Google keys '+r.status);keys=(await r.json()).keys;keysAt=now}return keys}
// Returns Google's account number, or null if anything about the token is off.
export async function verify(env,token,nonce,now){
  try{
    const p=String(token).split('.');if(p.length!==3||token.length>4000)return null;const dec=s=>JSON.parse(new TextDecoder().decode(b64(s))),h=dec(p[0]),c=dec(p[1]);if(h.alg!=='RS256')return null;
    let k=(await googleKeys(env,now)).find(k=>k.kid===h.kid);if(!k&&!env.TEST_KEYS&&now-keysAt>6e4)k=(await googleKeys(env,now,true)).find(k=>k.kid===h.kid);if(!k)return null;
    const key=await crypto.subtle.importKey('jwk',{kty:k.kty,n:k.n,e:k.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,b64(p[2]),enc.encode(p[0]+'.'+p[1])))return null;
    const s=now/1000;if(c.aud!==GOOGLE_CLIENT_ID||!['accounts.google.com','https://accounts.google.com'].includes(c.iss)||!(c.exp>s-30)||!(c.iat<s+300)||c.nonce!==nonce||!/^\d{5,40}$/.test(c.sub))return null;return c.sub;
  }catch(e){if(/Google keys|fetch/.test(e.message))throw e;return null}
}
export async function userOf(db,a,now){if(!a||typeof a.s!=='string'||a.s.length>100)return null;return db.prepare('SELECT u.uid,u.pid,u.rev,s.at AS seen,s.hash FROM sessions s JOIN users u ON u.uid=s.uid WHERE s.hash=? AND s.at>?').bind(await sha(a.s),now-LIFE).first()}
// Moves every score of one nickname to another, keeping the better one, then frees the old nickname.
export async function fold(db,from,to,...first){
  await db.batch([...first,
    db.prepare('INSERT INTO best(board,period,pid,score,wave,title,at) SELECT board,period,?,score,wave,title,at FROM best WHERE pid=? ON CONFLICT(board,period,pid) DO UPDATE SET score=excluded.score,wave=excluded.wave,title=excluded.title,at=excluded.at WHERE excluded.score>best.score').bind(to,from),
    db.prepare('INSERT INTO wear(pid,title,proof,at) SELECT ?,title,proof,at FROM wear WHERE pid=? ON CONFLICT(pid) DO UPDATE SET title=COALESCE(wear.title,excluded.title),proof=MAX(wear.proof,excluded.proof)').bind(to,from),
    db.prepare('UPDATE OR IGNORE champ SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE OR IGNORE lg SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE ghosts SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE decrees SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE rival SET last=? WHERE last=?').bind(to,from),db.prepare('INSERT INTO rival_hits(week,pid,dmg,runs,words,said,at) SELECT week,?,dmg,runs,words,said,at FROM rival_hits WHERE pid=? ON CONFLICT(week,pid) DO UPDATE SET dmg=dmg+excluded.dmg,runs=runs+excluded.runs,words=COALESCE(words,excluded.words)').bind(to,from),db.prepare('INSERT INTO sea(season,pid,pts,runs,at) SELECT season,?,pts,runs,at FROM sea WHERE pid=? ON CONFLICT(season,pid) DO UPDATE SET pts=pts+excluded.pts,runs=runs+excluded.runs').bind(to,from),pairs.fold(db,from,to),db.prepare('UPDATE OR IGNORE marks SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE OR IGNORE fates SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE duels SET pid=? WHERE pid=?').bind(to,from),db.prepare('UPDATE OR IGNORE duel_runs SET pid=? WHERE pid=?').bind(to,from),...['friends','blocks'].flatMap(t=>[db.prepare(`UPDATE OR IGNORE ${t} SET pid=? WHERE pid=?`).bind(to,from),db.prepare(`UPDATE OR IGNORE ${t} SET fid=? WHERE fid=?`).bind(to,from),db.prepare(`DELETE FROM ${t} WHERE pid=fid`)]),
    ...both(db,from,to),...wipe(db,from)]);
}
// Limits are counted under the player's number for a day, and online rounds that were counted for two; they go at once too.
const DAYS=['r','t','w','c','q','z','fa','pk'],traces=(db,pid)=>{const k=[-1,0,1,2].flatMap(d=>DAYS.map(p=>p+pid+dayKey(Date.now()-d*864e5)));return[db.prepare(`DELETE FROM rate WHERE k IN (${k.map(()=>'?').join()})`).bind(...k),db.prepare("DELETE FROM used WHERE id>='z' AND id<'{' AND id LIKE '%:'||?").bind(pid),db.prepare("DELETE FROM meta WHERE k='scene1' AND v LIKE ?||'|%'").bind(pid)]};
export const wipe=(db,pid)=>[...traces(db,pid),pairs.wipe(db,pid),...['best','champ','reports','lg','ghosts','duel_runs','old_best','old_champ','old_ghosts','fates','rival_hits','sea','friends','blocks','wear','marks','awards','rights','picks'].map(t=>db.prepare(`DELETE FROM ${t} WHERE pid=?`).bind(pid)),db.prepare('DELETE FROM friends WHERE fid=?').bind(pid),db.prepare('DELETE FROM blocks WHERE fid=?').bind(pid),db.prepare("UPDATE duels SET pid='' WHERE pid=?").bind(pid),db.prepare("UPDATE decrees SET pid='' WHERE pid=?").bind(pid),db.prepare("UPDATE rival SET last='' WHERE last=?").bind(pid),db.prepare('DELETE FROM players WHERE id=?').bind(pid)];
// The game's maker owns every cosmetic. The account number is a Cloudflare secret, compared only after the session is checked.
const all=(env,uid)=>uid&&(env.OWNER_UID===uid||(env.EXTRA_UIDS||'').split(',').includes(uid))?{all:1,...(env.OWNER_UID===uid?{maker:1}:{})}:{};
const nameOf=async(db,pid)=>pid?await db.prepare('SELECT id,name,banned FROM players WHERE id=?').bind(pid).first():null;
const saveOf=async(db,uid)=>{const r=await db.prepare('SELECT save,rev FROM users WHERE uid=?').bind(uid).first();return{rev:r.rev,save:r.save?JSON.parse(r.save):null}};
export async function account(path,b,{db,env,now,no,out,auth,sign,same,take}){
  if(path==='/api/nonce'){const t=crypto.randomUUID()+'.'+now;return out({nonce:t+'.'+await sign('n'+t)})}
  if(path==='/api/google'){
    const n=String(b.nonce||'').split('.');if(n.length!==3||!same(await sign('n'+n[0]+'.'+n[1]),n[2])||now-n[1]>36e5)return no('The sign-in window expired. Try again.',403);
    const sub=await verify(env,b.credential,b.nonce,now);if(!sub)return no('Google did not confirm this sign-in. Try again.',403);if(!await take('n'+n[0]))return no('The sign-in window expired. Try again.',403);
    await db.prepare('INSERT OR IGNORE INTO users(uid,sub,at) VALUES(?,?,?)').bind(crypto.randomUUID(),sub,now).run();const u=await db.prepare('SELECT uid,pid FROM users WHERE sub=?').bind(sub).first();
    const s=hex(crypto.getRandomValues(new Uint8Array(32)));await db.batch([db.prepare('INSERT INTO sessions(hash,uid,at) VALUES(?,?,?)').bind(await sha(s),u.uid,now),db.prepare('DELETE FROM sessions WHERE at<?').bind(now-LIFE),db.prepare('DELETE FROM sessions WHERE uid=?1 AND hash NOT IN (SELECT hash FROM sessions WHERE uid=?1 ORDER BY at DESC LIMIT 20)').bind(u.uid)]); // the twenty devices used last stay signed in
    let me=await nameOf(db,u.pid),conflict=null;const dev=b.auth&&b.auth.key?await auth(b.auth):null,taken=dev&&await db.prepare('SELECT uid FROM users WHERE pid=?').bind(dev.id).first();
    if(dev&&!taken){if(!me){await db.prepare('UPDATE users SET pid=? WHERE uid=?').bind(dev.id,u.uid).run();me={id:dev.id,name:dev.name}}else if(me.id!==dev.id)conflict={account:me.name,device:dev.name}}
    return out({...all(env,u.uid),s,uid:u.uid,id:me&&me.id,name:me&&me.name,conflict,...await saveOf(db,u.uid)});
  }
  const u=await userOf(db,b.auth,now);if(!u)return no('Please sign in again.',401);if(now-u.seen>7*864e5)await db.prepare('UPDATE sessions SET at=? WHERE hash=?').bind(now,u.hash).run();
  if(path==='/api/account/choose'){ // two nicknames, one player: keep one, bring the scores of both together
    const me=await nameOf(db,u.pid),dev=await auth(b.device||{});if(!me||me.banned||!dev||dev.id===me.id||await db.prepare('SELECT uid FROM users WHERE pid=?').bind(dev.id).first())return no('That nickname cannot be linked.',409);
    const keep=b.keep==='device'?dev:me,drop=keep===dev?me:dev;await fold(db,drop.id,keep.id,db.prepare('UPDATE users SET pid=? WHERE uid=?').bind(keep.id,u.uid));return out({id:keep.id,name:keep.name});
  }
  if(path==='/api/account/load'){const me=await nameOf(db,u.pid);if(b.rev===u.rev)return out({...all(env,u.uid),same:true,id:me&&me.id,name:me&&me.name});return out({...all(env,u.uid),id:me&&me.id,name:me&&me.name,...await saveOf(db,u.uid)})}
  if(path==='/api/account/save'){
    const s=b.save;if(!s||typeof s!=='object'||s.v!==1||!Number.isFinite(s.xp))return no('Bad save');for(const k of['acct','alt','nick'])delete s[k];
    // A page from before the awards does not know which ones were paid, and would make the account forget it.
    if(!s.aw){const o=(await saveOf(db,u.uid)).save;if(o&&o.aw)s.aw=o.aw}
    const r=await db.prepare('UPDATE users SET save=?,rev=rev+1,at=? WHERE uid=? AND rev=?').bind(JSON.stringify(s),now,u.uid,b.rev|0).run();if(!r.meta.changes){const c=await saveOf(db,u.uid);if(c.rev===(b.rev|0)+1&&JSON.stringify(c.save)===JSON.stringify(s))return out({rev:c.rev}); // the same save again, because the first answer got lost
      return out({conflict:true,...c})};return out({rev:(b.rev|0)+1});
  }
  if(path==='/api/account/data'){
    const q=(t,c)=>u.pid?db.prepare(`SELECT ${c} FROM ${t} WHERE pid=?`).bind(u.pid).all().then(r=>r.results):[],g=await db.prepare('SELECT sub,at FROM users WHERE uid=?').bind(u.uid).first();
    return out({googleAccountId:g.sub,lastSaved:new Date(g.at).toISOString(),nickname:(await nameOf(db,u.pid)||{}).name||null,progress:(await saveOf(db,u.uid)).save,scores:await q('best','board,period,score,wave,title,at'),championMessages:await q('champ','day,msg,at'),leagues:await q('lg','week,tier,pts'),seasons:await q('sea','season,pts,runs,at'),pairsOfTheBond:await pairs.mine(db,u.pid),friendChallenges:await q('duel_runs','duel,score,wave,at'),friendChallengesMade:await q('duels','id,mode,diff,world,seed,mods,at'),dailyGhosts:await q('ghosts','day,score,path,at'),awards:await q('awards','c AS counted,at'),seasonRewards:await q('rights','season,at'),chosenSkins:await q('picks','skin,season,at'),signsOfAProgram:await q('marks','day,kind,val'),beforeTheReset:{scores:await q('old_best','board,period,score,wave,title,at'),championMessages:await q('old_champ','day,msg,at'),dailyGhosts:await q('old_ghosts','day,score,path,at')},rivalBoss:await q('rival_hits','week,dmg,runs,words,at'),decrees:await q('decrees','day,rule,at'),absoluteDeath:await q('fates','at'),title:await q('wear','title,at'),friends:u.pid?(await db.prepare('SELECT p.name,f.ok AS accepted,f.at FROM friends f JOIN players p ON p.id=f.fid WHERE f.pid=?').bind(u.pid).all()).results:[],blocked:u.pid?(await db.prepare('SELECT p.name,f.at FROM blocks f JOIN players p ON p.id=f.fid WHERE f.pid=?').bind(u.pid).all()).results:[]});
  }
  if(path==='/api/account/out'){await db.prepare('DELETE FROM sessions WHERE hash=?').bind(u.hash).run();return out({ok:true})}
  if(path==='/api/account/delete'){if(b.sure!=='delete')return no('Bad request');await db.batch([...(u.pid?wipe(db,u.pid):[]),db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.uid),db.prepare('DELETE FROM users WHERE uid=?').bind(u.uid)]);return out({ok:true})}
  return no('Not found',404);
}
