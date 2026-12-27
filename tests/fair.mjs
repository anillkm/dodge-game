// Real bot runs in every mode must pass the server's checks. Prints how much room is left.
import {Game} from '../public/js/game.js';import {botInput} from '../public/js/bot.js';import {DIFFS,WEEKLY} from '../public/js/content.js';import {plausible} from '../worker/index.js';
let top=0,bad=0,n=0,boss=99,norm=99;for(const mode of['adventure','endless','rush','bossrush','event','daily'])for(const d of[0,1,2,3,4])for(let s=0;s<4;s++){
 const g=new Game({mode,diff:DIFFS[d],seed:s*101+d*7+3,headless:true,world:mode==='adventure'?s:0,mods:mode==='event'?WEEKLY[(s+d)%8].mods:[]});let i=0;while(g.state!=='over'&&i++<60*420){if(g.state==='upgrade')g.choose((s+i)%g.choices.length);else g.update(1/60,botInput(g))}
 if(g.state!=='over')g.finish(false);const r=g.run,why=plausible(r,mode,mode==='daily'||mode==='event'?'standard':DIFFS[d].id,r.time);n++;
 if(mode!=='rush'&&mode!=='bossrush'){let q=0;r.log.forEach((x,i)=>{const w=r.wave-r.log.length+i+(r.wave>r.waves?0:1),dt=x[0]-q;q=x[0];if(w%5)norm=Math.min(norm,dt);else boss=Math.min(boss,dt)})}
 if(why){bad++;console.log('REFUSED',mode,DIFFS[d].id,s,why,JSON.stringify({w:r.wave,ws:r.waves,t:r.time,sc:r.score,log:r.log.map(x=>x[0])}))}}
console.log(`${n} runs, ${bad} refused, shortest wave ${norm.toFixed(1)} s, shortest boss ${boss.toFixed(1)} s`);if(bad)process.exit(1);
