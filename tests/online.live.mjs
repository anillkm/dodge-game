// Two guests play a short duel on a real address, in the real rooms. Leaves nothing behind: the room deletes itself.
import{randomBytes}from'node:crypto';const B=process.argv[2].replace(/\/$/,''),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const s=await(await fetch(B+'/api/online/state')).json();console.log('state',s.state);if(s.state==='off'){console.log('Online is switched off, nothing to check.');process.exit(0)}if(s.state!=='on')process.exit(1);
const run=t=>({score:100,time:t,waves:0,wave:1,grazes:1,echo:0,phase:0,events:0,upgrades:0,log:[]});
function dev(path){const w=new WebSocket(B.replace(/^http/,'ws')+path,['echoskim','a.'+Buffer.from(JSON.stringify({guest:randomBytes(16).toString('hex'),look:{skin:'spark',color:'#ffe14d'}})).toString('base64url')]);w.binaryType='arraybuffer';const d={w,m:[],rtt:[],pos:0,say:o=>w.send(JSON.stringify(o)),last:t=>d.m.filter(x=>x.t===t).pop(),wait:async t=>{for(let i=0;i<150;i++){const x=d.last(t);if(x)return x;await sleep(100)}throw new Error('no '+t+', got '+d.m.map(x=>x.t+(x.why||'')))}};
  w.onmessage=e=>{if(typeof e.data==='string')e.data[0]==='{'&&d.m.push(JSON.parse(e.data));else{const v=new DataView(e.data);if(v.getUint8(0)===3)d.rtt.push(performance.now()-v.getFloat64(1));else d.pos++}};w.onerror=()=>d.bad=1;return d}
try{
  const a=dev('/api/online/new?kind=duel&mode=endless&diff=calm'),r=await a.wait('room'),b=dev('/api/online/join?c='+r.code);await b.wait('room');
  for(const d of[a,b])for(let i=0;i<5;i++){const v=new DataView(new ArrayBuffer(9));v.setUint8(0,3);v.setFloat64(1,performance.now());d.w.send(v.buffer);await sleep(120)}
  b.say({t:'ready',v:true});await sleep(400);a.say({t:'start'});const g=await a.wait('go');if((await b.wait('go')).seed!==g.seed)throw new Error('two seeds');await sleep(g.at-g.now+300);
  for(let k=1;k<=20;k++){for(const d of[a,b]){const v=new DataView(new ArrayBuffer(16));v.setUint8(0,1);v.setUint16(2,k*12);v.setUint16(4,32000+k*400);v.setUint16(6,44800);v.setUint8(8,5);v.setUint8(13,1);d.w.send(v.buffer)}await sleep(100)}
  b.say({t:'out',no:g.no,tick:230,win:false,run:run(1.9)});const c=await a.wait('check');a.say({t:'at',no:g.no,tick:c.tick+5,run:run(2)});const o=await a.wait('over');
  if(o.rows[0].slot!==0||o.rows[0].rank!==1||o.rows[1].rank!==2)throw new Error('wrong order '+JSON.stringify(o.rows));if(a.pos<15||b.pos<15)throw new Error('places missing '+a.pos+' '+b.pos);
  console.log('live duel ok, answer time '+Math.round(Math.min(...a.rtt))+' ms from here, places seen '+a.pos+' and '+b.pos);a.say({t:'leave'});b.say({t:'leave'});await sleep(500);process.exit(0);
}catch(e){console.log('live duel failed:',e.message);process.exit(1)}
