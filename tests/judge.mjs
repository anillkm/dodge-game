// A ranked run is played again by the server. Honest runs of every mode pass, a page that was tampered with never does.
import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {fakeDO} from './do.mjs';import {Room,Hub} from '../worker/online.js';import {Game} from '../public/js/game.js';import {Tape,pack,unpack,read} from '../public/js/tape.js';import {pack as sum} from '../public/js/leaderboard.js';import {botInput} from '../public/js/bot.js';import {DIFFS,WEEKLY} from '../public/js/content.js';import {SIM,SINCE} from '../public/js/simver.js';import {hash} from '../public/js/rng.js';import {weekNo,dayKey} from '../public/js/period.js';import {now as print} from '../tools/simver.mjs';import {sit} from '../worker/judge.js';
assert.equal(SIM,print(),'the rules changed: run node tools/simver.mjs');
const real=Date.now,day=864e5;let shift=Math.max(0,SINCE-real())+2*day;Date.now=()=>real()+shift;const D=fakeDO({Room,Hub}),env={DB:fakeD1(),ROOMS:D.ns('Room'),HUB:D.ns('Hub'),ASSETS:{fetch:()=>new Response('x')}};
let ip=1;const call=async(p,b)=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',body:JSON.stringify(b),headers:{'cf-connecting-ip':'10.0.0.'+(ip++%250)}}:{}),env);return[r.status,await r.json()]};
const ada=(await call('/api/name',{name:'Ada'}))[1].auth,FIX=['daily','event','rival'];
// Plays as the page does. hack: what somebody typed into the console.
async function play(m,{hack,diff='standard',n=0,touch=false,seed,before,secs=70,tok}={}){
  tok||=m==='daily'||seed!==undefined?null:(await call('/api/home'))[1].token;const s=(await call('/api/start',{mode:m,diff,...(tok?{s:tok.t}:{})}))[1],o={mode:m,diff:FIX.includes(m)?'standard':diff,world:0,seed:m==='daily'?hash('echoskim'+dayKey()):seed??tok.seed,mods:m==='event'?WEEKLY[weekNo()%8].mods:m==='daily'?[(await call('/api/home'))[1].decree.rule]:[]},boss=m==='rival'?(({kind,hp,max,rage})=>({kind,hp,max,rage}))((await call('/api/rival'))[1]):undefined,tape=new Tape();
  let run=null;const inp={mx:0,my:0,focus:false,dash:false,target:null,source:'touch',onDash:touch?p=>{inp.target={x:p.x,y:p.y}}:null},g=new Game({...o,diff:DIFFS.find(d=>d.id===o.diff),rival:boss&&{...boss},tape,settings:{},hooks:{over:r=>run=r}});if(s.fate)g.lot(s.fate);if(before)before(g);
  for(let f=0,b=0;f<2e5&&!run;f++){if(hack&&f<3000)hack(g,f);if(g.state==='upgrade'){g.choose(f%3);continue}const dt=1/60+(f%7-3)*1e-4,i=g.t<secs?botInput(g):{mx:0,my:0};if(touch)inp.target={x:g.player.x+i.mx*40,y:g.player.y+i.my*40};else{inp.mx=i.mx;inp.my=i.my}inp.dash=!!i.dash;b+=dt*2;g.play(dt,inp,f%2?b:null,0,dt)}
  return{ticket:s.ticket,run:sum(run),rule:o.mods[0],o,boss,tape:{v:SIM,seed:o.seed,world:0,...(boss?{rival:boss}:{}),d:await pack(tape.bytes())}}}
const send=(r,x={})=>{shift+=Math.ceil(r.run.time*1e3)+5e4;return call('/api/submit',{ticket:r.ticket,auth:ada,mode:r.o.mode,diff:r.o.diff,run:r.o.mode==='daily'?{...r.run,rule:r.rule}:r.run,tape:r.tape,...x})},no=async(r,why,x)=>{const[c,j]=await send(r,x);assert.equal(c,422,why+' '+JSON.stringify(j));assert.match(j.error,/could not be confirmed/)};
// Honest runs, keys and touch, in every ranked mode.
for(const m of['endless','adventure','rush','bossrush','daily','event','rival'])for(const touch of[false,true]){const r=await play(m,{touch}),[c,j]=await send(r);assert.equal(c,200,m+' '+JSON.stringify(j));assert.ok(j.all>=1)}
// The console: ten times the multiplier, no more hits, more health, a pushed score, slow attacks, a second life, a card that was not offered.
await no(await play('endless',{hack:g=>{g.mult=10}}),'multiplier');
await no(await play('endless',{diff:'hairline',hack:g=>{g.inv=9}}),'nobody can hit');
await no(await play('endless',{diff:'hairline',hack:g=>{g.hp=Math.max(g.hp,3)},secs:5}),'immortal');
await no(await play('endless',{hack:(g,f)=>{if(f===300)g.score+=500}}),'pushed score');
await no(await play('endless',{diff:'hairline',hack:g=>{g.s.haz=.3}}),'slow attacks');
await no(await play('endless',{before:g=>g.lot({grace:true})}),'a second life of its own');
{const r=await play('endless');r.run.score+=1;await no(r,'one point more')}
{const r=await play('endless');r.tape.seed^=1;await no(r,'another seed')}
{const r=await play('endless');r.tape.d=(await play('endless')).tape.d;await no(r,'another tape')}
{const r=await play('endless');r.tape.d='r'+btoa('nonsense');await no(r,'no tape at all')}
{const r=await play('rival');r.tape.rival={...r.boss,hp:1};await no(r,'a weaker boss')}
{const r=await play('daily',{}),q=await play('endless');r.tape.seed=q.tape.seed;r.tape.d=q.tape.d;r.run=q.run;await no(r,'an easier day')}
// Without a tape, or with one from other rules, nothing is ranked and the page says what to do.
{const r=await play('endless'),[c,j]=await send(r,{tape:undefined});assert.equal(c,426);assert.match(j.error,/Reload/)}
// The same play cannot be sent twice, not even with a new ticket.
{const r=await play('endless');assert.equal((await send(r))[0],200);assert.equal((await send(r))[0],409);const t=(await call('/api/start',{mode:'endless',diff:'standard'}))[1].ticket;assert.equal((await send({...r,ticket:t}))[0],426)}
// The seed comes from the server: one somebody looked for at home is never ranked, in no mode, and one token is good for one run.
{const tok=async()=>(await call('/api/home'))[1].token,T=await tok();assert.match(T.t,/^[a-f0-9]{32}\.\d+\.[a-f0-9]{64}$/);assert.ok(Number.isInteger(T.seed)&&T.seed>=0&&T.seed<2**32);
 for(const m of['endless','adventure','rush','bossrush','event','rival']){const r=await play(m,{seed:12345,secs:20});const[c,j]=await send(r);assert.equal(c,426,m);assert.match(j.error,/Reload/);const q=await play(m,{tok:{...await tok(),seed:777},secs:20});await no(q,'an easier seed in '+m)}
 const a=await play('endless',{tok:T}),b=await play('rush',{tok:T,secs:20});assert.equal((await send(a))[0],200);assert.equal((await send(b))[0],409,'the second run with the same token');shift+=23*36e5;const t2=(await call('/api/start',{mode:'endless',diff:'standard',s:T.t}))[1].ticket,keep=shift;assert.ok(t2);
 // as long as such a ticket lives, the server remembers that its run was counted
 shift+=29*36e5;await env.DB.prepare('DELETE FROM used WHERE at<?').bind(Date.now()-55*36e5).run();assert.equal((await send({...a,ticket:t2}))[0],409);
 assert.equal((await call('/api/start',{mode:'endless',diff:'standard',s:T.t}))[1].ticket,null,'a day old');for(const s of['x',T.t.replace(/^./,c=>c==='a'?'b':'a'),T.t.replace(/\.\d+\./,'.'+Date.now()+'.'),{},[T.t,1]])assert.ok(!(await call('/api/start',{mode:'endless',diff:'standard',s}))[1].ticket);
 const n=(await call('/api/start',{mode:'rush',diff:'calm',s:(await tok()).t}))[1];assert.ok(n.ticket&&n.token.t,'the next one comes with every start');
 // a page from before this rule: the Daily Challenge counts as ever, everything else asks for a reload
 assert.equal((await send(await play('daily',{secs:20})))[0],200);
 // a friend challenge can only be made of the run the ticket belongs to, with the rules that run had
 const D=(r,x={})=>(shift+=3e5,call('/api/duel',{ticket:r.ticket,auth:ada,run:r.o.mode==='daily'?{...r.run,rule:r.rule}:r.run,tape:r.tape,seed:r.o.seed,world:0,mods:r.o.mods,...x}));const e=await play('event',{secs:20});assert.equal((await D(e,{mods:[]}))[0],422);assert.equal((await D(e,{seed:5}))[0],422);assert.equal((await D(e))[0],200);const f=await play('endless',{secs:20});assert.equal((await D(f,{mods:['slowmo']}))[0],422);assert.equal((await D(await play('endless',{seed:9,secs:20})))[0],426);assert.equal((await D(await play('daily',{secs:20})))[0],200);assert.equal((await D(await play('daily',{secs:20}),{seed:9}))[0],422)}
// When the judge cannot answer, the page is told to keep the run and send it later; the later try counts.
{const r=await play('endless'),H=env.HUB;env.HUB={idFromName:()=>0,get:()=>({fetch:async()=>{throw new Error('down')}})};assert.equal((await send(r))[0],503);env.HUB=H;assert.equal((await send(r))[0],200)}
// Friend challenges are checked the same way.
{const r=await play('endless');shift+=3e5;const D={ticket:r.ticket,auth:ada,run:r.run,tape:r.tape,seed:r.tape.seed,world:0,mods:[]};assert.equal((await call('/api/duel',{...D,run:{...r.run,score:r.run.score+5}}))[0],422);const[c,d]=await call('/api/duel',D);assert.equal(c,200,JSON.stringify(d));
 const a=await play('endless',{seed:r.tape.seed}),b=await play('endless');shift+=3e5;assert.equal((await call('/api/duel/run',{id:d.id,auth:ada,ticket:b.ticket,run:b.run,tape:b.tape}))[0],422);assert.equal((await call('/api/duel/run',{id:d.id,auth:ada,ticket:a.ticket,run:a.run,tape:a.tape}))[0],200)}
// The ghost of the day is what the server saw itself, and the number one's only.
{shift+=day;const r=await play('daily',{secs:30}),[c,j]=await send(r);assert.equal(c,200);assert.equal(j.ghost,true);const g=(await call('/api/ghost'))[1],b=Buffer.from(g.path.p,'base64');assert.equal(g.name,'Ada');assert.equal(g.score,Math.floor(r.run.score));assert.equal(b.length,g.path.w.reduce((a,x)=>a+x,0)*2);assert.ok(Math.abs(b.length/2-r.run.time*10)<=r.run.waves+3,'one step every tenth of a second');await call('/api/ghost',{auth:ada,path:{w:[1],p:btoa('ab')}});assert.deepEqual((await call('/api/ghost'))[1],g)}
// A tape that is longer than the time since its run began is not played to the end.
{const o={mode:'endless',diff:'calm',seed:3,world:0},t=new Tape();for(let i=0;i<4e5;i++)t.frame(1/60,{mx:0,my:0},null);const d=await pack(t.bytes()),a=performance.now(),x=await sit({...o,d,lim:5});assert.ok(x.secs<16);const z=new Tape();for(let i=0;i<9e5;i++)z.frame(0,{mx:0,my:0},null);assert.ok(!(await sit({...o,d:await pack(z.bytes()),lim:5})).run);assert.ok(performance.now()-a<4000)}
// Right after an update nothing is taken on trust either. A run from the older rules counts only if today's rules give the same run.
{const was=shift;shift=SINCE-real()+6e4;const r=await play('endless');r.tape.v='older';assert.equal((await send(r))[0],200);for(const f of[r=>{r.run.score+=1},r=>{r.tape=undefined},r=>{r.tape.d='r'+btoa('nonsense')}]){shift=SINCE-real()+6e4;const q=await play('endless',{secs:20});q.tape.v='older';f(q);const[c,j]=await send(q);assert.equal(c,426,JSON.stringify(j));assert.match(j.error,/updated/)}shift=Math.max(was,shift)}
// Broken tapes never do more than fail.
for(let i=0;i<300;i++){const b=crypto.getRandomValues(new Uint8Array(40));try{read(b,()=>{},()=>{})}catch(e){assert.equal(e.message,'tape')}}await assert.rejects(unpack('x'));
// A program's steering leaves a note for the maker and changes nothing else: the run is ranked as always and the answer does not mention it.
{const r=await play('adventure',{diff:'calm',secs:600}),[c,j]=await send(r);assert.equal(c,200);assert.ok(!/angle|marks/.test(JSON.stringify(j)));assert.ok((await env.DB.prepare("SELECT 1 AS x FROM marks WHERE pid=? AND kind='angle'").bind(ada.id).first()),'no note for the bot')}
console.log('judge ok');process.exit(0)
