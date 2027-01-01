// The page stands still from the start of a run to its end: real swipes on every part of the screen, while playing, choosing and pausing.
// Usage: PW=<package.json next to playwright> node tests/still.mjs <url>        (Chromium: it alone takes real touches from a test)
import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const url=process.argv[2],b=await createRequire(process.env.PW||import.meta.url)('playwright').chromium.launch();
for(const[w,h]of[[390,664],[320,454],[568,320]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:900,stats:{runs:3},tut:true,asked:99,lid:'ab',set:{mute:true,lang:'tr'}})));await p.goto(url+'?test');await p.waitForSelector('.home .play');
  // whatever could make the page longer than the screen, as the bars and the keyboard of a phone do
  await p.evaluate(()=>{const d=document.createElement('div');d.style.cssText='height:200vh;width:10px';document.body.append(d);scrollTo(0,90)});
  const cd=await c.newCDPSession(p),T=(type,pts)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:pts}),where=()=>p.evaluate(()=>{const r=document.querySelector('#cv').getBoundingClientRect();return[scrollX,scrollY,document.body.scrollTop,visualViewport.offsetTop,visualViewport.pageTop,r.top,r.left].map(Math.round)});
  const swipe=async(x,y,k)=>{await T('touchStart',[{x,y,id:1}]);for(let i=1;i<=6;i++){await T('touchMove',[{x:x+i,y:y+k*i*12,id:1}]);await p.waitForTimeout(16)}await T('touchEnd',[]);await p.waitForTimeout(60)};
  const all=async n=>{for(const[x,y]of[[.5,.5],[.2,.85],[.85,.85],[.3,.06]])for(const k of[-1,1]){await swipe(w*x,h*y,k);assert.deepEqual(await where(),[0,0,0,0,0,0,0],`${w}x${h} ${n} at ${x},${y}`)}};
  await p.evaluate(()=>{__t.begin({mode:'endless',diff:'calm',world:0});window.k=setInterval(()=>{if(__t.g){__t.g.hp=3;__t.g.inv=9}},40)});await p.waitForFunction(()=>__t.phase==='play'&&__t.g.state==='play');await all('playing');
  await p.evaluate(()=>__t.go.home&&__t.g&&document.querySelector('#b-pause').click());await p.waitForFunction(()=>__t.phase==='pause');
  // a card that is longer than the screen still scrolls, inside itself, and never the page
  const card=await p.evaluate(()=>{const o=document.querySelector('#ui .over,#ui .sheet');return[o.scrollHeight-o.clientHeight,getComputedStyle(o).touchAction]});assert.equal(card[1],'pan-y');await swipe(w*.5,h*.8,-1);if(card[0]>20)assert.ok(await p.evaluate(()=>document.querySelector('#ui .over,#ui .sheet').scrollTop>5),'the card scrolls');assert.deepEqual(await where(),[0,0,0,0,0,0,0]);
  await p.evaluate(()=>__t.go.home());await p.waitForSelector('.home .play');assert.ok(!await p.evaluate(()=>document.body.classList.contains('playing')));assert.deepEqual(err,[]);await c.close();console.log('stands still',w+'x'+h,'card longer by',card[0])}
await b.close();process.exit(0);
