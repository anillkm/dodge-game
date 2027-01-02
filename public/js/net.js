// The live connection to an online room, the shared clock, and the quiet line that says which friends are online.
import {line as lane} from './route.js';
import {Line} from './line.js';
import {store} from './store.js';
import {find} from './cosmetics.js';
import {call,pack} from './leaderboard.js';
import {guest} from './friends.js';
import {T} from './lang.js';
import {device} from './crowd.js';
import {pack as press} from './tape.js';
import {SIM} from './simver.js';
export const nameOf=p=>p.guest?T('Guest')+' '+p.name.replace(/^Guest /,''):p.name;
const now=()=>performance.now(),enc=o=>{let s='';for(const b of new TextEncoder().encode(JSON.stringify(o)))s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
// Every open page has a seat of its own. The seat is remembered on the device, so a reload or a closed tab finds it again.
const SEAT='echoskim.seat',rnd=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>(x%36).toString(36)).join('');let dev=rnd();
const keepSeat=on=>{try{on&&net.room?localStorage.setItem(SEAT,JSON.stringify({code:net.room.code,dev,at:Date.now()})):localStorage.removeItem(SEAT)}catch(e){}};
let bc=null;try{bc=new BroadcastChannel('echoskim-seat');bc.onmessage=e=>{if(e.data&&e.data.ask===dev&&want)bc.postMessage({have:dev});else if(e.data&&e.data.have&&recall.f)recall.f(e.data.have)}}catch(e){}
// The room this device was in, if its seat still waits and no other tab sits on it.
export async function recall(code){let s;try{s=JSON.parse(localStorage.getItem(SEAT))}catch(e){}if(!s||!/^[A-Z0-9]{6}$/.test(s.code||'')||!/^[a-z0-9]{8,24}$/.test(s.dev||'')||Date.now()-s.at>9e5||code&&code!==s.code)return null;
  let held=false;if(bc){recall.f=d=>{if(d===s.dev)held=true};bc.postMessage({ask:s.dev});await new Promise(r=>setTimeout(r,180));recall.f=null}if(held||want)return null;dev=s.dev;return s.code}
// A code as people really send it: a whole link, lower case, spaces, a Turkish keyboard.
export function codeOf(v){v=String(v||'');const l=v.match(/[?&]o=([A-Za-z0-9]{6})/);if(l)return l[1].toUpperCase();const c=v.replace(/[iıİI1]/g,'L').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');return c.length===6?c:''}
const look=()=>({skin:store.eq.skin,trail:store.eq.trail,color:find('color',store.eq.color).hex});
// l: the way that is open right now. Live where the network allows it, by plain requests where it does not.
let secret='',kth=0;const open=(path,l)=>{const me={...(store.acct?{auth:store.acct}:{guest:guest()}),dev,k:kth=Math.max(kth+1,Date.now()),look:look(),d:device(),...(secret&&path!=='/api/online/hub'?{pw:secret}:{})};if(l.poll)return new Line(l.way,path,me);const w=new WebSocket((l.way||location.origin).replace(/^http/,'ws')+path,['echoskim','a.'+enc(me)]);w.binaryType='arraybuffer';return w};
export const net={room:null,ms:0,on:{},live:null,poll:false}; // on: go, over, dead, room, bye, no, lost, back
let ws=null,want=null,tries=0,since=0,timer=0,beat=0,fails=0,rt=0;
const say=(k,...a)=>net.on[k]&&net.on[k](...a);
export const send=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
// ---- the clock: the quickest of the last answers is the most exact one ----
let samples=[],off=0,aim=null;
function pong(rtt,srv){samples.push({rtt,o:srv===undefined?null:srv+rtt/2-now()});if(samples.length>10)samples.shift();const r=samples.map(s=>s.rtt).sort((a,b)=>a-b);net.ms=Math.round(r[r.length>>1]);const l=samples.filter(s=>s.o!==null);if(l.length){aim=l.reduce((a,b)=>b.rtt<a.rtt?b:a).o;if(!off||Math.abs(aim-off)>400)off=aim}}
const ping=()=>{if(!ws||ws.readyState!==1)return;const b=new DataView(new ArrayBuffer(9));b.setUint8(0,3);b.setFloat64(1,now());ws.send(b.buffer)};
const burst=n=>{for(let i=0;i<n;i++)setTimeout(ping,i*180)};
const quick=()=>{if(ws&&ws.readyState===1){ws.askedAt=now();ws.send('ping')}}; // answered without waking the room
let last=0;const clock=(t=now())=>{const d=Math.max(0,Math.min(100,t-last));last=t;if(aim!==null)off+=Math.max(-d*.03,Math.min(d*.03,aim-off));return t+off};
// ---- one run ----
export function begin(m){
  const L=net.live={no:m.no,at:m.at,n:m.n,slots:m.slots,boss:m.hunt?m.hunt.boss:null,bond:!!m.bond,m:m.n-(m.hunt?1:0),others:{},dead:{},sure:{},sent:0,ups:0,chk:null,watching:null,sd:0,wave:0,px:-1,py:-1};
  for(const s of m.slots)if(s!==net.room.you){const p=net.room.pl.find(p=>p.slot===s);L.others[s]={slot:s,l:[],lag:18,p,name:p?nameOf(p):'',skin:p?p.look.skin:'spark',color:p?p.look.color:'#ffe14d',trail:p&&p.look.trail||'line',ups:{}}}
  return{tick:t=>(clock(t)-L.at)*.12,others:t=>shown(L,t),one:(s,t)=>L.others[s]?at(L,L.others[s],t):null,cast:k=>send({t:'cast',no:L.no,k}),bond:o=>send({...o,t:'bond',no:L.no})}}
const gapOf=L=>L.n<=4?12:24;
function at(L,o,t){const l=o.l;if(!l.length)return null;const T=t-o.lag;if(T<=l[0][0])return[l[0][1],l[0][2],0];
  for(let i=l.length-1;i>=0;i--)if(l[i][0]<=T){const a=l[i],b=l[i+1];if(!b)return[a[1],a[2],o.a||0];const s=Math.max(a[0],b[0]-gapOf(L)*1.7),f=Math.max(0,Math.min(1,(T-s)/(b[0]-s||1)));if(Math.hypot(b[1]-a[1],b[2]-a[2])>2)o.a=Math.atan2(b[2]-a[2],b[1]-a[1]);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,o.a||0]}return null}
// The way a player took, as the trails want it: 0 is now, 1 is 46 steps ago. Asked often within one picture, so the last answers are kept.
const wayOf=(L,o,t)=>{const m=new Map();return q=>{const k=Math.round(q*92);let v=m.get(k);if(v===undefined){const T=t-q*46,a=o.a;v=o.l.length&&T-o.lag>=o.l[0][0]?at(L,o,T):null;o.a=a;m.set(k,v)}return v}};
function shown(L,t){const r=[];for(const s in L.others){const o=L.others[s];if(L.dead[s])continue;const q=at(L,o,t);if(q)r.push({slot:+s,x:q[0],y:q[1],a:q[2],name:o.name,skin:o.skin,color:o.color,trail:o.trail,way:wayOf(L,o,t),watched:+s===L.watching})}return r}
export const crewOf=()=>{const L=net.live;return L?Object.values(L.others).filter(o=>o.slot!==L.boss).map(o=>({name:o.name,short:o.p&&o.p.guest?o.name.replace(/^\D+/,''):o.name,color:o.color,hp:o.hp,dead:!!L.dead[o.slot],ups:o.ups})):[]};
export const alive=()=>{const L=net.live;return L?L.slots.filter(s=>!L.dead[s]&&s!==L.boss).length:0};
export function follow(step=0){const L=net.live;if(!L)return null;const l=L.slots.filter(s=>!L.dead[s]&&L.others[s]&&s!==L.boss);if(!l.length){L.watching=null;return null}const i=l.indexOf(L.watching);if(i<0)L.watching=l[0];else if(step)L.watching=l[(i+step)%l.length];return L.others[L.watching]}
export const rival=()=>{const L=net.live;if(!L||L.n!==2||L.boss!==null||L.bond)return null;const l=Object.values(L.others),o=l[0];return l.length===1&&o.l.length?{hp:L.dead[o.slot]?0:o.hp,score:o.score}:null};
export const watch=t=>{const L=net.live,o=L&&L.watching!==null&&L.others[L.watching];return o?at(L,o,t):null};
// Called every frame: own place out, and the answers the room is waiting for.
export function frame(g){
  const L=net.live;if(!L||!ws||ws.readyState!==1)return;const t=now();if(t-beat>3000){beat=t;ping()}if(t-(ws.alive||t)>(ws.poll?9000:7000)){again();return}
  if(L.chk!==null&&g.tick>=L.chk&&!g.out){send({t:'at',no:L.no,tick:g.tick,run:pack(g.result(false))});L.chk=null}
  if(!g.out&&g.run.upgrades!==L.ups){L.ups=g.run.upgrades;send({t:'ups',no:L.no,u:g.up})}
  if(g.out||g.tick<1||g.behind>240)return;const p=g.me||g.player,x=Math.round(p.x*80),y=Math.round(p.y*80),d=Math.round(g.dmgOut*10),since=t-L.sent;
  if(since<gapOf(L)/.12-4)return;if(!L.bond&&since<2000&&x===L.px&&y===L.py&&g.hp===L.hp&&d===L.sd)return;L.sent=t;L.px=x;L.py=y;L.hp=g.hp;L.sd=d;
  const v=new DataView(new ArrayBuffer(16)),k=Math.min(16777215,g.tick);v.setUint8(0,1);v.setUint8(1,k>>16);v.setUint16(2,k&65535);v.setUint16(4,x);v.setUint16(6,y);v.setUint8(8,Math.max(0,Math.min(255,g.hp)));v.setUint32(9,Math.min(4294967295,Math.floor(g.score)));v.setUint8(13,Math.min(255,g.wave));v.setUint16(14,Math.min(65535,d));ws.send(v.buffer)}
export const out=(o)=>{const L=net.live;if(L){L.outMsg={t:'out',no:L.no,tick:o.tick,win:o.win,run:pack(o.run)};send(L.outMsg)}};
// The tape of the round that is over, in small parts, so that a slow line is never blocked. The room plays it again. Without a tape the round simply stays unconfirmed.
const PART=12000;async function proof(g,L){const r=g.rec;if(!r||r.full){send({t:'tape',no:L.no,n:0});return}if(!L.tape)L.tape=press(r.bytes()).catch(()=>'');const d=await L.tape,n=Math.ceil(d.length/PART);if(net.live===L||net.live&&net.live.no===L.no+1)for(let i=0;i<n;i++)send({t:'tape',no:L.no,i,n,v:SIM,d:d.slice(i*PART,i*PART+PART)})}
export const picked=no=>send({t:'picked',no});
// ---- messages ----
function bytes(b){
  const v=new DataView(b),k=v.getUint8(0);if(k===3){pong(now()-v.getFloat64(1),v.getFloat64(9));return}
  if(k!==2)return;const L=net.live,o=L&&L.others[v.getUint8(1)];if(!o)return;const t=v.getUint8(2)<<16|v.getUint16(3);if(o.l.length&&t<=o.l[o.l.length-1][0])return;
  o.l.push([t,v.getUint16(5)/80,v.getUint16(7)/80]);if(o.l.length>40)o.l.shift();o.hp=v.getUint8(9);o.score=v.getUint32(10);if(net.game&&net.game.mate)net.game.mate(t,v.getUint16(5),v.getUint16(7));
  const late=(now()+off-L.at)*.12-t+gapOf(L);o.lag+=(late-o.lag)*(late>o.lag?.5:.03)} // follow a worse line quickly, a better one slowly
function text(m){
  const L=net.live,g=net.game;
  switch(m.t){
    case'room':{const old=net.room;net.room=m;secret='';if(old&&m.phase==='play'&&L&&!L.done)for(const p of m.pl){const q=old.pl.find(q=>q.slot===p.slot);if(q&&q.on!==p.on&&p.slot!==m.you&&L.slots.includes(p.slot)&&!L.dead[p.slot])say('line',nameOf(p),p.on)}keepSeat(true);if(since||!old){tries=0;since=0;fails=0;if(document.hidden)send({t:'hide',v:true})}if(!old)burst(5),setTimeout(()=>send({t:'ms',v:net.ms}),1300);say('room',m,!old);break}
    case'go':if(L&&L.no===m.no){if(L.outMsg)send(L.outMsg);else if(m.out)say('late');else if(m.hunt&&g&&g.health){g.health(m.hunt.hp);for(const c of m.hunt.casts)g.cast(c)}else if(m.bond&&g&&g.cast){for(const c of m.bond.log)g.cast(c)}else if(g&&g.state==='ready')picked(g.offerNo);break}burst(7);say('go',m);break;
    case'hp':if(g&&L&&!g.ledger.some(e=>e.tick===m.tick)&&!(L.led||={})[m.tick]){L.led[m.tick]=1;g.wound(m)}break;
    case'cast':if(g&&g.cast)g.cast(m);break;
    case'bhp':if(g&&g.health)g.health(m.v);break;
    case'pick':if(g)g.go(m.no,m.tick);break;
    case'check':if(L)L.chk=m.tick;break;
    case'ups':if(L&&L.others[m.slot])L.others[m.slot].ups=m.u;break;
    case'dead':if(L){L.dead[m.slot]=m;say('dead',m)}break;
    case'over':if(L&&L.no===m.no){if(!L.done&&g||L.tape)proof(g,L);if(!L.done){L.done=1;say('over',m)}}break;
    case'sure':if(L&&L.no===m.no){L.sure[m.slot]=m.ok;say('sure',m)}break;
    case'lost':say('lost');break;
    case'no':say('no',m.e);break;
    case'say':say('say',m);break;
    case'bye':finish(m.why);break;
  }}
function finish(why){want=null;secret='';clearTimeout(rt);keepSeat(false);const w=ws;ws=null;clearInterval(timer);net.room=null;if(w)try{w.close(1000)}catch(e){}say('bye',why)}
let linking=0;
async function link(path,first){
  const my=++linking,l=await lane(fails>0||tries>2);if(my!==linking||!want||ws)return;let w;if(!l){net.room?again():missed(path,first);return}try{w=open(path,l)}catch(e){net.room?again():missed(path,first);return}net.poll=l.poll;ws=w;let got=false;w.alive=now();const slow=setTimeout(()=>{if(!got)try{w.close()}catch(e){}},l.poll?12000:6000);
  w.onmessage=e=>{if(w!==ws)return;got=true;w.alive=now();clearTimeout(slow);if(typeof e.data!=='string')bytes(e.data);else if(e.data==='pong')pong(now()-(w.askedAt||now()));else{let m;try{m=JSON.parse(e.data)}catch(x){return}text(m)}};
  w.onclose=async e=>{clearTimeout(slow);if(w!==ws)return;ws=null;if(!want)return;if(e.code===4001){finish('elsewhere');return}
    net.room?again():missed(path,first)}}
async function missed(path,first){
    // The first connection: three tries, then a reason somebody can act on.
    const s=await state(first);if(!want||ws)return;if(s.state==='on'&&s.why||['off','full','busy'].includes(s.state)){finish(s.state==='full'?'full-day':s.state!=='on'?s.state:s.why);return}
    if(++fails<3){say('retry',fails+1);rt=setTimeout(()=>want&&!ws&&link(path,first),fails*1000);return}finish(s.state==='offline'?'offline':'blocked')}
// The line dropped. The seat waits for 15 minutes, so keep trying quietly, and at once when the page is in front again.
function again(quickly){
  if(!want||!net.room)return;const o=ws;ws=null;if(o)try{o.close()}catch(e){}if(!since){since=now();say('back')}clearTimeout(rt);if(now()-since>9e5){finish('lost');return}
  const go=()=>want&&!ws&&net.room&&link('/api/online/join?c='+net.room.code);if(quickly){tries=0;go();return}
  rt=setTimeout(go,[100,700,1500,3000,5000][Math.min(4,tries)]);if(++tries===5)state(net.room.code).then(s=>{if(want&&!ws&&s.state==='full')finish('full-day')})}
function wake(){
  if(!want||!net.room||document.hidden)return;if(!ws){again(true);return}if(ws.readyState!==1)return;const w=ws,t=now();quick();setTimeout(()=>{if(w===ws&&w.alive<t)again(true)},2000)}
export const state=async code=>{try{return await call('/api/online/state'+(code?'?c='+encodeURIComponent(code):''),undefined,true)}catch(e){return{state:'offline'}}};
function enter(path,code,pw=''){leave(true);want=path;secret=pw;fails=0;tries=0;since=0;samples=[];off=0;aim=null;net.live=null;net.game=null;clearInterval(timer);timer=setInterval(()=>{if(net.room&&!document.hidden)keepSeat(true);if(net.room&&net.room.phase==='lobby'&&!document.hidden){if(ws&&now()-ws.alive>26000){again(true);return}quick();const p=net.room.pl.find(p=>p.slot===net.room.you);if(p&&Math.abs(p.ms-net.ms)>40)send({t:'ms',v:net.ms})}},10000);link(path,code)}
export const create=(kind,mode,diff,vis='private',pw='')=>enter(`/api/online/new?kind=${kind}&mode=${mode}&diff=${diff}&vis=${vis}`,undefined,pw);
export const join=(code,pw)=>enter('/api/online/join?c='+code,code,pw);
export function leave(quiet){const had=net.room;want=null;clearTimeout(rt);clearInterval(timer);keepSeat(false);if(!ws&&had)lane().then(l=>{if(!l)return;const w=open('/api/online/join?c='+had.code,l);w.onopen=()=>{w.send(JSON.stringify({t:'leave'}));setTimeout(()=>w.close(),300)}}).catch(()=>{});if(ws){send({t:'leave'});const w=ws;ws=null;setTimeout(()=>{try{w.close(1000)}catch(e){}},200)}net.room=net.live=net.game=null;if(!quiet)say('left')}
export const codeParam=()=>{const m=location.search.match(/[?&]o=([A-Za-z0-9]{6})(?:&|$)/);if(!m)return null;history.replaceState(null,'',location.pathname+location.search.replace(/([?&])o=\w{6}&?/,'$1').replace(/[?&]$/,''));return m[1].toUpperCase()};
export const friendParam=()=>{const m=location.search.match(/[?&]f=([^&]{1,120})(?:&|$)/);if(!m)return null;history.replaceState(null,'',location.pathname+location.search.replace(/([?&])f=[^&]*&?/,'$1').replace(/[?&]$/,''));try{return decodeURIComponent(m[1])}catch(e){return null}};
// ---- friends ----
export const pals={list:null,on:new Set(),want:false,hear:{}}; // hear: changed, ask, ans, note
export async function friends(what='list',o={}){const r=await call('/api/friends',{auth:store.acct,do:what,...o},true);pals.list=r;try{localStorage.setItem('echoskim.pals',r.friends.length?'1':'')}catch(e){}if(r.friends.length||r.asks.length||what!=='list')hub();return r}
let hw=null,hTry=0,hTimer=0;const hear=(k,...a)=>pals.hear[k]&&pals.hear[k](...a);
let hubbing=false;
export async function hub(){
  if(!store.acct||hw||document.hidden||hubbing)return;clearTimeout(hTimer);hubbing=true;let w,l=null;try{l=await lane();if(l&&store.acct&&!hw)w=open('/api/online/hub',l)}catch(e){}hubbing=false;if(!l){hTimer=setTimeout(hub,6e4);return}if(!w)return;hw=w;w.who=store.acct.id;
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}hTry=0;
    if(m.t==='who'){pals.on=new Set(m.on);hear('changed')}else if(m.t==='on'){m.v?pals.on.add(m.ref):pals.on.delete(m.ref);hear('changed')}else if(m.t==='friends'){friends().then(()=>hear('changed',m.ask)).catch(()=>{})}else if(m.t==='ask')hear('ask',m);else if(m.t==='ans')hear('ans',m);else if(m.t==='no')hear('note',m.e);else if(m.t==='sent')hear('note','Request sent')};
  w.onclose=()=>{if(hw===w)hw=null;pals.on=new Set();hear('changed');if(!document.hidden&&hTry<8)hTimer=setTimeout(hub,Math.min(3e5,4000*Math.pow(2,hTry++)))}}
export const invite=(ref,r)=>{if(r.vis==='locked')send({t:'let',ref});if(!hw||hw.readyState!==1){hear('note','Your friend just went offline.');return}hw.send(JSON.stringify({t:'ask',to:ref,code:r.code,kind:r.kind,mode:r.mode,diff:r.diff}))};
export const answer=(ref,v)=>{if(hw&&hw.readyState===1)hw.send(JSON.stringify({t:'ans',to:ref,v}))};
if(typeof document!=='undefined'){let t=0;addEventListener('online',()=>wake());addEventListener('pageshow',e=>{if(e.persisted)wake()});document.addEventListener('visibilitychange',()=>{send({t:'hide',v:document.hidden});if(document.hidden&&net.room)keepSeat(true);else wake();clearTimeout(t);if(document.hidden)t=setTimeout(()=>{if(hw){const w=hw;hw=null;w.close(1000)}},6e4);else{if(net.room)burst(4);let had='';try{had=localStorage.getItem('echoskim.pals')}catch(e){}if(had)hub()}})}
export const wakeHub=()=>{let had='';try{had=localStorage.getItem('echoskim.pals')}catch(e){}if(store.acct&&had)friends().then(()=>hear('changed')).catch(()=>{})};
export const dropHub=()=>{if(hw){const w=hw;hw=null;w.close(1000)}pals.list=null;pals.on=new Set()};
