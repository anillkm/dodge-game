// The live addresses together: every one reaches the server by every way, Google accepts it, and the old one sends a player on with everything. Leaves no data on the server.
// Usage: PW=<package.json next to playwright> node tests/address.live.mjs [engines]
import {createRequire} from 'node:module';import {SITES,MOVED,GOOGLE_CLIENT_ID} from '../public/js/config.js';
const pw=createRequire(process.env.PW||import.meta.url)('playwright');let bad=0;const say=(ok,...a)=>{if(!ok)bad++;console.log(ok?'ok':'FAIL',...a)};
for(const e of(process.argv[2]||'chromium,webkit,firefox').split(',')){const b=await pw[e].launch();
  for(const s of SITES.filter(s=>!(MOVED&&s.old))){const c=await b.newContext({locale:'en-US'}),p=await c.newPage();try{
    await p.goto(s.url,{timeout:30000});await p.waitForSelector('.home .play',{timeout:15000});
    for(const w of SITES.filter(s=>s.api)){const r=await p.evaluate(async u=>{const t=performance.now(),a=await fetch(u+'api/home').then(async r=>[r.status,!!(await r.json())]),q=await fetch(u+'api/friends',{method:'POST',body:'{}'}).then(async r=>[r.status,typeof(await r.json()).error]);return[a,q,Math.round(performance.now()-t)]},w.url).catch(x=>[[0],[0],x.message.slice(0,90)]);say(r[0][0]===200&&r[0][1]&&r[1][0]>=400&&r[1][0]<500&&r[1][1]==='string',e,new URL(s.url).host,'->',new URL(w.url).host,JSON.stringify(r))}
    if(e==='chromium'){const no=[];p.on('console',m=>{if(/origin is not allowed/i.test(m.text()))no.push(m.text().slice(0,90))});p.on('response',r=>{if(/accounts\.google\.com\/gsi\//.test(r.url())&&r.status()===403)no.push('403')});
      const ok=await p.evaluate(id=>new Promise(done=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onerror=()=>done('script did not load');s.onload=()=>{google.accounts.id.initialize({client_id:id,callback(){}});const d=document.createElement('div');document.body.append(d);google.accounts.id.renderButton(d,{});setTimeout(()=>done(d.querySelector('iframe')?'':'no button'),6000)};document.head.append(s)}),GOOGLE_CLIENT_ID);console.log(!ok&&!no.length?'ok':'NOT YET',e,new URL(s.url).host,'Google sign-in',ok||no[0]||'accepted')}
  }catch(x){say(false,e,s.url,x.message.split('\n')[0])}await c.close()}
  if(MOVED){const c=await b.newContext({locale:'en-US',serviceWorkers:'block'}),p=await c.newPage(),old=SITES.find(s=>s.old).url;try{
    await p.addInitScript(o=>{if(location.origin+'/'===o&&!localStorage.getItem('echoskim.v1'))localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:9123,coins:456,own:['skin:delta'],stats:{runs:9,coinsTotal:700},ach:{first:1,collect15:1},tut:true,lid:'movetest',set:{mute:true}}))},old);
    await p.goto(old,{timeout:30000});await p.waitForURL(u=>u.href.startsWith(SITES[0].url),{timeout:20000});await p.waitForSelector('.home .play',{timeout:20000});const j=await p.evaluate(()=>JSON.parse(localStorage.getItem('echoskim.v1')));say(j.xp===9123&&j.coins===456&&j.own.includes('skin:delta'),e,'the old address sends a guest on with everything',JSON.stringify([j.xp,j.coins]))}catch(x){say(false,e,'old address',x.message.split('\n')[0])}await c.close()}
  await b.close()}
process.exit(bad?1:0);
