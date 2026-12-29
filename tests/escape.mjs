// Proof of fairness: many seeded stretches of real play in every mode, difficulty, world, boss and timed event.
// A flood tracks every place a careful player could have walked to since the wave began: no dash, no upgrade,
// slowed by wind, currents, gravity and ice. The run fails if that set is ever empty.
// Usage: node tests/escape.mjs [runs] [part] [parts]
import {DECREE_IDS} from '../public/js/period.js';import {Game} from '../public/js/game.js';import {DIFFS} from '../public/js/content.js';import {CH,CH_IDS,PAIRS} from '../public/js/challenges.js';import {pace} from '../public/js/reach.js';import {botInput} from '../public/js/bot.js';import {S,Wall} from '../public/js/hazards.js';
const N=40,C=S/N,ci=v=>Math.min(N-1,Math.max(0,Math.floor(v/C)));
export function trace(g,secs,hooks={}){
  // Several floods: one from the start of the wave, and one from every spot where the bot carried on after a hit or a dash,
  // because attacks are aimed at and checked for the real position. A dead end counts when no flood older than a second is left.
  let F=[],w=-1,acc=0,tick=0,fails=[],off=false,now=0;const start=()=>{const s=new Uint8Array(N*N);s[ci(g.player.y)*N+ci(g.player.x)]=1;F.push({s,t:now});if(F.length>6)F.splice(1,1)},reset=()=>{F=[];start()};reset();
  for(let t=0;t<secs&&g.state!=='over';t+=1/60){
    now=t;if(g.state==='upgrade'){g.choose(tick%g.choices.length);continue}g.inv=Math.max(g.inv,.5);g.hp=Math.max(g.hp,2);g.update(1/60,botInput(g));tick++;hooks.step&&hooks.step(g,t);if(g.state!=='play'){continue}if(g.wave!==w){w=g.wave;reset()}
    acc+=1/60*pace(g)/C;if(acc>=1){acc-=1;for(const f of F){const set=f.s,n=set.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(set[y*N+x]){if(x)n[y*N+x-1]=1;if(x<N-1)n[y*N+x+1]=1;if(y)n[(y-1)*N+x]=1;if(y<N-1)n[(y+1)*N+x]=1}f.s=n}}
    if(tick%2)continue;const R=g.has('big')?10.5:7,hz=[],px=g.player.x,py=g.player.y;let hit=g.dashT>0;if(g.boss)hz.push(g.boss);for(const e of g.echoes)if(e.live&&!e.grace)hz.push(e);
    const bad=new Uint8Array(N*N);for(const h of g.hazards){if(h.kind==='marker'||h.dead)continue;if(h.dist(px,py)<=R)hit=true;if(h.kind==='bullet'&&h.vx!==undefined){const q=h.r+R;for(let y=ci(h.y-q);y<=ci(h.y+q);y++)for(let x=ci(h.x-q);x<=ci(h.x+q);x++)if(h.dist((x+.5)*C,(y+.5)*C)<=R)bad[y*N+x]=1}else hz.push(h)}
    const l=14+g.inset;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x;if(bad[k]||!F.some(f=>f.s[k]))continue;const X=(x+.5)*C,Y=(y+.5)*C;
      if(g.inset>1&&(X<l-C||Y<l-C||X>S-l+C||Y>S-l+C)){const a=ci(Math.min(S-l,Math.max(l,X))),b=ci(Math.min(S-l,Math.max(l,Y)));for(const f of F)if(f.s[k])f.s[b*N+a]=1;bad[k]=1;continue}
      for(const h of hz)if(h.dist(X,Y)<=R){bad[k]=1;break}}
    for(const f of F){let n=0;for(let k=0;k<N*N;k++){if(bad[k])f.s[k]=0;n+=f.s[k]}f.n=n}
    if(!F.some(f=>f.n&&(f.t===F[0].t||t-f.t>1))){fails.push({t:+t.toFixed(1),wave:g.wave,last:g.last,ev:g.ev.map(e=>e.id).join('+'),kinds:[...new Set(g.hazards.map(h=>h.kind))].join(),boss:g.boss&&g.boss.id,world:g.world.id});reset()}
    F=F.filter((f,i)=>f.n||t-f.t<.05);if(!F.length)reset();if(hit)off=true;else if(off){off=false;start()}
  }return fails;
}
const HP={adventure:1,endless:1,rush:1,bossrush:1,daily:1,event:1,rival:1};
if(process.argv[1].endsWith('escape.mjs')){
  {const g=new Game({mode:'training',diff:DIFFS[1],seed:1,headless:true});g.direct=()=>{};g.admit=function(l){this.hazards.push(...l)};g.tut='noecho';g.hazards.push(new Wall({side:0,warn:.2,v:200,gaps:[]}));if(!trace(g,6).length)throw Error('control: a wall without a gap should fail')}
  const total=+process.argv[2]||400,only=+process.env.ONLY||-1,part=+process.argv[3]||0,parts=+process.argv[4]||1,modes=Object.keys(HP),tw=[...CH_IDS.map(i=>[i]),...PAIRS];let bad=0,n=0,secs=0,wait=0,drop=0,spawn=0;const by={};
  for(let i=part;i<total;i+=parts){if(only>=0&&i!==only)continue;
    const mode=modes[i%7],d=i%5===4?4:(i*7>>1)%5,seed=(i*2654435761)>>>0,g=new Game({mode,rival:mode==='rival'?{kind:(i/7|0)%4,hp:4000*[1,.6,.4,.2,.09][(i/28|0)%5],max:4000,rage:i%4}:undefined,diff:DIFFS[d],seed,headless:true,world:mode==='adventure'?i%5:0,mods:mode==='daily'?[DECREE_IDS[(i/7|0)%9]]:mode==='event'?[['overdrive'],['mirror'],['giant'],['zerog'],['dark'],['swarm'],['wind'],['still']][i%8]:[]});
    while(g.state==='upgrade')g.choose(i%g.choices.length);if(mode!=='rush'&&mode!=='rival'){g.wave=mode==='bossrush'?i%5:mode==='adventure'?g.wave-1+i%5:(i*13)%32;g.nextWave()}
    const ids=tw[(i/7|0)%tw.length],ev=!g.boss&&mode!=='event';let done=false;const f=trace(g,mode==='rival'?110:g.boss?70:38,{step:(g,t)=>{if(ev&&!done&&t>3&&g.state==='play'){done=true;g.plan=[];g.inc=null;for(const e of g.ev)e.t=0;g.startChallenge(ids)}}});n++;secs+=g.t;wait+=g.waited;drop+=g.dropped;
    if(f.length){bad++;console.log('NO WAY OUT',i,mode,DIFFS[d].id,JSON.stringify(f[0]));const k=(f[0].boss||f[0].last)+'/'+f[0].ev;by[k]=(by[k]||0)+1}
  }
  console.log(`${n} runs, ${Math.round(secs/60)} minutes of play, ${bad} without a way out; ${wait} attacks were held back, ${drop} dropped`);if(bad)process.exitCode=1;
}
