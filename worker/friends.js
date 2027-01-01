// Friends, blocks and the door to the online rooms. Rooms and presence themselves live in worker/online.js.
import {nameKey} from '../public/js/names.js';
import {look,CAP} from './online.js';
import {COLS,JOIN,shown,worn} from './titles.js';
export const tables=[
  // One row says "pid asked fid". Two rows, both ok, are a friendship.
  'CREATE TABLE IF NOT EXISTS friends(pid TEXT NOT NULL,fid TEXT NOT NULL,ok INTEGER NOT NULL DEFAULT 0,at INTEGER NOT NULL,PRIMARY KEY(pid,fid)) WITHOUT ROWID','CREATE INDEX IF NOT EXISTS friends_fid ON friends(fid)',
  'CREATE TABLE IF NOT EXISTS blocks(pid TEXT NOT NULL,fid TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(pid,fid)) WITHOUT ROWID','CREATE INDEX IF NOT EXISTS blocks_fid ON blocks(fid)'];
const MAX=100,A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',code=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(x=>A[x%32]).join('');
// Other players only ever see this short mark, never an account number.
const mark=async(sha,pid)=>(await sha('friend'+pid)).slice(0,12);
const marked=(sha,l)=>Promise.all(l.map(async x=>({id:x.id,name:x.name,ref:await mark(sha,x.id)})));
const mates=async(db,pid)=>(await db.prepare('SELECT p.id,p.name FROM friends f JOIN players p ON p.id=f.fid WHERE f.pid=? AND f.ok=1 AND p.banned=0 ORDER BY p.name LIMIT 100').bind(pid).all()).results;
async function lists(db,env,sha,pid){
  const q=async(s)=>marked(sha,(await db.prepare(s).bind(pid).all()).results),bare=l=>l.map(({ref,name,title})=>({ref,name,...(title?{title}:{})})),
    mine=async()=>{const l=(await db.prepare('SELECT p.id,p.name,'+COLS()+' FROM friends f JOIN players p ON p.id=f.fid'+JOIN+'WHERE f.pid=? AND f.ok=1 AND p.banned=0 ORDER BY p.name LIMIT 100').bind(pid).all()).results,m=await marked(sha,l);(await shown(db,env,l)).forEach((x,i)=>{m[i].title=x.title});return m};
  return{friends:bare(await mine()),asks:bare(await q('SELECT p.id,p.name FROM friends f JOIN players p ON p.id=f.pid WHERE f.fid=?1 AND f.ok=0 AND p.banned=0 AND f.pid NOT IN (SELECT fid FROM blocks WHERE pid=?1) ORDER BY f.at DESC LIMIT 50')),sent:bare(await q('SELECT p.id,p.name FROM friends f JOIN players p ON p.id=f.fid WHERE f.pid=? AND f.ok=0 ORDER BY f.at DESC LIMIT 50')),blocked:bare(await q('SELECT p.id,p.name FROM blocks b JOIN players p ON p.id=b.fid WHERE b.pid=? ORDER BY b.at DESC LIMIT 100'))}}
const hub=env=>env.HUB&&env.HUB.get(env.HUB.idFromName('hub'));
const push=async(env,path,o)=>{try{const h=hub(env);if(h)await h.fetch('https://hub'+path,{method:'POST',body:JSON.stringify(o)})}catch(e){}}; // presence is a bonus: friends work without it
export async function post(b,me,{db,env,now,out,no,sha,limit}){
  const ref=await mark(sha,me.id),L=async()=>out({me:ref,...await lists(db,env,sha,me.id)}),news=async(...ids)=>push(env,'/set',await Promise.all(ids.map(async i=>({ref:await mark(sha,i),fr:(await marked(sha,await mates(db,i))).map(x=>x.ref)}))));
  const byRef=async()=>{if(!/^[a-f0-9]{12}$/.test(b.ref||''))return null;const l=(await db.prepare('SELECT p.id,p.name FROM players p WHERE p.id IN (SELECT fid FROM friends WHERE pid=?1 UNION SELECT pid FROM friends WHERE fid=?1 UNION SELECT fid FROM blocks WHERE pid=?1)').bind(me.id).all()).results;return(await marked(sha,l)).find(x=>x.ref===b.ref)||null};
  if(b.do==='list')return L();
  const link=id=>[db.prepare('INSERT INTO friends(pid,fid,ok,at) VALUES(?,?,1,?) ON CONFLICT(pid,fid) DO UPDATE SET ok=1,at=excluded.at').bind(me.id,id,now),db.prepare('INSERT INTO friends(pid,fid,ok,at) VALUES(?,?,1,?) ON CONFLICT(pid,fid) DO UPDATE SET ok=1,at=excluded.at').bind(id,me.id,now)];
  const cut=id=>db.prepare('DELETE FROM friends WHERE (pid=?1 AND fid=?2) OR (pid=?2 AND fid=?1)').bind(me.id,id);
  const count=async id=>(await db.prepare('SELECT COUNT(*) AS n FROM friends WHERE pid=? AND ok=1').bind(id).first()).n;
  if(b.do==='add'){
    if(typeof b.name!=='string'||b.name.length>40)return no('Bad request');if(!await limit('fa',40))return no('Too many friend requests today. Try again tomorrow.',429);
    const p=await db.prepare('SELECT id,name FROM players WHERE key=? AND banned=0').bind(nameKey(b.name)).first();if(!p)return no('Nobody has that nickname.',404);if(p.id===me.id)return no('That is you.');
    await db.prepare('DELETE FROM blocks WHERE pid=? AND fid=?').bind(me.id,p.id).run();
    const mine=await db.prepare('SELECT ok FROM friends WHERE pid=? AND fid=?').bind(me.id,p.id).first(),his=await db.prepare('SELECT ok FROM friends WHERE pid=? AND fid=?').bind(p.id,me.id).first();
    if(mine&&mine.ok)return no('You are already friends.',409);if(await count(me.id)>=MAX)return no('Your friends list is full.',409);
    if(his){if(await count(p.id)>=MAX)return no('Their friends list is full.',409);await db.batch(link(p.id));await news(me.id,p.id);return L()}
    // Somebody who blocked you is never told, and neither are you: the request waits in your list like any other, and they do not see it.
    {const shut=await db.prepare('SELECT 1 AS x FROM blocks WHERE pid=? AND fid=?').bind(p.id,me.id).first();
      if((await db.prepare('SELECT COUNT(*) AS n FROM friends WHERE pid=? AND ok=0').bind(me.id).first()).n>=30)return no('Too many requests are still waiting for an answer.',409);
      const r=await db.prepare('INSERT OR IGNORE INTO friends(pid,fid,ok,at) VALUES(?,?,0,?)').bind(me.id,p.id,now).run();if(r.meta.changes&&!shut)await push(env,'/tell',{ref:await mark(sha,p.id),m:{t:'friends',ask:me.name}})}
    return L()}
  if(!['yes','no','remove','block','unblock'].includes(b.do))return no('Bad request');
  const p=await byRef();if(!p)return L();
  if(b.do==='yes'){if(!await db.prepare('SELECT 1 AS x FROM friends WHERE pid=? AND fid=?').bind(p.id,me.id).first())return L();if(await count(me.id)>=MAX)return no('Your friends list is full.',409);if(await count(p.id)>=MAX)return no('Their friends list is full.',409);await db.batch(link(p.id));await news(me.id,p.id)}
  else if(b.do==='unblock')await db.prepare('DELETE FROM blocks WHERE pid=? AND fid=?').bind(me.id,p.id).run();
  else{await db.batch([cut(p.id),...(b.do==='block'?[db.prepare('INSERT OR IGNORE INTO blocks(pid,fid,at) VALUES(?,?,?)').bind(me.id,p.id,now)]:[])]);await news(me.id,p.id)}
  return L()}
// GET /api/online/...: state (is it open?), new, join and hub. The last three become live connections.
// Who is asking travels in the connection's protocol header, never in the address.
const un=s=>{try{return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch(e){return null}};
const DEV=/^[a-z0-9]{16}$/,device=async(sha,d)=>(await sha('device'+d)).slice(0,12),crowdOf=env=>env.HUB.get(env.HUB.idFromName('crowd'));
// The same count for networks that block live connections: one small request a minute.
export async function here(b,{env,out,no,sha,ip}){
  if(!env.HUB)return out({n:null,on:null,w:3600});if(!DEV.test(b.d||''))return no('Bad request');
  try{return out(await(await crowdOf(env).fetch('https://hub/crowd/here',{method:'POST',headers:{'x-p':encodeURIComponent(JSON.stringify({d:await device(sha,b.d),w:await ip()}))},body:JSON.stringify({see:b.see?1:0,bye:b.bye?1:0})})).json())}catch(e){return out({n:null,on:null,w:600})}}
export async function online(path,sp,req,{db,env,out,no,sha,auth,limit,ip}){
  const off=!env.ROOMS||!env.HUB||!!await db.prepare("SELECT 1 AS x FROM meta WHERE k='online' AND v='off'").first(),C=/^[A-Z0-9]{6}$/,room=c=>env.ROOMS.get(env.ROOMS.idFromName(c));
  if(path==='/api/online/state'){
    if(off)return out({state:'off'});if(!await limit('os',600))return out({state:'busy'});
    try{const c=(sp.get('c')||'').toUpperCase();if(c){if(!C.test(c))return out({state:'on',why:'gone'});return out({state:'on',why:(await(await room(c).fetch('https://room/look')).json()).why})}await hub(env).fetch('https://hub/ok');return out({state:'on'})}catch(e){console.error('online',e&&e.message);return out({state:'full'})}}
  if(path==='/api/online/crowd'&&!off){ // to be counted needs no account, no database and no name: only a random number of the device
    if((req.headers.get('upgrade')||'').toLowerCase()!=='websocket')return no('Bad request');const w=un(((req.headers.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()).find(s=>s.startsWith('a.'))||'').slice(2))||{};if(!DEV.test(w.d||''))return no('Bad request');
    try{return await crowdOf(env).fetch(new Request('https://hub/crowd',{headers:{upgrade:'websocket','x-p':encodeURIComponent(JSON.stringify({d:await device(sha,w.d),w:await ip()}))}}))}catch(e){return no('Online is full today',503)}}
  if((req.headers.get('upgrade')||'').toLowerCase()!=='websocket')return no('Bad request');if(off)return no('Online is closed right now.',503);
  const h=(req.headers.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()),who=un((h.find(s=>s.startsWith('a.'))||'').slice(2))||{};if(h[0]!=='echoskim'||!await limit('oc',3000))return no('Bad request');
  return enter(path,sp,who,{db,env,no,sha,auth,limit,ip},async(o,p,u)=>o.fetch(new Request(u,{headers:{upgrade:'websocket','x-p':encodeURIComponent(JSON.stringify(p))}})))}
// Who is it, and which object do they want? go(object, player, address) makes the connection, live or by polling.
async function enter(path,sp,who,{db,env,no,sha,auth,limit,ip},go){
  const C=/^[A-Z0-9]{6}$/,room=c=>env.ROOMS.get(env.ROOMS.idFromName(c)),pl=who.auth?await auth(who.auth):null;
  try{
    if(path==='/api/online/hub'){if(!pl)return no('Pick a nickname first',403);return await go(hub(env),{hub:1,ref:await mark(sha,pl.id),name:pl.name,fr:(await marked(sha,await mates(db,pl.id))).map(x=>x.ref)},'https://hub/')}
    if(!pl&&!/^[a-f0-9]{32}$/.test(who.guest||''))return no('Bad request');const g=pl?null:await sha('guest'+who.guest),dv=/^[a-z0-9]{8,24}$/.test(who.dev||'')?who.dev:'x',p=pl?{id:pl.id+'~'+dv,acc:pl.id,name:pl.name,title:await worn(db,env,pl.id),look:look(who.look)}:{id:'g'+g.slice(0,20)+'~'+dv,acc:'g'+g.slice(0,20),name:'Guest '+(1000+parseInt(g.slice(20,28),16)%9000),guest:1,look:look(who.look)};if(Number.isSafeInteger(who.k))p.k=who.k;if(DEV.test(who.d||''))p.did=await device(sha,who.d);if(typeof who.pw==='string'&&who.pw.length<=40)p.pw=who.pw;
    const shy=async()=>{const l=pl?(await db.prepare('SELECT pid FROM blocks WHERE fid=? LIMIT 200').bind(pl.id).all()).results:[];if(l.length)p.nb=l.map(x=>x.pid)}; // who has blocked this player
    if(path==='/api/online/join'){const c=(sp.get('c')||'').toUpperCase();if(!C.test(c))return no('Bad request');
      // Whoever has blocked this player keeps their own room to themselves. The answer never says why.
      p.ip=await ip();if(pl)p.ref=await mark(sha,pl.id);await shy();return await go(room(c),p,'https://room/')}
    if(path==='/api/online/new'){if(!await limit('on',400))return no('Too many tries. Come back tomorrow.',429);const k=Object.hasOwn(CAP,sp.get('kind')||'')?sp.get('kind'):'duel',w=x=>/^[a-z]{2,12}$/.test(sp.get(x)||'')?sp.get(x):'';await shy();for(let i=0;i<4;i++){const c=code(),r=await go(room(c),p,`https://room/?make=${c}&kind=${k}&mode=${w('mode')}&diff=${w('diff')}&vis=${w('vis')}`);if(r.status!==409)return r}}
  }catch(e){console.error('online',e&&e.message);return no('Online is full today',503)}
  return no('Not found',404)}
// Does this network let a live connection through? Answers one ping and closes. No room and no database.
export function echo(req,no){
  if((req.headers.get('upgrade')||'').toLowerCase()!=='websocket')return no('Bad request');const p=new WebSocketPair(),s=p[1];s.accept();s.addEventListener('message',()=>{try{s.send('pong');s.close(1000,'')}catch(e){}});
  return new Response(null,{status:101,webSocket:p[0],headers:{'sec-websocket-protocol':'echoskim'}})}
// The same rooms over plain requests, for networks that block live connections. The first request opens a line and gets a signed pass;
// every later one brings what the player sent and takes back what the room has for them. No database after the first.
const pack=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function poll(b,req,x){
  const{db,env,out,no,sign,same,limit,now}=x;if(!env.ROOMS||!env.HUB)return no('Online is closed right now.',503);
  const say=async(o,p,u,id,m)=>{const r=await o.fetch(u,{method:'POST',headers:{'x-p':encodeURIComponent(JSON.stringify(p))},body:JSON.stringify({id,...m})});return r.status===409?r:r.json()};
  try{
    if(typeof b.open==='string'){
      if(await db.prepare("SELECT 1 AS x FROM meta WHERE k='online' AND v='off'").first())return no('Online is closed right now.',503);if(!await limit('oc',3000))return no('Too many tries. Come back tomorrow.',429);
      const u=new URL(b.open,'https://x'),id=crypto.randomUUID();let where='',me=null;const r=await enter(u.pathname,u.searchParams,b.hello&&typeof b.hello==='object'?b.hello:{},x,async(o,p,a)=>{const k=new URL(a);where=p.hub?'':(u.searchParams.get('c')||k.searchParams.get('make')||'').toUpperCase();const{pw,nb,ip,ref,pass,...q}=p;me=q;return say(o,p,a.replace(/\/(\?|$)/,'/poll$1'),id,{n:0,a:0,q:[]})});
      if(r instanceof Response)return r;if(r.x)return out(r);const t=pack({p:me,c:where,id,at:now});return out({...r,s:t+'.'+await sign('poll'+t)})}
    const[t,h]=String(b.s||'').split('.');if(!h||!same(await sign('poll'+t),h))return no('Bad request',403);const w=un(t);if(!w||now-w.at>432e5||!Array.isArray(b.q)||b.q.length>200)return no('Bad request',403);
    const o=w.c?env.ROOMS.get(env.ROOMS.idFromName(w.c)):hub(env),r=await say(o,w.p,'https://room/poll',w.id,{n:b.n|0,a:b.a|0,q:b.q,bye:!!b.bye});return r instanceof Response?no('Bad request',403):out(r);
  }catch(e){console.error('poll',e&&e.message);return no('Online is full today',503)}}
