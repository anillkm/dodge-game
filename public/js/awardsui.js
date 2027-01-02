// The screens for awards and for the season reward, and the calm note when a new award is confirmed. ui.js lends the sheet and the live stage (kit).
import {store,save,ACH,achHave,unlocked,confirmed} from './store.js';
import {AWARDS,AW,LEVEL,UNPAID,have} from './awards.js';
import {COSMETICS,find,kit as parts} from './cosmetics.js';
import {TIERS,TIER_XP} from './season.js';
import {TITLES} from './titles.js';
import {call} from './leaderboard.js';
import {sfx} from './audio.js';
import {fmt,T} from './lang.js';
const K='echoskim.awards',GOAL=TIERS*TIER_XP,bar=f=>`<span class="bar" style="--p:${Math.max(0,Math.min(100,f*100))}%"><i></i></span>`,me=()=>store.acct?store.acct.id:'';
// The last answer of the server, so the bars are there without a connection too.
let S=null;try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
export const known=()=>S&&S.pid===me()&&S.c?S:null;
const nameOf=a=>a.old?ACH.find(x=>x.id===a.id):a;
function take(r){S={...r,pid:me()};try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}return confirmed(r)}
// An answer that may carry awards. news: the ones this save did not have yet.
export function arrive(r){if(r&&r.aw&&!r.news)r.news=take(r.aw);return r||{}}
export const load=()=>store.acct?call('/api/awards',{auth:store.acct,sea:{n:store.season.n,xp:store.season.xp}}).then(take):Promise.resolve([]);
// ---------- the note ----------
let wait=[];const line=a=>`<p><b>${nameOf(a).name}</b> <span>+${fmt(a.pay)} coins</span></p>`;
// On the results page, under the place in the world.
export function celebrate(l){const e=document.querySelector('#rk2');if(!e||!l||!l.length||document.querySelector('.awn'))return;const own=new Set(l.map(a=>T('Award: '+nameOf(a).name)));for(const s of document.querySelectorAll('.card .got span'))if(own.has(s.textContent))s.remove();
  e.insertAdjacentHTML('afterend',`<div class="awn" role="status"><h3>${l.length>1?'New awards':'New award'}</h3>${l.slice(0,3).map(line).join('')}${l.length>3?`<p>and ${l.length-3} more</p>`:''}</div>`);sfx('unlock')}
// Anything that comes later waits until nobody is playing.
export function quiet(l,toast){if(l)wait.push(...l);if(!wait.length||document.body.classList.contains('playing'))return;const n=wait.length,a=nameOf(wait[0]).name;wait=[];toast(n>1?`${n} new awards. Look in your profile`:`Award: ${a}`)}
// ---------- Profile, Awards ----------
let show='all';
export function awardsTab(dur){
  const c=(known()||{c:{}}).c,l=AWARDS.map(a=>{const o=nameOf(a),d=!!(store.aw[a.id]||store.ach[a.id]),h=Math.min(a.goal,Math.max(have(a,c),a.old?achHave(o):0));return{a,o,d,h,f:h/a.goal}}),n=l.filter(x=>x.d).length,past=ACH.filter(x=>!AW[x.id]&&store.ach[x.id]);
  const num=(x,v)=>/^(time|m_bond)$/.test(x.a.key)?dur(v):fmt(v),row=x=>{const{a,o,d,h,f}=x,hide=a.hint&&!d,owed=d&&!store.aw[a.id]&&store.ach[a.id]>=UNPAID;
    return`<li class="li ${d?'done':''}"><div><b>${hide?'Hidden':o.name}</b><p>${hide?a.hint:o.desc}</p><p class="awm"><span>${LEVEL[a.level]}</span><span>${a.pay} coins</span>${a.title&&!hide?`<span>Title: ${TITLES[a.title]}</span>`:''}</p>${owed?`<p class="hint">${store.acct?`The coins come when the server has counted this in your runs since the update: ${num(x,Math.min(a.goal,have(a,c)))} of ${num(x,a.goal)}`:'The coins come with a nickname, because the server counts for them.'}</p>`:''}</div><span class="num">${d?'Earned':a.goal>1&&!hide?num(x,h)+' / '+num(x,a.goal):''}</span>${d||hide?'':bar(f)}</li>`};
  const near=l.filter(x=>!x.d&&!x.a.hint&&(x.f>=.4||x.a.level===0)).sort((a,b)=>b.f-a.f),pick={all:[...l].sort((a,b)=>a.a.level-b.a.level),near,done:l.filter(x=>x.d)}[show];
  return`<p class="hint" style="margin:0 0 6px">${n} of ${AWARDS.length} earned. The server counts them from your runs and online rounds.</p>${store.acct?'':'<p class="hint">Awards with coins and titles need a nickname. You do not need an account.</p><button class="btn sun" data-a="awn">Choose a nickname</button>'}
   <div class="opts gf" role="group" aria-label="Filter">${[['all','All'],['near','In reach'],['done','Done']].map(([k,t])=>`<button class="chip" data-a="awf:${k}" aria-pressed="${show===k}">${t}</button>`).join('')}</div>
   ${pick.length?`<ul class="list two">${pick.map(row).join('')}</ul>`:`<p>${show==='done'?'Your first award is one run away.':'Nothing is close right now. Look at all of them.'}</p>`}
   ${show==='done'&&past.length?`<h3>From earlier</h3><p class="dimtxt">These awards are no longer given out. Yours stay.</p><ul class="list two">${past.map(x=>`<li class="li done"><div><b>${x.name}</b><p>${x.desc}</p></div><span class="num">Earned</span></li>`).join('')}</ul>`:''}`}
export const awardsOn=(draw,nick)=>({awf:k=>{show=k;draw()},awn:nick});
// ---------- the season reward ----------
const tops=()=>COSMETICS.skin.filter(c=>c.rar===7),mine=c=>unlocked('skin',c);
export function rewardBox(){
  const s=known(),free=s?s.left:0,now=s&&s.season===store.season.n,won=now&&s.rights.includes(s.season),xp=now?s.xp:0,miss=Math.floor(store.season.xp)-xp,all=tops().every(mine);
  return`<section class="prog rew" id="rew"><h3>Season reward: a Paradox skin</h3><p>Reach tier ${TIERS} and choose one Paradox skin for free, old or new. One for every season you finish, and choices you have not used add up.</p>
   ${store.acct?`<div class="t"><span>${won?'This season is done. Its choice is yours.':'Confirmed by the server'}</span><span class="num">${fmt(Math.min(xp,GOAL))} / ${fmt(GOAL)} XP</span></div>${bar(xp/GOAL)}${!s?'<p class="hint">Your confirmed XP needs a connection.</p>':!won&&miss>200?`<p class="hint">${fmt(miss)} XP of your track are not confirmed. Training, friend challenges and runs without a connection or a nickname only move the track.</p>`:''}
   <p><b>Free choices: ${free}</b></p>${free&&all?'<p>You own every Paradox skin. Your choice waits for the next new one.</p>':''}`:'<p class="hint">The reward needs a nickname, so the server can keep it for you. You do not need an account.</p><button class="btn" data-a="nick">Choose a nickname</button>'}
   <div class="row"><button class="btn ${free&&!all?'sun':''}" data-a="reward">${free&&!all?'Choose your skin':'Look at the skins'}</button></div></section>`}
// step: '' the list, 'see' one skin up close, 'sure' the question, 'won' it is yours.
export function rewardPage(kit,toast,go,back,id='',step=''){
  const again=(i='',s='')=>rewardPage(kit,toast,go,back,i,s),s=known(),free=s?s.left:0,c=id&&find('skin',id),eq=x=>({...store.eq,skin:x.id,...parts(x)});
  if(!c){kit.sheet('reward','Choose a Paradox skin',`<p><b>Free choices: ${free}</b></p><p class="hint">Open a skin to see it move. Each one brings its own trail and exit. Themes are not part of it.</p><div class="shop4">${tops().map(x=>`<button class="shopc r7" data-a="see:${x.id}"><canvas width="560" height="220"></canvas><b>${x.name}</b><small>${mine(x)?'Yours':'Open'}</small></button>`).join('')}</div>`,{back,see:i=>again(i,'see')},go);
    kit.stage([...document.querySelectorAll('.shop4 canvas')].map((cv,i)=>({c:cv.getContext('2d'),w:560,h:220,scene:eq(tops()[i]),i})));return}
  const body={see:mine(c)?'<p>You own this skin already.</p>':free?'<div class="row"><button class="btn sun" data-a="ask">Choose this skin</button></div>':`<p>Reach tier ${TIERS} of a season to choose it.</p>`,
   sure:`<h3>Are you sure?</h3><p>${c.name} uses one free choice. You cannot change it later.</p><p class="hint" id="re" role="alert"></p><div class="row"><button class="btn sun" data-a="yes">Yes, take it</button><button class="btn" data-a="no">Not yet</button></div>`,
   won:`<h3>${c.name} is yours</h3><p>It is in your locker on every device, with its trail and exit.</p><div class="row"><button class="btn sun" data-a="wear">Wear it now</button></div>`}[step];
  kit.sheet('reward',c.name,`<div class="view"><canvas width="720" height="320"></canvas><div>${body}</div></div>`,{back:()=>step==='sure'?again(id,'see'):again(),ask:()=>again(id,'sure'),no:()=>again(id,'see'),
   wear:()=>{const p=parts(c);Object.assign(store.eq,{skin:c.id},p);save();sfx('ui');back()},
   yes:async()=>{const b=document.querySelector('[data-a=yes]');b.disabled=true;try{take(await call('/api/reward',{auth:store.acct,skin:id}));sfx('unlock');again(id,'won')}catch(e){b.disabled=false;sfx('denied');const q=document.querySelector('#re');if(q)q.textContent=T(e.message)}}},go);
  kit.stage([{c:document.querySelector('.view canvas').getContext('2d'),w:720,h:320,scene:eq(c),i:0}]);const f=document.querySelector(step==='sure'?'[data-a=no]':step==='see'?'[data-a=ask]':'[data-a=wear]');if(f)f.focus({preventScroll:true})}
