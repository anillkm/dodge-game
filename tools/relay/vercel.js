// The spare address on Vercel: the files are served by Vercel itself, this small function is the way through to the server for /api.
// It cannot hold a live connection. It says so at once, and the game goes on over ordinary HTTPS requests.
import {pass,refuse} from './core.js';
export default async function(req){
  const u=new URL(req.url),p=u.searchParams.get('__p');if(p!==null){u.searchParams.delete('__p');u.pathname='/api/'+p}
  if(!u.pathname.startsWith('/api/'))return refuse('Not found',404);if((req.headers.get('upgrade')||'').toLowerCase()==='websocket')return refuse('No live connections here',426);
  // Vercel writes x-real-ip itself and drops whatever the visitor put there.
  const r={url:u.href,method:req.method,headers:req.headers,arrayBuffer:()=>req.arrayBuffer()};return pass(r,{up:'https://echoskim.pages.dev',ip:req.headers.get('x-real-ip')||'',key:process.env.RELAY_KEY||''})}
