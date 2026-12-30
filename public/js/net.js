// The live connection to an online room, the shared clock, and the quiet line that says which friends are online.
import {API_BASE} from './config.js';
import {store} from './store.js';
import {find} from './cosmetics.js';
import {call,pack} from './leaderboard.js';
import {guest} from './friends.js';
import {T} from './lang.js';
export const nameOf=p=>p.guest?T('Guest')+' '+p.name.replace(/\D/g,''):p.name;
const now=()=>performance.now(),enc=o=>{let s='';for(const b of new TextEncoder().encode(JSON.stringify(o)))s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const look=()=>({skin:store.eq.skin,color:find('color',store.eq.color).hex});
const open=path=>{const w=new WebSocket((API_BASE||location.origin).replace(/^http/,'ws')+path,['echoskim','a.'+enc({...(store.acct?{auth:store.acct}:{guest:guest()}),look:look()})]);w.binaryType='arraybuffer';return w};
export const net={room:null,ms:0,on:{},live:null}; // on: go, over, dead, room, bye, no, lost, back
let ws=null,want=null,tries=0,since=0,timer=0,beat=0;
const say=(k,...a)=>net.on[k]&&net.on[k](...a);
export const send=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
// ---- the clock: the quickest of the last answers is the most exact one ----
let samples=[],off=0,aim=null;
function pong(rtt,srv){samples.push({rtt,o:srv===undefined?null:srv+rtt/2-now()});if(samples.length>10)samples.shift();const r=samples.map(s=>s.rtt).sort((a,b)=>a-b);net.ms=Math.round(r[r.length>>1]);const l=samples.filter(s=>s.o!==null);if(l.length){aim=l.reduce((a,b)=>b.rtt<a.rtt?b:a).o;if(!off||Math.abs(aim-off)>400)off=aim}}
const ping=()=>{if(!ws||ws.readyState!==1)return;const b=new DataView(new ArrayBuffer(9));b.setUint8(0,3);b.setFloat64(1,now());ws.send(b.buffer)};
const burst=n=>{for(let i=0;i<n;i++)setTimeout(ping,i*180)};
const quick=()=>{if(ws&&ws.readyState===1){ws.askedAt=now();ws.send('ping')}}; // answered without waking the room
let last=0;const clock=()=>{const t=now(),d=Math.min(100,t-last);last=t;if(aim!==null)off+=Math.max(-d*.03,Math.min(d*.03,aim-off));return t+off};
// ---- one run ----
export function begin(m){
  const L=net.live={no:m.no,at:m.at,n:m.n,slots:m.slots,others:{},dead:{},sent:0,chk:null,watching:null,sd:0,wave:0,px:-1,py:-1};
  for(const s of m.slots)if(s!==net.room.you){const p=net.room.pl.find(p=>p.slot===s);L.others[s]={slot:s,l:[],lag:18,p,name:p?nameOf(p):'',skin:p?p.look.skin:'spark',color:p?p.look.color:'#ffe14d'}}
  return{tick:()=>(clock()-L.at)*.12,others:t=>shown(L,t)}}
const gapOf=L=>L.n<=4?12:24;
function at(L,o,t){const l=o.l;if(!l.length)return null;const T=t-o.lag;if(T<=l[0][0])return[l[0][1],l[0][2],0];
  for(let i=l.length-1;i>=0;i--)if(l[i][0]<=T){const a=l[i],b=l[i+1];if(!b)return[a[1],a[2],o.a||0];const s=Math.max(a[0],b[0]-gapOf(L)*1.7),f=Math.max(0,Math.min(1,(T-s)/(b[0]-s||1)));if(Math.hypot(b[1]-a[1],b[2]-a[2])>2)o.a=Math.atan2(b[2]-a[2],b[1]-a[1]);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,o.a||0]}return null}
function shown(L,t){const r=[];for(const s in L.others){const o=L.others[s];if(L.dead[s])continue;const q=at(L,o,t);if(q)r.push({x:q[0],y:q[1],a:q[2],name:o.name,skin:o.skin,color:o.color,watched:+s===L.watching})}return r}
export const alive=()=>{const L=net.live;return L?L.slots.filter(s=>!L.dead[s]).length:0};
export function follow(step=0){const L=net.live;if(!L)return null;const l=L.slots.filter(s=>!L.dead[s]&&L.others[s]);if(!l.length){L.watching=null;return null}const i=l.indexOf(L.watching);if(i<0)L.watching=l[0];else if(step)L.watching=l[(i+step)%l.length];return L.others[L.watching]}
export const rival=()=>{const L=net.live;if(!L||L.n!==2)return null;const o=Object.values(L.others)[0];return o&&o.l.length?{hp:L.dead[o.slot]?0:o.hp,score:o.score}:null};
export const watch=t=>{const L=net.live,o=L&&L.watching!==null&&L.others[L.watching];return o?at(L,o,t):null};
// Called every frame: own place out, and the answers the room is waiting for.
export function frame(g){
  const L=net.live;if(!L||!ws||ws.readyState!==1)return;const t=now();if(t-beat>3000){beat=t;ping()}
  if(L.chk!==null&&g.tick>=L.chk&&!g.out){send({t:'at',no:L.no,tick:g.tick,run:pack(g.result(false))});L.chk=null}
  if(g.out||g.tick<1)return;const p=g.player,x=Math.round(p.x*80),y=Math.round(p.y*80),d=Math.round(g.dmgOut*10),since=t-L.sent;
  if(since<gapOf(L)/.12-4)return;if(since<2000&&x===L.px&&y===L.py&&g.hp===L.hp&&d===L.sd)return;L.sent=t;L.px=x;L.py=y;L.hp=g.hp;L.sd=d;
  const v=new DataView(new ArrayBuffer(16)),k=Math.min(16777215,g.tick);v.setUint8(0,1);v.setUint8(1,k>>16);v.setUint16(2,k&65535);v.setUint16(4,x);v.setUint16(6,y);v.setUint8(8,Math.max(0,Math.min(255,g.hp)));v.setUint32(9,Math.min(4294967295,Math.floor(g.score)));v.setUint8(13,Math.min(255,g.wave));v.setUint16(14,Math.min(65535,d));ws.send(v.buffer)}
export const out=(o)=>{const L=net.live;if(L){L.outMsg={t:'out',no:L.no,tick:o.tick,win:o.win,run:pack(o.run)};send(L.outMsg)}};
export const picked=no=>send({t:'picked',no});
// ---- messages ----
function bytes(b){
  const v=new DataView(b),k=v.getUint8(0);if(k===3){pong(now()-v.getFloat64(1),v.getFloat64(9));return}
  if(k!==2)return;const L=net.live,o=L&&L.others[v.getUint8(1)];if(!o)return;const t=v.getUint8(2)<<16|v.getUint16(3);if(o.l.length&&t<=o.l[o.l.length-1][0])return;
  o.l.push([t,v.getUint16(5)/80,v.getUint16(7)/80]);if(o.l.length>40)o.l.shift();o.hp=v.getUint8(9);o.score=v.getUint32(10);
  const late=(now()+off-L.at)*.12-t+gapOf(L);o.lag+=(late-o.lag)*(late>o.lag?.5:.03)} // follow a worse line quickly, a better one slowly
function text(m){
  const L=net.live,g=net.game;
  switch(m.t){
    case'room':{const old=net.room;net.room=m;tries=0;since=0;if(!old)burst(5),setTimeout(()=>send({t:'ms',v:net.ms}),1300);say('room',m,!old);break}
    case'go':if(L&&L.no===m.no){if(L.outMsg)send(L.outMsg);else if(g&&g.state==='ready')picked(g.offerNo);break}burst(7);say('go',m);break;
    case'hp':if(g&&L&&!g.ledger.some(e=>e.tick===m.tick)&&!(L.led||={})[m.tick]){L.led[m.tick]=1;g.ledger.push(m)}break;
    case'pick':if(g)g.go(m.no,m.tick);break;
    case'check':if(L)L.chk=m.tick;break;
    case'dead':if(L){L.dead[m.slot]=m;say('dead',m)}break;
    case'over':if(!L||L.no===m.no)say('over',m);break;
    case'lost':say('lost');break;
    case'no':say('no',m.e);break;
    case'bye':finish(m.why);break;
  }}
function finish(why){want=null;const w=ws;ws=null;clearInterval(timer);net.room=null;if(w)try{w.close(1000)}catch(e){}say('bye',why)}
function link(path,first){
  let w;try{w=open(path)}catch(e){finish('lost');return}ws=w;let got=false;const slow=setTimeout(()=>{if(!got)try{w.close()}catch(e){}},9000);
  w.onmessage=e=>{if(w!==ws)return;got=true;clearTimeout(slow);if(typeof e.data!=='string')bytes(e.data);else if(e.data==='pong')pong(now()-(w.askedAt||now()));else{let m;try{m=JSON.parse(e.data)}catch(x){return}text(m)}};
  w.onclose=async e=>{clearTimeout(slow);if(w!==ws)return;ws=null;if(!want)return;if(e.code===4001){finish('elsewhere');return}
    if(!net.room){const s=await state(first);finish(s.state==='full'?'full-day':s.state!=='on'?s.state:s.why||'lost');return}
    if(!since)since=now();if(now()-since>11000){const s=await state();finish(s.state==='full'?'full-day':'lost');return}say('back',false);setTimeout(()=>want&&!ws&&link('/api/online/join?c='+net.room.code),tries++?900:150)}}
export const state=async code=>{try{return await call('/api/online/state'+(code?'?c='+encodeURIComponent(code):''),undefined,true)}catch(e){return{state:'offline'}}};
function enter(path,code){leave(true);want=path;tries=0;since=0;samples=[];off=0;aim=null;net.live=null;net.game=null;clearInterval(timer);timer=setInterval(()=>{if(net.room&&net.room.phase==='lobby'){quick();const p=net.room.pl.find(p=>p.slot===net.room.you);if(p&&Math.abs(p.ms-net.ms)>40)send({t:'ms',v:net.ms})}},10000);link(path,code)}
export const create=(kind,mode,diff)=>enter(`/api/online/new?kind=${kind}&mode=${mode}&diff=${diff}`);
export const join=code=>enter('/api/online/join?c='+code,code);
export function leave(quiet){want=null;clearInterval(timer);if(ws){send({t:'leave'});const w=ws;ws=null;setTimeout(()=>{try{w.close(1000)}catch(e){}},200)}net.room=net.live=net.game=null;if(!quiet)say('left')}
export const codeParam=()=>{const m=location.search.match(/[?&]o=([A-Za-z0-9]{6})(?:&|$)/);if(!m)return null;history.replaceState(null,'',location.pathname+location.search.replace(/([?&])o=\w{6}&?/,'$1').replace(/[?&]$/,''));return m[1].toUpperCase()};
export const friendParam=()=>{const m=location.search.match(/[?&]f=([^&]{1,120})(?:&|$)/);if(!m)return null;history.replaceState(null,'',location.pathname+location.search.replace(/([?&])f=[^&]*&?/,'$1').replace(/[?&]$/,''));try{return decodeURIComponent(m[1])}catch(e){return null}};
// ---- friends ----
export const pals={list:null,on:new Set(),want:false,hear:{}}; // hear: changed, ask, ans, note
export async function friends(what='list',o={}){const r=await call('/api/friends',{auth:store.acct,do:what,...o},true);pals.list=r;try{localStorage.setItem('echoskim.pals',r.friends.length?'1':'')}catch(e){}if(r.friends.length||r.asks.length||what!=='list')hub();return r}
let hw=null,hTry=0,hTimer=0;const hear=(k,...a)=>pals.hear[k]&&pals.hear[k](...a);
export function hub(){
  if(!store.acct||hw||document.hidden)return;clearTimeout(hTimer);let w;try{w=open('/api/online/hub')}catch(e){return}hw=w;w.who=store.acct.id;
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}hTry=0;
    if(m.t==='who'){pals.on=new Set(m.on);hear('changed')}else if(m.t==='on'){m.v?pals.on.add(m.ref):pals.on.delete(m.ref);hear('changed')}else if(m.t==='friends'){friends().then(()=>hear('changed',m.ask)).catch(()=>{})}else if(m.t==='ask')hear('ask',m);else if(m.t==='ans')hear('ans',m);else if(m.t==='no')hear('note',m.e);else if(m.t==='sent')hear('note','Request sent')};
  w.onclose=()=>{if(hw===w)hw=null;pals.on=new Set();hear('changed');if(!document.hidden&&hTry<8)hTimer=setTimeout(hub,Math.min(3e5,4000*Math.pow(2,hTry++)))}}
export const invite=(ref,r)=>{if(!hw||hw.readyState!==1){hear('note','Your friend just went offline.');return}hw.send(JSON.stringify({t:'ask',to:ref,code:r.code,kind:r.kind,mode:r.mode,diff:r.diff}))};
export const answer=(ref,v)=>{if(hw&&hw.readyState===1)hw.send(JSON.stringify({t:'ans',to:ref,v}))};
if(typeof document!=='undefined'){let t=0;document.addEventListener('visibilitychange',()=>{send({t:'hide',v:document.hidden});clearTimeout(t);if(document.hidden)t=setTimeout(()=>{if(hw){const w=hw;hw=null;w.close(1000)}},6e4);else{if(net.room)burst(4);let had='';try{had=localStorage.getItem('echoskim.pals')}catch(e){}if(had)hub()}})}
export const wakeHub=()=>{let had='';try{had=localStorage.getItem('echoskim.pals')}catch(e){}if(store.acct&&had)friends().then(()=>hear('changed')).catch(()=>{})};
export const dropHub=()=>{if(hw){const w=hw;hw=null;w.close(1000)}pals.list=null;pals.on=new Set()};
