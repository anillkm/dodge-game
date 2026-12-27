import {store,save,reset,levelOf,missions,claim,ACH,achHave,unlocked,howText,buy,nextUnlock,refresh,today} from './store.js';
import {MODES,DIFFS,WORLDS,TAGS,SETS,UPGRADES} from './content.js';
import {DRILLS} from './patterns.js';
import {COSMETICS,find,drawSkin} from './cosmetics.js';
import {top,isOnline} from './leaderboard.js';
import {checkName} from './names.js';
import {setVolume,sfx,initAudio} from './audio.js';
import {captureKey} from './input.js';
import {TAU} from './draw.js';
export const $=s=>document.querySelector(s);
const ui=$('#ui'),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=n=>Math.floor(n||0).toLocaleString('en');
export const TAGCOL={dash:'#5ce1ff',edge:'#ffe14d',echo:'#a98bff',guard:'#7dffb2',flux:'#ff9a6b'};
const ico={locker:'<path d="M12 3l9 9-9 9-9-9z"/>',missions:'<path d="M5 12l5 5L20 6"/>',ranks:'<path d="M5 21V11M12 21V4M19 21v-7"/>',awards:'<path d="M12 15a6 6 0 100-12 6 6 0 000 12zM8 14l-2 7 6-3 6 3-2-7"/>',stats:'<path d="M3 17l6-7 4 4 8-10"/>',settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6"/>'};
let act={},cur=null,sel={world:0,drill:'lasers'},anim=[];
export const selection=sel;
export function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function show(name,html,on={}){cur=name;act=on;anim=[];ui.innerHTML=html;return ui}
export const screen=()=>cur;export function hide(){cur=null;anim=[];ui.innerHTML=''}
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;initAudio();const[k,...v]=b.dataset.a.split(':');sfx('ui');if(act[k])act[k](...v)});
// ---------- home ----------
export function home(go){
  if(store.world<sel.world)sel.world=store.world;
  const draw=()=>{
    const L=levelOf(store.xp),m=store.mode,df=store.diff,ms=missions(),dot=ms.some(x=>!x.claimed&&x.have>=x.goal);
    const best=id=>store.best[id==='daily'?'daily:'+today():id+':'+df];
    const keep=[ui.querySelector('.modes'),ui.querySelector('.opts')].map(x=>x?x.scrollLeft:0),foc=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.a:null;
    const extra=m==='adventure'&&store.world?`<div class="opts" role="group" aria-label="Starting world">${WORLDS.map((w,i)=>`<button class="chip" data-a="world:${i}" aria-pressed="${sel.world===i}" ${i>store.world?'disabled':''}>${i>store.world?'Locked':w.name}</button>`).join('')}</div>`
      :m==='training'?`<div class="opts" role="group" aria-label="Hazard">${Object.keys(DRILLS).map(d=>`<button class="chip" data-a="drill:${d}" aria-pressed="${sel.drill===d}">${d[0].toUpperCase()+d.slice(1)}</button>`).join('')}</div>`:'';
    const mo=MODES.find(x=>x.id===m);
    show('home',`<div class="home"><div class="top"><h1 class="logo" data-t="ECHOSKIM">ECHOSKIM</h1><p class="tagline">Dodge everything, including yourself.</p>
      <div class="me"><span class="lv">Level ${L.level}</span><span class="bar" style="--p:${L.into/L.need*100}%" role="img" aria-label="${L.into} of ${L.need} XP"><i></i></span><span class="coin num" aria-label="${store.coins} coins">${fmt(store.coins)}</span></div></div>
      <div class="stage-wrap"><div class="slot" id="slot-home"></div></div>
      <div class="modes" role="group" aria-label="Mode">${MODES.map(x=>`<button class="mode" data-a="mode:${x.id}" aria-pressed="${x.id===m}"><b>${x.name}</b><em class="num">${best(x.id)&&x.id!=='training'?'Best '+fmt(best(x.id)):''}</em><p>${x.blurb}</p></button>`).join('')}</div>
      <div>${m==='daily'?`<p class="hint">Everyone plays the same Standard run today. Resets at midnight UTC.</p>`:`<div class="opts" role="group" aria-label="Difficulty">${DIFFS.map(d=>`<button class="chip" data-a="diff:${d.id}" aria-pressed="${d.id===df}">${d.name}</button>`).join('')}</div><p class="hint">${DIFFS.find(d=>d.id===df).blurb}</p>`}${extra}</div>
      <div><div class="row" style="margin-top:14px"><button class="play" data-a="play">Play</button></div>
      <nav class="nav" aria-label="Menu">${[['locker','Locker'],['missions','Missions'],['ranks','Ranks'],['awards','Awards'],['stats','Stats'],['settings','Settings']].map(([k,n])=>`<button data-a="open:${k}" class="${k==='missions'&&dot?'dot':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>${n}</button>`).join('')}</nav></div>
      <div class="legal"><a href="how-to-play.html">How to play</a><a href="privacy.html">Privacy</a></div></div>`,
      {mode:x=>{store.mode=x;save();draw()},diff:x=>{store.diff=x;save();draw()},world:i=>{sel.world=+i;draw();go.preview(+i)},drill:x=>{sel.drill=x;draw()},play:()=>go.play(),open:k=>open(k,go)});
    const a=ui.querySelector('.modes'),b=ui.querySelector('.opts');if(a)a.scrollLeft=keep[0];if(b)b.scrollLeft=keep[1];
    const p=ui.querySelector('.mode[aria-pressed=true]');if(p&&a.scrollWidth>a.clientWidth&&(p.offsetLeft<a.scrollLeft||p.offsetLeft+p.offsetWidth>a.scrollLeft+a.clientWidth))a.scrollLeft=p.offsetLeft-16;
    if(foc){const f=ui.querySelector(`[data-a="${foc}"]`);f&&f.focus({preventScroll:true})}
  };draw();
}
const sheet=(name,title,body,on,go)=>{show(name,`<section class="sheet" aria-label="${title}"><div><header><h2>${title}</h2><button class="btn" data-a="back">Back</button></header>${body}</div></section>`,{back:()=>go.home(),...on})};
export function back(go){if(cur&&!['home','upgrade','results','pause','name'].includes(cur)){go.home();return true}return false}
function open(k,go){({locker,missions:missionsUI,ranks,awards,stats,settings})[k](go)}
// ---------- locker ----------
function locker(go,tab='skin'){
  const names={skin:'Skins',color:'Colors',trail:'Trails',burst:'Exits'},eqCol=find('color',store.eq.color).hex,scroll=ui.querySelector('.sheet')?.scrollTop||0,same=cur==='locker';
  sheet('locker','Locker',`<div class="row" style="align-items:center;margin-bottom:14px">${Object.keys(names).map(t=>`<button class="chip" data-a="tab:${t}" aria-pressed="${t===tab}">${names[t]}</button>`).join('')}<span class="coin num" style="margin-left:auto;font-weight:700">${fmt(store.coins)}</span></div>
   <div class="grid">${COSMETICS[tab].map(c=>{const u=unlocked(tab,c),can=!u&&c.how[0]==='coins'&&store.coins>=c.how[1];return`<button class="item ${u?'':'lock'} ${can?'buy':''}" data-a="pick:${tab}:${c.id}" aria-pressed="${store.eq[tab]===c.id}"><canvas width="264" height="156" data-k="${tab}" data-id="${c.id}"></canvas>${c.name}<small>${store.eq[tab]===c.id?'Equipped':u?'Tap to equip':can?`Buy for ${c.how[1]} coins`:howText(c)}</small></button>`}).join('')}</div>`,
   {tab:t=>locker(go,t),pick:(k,id)=>{const c=find(k,id);if(unlocked(k,c)){store.eq[k]=id;save();locker(go,k)}else if(buy(k,c)){store.eq[k]=id;save();sfx('unlock');toast(`${c.name} is yours`);locker(go,k)}else toast(c.how[0]==='coins'?`You need ${c.how[1]-store.coins} more coins`:howText(c))}},go);
  if(same)ui.querySelector('.sheet').scrollTop=scroll;
  anim=[...ui.querySelectorAll('.item canvas')].map((cv,i)=>({c:cv.getContext('2d'),k:cv.dataset.k,o:find(cv.dataset.k,cv.dataset.id),i,col:cv.dataset.k==='color'?find('color',cv.dataset.id).hex:eqCol}));
}
export function tickUI(t){
  if(cur!=='locker'||(tickUI.n=(tickUI.n||0)+1)%2)return;
  for(const{c,k,o,i,col}of anim){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,264,156);
    if(k==='skin'||k==='color')drawSkin(c,k==='skin'?o.id:store.eq.skin,132,78,col,t,Math.sin(t)*.5,3);
    else if(k==='trail'){c.setTransform(1.7,0,0,1.7,0,0);const h=q=>[120-q*92,46+Math.sin(t*3-q*4)*17],sk=x=>find('skin',store.eq.skin).d(x,col,t);c.save();o.d(c,h,col,t,sk);c.restore();c.globalAlpha=1;drawSkin(c,store.eq.skin,...h(0),col,t,0,.9)}
    else{c.setTransform(.62,0,0,.62,132,78);const f=((t*.55+i*.13)%1.3);if(f<1){c.save();o.d(c,f,col);c.restore()}else{c.globalAlpha=(f-1)/.3;drawSkin(c,store.eq.skin,0,0,col,t,0,2)}}}
}
// ---------- lists ----------
function missionsUI(go){
  const ms=missions();const li=m=>`<li class="li ${m.claimed?'done':''}"><div><b>${m.text}</b><p class="num">${m.stat==='time'?dur(m.have)+' of '+dur(m.goal):fmt(m.have)+' of '+fmt(m.goal)}, pays ${m.coins} coins and ${m.xp} XP</p></div>${m.claimed?'<b>Claimed</b>':`<button class="btn ${m.have>=m.goal?'sun':''}" data-a="claim:${m.kind}:${m.i}" ${m.have<m.goal?'disabled':''}>Claim</button>`}<span class="bar" style="--p:${m.have/m.goal*100}%"><i></i></span></li>`;
  sheet('missions','Missions',`<div class="two"><div><h3>Today</h3><ul class="list">${ms.filter(m=>m.kind==='daily').map(li).join('')}</ul></div><div><h3>This week</h3><ul class="list">${ms.filter(m=>m.kind==='weekly').map(li).join('')}</ul></div></div><p class="hint">New daily missions at midnight UTC. Weekly missions change on Monday. Claim them before they reset.</p>`,
   {claim:(k,i)=>{const m=claim(k,+i);if(m){refresh();save();sfx('unlock');toast(`+${m.coins} coins, +${m.xp} XP`)}missionsUI(go)}},go);
}
function awards(go){
  const n=ACH.filter(a=>store.ach[a.id]).length;
  sheet('awards','Awards',`<p class="hint" style="margin:0 0 6px">${n} of ${ACH.length} earned. Each one pays 30 coins.</p><ul class="list two">${ACH.slice().sort((a,b)=>(store.ach[b.id]?1:0)-(store.ach[a.id]?1:0)).map(a=>{const d=store.ach[a.id],h=achHave(a);return`<li class="li ${d?'done':''}"><div><b>${a.name}</b><p>${a.desc}</p></div><span class="num">${d?'Earned':a.goal>1?a.stat==='time'?dur(h)+' / '+dur(a.goal):fmt(h)+' / '+fmt(a.goal):''}</span>${d?'':`<span class="bar" style="--p:${h/a.goal*100}%"><i></i></span>`}</li>`}).join('')}</ul>`,{},go);
}
const dur=s=>s>=3600?`${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`:s>=60?`${Math.floor(s/60)}m ${Math.floor(s%60)}s`:Math.floor(s||0)+'s';
function stats(go){
  const s=store.stats,c=(n,v)=>`<div><b class="num">${v}</b><span>${n}</span></div>`,g=s.grazes||0;
  sheet('stats','Stats',s.runs?`<div class="statgrid">${[c('Runs finished',fmt(s.runs)),c('Time survived',dur(s.time)),c('Longest run',dur(s.longest)),c('Best score',fmt(s.bestAny)),c('Best multiplier','x'+(s.maxMult||1)),c('Waves cleared',fmt(s.waves)),c('Waves without a hit',fmt(s.clean)),c('Bosses beaten',fmt(s.bosses)),c('Hits taken',fmt(s.hits)),c('Dashes',fmt(s.dashes)),c('Hazards phased',fmt(s.phase)),c('Echo grazes',fmt(s.echo)),c('Upgrades picked',fmt(s.upgrades)),c('Upgrade sets',fmt(s.sets)),c('Coins earned',fmt(s.coinsTotal))].join('')}</div>
   <h3>How close you cut it</h3><table><tr><th>Graze</th><th>Count</th><th>Share</th></tr>${['perfect','great','close'].map(k=>`<tr><td>${k[0].toUpperCase()+k.slice(1)}</td><td class="num">${fmt(s[k])}</td><td class="num">${g?Math.round((s[k]||0)/g*100):0}%</td></tr>`).join('')}</table>
   <h3>Best scores</h3><table><tr><th>Mode</th>${DIFFS.map(d=>`<th>${d.name}</th>`).join('')}</tr>${MODES.filter(m=>!['daily','training'].includes(m.id)).map(m=>`<tr><td>${m.name}</td>${DIFFS.map(d=>`<td class="num">${store.best[m.id+':'+d.id]?fmt(store.best[m.id+':'+d.id]):'-'}</td>`).join('')}</tr>`).join('')}</table>`:`<p>Finish a run and your numbers show up here.</p>`,{},go);
}
async function ranks(go,mode=store.mode==='training'?'endless':store.mode,diff=store.diff){
  const day=today();
  sheet('ranks','Ranks',`<div class="row">${MODES.filter(m=>m.id!=='training').map(m=>`<button class="chip" data-a="m:${m.id}" aria-pressed="${m.id===mode}">${m.name}</button>`).join('')}</div>${mode==='daily'?'':`<div class="row" style="margin-top:8px">${DIFFS.map(d=>`<button class="chip" data-a="d:${d.id}" aria-pressed="${d.id===diff}">${d.name}</button>`).join('')}</div>`}<div id="rk" style="margin-top:18px"><p class="hint">Loading scores</p></div>
   <div class="row" style="margin-top:20px;align-items:center"><span style="flex:1">Nickname: <b>${store.nick?esc(store.nick):'not set'}</b></span><button class="btn" data-a="nick">${store.nick?'Change':'Choose one'}</button></div>`,
   {m:x=>ranks(go,x,diff),d:x=>ranks(go,mode,x),nick:()=>askName(()=>ranks(go,mode,diff))},go);
  const box=$('#rk'),r=await top(mode,diff,day);if(!box.isConnected)return;
  box.innerHTML=`<p class="hint" style="margin:0 0 6px">${r.global?'Best score per player, worldwide.':'Your best runs on this device. The worldwide board is not connected yet.'}</p>`+(r.rows.length?`<table><tr><th>Place</th><th>Player</th><th>Wave</th><th>Score</th></tr>${r.rows.map((x,i)=>`<tr class="${x.name===store.nick?'you':''}"><td class="num">${i+1}</td><td>${esc(x.name)}</td><td class="num">${x.wave|0}</td><td class="num">${fmt(x.score)}</td></tr>`).join('')}</table>`:`<p>No scores here yet. ${mode==='daily'?'Be the first today.':'Play a run to set the first one.'}</p>`);
}
export function askName(done){
  show('name',`<div class="over"><form class="card" id="nf"><h2>Pick a nickname</h2><p style="margin:12px 0">It appears next to your scores. Don't use your real name.</p><input type="text" id="nm" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nickname" value="${esc(store.nick)}"><p class="hint" id="ne" role="alert"></p><div class="row" style="margin-top:8px"><button class="btn sun" type="submit">Save nickname</button><button class="btn" type="button" data-a="skip">Not now</button></div></form></div>`,{skip:()=>{store.asked=1;save();done()}});
  const f=$('#nm');f.focus();$('#nf').onsubmit=e=>{e.preventDefault();const r=checkName(f.value);if(!r.ok){$('#ne').textContent=r.why;return}store.nick=r.name;save();done()};
}
// ---------- settings ----------
const KN={up:'Up',down:'Down',left:'Left',right:'Right',dash:'Dash',focus:'Focus',pause:'Pause',restart:'Restart run'},kl=c=>c.replace(/^Key|^Digit/,'').replace('ShiftLeft','Left Shift').replace('ShiftRight','Right Shift').replace(/^Arrow/,'Arrow ');
function settings(go,backTo){
  const s=store.set,r=(k,n,h,a,b,st)=>`<label class="set"><span>${n}${h?`<small>${h}</small>`:''}</span><input type="range" data-s="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"></label>`,c=(k,n,h)=>`<label class="set"><span>${n}<small>${h}</small></span><input type="checkbox" data-s="${k}" ${s[k]?'checked':''}></label>`,sc=cur==='settings'?ui.querySelector('.sheet').scrollTop:0;
  sheet('settings','Settings',`<h3 style="margin-top:0">Sound</h3>${r('music','Music','',0,1,.05)}${r('sfx','Effects','',0,1,.05)}
   <h3>Picture</h3>${r('shake','Screen shake','All the way left turns it off',0,1,.1)}${c('reduced','Reduced motion','Fewer particles, no trails or hit flashes')}${c('colorblind','Colorblind mode','Orange hazards and blue safe areas in every world')}
   <h3>Controls</h3>${c('mouse','Mouse control','The dot follows your cursor, click to dash')}${r('sens','Touch sensitivity','How far the dot moves for each finger movement',.8,2.4,.1)}${c('haptics','Vibration','On phones that support it')}
   <h3>Keys</h3><div class="keys">${Object.keys(KN).map(k=>`<button data-a="key:${k}"><span>${KN[k]}</span><kbd>${kl(s.keys[k])}</kbd></button>`).join('')}</div><p class="hint">Arrow keys always work too.</p>
   <h3>Progress</h3><div class="row"><button class="btn" data-a="tut">Replay tutorial</button><button class="btn" data-a="wipe">Erase all progress</button></div>`,
   {back:backTo||(()=>go.home()),tut:()=>go.tutorial(),wipe:()=>{const b=ui.querySelector('[data-a=wipe]');if(b.dataset.sure){reset();setVolume(store.set);toast('Progress erased');go.home()}else{b.dataset.sure=1;b.textContent='Tap again to erase everything'}},
    key:k=>{const b=ui.querySelector(`[data-a="key:${k}"] kbd`);b.textContent='Press a key';captureKey(code=>{if(code!=='Escape'||k==='pause'){const o=Object.keys(s.keys).find(x=>s.keys[x]===code);if(o&&o!==k)s.keys[o]=s.keys[k];s.keys[k]=code;save()}settings(go,backTo)})}},go);
  ui.querySelector('.sheet').scrollTop=sc;
  ui.querySelectorAll('[data-s]').forEach(e=>e.oninput=()=>{const k=e.dataset.s;s[k]=e.type==='checkbox'?e.checked:+e.value;save();if(k==='music'||k==='sfx'){initAudio();setVolume({music:s.music,sfx:s.sfx});if(k==='sfx')sfx('graze',1)}});
}
export const openSettings=settings;
// ---------- run screens ----------
export function upgrade(list,g,done){
  let used=false;const pickIt=i=>{if(used||!list[i])return;used=true;hide();done(+i)};
  show('upgrade',`<div class="over"><div class="pickwrap"><h2>Pick an upgrade</h2><div class="picks">${list.map((u,i)=>{const n=g.tagCount(u.tag),lv=g.up[u.id]||0;return`<button class="pick" style="--t:${TAGCOL[u.tag]}" data-a="p:${i}"><b>${u.name}</b><p>${u.desc}${lv?` (you have ${lv})`:''}</p><div class="tag"><div class="pips" aria-hidden="true">${[0,1,2].map(j=>`<i class="${j<n?'on':j===n?'next':''}"></i>`).join('')}</div><span>${g.sets.has(u.tag)?`${TAGS[u.tag]} set complete`:n===2?`Completes ${TAGS[u.tag]}: ${SETS[u.tag]}`:`${TAGS[u.tag]} set, ${n+1} of 3`}</span></div></button>`}).join('')}</div></div></div>`,{p:pickIt});
  upgrade.key=e=>{const i=['Digit1','Digit2','Digit3'].indexOf(e.code);if(i>=0)pickIt(i);const b=[...ui.querySelectorAll('.pick')],k={ArrowRight:1,ArrowDown:1,KeyD:1,ArrowLeft:-1,ArrowUp:-1,KeyA:-1}[e.code];if(k){const j=b.indexOf(document.activeElement);b[(j+k+b.length+(j<0&&k<0?1:0))%b.length].focus()}};
}
export function pause(g,go){show('pause',`<div class="over"><div class="card"><h2>Paused</h2><p style="margin:12px 0 20px">${g.mode==='training'?'Training':esc(g.world.name)+', wave '+g.wave}</p><div class="row"><button class="btn sun" data-a="r">Resume</button><button class="btn" data-a="n">Restart</button><button class="btn" data-a="s">Settings</button><button class="btn" data-a="q">Quit to menu</button></div>
  ${g.run.upgrades?`<h3 style="margin:26px 0 8px;font-size:20px">Your build</h3><p>${UPGRADES.filter(u=>g.up[u.id]).map(u=>u.name+(g.up[u.id]>1?' x'+g.up[u.id]:'')).join(', ')}</p>`:''}</div></div>`,{r:go.resume,n:go.restart,s:()=>settings(go,()=>pause(g,go)),q:go.home});ui.querySelector('.btn').focus()}
export function results(run,rec,o,go){
  const n=nextUnlock(),L=rec.L1,up=L.level>rec.L0.level,title=run.win?({adventure:'You made it out',bossrush:'All five down',rush:'Time'}[o.mode]||'Run complete'):'Run over';
  show('results',`<div class="over"><div class="card"><h2>${title}</h2><div class="big num" id="rs">${fmt(run.score)}</div><p class="pb ${rec.pb?'new':''}">${rec.pb?(rec.old?`New best, up ${fmt(run.score-rec.old)}`:'First score on the board'):rec.old===run.score?'Level with your best':`${fmt(rec.old-run.score)} short of your best`}<span id="rk2"></span></p>
   <div class="trio"><div><b class="num">${run.wave}</b><span>Wave</span></div><div><b class="num">x${run.maxMult}</b><span>Best multiplier</span></div><div><b class="num">${run.grazes}</b><span>Grazes</span></div><div><b class="num">${run.perfect}</b><span>Perfect</span></div><div><b class="num">${dur(run.time)}</b><span>Survived</span></div></div>
   <div class="prog"><div class="t"><b>Level ${L.level}${up?', level up':''}</b><span class="num">+${rec.xp} XP, <span class="coin">+${rec.coins}</span></span></div><span class="bar" id="xb" style="--p:${up?0:rec.L0.into/rec.L0.need*100}%"><i></i></span>${n?`<div class="t"><span>Next: ${n.c.name} ${{skin:'skin',trail:'trail',burst:'exit',color:'color'}[n.kind]}</span><span class="num">${n.text}</span></div><span class="bar" style="--p:${n.f*100}%"><i style="background:var(--echo)"></i></span>`:''}</div>
   ${rec.ach.length||rec.fresh.length?`<div class="got">${rec.ach.map(a=>`<span>Award: ${a.name}</span>`).join('')}${rec.fresh.map(x=>`<span>Unlocked: ${x.c.name}</span>`).join('')}</div>`:''}
   <div class="row" style="margin-top:18px"><button class="play" data-a="again" style="flex:1">Go again</button></div><div class="row" style="margin-top:10px"><button class="btn" data-a="home" style="flex:1">Menu</button><button class="btn" data-a="share" style="flex:1">Share score</button></div></div></div>`,
   {again:go.restart,home:go.home,share:async()=>{const t=`I scored ${fmt(run.score)} in ECHOSKIM ${MODES.find(m=>m.id===o.mode).name}. Can you beat it?`,url=location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:'ECHOSKIM',text:t,url});else{await navigator.clipboard.writeText(t+' '+url);toast('Copied to clipboard')}}catch(e){if(e.name!=='AbortError')toast('Sharing is blocked in this browser')}}});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$('#xb');b&&b.style.setProperty('--p',L.into/L.need*100+'%')}));
}
export function rankNote(r){const e=$('#rk2');if(e&&r.rank)e.textContent=`, worldwide place ${r.rank}`}
