// The spare address on workers.dev: the same game files (served by Cloudflare itself), and the server for /api.
// It answers /api itself from the same database and the same rooms, so a question costs one request instead of two. Where that is not possible it passes the question on.
import site from '../../worker/index.js';
import {pass,protocols,refuse,allowed} from './core.js';
let own=null,at=0;
// Which accounts have every look is a secret of the main server. It leaves them in the database, where only the two can read them.
async function side(env){
  if(!env.DB||env.PASS)return null;const now=Date.now();if(!own||now-at>3e5||now<at){const r=await env.DB.prepare("SELECT v FROM meta WHERE k='own'").first();if(!r)return null;own=JSON.parse(r.v);at=now}
  return{DB:env.DB,ROOMS:env.ROOMS,HUB:env.HUB,RELAY_KEY:env.RELAY_KEY,ASSETS:env.ASSETS,OWNER_UID:own[0],EXTRA_UIDS:own[1],SIDE:1}}
export default{async fetch(req,env){
  const u=new URL(req.url),ip=req.headers.get('cf-connecting-ip')||'',up=env.UPSTREAM||'https://echoskim.pages.dev';if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  let e=null;try{e=await side(env)}catch(x){console.error('side',x&&x.message)}if(e)return site.fetch(req,e);
  if((req.headers.get('upgrade')||'').toLowerCase()!=='websocket')return pass(req,{up,ip,key:env.RELAY_KEY});
  if(!allowed(req.headers.get('origin')))return refuse('Not allowed',403);const h=new Headers({upgrade:'websocket','sec-websocket-protocol':protocols(req,ip,env.RELAY_KEY).join(', ')});if(req.headers.get('origin'))h.set('origin',req.headers.get('origin'));
  try{return await fetch(up+u.pathname+u.search,{headers:h})}catch(e){return refuse('Server error',502)}}};
