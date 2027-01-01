// Honest rounds in real browsers, with everything a page does between two pictures: each must be confirmed by the room, live and by plain requests.
// Usage: PW=... node tests/proof.page.mjs <url> [engines]
import assert from 'node:assert/strict';import {createRequire} from 'node:module';const pw=createRequire(process.env.PW||import.meta.url)('playwright'),[url='http://localhost:8080/',eng='chromium']=process.argv.slice(2);
for(const e of eng.split(',')){const br=await pw[e].launch();
 for(const[mode,nows]of[['endless',0],['asboss',0],['rush',1]]){const ps=[];for(let i=0;i<2;i++){const c=await br.newContext({viewport:{width:700,height:600},serviceWorkers:'block'}),p=await c.newPage();p.err=[];p.on('pageerror',x=>p.err.push(x.message));
   if(nows)await p.addInitScript(()=>{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{this.onerror&&this.onerror({});this.onclose&&this.onclose({code:1006})},5)}send(){}close(){}addEventListener(t,f){if(t==='close'||t==='error')setTimeout(f,5,{code:1006})}}});
   await p.addInitScript(()=>{if(!localStorage.getItem('echoskim.v1'))localStorage.setItem('echoskim.v1',JSON.stringify({v:1,tut:true,asked:99,set:{mute:true,lang:'en'}}))});await p.goto(url+'?test');await p.waitForFunction('window.__t');ps.push(p)}
  const[a,b]=ps;await a.evaluate(m=>__t.N.create('duel',m,'hairline'),mode);await a.waitForFunction('__t.N.net.room',null,{timeout:30000});await b.evaluate(c=>__t.N.join(c),await a.evaluate('__t.N.net.room.code'));await b.waitForFunction('__t.N.net.room',null,{timeout:30000});assert.equal(await a.evaluate('!!__t.N.net.poll'),!!nows);
  await b.evaluate(()=>__t.N.send({t:'ready',v:true}));await a.waitForFunction('__t.N.net.room.pl.every(p=>p.ready||p.host)');await a.evaluate(()=>__t.N.send({t:'start'}));
  // Hands on the keys, changing all the time, and a card now and then.
  for(const p of ps)await p.evaluate(()=>{window.__k=setInterval(()=>{for(const k of['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])dispatchEvent(new KeyboardEvent(Math.random()<.4?'keydown':'keyup',{key:k,code:k,bubbles:true}));if(Math.random()<.2)for(const t of['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{key:' ',code:'Space',bubbles:true}))},130)});
  for(const p of ps)await p.waitForSelector('.ores',{timeout:150000});const want=mode==='asboss'?1:2;await a.waitForFunction(n=>Object.keys(__t.N.net.live.sure).length>=n,want,{timeout:30000});const r=await a.evaluate(()=>({sure:__t.N.net.live.sure,marks:document.querySelectorAll('.onot').length}));
  assert.ok(Object.values(r.sure).every(v=>v===1),mode+' '+JSON.stringify(r));assert.equal(r.marks,0);
  // A mark when the room is not sure.
  if(!nows&&mode==='endless'){const m=await a.evaluate(()=>{__t.O.sure({slot:1,ok:0});__t.O.sure({slot:1,ok:0});return[...document.querySelectorAll('.onot')].map(x=>x.textContent)});assert.deepEqual(m,['Not confirmed'])}
  for(const p of ps){assert.deepEqual(p.err,[]);await p.context().close()}console.log('ok',e,mode,nows?'by requests':'live',JSON.stringify(r.sure))}
 await br.close()}
process.exit(0);
