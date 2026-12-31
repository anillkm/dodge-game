// How many people are here, and the open rooms. A quiet line that signs every 45 seconds, or one small request a minute where live lines are blocked.
// The game never waits for it. When the server asks for rest the numbers simply go away.
import {line as lane} from './route.js';
import {call} from './leaderboard.js';
export const crowd={n:null,on:null,list:null,change:null};
const K='echoskim.dev';let id='';
// A random number for this device, so that two open tabs count once. It says nothing about who you are.
export const device=()=>{if(id)return id;try{id=localStorage.getItem(K)||''}catch(e){}if(!/^[a-z0-9]{16}$/.test(id)){id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>(x%36).toString(36)).join('');try{localStorage.setItem(K,id)}catch(e){}}return id};
const enc=o=>btoa(JSON.stringify(o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let ws=null,going=false,see=false,tries=0,timer=0,beat=0,way=null,bye=0;
const tell=()=>crowd.change&&crowd.change(),set=o=>{for(const k of['n','on'])if(o[k]!==undefined)crowd[k]=Number.isInteger(o[k])?o[k]:null;if(Array.isArray(o.l))crowd.list=o.l;tell()};
const next=ms=>{clearTimeout(timer);timer=setTimeout(go,ms)};
async function go(){
  if(going||ws||document.hidden)return;clearTimeout(timer);going=true;
  try{const l=await lane();if(!l)throw 0;way=l;if(document.hidden)return;
    if(l.poll){const r=await call('/api/online/here',{d:device(),see:see?1:0},true);tries=0;set({n:r.n,on:r.on,l:r.l});next(Math.max(8,r.w||60)*1000);return}
    const w=ws=new WebSocket((l.way||location.origin).replace(/^http/,'ws')+'/api/online/crowd',['echoskim','a.'+enc({d:device()})]);let rest=0;
    w.onopen=()=>{tries=0;if(see)w.send('{"t":"see","v":1}');clearInterval(beat);beat=setInterval(()=>{if(w.readyState!==1)return;if(performance.now()-w.heard>1e5){w.close();return}w.send('ping')},45e3);w.heard=performance.now()};
    w.onmessage=e=>{w.heard=performance.now();if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.t==='now')set(m);else if(m.t==='list')set({l:m.l});else if(m.t==='rest')rest=m.w};
    w.onclose=()=>{if(ws!==w)return;ws=null;clearInterval(beat);if(!document.hidden)next(rest?rest*1000:Math.min(3e5,4000*2**Math.min(7,tries++)))}}
  catch(e){crowd.n=crowd.on=null;tell();next(Math.min(3e5,8000*2**Math.min(6,tries++)))}finally{going=false}}
// The list of rooms is only sent while somebody looks at it.
export function look(v){if(see===v)return;see=v;if(!v)crowd.list=null;if(ws&&ws.readyState===1)ws.send(JSON.stringify({t:'see',v:v?1:0}));else if(v&&way&&way.poll){clearTimeout(timer);go()}else if(v&&!ws)go()}
const leave=()=>{clearTimeout(timer);clearInterval(beat);if(ws){const w=ws;ws=null;try{w.close(1000)}catch(e){}}else if(way&&way.poll){try{fetch((way.way||'')+'/api/online/here',{method:'POST',keepalive:true,body:JSON.stringify({d:device(),bye:1})}).catch(()=>{})}catch(e){}}};
export function start(){
  setTimeout(go,2200);document.addEventListener('visibilitychange',()=>{clearTimeout(bye);if(document.hidden)bye=setTimeout(leave,40e3);else if(!ws)go()});
  addEventListener('pagehide',leave);addEventListener('pageshow',e=>{if(e.persisted)go()});addEventListener('online',()=>{tries=0;if(!ws)next(500)})}
