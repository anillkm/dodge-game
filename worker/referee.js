// The referee of the online rooms: plays a round again from the tape of one player, with the seed, the attacks and the messages the ROOM knows, and says whether that player's claim is true.
import '../public/js/det.js';
import {NetGame} from '../public/js/netgame.js';
import {BossGame} from '../public/js/bossgame.js';
import {BondGame} from '../public/js/bondgame.js';
import {asleep} from '../public/js/bond.js';
import {read,spot,unplace,unpack} from '../public/js/tape.js';
import {DIFFS} from '../public/js/content.js';
import {END} from '../public/js/hunt.js';
export const LONG=120*60*30,PARTS=40,PART=12000; // rounds of up to half an hour are played again (about 2.5 ms for a second of play). A tape comes in parts, so that it never blocks a slow line
const LATE=4200,CAST=600; // ticks a message of the room may be late: a tunnel of half a minute; an attack of the boss only five seconds
const fail=why=>{throw new Error('!'+why)};
// o: mode, kind, diff, drill, seed, mods, lot: as the room dealt them. led, gos, casts: what it told the players. hunt: see worker/hunt.js.
// claim: {tick, out, win, score, time, wave}, or {till} for somebody still alive when a hunt ended. dmg: what was counted for them. way: [[tick, x, y, dmg]] as the others saw it, from: since when the room remembers. lord: [[tick, x, y]] of the boss.
export function replayNet(o,bytes){
  const c=o.claim,duo=o.bond,till=c.till??c.tick;if(!(till>=0&&till<=LONG))return{ok:false,why:'long'};
  let over=false,g=null,n=0,lim,at=[0,0],lord=null,pics=0,time=0,jolt=0,stands=0,led=0,gos=0,casts=0,w=0,miss=0,adrift=0,seen=0;let mt=0;const mates=[],got=new Set(),L=new Map(o.led.map(e=>[e.tick,e])),G=new Map(o.gos.map(e=>[e.no,e])),C=new Map((o.casts||[]).map(e=>[e.i,e])),once=k=>{if(got.has(k))fail('twice');got.add(k)};
  g=new(duo?BondGame:o.hunt?BossGame:NetGame)({...(duo?{bond:{...duo,seen:null}}:{}),mode:o.mode,kind:o.kind,diff:DIFFS.find(d=>d.id===o.diff),world:0,drill:o.drill,drillK:1.2,seed:o.seed,mods:o.mods,doom:o.lot&&o.lot.doom,grace:o.lot&&o.lot.grace,headless:true,settings:{},...(o.hunt?{hunt:{...o.hunt,casts:[],role:'run'}}:{}),net:{tick:()=>0,others:()=>[],one:()=>null}});
  // A picture is played when the next thing on the tape is known: how many steps it really made comes after it.
  let wait=null;const flush=()=>{
    if(!wait||over)return;const{r,n,lord}=wait,t=g.tick;wait=null;if(++pics>till*5+4000)fail('pictures');g.lim=lim??2400;lim=undefined;g.due=n?t+n-1:.5;if(!t&&n===1)g.due=.5;g.way=lord?[lord[0]/8,lord[1]/8,t+n-1]:null;
    const began=g.began;g.update(Math.min(.05,r.dt),r,0,r.dt);if(o.hunt&&!began&&g.began&&n>960)fail('late'); // a player who comes in the middle has not played the beginning
    if(n)time+=Math.min(r.dt,.1);if(g.jolt)jolt+=g.steps;if(g.out&&(!o.hunt||g.out.tick<till-180)||g.tick>=till)over=true;
    if(o.hunt&&lord&&n>1&&o.lord.length&&g.tick>600){stands++;if(!near(o.lord,g.tick,lord[0]/8,lord[1]/8))adrift++}
    // The places the others saw are the places of the tape.
    const p=g.player,W=o.way;while(w<W.length&&W[w][0]<=g.tick){const s=W[w];if(s[0]===g.tick){if(Math.abs(p.x-s[1])<.1&&Math.abs(p.y-s[2])<.1&&g.dmgOut>=s[3]-.2){seen++;w++;continue}break}miss++;w++}};
  read(bytes,r=>{flush();wait={r,n,lord};return!over},(k,v)=>{
    if(k===6){if(v>2400||!wait)fail('steps');lim=v;flush();return!over}
    if(k===5){flush();n=v;return!over}if(k===10){flush();at=spot(v,at);lord=at;return!over}if(k===4)return;flush();if(over)return false;
    if(k===0){if(g.state!=='upgrade'||!g.choices[v])fail('card');g.choose(v)}
    else if(k===7){const e=L.get(v);if(!e)fail('led');once('l'+v);led++;if(g.tick>e.tick+LATE)fail('led late');g.ledger.push({...e})}
    else if(k===8){const e=G.get(v);if(!e)fail('go');once('g'+v);gos++;g.go(e.no,e.tick)}
    else if(k===9){const e=C.get(v);if(!e)fail('cast');once('c'+v);casts++;if(g.tick>e.tick+CAST)fail('cast late');g.cast(e)}
    else if(k===11&&duo){const[d,x,y]=unplace(v);mt+=d;g.mate(mt,x,y);mates.push(mt,x,y)}else fail('event');return!over},duo?11:10);
  flush();
  const t=g.tick,R=c.till===undefined?(g.out?g.out.run:g.result(false)):null;
  if(duo){const w=pair(o,g,t,mates);if(w)return{ok:false,why:w}}else if(c.till!==undefined){if(t<Math.min(END,c.till)-180)return{ok:false,why:'short'};if(g.out&&g.out.tick<Math.min(END,c.till)-180)return{ok:false,why:'dead'}}
  else if(c.out?!g.out||g.out.tick!==c.tick||!!g.out.win!==!!c.win:!!g.out||t!==c.tick)return{ok:false,why:'tick'};
  else if(!o.hunt&&(R.score!==c.score||Math.abs(R.time-c.time)>1e-6||R.wave!==c.wave))return{ok:false,why:'score'};
  if(time*120>t*1.04+120)return{ok:false,why:'time'};if(jolt>t*.15+240)return{ok:false,why:'jolts'};
  if(o.dmg>g.dmgOut+.6)return{ok:false,why:'damage'};if(miss>2+o.way.length*.03)return{ok:false,why:'places'};if(adrift>30+stands*.05)return{ok:false,why:'boss'};
  {let a=Math.min(o.from||0,t);for(const s of[...o.way.filter(s=>s[0]>=a&&s[0]<=t),[t]]){if(s[0]-a>LATE)return{ok:false,why:'silent'};a=s[0]}}
  for(const e of o.led)if(e.tick<t-LATE&&!got.has('l'+e.tick))return{ok:false,why:'led missing'};for(const e of o.casts||[])if(e.tick<t-CAST&&!got.has('c'+e.i))return{ok:false,why:'cast missing'};
  return{ok:true,tick:t,pics,own:Math.round(time*120-t),jolt}}
// A round of two: the partner's places on the tape are the ones the room passed on, and every fall and every hit on the core was said aloud.
function pair(o,g,t,mates){
  if(t<o.claim.till-180)return'short';const S=new Map(),l=o.bond.seen,log=o.casts||[];for(let i=0;i<l.length;i+=3)S.set(l[i],l[i+1]*65536+l[i+2]);let bad=0,have=0;
  for(let i=0;i<mates.length;i+=3)if(mates[i]>=(o.from||0)&&l.length<6e4){if(S.get(mates[i])!==mates[i+1]*65536+mates[i+2])bad++;else have++}if(bad)return'partner';
  let all=0;for(const k of S.keys())if(k<t-240)all++;if(have<all*.9-60)return'partner missing';if(g.spared>t*.04+600)return'away';
  for(const c of g.said)if(c.tick<=o.claim.till-12){if(c.k==='core'?!asleep(log,c.tick):!log.some(e=>e.k==='fall'&&e.slot===o.bond.slot&&e.at===c.tick))return c.k}
  return''}
// Was the boss here at about this time? On the screens of the others it is a little behind.
function near(l,t,x,y){let lo=0,hi=l.length;while(lo<hi){const m=lo+hi>>1;l[m][0]<=t+30?lo=m+1:hi=m}for(let i=lo-1,first=true;i>=0&&(first||l[i][0]>=t-360);i--,first=false)if(Math.hypot(l[i][1]-x,l[i][2]-y)<36)return true;return false}
export async function sitNet(o){try{return replayNet(o,await unpack(o.d))}catch(e){const m=e&&e.message||'';if(m==='tape'||m[0]==='!')return{ok:false,why:m};console.error('referee',m);return{ok:false,why:'broken'}}}
export const ask=async(env,code,o)=>{if(!env||!env.HUB)return sitNet(o);const r=await env.HUB.get(env.HUB.idFromName('judge'+(code.charCodeAt(0)+code.charCodeAt(1))%4)).fetch('https://hub/referee',{method:'POST',body:JSON.stringify(o)});if(!r.ok)throw new Error('referee '+r.status);return r.json()};
