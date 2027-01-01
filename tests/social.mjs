import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {settle,moves,badPath} from '../worker/social.js';
import {decreeDefault,dayKey} from '../public/js/period.js';
(await import('../worker/judge.js')).RULE.loose=true; // these runs are made up; tests/judge.mjs looks at real ones
const env={DB:fakeD1()},real=Date.now;let shift=(8-((Math.floor(real()/864e5)+3)%7))*864e5-real()%864e5+36e5;Date.now=()=>real()+shift; // start on a Tuesday
const call=async(p,b,ip='1')=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',headers:{'cf-connecting-ip':ip},body:JSON.stringify(b)}:{}),env);return[r.status,await r.json()]};
const RUN=(score,time=200)=>({score,time,waves:4,wave:5,grazes:70,echo:8,phase:4,events:1,upgrades:2,rule:decreeDefault(dayKey(Date.now())),log:[[40,score*.1,10],[80,score*.25,25],[120,score*.45,40],[170,score*.8,60]]}),G='ab'.repeat(12);
const reg=async(n,ip)=>(await call('/api/name',{name:n},ip))[1].auth,tk=async(mode,diff)=>(await call('/api/start',{mode,diff}))[1].ticket,play=async(mode,diff)=>{const t=await tk(mode,diff);shift+=210e3;return t};
const neo=await reg('Neo');
// friend challenge
let t=await play('endless','sharp');const D={ticket:t,auth:neo,run:RUN(9000),seed:77,world:0,mods:[]};let[c,d]=await call('/api/duel',D);assert.equal(c,200);assert.match(d.id,/^\w{10}$/);assert.equal((await call('/api/duel',D))[0],409);
assert.equal((await call('/api/duel',{...D,ticket:await tk('endless','sharp')}))[0],422,'too fast');assert.equal((await call('/api/duel',{...D,ticket:await play('endless','sharp'),seed:-1}))[0],400);
let i=(await call(`/api/duel?id=${d.id}&g=${G}`))[1];assert.equal(i.seed,77);assert.deepEqual(i.runs,[{score:9000,wave:5,me:0,host:1,name:'Neo'}]);
assert.equal((await call('/api/duel/run',{id:d.id,ticket:await play('endless','calm'),guest:G,run:RUN(4000)}))[0],403);
t=await play('endless','sharp');assert.equal((await call('/api/duel/run',{id:d.id,ticket:t,guest:G,run:RUN(12000)}))[0],200);assert.equal((await call('/api/duel/run',{id:d.id,ticket:t,guest:G,run:RUN(12500)}))[0],409);
await call('/api/duel/run',{id:d.id,ticket:await play('endless','sharp'),guest:G,run:RUN(100)});i=(await call(`/api/duel?id=${d.id}&g=${G}`))[1];assert.deepEqual(i.runs.map(r=>[r.name,r.score,r.me]),[['',12000,1],['Neo',9000,0]]);assert.equal((await call('/api/duel?id=zzzzzzzzzz'))[0],404);assert.ok(!JSON.stringify(i).includes(neo.id));
// ghost
const path={w:[3,2],p:Buffer.from([1,2,3,4,5,6,7,8,9,10]).toString('base64')};assert.ok(!badPath(path));assert.ok(badPath({w:[9],p:path.p}));assert.equal((await call('/api/ghost',{auth:neo,path}))[0],403);
let s=(await call('/api/submit',{mode:'daily',diff:'standard',ticket:await play('daily','standard'),auth:neo,run:RUN(8000)}))[1];assert.equal(s.ghost,true);assert.equal((await call('/api/ghost',{auth:neo,path}))[0],200);assert.deepEqual((await call('/api/ghost'))[1],{name:'Neo',score:8000,path});
const tri=await reg('Trinity');s=(await call('/api/submit',{mode:'daily',diff:'standard',ticket:await play('daily','standard'),auth:tri,run:RUN(5000)}))[1];assert.ok(!s.ghost);assert.equal((await call('/api/ghost',{auth:tri,path}))[0],403);
// leagues
assert.deepEqual([settle(0,1,30,9),settle(1,30,30,9),settle(1,15,30,9),settle(4,1,30,9),settle(0,30,30,9),settle(1,1,1,100),settle(0,1,1,400),settle(2,2,2,9)],[1,0,1,4,0,1,1,2]);assert.deepEqual(moves(30),{up:7,down:6});
const ps=[];for(let k=0;k<33;k++)ps.push(await reg('P'+k+'x','ip'+k));for(const[k,p]of ps.entries())assert.equal((await call('/api/submit',{mode:'endless',diff:'sharp',ticket:await play('endless','sharp'),auth:p,run:RUN(1000+k*200)}))[0],200);
let L=(await call('/api/league?id='+ps[27].id))[1];assert.equal(L.rows.length,30);assert.equal(L.tier,0);assert.equal(L.rows[0].me,0);assert.equal(L.down,0);assert.ok(!JSON.stringify(L).includes(ps[27].id));assert.equal((await call('/api/league?id='+ps[32].id))[1].rows.length,5);
await call('/api/submit',{mode:'endless',diff:'sharp',ticket:await play('endless','sharp'),auth:ps[5],run:RUN(10000)});L=(await call('/api/league?id='+ps[5].id))[1];assert.equal(L.rows.find(r=>r.me).pts,Math.floor(Math.sqrt(2000))+100);
shift+=7*864e5;L=(await call('/api/league?id='+ps[5].id))[1];assert.equal(L.rows.length,0);assert.equal(L.tier,1);assert.equal(L.last.next,1);assert.equal((await call('/api/league?id='+ps[0].id))[1].tier,0);
shift+=21*864e5;L=(await call('/api/league?id='+ps[5].id))[1];assert.equal(L.tier,1,'a missed week costs nothing');await call('/api/submit',{mode:'endless',diff:'sharp',ticket:await play('endless','sharp'),auth:ps[5],run:RUN(1000)});assert.equal((await call('/api/league?id='+ps[5].id))[1].rows.length,1);
// hostile input never breaks the server
for(const p of['/api/name','/api/start','/api/submit','/api/message','/api/report','/api/duel','/api/duel/run','/api/ghost','/api/end','/api/google','/api/account/save','/api/account/choose','/api/forget'])for(const b of[[],{},{auth:{id:{},key:[]}},{auth:{s:{}}},{name:{},mode:'__proto__',diff:'constructor',ticket:{},run:[],path:{w:'x'}},{ticket:'a.b.c.d.e',id:'x'.repeat(9000),message:{a:1},credential:{},nonce:[]}]){const r=await call(p,b,'h'+p);assert.ok(r[0]<500,p+JSON.stringify(b).slice(0,80)+r[0]+r[1].error)}
for(const q of['?mode=constructor&diff=toString','?mode=endless&diff=calm&period=__proto__','?id=%27%22'])assert.ok((await call('/api/top'+q))[0]<500);
// a friend challenge keeps its owner when two nicknames become one
{const{fold}=await import('../worker/account.js'),x=(await call('/api/name',{name:'Fold one'}))[1].auth,y=(await call('/api/name',{name:'Fold two'}))[1].auth;await env.DB.prepare("INSERT INTO duels VALUES('ABCDEFGHJK',1,'endless','standard',0,'[]',?,?)").bind(x.id,Date.now()).run();await fold(env.DB,x.id,y.id);assert.equal((await env.DB.prepare("SELECT pid FROM duels WHERE id='ABCDEFGHJK'").first()).pid,y.id)}
// counters
const st={mode:'endless',diff:'calm',world:'cinder',wave:7,cause:'laser',secs:90.4};assert.equal((await call('/api/stat',st))[0],200);await call('/api/stat',st);for(const o of[{cause:'<b>'},{wave:-1},{world:'x'},{secs:'a'},{mode:'training'}])assert.equal((await call('/api/stat',{...st,...o}))[0],400);
assert.deepEqual((await call('/api/numbers'))[1].rows,[{mode:'endless',diff:'calm',world:'cinder',wave:7,cause:'laser',n:2,secs:180}]);
console.log('social checks ok');
