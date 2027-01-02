// Every mode on every kind of connection: it starts, plays, ends properly and its result is kept. Prints the table.
// Usage: PW=<package.json next to playwright> DENO=<deno> node tests/matrix.mjs <built site> [engine] [port] [solo|online|all] [states,...]
import {createRequire} from 'node:module';import {lab} from './lab.mjs';
const pw=createRequire(process.env.PW||import.meta.url)('playwright'),[site,eng='chromium',port='8101',part='all',only]=process.argv.slice(2),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const L=await lab(site,+port),MODES=['daily','event','rival','training','adventure','endless','bossrush','rush'],DIFFS=['calm','standard','sharp','brutal','hairline'],FIXED=['daily','event','rival'];
const STATES={normal:'normal',main:'main address blocked',api:'main server way blocked',ws:'live connections blocked',google:'Google blocked',slow:'slow mobile internet',flaky:'connection keeps failing',drop:'cut in the middle of a run',off:'no connection at all'};
for(const s of(only||'').split(',').filter(Boolean))if(!STATES[s]){console.log('no such state: '+s);process.exit(2)}
const b=await pw[eng].launch(),T={},say=(m,s,ok,why='')=>{(T[m]||={})[s]=ok;if(!ok)console.log('FAIL',m,'|',STATES[s],'|',String(why).replace(/\s+/g,' ').slice(0,260))};let serial=0;
async function open(state,guest){
  const n=++serial,sw=['off','drop'].includes(state),c=await b.newContext({viewport:{width:480,height:640},locale:'en-US',serviceWorkers:sw?'allow':'block'});c.setDefaultTimeout(30000);
  await c.addInitScript(({s,nick})=>{window.__sites=s;try{if(!localStorage.getItem('echoskim.v1'))localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick,xp:9000,stats:{runs:1},tut:true,world:4,lid:'ab'+nick,set:{mute:true,lang:'en',fx:0}}))}catch(e){}},{s:L.sites,nick:guest?'':'P'+n+eng.slice(0,2)});
  if(state==='ws')await c.addInitScript(()=>{window.WebSocket=class{constructor(){this.readyState=0}send(){}close(){this.readyState=3;setTimeout(()=>this.onclose&&this.onclose({code:1006}),0)}}});
  if(state==='main')await c.route(L.A+'/**',r=>r.abort());if(state==='api')await c.route(L.B+'/**',r=>r.abort());if(state==='google')await c.route(/google|gstatic/,()=>{});
  if(state==='api')await c.routeWebSocket(u=>u.href.startsWith(L.B.replace('http','ws')),w=>w.close());
  if(state==='flaky'){let k=0;await c.route('**/api/**',r=>++k%3===0?r.abort():r.continue())}
  if(state==='slow')await c.route('**/*',async r=>{await sleep(350+Math.random()*350);await r.continue().catch(()=>{})});
  const p=await c.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.message));const go=async()=>{await p.goto((state==='main'?L.B:L.A)+'/?test',{waitUntil:'load'});await p.waitForSelector('.home .play')};await go();
  if(!guest)await p.waitForFunction(()=>__t.store.acct,null,{timeout:40000});if(sw){await p.waitForFunction(()=>navigator.serviceWorker.controller);if(state==='off'){await p.waitForTimeout(500);await c.setOffline(true);await go()}}return p}
async function start(p,m,d){await p.evaluate(({m,d})=>{const t=__t;t.go.home();t.store.mode=m;t.store.diff=d;t.go.play()},{m,d});await p.waitForFunction(m=>__t.phase==='play'&&__t.g.mode===m,m);
  if(m==='rival')for(let i=0;i<3;i++){await p.waitForFunction(n=>__t.UI.screen()==='upgrade'&&__t.g.run.upgrades===n,i);await p.waitForTimeout(320);await p.keyboard.press('1')}await p.waitForFunction(()=>__t.g.state==='play')} // the weekly boss begins with three cards
// Every connection gets a hand of its own: the same way through the Daily twice is a copy, and the server says so.
// Plays with the game's own rules, only faster than the clock: some seconds with the bot, then into the next attack until nothing is left. The server plays every run again, so nothing may be touched from outside.
const play=(p,secs)=>p.evaluate(secs=>{const t=__t,g=t.g,t0=g.t;for(let i=0;i<secs*61&&g.t-t0<secs&&g.state==='play';i++){const n=i/20|0;if(i%20===0)t.hand=n%3===1?Math.random()*6.283:null;g.play(1/60,{...t.bot(),...(t.hand===null?{}:{mx:Math.cos(t.hand)*.7,my:Math.sin(t.hand)*.7}),source:'keys'},null)}return g.t-t0},secs);
async function die(p,before){
  for(let k=0;k<40;k++){const[s,secs]=await p.evaluate(()=>{const g=__t.g;for(let i=0;i<40000;i++){if(i%90===0)__t.hand=i%180===0?Math.random()*6.283:null;const w=__t.hand;if(['upgrade','dying','over'].includes(g.state)||g.mode==='rush'&&g.t>58)break;const q=g.player,h=g.hazards.filter(h=>h.x!==undefined).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y))[0],x=h?h.x-q.x:400-q.x,y=h?h.y-q.y:400-q.y,d=Math.hypot(x,y)||1;g.play(1/60,{mx:w===null?x/d:Math.cos(w),my:w===null?y/d:Math.sin(w),source:'keys'},null)}return[g.state,g.t]});
    if(s==='upgrade'){await p.waitForFunction(()=>__t.UI.screen()==='upgrade');await p.waitForTimeout(320);await p.keyboard.press('1');await p.waitForFunction(()=>__t.g.state!=='upgrade');continue}
    if(before)await before(secs);return p.evaluate(()=>{const g=__t.g;for(let i=0;i<900&&g.state!=='over';i++)g.play(1/60,{mx:0,my:0,source:'keys'},null);return g.state})}}
// The run was played faster than the clock, so the server's clock catches up.
const late=secs=>fetch(L.C+'/test/shift?ms='+Math.ceil(secs+8)*1000);
async function solo(s){
  const p=await open(s);
  for(const m of MODES)for(const d of FIXED.includes(m)?['standard']:DIFFS){const name=m+' '+d;try{
    p.err.length=0;const ticket=s==='off'||m==='training'?null:p.waitForResponse(r=>r.url().includes('/api/start')&&r.ok()).then(r=>r.finished()).catch(()=>{});await start(p,m,d);if(s==='drop'&&m!=='training'){await ticket;await p.waitForTimeout(100);await p.context().setOffline(true)}
    const t=await play(p,m==='rush'?30:7);if(!(t>.5))throw new Error('played only '+t);
    if(m==='training'){await p.click('#b-pause');await p.click('[data-a=q]');await p.waitForSelector('.home .play');if(p.err.length)throw new Error(p.err[0]);say(name,s,true);continue}
    if(s!=='off')await ticket;
    const old=await p.evaluate(()=>__t.store.stats.runs);if(await die(p,s==='off'?null:late)!=='over')throw new Error('no end');await p.waitForFunction(()=>__t.UI.screen()==='results');
    const want=s==='off'?/offline when this run started|stays on this device/:s==='drop'?/goes to the ranking when the connection is back/:/World rank|health left|fallen/;
    await p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#rk2').innerText),want.source,{timeout:45000}).catch(async()=>{throw new Error('note: '+await p.innerText('#rk2'))});
    const k=await p.evaluate(n=>({runs:__t.store.stats.runs-n,b:Object.keys(__t.store.boards).length}),old);if(!k.b)throw new Error('not kept on the device');
    if(s==='drop'){await p.context().setOffline(false);await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForFunction(()=>!localStorage.getItem('echoskim.waiting'),null,{timeout:20000})}
    if(p.err.length)throw new Error(p.err[0]);say(name,s,true)}catch(e){say(name,s,false,e.message+' '+(p.err[0]||''));await p.context().setOffline(s==='off').catch(()=>{});await p.evaluate(()=>__t.go.home()).catch(()=>{})}}
  // A friend challenge: made on one device, opened on another one.
  try{if(s==='off'){await p.evaluate(()=>__t.UI.duelOpen('ABCDEFGH23',__t.go));await p.waitForFunction(()=>/reach the server|connection|offline/i.test(document.querySelector('#ui').innerText),null,{timeout:15000})}
    else{await start(p,'endless','calm');await p.waitForTimeout(s==='slow'?2500:600);await play(p,7);await die(p,late);await p.click('[data-a=duel]');await p.waitForSelector('#dl',{timeout:40000});const u=new URL(await p.inputValue('#dl')),q=await open(s==='drop'?'normal':s);await q.goto((s==='main'?L.B:L.A)+'/?test&c='+u.searchParams.get('c'));
      await q.waitForSelector('.over [data-a=go], .over [data-a=again]');if(await q.$('.over [data-a=again]')&&s!=='flaky')throw new Error('the challenge did not load');for(let i=0;i<4&&await q.$('.over [data-a=again]');i++){await q.click('.over [data-a=again]');await q.waitForSelector('.over [data-a=go], .over [data-a=again]')}await q.click('.over [data-a=go]');await q.waitForFunction(()=>__t.phase==='play');await q.waitForTimeout(s==='slow'?2500:600);await play(q,7);await die(q,late);await q.waitForFunction(()=>/\d/.test((document.querySelector('#rk2')||{innerText:''}).innerText),null,{timeout:45000});await q.context().close()}
    say('friend challenge',s,true)}catch(e){const u=[];for(const c of b.contexts())for(const x of c.pages())if(x.url().includes('test'))u.push((await x.innerText('#ui').catch(()=>'')).slice(0,150));say('friend challenge',s,false,e.message.slice(0,60)+' '+u.join(' || '))}
  await p.context().close()}
async function online(s,kind,modes){
  const n=kind==='duel'?2:3,l=[];try{
    if(s==='off'){const p=await open(s);l.push(p);await p.click('[data-a=online]');await p.click(`[data-a="new:${kind}"]`);await p.click('[data-a="vis:private"]');await p.click('#onew [type=submit]');await p.waitForSelector('.owhy',{timeout:20000});if(!/reach the server/.test(await p.innerText('.owhy')))throw new Error(await p.innerText('.owhy'));say('online '+kind,s,true);return}
    for(let i=0;i<n;i++)l.push(await open(s,i===1));const a=l[0];await a.click('[data-a=online]');await a.click(`[data-a="new:${kind}"]`);await a.click('[data-a="vis:private"]');await a.click('#onew [type=submit]');await a.waitForSelector('.ocode b',{timeout:40000});const code=(await a.innerText('.ocode b')).trim();
    for(const p of l.slice(1)){await p.click('[data-a=online]');await p.fill('#oc',code);await p.click('#oj button');await p.waitForSelector('.ocode b',{timeout:40000})}
    const poll=await a.evaluate(()=>__t.N.net.poll);if(poll!==(s==='ws'))throw new Error('wrong kind of line, polling '+poll);
    for(const m of modes)try{
      if(m!==modes[0]){for(const p of l)await p.click('[data-a=room]');}await a.selectOption('[data-k=mode]',m);await a.waitForTimeout(300);for(const p of l.slice(1)){await p.waitForFunction(m=>__t.N.net.room.mode===m,m);await p.click('[data-a=ready]')}
      await a.waitForFunction(()=>/Everyone is ready/.test(document.querySelector('[data-p=bar]').innerText),null,{timeout:20000});await a.click('[data-a=start]');
      for(const p of l)await p.waitForFunction(()=>__t.g.net&&__t.phase==='play'&&__t.g.state==='play'&&__t.g.tick>200,null,{timeout:40000});const seeds=await Promise.all(l.map(p=>p.evaluate(()=>__t.g.seed)));if(new Set(seeds).size!==1)throw new Error('different attacks');
      if(s==='drop'){await l[1].context().setOffline(true);await sleep(4000);await l[1].context().setOffline(false);await l[1].evaluate(()=>dispatchEvent(new Event('online')));await sleep(1500)}
      for(const p of l.slice(1).reverse()){await p.evaluate(()=>{__t.g.out||__t.g.lose()});await sleep(400)}
      for(const p of l)await p.waitForSelector('.ores',{timeout:45000});const r=await a.$$eval('.ores tr.you td',x=>x.map(y=>y.innerText));if(r[0]!=='1')throw new Error('the last one alive is not first '+r);const er=l.flatMap(p=>p.err);if(er.length)throw new Error(er[0]);say('online '+kind+' '+m,s,true)
    }catch(e){say('online '+kind+' '+m,s,false,e.message);const u=await Promise.all(l.map(p=>p.innerText('#ui').catch(()=>'')));console.log('   ',u.map(x=>x.replace(/\s+/g,' ').slice(0,120)).join(' || '));break}
  }catch(e){say('online '+kind,s,false,e.message);for(const p of l)console.log('   ',(await p.innerText('#ui').catch(()=>'')).replace(/\s+/g,' ').slice(0,160),p.err[0]||'')}
  for(const p of l)await p.context().close()}
if(process.env.MODES)MODES.splice(0,99,...process.env.MODES.split(',').filter(Boolean));
const S=only?only.split(','):Object.keys(STATES),t0=Date.now();
// Daily and event first: only Rush moves the server's clock, and it comes last in every state.
if(part!=='online')await Promise.all(S.map(s=>solo(s).catch(e=>say('start',s,false,e.message))));
if(part!=='solo')for(let i=0;i<S.length;i+=4)await Promise.all(S.slice(i,i+4).flatMap(s=>[online(s,'duel',['adventure','endless','rush','bossrush','daily','event','rival','asboss','training']),online(s,'group',['endless','bossrush','asboss'])]));
await b.close();L.stop();const w=Math.max(...Object.keys(T).map(k=>k.length));console.log('\n'+eng+'\n'+' '.repeat(w)+'  '+S.map(s=>s.padEnd(7)).join(''));let bad=0;for(const m in T)console.log(m.padEnd(w)+'  '+S.map(s=>{const v=T[m][s]??(s==='off'&&/^online \w+ /.test(m)?T[m.split(' ').slice(0,2).join(' ')]?.[s]:undefined);if(v===false)bad++;return(v===undefined?'-':v?'pass':'FAIL').padEnd(7)}).join(''));
console.log(`\n${S.map(s=>s+' = '+STATES[s]).join(', ')}\n${bad} failed, ${Math.round((Date.now()-t0)/1000)} s`);process.exit(bad?1:0);
