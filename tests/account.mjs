import assert from 'node:assert/strict';import w from '../worker/index.js';import {fakeD1} from './d1.mjs';import {GOOGLE_CLIENT_ID as AUD} from '../public/js/config.js';
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
const env={DB:fakeD1(),TEST_KEYS:[{...jwk,kid:'t1'}]},u8=s=>Buffer.from(s).toString('base64url');
const call=async(p,b)=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',body:JSON.stringify(b)}:{}),env);return[r.status,await r.json()]};
export const token=async(sub,nonce,o={},h={})=>{const t=Math.floor(Date.now()/1000),m=u8(JSON.stringify({alg:'RS256',kid:'t1',...h}))+'.'+u8(JSON.stringify({iss:'https://accounts.google.com',aud:AUD,sub,nonce,iat:t,exp:t+3600,email:'secret@example.com',name:'Secret Name',picture:'http://pic',...o}));return m+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(m))).toString('base64url')};
const nonce=async()=>(await call('/api/nonce',{}))[1].nonce,login=async(sub,auth,o,h)=>{const n=await nonce();return call('/api/google',{credential:await token(sub,n,o,h),nonce:n,auth})};
for(const[o,h]of[[{aud:'other'}],[{iss:'https://evil.com'}],[{exp:1}],[{nonce:'x'}],[{},{alg:'none'}],[{},{kid:'zz'}],[{sub:"1' OR 1"}]])assert.equal((await login('123456',null,o,h))[0],403,JSON.stringify(o));
{const n=await nonce(),t=await token('123456',n);assert.equal((await call('/api/google',{credential:t.slice(0,-6)+'AAAAAA',nonce:n}))[0],403);assert.equal((await call('/api/google',{credential:t,nonce:n}))[0],200);assert.equal((await call('/api/google',{credential:t,nonce:n}))[0],403,'one use')}
const reg=async n=>(await call('/api/name',{name:n}))[1].auth,neo=await reg('Neo'),tri=await reg('Trinity');
let[,a]=await login('111111',neo);assert.equal(a.name,'Neo');assert.equal(a.save,null);
assert.equal((await call('/api/account/save',{auth:{s:a.s},rev:0,save:{v:1,xp:5,nick:'x',acct:neo}}))[1].rev,1);
let[,b]=await login('111111');assert.equal(b.name,'Neo','nickname comes back on a new device');assert.deepEqual(b.save,{v:1,xp:5});
let c=(await call('/api/account/save',{auth:{s:b.s},rev:0,save:{v:1,xp:9}}))[1];assert.ok(c.conflict&&c.rev===1&&c.save.xp===5);
assert.equal((await call('/api/account/load',{auth:{s:b.s},rev:1}))[1].same,true);assert.equal((await call('/api/account/load',{auth:{s:'nope'}}))[0],401);assert.equal((await call('/api/account/load',{auth:neo}))[0],401);
const day='d'+new Date().toISOString().slice(0,10),put=(id,bd,s)=>env.DB.prepare('INSERT INTO best VALUES(?,?,?,?,?,?,?)').bind(bd,day,id,s,1,'',1).run();await put(neo.id,'rush:calm',10);await put(tri.id,'rush:calm',99);await put(tri.id,'endless:calm',7);
[,b]=await login('111111',tri);assert.deepEqual(b.conflict,{account:'Neo',device:'Trinity'});assert.equal((await call('/api/account/choose',{auth:{s:b.s},device:tri,keep:'account'}))[1].name,'Neo');
assert.deepEqual((await call('/api/top?mode=rush&diff=calm&period=day'))[1].rows.map(x=>[x.name,x.score]),[['Neo',99]]);assert.equal((await call('/api/top?mode=endless&diff=calm&period=day'))[1].rows[0].name,'Neo');
// a nickname of one account cannot be pulled into another
let[,z]=await login('222222',neo);assert.equal(z.name,null);let nn=(await call('/api/name',{name:'Morpheus',auth:{s:z.s}}))[1];assert.equal(nn.name,'Morpheus');assert.equal(nn.auth.s,z.s);assert.equal((await call('/api/name',{name:'Morph',auth:{s:z.s}}))[1].name,'Morph');assert.equal((await login('222222'))[1].name,'Morph');
const dump=JSON.stringify(['users','sessions','players','meta'].map(t=>env.DB.prepare('SELECT * FROM '+t)).length);let all='';for(const t of['users','sessions','players'])all+=JSON.stringify((await env.DB.prepare('SELECT * FROM '+t).all()).results);assert.ok(!/secret|Secret|pic/.test(all),'nothing personal is stored');assert.ok(!all.includes(a.s),'tokens only as hashes');
const d=(await call('/api/account/data',{auth:{s:b.s}}))[1];assert.equal(d.nickname,'Neo');assert.equal(d.googleAccountId,'111111');assert.equal(d.progress.xp,5);
await call('/api/account/out',{auth:{s:a.s}});assert.equal((await call('/api/account/load',{auth:{s:a.s}}))[0],401);
assert.equal((await call('/api/account/delete',{auth:{s:b.s}}))[0],400);await call('/api/account/delete',{auth:{s:b.s},sure:'delete'});assert.equal((await call('/api/account/load',{auth:{s:b.s}}))[0],401);assert.equal((await call('/api/top?mode=rush&diff=calm&period=day'))[1].rows.length,0);assert.equal((await env.DB.prepare('SELECT COUNT(*) n FROM users').first()).n,2);
const g=await reg('Guest');await call('/api/forget',{auth:g});assert.equal((await env.DB.prepare("SELECT COUNT(*) n FROM players WHERE name='Guest'").first()).n,0);
console.log('account checks ok');
