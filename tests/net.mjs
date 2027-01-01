// Online runs: the same attacks for everyone, whatever each player does, whatever cards they take and however late a message is.
import assert from 'node:assert/strict';import {NetGame} from '../public/js/netgame.js';import {Game} from '../public/js/game.js';import {DIFFS} from '../public/js/content.js';import {P,LIGHT,HARD} from '../public/js/patterns.js';import {CH} from '../public/js/challenges.js';import {botInput} from '../public/js/bot.js';
const log=[];let who=null;for(const[tab,o]of[['main',P],['light',LIGHT],['hard',HARD]])for(const n of Object.keys(o)){const f=o[n];o[n]=function*(g,r,k){if(g.log)g.log.push([g.tick,tab[0]+n,Math.round(k*100)]);yield*f(g,r,k)}}
// secs of play for n players with different habits. late(i) = how long a room message takes to reach player i.
function room(mode,diff,seed,n,secs,{late=()=>6,mods=[],die=()=>false}={}){
  let tick=0;const gs=[],msgs=[];const state={dmg:{},led:{},pick:{}};
  for(let i=0;i<n;i++){const g=new NetGame({mode,diff:DIFFS[diff],seed,headless:true,mods,kind:1,drill:'bullets',settings:{},net:{tick:()=>tick,others:()=>[]}});g.log=[];g.sent=0;g.told=0;const st=g.startChallenge.bind(g);g.startChallenge=ids=>{g.log.push([g.tick,'c'+ids.join('+'),0]);st(ids)};const ch=g.clearHazards.bind(g);g.clearHazards=(...a)=>{ch(...a);if(g.boss)g.log.push([g.tick,'cut',0])};const nw=g.nextWave.bind(g);g.nextWave=()=>{nw();g.log.push([g.tick,'wave'+g.wave+g.world.id,0])};gs.push(g)}
  const rnd=(i=>()=>((i=Math.imul(i^i>>>15,2246822519)+1|0)>>>0)/4294967296)(seed+5);
  for(let f=0;f<secs*60&&gs.some(g=>g.state!=='over');f++){
    tick+=2;for(const m of msgs.splice(0)){if(m.at>tick){msgs.push(m);continue}const g=gs[m.i];if(m.hp)g.ledger.push(m.hp);else g.go(m.no,m.t)}
    gs.forEach((g,i)=>{
      if(g.state==='over')return;if(g.state==='upgrade'&&rnd()<[.05,.01,.2,0][i%4])g.choose(Math.floor(rnd()*g.choices.length));
      const inp=i%3===0?botInput(g):i%3===1?{mx:Math.sin(f/20),my:Math.cos(f/31),dash:f%90===0}:{mx:0,my:0};if(!g.out&&!die(i,g))g.hp=g.s.maxHp=9;else if(die(i,g)&&!g.out)g.lose();g.update(1/60,inp);
      if(g.dmgOut-g.sent>.01){const d=(g.dmgOut-g.sent)/n;g.sent=g.dmgOut;const e={w:g.wave,tick:tick+60,d};gs.forEach((_,j)=>msgs.push({at:tick+late(j),i:j,hp:e}))}
      if(g.state==='ready'&&g.told!==g.offerNo){g.told=g.offerNo;const p=state.pick[g.offerNo]=(state.pick[g.offerNo]||0)+1;if(p===n){const t=tick+60;gs.forEach((_,j)=>msgs.push({at:tick+late(j),i:j,no:g.offerNo,t}))}}});
  }return gs}
// A device that hears of a boss's new phase very late may have begun one attack the others never saw. The new phase sweeps it away ('cut'), so it is left out here, but only if it was that young.
const swept=(a,l,tol)=>{const r=[];for(let i=0;i<l.length;i++){const x=l[i],n=l[i+1],y=a[r.length];if(tol&&n&&n[1]==='cut'&&x[1][0]==='m'&&y&&y[1]==='cut'&&n[0]-x[0]<=tol)continue;r.push(x)}return r};
const same=(gs,what,tol=0)=>{const a=gs[0].log;if(tol)for(const g of gs)g.log=swept(a,g.log,tol);assert.ok(a.length>4,what+' '+a.length);for(const g of gs.slice(1)){const n=Math.min(a.length,g.log.length);assert.ok(Math.abs(a.length-g.log.length)<=2,what+' length '+a.length+' '+g.log.length);for(let i=0;i<n;i++){assert.equal(g.log[i][1],a[i][1],what+' attack '+i+' '+JSON.stringify([a.slice(i-2,i+2),g.log.slice(i-2,i+2)]));assert.ok(Math.abs(g.log[i][0]-a[i][0])<=tol,what+' time '+i+' '+(g.log[i][0]-a[i][0]))}}};
for(const m of['adventure','endless','rush','bossrush','daily','event','rival','training'])for(const d of[0,1,4]){const gs=room(m,d,7+d*31,4,m==='rush'||m==='training'?75:170,{mods:m==='event'?['still']:m==='daily'?['wind']:[]});same(gs,m+' '+d);assert.equal(gs[0].diff.id,DIFFS[d].id,'every difficulty counts');if(m==='rush'||m==='training')assert.ok(gs.every(g=>g.state==='over'&&g.out.win&&g.out.tick===gs[0].out.tick),m+' ends together')}
console.log('same attacks at the same moment in every mode');
for(const s of[1,2,3])same(room('endless',3,s*97,3,240),'long run '+s);
for(const seed of[5,85,155]){const gs=room('bossrush',1,seed,3,265,{late:i=>[6,6,140][i]});same(gs,'late messages',170);const w=gs.map(g=>g.log.filter(x=>x[1].startsWith('wave')).pop());assert.ok(Math.abs(w[0][0]-w[2][0])<=82&&w[0][1]===w[2][1],'being late never adds up '+JSON.stringify(w));assert.ok(gs[0].wave>2,'bosses fall '+gs[0].wave)}
{const gs=room('endless',1,11,3,60,{die:(i,g)=>i===1&&g.t>20});same(gs,'after a death');assert.ok(gs[1].out&&!gs[1].out.win&&gs[1].out.tick<2600,'dead');const sc=gs[1].score;assert.equal(gs[1].out.run.score,Math.floor(sc),'the score stands still');assert.ok(!gs[0].out)}
// your own character: one frame of input moves it at once, with no message from anywhere
{let tick=0;const g=new NetGame({mode:'endless',diff:DIFFS[1],seed:3,headless:true,settings:{},net:{tick:()=>tick,others:()=>[]}});for(let i=0;i<30;i++){tick+=2;g.update(1/60,{mx:0,my:0})}const x=g.player.x;tick+=2;g.update(1/60,{mx:1,my:0});assert.ok(g.player.x>x+1,'moves in the same frame');
 tick+=1200;for(let i=0;i<5;i++)g.update(1/60,{mx:0,my:0});assert.equal(g.tick,tick,'ten seconds away are caught up within five frames')}
// Absolute Death and Absolute Life play over the shared run
{const gs=room('endless',1,21,2,1);const mk=o=>{let tick=0;const g=new NetGame({mode:'endless',diff:DIFFS[1],seed:21,headless:true,settings:{},...o,net:{tick:()=>tick,others:()=>[]}});g.log=[];g.fw=s=>{for(let i=0;i<s*60;i++){tick+=2;if(g.keep)g.hp=9;g.update(1/60,{mx:0,my:0})}};return g};
 const a=mk({}),b=mk({doom:15}),c=mk({grace:true});a.s.maxHp=9;a.keep=1;a.fw(40);b.s.maxHp=9;b.keep=1;b.fw(40);assert.equal(b.out.run.fate,'death');assert.ok(!b.fate&&b.sceneDone);assert.deepEqual(b.log,a.log,'the run under the scene is the same');
 c.fw(3);c.hp=1;c.inv=0;c.s.bubble=0;c.hit({kind:'bullet'});assert.ok(c.fate&&!c.out);c.fw(9);assert.ok(!c.fate&&c.run.life===1);c.s.maxHp=9;c.keep=1;c.fw(28);assert.deepEqual(c.log,a.log)}
// solo runs are untouched
{const g=new Game({mode:'daily',diff:DIFFS[4],seed:4,headless:true});assert.equal(g.diff.id,'standard');assert.ok(!g.net)}
console.log('online runs ok');
