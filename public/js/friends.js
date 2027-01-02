// Friend challenges, ghosts, leagues and the anonymous end-of-run counter.
import {call,pack,tapeOf} from './leaderboard.js';
import {store,today} from './store.js';
import {SITE} from './config.js';
import {base} from './route.js';
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){}return null};
export const guest=()=>{let g=LS('echoskim.guest');if(!/^[a-f0-9]{32}$/.test(g||'')){const a=new Uint8Array(16);crypto.getRandomValues(a);g=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');LS('echoskim.guest',g)}return g};
const meNow=()=>store.acct?{auth:store.acct}:{guest:guest()};
// ---- friend challenges ----
export const duelList=()=>(LS('echoskim.duels')||[]).filter(d=>d&&/^\w{10}$/.test(d.id)&&Date.now()-d.at<60*864e5);
const remember=d=>LS('echoskim.duels',[d,...duelList().filter(x=>x.id!==d.id)].slice(0,20));
export const duelLink=id=>SITE+'?c='+id;
export const duelInfo=id=>call(`/api/duel?id=${encodeURIComponent(id)}&${store.acct?'p='+store.acct.id:'g='+guest()}`);
export async function duelCreate(run,o,ticket){if(!ticket)throw new Error('You were offline when this run started, so it cannot be shared.');const r=await call('/api/duel',{...meNow(),ticket,run:pack(run),tape:await tapeOf(o),seed:o.seed,world:o.world||0,mods:o.mods||[]});remember({id:r.id,mode:o.mode,diff:o.diff,at:Date.now(),mine:1});return r.id}
export async function duelRun(run,o,ticket){if(!ticket)throw new Error('You were offline when this run started, so it does not count for the challenge.');await call('/api/duel/run',{...meNow(),id:o.duel.id,ticket,run:pack(run),tape:await tapeOf(o)});remember({id:o.duel.id,mode:o.mode,diff:o.diff,at:Date.now()});return duelInfo(o.duel.id)}
export const duelParam=()=>{const m=location.search.match(/[?&]c=(\w{10})(?:&|$)/);if(!m)return null;history.replaceState(null,'',location.pathname+location.search.replace(/([?&])c=\w{10}&?/,'$1').replace(/[?&]$/,''));return m[1]};
// ---- ghosts ----
const pack64=b=>{let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s)};
export function unpack(path,name){try{const b=Uint8Array.from(atob(path.p),c=>c.charCodeAt(0)),at=[];let n=0;for(const k of path.w){at.push(n);n+=k}return b.length>=n*2&&n?{w:path.w,at,b,name}:null}catch(e){return null}}
let world={at:0,day:'',g:null};
export async function loadGhost(){if(world.day===today()&&Date.now()-world.at<12e4)return world.g;try{const r=await call('/api/ghost');world={at:Date.now(),day:today(),g:r.none?null:{...r}}}catch(e){world={...world,at:Date.now()}}return world.g}
export const myGhost=()=>{const g=LS('echoskim.ghost');return g&&g.day===today()?g:null};
export function ghostFor(){if(store.ghost==='off')return null;if(store.ghost==='mine'){const g=myGhost();return g?unpack(g.path,store.nick||''):null}return world.day===today()&&world.g?unpack(world.g.path,world.g.name):null}
export const packPath=p=>({w:p.w,p:pack64(p.b)});
export function keepGhost(path,score,day){const g=myGhost();if(day===today()&&(!g||score>g.score))LS('echoskim.ghost',{day,score,path})}
export const freshGhost=()=>{world.at=0;return loadGhost()}; // the server took this run as the ghost of the day
// ---- leagues ----
export const bondTop=p=>call('/api/bond?p='+p+'&id='+(store.acct?store.acct.id:''));
export const league=()=>call('/api/league?id='+(store.acct?store.acct.id:''));
// ---- balance counter: mode, difficulty, world, wave and cause. Nothing about the player ----
export const count=(run,o,cause)=>{fetch(base()+'/api/end',{method:'POST',keepalive:true,body:JSON.stringify({mode:o.mode,diff:['daily','event','rival'].includes(o.mode)?'standard':o.diff,world:run.world,wave:run.wave,cause,secs:Math.round(run.time)})}).catch(()=>{})};
