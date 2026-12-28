// 1) Every pattern is escapable: flood the set of positions a player could reach without dashing.
// 2) Full runs in every mode never crash.
import {Game} from '../public/js/game.js';import {DIFFS,WORLDS,UPGRADES,WEEKLY} from '../public/js/content.js';import {CH,CH_IDS,PAIRS} from '../public/js/challenges.js';import {P,LIGHT} from '../public/js/patterns.js';import {BOSS_IDS,Boss,bossInfo} from '../public/js/bosses.js';import {makeRng} from '../public/js/rng.js';import {botInput} from '../public/js/bot.js';import {plausible} from '../worker/index.js';import {S,Wall} from '../public/js/hazards.js';
const N=40,C=S/N;let bad=0;
function flood(g,secs,edge){ // 4-neighbour spread every C/speed seconds
  let set=new Uint8Array(N*N),min=1e9;const ci=v=>Math.min(N-1,Math.max(0,Math.floor(v/C)));set[ci(g.player.y)*N+ci(g.player.x)]=1;
  let acc=0,fr=false;const every=C/g.s.speed;
  for(let t=0;t<secs;t+=1/60){
    g.inv=99;const i=botInput(g);g.update(1/60,i);g.echoes=[];acc+=1/60;if(g.state!=='play')break;
    if(acc>=every){acc-=every;const n=set.slice();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(set[y*N+x]){if(x)n[y*N+x-1]=1;if(x<N-1)n[y*N+x+1]=1;if(y)n[(y-1)*N+x]=1;if(y<N-1)n[(y+1)*N+x]=1}set=n}
    if((fr=!fr))continue;
    const hz=[];if(g.boss)hz.push(g.boss);for(const h of g.hazards){if(h.kind==='bullet'&&h.vx!==undefined){const R=h.r+7;for(let y=ci(h.y-R);y<=ci(h.y+R);y++)for(let x=ci(h.x-R);x<=ci(h.x+R);x++)if(h.dist((x+.5)*C,(y+.5)*C)<=7)set[y*N+x]=0}else if(h.kind!=='marker')hz.push(h)}
    if(edge&&g.inset>0){const l=edge();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(set[y*N+x]){const X=(x+.5)*C,Y=(y+.5)*C;if(X<l-C||Y<l-C||X>S-l+C||Y>S-l+C){set[y*N+x]=0;const nx=Math.min(N-1,Math.max(0,ci(Math.min(S-l,Math.max(l,X))))),ny=ci(Math.min(S-l,Math.max(l,Y)));set[ny*N+nx]=1}}}
    let cnt=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(set[y*N+x]){const X=(x+.5)*C,Y=(y+.5)*C;for(const h of hz)if(h.dist(X,Y)<=7){set[y*N+x]=0;break}cnt+=set[y*N+x]}
    min=Math.min(min,cnt);if(!cnt)return{t,min:0};
  }return{t:secs,min};
}
const mk=(d,seed,mode='training')=>{const g=new Game({mode,diff:DIFFS[d],seed,headless:true});return g};
{const g=mk(1,1);g.tut='noecho';g.hazards.push(new Wall({side:0,warn:.2,v:200,gaps:[]}));if(flood(g,8).min)throw Error('control: a wall without a gap should be unescapable')}
const res={};const part=process.argv[2]||'all';
if(part==='all'||part==='patterns'){for(const[tab,o]of[['main',P],['light',LIGHT]])for(const n in o)for(const d of[1,2,3,4]){let f=0,T=3,ks=[0,3,6];for(const k of ks)for(let s=0;s<2;s++){const g=mk(d,s*31+7);g.tut='noecho';let c=o[n](g,makeRng(s*97+13),k),w=0;const u=g.update.bind(g);g.update=(dt,i)=>{w-=dt;let z=0;while(c&&w<=0&&z++<9){const q=c.next();if(q.done)c=null;else w+=q.value}u(dt,i)};const r=flood(g,12);if(!r.min)f++}
  (res[n]??=[])[d]=f+'/'+T*2;if(f)bad++}
console.log('unescapable (difficulty 1..4):');for(const n in res)console.log(' ',n.padEnd(11),res[n].slice(1).join('  '));}
if(part==='all'||part==='bosses')for(const id of BOSS_IDS){const out=[];for(const d of[1,2,3,4]){let f=0;for(let s=0;s<2;s++){const g=mk(d,s+3);const wi=WORLDS.findIndex(w=>w.boss===id);g.setWorld(wi);g.tut='noecho';g.boss=new Boss(id,1+wi*.8+DIFFS[d].dens,makeRng(s*5+1));if(id==='abyss')g.player.y=640;g.endWave=()=>{g.boss=null;g.state='over'};const r=flood(g,110);if(!r.min){f++}}out.push(f+'/2');if(f)bad++}console.log('  boss',id.padEnd(7),out.join('  '))}
if(part==='all'||part==='challenges'){ // real waves with each twist forced on, including the director and its ban list
  for(const ids of[...CH_IDS.map(i=>[i]),...PAIRS]){if(ids.length===1&&['swarm','nodash'].includes(ids[0]))continue;const out=[];
    for(const d of[1,4]){let f=0;for(let sd=0;sd<3;sd++){const g=mk(d,sd*13+5,'endless');g.tut=false;g.wave=[3,8,14][sd];g.setWorld([0,2,4][sd]);g.nextWave();g.waveDur=1e9;g.plan=[];if(g.boss)continue;g.hit=()=>{};g.waveT=0;g.startChallenge(ids);const lo=()=>14+g.inset;const r=flood(g,CH[ids[0]].dur+1,lo);if(!r.min)f++}out.push(f+'/3');if(f)bad++}console.log('  twist',ids.join('+').padEnd(18),out.join('  '))}
}
if(part==='all'||part==='runs'){
 console.log('bot runs:');for(const mode of['adventure','endless','rush','bossrush','event'])for(const d of[0,1,3]){let chs=0,why='';let w=0,sc=0,tm=0,gz=0,win=0;const M=3;for(let s=0;s<M;s++){const g=new Game({mode,diff:DIFFS[d],seed:s*17+1,headless:true,mods:mode==='event'?WEEKLY[(s+d)%8].mods:[]});let i=0;while(g.state!=='over'&&i++<60*900){if(g.state==='upgrade')g.choose(s%3%g.choices.length);else g.update(1/60,botInput(g))}w+=g.run.waves;sc+=g.run.score||g.score;tm+=g.t;if(g.state!=='over')g.finish(false);gz+=g.run.grazes;chs+=g.run.challenges;why=plausible(g.run,mode,DIFFS[d].id,1e9)||why;win+=g.run.win?1:0;if(!Number.isFinite(g.score))throw Error('NaN score')}console.log(' ',mode.padEnd(10),DIFFS[d].name.padEnd(9),'waves',(w/M).toFixed(1),'time',(tm/M|0)+'s','score',(sc/M|0),'grazes',(gz/M|0),'wins',win,'challenges',chs,why&&('REJECTED: '+why));if(why)bad++}
}
console.log(bad?`${bad} pattern/difficulty cells had an unescapable case`:'all escapable');process.exitCode=bad?1:0;
