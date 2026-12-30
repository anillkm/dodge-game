// A second way to the same server: passes /api on, unchanged, to the address that keeps the data. It stores nothing itself.
import {SITES} from '../../public/js/config.js';
const H={'content-type':'application/json; charset=utf-8','cache-control':'no-store'},own=o=>!o||SITES.some(s=>s.url===o+'/')||/^http:\/\/localhost(:\d+)?$/.test(o)&&globalThis.__relayTest;
export const refuse=(e,s,o)=>new Response(JSON.stringify({error:e,relay:1}),{status:s,headers:{...H,...(o?{'access-control-allow-origin':o,vary:'origin'}:{})}});
export const b64=s=>btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
// What reaches the server: only what it needs, and the player's address under our key. Whatever a player wrote into those fields themselves is dropped.
export function headers(req,ip,key){const h=new Headers({'user-agent':'echoskim-relay/1'});for(const k of['content-type','origin'])if(req.headers.get(k))h.set(k,req.headers.get(k));if(key){h.set('x-relay-key',key);h.set('x-relay-ip',ip)}return h}
export const protocols=(req,ip,key)=>[...(req.headers.get('sec-websocket-protocol')||'').split(',').map(s=>s.trim()).filter(s=>s&&!s.startsWith('r.')).slice(0,3),...(key?['r.'+key+'.'+b64(ip)]:[])];
export async function pass(req,{up,ip,key}){
  const u=new URL(req.url),o=req.headers.get('origin');if(!own(o))return refuse('Not allowed',403);if(!['GET','POST'].includes(req.method))return refuse('Not found',404,o);
  let body;if(req.method==='POST'){try{body=await req.arrayBuffer()}catch(e){return refuse('Bad request',400,o)}if(body.byteLength>1e6)return refuse('Too large',413,o)}
  try{const r=await fetch(up+u.pathname+u.search,{method:req.method,headers:headers(req,ip,key),body,redirect:'manual',signal:AbortSignal.timeout(28000)});
    if(!/json/.test(r.headers.get('content-type')||''))return refuse('Server error',502,o);const h=new Headers(H);if(o){h.set('access-control-allow-origin',o);h.set('vary','origin')}return new Response(r.body,{status:r.status,headers:h})}
  catch(e){return refuse('Server error',502,o)}
}
export const allowed=own;
