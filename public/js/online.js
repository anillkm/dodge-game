// Screens for playing together: the online page, the room, friends, the request card and the results.
import {verdict} from './hunt.js';
import {store,save,levelOf} from './store.js';
import {ONLINE as MODES,DIFFS} from './content.js';
import {DRILLS} from './patterns.js';
import {T,fmt,lang} from './lang.js';
import {SITE} from './config.js';
import {plate,who} from './plate.js';
import {sfx} from './audio.js';
import * as N from './net.js';
import {net,pals} from './net.js';
import {crowd,look} from './crowd.js';import * as Sh from './share.js';import * as Say from './say.js';
let U=null,go=null,kit=null,held=false,later=null,quiet=false,last=null;const $=s=>document.querySelector(s),esc=s=>kit.esc(s),raw=s=>`<b>${who(s)}</b>`;
const WHY={gone:'This room no longer exists.',full:'This room is full.',seat:'You were away and your seat went to somebody else.',removed:'The owner removed you from this room.',shut:'You cannot join this room.',tries:'Too many wrong passwords. Wait ten minutes and try again.',elsewhere:'You opened this room in another window.',lost:'The connection to the room was lost.',blocked:'This network blocks live connections. Try mobile data or another Wi-Fi, and turn off any VPN or blocker.',code:'A room code has 6 characters.',off:'Online is closed right now.','full-day':'Online is full today. Everything else works as usual.',busy:'Too many tries. Wait a moment.',offline:'Could not reach the server. Check your connection and try again.',left:''};
const nameOf=N.nameOf,mode=id=>(MODES.find(m=>m.id===id)||MODES[1]).name,diff=id=>(DIFFS.find(d=>d.id===id)||DIFFS[1]).name;
export function setup(u,g,k){U=u;go=g;kit=k;
  net.on={...net.on,say:Say.hear,retry:n=>{const e=$('#wt');if(e)e.textContent=T(`Try ${n} of 3`)},room:(m,first)=>{if(first){hunt=null;look(false)}if(first&&quiet){quiet=false;if(U.screen()!=='home'){N.leave(true);return}U.toast('You are back in your room')}if(first||['lobby','wait'].includes(U.screen()))go.idle()&&lobby();if(first&&asking){for(const r of asking)N.invite(r,m);asking=null}},no:e=>{sfx('denied');U.toast(e)},
    bye:why=>{const q=quiet;quiet=false;if(hunt&&['full','gone','shut','removed','pw'].includes(why)){chase();return}hunt=null;if(q||!go.leaveRun())return;if(why==='pw'||why==='pwbad'){go.home();password(last.code,why==='pwbad'?'That is not the password.':'',last.listed);return}go.home();if(WHY[why])page(why)}};
  // Nothing on the screen is replaced while a finger is on it.
  addEventListener('pointerdown',()=>{held=true},true);for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{held=false;const f=later;later=null;f&&f()},80),true);
  crowd.change=()=>{const s=U.screen();if(s==='online')rooms();else if(!['newroom','friends','wait','opass'].includes(s))look(false);U.here()};
  pals.hear={changed:who=>{if(who)U.toast(T('{} wants to be your friend').replace('{}',who));if(U.screen()==='friends')calm(()=>U.screen()==='friends'&&friendsPage(true));else if(U.screen()==='lobby')lobby();else if(U.screen()==='online')calm(()=>U.screen()==='online'&&page.again&&page.again());dot()},ask:m=>{queue=queue.filter(x=>x.ref!==m.ref);queue.push({...m,at:Date.now()});next()},ans:m=>U.toast(T(m.v?'{} is coming':'{} cannot play right now').replace('{}',m.name)),note:t=>U.toast(t)}}
export const dot=()=>{const b=$('[data-a=online]');if(b)b.classList.toggle('dot',!!(pals.list&&pals.list.asks.length))};
let asking=null;const calm=f=>{if(held)later=f;else f()};
const shareRow=()=>`<div class="row">${Sh.canSend()?'<button class="btn sun" data-a="share">Send the link</button>':''}<button class="btn ${Sh.canSend()?'':'sun'}" data-a="copy">Copy link</button></div>`;
const shareActs=(url,text)=>({share:()=>Sh.send({text,url},U.toast),copy:async()=>{try{await navigator.clipboard.writeText(url);U.toast('Copied')}catch(e){const f=$('#ol');if(f){f.hidden=false;f.value=url;f.select()}U.toast('Copy the text in the box')}}});
// ---------- the online page ----------
const VIS=[['open','Open to all','In the list. Anybody can come in'],['locked','Locked','In the list with a lock. Only with the password'],['private','Private','Not in the list. Only with your code or link']],LOCK='<svg class="lock" viewBox="0 0 24 24" role="img" aria-label="Locked"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
let sift='',hunt=null,vis='open';
export function page(why=''){
  const n=pals.list?pals.list.friends.filter(f=>pals.on.has(f.ref)).length:0,ask=pals.list?pals.list.asks.length:0;look(true);
  kit.sheet('online','Online',`${why&&WHY[why]?`<div class="owhy" role="alert"><p>${WHY[why]}</p>${last&&!['removed','code','shut','tries'].includes(why)?'<button class="btn sun" data-a="retry">Try again</button>':''}</div>`:'<p class="onote" id="on" role="status">Everyone gets the same attacks at the same moment. The last one alive wins.</p>'}
    <div class="orow"><button class="play" data-a="quick">Quick join</button><p class="num" id="onn" data-raw role="status"></p></div>
    <div class="orow orh"><h3>Rooms</h3><select data-raw id="osift" aria-label="${T('Mode')}"><option value="">${T('All modes')}</option>${MODES.map(m=>`<option value="${m.id}" ${m.id===sift?'selected':''}>${T(m.name)}</option>`).join('')}</select></div><div id="orooms"></div>
    <h3>Play with friends</h3><div class="ways onl">
    <button class="way" data-a="new:boss"><b>Be the Boss</b><span>One of you is the boss, the others have to last 60 seconds</span></button><button class="way" data-a="new:duel"><b>Open a duel</b><span>One on one. Send the link or ask a friend</span></button><button class="way" data-a="new:group"><b>Open a group room</b><span>2 to 8 players in one room</span></button>
    <form class="way ojoin" id="oj"><b>Join with a code</b><div class="row"><input type="text"  id="oc" lang="en" maxlength="140" autocomplete="off" autocapitalize="characters" value="${why&&last&&last.code&&!last.listed?esc(last.code):''}" spellcheck="false" aria-label="Room code" placeholder="ABC234"><button class="btn sun" type="submit">Join</button></div></form>
    <button class="way ${ask?'dot2':''}" data-a="friends"><b>Friends</b><span>${ask?ask===1?'1 request is waiting for you':`${ask} requests are waiting for you`:n?n===1?'1 friend is online':`${n} friends are online`:'Add friends and ask them to play'}</span></button></div>
    <p class="hint">Rooms are free and need no account. Online scores do not count for the rankings.</p>`,{'new':k=>newPage(k),quick:()=>quick(),in:c=>{const r=(crowd.list||[]).find(r=>r.c===c);r&&r.l?password(c,'',true):enter(c,'',true)},retry:()=>last.code?enter(last.code):make(last.kind,last.ask,'private','',last.m),friends:()=>friendsPage(),back:()=>{look(false);go.home()}},go);
  $('#oj').onsubmit=e=>{e.preventDefault();const c=N.codeOf($('#oc').value);if(!c){sfx('denied');U.toast(WHY.code);return}enter(c)};$('#osift').onchange=e=>{sift=e.target.value;e.target.blur();rooms.was='';rooms()};rooms.was='';rooms();
  page.again=()=>{const typed=$('#oc');if(!typed||typed.value||document.activeElement===typed)return;page(why)};if(store.acct&&!pals.list)N.friends().then(()=>{if(U.screen()==='online')page.again();dot()}).catch(()=>{});
  if(!why)N.state().then(s=>{const e=$('#on');if(e&&s.state!=='on')e.textContent=WHY[s.state==='full'?'full-day':s.state]||''})}
// The open and locked rooms, as the server knows them right now. Only what changed is painted, and never under a finger.
const count=n=>n===1?T('1 person is playing online right now'):T('{} people are playing online right now').replace('{}',fmt(n));
function rooms(){
  const e=$('#onn'),b=$('#orooms');if(!e||!b)return;const t=crowd.on===null?'':crowd.on?count(crowd.on):T('Nobody is playing online right now');if(e.textContent!==t)e.textContent=t;
  const l=(crowd.list||[]).filter(r=>!sift||r.m===sift),h=!crowd.list?`<p class="hint">${crowd.n===null&&rooms.late?'The list of rooms is resting. Codes and links work as usual.':'Loading'}</p>`:!l.length?`<p class="hint">${sift?'No room with this mode right now. Open one, and others will see it here.':'No open room right now. Open one, and others will see it here.'}</p>`:`<ul class="list">${l.map(r=>`<li class="li orm" data-c="${esc(r.c)}"><div class="onm"><span class="onm2"><b>${plate(nameOf({name:r.n,guest:r.g}),r.ti)}</b><small data-raw>${esc([T(r.k==='duel'?'Duel':'Group'),T(mode(r.m)),['daily','event','rival','asboss'].includes(r.m)?'':T(diff(r.d)),T(r.ph==='play'?'Playing':'Waiting')].filter(Boolean).join(' · '))}</small></span></div><div class="row">${r.l?LOCK:''}<span class="num oms" data-raw>${r.p|0}/${r.cap|0}</span><button class="btn osm ${r.f?'':'sun'}" data-a="in:${esc(r.c)}" ${r.f?'disabled':''}>${r.f?'No seats':r.ph==='play'?'Watch':'Join'}</button></div></li>`).join('')}</ul>`;
  if(!crowd.list&&!rooms.late)setTimeout(()=>{rooms.late=1;rooms()},6000);if(h===rooms.was)return;calm(()=>{const b=$('#orooms');if(b){rooms.was=h;b.innerHTML=h}})}
// The fullest room that still waits for players and has no lock. If somebody was quicker, the next one. With none left you open one yourself, and others find you.
function quick(){hunt={not:new Set(),n:0};chase()}
function chase(){
  const l=(crowd.list||[]).filter(r=>!r.l&&!r.f&&(!sift||r.m===sift)&&!hunt.not.has(r.c)).sort((a,b)=>(b.ph==='lobby')-(a.ph==='lobby')||b.p-a.p),r=hunt.n++<5&&l[0];if(r){hunt.not.add(r.c);const h=hunt;enter(r.c,'',true);hunt=h;return}
  hunt=null;asking=null;quiet=false;last={kind:'group',ask:null};wait();N.create('group',sift||store.mode,store.diff,'open');U.toast('No open room was free, so you opened one. Others can see it now.')}
// ---------- a new room: who may come in? ----------
function newPage(what){
  const kind=what==='boss'?'group':what,mode=what==='boss'?'asboss':null;
  const draw=(pw='')=>{kit.sheet('newroom',mode?'Be the Boss':kind==='duel'?'New duel':'New group room',`<p class="onote">Who may come in?</p><div class="ways ovis" role="group">${VIS.map(([v,n,d])=>`<button class="way" data-a="vis:${v}" aria-pressed="${v===vis}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
    <form id="onew">${vis==='locked'?`<label class="opw"><span>Password</span><input type="text" id="opw" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(pw)}"><small>4 to 20 characters. Tell it only to the people you want in. We keep it only as a code that cannot be read back.</small></label><p class="hint" id="oe" role="alert"></p>`:''}<button class="play" type="submit" style="width:100%;margin-top:14px">Open the room</button></form><p class="hint">The room is shown under your nickname. You can change this later in the room.</p>`,
    {vis:v=>{vis=v;draw($('#opw')?$('#opw').value:'')},back:()=>page()},go);
    $('#onew').onsubmit=e=>{e.preventDefault();const pw=vis==='locked'?$('#opw').value.trim():'';if(vis==='locked'&&pw.length<4){sfx('denied');$('#oe').textContent=T('A password has 4 to 20 characters.');$('#opw').focus();return}make(kind,null,vis,pw,mode)}};draw()}
// The door of a locked room.
function password(code,err='',listed=false){
  U.form('opass',`<div class="over"><div class="card"><h2>Locked room</h2><form id="opf"><label class="opw"><span>Password</span><input type="text" id="opw" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"></label><p class="hint" id="oe" role="alert">${err}</p><div class="row"><button class="btn sun" type="submit">Join</button><button class="btn" type="button" data-a="skip">Back</button></div></form></div></div>`,{skip:()=>page()});
  const f=$('#opw');f.focus();$('#opf').onsubmit=e=>{e.preventDefault();const v=f.value.trim();if(v.length<4){sfx('denied');$('#oe').textContent=T('A password has 4 to 20 characters.');return}enter(code,v,listed)}}
const wait=()=>U.form('wait','<div class="over"><div class="card"><h2>Opening the room</h2><p style="margin:14px 0" id="wt" role="status">One moment</p><button class="btn" data-a="skip">Back</button></div></div>',{skip:()=>{N.leave();page()}});
export function make(kind,ask=null,v='private',pw='',m=null){asking=ask;quiet=false;hunt=null;last={kind,ask,m};wait();N.create(kind,m||store.mode,store.diff,v,pw)}
export function enter(code,pw='',listed=false){asking=null;quiet=false;hunt=null;last={code,listed};wait();N.join(code,pw)}
// After a reload: back to the seat that is still waiting, without a word if it is not.
export async function resume(code){const c=await N.recall(code);if(code)enter(code);else if(c&&U.screen()==='home'){last={code:c};quiet=true;N.join(c)}}
const quit=()=>{N.leave();page()};
// ---------- the room ----------
// The page is built once. After that only the parts that changed are replaced, so an open menu, a tap or the scroll position survives.
export function lobby(){
  const r=net.room;if(!r||!go.idle())return;if(held&&U.screen()==='lobby'){later=()=>U.screen()==='lobby'&&lobby();return}
  const me=r.pl.find(p=>p.slot===r.you)||{},host=me.host,on=r.pl.filter(p=>p.on),ready=on.filter(p=>p.ready||p.host).length,few=on.length<r.min,wait=on.some(p=>!p.ready&&!p.host),cap=s=>s[0].toUpperCase()+s.slice(1),url=SITE+'?o='+r.code;
  const free=pals.list?pals.list.friends.filter(f=>pals.on.has(f.ref)&&!r.pl.some(p=>p.name===f.name)):[],opts={kind:[['duel','Duel'],['group','Group']],mode:MODES.map(m=>[m.id,m.name]),diff:DIFFS.map(d=>[d.id,d.name]),drill:Object.keys(DRILLS).map(d=>[d,cap(d)]),vis:VIS,turn:[['order','In turn'],['free','Volunteers']]};
  const part={
   list:`<h3>${on.length} of ${r.cap} players</h3><ul class="list opl">${r.pl.map(p=>`<li class="li ${p.on?'':'away'}"><div class="onm"><i style="--c:${/^#[0-9a-f]{6}$/i.test(p.look.color)?p.look.color:'#ffe14d'}"></i><span class="onm2"><b>${plate(nameOf(p),p.title)}</b><small>${(p.on?p.host?'Owner':p.ready?'Ready':'Not ready':'Away')+(p.slot===r.you?' (you)':'')}</small></span></div><div class="row">${p.ms?`<span class="num oms" data-raw>${p.ms} ms</span>`:''}${host&&p.slot!==r.you?`<button class="btn osm" data-a="kick:${p.slot}">Remove</button>`:p.on&&(p.ready||p.host)?'<span class="ook" aria-hidden="true"></span>':''}</div></li>`).join('')}</ul>`,
   pals:free.length&&r.pl.length<r.cap?`<h3>Friends online</h3><ul class="list">${free.map(f=>`<li class="li"><b>${plate(f.name,f.title)}</b><button class="btn osm" data-a="ask:${f.ref}">Invite</button></li>`).join('')}</ul>`:'',
   what:`<h3>${host?'What you play':'What you will play'}</h3>`,
   blurb:r.mode==='training'?'One minute of practice. The best score wins.':r.mode==='rush'?'One minute. The best score wins.':MODES.find(m=>m.id===r.mode).blurb,
   turn:r.mode!=='asboss'?'':`<p class="hint" role="status">${r.pl.some(p=>p.slot===r.next)?`<span>Next boss:</span> ${raw(nameOf(r.pl.find(p=>p.slot===r.next)))}`:''}</p>${r.turn==='free'?`<button class="btn ${me.vol?'sun':''}" data-a="vol" aria-pressed="${!!me.vol}">${me.vol?'You volunteered to be the boss':'I want to be the boss'}</button>`:''}`,
   bar:Say.strip()+(host?`<div class="barrow">${Say.button()}<button class="play" data-a="start" ${few?'disabled':''}>Start</button></div><p class="hint" role="status">${few?'Waiting for a second player.':wait?`${ready} of ${on.length} are ready`:'Everyone is ready'}</p>`:`<div class="barrow">${Say.button()}<button class="play" data-a="ready">${me.ready?'Not ready':'Ready'}</button></div><p class="hint" role="status">${me.ready?'The owner starts the game.':'Press Ready when you want to play.'}</p>`)};
  const now=()=>{const q=net.room||r;return{q,me:q.pl.find(p=>p.slot===q.you)||{}}};
  if(U.screen()!=='lobby'||lobby.code!==r.code||!$('#lb')){
    lobby.code=r.code;lobby.was={};
    kit.sheet('lobby',r.kind==='duel'?'Duel':'Group',`<div id="lb"><div class="ocode"><span>Room code</span><b class="sel num" data-raw>${r.code}</b></div>${shareRow()}<input type="text" id="ol" readonly hidden aria-label="Room link" style="margin-top:10px"><p class="hint" style="margin-top:8px">You can switch to another app to send it. Your seat waits for you.</p>
     <div data-p="list"></div><div data-p="turn"></div><div data-p="pals"></div><div data-p="what"></div><div class="oset">${Object.keys(opts).map(k=>`<select data-raw data-k="${k}" aria-label="${T({kind:'Room',mode:'Mode',diff:'Difficulty',drill:'Hazard',vis:'Who may come in',turn:'Who is the boss'}[k])}">${opts[k].map(([i,n])=>`<option value="${i}">${T(n)}</option>`).join('')}</select>`).join('')}</div><p class="hint" data-p="blurb"></p><div class="obar" data-p="bar"></div></div>`,
     {back:quit,vol:()=>N.send({t:'vol',v:!now().me.vol}),ready:()=>N.send({t:'ready',v:!now().me.ready}),start:()=>N.send({t:'start',...go.extra()}),kick:s=>N.send({t:'kick',slot:+s}),ask:ref=>N.invite(ref,now().q),...shareActs(url,T('Play ECHOSKIM with me. The same attacks for both of us, the last one alive wins.')+' '+T('Room code')+': '+r.code)},go);
    for(const s of document.querySelectorAll('.oset select'))s.onchange=()=>{const v=s.value;s.blur();if(s.dataset.k==='vis'){if(v==='locked')lockRoom();else N.send({t:'vis',v});return}if(s.dataset.k==='kind'&&v==='duel'&&now().q.pl.length>2){U.toast('A duel has room for two.');lobby();return}N.send({t:'set',[s.dataset.k]:v})}}
  for(const k in part)if(lobby.was[k]!==part[k]){lobby.was[k]=part[k];$(`[data-p=${k}]`).innerHTML=part[k];if(k==='bar')Say.paint()}
  const h=$('.sheet h2'),t=r.kind==='duel'?'Duel':'Group';if(h&&lobby.t!==t){lobby.t=t;h.textContent=t}
  for(const s of document.querySelectorAll('.oset select')){const k=s.dataset.k;s.hidden=k==='drill'&&r.mode!=='training'||k==='turn'&&r.mode!=='asboss'||k==='diff'&&r.mode==='asboss';if(s.disabled===!!host)s.disabled=!host;if(document.activeElement!==s&&s.value!==(r[k]||'order'))s.value=r[k]||'order'}}
// The owner locks a room that is already open.
function lockRoom(){
  U.form('opass',`<div class="over"><div class="card"><h2>Lock the room</h2><form id="opf"><label class="opw"><span>Password</span><input type="text" id="opw" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"><small>4 to 20 characters. Whoever is in the room stays.</small></label><p class="hint" id="oe" role="alert"></p><div class="row"><button class="btn sun" type="submit">Lock</button><button class="btn" type="button" data-a="skip">Back</button></div></form></div></div>`,{skip:()=>lobby()});
  const f=$('#opw');f.focus();$('#opf').onsubmit=e=>{e.preventDefault();const v=f.value.trim();if(v.length<4){sfx('denied');$('#oe').textContent=T('A password has 4 to 20 characters.');return}N.send({t:'vis',v:'locked',pw:v});lobby.code='';net.room?lobby():page()}}
// ---------- friends ----------
let tab='';
export async function friendsPage(quiet){
  if(!store.acct){U.askName(()=>store.acct?friendsPage():page(),T('Friends need a nickname, so they can find you.'));return}
  const draw=()=>{const l=pals.list,typed=quiet&&$('#fn')?$('#fn').value:'',foc=document.activeElement&&document.activeElement.id==='fn';
    const row=(f,b,sub='')=>`<li class="li"><div class="onm"><span class="onm2"><b>${plate(f.name,f.title)}</b>${sub}</span></div><div class="row">${b}</div></li>`,on=f=>pals.on.has(f.ref),fr=l?l.friends.slice().sort((a,b)=>on(b)-on(a)):[];
    kit.sheet('friends','Friends',`<form id="ff"><div class="row" style="flex-wrap:nowrap"><input type="text" id="fn" maxlength="14" autocomplete="off" spellcheck="false" aria-label="Your friend's nickname" placeholder="Your friend's nickname" value="${esc(typed)}"><button class="btn sun" type="submit">Add</button></div></form><p class="hint" id="fe" role="alert"></p>
     <p style="margin:6px 0 10px"><span>Or send your friend link. Your nickname:</span> ${raw(store.nick)}</p>${shareRow()}<input type="text" id="ol" readonly hidden aria-label="Friend link" style="margin-top:10px">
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
  const e=document.createElement('div');e.id='ask';e.setAttribute('role','alertdialog');e.innerHTML=`<p>${raw(m.name)} <span>${m.kind==='duel'?'wants a duel':'invites you to a group game'}</span><small>${mode(m.mode)}${m.mode==='asboss'?'':`, ${diff(m.diff)}`}</small></p><div class="row"><button class="btn sun">Accept</button><button class="btn">Decline</button></div><i></i>`;document.body.append(e);sfx('ui');showing=e;
  const shut=v=>{clearTimeout(t);e.remove();showing=null;if(v!==null)N.answer(m.ref,v);if(v)enter(m.code);else next()},t=setTimeout(()=>shut(null),3e4),[a,b]=e.querySelectorAll('button');a.onclick=()=>shut(true);b.onclick=()=>shut(false)}
export const hideAsk=()=>{if(showing){showing.style.display='none'}};export const showAsk=()=>{if(showing)showing.style.display='';else next()};
// ---------- the end ----------
// The room plays every round again. A result it could not confirm gets a small mark, and nothing else happens to that player.
const NOT='<small class="onot">Not confirmed</small>',unsure=x=>!x.left&&!x.boss&&((net.live||{sure:{}}).sure[x.slot]??x.ok)===0;
export function sure(m){const e=!m.ok&&U.screen()==='netres'&&$(`.ores tr[data-s="${m.slot|0}"] .nm`);if(e&&!e.querySelector('.onot'))e.insertAdjacentHTML('beforeend',NOT)}
export function results(rows,rec,mine,won){
  const me=rows.find(x=>x.slot===mine)||{rank:0},top=rows.filter(x=>x.rank===1),L=rec&&rec.L1,duel=rows.length===2;
  const hunt=!!won,title=hunt?verdict(won,rows):!me.rank?'The round is over':me.rank===1?top.length>1?'A draw':duel?'You win':'You are first':duel?'They win':null;
  U.form('netres',`<div class="over"><div class="card"><h2 ${title?'':'data-raw'}>${title||`${T('Place')} ${me.rank}`}</h2><table class="ores">${hunt?`<caption>${!me.rank?'':me.won?'You win':'You lose'}</caption>`:''}<tr><th>Place</th><th>Player</th><th>Survived</th><th>${hunt?'Damage':'Score'}</th></tr>${rows.map(x=>`<tr data-s="${x.slot}" class="${x.slot===mine?'you':''}"><td class="num">${x.rank}</td><td class="nm">${plate(nameOf(x),x.title)}${x.left?'<small>Left the game</small>':x.boss?'<small>The boss</small>':x.win?'<small>Finished</small>':''}${unsure(x)?NOT:''}</td><td class="num" data-raw>${T(kit.dur(x.time))}</td><td class="num" ${x.boss?'':'data-raw'}>${!hunt?fmt(x.score):x.boss?`${fmt(x.hp)} left`:fmt(x.dmg)}</td></tr>`).join('')}</table>
   ${rec?`<p class="pb" style="margin:12px 0 0"><span class="coin num">+${rec.coins}</span> <span class="num">+${fmt(rec.xp)} XP</span></p>`:''}${L&&rec.L0&&L.level>rec.L0.level?`<p class="pb new">Level ${L.level}</p>`:''}<div class="sline"><p class="hint">Online scores do not count for the rankings.</p>${net.room?Say.strip():''}</div>
   <div class="barrow" style="margin-top:8px">${net.room?Say.button():''}<button class="play" data-a="again">Play again</button></div><div class="row" style="margin-top:10px"><button class="btn" data-a="room" style="flex:1">Back to room</button><button class="btn" data-a="menu" style="flex:1">Menu</button></div></div></div>`,
   {again:()=>{if(!net.room){page();return}N.send({t:'ready',v:true});lobby()},room:()=>net.room?lobby():page(),menu:()=>{N.leave();go.home()}});Say.paint()}
export function menu(back,leave){U.form('netmenu',`<div class="over"><div class="card"><h2>Leave the game?</h2><p style="margin:12px 0 20px">An online game cannot be paused. It goes on while you read this.</p><div class="row"><button class="btn sun" data-a="r">Keep playing</button><button class="btn" data-a="q">Leave</button></div></div></div>`,{r:back,q:leave});const b=document.querySelector('#ui .btn');b&&b.focus({preventScroll:true})}
