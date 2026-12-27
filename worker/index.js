// Cloudflare Worker: serves the site and keeps the global leaderboard in D1.
import {checkName} from '../js/names.js';
const MODES={adventure:1,endless:1,rush:1,bossrush:1,daily:1},DIFF={calm:.6,standard:1,sharp:1.5,brutal:2.2,hairline:3.2};
const H={'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type'};
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H}),no=(e,s=400)=>out({error:e},s);
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
let secret=null;
async function setup(db){
  if(secret)return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS scores(board TEXT NOT NULL,name TEXT NOT NULL,key TEXT NOT NULL,score INTEGER NOT NULL,wave INTEGER NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(board,key))'),
    db.prepare('CREATE INDEX IF NOT EXISTS top ON scores(board,score DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS used(id TEXT PRIMARY KEY,at INTEGER NOT NULL)'),
    db.prepare('INSERT OR IGNORE INTO meta(k,v) VALUES(?,?)').bind('secret',crypto.randomUUID()+crypto.randomUUID()),
  ]);
  secret=(await db.prepare('SELECT v FROM meta WHERE k=?').bind('secret').first()).v;
}
async function sign(t){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(t)))}
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const dayOf=t=>new Date(t).toISOString().slice(0,10);
export const board=(m,d,day)=>m==='daily'?'daily:'+day:m+':'+d;
// A run has to be possible: enough real time passed, and no more points than its own numbers allow.
export function plausible(r,mode,diff,elapsed){
  const f=['score','time','waves','wave','grazes','echo','phase','events'];if(!r||f.some(k=>!Number.isFinite(r[k])||r[k]<0))return'Bad run data';
  if(r.time>elapsed+4)return'Run is longer than the time since it started';
  if(r.grazes>r.time*9+20||r.phase>r.time*8+20||r.echo>r.grazes)return'Too many grazes for the time played';
  if(r.waves>r.time/8+2||mode==='rush'&&(r.time>75||r.waves>1))return'Too many waves for the time played';
  const mul=(mode==='daily'?1:DIFF[diff])*1.53*2;
  const max=mul*10*(10*r.time+240*(r.grazes-r.echo)+840*r.echo+450*r.phase+600*r.events)+mul*(r.waves*(2500+60*(r.wave+1))*4)+500;
  return r.score>max?'Score is too high for this run':null;
}
async function api(req,env,url){
  if(req.method==='OPTIONS')return new Response(null,{headers:H});const db=env.DB;if(!db)return no('No database',503);await setup(db);const now=Date.now();
  if(url.pathname==='/api/top'){
    const m=url.searchParams.get('mode'),d=url.searchParams.get('diff'),day=url.searchParams.get('day')||dayOf(now);if(!MODES[m]||!DIFF[d]||!/^\d{4}-\d\d-\d\d$/.test(day))return no('Unknown board');
    const r=await db.prepare('SELECT name,score,wave FROM scores WHERE board=? ORDER BY score DESC,at ASC LIMIT 50').bind(board(m,d,day)).all();return out({rows:r.results});
  }
  if(req.method!=='POST')return no('Not found',404);
  const text=await req.text();if(text.length>2000)return no('Too large',413);let b;try{b=JSON.parse(text)}catch(e){return no('Bad JSON')}
  if(!b||!MODES[b.mode]||!DIFF[b.diff])return no('Unknown mode');
  if(url.pathname==='/api/start'){const t=[crypto.randomUUID(),now,b.mode,b.diff].join('.');return out({ticket:t+'.'+await sign(t)})}
  if(url.pathname==='/api/submit'){
    const p=String(b.ticket||'').split('.');if(p.length!==5||!same(await sign(p.slice(0,4).join('.')),p[4]))return no('Bad ticket',403);
    const[id,ts,m,d]=p;if(m!==b.mode||d!==b.diff)return no('Ticket is for another mode',403);if(now-ts>6*36e5)return no('Ticket expired',403);
    const nm=checkName(b.name);if(!nm.ok)return no(nm.why);const why=plausible(b.run,m,d,(now-ts)/1000);if(why)return no(why,422);
    const first=await db.prepare('INSERT OR IGNORE INTO used(id,at) VALUES(?,?)').bind(id,now).run();if(!first.meta.changes)return no('This run was already submitted',409);
    const bd=board(m,d,dayOf(+ts)),s=Math.floor(b.run.score);
    await db.batch([
      db.prepare('INSERT INTO scores(board,name,key,score,wave,at) VALUES(?,?,?,?,?,?) ON CONFLICT(board,key) DO UPDATE SET score=excluded.score,wave=excluded.wave,name=excluded.name,at=excluded.at WHERE excluded.score>scores.score').bind(bd,nm.name,nm.name.toLowerCase(),s,Math.floor(b.run.wave),now),
      db.prepare('DELETE FROM used WHERE at<?').bind(now-12*36e5)]);
    const r=await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE board=? AND score>?').bind(bd,s).first();return out({rank:r.n+1});
  }
  return no('Not found',404);
}
export default{async fetch(req,env){const url=new URL(req.url);if(url.pathname.startsWith('/api/')){try{return await api(req,env,url)}catch(e){console.error(e);return no('Server error',500)}}return env.ASSETS.fetch(req)}};
