// Everything the player earns lives in this browser.
import {COSMETICS} from './cosmetics.js';
import {makeRng,hash} from './rng.js';
const KEY='echoskim.v1';
const DEF={v:1,nick:'',xp:0,coins:0,own:[],eq:{skin:'spark',trail:'line',burst:'shatter',color:'sun'},best:{},stats:{},ach:{},boards:{},missions:{},world:0,tut:false,mode:'adventure',diff:'standard',
 set:{music:.6,sfx:.8,shake:1,reduced:false,colorblind:false,mouse:false,haptics:true,sens:1.3,keys:{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',dash:'Space',focus:'ShiftLeft',pause:'Escape',restart:'KeyR'}}};
const clone=o=>JSON.parse(JSON.stringify(o));
function load(){try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v===1){const d=clone(DEF);const o={...d,...j,eq:{...d.eq,...j.eq},set:{...d.set,...j.set,keys:{...d.set.keys,...(j.set||{}).keys}}};return o}}catch(e){}const d=clone(DEF);try{if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.set.reduced=true;d.set.shake=0}}catch(e){}return d}
export const store=load();
export function save(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}
export function reset(){for(const k in store)delete store[k];Object.assign(store,clone(DEF));save()}
export const need=l=>300+l*150;
export function levelOf(xp){let l=1;while(xp>=need(l)){xp-=need(l);l++}return{level:l,into:xp,need:need(l)}}
export const today=()=>new Date().toISOString().slice(0,10);
const week=()=>'w'+Math.floor((Date.now()/864e5+3)/7);
const T=[
 ['grazes',n=>`Graze ${n} hazards`,[40,60,80],[400,600]],['perfect',n=>`Land ${n} Perfect grazes`,[8,12,18],[80,120]],['echo',n=>`Graze your Echo ${n} times`,[5,8,12],[50,80]],
 ['phase',n=>`Dash through ${n} hazards`,[6,10,15],[60,100]],['waves',n=>`Clear ${n} waves`,[8,12,16],[60,90]],['clean',n=>`Clear ${n} waves without a hit`,[3,5,7],[25,40]],
 ['bosses',n=>`Beat ${n} boss${n>1?'es':''}`,[1,2],[7,10]],['runs',n=>`Finish ${n} runs`,[3,4,5],[20,30]],['events',n=>`Survive ${n} random event${n>1?'s':''}`,[1,2],[8,12]],['upgrades',n=>`Pick ${n} upgrades`,[4,6,8],[30,45]],
 ['score',n=>`Score ${n.toLocaleString('en')} points in total`,[8000,15000,25000],[120000,200000]],['time',n=>`Survive ${n/60} minutes in total`,[300,480,600],[3000,4500]],
];
export function missions(){
  const out=[];for(const[kind,k,gi,coins,xp]of[['daily',today(),2,40,120],['weekly',week(),3,200,700]]){
    let m=store.missions[kind];if(!m||m.key!==k)m=store.missions[kind]={key:k,prog:{},done:{}};
    const r=makeRng(hash('mission'+k));r.shuffle(T).slice(0,3).forEach((t,i)=>{const n=r.pick(t[gi]);out.push({kind,i,stat:t[0],text:t[1](n),goal:n,have:Math.min(n,Math.floor(m.prog[t[0]]||0)),claimed:!!m.done[i],coins,xp})});
  }return out;
}
export function claim(kind,i){const m=missions().find(x=>x.kind===kind&&x.i===i);if(!m||m.claimed||m.have<m.goal)return null;store.missions[kind].done[i]=1;store.coins+=m.coins;store.xp+=m.xp;add('coinsTotal',m.coins);add('missions',1);save();return m}
const add=(k,n)=>store.stats[k]=(store.stats[k]||0)+n,mx=(k,n)=>store.stats[k]=Math.max(store.stats[k]||0,n);
export const ACH=[
 ['first','First Light','Finish a run','runs',1],['runs25','Regular','Finish 25 runs','runs',25],['runs100','Resident','Finish 100 runs','runs',100],
 ['time30','Warmed Up','Survive 30 minutes in total','time',1800],['time300','Five-Hour Shift','Survive 5 hours in total','time',18000],
 ['graze100','Close Talker','Graze 100 hazards','grazes',100],['graze1000','Paper Thin','Graze 1,000 hazards','grazes',1000],['graze5000','No Personal Space','Graze 5,000 hazards','grazes',5000],['run100','Threading','100 grazes in one run','runGrazes',100],['run250','Sewing Machine','250 grazes in one run','runGrazes',250],
 ['perfect50','Sharp Eye','Land 50 Perfect grazes','perfect',50],['perfect500','Surgeon','Land 500 Perfect grazes','perfect',500],['perfect2000','Atom Splitter','Land 2,000 Perfect grazes','perfect',2000],
 ['echo50','Hello Again','Graze your Echo 50 times','echo',50],['echo250','Old Friends','Graze your Echo 250 times','echo',250],['echo1000','Self Aware','Graze your Echo 1,000 times','echo',1000],
 ['phase25','Not Here','Dash through 25 hazards','phase',25],['phase100','Intangible','Dash through 100 hazards','phase',100],['phase500','Rumour of a Player','Dash through 500 hazards','phase',500],
 ['mult5','Heating Up','Reach a x5 multiplier','maxMult',5],['mult10','Tenfold','Reach the x10 multiplier','maxMult',10],
 ['world1','Out of the Drift','Beat Prism','boss_prism',1],['world2','Through the Fire','Clear Cinder Works','boss_forge',1],['bossForge','Hammered','Beat Forge 3 times','boss_forge',3],['bossWarden','Thin Ice','Beat Warden','boss_warden',1],['bossAbyss','Spat Out','Beat Abyss','boss_abyss',1],['bossMirror','Face to Face','Beat Mirror','boss_mirror',1],['bosses25','Headhunter','Beat 25 bosses','bosses',25],
 ['adv','The Long Way Home','Finish Adventure','win_adventure',1],['advSharp','Whetted','Finish Adventure on Sharp or harder','win_adventure_hard',1],['rushAll','Clean Sweep','Finish Boss Rush','win_bossrush',1],
 ['wave10','Double Digits','Reach wave 10 in Endless','endlessWave',10],['wave25','Still Going','Reach wave 25 in Endless','endlessWave',25],['wave40','Perpetual Motion','Reach wave 40 in Endless','endlessWave',40],['hairline10','By a Hair','Reach wave 10 on Hairline','hairlineWave',10],
 ['rush10k','Busy Minute','Score 10,000 in 60-Second Rush','best_rush',10000],['rush40k','Overclocked','Score 40,000 in 60-Second Rush','best_rush',40000],['end100k','Six Figures','Score 100,000 in one run','bestAny',100000],['end500k','Half a Million','Score 500,000 in one run','bestAny',500000],
 ['clean5','Untouched','Clear 5 waves in one run without a hit','runClean',5],['clean50','Spotless','Clear 50 waves without a hit','clean',50],
 ['set1','Matching Set','Complete an upgrade set','sets',1],['set3','Overbuilt','Complete 3 sets in one run','runSets',3],['events10','Weatherproof','Survive 10 random events','events',10],
 ['daily3','Three-Peat','Play the Daily on 3 different days','dailies',3],['daily10','Creature of Habit','Play the Daily on 10 different days','dailies',10],['mission10','Errand Runner','Claim 10 missions','missions',10],['lvl10','Double Life','Reach level 10','level',10],['lvl20','Veteran','Reach level 20','level',20],['collect15','Wardrobe','Own 15 cosmetics','owned',15],
].map(([id,name,desc,stat,goal])=>({id,name,desc,stat,goal}));
export const achHave=a=>Math.min(a.goal,Math.floor((store.stats[a.stat]||0)*10)/10);
export function unlocked(kind,c){const[h,v]=c.how;return h==='free'||h==='level'&&levelOf(store.xp).level>=v||h==='coins'&&store.own.includes(kind+':'+c.id)||h==='ach'&&!!store.ach[v]}
export function howText(c){const[h,v]=c.how;return h==='level'?`Reach level ${v}`:h==='coins'?`${v} coins`:h==='ach'?ACH.find(a=>a.id===v).desc:'Free'}
export function buy(kind,c){if(c.how[0]!=='coins'||store.coins<c.how[1]||unlocked(kind,c))return false;store.coins-=c.how[1];store.own.push(kind+':'+c.id);refresh();save();return true}
export const all=()=>Object.entries(COSMETICS).flatMap(([k,l])=>l.map(c=>({kind:k,c})));
export function refresh(){store.stats.level=levelOf(store.xp).level;store.stats.owned=all().filter(x=>unlocked(x.kind,x.c)).length;const got=[];for(const a of ACH)if(!store.ach[a.id]&&(store.stats[a.stat]||0)>=a.goal){store.ach[a.id]=Date.now();store.coins+=30;add('coinsTotal',30);got.push(a)}if(got.length)store.stats.owned=all().filter(x=>unlocked(x.kind,x.c)).length;return got}
export function nextUnlock(){
  const L=levelOf(store.xp),lv=all().filter(x=>x.c.how[0]==='level'&&!unlocked(x.kind,x.c)).sort((a,b)=>a.c.how[1]-b.c.how[1])[0],co=all().filter(x=>x.c.how[0]==='coins'&&!unlocked(x.kind,x.c)).sort((a,b)=>a.c.how[1]-b.c.how[1])[0];const c=[];
  if(lv){let tot=0;for(let i=1;i<lv.c.how[1];i++)tot+=need(i);let prev=0;for(let i=1;i<L.level;i++)prev+=need(i);c.push({...lv,f:(store.xp-prev)/(tot-prev),text:`Level ${lv.c.how[1]}`})}
  if(co)c.push({...co,f:Math.min(1,store.coins/co.c.how[1]),text:`${Math.min(store.coins,co.c.how[1])} / ${co.c.how[1]} coins`});return c.sort((a,b)=>b.f-a.f)[0]||null;
}
// Fold a finished run into the save. Returns what changed, for the results screen.
export function record(run,mode,diff,day){
  const before=new Set(all().filter(x=>unlocked(x.kind,x.c)).map(x=>x.kind+x.c.id)),L0=levelOf(store.xp),st=store.stats;
  const k=mode==='daily'?'daily:'+day:mode+':'+diff,old=store.best[k]||0,pb=run.score>old;if(pb)store.best[k]=run.score;
  const xp=Math.round(run.score/30+run.waves*18+run.bosses*80+run.time*.5),coins=Math.floor(run.score/900)+run.waves*3+run.bosses*20;store.xp+=xp;store.coins+=coins;
  add('runs',1);add('coinsTotal',coins);add('score',run.score);for(const s of['time','waves','grazes','close','great','perfect','phase','echo','dashes','hits','bosses','events','clean','upgrades','sets'])add(s,run[s]);
  for(const b of run.bossIds)add('boss_'+b,1);mx('maxMult',run.maxMult);mx('runGrazes',run.grazes);mx('runClean',run.clean);mx('runSets',run.sets);mx('best_'+mode,run.score);mx('bestAny',run.score);mx('longest',run.time);
  if(mode==='endless')mx('endlessWave',run.wave);if(diff==='hairline'&&mode==='endless')mx('hairlineWave',run.wave);
  if(run.win){add('win_'+mode,1);if(mode==='adventure'&&['sharp','brutal','hairline'].includes(diff))add('win_adventure_hard',1)}
  if(mode==='daily'&&st.lastDaily!==day){st.lastDaily=day;add('dailies',1)}
  missions();for(const m of['daily','weekly']){const p=store.missions[m].prog;for(const s of['grazes','perfect','echo','phase','waves','clean','bosses','events','upgrades','score','time'])p[s]=(p[s]||0)+run[s];p.runs=(p.runs||0)+1}
  let L1=levelOf(store.xp);for(let l=L0.level+1;l<=L1.level;l++){store.coins+=20+l*5;add('coinsTotal',20+l*5)}
  const ach=refresh(),fresh=all().filter(x=>unlocked(x.kind,x.c)&&!before.has(x.kind+x.c.id));save();return{xp,coins,pb,old,L0,L1,ach,fresh};
}
