// The local stand-in for a spare address, used by the tests (Deno Deploy itself closes in 2027): the same game files, and the way through to the server for /api, live connections included.
import {pass,protocols,refuse,allowed} from './core.js';
const env=k=>Deno.env.get(k)||'',UP=env('UPSTREAM')||'https://echoskim.pages.dev',KEY=env('RELAY_KEY'),ROOT=new URL(env('SITE_DIR')||'../../site/',import.meta.url);if(env('RELAY_TEST'))globalThis.__relayTest=1;
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',woff:'font/woff',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8',xml:'text/xml; charset=utf-8',json:'application/json'};
const rules=[];{let cur=null;for(const l of(await Deno.readTextFile(new URL('_headers',ROOT)).catch(()=>'')).split('\n')){if(/^\S/.test(l)){cur={p:l.trim().replace(/\*$/,''),all:l.trim().endsWith('*'),h:[]};rules.push(cur)}else if(l.trim()&&cur){const i=l.indexOf(':');cur.h.push([l.slice(0,i).trim(),l.slice(i+1).trim()])}}}
const kept=new Map();
async function file(p,status=200){
  let f=p;if(f.endsWith('/'))f+='index.html';else if(!/\.\w+$/.test(f))f+='.html';if(/\.\.|^\/_|\\/.test(f)||f.includes('%'))return null;
  if(!kept.has(f)){try{const b=await Deno.readFile(new URL('.'+f,ROOT));kept.set(f,{b,tag:'"'+[...new Uint8Array(await crypto.subtle.digest('SHA-1',b))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')+'"'})}catch(e){return null}}
  const h=new Headers({'content-type':T[f.split('.').pop()]||'application/octet-stream','cache-control':'public, max-age=0, must-revalidate'});for(const r of rules)if(r.all?p.startsWith(r.p):p===r.p)for(const[k,v]of r.h)h.set(k,v);const x=kept.get(f);h.set('etag',x.tag);return{b:x.b,h,tag:x.tag,status}}
function live(req,ip){
  const u=new URL(req.url),o=req.headers.get('origin');if(!allowed(o))return refuse('Not allowed',403);
  const l=protocols(req,ip,KEY);if(!l.length)return refuse('Bad request',400,o);const{socket:a,response}=Deno.upgradeWebSocket(req,{protocol:'echoskim',idleTimeout:60}),b=new WebSocket(UP.replace(/^http/,'ws')+u.pathname+u.search,l),wait=[];a.binaryType=b.binaryType='arraybuffer';
  const shut=(w,c,r)=>{try{w.close(c===1000||c>=3000&&c<5000?c:1000+(c===1000?0:2011),r||'')}catch(e){try{w.close()}catch(x){}}};
  b.onopen=()=>{for(const m of wait.splice(0))b.send(m)};a.onmessage=e=>{if(b.readyState===1)b.send(e.data);else if(b.readyState===0&&wait.length<100)wait.push(e.data)};b.onmessage=e=>{if(a.readyState===1)a.send(e.data);else if(a.readyState===0)a.addEventListener('open',()=>a.send(e.data),{once:true})};
  a.onclose=e=>shut(b,e.code);b.onclose=e=>shut(a,e.code,e.reason);a.onerror=()=>shut(b,3011);b.onerror=()=>shut(a,3011);return response}
Deno.serve({port:+env('PORT')||8000,onListen(){}},async(req,info)=>{
  const u=new URL(req.url),ip=info.remoteAddr&&info.remoteAddr.hostname||'';
  if(u.pathname.startsWith('/api/'))return(req.headers.get('upgrade')||'').toLowerCase()==='websocket'?live(req,ip):pass(req,{up:UP,ip,key:KEY});
  if(!['GET','HEAD'].includes(req.method))return new Response('Not found',{status:404});if(/\/index\.html$|\.html$/.test(u.pathname))return Response.redirect(new URL(u.pathname.replace(/(index)?\.html$/,'')+u.search,u.origin.replace(/^http:(?!\/\/localhost)/,'https:')),308);
  const f=await file(u.pathname)||await file('/404',404);if(!f)return new Response('Not found',{status:404});if(f.status===200&&req.headers.get('if-none-match')===f.tag)return new Response(null,{status:304,headers:f.h});
  return new Response(req.method==='HEAD'?null:f.b,{status:f.status,headers:f.h})});
