import {ask} from './route.js';
import {store,save} from './store.js';
import {weekNo} from './period.js';
import {SIM} from './simver.js';
import {pack as press} from './tape.js';
let online=true,retry=0;
// must = always try, even right after a failed request. A run's start and result are never skipped.
export async function call(p,body,must){
  if(!must&&!online&&Date.now()<retry)throw new Error('offline');
  try{const{r,j}=await ask(p,body);online=true;if(!r.ok)throw Object.assign(new Error(j.error||'Something went wrong'),{status:r.status,done:j.done});return j}
  catch(e){if(!e.status){online=false;retry=Date.now()+20000;throw new Error('Could not reach the server. Check your connection and try again.')}throw e}
}
const FIX={daily:1,event:1,rival:1},dOf=(m,d)=>FIX[m]?'standard':d,id=()=>store.acct?store.acct.id:'';
export const homeInfo=()=>call('/api/home?id='+id());
const session=()=>{try{const g=JSON.parse(localStorage.getItem('echoskim.google'));return g&&g.s?{s:g.s}:null}catch(e){return null}};
export async function setName(name){let r;const s=session();let key='';for(const x of crypto.getRandomValues(new Uint8Array(24)))key+=x.toString(16).padStart(2,'0'); // the key is made here, so asking twice gives one nickname
  try{r=await call('/api/name',{name,key,auth:store.acct||s||undefined});if(!r.auth&&!store.acct&&s)r.auth={id:r.id,...s}}catch(e){if(e.status!==403||!store.acct||store.acct.s)throw e;store.acct=null;r=await call('/api/name',{name,key})}store.nick=r.name;if(r.auth)store.acct=r.auth;save();return r.name}
let lotNow=null;export const lotOf=()=>lotNow;
export async function startRun(mode,diff){lotNow=null;if(mode==='training')return null;const t0=Date.now(); // a short gap in the connection costs no ticket: the server allows a run to be up to ten seconds older than its ticket
  for(;;)try{const r=await call('/api/start',{mode,diff:dOf(mode,diff),p:id()},true);if(Date.now()-t0>9000)return null;lotNow=r.fate||null;return r.ticket}catch(e){if(e.status&&e.status<500||Date.now()-t0>6500)return null;await new Promise(r=>setTimeout(r,1200))}}
const key=(m,d,day)=>m==='daily'?`daily:${day}`:m==='event'?'event:'+weekNo():`${m}:${dOf(m,d)}`;
export function saveLocal(run,mode,diff,day){
  const k=key(mode,diff,day),l=store.boards[k]=(store.boards[k]||[]);l.push({name:store.nick||'You',score:run.score,wave:run.wave,at:Date.now()});l.sort((a,b)=>b.score-a.score);l.length=Math.min(l.length,20);
  const ds=Object.keys(store.boards).filter(k=>k.startsWith('daily:')).sort();while(ds.length>14)delete store.boards[ds.shift()];save();
}
export const pack=run=>({score:run.score,time:run.time,waves:run.waves,wave:run.wave,grazes:run.grazes,echo:run.echo,phase:run.phase,events:run.events,upgrades:run.upgrades,...(run.curses?{curses:run.curses}:{}),...(run.fate?{fate:run.fate}:{}),...(run.dmg!==undefined?{dmg:run.dmg,lures:run.lures,through:run.through}:{}),...(run.rule!==undefined?{rule:run.rule}:{}),log:run.log});
// The tape of a run on its way to the server, which plays the run again before it ranks it. Made once per run.
export const tapeOf=o=>o.tape?o.sent||=press(o.tape.bytes()).then(d=>({v:SIM,seed:o.seed>>>0,world:o.mode==='adventure'?o.world||0:0,...(o.mode==='rival'&&o.boss?{rival:o.boss}:{}),d})).catch(()=>undefined):Promise.resolve(undefined);
export async function submit(run,mode,diff,ticket,o={}){
  if(!store.acct)return{why:'name'};if(!ticket)return{why:'offline'};
  const body={ticket,auth:store.acct,title:store.title,mode,diff:dOf(mode,diff),run:pack(run),tape:await tapeOf(o)};
  const late=()=>{const l=waiting().filter(x=>x.b.ticket!==ticket);l.push({p:store.acct.id,at:Date.now(),b:{...body,auth:undefined}});keepWaiting(l.slice(-20))};
  try{for(let i=0;;i++)try{return await call('/api/submit',body,true)}catch(e){if(e.status&&e.status<500||i>1)throw e;await new Promise(r=>setTimeout(r,1500+i*2500))}}catch(e){if(e.status===409&&e.done&&e.done.all)return e.done;if(e.status===409)return{why:'This run was already submitted'};if(e.status===403&&/nickname/.test(e.message)){store.acct=null;save();return{why:'name'}}if(!e.status||e.status>=500){late();return{why:e.status===503&&e.message||'Your score is saved on this device and goes to the ranking when the connection is back.'}}return{why:e.message}}
}
// The server gave these runs a ticket when they started, so they can still be checked and ranked for up to thirty hours.
const PK='echoskim.waiting',waiting=()=>{try{const l=JSON.parse(localStorage.getItem(PK));return Array.isArray(l)?l.filter(x=>x&&x.b&&Date.now()-x.at<29*36e5):[]}catch(e){return[]}},
// Tapes are big and a device gives little room, so when it is full the smallest score has to go first.
keepWaiting=l=>{l=[...l];for(;;)try{const s=JSON.stringify(l);if(l.length>1&&s.length>18e5)throw 0;l.length?localStorage.setItem(PK,s):localStorage.removeItem(PK);return}catch(e){if(!l.length)return;let k=0;l.forEach((x,i)=>{if(x.b.run.score<l[k].b.run.score)k=i});l.splice(k,1)}};let sending=null;
export function sendWaiting(){return sending||=(async()=>{await null;let n=0;try{for(const x of waiting()){if(!store.acct||store.acct.id!==x.p)continue;try{await call('/api/submit',{...x.b,auth:store.acct},true);n++}catch(e){if(!e.status||e.status>=500)break}keepWaiting(waiting().filter(y=>y.b.ticket!==x.b.ticket))}}finally{sending=null}return n})()}
export async function top(mode,diff,period,day){try{const r=await call(`/api/top?mode=${mode}&diff=${dOf(mode,diff)}&period=${period}&id=${id()}`);return{global:true,...r}}catch(e){return{global:false,rows:store.boards[key(mode,diff,day)]||[]}}}
export const topTen=(mode,diff,period)=>call(`/api/top?mode=${mode}&diff=${dOf(mode,diff)}&period=${period}&n=10&id=${id()}`);
export const seasonTop=()=>call('/api/season?id='+id());
export const seasonPast=()=>call('/api/season?past=1&id='+id());
// Tells the server which online round just ended. The room itself says what it was worth.
// The room first plays the round again, so the answer may take a moment.
export async function seasonRound(c,no){if(!store.acct||!c)return;for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,i?2000+i*2000:900));try{const r=await call('/api/season/round',{auth:store.acct,c,no},true);if(!r.wait)return r}catch(e){if(e.status&&e.status<500)return}}}
export const rivalInfo=()=>call('/api/rival?id='+id());
export const monumentInfo=()=>call('/api/monuments?id='+id());
export const sendWord=(week,words)=>call('/api/word',{auth:store.acct,week,words});
export const sendDecree=rule=>call('/api/decree',{auth:store.acct,rule});
export const sendMessage=message=>call('/api/message',{auth:store.acct,message});
export const report=message=>call('/api/report',{message});
// Tells the server which title is worn now, once per change. It works for every sign-in and device, because the last thing told is remembered per player.
export async function wearTitle(){const p=store.acct&&store.acct.id;if(!p||!store.nick)return null;const t=store.title||'',k=p+':'+t;let was='';try{was=localStorage.getItem('echoskim.worn')}catch(e){}if(was===k)return null;const r=await call('/api/title',{auth:store.acct,title:t},true);try{localStorage.setItem('echoskim.worn',k)}catch(e){}return r}
