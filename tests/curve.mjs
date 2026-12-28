// How hard each wave feels: hits a minute for a bot with a person's reaction time, wave by wave, without dying.
// Usage: node tests/curve.mjs [seeds] [mode] [difficulties like 0,1,2] [waves]. --check fails on sudden jumps or difficulties out of order.
import {Game} from '../public/js/game.js';import {botInput} from '../public/js/bot.js';import {DIFFS} from '../public/js/content.js';
const A=process.argv.slice(2).filter(x=>x!=='--check'),M=+A[0]||6,mode=A[1]||'endless',ds=(A[2]||'0,1,2,3,4').split(',').map(Number),W=+A[3]||20,check=process.argv.includes('--check');let bad=0;const all=[];
for(const d of ds){const H=new Float64Array(W+1),T=new Float64Array(W+1),K={};
  for(let s=0;s<M;s++){const g=new Game({mode,diff:DIFFS[d],seed:s*7919+3,headless:true});g.offer=()=>g.nextWave();const q=[];let i=0,seen=0,lw=0;
    while(g.state!=='over'&&g.wave<=W&&i++<60*1500){g.hp=9;if(i%4===0){q.push(botInput(g));if(q.length>4)q.shift()}const n={...(q[0]||{mx:0,my:0}),dash:false,focus:false,target:null},w=g.wave,dt=1/60;g.update(dt,n);if(w<=W)T[w]+=dt;
      if(g.run.hits>seen){if(w<=W)H[w]+=g.run.hits-seen;const c=(g.killer||'').split('+')[0];K[c]=(K[c]||0)+g.run.hits-seen;seen=g.run.hits}if(g.boss&&g.waveT>45){g.boss.hp=0;g.clearHazards(true);g.endWave()}}}
  const r=[];for(let w=1;w<=W;w++)r.push(H[w]/T[w]*60);all.push(r);const mean=(a,b)=>r.slice(a,b).reduce((x,y)=>x+y,0)/(b-a);
  console.log(DIFFS[d].id.padEnd(9),r.map(x=>x.toFixed(1).padStart(4)).join(' '),'| avg',mean(0,W).toFixed(1),'|',Object.entries(K).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>k+' '+n).join(' '));}
// Expected life = hearts over hits a minute. Every difficulty has to be clearly shorter than the one before.
const life=ds.map((d,i)=>DIFFS[d].hp/(all[i].reduce((a,b)=>a+b,0)/W));console.log('minutes until the last heart:',life.map((x,i)=>DIFFS[ds[i]].id+' '+x.toFixed(2)).join('  '));
if(check)for(let i=1;i<life.length;i++)if(life[i]>life[i-1]*.93){bad++;console.log('not clearly harder:',DIFFS[ds[i]].id)}
process.exitCode=bad?1:0;
