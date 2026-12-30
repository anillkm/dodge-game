// How long a finger, a key or a mouse waits for its picture: from the event to the end of the frame that shows it, on a fast and on a weak device.
// Usage: PW=... node tests/delay.mjs <url> [engine] [most ms on a weak phone]
import {createRequire} from 'node:module';const pw=createRequire(process.env.PW||import.meta.url)('playwright'),[url,eng='chromium',max]=process.argv.slice(2),b=await pw[eng].launch();let bad=0;
for(const[n,k]of eng==='chromium'?[['fast device',1],['weak phone',6]]:[['fast device',1]]){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();
 await p.addInitScript(()=>{localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:9000,stats:{runs:3},tut:true,lid:'ab',set:{mute:true}}));const R=requestAnimationFrame;window.__f=[];window.requestAnimationFrame=f=>R(t=>{f(t);for(const x of __f.splice(0))x(performance.now())})});
 await p.goto(url+'?test');await p.waitForSelector('.home .play');if(k>1)await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:k});
 await p.evaluate(()=>{__t.begin({mode:'endless',diff:'brutal',world:0});setInterval(()=>{__t.g.hp=9;if(__t.g.state==='upgrade')__t.g.choose(0)},50)});await p.waitForTimeout(6000);await p.waitForFunction(()=>__t.g.state==='play'&&!__t.UI.screen());
 await p.evaluate(()=>{window.__l=[];window.__n=0;const tick=()=>{__n++;requestAnimationFrame(tick)};requestAnimationFrame(tick);for(const e of['pointermove','keydown'])addEventListener(e,e=>{const a=e.timeStamp;if(!e.repeat)__f.push(z=>__l.push(z-a))},true)});
 // Real events from the browser itself, at odd moments, also in the middle of a frame.
 const n0=await p.evaluate(()=>[__n,performance.now()]),s=eng==='chromium'?await c.newCDPSession(p):null,touch=(type,x)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:600}]});if(s)await touch('touchStart',190);
 for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,31+(i*37)%29));if(s)await touch('touchMove',190+(i%2?50:-50));else{await p.keyboard.down(i%2?'d':'a');await p.keyboard.up(i%2?'d':'a')}}await p.waitForTimeout(300);
 const r=await p.evaluate(([k,t])=>{const l=__l.sort((x,y)=>x-y);return{mid:l[l.length>>1],worst:l[Math.floor(l.length*.95)],n:l.length,fps:(__n-k)/(performance.now()-t)*1000}},n0);
 console.log(`${eng} ${n}: ${r.mid.toFixed(0)} ms in the middle, ${r.worst.toFixed(0)} ms at worst (95%), ${r.fps.toFixed(0)} pictures a second, ${r.n} inputs`);if(r.n<10||max&&k>1&&r.mid>+max){bad++;console.log('FAIL')}await c.close()}
await b.close();process.exit(bad?1:0);
