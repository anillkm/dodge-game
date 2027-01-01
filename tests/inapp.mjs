// Opened from a link in Instagram or TikTok: the game starts, says how to get into the real browser, and the progress comes along.
// Usage: PW=... node tests/inapp.mjs [site] [engines] [port]
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {spawn} from 'node:child_process';import path from 'node:path';
import {inside,outside} from '../public/js/app.js';
const IG='Mozilla/5.0 (Linux; Android 14; SM-A546B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram 361.0.0.46.88 Android',TT='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_37.1.0 BytedanceWebview/d8a21c6',CH='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',SA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
assert.deepEqual([IG,TT,CH,SA].map(inside),['Instagram','TikTok','','']);
// Android reads the last "#Intent", so the part that carries the progress stays in the address. An iPhone hands the address to Safari.
assert.equal(outside('https://a.example/#m=1.2',IG),'intent://a.example/#m=1.2#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end');assert.equal(outside('https://a.example/#m=1.2',TT),'x-safari-https://a.example/#m=1.2');
const pw=createRequire(process.env.PW||import.meta.url)('playwright'),[site='public',eng='chromium',port='8642']=process.argv.slice(2),U=`http://localhost:${port}/`,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=spawn('node',['--no-warnings','tests/serve.mjs'],{cwd:path.resolve(import.meta.dirname,'..'),env:{...process.env,ROOT:path.resolve(site),PORT:port},stdio:'ignore'});process.on('exit',()=>srv.kill());for(let i=0;i<60;i++){try{await fetch(U);break}catch(e){await sleep(150)}}
for(const e of eng.split(',')){const br=await pw[e].launch();
  for(const[n,userAgent]of[['Instagram',IG],['TikTok',TT]]){const c=await br.newContext({viewport:{width:390,height:664},hasTouch:true,userAgent,locale:'en-US',serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',x=>err.push(x.message));
    await p.goto(U);await p.click('.home .play');await p.waitForSelector('#hud:not([hidden])');// one tap from the link to the game
    await p.evaluate(()=>localStorage.setItem('echoskim.v1',JSON.stringify({v:1,lid:'aabbccddeeff',tut:true,asked:99,xp:3000,coins:777,stats:{runs:4,coinsTotal:900},set:{mute:true}})));
    await p.goto('about:blank');await p.goto(U);await p.waitForSelector('.home .play');assert.match(await p.innerText('.apphint'),/open in your browser/i);
    await p.click('[data-a="open:profile"]');await p.click('[data-a="tab:account"]');assert.equal(await p.locator('#gsi').count(),0,'a Google button that cannot work');await p.click('[data-a=leave]');await p.waitForSelector('.steps');assert.match(await p.innerText('.card'),new RegExp(`inside ${n}`));
    await p.evaluate(()=>{navigator.clipboard&&Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}},configurable:true})});await p.click('[data-a=copy]');await p.waitForFunction(()=>window.__c);const link=await p.evaluate(()=>window.__c);assert.match(link,/#m=[a-f0-9]{32}\.[\w-]{43}$/);
    // the same link in the real browser of the phone
    const d=await br.newContext({locale:'en-US',serviceWorkers:'block'}),q=await d.newPage();let asked=0;q.on('dialog',x=>{asked++;x.accept()});await q.goto(link);await q.waitForSelector('.home .play');assert.equal(asked,1);assert.equal(await q.evaluate(()=>JSON.parse(localStorage.getItem('echoskim.v1')).coins>=777),true,'the progress came along');assert.equal(await q.locator('.apphint [data-a=leave]').count(),0);
    assert.deepEqual(err,[]);console.log('ok',e,n);await c.close();await d.close()}
  await br.close()}
srv.kill();process.exit(0);
