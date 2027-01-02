import {decreeDefault,dayKey} from '../public/js/period.js';import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {checkMessage,checkName,nameKey} from '../public/js/names.js';
(await import('../worker/judge.js')).RULE.loose=true; // these runs are made up; tests/judge.mjs looks at real ones
const env={DB:fakeD1()},real=Date.now;let shift=36e5*3-real()%864e5;Date.now=()=>real()+shift;
const call=async(p,b,ip='1')=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',headers:{'cf-connecting-ip':ip},body:typeof b==='string'?b:JSON.stringify(b)}:{}),env);return[r.status,await r.json()]};
const RUN={score:20000,time:200,waves:4,wave:5,grazes:70,echo:8,phase:4,events:1,upgrades:2,log:[[40,2000,10],[80,5000,25],[120,9000,40],[170,16000,60]]},M={mode:'endless',diff:'hairline'};
const reg=async(name,ip)=>(await call('/api/name',{name},ip))[1].auth,neo=await reg('Neo'),tri=await reg('Trinity');assert.ok(neo.key&&tri.id);
assert.equal((await call('/api/name',{name:'n_3_o'},'9'))[0],409,'lookalike');assert.equal((await call('/api/name',{name:'NEO'},'9'))[0],409);assert.equal((await call('/api/name',{name:'Neo'},'9'))[0],409);
assert.equal((await call('/api/name',{name:'Trinity',auth:neo}))[0],409);assert.equal((await call('/api/name',{name:'Neo2',auth:{...neo,key:'x'}}))[0],403);assert.deepEqual((await call('/api/name',{name:'Neo One',auth:neo}))[1],{name:'Neo One',id:neo.id});
const tk=async(m=M)=>(await call('/api/start',m))[1].ticket;
const t=await tk();assert.equal((await call('/api/submit',{...M,ticket:t,auth:neo,run:RUN}))[0],422,'too soon');
const go=async(auth,o={},m=M)=>{const k=await tk(m);shift+=210e3;return call('/api/submit',{...m,ticket:k,auth,title:'paper',run:{...RUN,...o}})};
{const{aw,...r}=(await go(neo))[1];assert.deepEqual(r,{day:1,week:1,all:1,champion:true});assert.equal(aw.c.runs,1)}
shift+=210e3;assert.equal((await call('/api/submit',{...M,ticket:t,auth:neo,run:RUN}))[0],200);assert.equal((await call('/api/submit',{...M,ticket:t,auth:neo,run:RUN}))[0],409,'replay');
assert.equal((await go(neo,{score:1e9}))[0],422);assert.equal((await go(neo,{grazes:9000}))[0],422);assert.equal((await go(neo,{log:[]}))[0],422);assert.equal((await go(neo,{log:[[1,1,1],[2,2,2],[3,3,3],[4,4,4]]}))[0],422);assert.equal((await go({id:neo.id,key:'no'}))[0],403,'stolen name');
assert.equal((await call('/api/submit',{...M,ticket:t.slice(0,-1)+(t.endsWith('0')?'1':'0'),auth:neo,run:RUN}))[0],403,'forged');
// champion
assert.equal((await call('/api/message',{auth:tri,message:'hi'}))[0],403);assert.equal((await call('/api/message',{auth:neo,message:'visit evil.com now'}))[0],400);assert.equal((await call('/api/message',{auth:neo,message:'x'.repeat(61)}))[0],400);
assert.deepEqual((await call('/api/message',{auth:neo,message:'Çok sıkı çalıştım, şimdi sıra sizde!'}))[1],{message:'Çok sıkı çalıştım, şimdi sıra sizde!'});
let h=(await call('/api/home?id='+neo.id))[1];assert.equal(h.champion.name,'Neo One');assert.ok(h.mine&&h.champion.message&&!('pid'in h.champion));
{const{aw,...r}=(await go(tri,{score:21000}))[1];assert.deepEqual(r,{day:1,week:1,all:1,champion:true});assert.ok(aw.got.includes('champ1'))}h=(await call('/api/home?id='+neo.id))[1];assert.equal(h.champion.name,'Trinity');assert.equal(h.champion.message,null,'message goes with the title');assert.equal((await call('/api/message',{auth:neo,message:'still me'}))[0],403);
await call('/api/message',{auth:tri,message:'Beat this'});for(let i=0;i<4;i++)await call('/api/report',{message:'Beat this'},'r'+i);await call('/api/report',{message:'Beat this'},'r0');assert.equal((await call('/api/home'))[1].champion.message,'Beat this','one person cannot hide it');
await call('/api/report',{message:'Beat this'},'r9');assert.equal((await call('/api/home'))[1].champion.message,null,'hidden after five people');assert.equal((await call('/api/message',{auth:tri,message:'again'}))[0],403);
let[,b]=await call('/api/top?mode=endless&diff=hairline&period=day&id='+neo.id);assert.deepEqual(b.rows.map(x=>[x.name,x.score,x.title,x.me]),[['Trinity',21000,'paper',0],['Neo One',20000,'paper',1]]);assert.equal(b.me.rank,2);assert.ok(!JSON.stringify(b).includes(tri.id));
assert.equal((await go(neo,{rule:decreeDefault(dayKey(Date.now()))},{mode:'daily',diff:'brutal'}))[0],200,'daily ignores difficulty');assert.equal((await call('/api/top?mode=daily&diff=calm&period=all'))[1].rows.length,1);
shift+=864e5;assert.equal((await call('/api/home'))[1].champion,null,'resets at midnight');assert.equal((await call('/api/top?mode=endless&diff=hairline&period=all'))[1].rows.length,2);
for(let i=0;i<130;i++){const a=await reg('Bot '+i,'b'+i);env.DB.prepare('INSERT INTO best VALUES(?,?,?,?,?,?,?)').bind('rush:calm','all',a.id,1000-i,1,'',1).run()}
const last=env.DB.prepare('SELECT id FROM players WHERE name=?').bind('Bot 129');const L=await last.first();b=(await call('/api/top?mode=rush&diff=calm&period=all&id='+L.id))[1];assert.equal(b.rows.length,100);assert.equal(b.me.rank,130);assert.deepEqual(b.above.map(x=>x.name),['Bot 126','Bot 127','Bot 128']);
assert.equal((await call('/api/submit','{'))[0],400);assert.equal((await call('/api/top?mode=x'))[0],400);
for(const m of['Good luck!','çok sıkı bir oyun','Dickens rules','şikayet yok','I got it','Class act, 10/10','assassin mode','pic of the day'])assert.ok(checkMessage(m).ok,m);
for(const m of['f u c k you','sh1t','amk','siktir git','orospu','piç','oç','göt','n1gger','join discord','www.x','a.gg','call 05321234567','<b>hi','kys','s.i.k.t.i.r'])assert.ok(!checkMessage(m).ok,m);
assert.ok(checkName('Anıl').ok&&checkName('Dickens').ok&&!checkName('Admin').ok);assert.equal(nameKey('Işık'),nameKey('isik'));
// the ranking reset: copies, empties, runs once, and leaves everything else alone
{const {RESET}=await import('../tools/moderate.mjs'),D=env.DB,n=async t=>(await D.prepare('SELECT COUNT(*) AS n FROM '+t).first()).n,run=async()=>{for(const q of RESET.split('; '))await D.prepare(q).run()};
  const before=await tk(),b=await n('best'),pl=await n('players'),lg=JSON.stringify((await D.prepare('SELECT * FROM lg').all()).results);assert.ok(b>0);shift=0;await run();shift+=1000;assert.equal(await n('best'),0);assert.equal(await n('champ'),0);assert.equal(await n('ghosts'),0);assert.equal(await n('old_best'),b);assert.equal(await n('players'),pl);assert.equal(JSON.stringify((await D.prepare('SELECT * FROM lg').all()).results),lg);
  assert.equal((await call('/api/home',null))[1].champion,null);
  await D.prepare("UPDATE meta SET v=? WHERE k='reset1'").bind(String(Date.now())).run();shift=0;const old=await tk();await D.prepare("UPDATE meta SET v=? WHERE k='reset1'").bind(String(Date.now()+1)).run();shift+=210e3;
  assert.equal((await call('/api/submit',{...M,ticket:old,auth:neo,run:RUN}))[0],410,'a run from before the reset');const r=await go(neo);assert.equal(r[0],200);assert.equal(r[1].day,1);assert.ok(r[1].champion);const k=await n('best');await run();assert.equal(await n('best'),k,'never twice')}
{const C={mode:'endless',diff:'calm'},a=await reg('Yakin1','81'),b=await reg('Yakin2','82');assert.equal((await go(a,{},C))[1].next,undefined,'first place has nobody above');assert.deepEqual((await go(b,{score:19500},C))[1].next,{p:'all',rank:1,gap:501},'how far the next place is');assert.equal((await go(b,{score:19400},C))[1].next,undefined,'only for the run that stands there')}
console.log('leaderboard API ok');
