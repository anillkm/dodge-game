import {store,save,reset,levelOf,missions,claim,ACH,achHave,unlocked,howText,buy,nextUnlock,refresh,today,mastery,MAST_MAX,titles,CHAPTERS,chapterNow,stepDone,chapterDone,season,tierReward,TIERS,TIER_XP,event,rested,setOwned,auraId,exportCode,importCode,bestKey,all,shop,price,featured,LEAGUES,LEAGUE_PAY,leagueClaim} from './store.js';
import {MODES,DIFFS,WORLDS,TAGS,SETS,UPGRADES} from './content.js';
import {DRILLS} from './patterns.js';
import {COSMETICS,COLLECTIONS,RARITY,find,drawSkin,aura} from './cosmetics.js';
import {themeOf} from './themes.js';
import {backdrop} from './backdrop.js';
import {TITLES} from './titles.js';
import {T,fmt,setLang,lang} from './lang.js';
import * as A from './account.js';
import * as X from './social.js';
import {top,homeInfo,setName,sendMessage,report} from './leaderboard.js';
import {checkName,checkMessage,MSG_MAX} from './names.js';
import {setVolume,sfx,initAudio} from './audio.js';
import {captureKey} from './input.js';
import {weekEnds,seasonEnds,seasonNo,dayEnds} from './period.js';
import {TAU,style} from './draw.js';
export const $=s=>document.querySelector(s);
const ui=$('#ui'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const TAGCOL={dash:'#5ce1ff',edge:'#ffe14d',echo:'#a98bff',guard:'#7dffb2',flux:'#ff9a6b',beat:'#ff8ae2',risk:'#ff5c7c'};
const ico={locker:'<path d="M12 3l9 9-9 9-9-9z"/>',season:'<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/>',missions:'<path d="M5 12l5 5L20 6"/>',ranks:'<path d="M5 21V11M12 21V4M19 21v-7"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6"/>'};
let act={},cur=null,sel={world:0,drill:'lasers'},anim=[],G=null;
export const selection=sel;export const setGo=g=>G=g;
export function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800)}
function show(name,html,on={}){cur=name;act=on;anim=[];ui.innerHTML=html;return ui}
export const screen=()=>cur;export function hide(){cur=null;anim=[];ui.innerHTML=''}
ui.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const[k,...v]=b.dataset.a.split(':');initAudio();sfx(k==='back'?'back':'ui');if(act[k])act[k](...v)});
const left=ms=>{const h=Math.max(1,Math.ceil((ms-Date.now())/36e5));return h>=48?`${Math.floor(h/24)} days`:`${h} hour${h>1?'s':''}`};
const bar=(f,c='')=>`<span class="bar" style="--p:${Math.max(0,Math.min(100,f*100))}%"><i${c?` style="background:${c}"`:''}></i></span>`;
export function applyThemeUI(){const t=themeOf(store.eq.theme),u=t.ui,s=document.documentElement.style;for(const k in u)s.setProperty('--'+k,u[k]);document.documentElement.classList.toggle('light',!!t.light);document.querySelector('meta[name=theme-color]').content=u.ink}
// ---------- champion ----------
let champ={at:0,data:undefined};
async function loadChamp(force){if(!force&&Date.now()-champ.at<25000)return;try{champ={at:Date.now(),data:await homeInfo()};if(champ.data.mine){store.stats.champion=1;refresh();save()}}catch(e){champ={at:Date.now()-15000,data:champ.data||null}}if(cur==='home')paintChamp()}
function paintChamp(){
  const b=$('#champ');if(!b)return;const d=champ.data;if(d===undefined){b.innerHTML='<p class="dimtxt">Loading today\'s top score</p>';return}if(!d){b.innerHTML='<p class="dimtxt">Today\'s top score shows up here when you are online.</p>';return}
  const c=d.champion;if(!c){b.innerHTML='<p><b>Today\'s top score</b> is still open. Play Endless on Hairline and be the first to leave a message here.</p>';return}
  b.innerHTML=`<p class="sel"><b>Today's top score (<span data-raw>${esc(c.name)}</span>):</b> ${c.message?`<q data-raw>${esc(c.message)}</q>`:d.mine?'You hold it. Leave everyone a message.':'no message yet.'}</p><div class="crow"><span class="num">${fmt(c.score)} points</span>${d.mine?`<button data-a="write">${c.message?'Change message':'Write a message'}</button>`:c.message?`<button data-a="report" ${store.reported===c.message?'disabled':''}>${store.reported===c.message?'Reported':'Report'}</button>`:''}</div>`;
}
const champActs=back=>({write:()=>writeMessage(back),report:async()=>{const m=champ.data.champion.message;store.reported=m;save();paintChamp();try{await report(m);toast('Reported. Thank you.')}catch(e){store.reported='';toast(e.message)}}});
export function writeMessage(done){
  const old=champ.data&&champ.data.champion&&champ.data.mine&&champ.data.champion.message||'';
  show('form',`<div class="over"><form class="card" id="nf"><h2>Your message</h2><p style="margin:12px 0">Every player sees it on the main menu until someone beats your score, or until midnight UTC.</p><input type="text" id="nm" maxlength="${MSG_MAX}" autocomplete="off" aria-label="Message" value="${esc(old)}"><p class="hint"><span id="nc" class="num"></span> <span id="ne" role="alert"></span></p><div class="row" style="margin-top:8px"><button class="btn sun" type="submit">Post message</button><button class="btn" type="button" data-a="skip">Not now</button></div></form></div>`,{skip:done});
  const f=$('#nm'),n=()=>$('#nc').textContent=`${MSG_MAX-[...f.value].length} left.`;f.oninput=n;n();f.focus();
  $('#nf').onsubmit=async e=>{e.preventDefault();const r=checkMessage(f.value);if(!r.ok){$('#ne').textContent=r.why;return}const b=$('#nf [type=submit]');b.disabled=true;try{await sendMessage(r.message);sfx('unlock');champ.at=0;await loadChamp(true);toast('Posted. The whole world can see it.');done()}catch(x){if($('#ne'))$('#ne').textContent=x.message;b.disabled=false}};
}
// ---------- home ----------
export function home(go){
  if(store.world<sel.world)sel.world=store.world;loadChamp();leagueNews(go);
  const draw=()=>{
    const L=levelOf(store.xp),m=store.mode,df=store.diff,ms=missions(),dot=ms.some(x=>!x.claimed&&x.have>=x.goal),ev=event(),rs=rested(),mo=MODES.find(x=>x.id===m);
    const keep=[ui.querySelector('.modes'),ui.querySelector('.opts')].map(x=>x?x.scrollLeft:0),foc=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.a:null;
    const chips=(k,l,on)=>`<div class="opts" role="group">${l.map(([id,n,off])=>`<button class="chip" data-a="${k}:${id}" aria-pressed="${String(on)===String(id)}" ${off?'disabled':''}>${n}</button>`).join('')}</div>`;
    const lower=m==='daily'?`<p class="hint">Everyone plays the same Standard run today. A new one starts at midnight UTC.</p>`+chips('ghost',[['world','Race the number one'],['mine','Race my best',!X.myGhost()],['off','No ghost']],store.ghost)
      :m==='event'?`<p class="hint evh"><b>${ev.name}</b><br><span>${ev.rule}</span> ${ev.won?`Reward won. Best ${fmt(ev.best)}.`:`Score ${fmt(ev.goal)} to win ${find(...ev.reward).name}.${ev.best?` Best ${fmt(ev.best)}.`:''}`} Ends in ${left(weekEnds())}.</p>`
      :chips('diff',DIFFS.map(d=>[d.id,d.name]),df)+(m==='adventure'&&store.world?chips('world',WORLDS.map((w,i)=>[i,i>store.world?'Locked':w.name,i>store.world]),sel.world):m==='training'?chips('drill',Object.keys(DRILLS).map(d=>[d,d[0].toUpperCase()+d.slice(1)]),sel.drill):`<p class="hint">${DIFFS.find(d=>d.id===df).blurb}</p>`);
    show('home',`<div class="home"><div class="top"><h1 class="logo" data-t="ECHOSKIM">ECHOSKIM</h1>
      <div class="me"><span class="lv">Level ${L.level}</span>${bar(L.into/L.need).replace('<span',`<span role="img" aria-label="${L.into} of ${L.need} XP"`)}<span class="coin num" aria-label="${store.coins} coins">${fmt(store.coins)}</span></div><div id="champ" aria-live="polite"></div></div>
      <div class="stage-wrap"><div class="slot" id="slot-home"></div></div>
      <div class="modes" role="group" aria-label="Mode">${MODES.map(x=>{const b=store.best[bestKey(x.id,df)];return`<button class="mode" data-a="mode:${x.id}" aria-pressed="${x.id===m}"><b>${x.name}</b><em class="num">${b&&x.id!=='training'?'Best '+fmt(b):x.id==='event'&&!ev.won?'Reward open':''}</em><p>${x.blurb}</p></button>`}).join('')}</div>
      <div class="cfg">${lower}</div>
      <div class="go"><button class="play" data-a="play">Play</button>${rs?`<span class="rest">Double XP and coins for your next ${rs>1?rs+' runs':'run'}</span>`:''}</div>
      <nav class="nav" aria-label="Menu">${[['locker','Locker'],['season','Season'],['missions','Missions'],['ranks','Ranks'],['profile','Profile'],['settings','Settings']].map(([k,n])=>`<button data-a="open:${k}" class="${k==='missions'&&dot?'dot':''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>${n}</button>`).join('')}</nav>
      <div class="legal"><a href="${lang()==='tr'?'tr/':''}how-to-play">How to play</a><a href="${lang()==='tr'?'tr/':''}privacy">Privacy</a><button data-raw lang="${lang()==='tr'?'en':'tr'}" data-a="lang:${lang()==='tr'?'en':'tr'}">${lang()==='tr'?'English':'Türkçe'}</button></div></div>`,
      {mode:x=>{store.mode=x;save();draw()},diff:x=>{store.diff=x;save();draw()},ghost:x=>{store.ghost=x;save();draw();X.loadGhost()},world:i=>{sel.world=+i;draw();go.preview(+i)},drill:x=>{sel.drill=x;draw()},play:()=>go.play(),open:k=>open(k,go),lang:switchLang,...champActs(()=>go.home())});
    paintChamp();const a=ui.querySelector('.modes'),b=ui.querySelector('.opts');if(a)a.scrollLeft=keep[0];if(b)b.scrollLeft=keep[1];
    const p=ui.querySelector('.mode[aria-pressed=true]');if(p&&a.scrollWidth>a.clientWidth&&(p.offsetLeft<a.scrollLeft||p.offsetLeft+p.offsetWidth>a.scrollLeft+a.clientWidth))a.scrollLeft=p.offsetLeft-16;
    if(foc){const f=ui.querySelector(`[data-a="${foc}"]`);f&&f.focus({preventScroll:true})}go.placed&&go.placed();
  };draw();
}
const sheet=(name,title,body,on,go)=>{const same=cur===name,sc=same?ui.querySelector('.sheet').scrollTop:0;show(name,`<section class="sheet" aria-label="${title}"><div><header><h2>${title}</h2><button class="btn" data-a="back">Back</button></header>${body}</div></section>`,{back:()=>go.home(),...on});if(same)ui.querySelector('.sheet').scrollTop=sc};
const tabs=(k,l,on)=>`<div class="tabs" role="group">${l.map(([id,n])=>`<button class="chip" data-a="${k}:${id}" aria-pressed="${id===on}">${n}</button>`).join('')}</div>`;
export function back(go){if(cur&&!['home','upgrade','results','pause','form'].includes(cur)){act.back?act.back():go.home();return true}return false}
A.state.changed=()=>{G&&G.theme();if(cur==='home')G.home();else if(cur==='profile')profile(G,'account')};
export function open(k,go){({locker,season:seasonUI,missions:missionsUI,ranks,profile,settings})[k](go)}
// ---------- locker ----------
const KN1={skin:'Skins',color:'Colors',trail:'Trails',burst:'Exits',theme:'Themes'};
let look=null;const eqNow=()=>({...store.eq});
function wear(eq){store.eq={...store.eq,...eq};save();G.theme()}
function locker(go,tab='shop',pickd=null){
  const eq=pickd?{...eqNow(),[tab]:pickd}:eqNow(),coin=`<span class="coin num" style="margin-left:auto;font-weight:700">${fmt(store.coins)}</span>`;let body='',on={};
  const head=tabs('tab',[['shop','Shop'],['set','Sets'],...Object.entries(KN1),['fit','Outfits']],tab);
  const tag=(k,c)=>unlocked(k,c)?'Owned':c.how[0]!=='coins'?howText(c):featured(k,c)?`<s>${fmt(c.how[1])}</s> <b class="off">${fmt(price(k,c))}</b>`:fmt(price(k,c))+' coins';
  if(tab==='shop'){
    const S=shop(),KIND={skin:'Skin',trail:'Trail',burst:'Exit',theme:'Theme'},card=(x,i,big)=>`<button class="shopc r${x.c.rar} ${big?'bigc':''}" data-a="see:${x.kind}:${x.c.id}"><canvas width="560" height="${big?260:220}" data-shop="${big?'w':'d'}${i}"></canvas><span class="rar r${x.c.rar}">${RARITY[x.c.rar]}</span><b>${x.c.name}</b><small>${KIND[x.kind]}</small><span class="cost num">${tag(x.kind,x.c)}</span></button>`;
    body=`<div class="shead"><h3>This week</h3><span class="hint">Changes in ${left(weekEnds())}</span></div><div class="shop2">${S.weekly.map((x,i)=>card(x,i,1)).join('')}</div><div class="shead"><h3>Today</h3><span class="hint">Changes in ${left(dayEnds())}</span></div><div class="shop4">${S.daily.map((x,i)=>card(x,i)).join('')}</div><p class="hint">Featured items cost 15% less. Nothing ever leaves the game: everything stays on sale at its normal price in the other tabs.</p>`;
    on={see:(k,id)=>locker(go,k,id)};
  }else if(tab==='set'){
    body=`<div class="sets">${COLLECTIONS.map(s=>{const n=setOwned(s),w=auraId()===s.id;return`<div class="cset ${n===4?'full':''}"><canvas width="560" height="220" data-set="${s.id}"></canvas><div><b>${s.name}</b><p>${n===4?`Title: ${TITLES[s.id]}`:`${n} of 4 owned. Complete it for the title ${TITLES[s.id]} and an animated ring.`}</p><div class="parts">${Object.entries(s.parts).map(([k,id])=>{const c=find(k,id),u=unlocked(k,c);return`<button data-a="see:${k}:${id}" class="${u?'on':''}">${{skin:'Skin',trail:'Trail',burst:'Exit',theme:'Theme'}[k]}${u?'':`<small>${c.how[0]==='coins'?fmt(price(k,c)):'Lv '+c.how[1]}</small>`}</button>`}).join('')}</div>${n===4?`<button class="btn ${w?'':'sun'}" data-a="wearset:${s.id}" ${w?'disabled':''}>${w?'Wearing it':'Wear the set'}</button>`:''}</div></div>`}).join('')}</div>`;
    on={see:(k,id)=>locker(go,k,id),wearset:id=>{wear(COLLECTIONS.find(s=>s.id===id).parts);sfx('unlock');locker(go,'set')}};
  }else if(tab==='fit'){
    body=`<div class="row" style="margin-bottom:16px"><button class="btn sun" data-a="random">Random outfit</button></div><div class="sets">${store.fits.map((f,i)=>`<div class="cset"><canvas width="560" height="220" data-fit="${i}"></canvas><div><b>Outfit ${i+1}</b><p>${f?['skin','trail','burst','theme'].map(k=>find(k,f[k]).name).join(', ')+'.':'Empty. Save what you are wearing now.'}</p><div class="row">${f?`<button class="btn sun" data-a="wear:${i}">Wear</button>`:''}<button class="btn" data-a="savefit:${i}">${f?'Replace':'Save current'}</button></div></div></div>`).join('')}</div>`;
    on={savefit:i=>{store.fits[i]=eqNow();save();toast(`Saved as outfit ${+i+1}`);locker(go,'fit')},wear:i=>{wear(store.fits[i]);locker(go,'fit')},random:()=>{const o={};for(const k in COSMETICS){const l=COSMETICS[k].filter(c=>unlocked(k,c)&&(k!=='trail'||c.id!=='none'));o[k]=l[Math.floor(Math.random()*l.length)].id}wear(o);toast(`${find('skin',o.skin).name} with ${find('trail',o.trail).name}`);locker(go,'fit')}};
  }else{
    const c=find(tab,eq[tab]),u=unlocked(tab,c),worn=store.eq[tab]===c.id,can=!u&&c.how[0]==='coins',fav=store.fav[tab+':'+c.id];
    const list=COSMETICS[tab].map((c,i)=>({c,i,s:(store.fav[tab+':'+c.id]?-100:0)+(unlocked(tab,c)?0:50)})).sort((a,b)=>a.s-b.s||a.i-b.i);
    body=`<div class="view"><canvas id="pv" width="720" height="320"></canvas><div><h3>${c.name}</h3><p><span class="rar r${c.rar}">${RARITY[c.rar]}</span> ${tag(tab,c)}</p><div class="row"><button class="btn sun" data-a="use" ${worn||!u&&!can||can&&store.coins<price(tab,c)?'disabled':''}>${worn?'Equipped':u?'Equip':can?`Buy for ${fmt(price(tab,c))}`:'Locked'}</button><button class="btn" data-a="fav" aria-pressed="${!!fav}">${fav?'Unfavorite':'Favorite'}</button></div></div></div>
     <div class="grid">${list.map(({c})=>{const u=unlocked(tab,c);return`<button class="item r${c.rar} ${u?'':'lock'}" data-a="pick:${c.id}" aria-pressed="${eq[tab]===c.id}"><canvas width="264" height="156" data-k="${tab}" data-id="${c.id}"></canvas>${store.fav[tab+':'+c.id]?'<i class="star"></i>':''}${c.name}<small>${store.eq[tab]===c.id?'Equipped':u?RARITY[c.rar]:tag(tab,c)}</small></button>`}).join('')}</div>`;
    on={pick:id=>{const same=eq[tab]===id&&unlocked(tab,find(tab,id));if(same&&store.eq[tab]!==id)wear({[tab]:id});locker(go,tab,id);const v=ui.querySelector('.view');if(v&&v.getBoundingClientRect().top<60)ui.querySelector('.sheet').scrollTo({top:0,behavior:store.set.reduced?'auto':'smooth'})},fav:()=>{const k=tab+':'+c.id;store.fav[k]?delete store.fav[k]:store.fav[k]=1;save();locker(go,tab,c.id)},
      use:()=>{if(u){wear({[tab]:c.id});sfx(c.snd?'equip':'pick')}else if(buy(tab,c)){wear({[tab]:c.id});sfx('buy');if(c.snd)setTimeout(()=>sfx('equip'),280);toast(`${c.name} is yours`)}else{sfx('denied');toast(`You need ${fmt(price(tab,c)-store.coins)} more coins`)}locker(go,tab,c.id)}};
  }
  sheet('locker','Locker',`<div class="lhead">${head}${coin}</div>${body}`,{tab:t=>{cur='';locker(go,t)},...on},go);look=eq;
  anim=[...ui.querySelectorAll('canvas')].map((cv,i)=>{const d=cv.dataset,c=cv.getContext('2d');if(cv.id==='pv')return{c,w:720,h:320,scene:eq,i};if(d.shop){const x=shop()[d.shop[0]==='w'?'weekly':'daily'][+d.shop[1]];return{c,w:560,h:+cv.height,scene:{...eqNow(),[x.kind]:x.c.id},i}}
    if(d.set)return{c,w:560,h:220,scene:{...eqNow(),...COLLECTIONS.find(s=>s.id===d.set).parts},i};if(d.fit!=null)return{c,w:560,h:220,scene:store.fits[+d.fit]||eqNow(),dim:!store.fits[+d.fit],i};return{c,k:d.k,o:find(d.k,d.id),i,cv,col:d.k==='color'?find('color',d.id).hex:find('color',eq.color).hex}});
}
const fakeG=(eq)=>({world:WORLDS[0],well:null,mult:4,t:0,player:{x:400,y:400},pal:null,eq});
function scene(c,w,h,eq,t,i){ // a small live stage: theme, trail, skin, then the exit
  const th=themeOf(eq.theme),W=WORLDS[0],g=fakeG(eq);g.pal={bg:th.bg||W.bg,bg2:th.bg2||W.bg2,accent:th.ac?th.ac[0]:W.accent,hz:th.hz||W.hz,safe:th.safe||W.safe,theme:th};const col=find('color',eq.color).hex,bt=Math.pow(1-(t*2)%1,3),k=w/800,ol=style.light;style.light=!!th.light;
  c.setTransform(k,0,0,k,0,(h-w)/2);c.globalAlpha=1;backdrop(c,g,t+i,bt);const z=1.5,q=(t*.9+i*.3)%5;c.setTransform(z,0,0,z,w/2,h/2);const R={beat:bt,graze:Math.max(0,1-(q%1.7)*2),dash:Math.max(0,1-Math.abs(q-3)*3),mult:.5},P=a=>[Math.cos(a*1.6)*(w*.24),Math.sin(a*3.2)*(h*.17)],hs=u=>P(q-u*.32),sk=x=>find('skin',eq.skin).d(x,col,t,R);
  if(q<4){c.save();find('trail',eq.trail).d(c,hs,col,t,sk,R);c.restore();c.globalAlpha=1;const p=P(q),a=P(q+.02);if(auraId(eq))aura(c,p[0],p[1],auraId(eq),col,t,R);drawSkin(c,eq.skin,p[0],p[1],col,t,Math.atan2(a[1]-p[1],a[0]-p[0]),1.15,R)}else{const p=P(4);c.save();c.translate(...p);c.scale(.62,.62);find('burst',eq.burst).d(c,q-4,col);c.restore()}
  c.globalAlpha=1;style.light=ol;
}
export function tickUI(t){
  if(!anim.length||(tickUI.n=(tickUI.n||0)+1)%2)return;const v=ui.querySelector('.sheet'),lo=0,hi=innerHeight;
  for(const a of anim){const{c,k,o,i,col}=a;const r=c.canvas.getBoundingClientRect();if(r.bottom<lo||r.top>hi)continue;
    if(a.scene){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,a.w,a.h);scene(c,a.w,a.h,a.scene,t,i);if(a.dim){c.setTransform(1,0,0,1,0,0);c.globalAlpha=.6;c.fillStyle='#000';c.fillRect(0,0,a.w,a.h)}continue}
    if(k==='theme'&&a.done&&tickUI.n%6)continue;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,264,156);
    if(k==='theme'){a.done=1;const g=fakeG(),W=WORLDS[0];g.pal={bg:o.bg||W.bg,bg2:o.bg2||W.bg2,accent:o.ac?o.ac[0]:W.accent,hz:o.hz||W.hz,safe:o.safe||W.safe,theme:o};c.setTransform(.33,0,0,.33,0,-54);backdrop(c,g,t,0)}
    else if(k==='skin'||k==='color'){const hi=k==='skin'&&o.rar>3;drawSkin(c,k==='skin'?o.id:look.skin,132,78,col,t,Math.sin(t)*.5,hi?2:2.8,hi?{beat:Math.pow(1-(t*1.6)%1,3),graze:Math.max(0,1-(t*.8+i*.3)%2*2),dash:0,mult:.5}:undefined)}
    else if(k==='trail'){c.setTransform(1.7,0,0,1.7,0,0);const h=q=>[118-q*92,46+Math.sin(t*3-q*4)*15],sk=x=>find('skin',look.skin).d(x,col,t,{graze:0,dash:0,mult:0,beat:0});c.save();o.d(c,h,col,t,sk);c.restore();c.globalAlpha=1;drawSkin(c,look.skin,...h(0),col,t,0,.8)}
    else{c.setTransform(.55,0,0,.55,132,78);const f=((t*.55+i*.13)%1.3);if(f<1){c.save();o.d(c,f,col);c.restore()}else{c.globalAlpha=(f-1)/.3;drawSkin(c,look.skin,0,0,col,t,0,2)}}}
}
// ---------- season ----------
function seasonUI(go){
  const s=season(),row=t=>{const r=tierReward(t),d=t<=s.tier,nm=r.item?find(...r.item).name:r.coins+' coins';return`<li class="tier ${d?'done':''} ${r.item?'prize':''}">${r.item?`<canvas width="264" height="156" data-k="${r.item[0]}" data-id="${r.item[1]}"></canvas>`:'<span class="gem"></span>'}<b>${nm}</b><small>${d?'Collected':'Tier '+t}</small></li>`};
  const e=event(),rw=find(...e.reward);
  sheet('season',`Season ${s.n-seasonNo(Date.UTC(2026,11,20))+1}`,`<p>Every run moves you along the track. Rewards arrive by themselves, and they return in a later season if you miss them. Ends in ${left(seasonEnds())}.</p><div class="prog"><div class="t"><b>Tier ${s.tier} of ${TIERS}</b><span class="num">${s.tier>=TIERS?'Complete':fmt(s.into)+' / '+TIER_XP+' XP'}</span></div>${bar(s.into/TIER_XP)}</div><ul class="tiers">${Array.from({length:TIERS},(_,i)=>row(i+1)).join('')}</ul>
   <h3>Weekly event</h3><div class="cset"><canvas width="264" height="156" data-k="${e.reward[0]}" data-id="${e.reward[1]}"></canvas><div><b>${e.name}</b><p>${e.rule} Score ${fmt(e.goal)} in one run to win ${rw.name}. Ends in ${left(weekEnds())}.</p>${bar(Math.min(1,e.best/e.goal))}<p class="num">${e.won?'Reward won':`Best this week: ${fmt(e.best)}`}</p><button class="btn sun" data-a="play">Play the event</button></div></div>`,{play:()=>{store.mode='event';save();go.play()}},go);
  look=eqNow();anim=[...ui.querySelectorAll('canvas')].map((cv,i)=>({c:cv.getContext('2d'),k:cv.dataset.k,o:find(cv.dataset.k,cv.dataset.id),i,col:cv.dataset.k==='color'?find('color',cv.dataset.id).hex:find('color',store.eq.color).hex}));
  const n=ui.querySelectorAll('.tier')[Math.max(0,s.tier-1)];if(n)n.parentElement.scrollLeft=n.offsetLeft-60;
}
// ---------- missions ----------
function missionsUI(go,tab='now'){
  const ms=missions(),li=m=>`<li class="li ${m.claimed?'done':''}"><div><b>${m.text}</b><p class="num">${m.stat==='time'?dur(m.have)+' of '+dur(m.goal):fmt(m.have)+' of '+fmt(m.goal)}, pays ${m.coins} coins and ${m.xp} XP</p></div>${m.claimed?'<b>Claimed</b>':`<button class="btn ${m.have>=m.goal?'sun':''}" data-a="claim:${m.kind}:${m.i}" ${m.have<m.goal?'disabled':''}>Claim</button>`}${bar(m.have/m.goal)}</li>`,now=chapterNow();
  const story=CHAPTERS.map((c,i)=>i>now?`<div class="chapter lock"><h3>Chapter ${i+1}: ${c.name}</h3><p class="dimtxt">Finish chapter ${i} to open it.</p></div>`:`<div class="chapter ${chapterDone(i)?'done':''}"><h3>Chapter ${i+1}: ${c.name}</h3><ul class="list">${c.steps.map(([t,k,n],j)=>{const d=stepDone(i,j),h=Math.min(n,store.stats[k]||0);return`<li class="li ${d?'done':''}"><b>${t}</b><span class="num">${d?'Done':fmt(h)+' / '+fmt(n)}</span>${d?'':bar(h/n)}</li>`}).join('')}</ul>${chapterDone(i)?`<p class="dimtxt">Title earned: ${TITLES['ch'+(i+1)]}</p>`:`<p class="dimtxt">Each step pays 40 coins. The chapter pays 200 and the title ${TITLES['ch'+(i+1)]}.</p>`}</div>`);
  sheet('missions','Missions',tabs('tab',[['now','Today and this week'],['story','Story']],tab)+(tab==='story'?story.join(''):`<div class="two"><div><h3>Today</h3><ul class="list">${ms.filter(m=>m.kind==='daily').map(li).join('')}</ul></div><div><h3>This week</h3><ul class="list">${ms.filter(m=>m.kind==='weekly').map(li).join('')}</ul></div></div><p class="hint">New daily missions at midnight UTC. Weekly missions change on Monday.</p>`),
   {tab:t=>missionsUI(go,t),claim:(k,i)=>{const m=claim(k,+i);if(m){refresh();save();sfx('unlock');toast(`+${m.coins} coins, +${m.xp} XP`)}missionsUI(go,tab)}},go);
}
// ---------- profile ----------
const dur=s=>s>=3600?`${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`:s>=60?`${Math.floor(s/60)}m ${Math.floor(s%60)}s`:Math.floor(s||0)+'s';
function profile(go,tab='me'){
  const s=store.stats,c=(n,v)=>`<div><b class="num">${v}</b><span>${n}</span></div>`,g=s.grazes||0,L=levelOf(store.xp),T=titles();let b='',on={};
  if(tab==='me'){
    b=`<div class="view"><canvas id="pv" width="720" height="320"></canvas><div><h3 class="sel" ${store.nick?'data-raw':''}>${store.nick?esc(store.nick):'No nickname yet'}</h3><p>${store.title&&T.includes(store.title)?TITLES[store.title]:'No title'}, level ${L.level}</p><div class="row"><button class="btn sun" data-a="nick">${store.nick?'Change nickname':'Choose a nickname'}</button></div></div></div>
    <h3>Mastery</h3><ul class="list two">${MODES.filter(m=>m.id!=='training').map(m=>{const q=mastery(m.id);return`<li class="li"><div><b>${m.name}</b><p>${q.level>=MAST_MAX?'Mastered':`Level ${q.level} of ${MAST_MAX}`}</p></div><span class="num">${q.level>=MAST_MAX?TITLES['m_'+m.id]:q.into+' / '+q.need}</span>${bar(q.into/q.need)}</li>`}).join('')}</ul>
    <h3>Titles</h3><p class="dimtxt">Your title shows next to your name on the rankings.</p><div class="row" style="margin-top:10px"><button class="chip" data-a="title:" aria-pressed="${!store.title}">None</button>${T.map(t=>`<button class="chip" data-a="title:${t}" aria-pressed="${store.title===t}">${TITLES[t]}</button>`).join('')}</div>${T.length?'':'<p class="hint">Finish a story chapter or a collection to earn your first one.</p>'}`;
    on={nick:()=>askName(()=>profile(go)),title:t=>{store.title=t||'';save();profile(go)}};
  }else if(tab==='records')b=s.runs?`<div class="statgrid">${[c('Runs finished',fmt(s.runs)),c('Time survived',dur(s.time)),c('Longest run',dur(s.longest)),c('Best score',fmt(s.bestAny)),c('Best multiplier','x'+(s.maxMult||1)),c('Waves cleared',fmt(s.waves)),c('Waves without a hit',fmt(s.clean)),c('Bosses beaten',fmt(s.bosses)),c('Challenges survived',fmt(s.challenges)),c('Flawless challenges',fmt(s.flawless)),c('Hits taken',fmt(s.hits)),c('Hazards phased',fmt(s.phase)),c('Echo grazes',fmt(s.echo)),c('Upgrade sets',fmt(s.sets)),c('Coins earned',fmt(s.coinsTotal))].join('')}</div>
   <h3>How close you cut it</h3><table><tr><th>Graze</th><th>Count</th><th>Share</th></tr>${['perfect','great','close'].map(k=>`<tr><td>${k[0].toUpperCase()+k.slice(1)}</td><td class="num">${fmt(s[k])}</td><td class="num">${g?Math.round((s[k]||0)/g*100):0}%</td></tr>`).join('')}</table>
   <h3>Best scores</h3><div class="scrollx"><table><tr><th>Mode</th>${DIFFS.map(d=>`<th>${d.name}</th>`).join('')}</tr>${MODES.filter(m=>!['daily','training','event'].includes(m.id)).map(m=>`<tr><td>${m.name}</td>${DIFFS.map(d=>`<td class="num">${store.best[m.id+':'+d.id]?fmt(store.best[m.id+':'+d.id]):'-'}</td>`).join('')}</tr>`).join('')}</table></div>`:`<p>Finish a run and your numbers show up here.</p>`;
  else if(tab==='awards'){const n=ACH.filter(a=>store.ach[a.id]).length;b=`<p class="hint" style="margin:0 0 6px">${n} of ${ACH.length} earned. Each one pays 30 coins.</p><ul class="list two">${ACH.slice().sort((a,b)=>(store.ach[b.id]?1:0)-(store.ach[a.id]?1:0)).map(a=>{const d=store.ach[a.id],h=achHave(a);return`<li class="li ${d?'done':''}"><div><b>${a.name}</b><p>${a.desc}</p></div><span class="num">${d?'Earned':a.goal>1?a.stat==='time'?dur(h)+' / '+dur(a.goal):fmt(h)+' / '+fmt(a.goal):''}</span>${d?'':bar(h/a.goal)}</li>`}).join('')}</ul>`}
  else{
    const inn=A.signedIn();
    b=(inn?`<h3>Signed in with Google</h3><p>Your progress saves by itself and follows you to every device you sign in on.</p><p class="hint" role="status">${A.state.error?esc(A.state.error):A.state.at?'Everything is saved.':'Saving your progress'}</p><div class="row" style="margin:14px 0 30px"><button class="btn sun" data-a="sync">Save now</button><button class="btn" data-a="out">Sign out</button></div>`
     :`<h3>Play on every device</h3><p>Sign in and your progress and nickname are saved to your account. It is optional. We keep Google's account number, your nickname and your game progress. We never keep your email, real name or photo.</p><div id="gsi" class="gsi"><span class="hint">Loading the Google button</span></div><p class="hint" id="ge" role="alert"></p>`)
     +`<h3>Backup code</h3><p>Another way to move your progress. Keep the code private: whoever has it can use your nickname.</p><div class="row" style="margin:14px 0"><button class="btn" data-a="copy">Copy backup code</button></div><input type="text" id="bk" autocomplete="off" aria-label="Backup code" placeholder="Paste a backup code" style="margin:0 0 12px"><div class="row"><button class="btn" data-a="restore">Restore</button><span class="hint">This replaces the progress on this device.</span></div>
     <h3>Your data</h3><div class="row"><button class="btn" data-a="data">Download my data</button><button class="btn" data-a="del">${inn?'Delete my account':'Delete my nickname and progress'}</button></div><p class="hint">Deleting removes your nickname, scores, messages and progress from our server and this device for good.</p>`;
    const err=e=>{sfx('denied');toast(e.message)};
    on={copy:async()=>{try{await navigator.clipboard.writeText(exportCode());toast('Copied')}catch(e){const f=$('#bk');f.value=exportCode();f.select();toast('Copy the text in the box')}},restore:()=>{if(importCode($('#bk').value)){toast('Restored');setTimeout(()=>location.reload(),600)}else{sfx('denied');toast('That code is not valid')}},
     sync:async()=>{await A.sync();if(A.state.error)err({message:A.state.error});else toast('Everything is saved.');if(cur==='profile')profile(go,'account')},out:async()=>{try{await A.signOut();toast('Signed out. Your progress is safe in your account.');go.home()}catch(e){err(e)}},
     data:()=>A.download().catch(err),del:async()=>{const b=ui.querySelector('[data-a=del]');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete everything';return}b.disabled=true;try{await A.remove();toast('Deleted');go.home()}catch(e){b.disabled=false;err(e)}}}}
  sheet('profile','Profile',tabs('tab',[['me','You'],['records','Records'],['awards','Awards'],['account','Account']],tab)+b,{tab:t=>{cur='';profile(go,t)},...on},go);
  const gb=$('#gsi');if(gb)A.button(gb,c=>c?nickClash(go,c):(toast('Signed in. Your progress is saved to your account.'),profile(go,'account')),m=>{const e=$('#ge');if(gb.isConnected){gb.textContent='';if(e)e.textContent=m}});const p=$('#pv');if(p)anim=[{c:p.getContext('2d'),w:720,h:320,scene:eqNow(),i:0}];
}
function nickClash(go,c){ // this device and the account both own a nickname
  show('form',`<div class="over"><div class="card"><h2>Two nicknames</h2><p style="margin:12px 0 18px">Your account already has a nickname, and so does this device. Pick the one to keep. The scores of both stay with it, and the other name becomes free.</p><div class="row"><button class="btn sun" data-a="k:account"><span data-raw>${esc(c.account)}</span></button><button class="btn sun" data-a="k:device"><span data-raw>${esc(c.device)}</span></button></div></div></div>`,{k:async w=>{try{await A.choose(w)}catch(e){toast(e.message)}profile(go,'account')}});
}
// ---------- rankings ----------
let rk={period:'day'};
const views=v=>tabs('v',[['world','World'],['league','League'],['friends','Friends']],v),viewActs=go=>({v:x=>{cur='';x==='league'?leagueUI(go):x==='friends'?friendsUI(go):ranks(go)}});
const COLS=['#c98a5a','#c3cbe0','#ffd24d','#7de8ff','#c79bff'];
async function leagueUI(go){
  sheet('ranks','Ranks',views('league')+`<div id="lg"><p class="hint">Loading the league</p></div>`,{...viewActs(go),nick:()=>askName(()=>leagueUI(go)),play:()=>{if(store.mode==='training')store.mode='endless';go.play()}},go);const box=$('#lg');let d;
  try{d=await X.league()}catch(e){if(box.isConnected)box.innerHTML='<p>The league shows up here when you are online.</p>';return}if(!box.isConnected)return;
  const n=d.rows.length,badge=`<div class="lgh" style="--lc:${COLS[d.tier]}"><i></i><div><h3>${LEAGUES[d.tier]} league</h3><p class="hint">Ends in ${left(d.ends)}</p></div></div>`;
  box.innerHTML=badge+(!store.acct?`<p>Choose a nickname to join. You start in Bronze.</p><div class="row" style="margin:14px 0"><button class="btn sun" data-a="nick">Choose a nickname</button></div>`:!n?`<p>Finish one run this week to join a group.</p><div class="row" style="margin:14px 0"><button class="btn sun" data-a="play">Play</button></div>`:
   `<p class="hint">${d.solo?`Your group is still small. Reach ${fmt(d.solo)} points to move up.`:d.up?d.up===1?'First place moves up.':`The top ${d.up} move up.`:'You are in the highest league.'}</p>${d.down?`<p class="hint">${d.down===1?'Last place moves down.':`The last ${d.down} move down.`}</p>`:''}<table><tr><th>Place</th><th>Player</th><th>Points</th></tr>${d.rows.map((x,i)=>`<tr class="${x.me?'you':''} ${i<d.up&&!d.solo?'goup':i>=n-d.down?'godn':''}"><td class="num">${i+1}</td><td class="nm"><span data-raw>${esc(x.name)}</span></td><td class="num">${fmt(x.pts)}</td></tr>`).join('')}</table>`)
   +`<h3>How it works</h3><p>Your ten best runs of the week count, in any mode. A better score gives more points: 10,000 gives 100 and 1,000,000 gives 1,000. Everyone who plays gets coins when the week ends, and a week off costs you nothing.</p><div class="lgr">${LEAGUES.map((l,i)=>`<div style="--lc:${COLS[i]}"><i></i><b>${l}</b><span class="num">${LEAGUE_PAY[i]} coins</span></div>`).join('')}</div>`;
}
let lgSeen=0;async function leagueNews(go){
  if(!store.acct||Date.now()-lgSeen<6e5)return;lgSeen=Date.now();let d;try{d=await X.league()}catch(e){lgSeen=0;return}const l=d.last;if(!l||store.lg['w'+l.week])return;if(cur!=='home'){lgSeen=0;return}
  const pay=leagueClaim(l);sfx('win');show('form',`<div class="over"><div class="card"><h2>${l.next>l.tier?'You moved up':'League results'}</h2><div class="lgh" style="--lc:${COLS[l.next]}"><i></i><div><h3>${LEAGUES[l.next]} league</h3><p>You finished ${ord(l.rank)} of ${l.n} in the ${LEAGUES[l.tier]} league.</p></div></div><p class="pb new" style="margin:14px 0"><span class="coin">+${pay}</span></p><button class="btn sun" data-a="ok">Continue</button></div></div>`,{ok:()=>go.home()});
}
const mName=o=>MODES.find(m=>m.id===o.mode).name+(['daily','event'].includes(o.mode)?'':', '+DIFFS.find(d=>d.id===o.diff).name);
async function friendsUI(go){
  const l=X.duelList();sheet('ranks','Ranks',views('friends')+(l.length?`<ul class="list" id="fr">${l.map(d=>`<li class="li" id="f${d.id}"><div><b>${mName(d)}</b><p>Loading scores</p></div><div class="row"><button class="btn" data-a="open:${d.id}">Open</button></div></li>`).join('')}</ul>`:'<p>Finish a run, then press Challenge a friend. Your friend gets the same run and tries to beat your score.</p>'),{...viewActs(go),open:id=>duelOpen(id,go)},go);
  for(const d of l){let t;try{const i=await X.duelInfo(d.id),me=i.runs.findIndex(r=>r.me);t=i.runs.length<2?'Nobody has answered yet.':me===0?`You lead ${i.runs.length} players.`:`${me<0?'Not played yet':`You are ${ord(me+1)} of ${i.runs.length}`}. Best: ${fmt(i.runs[0].score)}`}catch(e){t=e.message}const e=$('#f'+d.id+' p');if(!e)return;e.textContent=t}
}
const dRows=l=>`<table>${l.map((x,i)=>`<tr class="${x.me?'you':''}"><td class="num">${i+1}</td><td class="nm">${x.name?`<span data-raw>${esc(x.name)}</span>`:'<span>Guest</span>'}${x.me?' <small>You</small>':x.host?' <small>Sent the challenge</small>':''}</td><td class="num">${fmt(x.score)}</td></tr>`).join('')}</table>`;
const target=d=>{const o=d.runs.filter(r=>!r.me);return o.length?o[0].score:d.runs[0]?d.runs[0].score:0};
export async function duelOpen(id,go){
  show('form','<div class="over"><div class="card"><h2>Friend challenge</h2><p style="margin:14px 0">Loading the challenge</p></div></div>');let d;
  try{d=await X.duelInfo(id)}catch(e){show('form',`<div class="over"><div class="card"><h2>Friend challenge</h2><p style="margin:14px 0">${esc(e.message)}</p><button class="btn sun" data-a="skip">Menu</button></div></div>`,{skip:()=>go.home()});return}
  const h=d.runs.find(r=>r.host)||d.runs[0]||{name:'',score:0,me:0},mine=h.me;d.target=target(d);
  show('form',`<div class="over"><div class="card"><h2>${mine?'Your challenge':'You are challenged'}</h2><p style="margin:12px 0 2px">${mine?'Send the link to a friend. They get the same run.':h.name?`<b data-raw>${esc(h.name)}</b> <span>dares you to beat this score.</span>`:'A friend dares you to beat this score.'}</p><div class="big num">${fmt(h.score)}</div><p class="hint">${mName(d)}</p>${d.runs.length>1?dRows(d.runs):''}<div class="row" style="margin-top:18px">${mine?'<button class="btn sun" data-a="send">Send the link</button>':'<button class="play" data-a="go" style="flex:1">Play</button>'}<button class="btn" data-a="skip">${mine?'Menu':'Not now'}</button></div></div></div>`,{go:()=>go.duel(d),skip:()=>go.home(),send:()=>sendLink(id,h.score,()=>duelOpen(id,go))});
}
function sendLink(id,score,done){
  const url=X.duelLink(id),t=T(`Can you beat my ${fmt(score)} in ECHOSKIM? You get exactly the same run.`);
  show('form',`<div class="over"><div class="card"><h2>Challenge a friend</h2><p style="margin:12px 0">Whoever opens this link plays the same run and tries to beat your score.</p><input type="text" id="dl" readonly aria-label="Challenge link" value="${esc(url)}"><div class="row" style="margin-top:14px">${navigator.share?'<button class="btn sun" data-a="share">Send</button>':''}<button class="btn ${navigator.share?'':'sun'}" data-a="copy">Copy link</button><button class="btn" data-a="skip">Back</button></div></div></div>`,{skip:done,share:()=>navigator.share({title:'ECHOSKIM',text:t,url}).catch(e=>{if(e.name!=='AbortError')toast('Sharing is blocked in this browser')}),copy:async()=>{try{await navigator.clipboard.writeText(t+' '+url);toast('Copied')}catch(e){$('#dl').select();toast('Copy the text in the box')}}});
}
export function duelNote(d,o,go){
  const e=$('#rk2');if(!e)return;if(d.error){e.innerHTML=`<span>${esc(d.error)}</span>`;return}const me=d.runs.find(r=>r.me),rv=d.runs.filter(r=>!r.me)[0],b=ui.querySelector('.card h2');o.duel={...d,target:target(d)};
  const w=!rv||me.score>rv.score;if(w&&rv&&!o.won){o.won=1;store.stats.duelWins=(store.stats.duelWins||0)+1;refresh();save();sfx('record')}if(b)b.textContent=!rv?'Run over':w?'You win':me.score===rv.score?'A draw':'They win';e.className='';e.innerHTML=dRows(d.runs.slice(0,5));
}
async function ranks(go,mode=store.mode==='training'?'endless':store.mode,diff=store.diff,period=rk.period){
  rk.period=period;const fix=mode==='daily'||mode==='event',tk=rk.t={};
  sheet('ranks','Ranks',views('world')+tabs('m',MODES.filter(m=>m.id!=='training').map(m=>[m.id,m.name]),mode)+(fix?'':tabs('d',DIFFS.map(d=>[d.id,d.name]),diff))+tabs('p',[['day','Today'],['week','This week'],['all','All time']],period)+`<div id="rk"><p class="hint">Loading scores</p></div>
   <div class="row" style="margin-top:20px;align-items:center"><span style="flex:1">Nickname: <b ${store.nick?'data-raw':''}>${store.nick?esc(store.nick):'not set'}</b></span><button class="btn ${store.acct?'':'sun'}" data-a="nick">${store.nick?'Change':'Choose one to enter'}</button></div>`,
   {...viewActs(go),m:x=>ranks(go,x,diff,period),d:x=>ranks(go,mode,x,period),p:x=>ranks(go,mode,diff,x),nick:()=>askName(()=>ranks(go,mode,diff,period))},go);
  const box=$('#rk'),r=await top(mode,diff,period,today());if(!box.isConnected||rk.t!==tk)return;
  const row=(x,i,me)=>`<tr class="${me?'you':''}"><td class="num">${i}</td><td class="nm"><span data-raw>${esc(x.name)}</span>${TITLES[x.title]?`<small>${TITLES[x.title]}</small>`:''}</td><td class="num">${x.wave|0}</td><td class="num">${fmt(x.score)}</td></tr>`;
  const mine=r.global&&r.me&&r.me.rank>100?`<tr class="gapr"><td colspan="4">Your place</td></tr>${r.above.map((x,i)=>row(x,r.me.rank-r.above.length+i)).join('')}${row({name:store.nick,...r.me},fmt(r.me.rank),1)}`:'';
  box.innerHTML=`<p class="hint" style="margin:0 0 6px">${r.global?r.me?`You are number ${fmt(r.me.rank)} in the world.`:store.acct?'You have no score on this board yet.':'Choose a nickname to put your scores on this board.':'Offline. These are your best runs on this device.'}</p>`+(r.rows.length?`<table><tr><th>Place</th><th>Player</th><th>Wave</th><th>Score</th></tr>${r.rows.map((x,i)=>row(x,i+1,r.global?x.me:x.name===store.nick)).join('')}${mine}</table>`:`<p>No scores here yet. Play a run and take first place.</p>`);
}
export function askName(done,why=''){
  show('form',`<div class="over"><form class="card" id="nf"><h2>Pick a nickname</h2><p style="margin:12px 0">It is yours alone and appears next to your scores worldwide. Don't use your real name.</p><input type="text" id="nm" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nickname" value="${esc(store.nick)}"><p class="hint" id="ne" role="alert">${esc(why)}</p><div class="row" style="margin-top:8px"><button class="btn sun" type="submit">Save nickname</button><button class="btn" type="button" data-a="skip">Not now</button></div>${A.signedIn()?'':'<p class="hint"><button type="button" class="lnk" data-a="gin">Already have one? Sign in with Google</button></p>'}</form></div>`,{gin:()=>profile(G,'account'),skip:()=>{store.asked=(store.stats.runs||0)+4;save();done(false)}});
  const f=$('#nm');f.focus();$('#nf').onsubmit=async e=>{e.preventDefault();const r=checkName(f.value);if(!r.ok){$('#ne').textContent=r.why;return}const b=$('#nf [type=submit]');b.disabled=true;try{await setName(r.name);sfx('unlock');done(true)}catch(x){if($('#ne'))$('#ne').textContent=x.message;b.disabled=false}};
}
const switchLang=v=>{store.set.lang=v;save();location.reload()};
// ---------- settings ----------
const KN={up:'Up',down:'Down',left:'Left',right:'Right',dash:'Dash',focus:'Focus',pause:'Pause',restart:'Restart run'},kl=c=>c.replace(/^Key|^Digit/,'').replace('ShiftLeft','Left Shift').replace('ShiftRight','Right Shift').replace(/^Arrow/,'Arrow ');
function settings(go,backTo){
  const s=store.set,r=(k,n,h,a,b,st)=>`<label class="set"><span>${n}${h?`<small>${h}</small>`:''}</span><input type="range" data-s="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"></label>`,c=(k,n,h)=>`<label class="set"><span>${n}<small>${h}</small></span><input type="checkbox" data-s="${k}" ${s[k]?'checked':''}></label>`;
  sheet('settings','Settings',`<h3 style="margin-top:0">Language</h3><div class="row"><button class="chip" data-raw data-a="lang:en" aria-pressed="${lang()==='en'}">English</button><button class="chip" data-raw data-a="lang:tr" aria-pressed="${lang()==='tr'}">Türkçe</button></div><h3>Sound</h3>${c('mute','Mute everything','M on a keyboard does the same')}${r('music','Music','',0,1,.05)}${r('sfx','Game sounds','',0,1,.05)}${r('ui','Menu sounds','',0,1,.05)}
   <h3>Touch</h3><div class="set"><span>Steering<small>${s.drag?'The dot copies your finger movement':'Put a thumb anywhere and push. Hold to keep moving'}</small></span><div class="row two2"><button class="chip" data-a="steer:0" aria-pressed="${!s.drag}">Joystick</button><button class="chip" data-a="steer:1" aria-pressed="${s.drag}">Drag</button></div></div>
   ${s.drag?r('sens','Drag sensitivity','How far the dot moves for each finger movement',.8,2.4,.1):r('joy','Joystick size','',40,100,2)+r('jsens','Joystick sensitivity','Higher reaches full speed sooner',.6,2,.1)+r('dead','Dead zone','How far to push before the dot moves',.04,.35,.01)}${c('lefty','Left-handed layout','Puts the dash button on the left')}${c('haptics','Vibration','On phones that support it')}
   <h3>Mouse and gamepad</h3>${c('mouse','Mouse control','The dot follows your cursor. Left button dashes, right button focuses')}<p class="hint">Gamepads work as soon as you press a button: stick or D-pad to move, A to dash, left trigger to focus, Start to pause.</p>
   <h3>Keyboard</h3><div class="keys">${Object.keys(KN).map(k=>`<button data-a="key:${k}"><span>${KN[k]}</span><kbd>${esc(kl(s.keys[k]))}</kbd></button>`).join('')}</div><p class="hint">Arrow keys and X always work too.</p>
   <h3>Picture</h3>${r('shake','Screen shake','All the way left turns it off',0,1,.1)}${c('reduced','Reduced motion','Fewer particles, no trails, flashes or beat pulses')}${c('colorblind','Colorblind mode','Orange hazards and blue safe areas in every world')}
   <h3>Progress</h3><div class="row"><button class="btn" data-a="tut">Replay tutorial</button><button class="btn" data-a="wipe">Erase all progress</button></div>`,
   {back:backTo||(()=>go.home()),tut:()=>go.tutorial(),lang:switchLang,steer:v=>{s.drag=v==='1';save();settings(go,backTo)},wipe:()=>{const b=ui.querySelector('[data-a=wipe]');if(b.dataset.sure){reset();G.theme();toast('Progress erased. Your nickname is still yours.');go.home()}else{b.dataset.sure=1;b.textContent='Tap again to erase everything'}},
    key:k=>{const b=ui.querySelector(`[data-a="key:${k}"] kbd`);b.textContent='Press a key';captureKey(code=>{if(code!=='Escape'||k==='pause'){const o=Object.keys(s.keys).find(x=>s.keys[x]===code);if(o&&o!==k)s.keys[o]=s.keys[k];s.keys[k]=code;save()}settings(go,backTo)})}},go);
  ui.querySelectorAll('[data-s]').forEach(e=>e.oninput=()=>{const k=e.dataset.s;s[k]=e.type==='checkbox'?e.checked:+e.value;save();G.layout();if(['music','sfx','ui','mute'].includes(k)){initAudio();setVolume({music:s.music,sfx:s.sfx,ui:s.ui,mute:s.mute});if(k==='sfx')sfx('graze',1);if(k==='ui')sfx('ui')}});
}
// ---------- run screens ----------
export function upgrade(list,g,done){
  let used=false;const t0=performance.now(),pickIt=i=>{if(used||!list[i]||performance.now()-t0<260)return;used=true;hide();done(+i)}; // a short guard stops a held key or thumb from picking by accident
  show('upgrade',`<div class="over"><div class="pickwrap"><h2>Pick an upgrade</h2><div class="picks">${list.map((u,i)=>{const n=g.tagCount(u.tag),lv=g.up[u.id]||0;return`<button class="pick" style="--t:${TAGCOL[u.tag]}" data-a="p:${i}"><b>${u.name}</b><p>${u.desc}${lv?` (you have ${lv})`:''}</p><div class="tag"><div class="pips" aria-hidden="true">${[0,1,2].map(j=>`<i class="${j<n?'on':j===n?'next':''}"></i>`).join('')}</div><span>${g.sets.has(u.tag)?`${TAGS[u.tag]} set complete`:n===2?`Completes ${TAGS[u.tag]}: ${SETS[u.tag]}`:`${TAGS[u.tag]} set, ${n+1} of 3`}</span></div></button>`}).join('')}</div></div></div>`,{p:pickIt});
  upgrade.key=code=>{const i=['Digit1','Digit2','Digit3'].indexOf(code);if(i>=0)pickIt(i);const k={ArrowRight:1,ArrowDown:1,KeyD:1,KeyS:1,ArrowLeft:-1,ArrowUp:-1,KeyA:-1,KeyW:-1}[code];if(k)moveFocus(k)};
}
export function moveFocus(k){const l=[...ui.querySelectorAll('button:not([disabled]),input,a')].filter(b=>b.offsetParent);if(!l.length)return;const j=l.indexOf(document.activeElement);l[j<0?(cur==='home'?l.findIndex(b=>b.classList.contains('play')):0):(j+k+l.length)%l.length].focus()}
export function pause(g,go){show('pause',`<div class="over"><div class="card"><h2>Paused</h2><p style="margin:12px 0 20px">${g.mode==='training'?'Training':esc(g.world.name)+', wave '+g.wave}</p><div class="row"><button class="btn sun" data-a="r">Resume</button><button class="btn" data-a="n">Restart</button><button class="btn" data-a="s">Settings</button><button class="btn" data-a="q">Quit to menu</button></div>
  ${g.run.upgrades?`<h3 style="margin:26px 0 8px;font-size:20px">Your build</h3><p>${UPGRADES.filter(u=>g.up[u.id]).map(u=>`<span>${u.name+(g.up[u.id]>1?' x'+g.up[u.id]:'')}</span>`).join(', ')}</p>`:''}</div></div>`,{r:go.resume,n:go.restart,s:()=>settings(go,()=>pause(g,go)),q:go.home});ui.querySelector('.btn').focus({preventScroll:true})}
export function results(run,rec,o,go,tk){
  const n=nextUnlock(),L=rec.L1,up=L.level>rec.L0.level,title=run.win?({adventure:'You made it out',bossrush:'All five down',rush:'Time'}[o.mode]||'Run complete'):'Run over',se=season(),ci=chapterNow(),ch=ci<CHAPTERS.length?CHAPTERS[ci].steps.map(([t,k,g],j)=>({t,f:Math.min(1,(store.stats[k]||0)/g),d:stepDone(ci,j),h:Math.min(g,store.stats[k]||0),g})).filter(x=>!x.d).sort((a,b)=>b.f-a.f)[0]:null;
  const got=[...rec.ach.map(a=>'Award: '+a.name),...rec.fresh.map(x=>'Unlocked: '+x.c.name),...rec.sea.got.filter(x=>!rec.fresh.some(f=>f.c.name===x)).map(x=>'Season: '+x),...rec.story.map(x=>'Story: '+x),...(rec.evWin?['Event reward: '+rec.evWin]:[]),...(rec.m1>rec.m0?[`Mastery ${rec.m1}`]:[])];
  show('results',`<div class="over"><div class="card"><h2>${title}</h2><div class="big num" id="rs">${fmt(run.score)}</div><p class="pb ${rec.pb?'new':''}">${o.duel?'Friend challenge':rec.pb?(rec.old?`New best, up ${fmt(run.score-rec.old)}`:'First score on the board'):rec.old===run.score?'Level with your best':`${fmt(rec.old-run.score)} short of your best`}</p><div id="rk2" class="rankline" aria-live="polite">${o.mode==='training'?'':o.duel?'Comparing scores':'Checking your place in the world'}</div>
   <div class="trio"><div><b class="num">${run.wave}</b><span>Wave</span></div><div><b class="num">x${run.maxMult}</b><span>Best multiplier</span></div><div><b class="num">${run.grazes}</b><span>Grazes</span></div><div><b class="num">${run.challenges}</b><span>Challenges</span></div><div><b class="num">${dur(run.time)}</b><span>Survived</span></div></div>
   <div class="prog"><div class="t"><b>Level ${L.level}${up?', level up':''}</b><span class="num">${rec.dbl?'Doubled: ':''}+${fmt(rec.xp)} XP, <span class="coin">+${fmt(rec.coins)}</span></span></div><span class="bar" id="xb" style="--p:${up?0:rec.L0.into/rec.L0.need*100}%"><i></i></span>
    <div class="t"><span>Season tier ${se.tier}</span><span class="num">${se.tier>=TIERS?'Complete':TIER_XP-se.into+' XP to go'}</span></div>${bar(se.into/TIER_XP,'var(--echo)')}
    ${n?`<div class="t"><span>Next: ${n.c.name}</span><span class="num">${n.text}</span></div>${bar(n.f,'var(--ac)')}`:''}${ch?`<div class="t"><span>Story: ${ch.t}</span><span class="num">${fmt(ch.h)} / ${fmt(ch.g)}</span></div>${bar(ch.f,'var(--hot)')}`:''}</div>
   ${got.length?`<div class="got">${got.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
   <div class="row" style="margin-top:18px"><button class="play" data-a="again" style="flex:1">Go again</button></div><div class="row" style="margin-top:10px"><button class="btn" data-a="home" style="flex:1">Menu</button>${o.mode==='training'?'':o.duel?'<button class="btn" data-a="re" style="flex:1">Rematch</button>':`<button class="btn ${o.rematch?'sun':''}" data-a="duel" style="flex:1">${o.rematch?'Send the rematch':'Challenge a friend'}</button>`}</div></div></div>`,
   {again:go.restart,home:go.home,name:()=>askName(()=>go.home()),write:()=>writeMessage(()=>go.home()),re:()=>go.rematch(o),duel:async()=>{const b=ui.querySelector('[data-a=duel]'),again=()=>{results(run,{...rec},o,go,tk);const e=$('#rk2');if(e&&o.note)rankNote(o.note)};if(o.link){sendLink(o.link,run.score,again);return}b.disabled=true;try{o.link=await X.duelCreate(run,o,await tk);sendLink(o.link,run.score,again)}catch(e){b.disabled=false;sfx('denied');toast(e.message)}}});
  if(o.rematch&&!o.toldRe){o.toldRe=1;setTimeout(()=>toast('Send this run back to your friend'),700)}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$('#xb');b&&b.style.setProperty('--p',L.into/L.need*100+'%')}));
}
const ord=n=>lang()==='tr'?fmt(n)+'.':fmt(n)+(n%100>10&&n%100<14?'th':{1:'st',2:'nd',3:'rd'}[n%10]||'th');
export function rankNote(r,o){if(o)o.note=r;
  const e=$('#rk2');if(!e)return;if(r.champion){champ.at=0;store.stats.champion=1;refresh();save();sfx('record')}
  e.innerHTML=r.all?`<b>World rank</b><span>${ord(r.day)} today</span><span>${ord(r.week)} this week</span><span>${ord(r.all)} all time</span>${r.champion?'<button class="btn sun" data-a="write">You lead today. Write a message</button>':''}`:r.why==='name'?'<button class="btn" data-a="name">Choose a nickname to join the world rankings</button>':esc(r.why==='offline'?'You were offline when this run started, so it stays on this device.':r.why);
}
