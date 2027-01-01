// The room plays every round again from the tapes of the players. Honest rounds must always be confirmed, whatever the line and the device are like. Cheated ones never.
// Usage: node tests/proof.mjs [honest rounds, 240] [only: honest|cheats] [only this cheat]
import assert from 'node:assert/strict';import {Worker,isMainThread,parentPort} from 'node:worker_threads';import {cpus} from 'node:os';
import {RoomCore} from '../worker/online.js';import {NetGame} from '../public/js/netgame.js';import {BossGame} from '../public/js/bossgame.js';import {NetTape,pack as press,unpack} from '../public/js/tape.js';import {DIFFS} from '../public/js/content.js';import {botInput} from '../public/js/bot.js';import {pack} from '../public/js/leaderboard.js';import {makeRng} from '../public/js/rng.js';import {SIM} from '../public/js/simver.js';import {person,ruler} from './hunt.sim.mjs';
const P=JSON.parse,S=JSON.stringify;
// One round. lag: milliseconds one way. loss: how many messages in 100 have to be sent again, and hold up everything behind them. cheat: {who, ...} what player `who` does, see below.
export async function match({mode,n,diff='standard',seed,lag=0,loss=0,cheat={},away}){
  const r=makeRng(seed);let now=1.8e12+seed*1e6,wake=null,secret=[];const real=crypto.getRandomValues;crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=Math.floor(r()*4294967296);return a};
  try{
  const wire=[],last={},send=(key,f)=>{let at=now+lag*(.8+r()*.4);while(loss&&r()*100<loss)at+=200+r()*400;at=last[key]=Math.max(at,last[key]||0);wire.push({at,f,k:wire.n=(wire.n||0)+1})}; // in order, as a real line is
  const cl=[],io={now:()=>now,send:(id,d)=>{const c=cl[+id];if(c&&!c.off)send('d'+id,()=>c.hear(d))},cut(){},save(){},wake:t=>wake=t},R=new RoomCore(io);let busy=0;
  for(let i=0;i<n;i++){const c=cl[i]={i,hz:[60,144,30,75,120,90,50,240][Math.floor(r()*8)],skew:(r()-.5)*lag*.9,skill:mode==='asboss'?r():r()*.5,bot:null,ways:{},over:null,sure:{},x:cheat.who===i?cheat:{}};c.up=f=>{if(!c.off)send('u'+i,f);else if(c.held)c.held.push(f)};c.say=o=>c.up(()=>R.text(''+i,S(o)));
    c.hear=d=>{if(typeof d!=='string'){if(d[0]===2){const v=new DataView(d.buffer);(c.ways[d[1]]||=[]).push([v.getUint8(2)<<16|v.getUint16(3),v.getUint16(5)/80,v.getUint16(7)/80])}return}const m=P(d),g=c.g;
      if(m.t==='go'&&g){if(g.state==='ready')c.say({t:'picked',no:g.offerNo});if(c.outs)c.say(c.outs)}else if(m.t==='go'){c.m=m;const king=!!m.hunt&&m.hunt.boss===i,see=(s,t)=>{const l=c.ways[s]||[],T=t-18-lag*.15;for(let j=l.length-1;j>=0;j--)if(l[j][0]<=T){const a=l[j],b=l[j+1];if(!b)return[a[1],a[2],0];const f=(T-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,0]}return l.length?[l[0][1],l[0][2],0]:null};
        c.king=king;c.bot=king?ruler(makeRng(seed+i),.9):mode==='asboss'?person(makeRng(seed+i),c.skill):null;c.tick=()=>{const t=(now+c.skew-m.at)*.12;return c.x.slow&&t>0?t*c.x.slow:t};
        c.g=new(m.hunt?BossGame:NetGame)({mode:m.mode,kind:m.kind,diff:DIFFS.find(d=>d.id===m.diff),world:0,drill:m.drill,drillK:1.2,seed:m.seed^(c.x.seed||0),mods:m.mods,doom:m.lot&&m.lot.doom,grace:m.lot&&m.lot.grace,headless:true,settings:{},rec:king?null:new NetTape(),...(m.hunt?{hunt:{...m.hunt,role:king?'boss':'run'}}:{}),
          net:{tick:c.tick,cast:k=>c.say({t:'cast',no:m.no,k}),one:(s,t)=>c.x.corner?[150,150,0]:see(s,t),others:t=>m.slots.filter(s=>s!==i&&!(c.dead||{})[s]).map(s=>{const p=see(s,t);return p&&{slot:s,x:p[0],y:p[1]}}).filter(Boolean)},
          hooks:{out:o=>{const run=pack(o.run);if(c.x.score)run.score+=c.x.score;if(c.x.time)run.time=Math.round((run.time+c.x.time)*10)/10;c.say(c.outs={t:'out',no:m.no,tick:o.tick+(c.x.late||0),win:o.win||!!c.x.win,run,...(c.x.last?{last:1}:{})})},ready:x=>c.say({t:'picked',no:x.offerNo})}})}
      else if(m.t==='hp'){if(g&&!(c.led||={})[m.tick]){c.led[m.tick]=1;g.wound(m)}}else if(m.t==='pick')g&&g.go(m.no,m.tick);else if(m.t==='check')c.chk=m.tick;else if(m.t==='dead')(c.dead||={})[m.slot]=1;else if(m.t==='cast'){if(!c.x.deaf)g&&g.cast(m)}else if(m.t==='bhp')g&&g.health(m.v);else if(m.t==='sure')c.sure[m.slot]=m.ok;
      else if(m.t==='lost'){if(cheat.who!==i)throw new Error(mode+' threw out an honest player');g.lose()}
      else if(m.t==='over'&&!c.over){c.over=m;if(c.king||c.x.old)return;busy++;const b=g.rec.bytes();(async()=>{let d=await press(c.x.tape?c.x.tape(b,cl):b);const k=Math.ceil(d.length/12000);c.size=d.length;for(let j=0;j<k;j++)c.say({t:'tape',no:m.no,i:j,n:k,v:SIM,d:d.slice(j*12000,j*12000+12000)});busy--})()}};
    assert.equal(R.join({id:''+i,acc:'a'+i,name:'P'+i,look:{}},i?null:{code:'ABC234',kind:n===2?'duel':'group',mode,diff}),null)}
  const run=()=>{for(;;){let m=null;for(const x of wire)if(x.at<=now&&(!m||x.at<m.at||x.at===m.at&&x.k<m.k))m=x;if(!m)break;wire.splice(wire.indexOf(m),1);m.f()}if(wake&&now>=wake){wake=null;R.alarm()}};
  for(let i=1;i<n;i++)R.text(''+i,S({t:'ready',v:1}));R.text('0',S({t:'start',rule:'slowmo',boss:n%4}));assert.equal(R.s.phase,'play');const M=R.s.m,end=now+12e5;
  for(const c of cl)c.at=now+r()*16;
  while(!cl.every(c=>c.over)&&now<end){
    const c=cl.reduce((a,b)=>b.at<a.at?b:a),raw0=c.raw||1/c.hz;now=Math.max(now,c.at);run();c.raw=(1/c.hz)*(.9+r()*.2)+(r()<.002?.05+r()*.25:0);c.at=now+c.raw*1e3; // now and then a picture takes long
    // away: {who, from, ms, cut} another app is in front, or the line is gone and comes back
    if(away&&away.who===c.i&&c.g&&!c.was&&now>M.at+away.from){c.was=1;if(away.cut){c.off=1;R.gone(''+c.i);c.home=now+away.ms}else{c.say({t:'hide',v:true});c.raw=away.ms/1e3;c.at=now+away.ms;c.back=1;continue}}else if(c.back){c.back=0;c.say({t:'hide',v:false})}
    if(c.home&&now>=c.home){c.home=0;c.off=0;assert.equal(R.join({id:''+c.i,acc:'a'+c.i,name:'P'+c.i,look:{}}),null)}
    const g=c.g;if(!g||c.over)continue;const raw=c.x.raw?c.x.raw(raw0,c,g):raw0;if(c.x.hack)c.x.hack(g,c);if(g.state==='upgrade'&&!c.slowpick&&r()<.4/c.hz*2)g.choose(Math.floor(r()*g.choices.length));
    let i;if(c.bot)i=c.bot(g);else{if(!(c.next>g.t)){c.next=g.t+.03+(1-c.skill)*.16;c.in=g.state==='play'||g.state==='clear'?botInput(g):{mx:0,my:0};if(r()<.05){const a=r()*7;c.in={mx:Math.cos(a),my:Math.sin(a)}}c.in.dash=!!c.in.dash||r()<.02}i=c.in}
    if(c.i%3===2&&!c.king){const t=c.t||={source:'touch',onDash:p=>{t.target={x:p.x,y:p.y}}};t.target={x:g.player.x+i.mx*40,y:g.player.y+i.my*40};t.dash=i.dash;t.focus=r()<.1;i.dash=false;i=t}
    g.play(Math.min(.05,raw),i,null,now,raw);
    if(c.chk&&g.tick>=c.chk&&!g.out){const q=pack(g.result(false));if(c.x.score)q.score+=c.x.score;if(c.x.time)q.time=Math.round((q.time+c.x.time)*10)/10;c.say({t:'at',no:M.no,tick:g.tick+(c.x.late||0),run:q});c.chk=0}
    if(!g.out&&g.tick>0&&now-(c.sent||0)>(n<=4?96:196)){c.sent=now;const v=new DataView(new ArrayBuffer(16)),p=g.me||g.player;v.setUint8(0,1);v.setUint8(1,g.tick>>16);v.setUint16(2,g.tick&65535);v.setUint16(4,Math.round(p.x*80));v.setUint16(6,Math.round(p.y*80));v.setUint8(8,Math.max(0,g.hp));v.setUint8(13,g.wave);v.setUint16(14,Math.round((g.dmgOut+(c.x.dmg?c.x.dmg(g):0))*10));const b=new Uint8Array(v.buffer);c.up(()=>R.bytes(''+c.i,b))}}
  assert.ok(cl[0].over,mode+' never ended');const old=R.old;for(let k=0;k<400&&!cl.every(c=>Object.keys(c.sure).length>=cl.filter(c=>!c.king).length);k++){now+=100;run();await R.queue;if(busy)await new Promise(r=>setTimeout(r,2))}
  const f=old&&old.why;return{secs:M.boss?M.endAt/120:Math.max(...Object.values(M.out).map(o=>o.tick))/120,sure:cl.map(c=>c.king?undefined:cl[0].sure[c.i]),why:f||{},king:old?old.ok[M.boss]:undefined,size:Math.max(...cl.map(c=>c.size||0)),rows:cl[0].over.rows,sea:R.s.sea.at(-1),hp:M.hp,dealt:M.dealt,R}
  }finally{crypto.getRandomValues=real}}
if(!isMainThread)parentPort.on('message',async o=>{try{const{R,...m}=await match(o);parentPort.postMessage({o,m})}catch(e){parentPort.postMessage({o,e:e.stack})}});
else if(process.argv[1].endsWith('proof.mjs')){
  const N=+(process.argv[2]||240),only=process.argv[3];let bad=0;
  if(only!=='cheats'){
    const MODES=['endless','asboss','rush','adventure','bossrush','daily','event','rival','asboss','endless'],jobs=[];for(let i=0;i<N;i++){const mode=MODES[i%10];jobs.push({mode,n:[2,3,2,4,5,2,8,6][Math.floor(i/10+i)%8],diff:mode==='asboss'?'standard':['standard','hairline','sharp','hairline'][i%4],seed:7000+i*13,lag:[0,120,240][i%3],loss:[0,3,10][Math.floor(i/3)%3]})}
    const t0=Date.now(),all=[];jobs.sort((a,b)=>b.n-a.n);await Promise.all(Array.from({length:Math.min(6,cpus().length)},()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{execArgv:['--no-warnings']}),go=()=>{const j=jobs.shift();j?w.postMessage(j):(w.terminate(),ok())};w.on('message',x=>{all.push(x);go()});w.on('error',no);go()})));
    let claims=0;for(const{o,m,e}of all){if(e||m.sure.some(x=>x===0)||m.sure.some((x,i)=>x===undefined&&!m.rows.find(r=>r.slot===i&&r.boss))||m.king===0){bad++;console.log('NOT CONFIRMED',S(o),e||S([m.sure,m.why,m.king,m.secs]))}else claims+=m.sure.length}
    const by={};for(const{o,m}of all)if(m){const b=by[o.mode]||=[0,0,0];b[0]++;b[1]+=m.secs;b[2]=Math.max(b[2],m.size)}for(const k in by)console.log(k.padEnd(10),by[k][0]+' rounds',(by[k][1]/by[k][0]).toFixed(0)+' s each, biggest tape',(by[k][2]/1024).toFixed(0)+' KB');
    console.log(`${all.length-bad} of ${all.length} honest rounds confirmed, ${claims} players, ${((Date.now()-t0)/1e3).toFixed(0)} s`);assert.equal(bad,0);assert.ok(all.length>=Math.min(N,200))}
  if(only!=='cheats'){
    // Another app for a while, or a line that was gone: never a mark. The others are confirmed as always.
    let n=0;for(const mode of['endless','asboss'])for(const[ms,cut]of[[3e3],[2e4],[3e3,1],[2e4,1]])for(let s=1;s<5;s++){const m=await match({mode,n:3,diff:'standard',seed:s*131+ms+(cut?7:0),lag:60,away:{who:1,from:9e3,ms,cut}});n++;assert.ok(m.sure[1]!==0,mode+' away '+ms+' '+!!cut+' '+S(m.why));assert.equal(m.sure[2],1,S(m.why));if(m.sure[1]===2)assert.ok(!('a1'in m.sea.pts))}
    console.log(n+' rounds with somebody away for a moment: nobody was marked')}
  if(only!=='honest'){
    // Everything somebody could do to the page. The others of the round must still be confirmed. A cheat that changed nothing (say, a hit that never came) says so and the next round is tried.
    const life=c=>c.g.out?c.g.out.tick:c.g.tick,god=g=>{if(!g.god){g.god=1;const h=g.hit;g.hit=function(x){if(this.inv<=0&&this.dashT<=0&&this.state==='play'){this.saved=1;return}h.call(this,x)}}},C={
      'another score':{score:900},'another time':{time:4},'a later end':{late:240},'hits that do not count':{hack:god,did:c=>c.g.saved},'a jump to another place':{hack:g=>{if(g.tick>400&&!g.jumped&&!g.out){g.jumped=1;g.player.x=g.player.x>400?100:700}},did:c=>c.g.jumped},
      'twice as fast':{hack:g=>{g.s.speed=660}},'more hearts':{hack:g=>{g.hp=Math.max(g.hp,2)},did:c=>c.g.run.hits>2},'a score that grows':{hack:g=>{g.score+=2}},'a card that was not offered':{mode:'adventure',hack:g=>{if(g.state==='upgrade'&&!g.cheated){g.cheated=1;g.up.glass=1;g.s.maxHp+=3;g.hp+=3}},mode0:'rival',did:c=>c.g.cheated},
      'the attacks of another seed':{seed:5},'the clock of the round slowed down':{slow:.8},'the clock and the own time slowed down':{slow:.8,raw:(raw)=>raw*.8,did:c=>life(c)>2000},'a long picture whenever it is useful':{raw:(raw,c)=>c.g.tick%240<120?.2:raw,did:c=>life(c)>1200},'somebody else\'s tape':{tape:(b,cl)=>cl[1].g.rec.bytes()},'half a tape':{tape:b=>b.slice(0,b.length>>1)},'noise':{tape:b=>b.map((x,i)=>x^(i*37&255))},'an empty tape':{tape:()=>new Uint8Array(0)},'an old page':{old:1},
      'damage nobody did':{mode:'bossrush',dmg:g=>Math.min(200,g.tick/120*20)},'damage to the boss nobody did':{mode:'asboss',dmg:g=>g.tick>288?40:0},'not hit by the boss':{mode:'asboss',hack:god,did:c=>c.g.saved},'attacks of the boss left out':{mode:'asboss',deaf:1,did:c=>life(c)>1500},'a boss in the corner':{mode:'asboss',corner:1,did:c=>life(c)>1200},'a longer life than the others by word':{last:1,only:'rank'}};
    for(const[name,x]of Object.entries(C)){if(process.argv[4]&&!name.includes(process.argv[4]))continue;let done=0,tries=0;for(let s=1;done<2&&tries<30;s++,tries++){
      let c0=null;const{did,only:o2,...rest}=x,hack=rest.hack,me=x.mode==='asboss'?1:0,m=await match({mode:x.mode||'endless',n:3,diff:'hairline',seed:s*77+name.length,lag:60,cheat:{who:me,...rest,hack:(g,c)=>{c0=c;hack&&hack(g,c)}}});
      if(!c0||c0.king)continue;if(o2==='rank'){const e=m.rows.find(r=>r.slot===me);assert.ok(m.rows.every(r=>r===e||r.last||e.last||(r.tick>e.tick?r.rank<e.rank:true)),name);done++;continue}
      if(did&&!did(c0))continue;if(m.sure[me]!==0)console.log(S([m.sure,m.why,m.secs,m.rows]));assert.equal(m.sure[me],0,name+' was confirmed');assert.ok(!('a'+me in m.sea.pts),name+' was paid');m.sure.forEach((v,i)=>i!==me&&v!==undefined&&assert.equal(v,1,name+': an honest player was not confirmed '+S(m.why)));
      if(x.mode==='asboss'&&x.dmg)assert.ok(m.dealt[me]<=83,'one forged player cannot bring the boss down alone '+m.dealt[me]);done++;if(done===2)console.log('caught:',name.padEnd(44),m.why[me])}
      assert.equal(done,2,name+' never happened')}
    console.log(Object.keys(C).length+' kinds of cheating, none confirmed, nobody else harmed')}
  process.exit(0)}
