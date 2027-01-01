// Which way to the server? The game lives on several addresses, and a network may block any of them.
// The ways are tried side by side, the quickest open one is used and remembered, and a way that stops working is replaced on the spot.
import {SITES} from './config.js';
const here=typeof location==='undefined'?'':location.origin,own=SITES.find(s=>s.url===here+'/'),K='echoskim.path',LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}return null};
export const ways=[...(!own||own.api?['']:[]),...(/^http:\/\/localhost/.test(here)&&!own?[]:SITES).filter(s=>s.api&&s.url!==here+'/').map(s=>s.url.slice(0,-1))];
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>performance.now();
let cur=null,picking=null;{const k=LS(K);if(k!==null&&ways.includes(k))cur=k;else if(ways.length===1)cur=ways[0]}
export const base=()=>cur??ways[0];export const nameOf=w=>(w||here).replace(/^https?:\/\//,'');
// The addresses the server knows today, so an old copy of the game can still point to a new one.
const URL_OK=/^https:\/\/echoskim[a-z0-9-]*(\.[a-z0-9-]+){2,3}\/$/;
export const sites=()=>{let l=[];try{l=JSON.parse(LS('echoskim.sites'))||[]}catch(e){}return[...new Set([...SITES.map(s=>s.url),...(Array.isArray(l)?l:[]).filter(u=>typeof u==='string'&&URL_OK.test(u))])]};
// Asks one way for a sign of life. A page put there by a network filter is not one. Returns the milliseconds it took.
export async function ping(w,ms=5000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms),a=now();try{const j=await(await fetch(w+'/api/ping',{signal:c.signal,cache:'no-store'})).json();if(j.echoskim!==1)throw new Error('not the game');if(Array.isArray(j.sites))LS('echoskim.sites',JSON.stringify(j.sites.slice(0,12)));return now()-a}finally{clearTimeout(t)}}
const race=(l,gap,f)=>l.length?Promise.any(l.map((w,i)=>sleep(i*gap).then(()=>f(w)).then(()=>w))):Promise.reject(new Error('no way'));
const order=()=>cur===null?ways:[cur,...ways.filter(w=>w!==cur)];
export const use=w=>{if(cur!==w){cur=w;LS(K,w)}};
export function find(not=[]){return picking||=race(order().filter(w=>!not.includes(w)),350,w=>ping(w)).then(w=>{use(w);return w}).finally(()=>{picking=null})}
// One request that finds its own way. Throws an error without a status only when no way is open.
export async function ask(path,body){
  // A connection that hiccups gets one more round before the game says it is offline.
  const lost=[],t0=now(),text=body&&JSON.stringify(body),big=text&&text.length>2e4?Math.min(6e4,6000+text.length/15):0; // a long run takes a slow line a while
  let again=typeof navigator==='undefined'||navigator.onLine!==false,w=cur??await find();
  for(;;){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),(ways.length>lost.length+1?6000:9000)+big);
    try{const r=await fetch(w+path,body?{method:'POST',body:text,signal:c.signal}:{signal:c.signal}),j=await r.json();if(!j||typeof j!=='object'||j.relay)throw new Error('not the game');use(w);return{r,j}}
    catch(e){lost.push(w)}finally{clearTimeout(t)}
    const next=lost.length<ways.length?await find(lost).catch(()=>null):null;if(next!==null){w=next;continue}
    if(!again||now()-t0>7000+big)throw new Error('offline');again=false;lost.length=0;await sleep(700);w=await find().catch(()=>base())}
}
// ---- live connections ----
export const probe=(w,ms=4000)=>new Promise((ok,no)=>{let s;const a=now(),t=setTimeout(()=>end(new Error('slow')),ms),end=e=>{clearTimeout(t);if(s){s.onclose=s.onerror=null;try{s.close()}catch(x){}}e?no(e):ok(now()-a)};
  try{s=new WebSocket((w||here).replace(/^http/,'ws')+'/api/online/echo',['echoskim'])}catch(e){end(e);return}s.onopen=()=>s.send('ping');s.onmessage=e=>end(e.data==='pong'?null:new Error('odd'));s.onerror=s.onclose=()=>end(new Error('closed'))});
let lane=null,laying=null;
// {way, poll}: a live connection where the network allows one, plain requests where it does not, null when nothing is open.
export function line(again){if(again)lane=null;if(lane)return Promise.resolve(lane);
  return laying||=(async()=>{const l=await race(order(),500,w=>probe(w)).then(way=>({way,poll:false}),()=>null)||await find().then(way=>({way,poll:true}),()=>null);lane=l;return l})().finally(()=>{laying=null})}
if(typeof addEventListener!=='undefined')addEventListener('online',()=>{lane=null});
