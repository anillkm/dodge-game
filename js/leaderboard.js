import {API_BASE,HAS_SAME_ORIGIN_API} from './config.js';
import {store,save} from './store.js';
const base=API_BASE?API_BASE.replace(/\/$/,''):HAS_SAME_ORIGIN_API?'':null;let online=base!==null;
const call=async(p,o)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(base+p,{...o,signal:c.signal});const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error||'failed'),{status:r.status});return j}finally{clearTimeout(t)}};
export const isOnline=()=>online;
export async function startRun(mode,diff){if(!online||mode==='training')return null;try{return(await call('/api/start',{method:'POST',body:JSON.stringify({mode,diff})})).ticket}catch(e){if(!e.status)online=false;return null}}
const key=(m,d,day)=>m==='daily'?`daily:${day}`:`${m}:${d}`;
export function saveLocal(run,mode,diff,day){
  const k=key(mode,diff,day),l=store.boards[k]=(store.boards[k]||[]);l.push({name:store.nick||'You',score:run.score,wave:run.wave,at:Date.now()});l.sort((a,b)=>b.score-a.score);l.length=Math.min(l.length,20);
  const ds=Object.keys(store.boards).filter(k=>k.startsWith('daily:')).sort();while(ds.length>14)delete store.boards[ds.shift()];save();return l.findIndex(x=>x.score===run.score)+1;
}
export async function submit(run,mode,diff,day,ticket){
  const local=saveLocal(run,mode,diff,day);if(!online||!ticket||!store.nick)return{local};
  try{const r=await call('/api/submit',{method:'POST',body:JSON.stringify({ticket,name:store.nick,mode,diff,day,run:{score:run.score,time:run.time,waves:run.waves,wave:run.wave,grazes:run.grazes,echo:run.echo,phase:run.phase,events:run.events}})});return{local,rank:r.rank}}catch(e){return{local,error:e.message}}
}
export async function top(mode,diff,day){
  if(online)try{const r=await call(`/api/top?mode=${mode}&diff=${diff}&day=${day}`);return{global:true,rows:r.rows}}catch(e){if(!e.status)online=false}
  return{global:false,rows:store.boards[key(mode,diff,day)]||[]};
}
