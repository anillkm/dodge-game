// Opens a site in real browser engines and plays a few seconds. Usage: node tests/smoke.mjs <url> [engines]. Leaves no data on the server.
import{createRequire}from'node:module';const pw=createRequire(process.env.PW||import.meta.url)('playwright');const[url,eng='webkit,firefox,chromium']=process.argv.slice(2);let bad=0;
const J=o=>JSON.stringify(o),SAVE=J({v:1,xp:9000,coins:500,own:['skin:delta','x:<b>'],stats:{runs:9,coinsTotal:700},eq:{skin:'delta'},tut:true,lid:'ab',set:{mute:true,lang:'tr'}});
for(const e of eng.split(',')){const b=await pw[e].launch();for(const[n,v]of[['desktop',{viewport:{width:1366,height:768}}],['tablet',{viewport:{width:1148,height:700},hasTouch:true}],['phone',{viewport:{width:390,height:844},hasTouch:true}]])for(const k of n==='phone'?['new','save','broken','offline']:['save']){
  const c=await b.newContext({...v,locale:'tr-TR'}),p=await c.newPage(),err=[];p.on('pageerror',x=>err.push(x.message));await p.route('**/api/**',r=>k==='offline'?r.abort():/GET/.test(r.request().method())?r.continue():r.abort());
  if(k!=='new')await p.addInitScript(s=>{try{if(!localStorage.getItem('echoskim.v1'))localStorage.setItem('echoskim.v1',s)}catch(e){}},k==='broken'?'{"v":1,"xp":':SAVE);
  try{await p.goto(url,{waitUntil:'load',timeout:30000});await p.waitForSelector('.home .play',{timeout:15000});await p.click('.home .play');await p.waitForTimeout(1200);if(!await p.evaluate(()=>document.body.classList.contains('playing')))throw new Error('no run started');
    if(n==='desktop'){await p.waitForTimeout(15500);if(await p.evaluate(()=>!!document.querySelector('.nojs button')))throw new Error('replaced by the error screen')}if(err.length)throw new Error(err[0]);console.log('ok',e,n,k)}
  catch(x){bad++;console.log('FAIL',e,n,k,x.message.split('\n')[0],err[0]||'',(await p.innerText('body').catch(()=>'')).slice(0,200))}await c.close()}await b.close()}
process.exit(bad?1:0);
