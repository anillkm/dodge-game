// "The Bond": the room decides fairly, no attack ever closes the last way out for two, the pull and the core stay smooth on a bad line, and the referee believes honest pairs only.
// Usage: node tests/bond.mjs [rules|escape|smooth|proof] [how many]      without a word: all of them
//        PW=... node tests/bond.mjs <url> [engines] [--shots=folder]     two pages play a round to the end, against a running site
import assert from 'node:assert/strict';
import '../public/js/det.js';
import {RoomCore} from '../worker/online.js';import {BondGame,KIT} from '../public/js/bondgame.js';import {NetTape,pack as press} from '../public/js/tape.js';import {SIM} from '../public/js/simver.js';import {makeRng} from '../public/js/rng.js';
import {beat,BOND,LIVES,START,SAFE,HELP,REACH,LIFT,UP,CORE,HANG,PULL,REST,pull,open,waveAt,asleep} from '../public/js/bond.js';
const P=JSON.parse,S=JSON.stringify,args=process.argv.slice(2).filter(a=>a[0]!=='-'),web=/^https?:/.test(args[0]||''),only=web?'web':args[0]||'',many=+args[1]||0,does=k=>!only||only===k,hyp=Math.hypot;
const idle={mx:0,my:0},line=t=>({tick:()=>t.v,others:()=>[],one:()=>null});
const world=(seed,o={})=>{const t={v:0},g=new BondGame({seed,headless:true,settings:{},bond:{slot:0,mate:1,log:[]},net:line(t),...o});g.clockOf=t;return g};
// One step of the clock without any player: what attacks there are at this tick.
const seen={},turn=g=>{if(g.seek){const k=g.k,l=Object.keys(KIT).filter(n=>KIT[n][0]<=k&&k<=(KIT[n][1]??99)).sort((a,b)=>(seen[a]||0)-(seen[b]||0));g.recent=Object.keys(KIT).filter(n=>n!==l[0]);const m=g.main;if(m&&m!==g.was)seen[g.last]=(seen[g.last]||0)+1;g.was=m}g.clockOf.v++;g.heardAt=g.tick;g.inv=9;g.safe=1e9;g.update(1/120,idle,0)};

// ---- the search can only promise what it can foresee: where an attack will be in a while is where it really is then ----
if(does('escape')){
  const off={};for(const s of[1,2,3,4,5]){const g=world(99+s*31);g.tick=g.clockOf.v=waveAt(0).to;for(let i=0;i<5;i++){g.tick=g.clockOf.v=waveAt(g.tick).to}
    const old=[],end=waveAt(waveAt(g.tick).to+300).to;while(g.tick<end){turn(g);if(g.tick%30===0)for(const h of g.hazards)if(h.kind!=='marker')for(let i=0;i<4;i++){const x=90+i*205,y=710-i*160,a=.25+i*1.5;old.push([g.tick+a*120,h,x,y,h.dist(x,y,a)])}
      for(const o of old)if(Math.round(o[0])===g.tick&&g.hazards.includes(o[1])){const d=o[1].dist(o[2],o[3]);if(Number.isFinite(d)&&Number.isFinite(o[4])&&Math.abs(d)<150)off[o[1].kind]=Math.max(off[o[1].kind]||0,Math.abs(d-o[4]))}}}
  assert.ok(Object.keys(off).length>4);for(const k in off)assert.ok(off[k]<4,`${k} goes ${off[k].toFixed(1)} away from where it was foreseen`)}
// ---- a way out for two ----
// The round itself is the proof: a pair that walks at random, but only to places the search calls open, has to get through every wave. Attacks come from the real game, the walk is checked at every 1/120 s with the real sizes.
if(does('escape')){
  const n=many||20,worst={in:0,out:0};let waves=0,steps=0,dropped=0,core=0;
  for(let s=0;s<n;s++){
    const from=1+s%13*2,g=world(4100+s*97),r=makeRng(77+s);while(waveAt(g.tick).w<from&&g.tick<60000)g.tick=g.clockOf.v=waveAt(g.tick).to; // straight to a later wave
    let x=10,y=12,u=0;g.seek=1;const path=[];let pos={m:[x,y],u},O=null;const end=waveAt(waveAt(waveAt(g.tick).to).to).to;
    const spots=q=>{const U=O.U[q.u],c=v=>(v+.5)*40;return[c(q.m[0]+U[0]),c(q.m[1]+U[1]),c(q.m[0]-U[0]),c(q.m[1]-U[1])]};turn(g);
    const list=()=>[...g.hazards.filter(h=>!h.dead&&h.kind!=='marker'),...g.marks],speed=()=>beat(g.world);O=open(list(),1,15);let at=spots(pos);
    while(g.tick<end){
      if(g.state==='clear'||g.tick%speed()){turn(g);path.length=0;continue}
      const sp=speed();O=open(list(),6,sp);assert.ok(O.has(pos.u,...pos.m),`seed ${g.seed}, wave ${g.wave}, tick ${g.tick}: the pair stands where nothing gets through (${g.hazards.map(h=>h.kind).join()})`);
      const opt=[{m:pos.m,u:pos.u}];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])opt.push({m:[pos.m[0]+a,pos.m[1]+b],u:pos.u});for(const v of O.NEXT[pos.u])opt.push({m:pos.m,u:v});
      // Only steps whose halfway is free as well, like the search itself: both ends open now and after the step.
      const H=sp/240,hz=list(),free=q=>{const c=spots(q);for(const a of[0,H,2*H])for(const h of hz){if(h.dist(c[0],c[1],a)<CORE+4||h.dist(c[2],c[3],a)<CORE+4)return false}return true};
      const good=opt.filter((q,i)=>O.has(q.u,...q.m)&&free(q)&&(!i||free(pos)));assert.ok(good.length,`seed ${g.seed}, tick ${g.tick}: no step`);
      // Look one step ahead: the new place has to be open after the step too.
      const k=hz.map(h=>h.vx!==undefined&&h.kind==='bullet'?{kind:'bullet',x:h.x+h.vx*2*H,y:h.y+h.vy*2*H,vx:h.vx,vy:h.vy,r:h.r}:h.disc?{kind:h.kind,r:h.r,disc:a=>h.disc(a+2*H),dist:(x,y,a=0)=>h.dist(x,y,a+2*H)}:{kind:h.kind,dist:(x,y,a=0)=>h.dist(x,y,a+2*H)}),O2=open(k,6,sp),sure=good.filter(q=>O2.has(q.u,...q.m));assert.ok(sure.length,`seed ${g.seed}, tick ${g.tick}, wave ${g.wave}: every step is a trap (${hz.map(h=>h.kind).join()})`);
      const to=sure[Math.floor(r()*sure.length)],b=spots(to),T=sp;steps++;
      for(let i=1;i<=T&&g.tick<end&&g.state==='play';i++){turn(g);const f=i/T,p=at.map((v,j)=>v+(b[j]-v)*f);path.push([(p[0]+p[2])/2,(p[1]+p[3])/2]);
        for(const h of g.hazards)if(!h.dead)for(const j of[0,2]){const d=h.dist(p[j],p[j+1])-7;if(d<=0){worst.in++;if(process.env.SAY)console.log('touch',h.kind,g.seed,g.tick,d.toFixed(1))}else worst.out++}
        if(path.length>HANG){const q=path[path.length-1-HANG];for(const h of g.hazards)if(!h.dead&&h.dist(q[0],q[1])-CORE<=0){core++;if(process.env.SAY)console.log('core',h.kind,g.seed,g.tick,(h.dist(q[0],q[1])-CORE).toFixed(1));break}}}
      pos=to;at=b}
    waves+=3;dropped+=g.dropped}
  console.log(`escape: ${n} rounds, ${waves} waves, ${steps} steps, touched ${worst.in}, core ${core}, batches refused ${dropped}, never seen: ${Object.keys(KIT).filter(k=>!seen[k]).join()||'none'}`);
  assert.equal(worst.in,0,'a player was touched on an open way');assert.equal(core,0,'the core was touched on an open way');if(!many)assert.equal(Object.keys(KIT).filter(k=>!seen[k]).length,0,'every kind of attack was seen')}

// ---- the room ----
if(does('rules')){
  assert.equal(pull(REST),0);assert.equal(pull(100),0);assert.ok(pull(900)<=PULL&&PULL<165,'always under half the walking speed');for(let d=REST;d<900;d++)assert.ok(pull(d+1)>=pull(d)&&pull(d+1)-pull(d)<1.1,'soft');
  for(let t=0,w=1;t<60000;t++){const q=waveAt(t);assert.ok(t>=q.from&&t<q.to&&q.w>=w);w=q.w}
  let now=1e12;const mk=(o={})=>{const ids=['a','b'],box={a:[],b:[]},io={now:()=>now,send:(i,d)=>typeof d==='string'&&(box[i]||=[]).push(P(d)),cut(){},save(){},wake:t=>io.at=t},r=new RoomCore(io);r.join({id:'a',name:'A',look:{}},{code:'ABC234',kind:'group',mode:BOND,diff:'hairline',...o});r.join({id:'b',name:'B',look:{}});
    const t={r,box,io,x:{a:[300,500],b:[500,500]},say:(i,m)=>r.text(i,S(m)),got:k=>box.a.filter(m=>m.t==='cast'&&m.k===k),start(){t.say('b',{t:'ready',v:1});t.say('a',{t:'start'});assert.equal(r.s.phase,'play');now=r.s.m.at;return r.s.m},
      pos(i,x,y){const T=Math.max(1,Math.floor(r.tick)),b=new Uint8Array(16),v=new DataView(b.buffer);v.setUint8(0,1);v.setUint8(1,T>>16);v.setUint16(2,T&65535);v.setUint16(4,x*80);v.setUint16(6,y*80);r.bytes(i,b)},
      go(ms,who='ab'){for(const e=now+ms;now<e;){now=Math.min(e,now+100);for(const i of who)if(r.s&&r.s.phase==='play')t.pos(i,...t.x[i]);if(io.at&&now>=io.at){io.at=0;r.alarm()}}},hit:(i,k,o={})=>t.say(i,{t:'bond',no:r.s.m?r.s.m.no:0,k,tick:Math.floor(r.tick),x:t.x[i][0],y:t.x[i][1],...o})};return t};
  {const t=mk();assert.equal(t.r.s.kind,'duel','always a room for two');assert.equal(t.r.deny('c'),'full');t.say('a',{t:'set',kind:'group'});assert.equal(t.r.s.kind,'duel');const g=mk({mode:'endless'});g.r.join({id:'c',name:'C',look:{}});g.say('a',{t:'set',mode:BOND});assert.equal(g.r.s.mode,'endless','not with three');assert.ok(g.box.a.some(m=>m.t==='no'));g.r.leave('c');g.say('a',{t:'set',mode:BOND});assert.equal(g.r.s.mode,BOND);assert.equal(g.r.s.kind,'duel')}
  {const t=mk(),m=t.start();assert.equal(m.diff,'standard');t.hit('a','core');t.go(1000);t.hit('a','core');assert.equal(m.lives,LIVES,'nothing in the first moments');t.go(3000);
   for(const bad of[{tick:-5},{tick:1e9},{tick:'1'},{tick:null},{tick:NaN},{no:99},{k:'up'},{k:'crack',lives:9},{k:'tight'}])t.hit('b','core',bad);assert.equal(m.lives,LIVES,'forged words change nothing');
   t.hit('a','core');t.hit('b','core');t.go(200);t.hit('b','core');assert.equal(m.lives,LIVES-1,'both saw it, it counts once');assert.equal(t.got('crack').length,1);assert.deepEqual(t.box.a.filter(x=>x.t==='cast'),t.box.b.filter(x=>x.t==='cast'),'both hear the same');t.go(SAFE/.12+100);t.hit('b','core');assert.equal(m.lives,1);t.go(SAFE/.12+100);t.hit('b','core');assert.equal(t.r.s.phase,'lobby');const o=t.box.a.find(x=>x.t==='over');assert.equal(o.won,'core');assert.equal(o.rows.length,2);assert.ok(o.rows.every(x=>x.rank===1&&x.time===o.rows[0].time),'no winner and no loser')}
  {const t=mk(),m=t.start();t.go(4000);t.hit('a','fall');assert.equal(m.down.id,'a');t.go(1000);t.hit('a','core');t.hit('b','core');assert.equal(m.lives,LIVES,'the core sleeps while somebody is down');t.hit('a','fall',{tick:Math.floor(t.r.tick)});assert.equal(t.got('fall').length,1,'down once');
   t.x.b=[300+REACH+20,500];t.go(1500);assert.ok(m.down,'not near enough');t.x.b=[300+REACH-4,500];t.go(LIFT/.12-120);assert.ok(m.down,'not long enough');t.x.b=[500,500];t.go(300);t.x.b=[310,500];t.go(LIFT/.12+250);assert.equal(m.down,null,'lifted');assert.equal(m.lifts.b,1);assert.equal(t.got('up').length,1);
   t.hit('b','core');assert.equal(m.lives,LIVES,'the core needs a moment');t.go(2000);t.x.b=[700,500];t.go(700);t.hit('a','fall',{x:690,y:500});assert.deepEqual([m.down.x,m.down.y],[300,500],'a fall is where the player was');t.go(HELP/.12-400);assert.equal(t.r.s.phase,'play');t.go(1200);assert.equal(t.box.a.find(x=>x.t==='over').won,'time');assert.ok(Math.abs(m.endAt-m.fell.a-HELP)<30)}
  {const t=mk(),m=t.start();t.go(5000);t.hit('a','fall');t.go(500);t.hit('b','fall');assert.equal(t.box.a.find(x=>x.t==='over').won,'both');t.hit('a','fall');assert.equal(t.r.s.phase,'lobby')}
  // The line of either one breaks: first a pause in which nobody can lose anything, then the end, counted up to the break, the same for both.
  for(const[off,on]of['ab','ba'])for(const cut of[0,1]){const t=mk(),m=t.start();t.go(6000);if(cut)t.r.gone(off);t.go(1900,on);assert.ok(m.slack,'the bond hangs loose');const w=Math.floor(t.r.tick);t.hit(on,'core');assert.equal(m.lives,LIVES);t.go(3000,on);if(cut)t.r.join({id:off,name:'X',look:{}});t.go(500);assert.equal(m.slack,null,'back again');assert.equal(t.r.s.phase,'play');t.go(2500);t.hit(on,'core');assert.equal(m.lives,LIVES-1);
    t.hit(on,'fall');const by=m.down.by;t.go(1900,on);t.go(1000);assert.ok(m.down===null||m.down.by>by,'the five seconds stand still while the partner is away');if(t.r.s.phase!=='play')continue;const b=t.r.mem[off].tick;if(cut)t.r.gone(off);t.go(13000,on);assert.equal(t.r.s.phase,'lobby');const o=t.box[on].find(x=>x.t==='over');assert.equal(o.won,'left');assert.equal(m.endAt,b,'up to the break');assert.equal(o.rows[0].time,o.rows[1].time)}
  {const t=mk(),m=t.start();t.go(5000);t.r.gone('a');t.r.gone('b');for(let i=0;i<30&&t.r.s.phase==='play';i++){now+=1000;if(t.io.at&&now>=t.io.at){t.io.at=0;t.r.alarm()}}assert.equal(t.r.s.phase,'lobby','both gone: it ends by itself');assert.ok(m.endAt<700)}
  {const t=mk(),m=t.start();t.go(5000);t.r.leave('b');assert.equal(t.box.a.find(x=>x.t==='over').won,'left');t.r.text('a',S({t:'out',no:1,tick:9,run:{}}));assert.equal(asleep([{k:'fall',tick:900,at:890,slot:0},{k:'up',tick:1100,slot:0}],3000),false)}
  {const t=mk(),m=t.start();t.go(4000);t.r.text('a',S({t:'out',no:m.no,tick:400,win:true,run:{score:1e9,time:1e4,wave:99}}));assert.equal(t.r.s.phase,'play','nobody can end it with a word');for(let i=0;i<200;i++)t.hit('a','fall',{tick:400+i});assert.ok(t.got('fall').length<=1)}
  console.log('rules: ok')}

// ---- two pages and a room, with a line between them that is late ----
const near=(g,x,y,hx,hy,r,far)=>{let v=0;for(const h of g.hazards){if(h.dead||h.kind==='marker')continue;for(const a of[.05,.18,.35,.6,.9]){const q=Math.min(a,.5),d=h.dist(x+hx*q,y+hy*q,a)-r;if(d<14)v+=(d<2?60:14-d)*(1.3-a)}}for(const m of g.marks){const d=Math.hypot(x+hx*.5-m.x,y+hy*.5-m.y)-m.r;if(d<0)v+=6}return v};
const think=g=>{ // somebody who sees the attacks, the partner and the core
  const p=g.player,m=g.fell||g.pm;let best=1e9,to=[0,0];for(let i=0;i<9;i++){const a=i*Math.PI/4,ux=i===8?0:Math.cos(a),uy=i===8?0:Math.sin(a),x=p.x+ux*120,y=p.y+uy*120,d=Math.hypot(x-m.x,y-m.y);let v=near(g,p.x,p.y,ux*330,uy*330,8);if(!g.fell)v+=.8*near(g,g.core.x,g.core.y,ux*165,uy*165,CORE+2);
    v+=g.fell?d*.12:Math.max(0,d-230)*.1+Math.max(0,130-d)*.06;v+=(x<40||x>760||y<40||y>760?6:0)+Math.hypot(x-400,y-430)*.008;if(v<best){best=v;to=[ux,uy]}}return to};
// cut: [who, from, to] milliseconds of the round without a line. cheat: {who, hack(g), mute:[kinds never sent], tape(bytes)}
export async function match({seed,lag=40,jit=.25,secs=1e9,cut=null,cheat={},bots=[1,1],watch=null,names=['a','b'],all=null}){
  const r=makeRng(seed),wire=[],last={};let now=1.8e12+seed*1e6,wake=null,secret=[];const real=crypto.getRandomValues;crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=Math.floor(r()*4294967296);return a};
  try{const ids=names,cl=[],off=i=>cut&&cut[0]===i&&R&&R.s.m&&now-R.s.m.at>cut[1]&&now-R.s.m.at<cut[2],put=(k,i,f)=>{if(off(i)&&cut[3])return;let at=now+lag*(1-jit+r()*2*jit);if(off(i))at=Math.max(at,R.s.m.at+cut[2]);at=Math.max(at,last[k]||0);last[k]=at;wire.push([at,f])};
  let R=null;R=new RoomCore({now:()=>now,send:(id,d)=>{const i=ids.indexOf(id);put('d'+i,i,()=>cl[i].down(d))},cut(){},save(){},wake:t=>wake=t,seen:(a,o)=>secret.push([a,o])});
  ids.forEach((id,i)=>R.join({id,name:'N'+i,look:{}},i?null:{code:'ABC234',kind:'duel',mode:BOND,diff:'standard'}));
  for(let i=0;i<2;i++){const c=cl[i]={i,hz:[60,144,90,30][Math.floor(r()*4)],next:0,tx:-99,over:null,sure:{},bot:bots[i],log:[]},x=cheat.who===i||cheat.both?cheat:{};
    c.up=m=>put('u'+i,i,()=>typeof m==='string'?R.text(ids[i],m):R.bytes(ids[i],m));
    c.down=d=>{if(typeof d!=='string'){const v=new DataView(d.buffer);if(c.g)c.g.mate(v.getUint8(2)<<16|v.getUint16(3),v.getUint16(5),v.getUint16(7));return}const m=P(d);c.log.push(m);
      if(m.t==='go'&&!c.g){c.at=m.at;const net={tick:()=>(now-c.at)*.12,others:()=>[],one:()=>null,bond:o=>{if(!(x.mute||[]).includes(o.k))c.up(S({...o,t:'bond',no:m.no}))}};c.g=new BondGame({seed:m.seed,headless:true,settings:{},rec:new NetTape(),net,bond:{...m.bond,slot:m.slots[i]}});if(x.hack)x.hack(c.g);if(all)all(c.g);c.next=now}
      else if(m.t==='go')for(const e of m.bond.log)c.g.cast(e);else if(m.t==='cast')c.g.cast(m);else if(m.t==='over'){c.over=m;c.send=(async()=>{let b=c.g.rec.bytes();if(x.tape)b=x.tape(b);const z=await press(b),n=Math.ceil(z.length/12000);for(let k=0;k<n;k++)R.text(ids[i],S({t:'tape',no:m.no,i:k,n,v:SIM,d:z.slice(k*12000,k*12000+12000)}))})()}else if(m.t==='sure')c.sure[m.slot]=m.ok};
    c.pic=()=>{const g=c.g,dt=1e3/c.hz;c.next+=dt;if(c.over)return;const inp={mx:0,my:0,focus:false,dash:false,target:null};if(c.bot&&g.tick>1){if(!(c.w=(c.w||0)-dt>0?c.w-dt:0)){c.to=typeof c.bot==='function'?c.bot(g,c):think(g);c.w=70}inp.mx=c.to[0];inp.my=c.to[1]}g.play(dt/1e3,inp,null,now,dt/1e3);if(watch)watch(g,c,now);
      if(g.tick>=1&&g.tick-c.tx>=12&&g.behind<240){c.tx=g.tick;const b=new Uint8Array(16),v=new DataView(b.buffer);v.setUint8(0,1);v.setUint8(1,g.tick>>16);v.setUint16(2,g.tick&65535);v.setUint16(4,Math.round(g.player.x*80));v.setUint16(6,Math.round(g.player.y*80));v.setUint8(8,g.hp);v.setUint8(13,g.wave);c.up(b)}}}
  R.text(ids[1],'{"t":"ready","v":1}');R.text(ids[0],'{"t":"start"}');const m=R.s.m,end=m.at+secs*1e3;
  while(R.s.phase==='play'&&now<end+6e4){now+=2;if(wake&&now>=wake){wake=null;R.alarm()}for(let i=0;i<wire.length;i++)if(wire[i][0]<=now){const[w]=wire.splice(i--,1);w[1]()}if(cut&&cut[3]&&m.at){const t=now-m.at;if(!cut.a&&t>cut[1]+300){cut.a=1;R.gone(ids[cut[0]])}if(!cut.b&&t>cut[2]+300&&R.s.phase==='play'){cut.b=1;R.join({id:ids[cut[0]],name:'N',look:{}})}}for(const c of cl)if(c.g&&now>=c.next)c.pic();if(now>=end&&R.s.phase==='play')R.leave(ids[1])}
  for(const c of cl)c.log.length&&0;for(let k=0;k<1500&&(wire.length||k<3);k++){now+=5;for(let i=0;i<wire.length;i++)if(wire[i][0]<=now){const[w]=wire.splice(i--,1);w[1]()}}
  const old=R.old;for(const c of cl)if(c.send)await c.send;await R.queue;now+=3e4;if(wake)R.alarm();await R.queue;return{m,R,cl,old,rows:m&&(R.s?R.s.last.rows:[]),why:old?old.why:{},ok:old?old.ok:{},secret,pay:(R.s?R.s.sea:R.tail||[]).slice(-1)[0]}}
  finally{crypto.getRandomValues=real}}
if(does('smooth')){
  // The pull and the core may not jump, however late the partner's places are. Measured on real rounds, from picture to picture, in parts of 1/60 s.
  for(const lag of[20,50,100,250,500]){let core=0,tug=0,mate=0,gap=[],n=0;const was=new Map(),by=[{},{}],q=makeRng(lag),roam=(g,c)=>{if(!c.goal||q()<.1)c.goal=[q.range(30,770),q.range(30,770)];const x=c.goal[0]-g.player.x,y=c.goal[1]-g.player.y,d=Math.hypot(x,y);return d<20?[0,0]:[x/d,y/d]};let full=0;
    await match({seed:31+lag,lag,jit:.4,secs:24,bots:[roam,roam],all:g=>{g.check=()=>{};g.claim=()=>{}},watch(g,c){full=Math.max(full,Math.hypot(...g.tug));const k=Math.max(1,(g.tick-(was.get(g)||{t:g.tick-2}).t)/2),w=was.get(g);if(w&&g.tick>300){core=Math.max(core,Math.hypot(g.core.x-w.c[0],g.core.y-w.c[1])/k);mate=Math.max(mate,Math.hypot(g.pm.x-w.m[0],g.pm.y-w.m[1])/k);tug=Math.max(tug,Math.hypot(g.tug[0]-w.u[0],g.tug[1]-w.u[1])/k)}was.set(g,{t:g.tick,c:[g.core.x,g.core.y],m:[g.pm.x,g.pm.y],u:[...g.tug]});by[c.i][g.tick]=[g.core.x,g.core.y];n++}});
    for(const t in by[0])if(by[1][t]&&t>300)gap.push(Math.hypot(by[0][t][0]-by[1][t][0],by[0][t][1]-by[1][t][1]));gap.sort((a,b)=>a-b);
    console.log(`smooth: ${lag} ms from a page to the room and again from there, 40% jitter: largest step in 1/60 s: core ${core.toFixed(1)}, partner ${mate.toFixed(1)}, pull ${tug.toFixed(1)} a second (it went up to ${full.toFixed(0)}); the two screens show the core ${gap[gap.length>>1].toFixed(1)} apart, at worst ${gap[gap.length-1].toFixed(1)}`);
    assert.ok(full>100,'the bond was stretched');assert.ok(core<=14.1&&mate<=24.1&&tug<=PULL*.16,'no jump');assert.ok(lag>50||gap[gap.length>>1]<8,'both see the same core')}}
if(does('proof')){
  const n=many||24;let t=0,lifts=0,crack=0,no=[];for(let i=0;i<n;i++){const lag=[15,60,120,240][i%4],cut=i%6===5?[i%2,9e3,9e3+[2500,6e3][i%4>>1],i%12===5]:null,m=await match({seed:900+i*7,lag,cut});t+=m.rows[0].time;lifts+=m.rows[0].lifts+m.rows[1].lifts;crack+=LIVES-m.m.lives;
    for(const id of m.m.ids)if(m.ok[id]!==1)no.push([i,lag,!!cut,m.why[id]])}
  console.log(`proof: ${n} honest rounds of two, ${Math.round(t/n)} s long on average, ${lifts} lifted, ${crack} hits on the core, not confirmed: ${S(no)}`);assert.equal(no.filter(x=>!x[2]).length,0,'honest pairs are believed')}
if(does('proof')){
  // Everything a forged page could try for a better time. The pair is never believed then.
  const god=g=>{g.check=(h,dt)=>{h.near=Infinity}},C={
   'not hit':{hack:god},'the fall kept quiet':{mute:['fall'],hack:g=>{const f=g.hit.bind(g);g.hit=h=>{f(h);g.down=null;g.ask=null;g.inv=2}}},'the core kept quiet':{mute:['core'],both:1},'a fast walk':{hack:g=>{g.s.speed=420}},'no pull':{hack:g=>{const f=g.link.bind(g);g.link=d=>{f(d);g.tug=[0,0]}},far:1},
   'the partner somewhere else':{hack:g=>{const f=g.mate.bind(g);g.mate=(t,x,y)=>f(t,Math.min(64000,x+4000),y)}},'the partner left out':{hack:g=>{const f=g.mate.bind(g);let n=0;g.mate=(t,x,y)=>{if(n++%40<8)f(t,x,y)}}},'words of the room left out':{hack:g=>{const f=g.heard.bind(g);g.heard=(k,v)=>{if(k!==9)f(k,v)}}},'a tape cut short':{tape:b=>b.slice(0,b.length>>1)},'another tape':{tape:b=>b.slice(0,900)}};
  const q=makeRng(5),roam=(g,c)=>{if(!c.goal||q()<.08)c.goal=[c.i?740:60,q.range(60,740)];const x=c.goal[0]-g.player.x,y=c.goal[1]-g.player.y,d=Math.hypot(x,y);return d<20?[0,0]:[x/d,y/d]};
  for(const[name,x]of Object.entries(C)){let done=0;for(let s=0;s<8&&done<2;s++){const m=await match({seed:3000+s*11,lag:60,secs:60,cheat:{who:0,...x},...(x.far?{bots:[roam,roam],secs:14}:{})});
      // Only rounds in which it made a difference: something was hidden, or the walk was another one.
      if(x.mute&&!(m.secret.length&&m.why.a))continue;if(name==='not hit'&&m.ok.a===1)continue;if(name==='words of the room left out'&&!m.m.log.some(e=>e.tick<m.m.endAt-700))continue;assert.equal(m.ok.a===1,false,name+' was believed: '+S(m.why));if(m.pay)assert.ok(m.pay.bond.sure.length<2);done++}assert.ok(done,name+' was tried');console.log('caught:',name)}}
// ---- the best pairs ----
if(does('rank')){
  const{fakeD1}=await import('./d1.mjs'),w=(await import('../worker/index.js')).default,{fold,wipe}=await import('../worker/account.js'),rooms={},env={DB:fakeD1(),ROOMS:{idFromName:x=>x,get:c=>({fetch:async u=>{const q=new URL(u).searchParams;return Response.json(rooms[c](+q.get('no'),q.get('acc')))}})}};
  const call=async(p,b)=>{const r=await w.fetch(new Request('http://x'+p,b?{method:'POST',body:S(b)}:{}),env);return r.json()},reg=async n=>(await call('/api/name',{name:n})).auth,[A,B,C]=[await reg('Ada'),await reg('Bo'),await reg('Cem')],at=Date.now()-6e4,list=(p='day',id='')=>call(`/api/bond?p=${p}&id=${id}`);
  const play=async(x,y,o)=>{const m=await match({seed:41,lag:40,names:[x.id,y.id],...o});m.pay.at=at+(play.n=(play.n||0)+1);return m},bring=async(m,code,...l)=>{rooms[code]=(no,acc)=>m.R.score(no,acc);let r;for(const q of l)r=await call('/api/season/round',{auth:q,c:code,no:1});return r};
  const m=await play(A,B),t=m.rows[0].time;let r=await bring(m,'AAAAAA',A,B,A);r=(await list('day',B.id));assert.deepEqual(r.rows,[{a:r.rows[0].a,b:r.rows[0].b,time:t,wave:m.rows[0].wave,me:1}],'once, for two');assert.deepEqual([r.rows[0].a,r.rows[0].b].sort(),['Ada','Bo']);assert.ok((await list()).rows[0].me===0);for(const p of['week','all'])assert.equal((await list(p)).rows.length,1);
  {const m2=await play(A,B,{seed:43}),q=await bring(m2,'BBBBBB',A),b=m2.ok[A.id]===1&&m2.ok[B.id]===1;assert.ok(b);assert.equal(q.mode,BOND);assert.equal(typeof q.time,'number');assert.equal(typeof q.revives,'number');assert.equal((await list()).rows[0].time,Math.max(t,m2.rows[0].time),'the better time stays')}
  // Not when one of the two was not believed, not with a guest, and not before both are known.
  {const x=await play(A,C,{cheat:{who:1,hack:g=>{g.check=(h,dt)=>{h.near=Infinity}},tape:b=>b.slice(0,500)}});await bring(x,'CCCCCC',A,C);assert.equal((await list()).rows.length,1);const y=await play(A,C,{seed:47});y.pay.bond.open=1;assert.equal((await bring(y,'DDDDDD',A)).wait,1);y.pay.bond.open=0;await bring(y,'DDDDDD',A,C);assert.equal((await list()).rows.length,2);assert.ok((await list()).rows[0].time>=(await list()).rows[1].time)}
  // Two names become one: B's pair with A goes to C, where the better time stays; then A leaves for good.
  await fold(env.DB,B.id,C.id);r=await list('all');assert.equal(r.rows.length,1);assert.equal(r.rows[0].time,Math.max(t,r.rows[0].time));assert.deepEqual([r.rows[0].a,r.rows[0].b].sort(),['Ada','Cem']);await fold(env.DB,C.id,A.id);assert.equal((await list('all')).rows.length,0,'nobody is a pair with themselves');
  const D=await reg('Deniz');await bring(await play(A,D,{seed:53}),'EEEEEE',A,D);assert.equal((await list()).rows.length,1);await env.DB.batch(wipe(env.DB,A.id));assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM bonds').first()).n,0);console.log('rank: ok')}
// ---- two real pages ----
if(web){
  const{createRequire}=await import('node:module'),pw=createRequire(process.env.PW||import.meta.url)('playwright'),url=args[0],eng=args[1]||'chromium',shots=(process.argv.find(a=>a.startsWith('--shots='))||'').slice(8),sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const hands=`const CORE=10,near=${near},think=${think};const held={};window.__bad=0;window.__h=setInterval(()=>{const g=__t.g;if(!g||!g.bond||__t.phase!=='play')return;let q=think(g);if(window.__bad){let b=-1;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){let n=0;for(const h of g.hazards)if(h.kind!=='marker')for(const a of[.2,.5,.9])n+=1/(20+Math.max(0,Math.min(2000,h.dist(g.player.x+u*200*a,g.player.y+v*200*a,a))));if(n>b){b=n;q=[u,v]}}}const[x,y]=q,want={ArrowLeft:x<-.4,ArrowRight:x>.4,ArrowUp:y<-.4,ArrowDown:y>.4};for(const k in want)if(!!held[k]!==want[k]){held[k]=want[k];dispatchEvent(new KeyboardEvent(want[k]?'keydown':'keyup',{key:k,code:k,bubbles:true}))}},60)`;
  for(const e of eng.split(',')){const br=await pw[e].launch();
    for(const nows of[0,1]){
      const ps=[];for(let i=0;i<2;i++){const c=await br.newContext({viewport:i?{width:390,height:800}:{width:1200,height:800},hasTouch:!!i,serviceWorkers:'block'}),p=await c.newPage();p.err=[];p.on('pageerror',x=>{console.log(x.stack);p.err.push(x.message)});
        if(nows)await p.addInitScript(()=>{window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{this.onerror&&this.onerror({});this.onclose&&this.onclose({code:1006})},5)}send(){}close(){}addEventListener(t,f){if(t==='close'||t==='error')setTimeout(f,5,{code:1006})}}});
        await p.addInitScript(l=>{if(!localStorage.getItem('echoskim.v1'))localStorage.setItem('echoskim.v1',JSON.stringify({v:1,tut:true,asked:99,set:{mute:true,lang:l}}))},i?'tr':'en');await p.goto(url+'?test');await p.waitForFunction('window.__t');ps.push(p)}
      const[a,b]=ps,shot=async n=>{if(shots&&!nows&&e==='chromium')for(const[i,p]of ps.entries())await p.screenshot({path:`${shots}/${n}-${i?'phone':'desk'}.png`})};
      for(const[i,p]of ps.entries())await p.evaluate(async n=>{const m=await import('/js/leaderboard.js');await m.setName(n)},(i?'Bo':'Ada')+e.slice(0,2)+nows+String(Date.now()).slice(-4));
      await a.evaluate('__t.go.online()');await a.click('[data-a="new:bond"]');await shot('new');if(nows)await a.click('#onew [type=submit]');else await a.click('[data-a=mate]'); // quick join with no room: one is opened
      await a.waitForFunction('__t.N.net.room',null,{timeout:30000});const r=await a.evaluate('({c:__t.N.net.room.code,m:__t.N.net.room.mode,cap:__t.N.net.room.cap})');assert.equal(r.m,BOND);assert.equal(r.cap,2);assert.equal(await a.evaluate('!!__t.N.net.poll'),!!nows);
      if(nows){await b.goto(url+'?test&o='+r.c);await b.waitForFunction('window.__t')}else{await b.evaluate('__t.go.online()');await b.waitForSelector(`[data-c="${r.c}"]`,{timeout:30000});await b.click('[data-a="new:bond"]');await b.click('[data-a=mate]')} // an invite link, or quick join into the open room
      await b.waitForFunction('__t.N.net.room',null,{timeout:30000});await b.click('[data-a=ready]');await a.waitForFunction('__t.N.net.room.pl.length===2&&__t.N.net.room.pl.every(p=>p.ready||p.host)');await shot('lobby');await a.click('[data-a=start]');
      for(const p of ps){await p.waitForFunction('__t.g&&__t.g.bond&&__t.g.tick>0',null,{timeout:30000});await p.evaluate(hands)}await sleep(2500);await shot('start');
      // The phone runs into the attacks until one hits it, and the other page comes to lift it.
      await sleep(3500);await shot('play');await b.evaluate('window.__bad=1');await b.waitForFunction('__t.g.down||__t.g.won',null,{timeout:90000});await b.evaluate('window.__bad=0');await a.waitForFunction('__t.g.fell||__t.g.won',null,{timeout:8000});await sleep(250);await shot('down');
      await b.waitForFunction('!__t.g.down||__t.g.won',null,{timeout:9000});await a.waitForFunction('!__t.g.fell||__t.g.won',null,{timeout:9000});const st=await a.evaluate('({hp:__t.g.hp,won:__t.g.won,lifts:__t.g.run.lifts||0,tick:__t.g.tick})');if(!st.won){assert.ok(st.lifts>=1,'lifted');const o=await b.evaluate('({hp:__t.g.hp,tick:__t.g.tick})');assert.ok(Math.abs(o.hp-st.hp)<=1)}
      // A short break of the line: the bond hangs loose, then it goes on.
      if(!nows&&!st.won){await b.context().setOffline(true);await sleep(3200);await b.context().setOffline(false);await sleep(1500)}
      await Promise.all(ps.map(p=>p.waitForSelector('.ores',{timeout:240000})));await sleep(300);await shot('end');const R=await Promise.all(ps.map(p=>p.evaluate('document.querySelector(".big.num").textContent')));assert.equal(R[0],R[1],'the same time for both');
      await a.waitForFunction('Object.keys(__t.N.net.live.sure).length>=2',null,{timeout:40000});const sure=await a.evaluate('__t.N.net.live.sure');
      if(nows)assert.deepEqual(Object.values(sure).filter(v=>v===0),[],'honest pages are believed '+S(sure));await sleep(3500);await a.click('[data-a=pairs]');await a.waitForSelector('#rk table, #rk p:nth-of-type(2)',{timeout:10000});if(shots&&!nows)await shot('ranks');
      const rows=await a.evaluate('document.querySelectorAll("#rk tr.you").length');if(Object.values(sure).every(v=>v===1))await a.waitForFunction('document.querySelectorAll("#rk tr.you").length===1||(document.querySelector(".seg [aria-pressed=true],[data-a=\\"p:day\\"]").click(),false)',null,{timeout:15000,polling:2500});
      for(const p of ps){assert.deepEqual(p.err,[]);await p.context().close()}console.log('web: ok',e,nows?'by requests':'live',R[0],S(sure),rows)}
    await br.close()}
  process.exit(0)}
