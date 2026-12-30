// Whole matches through the real room rules: every mode with 2, 3 and 8 players, cards, bosses, ends and results. Every honest score must be accepted.
import assert from 'node:assert/strict';import {RoomCore} from '../worker/online.js';import {NetGame} from '../public/js/netgame.js';import {DIFFS} from '../public/js/content.js';import {botInput} from '../public/js/bot.js';import {pack} from '../public/js/leaderboard.js';
const P=JSON.parse,S=JSON.stringify;let now=1.8e12;
function match(mode,n,diff,{keep=6,lag=[2,9,5,3]}={}){
  const q=[],cl=[];const put=(i,d,at)=>q.push({i,d,at});const io={now:()=>now,send:(id,d)=>put(+id,d,now+lag[+id%4]*16),cut(){},save(){},wake:t=>io.t=t};const r=new RoomCore(io);
  for(let i=0;i<n;i++){assert.equal(r.join({id:''+i,acc:'a'+i,name:'P'+i,look:{}},i?null:{code:'ABC234',kind:n===2?'duel':'group',mode,diff}),null);cl.push({i,out:0})}
  for(let i=1;i<n;i++)r.text(''+i,S({t:'ready',v:1}));r.text('0',S({t:'start',rule:'slowmo',boss:n%4}));assert.equal(r.s.phase,'play');const seen={boss:0,cards:0,wave:0};
  const text=(c,m)=>{const g=c.g;if(m.t==='go'){c.no=m.no;c.g=new NetGame({mode:m.mode,kind:m.kind,diff:DIFFS.find(d=>d.id===m.diff),drill:m.drill,seed:m.seed,mods:m.mods,headless:true,settings:{},net:{tick:()=>(now-m.at)*.12,others:()=>[]},
      hooks:{out:o=>r.text(''+c.i,S({t:'out',no:c.no,tick:o.tick,win:o.win,run:pack(o.run)})),ready:x=>r.text(''+c.i,S({t:'picked',no:x.offerNo}))}})}
    else if(!g)return;else if(m.t==='hp')g.ledger.push(m);else if(m.t==='pick')g.go(m.no,m.tick);else if(m.t==='check')c.chk=m.tick;else if(m.t==='over')c.over=m;else assert.notEqual(m.t,'lost',mode+' threw out an honest player')};
  for(let f=0;f<60*1500&&!cl.every(c=>c.over);f++){
    now+=1000/60;if(io.t&&now>=io.t){io.t=0;r.alarm()}for(const m of q.splice(0)){if(m.at>now)q.push(m);else if(typeof m.d==='string')text(cl[m.i],P(m.d))}
    for(const c of cl){const g=c.g;if(!g||c.over)continue;if(g.boss)seen.boss++;seen.wave=Math.max(seen.wave,g.wave);if(g.state==='upgrade'&&f%40===c.i*3){seen.cards++;g.choose(f%g.choices.length)}
      if(!g.out&&g.wave<keep){g.hp=g.s.maxHp=Math.max(6,g.s.maxHp)}else if(!g.out&&!['rush','training'].includes(mode)&&g.t>40+c.i*3){g.hp=Math.min(g.hp,1);if(g.t>300+c.i*3&&g.state==='play'){g.bub=9;g.inv=0;g.dashT=0;g.hit({kind:'bullet'})}} // a bot that dodges everything still has to meet its end
      g.update(1/60,botInput(g));
      if(c.chk&&g.tick>=c.chk&&!g.out){r.text(''+c.i,S({t:'at',no:c.no,tick:g.tick,run:pack(g.result(false))}));c.chk=0}
      if(!g.out&&g.tick>0&&f%6===c.i%6){const v=new DataView(new ArrayBuffer(16));v.setUint8(0,1);v.setUint8(1,g.tick>>16);v.setUint16(2,g.tick&65535);v.setUint16(4,Math.round(g.player.x*80));v.setUint16(6,Math.round(g.player.y*80));v.setUint8(13,g.wave);v.setUint16(14,Math.round(g.dmgOut*10));r.bytes(''+c.i,new Uint8Array(v.buffer))}}}
  const o=cl[0].over;assert.ok(o,mode+' '+n+' never ended, wave '+seen.wave);assert.equal(o.rows.length,n);assert.equal(o.rows[0].rank,1);assert.ok(!o.rows.some(x=>x.left));assert.ok(o.rows.every(x=>x.score>0||mode==='training'),mode+' '+n+' lost a score '+S(o.rows));assert.equal(r.s.phase,'lobby');
  const d=o.rows.filter(x=>!x.win&&!x.last);for(let i=1;i<d.length;i++)assert.ok(d[i].tick<=d[i-1].tick);return{...seen,rows:o.rows}}
for(const mode of process.argv[2]?process.argv[2].split(','):['adventure','endless','daily','event','bossrush','rival','rush','training'])for(const n of[2,3,8]){const t=Date.now(),m=match(mode,n,n===3?'sharp':n===8?'calm':'standard',{keep:mode==='bossrush'?99:mode==='rival'?99:6});
  if(!['rush','training'].includes(mode))assert.ok(m.boss&&m.cards,mode+' boss and cards');if(['rush','training','bossrush','rival'].includes(mode))assert.ok(m.rows.every(x=>x.win),mode+' is finished by all '+S(m.rows));console.log(mode.padEnd(10),n,'players, wave',m.wave,'cards',m.cards,'first',m.rows[0].name,m.rows[0].score,((Date.now()-t)/1e3).toFixed(1)+'s')}
console.log('whole matches ok');process.exit(0);
