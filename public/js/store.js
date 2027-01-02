// Everything the player earns lives in this browser.
import {COSMETICS,COLLECTIONS,find} from './cosmetics.js';
import {WEEKLY} from './content.js';
import {TITLES,MAKER} from './titles.js';
import {dayKey,weekKey,weekNo,seasonNo} from './period.js';
import {makeRng,hash} from './rng.js';
import {T,seasonMissions} from './missions.js';
import {AW,UNPAID,awardPay} from './awards.js';
import {TIER_XP,TIERS,TITLE_AT,SEASONS,theme,tierOf,tierReward,until,runXp,soft as softScore} from './season.js';
export {TIER_XP,TIERS,tierReward};
import {KEY,DEF,priceOf} from './defaults.js';
import {clean,ended,merge} from './save.js';
const clone=o=>JSON.parse(JSON.stringify(o));
const read=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}},parse=t=>{try{const j=JSON.parse(t);return j&&j.v===1?j:null}catch(e){return null}};
// Two open tabs share one save. raw: what this tab last read or wrote. was: how the save looked then.
let raw=read(),was=null;
function load(){const j=parse(raw);const d=clean(j&&j.v===1?j:{},DEF);if(!j)try{if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.set.fx=0}}catch(e){}return d}
export const store=load();was=clone(store);
export const room={full:false,fn:null}; // full: the browser does not take the save, its storage is full or blocked
export const onSave={fn:null}; // cloud sync listens here
export const onOther={fn:null}; // another tab changed the save
const fill=n=>{const{set}=store,{keys}=set;for(const k in store)delete store[k];Object.assign(store,n);store.set=Object.assign(set,n.set,{keys:Object.assign(keys,n.set.keys)})}, // an open settings page holds on to these two
put=()=>{const was0=room.full;try{const t=JSON.stringify(store);localStorage.setItem(KEY,t);raw=t;room.full=false}catch(e){room.full=true}was=clone(store);if(room.full!==was0&&room.fn)room.fn()};
// Takes in what another tab wrote since. What both tabs earned adds up; a choice made here stays, any other choice is the other tab's.
const OWN=['eq','set','mode','diff','title','ghost','goal','fits','fav','nick','acct','asked','reported'];
export function catchUp(){
  const t=read();if(!t||t===raw)return false;const j=parse(t);if(!j)return false;const o=clean(j,DEF);if(!j.aw)o.aw=clone(was.aw);/* a tab from before the awards forgets them */const same=(k,x)=>JSON.stringify(k?store[k]:store)===JSON.stringify(k?x[k]:x);
  if(same('',was))fill(clone(o));else{const m=merge(o,clone(store),priceOf,was);for(const k of OWN)m[k]=clone(same(k,was)?o[k]:store[k])??o[k];fill(m)}raw=t;was=o;return true}
export function save(quiet){catchUp();if(!quiet)store.mt=Date.now();put();if(!quiet&&onSave.fn)onSave.fn()}
export function replace(o){fill(clean(o,DEF));put()}
if(typeof addEventListener!=='undefined')addEventListener('storage',e=>{if(e.key===KEY&&catchUp()&&onOther.fn)onOther.fn()});
export function reset(){const{acct,nick,set,alt,moved}=store;replace({acct,nick,set,alt,moved});refresh();save()} // the nickname stays yours
export const exportCode=()=>{const{acct,...o}=store;const a=acct&&acct.key?{acct:{id:acct.id,key:acct.key}}:{acct:null};let s='';const b=new TextEncoder().encode(JSON.stringify({...o,...a}));for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return'ESK1.'+btoa(s)};
export function importCode(t){try{const m=String(t).trim().match(/^ESK1\.([A-Za-z0-9+/=]+)$/);if(!m)return false;const j=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0))));if(!j||j.v!==1||typeof j.xp!=='number'||!j.stats)return false;replace(j);save();return true}catch(e){return false}}
export const need=l=>300+l*150;
export function levelOf(xp){let l=1;while(xp>=need(l)){xp-=need(l);l++}return{level:l,into:xp,need:need(l)}}
export const today=()=>dayKey();
const week=()=>weekKey();
export function missions(){
  const out=[];for(const[kind,k,gi,coins,xp]of[['daily',today(),2,40,120],['weekly',week(),3,200,700]]){
    let m=store.missions[kind];if(!m||m.key!==k)m=store.missions[kind]={key:k,prog:{},done:{}};
    const r=makeRng(hash('mission'+k));r.shuffle(T).slice(0,3).forEach((t,i)=>{const n=r.pick(t[gi]);out.push({kind,i,stat:t[0],text:t[1](n),goal:n,have:Math.min(n,Math.floor(m.prog[t[0]]||0)),claimed:!!m.done[i],coins,xp})});
  }
  // Three for the season every week, for anyone, and one more for a round with other people. They pay season XP.
  const k='s'+week();let m=store.missions.season;if(!m||m.key!==k)m=store.missions.season={key:k,prog:{},done:{}};
  seasonMissions(week()).forEach(({t,n},i)=>{out.push({kind:'season',i,stat:t[0],text:t[1](n),goal:n,have:Math.min(n,Math.floor(m.prog[t[0]]||0)),claimed:!!m.done[i],coins:60,xp:500,sea:1})});
  return out;
}
export function claim(kind,i){const m=missions().find(x=>x.kind===kind&&x.i===i);if(!m||m.claimed||m.have<m.goal)return null;store.missions[kind].done[i]=1;store.coins+=m.coins;if(m.sea)m.got=seasonGain(m.xp);else store.xp+=m.xp;add('coinsTotal',m.coins);add('missions',1);save();return m}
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
 ['set1','Matching Set','Complete an upgrade set','sets',1],['set3','Overbuilt','Complete 3 sets in one run','runSets',3],['events10','Weatherproof','Survive 10 challenges','challenges',10],['ch50','Unshaken','Survive 50 challenges','challenges',50],['ch250','Bring It On','Survive 250 challenges','challenges',250],['flawless10','Not a Scratch','Finish 10 challenges without a hit','flawless',10],['flawless75','Porcelain','Finish 75 challenges without a hit','flawless',75],
 ['daily3','Three-Peat','Play the Daily on 3 different days','dailies',3],['daily10','Creature of Habit','Play the Daily on 10 different days','dailies',10],['mission10','Errand Runner','Claim 10 missions','missions',10],['lvl10','Double Life','Reach level 10','level',10],['lvl20','Veteran','Reach level 20','level',20],['collect15','Wardrobe','Own 15 cosmetics','owned',15],['collect50','Walk-In Closet','Own 50 cosmetics','owned',50],['collect100','Costume Department','Own 100 cosmetics','owned',100],
 ['colset1','Full Look','Complete a collection','collections',1],['colset5','Curator','Complete 5 collections','collections',5],['colset10','The Whole Museum','Complete 10 collections','collections',10],
 ['season10','Settled In','Reach tier 10 of a season','seasonTier',10],['season30','Season Finale','Reach tier 30 of a season','seasonTier',30],['week1','Guest Appearance','Win a weekly event reward','eventWins',1],['week8','Full Rotation','Win 8 weekly event rewards','eventWins',8],
 ['mast5','Specialist','Reach mastery 5 in a mode','mastTop',5],['mast10','Grandmaster','Reach mastery 10 in a mode','mastTop',10],['chap3','Halfway There','Finish 3 story chapters','chapters',3],['chap6','The Whole Story','Finish all 6 story chapters','chapters',6],
 ['champ1','Queen of the Hill','Hold the top spot of the day','champion',1],['graze20k','Static Electricity','Graze 20,000 hazards','grazes',20000],['echo5k','One of Us','Graze your Echo 5,000 times','echo',5000],['bosses100','Extinction Event','Beat 100 bosses','bosses',100],['end1m','Seven Figures','Score 1,000,000 in one run','bestAny',1000000],['runs500','Part of the Furniture','Finish 500 runs','runs',500],['ev25','Party Animal','Finish 25 weekly event runs','eventRuns',25],['time1000','No Sleep','Survive 15 hours in total','time',54000],['mission50','Employee of the Month','Claim 50 missions','missions',50],['lvl35','Old Guard','Reach level 35','level',35],['duel1','Worthy Rival','Beat a friend in a challenge','duelWins',1],['duel10','Friendship Ended','Win 10 friend challenges','duelWins',10],['lgold','Going Places','Reach the Gold league','league',3],['lecho','Top of the World','Reach the Echo league','league',5],
 ['sets25','Synergist','Complete 25 upgrade sets','sets',25],['ups500','Loaded','Pick 500 upgrades','upgrades',500],
].map(([id,name,desc,stat,goal])=>({id,name,desc,stat,goal}));
export const achHave=a=>Math.min(a.goal,Math.floor((store.stats[a.stat]||0)*10)/10);
export const mastNeed=l=>150+l*110,MAST_MAX=10;
export function mastery(m){let x=store.mast[m]||0,l=0;while(l<MAST_MAX&&x>=mastNeed(l)){x-=mastNeed(l);l++}return{level:l,into:l>=MAST_MAX?1:x,need:l>=MAST_MAX?1:mastNeed(l)}}
// Set only from the server's answer for the signed-in account (see cloud.js). Never part of the save.
export const grant={on:false,maker:false};
// The highest tier ever reached in a season with this theme, among those that are over.
export const finished=id=>store.past.reduce((m,p)=>theme(p.n).id===id?Math.max(m,tierOf(p.xp)):m,0);
export const unlocked=(kind,c)=>grant.on||earned(kind,c);
export function earned(kind,c){const[h,v]=c.how,own=store.own.includes(kind+':'+c.id);if(own||h==='free')return true;if(h==='level')return levelOf(store.xp).level>=v;if(h==='ach')return!!store.ach[v];if(h==='with')return store.own.includes('skin:'+v);if(h==='fate')return store.stats['fate_'+v]>0;if(h==='finale')return finished(v)>=TIERS;if(h==='mastery'){const[m,l]=v.split(':');return mastery(m).level>=+l}return false}
const MN={adventure:'Adventure',endless:'Endless',rush:'60-Second Rush',bossrush:'Boss Rush'};
export function howText(c){const[h,v]=c.how;if(h==='level')return`Reach level ${v}`;if(h==='coins')return`${v.toLocaleString('en')} coins`;if(h==='ach')return ACH.find(a=>a.id===v).desc;if(h==='mastery'){const[m,l]=v.split(':');return`${MN[m]} mastery ${l}`}
  if(h==='fate')return{death:'See Absolute Death',life:'See Absolute Life',rival:'Help bring down the Rival Boss'}[v];if(h==='with')return`Comes with ${find('skin',v).name}`;if(h==='event'){const i=WEEKLY.findIndex(e=>e.id===v),d=(i-weekNo()%8+8)%8;return d?`${WEEKLY[i].name}, back in ${d} week${d>1?'s':''}`:`This week's event reward`}if(h==='season'){const d=until(s=>s.pool===v);return d?d>1?`On the season track in ${d} seasons`:'On the next season track':'On the season track now'}if(h==='finale')return`Finish the season ${SEASONS[v].name}`;return'Free'}
// ---------- featured shop: everything is always for sale, featured items cost 15% less ----------
let shopKey='',shopNow=null;
export function shop(){
  const k=today()+week();if(k===shopKey)return shopNow;const forSale=(kind,lo,hi)=>COSMETICS[kind].filter(c=>c.how[0]==='coins'&&c.rar>=lo&&c.rar<=hi).map(c=>({kind,c}));
  const w=makeRng(hash('shopweek'+week())),d=makeRng(hash('shopday'+today())),kinds=['skin','theme','trail','burst'],weekly=[w.pick(kinds.flatMap(k=>forSale(k,5,6))),w.pick(kinds.flatMap(k=>forSale(k,4,4)))],no=new Set(weekly.map(x=>x.kind+x.c.id));
  const daily=kinds.map((k,i)=>d.pick(forSale(k,0,4).filter(x=>!no.has(x.kind+x.c.id))));// New Year's Eve sits in the window from 26 December to 7 January, every year.
  const md=today().slice(5),ny=find('theme','newyear');if((md>='12-26'||md<='01-07')&&ny.id==='newyear'&&![...weekly,...daily].some(x=>x.c.id==='newyear'))weekly.push({kind:'theme',c:ny});
  shopKey=k;return shopNow={weekly,daily};
}
export const featured=(kind,c)=>{const s=shop();return[...s.weekly,...s.daily].some(x=>x.kind===kind&&x.c.id===c.id)};
export const price=(kind,c)=>c.how[0]!=='coins'?0:featured(kind,c)?Math.round(c.how[1]*.085)*10:c.how[1];
export function buy(kind,c){const p=price(kind,c);if(c.how[0]!=='coins'||store.coins<p||unlocked(kind,c))return false;store.coins-=p;store.own.push(kind+':'+c.id);store.paid[kind+':'+c.id]=p;refresh();save();return true}
export const all=()=>Object.entries(COSMETICS).flatMap(([k,l])=>l.map(c=>({kind:k,c})));
export const setOwned=(s,has=unlocked)=>Object.entries(s.parts).filter(([k,id])=>has(k,find(k,id))).length;
// Takes off anything this player may not wear.
export function fitCheck(){for(const k in store.eq){const c=COSMETICS[k]&&COSMETICS[k].find(x=>x.id===store.eq[k]);if(c&&!unlocked(k,c))store.eq[k]=DEF.eq[k]}}
export const auraId=(eq=store.eq)=>{const s=COLLECTIONS.find(s=>Object.entries(s.parts).every(([k,id])=>eq[k]===id));return s?s.id:null};
export function titles(){if(grant.on)return Object.keys(TITLES).filter(t=>t!==MAKER||grant.maker);const o=COLLECTIONS.filter(s=>setOwned(s)===4).map(s=>s.id);CHAPTERS.forEach((c,i)=>{if(chapterDone(i))o.push('ch'+(i+1))});for(const m of['adventure','endless','rush','bossrush','daily','event'])if(mastery(m).level>=MAST_MAX)o.push('m_'+m);if((store.stats.seasonTier||0)>=30)o.push('s1');else if((store.stats.seasonTier||0)>=15)o.push('s2');for(const s of SEASONS)if(finished(s.id)>=TITLE_AT)o.push(s.title);if(store.ach.hairline10)o.push('hair');if((store.stats.league||0)>=5)o.push('lg');if((store.stats.collections||0)>=5)o.push('col');for(const id in store.aw)if(AW[id]&&AW[id].title)o.push(AW[id].title);for(const[t,k]of[['chosen','death'],['returned','life'],['hour','hour'],['slayer','rival']])if(store.stats['fate_'+k]>0)o.push(t);return o.filter(t=>TITLES[t])}
const give=(k,id)=>{const key=k+':'+id;if(store.own.includes(key))return false;store.own.push(key);return true};
const pay=n=>{store.coins+=n;add('coinsTotal',n)};
// ---------- story missions: five steps per chapter, all-time progress counts ----------
export const CHAPTERS=[
 {name:'First Steps',steps:[['Finish 2 runs','runs',2],['Graze 25 hazards','grazes',25],['Clear 5 waves','waves',5],['Dash through 5 hazards','phase',5],['Pick 4 upgrades','upgrades',4]]},
 {name:'Finding the Line',steps:[['Land 20 Perfect grazes','perfect',20],['Graze your Echo 15 times','echo',15],['Survive 3 challenges','challenges',3],['Beat your first boss','bosses',1],['Reach a x5 multiplier','maxMult',5]]},
 {name:'Closer Still',steps:[['Reach wave 10 in Endless','endlessWave',10],['Graze 400 hazards','grazes',400],['Complete an upgrade set','sets',1],['Beat Warden','boss_warden',1],['Play the Daily Challenge','dailies',1]]},
 {name:'Giants',steps:[['Beat 10 bosses','bosses',10],['Survive 25 challenges','challenges',25],['Reach the x10 multiplier','maxMult',10],['Beat Mirror','boss_mirror',1],['Score 5,000 in 60-Second Rush','best_rush',5000]]},
 {name:'The Other You',steps:[['Graze your Echo 300 times','echo',300],['Finish Adventure','win_adventure',1],['Clear 40 waves without a hit','clean',40],['Finish 20 challenges without a hit','flawless',20],['Reach wave 20 in Endless','endlessWave',20]]},
 {name:'Hairline',steps:[['Finish Boss Rush','win_bossrush',1],['Land 1,000 Perfect grazes','perfect',1000],['Reach wave 5 on Hairline','hairlineWave',5],['Score 200,000 in one run','bestAny',200000],['Complete a collection','collections',1]]},
];
const stepDone=(i,j)=>!!store.chap[i+'.'+j],chapterDone=i=>CHAPTERS[i].steps.every((_,j)=>stepDone(i,j));
export const chapterNow=()=>{const i=CHAPTERS.findIndex((_,i)=>!chapterDone(i));return i<0?CHAPTERS.length:i};export{stepDone,chapterDone};
function runChapters(){const got=[];for(let i=chapterNow();i<CHAPTERS.length;i=chapterNow()){let open=false;CHAPTERS[i].steps.forEach(([t,k,n],j)=>{if(stepDone(i,j))return;if((store.stats[k]||0)>=n){store.chap[i+'.'+j]=1;pay(40);got.push(t)}else open=true});if(open)break;pay(200);store.stats.chapters=i+1;got.push(`Chapter ${i+1} complete`)}return got}
// ---------- season ----------
// When a season is over, what was reached in it moves to the archive. The look and the title for it follow from there, on every device.
export function season(){const n=seasonNo();if(store.season.n!==n){const o=store.season;if(o.n>0&&o.n<n&&o.xp>0)store.past=ended([o,...store.past]);const back=store.past.find(p=>p.n===n);store.past=store.past.filter(p=>p.n<n);store.season={n,xp:back?back.xp:0}}const t=Math.min(TIERS,Math.floor(store.season.xp/TIER_XP));return{n,xp:store.season.xp,tier:t,into:t>=TIERS?TIER_XP:store.season.xp%TIER_XP}}
function seasonGain(x){const a=season().tier;store.season.xp+=x;const b=season().tier,got=[];for(let t=a+1;t<=b;t++){const r=tierReward(t);if(r.item){if(give(...r.item))got.push(find(...r.item).name);else pay(150)}else pay(r.coins)}store.stats.seasonTier=Math.max(store.stats.seasonTier||0,b);return{a,b,got}}
// ---------- daily gift: finish one run a day. A missed day only waits, it never resets ----------
export const GIFTS=[40,50,60,80,100,130,250];
export const giftOpen=()=>store.gift.day!==today();
function gift(){if(!giftOpen()||store.gift.day>today())return null;const i=store.gift.n%7;store.gift={day:today(),n:store.gift.n+1};pay(GIFTS[i]);return{day:i+1,pay:GIFTS[i]}}
// ---------- saving up for one item ----------
export function goal(){const[k,id]=store.goal.split(':'),c=id&&COSMETICS[k]&&COSMETICS[k].find(x=>x.id===id);if(!c||unlocked(k,c)||c.how[0]!=='coins')return null;const p=price(k,c);return{kind:k,c,p,f:Math.min(1,store.coins/p)}}
// ---------- weekly league: everyone who played gets a reward ----------
export const LEAGUES=['Bronze','Silver','Gold','Diamond','Echo'],LEAGUE_PAY=[100,160,240,340,460];
export const leaguePay=l=>LEAGUE_PAY[l.tier]+(l.rank===1?150:l.rank<=3?80:0)+(l.next>l.tier?60:0);
export function leagueClaim(l){if(!l||store.lg['w'+l.week])return 0;store.lg['w'+l.week]=1;const n=leaguePay(l);pay(n);mx('league',Math.max(l.tier,l.next)+1);refresh();save();return n}
// ---------- weekly event ----------
export const event=()=>{const w=weekNo();return{...WEEKLY[w%8],w,best:store.ev['b'+w]||0,won:!!store.ev['d'+w]}};
// ---------- rested runs: a bonus that waits for you ----------
export function rested(){const d=today(),q=store.rest;if(q.day!==d){const days=q.day?Math.max(1,Math.round((Date.parse(d)-Date.parse(q.day))/864e5)):0;q.n=Math.min(9,q.n+3*days);q.day=d;save()}return q.n}
export function refresh(){
  fitCheck();const count=()=>all().filter(x=>earned(x.kind,x.c)).length;const st=store.stats;st.level=levelOf(store.xp).level;st.owned=count();st.collections=COLLECTIONS.filter(s=>setOwned(s,earned)===4).length;st.mastTop=Math.max(0,...Object.keys(store.mast).map(m=>mastery(m).level));const got=[];
  for(const a of ACH)if(AW[a.id]&&!store.ach[a.id]&&(st[a.stat]||0)>=a.goal){store.ach[a.id]=UNPAID;got.push(a)}if(got.length)st.owned=count();return got}
// What the server has confirmed: awards, and the skins chosen with a season reward. Both only ever grow, and an award pays by being in the set, so telling this twice changes nothing.
export function confirmed(r){
  const was=awardPay(store),got=(r.got||[]).filter(id=>AW[id]&&!store.aw[id]),skins=(r.picks||[]).map(p=>p.skin).filter(x=>!store.own.includes('skin:'+x)&&COSMETICS.skin.some(c=>c.id===x));if(!got.length&&!skins.length)return[];
  for(const id of got){store.aw[id]=1;if(AW[id].old&&!store.ach[id])store.ach[id]=UNPAID}store.coins+=awardPay(store)-was;for(const x of skins){store.own.push('skin:'+x);store.paid['skin:'+x]=0}refresh();save();return got.map(id=>AW[id])}
export function nextUnlock(){
  const L=levelOf(store.xp),lk=h=>all().filter(x=>x.c.how[0]===h&&!unlocked(x.kind,x.c)).sort((a,b)=>a.c.how[1]-b.c.how[1])[0],lv=lk('level'),co=lk('coins'),c=[];
  if(lv){let tot=0,prev=0;for(let i=1;i<lv.c.how[1];i++)tot+=need(i);for(let i=1;i<L.level;i++)prev+=need(i);c.push({...lv,f:(store.xp-prev)/(tot-prev),text:`Level ${lv.c.how[1]}`})}
  if(co)c.push({...co,f:Math.min(1,store.coins/co.c.how[1]),text:`${Math.min(store.coins,co.c.how[1])} / ${co.c.how[1]} coins`});return c.sort((a,b)=>b.f-a.f)[0]||null;
}
export const bestKey=(mode,diff,day=today())=>mode==='daily'?'daily:'+day:mode==='event'?'event:'+weekNo():mode+':'+(mode==='rival'?'standard':diff);
// Fold a finished run into the save. Returns what changed, for the results screen.
// net: an online run pays like any other run, but never touches a best score.
export function record(run,mode,diff,day,duel=false,net=false){
  const before=new Set(all().filter(x=>unlocked(x.kind,x.c)).map(x=>x.kind+x.c.id)),L0=levelOf(store.xp),st=store.stats;
  const k=bestKey(mode,diff,day),old=store.best[k]||0,pb=!duel&&run.score>old;if(pb)store.best[k]=run.score;
  const dbl=rested()>0;if(dbl)store.rest.n--;const m0=mastery(mode).level;const soft=softScore(run.score);let xp=runXp(run),coins=Math.floor(soft/600)+run.waves*4+run.bosses*20+run.challenges*6;if(dbl){xp*=2;coins*=2}store.xp+=xp;store.coins+=coins;
  add('runs',1);add('coinsTotal',coins);add('score',run.score);for(const s of['time','waves','grazes','close','great','perfect','phase','echo','dashes','hits','bosses','events','clean','upgrades','sets'])add(s,run[s]||0);add('challenges',run.challenges);add('flawless',run.flawless||0);
  if(run.fate==='death')add('fate_death',1);if(run.life)add('fate_life',1);if(run.hour)add('fate_hour',1);
  for(const b of run.bossIds)add('boss_'+b,1);mx('maxMult',run.maxMult);mx('runGrazes',run.grazes);mx('runClean',run.clean);mx('runSets',run.sets);if(!net){mx('best_'+mode,run.score);mx('bestAny',run.score)}mx('longest',run.time);
  if(mode==='endless')mx('endlessWave',run.wave);if(diff==='hairline'&&mode==='endless')mx('hairlineWave',run.wave);
  if(run.win){add('win_'+mode,1);if(mode==='adventure'&&['sharp','brutal','hairline'].includes(diff))add('win_adventure_hard',1)}
  store.mast[mode]=(store.mast[mode]||0)+Math.round(soft/90+run.waves*9+run.bosses*30+10);const m1=mastery(mode).level;for(let l=m0+1;l<=m1;l++)pay(25*l);const sea=seasonGain(xp);let evWin=null;
  if(mode==='event'&&!duel){add('eventRuns',1);const e=event();store.ev['b'+e.w]=Math.max(e.best,run.score);if(!e.won&&run.score>=e.goal){store.ev['d'+e.w]=1;add('eventWins',1);evWin=find(...e.reward).name;if(!give(...e.reward)){pay(300);evWin='300 coins'}}}
  if(mode==='daily'&&!duel&&st.lastDaily!==day){st.lastDaily=day;add('dailies',1)}
  missions();for(const m of['daily','weekly','season']){const p=store.missions[m].prog;if(net)p.online=(p.online||0)+1;for(const s of['grazes','perfect','echo','phase','waves','clean','bosses','challenges','upgrades','score','time'])p[s]=(p[s]||0)+run[s];p.runs=(p.runs||0)+1}
  const gf=mode==='training'?null:gift();let L1=levelOf(store.xp);for(let l=L0.level+1;l<=L1.level;l++){store.coins+=20+l*5;add('coinsTotal',20+l*5)}
  const ach=refresh(),story=runChapters();ach.push(...refresh());const fresh=all().filter(x=>unlocked(x.kind,x.c)&&!before.has(x.kind+x.c.id));save();return{xp,coins,pb,old,L0,L1,ach,fresh,dbl,sea,story,evWin,m0,m1,gift:gf};
}
