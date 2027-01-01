// The Throne's Decree: who may choose, when it locks, and that every rule stays playable.
import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {decreeChoices,decreeDefault,DECREE_IDS,dayKey} from '../public/js/period.js';import {DECREES,DIFFS} from '../public/js/content.js';import {CH} from '../public/js/challenges.js';import {Game} from '../public/js/game.js';import {botInput} from '../public/js/bot.js';
(await import('../worker/judge.js')).RULE.loose=true; // these runs are made up; tests/judge.mjs looks at real ones
assert.deepEqual(DECREE_IDS.slice().sort(),Object.keys(DECREES).sort());for(const i of DECREE_IDS)assert.ok(CH[i],i);
const D0=Date.parse('2027-01-04T10:00:00Z');for(let i=0;i<60;i++){const a=decreeChoices(dayKey(D0+i*864e5)),b=decreeChoices(dayKey(D0+(i+1)*864e5));assert.equal(new Set(a).size,3);assert.ok(a.some(x=>!b.includes(x)),'changes every day')}assert.deepEqual(decreeChoices('2026-12-29'),[]);
let now=D0;Date.now=()=>now;const env={DB:fakeD1()},call=async(p,b,ip='1')=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',headers:{'cf-connecting-ip':ip},body:JSON.stringify(b)}:{}),env);return[r.status,await r.json()]};
const reg=async(name,ip)=>(await call('/api/name',{name},ip))[1].auth,A=await reg('Ada','1'),B=await reg('Bora','2'),RUN={score:20000,time:200,waves:4,wave:5,grazes:70,echo:8,phase:4,events:1,upgrades:2,log:[[40,2000,10],[80,5000,25],[120,9000,40],[170,16000,60]]};
const play=async(auth,m,o={})=>{const t=(await call('/api/start',m))[1].ticket;now+=210e3;return call('/api/submit',{...m,ticket:t,auth,run:{...RUN,...o}})},H={mode:'endless',diff:'hairline'},home=async a=>(await call('/api/home?id='+a.id))[1];
await play(A,H);assert.equal((await home(A)).next,undefined,'message first');const T=dayKey(now+864e5),opt=decreeChoices(T);assert.equal((await call('/api/decree',{auth:A,rule:opt[1]}))[0],403);
await call('/api/message',{auth:A,message:'Merhaba'});assert.deepEqual((await home(A)).next,{options:opt,pick:''});assert.equal((await call('/api/decree',{auth:B,rule:opt[1]}))[0],403);assert.equal((await call('/api/decree',{auth:A,rule:DECREE_IDS.find(x=>!opt.includes(x))}))[0],400);
assert.equal((await call('/api/decree',{auth:A,rule:opt[1]}))[0],200);assert.equal((await home(A)).next.pick,opt[1]);
await play(B,H,{score:21000});assert.equal((await call('/api/decree',{auth:A,rule:opt[2]}))[0],403,'the right moved on');assert.equal((await home(A)).next,undefined);await call('/api/message',{auth:B,message:'Selam'});assert.equal((await call('/api/decree',{auth:B,rule:opt[2]}))[0],200);
now+=864e5;const h=await home(A);assert.deepEqual(h.decree,{day:T,rule:opt[2],by:'Bora'});assert.equal(h.champion,null);
assert.equal((await play(A,{mode:'daily',diff:'standard'}))[0],412,'without the rule');assert.equal((await play(A,{mode:'daily',diff:'standard'},{rule:opt[2]}))[0],200);
now+=864e5;const d=(await home(A)).decree;assert.equal(d.rule,decreeDefault(dayKey(now)));assert.equal(d.by,'');
for(const r of DECREE_IDS){const g=new Game({mode:'daily',diff:DIFFS[1],seed:11,mods:[r],headless:true});let i=0;while(g.state!=='over'&&i++<60*240){if(g.state==='upgrade')g.choose(0);else g.update(1/60,botInput(g))}console.log(r,g.wave,Math.round(g.score))}
console.log('decree ok');
