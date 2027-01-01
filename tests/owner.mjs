// The owner account has everything; nobody else can get it.
import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {GOOGLE_CLIENT_ID as aud} from '../public/js/config.js';
(await import('../worker/judge.js')).RULE.loose=true; // these runs are made up; tests/judge.mjs looks at real ones
const mem={};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
const env={DB:fakeD1(),TEST_KEYS:[{...jwk,kid:'t'}]},u8=s=>Buffer.from(s).toString('base64url');let down=false;
globalThis.fetch=async(u,o)=>{if(down)throw new TypeError('offline');return w.fetch(new Request(new URL(u,'http://x'),o),env)};
const S=await import('../public/js/store.js'),C=await import('../public/js/cloud.js'),{COSMETICS}=await import('../public/js/cosmetics.js'),{TITLES}=await import('../public/js/titles.js');
const post=async(p,b)=>(await fetch(p,{method:'POST',body:JSON.stringify(b)})).json();
const login=async sub=>{const{nonce}=await post('/api/nonce',{}),t=Math.floor(Date.now()/1000),m=u8(JSON.stringify({alg:'RS256',kid:'t'}))+'.'+u8(JSON.stringify({iss:'https://accounts.google.com',aud,sub,nonce,iat:t,exp:t+600}));
  await C.finish(m+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(m))).toString('base64url'),nonce);await C.sync()};
const has=()=>S.all().filter(x=>S.unlocked(x.kind,x.c)).length,total=()=>S.all().length,K='echoskim.google';S.refresh();const base=has();assert.ok(base<total());
// not yet the owner, then the owner, on the same session
await login('111111');assert.equal(has(),base);const uid=JSON.parse(mem[K]).uid;env.OWNER_UID=uid;const money=S.store.coins,st=JSON.stringify(S.store.stats);await C.sync();
assert.equal(has(),total());assert.deepEqual(S.titles(),Object.keys(TITLES));assert.equal(S.store.title,'creator','put on by itself');S.store.title='';S.save();await C.sync();assert.equal(S.store.title,'','and stays off when taken off');S.refresh();assert.equal(S.store.coins,money,'no coins for free items');assert.equal(JSON.stringify(S.store.stats),st);assert.equal(S.store.own.length,0,'nothing is written into the save');
const neu={id:'brandnew',name:'New',how:['coins',9e9],rar:6};COSMETICS.skin.push(neu);assert.ok(S.unlocked('skin',neu),'a new item is included');COSMETICS.skin.pop();
S.store.eq.skin='firstecho';S.refresh();assert.equal(S.store.eq.skin,'firstecho');S.save();
down=true;await C.sync();assert.equal(has(),total(),'stays while offline');down=false;const now=Date.now;Date.now=()=>now()+3e4;await C.sync();
await C.signOut();assert.equal(has(),base,'sign-out ends it');assert.equal(S.store.eq.skin,'spark');assert.ok(!mem[K]);
// someone else: same nickname in the save, edited save and requests
S.store.nick='owner';S.store.all=1;await login('222222');assert.equal(has(),base);
const s=JSON.parse(mem[K]).s;for(const b of[{auth:{s},rev:0},{auth:{s,uid},uid,all:1,rev:0}])assert.ok(!('all' in await post('/api/account/load',b)));
S.grant.on=true;await C.sync();assert.equal(has(),base,'the server has the last word');S.store.eq.skin='firstecho';S.refresh();assert.equal(S.store.eq.skin,'spark');
await C.signOut();await login('111111');assert.equal(has(),total(),'back on the next sign-in');assert.equal(S.store.eq.skin,'firstecho');
mem.x=JSON.parse(mem[K]).s;await post('/api/account/out',{auth:{s:mem.x}});await C.sync();assert.equal(has(),base,'an ended session ends it');
// extra accounts get the same, and only while they are on the list
await login('333333');assert.equal(has(),base);const x3=JSON.parse(mem[K]).uid;await C.signOut();await login('444444');const x4=JSON.parse(mem[K]).uid;await C.signOut();env.EXTRA_UIDS=x3+','+x4;
for(const n of['333333','444444','111111']){await login(n);assert.equal(has(),total(),'listed account '+n);assert.equal(S.titles().includes('creator'),n==='111111','The Creator is the owner alone');await C.signOut();assert.equal(has(),base)}
await login('222222');assert.equal(has(),base,'not on the list');await C.signOut();env.EXTRA_UIDS='';await login('333333');assert.equal(has(),base,'off the list');await C.signOut();
// one look at Absolute Death: the owner only, until it has been seen, and never on the menu
{const q=x=>env.DB.prepare(x),go=p=>post('/api/start',{mode:'endless',diff:'standard',p}),mk=async(n,g)=>{const a=(await post('/api/name',{name:n})).auth;if(g)await q('UPDATE users SET pid=? WHERE uid=?').bind(a.id,uid).run();return a},A=await mk('Sahip',1),B=await mk('Baska',0);
 await q("INSERT INTO meta(k,v) VALUES('scene',?)").bind(String(Date.now()+1e6)).run();const f=(await go(A.id)).fate;assert.ok(f.doom>=10&&f.doom<=20);for(let i=0;i<20;i++){const x=(await go(B.id)).fate;assert.ok(!x||!(x.doom<15))}assert.ok((await go(A.id)).fate.doom,'still there if the run was left early');
 const t=(await go(A.id)).ticket,n0=Date.now;Date.now=()=>n0()+3e4;const r=await post('/api/submit',{ticket:t,mode:'endless',diff:'standard',auth:A,run:{score:200,time:14,waves:0,wave:1,grazes:2,echo:0,phase:0,events:0,upgrades:0,log:[],fate:'death'}});assert.equal(r.all,1);Date.now=n0;
 assert.equal((await q("SELECT COUNT(*) AS n FROM meta WHERE k='scene'").first()).n,0);assert.deepEqual((await(await fetch('/api/home')).json()).fates,[])}
// the same for one chosen player, set by the real moderation SQL, gone after one run
{const {execFileSync}=await import('node:child_process'),q=x=>env.DB.prepare(x),mk=async n=>(await post('/api/name',{name:n})).auth,A=await mk('Secilen'),B=await mk('Digeri');
 const sql=execFileSync('node',['tools/moderate.mjs'],{env:{...process.env,ACTION:'fate-once',PLAYER:'Secilen'}}).toString().trim();await q(sql).run();
 for(const[mode,diff]of[['endless','hairline'],['rush','standard'],['daily','standard'],['bossrush','standard']]){const f=(await post('/api/start',{mode,diff,p:A.id})).fate;assert.ok(f.doom>=10&&f.doom<=20,mode);const o=(await post('/api/start',{mode,diff,p:B.id})).fate;assert.ok(!o||!(o.doom<15))}
 const t=(await post('/api/start',{mode:'endless',diff:'standard',p:A.id})).ticket,n0=Date.now;Date.now=()=>n0()+3e4;await post('/api/submit',{ticket:t,mode:'endless',diff:'standard',auth:A,run:{score:200,time:14,waves:0,wave:1,grazes:2,echo:0,phase:0,events:0,upgrades:0,log:[],fate:'death'}});Date.now=n0;
 assert.equal((await q("SELECT COUNT(*) AS n FROM meta WHERE k='scene1'").first()).n,0);const x=(await post('/api/start',{mode:'endless',diff:'standard',p:A.id})).fate;assert.ok(!x||!(x.doom<15))}
console.log('owner checks ok');process.exit(0);
