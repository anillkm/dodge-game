// The sound comes back after the player was in another app, also when the phone holds it back or stops its clock.
// Usage: PW=<package.json next to playwright> node tests/soundback.mjs <url> [engines]
import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const [url,engs='chromium']=process.argv.slice(2),pw=createRequire(process.env.PW||import.meta.url)('playwright');
for(const e of engs.split(',')){const b=await pw[e].launch(),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];p.on('pageerror',x=>err.push(x.message));
  await p.addInitScript(()=>{localStorage.setItem('echoskim.v1',JSON.stringify({v:1,nick:'',xp:900,stats:{runs:3},tut:true,asked:99,lid:'ab',set:{lang:'en'}}));window.acs=[];
    window.AudioContext=class extends AudioContext{constructor(o){super(o);acs.push(this);this.n=0}get currentTime(){return this.stop??super.currentTime}get state(){return this.say||super.state}resume(){return this.no?Promise.reject(Error('held back')):super.resume()}createBufferSource(){this.n++;return super.createBufferSource()}};
    let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid});window.away=h=>{hid=h;document.dispatchEvent(new Event('visibilitychange'))}});
  await p.goto(url+'?test');await p.waitForSelector('.home .play');const tap=()=>p.evaluate(()=>dispatchEvent(new Event('pointerup'))),runs=(i,t=6000)=>p.waitForFunction(i=>{const a=acs[i],n=a&&a.was;if(!a||a.state!=='running')return false;if(!n){a.was=[a.currentTime,a.n];return false}return a.currentTime>n[0]+.3&&a.n>n[1]},i,{timeout:t,polling:100}).then(()=>p.evaluate(i=>{acs[i].was=null},i)),n=()=>p.evaluate(()=>acs.length);
  await tap();await runs(0);
  // away and back
  await p.evaluate(()=>away(true));await p.waitForFunction(()=>acs[0].state==='suspended');await p.evaluate(()=>away(false));await runs(0);assert.equal(await n(),1);
  // the phone refuses at first, for longer than one question: the music comes back without a touch
  await p.evaluate(()=>{away(true);acs[0].no=true});await p.waitForFunction(()=>acs[0].state==='suspended');await p.evaluate(()=>{away(false);setTimeout(()=>acs[0].no=false,1500)});await runs(0);assert.equal(await n(),1);
  // it says that it runs, but the clock stands still: the next touch starts afresh, once, with the same track and volume
  await p.evaluate(()=>{acs[0].stop=acs[0].currentTime;acs[0].say='running'});await tap();assert.equal(await n(),1,'not at once');await p.waitForTimeout(3200);await tap();assert.equal(await n(),2);await runs(1);await tap();await tap();assert.equal(await n(),2,'only one new one');
  await p.evaluate(()=>{acs[0].say=null});assert.equal(await p.evaluate(()=>acs[0].state),'closed');
  // long away does not count as silence
  await p.evaluate(()=>away(true));await p.waitForTimeout(3000);await p.evaluate(()=>away(false));await tap();await runs(1);assert.equal(await n(),2);
  assert.deepEqual(err,[]);await b.close();console.log('sound comes back',e)}
process.exit(0);
