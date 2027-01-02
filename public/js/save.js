// Checking and combining saves. Pure functions: used at start-up, by cloud sync, by the old-address transfer and by the tests.
import {awardPay} from './awards.js';
const N=(v,max=1e12)=>Number.isFinite(+v)?Math.max(0,Math.min(max,+v)):0,S=(v,l=40)=>typeof v==='string'?v.slice(0,l):'',ID=/^[\w.:-]{1,60}$/,O=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const id=(v,d='')=>typeof v==='string'&&ID.test(v)?v:d,map=(o,f=N)=>{const r={};for(const k of Object.keys(O(o)).slice(0,1500))if(ID.test(k)&&k!=='__proto__')r[k]=f(o[k]);return r};
const EQ=['skin','trail','burst','color','theme'],eqOf=(o,d)=>{const r={};for(const k of EQ)r[k]=id(O(o)[k],d?d[k]:'');return r};
const acct=a=>a&&typeof a==='object'&&id(a.id)&&(id(a.key)||id(a.s))?{id:a.id,...(id(a.key)?{key:a.key}:{}),...(id(a.s)?{s:a.s}:{})}:null;
// Keys the browser or the system keeps for itself: reload, full screen, the next control.
export const TAKEN=/^(F\d+|Tab|ContextMenu|CapsLock|NumLock|ScrollLock|PrintScreen|Meta\w*|OS\w*|Control\w*|Alt\w*|Browser\w*|Launch\w*|Media\w*|Audio\w*|Power|Sleep|WakeUp|Fn\w*)$/;
export const newId=()=>{const a=new Uint8Array(12);crypto.getRandomValues(a);return[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
// Rebuild a save from untrusted data, keeping only known fields with sane types. `def` is a fresh save.
export function clean(j,def){
  j=O(j);const d=def,o=JSON.parse(JSON.stringify(d));
  o.nick=S(j.nick,20);o.acct=acct(j.acct);o.alt=(Array.isArray(j.alt)?j.alt:[]).map(x=>({nick:S(O(x).nick,20),acct:acct(O(x).acct)})).filter(x=>x.acct).slice(0,5);
  for(const k of['xp','coins'])o[k]=Math.floor(N(j[k],1e10));o.own=[...new Set((Array.isArray(j.own)?j.own:[]).filter(x=>id(x)))].slice(0,1000);o.paid=map(j.paid);
  o.eq=eqOf(j.eq,d.eq);o.best=map(j.best);o.stats=map(j.stats,v=>typeof v==='string'?(/^\d{4}-\d\d-\d\d$/.test(v)?v:0):N(v));o.ach=map(j.ach,v=>N(v,9e12));o.aw=map(j.aw);
  for(const k of Object.keys(O(j.boards)).filter(k=>ID.test(k)).slice(0,120))if(Array.isArray(j.boards[k]))o.boards[k]=j.boards[k].slice(0,20).map(x=>({name:S(O(x).name,20),score:N(O(x).score),wave:N(O(x).wave,1e5),at:N(O(x).at,1e14)}));
  for(const k of['daily','weekly','season']){const m=O(O(j.missions)[k]);if(id(m.key))o.missions[k]={key:m.key,prog:map(m.prog),done:map(m.done)}}
  o.world=Math.floor(N(j.world,4));o.tut=!!j.tut;o.title=id(j.title);o.fav=map(j.fav);o.fits=[0,1,2,3].map(i=>Array.isArray(j.fits)&&j.fits[i]?eqOf(j.fits[i],d.eq):null);
  const s=O(j.season);o.season={n:Number.isFinite(s.n)?s.n:-1,xp:N(s.xp)};o.past=ended((Array.isArray(j.past)?j.past:[]).map(O).filter(p=>Number.isInteger(p.n)&&p.n>0).map(p=>({n:p.n,xp:N(p.xp)})));o.chap=map(j.chap);o.mast=map(j.mast);const q=O(j.rest);o.rest={day:/^\d{4}-\d\d-\d\d$/.test(q.day)?q.day:'',n:q.n===undefined?3:N(q.n,9)};
  o.ev=map(j.ev);o.lg=map(j.lg);o.reported=S(j.reported,80);if(j.asked!==undefined)o.asked=N(j.asked);o.mode=id(j.mode,d.mode);o.diff=id(j.diff,d.diff);o.ghost=['world','mine','off'].includes(j.ghost)?j.ghost:d.ghost;
  o.goal=typeof j.goal==='string'&&/^(skin|trail|burst|theme|color):[\w-]{1,40}$/.test(j.goal)?j.goal:'';const gf=O(j.gift);o.gift={day:/^\d{4}-\d\d-\d\d$/.test(gf.day)?gf.day:'',n:Math.floor(N(gf.n,1e6))};
  const c=O(j.set);if(c.reduced===true&&c.fx===undefined)o.set.fx=0; // the old reduced motion switch
for(const k in d.set)if(k==='keys')for(const n in d.set.keys){const v=O(c.keys)[n];if(typeof v==='string'&&/^[A-Za-z0-9]{1,24}$/.test(v))o.set.keys[n]=v}else if(typeof c[k]===typeof d.set[k]&&(typeof c[k]!=='number'||Number.isFinite(c[k])))o.set[k]=typeof c[k]==='string'?S(c[k],12):c[k];
  {const K=o.set.keys,free=(c,n)=>!Object.keys(K).some(x=>x!==n&&K[x]===c);for(const n in K)if(TAKEN.test(K[n]))K[n]=[d.set.keys[n],'KeyC','KeyV','KeyB','KeyN','KeyG','KeyH','KeyJ','KeyK'].find(c=>free(c,n))} // one that was bound before they were refused
  o.lid=id(j.lid)||newId();o.lids=[...new Set([o.lid,...(Array.isArray(j.lids)?j.lids:[]).filter(x=>id(x))])].slice(0,60);o.moved=(Array.isArray(j.moved)?j.moved:[]).filter(x=>id(x)).slice(0,60);o.mt=N(j.mt,1e14);o.v=1;return o;
}
// The seasons that are over: one line each, the newest first, never fewer XP than any copy had.
export const ended=l=>{const m=new Map();for(const p of l)if(p.xp>0)m.set(p.n,Math.max(m.get(p.n)||0,p.xp));return[...m].map(([n,xp])=>({n,xp})).sort((a,b)=>b.n-a.n).slice(0,30)};
export const isFresh=s=>!s.xp&&!(s.stats.runs>0)&&!s.own.length;
// Totals add up, records keep the best.
const MAX=k=>/^(best|run[A-Z]|end|hair)/.test(k)||['maxMult','longest','level','owned','collections','mastTop','seasonTier','seasonSeen','chapters','champion','league'].includes(k);
export const counters=s=>JSON.parse(JSON.stringify({xp:s.xp,stats:s.stats,mast:s.mast,season:s.season,missions:s.missions}));
const earned=s=>s.stats.coinsTotal||0;
export function cost(s,price){let n=0;for(const k of s.own)n+=s.paid[k]??price(k);return n}
/* Combine two saves of one player. a = the other copy (account or old address), b = this device.
   base = counters both copies last agreed on, if known: then only what was added since is added.
   Without a base: copies with a shared origin take the higher value, unrelated ones are summed. */
export function merge(a,b,price,base=null){
  const mode=base?'base':a.lids.some(x=>b.lids.includes(x))?'max':'sum',B=base||{xp:0,stats:{},mast:{},season:{},missions:{}};
  const add=(x=0,y=0,z=0)=>mode==='max'?Math.max(x,y):x+Math.max(0,y-(mode==='base'?z||0:0));
  const maps=(x,y,z={},f)=>{const r={...x};for(const k in y)r[k]=typeof y[k]==='string'||typeof x[k]==='string'?(String(y[k]||'')>String(x[k]||'')?y[k]:x[k]):f&&f(k)?Math.max(x[k]||0,y[k]):add(x[k],y[k],z[k]);return r};
  const most=(x,y)=>{const r={...x};for(const k in y)r[k]=Math.max(r[k]||0,y[k]);return r},newer=b.mt>=a.mt?b:a,o=JSON.parse(JSON.stringify(newer));
  o.xp=add(a.xp,b.xp,B.xp);o.stats=maps(a.stats,b.stats,B.stats,MAX);o.mast=maps(a.mast,b.mast,B.mast);o.own=[...new Set([...a.own,...b.own])];o.paid={...a.paid};for(const k in b.paid)o.paid[k]=Math.min(o.paid[k]??1e9,b.paid[k]);
  o.best=most(a.best,b.best);o.ev=most(a.ev,b.ev);o.lg=most(a.lg,b.lg);o.chap=most(a.chap,b.chap);o.fav={...a.fav,...b.fav};o.ach={...a.ach};for(const k in b.ach)o.ach[k]=Math.min(o.ach[k]||1e14,b.ach[k]);o.aw={...a.aw,...b.aw};
  o.boards={...a.boards};for(const k in b.boards){const seen=new Set();o.boards[k]=[...(a.boards[k]||[]),...b.boards[k]].filter(x=>{const q=x.at+':'+x.score;return!seen.has(q)&&seen.add(q)}).sort((x,y)=>y.score-x.score).slice(0,20)}
  for(const k of['daily','weekly','season']){const x=a.missions[k],y=b.missions[k];o.missions[k]=!x?y:!y?x:x.key!==y.key?(x.key>y.key?x:y):{key:x.key,prog:maps(x.prog,y.prog,B.missions[k]&&B.missions[k].key===x.key?B.missions[k].prog:{}),done:{...x.done,...y.done}};if(!o.missions[k])delete o.missions[k]}
  o.season=a.season.n!==b.season.n?(a.season.n>b.season.n?a.season:b.season):{n:a.season.n,xp:add(a.season.xp,b.season.xp,B.season.n===a.season.n?B.season.xp:0)};
  o.past=ended([...a.past,...b.past,...[a.season,b.season].filter(s=>s.n>0&&s.n<o.season.n)]);
  o.rest=a.rest.day===b.rest.day?{day:a.rest.day,n:Math.min(a.rest.n,b.rest.n)}:a.rest.day>b.rest.day?a.rest:b.rest;
  o.gift=a.gift.day===b.gift.day?{day:a.gift.day,n:Math.max(a.gift.n,b.gift.n)}:a.gift.day>b.gift.day?a.gift:b.gift;o.goal=newer.goal||'';
  o.world=Math.max(a.world,b.world);o.tut=a.tut||b.tut;o.fits=[0,1,2,3].map(i=>newer.fits[i]||a.fits[i]||b.fits[i]);
  // Coins follow from what was earned and what was bought, so nothing is paid twice or lost.
  const gift=s=>Math.max(0,s.coins+cost(s,price)-earned(s)-awardPay(s));o.coins=Math.max(0,Math.round((o.stats.coinsTotal||0)-cost(o,price)+awardPay(o)+Math.max(gift(a),gift(b))));
  o.set=b.set;o.acct=b.acct||a.acct;o.nick=b.acct?b.nick:a.acct?a.nick:b.nick||a.nick;o.alt=[...a.alt,...b.alt];if(a.acct&&b.acct&&a.acct.id!==b.acct.id)o.alt.push({nick:a.nick,acct:a.acct});o.alt=o.alt.filter((x,i,l)=>x.acct.id!==(o.acct||{}).id&&l.findIndex(y=>y.acct.id===x.acct.id)===i);
  o.lid=b.lid;o.lids=[...new Set([...b.lids,...a.lids])].slice(0,60);o.moved=[...new Set([...a.moved,...b.moved])];o.mt=Math.max(a.mt,b.mt);return o;
}
