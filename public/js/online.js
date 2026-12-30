// Screens for playing together: the online page, the room, friends, the request card and the results.
import {store,save,levelOf} from './store.js';
import {MODES,DIFFS} from './content.js';
import {DRILLS} from './patterns.js';
import {T,fmt,lang} from './lang.js';
import {SITE} from './config.js';
import {sfx} from './audio.js';
import * as N from './net.js';
import {net,pals} from './net.js';
let U=null,go=null,kit=null;const $=s=>document.querySelector(s),esc=s=>kit.esc(s),raw=s=>`<b data-raw>${esc(s)}</b>`;
const WHY={gone:'This room no longer exists.',full:'This room is full.',playing:'This room is already playing. Try again when the round ends.',removed:'The owner removed you from this room.',elsewhere:'You opened this room in another window.',lost:'The connection was lost.',off:'Online is closed right now.','full-day':'Online is full today. Everything else works as usual.',busy:'Too many tries. Wait a moment.',offline:'Could not reach the server. Check your connection and try again.',left:''};
const nameOf=N.nameOf,mode=id=>(MODES.find(m=>m.id===id)||MODES[1]).name,diff=id=>(DIFFS.find(d=>d.id===id)||DIFFS[1]).name;
export function setup(u,g,k){U=u;go=g;kit=k;
  net.on={...net.on,room:(m,first)=>{if(first||['lobby','wait'].includes(U.screen()))go.idle()&&(first||U.screen()!=='netres')&&lobby();if(first&&asking){for(const r of asking)N.invite(r,m);asking=null}},no:e=>{sfx('denied');U.toast(e)},
    bye:why=>{if(!go.leaveRun())return;go.home();if(WHY[why]){page(why)}}};
  pals.hear={changed:who=>{if(who)U.toast(T('{} wants to be your friend').replace('{}',who));if(U.screen()==='friends')friendsPage(true);else if(U.screen()==='lobby')lobby();else if(U.screen()==='online')page.again&&page.again();dot()},ask:m=>{queue=queue.filter(x=>x.ref!==m.ref);queue.push({...m,at:Date.now()});next()},ans:m=>U.toast(T(m.v?'{} is coming':'{} cannot play right now').replace('{}',m.name)),note:t=>U.toast(t)}}
export const dot=()=>{const b=$('[data-a=online]');if(b)b.classList.toggle('dot',!!(pals.list&&pals.list.asks.length))};
let asking=null;
const shareRow=()=>`<div class="row">${navigator.share?'<button class="btn sun" data-a="share">Send the link</button>':''}<button class="btn ${navigator.share?'':'sun'}" data-a="copy">Copy link</button></div>`;
const shareActs=(url,text)=>({share:()=>navigator.share({title:'ECHOSKIM',text,url}).catch(e=>{if(e.name!=='AbortError')U.toast('Sharing is blocked in this browser')}),copy:async()=>{try{await navigator.clipboard.writeText(url);U.toast('Copied')}catch(e){const f=$('#ol');if(f){f.hidden=false;f.value=url;f.select()}U.toast('Copy the text in the box')}}});
// ---------- the online page ----------
export function page(why=''){
  const n=pals.list?pals.list.friends.filter(f=>pals.on.has(f.ref)).length:0,ask=pals.list?pals.list.asks.length:0;
  kit.sheet('online','Online',`<p class="onote" id="on" role="status">${why&&WHY[why]?WHY[why]:'Everyone gets the same attacks at the same moment. The last one alive wins.'}</p><div class="ways onl">
    <button class="way" data-a="new:duel"><b>Duel</b><span>One on one. Send the link or ask a friend</span></button><button class="way" data-a="new:group"><b>Group</b><span>3 to 8 players in one room</span></button>
    <form class="way ojoin" id="oj"><b>Join with a code</b><div class="row"><input type="text" id="oc" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Room code" placeholder="ABC234"><button class="btn sun" type="submit">Join</button></div></form>
    <button class="way ${ask?'dot2':''}" data-a="friends"><b>Friends</b><span>${ask?ask===1?'1 request is waiting for you':`${ask} requests are waiting for you`:n?n===1?'1 friend is online':`${n} friends are online`:'Add friends and ask them to play'}</span></button></div>
    <p class="hint">Rooms are free and need no account. Online scores do not count for the rankings.</p>`,{'new':k=>make(k),friends:()=>friendsPage(),back:()=>go.home()},go);
  $('#oj').onsubmit=e=>{e.preventDefault();const c=$('#oc').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==6){U.toast('A room code has 6 characters.');return}enter(c)};
  page.again=()=>{const typed=$('#oc');if(!typed||typed.value||document.activeElement===typed)return;page(why)};if(store.acct&&!pals.list)N.friends().then(()=>{if(U.screen()==='online')page.again();dot()}).catch(()=>{});
  if(!why)N.state().then(s=>{const e=$('#on');if(e&&s.state!=='on')e.textContent=WHY[s.state==='full'?'full-day':s.state]||''})}
const wait=()=>U.form('wait','<div class="over"><div class="card"><h2>Opening the room</h2><p style="margin:14px 0">One moment</p><button class="btn" data-a="skip">Back</button></div></div>',{skip:()=>{N.leave();page()}});
export function make(kind,ask=null){asking=ask;wait();N.create(kind,store.mode,store.diff)}
export function enter(code){asking=null;wait();N.join(code)}
const quit=()=>{N.leave();page()};
// ---------- the room ----------
export function lobby(){
  const r=net.room;if(!r||!go.idle())return;const me=r.pl.find(p=>p.slot===r.you)||{},host=me.host,on=r.pl.filter(p=>p.on),ready=on.filter(p=>p.ready||p.host).length,few=on.length<r.min,wait=on.some(p=>!p.ready&&!p.host),url=SITE+'?o='+r.code,here=new Set();
  const opt=(k,l,v)=>`<select data-raw data-k="${k}" aria-label="${T({kind:'Room',mode:'Mode',diff:'Difficulty',drill:'Hazard'}[k])}" ${host?'':'disabled'}>${l.map(([i,n])=>`<option value="${i}" ${i===v?'selected':''}>${T(n)}</option>`).join('')}</select>`,cap=s=>s[0].toUpperCase()+s.slice(1);
  const free=pals.list?pals.list.friends.filter(f=>pals.on.has(f.ref)&&!r.pl.some(p=>p.name===f.name)):[];
  kit.sheet('lobby',r.kind==='duel'?'Duel':'Group',`<div class="ocode"><span>Room code</span><b class="sel num" data-raw>${r.code}</b></div>${shareRow()}<input type="text" id="ol" readonly hidden aria-label="Room link" style="margin-top:10px">
   <h3>${on.length} of ${r.cap} players</h3><ul class="list opl">${r.pl.map(p=>`<li class="li ${p.on?'':'away'}"><div class="onm"><i style="--c:${/^#[0-9a-f]{6}$/i.test(p.look.color)?p.look.color:'#ffe14d'}"></i><span class="onm2"><b data-raw>${esc(nameOf(p))}</b><small>${p.on?p.host?'Owner':p.ready?'Ready':'Not ready':'Reconnecting'}${p.slot===r.you?' (you)':''}</small></span></div><div class="row">${p.ms?`<span class="num oms">${p.ms} ms</span>`:''}${host&&p.slot!==r.you?`<button class="btn osm" data-a="kick:${p.slot}">Remove</button>`:p.on&&(p.ready||p.host)?'<span class="ook" aria-hidden="true"></span>':''}</div></li>`).join('')}</ul>
   ${free.length&&on.length<r.cap?`<h3>Friends online</h3><ul class="list">${free.map(f=>`<li class="li"><b data-raw>${esc(f.name)}</b><button class="btn osm" data-a="ask:${f.ref}">Invite</button></li>`).join('')}</ul>`:''}
   <h3>${host?'What you play':'What you will play'}</h3><div class="oset">${opt('kind',[['duel','Duel'],['group','Group']],r.kind)}${opt('mode',MODES.map(m=>[m.id,m.name]),r.mode)}${opt('diff',DIFFS.map(d=>[d.id,d.name]),r.diff)}${r.mode==='training'?opt('drill',Object.keys(DRILLS).map(d=>[d,cap(d)]),r.drill):''}</div><p class="hint">${r.mode==='training'?'One minute of practice. The best score wins.':r.mode==='rush'?'One minute. The best score wins.':MODES.find(m=>m.id===r.mode).blurb}</p>
   <div class="obar">${host?`<button class="play" data-a="start" ${few||wait?'disabled':''}>Start</button><p class="hint" role="status">${few?r.kind==='group'?'A group game needs at least 3 players.':'Waiting for a second player.':wait?`${ready} of ${on.length} are ready`:'Everyone is ready'}</p>`:`<button class="play" data-a="ready">${me.ready?'Not ready':'Ready'}</button><p class="hint" role="status">${me.ready?'The owner starts the game.':'Press Ready when you want to play.'}</p>`}</div>`,
   {back:quit,ready:()=>N.send({t:'ready',v:!me.ready}),start:()=>N.send({t:'start',...go.extra()}),kick:s=>N.send({t:'kick',slot:+s}),ask:ref=>N.invite(ref,r),...shareActs(url,T('Play ECHOSKIM with me. The same attacks for both of us, the last one alive wins.'))},go);
  for(const s of document.querySelectorAll('.oset select'))s.onchange=()=>{const v=s.value;if(s.dataset.k==='kind'&&v==='duel'&&r.pl.length>2){U.toast('A duel has room for two.');lobby();return}N.send({t:'set',[s.dataset.k]:v})}}
// ---------- friends ----------
let tab='';
export async function friendsPage(quiet){
  if(!store.acct){U.askName(()=>store.acct?friendsPage():page(),T('Friends need a nickname, so they can find you.'));return}
  const draw=()=>{const l=pals.list,typed=quiet&&$('#fn')?$('#fn').value:'',foc=document.activeElement&&document.activeElement.id==='fn';
    const row=(f,b,sub='')=>`<li class="li"><div class="onm"><span class="onm2"><b data-raw>${esc(f.name)}</b>${sub}</span></div><div class="row">${b}</div></li>`,on=f=>pals.on.has(f.ref),fr=l?l.friends.slice().sort((a,b)=>on(b)-on(a)):[];
    kit.sheet('friends','Friends',`<form id="ff"><div class="row" style="flex-wrap:nowrap"><input type="text" id="fn" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Your friend's nickname" placeholder="Your friend's nickname" value="${esc(typed)}"><button class="btn sun" type="submit">Add</button></div></form><p class="hint" id="fe" role="alert"></p>
     <p style="margin:6px 0 10px"><span>Or send your friend link. Your nickname:</span> <b data-raw>${esc(store.nick)}</b></p>${shareRow()}<input type="text" id="ol" readonly hidden aria-label="Friend link" style="margin-top:10px">
     ${!l?'<p class="hint">Loading</p>':`${l.asks.length?`<h3>Requests</h3><ul class="list">${l.asks.map(f=>row(f,`<button class="btn sun osm" data-a="yes:${f.ref}">Accept</button><button class="btn osm" data-a="no:${f.ref}">Decline</button><button class="btn osm" data-a="block:${f.ref}">Block</button>`)).join('')}</ul>`:''}
     <h3>Your friends</h3>${fr.length?`<ul class="list">${fr.map(f=>row(f,tab===f.ref?`<button class="btn osm" data-a="remove:${f.ref}">Remove</button><button class="btn osm" data-a="block:${f.ref}">Block</button><button class="btn osm" data-a="more:">Back</button>`:`${on(f)?`<button class="btn sun osm" data-a="play:duel:${f.ref}">Duel</button><button class="btn osm" data-a="play:group:${f.ref}">Group</button>`:''}<button class="btn osm" data-a="more:${f.ref}" aria-label="More">...</button>`,`<small class="${on(f)?'isn':''}">${on(f)?'Online':'Offline'}</small>`)).join('')}</ul>`:'<p class="hint">Nobody here yet. Add a friend by nickname or send your link.</p>'}
     ${l.sent.length?`<h3>Waiting for an answer</h3><ul class="list">${l.sent.map(f=>row(f,`<button class="btn osm" data-a="remove:${f.ref}">Take back</button>`)).join('')}</ul>`:''}${l.blocked.length?`<h3>Blocked</h3><ul class="list">${l.blocked.map(f=>row(f,`<button class="btn osm" data-a="unblock:${f.ref}">Unblock</button>`)).join('')}</ul>`:''}`}`,
     {back:()=>page(),more:r=>{tab=r||'';draw()},play:(k,r)=>make(k,[r]),...Object.fromEntries(['yes','no','remove','block','unblock'].map(k=>[k,r=>doIt(k,{ref:r})])),...shareActs(SITE+'?f='+encodeURIComponent(store.nick),T('Add me as a friend in ECHOSKIM.'))},go);
    if(foc){const f=$('#fn');f.focus();f.setSelectionRange(f.value.length,f.value.length)}
    $('#ff').onsubmit=e=>{e.preventDefault();const n=$('#fn').value.trim();if(n)doIt('add',{name:n},()=>U.toast(pals.list.friends.length>before?'You are friends now':'Request sent'));const before=pals.list?pals.list.friends.length:0}};
  const doIt=async(k,o,then)=>{try{await N.friends(k,o);tab='';if(U.screen()!=='friends')return;quiet=false;draw();then&&then()}catch(e){sfx('denied');const f=$('#fe');if(f)f.textContent=e.message;else U.toast(e.message)}};
  draw();if(quiet)return;try{await N.friends();if(U.screen()==='friends'){quiet=true;draw()}}catch(e){const f=$('#fe');if(f)f.textContent=e.message}}
export function friendOpen(name){
  const ask=()=>U.form('form',`<div class="over"><div class="card"><h2>Add a friend</h2><p style="margin:12px 0 18px"><span>Send a friend request to</span> ${raw(name)}</p><div class="row"><button class="btn sun" data-a="ok">Send request</button><button class="btn" data-a="skip">Not now</button></div></div></div>`,{skip:()=>go.home(),ok:async()=>{try{await N.friends('add',{name});U.toast('Request sent')}catch(e){U.toast(e.message)}friendsPage()}});
  store.acct?ask():U.askName(()=>store.acct?ask():go.home(),T('Friends need a nickname, so they can find you.'))}
// ---------- a friend asks you to play. Never during a run: the card waits until it is over ----------
let queue=[],showing=null;
export function next(){
  if(showing||!go||!go.idle())return;queue=queue.filter(m=>Date.now()-m.at<3e5);const m=queue.shift();if(!m)return;if(net.room&&net.room.code===m.code){next();return}
  const e=document.createElement('div');e.id='ask';e.setAttribute('role','alertdialog');e.innerHTML=`<p>${raw(m.name)} <span>${m.kind==='duel'?'wants a duel':'invites you to a group game'}</span><small>${mode(m.mode)}, ${diff(m.diff)}</small></p><div class="row"><button class="btn sun">Accept</button><button class="btn">Decline</button></div><i></i>`;document.body.append(e);sfx('ui');showing=e;
  const shut=v=>{clearTimeout(t);e.remove();showing=null;if(v!==null)N.answer(m.ref,v);if(v)enter(m.code);else next()},t=setTimeout(()=>shut(null),3e4),[a,b]=e.querySelectorAll('button');a.onclick=()=>shut(true);b.onclick=()=>shut(false)}
export const hideAsk=()=>{if(showing){showing.style.display='none'}};export const showAsk=()=>{if(showing)showing.style.display='';else next()};
// ---------- the end ----------
export function results(rows,rec,mine){
  const me=rows.find(x=>x.slot===mine)||rows[0],top=rows.filter(x=>x.rank===1),L=rec&&rec.L1,duel=rows.length===2;
  const title=me.rank===1?top.length>1?'A draw':duel?'You win':'You are first':duel?'They win':null;
  U.form('netres',`<div class="over"><div class="card"><h2 ${title?'':'data-raw'}>${title||`${T('Place')} ${me.rank}`}</h2><table class="ores"><tr><th>Place</th><th>Player</th><th>Survived</th><th>Score</th></tr>${rows.map(x=>`<tr class="${x.slot===mine?'you':''}"><td class="num">${x.rank}</td><td class="nm"><span data-raw>${esc(nameOf(x))}</span>${x.left?'<small>Left the game</small>':x.win?'<small>Finished</small>':''}</td><td class="num" data-raw>${kit.dur(x.time)}</td><td class="num">${fmt(x.score)}</td></tr>`).join('')}</table>
   ${rec?`<p class="pb" style="margin:12px 0 0"><span class="coin num">+${rec.coins}</span> <span class="num">+${fmt(rec.xp)} XP</span></p>`:''}${L&&rec.L0&&L.level>rec.L0.level?`<p class="pb new">Level ${L.level}</p>`:''}<p class="hint">Online scores do not count for the rankings.</p>
   <div class="row" style="margin-top:14px"><button class="play" data-a="again" style="flex:1">Play again</button></div><div class="row" style="margin-top:10px"><button class="btn" data-a="room" style="flex:1">Back to room</button><button class="btn" data-a="menu" style="flex:1">Menu</button></div></div></div>`,
   {again:()=>{if(!net.room){page();return}N.send({t:'ready',v:true});lobby()},room:()=>net.room?lobby():page(),menu:()=>{N.leave();go.home()}})}
export function menu(back,leave){U.form('netmenu',`<div class="over"><div class="card"><h2>Leave the game?</h2><p style="margin:12px 0 20px">An online game cannot be paused. It goes on while you read this.</p><div class="row"><button class="btn sun" data-a="r">Keep playing</button><button class="btn" data-a="q">Leave</button></div></div></div>`,{r:back,q:leave});const b=document.querySelector('#ui .btn');b&&b.focus({preventScroll:true})}
