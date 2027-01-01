// The arena never moves during a run: wide scores, long wave names, more hearts and a new line beside the score push nothing, and nothing leaves the screen.
// Usage: PW=<package.json next to playwright> node tests/steady.mjs <url> [engines]
import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const [url,engs='chromium']=process.argv.slice(2),pw=createRequire(process.env.PW||import.meta.url)('playwright'),SZ=[[320,454],[360,640],[375,553],[390,664],[412,732],[820,1180],[568,320],[667,331],[844,340],[1024,700],[1366,768]];
for(const e of engs.split(',')){const b=await pw[e].launch(),bad=[];
  for(const lang of['tr','en']){const c=await b.newContext({viewport:{width:390,height:664},hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',x=>err.push(x.message));
    await p.addInitScript(l=>localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:900,stats:{runs:3},tut:true,asked:99,lid:'ab',best:{'endless:calm':3e5,'endless.calm':3e5},set:{mute:true,lang:l}})),lang);await p.goto(url+'?test');await p.waitForSelector('.home .play');await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>{document.documentElement.classList.add('touch');__t.begin({mode:'endless',diff:'calm',world:0});window.k=setInterval(()=>{const g=__t.g;if(g){g.inv=9;g.hazards.length=0;if(window.want)Object.assign(g,want),g.s.maxHp=want.hp}},5)});await p.waitForFunction(()=>__t.phase==='play'&&__t.g.state==='play');
    for(const[w,h]of SZ){await p.setViewportSize({width:w,height:h});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);let first=null;
      for(const[score,mult,wave,hp,best]of[[0,1,1,3,0],[9999,9.9,5,3,0],[130680,10,5,1,0],[137889,10,5,1,1],[999999,10,25,5,1],[1234567,10,99,7,1],[88888888,10,188,7,1]]){
        const r=await p.evaluate(async([score,mult,wave,hp,best])=>{window.want={score,mult,wave,hp};const f=()=>new Promise(requestAnimationFrame);for(let i=0;i<4;i++)await f();document.querySelector('#h-best').hidden=!best;await f();
          const q=e=>{const r=document.querySelector(e).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(x=>Math.round(x*10)/10)},txt=e=>{const x=document.querySelector(e);if(!x||!x.textContent)return null;const g=document.createRange();g.selectNodeContents(x);const r=g.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]};
          return{slot:q('#slot-play'),t:{score:txt('#h-score'),mult:txt('#h-mult b'),wave:txt('#h-wave'),best:best?txt('#h-best span'):null},hp:q('#h-hp'),pause:q('#b-pause'),lines:Math.round(document.querySelector('#h-wave').firstChild?(()=>{const g=document.createRange();g.selectNodeContents(document.querySelector('#h-wave').firstChild);return g.getClientRects().length})():1)}},[score,mult,wave,hp,best]);
        const at=`${e} ${lang} ${w}x${h} ${score}`;if(!first)first=r.slot;if(String(r.slot)!==String(first))bad.push(at+' the arena moves '+first+' > '+r.slot);if(r.lines>1)bad.push(at+' the wave breaks into lines');
        const hit=(a,b)=>a&&b&&a[0]<b[2]-1&&b[0]<a[2]-1&&a[1]<b[3]-3&&b[1]<a[3]-3,T=Object.entries({...r.t,slot:r.slot,hp:r.hp,pause:r.pause});
        for(const[k,q]of T)if(q&&(q[0]<-1||q[2]>w+1||q[1]<-4))bad.push(at+' '+k+' leaves the screen '+q.map(Math.round));
        for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(hit(T[i][1],T[j][1]))bad.push(at+' '+T[i][0]+' on '+T[j][0]+' '+T[i][1].map(Math.round)+' / '+T[j][1].map(Math.round))}}
    assert.deepEqual(err,[]);await c.close()}
  await b.close();assert.deepEqual(bad.slice(0,14),[],bad.length+' problems');console.log('the arena stands still',e)}
process.exit(0);
