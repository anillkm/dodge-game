// The judge: plays a run again from its tape, with the game's own code, and says what it was really worth. What the page claims is never taken on trust.
import '../public/js/det.js';
import {Game} from '../public/js/game.js';
import {read,unpack} from '../public/js/tape.js';
import {DIFFS} from '../public/js/content.js';
import {watch} from './marks.js';
import {SIM} from '../public/js/simver.js';
export const RULE={loose:false}; // tests only: lets runs without a tape through
const KEYS=['score','time','waves','wave','grazes','echo','phase','events','upgrades'];
// o: mode, diff, seed, world, mods, rival; lim: seconds since the run began, so a tape that is longer than that is not played to its end; way: give back the path for the daily ghost; marks: look for signs of a program (marks.js). Returns the run, how long it was played, and which of the two rare fates the tape asked for.
export function replay(o,bytes){
  let run=null,secs=0,doom=0,grace=false,n=0;const lim=o.lim>=0?o.lim+10:1e9;
  const g=new Game({mode:o.mode,diff:DIFFS.find(d=>d.id===o.diff),seed:o.seed,world:o.world||0,mods:o.mods||[],rival:o.rival?{...o.rival}:undefined,headless:true,record:!!o.way,hooks:{over:r=>{run=r}}});
  const w=o.marks?watch(g):null;
  read(bytes,r=>{if(w)w.seen(r);g.sync(r.beat);g.update(r.dt,r);secs+=r.dt;return!run&&secs<=lim&&++n<=lim*1100},(k,v)=>{if(k===0){if(g.state==='upgrade')g.choose(v)}else if(k===1){doom=v/1e3;g.doom=Math.max(doom,g.t+3)}else if(k===2){grace=true;g.grace=true}return!run});
  const P=run&&g.path&&g.path.b.length?g.path:null;let s='';if(P)for(const x of P.b)s+=String.fromCharCode(x);
  return{run,secs,doom,grace,...(w&&run?{marks:w.end()}:{}),...(P?{path:{w:P.w,p:btoa(s)}}:{})}}
// What the room of the judge answers. Runs inside the Hub object, which has more time to think than a plain request.
export async function sit(o){let b;try{b=await unpack(o.d)}catch(e){return{why:'tape'}}try{return replay(o,b)}catch(e){if(e&&e.message==='tape')return{why:'tape'};throw e}}
export const ask=async(env,id,o)=>{if(!env.HUB)return sit(o);const r=await env.HUB.get(env.HUB.idFromName('judge'+parseInt(id[0],16)%4)).fetch('https://hub/judge',{method:'POST',body:JSON.stringify(o)});if(!r.ok)throw new Error('judge '+r.status);return r.json()};
// t: the ticket. want: what the server itself knows about this run (seed, rules, boss, fate). Returns {run} to rank, or {why, status}.
export async function judge(env,b,t,want,elapsed){
  const p=b.tape;if(!p||typeof p!=='object')return RULE.loose?{run:b.run}:{why:OLD,status:426,kind:'old'};
  if(want.old)return{why:OLD,status:426,kind:'old'}; // a page from before the seeds came from the server
  if(typeof p.d!=='string'||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Number.isInteger(p.world)||p.world<0||p.world>4||p.world&&t.mode!=='adventure')return{why:BAD,status:422,kind:'form'};
  // A run from before an update is played with today's rules. Comes the same out, it counts; if not, nobody can say what it was worth, so it stays on the device and the page is told to reload.
  const bad=kind=>p.v!==SIM?{why:OLD,status:426,kind:'old'}:{why:BAD,status:422,kind};
  if(want.seed!==undefined&&p.seed!==want.seed)return bad('seed');if(want.world!==undefined&&p.world!==want.world)return bad('world');
  const r=await ask(env,t.id,{mode:t.mode,diff:t.diff,seed:p.seed,world:p.world,mods:want.mods||[],rival:want.rival,d:p.d,lim:Math.max(0,elapsed),way:!!want.way,marks:!!want.marks});if(r.why||!r.run)return bad(r.why||(r.secs>elapsed+10?'time':'open'));
  // The rare fates belong to the ticket: nobody gives themselves a second life, or leaves out the hour of death.
  const f=want.fate;if(r.grace&&!(f&&f.grace)||r.doom&&!(f&&f.doom&&Math.abs(r.doom-f.doom)<.01)||f&&f.doom&&!r.doom&&r.run.time>f.doom+15)return bad('fate');
  if(r.secs>elapsed+10)return bad('time');if(KEYS.some(k=>Math.abs((r.run[k]||0)-(b.run[k]||0))>1e-6))return bad('score');
  return{run:{...r.run,rule:b.run.rule},seed:p.seed,path:r.path,marks:r.marks}}
export const BAD='This run could not be confirmed, so it is not ranked.',OLD='The game was updated. Reload the page, then your next run counts.';
