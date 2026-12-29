import {API_BASE} from './config.js';
import {store,save} from './store.js';
import {weekNo} from './period.js';
const base=API_BASE;let online=true,retry=0;
// must = always try, even right after a failed request. A run's start and result are never skipped.
export async function call(p,body,must){
  if(!must&&!online&&Date.now()<retry)throw new Error('offline');const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(base+p,body?{method:'POST',body:JSON.stringify(body),signal:c.signal}:{signal:c.signal}),j=await r.json();online=true;if(!r.ok)throw Object.assign(new Error(j.error||'Something went wrong'),{status:r.status});return j}
  catch(e){if(!e.status){online=false;retry=Date.now()+20000;throw new Error('Could not reach the server. Check your connection and try again.')}throw e}finally{clearTimeout(t)}
}
const FIX={daily:1,event:1,rival:1},dOf=(m,d)=>FIX[m]?'standard':d,id=()=>store.acct?store.acct.id:'';
export const homeInfo=()=>call('/api/home?id='+id());
const session=()=>{try{const g=JSON.parse(localStorage.getItem('echoskim.google'));return g&&g.s?{s:g.s}:null}catch(e){return null}};
export async function setName(name){let r;try{r=await call('/api/name',{name,auth:store.acct||session()||undefined})}catch(e){if(e.status!==403||!store.acct||store.acct.s)throw e;store.acct=null;r=await call('/api/name',{name})}store.nick=r.name;if(r.auth)store.acct=r.auth;save();return r.name}
let lotNow=null;export const lotOf=()=>lotNow;
export async function startRun(mode,diff){lotNow=null;if(mode==='training')return null;try{const r=await call('/api/start',{mode,diff:dOf(mode,diff),p:id()},true);lotNow=r.fate||null;return r.ticket}catch(e){return null}}
const key=(m,d,day)=>m==='daily'?`daily:${day}`:m==='event'?'event:'+weekNo():`${m}:${dOf(m,d)}`;
export function saveLocal(run,mode,diff,day){
  const k=key(mode,diff,day),l=store.boards[k]=(store.boards[k]||[]);l.push({name:store.nick||'You',score:run.score,wave:run.wave,at:Date.now()});l.sort((a,b)=>b.score-a.score);l.length=Math.min(l.length,20);
  const ds=Object.keys(store.boards).filter(k=>k.startsWith('daily:')).sort();while(ds.length>14)delete store.boards[ds.shift()];save();
}
export const pack=run=>({score:run.score,time:run.time,waves:run.waves,wave:run.wave,grazes:run.grazes,echo:run.echo,phase:run.phase,events:run.events,upgrades:run.upgrades,...(run.curses?{curses:run.curses}:{}),...(run.fate?{fate:run.fate}:{}),...(run.dmg!==undefined?{dmg:run.dmg,lures:run.lures,through:run.through}:{}),...(run.rule!==undefined?{rule:run.rule}:{}),log:run.log});
export async function submit(run,mode,diff,ticket){
  if(!store.acct)return{why:'name'};if(!ticket)return{why:'offline'};
  const body={ticket,auth:store.acct,title:store.title,mode,diff:dOf(mode,diff),run:pack(run)};
  const late=()=>{const l=waiting().filter(x=>x.b.ticket!==ticket);l.push({p:store.acct.id,at:Date.now(),b:{...body,auth:undefined}});keepWaiting(l.slice(-12))};
  try{for(let i=0;;i++)try{return await call('/api/submit',body,true)}catch(e){if(e.status&&e.status<500||i>1)throw e;await new Promise(r=>setTimeout(r,1500+i*2500))}}catch(e){if(e.status===409)return{why:'This run was already submitted'};if(e.status===403&&/nickname/.test(e.message)){store.acct=null;save();return{why:'name'}}if(!e.status||e.status>=500){late();return{why:'Your score is saved on this device and goes to the ranking when the connection is back.'}}return{why:e.message}}
}
// The server gave these runs a ticket when they started, so they can still be checked and ranked for up to six hours.
const PK='echoskim.waiting',waiting=()=>{try{const l=JSON.parse(localStorage.getItem(PK));return Array.isArray(l)?l.filter(x=>x&&x.b&&Date.now()-x.at<6*36e5):[]}catch(e){return[]}},keepWaiting=l=>{try{l.length?localStorage.setItem(PK,JSON.stringify(l)):localStorage.removeItem(PK)}catch(e){}};let sending=null;
export function sendWaiting(){return sending||=(async()=>{await null;let n=0;try{for(const x of waiting()){if(!store.acct||store.acct.id!==x.p)continue;try{await call('/api/submit',{...x.b,auth:store.acct},true);n++}catch(e){if(!e.status||e.status>=500)break}keepWaiting(waiting().filter(y=>y.b.ticket!==x.b.ticket))}}finally{sending=null}return n})()}
export async function top(mode,diff,period,day){try{const r=await call(`/api/top?mode=${mode}&diff=${dOf(mode,diff)}&period=${period}&id=${id()}`);return{global:true,...r}}catch(e){return{global:false,rows:store.boards[key(mode,diff,day)]||[]}}}
export const rivalInfo=()=>call('/api/rival?id='+id());
export const monumentInfo=()=>call('/api/monuments?id='+id());
export const sendWord=(week,words)=>call('/api/word',{auth:store.acct,week,words});
export const sendDecree=rule=>call('/api/decree',{auth:store.acct,rule});
export const sendMessage=message=>call('/api/message',{auth:store.acct,message});
export const report=message=>call('/api/report',{message});
