// The real page in every browser engine: a run played there must come out the same on the server, and one changed from the console must not be ranked.
// Usage: node tests/judge-page.mjs <site folder> [chromium,webkit,firefox]
import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {createRequire} from 'node:module';
const[root='public',list='chromium']=process.argv.slice(2),pw=createRequire((process.env.PW||process.cwd())+'/')('playwright'),PORT=8791,U=`http://localhost:${PORT}/?test`,S=spawn(process.execPath,['--no-warnings',import.meta.dirname+'/serve.mjs'],{env:{...process.env,PORT,ROOT:root,STRICT:'1'},stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
try{await Promise.all(list.split(',').map(async eng=>{
  const b=await pw[eng].launch(),c=await b.newContext({viewport:{width:420,height:800},hasTouch:true}),errs=[];
  const go=async(mode,diff,hack,how)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>window.__t);
    await p.evaluate(async()=>{if(!__t.store.acct){const r=await(await fetch('/api/name',{method:'POST',body:JSON.stringify({name:'P'+Math.random().toString(36).slice(2,9)})})).json();__t.store.acct=r.auth;__t.store.nick=r.name}__t.store.tut=true});
    const got=p.waitForResponse(r=>r.url().endsWith('/api/submit'),{timeout:9e4});
    await p.evaluate(([mode,diff,hack,how])=>{const t=__t;t.begin({mode,diff,world:0});const t0=performance.now(),f=()=>{const g=t.g;if(t.phase!=='play'||!g)return;if(hack){g.mult=10;if(g.t<12)g.inv=9}
      if(g.state==='upgrade')document.querySelector('.card[data-i],.pick [data-i],[data-a="0"],.up')?.click();const i=t.bot(),early=g.t<16;if(how==='finger'){t.input.source='touch';t.input.target=early?{x:g.player.x+i.mx*37.3,y:g.player.y+i.my*41.7}:null}else{t.input.mx=early?i.mx:0;t.input.my=early?i.my:0}if(i.dash&&early)t.input.dash=true;setTimeout(f,7)};f()},[mode,diff,hack,how]);
    const r=await got,j=await r.json().catch(()=>({}));await p.close();return[r.status(),j]};
  for(const[m,d,how]of[['endless','hairline','keys'],['bossrush','brutal','finger'],['rush','sharp','finger']]){const[s,j]=await go(m,d,false,how);assert.equal(s,200,eng+' '+m+' '+JSON.stringify(j));assert.ok(j.all>=1)}
  const[s,j]=await go('endless','hairline',true,'keys');assert.equal(s,422,eng+' a changed page '+JSON.stringify(j));assert.deepEqual(errs,[]);await b.close();console.log(eng,'ok')}))}finally{S.kill()}
