// Measures every upgrade and the strongest builds with the bot: survival time and score against a run without upgrades.
// Usage: node tests/balance.mjs [seeds] [ups|sets|diffs] [part] [parts]
import {Game} from '../public/js/game.js';import {botInput} from '../public/js/bot.js';import {DIFFS,UPGRADES,SETS} from '../public/js/content.js';
const n=+process.argv[2]||12,what=process.argv[3]||'ups',part=+process.argv[4]||0,parts=+process.argv[5]||1,U=id=>UPGRADES.find(u=>u.id===id);
function run(d,seed,list,normal){
  const g=new Game({mode:'endless',diff:DIFFS[d],seed,headless:true});if(!normal){g.offer=()=>g.nextWave();for(const id of list){const u=U(id);g.up[id]=(g.up[id]||0)+1;u.u(g.s,g);if(g.tagCount(u.tag)>=3&&!g.sets.has(u.tag)){g.sets.add(u.tag);if(u.tag==='guard')g.phoenix=true}}g.hp=g.s.maxHp;g.dashes=g.s.charges}
  let i=0;while(g.state!=='over'&&i++<60*900){if(g.state==='upgrade')g.choose((seed+i)%g.choices.length);else g.update(1/60,botInput(g))}return{t:g.t,s:g.score,w:g.wave,m:g.run.maxMult}}
const avg=(d,l,normal)=>{const o={t:0,s:0,w:0};for(let k=0;k<n;k++){const r=run(d,k*7919+11,l,normal);for(const q in o)o[q]+=r[q]/n}return o};
if(what==='diffs'){for(let d=0;d<5;d++){const r=avg(d,[],true);console.log(DIFFS[d].name.padEnd(9),'wave',r.w.toFixed(1),'time',r.t.toFixed(0),'score',r.s.toFixed(0))}}
else{const b=avg(2,[]);console.log('base time',b.t.toFixed(0),'score',b.s.toFixed(0),'per minute',(b.s/b.t*60).toFixed(0));
  const L=what==='ups'?UPGRADES.map(u=>[u.id+' x'+u.max,Array(u.max).fill(u.id)]):[...Object.keys(SETS).map(t=>['set '+t,UPGRADES.filter(u=>u.tag===t).flatMap(u=>Array(u.max).fill(u.id)).slice(0,99)]),['score build',['over','over','over','greed','greed','greed','momentum','momentum','momentum','edgew']],['tank build',['heart','heart','heart','bubble','bubble','print','print','bloom','bloom','bloom','after','after']]];
  L.forEach(([k,l],i)=>{if(i%parts!==part)return;const r=avg(2,l);console.log(k.padEnd(14),'time x'+(r.t/b.t).toFixed(2),'score x'+(r.s/b.s).toFixed(2),'per minute x'+(r.s/r.t/(b.s/b.t)).toFixed(2))})}
