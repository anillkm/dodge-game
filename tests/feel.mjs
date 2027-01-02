// Does the own character feel the same online as alone? Real events from the browser, on every kind of control, on good and bad lines.
// For each way of steering: from the event to the first picture that moved, how far it glides after letting go, how even the motion is, and what a stutter of the device does to it.
// Usage: PW=... node tests/feel.mjs <url of the test server> [engine] [--check] [--weak] [--only=a,0,1,2,3,4,5]
import {createRequire} from 'node:module';const pw=createRequire(process.env.PW||import.meta.url)('playwright'),[url,eng='chromium']=process.argv.slice(2).filter(a=>a[0]!=='-'),check=process.argv.includes('--check'),weak=process.argv.includes('--weak')?4:1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),b=await pw[eng].launch({args:eng==='chromium'?['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']:[]});
const med=l=>l.slice().sort((a,b)=>a-b)[l.length>>1],top=l=>Math.max(...l),lag=(ms,late)=>fetch(`${url}test/lag?ms=${ms}&late=${late}`).then(r=>r.text());
async function dev(poll){const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
  if(poll)await p.addInitScript(()=>{window.WebSocket=class{constructor(){throw new Error('blocked')}}});
  await p.addInitScript(()=>{localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:9,stats:{runs:3},tut:true,asked:99,lid:'ab',set:{mute:true,mouse:false}}));window.__pad=null;navigator.getGamepads=()=>[window.__pad];
    // every picture: when its frame began, and where the character was drawn
    window.__p=[];window.__ev=[];window.__hook=g=>{const f=g.paint.bind(g);g.paint=c=>{__p.push([performance.now(),g.player.x,g.player.y,__raf]);f(c)}};
    const R=requestAnimationFrame;window.requestAnimationFrame=f=>R(t=>{window.__raf=t;f(t)});for(const e of['keydown','keyup','pointerdown','pointerup','pointermove'])addEventListener(e,x=>{if(!x.repeat)__ev.push([e,x.timeStamp])},true)});
  await p.goto(url+'index.html?test');await p.waitForFunction('window.__t');return{p,c}}
const calm=p=>p.evaluate(()=>{const g=__t.g;g.waveDur=1e9;g.s.maxHp=g.hp=99;g.plan=[];__hook(g);window.__quiet=setInterval(()=>{g.inv=1e9;g.hazards.length=g.q.length=0;g.held.length=0;g.echoes=[];g.echoOn=0;g.echoClock=-9},8)});
const home=p=>p.evaluate(()=>{const q=__t.g.player;q.x=q.y=400;q.vx=q.vy=0;__t.g.dashT=0;__p.length=0;__ev.length=0});
async function measure({p,c}){
  const s=eng==='chromium'?await c.newCDPSession(p):null,out={};if(s&&weak>1)await s.send('Emulation.setCPUThrottlingRate',{rate:weak});
  const T=(type,x,y=200)=>s?s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]}):p.evaluate(([t,x,y])=>document.getElementById('cv').dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true})),[{touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup'}[type],x,y]);
  const set=o=>p.evaluate(o=>{Object.assign(__t.store.set,o)},o),pad=x=>p.evaluate(x=>{window.__pad=x===null?null:{connected:true,mapping:'standard',axes:[x,0,0,0],buttons:Array.from({length:16},()=>({pressed:false})),timestamp:performance.now()};if(x)__ev.push(['pad',performance.now()]);else __ev.push(['padup',performance.now()])},x);
  const W={
    key:{on:()=>p.keyboard.down('d'),off:()=>p.keyboard.up('d')},
    drag:{pre:()=>set({drag:true}),on:async()=>{await T('touchStart',300);for(let i=1;i<=6;i++){await T('touchMove',300+i*14);await sleep(16)}},off:()=>T('touchEnd',384)},
    stick:{pre:()=>set({drag:false}),on:async()=>{await T('touchStart',300);await T('touchMove',390)},off:()=>T('touchEnd',390),post:()=>set({drag:true})},
    mouse:{pre:async()=>{await set({mouse:true});const v=await p.evaluate(()=>{const v=__t.view;return[v.x+400*v.k,v.y+400*v.k]});await p.mouse.move(...v);await sleep(250);return v},on:async v=>{for(let i=1;i<=6;i++){await p.mouse.move(v[0]+i*10,v[1]);await sleep(16)}},off:async()=>{},post:()=>set({mouse:false})},
    pad:{on:()=>pad(1),off:()=>pad(0),post:()=>pad(null)}};
  for(const k in W){const w=W[k],r={wait:[],glide:[]};
    for(let i=0;i<(k==='mouse'?13:k==='drag'&&eng==='chromium'?15:5);i++){const v=w.pre&&await w.pre();await home(p);await sleep(60+i%5*7+i);await p.evaluate(()=>{__ev.length=0});const n0=await p.evaluate(()=>__p.length);await w.on(v);if(k!=='drag'&&k!=='mouse')await sleep(180);await w.off();await sleep(260);
      const q=await p.evaluate(n=>({p:__p.slice(n),ev:__ev}),n0),x0=q.p[0][1],first=q.ev.find(e=>k==='stick'||k==='drag'?e[0]==='pointermove':k==='mouse'?e[0]==='pointermove':e[0]==='keydown'||e[0]==='pad'),lastE=k==='mouse'?q.ev.filter(e=>e[0]==='pointermove').at(-1):q.ev.filter(e=>['keyup','pointerup','padup'].includes(e[0])).at(-1);if(!first||!lastE)continue;
      const m=q.p.find(a=>a[0]>=first[1]&&Math.abs(a[1]-x0)>.4),at=q.p.filter(a=>a[0]<=lastE[1]).at(-1),end=q.p.at(-1);if(!m||!at)continue;r.wait.push(m[0]-first[1]);r.glide.push(Math.hypot(end[1]-at[1],end[2]-at[2]))}
    if(w.post)await w.post();out[k]={wait:Math.round(med(r.wait)),worst:Math.round(top(r.wait)),glide:+(k==='mouse'?r.glide.reduce((a,b)=>a+b,0)/r.glide.length:med(r.glide)).toFixed(1),far:+top(r.glide).toFixed(1),n:r.wait.length}}
  // a held key: every picture should be as far along as its time says
  await home(p);await p.evaluate(()=>{__t.g.player.x=60});await p.keyboard.down('d');await sleep(1700);const l=await p.evaluate(()=>__p.slice(12)),d=l.slice(1).map((a,i)=>[a[1]-l[i][1],(a[3]-l[i][3])*.33]).filter(a=>a[1]<16);await p.keyboard.up('d');out.even=+Math.sqrt(d.reduce((s,a)=>s+(a[0]-a[1])**2,0)/d.length).toFixed(2);out.speed=+(d.reduce((s,a)=>s+a[0],0)/d.reduce((s,a)=>s+a[1],0)).toFixed(3);
  // The device stutters for a fifth of a second and a key goes down near the end of it: the character must go as far as the key was held, not as far as the stutter lasted.
  const er=[];for(let i=0;i<6;i++){await home(p);await sleep(80);p.evaluate(()=>{const e=performance.now()+200;while(performance.now()<e);});await sleep(150);const h=p.keyboard.down('d');await sleep(130);await h;await p.keyboard.up('d');await sleep(200);const q=await p.evaluate(()=>({x:__t.g.player.x,ev:__ev}));const a=q.ev.find(e=>e[0]==='keydown'),z=q.ev.find(e=>e[0]==='keyup');if(a&&z)er.push(q.x-400-(z[1]-a[1])*.33)}out.stutter=+med(er).toFixed(1);out.stutters=er.map(Math.round);return out}
const rows={},only=(process.argv.find(a=>a.startsWith('--only='))||'').slice(7).split(',').filter(Boolean),want=i=>!only.length||only.includes(String(i));
if(want('a')){const d=await dev();await d.p.evaluate(()=>__t.begin({mode:'endless',diff:'calm',world:0}));await d.p.waitForTimeout(1200);await calm(d.p);rows.alone=await measure(d);await d.c.close()}
for(const[i,[n,ms,late,poll]]of[['online 0 ms',0,0],['online 100 ms',100,0],['online 250 ms',250,0],['online 100 ms, 5% lost',100,.05],['online 250 ms, 5% lost',250,.05],['online without WebSocket',100,0,1]].entries()){if(!want(i))continue;
  await lag(ms,late);const a=await dev(poll),z=await dev(poll);await a.p.evaluate(()=>{__t.store.mode='endless';__t.store.diff='calm';__t.N.create('duel','endless','calm')});await a.p.waitForFunction('__t.N.net.room');const code=await a.p.evaluate('__t.N.net.room.code');await z.p.evaluate(c=>__t.N.join(c),code);await z.p.waitForFunction('__t.N.net.room');await z.p.evaluate(()=>__t.N.send({t:'ready',v:true}));await a.p.waitForFunction("__t.N.net.room.pl.length===2&&__t.N.net.room.pl.every(p=>p.ready||p.host)");await a.p.evaluate(()=>__t.N.send({t:'start'}));for(const d of[a,z]){await d.p.waitForFunction("__t.phase==='play'&&__t.g.net");await calm(d.p)}await a.p.waitForFunction('__t.g.tick>60',null,{timeout:20000});await sleep(300);
  rows[n]=await measure(a);await a.c.close();await z.c.close()}
await lag(0,0);await b.close();
const K=['key','drag','stick','mouse','pad'];console.log((eng+(weak>1?' weak':'')).padEnd(24)+K.map(k=>k.padEnd(22)).join('')+'uneven  speed  stutter');
for(const n in rows)console.log(n.padEnd(24)+K.map(k=>{const r=rows[n][k];return`${r.wait}/${r.worst} ms ${r.glide}/${r.far} px`.padEnd(22)}).join('')+`${rows[n].even} px  ${rows[n].speed}  ${rows[n].stutter} px ${rows[n].stutters}`);
let bad=0;const fail=(...a)=>{bad++;console.log('FAIL',...a)};
if(check)for(const n in rows)if(n!=='alone')for(const k of K){const o=rows[n][k],s=rows.alone[k];if(o.n<4||o.wait>s.wait+12)fail(n,k,'waits',o.wait,'instead of',s.wait);if(o.glide>s.glide+7)fail(n,k,'glides',o.glide,'instead of',s.glide)}
if(check)for(const n in rows)if(n!=='alone'){if(rows[n].even>rows.alone.even+.6)fail(n,'uneven',rows[n].even);if(Math.abs(rows[n].stutter-rows.alone.stutter)>14)fail(n,'stutter',rows[n].stutter);if(Math.abs(rows[n].speed-1)>.04)fail(n,'speed',rows[n].speed)}
process.exit(bad?1:0);
